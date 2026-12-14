# Spec Delta

## ADDED Requirements

### Requirement: The action runs in a workflow dispatch or a push

The action SHALL run where the run's event is `workflow_dispatch`, the
cloud's one way to start an apply's job
(`the-cloud-reaches-github-through-the-one-boomdrive-app-in-every-stage`),
or `push`, by which main's workflow publishes a landing
(`mains-ci-job-runs-timber-follow-after-its-publish`). On any other
event it SHALL fail naming the event.

#### Scenario: A pull request

- **WHEN** the job runs on a `pull_request`
- **THEN** the step fails naming `pull_request`, and nothing is downloaded, written or run

#### Scenario: A push

- **WHEN** the job runs on a `push` of the default branch, and `drive` is `d1`
- **THEN** the run publishes the push's head, and applies nothing

### Requirement: A push publishes only the default branch

On a push, the action SHALL read the pushed ref and the repository's
default branch from the run's event file, and SHALL refuse a ref other
than `refs/heads/<default branch>`, naming the ref and the default
branch. The cloud gives `timber.publish` only for a push on the default
branch (`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity`).

#### Scenario: A push of another branch

- **WHEN** the run's event is a push of `refs/heads/feature`, and the default branch is `main`
- **THEN** the step fails naming `refs/heads/feature` and `main`, and nothing is downloaded, written or run

#### Scenario: A push of a tag

- **WHEN** the run's event is a push of `refs/tags/v1.0.0`
- **THEN** the step fails naming `refs/tags/v1.0.0`, and nothing is downloaded, written or run

### Requirement: A push names the drive by the action's drive input

On a push, the action's `drive` input SHALL name the drive by its id, of
the drive's form: letters, digits, `-` and `_`. Main's workflow names
its drive by the id that timber's setup writes into it
(`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity`). A
push with no `drive`, or with one of another form, SHALL be refused
naming `drive`.

#### Scenario: A push with no drive

- **WHEN** the run's event is a push of the default branch, and `drive` is empty
- **THEN** the step fails naming `drive`, and nothing is downloaded, written or run

#### Scenario: A drive of another form

- **WHEN** `drive` is `d1/../d2` on a push
- **THEN** the step fails naming `drive` and its value

### Requirement: A dispatch's drive is the dispatch's

On a dispatch, the action SHALL take the drive that the dispatch names.
Where the action's `drive` input is given and names another drive, the
action SHALL refuse the run, naming both drives.

#### Scenario: An input that names the dispatch's drive

- **WHEN** the dispatch names `drive` `d1`, and the action's `drive` is `d1`
- **THEN** the run reaches `d1`

#### Scenario: An input that names another drive

- **WHEN** the dispatch names `drive` `d1`, and the action's `drive` is `d2`
- **THEN** the step fails naming `d1` and `d2`, and nothing is downloaded, written or run

## MODIFIED Requirements

### Requirement: The job grants the identity token

The action SHALL fail, naming the permission `id-token: write`, where
the runner gives no `ACTIONS_ID_TOKEN_REQUEST_URL` or no
`ACTIONS_ID_TOKEN_REQUEST_TOKEN`. timber signs each report, each
publish's claims and each move with the job's identity
(`timber-signs-in-a-ci-job-by-its-workflow-identity`), and trades the
identity token for the drive's store
(`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity`), so
no apply or publish runs that could not sign.

#### Scenario: A job without the permission

- **WHEN** the job grants no `id-token: write`
- **THEN** the step fails naming `id-token: write`, and nothing is downloaded, written or run

#### Scenario: A publish job without the permission

- **WHEN** the run's event is a push of the default branch, and the job grants no `id-token: write`
- **THEN** the step fails naming `id-token: write`, and nothing is downloaded, written or run

### Requirement: The action's inputs

The action SHALL take `credentials`, `registry`, `signer`, `drive`,
`registry-username`, `registry-password` and `token`. Only `registry` is
required. `signer` SHALL default to `main`, `drive` to empty, the
username to the run's actor, and the password and `token` to the job's
own token.

#### Scenario: The fewest inputs

- **WHEN** a job gives `registry` `ghcr.io/acme/timber` alone
- **THEN** the run signs as `main`, logs in to `ghcr.io` as the run's actor with the job's token, fetches with the job's token, and writes no credential file

#### Scenario: A publish job's inputs

- **WHEN** a job on a push gives `registry` `ghcr.io/acme/timber` and `drive` `d1` alone
- **THEN** the run publishes to the drive `d1`, signs as `main`, and pushes each tag with the job's token

### Requirement: Every refusal comes before the first act

The action SHALL read the run's event, its inputs, the identity token's
presence, the release file and the runner's machine before it downloads,
writes or runs anything. A refusal SHALL name what it refuses, and
SHALL never print the value of a credential, a password or a token.

#### Scenario: A wrong credential and a wrong registry

- **WHEN** `credentials` holds a line with no `=`, and `registry` is wrong too
- **THEN** the step fails before anything is downloaded, and its words name no credential's value

#### Scenario: A push of another branch and a wrong credential

- **WHEN** the run's event is a push of `refs/heads/feature`, and `credentials` holds a line with no `=`
- **THEN** the step fails before anything is downloaded, and its words name no credential's value

## REMOVED Requirements

### Requirement: The action runs only in a workflow dispatch

**Reason**: The action also publishes a landing on a push of the default branch, in main's publish job (`mains-ci-job-runs-timber-follow-after-its-publish`).

**Migration**: "The action runs in a workflow dispatch or a push" holds the events the action runs on. A dispatch's job needs no change.
