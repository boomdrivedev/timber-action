## MODIFIED Requirements

### Requirement: proto is installed from the release the action pins

For the setup `proto`, the action SHALL download, from
`github.com/moonrepo/proto`, the asset of the proto release that
`action/setups.json` names, for the runner's machine:
`proto_cli-x86_64-unknown-linux-gnu.tar.xz` on Linux on X64,
`proto_cli-aarch64-unknown-linux-gnu.tar.xz` on Linux on ARM64 and
`proto_cli-aarch64-apple-darwin.tar.xz` on macOS on ARM64. It SHALL
extract `proto` and `proto-shim` into a folder of the run's own, and run
proto from there alone.

#### Scenario: An X64 runner

- **WHEN** `action/setups.json` names proto `0.63.1`, and the runner is Linux on X64
- **THEN** the action downloads `https://github.com/moonrepo/proto/releases/download/v0.63.1/proto_cli-x86_64-unknown-linux-gnu.tar.xz`, and runs the `proto` it extracts into the run's folder

#### Scenario: A macOS runner on ARM64

- **WHEN** `action/setups.json` names proto `0.63.1`, and the runner is macOS on ARM64
- **THEN** the action downloads `https://github.com/moonrepo/proto/releases/download/v0.63.1/proto_cli-aarch64-apple-darwin.tar.xz`, and runs the `proto` it extracts into the run's folder

#### Scenario: A runner whose PATH holds proto

- **WHEN** the runner's `PATH` holds a `proto` of another version
- **THEN** the action still downloads its pinned proto, and runs no `proto` from the runner's `PATH`

### Requirement: The setups' pins name proto's release with its digests

`action/setups.json` SHALL name proto's release by its version and the
SHA-256 of `proto_cli-x86_64-unknown-linux-gnu.tar.xz`, of
`proto_cli-aarch64-unknown-linux-gnu.tar.xz` and of
`proto_cli-aarch64-apple-darwin.tar.xz`. A file that names any of these
wrongly SHALL be refused, naming the file and the key, before the first
act.

#### Scenario: A proto version that is not a release

- **WHEN** `action/setups.json` names proto's version as `latest`
- **THEN** the step fails naming `action/setups.json` and proto's version, and nothing is downloaded, written or run

#### Scenario: Pins with no darwin digest

- **WHEN** `action/setups.json` names no SHA-256 of `proto_cli-aarch64-apple-darwin.tar.xz`
- **THEN** the step fails naming `action/setups.json` and `proto_cli-aarch64-apple-darwin.tar.xz`, and nothing is downloaded, written or run
