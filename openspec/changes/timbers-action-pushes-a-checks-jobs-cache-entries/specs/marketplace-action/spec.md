# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
