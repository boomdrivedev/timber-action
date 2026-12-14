# Verify: timber-runs-an-environments-apply-as-a-github-action

The verify stage checked the branch
`change/timber-runs-an-environments-apply-as-a-github-action` at
`1e982c7` on 2026-12-13.

**Verdict: the work holds. The change is ready to archive.**

## The whole checks

`devenv shell -- moon run ':#check-fast'` ran one time and exited 0.
`check-fast` holds every task that `check-static`, the gate's tag,
holds. It also holds each project's tests. 8 tasks completed. 4 of
them replayed from moon's cache of a passing run with the same inputs.

| Task | Outcome |
|---|---|
| `root:format` (treefmt) | passed: 55 files, 0 changed |
| `root:lint` (statix) | passed, from the cache |
| `root:lint-actions` (actionlint) | passed, from the cache |
| `action:lint` (Biome) | passed, from the cache: 40 files, no fixes |
| `action:install` (`npm ci`) | ran, never cached: 5 packages added |
| `action:typecheck` (tsc) | passed, from the cache |
| `action:test` | passed after `action:install`: 58 tests, 0 failed |
| `action:test-seam` | passed after `action:install`: 30 tests, 0 failed, against the runner and the fake |

## OpenSpec

- `openspec instructions apply --change timber-runs-an-environments-apply-as-a-github-action --json`
  gives `"state": "all_done"`. All 31 tasks are done.
- `openspec validate timber-runs-an-environments-apply-as-a-github-action --strict`
  gives "Change 'timber-runs-an-environments-apply-as-a-github-action' is valid".

## The tasks' own checks, done again by hand

- Task 1.7, checked by reading: `.moon/toolchains.yml` keeps Node from
  `.prototools` and has no `javascript` or `npm` toolchain.
  `action:install` runs `npm ci --no-audit --no-fund`. It has no tag and
  `cache: false`, and its inputs are the manifest and the pins.
  `typecheck`, `test` and `test-seam` each depend on it. `typecheck`
  runs `node_modules/.bin/tsc`. The comments of `action/moon.yml` and
  `.moon/workspace.yml` name `install`. Design decision 10 says the
  same. The whole checks above ran `action:install` before the tests.
  This stage did not run the task's `sluice exec` on a fresh worktree,
  because that runs the gate's checks a second time.
- The README's first block went into a file outside the tree.
  `devenv shell -- actionlint` found no error in it (6.5).
- `GITHUB_EVENT_NAME=push node action/src/main.ts` exits 1 and prints
  `::error::… this run's event is push` (6.4).
- The pins match: `node` is `v24.24.0` as `.prototools` pins it. Biome is
  `2.5.13` and actionlint is `1.7.12`, as `devenv.nix` asserts (1.1).
- Boom lists each proposed version that the tasks name, and none of
  them is accepted yet:
  - `timber-action-is-typescript-that-node-24-runs-with-no-build@4bae0161bfd6`
  - `timber-action-is-listed-as-timber-apply-in-layers-and-orange@303a75894de9`
  - `timbers-dispatch-names-the-drive-the-component-and-an-environment-or-an-after-channel@d78767ea6e05`
  - `timber-actions-run-keeps-its-files-in-one-folder-and-logs-in-with-the-jobs-token@386886690536`
  - `timber-action-makes-its-own-checkout-with-timbers-fetches-authorized@7428ab32d456`
  - `an-after-dispatch-runs-timber-follow-for-its-component@5ecb9193241e`
  - `a-timber-action-release-names-one-timber-release-and-its-digests@d07d44fea32f`

## Against timber 0.18.0

The release workflow names timber `0.18.0` alone. Its source at the tag
`v0.18.0` matches what the action asks of timber and reads from it:

- `timber apply <installation> [--component] [--drive] [--json]` and
  `timber follow [--component] [--drive] [--json]` take the flags that
  `timberArgs` builds.
- Every answer is `answer_json`: `{"answer": "ok", "value": …}` or
  `{"answer": <kind>, <kind>: …}`. In a follow's answer, `Follows` names
  each channel as `channel: {component, name}` with its own answer.
  `After::Held` is an `ok` answer, and follow exits 0 for it. This is
  what `readFollow` reads, and a held channel does not fail the step.
- The bindings take `[store] registry`, `[signing] signer` with
  `workflow = "github-actions"`, and `[credentials]`. timber puts the
  bindings, its state and its data under `XDG_CONFIG_HOME`,
  `XDG_STATE_HOME` and `XDG_DATA_HOME`. The `docker_credential` crate
  reads `DOCKER_CONFIG`. The run sets all four.

## Requirements and scenarios

Each scenario is met. Below each scenario is the code that meets it and
the test, or the check, that shows it.

### run-inputs

- **Only in a workflow dispatch / A push.** `readDispatch` refuses any
  event but `workflow_dispatch` and names it. The test "a refusal comes
  before any download, file or process" shows that the fake records no
  act. `main.ts` refuses `push` when run by hand.
- **The drive / No drive, A drive of another form.** The cases
  `no-drive` and `drive-of-another-form` name `drive` and its value
  `"d1/../d2"`.
- **An environment or an after channel / An environment, Both.** The
  case `both-environment-and-after` names both inputs, and so does
  `neither-environment-nor-after`. An empty value counts as not named.
- **The component / Two components.** `timberArgs` puts
  `--component web` into the apply. The test "an apply of an environment
  of a component" shows it.
- **A name is one word / A line break.** The case `name-not-one-word`
  refuses `environment` because the value holds `\n`.
- **The identity token / No permission.** `readInputs` checks both
  `ACTIONS_ID_TOKEN_REQUEST_*` variables before any input and names
  `id-token: write`. The case `no-identity-token` shows this, and so
  does a run of `main.ts` by hand.
- **The action's inputs / The fewest inputs.** `action.yml` requires
  `registry` alone. Its defaults are `main`, `github.actor` and
  `github.token`. The case `the-fewest-inputs` accepts these, and no
  credential writes no file (`credentials.test.ts`).
- **Host and root / A host alone.** The case `registry-host-alone`
  names `registry` and `"ghcr.io"`. The cases for a scheme, a space and
  an empty part are refused too.
- **The signer / An empty signer.** The input is trimmed and must be
  one word. The case `signer-not-one-word` shows it.
- **Every refusal first / A wrong credential and a wrong registry.**
  `run.ts` reads the event, the dispatch, the identity token, the
  inputs, the credentials, the release file, the machine, the digest,
  the repository and `GITHUB_OUTPUT`, and only then makes the run's
  folder. A run of `main.ts` by hand with `registry` `ghcr.io` and a
  line of `credentials` with no `=` refused the registry and printed no
  value. With the registry corrected, it refused "line 2" and printed
  no value. Nothing was written under `RUNNER_TEMP` or `GITHUB_STATE`.

### timber-install

- **The release's timber / x86_64 runner.** `assetUrl` names
  `github.com/boomdrivedev/timber/releases/download/v<version>/<asset>`.
  timber runs from the run's own `bin/timber` alone. The tests in
  `run.test.ts` and `install.test.ts` show this.
- **No timber release / Used at main.** `readRelease` refuses `0.0.0`
  and says to use a release tag. The test "main's release file names no
  timber release" shows it, and so does a run of `main.ts` by hand
  against main's tree.
- **The machine picks the asset / ARM64, macOS.** These are in
  `machine.test.ts`. A refusal names the system and the machine, and it
  comes before the run's folder is made.
- **The digest / An asset replaced.** `install` hashes the bytes in
  memory before it writes or extracts them. The refusal names the asset
  and both digests. The test "an asset whose digest differs" shows it.
- **A failed download / 404.** The refusal names the address and the
  answer. The tests in `install.test.ts` and the seam suite ("…answers
  404 names 404") show it.
- **The run's own folder / After a run.** timber goes into
  `$RUNNER_TEMP/timber-action-*/bin`. Nothing goes on `PATH`. A
  `finally` removes the folder. The test "an apply answered absent …
  the run's folder is removed" shows it.

### credential-files

- **Each line / `=` in a value, No credentials.** The test "a value
  holds the rest of its line, = and all" shows the first. The second is
  shown by "no credential writes no file and no folder" and "the
  bindings with no credential name no [credentials]".
- **A wrong line by its number / No name, Twice.** The cases
  `a-line-with-no-name` (line 2) and `a-name-given-twice` (lines 1 and
  3, naming `onepassword`) show it. The test asserts that no snapshot
  holds a case's value.
- **Masked first / A tool that prints it.** `askMasks` is the first
  thing printed after the refusals. It prints `::add-mask::` for each
  line of each value, of the password and of the token. The test "each
  value, the password and the token are masked" shows it.
- **A file of its own / One credential.** Each value is written to
  `credentials/<name>` with mode `0600`. Its absolute path goes into
  `[credentials]`. The tests in `credentials.test.ts` and
  `bindings.test.ts` show it.
- **Nothing outlives the run / An apply that fails, A main step that
  was ended.** The `finally` in `run.ts` removes the folder. The post
  step removes the saved folder, and removes no folder outside the
  action's own under `RUNNER_TEMP`. The tests in `run.test.ts` and
  `folder.test.ts` show it.

### apply-run

- **Its own checkout / sluice's records.** The clone has `--origin
  origin`. A fetch takes every head, every tag and
  `+refs/sluice/*:refs/sluice/*`. Then `checkout --detach $GITHUB_SHA`.
  The test "the checkout clones origin with every branch, tag and
  sluice record" shows the commands in order.
- **Fetches with the token / A private repository.** The token reaches
  git by `GIT_CONFIG_COUNT`, and the checkout's local configuration
  keeps `http.<server>/.extraheader`. No argument holds the token. The
  test shows this. The checkout is removed with the run's folder.
- **timber's bindings / One credential.** These are in
  `bindings.test.ts`, its snapshot, and its TOML escaping. There is no
  `[landing]`.
- **The registry's login / The job's token.** These are in
  `docker.test.ts`: `auths` holds the registry's host alone, with mode
  `0600`.
- **The run's folders alone / A self-hosted runner.** `timberEnv`
  replaces `XDG_CONFIG_HOME` and `DOCKER_CONFIG` from the runner, and
  drops every `INPUT_*` and `STATE_*` variable. The test "timber runs
  in the run's folders, with none of the action's inputs" shows it.
- **Applies once / One component.** The test "an apply answered ok sets
  the outputs" asserts one run of
  `apply production --component web --drive d1 --json`.
- **Outputs / ok.** timber's output is printed to the log. `answer` and
  `result` go through `$GITHUB_OUTPUT`, in heredoc form where `result`
  holds a line break.
- **Fails on any answer but ok / Empty channel, Crashed.** The tests
  "an apply answered absent …" and "a timber that crashed fails, naming
  its exit code and its standard error" show it.

### follow-run

- **Follows the component / An after channel.** The test "an after
  dispatch runs a follow of its component, and no apply" shows it.
- **The dispatched channel among those followed / Not made.** The
  tests in `run.test.ts` and `timber.test.ts` name `web/prod` and
  `web/beta`.
- **Fails where follow fails / Held, Refused.** These tests show it:
  "a follow that held the dispatched channel succeeds", "a follow that
  exits 1 fails, carrying timber's words" and "a follow answered absent
  before any channel fails".

### action-release

- **One timber release / timber 0.13.0.** `release.ts` downloads both
  Linux assets and writes `release.json` and the version in
  `package.json`. The workflow commits these off main and pushes only
  the tags.
- **Main names no release / After a release.** Main's `release.json` is
  `{"timber": "0.0.0", "assets": {}}`. The workflow pushes no branch.
- **Both Linux assets / No arm64 asset.** `digestsOf` names each
  missing asset, and `timberVersion` refuses a version that is not
  `<major>.<minor>.<patch>`. Both refuse before anything is written or
  committed.
- **The major moves / New timber, Input removed, Optional input
  added.** The next-version table in `version.test.ts` holds these
  cases: `1.2.3 → 1.3.0`, `1.3.0 → 2.0.0` and `1.3.0 → 1.3.1`. It also
  holds the first release, an input made required and a required input
  added.
- **A tag and its major tag / A minor release.** The workflow tags
  `v$VERSION`, moves `$MAJOR` with `--force`, and pushes those two
  tags alone.
- **A GitHub release / Notes.** `gh release create --verify-tag` with
  notes that name timber `$TIMBER`.

### marketplace-action

- **One metadata file / A caller's step.** `git ls-files` lists one
  `action.yml`, at the root, and no `action.yaml`.
- **Unique name, one-line description, branding.** These are in
  `metadata.test.ts`: `Timber Apply`, no line break, `layers` and
  `orange`.
- **The user's whole job / Copies the job, No plumbing.** The README's
  first block is the whole `timber.yml`. It has the four dispatch
  inputs, `environment: ${{ inputs.environment }}`, the three
  permissions, and one step with `registry`. It has no shell step and
  none of timber's flags. actionlint finds no error in it.

## Not run live

The scenarios below depend on GitHub itself. This stage showed them by
unit tests through the fake `System`, by actionlint, and by reading.
None ran against GitHub:

- a private clone with the job's token
- the runner showing its mask
- the Marketplace reading `action.yml`
- the release workflow from start to end
- a cloud dispatch of the README's job

Until a timber release that carries `6bd0536e` is taken, an apply on a
runner answers `absent`, as the proposal and the README say.

## Observations, not failures

- In `credentials.ts`, a refusal of a name of another form prints the
  text before the first `=`. The spec calls that text the name, so the
  refusal meets "never print a value". But a value pasted with no name
  can hold `=` after characters such as `+` or `/`. Then the refusal
  prints most of that value. A pasted value of name characters followed
  by `=` (such as `ZXhhbXBsZQ==`) is taken as a credential. That
  credential is named by the value, and its value is `=`. A later change
  could refuse such a line without naming it.
- The proposal of decision 1 cites
  `logic-is-tested-as-units-and-few-tests-run-the-binary@0846785784c9`,
  but Boom now has `@85a7e3da7f26` accepted. The person can see this
  when they rule on the proposal. All seven proposals wait on a person's
  acceptance. The name and the branding wait before the first listing.
