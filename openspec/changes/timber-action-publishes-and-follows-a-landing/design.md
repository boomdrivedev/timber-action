# Design

## Context

The action runs one timber command for a cloud's `workflow_dispatch`.
`run.ts` reads and refuses everything before the first act. Then it
makes the run's folder, masks the secrets, installs timber, makes its
own checkout, writes the credentials, timber's bindings and the Docker
login, runs `timber apply` or `timber follow`, sets `answer` and
`result`, and removes the folder. `dispatch.ts` refuses every event but
`workflow_dispatch`. Every effect goes through the seam `System`, and
the unit tests run over its fake.

Each release of the action installs timber `0.18.0` exactly. The input
`timber` of `.github/workflows/release.yml` offers that version alone.
timber `v0.18.0` gives what a publish job needs, with the same command
lines and the same JSON as timber's main, but the job's sync:

- `timber publish <revision> --branch <b> --drive <d> --json` takes no
  version. It publishes each component that a commit since the
  component's last tag touched. It prints
  `{"answer", "value": {"policy", "components": [...]}, "drive"}`, where
  each component is `{"answer", "component", "value": {"published":
  "version" | "unchanged", "version", "tag", ...}}`. The `version` is bare,
  and the `tag` carries the component's prefix. It exits with the worst
  of its components' answers and its policy's: unreadable (3), then
  refused (1), then absent (4).
- `timber follow <version> --component <c> --branch <b> --drive <d> --json`
  moves each channel that follows each publish of that component. It
  exits 0 where every channel moved, was there already or was held.
- A publish refuses a head that the landing seam has not landed
  (`publish-refuses-a-revision-that-has-not-landed`). With no
  `[landing]`, timber takes sluice where the checkout holds its records,
  over `origin`. The action's checkout already fetches `refs/sluice/*`.
- A publish tags the landed commit and pushes the tag to `origin`.
- From `6bd0536e` on timber's main, and not in `v0.18.0`, timber in a job
  (`GITHUB_ACTIONS=true`) trades the job's identity token for a sync
  token of the drive's store itself. It reads the cloud from
  `TIMBER_CLOUD`, else `https://app.timber.dev`. Each writing command
  waits for its push
  (`a-ci-jobs-command-holds-its-drives-store-alone-and-waits-for-its-push`).
  The action already passes the runner's environment to timber, less its
  own inputs, so it needs no change when a release names that timber.
  With `v0.18.0`, a job's commands keep their records in the run's own
  state folder.

The family's main workflows run this by hand today. boomdrive's
`publish.yml` is one example. It writes `config.toml` with `[store]`,
`[landing]` and `[signing]`, runs `timber publish "$GITHUB_SHA" --json`,
reads the version with `jq`, runs `timber follow "$version"`, and
outputs `tag` for its `cache` job. See proposal.md for the motivation
and for what is out of scope.

## Goals / Non-Goals

**Goals:**

- main's publish job is a few lines around one step, and holds no
  timber setting, no installer and no timber command.
- A push is read and refused before the first download, file or
  process, as a dispatch is.
- A dispatch's job, its inputs and its outputs do not change.

**Non-Goals:**

- No reading of the landing in the action. timber's publish judges
  whether the head landed.
- No choice of which channels move. timber's follow reads the policy.
- No follow on reports, `timber follow` with no version, in a publish
  job. Moves on reports come through the cloud's `after` dispatch.
- No change to the timber that the action installs. boomdrive-planner,
  2026-12-14: "keep the action's timber pinned at v0.18.0 exactly, as
  the apply change set it. timber main after 1fe3b667 changed its store
  schema v1 in place and production's cloud refuses it, so take no later
  timber until a timber release writes the cloud's timber store v3 and
  boomdrive-planner says so. Publish and follow sign no policy, so
  v0.18.0 is safe for them." `release.yml`'s choice stays `0.18.0`
  alone, and main's `action/release.json` stays `0.0.0`.

## Decisions

### 1. The run's event chooses what the action does

The action reads the event's name first. For `workflow_dispatch` it
reads the dispatch as today, and runs the apply or the follow. For
`push` it reads the push, and runs the publish and its follows. It
refuses any other event, naming it. The event file is read once, and
the event's name and file give one target: a dispatch or a push.

In code, a new module `action/src/event.ts` reads the event's name and
file. It hands a dispatch's file to `readDispatch` and a push's file to
a new `readPush` in `action/src/push.ts`. `readDispatch` no longer reads
the event's name, so its case `a-push.json` moves to the event's table
of cases. A push's wrong cases are one table, `action/src/cases/push/`,
compared as snapshots (`wrong-input-is-one-table-of-cases-for-each-input`).

- Not taken: an input such as `command: publish`. The event already
  says what the job is for. An input would let a dispatch ask for a
  publish that the cloud's token cannot make
  (`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity`,
  outcome 4).
- Not taken: a second action for the publish. GitHub's Marketplace
  lists one `action.yml` at the root alone (`marketplace-action`, "One
  action metadata file, at the root").

### 2. A push publishes the default branch's head alone

`readPush` reads `ref` and `repository.default_branch` from the event
file. It refuses a ref other than `refs/heads/<default branch>`, naming
both. The head is `$GITHUB_SHA`, the commit that the action already
checks out. The publish and each follow name `--branch <default branch>`,
so a repository whose default branch is not `main` publishes from it.

- Not taken: leaving the ref to the cloud. Its trade gives
  `timber.publish` only for a push on the default branch, but its
  refusal would come after the download, the checkout and the trade. It
  would also name a store, not the ref.
- Not taken: timber's default `--branch main`. It would refuse every
  head of a repository whose default branch is `trunk`.

### 3. The drive: an optional input, read on a push

`action.yml` takes a new input, `drive`, with no default but empty.
`inputs.ts` reads it and refuses a value that is not of the drive's form
(letters, digits, `-` and `_`), naming `drive` and the value. On a push,
an empty `drive` is refused naming `drive`. On a dispatch, the drive is
the dispatch's, as decision 4 of the change that made the action chose.
A `drive` given beside it that names another drive is refused, naming
both.

- Not taken: `drive` required. Adding a required input moves the major
  (`action-release`), and a dispatch's job would have to repeat the
  dispatch's drive.
- Not taken: the drive from the repository's id alone. A repository can
  be registered with more than one drive
  (`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity`).
- Not taken: a given `drive` ignored on a dispatch. A job could then
  read one drive and the step's words another.

### 4. The landing is timber's to judge

The action reads no `Sluice-Tested` trailer, as boomdrive's workflow
does, and no sluice record. timber's publish refuses a head that the
landing has not landed. The step then fails, carrying timber's words,
and runs no follow.

- Not taken: the trailer read in the action, and a push without it
  ending with nothing done. The trailer is sluice's alone, a repository
  with a plain branch landing has none, and a skip would hide a push to
  main that no landing made.

### 5. A follow for each version the publish named

`timber.ts` reads the publish's JSON answer. For each component whose
answer is `ok` with `published: "version"`, it takes the component, the
version and the tag. `run.ts` then runs one follow for each, in the
answer's order, with `--component` always. A component that is
unchanged, or whose publish was refused, has no follow. A follow runs
whatever an earlier one answered, since each channel's move stands on
its own, and so does the publish, as timber's spec `policy-moves` holds
in "Each channel is answered on its own".

- Not taken: one `timber follow <version>` without `--component`. It
  reads only where the repository declares one component.
- Not taken: no follow where any component or the policy failed. A
  version that was published would then reach no channel until a later
  landing.

### 6. The outputs: `answer`, `result` and `published`

- `result` is the publish's JSON answer, as printed. Each follow's
  answer is printed to the log.
- `answer` is `ok` where the publish and each follow exited 0. Otherwise
  it is the worst kind of their exits, unreadable over refused over
  absent, as timber's own exit ranks them. An exit that names no kind
  counts as unreadable.
- `published` is one JSON object of each component that the publish gave
  a version, mapped to `{"version", "tag"}`, and `{}` where none. A later
  job takes a release's tag with
  `fromJSON(needs.publish.outputs.published).flake.tag`, as boomdrive's
  `cache` job takes `tag` today.

Where the publish printed no answer, the action sets none of the three.
It fails naming timber's exit code and its standard error.

- Not taken: `result` as one document that holds the publish and every
  follow. `result` keeps its meaning, timber's answer as printed, and a
  dispatch's `result` does not change.
- Not taken: a `tag` output of one value. A repository can publish more
  than one component in one landing.

### 7. The tag's push rides on the checkout's token

The checkout already keeps the action's `token` as
`http.<server>/.extraheader` in its local configuration, for timber's
fetches. git sends the same header on a push to `origin`, so timber's
push of each version's tag is authorized with it. The action changes
nothing in the checkout. The publish job grants `contents: write`, and
the README says so.

- Not taken: a second token input for pushes. `token` already defaults
  to the job's own token, which `contents: write` lets push a tag.

### 8. The description names the publish, and the name stays

`action.yml`'s description becomes one line: "Apply a timber
environment, or publish and follow a landing, in a GitHub job, signed
with the job's own identity." The name stays `Timber Apply`, which the
listing makes public for good
(`timber-action-is-listed-as-timber-apply-in-layers-and-orange`). That
claim's decision 2 names the old line, so a task proposes a new version
of it with this line.

- Not taken: a new name, such as `Timber`. A GitHub account holds it.
  The listing's name is the person's to accept, and the apply stays the
  action's first act.

### 9. The README's publish job

After the dispatch's job, the README shows the whole
`.github/workflows/publish.yml`:

```yaml
name: publish
on:
  push:
    branches: [main]
jobs:
  publish:
    runs-on: ubuntu-latest
    concurrency:
      group: timber-publish
      cancel-in-progress: false
    permissions:
      id-token: write
      contents: write
      packages: write
    steps:
      - uses: boomdrivedev/timber-action@v1
        with:
          registry: ghcr.io/acme/timber
          drive: <your drive's id>
```

The concurrency group runs one publish at a time and cancels none in
progress (`sluices-publish-jobs-share-one-group`). The policy's signer
`main` lists this workflow on `main`, since timber signs as the job's
workflow identity (`timber-signs-in-a-ci-job-by-its-workflow-identity`).
The README's inputs table gains `drive`, its outputs table gains
`published`, and its words on events name the push. A unit test copies
neither block. actionlint reads no Markdown (`no-task-reads-markdown`),
so the README's jobs are checked by hand.

### 10. Claims proposed to Boom

The apply stage proposes these claims:

- Decisions 1 to 7, as one decision that binds timber-action. On a push
  of the default branch, timber-action publishes the head with its
  `drive` input, follows each version that the publish named by its
  component, and gives `published`. It cites
  `mains-ci-job-runs-timber-follow-after-its-publish`,
  `a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity` and
  `publish-refuses-a-revision-that-has-not-landed`.
- Decision 8, as a new version of
  `timber-action-is-listed-as-timber-apply-in-layers-and-orange`.
- The pin, as one decision that binds timber-action. Each release of
  the action names timber `0.18.0` exactly. No release names a later
  timber until a timber release writes the cloud's timber store v3 and
  boomdrive-planner says so. Its source is boomdrive-planner's words in
  the Non-Goals.

## Risks / Trade-offs

- [Each release names timber `0.18.0`, which does not reach the drive's
  store from a job] → A publish job on such a release pushes the
  version's artifacts and its tag to the registry. Its publish and its
  follow record only in the run's own store, which ends with the run,
  so the drive's channels do not move. The README says so. Each tool's
  main workflow moves to the action only once a release names a timber
  with the job's sync, under boomdrive-planner's gate, in a change of
  its own repository.
- [A push of main before sluice's records of that landing reach
  `origin`] → timber's publish refuses the head as not landed, and the
  step fails with its words. A re-run of the job publishes it.
- [GitHub replaces a pending publish job in its group with a later
  push's] → The later publish names a version from every commit since
  the newest tag, so the replaced landing's commits reach that version
  (`sluices-publish-jobs-share-one-group`).
- [`contents: write` lets the job's token push branches too] → The job
  runs no step but the action's, and the action runs timber alone, whose
  publish pushes tags alone. sluice's ruleset protects main.
- [`published` is JSON in a string output] → A caller reads it with
  `fromJSON`, as the README shows.

## Migration Plan

A dispatch's job changes nothing. A repository moves its main publish
onto the action by replacing its hand-written job with the README's,
naming its `drive` and `registry`. It does so only once a release of the
action names a timber release with the job's sync, which waits on
boomdrive-planner's gate. The release after this change names timber
`0.18.0` again, so by `action-release`'s rule it moves the patch, since
`drive` is an optional input. To roll back, move `v1`
back to the previous release's commit. A publish job then fails on its
push, naming the event, until the repository restores its hand-written
job.
