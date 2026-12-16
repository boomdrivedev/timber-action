# Design

## Context

See proposal.md for why. The repository holds one action, `action.yml`
at its root, whose main step is `action/src/main.ts` and whose post step
is `action/src/post.ts`. `run.ts` reads and refuses everything before
the first act. Then it makes the run's folder under `$RUNNER_TEMP`,
masks the secrets, installs timber, makes its own checkout, writes
timber's bindings and the Docker login, runs timber, sets the outputs,
and removes the folder. Every effect goes through the seam `System`, and
the unit tests run over its fake. Each release names timber `0.18.0`
exactly (`each-timber-action-release-names-timber-0-18-0`).

What `timber push --left` takes, at timber's `v0.18.0` and unchanged on
timber's main since:

- **Its arguments.** `push [revision] [--branch <b>] [--left] [--json]`.
  `--left` conflicts with the revision and the branch, and push takes no
  `--drive` (`crates/timber/src/commands/push.rs`). With `--left`, push
  asks no landing. It asks the build seam's `left` of its working folder
  and writes each build there once
  (`crates/timber-core/src/push.rs`, `push_left`).
- **What `left` reads.** The build seam is moon. It reads
  `<checkout>/.moon/cache/runReport.json` and each archive under
  `<checkout>/.moon/cache/outputs/`, and runs `git rev-parse
  --git-common-dir`, `moon --version` and `moon task <target> --json`.
  So `git` and `moon` must be on timber's `PATH`. A checkout with no run
  report answers no entry (`profiles/build/moon/mod.rs`).
- **Its bindings.** Only `[store] registry` matters. With no
  `[landing]`, `--left` binds no landing. With no `[signing]`, it binds
  no signer, and push signs nothing. It reads no `[credentials]`. Push
  is not a writing command of the drive, so it reaches no cloud. The one
  exception: in a job, a `TIMBER_DRIVE` other than `local` asks for the
  job's cloud (`bindings/mod.rs`).
- **Where it writes.** Each entry goes to
  `<root>/<owner>/<name>/cache/moon`, tagged by its build. The owner and
  the name come from the URL of the checkout's `origin`, in lowercase.
  The login is a Docker credential for the registry's host, read from
  `$DOCKER_CONFIG/config.json`, scoped `pull,push` to the cache
  repository alone (`registry/mod.rs`, `registry/client.rs`).
- **Its answer.** `--json` prints `{"answer": "ok", "value": {"at",
  "entries": [...]}}`, each entry `{"build", "answer", ...}`, or a whole
  refusal `{"answer": "refused" | "unreadable" | "absent", ...}`. It
  exits 0, 1, 3 or 4, or 2 on wrong arguments. Its exit is the worst
  entry's, and an absent entry counts as 0 (`commands/push.rs`).

Each family repository's checks job runs this today in a shell step.
timber's own `.github/workflows/sluice.yml` writes `[store] registry`
and a Docker `auths` from `$GITHUB_ACTOR` and `$GITHUB_TOKEN` by
`printf`, then runs `nix run github:boomdrivedev/timber/v0.16.1 -- push
--left --json` in `$SLUICE_CHECKOUT`. sluice's own workflow runs the
same step at `v0.16.0`.

sluice's change `sluice-runs-in-a-workflow-by-its-own-action` writes the
checks job as one step of `boomdrivedev/sluice-action@v1`, with `id:
sluice`, then the room for the repository's own steps. The action
installs the pool's setup, runs the checks in a `git worktree` under the
job's clone, names that folder as its output `checkout`, and keeps
`PATH` and `PROTO_HOME` for the run. Its post step frees the checkout
after the repository's steps. The `sign` job runs on `!cancelled()`, so
it signs the run whatever a later step of the checks job came to.

## Goals / Non-Goals

**Goals:**

- A checks job pushes its cache entries by one step of timber's own
  action, with no Nix, no installer and no timber setting in the
  workflow.
- The push writes only what its checkout's run left, with a credential
  that writes cache entries and nothing else.
- The root action's run, inputs and outputs do not change.

**Non-Goals:**

- No push after a landing. On a sluice host that is the branch's
  release command in the candidate's place
  (`the-push-after-a-landing-runs-in-the-checkout-that-ran-its-checks`).
- No setup. The push installs no proto, moon or other tool. sluice's
  action installed the pool's setup in the same job
  (`a-pool-names-the-setup-of-its-machines`).
- No change to the timber that a release names. `push --left` is in
  `0.18.0`, so the pin stays.

## Decisions

### 1. A second action at `push/action.yml`

The repository gains `push/action.yml`, named `Timber Push`, with a
one-line description. Its `runs` is `using: node24`, `main:
../action/src/cache-main.ts` and `post: ../action/src/post.ts`. GitHub
runs a subfolder's action from the whole tree of the ref that a job
names, and resolves `main` from the subfolder, as
`actions/cache/restore/action.yml` names `main:
'../dist/restore-only/index.js'`. So both actions run one tree's code,
at one tag, from one release file. The push's post step is the root's
own: it removes the folder that the main step saved as `STATE_folder`,
which GitHub keeps for each step apart.

- Not taken: an input of the root action that names the push (the
  decision's option 2), and timber installed by hand in the step (its
  option 3), as `timbers-action-pushes-a-checks-jobs-cache-entries`
  rules.
- Not taken: a repository of its own for the push. It would need its
  own release flow and its own pins of timber's digests, for the same
  timber.

### 2. The push's inputs

`push/action.yml` takes `checkout` and `registry`, both required, and
`registry-username` and `registry-password`, defaulting to
`${{ github.actor }}` and `${{ github.token }}`. These are the root
action's names and defaults, so `registry` reads the same way in both
(`readRegistry`). A registry other than GitHub's takes its login from
the job's secrets, as the root action's does.

`checkout` is an absolute path, on one line, with no control character.
An empty value is the likely mistake: a step id that names no step makes
`${{ steps.<id>.outputs.checkout }}` empty.

- Not taken: `checkout` defaulting to `$GITHUB_WORKSPACE`. sluice's
  checkout is a worktree elsewhere, and a push from the job's clone
  writes what nothing ran there.
- Not taken: a relative `checkout`, resolved from `$GITHUB_WORKSPACE`.
  sluice names an absolute path, and each reading of a relative one is
  a guess.
- Not taken: one input, `token`, for the login. GitHub's registry takes
  the actor with the token, and another registry takes a username of
  its own.

### 3. No identity token, no event, no drive

The push reads no event and no dispatch input, so it runs in sluice's
dispatched checks job as on any event. It reads none of the root
action's inputs and asks for no identity token: the checks job grants
`contents: read` and `packages: write` alone, and timber's push signs
nothing (`a-host-pushes-only-the-cache-entries-of-its-own-tasks`).
timber's bindings for the push hold `[store]` alone. timber runs with no
`TIMBER_DRIVE`, so it binds the local drive and asks for no job cloud.

- Not taken: the root action's `readInputs`. It refuses a job with no
  `id-token: write`, and reads the event, the signer and the
  credentials, which the push does not take.
- Not taken: a refusal of `pull_request`. sluice's `sluice-pr.yml`
  writes no push. A token that may not write packages is refused by the
  registry, in its words.

### 4. The order of a push's run

`cache-run.ts` runs, through `System`:

1. Reads the push's inputs, the release file and the runner's machine,
   and refuses before any act.
2. Makes the run's folder (`makeRunFolder`) and masks the password.
3. Runs `git -C <checkout> rev-parse --show-toplevel`. Where it fails,
   the step fails naming `checkout`, its path and git's words. A
   checkout that is gone would otherwise fail timber's spawn with the
   words `spawn <timber> ENOENT`, which name timber and not the
   checkout.
4. Installs timber (`install`), with the asset's digest checked.
5. Writes timber's `config.toml` with `[store] registry` alone, and the
   Docker login (`writeDockerConfig`), and makes the state and data
   folders.
6. Runs `timber push --left --json` once, with the checkout as its
   working folder, and prints the command line and what timber printed.
7. Sets `answer` and `result`, and fails as decision 6 says.
8. Removes the run's folder, in a `finally`.

### 5. timber runs with the job's tools

timber's push runs with `timberEnv` of the step's environment: the
runner's variables less the action's `INPUT_` and `STATE_` ones, with
the run's configuration, state, data and Docker folders. The push also
removes `TIMBER_DRIVE`. The step's `PATH` and `PROTO_HOME` reach timber
as the job gives them, so timber's build seam runs the `git` and the
`moon` that the job's setup put there. The push installs no setup and
reads no policy.

- Not taken: the push installs proto and the checkout's pins. sluice's
  action installed the pool's setup in this job, from the pool's
  policy, which timber's action does not read
  (`a-tools-action-reads-the-policy-from-the-tool`). A second install
  would be a second copy of the same pins.

### 6. The answer, the outputs and the failure

`cache-push.ts` reads timber's run:

- Where timber printed no JSON in timber's answer form, the step fails
  naming timber's exit code and its standard error, and sets no output.
- Otherwise `result` is the answer as printed, and `answer` is the worse
  of the answer's kind and the kind of timber's exit, unreadable over
  refused over absent over ok, as `worst` and `exitKind` rank them.
- The step succeeds only where timber exited 0. A whole refusal fails
  it in timber's words (`reasonWords`). An answer `ok` with a non-zero
  exit fails it with each entry that did not answer `ok`, as `<build>:
  <words>`, or with timber's standard error where no entry names why.
- An entry that answers `absent` with exit 0 does not fail the step,
  since timber counts it so.

A failed push fails the checks job. The sign job still signs the run,
since it runs on `!cancelled()`. The publish after the landing then
refuses naming the first output whose entry the store lacks
(`a-publish-with-verdicts-asks-the-build-seam-for-nothing`).

- Not taken: a push that warns and succeeds. The landing would go
  through, and its publish would fail later, far from the cause.

### 7. The code beside the root action's

New modules, each with unit tests over values or the fake `System`:

- `action/src/cache-push.ts`: the push's inputs (`readCacheInputs`), its
  command line, its environment, and the reading of its answer. It
  imports `readRegistry` and `input` from `inputs.ts`, and `timberEnv`,
  `reasonWords`, `exitKind`, `worst` and `Kind` from `timber.ts`.
- `action/src/cache-run.ts`: decision 4's run.
- `action/src/cache-main.ts`: `process.exitCode = await
  runCachePush(new NodeSystem())`.
- `action/src/bindings.ts` gains `renderStoreBindings(registry)`.

`run.ts` and `timber.ts` do not change. The change
`timbers-action-runs-the-setup-an-applied-installation-names`, on the
bolt `timbers-action-applies-at-the-versions-revision`, rewrites both, so
the push stays out of them.

The push's wrong inputs are one table of cases,
`action/src/cases/cache-inputs/`, compared as snapshots
(`wrong-input-is-one-table-of-cases-for-each-input`).

- Not taken: one entry point that asks which action it runs, by
  `GITHUB_ACTION_PATH`. Each action already names its own `main`.

### 8. A release covers both actions

`action/scripts/release.ts` reads the inputs of `action.yml` and of
`push/action.yml` at the previous release and now. `git show
<tag>:push/action.yml` fails at a release that lacks the push, and that
action then counts as new. `version.ts` keys each action's inputs by its
metadata file, and moves the major where any action that the previous
release held breaks a caller's `with:`. A new action breaks no caller,
even with required inputs. Otherwise the minor and the patch move as
before.

`action/release.json`, the release commit and the release workflow do
not change: the push installs the release file's timber.

- Not taken: a version of its own for the push. One tag names one
  commit, and so both actions.

### 9. The Marketplace lists the root's action alone

GitHub lists an action of a repository by the `action.yml` at its root.
A subfolder's action is not listed, and does not stop the listing, as
`actions/cache` is listed with `restore/` and `save/` beside its root.
So `marketplace-action`'s "One action metadata file, at the root" keeps
the root's file and names `push/action.yml` as the tree's one other.
`action/src/metadata.test.ts` reads both, and asserts that the tree
holds no third.

### 10. The README's checks job

After main's publish job, the README shows the checks job that `sluice
init actions` writes, with the push between its two lines:

```yaml
jobs:
  checks:
    if: github.event_name == 'workflow_dispatch'
    runs-on: ${{ inputs.runner }}
    permissions:
      contents: read
      packages: write
    steps:
      - uses: boomdrivedev/sluice-action@v1
        id: sluice
      # sluice: your own steps, after the checks, in $SLUICE_CHECKOUT
      - uses: boomdrivedev/timber-action/push@v1
        with:
          checkout: ${{ steps.sluice.outputs.checkout }}
          registry: ghcr.io/acme/timber
      # sluice: end of your own steps
```

It says that `packages: write` lets the job's token write the
repository's cache packages, and that the push needs the job's setup to
put `moon` on the job's `PATH`. It gives the push's inputs and outputs
in tables of their own. actionlint reads no Markdown
(`no-task-reads-markdown`), so the task checks the block by hand, in a
workflow file that wraps it.

### 11. Claims proposed to Boom

The apply stage proposes:

- Decisions 2 to 6 as one decision that binds timber-action: the push
  action takes `checkout` and `registry`, logs in with the job's own
  token by default, asks for no identity token and reads no event, runs
  `timber push --left --json` in the checkout with the job's tools and no
  drive, and fails the step on any answer but `ok`. It cites
  `timbers-action-pushes-a-checks-jobs-cache-entries` and
  `a-host-pushes-only-the-cache-entries-of-its-own-tasks`.
- Decision 8 as a new version of
  `a-timber-action-release-names-one-timber-release-and-its-digests`,
  whose point 4 reads the inputs of both actions.
- Decision 9 as a new version of
  `timbers-action-is-a-github-marketplace-action`, whose point 1 names
  `push/action.yml` as the tree's one other action, which the
  Marketplace does not list.

## Risks / Trade-offs

- [sluice's action keeps the setup's `PATH` for its own run, but not for
  the job's later steps] → timber's push answers that it finds no
  `moon`, and the step fails in timber's words. The README says that the
  push needs `moon` on the job's `PATH`. sluice-action is built in its
  own repository, and its post step frees the checkout after the
  repository's steps, so those steps are meant to use the checkout's
  tools.
- [The checkout's `origin` is not the repository's GitHub URL] → timber
  answers each entry with the error of the owner and the name, and the
  step fails in timber's words. sluice's checkout is a worktree of the
  job's clone, whose `origin` is the repository.
- [The job's token can make a package of its own] → It holds no name
  that a signed move names, as
  `each-repository-keeps-its-own-root-in-the-store` accepts.
- [A failed push fails the checks job] → The sign job still signs the
  run, and the failure names the push's cause in the job that had it.
- [Each push downloads timber again] → The archive is checked by its
  digest, and the folder goes with the run. A cache between runs would
  be a cache that a later run restores, which the family's actions keep
  none of.

## Migration Plan

A repository's checks job keeps its `nix run` step until a release of
the action holds `push/action.yml`. That release moves the patch, since
the root's inputs do not change and the push is a new action. Each
repository then replaces its shell step with the README's one step, in
a change of its own. To roll back, move `v1` back to the previous
release's commit. A job that names `timber-action/push@v1` then fails
to find the action, until the repository restores its shell step.
