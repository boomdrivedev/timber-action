# Spec Delta

## ADDED Requirements

### Requirement: Every refusal comes before anything is downloaded, written or run

The action SHALL read the run's event, its inputs, the identity token's
presence, the release file, the setups' pins in `action/setups.json`
and the runner's machine before it downloads, writes or runs anything.
A refusal SHALL name what it refuses, and SHALL never print the value of
a credential, a password or a token.

#### Scenario: A wrong credential and a wrong registry

- **WHEN** `credentials` holds a line with no `=`, and `registry` is wrong too
- **THEN** the step fails before anything is downloaded, and its words name no credential's value

#### Scenario: A push of another branch and a wrong credential

- **WHEN** the run's event is a push of `refs/heads/feature`, and `credentials` holds a line with no `=`
- **THEN** the step fails before anything is downloaded, and its words name no credential's value

#### Scenario: Setup pins that name no proto asset for a machine

- **WHEN** `action/setups.json` names no SHA-256 of proto's `proto_cli-aarch64-unknown-linux-gnu.tar.xz`, and the dispatch names a follow, which installs no setup
- **THEN** the step fails naming `action/setups.json` before anything is downloaded, written or run

## REMOVED Requirements

### Requirement: Every refusal comes before the first act

**Reason**: It read the shell's pins in `action/shell.json`, which go
with the devenv shell, and its scenario refused a pin of Nix.

**Migration**: "Every refusal comes before anything is downloaded,
written or run" reads the setups' pins in `action/setups.json` in their
place.
