## MODIFIED Requirements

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
