# marketplace-action Specification

## Purpose
What the action's metadata says of it to GitHub's Marketplace, which lists it, and the user's whole job that its README shows in a few lines around its one step.

## Requirements

### Requirement: One action metadata file, at the root

`action.yml` at the repository's root SHALL be the one action metadata
file at the root, and the action that GitHub's Marketplace lists
(`timbers-action-is-a-github-marketplace-action`). The tree SHALL hold
one other, `push/action.yml`, the push action
(`timbers-action-pushes-a-checks-jobs-cache-entries`), and no other
`action.yml` or `action.yaml`.

#### Scenario: A caller's step

- **WHEN** a job's step names `uses: boomdrivedev/timber-action@v1`
- **THEN** GitHub runs the action that the root's `action.yml` describes

#### Scenario: A checks job's push step

- **WHEN** a job's step names `uses: boomdrivedev/timber-action/push@v1`
- **THEN** GitHub runs the action that `push/action.yml` describes, from the same commit as the root's action at `v1`

#### Scenario: The tree's action metadata files

- **WHEN** the tree is read
- **THEN** it holds `action.yml` and `push/action.yml`, and no other action metadata file

### Requirement: The action's name is unique

`action.yml`'s `name` SHALL be `Timber Apply`, which no action listed in
GitHub's Marketplace, no GitHub account and no Marketplace category
holds. GitHub lists an action only under a name of its own.

#### Scenario: The name

- **WHEN** GitHub reads the root's `action.yml`
- **THEN** its `name` is `Timber Apply`

### Requirement: The description is one line

`action.yml`'s `description` SHALL be one line that says, in timber's
terms, that the action applies a timber environment, and publishes and
follows a landing, in a GitHub job.

#### Scenario: The Marketplace's card

- **WHEN** GitHub reads the root's `action.yml`
- **THEN** its `description` holds no line break, and names the apply of a timber environment and the publish of a landing

### Requirement: The action has branding

`action.yml`'s `branding` SHALL name an `icon` of the Feather icons that
GitHub's metadata syntax supports, and a `color` of the nine that it
names. The action's icon SHALL be `layers` and its color `orange`.

#### Scenario: The badge

- **WHEN** GitHub reads the root's `action.yml`
- **THEN** its `branding` names the icon `layers` and the color `orange`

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

### Requirement: A release is listed by its maintainer's publish

A release SHALL be listed in GitHub's Marketplace when a maintainer with
two-factor authentication publishes its draft from the release's page
with "Publish this Action to the GitHub Marketplace" chosen. GitHub
offers no API that lists a release, and lists none that a workflow
publishes, so no workflow of the repository publishes a release
(`timbers-action-is-a-github-marketplace-action`).

#### Scenario: A release published with the Marketplace chosen

- **WHEN** a maintainer publishes the draft `v1.3.0` with "Publish this Action to the GitHub Marketplace" chosen
- **THEN** the Marketplace's listing of `Timber Apply` offers `v1.3.0`, and `v1` names its commit

#### Scenario: A release published without the Marketplace

- **WHEN** a maintainer publishes the draft `v1.3.0` with the Marketplace left unchosen
- **THEN** the listing does not offer `v1.3.0` until a maintainer edits the release and chooses the Marketplace, and `v1` names its commit

### Requirement: The first listing is the owner's act

The first listing SHALL wait on the owner of `boomdrivedev`, who accepts
GitHub's Marketplace Developer Agreement and then publishes the first
release's draft with the Marketplace chosen, under the primary category
Deployment (`timbers-action-is-a-github-marketplace-action`, outcome 5).

#### Scenario: Before the owner accepts the agreement

- **WHEN** a maintainer opens the draft `v1.0.0` before the owner of `boomdrivedev` has accepted the Marketplace Developer Agreement
- **THEN** the release's page offers "Publish this Action to the GitHub Marketplace" disabled, and the Marketplace lists no `Timber Apply`

#### Scenario: The first listing

- **WHEN** the owner, having accepted the agreement, publishes the draft `v1.0.0` with the Marketplace chosen and the primary category Deployment
- **THEN** the Marketplace lists `Timber Apply` under Deployment, with the icon `layers` in `orange`, offering `v1.0.0`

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

### Requirement: The README's step names its inputs

The README's step SHALL name `drive` from the repository's variable
`TIMBER_DRIVE`, `credentials` from the environment's secret
`TIMBER_CREDENTIALS`, and nothing else. The README SHALL say that the job
learns its registry when it signs in, and that an owner names it in the
account's settings. No example of it SHALL read `TIMBER_REGISTRY`.

#### Scenario: The workflow that timber writes

- **WHEN** the README's workflow is read beside the workflow of `every-merge-and-each-deploy-runs-one-timber-workflow`
- **THEN** the two differ only in the action's major, and in the step's `credentials`, which stands in place of the job's `env` until the action reads each credential through SecretSpec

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

### Requirement: The README says what the job's own token reads

The README SHALL say that each job signs in to `ghcr.io` with its own
token, and that the job keeps `packages: write` whichever registry the
account has: timber reads each version published there before, and writes
later claims beside it. It SHALL say that a package that another
repository published needs a role for this repository under "Manage
Actions access" in the package's settings, and that no workflow gives
`github-token`.

#### Scenario: An account that has moved

- **WHEN** a reader whose account has moved from `ghcr.io` to `registry.timber.dev` looks for whether the job still needs `packages: write`
- **THEN** the README says that it does, and why

#### Scenario: A version of another repository

- **WHEN** a reader looks for why a job was refused a package on `ghcr.io`
- **THEN** the README names the package's setting that lets the job read it
