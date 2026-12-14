# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: The description is one line

`action.yml`'s `description` SHALL be one line that says, in timber's
terms, that the action applies a timber environment, and publishes and
follows a landing, in a GitHub job.

#### Scenario: The Marketplace's card

- **WHEN** GitHub reads the root's `action.yml`
- **THEN** its `description` holds no line break, and names the apply of a timber environment and the publish of a landing
