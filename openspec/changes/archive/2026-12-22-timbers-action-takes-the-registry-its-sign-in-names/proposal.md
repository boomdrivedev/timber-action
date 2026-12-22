# Proposal

## Why

An account names one registry for all its drives, and a job learns it
only from the cloud's answer to its sign-in
(`timber-binds-the-registry-of-the-checkouts-drive@91e962547a77`). The
action still takes the registry from its input `registry`. So the
release job's `timber verify 1.1.0` read `ghcr.io/boomdrivedev/timber`
and answered absent, while the publish had written under
`ghcr.io/boomdrivedev/timber/boomdrive`, the registry and drive path that
the sign-in names.

## What Changes

- **BREAKING**: the root action takes no input `registry`. A step that
  still gives it, empty or not, is refused in the action's own words. The
  version that drops it is a major of its own.
- The action signs in to the cloud with the job's GitHub identity token
  before it downloads anything, and reads the registry and the drive's
  path from the answer
  (`a-host-signs-in-to-the-registry-with-its-key-and-a-job-with-githubs-token@59b9b2876598`,
  `a-timber-sync-tokens-answer-names-the-drives-registry@c9a9c123b0c8`).
  It writes that one registry in timber's bindings and logs in to its
  host.
- A job whose account names no registry is refused in the action's own
  words, which name the drive and the account's setting.
- Every timber command of a run, `timber verify` among them, runs for
  the run's drive. So each one reads the store that the sign-in's
  registry and the drive's records name.
- The README's workflow is the one timber workflow
  (`every-merge-and-each-deploy-runs-one-timber-workflow@5a9f55d9ed4a`)
  with no registry line, at the major `v2`.
- This repository's `.github/workflows/timber.yml` names a commit of the
  action that takes no `registry`, and no longer reads the variable
  `TIMBER_REGISTRY`.
- Main's own publish after the landing proves the change: its answer
  names the registry that the sign-in names. A check that a person runs
  by hand, apart from this change, proves the sign-in on the cloud's test
  copy, staging: a real job whose publish names that registry.

## Capabilities

### New Capabilities

- `cloud-sign-in`: how a run signs in to the cloud, what it takes from
  the answer, each refusal of it, and its proof on staging.

### Modified Capabilities

- `run-inputs`: `registry` is no input, and a step that gives it is
  refused.
- `apply-run`: timber's bindings and the registry's login come from the
  sign-in, and every timber command runs for the run's drive.
- `marketplace-action`: the README's workflow, its inputs, its group and
  its major.
- `action-release`: this repository's workflow names no registry. Its
  four requirements longer than 500 characters, which
  `openspec validate --strict` refuses, are split with no change of
  meaning.
- `cache-push`: one requirement no longer points to the root action's
  `registry`. What the push does stays the same.

## Impact

- `action.yml`, and in `action/src` the inputs, a new sign-in module, the
  run, the bindings, the login, the seam and its two profiles, and their
  tests.
- `action/scripts/` and `action/moon.yml`: the check run by hand.
- `README.md` and `.github/workflows/timber.yml`.
- Each caller that moves to `v2` removes `registry` from its step. A
  caller at `v1` runs as before.

## Out of scope

- The push action, `timber-action/push`. It keeps its input `registry`.
  It runs in the job that runs a branch's checks, which never gets
  `id-token: write`. The unit
  `timbers-push-step-asks-the-cloud-for-its-runs-grant` changes it later
  in this bolt, once the cloud's unit
  `a-pools-run-uploads-to-its-drives-registry` gives a run its grant
  (`only-a-drives-machines-upload-to-its-registry@846941566318`).
- A job's login to the cloud's own registry, `registry.timber.dev`.
  timber signs in there itself, from the timber on
  `bolt/timber-reaches-the-clouds-registry`. The pin moves to it by a
  later commit.
- The input `credentials`. It goes with
  `timbers-action-hands-timber-the-stores-token-and-writes-no-credential-file`.
- The major that `timber init actions` writes, and each other
  repository's `timber.yml`. They wait on `v2`. The organization's
  variable `TIMBER_REGISTRY` goes once no repository's workflow reads it.
