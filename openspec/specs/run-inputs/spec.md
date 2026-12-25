# run-inputs Specification

## Purpose
What the action reads before it acts: the run's workflow dispatch, its own inputs and the runner's identity token, each refused before anything is downloaded, written or run.

## Requirements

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

Each of `environment`, `channel`, `after` and `component` that the
dispatch names SHALL be non-empty and hold no whitespace and no control
character. Any other value SHALL be refused naming the input.

#### Scenario: A name with a line break

- **WHEN** the dispatch's `environment` holds a line break
- **THEN** the step fails naming `environment`, and nothing is downloaded, written or run

#### Scenario: A channel with a space

- **WHEN** the dispatch's `channel` is `alpha/a bolt`
- **THEN** the step fails naming `channel`, and nothing is downloaded, written or run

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

### Requirement: The signer is one word

`signer` SHALL be non-empty and hold no whitespace and no control
character. Any other value SHALL be refused naming `signer`.

#### Scenario: An empty signer

- **WHEN** `signer` is given as an empty line
- **THEN** the step fails naming `signer`

### Requirement: The action runs in each event of the one timber workflow

The action SHALL run where the run's event is one that starts the one
timber workflow
(`every-merge-and-each-deploy-runs-one-timber-workflow`):
`workflow_dispatch`, the cloud's one way to start an apply's job
(`the-cloud-reaches-github-through-the-one-boomdrive-app-in-every-stage`),
`push`, by which a merge publishes, or `delete`, by which a deleted
branch closes. On any other event it SHALL fail naming the event.

#### Scenario: A pull request

- **WHEN** the job runs on a `pull_request`
- **THEN** the step fails naming `pull_request`, and nothing is downloaded, written or run

#### Scenario: A push

- **WHEN** the job runs on a `push` of the default branch, and `drive` is `d1`
- **THEN** the run publishes the push's head, and applies nothing

#### Scenario: A deletion

- **WHEN** the job runs on a `delete` of the branch `bolt/flume-reads-its-store`, and `drive` is `d1`
- **THEN** the run closes the branch, and publishes and applies nothing

### Requirement: A push publishes the pushed branch

On a push, the action SHALL read the pushed ref from the run's event
file, and SHALL publish the branch that a ref `refs/heads/<branch>`
names, whichever branch it is. timber judges whether that branch's
merge publishes (`a-tools-action-reads-the-policy-from-the-tool`,
`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity`). A
ref of another form, a tag's among them, SHALL be refused naming the
ref.

#### Scenario: A push of a bolt's branch

- **WHEN** the run's event is a push of `refs/heads/bolt/flume-reads-its-store`, and the default branch is `main`
- **THEN** the run publishes the branch `bolt/flume-reads-its-store`

#### Scenario: A push of another branch

- **WHEN** the run's event is a push of `refs/heads/feature`, and the default branch is `main`
- **THEN** the run publishes the branch `feature`, and timber answers whether its merge publishes

#### Scenario: A push of a tag

- **WHEN** the run's event is a push of `refs/tags/v1.0.0`
- **THEN** the step fails naming `refs/tags/v1.0.0`, and nothing is downloaded, written or run

#### Scenario: A push with no ref

- **WHEN** the run's event is a push whose event file names no `ref`
- **THEN** the step fails naming the push's ref, and nothing is downloaded, written or run

### Requirement: A push or a deleted branch names the drive by the action's drive input

On a push or a deleted branch, the action's `drive` input SHALL name
the drive by its id, of the drive's form: letters, digits, `-` and `_`.
The timber workflow names its drive by the id that timber's setup
writes into it
(`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity`). A
push or a deleted branch with no `drive`, or with one of another form,
SHALL be refused naming `drive`.

#### Scenario: A push with no drive

- **WHEN** the run's event is a push of the default branch, and `drive` is empty
- **THEN** the step fails naming `drive`, and nothing is downloaded, written or run

#### Scenario: A drive of another form

- **WHEN** `drive` is `d1/../d2` on a push
- **THEN** the step fails naming `drive` and its value

#### Scenario: A deleted branch with no drive

- **WHEN** the run's event is a `delete` of the branch `bolt/flume-reads-its-store`, and `drive` is empty
- **THEN** the step fails naming `drive`, and nothing is downloaded, written or run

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

### Requirement: The dispatch may name its environment's channel

Where the dispatch's inputs name `channel` with `environment`, the
action SHALL hand it to timber as the channel that the environment's
installation follows for this apply, such as one channel that the
pattern `alpha/*` makes
(`each-bolt-moves-an-alpha-channel-of-its-own`). Where they name none,
it SHALL hand none. A dispatch that names `channel` with `after` SHALL
be refused naming the two inputs, since a follow takes no channel.

#### Scenario: A bolt's channel

- **WHEN** the dispatch names `drive` `d1`, `component` `site`, `environment` `preview` and `channel` `alpha/flume-reads-its-store`
- **THEN** timber is asked to apply `preview` of `site` for the channel `alpha/flume-reads-its-store`

#### Scenario: A channel with an after

- **WHEN** the dispatch names `after` `prod` and `channel` `alpha/flume-reads-its-store`
- **THEN** the step fails naming `channel` and `after`, and nothing is downloaded, written or run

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

### Requirement: The job's own token is not empty

An empty `github-token` SHALL be refused naming `github-token`, before
anything is sent, downloaded, written or run.

#### Scenario: An empty token

- **WHEN** the step gives `github-token` as an empty text
- **THEN** the step fails naming `github-token`, and nothing is sent, downloaded, written or run
