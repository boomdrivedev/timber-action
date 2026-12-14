# action-release Specification

## Purpose
Makes each release of the action. A release names one timber release and the digest of each of its Linux assets. Its version and its major tag move only as the rules for a caller's `uses:` and `with:` allow.

## Requirements

### Requirement: A release names one timber release

A release SHALL be made from main's head for one timber version, which
the person or the job that starts it gives. Its release commit off main
SHALL write that version and the SHA-256 of `timber-x86_64-linux.tar.gz`
and of `timber-aarch64-linux.tar.gz` of that timber release into the
action's release file (`a-release-tags-a-release-commit-off-main`).

#### Scenario: A release for timber 0.13.0

- **WHEN** a release is started for timber `0.13.0`, whose release carries both Linux assets
- **THEN** the release commit's release file names `0.13.0` and the digest of each asset as downloaded, and main's release file is unchanged

### Requirement: Main's release file names no timber release

Main's release file SHALL name version `0.0.0` and no digest
(`main-names-version-0-0-0`). Only a release commit off main SHALL name
a timber release.

#### Scenario: Main after a release

- **WHEN** a release has been made
- **THEN** main's release file still names `0.0.0` and no digest, and no branch was pushed

### Requirement: A timber release without both Linux assets makes no release

Where the timber version is not `<major>.<minor>.<patch>`, where it has
no release, or where its release lacks either Linux asset, the release
SHALL fail naming what is missing. It SHALL commit, tag and push
nothing.

#### Scenario: A timber release with no arm64 asset

- **WHEN** a release is started for timber `0.13.0`, whose release has no `timber-aarch64-linux.tar.gz`
- **THEN** the release fails naming `timber-aarch64-linux.tar.gz`, and nothing is committed, tagged or pushed

### Requirement: The major moves only when a caller's with: would break

The first release SHALL be `1.0.0`. Against the previous release's
`action.yml`, a release that removes an input, makes an input required
or adds a required input SHALL move the major. Otherwise, one naming
another timber version SHALL move the minor, and any other SHALL move
the patch (`timber-runs-in-a-ci-job-by-its-own-action`).

#### Scenario: A new timber release

- **WHEN** the previous release is `1.2.3` for timber `0.13.0`, the inputs are unchanged, and a release is started for timber `0.14.0`
- **THEN** the release is `1.3.0`

#### Scenario: An input removed

- **WHEN** the previous release is `1.3.0`, and main's `action.yml` no longer holds the input `signer`
- **THEN** the release is `2.0.0`

#### Scenario: An optional input added

- **WHEN** the previous release is `1.3.0` for timber `0.14.0`, main's `action.yml` adds an input with a default, and a release is started for timber `0.14.0`
- **THEN** the release is `1.3.1`

### Requirement: A release is a tag and its major tag

A release SHALL push the tag `v<version>`, naming its release commit,
and SHALL move the tag `v<major>` to that commit. Every other tag SHALL
stay where it is.

#### Scenario: A minor release

- **WHEN** release `1.3.0` is made while `v1` names `1.2.3` and `v2` does not exist
- **THEN** `v1.3.0` and `v1` name the release commit, and `v1.2.3` still names its own

### Requirement: A release has a GitHub release

Each release SHALL make a GitHub release for its tag, whose notes name
the timber release that it installs.

#### Scenario: Release notes

- **WHEN** release `1.3.0` names timber `0.14.0`
- **THEN** the GitHub release `v1.3.0` exists, and its notes name timber `0.14.0`
