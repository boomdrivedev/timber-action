# Proposal

## Why

`timber-runs-in-a-ci-job-by-its-own-action@0c68e560ce61` has a
repository's CI job apply a timber environment by one step,
`uses: boomdrivedev/timber-action@v1`, in the job that timber's setup
writes and the cloud starts by workflow dispatch. This repository holds
nothing of that action yet, so no job can run it. Written by hand, each
operator would keep a dozen lines of installer, file-writing shell and
timber's flags. `timbers-action-is-a-github-marketplace-action@07cf4261eb5d`
makes it a GitHub Marketplace action, so a user finds it there and
writes their whole job in a few lines around its one step.

## What Changes

- A GitHub Action at the root of this repository, `action.yml`, whose
  code runs on the runner's Node 24 with no build and no runtime
  dependency.
- `action.yml` is the repository's one action metadata file, as the
  Marketplace lists it. It carries a unique name, `Timber Apply`, a
  one-line description, and branding: an icon and a color.
- The README shows a user's whole job, the workflow file that runs the
  action, in a few lines around its one step.
- The action installs the timber release that its own release names: the
  Linux asset of that release for the runner's machine, checked against
  the SHA-256 that the release commit wrote. A tree that names version
  `0.0.0`, as main does (`main-names-version-0-0-0`), installs nothing.
- It reads the run's workflow dispatch: the drive by its id, the
  component, and either the environment to apply or the `after` channel
  to follow. It refuses a run without the `id-token: write` permission
  before it applies anything, since the report is signed with the job's
  own identity (`timber-signs-in-a-ci-job-by-its-workflow-identity`).
- It writes each credential of its `credentials` input to a file of its
  own for the one run, masks each value, and removes every file when it
  ends.
- It makes its own checkout of the repository, with the history and
  sluice's records that timber reads, since the job runs no step but the
  action's.
- It writes timber's bindings file for the run: the job's workflow
  identity as the signer, the registry, and the credentials' files. It
  writes the registry's login to a Docker configuration of the run.
- It runs `timber apply` for the dispatched environment. For a dispatched
  `after` channel it runs `timber follow --component <component>`, since
  `timber follow` takes no channel. It gives timber's answer as the
  step's outputs, and fails the step on any answer but `ok`.
- A release workflow makes each release. It writes a release commit off
  main (`a-release-tags-a-release-commit-off-main`) that names one timber
  release and the digest of each of its Linux assets. It tags `vX.Y.Z`
  and moves the major tag `vX`. The major moves only when a caller's
  `with:` would break.
- A release names timber `0.18.0` exactly, whose Linux binaries run with
  no Nix (`a-timber-release-runs-on-a-runner-with-no-nix`). timber's
  main after `1fe3b667` changed its store's schema v1 in place, and
  production's cloud refuses it until the design rules on a timber v2,
  so no release names a later timber until then.
- The action is a moon project of its own, `action`, with its format,
  lint, typecheck and test tasks.

## Capabilities

### New Capabilities

- `timber-install`: which timber release the action installs, for which
  runner, and how it checks the asset before it runs it.
- `run-inputs`: what the action reads from the dispatch, from its own
  inputs and from the runner, and what it refuses before it does
  anything.
- `credential-files`: how each credential becomes a file for one run,
  and how no value outlives the run or reaches the log.
- `apply-run`: the checkout, the bindings and the Docker configuration
  that the action writes, the apply it runs, and the outputs and failure
  of the step.
- `follow-run`: the follow that the action runs for a dispatched `after`
  channel.
- `action-release`: how a release of the action names one timber release,
  and how its version and its major tag move.
- `marketplace-action`: what the action's metadata says of it to GitHub's
  Marketplace, and the user's whole job that its README shows.

### Modified Capabilities

None. The repository has no specs yet.

## Impact

- New: `action.yml`, the action's code and tests under `action/`, a
  release workflow under `.github/workflows/`, and the README's job and
  usage.
- New tooling: Node 24 pinned through proto, TypeScript, Biome and
  actionlint. Each runs through the devenv shell, under treefmt and moon.
- Callers: the job that timber's setup writes, and the cloud's dispatch
  that names the drive, the component, and the environment or the
  `after` channel.

## Out of scope

Each of these waits on work outside this change:

- **Reaching the drive's timber store.** timber trades the job's
  identity token for a sync token at the cloud's `/ci/v1/sync-token`
  itself, in a job, and syncs with it
  (`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity`).
  That landed on timber's main at `6bd0536e` (#57), after the release
  commit of `0.18.0`, which is cut from `62d80a15` (#51): timber `0.18.0`
  does not carry it. It reaches the action with a timber release that
  carries it and that production's cloud takes. It asks nothing more of
  the action than the runner's environment and `id-token: write`. Until
  then, the apply on a runner finds an empty chain and answers absent.
- **The checkout at the version's revision.** An adapter with
  `at_revision = true`, such as `alchemy`, needs this. It waits on timber
  answering or checking out the revision of the version that an apply
  hands over.
- **An adapter's own program on the runner.** For example `alchemy` and
  the Alchemy program's dependencies, in a job whose one step is this
  action. This waits on the design of how that job gets them.
- **Work in other repositories.** timber's release starting this
  repository's release, timber's setup writing `.github/workflows/timber.yml`
  as the job that this README shows, the policy's signer listing, and the
  cloud's dispatch inputs are units of timber and boomdrive-cloud.
- **Registries that need a credential helper,** such as Amazon ECR's
  `ecr-login`. These wait on a later change of this repository.
- **The action's listing in GitHub's Marketplace.** Each release
  published to the Marketplace waits on a later change of this
  repository. The first publish waits on the owner of `boomdrivedev`, who
  accepts the Marketplace Developer Agreement and chooses the
  Marketplace on the release's page
  (`timbers-action-is-a-github-marketplace-action`, outcomes 3 and 5).
