## ADDED Requirements

### Requirement: A fix build's commit names the fix build

Given a fix build's tag `timber-<commit>`, the release script SHALL
write the release file alone, naming that tag and the SHA-256 of each
asset that the prerelease holds, for the commit that names the fix
build (`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build`),
and SHALL write no version. An asset whose download answers 404 is one
it lacks, which the script SHALL name. Any other failed download, or a
prerelease that holds no asset, SHALL fail and write nothing.

#### Scenario: timber's fix build of main 8425f0c

- **WHEN** the script is run for `timber-8425f0c`, whose prerelease holds `timber-x86_64-linux.tar.gz` and `timber-aarch64-linux.tar.gz` and no `timber-aarch64-darwin.tar.gz`
- **THEN** the release file names `timber-8425f0c` and the digest of each of the two Linux assets as downloaded, the script names `timber-aarch64-darwin.tar.gz` as one the fix build lacks, and `package.json` is unchanged

#### Scenario: A fix build with no prerelease

- **WHEN** the script is run for `timber-0000000`, which has no prerelease
- **THEN** the script fails naming each of the three assets and its 404, and writes nothing

## MODIFIED Requirements

### Requirement: A release names one timber release

A release SHALL be made from main's head for one timber release, which
the person or the job that starts it gives by its version `<x.y.z>` or
by its tag `v<x.y.z>`. Its release commit off main SHALL write the tag
`v<x.y.z>` and the SHA-256 of `timber-x86_64-linux.tar.gz`, of
`timber-aarch64-linux.tar.gz` and of `timber-aarch64-darwin.tar.gz` of
that timber release into the action's release file
(`a-release-tags-a-release-commit-off-main`), one for each runner that
the action takes. Each of the script's words that names the timber
release SHALL name it by its tag.

#### Scenario: A release for timber 0.13.0

- **WHEN** a release is started for timber `0.13.0`, whose release carries the two Linux assets and the darwin asset
- **THEN** the release commit's release file names `v0.13.0` and the digest of each of the three assets as downloaded, and main's release file is unchanged

#### Scenario: A release started by the tag

- **WHEN** a release is started for timber `v0.13.0`
- **THEN** the release commit's release file names `v0.13.0`, as when it is started for `0.13.0`

### Requirement: Main's release file names no timber release

Main's release file SHALL name the tag `v0.0.0` and no digest. `v0.0.0`
names no release
(`no-file-of-a-tree-carries-a-version`). Only a release commit off
main, or the commit that names a fix build, SHALL name a timber release.

#### Scenario: Main after a release

- **WHEN** a release has been made
- **THEN** main's release file still names `v0.0.0` and no digest, and no branch was pushed

### Requirement: A timber release without each asset the action installs makes no release

Where the timber release given is not a version `<x.y.z>`, a version's
tag `v<x.y.z>` or a fix build's tag `timber-<commit>`, where it is
`v0.0.0`, where it has no release, or where a version's release lacks
either Linux asset or the darwin asset, the release SHALL fail naming
what is wrong or missing. It SHALL commit, tag and push nothing.

#### Scenario: A timber release with no arm64 asset

- **WHEN** a release is started for timber `0.13.0`, whose release has no `timber-aarch64-linux.tar.gz`
- **THEN** the release fails naming `v0.13.0` and `timber-aarch64-linux.tar.gz`, and nothing is committed, tagged or pushed

#### Scenario: A timber release with no darwin asset

- **WHEN** a release is started for timber `0.13.0`, whose release carries both Linux assets and no `timber-aarch64-darwin.tar.gz`
- **THEN** the release fails naming `v0.13.0` and `timber-aarch64-darwin.tar.gz`, and nothing is committed, tagged or pushed

#### Scenario: A timber release of another form

- **WHEN** a release is started for timber `0.13`
- **THEN** the release fails naming `"0.13"` and each form it takes, and nothing is downloaded, committed, tagged or pushed

### Requirement: The major moves only when a caller's with: would break

The first release SHALL be `1.0.0`. Against the previous release's
`action.yml` and `push/action.yml`, a release that removes an input of
either action, makes one required or adds a required input SHALL move
the major. An action that the previous release did not hold SHALL break
no caller. Otherwise, one naming another timber release SHALL move the
minor, and any other SHALL move the patch
(`timber-runs-in-a-ci-job-by-its-own-action`). A previous release whose
release file names a version `<x.y.z>`, as the releases made before the
file named the tag do, SHALL count as naming the tag `v<x.y.z>`.

#### Scenario: A new timber release

- **WHEN** the previous release is `1.2.3` for timber `v0.13.0`, the inputs are unchanged, and a release is started for timber `0.14.0`
- **THEN** the release is `1.3.0`

#### Scenario: The same timber after a release whose file names a version

- **WHEN** the previous release is `1.0.2`, whose release file names `0.18.0`, the inputs are unchanged, and a release is started for timber `0.18.0`
- **THEN** the release is `1.0.3`, and its release file names `v0.18.0`

#### Scenario: An input removed

- **WHEN** the previous release is `1.3.0`, and main's `action.yml` no longer holds the input `signer`
- **THEN** the release is `2.0.0`

#### Scenario: An optional input added

- **WHEN** the previous release is `1.3.0` for timber `v0.14.0`, main's `action.yml` adds an input with a default, and a release is started for timber `0.14.0`
- **THEN** the release is `1.3.1`

#### Scenario: The push action's first release

- **WHEN** the previous release is `1.3.0` for timber `v0.18.0` and holds no `push/action.yml`, main's `push/action.yml` has the required inputs `checkout` and `registry`, and a release is started for timber `0.18.0`
- **THEN** the release is `1.3.1`

#### Scenario: An input of the push action removed

- **WHEN** the previous release is `1.4.0`, its `push/action.yml` holds the input `registry-username`, and main's no longer does
- **THEN** the release is `2.0.0`
