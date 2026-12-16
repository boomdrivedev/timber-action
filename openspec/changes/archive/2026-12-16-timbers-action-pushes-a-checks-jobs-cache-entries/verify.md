# Verify

The change holds: the checks pass, every task is done, the change is
valid, and the work meets each requirement and scenario of its specs as
far as the repository can.

## Checks

`sluice exec bolt/a-checks-job-pushes-its-cache-by-timbers-action`, on
`f7ac70d`, ran the checks the branch's changes affect since `c96c47e`:

| Task | Outcome |
|---|---|
| `root:format` | passed, 73 files formatted, 0 changed |
| `action:lint` | passed, 50 files, no fixes, 2 warnings |
| `action:typecheck` | passed |
| `action:install` | ran, a dependency of `action:typecheck` |

"passed: 3 tasks", recorded under their keys for `f7ac70d`.

`action:lint`'s two warnings are Biome's `noTemplateCurlyInString`, at
`action/src/metadata.test.ts:51:55` and `:53:55`. Both are the strings
`"${{ github.actor }}"` and `"${{ github.token }}"`, which the test
compares with `push/action.yml`'s defaults. They are GitHub's expression
syntax, not template placeholders, and a warning fails no check.

## OpenSpec

- `openspec instructions apply --change timbers-action-pushes-a-checks-jobs-cache-entries --json`:
  `state` is `all_done`, and each of the 10 tasks (1.1, 1.2, 1.3, 2.1,
  2.2, 2.3, 3.1, 3.2, 4.1, 4.2) is `done`.
- `openspec validate timbers-action-pushes-a-checks-jobs-cache-entries --strict`:
  "Change 'timbers-action-pushes-a-checks-jobs-cache-entries' is valid".

## Requirements and scenarios

`sluice exec` runs `check-static` alone, so `action:test` did not run in
this stage. Each scenario below is met by the code and by the unit test
or snapshot named beside it, read in the tree at `f7ac70d`.

### `cache-push`: The push action's inputs

- `push/action.yml` takes `checkout` and `registry`, `required: true`,
  and `registry-username` and `registry-password`, `required: false`,
  defaulting to `${{ github.actor }}` and `${{ github.token }}`.
  `metadata.test.ts` asserts each.
- Scenario "The fewest inputs": the case `the-fewest-inputs` reads
  checkout `/w/.git/sluice/.places/p1`, registry host `ghcr.io` and root
  `acme/timber`, and the actor's username. The run test "a push answered
  ok" shows the login's `auths` holds `ghcr.io` with
  `octocat:ghs_password`, and timber runs with
  `/w/.git/sluice/.places/p1` as its working folder. Met.

### `cache-push`: The checkout is a folder's absolute path

- `readCacheInputs` refuses an empty `checkout`, and one that is not
  `posix.isAbsolute` or holds a control character, line breaks among
  them, each naming `checkout` and its value as JSON.
- Scenario "A step id that names no step": the case `no-checkout`
  answers "the input checkout is empty …: \"\"". The run test "an empty
  checkout is refused" records no act at all. Met.
- Scenario "A relative path": the case `a-relative-checkout` answers
  "the input checkout is not a folder's absolute path …: \"work\"". The
  refusal comes before any act, as the order of `runCachePush` holds.
  Met.
- The case `a-checkout-with-a-line-break` is refused the same way.

### `cache-push`: The push's registry names a host and a root

- `readCacheInputs` reads `registry` through `readRegistry`, the root
  action's own reading.
- Scenario "A host alone": the case `registry-host-alone` answers "the
  input registry is not a registry's host followed by a root's path,
  <host>/<root>: \"ghcr.io\" holds no /", before any act. Met.

### `cache-push`: The push's login is not empty

- Scenario "An empty password": the case `no-registry-password` answers
  "the input registry-password is empty", which names no value. The
  table test asserts that no refusal holds the password. Met.
- The case `no-registry-username` answers likewise for the username.

### `cache-push`: The push needs no identity token

- `readCacheInputs` reads no `ACTIONS_ID_TOKEN_*`, no drive, no signer
  and no credential, and `renderStoreBindings` writes `[store]` alone.
- Scenario "A checks job's permissions": the run test "a push answered
  ok, in a job with no identity token" gives no
  `ACTIONS_ID_TOKEN_REQUEST_*`, exits 0, and `config.toml` holds the
  header and `[store] registry` alone. The README's checks job grants
  `contents: read` and `packages: write` alone. Met.

### `cache-push`: The push reads no event

- `cache-push.ts` and `cache-run.ts` read no `GITHUB_EVENT_PATH` and no
  input but the push action's four.
- Scenario "sluice's dispatch": the run test's runner sets
  `GITHUB_EVENT_NAME` `workflow_dispatch` and `GITHUB_EVENT_PATH`, and
  the push runs and answers `ok` without reading either. Met.

### `cache-push`: Every refusal of the push comes before its first act

- `runCachePush` reads the inputs, the release file, the runner's
  machine, the asset's digest and `GITHUB_OUTPUT` before
  `makeRunFolder`, its first act.
- Scenario "An empty checkout and a wrong registry": `checkout` is read
  first, so its refusal is the step's one error line, with no act and
  no password. Met.
- Scenario "A macOS runner": `assetFor("macOS", "ARM64")` refuses with
  "timber-action runs on a Linux runner on X64 or ARM64, and this runner
  is macOS on ARM64", before `makeRunFolder`. Met.

### `cache-push`: The push installs timber as the root action does

- `runCachePush` installs through `install`, the root action's install,
  with the asset that `assetFor` picks and the digest of `readRelease`'s
  release file, into `<run>/bin`. Nothing writes `GITHUB_PATH`.
- Scenario "A release on an x86_64 runner": the run test downloads
  `assetUrl("0.18.0", "timber-x86_64-linux.tar.gz")`, extracts it and
  runs `<run>/bin/timber`. Met.
- Scenario "The push action used at main": `readRelease` refuses a
  release file naming `0.0.0` with "this tree of the action names no
  timber release (0.0.0) …", before `makeRunFolder`. Met.
- The run test "an asset whose digest differs" runs `git` alone, and
  neither extracts nor runs timber.

### `cache-push`: The checkout is a git checkout

- `runCachePush` runs `git -C <checkout> rev-parse --show-toplevel`
  after the run's folder and before `install`, as design decision 4
  orders it.
- Scenario "A checkout that sluice released": the run test "a checkout
  that git refuses" has git exit 128 with "cannot change to …", and the
  step fails with "the input checkout is not a git checkout: git
  rev-parse in /w/.git/sluice/.places/p1 exited 128: fatal: cannot change
  to …", with no download, no timber run, no output and the folder
  removed. Met.

### `cache-push`: The push binds the store alone

- Scenario "ghcr.io": the snapshot of `renderStoreBindings` and the run
  test show `config.toml` as `[store] registry = "ghcr.io/acme/timber"`
  and no `[signing]`, `[landing]` or `[credentials]`. The login's
  `auths` keys are `["ghcr.io"]`. Both files are written `0600` in
  folders made `0700` under the run's folder. Met.

### `cache-push`: The push runs timber's push of what the checkout left

- Scenario "A checkout where moon ran": the run test's programs are
  `git`, `tar` and `timber push --left --json`, once, with `cwd`
  `/w/.git/sluice/.places/p1`. No other timber command runs. Met.

### `cache-push`: timber's push runs with the job's tools and the run's folders

- `cacheEnv` is `timberEnv`, which drops every `INPUT_` and `STATE_`
  variable and sets `XDG_CONFIG_HOME`, `XDG_STATE_HOME`, `XDG_DATA_HOME`
  and `DOCKER_CONFIG` to the run's folders, less `TIMBER_DRIVE`.
- Scenario "The pool's setup": the run test's timber gets `PATH`
  `/home/runner/.proto/shims:/usr/bin:/bin` and `PROTO_HOME`. Met.
- Scenario "A drive in the job's environment": the unit test of
  `cacheEnv` with `TIMBER_DRIVE` `d1`, `INPUT_REGISTRY-PASSWORD` and
  `STATE_folder` answers `PATH`, `PROTO_HOME` and the four folders
  alone. Met.

### `cache-push`: The push's outputs

- `readCachePush` sets `result` to timber's output, trimmed, and
  `answer` to `worst` of the answer's kind and `exitKind` of the exit,
  and neither where the output holds no answer.
- Scenario "Two entries pushed": `answer` `ok`, `result` as printed.
  Met.
- Scenario "An entry refused": a top answer `ok` with exit 1 gives
  `answer` `refused` and `result` as printed, and the run test reads
  both from `$GITHUB_OUTPUT`. Met.

### `cache-push`: The push's step fails on any answer but ok

- Scenario "A token that cannot write packages": the failure is "timber
  push exited 1: c3d4: refused by store (ghcr.io/acme/timber):
  acme/web/cache/moon:c3d4\ndenied: permission_denied: write_package".
  Met.
- Scenario "A run that left nothing": `ok` with no entry and exit 0
  succeeds with `answer` `ok`. Met.
- Scenario "A timber that crashed": exit 101 with no JSON fails with
  "timber push printed no answer: it exited 101: thread 'main'
  panicked …", and `$GITHUB_OUTPUT` is never written. Met.
- A whole refusal `unreadable` fails in timber's words, and an entry
  `absent` with exit 0 succeeds, as timber counts it.

### `cache-push`: The push's folder is removed

- `runCachePush` removes the run's folder in a `finally`, and
  `push/action.yml`'s `post` is the root action's `post.ts`, which
  removes `STATE_folder` where it remains.
- Scenario "After a push": each run test ends with the folder gone,
  `ok`, refused, crashed and refused by git alike. Nothing writes
  `GITHUB_PATH`. Met.

### `marketplace-action`: One action metadata file, at the root

- `action.yml` stays at the root, named `Timber Apply` with its
  branding. `push/action.yml` is named `Timber Push`, has no branding,
  and its `main` and `post` are `../action/src/cache-main.ts` and
  `../action/src/post.ts`, which `metadata.test.ts` finds in the tree.
- Scenario "A caller's step": the root's `action.yml` is unchanged in
  its runs. Met.
- Scenario "A checks job's push step": `push/action.yml` is in the same
  tree, so `@v1` names one commit for both. Met.
- Scenario "The tree's action metadata files": `metadata.test.ts` walks
  the tree, outside `.git`, `node_modules`, `.devenv` and `.moon`, and
  asserts `["action.yml", "push/action.yml"]`. `action/moon.yml`'s
  `action:test` reads `/push/action.yml`. Met.

### `marketplace-action`: The README shows a checks job's push

- The README's "A checks job's push" follows main's publish job. Its
  checks job grants `contents: read` and `packages: write`, runs
  `boomdrivedev/sluice-action@v1` with `id: sluice`, and between the two
  `# sluice:` lines the one step `boomdrivedev/timber-action/push@v1`
  with `checkout: ${{ steps.sluice.outputs.checkout }}` and `registry`.
- Scenario "A user adds the push to sluice's checks job": the job is a
  checks job of that form, and task 4.1 records actionlint finding no
  error in it. Met as far as the repository can: no task reads
  Markdown.
- Scenario "No plumbing in the push": the job holds no installer, no
  Nix, no `run:` step, no Docker configuration and none of timber's
  commands or flags. Met.
- The README's input and output tables match `push/action.yml`'s
  descriptions and defaults.

### `action-release`: The major moves only when a caller's with: would break

- `version.ts` keys each action's inputs by its metadata file,
  `actionFiles` `["action.yml", "push/action.yml"]`, and
  `actionBreaks` counts a break only for an action the previous release
  held. `release.ts` reads each file at the tag where `git ls-tree`
  lists it, and both in the tree.
- Scenarios "A new timber release", "An input removed" and "An optional
  input added": the existing cases, now keyed by `action.yml`, answer
  `1.3.0`, `2.0.0` and `1.3.1`. Met.
- Scenario "The push action's first release": `1.3.0` with the root's
  action alone, and a push action with two required inputs, gives
  `1.3.1`. Met.
- Scenario "An input of the push action removed": `1.4.0` with
  `registry-username` removed gives `2.0.0`. Met.
- The case "a required input added to the push action" gives `2.0.0`,
  and `actionBreaks` names each break by its file.

### `action-release`: Both actions install one release's timber

- `release.ts` writes `action/release.json` and `action/package.json`
  alone, and both actions' runs read `releaseFile` through
  `readRelease`, so each installs that one file's timber.
- Scenario "A release for timber 0.18.0": `@v1.3.1` and `/push@v1.3.1`
  name one commit, which holds one release file. Met.

## Boom

Each claim that tasks 2.3, 3.2 and 4.2 propose is in Boom, proposed and
waiting on a person:

- `the-push-action-pushes-what-its-checkout-left-with-the-jobs-token@7c36da273b3d`,
  design decisions 2 to 6, entry 5786.
- `a-timber-action-release-names-one-timber-release-and-its-digests@a4e64af5382f`,
  amending `d07d44fea32f`, entry 5787.
- `timbers-action-is-a-github-marketplace-action@40fc42f9ca51`, amending
  `ce4e1f263377`, entry 5788.
