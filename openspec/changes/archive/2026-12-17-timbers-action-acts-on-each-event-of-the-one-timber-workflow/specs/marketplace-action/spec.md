# Spec Delta

## MODIFIED Requirements

### Requirement: The README shows the user's whole job

The README's first example SHALL be the whole one timber workflow,
`.github/workflows/timber.yml`, as timber writes it
(`every-merge-and-each-deploy-runs-one-timber-workflow`): its triggers
a `push` of `main` and of `bolt/**`, a `delete`, and a
`workflow_dispatch` with the inputs `drive`, `component`,
`environment`, `channel` and `after`, and its one job of one step,
`uses: boomdrivedev/timber-action@v1`. The job SHALL hold no other
step.

#### Scenario: A user copies the job

- **WHEN** a user copies the README's workflow into `.github/workflows/timber.yml`, and sets the repository's variables `TIMBER_REGISTRY` and `TIMBER_DRIVE`
- **THEN** actionlint finds no error in it, and each push of `main` or of a bolt's branch, each deleted branch and each dispatch of the cloud runs the action as the job's one step

#### Scenario: No plumbing

- **WHEN** the README's job is read
- **THEN** it holds no installer, no shell step and none of timber's flags

### Requirement: The README shows a checks job's push

After the timber workflow, the README SHALL show the checks job that
`sluice init actions` writes, with the permissions `contents: read` and
`packages: write`, the step `uses: boomdrivedev/sluice-action@v1` with
`id: sluice`, and then, between sluice's two lines for the repository's
own steps, the one step `uses: boomdrivedev/timber-action/push@v1` with
`checkout: ${{ steps.sluice.outputs.checkout }}` and `registry`.

#### Scenario: A user adds the push to sluice's checks job

- **WHEN** a user copies the README's push step between the two `# sluice:` lines of the checks job that `sluice init actions` wrote, and names their registry
- **THEN** actionlint finds no error in the workflow, and each checks job pushes its cache entries by that one step

#### Scenario: No plumbing in the push

- **WHEN** the README's checks job is read
- **THEN** it holds no installer, no Nix, no shell step, no Docker configuration and none of timber's commands or flags

## ADDED Requirements

### Requirement: The README's step names its inputs

The README's step SHALL name `drive` from the repository's variable
`TIMBER_DRIVE`, `credentials` from the environment's secret
`TIMBER_CREDENTIALS`, and `registry` from the repository's variable
`TIMBER_REGISTRY`, which this major of the action requires. The README
SHALL name the `registry` line as the one that timber's file lacks.

#### Scenario: The workflow that timber writes

- **WHEN** the README's workflow is read beside the workflow of `every-merge-and-each-deploy-runs-one-timber-workflow`
- **THEN** the two differ only in the step's line `registry: ${{ vars.TIMBER_REGISTRY }}`

### Requirement: The README's job holds the permissions that timber writes

The README's workflow SHALL grant no permission at its top,
`permissions: {}`, and its job SHALL hold `contents: write`,
`deployments: write`, `id-token: write` and `packages: write`. The
README SHALL say that this release of the action makes no deployment
record, so the action leaves `deployments: write` unused.

#### Scenario: The deployment grant

- **WHEN** a reader looks in the README for why the job holds `deployments: write`
- **THEN** the README says that timber's workflow holds it and that this release of the action makes no deployment record

### Requirement: The README's job runs in the dispatch's environment

The job's GitHub environment SHALL be the dispatch's `environment`, with
`deployment: false`, so a run gets that environment's secrets alone and
GitHub records no run of the job as a deployment. The README SHALL say
that GitHub fails such a job where the environment holds a custom
deployment protection rule.

#### Scenario: A push's secrets

- **WHEN** a push of `main` starts the README's workflow
- **THEN** its job names no GitHub environment, and gets no environment's secret

#### Scenario: A dispatch's environment

- **WHEN** the cloud dispatches the apply of the environment `live`
- **THEN** the job gets the secret `TIMBER_CREDENTIALS` of the GitHub environment `live` alone, and GitHub records no deployment of the run

### Requirement: The README's job runs one run of a group at a time

The job's concurrency group SHALL name the dispatch's `environment`,
else its `after`, else the run's ref, and then its `channel`, with
`cancel-in-progress: false`.

#### Scenario: Two merges into one bolt

- **WHEN** two merges into `bolt/flume-reads-its-store` start the README's workflow one after the other
- **THEN** the second run waits for the first, and neither is cancelled

## REMOVED Requirements

### Requirement: The README shows main's publish job

**Reason**: Every merge into main or into a bolt runs the one timber workflow, and no repository keeps a publish job of its own (`every-merge-and-each-deploy-runs-one-timber-workflow`, outcome 4).

**Migration**: Copy the README's `timber.yml` in place of `publish.yml` and the dispatch-only `timber.yml`, or have `timber init actions` write it.
