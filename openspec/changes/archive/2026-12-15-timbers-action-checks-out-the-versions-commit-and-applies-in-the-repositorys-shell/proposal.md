# Proposal

## Why

In `staging-deploys-from-a-github-job-and-production-from-the-persons-mac@bb48341a0c5f`,
the job's one step "is timber's action, which checks out the version's
revision and runs timber's apply in the repository's shell". The action
does neither. It checks out the dispatched commit, and an adapter with
`at_revision = true`, such as `alchemy`, refuses a checkout at another
revision than the version's
(`an-adapter-definitions-runs-run-in-the-checkout-and-its-read-knows-no-version@881e2a569b4c`).
It runs timber with the runner's `PATH`, so the adapter finds no
`alchemy`, and the job has no other step to add it
(`timber-runs-in-a-ci-job-by-its-own-action@0c68e560ce61`, outcome 8).
boomdrive-cloud's change `each-stage-deploys-from-a-github-job` stopped
on both.

## What Changes

- For a dispatch that names an environment, the action asks timber,
  before the apply, which version the environment's installation should
  run: `timber status --json`, read for the installation of that name.
  It then asks that version's revision: `timber verify <version>
  --component <component> --json`. It checks the version's revision out,
  detached, in its own checkout, and runs the apply there. Both reads
  move no channel and sign nothing.
- Where the reads name no revision, because the channel is empty, the
  installation is not found or timber does not answer, the action prints
  why and applies in the checkout at the run's commit, as it does today.
  timber's apply then answers for itself.
- Where the checkout at that revision holds `devenv.nix` at its root,
  the action enters the repository's devenv shell before the apply. It
  runs `devenv print-dev-env` in the checkout, sources what it prints
  with `bash`, as sluice's toolchain does, and reads the variables it
  leaves. timber's apply runs with those variables, the action's inputs
  removed and the run's own configuration, state, data and Docker
  folders set over them. So the adapter finds the repository's tools,
  such as `alchemy`, on its `PATH`.
- The action takes `devenv` from the runner's `PATH` where it runs.
  On a GitHub-hosted runner with none, the action installs Nix, from its
  release tarball, and devenv, built by that Nix, each pinned with its
  digest in a new tracked file, `action/shell.json`. It installs Nix only
  where the runner has none. On a self-hosted runner with no `devenv`,
  the step fails naming the repository's `devenv.nix`, and applies
  nothing.
- A repository with no `devenv.nix` at the version's revision applies
  with the runner's `PATH`, as today.
- The follow of an `after` channel and a push's publish and follows
  keep the run's commit and the runner's `PATH`.
- No input or output of `action.yml` changes, so the major does not
  move.

## Capabilities

### New Capabilities

- `repository-shell`: the repository's own shell that an apply runs in:
  how the action finds it, how it gets devenv onto the runner, how it
  enters the shell, and the variables that timber's apply then sees.

### Modified Capabilities

- `apply-run`: an environment's apply runs at the revision of the
  version that the installation should run, found by two reads before
  it, and in the repository's shell. timber's folders stand over the
  shell's variables.
- `run-inputs`: the action reads `action/shell.json` with its release
  file before the first act, and refuses it there.

## Impact

- `action/src/`: the reads of status and verify and their answers, the
  checkout of the version's revision, finding and installing devenv,
  entering the shell, and timber's environment over the shell's
  variables. Each part has unit tests over the fake `System`.
- `action/shell.json`: new, the pins of Nix and devenv.
- `README.md`: the dispatch's apply at the version's revision, the
  repository's shell, and what each runner needs.
- Boom: two decisions proposed for timber-action, one for the revision
  and one for the shell.
- Callers: no caller's workflow changes. A job whose repository holds
  `devenv.nix` takes longer on a GitHub-hosted runner, which installs
  Nix and devenv and realises the shell first.

## Out of scope

Each of these waits on work outside this change:

- **A timber later than `0.18.0`.** Each release of the action names
  timber `0.18.0` exactly, and this change keeps that pin. timber
  `0.18.0` does not reach the drive's store from a job, so its status
  names no version and its apply answers `absent`. The reads and the
  shell take effect in a job once a release names a timber that carries
  the job's sync. That waits on a timber release that writes the cloud's
  timber store v3, and on boomdrive-planner's word.
- **How staging's job gets Cloudflare's token and the stage's keys.**
  The `alchemy` adapter gives Alchemy an empty `ALCHEMY_HOME` and only
  the credentials that the installation names. Which accepted claims
  stand for the job's keys is design's ruling on boomdrive-cloud's
  change `each-stage-deploys-from-a-github-job`.
- **What starts staging's job.** boomdrive-cloud's publish job and the
  signer of the job's reports are that change's, after design's ruling.
- **What the repository's shell installs.** A program's installed
  packages, such as an Alchemy program's `node_modules`, are the
  repository's shell's to provide when it is entered. The action enters
  the shell and runs nothing of its own in it.
- **A publish or a follow in the repository's shell.** A publish that
  builds its outputs in the job waits on the design of how a publish
  job gets a build's tools. A follow runs no adapter.
- **Another kind of shell.** A repository whose shell is a flake's
  `devShell`, proto or another tool, and not devenv, applies with the
  runner's `PATH`. That waits on a repository that needs one.
- **One read in place of two.** A timber whose status names the
  revision that an installation should run would spare the read of
  verify. That is a change of timber's, which no caller has asked for.
