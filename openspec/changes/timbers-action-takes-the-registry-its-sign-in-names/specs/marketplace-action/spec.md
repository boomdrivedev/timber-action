# Spec Delta

## MODIFIED Requirements

### Requirement: The README shows the user's whole job

The README's first example SHALL be the whole one timber workflow,
`.github/workflows/timber.yml`
(`every-merge-and-each-deploy-runs-one-timber-workflow`): its triggers a
`push` of `main` and of `bolt/**`, a `delete`, and a `workflow_dispatch`
with the inputs `drive`, `component`, `environment`, `channel`, `after`
and `start`, and its one job, of 60 minutes at most, of one step,
`uses: boomdrivedev/timber-action@v2`. The job SHALL hold no other step.

#### Scenario: A user copies the job

- **WHEN** a user copies the README's workflow into `.github/workflows/timber.yml`, and sets the repository's variable `TIMBER_DRIVE`
- **THEN** actionlint finds no error in it, and each push of `main` or of a bolt's branch, each deleted branch and each dispatch of the cloud runs the action as the job's one step

#### Scenario: No plumbing

- **WHEN** the README's job is read
- **THEN** it holds no installer, no shell step and none of timber's flags

#### Scenario: The input start

- **WHEN** a reader looks in the README for what the dispatch's `start` does
- **THEN** the README says that the cloud's dispatch may name it and that this release of the action does not read it

### Requirement: The README's step names its inputs

The README's step SHALL name `drive` from the repository's variable
`TIMBER_DRIVE`, `credentials` from the environment's secret
`TIMBER_CREDENTIALS`, and nothing else. The README SHALL say that the job
learns its registry when it signs in, and that an owner names it in the
account's settings. No example of it SHALL read `TIMBER_REGISTRY`.

#### Scenario: The workflow that timber writes

- **WHEN** the README's workflow is read beside the workflow of `every-merge-and-each-deploy-runs-one-timber-workflow`
- **THEN** the two differ only in the action's major, and in the step's `credentials`, which stands in place of the job's `env` until the action reads each credential through SecretSpec

### Requirement: The README's job runs one run of a group at a time

The job's concurrency group SHALL name the dispatch's `environment`, else
its `after`, else the deleted branch on a deletion, else the run's ref,
and then its `channel` and its `component`, with
`cancel-in-progress: false`.

#### Scenario: Two merges into one bolt

- **WHEN** two merges into `bolt/flume-reads-its-store` start the README's workflow one after the other
- **THEN** the second run waits for the first, and neither is cancelled

#### Scenario: A deleted bolt

- **WHEN** `bolt/flume-reads-its-store` is deleted while its last publish runs
- **THEN** the close waits for that publish, and no run of `main` waits for the close

### Requirement: The README shows a checks job's push

After the timber workflow, the README SHALL show the checks job that
`sluice init actions` writes, with the permissions `contents: read` and
`packages: write`, the step `uses: boomdrivedev/sluice-action@v1` with
`id: sluice`, and then, between sluice's two lines for the repository's
own steps, the one step `uses: boomdrivedev/timber-action/push@v2` with
`checkout: ${{ steps.sluice.outputs.checkout }}` and `registry`.

#### Scenario: A user adds the push to sluice's checks job

- **WHEN** a user copies the README's push step between the two `# sluice:` lines of the checks job that `sluice init actions` wrote, and names their registry
- **THEN** actionlint finds no error in the workflow, and each checks job pushes its cache entries by that one step

#### Scenario: No plumbing in the push

- **WHEN** the README's checks job is read
- **THEN** it holds no installer, no Nix, no shell step, no Docker configuration and none of timber's commands or flags
