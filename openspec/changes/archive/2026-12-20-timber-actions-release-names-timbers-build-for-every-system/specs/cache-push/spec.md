## MODIFIED Requirements

### Requirement: Every refusal of the push comes before its first act

The push action SHALL read its inputs, the release file and the runner's
machine before it downloads, writes or runs anything. A refusal SHALL
name what it refuses, and SHALL never print the password's value.

#### Scenario: An empty checkout and a wrong registry

- **WHEN** `checkout` is empty, and `registry` is `ghcr.io`
- **THEN** the step fails before anything is downloaded, written or run, and its words name no password

#### Scenario: A macOS runner

- **WHEN** the runner is macOS on X64
- **THEN** the step fails naming macOS and X64, and nothing is downloaded

### Requirement: The push installs timber as the root action does

The push action SHALL install the timber release that the action's
release file names, from its asset for the runner's machine, only where
the asset's SHA-256 equals the release file's, into a folder of its own
run, and SHALL put nothing on the job's `PATH`, as `timber-install`
holds for the root action.

#### Scenario: A release on an x86_64 runner

- **WHEN** the release file names timber `v0.18.0`, and the runner is Linux on X64
- **THEN** the push downloads `timber-x86_64-linux.tar.gz` of the release `v0.18.0` of `boomdrivedev/timber`, checks its digest, and runs that asset's `timber`

#### Scenario: A release on a macOS runner on ARM64

- **WHEN** the release file names timber `v0.18.0`, and the runner is macOS on ARM64, as sluice's pool `macos-15` is
- **THEN** the push downloads `timber-aarch64-darwin.tar.gz` of the release `v0.18.0` of `boomdrivedev/timber`, checks its digest, and runs that asset's `timber`

#### Scenario: A fix build on an x86_64 runner

- **WHEN** the release file names `timber-e6edd1c`, and the runner is Linux on X64
- **THEN** the push downloads `timber-x86_64-linux.tar.gz` of the prerelease `timber-e6edd1c` of `boomdrivedev/timber`, checks its digest, and runs that asset's `timber`

#### Scenario: The push action used at a commit from before the pin

- **WHEN** a job uses `boomdrivedev/timber-action/push@b086a8d76c96fe191a9bb26cb4c61a6ac793c6b3`, whose release file names `0.0.0`
- **THEN** the step fails saying the tree names no timber release, and nothing is downloaded or written

#### Scenario: The push action used at main

- **WHEN** a job uses `boomdrivedev/timber-action/push@main`
- **THEN** the push installs the timber that the commit's `action/release.json` names, checked by the digests of that file
