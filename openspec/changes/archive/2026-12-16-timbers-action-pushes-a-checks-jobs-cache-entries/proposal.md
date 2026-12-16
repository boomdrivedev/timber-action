# Proposal

## Why

A pool's checks build each output that a publish takes, and the
publish after the landing takes each output from the cache entry that a
passing verdict names, and builds nothing
(`a-publish-with-verdicts-asks-the-build-seam-for-nothing`). So the
checks job must push the cache entries that its run left. The push is
the repository's own step, never one that the queue's template names,
and its credential writes cache entries and nothing else
(`a-host-pushes-only-the-cache-entries-of-its-own-tasks`). Today that
step runs timber by `nix run` of a timber release, with a Docker
configuration that the step writes by hand. That installs Nix in a job
that builds no Nix package
(`nix-is-installed-on-a-github-hosted-runner-only-to-build-nix-packages@0d6f717edaec`),
and runs timber outside timber's action
(`a-tool-runs-in-a-workflow-only-as-one-step-of-its-own-action@12e7e66d6bbd`).

On 2026-12-15 the person chose a second action in timber-action's
repository, `boomdrivedev/timber-action/push`
(`timbers-action-pushes-a-checks-jobs-cache-entries@d03bba119e99`). This
change builds it.

## What Changes

- A second action, `push/action.yml`, which a job names as
  `uses: boomdrivedev/timber-action/push@v1`. It is the repository's own
  step after sluice's action, in the place that `sluice init actions`
  leaves for the repository's steps.
- It takes `checkout`, the folder that sluice's action checked out and
  ran the checks in, and `registry`, the registry timber's store is in.
  Both are required. `registry-username` and `registry-password` default
  to the run's actor and the job's own token, as the root action's do.
- It installs the timber release that the action's own release file
  names, checked by its digest, as the root action does. It writes
  timber's store binding and the registry's login into a folder of its
  own run, and runs `timber push --left --json` in the checkout. So it
  pushes only the cache entries that that checkout's run left.
- It needs no identity token, no drive, no signer and no credentials.
  The checks job grants `contents: read` and `packages: write` alone.
- It sets `answer` and `result` from timber's answer, and fails the step
  on any answer but `ok`, in timber's words.
- Each release of the action releases both actions from one release
  file. A release's major moves where either action's inputs would break
  a caller's `with:`. An action that the previous release did not hold
  breaks no caller.
- The root's `action.yml` stays the one action that the Marketplace
  lists. `push/action.yml` is the tree's one other action metadata file.
- The README shows a checks job whose push is this action's one step
  after sluice's.

## Capabilities

### New Capabilities

- `cache-push`: the push action's inputs, its refusals before its first
  act, its install of timber, its store binding and registry login, its
  run of `timber push --left` in the checkout, and its outputs and
  failure.

### Modified Capabilities

- `marketplace-action`: the tree holds a second action metadata file,
  `push/action.yml`, beside the root's, which stays the one the
  Marketplace lists; the README shows a checks job's push.
- `action-release`: one release commit releases both actions, which
  install its one release file's timber, and the major moves where the
  inputs of either action would break a caller's `with:`.

## Impact

- New: `push/action.yml`, the push action's run and its entry under
  `action/src/`, their unit tests over the fake `System`, and a table of
  wrong inputs under `action/src/cases/`.
- Changed: `action/scripts/version.ts` and `action/scripts/release.ts`,
  which read both actions' inputs; `action/moon.yml`, whose test task
  reads `push/action.yml`; `action/src/metadata.test.ts`; `README.md`.
- Unchanged: the root action's run, inputs and outputs, and
  `action/release.json`'s form.
- Callers: each repository's checks job that pushes its cache entries
  today by `nix run` of timber.

## Out of scope

Each of these waits on work outside this change:

- **sluice's workflow writing this step.** `sluice init actions` writes
  the checks job with the repository's own steps between its markers.
  The step that it shows there, and the removal of its `nix run` of
  timber, wait on sluice's change `sluice-runs-in-a-workflow-by-its-own-action`.
- **Each repository's checks job moving to the action.** sluice, timber
  and the other tools each replace their `nix run` step in a change of
  their own repository, after a release of the action that holds
  `push/action.yml`.
- **A timber later than `0.18.0`.** Each release names timber `0.18.0`
  exactly (`each-timber-action-release-names-timber-0-18-0`), and this
  change keeps that pin. A release names a later timber only once a
  timber release writes the cloud's timber store v3 and
  boomdrive-planner says so.
- **The push after a landing on a host.** On a sluice host the push runs
  in the candidate's place, as the branch's release command
  (`the-push-after-a-landing-runs-in-the-checkout-that-ran-its-checks`).
  That is timber's and the host's policy, and no action runs there.
