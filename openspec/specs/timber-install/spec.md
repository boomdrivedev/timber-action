# timber-install Specification

## Purpose
Installs, for one run of the action, the timber release that the action's own release names, on the runner's machine, and only an asset whose bytes the release vouched for.

## Requirements

### Requirement: The action installs the timber release its release names

The action SHALL install the timber release whose tag its tree's
release file names, a version's `v<major>.<minor>.<patch>` or a fix
build's `timber-<commit>`, from that release's asset for the runner's
machine at
`https://github.com/boomdrivedev/timber/releases/download/<tag>/<asset>`,
and run timber from it alone
(`timber-runs-in-a-ci-job-by-its-own-action`). Each of its words that
names the release SHALL name it by its tag.

#### Scenario: A release of the action on an x86_64 runner

- **WHEN** the action's release file names timber `v0.13.0`, and the runner is Linux on X64
- **THEN** the action downloads `timber-x86_64-linux.tar.gz` of the release `v0.13.0` of `boomdrivedev/timber`, and each timber command of the run is that asset's `timber`

#### Scenario: A fix build on an arm64 runner

- **WHEN** the action's release file names `timber-e6edd1c`, and the runner is Linux on ARM64
- **THEN** the action downloads `timber-aarch64-linux.tar.gz` from `https://github.com/boomdrivedev/timber/releases/download/timber-e6edd1c/`, and each timber command of the run is that asset's `timber`

#### Scenario: A fix build on a macOS runner on ARM64

- **WHEN** the action's release file names `timber-e6edd1c`, and the runner is macOS on ARM64
- **THEN** the action downloads `timber-aarch64-darwin.tar.gz` from `https://github.com/boomdrivedev/timber/releases/download/timber-e6edd1c/`, and each timber command of the run is that asset's `timber`

#### Scenario: A fix build on an x86_64 runner

- **WHEN** the action's release file names timber `timber-8425f0c`, and the runner is Linux on X64
- **THEN** the action downloads `timber-x86_64-linux.tar.gz` of the prerelease `timber-8425f0c` of `boomdrivedev/timber`, and each timber command of the run is that asset's `timber`

### Requirement: A tree that names no timber release installs nothing

Where the release file names no timber release, `v0.0.0`, or `0.0.0`
at a commit from before main pinned timber, the action SHALL fail,
saying that its tree names no timber release and that a job uses a
release tag of the action. It SHALL download nothing, write nothing and
run nothing. From the pin on, each commit that main lands names a
timber release (`action-release`).

#### Scenario: The action used at a commit from before the pin

- **WHEN** a job uses `boomdrivedev/timber-action@c96c47e040ab2cd2159077307c3cc51f1d4364dd`, whose release file names `0.0.0`
- **THEN** the step fails saying the tree names no timber release, and nothing is downloaded or written

#### Scenario: A tree whose file names v0.0.0

- **WHEN** a job uses a commit whose release file names `v0.0.0` and no digest
- **THEN** the step fails saying the tree names no timber release, and nothing is downloaded or written

#### Scenario: The action used at main

- **WHEN** a job uses `boomdrivedev/timber-action@main`
- **THEN** the action installs the timber that the commit's `action/release.json` names, checked by the digests of that file

### Requirement: The runner's machine picks the asset

The action SHALL take `timber-x86_64-linux.tar.gz` on a Linux runner on
X64 and `timber-aarch64-linux.tar.gz` on a Linux runner on ARM64
(`a-timber-release-runs-on-a-runner-with-no-nix`), and
`timber-aarch64-darwin.tar.gz` on a macOS runner on ARM64, a system that
a pool names
(`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build`). On
any other runner, macOS on X64 among them, it SHALL fail naming the
runner's system and machine, before it downloads anything.

#### Scenario: An ARM64 runner

- **WHEN** the runner is Linux on ARM64
- **THEN** the action downloads `timber-aarch64-linux.tar.gz`

#### Scenario: A macOS runner

- **WHEN** the runner is macOS on ARM64
- **THEN** the action downloads `timber-aarch64-darwin.tar.gz`

#### Scenario: A macOS runner on X64

- **WHEN** the runner is macOS on X64
- **THEN** the step fails naming macOS and X64, and nothing is downloaded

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

### Requirement: A download that fails is the step's failure

Where the asset cannot be downloaded, the action SHALL fail naming the
asset's address and the answer it got, the HTTP status or the error's
words, and SHALL run nothing.

#### Scenario: A release with no such asset

- **WHEN** the asset's address answers 404
- **THEN** the step fails naming the address and 404, and no timber runs

### Requirement: timber is installed in the run's own folder alone

The action SHALL extract timber into a folder of its own under the
runner's temporary folder, SHALL put nothing on the job's `PATH`, and
SHALL remove the folder when it ends, whatever its answer.

#### Scenario: After a run

- **WHEN** a run of the action ends, with any answer
- **THEN** the folder that held its timber no longer exists, and the job's `PATH` is as it was before the step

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
