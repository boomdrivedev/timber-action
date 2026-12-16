# Design

## Context

See proposal.md, Why. The state this design starts from:

- `.github/workflows/release.yml`, started by hand from main, runs
  `action/scripts/release.ts <timber>`. The script reads the newest
  `v<x.y.z>` tag, downloads both Linux assets of the timber release,
  computes the next version from `action.yml`'s inputs at that tag and
  now (`action/scripts/version.ts`, `nextVersion`), and writes
  `action/release.json` and `action/package.json`'s `version`. The
  workflow commits them off main as `chore(release): v<x.y.z>`, pushes
  the tag and makes a draft GitHub release. A maintainer publishes the
  draft with the Marketplace chosen, and `major-tag.yml` moves `v<x>`.
- Main's `action/release.json` is `{ "timber": "0.0.0", "assets": {} }`.
  `action/src/release.ts` refuses it, so `@main` installs nothing.
- `v1.0.0` exists and is published. `v1` names it. Its tag names
  `233f1f4`, a release commit whose parent is main at `c96c47e`. Main
  does not reach it. Its `action/release.json` names timber `0.18.0`
  and both digests.
- timber's publish names a version under `cliff.toml`, from the
  commits since the component's newest release tag that the landed
  commit reaches, and refuses a name that another revision holds
  (timber's `component-versions`). A repository with no policy file is
  one component, `repository`, over every path.
- timber `0.18.0`'s publish asks its build profile to `ensure` the
  component's outputs even where there are none, and the moon profile
  then runs `moon --version` (`crates/timber/src/profiles/build/moon`).
- A tag that a job's token pushes starts no workflow. A release that a
  workflow publishes is not listed in the Marketplace
  (`a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@a3479d63ac11`,
  proposed).
- sluice made the same move in `sluice-is-versioned-by-timbers-publish`:
  a `.config/timber.toml` component, a `cliff.toml` with no output, a
  publish job on main, and a merge that keeps main's tree so main
  reaches its newest release tag (`05e74b60e`).
- `bolt/a-checks-job-pushes-its-cache-by-timbers-action` holds the push
  action, `push/action.yml`, whose `runs.main` is
  `../action/src/cache-main.ts`. It reads the same
  `action/release.json`.

## Goals / Non-Goals

**Goals:**

- Each version's tag names a commit that main landed, and timber's
  publish names and tags it.
- `action/release.json` is the pin that both actions install, on main,
  moved by an ordinary commit, and held by the gate.
- Each release version still waits as a draft for a maintainer's
  publish, which lists it, and `v<x>` moves as it does now.
- A caller's `with:` keeps working within a major.

**Non-Goals:**

- No change to `action.yml`'s inputs or outputs, to the action's run,
  or to `major-tag.yml`.
- No timber run outside the action's step, and no setup step.
- No automation of the pin's move to a newer timber. The pin stays at
  `0.18.0` (`each-timber-action-release-names-timber-0-18-0@1179cf006a16`,
  proposed, the planner's word of 2026-12-14).

## Decisions

### 1. `action/release.json` is the actions' pin, held on main

Main's `action/release.json` names timber `0.18.0` and both Linux
digests. Each action reads it at its own commit, so a version's tag,
`@main` and `@<sha>` of a landed commit each install the timber that
the file names there. It is a pin in the family's sense (`pin`): the
consumer's lock on one artifact of a producer, by its digest. It is not
the action's version, so `no-file-of-a-tree-carries-a-version` does not
forbid it.

`action/src/release.ts` keeps refusing `0.0.0`, with the same words. No
commit from the pin on names it, and a job that uses a commit from
before the pin still gets a clear answer (`timber-install`).

- Not taken: the release file only at a version's tag. That needs a
  commit off main to write it.
- Not taken: the timber release read at run time from timber's newest
  release. The action would install bytes that no commit vouched for.

### 2. The pin moves by `action/scripts/pin.ts` and an ordinary commit

`node action/scripts/pin.ts <timber version>` keeps the part of
`release.ts` that downloads both Linux assets, refuses a version not
`<x.y.z>` or a release that lacks an asset, and writes the file with
`renderRelease`. It reads no tag, computes no version, writes no other
file, and runs no git. A person or an agent runs it on a branch,
commits the file, and lands it through sluice, as any commit lands.

`version.ts` keeps `newestTag` and `majorMove`, which `major.ts` reads,
and `timberVersion`, `linuxAssets`, `digestsOf` and `renderRelease`,
which `pin.ts` reads. `inputsOf`, `Inputs`, `Previous`, `breaks`,
`nextVersion` and `withVersion` go, with `release.ts` and `release.yml`.
`yaml` stays a dev dependency: `metadata.test.ts` reads `action.yml`
with it.

- Not taken: a workflow that writes the pin and opens a pull request.
  A pin's move is a branch's work, which the gate checks, and no
  dependency channel binds timber-action yet (proposal, Out of scope).
- Not taken: the pin moved by `release.yml` pushing to main. main is
  protected, and only sluice lands on it.

### 3. The gate holds the pin: `action:release`

A new task of the action project, `release`, tagged `check-fast` and
`check-static`, runs `node scripts/check-release.ts`. The script reads
`action/release.json` and `action/package.json` and prints one line
`release: <file>: <what>` per finding, exiting 1 where there is any. Its
rule is one pure function in `version.ts`, with one table of cases in
`version.test.ts` (`wrong-input-is-one-table-of-cases-for-each-input`):

- the release file as `readRelease` reads it: not JSON, a timber that is
  not `<x.y.z>`, `0.0.0`, or a digest that is not a SHA-256;
- a digest missing for either Linux asset, or an asset that is not one
  of the two;
- a `version` key in `action/package.json`.

It imports nothing from `node_modules`, so it needs no `install`. Its
inputs are `release.json`, `package.json`, the sources group and the
pins group.

- Not taken: the check only in `action:test`. Tests are `check-fast`,
  which no gate requires, and a malformed pin would reach every version
  tagged after it.
- Not taken: a check that the digests are those of timber's assets. The
  gate downloads nothing. `pin.ts` computes them from the bytes.

### 4. timber's policy declares one component with no outputs

`.config/timber.toml`:

```toml
[[component]]
name = "timber-action"
outputs = []
paths = ["action.yml", "*/action.yml", "action/**"]
prefix = "v"

[signers.main]
workflow = "https://github.com/boomdrivedev/timber-action/.github/workflows/publish.yml@refs/heads/main"
kinds = ["provenance", "promotion"]
```

The paths are what a caller's run reads: each action's metadata, and
`action/**`, which holds the code, the pin and the manifest whose
`type: module` Node reads. `*/action.yml` holds the push action's
metadata once the tree has it, so either bolt lands first with no edit
of the policy. A landing of the README, the specs or the workflows makes
no version. `action/scripts` and the tests are among the paths: a
landing that changes only them makes a prerelease, never a draft.
The prefix `v` carries on from `v1.0.0`. The policy names no
`[acceptance]`: there is no output for a verdict to judge.

- Not taken: no policy file. The one component `repository` covers
  every path, so a landing of the README alone would make a version.
- Not taken: each runtime file listed. A file that a later change adds
  under `action/src` would make no version.

### 5. `cliff.toml` names each version, and the action takes no release commit

`cliff.toml` follows sluice's: Conventional Commits, unconventional
commits filtered out, `tag_pattern = "^v[0-9]+\\.[0-9]+\\.[0-9]+$"`,
the same groups, `chore` skipped, its links to
`boomdrivedev/timber-action`, and `[bump]` with
`features_always_bump_minor = true` and
`breaking_always_bump_major = true`. Its `[changelog]` names no
`output`, so timber makes no release commit
(`a-release-commit-is-an-option-that-writes-only-git-cliffs-outputs`).

The rule for the major (`action-release`) moves from `nextVersion` to
the commit types. A commit that removes an input of either action,
makes one required or adds a required input is breaking (`!`). One
that moves the pin to another timber is a `feat`. git-cliff then moves
the major, the minor or the patch. `CONTRIBUTING.md` says so beside the
sign-off, and `CLAUDE.md`'s Commits section says it for agents.

This change's own commits change no caller's run: `@v1` installs the
same timber, with the same inputs. So each commit of it that touches the
component takes `build`, `ci`, `refactor`, `test`, `docs` or `chore`,
never `feat`, `fix` or `!`. Its landing then makes a prerelease and no
draft, and the next feature or fix names the next release.

- Not taken: keep `nextVersion` and give timber the version. timber
  names the version; no other tool does.
- Not taken: a gate check that a commit breaking an input is marked
  breaking. It reads the history, which a moon task's cache does not
  key on (proposal, Out of scope).

### 6. Main's publish job is the README's, with the released action

`.github/workflows/publish.yml` runs on each push of `main`. Its job
`publish` is the README's publish job: the concurrency group
`timber-publish` with `cancel-in-progress: false`, the permissions
`id-token: write`, `contents: write` and `packages: write`, and the one
step `id: timber`, `uses: boomdrivedev/timber-action@v1`, with
`registry: ${{ vars.TIMBER_REGISTRY }}` and
`drive: ${{ vars.TIMBER_DRIVE }}`. The job's output `published` is the
step's. timber refuses a head that sluice did not land, so the job
needs no test of the landing's trailers.

The released action publishes its successors. `@v1` installs the timber
that `v1`'s pin names, checked by its digests, and the job keeps its one
step (`a-tool-runs-in-a-workflow-only-as-one-step-of-its-own-action`).

- Not taken: `uses: ./`. A local action needs `actions/checkout` before
  it, a second step, and it runs the tree being published before any
  version of it is released.
- Not taken: timber run by hand in the job, as sluice's job does with
  `nix run`. It breaks the same invariant.

### 7. A later job makes each release version's draft

The job `draft` of `publish.yml` needs `publish`, and runs where
`publish` was not cancelled and its `published` names `timber-action`
at a version with no `-`, a release and not a prerelease. It runs even
where `publish` failed: a follow that fails leaves the tag, and
`published` still names it (`publish-run`). With `contents: write` and
the job's token, it:

1. lists the repository's releases, drafts among them, with
   `gh api --paginate repos/$GITHUB_REPOSITORY/releases --jq '.[].tag_name'`,
   and ends with success where the tag has one, since
   `GET /releases/tags/{tag}` does not answer a draft;
2. reads the timber version from `action/release.json` at the tag, with
   `gh api` of the file's contents at `ref=<tag>` and `jq -r .timber`;
3. runs `gh release create "$TAG" --verify-tag --draft --title "$TAG"`
   with the notes `Installs timber <version>
   (https://github.com/boomdrivedev/timber/releases/tag/v<version>).`

It checks out nothing and installs nothing. A maintainer publishes the
draft with the Marketplace chosen, as before, and `major-tag.yml` moves
`v<x>` on that publish, unchanged.

This departs from point 6 of
`a-version-is-timbers-name-for-a-landing-and-beta-and-stable-share-it`,
by which a repository that wants a GitHub release installs timber's
`github_release` target on a channel. That target publishes the draft
it makes, and GitHub lists no release that a workflow publishes. On
timber `0.18.0` an apply also finds no channel and answers `absent`.
The proposed decision that covers the listing,
`a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@a3479d63ac11`,
names `release.yml` and `a-release-tags-a-release-commit-off-main`. Its
new version names this job and
`a-versions-tag-names-the-commit-that-main-landed`.

- Not taken: a workflow on the tag's push. GitHub starts no workflow for
  a tag that a job's token pushes.
- Not taken: a draft for each prerelease too. A maintainer would face a
  draft for each housekeeping landing.

### 8. `v<x>` keeps moving on a maintainer's publish

`v1` is no version's tag. It is GitHub's name for the newest release of
a major, which `timbers-action-is-a-github-marketplace-action@ce4e1f263377`,
point 3, requires. `a-versions-tag-names-the-commit-that-main-landed`
lists a moved tag among what breaks it. This change departs from that
for `v<x>` alone, by the later decision that binds timber-action: every
version's tag stays where timber put it, and `v<x>` names a commit that
main landed once the first version after `v1.0.0` is published.

### 9. Main reaches `v1.0.0` by a merge that keeps its tree

The first commit of the change is
`git merge -s ours --no-ff --signoff v1.0.0`, as sluice's
`chore(merge): main reaches v0.127.1, its newest release tag`. main's
tree stays as it was. timber's first publish reads `v1.0.0` as the
newest release tag that the landed commit reaches, and no tag moves.
The pin's commit after it writes the same `action/release.json` that
`v1.0.0` holds, by `pin.ts 0.18.0`, as `chore(action)`, since the timber
does not change for a caller of `@v1`.

- Not taken: no merge. timber would count from its initial version and
  could name `1.0.0` again, which another revision holds, and be
  refused.
- Not taken: `v1.0.0` tagged again on main. It moves a published tag.
- Not taken: a fast-forward to `233f1f4`. main would take
  `package.json`'s version `1.0.0` with it.

## Risks / Trade-offs

- [timber `0.18.0`'s publish runs `moon --version`, and GitHub's runner
  has no moon] → main's publish job fails on each landing until `v1`
  installs a timber release that carries
  `a-publish-runs-no-build-tool@7a55a947d341`. The release workflow is
  gone by then, so the action has no way to release. The bolt lands
  only once the publish can run (proposal, Out of scope).
- [A breaking input change committed as a `feat`] → callers of `@v1`
  break. The README and `CONTRIBUTING.md` say which type each change
  takes, and a maintainer reads each draft before publishing it.
- [The push bolt lands first] → this bolt's merge of main meets
  `release.ts` and `version.ts` changed there, and an `action-release`
  requirement of a release commit of both actions. The merge removes
  them as this change does, and `*/action.yml` already covers the push
  action.
- [`TIMBER_REGISTRY` or `TIMBER_DRIVE` unset] → the action refuses the
  push and the job fails, visibly, on each landing until ops sets them.
- [Many prerelease tags] → each landing that touches the component with
  no feature or fix makes a prerelease tag. They make no draft and move
  no `v<x>`.

## Migration Plan

1. The change lands on its bolt with the merge of `v1.0.0`, the pin,
   the policy, `cliff.toml`, the publish workflow and the check, and
   with `release.yml` and `release.ts` gone.
2. Before the bolt lands on main: ops sets `TIMBER_REGISTRY` and
   `TIMBER_DRIVE` and registers timber-action with the drive, and `v1`
   installs a timber whose publish runs no build tool.
3. The bolt's landing is the first push that publishes. Its features
   name `v1.1.0` or later, on the landed commit, and its draft waits for
   a maintainer.
4. Rollback: revert the bolt's landing on a branch through sluice.
   `release.yml` and `release.ts` come back with it. Each tag that
   timber pushed stays where it is.
