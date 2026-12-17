# Tasks

Each test file runs as `devenv shell -- node --test <file>` from the
tree's root, which runs that file's tests of the moon task `action:test`
alone. A table's snapshots are written with `devenv shell -- node --test
--test-update-snapshots <file>`, and each written snapshot is read
against the spec before the check runs again without the flag.

## 1. The event's readers

- [x] 1.1 Rewrite `action/src/push.ts` as design decision 2 says (run-inputs, "A push publishes the pushed branch"; publish-run, "A push that deleted its ref publishes nothing"). It reads the event file's `deleted` and `ref`, and no longer reads `repository.default_branch`. It answers nothing, with words that name the ref and say that a deleted ref publishes nothing, where `deleted` is `true`, whatever the ref; else the branch of a ref `refs/heads/<branch>` whose branch is not empty; else a refusal naming the ref, or saying the push names none. Rewrite the comment at the top of the file to say this, citing `every-merge-and-each-deploy-runs-one-timber-workflow` and `a-tools-action-reads-the-policy-from-the-tool`. In `action/src/cases/push/`, delete `no-default-branch.json`, keep the other four, and add `a-push-of-a-bolts-branch.json` (`refs/heads/bolt/flume-reads-its-store`), `a-push-that-deleted-its-branch.json`, `a-push-that-deleted-a-tag.json`, `no-ref.json` and `a-ref-of-no-branch.json` (`refs/heads/`). Write the snapshots, and check that `devenv shell -- node --test action/src/push.test.ts` passes.
- [x] 1.2 Write `action/src/delete.ts`, the reader of a `delete` event's file, as design decision 3 says (close-run, "A deletion's event file names its ref and its type" and "A deleted tag does nothing"). It answers the branch for a `ref_type` of `branch`, and the tag for `tag`, each the event file's `ref` as GitHub names it, without `refs/heads/` or `refs/tags/`. It refuses, naming what it lacks: a file that is not JSON, a `ref` that is empty or not given, and a `ref_type` other than `branch` or `tag`, naming the `ref_type`. Write `action/src/delete.test.ts` as `push.test.ts` is, one test over the table `action/src/cases/delete/`, with the cases `a-deleted-branch.json`, `a-deleted-bolts-branch.json`, `a-deleted-tag.json`, `no-ref.json`, `an-empty-ref.json`, `no-ref-type.json`, `a-ref-type-of-another-kind.json` (`note`) and `event-file-not-json.json`. Write the snapshots, and check that `devenv shell -- node --test action/src/delete.test.ts` passes.
- [x] 1.3 In `action/src/dispatch.ts`, read the input `channel` as design decision 5 says (run-inputs, "The dispatch may name its environment's channel" and "A name is one word"): one word, as `component`, `environment` and `after` are, held in the environment's target as `channel`, undefined where not named, and refused with `after`, naming `channel` and `after`. Say so in the comment at the top of the file. In `action/src/cases/dispatch/`, add `an-environment-of-a-channel.json` (`environment` `preview`, `component` `site`, `channel` `alpha/flume-reads-its-store`), `a-channel-with-an-after.json` and `channel-not-one-word.json` (`alpha/a bolt`). Write the snapshots, and check that `devenv shell -- node --test action/src/dispatch.test.ts` passes.
- [x] 1.4 Rewrite `action/src/event.ts` as design decision 1 says (run-inputs, "The action runs in each event of the one timber workflow" and "A push or a deleted branch names the drive by the action's drive input"). `Event` is a dispatch, a push of a branch with its drive, a close of a branch with its drive, or nothing with its words. `workflow_dispatch` is read by `readDispatch`, `push` by `readPush` and `delete` by the reader of task 1.2; any other event is refused, naming it and the three events. A push's nothing and a deleted tag need no drive; a push of a branch and a deleted branch are refused without the input drive, naming `drive`. Rewrite the comment at the top of the file to name the four targets. In `action/src/cases/event/`, add `a-push-of-a-bolts-branch-with-a-drive.json`, `a-push-that-deleted-its-branch-with-no-drive.json`, `a-delete-of-a-branch-with-a-drive.json`, `a-delete-of-a-branch-with-no-drive.json` and `a-delete-of-a-tag-with-no-drive.json`. Write the snapshots, and check that `devenv shell -- node --test action/src/event.test.ts` passes.

## 2. timber's commands and the credentials

- [x] 2.1 In `action/src/timber.ts`, make these changes (design decisions 3 and 5; close-run, apply-run):
  - `closeArgs(branch, drive)`, the arguments `close --branch <branch> --drive <drive> --json`.
  - `timberArgs` places `--channel <channel>` after `--component` and before `--drive` in an apply whose dispatch names a channel.
  - `readInstallation` takes the dispatched channel, and keeps the installations whose `channel` is that channel where one is named. Its words name the channel where one is named, such as `timber status names no installation preview of site for alpha/b`.
  - `readApply` becomes one reader of a single command's answer, named by its command, which the apply and the close share, with the words `timber <command> answered …` and `timber <command> printed no answer …`.

  Rewrite the comment at the top of the file to name the close and the channel. In `action/src/timber.test.ts`, keep each test, and add a test for each of these:
  - the close's arguments for `bolt/flume-reads-its-store` and `d1`
  - an apply of `preview` of `site` for `alpha/flume-reads-its-store`, whose arguments name `--channel` in that place
  - a close answered `ok` that succeeds, with its result
  - a close answered `refused` that fails, carrying timber's words
  - a close that exits 2 with no JSON, failing and naming 2 and its standard error
  - status's installation `preview` of `site` for `alpha/b`, among the same installation for `alpha/a`, naming the version of `alpha/b`
  - a status with no installation of the dispatched channel, naming none and naming the channel
  - two installations of one name and no channel dispatched, naming none and naming their components, as today

  Check that `devenv shell -- node --test action/src/timber.test.ts` passes.
- [x] 2.2 In `action/src/credentials.ts`, read a line with no value as design decision 6 says (credential-files, "A line with no value names no credential for the run" and "A wrong line is refused by its number"). `readCredentials` answers the credentials and, apart, the name and line's number of each line that gave no value. Every other refusal stays, and two lines of one name are refused whatever their values. Add the words of the log line for a name with no value, naming the name and its line and no value. Rewrite the comment at the top of the file to say this. In `action/src/cases/credentials/`, keep `a-line-with-no-value.txt`, whose answer now names `onepassword` with no value, and add `a-name-given-twice-once-with-no-value.txt` (`cloudflare=` then `cloudflare=cf_ab`) and `every-line-with-no-value.txt`. Let the table's snapshot hold the names with no value beside the names, and still no value. Write the snapshots, and check that `devenv shell -- node --test action/src/credentials.test.ts` passes.

## 3. The run

- [x] 3.1 In `action/src/run.ts`, act on each of the four targets (design decisions 1 to 6):
  - A target of nothing prints its words and answers 0 right after the event is read: no credentials, release file or pins read, no folder made and no output set.
  - A push passes its own branch to the publish and to each follow.
  - A close runs in a new `runClose`: `closeArgs` once, in the checkout at the run's commit, its answer read by the shared reader of task 2.1, `answer` and `result` set where close printed an answer, and the step failed on any answer but `ok` or any exit but 0.
  - A dispatch passes its channel to `readInstallation`, and its log lines name the channel where one is named.
  - After the masks, the run prints the line of task 2.2 for each credential with no value, and writes and binds only the credentials with values.

  Rewrite the comment at the top of the file to say what each target runs. In `action/src/run.test.ts`, let `pusher` take the pushed ref and `deleted`, and no default branch, and let `statusSays` take the list of installations. Turn the test of a push of another branch into one of a push of `refs/heads/bolt/flume-reads-its-store` that publishes and follows on that branch. Add a test over the fake `System` for each of these:
  - a push of a tag, refused before any download, file or process
  - a push whose event says `deleted: true`: exit 0, no act, one line naming the ref, and no output
  - a deleted branch with `drive` `d1`: one run, `close --branch bolt/flume-reads-its-store --drive d1 --json`, in the checkout at the run's commit, the outputs close's answer, and the run's folder removed
  - a deleted branch whose close answers refused: exit 1, `answer` `refused`, and timber's words in the error
  - a deleted branch whose close exits 2 with no JSON: exit 1, no output, and an error naming 2 and its standard error
  - a deleted branch with no `drive`, refused naming `drive` before any download, file or process
  - a deleted tag with no `drive`: exit 0, no act, one line naming the tag, and no output
  - a dispatch of `preview` of `site` for `alpha/b`, where status names `preview` for `alpha/a` and `alpha/b`: verify of `alpha/b`'s version, the checkout of its revision, the setup that installation names, and `apply preview --component site --channel alpha/b --drive d1 --json`
  - a dispatch for `alpha/b` that status names for `alpha/a` alone: no verify, a log line naming `preview` and `alpha/b`, and the apply at the run's commit with `--channel alpha/b`
  - a push whose `credentials` is `cloudflare=` then `onepassword=ops_ab`: one credential file, the bindings' `[credentials]` naming `onepassword` alone, a log line naming `cloudflare` and line 1, and the publish run

  Check that `devenv shell -- node --test action/src/run.test.ts` passes, and that `devenv shell -- moon run action:typecheck` passes, which shows each module's types agree with the new readers.
- [x] 3.2 In `action.yml`, keep every input and output, each default, and the action's own `description`. Rewrite its comment to say that a push of a branch publishes to the drive that the input `drive` names and that a deleted branch is closed in it. Let the description of `drive` name the push and the deleted branch, and those of `answer` and `result` say that a deleted branch's are its close's. Check that `devenv shell -- node --test action/src/metadata.test.ts` passes, and that `devenv shell -- treefmt --ci action.yml` reports no change.

## 4. The README

- [x] 4.1 In `README.md`, make these changes (design decisions 6, 7 and 8; marketplace-action):
  - Replace the opening's job with the one `timber.yml` of `every-merge-and-each-deploy-runs-one-timber-workflow@cd1675e7209f`, whole, as `boom show every-merge-and-each-deploy-runs-one-timber-workflow` prints it, with one line more in the step: `registry: ${{ vars.TIMBER_REGISTRY }}`. Say what starts it, that `timber init actions` writes it, and that the step's `registry` is the one line that timber's file lacks, which this major of the action requires. Say which repository variables it reads, `TIMBER_REGISTRY` and `TIMBER_DRIVE`, and that the step's `credentials` is the environment's one secret, `TIMBER_CREDENTIALS`.
  - Say why the job holds each permission: `deployments: write` as timber writes it, which this release of the action leaves unused, since it makes no deployment record. Say that its environment is the dispatch's, so a run gets that environment's secrets alone and a push or a deletion gets none; that `deployment: false` keeps GitHub from recording each run as a deployment, and that GitHub fails the job where the environment holds a custom deployment protection rule; and what its concurrency group keeps to one run at a time.
  - Remove the section "Main's publish job", and the later job that reads `published` under "Outputs". Keep `published` in the outputs' table.
  - Say before the section "A checks job's push" that it follows the timber workflow.
  - In "The dispatch", add `channel` to the inputs' table: the channel that the environment's installation follows for this apply, refused with `after`.
  - In "The push", say that a push of any branch publishes it, that timber judges whether the branch's merge publishes, that a push that deleted its ref does nothing, and that a pushed tag is refused.
  - Add a section "A deleted branch" after "The push": the run of `timber close --branch <branch> --drive <drive> --json` at the default branch's head, its outputs and its failure, and a deleted tag that does nothing.
  - In "Credentials", say that the environment's secret `TIMBER_CREDENTIALS` holds a line `<name>=<value>` for each credential that its installation names, that a line with no value names no credential for the run, that the log names it, and that timber's apply refuses it where the installation names it.
  - In "Inputs" and "Outputs", name the deleted branch beside the push.

  No moon task reads Markdown (`no-task-reads-markdown`), so check it by hand: copy the README's workflow into a file in the scratchpad, outside the tree, and check that `devenv shell -- actionlint <that file>` finds no error; copy the workflow that `devenv shell -- boom show every-merge-and-each-deploy-runs-one-timber-workflow` prints into a second file there, and check that `diff` of the two shows the `registry` line alone; then read each changed section against close-run, publish-run, run-inputs, credential-files and marketplace-action, and check that `grep -n -e 'default branch' -e 'publish.yml' README.md` finds no line that says a push of another branch is refused.
