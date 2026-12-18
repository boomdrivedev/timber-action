## ADDED Requirements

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

## MODIFIED Requirements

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

## RENAMED Requirements

- FROM: `### Requirement: Main's release file names no timber release`
- TO: `### Requirement: Main's release file names no timber release, or a stuck release's fix build`
