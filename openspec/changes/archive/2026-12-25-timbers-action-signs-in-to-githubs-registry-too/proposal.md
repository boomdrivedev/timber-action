# Proposal

## Why

A published version stays in the registry that it was published to, and
every reader reads it there
(`a-published-version-stays-where-it-was-published@34e1ca977684`). An
account that had its packages on `ghcr.io` and now has
`registry.timber.dev` keeps its older versions on `ghcr.io`. The action
logs in to the one registry that the job's sign-in names, so such a job
cannot read an older private version, and its next move of a channel
fails.

## What Changes

- In every job that runs timber, the action signs in to GitHub's
  registry, `ghcr.io`, with the job's own token, beside the registry that
  the sign-in names
  (`an-outside-registry-is-reached-with-the-callers-own-credential@14d68377cccb`).
  Each publish still writes to the registry that the sign-in names, and
  no other (`timber-binds-the-registry-of-the-checkouts-drive@0530fb986adc`).
- Where the sign-in names a registry on `ghcr.io`, the run has the one
  login that it has today, and nothing changes.
- The root action takes one more input, `github-token`, whose default is
  the job's own token. No workflow has to give it.
- Where timber fails on something of `ghcr.io`, the step's failure also
  says which packages the job's own token reads, and what a package of
  another repository needs.
- The README says why the job keeps `packages: write` where the account's
  registry is another one, and how a version of another repository is
  read.

## Capabilities

### New Capabilities

- `github-registry-login`: the job's sign-in to GitHub's registry with its
  own token, when it is made, which reads use it, and what the step says
  where the token may not read a package.

### Modified Capabilities

- `apply-run`: the run's Docker configuration holds `ghcr.io` beside the
  sign-in's registry.
- `run-inputs`: the action takes `github-token`.
- `credential-files`: the job's own token is masked too.
- `marketplace-action`: the README says what the job's own token reads,
  and keeps the job's right to packages.

## Impact

- `action.yml`, and in `action/src` the inputs, the Docker configuration,
  the run, one new module, and their tests.
- `README.md`.
- No workflow changes. The README's timber workflow keeps its step and its
  permissions.
- It is a part of the action's version 2, with the sign-in that names the
  registry. The branch that holds both goes to main only once version 2
  is whole. Version 1, at `v1`, stays as it is.

## Out of scope

- The push action, `timber-action/push`. It writes and reads cache entries
  in the one registry that its input names, and reads no version. How it
  learns its registry waits on the change that gives a pool's run its
  grant from the cloud.
- The job's sign-in to `registry.timber.dev`. timber makes it itself, in a
  version later than the `v0.24.6` that `action/release.json` names. It
  comes with the commit that moves that file.
- An older version in an outside registry on another host than `ghcr.io`.
  The action holds no credential of a registry that the account has left.
- A copy of older versions into the new registry. No claim asks for one.
