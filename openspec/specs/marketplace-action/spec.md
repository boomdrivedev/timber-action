# marketplace-action Specification

## Purpose
What the action's metadata says of it to GitHub's Marketplace, which lists it, and the user's whole job that its README shows in a few lines around its one step.

## Requirements

### Requirement: One action metadata file, at the root

`action.yml` at the repository's root SHALL be the repository's one
action metadata file. No other `action.yml` or `action.yaml` SHALL be in
the tree (`timbers-action-is-a-github-marketplace-action`).

#### Scenario: A caller's step

- **WHEN** a job's step names `uses: boomdrivedev/timber-action@v1`
- **THEN** GitHub runs the action that the root's `action.yml` describes, and the tree holds no other action metadata file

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
