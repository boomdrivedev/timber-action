# Spec Delta

## MODIFIED Requirements

### Requirement: The major moves only when a caller's with: would break

The first release SHALL be `1.0.0`. Against the previous release's
`action.yml` and `push/action.yml`, a release that removes an input of
either action, makes one required or adds a required input SHALL move
the major. An action that the previous release did not hold SHALL break
no caller. Otherwise, one naming another timber version SHALL move the
minor, and any other SHALL move the patch
(`timber-runs-in-a-ci-job-by-its-own-action`).

#### Scenario: A new timber release

- **WHEN** the previous release is `1.2.3` for timber `0.13.0`, the inputs are unchanged, and a release is started for timber `0.14.0`
- **THEN** the release is `1.3.0`

#### Scenario: An input removed

- **WHEN** the previous release is `1.3.0`, and main's `action.yml` no longer holds the input `signer`
- **THEN** the release is `2.0.0`

#### Scenario: An optional input added

- **WHEN** the previous release is `1.3.0` for timber `0.14.0`, main's `action.yml` adds an input with a default, and a release is started for timber `0.14.0`
- **THEN** the release is `1.3.1`

#### Scenario: The push action's first release

- **WHEN** the previous release is `1.3.0` for timber `0.18.0` and holds no `push/action.yml`, main's `push/action.yml` has the required inputs `checkout` and `registry`, and a release is started for timber `0.18.0`
- **THEN** the release is `1.3.1`

#### Scenario: An input of the push action removed

- **WHEN** the previous release is `1.4.0`, its `push/action.yml` holds the input `registry-username`, and main's no longer does
- **THEN** the release is `2.0.0`

## ADDED Requirements

### Requirement: Both actions install one release's timber

A release SHALL release the root's action and the push action from one
release commit, and both SHALL install the timber release that its one
release file names. A release SHALL write no file of its own for the
push action.

#### Scenario: A release for timber 0.18.0

- **WHEN** release `1.3.1` is made for timber `0.18.0`
- **THEN** `boomdrivedev/timber-action@v1.3.1` and `boomdrivedev/timber-action/push@v1.3.1` each install timber `0.18.0`, checked by the digests of the one release file
