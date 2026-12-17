# action-release Specification

## Purpose
Makes each release of the action. A release names one timber release and the digest of each of its Linux assets. Its version and its major tag move only as the rules for a caller's `uses:` and `with:` allow.

## Requirements

### Requirement: A release names one timber release

A release SHALL be made from main's head for one timber version, which
the person or the job that starts it gives. Its release commit off main
SHALL write that version and the SHA-256 of
`timber-x86_64-linux.tar.gz`, of `timber-aarch64-linux.tar.gz` and of
`timber-aarch64-darwin.tar.gz` of that timber release into the action's
release file (`a-release-tags-a-release-commit-off-main`), one for each
runner that the action takes.

#### Scenario: A release for timber 0.13.0

- **WHEN** a release is started for timber `0.13.0`, whose release carries the two Linux assets and the darwin asset
- **THEN** the release commit's release file names `0.13.0` and the digest of each of the three assets as downloaded, and main's release file is unchanged

### Requirement: Main's release file names no timber release

Main's release file SHALL name version `0.0.0` and no digest
(`main-names-version-0-0-0`). Only a release commit off main SHALL name
a timber release.

#### Scenario: Main after a release

- **WHEN** a release has been made
- **THEN** main's release file still names `0.0.0` and no digest, and no branch was pushed

### Requirement: A timber release without each asset the action installs makes no release

Where the timber version is not `<major>.<minor>.<patch>`, where it has
no release, or where its release lacks either Linux asset or the darwin
asset, the release SHALL fail naming what is missing. It SHALL commit,
tag and push nothing.

#### Scenario: A timber release with no arm64 asset

- **WHEN** a release is started for timber `0.13.0`, whose release has no `timber-aarch64-linux.tar.gz`
- **THEN** the release fails naming `timber-aarch64-linux.tar.gz`, and nothing is committed, tagged or pushed

#### Scenario: A timber release with no darwin asset

- **WHEN** a release is started for timber `0.13.0`, whose release carries both Linux assets and no `timber-aarch64-darwin.tar.gz`
- **THEN** the release fails naming `timber-aarch64-darwin.tar.gz`, and nothing is committed, tagged or pushed

### Requirement: The major moves only when a caller's with: would break

The first release SHALL be `1.0.0`. Against the previous release's
`action.yml` and `push/action.yml`, a release that removes an input of
either action, makes one required or adds a required input SHALL move
the major. An action that the previous release did not hold SHALL break
no caller. Otherwise, one naming another timber version SHALL move the
minor, and any other SHALL move the patch
(`timber-runs-in-a-ci-job-by-its-own-action`).

#### Scenario: A new timber release

- **WHEN** the previous release is `1.2.3` for timber `0.13.0`, the inputs are unchanged, and a release is started for timber `0.14.0`
- **THEN** the release is `1.3.0`

#### Scenario: An input removed

- **WHEN** the previous release is `1.3.0`, and main's `action.yml` no longer holds the input `signer`
- **THEN** the release is `2.0.0`

#### Scenario: An optional input added

- **WHEN** the previous release is `1.3.0` for timber `0.14.0`, main's `action.yml` adds an input with a default, and a release is started for timber `0.14.0`
- **THEN** the release is `1.3.1`

#### Scenario: The push action's first release

- **WHEN** the previous release is `1.3.0` for timber `0.18.0` and holds no `push/action.yml`, main's `push/action.yml` has the required inputs `checkout` and `registry`, and a release is started for timber `0.18.0`
- **THEN** the release is `1.3.1`

#### Scenario: An input of the push action removed

- **WHEN** the previous release is `1.4.0`, its `push/action.yml` holds the input `registry-username`, and main's no longer does
- **THEN** the release is `2.0.0`

### Requirement: A release is a tag and its major tag

A release SHALL push the tag `v<version>`, naming its release commit.
When the release's GitHub release is published, `v<major>` SHALL move
to that commit where the release is the newest published release of its
major, and SHALL stay where it is otherwise. Every other tag SHALL stay
where it is.

#### Scenario: A minor release made

- **WHEN** release `1.3.0` is made while `v1` names `1.2.3`
- **THEN** `v1.3.0` names the release commit, and `v1` still names `1.2.3`'s commit

#### Scenario: A minor release

- **WHEN** release `1.3.0` is made, and its GitHub release is published, while `v1` names `1.2.3` and `v2` does not exist
- **THEN** `v1.3.0` and `v1` name the release commit, `v1.2.3` still names its own, and no `v2` is made

#### Scenario: An older release published after a newer one

- **WHEN** the GitHub release `v1.2.4` is published while `v1.3.0`'s is already published and `v1` names it
- **THEN** `v1` still names `v1.3.0`'s commit, and the run says that `v1.3.0` is the newest published release of `v1`

#### Scenario: A release published under another tag

- **WHEN** a GitHub release is published for the tag `beta`
- **THEN** the run fails naming `beta`, and no tag moves

### Requirement: A release has a GitHub release

Each release SHALL make a GitHub release for its tag, as a draft, whose
notes name the timber release that it installs. The release SHALL
publish no GitHub release: a maintainer publishes the draft
(`marketplace-action`).

#### Scenario: Release notes

- **WHEN** release `1.3.0` names timber `0.14.0`
- **THEN** the GitHub release `v1.3.0` exists as a draft, and its notes name timber `0.14.0`

### Requirement: Both actions install one release's timber

A release SHALL release the root's action and the push action from one
release commit, and both SHALL install the timber release that its one
release file names. A release SHALL write no file of its own for the
push action.

#### Scenario: A release for timber 0.18.0

- **WHEN** release `1.3.1` is made for timber `0.18.0`
- **THEN** `boomdrivedev/timber-action@v1.3.1` and `boomdrivedev/timber-action/push@v1.3.1` each install timber `0.18.0`, checked by the digests of the one release file
