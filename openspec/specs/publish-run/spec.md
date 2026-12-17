# publish-run Specification

## Purpose
Runs timber's publish of the head that a push to the default branch landed, then timber's follow of each version that the publish named, in main's publish job whose one step is the action, and gives their answers as the step's outputs and failure.

## Requirements

### Requirement: The action publishes the push's head once

On a push of a branch, the action SHALL run
`timber publish <head> --branch <branch> --drive <drive> --json`
once, where the head is the run's commit, the branch is the pushed
ref's, and the drive is the action's `drive` input. It SHALL run it in
the same checkout, bindings, registry login and folders as an apply,
and SHALL run no apply
(`every-merge-and-each-deploy-runs-one-timber-workflow`).

#### Scenario: A push to main

- **WHEN** the run's event is a push of `refs/heads/main`, the default branch is `main`, the run's commit is `c1`, and `drive` is `d1`
- **THEN** timber is run first as `timber publish c1 --branch main --drive d1 --json`, and no apply is run

#### Scenario: A default branch of another name

- **WHEN** the default branch is `trunk`, and the push is of `refs/heads/trunk`
- **THEN** the publish and each follow name `--branch trunk`

#### Scenario: A merge into a bolt

- **WHEN** the run's event is a push of `refs/heads/bolt/flume-reads-its-store`, the run's commit is `c2`, and `drive` is `d1`
- **THEN** timber is run first as `timber publish c2 --branch bolt/flume-reads-its-store --drive d1 --json`, and no apply is run

### Requirement: The action follows each version the publish named

After the publish, for each component whose answer is a version, the
action SHALL run
`timber follow <version> --component <component> --branch <branch> --drive <drive> --json`
once, in the order of the publish's answer, the version bare of its
tag's prefix and the branch the pushed ref's. It SHALL run each follow
whatever another component or another follow answered.

#### Scenario: One component published

- **WHEN** the publish answers a version `0.2.0` of `web`, with the tag `v0.2.0`
- **THEN** timber is run next as `timber follow 0.2.0 --component web --branch main --drive d1 --json`, and then no other timber command

#### Scenario: Two components, one refused

- **WHEN** the publish answers a version `0.2.0` of `web` and a refusal of `api`
- **THEN** follow is run for `web` alone, and the step fails carrying the refusal of `api`

#### Scenario: A bolt's version

- **WHEN** the push is of `refs/heads/bolt/flume-reads-its-store`, and the publish answers a version `0.31.0-bolt.flume-reads-its-store.2` of `site`, with the tag `v0.31.0-bolt.flume-reads-its-store.2`
- **THEN** timber is run next as `timber follow 0.31.0-bolt.flume-reads-its-store.2 --component site --branch bolt/flume-reads-its-store --drive d1 --json`

### Requirement: A publish that names no version follows nothing

Where the publish's answer gives no component a version, because no
commit since each component's last tag touched it, the action SHALL run
no follow, and the step SHALL succeed where the publish exited 0.

#### Scenario: A landing of the README alone

- **WHEN** the publish answers that each component is unchanged since its last tag, and exits 0
- **THEN** no follow is run, the step succeeds, and `published` is `{}`

### Requirement: A publish with no answer follows nothing

Where the publish does not answer, as when its output is not timber's
answer form or its answer is a refusal, an unreadable answer or an
absence before any component, the action SHALL run no follow. It SHALL
fail the step, carrying timber's words, or naming timber's exit code and
its standard error where timber printed no answer.

#### Scenario: A head the landing has not landed

- **WHEN** the publish answers refused, since the landing has not landed `c1` on `main`
- **THEN** no follow is run, and the step fails carrying timber's words

#### Scenario: A timber that crashed

- **WHEN** the publish exits 101 and prints no JSON
- **THEN** no follow is run, and the step fails naming 101 and timber's standard error

### Requirement: The step fails where the publish or a follow fails

The step SHALL succeed only where the publish and each follow exited 0.
Otherwise it SHALL fail, carrying the words of each component, policy or
channel that did not answer ok, and naming the exit code and standard
error of each command that printed no answer. A channel that a follow
holds, with exit 0, SHALL not fail the step.

#### Scenario: A move refused

- **WHEN** the publish of `web` answers `0.2.0`, and its follow exits 1 refusing the move of `beta`
- **THEN** the step fails carrying `beta`'s refusal, and `published` still names `web` at `0.2.0`

#### Scenario: Every channel there already

- **WHEN** the publish answers `0.2.0` as published before, and the follow answers that `beta` is there already and exits 0
- **THEN** the step succeeds

### Requirement: The step's outputs are the publish's answer

The action SHALL print the publish's answer and each follow's to the
run's log. It SHALL set `result` to the publish's JSON answer as
printed. It SHALL set `answer` to `ok` where every command exited 0,
and otherwise to the worst kind of their exits, unreadable over refused
over absent, as timber ranks them, an exit that names no kind counting
as unreadable. Where the publish printed no answer, it SHALL set
neither.

#### Scenario: A publish and a follow answered ok

- **WHEN** the publish and its follow each exit 0
- **THEN** `answer` is `ok`, and `result` is the publish's JSON answer

#### Scenario: A follow unreadable after a refusal

- **WHEN** the publish exits 1 refusing `api`, and the follow of `web` exits 3
- **THEN** `answer` is `unreadable`

### Requirement: The output published names each version and its tag

Where the publish printed an answer, the action SHALL set `published` to
one JSON object, holding for each component that the publish gave a
version that component's name, mapped to its `version` and its `tag` as
the publish answered them, and no other component.

#### Scenario: A release's tag for a later job

- **WHEN** the publish answers a version `0.56.0` of `flake` with the tag `v0.56.0`, and `api` unchanged
- **THEN** `published` is `{"flake":{"version":"0.56.0","tag":"v0.56.0"}}`

### Requirement: timber pushes each version's tag with the action's token

The checkout's local configuration SHALL keep the action's `token` for
`origin`, so timber's push of each version's tag to `origin` is
authorized with it. The token SHALL reach git by no argument, and SHALL
go with the run's folder.

#### Scenario: A job that grants contents: write

- **WHEN** `token` is the job's token with `contents: write`, and the publish names `0.2.0`
- **THEN** timber's push of `v0.2.0` to `origin` is authorized with the job's token, and no checkout of the run remains once the action ends

### Requirement: A push that deleted its ref publishes nothing

Where a push's event file says `deleted: true`, the action SHALL print
one line naming the pushed ref and saying that a deleted ref publishes
nothing, and the step SHALL succeed. It SHALL download, write and run
nothing, and set no output. The same deletion's `delete` event closes a
deleted branch.

#### Scenario: A bolt's branch deleted

- **WHEN** the run's event is a push of `refs/heads/bolt/flume-reads-its-store` whose event file says `deleted: true`
- **THEN** the step succeeds, its log names `refs/heads/bolt/flume-reads-its-store`, nothing is downloaded, written or run, and no output is set

#### Scenario: A tag deleted

- **WHEN** the run's event is a push of `refs/tags/v1.0.0` whose event file says `deleted: true`
- **THEN** the step succeeds, and nothing is downloaded, written or run
