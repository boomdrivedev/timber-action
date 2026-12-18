# action-release Specification

## Purpose
Makes each release of the action. A release names one timber release and the digest of each of its Linux assets. Its version and its major tag move only as the rules for a caller's `uses:` and `with:` allow.

## Requirements

### Requirement: A release names one timber release

A release SHALL be made from main's head for one timber release, given
by its version `<x.y.z>` or its tag `v<x.y.z>`. Its release commit off
main SHALL write the tag `v<x.y.z>` and the SHA-256 of
`timber-x86_64-linux.tar.gz`, `timber-aarch64-linux.tar.gz` and
`timber-aarch64-darwin.tar.gz` of that release into the release file
(`a-release-tags-a-release-commit-off-main`). The script's words SHALL
name the timber release by its tag.

#### Scenario: A release for timber 0.13.0

- **WHEN** a release is started for timber `0.13.0`, whose release carries the two Linux assets and the darwin asset
- **THEN** the release commit's release file names `v0.13.0` and the digest of each of the three assets as downloaded, and main's release file is unchanged

#### Scenario: A release started by the tag

- **WHEN** a release is started for timber `v0.13.0`
- **THEN** the release commit's release file names `v0.13.0`, as when it is started for `0.13.0`

### Requirement: Main's release file names no timber release, or a stuck release's fix build

Main's release file SHALL name the tag `v0.0.0` and no digest, which
names no release (`no-file-of-a-tree-carries-a-version`), while no
stuck release's fix build is named. The commit that names a fix build
SHALL land on main, and main's file SHALL then name its tag and the
SHA-256 of each archive it holds
(`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build`,
points 4 and 6). Only a release commit off main, or the commit that
names a fix build, SHALL name a timber release.

#### Scenario: Main after a release

- **WHEN** a release has been made
- **THEN** main's release file is as it was before the release, and no branch was pushed

#### Scenario: Main names timber's fix build of main 2cbefac

- **WHEN** timber's releases are stuck, and the commit that names `timber-2cbefac` lands on main
- **THEN** main's release file names `timber-2cbefac` and the digests of `timber-x86_64-linux.tar.gz` and `timber-aarch64-linux.tar.gz` as the release script wrote them, and no digest of `timber-aarch64-darwin.tar.gz`, which the fix build lacks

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
(`timber-runs-in-a-ci-job-by-its-own-action`).

#### Scenario: A new timber release

- **WHEN** the previous release is `1.2.3` for timber `v0.13.0`, the inputs are unchanged, and a release is started for timber `0.14.0`
- **THEN** the release is `1.3.0`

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

### Requirement: A previous release's file names its tag in either form

A previous release whose release file names a version `<x.y.z>`, as the
releases made before the file named the tag do, SHALL count as naming
the tag `v<x.y.z>`.

#### Scenario: The same timber after a release whose file names a version

- **WHEN** the previous release is `1.0.2`, whose release file names `0.18.0`, the inputs are unchanged, and a release is started for timber `0.18.0`
- **THEN** the release is `1.0.3`, and its release file names `v0.18.0`

### Requirement: The next version's release replaces a fix build on main

Once a release of the action names a timber version after the fix
build that main's release file names, a commit that lands through the
gate SHALL put the tag `v0.0.0` and no digest back in main's release
file, as the claim's point 7 removes the policy's entry
(`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build`). The
release itself SHALL push no branch.

#### Scenario: A release while main names a fix build

- **WHEN** main's release file names `timber-2cbefac`, and a release of the action is made for timber's next version
- **THEN** the release commit off main names that version's tag and the digest of each of its three assets, main's release file still names `timber-2cbefac`, and no branch was pushed

#### Scenario: The commit after that release

- **WHEN** the release of the action for timber's next version has been made, and a commit that puts `v0.0.0` back lands through the gate
- **THEN** main's release file names `v0.0.0` and no digest, and the action at main installs nothing
