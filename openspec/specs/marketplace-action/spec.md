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

The README's first example SHALL be the whole workflow file of a job
that runs the action: the `workflow_dispatch` trigger with the inputs
`drive`, `component`, `environment` and `after`, the job's GitHub
environment named by the dispatch's `environment`, the permissions
`id-token: write`, `contents: read` and `packages: write`, and the one
step `uses: boomdrivedev/timber-action@v1` with `registry`. The job SHALL
hold no other step.

#### Scenario: A user copies the job

- **WHEN** a user copies the README's job into `.github/workflows/timber.yml` and names their registry
- **THEN** actionlint finds no error in it, and each dispatch of the cloud runs the action as the job's one step

#### Scenario: No plumbing

- **WHEN** the README's job is read
- **THEN** it holds no installer, no shell step and none of timber's flags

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

### Requirement: The README shows main's publish job

After the dispatch's job, the README SHALL show the whole workflow file
of main's publish job: the trigger `push` of `main`, the concurrency
group `timber-publish` with `cancel-in-progress: false`, the permissions
`id-token: write`, `contents: write` and `packages: write`, and the one
step `uses: boomdrivedev/timber-action@v1` with `registry` and `drive`.
The job SHALL hold no other step.

#### Scenario: A user copies the publish job

- **WHEN** a user copies the README's publish job into `.github/workflows/publish.yml`, and names their registry and their drive
- **THEN** actionlint finds no error in it, and each push to `main` runs the action as the job's one step

#### Scenario: No plumbing in the publish job

- **WHEN** the README's publish job is read
- **THEN** it holds no installer, no shell step, no timber settings and none of timber's commands or flags

### Requirement: The README shows a checks job's push

After main's publish job, the README SHALL show the checks job that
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
