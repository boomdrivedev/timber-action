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

- **WHEN** the action's release file names `timber-e6edd1c`, and the runner is Linux on ARM64
- **THEN** the action downloads `timber-aarch64-linux.tar.gz` from `https://github.com/boomdrivedev/timber/releases/download/timber-e6edd1c/`, and each timber command of the run is that asset's `timber`

#### Scenario: A fix build on a macOS runner on ARM64

- **WHEN** the action's release file names `timber-e6edd1c`, and the runner is macOS on ARM64
- **THEN** the action downloads `timber-aarch64-darwin.tar.gz` from `https://github.com/boomdrivedev/timber/releases/download/timber-e6edd1c/`, and each timber command of the run is that asset's `timber`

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
