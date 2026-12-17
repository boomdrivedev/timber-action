# Proposal

## Why

Every merge into main or into a bolt, each deploy that the cloud asks
for, and the deletion of a bolt's branch now run one workflow,
`timber.yml`, whose one job runs one step, timber's action
(`every-merge-and-each-deploy-runs-one-timber-workflow@cd1675e7209f`).
The action reads what to do from the event that started the run, but it
knows only two events: a `workflow_dispatch`, and a `push` of the
default branch. It refuses a push of a bolt's branch, so no bolt's merge
publishes its version or moves its `alpha/<bolt>` channel
(`each-bolt-moves-an-alpha-channel-of-its-own@0005956a376e`,
`a-bolts-version-is-the-coming-version-the-bolts-name-and-a-count@45bf66424979`).
It refuses the `delete` event, so no bolt's channel is closed when its
branch goes. And it cannot apply the installation that follows
`alpha/*` for one bolt's channel, since the dispatch names no channel.

The action also refuses a whole run for a line of `credentials` with no
value, though it does not know which credentials the applied
installation names. GitHub gives each run only the secrets of the run's
own GitHub environment
(`timber-runs-in-a-ci-job-by-its-own-action@0c68e560ce61`, point 4), so
a line that reads a secret this run lacks has no value, and a push,
which applies no installation, fails on it.

## What Changes

- **A push of any branch publishes it.** The action runs
  `timber publish <head> --branch <branch> --drive <drive> --json`, the
  branch the pushed ref's, then `timber follow` of each version that the
  publish named on the same branch, as it does for main today. timber
  judges whether that branch's merge publishes: the action reads no
  policy (`a-tools-action-reads-the-policy-from-the-tool@c6564912c0dd`)
  and the cloud's token carries `timber.publish` only for main or a
  bolt's branch
  (`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity@4a6e12e06bfa`).
  **BREAKING** for a workflow that relied on the refusal of a push of
  another branch: the action no longer refuses it. The README's publish
  job, which callers copied, runs on a push of `main` alone.
- **A push that deleted its ref does nothing.** The deletion's own
  `delete` event closes the branch.
- **The deletion of a branch closes it.** On a `delete` event of a
  branch, the action runs `timber close --branch <branch> --drive
  <drive> --json` once, in the same checkout, bindings and folders as
  any run, and gives close's answer as the step's outputs. timber
  judges which channels that branch moved.
- **A deleted tag does nothing.** On a `delete` event of a tag, the step
  succeeds having downloaded, written and run nothing. GitHub's `delete`
  trigger takes no filter, so every deleted tag starts the run.
- **A dispatch may name its environment's channel.** The dispatch's new
  input `channel` names the channel that the environment's installation
  follows for this apply, such as `alpha/flume-reads-its-store` for the
  installation that follows `alpha/*`. The action hands it to timber's
  apply as `--channel <channel>`, and reads the installation of that
  channel from timber's status for its version and its setup. A
  dispatch that names `channel` with `after` is refused, since a follow
  takes no channel.
- **A credentials line with no value names no credential for the run.**
  The action skips it and says so in the log, by the credential's name
  and line. A credential with no value is an error only where the
  installation being applied names it, which timber's apply refuses, as
  it refuses any target credential that the bindings do not name
  (`a-targets-credential-is-a-file-the-host-names@f1abd34b3dd0`). A
  line with no `=`, a name of another form and a name given twice stay
  refused.
- **The README shows the one `timber.yml`.** Its first example becomes
  the workflow of `every-merge-and-each-deploy-runs-one-timber-workflow`
  whole, as timber writes it, with one line more: the step's
  `registry: ${{ vars.TIMBER_REGISTRY }}`, which this major of the
  action requires. The job names its environment with
  `deployment: false`, holds `deployments: write`, and reads its
  credentials from the environment's one secret, `TIMBER_CREDENTIALS`.
  The separate publish job goes
  (`timbers-action-is-a-github-marketplace-action@20db3a7d24d9`,
  point 2).
- No input or output of `action.yml` is added or removed, so the major
  does not move. The input `registry` stays required. Its comment and
  its `drive` and output descriptions name the close.

## Capabilities

### New Capabilities

- `close-run`: what the action does on a `delete` event: timber's close
  of a deleted branch, its outputs and its failure, and nothing for a
  deleted tag.

### Modified Capabilities

- `run-inputs`: the action runs in a `delete` event too; a push is of
  any branch, and a pushed tag stays refused; a deleted branch names its
  drive by the input `drive`, as a push does; the dispatch's `channel`,
  one word, with an environment alone.
- `publish-run`: the publish and each follow name the pushed branch in
  place of the default branch, and a push that deleted its ref
  publishes nothing.
- `apply-run`: the apply names the dispatched channel, and the read of
  status takes the installation of that channel.
- `installation-setup`: the setup is read from that same installation,
  of the dispatched channel where the dispatch names one.
- `credential-files`: a line with no value names no credential, in
  place of its refusal.
- `marketplace-action`: the README's first example is the one
  `timber.yml` as timber writes it, with the step's `registry`, and what
  its job holds for each run; main's separate publish job goes.

## Impact

- `action/src/`: the reads of the event, the push and the dispatch,
  timber's close and its answer, the apply's channel, the credentials'
  reader, and the run's choice of what to do, each with unit tests over
  the fake `System` and their cases and snapshots.
- `action.yml`: its comment and the descriptions of `drive`, `answer`
  and `result`.
- `README.md`: the one workflow, the push of any branch, the deleted
  branch, the dispatch's `channel`, the environment's secret
  `TIMBER_CREDENTIALS` and the credentials with no value.
- Callers: the README's `timber.yml` replaces `release.yml` and the
  dispatch-only `timber.yml`. A repository's own workflow file changes
  when `timber init actions` writes it.

## Out of scope

Each of these waits on work outside this change:

- **timber's close, its channel on an apply, and its publish of a
  bolt.** `timber close --branch`, `timber apply --channel`, status's
  installation of each channel that a pattern makes, and the publish of
  a bolt's merge as `v<X.Y.Z>-bolt.<bolt>.<N>` are timber's, in the
  timber change that builds `each-bolt-moves-an-alpha-channel-of-its-own`.
  Until a release of timber has them, and a release of the action names
  that timber, a bolt's push answers timber's refusal, a deletion's
  close answers that timber has no such command, and a dispatch's
  channel is refused by timber's apply. The release of the action that
  names that timber waits on it.
- **The removal of the registry's inputs.** A job learns its registry
  from the cloud at sign-in, and timber's action and its push step take
  no registry input
  (`timber-binds-the-registry-of-the-checkouts-drive@172500e05fa2`,
  outcome 4). Production's cloud does not name the registry at sign-in
  yet, and the action writes the input's registry into timber's
  bindings and logs in to it. Both actions keep `registry`,
  `registry-username` and `registry-password` until production's cloud
  names the registry at sign-in and timber reads it there. The waiting
  unit `timbers-action-takes-no-registry-input` removes them then, and
  moves the major; this change moves none for them.
- **Each apply's deployment record on GitHub.** The README's job holds
  `deployments: write`, as timber writes it, for the record of each
  apply that `timbers-action-records-each-deploy-on-github@55fd372dae51`
  proposes. This change makes no record; a later change builds it once
  that claim is accepted.
- **`timber init actions`.** timber writes each repository's
  `timber.yml` from its policy, in timber's change
  `timber-init-actions-writes-a-repositorys-one-timber-workflow`. This
  change shows the file in the README and writes none.
- **This repository's own workflows.** `release.yml` and
  `major-tag.yml` release the action itself, and move to timber's
  `github_release` installation in the chore
  `timber-action-is-released-as-a-draft-by-timbers-github-release`.
- **A setup before a publish.** A component that a CI publish builds
  names its setup
  (`a-component-that-a-ci-publish-builds-names-its-setup@02beab0aa868`);
  the action installs none before a publish until a later change reads
  it from timber.
- **The removal of a closed channel's deploys.** When timber closes a
  channel, the cloud dispatches an apply of each installation that
  followed it, which runs its adapter's removal
  (`timber-ships-an-adapter-for-each-place-a-site-is-served@a68585b3d739`,
  point 8). That apply is a dispatch that names its environment and the
  channel, which this change takes; the removal is timber's.
