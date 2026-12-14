# Tasks

## 1. Reading a push and the drive

- [x] 1.1 Write `action/src/push.ts`, whose `readPush` reads `ref` and `repository.default_branch` from a push's event file. It answers the default branch, and refuses a ref other than `refs/heads/<default branch>`, naming the ref and the default branch (`run-inputs`, "A push publishes only the default branch"; design decision 2). It also refuses an event file that is not JSON, or that names no default branch. Write one table of cases in `action/src/cases/push/`, compared as snapshots by `action/src/push.test.ts`: a push of the default branch, of another branch, of a tag, a file that is not JSON, and one with no default branch. Check that `devenv shell -- moon run action:test` passes.
- [x] 1.2 In `action/src/inputs.ts`, read the input `drive`. An empty value is none. Refuse a value that is not of letters, digits, `-` and `_`, naming `drive` and the value (`run-inputs`, "A push names the drive by the action's drive input"; design decision 3). Add the cases `a-drive-of-another-form.json` and `a-drive.json` to `action/src/cases/inputs/`, and update the inputs' snapshots with `devenv shell -- node --test --test-update-snapshots action/src/inputs.test.ts`. Read each changed snapshot. Check that `devenv shell -- moon run action:test` passes.
- [x] 1.3 Write `action/src/event.ts`, which reads the run's target from the event's name, the event file's text and the checked `drive` input (design decision 1):
  - `workflow_dispatch` gives the dispatch through `readDispatch`. A `drive` input that names another drive than the dispatch's is refused, naming both (`run-inputs`, "A dispatch's drive is the dispatch's").
  - `push` gives the push through `readPush`, with the drive from the input. A push with no `drive` is refused, naming `drive`.
  - Any other event is refused, naming it (`run-inputs`, "The action runs in a workflow dispatch or a push").
  - A missing event file is refused, as `readDispatch` refuses it today.

  Take the event's name out of `readDispatch`. Move the cases that read the event's name or the event file's presence, `a-push.json` and `no-event-file.json`, from `action/src/cases/dispatch/` to a new table, `action/src/cases/event/`, compared by `action/src/event.test.ts`. Rename `a-push.json` there to `a-pull-request.json`, and give it the event `pull_request`. Add these cases: a push with no drive, a push of the default branch with a drive, a dispatch whose `drive` input names another drive, and one whose `drive` input names the same drive. Update the dispatch's snapshots with `--test-update-snapshots`, and read each changed one. Check that `devenv shell -- moon run action:test` passes.
- [x] 1.4 In `action.yml`, add the input `drive`: `required: false`, `default: ''`, described as the drive a push publishes to, by its id, which a dispatch names itself. Set the description to the line of design decision 8. In `action/src/metadata.test.ts`, assert that the description names `timber environment` and `landing`, and that `drive` is not required and defaults to `''` (`marketplace-action`, "The description is one line"; `run-inputs`, "The action's inputs"). Check that `devenv shell -- moon run action:test` passes.

## 2. The publish and its follows

- [x] 2.1 In `action/src/timber.ts`, write the publish's and the follow's command lines: `publish <head> --branch <branch> --drive <drive> --json`, and `follow <version> --component <component> --branch <branch> --drive <drive> --json` (`publish-run`). Read the publish's answer in the JSON shape that `crates/timber-core/src/publish.rs` prints at timber's `v0.18.0`, and write the following (design decisions 5 and 6):
  - each component whose answer is `ok` with `published: "version"`, with its version and its tag, in the answer's order
  - `published`, as one JSON object
  - the step's failure in timber's words for each component and for the policy that did not answer `ok`, or naming the exit code and the standard error where timber printed no answer
  - a follow's exit and words for each channel that did not answer `ok`
  - the worst kind of several exits, unreadable over refused over absent, where an exit that names no kind counts as unreadable

  Write a unit test for each in `action/src/timber.test.ts`:
  - one component published
  - each component unchanged
  - two components, one refused
  - a refusal before any component
  - a publish that printed no JSON
  - a follow that held a channel
  - a follow that exited 1

  Check that `devenv shell -- moon run action:test` passes.
- [x] 2.2 In `action/src/run.ts`, run a push's target after the same folder, masks, install, checkout, credentials, bindings and Docker login as a dispatch. Then:
  1. Run the publish once.
  2. Print its output.
  3. Where the publish answered, run one follow for each version it named, in order, whatever an earlier follow answered, and print each follow's output.
  4. Set `answer`, `result` and `published` through `$GITHUB_OUTPUT`.
  5. Fail as `publish-run` says.

  Read the inputs before the event, so `event.ts` takes the checked `drive`. Keep every refusal before the first act. Add the output `published` to `action.yml`. Write a unit test for each path in `action/src/run.test.ts`, over the fake `System` with a push's event file:
  - a publish and its follow answered `ok`, with the command lines in order, the three outputs and the run's folder removed
  - a publish that names no version, which runs no follow and succeeds with `published` `{}`
  - a publish refused before any component, which runs no follow and fails
  - two components, one refused, which follows the other and fails with `answer` `refused`
  - a follow that exits 1, which fails with `published` still set
  - a push of another branch, after which the fake records no download, file or process

  Check that `devenv shell -- moon run action:test` passes.
- [x] 2.3 Propose to Boom design decisions 1 to 7 as one decision that binds timber-action. On a push of the default branch, timber-action publishes the head to the drive that its `drive` input names. It follows each version that the publish named, by its component, and gives `published`. It leaves the landing to timber. Load the skill `boom:proposing-claims` first. Cite `mains-ci-job-runs-timber-follow-after-its-publish`, `a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity`, `publish-refuses-a-revision-that-has-not-landed` and `timber-runs-in-a-ci-job-by-its-own-action`. Check that `boom show <name>` lists the proposed version. No moon task runs a proposal.

## 3. The listing and the README

- [x] 3.1 In `README.md`, make these changes (design decision 9, `marketplace-action`):
  - After the dispatch's job, add the whole `.github/workflows/publish.yml`.
  - Say why the publish job needs `contents: write` and the concurrency group.
  - Add `drive` to the inputs table and `published` to the outputs table, with an example that reads a release's tag with `fromJSON`.
  - Say that the action runs on a `workflow_dispatch` or a `push` of the default branch, and refuses any other event.
  - Keep the release section's pin at timber `0.18.0` alone. Say that a publish job on it pushes the version's artifacts and tag, and that its publish and follow reach the drive's store only with a timber that carries the job's sync. A release names such a timber only once a timber release writes the cloud's timber store v3 and boomdrive-planner says so.

  No task reads Markdown (`no-task-reads-markdown`), so check this by hand. Copy each of the README's two workflow blocks to a file of its own in the scratchpad, outside the tree, and check that `devenv shell -- actionlint <each file>` finds no error. Then read the README's inputs and outputs against `action.yml`.
- [x] 3.2 Propose to Boom a new version of `timber-action-is-listed-as-timber-apply-in-layers-and-orange` whose decision 2 names the description of design decision 8. The name `Timber Apply` and the branding stay the same. Load the skill `boom:proposing-claims` first. Cite `timbers-action-is-a-github-marketplace-action`. Check that `boom show timber-action-is-listed-as-timber-apply-in-layers-and-orange` lists the proposed version. No moon task runs a proposal.
- [x] 3.3 Propose to Boom the pin of design.md's Non-Goals as one decision that binds timber-action. Each release of the action names timber `0.18.0` exactly. No release names a later timber until a timber release writes the cloud's timber store v3 and boomdrive-planner says so. Quote boomdrive-planner's words of 2026-12-14 as its source. Load the skill `boom:proposing-claims` first, and cite `a-timber-action-release-names-one-timber-release-and-its-digests`. Check that `boom show <name>` lists the proposed version. No moon task runs a proposal.
- [x] 3.4 Merge the base `bolt/timber-applies-an-environment-in-a-github-job` at `e661d3f` into this branch. The base archived `timbers-action-is-listed-on-github-marketplace`, which added the requirements "A release is listed by its maintainer's publish" and "The first listing is the owner's act" at the end of `openspec/specs/marketplace-action/spec.md`, so this change's archive conflicted with it there. Keep the base's `openspec/specs/marketplace-action/spec.md` as the base has it, and leave this change unarchived, so that its archive adds "The README shows main's publish job" after the base's two requirements and modifies "The description is one line" in place. Check it in a copy of the place's `openspec` folder outside the place: `devenv shell -- openspec archive timber-action-publishes-and-follows-a-landing --yes` succeeds, `devenv shell -- openspec validate <spec> --type spec --strict` passes for `marketplace-action`, `publish-run` and `run-inputs`, and the archived `marketplace-action` spec holds the base's two requirements and this change's. No moon task runs an archive.
