# Spec Delta

## MODIFIED Requirements

### Requirement: Every refusal comes before the first act

The action SHALL read the run's event, its inputs, the identity token's
presence, the release file, the shell's pins in `action/shell.json` and
the runner's machine before it downloads, writes or runs anything. A
refusal SHALL name what it refuses, and SHALL never print the value of
a credential, a password or a token.

#### Scenario: A wrong credential and a wrong registry

- **WHEN** `credentials` holds a line with no `=`, and `registry` is wrong too
- **THEN** the step fails before anything is downloaded, and its words name no credential's value

#### Scenario: A push of another branch and a wrong credential

- **WHEN** the run's event is a push of `refs/heads/feature`, and `credentials` holds a line with no `=`
- **THEN** the step fails before anything is downloaded, and its words name no credential's value

#### Scenario: Shell pins that name no Nix tarball for a machine

- **WHEN** `action/shell.json` names no SHA-256 of Nix's `aarch64-linux` tarball, and the dispatch names a follow, which enters no shell
- **THEN** the step fails naming `action/shell.json` before anything is downloaded, written or run
