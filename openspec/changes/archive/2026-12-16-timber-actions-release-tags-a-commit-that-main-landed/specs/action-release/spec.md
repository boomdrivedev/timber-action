## ADDED Requirements

### Requirement: The release file pins one timber release

`action/release.json` SHALL name one timber version
`<major>.<minor>.<patch>` and the SHA-256 of `timber-x86_64-linux.tar.gz`
and of `timber-aarch64-linux.tar.gz` of that timber release, on main and
at each commit that main lands. Each action of the tree SHALL install
the timber release that the file names at its commit. The file is the
actions' pin of timber, never the action's version
(`no-file-of-a-tree-carries-a-version`).

#### Scenario: Main's release file

- **WHEN** main's `action/release.json` is read once this change lands
- **THEN** it names timber `0.18.0` and the SHA-256 of each Linux asset of that timber release, as `v1.0.0`'s file does

#### Scenario: A version and main at one commit

- **WHEN** timber's publish tags `v1.1.0` on a commit whose release file names timber `0.18.0`, and main is at that commit
- **THEN** a job that uses `boomdrivedev/timber-action@v1.1.0` and a job that uses `boomdrivedev/timber-action@main` each install timber `0.18.0`, checked by the file's digests

### Requirement: The pin moves by an ordinary commit

The pin SHALL move only by a commit that writes `action/release.json`
and lands on main through sluice's gate, as any commit does.
`action/scripts/pin.ts <timber version>` SHALL download both Linux
assets of that timber release and write the file, naming the version
and each asset's SHA-256 as downloaded. It SHALL write no other file,
and make no commit, tag or push. No workflow SHALL write the file.

#### Scenario: The pin moved to timber 0.19.0

- **WHEN** `node action/scripts/pin.ts 0.19.0` runs, and timber's release `v0.19.0` carries both Linux assets
- **THEN** `action/release.json` names `0.19.0` and the digest of each asset as downloaded, and no other file of the tree changes

#### Scenario: No workflow writes the pin

- **WHEN** the workflows under `.github/workflows` are read
- **THEN** none writes `action/release.json`, makes a commit or computes a version

### Requirement: A timber release without both Linux assets moves no pin

Where the timber version is not `<major>.<minor>.<patch>`, where it has
no release, or where its release lacks either Linux asset, the pin's
move SHALL fail naming what is missing. It SHALL write nothing.

#### Scenario: A timber release with no arm64 asset

- **WHEN** the pin is moved to timber `0.19.0`, whose release has no `timber-aarch64-linux.tar.gz`
- **THEN** the move fails naming `timber-aarch64-linux.tar.gz`, and `action/release.json` is unchanged

#### Scenario: A version of another form

- **WHEN** the pin is moved to `v0.19.0`
- **THEN** the move fails naming `v0.19.0` before it downloads anything, and `action/release.json` is unchanged

### Requirement: The gate holds the pin

`action:release`, a check-static task, SHALL fail where
`action/release.json` is not JSON, names a timber that is not
`<major>.<minor>.<patch>` or is `0.0.0`, lacks the SHA-256 of either
Linux asset, or names another asset. It SHALL fail where
`action/package.json` names a `version`. Each failure SHALL name the
file and what is wrong.

#### Scenario: The tree as it lands

- **WHEN** `action:release` reads main's `action/release.json` and `action/package.json`
- **THEN** it passes

#### Scenario: A release file that names no timber release

- **WHEN** `action/release.json` names `0.0.0` and no digest
- **THEN** `action:release` fails naming `action/release.json` and `0.0.0`

#### Scenario: A digest missing

- **WHEN** `action/release.json` names no digest of `timber-aarch64-linux.tar.gz`
- **THEN** `action:release` fails naming `action/release.json` and `timber-aarch64-linux.tar.gz`

#### Scenario: A version in the manifest

- **WHEN** `action/package.json` names `"version": "1.1.0"`
- **THEN** `action:release` fails naming `action/package.json` and its `version`

### Requirement: timber-action is one component of timber's policy

`.config/timber.toml` SHALL declare one component, `timber-action`, with
the tag prefix `v` and no outputs. Its paths SHALL be `action.yml`,
`*/action.yml` and `action/**`: each action's metadata, and the code and
the pin that the actions run. Its signer `main` SHALL be the workflow
identity of `.github/workflows/publish.yml` on `main`, which claims
provenance and promotions.

#### Scenario: A landing of the README alone

- **WHEN** a landing changes `README.md` alone
- **THEN** timber's publish names no version of `timber-action`, and pushes no tag

#### Scenario: A landing that changes the action

- **WHEN** a landing changes `action/src/run.ts`
- **THEN** timber's publish names a version of `timber-action`, under the prefix `v`

### Requirement: git-cliff names each version and makes no release commit

`cliff.toml` SHALL give timber's publish the rule that names each
version from the Conventional Commits since the newest tag
`v<major>.<minor>.<patch>` that the landed commit reaches. Its
`[changelog]` SHALL name no output, so the action takes no release
commit (`a-release-commit-is-an-option-that-writes-only-git-cliffs-outputs`).

#### Scenario: A version named

- **WHEN** timber's publish names a version of `timber-action`
- **THEN** it commits nothing to the tree, and the version's tag names the commit that main landed

### Requirement: Main's publish job publishes each landing

`.github/workflows/publish.yml` SHALL run on each push of `main`. Its job
`publish` SHALL be the README's publish job: the concurrency group
`timber-publish` with no cancel, `id-token`, `contents` and `packages`
written, and the one step `uses: boomdrivedev/timber-action@v1`, its
`registry` and `drive` the repository's variables `TIMBER_REGISTRY` and
`TIMBER_DRIVE`. The job SHALL give the step's `published` as its output.

#### Scenario: A landing that changes the action

- **WHEN** sluice lands a commit that changes `action/src/run.ts` on main
- **THEN** the job `publish` runs the released action, which publishes that commit and tags its version on it

#### Scenario: The job's one step

- **WHEN** `.github/workflows/publish.yml` is read
- **THEN** `publish` holds the one step `uses: boomdrivedev/timber-action@v1`, and no job of any workflow installs timber or runs a timber command

## MODIFIED Requirements

### Requirement: The major moves only when a caller's with: would break

Each version SHALL be the one timber's publish names under `cliff.toml`
from the commits since the newest release tag: a breaking change moves
the major, a feature the minor, a fix the patch, and any other makes a
prerelease of the next patch. A commit that removes an action's input,
makes one required or adds a required input SHALL be marked breaking.
One that moves the pin to another timber SHALL be a feature. No other
SHALL be marked breaking.

#### Scenario: A new timber release

- **WHEN** the newest release is `1.2.3`, and `feat(action): install timber 0.19.0` is the one commit since that touches the component
- **THEN** the version is `1.3.0`

#### Scenario: An input removed

- **WHEN** the newest release is `1.3.0`, and `feat(action)!: remove the input signer` lands
- **THEN** the version is `2.0.0`

#### Scenario: An optional input added

- **WHEN** the newest release is `1.3.0`, and `feat(action): add the input timeout, with a default` is the one commit since that touches the component
- **THEN** the version is `1.4.0`

#### Scenario: A fix

- **WHEN** the newest release is `1.3.0`, and a `fix(action)` commit is the one commit since that touches the component
- **THEN** the version is `1.3.1`

#### Scenario: Housekeeping alone

- **WHEN** the newest release is `1.3.0`, and only `chore(action)` and `test(action)` commits since touch the component
- **THEN** the version is a prerelease of `1.3.1`

### Requirement: A release is a tag and its major tag

timber's publish SHALL push the tag `v<version>`, naming the commit that
main landed (`a-versions-tag-names-the-commit-that-main-landed`). When
the version's GitHub release is published, `v<major>` SHALL move to that
commit where the release is the newest published release of its major,
and SHALL stay where it is otherwise. Every other tag SHALL stay where
it is. Main SHALL reach `v1.0.0`, the release commit made before this.

#### Scenario: A minor release made

- **WHEN** timber's publish names `1.3.0` for a landing while `v1` names `1.2.3`
- **THEN** `v1.3.0` names the landed commit, and `v1` still names `1.2.3`'s commit

#### Scenario: A minor release

- **WHEN** release `1.3.0` is made, and its GitHub release is published, while `v1` names `1.2.3` and `v2` does not exist
- **THEN** `v1.3.0` and `v1` name the landed commit, `v1.2.3` still names its own, and no `v2` is made

#### Scenario: An older release published after a newer one

- **WHEN** the GitHub release `v1.2.4` is published while `v1.3.0`'s is already published and `v1` names it
- **THEN** `v1` still names `v1.3.0`'s commit, and the run says that `v1.3.0` is the newest published release of `v1`

#### Scenario: A release published under another tag

- **WHEN** a GitHub release is published for the tag `beta`
- **THEN** the run fails naming `beta`, and no tag moves

#### Scenario: The first publish

- **WHEN** timber's first publish of the action runs
- **THEN** it counts from `v1.0.0`, which main reaches, and `v1.0.0` still names its release commit

### Requirement: A release has a GitHub release

For each release version that main's publish names, a later job of
`.github/workflows/publish.yml` SHALL make the tag's GitHub release as a
draft, whose notes name the timber release that `action/release.json`
names at the tag. It SHALL make none for a prerelease, and none where
the tag already has one. No workflow SHALL publish a release: a
maintainer publishes the draft (`marketplace-action`).

#### Scenario: Release notes

- **WHEN** main's publish names `1.3.0` for a commit whose release file names timber `0.19.0`
- **THEN** the GitHub release `v1.3.0` exists as a draft, and its notes name timber `0.19.0`

#### Scenario: A prerelease

- **WHEN** main's publish names a prerelease of `1.3.1`
- **THEN** no GitHub release is made for its tag

#### Scenario: A follow that failed

- **WHEN** main's publish names `1.3.0`, and the follow of it fails
- **THEN** the draft `v1.3.0` is made, and the job `publish` still fails

#### Scenario: The job run again

- **WHEN** the draft's job runs again for `1.3.0`, whose draft exists
- **THEN** it leaves that draft as it is, and succeeds

## REMOVED Requirements

### Requirement: A release names one timber release

**Reason**: No release commit is made off main
(`a-versions-tag-names-the-commit-that-main-landed`). Main's release
file names the timber release, and moves by an ordinary commit.

**Migration**: "The release file pins one timber release" and "The pin
moves by an ordinary commit". A maintainer moves the pin with
`node action/scripts/pin.ts <timber version>` on a branch, and lands it
through sluice.

### Requirement: Main's release file names no timber release

**Reason**: `main-names-version-0-0-0` no longer holds
(`a-version-is-timbers-name-for-a-landing-and-beta-and-stable-share-it`):
no file of the tree carries a version, and the release file is the
actions' pin of timber.

**Migration**: Main's release file names the pinned timber release, and
`boomdrivedev/timber-action@main` installs it.

### Requirement: A timber release without both Linux assets makes no release

**Reason**: No release writes the release file. The pin's move refuses
such a timber release.

**Migration**: "A timber release without both Linux assets moves no
pin".
