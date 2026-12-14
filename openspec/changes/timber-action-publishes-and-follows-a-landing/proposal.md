# Proposal

## Why

`mains-ci-job-runs-timber-follow-after-its-publish@5271b38ab406` has
main's workflow run `timber publish` and then `timber follow` in a job of
its own, the only job of the workflow granted the forge's identity
token. Its proposed amendment `32704d75221d` says that job is one step of
timber's own action, since the person ruled on 2026-12-13 against
"duplicated actions like this all over the place". Today the action only
applies an environment or follows an `after` channel for a cloud's
dispatch, so each tool's main workflow installs timber, writes timber's
settings and runs timber by hand in 35 to 50 lines of shell. Those are
the lines that `timbers-action-is-a-github-marketplace-action@07cf4261eb5d`
says a user never keeps, and that
`timber-runs-in-a-ci-job-by-its-own-action@0c68e560ce61` gives to the
action.

## What Changes

- On a `push` to the repository's default branch, the action publishes
  the landed head and then follows each version that the publish named.
  It installs the timber release that its own release names, makes its
  own checkout, and writes timber's bindings and the registry's login, as
  it does for a dispatch. Then it runs
  `timber publish <head> --branch <default branch> --drive <drive> --json`,
  and for each component that the publish gave a version,
  `timber follow <version> --component <component> --branch <default branch> --drive <drive> --json`.
- A new optional input, `drive`, names the drive on a push, by the id
  that the workflow names (`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity@d49745a67d91`,
  outcome 1). A push with no `drive` is refused. A dispatch still takes
  its drive from the dispatch, and is refused where `drive` names
  another. The input is optional, so a caller's `with:` does not break,
  and the major does not move.
- A push of another ref than the default branch is refused before the
  first act. The cloud gives `timber.publish` only for a push on the
  default branch (`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity`,
  outcome 4).
- timber reaches the drive's store through its own trade of the job's
  identity token for a sync token, and signs the publish and each move
  as the job's own workflow identity, under the signer that `signer`
  names (`timber-signs-in-a-ci-job-by-its-workflow-identity@e93c0bf8dc9e`).
  The action adds nothing to either. It still refuses a run with no
  `id-token: write`.
- timber's publish pushes each version's tag to `origin` with the
  action's `token`, which the checkout already keeps for timber's
  fetches. So a publish job grants `contents: write`.
- A new output, `published`, names each component that the publish gave
  a version, with the version and its tag, so a later job of the
  workflow can take a release's tag. `answer` and `result` give the
  publish's answer.
- `action.yml`'s description names the publish of a landing beside the
  apply of an environment. The name stays `Timber Apply`.
- The README shows main's publish job whole, a few lines around its one
  step, beside the dispatch's job.

## Capabilities

### New Capabilities

- `publish-run`: the publish of a push's head and the follow of each
  version it named, which the action runs on a push of the default
  branch, with the step's outputs and failure.

### Modified Capabilities

- `run-inputs`: the action runs on a `push` as well as on a
  `workflow_dispatch`. It reads the push's ref and the default branch,
  and takes a new `drive` input.
- `marketplace-action`: the description names the publish of a landing,
  and the README shows main's publish job.

## Impact

- `action.yml`: the input `drive`, the output `published`, and the
  description.
- `action/src/`: reading a push event, the action's `drive` input, the
  command lines of the publish and the follows, reading their answers,
  and the run's branch by event. Each part has unit tests over the fake
  `System`.
- `README.md`: main's publish job, its inputs and its outputs.
- Callers: main's workflow in each repository that timber publishes. No
  caller of a dispatch changes.

## Out of scope

Each of these waits on work outside this change:

- **A timber later than `0.18.0`.** Each release of the action names
  timber `0.18.0` exactly, as the change that made the action set it,
  and this change keeps that pin. timber's main after `1fe3b667` changed
  its store's schema v1 in place, and production's cloud refuses it. So
  no release names a later timber until a timber release writes the
  cloud's timber store v3 and boomdrive-planner says so. Publish and
  follow sign no policy, so `0.18.0` is safe for them. timber `0.18.0`
  does not carry the job's sync of the drive's store, which timber's
  main carries from `6bd0536e`
  (`a-ci-jobs-command-holds-its-drives-store-alone-and-waits-for-its-push`).
  Until a release names a timber that carries it, a publish job keeps
  its publish's and its follow's records in the run's own store, which
  ends with the run. The registry holds the version's artifacts and its
  tag, and the drive's channels do not move.
- **Each tool's main workflow moving to the action.** sluice, timber,
  boomdrive and the other tools each replace their hand-written publish
  job in a change of their own repository. Each waits for a release of
  the action that names a timber with the job's sync, under the gate
  above.
- **timber's setup writing main's publish job.** It waits on a change of
  timber, as `.github/workflows/timber.yml` does.
- **A publish that builds its outputs in the job.** An example is
  boomdrive's flake, whose outputs moon makes in the publish. The job's
  one step installs timber alone, and a publish with verdicts builds
  nothing (`a-publish-with-verdicts-asks-the-build-seam-for-nothing`).
  This waits on the design of how a publish job gets a build's tools, as
  an adapter's own program does.
- **The concurrency of main's publish job.** Its group, one publish at a
  time with none in progress cancelled (`sluices-publish-jobs-share-one-group`),
  is the job's own key, which the README shows. The action cannot set
  it.
