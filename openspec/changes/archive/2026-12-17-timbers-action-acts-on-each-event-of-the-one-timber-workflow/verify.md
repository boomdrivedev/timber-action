# Verify: timbers-action-acts-on-each-event-of-the-one-timber-workflow

The branch `change/timbers-action-acts-on-each-event-of-the-one-timber-workflow`
at `ace9360` was verified against
`bolt/timbers-action-runs-the-one-timber-workflow` at `61d54ca`.

Verdict: the checks pass, every task is done, the change is valid, and
the work meets every requirement and scenario of its seven specs. The
change is ready to archive.

## The repository's checks

`sluice exec bolt/timbers-action-runs-the-one-timber-workflow` ran the
checks for what the branch touched, and they passed.

| Task | Outcome |
|---|---|
| `root:format` | passed: 83 files formatted, 0 changed |
| `action:lint` | passed, with 2 warnings |
| `action:typecheck` | passed |

The two lint warnings are `noTemplateCurlyInString` at
`action/src/metadata.test.ts:51` and `:53`. This change does not touch
that file.

The gate runs `check-static`, which is format, lint, typecheck and
licences. It runs no unit test, and this stage ran no test suite of its
own. The unit tests and their committed snapshots were read against the
specs.

## OpenSpec

- `openspec instructions apply --change timbers-action-acts-on-each-event-of-the-one-timber-workflow --json`:
  `state` is `all_done`, and all 9 tasks (1.1 to 4.1) are done.
- `openspec validate timbers-action-acts-on-each-event-of-the-one-timber-workflow --strict`:
  `Change 'timbers-action-acts-on-each-event-of-the-one-timber-workflow' is valid`.

## The specs against the work

### run-inputs

- **The action runs in each event of the one timber workflow.**
  `readEvent` (`action/src/event.ts`) accepts `workflow_dispatch`,
  `push` and `delete`, and refuses every other event by its name. The
  case `a-pull-request` gives "…this run's event is pull_request". The
  push and deletion scenarios are covered under publish-run and
  close-run.
- **A push publishes the pushed branch.** `readPush`
  (`action/src/push.ts`) publishes the branch of each
  `refs/heads/<branch>`, and no longer reads the default branch. The
  cases `a-push-of-a-bolts-branch` and `a-push-of-another-branch` give
  the branch. `a-push-of-a-tag` and `a-ref-of-no-branch` are refused,
  each naming its ref. `no-ref` is refused, naming the push's ref. In
  `run.test.ts`, "a push of a tag is refused before any download, file
  or process" checks that the run acts on nothing.
- **A push or a deleted branch names the drive by the action's drive
  input.** `readEvent` refuses a push of a branch, and a deleted branch,
  when the input `drive` is empty. Each refusal names the drive. The
  covering cases are `a-push-with-no-drive` and
  `a-delete-of-a-branch-with-no-drive`, and the run test "a deleted
  branch with no drive is refused naming drive…". `readInputs` refuses a
  drive of another form by its value.
- **A name is one word.** `readDispatch` checks that `component`,
  `environment`, `channel` and `after` are each one word. The covering
  cases are `name-not-one-word` and `channel-not-one-word`
  (`alpha/a bolt`).
- **Every refusal comes before anything is downloaded, written or
  run.** `run()` reads the inputs, the event, the credentials, the
  release, the pins, the machine and the repository before
  `makeRunFolder`. The credentials are read after the event for a push
  of any branch and for a deletion alike. A target of nothing returns
  before any act.
- **The dispatch may name its environment's channel.** The environment
  target holds `channel`. A `channel` with `after` is refused, naming
  both (case `a-channel-with-an-after`). `timberArgs` places
  `--channel` after `--component` and before `--drive`.

### close-run

- **A deleted branch runs timber's close once.** `runClose`
  (`action/src/run.ts`) runs `closeArgs` once, in the checkout at the
  run's commit, after the same bindings, login and folders as any run.
  The run test "a deleted branch runs one close at the run's commit…"
  checks that the one timber run is
  `close --branch bolt/flume-reads-its-store --drive d1 --json`, that
  its `cwd` is the checkout, and that the checkout is at `sha`.
- **A deletion's event file names its ref and its type.** `readDeletion`
  (`action/src/delete.ts`) refuses a file that is not JSON, a missing
  or empty `ref`, a missing `ref_type`, and a `ref_type` of another
  kind. The refusal of a `ref_type` of another kind names it (`note`).
  These are the 8 cases of `action/src/cases/delete/`.
- **A deleted tag does nothing.** A tag deletion becomes the target of
  nothing, with words that name the tag. The run test "a deleted tag
  with no drive does nothing…" checks exit 0, no act, one line that
  names `v0.2.0`, and no output.
- **The step's outputs are close's answer.** `runClose` sets `answer`
  and `result` only when close printed an answer. The run tests check
  `{answer: ok, result}` on ok, and `{}` on exit 2 with no JSON.
- **The step fails where close fails.** `readCommand("close", …)` fails
  on any answer but ok, and on any exit but 0. The run tests check
  `refused`, which carries timber's words, and exit 2, which gives
  "timber close printed no answer: it exited 2: error: unrecognized
  subcommand 'close'".

### apply-run

- **The action applies the dispatched environment once.** In the run
  test "a dispatch of a bolt's channel…", timber runs `status`,
  `verify`, and then
  `apply preview --component site --channel alpha/b --drive d1 --json`.
- **An apply runs at the revision of the version it applies.**
  `readInstallation` keeps only the installations of the dispatched
  `channel`. The same run test verifies `0.31.0-bolt.b.4`, which is
  `alpha/b`'s version, not `alpha/a`'s. It then checks out `r2`.
- **A read that names no revision leaves the run's commit.** In the run
  test "a dispatch of a channel that status names for no installation…",
  no verify runs, the log line names `preview` and `alpha/b`, and the
  apply runs at `sha` with `--channel alpha/b`. In `timber.test.ts`,
  "a status with no installation of the dispatched channel names none,
  naming the channel" covers the same read.

### publish-run

- **The action publishes the push's head once.** `runPush` passes the
  pushed branch to `publishArgs`. The run test "a push of a bolt's
  branch publishes and follows on that branch" covers it.
- **The action follows each version the publish named.** `followArgs`
  takes the same branch. The same test runs
  `follow 0.31.0-bolt.flume-reads-its-store.2 --component site --branch bolt/flume-reads-its-store`.
- **A push that deleted its ref publishes nothing.** `readPush` answers
  nothing when `deleted` is `true`, whatever the ref. The cases are
  `a-push-that-deleted-its-branch` and `a-push-that-deleted-a-tag`. The
  run test checks exit 0, no act, one line that names the ref, and no
  output.

### credential-files

- **A wrong line is refused by its number.** Two lines of one name are
  refused whatever their values. The case
  `a-name-given-twice-once-with-no-value` gives "lines 1 and 2 of the
  input credentials both name cloudflare".
- **A line with no value names no credential for the run.**
  `readCredentials` answers `noValue` apart from the credentials, and
  `run()` prints `noValueWords` for each line with no value. The run
  test "a push with a credential of no value…" covers the rest: one
  credential file, `onepassword`; bindings that name `onepassword`
  alone; a log line that names `cloudflare` and line 1; and the
  publish runs. The case `every-line-with-no-value` gives no
  credential. `writeCredentials` writes no folder for an empty list,
  and `renderBindings` gives no `[credentials]` for no files.

### installation-setup

- **The action reads the installation's setup from status.** The setup
  comes from the one installation of the dispatched channel. In the run
  test "a dispatch of a bolt's channel…", `alpha/b` names `proto`. The
  order is `tar` and `proto install`, then `timber apply`, and the
  apply's `PATH` starts with proto's folders.
- **An installation with no setup applies with the runner's
  variables.** When no installation of the channel is found, the log
  says why and no setup is installed. The run test "a dispatch of a
  channel that status names for no installation…" covers it.

### marketplace-action

- **The README shows the user's whole job.** The first example is the
  whole `timber.yml`. Its triggers are `push` of `main` and `bolt/**`,
  `delete`, and `workflow_dispatch`. The dispatch's inputs are `drive`,
  `component`, `environment`, `channel` and `after`. The one job runs
  one step, `boomdrivedev/timber-action@v1`. `actionlint` finds no
  error in the README's workflow.
- **The README shows a checks job's push.** It follows the timber
  workflow, unchanged in substance.
- **The README's step names its inputs.** A `diff` against the
  workflow that `boom show every-merge-and-each-deploy-runs-one-timber-workflow`
  prints, at `cd1675e7209f`, shows one line alone:
  `registry: ${{ vars.TIMBER_REGISTRY }}`. The README names that line
  as the one that timber's file lacks.
- **The README's job holds the permissions that timber writes.** The
  workflow has `permissions: {}`. The job has the four grants. The
  README says that this release makes no deployment record and leaves
  `deployments: write` unused.
- **The README's job runs in the dispatch's environment.** The job has
  `environment.name: ${{ inputs.environment }}` and
  `deployment: false`. The README says that a push or a deletion gets
  no environment's secrets, and that GitHub fails the job where the
  environment holds a custom deployment protection rule.
- **The README's job runs one run of a group at a time.** The group is
  `timber-${{ inputs.environment || inputs.after || github.ref }}-${{ inputs.channel }}`,
  with `cancel-in-progress: false`.
- **REMOVED: The README shows main's publish job.** The section and the
  later job that read `published` are gone. `published` stays in the
  outputs' table. `grep -e 'default branch' -e 'publish.yml'` finds
  only the line "GitHub runs a `delete` trigger from the default
  branch", which is correct.

`action.yml` keeps every input, output and default. Its comment, and
the descriptions of `drive`, `answer` and `result`, name the deleted
branch.

## Commits

Each of the 12 commits since `61d54ca` has a DCO `Signed-off-by` line
and a Conventional Commits subject.

## Observations that block nothing

- The change adds four prose lines wider than the rest. `README.md`
  has the line "names by `TIMBER_REGISTRY`. The push needs no other
  step…" and the line "…keeps its publish's and its follows' records
  in the run's". `action/src/timber.ts` has a header comment line, "the
  pushed one, and timber judges which channels that branch moved.
  timber prints one JSON document,", and the `wanted` doc comment of
  `Installation`. The formatter accepts all four.
- The proposal's out-of-scope list says what waits on timber. A bolt's
  publish, `close --branch`, `apply --channel` and status's channel of
  each installation work only after a release of the action names a
  timber that has them.
