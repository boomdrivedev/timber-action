# timber-install Specification

## Purpose
Installs, for one run of the action, the timber release that the action's own release names, on the runner's machine, and only an asset whose bytes the release vouched for.

## Requirements

### Requirement: The action installs the timber release its release names

The action SHALL install the timber release whose version its tree's
release file names, from that release's asset for the runner's machine
on `github.com/boomdrivedev/timber`, and run timber from it alone
(`timber-runs-in-a-ci-job-by-its-own-action`).

#### Scenario: A release of the action on an x86_64 runner

- **WHEN** the action's release file names timber `0.13.0`, and the runner is Linux on X64
- **THEN** the action downloads `timber-x86_64-linux.tar.gz` of the release `v0.13.0` of `boomdrivedev/timber`, and each timber command of the run is that asset's `timber`

### Requirement: A tree that names no timber release installs nothing

Where the release file names version `0.0.0`, as a commit from before
main pinned timber does, the action SHALL fail, saying that its tree
names no timber release and that a job uses a release tag of the action.
It SHALL download nothing, write nothing and run nothing. From the pin
on, each commit that main lands names a timber release
(`action-release`).

#### Scenario: The action used at a commit from before the pin

- **WHEN** a job uses `boomdrivedev/timber-action@c96c47e040ab2cd2159077307c3cc51f1d4364dd`, whose release file names `0.0.0`
- **THEN** the step fails saying the tree names no timber release, and nothing is downloaded or written

#### Scenario: The action used at main

- **WHEN** a job uses `boomdrivedev/timber-action@main`, whose release file names timber `0.18.0`
- **THEN** the action installs timber `0.18.0`, checked by the digests of that file

### Requirement: The runner's machine picks the asset

The action SHALL take `timber-x86_64-linux.tar.gz` on a Linux runner on
X64 and `timber-aarch64-linux.tar.gz` on a Linux runner on ARM64
(`a-timber-release-runs-on-a-runner-with-no-nix`). On any other runner
it SHALL fail naming the runner's system and machine, before it
downloads anything.

#### Scenario: An ARM64 runner

- **WHEN** the runner is Linux on ARM64
- **THEN** the action downloads `timber-aarch64-linux.tar.gz`

#### Scenario: A macOS runner

- **WHEN** the runner is macOS on ARM64
- **THEN** the step fails naming macOS and ARM64, and nothing is downloaded

### Requirement: An asset runs only once its digest matches the release's

The action SHALL compute the SHA-256 of the downloaded asset, and
SHALL extract and run it only where the digest equals the one that the
release file names for that asset. Where they differ, it SHALL fail
naming the asset and both digests, and extract nothing.

#### Scenario: An asset replaced after the release

- **WHEN** the downloaded `timber-x86_64-linux.tar.gz` has a digest other than the one the release file names for it
- **THEN** the step fails naming the asset, the digest the release names and the digest downloaded, and no timber is extracted or run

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
