# Verify: timbers-action-takes-the-registry-its-sign-in-names

The branch `change/timbers-action-takes-the-registry-its-sign-in-names`
at `b3c4cca` was verified against
`bolt/timbers-action-binds-the-registry-its-sign-in-names` at `683b8e9`.

Verdict: the checks pass, every task is done, the change is valid, and
the work meets the requirements of its six specs as far as the
repository can show. Two proofs are live and come later, as the design
says: main's own publish, and the check on staging that a person runs.
The change is ready to archive.

## The repository's checks

`sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names`
ran once, exited 0 and answered `passed: 8 tasks`.

| Task | Outcome |
|---|---|
| `root:format` | passed: 100 files, 0 changed |
| `root:lint`, `root:lint-actions`, `root:lint-shellcheck` | passed |
| `root:licenses` | passed |
| `action:lint` | passed, with 2 warnings |
| `action:typecheck` | passed |
| `action:release` | passed |

The two warnings are `noTemplateCurlyInString` at
`action/src/metadata.test.ts:57` and `:59`, on lines that this change
only moved down.

These checks run no unit, seam or GitHub job test, and this stage ran
none of its own. The tests and their snapshots were read against the
specs. That they pass rests on the apply stage's ticked tasks.

## OpenSpec

- `openspec instructions apply --change timbers-action-takes-the-registry-its-sign-in-names --json`:
  `state` is `all_done`, 13 of 13 tasks complete.
- `openspec validate timbers-action-takes-the-registry-its-sign-in-names --strict`:
  `Change 'timbers-action-takes-the-registry-its-sign-in-names' is valid`.

## The specs against the work

### cloud-sign-in

- **A run signs in to the cloud for its drive.** `run()`
  (`action/src/run.ts`) calls `signIn` after its last check of the
  inputs and before `makeRunFolder`, with the dispatch's drive or the
  target's. `sign-in.test.ts` checks the audience, the bearer and the
  body `{"store":"timber_d1"}`. `run.test.ts` checks that a push's first
  acts are the two sends, and that a deleted tag has no act.
- **The cloud's address is TIMBER_CLOUD, else timber's cloud.**
  `cloudOrigin` takes an `https` origin, or `http` on a loopback host.
  The tests cover staging, a loopback host, and three refused addresses
  with nothing sent.
- **The sign-in's answer names the run's registry.** `readAnswer` joins
  `name` and `path`, and `run()` prints the registry. The tests set
  `TIMBER_REGISTRY` to another registry, which changes nothing.
- **An account that names no registry is refused.** The words are those
  of design decision 5. `run.test.ts` checks a dispatch, a push and a
  delete: the two sends alone, and no output.
- **An answer of no form is refused.** The tests cover an answer that is
  not JSON, one with no `registry`, and seven registries of no form, a
  name with a scheme among them. Each refusal is checked to hold no
  token.
- **The cloud's refusal is carried in its words.** The tests cover a 404
  with `store` and its words, a 500 with none, and a token address that
  answers 500, after which nothing is sent to the cloud.
- **A busy cloud is asked again.** `signIn` tries three times, 2 and
  then 5 seconds apart, each with a new identity token. The tests cover
  busy once, busy three times, and a cloud that is not reached.
- **The sign-in's tokens stay in memory.** Each token is masked as it is
  read. `run.test.ts` finds neither in a file, a program's arguments or
  variables, and each in its mask's line alone.
- **The sign-in is proven on staging, by hand.**
  `action/scripts/sign-in-registry.ts` makes the workflow from the
  README, checks the publish's store, and removes its files by a commit.
  Its settings, workflow and log reading have tests. The moon task is
  uncached and tagged `check-sign-in-registry` alone, so no gate runs
  it. This stage did not run it against staging.

### apply-run

- **Every timber command runs for the run's drive.** `timberEnv` sets
  `TIMBER_DRIVE` over the runner's. `run.test.ts` sets the runner's to
  `d2`, and finds `d1` on status, verify, apply, publish, follow and
  close. In `apply.github.test.ts` the stand-in's verify answers absent
  for any other drive.
- **The action writes timber's bindings for the run.** `[store]
  registry` is the sign-in's address, checked in the file that timber
  found.
- **The action writes the registry's login for the run.** `auths` holds
  the sign-in's host alone, and is empty where the answer is `hosted`.
  The file's mode is `0600`.

### run-inputs

- **A step that gives registry is refused.** `readInputs` refuses first
  where `INPUT_REGISTRY` is set, empty or not. `run.test.ts` checks a
  dispatch, a push and a delete, with no act.
- **The action's inputs.** `action.yml` declares the six inputs, none
  required, with the defaults that the spec names.
- **Every refusal comes before anything is downloaded, written or
  run.** Each check in `run()` returns before the sign-in, and the
  sign-in comes before the run's folder. A credential's refusal names
  its line and no value.
- **REMOVED: The registry names a host and a root.** No code of the root
  action reads such an input.

### cache-push

- **The push's registry names a host and a root.** `readCacheInputs`
  gives `readRegistry` the words it had before. The push's table gains
  the cases of a scheme, a space and an empty part, and
  `push/action.yml` is unchanged.

### marketplace-action

- **The README shows the user's whole job.** The first example has the
  triggers, the dispatch's inputs with `start`, 60 minutes and one step
  at `@v2`. `actionlint` finds no error in it. The README says that this
  release does not read `start`.
- **The README's step names its inputs.** The step names `drive` and
  `credentials` alone. A `diff` against the claim's workflow, at
  `5a9f55d9ed4a`, shows the major, the job's `env` and `credentials`
  alone. No example reads `TIMBER_REGISTRY`: the README names it once,
  as the variable to remove.
- **The README's job runs one run of a group at a time.** The group is
  the claim's, with `cancel-in-progress: false`.
- **The README shows a checks job's push.** The step names
  `push@v2`, `checkout` and `registry`, between sluice's two lines.

### action-release

- **Main's one timber workflow publishes each landing.** The step names
  `b88205d056b361a69aee0bbac12e54a390eab3be`, an ancestor of this
  branch, whose `action.yml` declares no `registry`. It gives `drive`
  and `credentials` alone, and `.github` and the README read no
  `vars.TIMBER_REGISTRY`. The writer at timber's `e6edd1c`
  (`crates/timber-core/src/actions.rs`) names no registry and writes
  `credentials`, and the lines of its snapshot of a workflow match but
  for the policy's own credential. `timber init actions` was not run.
- **The four split requirements.** Each sentence of the four long
  requirements stands in the delta, in the requirement or in one split
  from it, and every scenario of them stays.
- `action/release.json` and `.config/timber.toml` are unchanged and hold
  what the delta states.

## Commits

Each of the 14 commits since `683b8e9` has a DCO sign-off and a
Conventional Commits subject. The commit that drops the input is
`feat(action)!:` with a `BREAKING CHANGE:` footer.

## What is proven after the landing

- Main's own publish names the store of the registry that the sign-in
  names (design decision 8). boomdrive-ops reads that run.
- `moon run action:sign-in-registry` proves staging, by a person's hand.
- `v2` exists only once beta's apply sets it. Until then a caller names
  a commit.
