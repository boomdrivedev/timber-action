# Spec Delta

## MODIFIED Requirements

### Requirement: The action's inputs

The action SHALL take `credentials`, `signer`, `drive`,
`registry-username`, `registry-password`, `token` and `github-token`.
None is required by the action's metadata. `signer` SHALL default to
`main`, `drive` to empty, the username to the run's actor, and the
password, `token` and `github-token` to the job's own token.

#### Scenario: The fewest inputs

- **WHEN** a dispatched job gives no input, and its sign-in names `ghcr.io/acme/timber`
- **THEN** the run signs as `main`, logs in to `ghcr.io` as the run's actor with the job's token, fetches with the job's token, and writes no credential file

#### Scenario: A publish job's inputs

- **WHEN** a job on a push gives `drive` `d1` alone
- **THEN** the run publishes to the drive `d1`, signs as `main`, and pushes each tag with the job's token

#### Scenario: A checkout's token of its own

- **WHEN** a step gives `token` a token of a GitHub App and no `github-token`, and its sign-in names the cloud's own registry
- **THEN** the run fetches with the App's token, and logs in to `ghcr.io` with the job's own token

## ADDED Requirements

### Requirement: The job's own token is not empty

An empty `github-token` SHALL be refused naming `github-token`, before
anything is sent, downloaded, written or run.

#### Scenario: An empty token

- **WHEN** the step gives `github-token` as an empty text
- **THEN** the step fails naming `github-token`, and nothing is sent, downloaded, written or run
