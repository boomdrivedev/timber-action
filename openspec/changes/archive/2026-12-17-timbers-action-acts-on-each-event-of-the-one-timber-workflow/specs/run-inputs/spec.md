# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: The action runs in a workflow dispatch or a push`
- TO: `### Requirement: The action runs in each event of the one timber workflow`

- FROM: `### Requirement: A push publishes only the default branch`
- TO: `### Requirement: A push publishes the pushed branch`

- FROM: `### Requirement: A push names the drive by the action's drive input`
- TO: `### Requirement: A push or a deleted branch names the drive by the action's drive input`

## MODIFIED Requirements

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

#### Scenario: A deletion and a wrong credential

- **WHEN** the run's event is a `delete` of the branch `bolt/flume-reads-its-store`, and `credentials` holds a line with no `=`
- **THEN** the step fails before anything is downloaded, and its words name no credential's value

#### Scenario: Setup pins that name no proto asset for a machine

- **WHEN** `action/setups.json` names no SHA-256 of proto's `proto_cli-aarch64-unknown-linux-gnu.tar.xz`, and the dispatch names a follow, which installs no setup
- **THEN** the step fails naming `action/setups.json` before anything is downloaded, written or run

## ADDED Requirements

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
