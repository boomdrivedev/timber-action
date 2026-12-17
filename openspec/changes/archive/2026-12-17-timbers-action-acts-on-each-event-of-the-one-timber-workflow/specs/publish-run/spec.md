# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
