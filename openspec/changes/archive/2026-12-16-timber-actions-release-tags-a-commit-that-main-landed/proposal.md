# Proposal

## Why

`release.yml` makes each release as a commit off main that writes the
timber pin and the action's version, and tags it, while main names
`0.0.0`. The accepted claims forbid this: a version's tag names a
commit that main landed, git-cliff in timber's publish names it, and no
file carries a version
(`a-versions-tag-names-the-commit-that-main-landed@ade12a012b73`,
`a-version-is-timbers-name-for-a-landing-and-beta-and-stable-share-it@d130dd4a3ec3`).
A tool runs in a workflow only as its own action's step
(`a-tool-runs-in-a-workflow-only-as-one-step-of-its-own-action@12e7e66d6bbd`).

`action/release.json` is the actions' pin of timber, not a version. So
it moves as any pin moves, by an ordinary commit through the gate, and
each version installs the timber that main named at its commit.

## What Changes

- **Main pins timber.** `action/release.json` on main names timber
  `0.18.0` and the SHA-256 of both of its Linux assets, the same file
  that `v1.0.0` holds. Each action of the tree installs it.
  `boomdrivedev/timber-action@main` now installs timber `0.18.0`, where
  before it refused to run.
- **The pin moves by an ordinary commit.** `action/scripts/pin.ts
  <timber version>` downloads both Linux assets of the timber release and
  writes `action/release.json`. It writes nothing else and makes no
  commit. The move lands on a branch through sluice's gate, as any
  commit does.
- **The gate holds the pin.** A new check-static task,
  `action:release`, fails where `action/release.json` does not name one
  timber release with the SHA-256 of both Linux assets, or names
  `0.0.0`. It also fails where `action/package.json` names a version.
- **No file names the action's version.** `action/package.json` and
  `action/package-lock.json` name none.
- **timber's publish names and tags each version.**
  `.config/timber.toml` declares the component `timber-action` with the
  tag prefix `v` and no outputs. Its paths are each action metadata
  file and `action/**`. `cliff.toml` gives the rule from the
  Conventional Commits since the newest `v<x.y.z>` tag. It names no
  output, so the action takes no release commit.
- **Main's publish job publishes each landing.** A new
  `.github/workflows/publish.yml` is the README's publish job, with one
  step: `uses: boomdrivedev/timber-action@v1`. The released action
  publishes the landed commit and tags it. A later job of the same
  workflow makes a draft GitHub release for each release version that
  the publish named. A maintainer publishes the draft to the
  Marketplace, as before, and `major-tag.yml` moves `v<x>` on that
  publish.
- **The commit types carry the caller rule.** A commit that breaks a
  caller's `with:` is a breaking change. A commit that moves the pin to
  another timber is a feature. git-cliff then moves the major, the minor
  or the patch as the old release script did.
- **Main reaches `v1.0.0`.** A merge that keeps main's tree takes in
  `v1.0.0`'s release commit, as sluice took in `v0.127.1`. timber's
  first publish counts from `v1.0.0`, and no tag moves.
- **BREAKING (maintainers)** `release.yml` and
  `action/scripts/release.ts` go, with the version rule of
  `action/scripts/version.ts` that only they read. No workflow writes
  the pin, makes a release commit or computes a version.
- The README's release section says how the pin moves, how a version
  is named and tagged, and how its draft is listed.
- One decision is proposed to Boom: `action/release.json` is the
  actions' pin of timber, timber's publish names and tags each version,
  and a later job of main's publish workflow makes each release's draft.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `action-release`: main's release file pins one timber release, and
  the pin moves by an ordinary commit that the gate checks. timber's
  publish names each version from the Conventional Commits and tags the
  commit that main landed. Main's publish workflow makes each release's
  draft, and the commit types carry the rule for the major.
- `timber-install`: the action at `@main` installs the timber release
  that main's file names. Only a commit from before the pin names
  `0.0.0`.

## Impact

- New: `.config/timber.toml`, `cliff.toml`,
  `.github/workflows/publish.yml`, `action/scripts/pin.ts`,
  `action/scripts/check-release.ts`, and the task `action:release`.
- Changed: `action/release.json`, `action/package.json`,
  `action/package-lock.json`, `action/scripts/version.ts` and its tests,
  `action/src/release.ts` and its tests, `action/moon.yml`,
  `.moon/workspace.yml`, `README.md`.
- Removed: `.github/workflows/release.yml`,
  `action/scripts/release.ts`.
- Callers: none of `action.yml`'s inputs or outputs changes. `@v1` keeps
  naming `v1.0.0` until a maintainer publishes the next release's draft.
- Maintainers: no one starts a release. Each landing that changes the
  action is a version, and each release version waits as a draft for a
  maintainer's publish.
- Another bolt: `bolt/a-checks-job-pushes-its-cache-by-timbers-action`
  adds `push/action.yml`, and changes `release.ts`, `version.ts` and
  `action-release` for a release commit of both actions. The bolt that
  lands second takes in the other. Under this change, both actions
  install `action/release.json`'s timber, `*/action.yml` is among the
  component's paths, and an input break of either action is a breaking
  commit.

## Out of scope

These wait on work outside this change:

- **A publish on a runner with no moon.** timber `0.18.0`'s publish
  runs `moon --version` even for a component with no outputs, and
  GitHub's runner has no moon. So main's publish job fails until `v1`
  installs a timber release that carries
  `a-publish-runs-no-build-tool@7a55a947d341`. That release also waits
  on the cloud taking a later timber store schema, as the README says.
  This bolt lands only once the publish can run, since the change takes
  away the release workflow that releases the action today. The planner
  orders it.
- **The drive and the registry.** ops registers timber-action with the
  drive, and sets the repository variables `TIMBER_DRIVE` and
  `TIMBER_REGISTRY`, before the first publish.
- **The drive's store.** On timber `0.18.0` a publish keeps its records
  in the run's own store, as the README says. The tag and the draft do
  not depend on it.
- **A check of the commit types.** The gate reads the tree, not the
  history, and moon keys a task's cache on its input files. A check
  that a commit that breaks an input is marked breaking waits on a
  later change.
- **A dependency channel for the pin.** No headwater configuration
  binds timber-action. The move of the pin to a release on timber's
  channel (`each-pin-on-main-is-on-its-dependency-channel@cb304620d069`)
  is a person's or an agent's act, until a later change gives the
  repository a channel.
