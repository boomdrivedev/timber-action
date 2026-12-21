# Design

## Context

See proposal.md, Why. The action reads one target from the run's event
before its first act (`action/src/event.ts`): a `workflow_dispatch` is
read by `dispatch.ts`, a `push` by `push.ts`, which refuses any ref but
`refs/heads/<default branch>`, and every other event is refused.
`run.ts` then runs `runDispatch` or `runPush` in one checkout, bindings
file, registry login and set of folders, and removes them whatever the
answer. `credentials.ts` refuses a line with no value. timber's command
lines and the reading of its answers are `timber.ts`'s.

The one workflow of `every-merge-and-each-deploy-runs-one-timber-workflow@cd1675e7209f`
starts the job on three triggers:

```yaml
on:
  push:
    branches: [main, 'bolt/**']
  delete:
  workflow_dispatch:
    inputs:
      drive: {required: true}
      component: {}
      environment: {}
      channel: {}
      after: {}
```

GitHub runs a `delete` trigger from the default branch, with
`GITHUB_SHA` the default branch's last commit, and names the deleted
ref in the event file's `ref`, without `refs/heads/`, and its kind in
`ref_type`, `branch` or `tag`. The `delete` trigger takes no filter. A
push event can carry a deletion, `deleted: true` with `after` all
zeros.

The job names its GitHub environment by the dispatch's `environment`,
with `deployment: false`, and holds `contents: write`,
`deployments: write`, `id-token: write` and `packages: write`. Its step
names `drive: ${{ vars.TIMBER_DRIVE }}` and
`credentials: ${{ secrets.TIMBER_CREDENTIALS }}`, the environment's one
secret, a line for each credential that its installation names. A push
or a deletion runs in no GitHub environment, so its `credentials` gives
no environment's credential. The step names no `registry`: a job learns
its registry from the cloud at sign-in
(`timber-binds-the-registry-of-the-checkouts-drive@172500e05fa2`,
outcome 4). The action's `registry` is a required input today: the
action writes it into timber's bindings and logs in to its host.

timber's main has no `close` command and no `--channel` on `apply`;
both are timber's to build for
`each-bolt-moves-an-alpha-channel-of-its-own@0005956a376e` (proposal,
Out of scope).

## Goals / Non-Goals

**Goals:**

- One reading of the event gives one of four targets: a dispatch, the
  publish of a pushed branch, the close of a deleted branch, or nothing.
- Every refusal still comes before the first act, and a run that does
  nothing makes no act at all.
- The action decides nothing that the policy decides: timber judges
  which branch publishes and which channels a branch moved.

**Non-Goals:**

- Reading the policy's channel patterns or branch rules, in the action
  or in its tests.
- Removing what an installation deployed for a closed channel. That is
  the apply that the cloud dispatches after the close.
- A setup before a publish or a close.

## Decisions

### 1. The event gives one of four targets

`readEvent` answers a dispatch, a push of a branch with its drive, a
close of a branch with its drive, or nothing with the words that say
why. `workflow_dispatch` goes to `dispatch.ts`, `push` to `push.ts` and
`delete` to a new `delete.ts`, each a reader of its own event file with
its own table of cases (`wrong-input-is-one-table-of-cases-for-each-input`).
Any other event is refused naming it, as now.

`run.ts` reads the inputs and then the event, as now, so the event takes
the checked input drive. Where the target is nothing, `run.ts` prints its
words and answers 0 there: it reads no credentials, release file or pins,
makes no folder and sets no output. A wrong input of the action is still
refused, since the inputs come first.

- Not taken: reading every file and input before a target of nothing,
  so a wrong `credentials` line fails a deleted tag's run too. That run
  does nothing, so nothing of it can be wrong; the same line fails the
  next push.
- Not taken: one reader for every event. Each event file has its own
  fields, and each reader keeps its own cases.

### 2. A push publishes whichever branch it pushed

`push.ts` reads `deleted` and `ref`, and no longer reads
`repository.default_branch`. Where `deleted` is `true`, the target is
nothing, whatever the ref: a deleted branch is closed by the same
deletion's `delete` event, and its `after` names no commit to publish.
Otherwise a ref `refs/heads/<branch>` with a non-empty branch is
published, `<branch>` as git names it, `bolt/flume-reads-its-store` for
`refs/heads/bolt/flume-reads-its-store`. Any other ref, a tag's or none,
is refused naming it.

`runPush` passes the pushed branch where it passes the default branch
today, to `publishArgs` and `followArgs`, and runs as it does: the
publish once, then a follow of each version it named, whatever another
answered. A bolt's version, `0.31.0-bolt.flume-reads-its-store.2`, is a
version like any other to the action.

- Not taken: the action keeps `main` and `bolt/**` as the branches it
  publishes. The policy names which branches move a channel, and an
  action reads each fact of the policy from the tool
  (`a-tools-action-reads-the-policy-from-the-tool@c6564912c0dd`). The
  workflow's trigger already filters the branches, and the cloud gives
  `timber.publish` only for main or a bolt's branch
  (`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity@4a6e12e06bfa`).
- Not taken: a pushed tag published or let pass. The one workflow's
  `push` trigger names branches alone, so a tag reaches the action only
  from a hand-written trigger, and the action publishes no tag.

### 3. A deleted branch runs `timber close --branch <branch>`

`delete.ts` reads `ref_type` and `ref`. A `branch` gives the close of
`ref`; a `tag` gives nothing, with words naming the tag; any other
`ref_type`, or no `ref`, is refused naming what it lacks. A close, as a
push, takes its drive from the input `drive` and is refused without
one. A deleted tag needs no drive.

`run.ts` gets `runClose`, which runs
`timber close --branch <branch> --drive <drive> --json` once in the
checkout at the run's commit, the default branch's head, with the same
bindings, login and folders as every run, and no setup. Close's answer
is read as an apply's: `answer` its kind, `result` its JSON as printed,
the step failed on any answer but `ok` or any exit but 0, and no output
where it printed no answer. `readApply` becomes one reader of a single
command's answer that names its command, used by the apply and the
close.

The form is the action's choice, matching `publish` and `follow`, which
take the branch as `--branch`. timber's change that builds the close
names its command line; where it names another, the arguments change in
`closeArgs` alone.

- Not taken: `timber close <channel>`. The action does not know which
  channels a branch moved; timber does, from the policy's patterns.
- Not taken: closing only a branch under `bolt/`. Which branches a
  pattern names is the policy's.

### 4. A deleted tag does nothing, and succeeds

GitHub's `delete` trigger takes no filter, so every deleted tag starts
the run. A refusal would fail a run at each tag that a person or a tool
deletes, though none asks anything of timber. The action prints one line
naming the tag and answers 0, with no act.

- Not taken: refusing a deleted tag as a pushed tag is refused. A pushed
  tag reaches the action only where a workflow asks for it; a deleted
  tag reaches it in every repository that runs the one workflow.

### 5. The dispatch's `channel` goes to the apply and picks the installation

`dispatch.ts` reads `channel` beside `component`, `environment` and
`after`: one word, as they are, `/` allowed. It is refused with `after`,
naming both, since `timber follow` takes no channel. It is kept with
`environment`, and is otherwise not named.

`timberArgs` places `--channel <channel>` after `--component` and
before `--drive` in the apply. `statusArgs` does not change: status
lists every installation already. `readInstallation` takes the
dispatched channel and keeps the installations of the environment's
name, of the component where one is named, and of that channel where
one is named, matching status's `channel` of each installation; the
words of its refusals name the channel where one is named. timber
records each report under the installation and the channel
(`each-bolt-moves-an-alpha-channel-of-its-own`, outcome 3), so status
names the installation of a pattern once for each channel that it made.

- Not taken: `timber status --channel <channel>`. It asks timber for a
  flag that the filter does not need.
- Not taken: reading the version from the dispatched channel's head
  directly. Status's installation names the version that it should run
  and its setup in one answer, as for any environment.

### 6. A credentials line with no value names no credential for the run

`readCredentials` answers the credentials and, apart, each name whose
line gave no value, with its line's number. The checks of each line's
form stay: a line with no `=`, an empty name, a name of another form,
and a name given on two lines, whatever their values, are refused by
their numbers. `run.ts` prints, after the masks, one line for each name
with no value, saying that line `<n>` gives `<name>` no value, so the
run names no such credential and timber refuses it where the applied
installation names it. No file is written for it, and the bindings'
`[credentials]` leaves it out; with no credential left, the bindings
name no `[credentials]`.

The action does not know which credentials the applied installation
names: status names none. Only the installation's target needs a
credential, and timber's apply refuses a target's credential that the
bindings do not name, naming it
(`a-targets-credential-is-a-file-the-host-names@f1abd34b3dd0`). So the
error stays where the installation needs the credential, in the target's
own words, and a run that needs no credential, a push or a deletion,
never fails on one. GitHub gives each run only its own environment's
secrets (`timber-runs-in-a-ci-job-by-its-own-action@0c68e560ce61`,
point 4), so a line that reads a secret this run lacks is a line with no
value. timber's workflow reads the environment's one secret,
`TIMBER_CREDENTIALS`, which gives a push no line at all; a workflow that
names each credential by a secret of its own gives a line with no value
for each secret the run lacks.

- Not taken: refusing a line with no value. It fails a run that needs no
  such credential, and names a line where timber names the target that
  needs it.
- Not taken: reading which credentials the installation names and
  refusing an empty one there. Status names no credential, and timber's
  apply already refuses it with the target's own words.
- Not taken: letting a name given twice pass where one line has no
  value. Two lines of one name are a wrong input, whatever this run's
  environment holds.

The rule is what this change builds, and guides no work outside it: the
workflow that timber writes gives each environment's credentials in its
one secret. It stays in `credential-files` and is proposed to Boom as no
claim (`boom-holds-an-invariant-or-a-decision-only-where-it-guides-other-work`).

### 7. The README shows the one `timber.yml`

The README's first example becomes the workflow of
`every-merge-and-each-deploy-runs-one-timber-workflow@cd1675e7209f`
whole, as timber writes it, with one line more: the step's
`registry: ${{ vars.TIMBER_REGISTRY }}`, which this major requires
(decision 8). Its job names the dispatch's environment with
`deployment: false`, holds `contents: write`, `deployments: write`,
`id-token: write` and `packages: write`, and reads `drive` from the
repository's variable `TIMBER_DRIVE` and `credentials` from the
environment's secret `TIMBER_CREDENTIALS`. The README says that this
release of the action makes no deployment record, so `deployments:
write` is held as timber writes it and goes unused by the action, and
that `deployment: false` keeps GitHub from recording each run of the
job as a deployment.

The sections "Main's publish job" and its later job's use of
`published` go; the output `published` stays, as no output is removed.
"The push" says that a push of any branch publishes and that timber
judges it, and a new section says what a deleted branch and a deleted
tag do. "The dispatch" names `channel`, and "Credentials" says that the
environment's one secret gives the step its credentials, and what a
line with no value does.

- Not taken: leaving `deployments: write` out until the action records
  each apply. The README's workflow would differ from the one timber
  writes in a second line, and each caller would edit it again when the
  action starts recording, with no change to the action's inputs.
- Not taken: `credentials` as one line for each credential, each read
  from a secret of its own. timber's setup keeps each environment's
  credentials in one secret, and the README shows the file that timber
  writes.

`action.yml` keeps its inputs, outputs and description. Its comment and
the descriptions of `drive`, `answer` and `result` name the deleted
branch's close.

### 8. The registry's inputs stay, and a waiting unit removes them

The action keeps `registry` as a required input, with
`registry-username` and `registry-password`, and the README's workflow
names `registry` from the repository's variable `TIMBER_REGISTRY`. This
departs from `timber-binds-the-registry-of-the-checkouts-drive@172500e05fa2`,
outcome 4, which says that no workflow names the registry and that
timber's action and its push step take no registry input. The action
writes the input's registry into timber's bindings and logs in to its
host, and production's cloud does not name the registry at sign-in yet.
The waiting unit `timbers-action-takes-no-registry-input` removes the
three inputs from both actions once production's cloud names the
registry at sign-in and timber reads it there (proposal, Out of scope).

- Not taken: removing the registry's inputs in this change. timber
  would bind no registry, so every publish, follow and apply would
  fail, and the removal moves the major of the action and of its push
  step, which this change does not touch.
- Not taken: the README's workflow with no `registry`, as timber writes
  it. The step would lack an input that v1 requires, and every run
  would be refused before its first act.

## Risks / Trade-offs

- [timber has no close and no channel on an apply until its change
  lands] → A deletion's close and a channel's apply fail, naming
  timber's exit and its words, until the action's release names a
  timber that has them. The action's release waits on that timber
  (proposal, Out of scope).
- [timber names its close or status's channel otherwise] → `closeArgs`
  and the channel filter of `readInstallation` are the only places that
  name them, and a fix changes those with their tests.
- [Every deleted branch, a unit's or a change's among them, runs a job
  that installs timber and runs its close] → timber's close must answer
  `ok` for a branch that moved no channel, or every deletion fails. This
  is said to the planner for timber's change.
- [A closed channel's removal applies at the default branch's head with
  no setup where status names no installation of that channel] → The
  log says why, and timber's apply answers. A status that names the
  closed channel's installation, with its setup, is timber's.
- [A push of any branch publishes] → A hand-written workflow with an
  unfiltered `push` trigger publishes each branch that timber's policy
  lets publish, and timber refuses the rest.
- [The README's workflow differs from the one `timber init actions`
  writes by its `registry` line] → A caller whose file timber wrote adds
  that one line until the change that removes the input. The README
  names the line as the one timber's file lacks.
- [GitHub fails a job with `deployment: false` whose environment holds a
  custom deployment protection rule] → The job holds it as timber writes
  it, and the README says so beside the environment.

## Migration Plan

No input or output of `action.yml` is added or removed, so `v1` stays.
A caller moves to the README's `timber.yml` in place of its
`publish.yml` and its dispatch-only `timber.yml`, or lets `timber init
actions` write it. The release of the action that names a timber with
the close and the apply's channel waits on that timber's release.
Rolling back is the previous release of the action, which refuses a
push of a bolt and a deletion as before.
