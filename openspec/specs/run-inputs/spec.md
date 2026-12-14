# run-inputs Specification

## Purpose
What the action reads before it acts: the run's workflow dispatch, its own inputs and the runner's identity token, each refused before anything is downloaded, written or run.

## Requirements

### Requirement: The action runs only in a workflow dispatch

The action SHALL run only where the run's event is `workflow_dispatch`,
the cloud's one way to start the job
(`the-cloud-reaches-github-through-the-one-boomdrive-app-in-every-stage`).
On any other event it SHALL fail naming the event.

#### Scenario: A push

- **WHEN** the job runs on a `push`
- **THEN** the step fails naming `push`, and nothing is downloaded, written or run

### Requirement: The dispatch names the drive

The dispatch's inputs SHALL name the drive by its id in `drive`, of the
drive's form: letters, digits, `-` and `_`
(`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity`). A
dispatch with no `drive`, or with one of another form, SHALL be refused
naming `drive`.

#### Scenario: No drive

- **WHEN** the dispatch's inputs name `environment` and no `drive`
- **THEN** the step fails naming `drive`, and nothing is downloaded, written or run

#### Scenario: A drive of another form

- **WHEN** the dispatch's `drive` is `d1/../d2`
- **THEN** the step fails naming `drive` and its value

### Requirement: The dispatch names an environment or an after channel

The dispatch's inputs SHALL name exactly one of `environment`, the
environment to apply, and `after`, the channel that an `after` makes, to
follow. Both, or neither, SHALL be refused naming the two inputs.

#### Scenario: An environment

- **WHEN** the dispatch names `drive` `d1` and `environment` `production`
- **THEN** the run applies `production` and follows nothing

#### Scenario: Both

- **WHEN** the dispatch names both `environment` and `after`
- **THEN** the step fails naming `environment` and `after`, and nothing is downloaded, written or run

### Requirement: The dispatch may name the component

Where the dispatch's inputs name `component`, the action SHALL hand it
to timber as the component of the environment or the channel. Where
they name none, it SHALL hand none, and timber finds the one component.

#### Scenario: Two components

- **WHEN** the dispatch names `component` `web` and `environment` `production`
- **THEN** timber is asked for `production` of `web`

### Requirement: A name is one word

Each of `environment`, `after` and `component` that the dispatch names
SHALL be non-empty and hold no whitespace and no control character.
Any other value SHALL be refused naming the input.

#### Scenario: A name with a line break

- **WHEN** the dispatch's `environment` holds a line break
- **THEN** the step fails naming `environment`, and nothing is downloaded, written or run

### Requirement: The job grants the identity token

The action SHALL fail, naming the permission `id-token: write`, where
the runner gives no `ACTIONS_ID_TOKEN_REQUEST_URL` or no
`ACTIONS_ID_TOKEN_REQUEST_TOKEN`. timber signs the report and each move
with the job's identity
(`timber-signs-in-a-ci-job-by-its-workflow-identity`), so no apply runs
that could not sign its report.

#### Scenario: A job without the permission

- **WHEN** the job grants no `id-token: write`
- **THEN** the step fails naming `id-token: write`, and nothing is downloaded, written or run

### Requirement: The action's inputs

The action SHALL take `credentials`, `registry`, `signer`,
`registry-username`, `registry-password` and `token`. Only `registry` is
required. `signer` SHALL default to `main`, the username to the run's
actor, and the password and `token` to the job's own token.

#### Scenario: The fewest inputs

- **WHEN** a job gives `registry` `ghcr.io/acme/timber` alone
- **THEN** the run signs as `main`, logs in to `ghcr.io` as the run's actor with the job's token, fetches with the job's token, and writes no credential file

### Requirement: The registry names a host and a root

`registry` SHALL be a registry's host followed by a root's path,
`<host>/<root>`, as timber's `[store] registry` reads it. Any other value
SHALL be refused naming `registry` and its value.

#### Scenario: A host alone

- **WHEN** `registry` is `ghcr.io`
- **THEN** the step fails naming `registry` and `ghcr.io`, and nothing is downloaded, written or run

### Requirement: The signer is one word

`signer` SHALL be non-empty and hold no whitespace and no control
character. Any other value SHALL be refused naming `signer`.

#### Scenario: An empty signer

- **WHEN** `signer` is given as an empty line
- **THEN** the step fails naming `signer`

### Requirement: Every refusal comes before the first act

The action SHALL read the dispatch, its inputs, the identity token's
presence, the release file and the runner's machine before it downloads,
writes or runs anything. A refusal SHALL name what it refuses, and
SHALL never print the value of a credential, a password or a token.

#### Scenario: A wrong credential and a wrong registry

- **WHEN** `credentials` holds a line with no `=`, and `registry` is wrong too
- **THEN** the step fails before anything is downloaded, and its words name no credential's value
