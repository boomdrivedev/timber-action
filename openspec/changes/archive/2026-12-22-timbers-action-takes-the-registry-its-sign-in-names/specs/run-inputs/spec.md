# Spec Delta

## ADDED Requirements

### Requirement: A step that gives registry is refused

Where the step gives the input `registry`, empty or not, the action SHALL
refuse the run on every event. Its words SHALL name `registry`, say to
remove it, and say that a job learns its registry from the cloud when it
signs in, which an owner names in the account's settings
(`timber-binds-the-registry-of-the-checkouts-drive`).

#### Scenario: A workflow of the major before

- **WHEN** the step gives `registry` `ghcr.io/acme/timber` on a push
- **THEN** the step fails naming `registry` and the sign-in, and nothing is sent, downloaded, written or run

#### Scenario: A variable that is not set

- **WHEN** the step gives `registry: ${{ vars.TIMBER_REGISTRY }}` on a dispatch, and no variable has that name
- **THEN** the step fails in the same words

## MODIFIED Requirements

### Requirement: The action's inputs

The action SHALL take `credentials`, `signer`, `drive`,
`registry-username`, `registry-password` and `token`. None is required by
the action's metadata. `signer` SHALL default to `main`, `drive` to
empty, the username to the run's actor, and the password and `token` to
the job's own token.

#### Scenario: The fewest inputs

- **WHEN** a dispatched job gives no input, and its sign-in names `ghcr.io/acme/timber`
- **THEN** the run signs as `main`, logs in to `ghcr.io` as the run's actor with the job's token, fetches with the job's token, and writes no credential file

#### Scenario: A publish job's inputs

- **WHEN** a job on a push gives `drive` `d1` alone
- **THEN** the run publishes to the drive `d1`, signs as `main`, and pushes each tag with the job's token

### Requirement: Every refusal comes before anything is downloaded, written or run

The action SHALL read the run's event, its inputs, the identity token's
presence, the release file, the setups' pins in `action/setups.json`
and the runner's machine before it signs in to the cloud, and SHALL sign
in before it downloads, writes or runs anything. A refusal SHALL name
what it refuses, and SHALL never print the value of a credential, a
password or a token.

#### Scenario: A wrong credential and a wrong registry

- **WHEN** `credentials` holds a line with no `=`, and the step gives `registry` too
- **THEN** the step fails before anything is sent or downloaded, and its words name no credential's value

#### Scenario: A push of another branch and a wrong credential

- **WHEN** the run's event is a push of `refs/heads/feature`, and `credentials` holds a line with no `=`
- **THEN** the step fails before anything is sent or downloaded, and its words name no credential's value

#### Scenario: A deletion and a wrong credential

- **WHEN** the run's event is a `delete` of the branch `bolt/flume-reads-its-store`, and `credentials` holds a line with no `=`
- **THEN** the step fails before anything is sent or downloaded, and its words name no credential's value

#### Scenario: Setup pins that name no proto asset for a machine

- **WHEN** `action/setups.json` names no SHA-256 of proto's `proto_cli-aarch64-unknown-linux-gnu.tar.xz`, and the dispatch names a follow, which installs no setup
- **THEN** the step fails naming `action/setups.json` before anything is sent, downloaded, written or run

## REMOVED Requirements

### Requirement: The registry names a host and a root

**Reason**: The action takes no `registry`. The sign-in's answer names the registry and the drive's path, and `cloud-sign-in` says which form it takes.
**Migration**: Remove `registry` from the step, and name `@v2`. An owner names the registry once, in the account's settings.
