## MODIFIED Requirements

### Requirement: The push installs timber as the root action does

The push action SHALL install the timber release whose tag the action's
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

- **WHEN** the release file names timber `timber-8425f0c`, and the runner is Linux on X64
- **THEN** the push downloads `timber-x86_64-linux.tar.gz` of the prerelease `timber-8425f0c` of `boomdrivedev/timber`, checks its digest, and runs that asset's `timber`

#### Scenario: The push action used at main

- **WHEN** a job uses `boomdrivedev/timber-action/push@main` while main's release file names `v0.0.0`
- **THEN** the step fails saying the tree names no timber release, and nothing is downloaded or written
