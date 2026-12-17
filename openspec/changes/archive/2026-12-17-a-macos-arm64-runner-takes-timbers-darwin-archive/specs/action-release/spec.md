## RENAMED Requirements

- FROM: `### Requirement: A timber release without both Linux assets makes no release`
- TO: `### Requirement: A timber release without each asset the action installs makes no release`

## MODIFIED Requirements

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
