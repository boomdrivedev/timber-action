## MODIFIED Requirements

### Requirement: The action installs the timber release its release names

The action SHALL install the timber release whose tag its tree's
release file names, a version's `v<major>.<minor>.<patch>` or a fix
build's `timber-<commit>`, from that release's asset for the runner's
machine on `github.com/boomdrivedev/timber`, and run timber from it
alone (`timber-runs-in-a-ci-job-by-its-own-action`).

#### Scenario: A release of the action on an x86_64 runner

- **WHEN** the action's release file names timber `v0.13.0`, and the runner is Linux on X64
- **THEN** the action downloads `timber-x86_64-linux.tar.gz` of the release `v0.13.0` of `boomdrivedev/timber`, and each timber command of the run is that asset's `timber`

#### Scenario: A fix build on an arm64 runner

- **WHEN** the action's release file names `timber-09e0fce`, and the runner is Linux on ARM64
- **THEN** the action downloads `timber-aarch64-linux.tar.gz` from `https://github.com/boomdrivedev/timber/releases/download/timber-09e0fce/`, and each timber command of the run is that asset's `timber`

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
