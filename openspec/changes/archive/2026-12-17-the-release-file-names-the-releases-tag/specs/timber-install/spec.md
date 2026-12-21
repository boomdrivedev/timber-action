## ADDED Requirements

### Requirement: The release file names the release's tag

The release file's `timber` SHALL name the tag of timber's release: a
version's `v<x.y.z>`, or a fix build's `timber-<commit>` of 7 to 40
lowercase hexadecimal digits
(`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build`). Where
it is any other value, or missing, the action SHALL fail naming what
the file holds, before it downloads, writes or runs anything.

#### Scenario: A version's tag

- **WHEN** the release file's `timber` is `v0.18.0`
- **THEN** the action reads the release tagged `v0.18.0`

#### Scenario: A fix build's tag

- **WHEN** the release file's `timber` is `timber-8425f0c`
- **THEN** the action reads the prerelease tagged `timber-8425f0c`

#### Scenario: A bare version

- **WHEN** the release file's `timber` is `0.18.0`
- **THEN** the step fails naming `"0.18.0"` and the two forms of a tag, and nothing is downloaded or written

## MODIFIED Requirements

### Requirement: The action installs the timber release its release names

The action SHALL install the timber release whose tag its tree's
release file names, from that release's asset for the runner's machine
at `https://github.com/boomdrivedev/timber/releases/download/<tag>/<asset>`,
and run timber from it alone
(`timber-runs-in-a-ci-job-by-its-own-action`). Each of its words that
names the release SHALL name it by its tag.

#### Scenario: A release of the action on an x86_64 runner

- **WHEN** the action's release file names timber `v0.13.0`, and the runner is Linux on X64
- **THEN** the action downloads `timber-x86_64-linux.tar.gz` of the release `v0.13.0` of `boomdrivedev/timber`, and each timber command of the run is that asset's `timber`

#### Scenario: A fix build on an x86_64 runner

- **WHEN** the action's release file names timber `timber-8425f0c`, and the runner is Linux on X64
- **THEN** the action downloads `timber-x86_64-linux.tar.gz` of the prerelease `timber-8425f0c` of `boomdrivedev/timber`, and each timber command of the run is that asset's `timber`

### Requirement: A tree that names no timber release installs nothing

Where the release file names the tag `v0.0.0`, as main's tree does, the
action SHALL fail, saying that its tree names no timber release and
that a job uses a release tag of the action. It SHALL download nothing,
write nothing and run nothing.

#### Scenario: The action used at main

- **WHEN** a job uses `boomdrivedev/timber-action@main`, whose release file names `v0.0.0`
- **THEN** the step fails saying the tree names no timber release, and nothing is downloaded or written

### Requirement: An asset runs only once its digest matches the release's

The action SHALL compute the SHA-256 of the downloaded asset, and
SHALL extract and run it only where the digest equals the one that the
release file names for that asset. Where they differ, it SHALL fail
naming the asset, the release's tag and both digests, and extract
nothing. Where the release file names no digest of the runner's asset,
it SHALL fail naming the asset and the release's tag, before it
downloads anything.

#### Scenario: An asset replaced after the release

- **WHEN** the downloaded `timber-x86_64-linux.tar.gz` has a digest other than the one the release file names for it
- **THEN** the step fails naming the asset, the release's tag, the digest the release names and the digest downloaded, and no timber is extracted or run

#### Scenario: A fix build with no archive for the runner

- **WHEN** the release file names `timber-8425f0c` with digests of the two Linux archives alone, and the runner is macOS on ARM64
- **THEN** the step fails naming `timber-aarch64-darwin.tar.gz` and `timber-8425f0c`, and nothing is downloaded
