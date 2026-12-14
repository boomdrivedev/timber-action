# Verify: timber-action-publishes-and-follows-a-landing

The verify stage checked the branch
`change/timber-action-publishes-and-follows-a-landing` at `34f7089`,
which was cut from `bolt/timber-applies-an-environment-in-a-github-job`
and holds that base at `e661d3f`.

Result: the checks pass, every task is done, the change is valid, and
the work meets each requirement and scenario of its three specs. The
change is ready to archive.

## The repository's checks

`sluice exec bolt/timber-applies-an-environment-in-a-github-job` ran
the checks for the files that the branch changes since `e661d3f`.

| Task | Outcome |
|---|---|
| `root:format` | passed, 66 files, 0 changed |
| `action:install` | passed |
| `action:lint` | passed, 45 files, no fixes |
| `action:typecheck` | passed |

sluice recorded 3 results for `34f7089`.

## OpenSpec

- `openspec instructions apply --change timber-action-publishes-and-follows-a-landing --json`
  gives the state `all_done`: 11 of 11 tasks are done.
- `openspec validate timber-action-publishes-and-follows-a-landing --strict`
  gives "Change 'timber-action-publishes-and-follows-a-landing' is valid".
- `openspec archive timber-action-publishes-and-follows-a-landing --yes`,
  in a copy of the `openspec` folder outside the place, applies
  `marketplace-action` (+1, ~1), creates `publish-run` (+8) and applies
  `run-inputs` (+4, ~3, -1). `openspec validate <spec> --type spec --strict`
  passes for each of the three. The archived `marketplace-action` spec
  holds the base's "A release is listed by its maintainer's publish" and
  "The first listing is the owner's act", then this change's "The README
  shows main's publish job", and "The description is one line" in its
  place.

## The work against the specs

### publish-run (new)

| Requirement | Where the work meets it |
|---|---|
| The action publishes the push's head once | `run.ts` `runPush` runs `publishArgs(sha, branch, drive)` once, after the same folder, masks, install, checkout, bindings and login as a dispatch, and runs no apply. `run.test.ts` checks the command lines for `main` and for `trunk`, in the checkout, with no `INPUT_TOKEN`. `timber.test.ts` checks both command lines with `trunk`. |
| The action follows each version the publish named | `readPublish` takes each component whose answer is `ok` with `published: "version"`, in the answer's order. `runPush` runs `followArgs` for each, whatever an earlier follow answered. `run.test.ts` covers one component, two components with one refused, and two follows where the first fails. |
| A publish that names no version follows nothing | `run.test.ts`: each component unchanged gives no follow, exit 0 and `published` `{}`. |
| A publish with no answer follows nothing | A refusal at the top gives no releases. Where the publish printed no JSON, the step fails naming the exit code and the standard error. `run.test.ts` and `timber.test.ts` cover the landing's refusal and an exit 101. |
| The step fails where the publish or a follow fails | `readVersionFollow` fails on a non-zero exit, or on a channel that did not answer `ok`. A held channel answers `ok` with `after: "held"`, so a hold with exit 0 succeeds. `timber.test.ts` covers the hold and the refusal of `beta`. `run.test.ts` checks that `published` stays set. |
| The step's outputs are the publish's answer | `answer` is `worst` of the publish's kind and each follow's kind. An exit that names no kind counts as unreadable (`exitKind`). `result` is the publish's JSON as printed. Where the publish printed no answer, the step sets no output. Tests cover `ok`, `refused`, `unreadable` and no answer, and `worst` over 1, 3 and 4. |
| The output published names each version and its tag | `publishedJson` gives one object of the component, its `version` and its `tag`, and `{}` where there are none. |
| timber pushes each version's tag with the action's token | `checkout.ts` keeps `token` as `http.<server>/.extraheader` in the checkout's local configuration, not as an argument. The run's folder, which holds the checkout, is removed in `finally`. `run.test.ts` checks the removal. |

`readPublish` reads the JSON that `crates/timber-core/src/publish.rs`
prints at timber `v0.18.0`: `{"policy", "components"}`, each component
`answer_json` with `component`, and `Published` tagged by `published`
with `version` and `tag`.

### run-inputs (modified)

| Requirement | Where the work meets it |
|---|---|
| The action runs in a workflow dispatch or a push | `event.ts` refuses every other event, naming it. The case `a-pull-request` covers it, with no act. |
| A push publishes only the default branch | `push.ts` refuses a ref other than `refs/heads/<default branch>`, naming both. The cases cover another branch and a tag. `run.test.ts` checks that a push of `refs/heads/feature` makes no act and names `main` and the ref. |
| A push names the drive by the action's drive input | `inputs.ts` refuses a value of another form, naming `drive` and the value (`a-drive-of-another-form`). `event.ts` refuses a push with no `drive` (`a-push-with-no-drive`). |
| A dispatch's drive is the dispatch's | `event.ts` refuses a `drive` input that names another drive, naming both. The cases cover the same drive and another drive. |
| The job grants the identity token | `readInputs` checks both variables first, for a push as for a dispatch. |
| The action's inputs | `action.yml` takes the seven inputs. Only `registry` is required, and `drive` defaults to `''`. `metadata.test.ts` checks `drive`. |
| Every refusal comes before the first act | `run.ts` reads the inputs, the event, the credentials, the release, the machine, the digest, the repository and `GITHUB_OUTPUT` before `makeRunFolder`. |
| The action runs only in a workflow dispatch (removed) | `readDispatch` no longer reads the event's name. `event.ts` holds the events. |

### marketplace-action (modified)

| Requirement | Where the work meets it |
|---|---|
| The README shows main's publish job | After the dispatch's job, the README shows the whole `publish.yml`: `push` of `main`, the group `timber-publish` with `cancel-in-progress: false`, the three permissions, and one step `uses: boomdrivedev/timber-action@v1` with `registry` and `drive`. It has no shell step, no installer, no timber settings and none of timber's commands. |
| The description is one line | `action.yml`'s description is design decision 8's line. `metadata.test.ts` checks that it is one line, and that it names `timber environment` and `landing`. |

No task reads Markdown, so the README was checked by hand. Of its five
YAML blocks, two are whole workflows, the dispatch's job and main's
publish job. Each was copied to a file outside the tree, and
`devenv shell -- actionlint` found no error in either. The other three
are fragments: the two steps of the credentials and the registry's
login, and the later job that reads `published` with `fromJSON`. The
README's inputs and outputs tables name the inputs and outputs of
`action.yml`.

## Boom

`boom show` lists each proposed version that the tasks name. Each
waits on a person:

- `timber-action-publishes-and-follows-a-push-of-the-default-branch@97fbc40fe1fa`
  (task 2.3) cites the four claims that the task names. It cites
  `mains-ci-job-runs-timber-follow-after-its-publish@32704d75221d`, the
  proposed amendment that makes main's publish job one step of the
  action. Boom marks that source out of date until a person accepts it
  over `5271b38ab406`.
- `timber-action-is-listed-as-timber-apply-in-layers-and-orange@9fb5d4c9801b`
  (task 3.2) amends `70672a614d17` with the new description.
- `each-timber-action-release-names-timber-0-18-0@1179cf006a16`
  (task 3.3) quotes boomdrive-planner's words of 2026-12-14.

## Not run

The gate is `check-static`, so `sluice exec` ran no `action:test`. The
verify stage ran no wider suite. Each task's own check of
`moon run action:test` was the apply stage's.
