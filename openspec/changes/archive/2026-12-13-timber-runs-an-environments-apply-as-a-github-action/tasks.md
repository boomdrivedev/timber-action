# Tasks

## 1. The action's project and tooling

- [x] 1.1 Pin the newest Node 24 release in `.prototools`, and declare Node from it in `.moon/toolchains.yml`. In `devenv.nix`, add Biome and actionlint from nixpkgs, each asserted to its version as statix is. Check that `devenv shell -- node --version` prints the pinned version, and that `devenv shell -- biome --version` and `devenv shell -- actionlint --version` print the asserted ones. No moon task checks a toolchain's pin.
- [x] 1.2 Make `action/` a moon project of its own, and list it in `.moon/workspace.yml` as `action: 'action'`, with the layers comment naming its tasks. Give it these files: `action/moon.yml` (`language: 'typescript'`), `action/package.json` (private, `"type": "module"`, `"version": "0.0.0"`, dev dependencies `typescript`, `@types/node` and `yaml`), `action/package-lock.json`, `action/tsconfig.json` (`strict`, `noEmit`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `allowImportingTsExtensions`) and `biome.json`. Give it four tasks, each tagged as design decision 10's table says, and each with inputs naming every file it reads and nothing else: `lint` (Biome's linter), `typecheck` (`tsc --noEmit`), `test` (`node --test` over `src/**/*.test.ts` and `scripts/**/*.test.ts`) and `test-seam` (`node --test` over `src/**/*.seam.test.ts`). Add `action/src/main.ts`, holding only its entry. Check that `devenv shell -- moon run action:lint action:typecheck` passes.
- [x] 1.3 In `treefmt.nix`, add Biome's formatter for `*.ts` and `*.json`. Exclude, each with its reason: `action/package-lock.json` (npm's own layout), the snapshots that `node --test` writes, and each folder of wrong cases (`wrong-input-is-one-table-of-cases-for-each-input`). Check that `devenv shell -- moon run root:format` passes.
- [x] 1.4 Write `action.yml` at the repository's root, the tree's one action metadata file. Give it the `name`, `description`, `author` and `branding` of design decision 11, the inputs and their defaults that `run-inputs` names, the outputs `answer` and `result`, and `runs` with `using: node24`, `main: action/src/main.ts` and `post: action/src/post.ts` (design decision 1). Write `action/src/metadata.test.ts`, which reads `action.yml` with `yaml` and asserts the name `Timber Apply`, a description with no line break, the icon `layers` and the color `orange` (`marketplace-action`). Add `/action.yml` to the inputs of `action:test`. Check that `devenv shell -- node --test action/src/metadata.test.ts` and `devenv shell -- treefmt --ci action.yml` pass.
- [x] 1.5 Propose to Boom design decision 1 as a decision that binds timber-action: the action is TypeScript run by Node 24 with no build and no runtime dependency. Load the skill `boom:proposing-claims` first, and cite `logic-is-tested-as-units-and-few-tests-run-the-binary`. Check that `boom show <name>` lists the proposed version. No moon task runs a proposal.
- [x] 1.6 Propose to Boom design decision 11 as a decision that binds timber-action: the action is listed as `Timber Apply`, with its one-line description, and the branding `layers` in `orange`. Load the skill `boom:proposing-claims` first, and cite `timbers-action-is-a-github-marketplace-action` and `names-use-the-domains-terms`. The name and the branding are public for good once listed, so the person accepts them in Boom before the first listing. Check that `boom show <name>` lists the proposed version. No moon task runs a proposal.
- [x] 1.7 Install the action's dev dependencies through a task of the action's own, as boomdrive-cloud and weir install theirs (design decision 10). In `.moon/toolchains.yml`, keep Node and take out the JavaScript toolchain and npm. Add `action:install`, which runs `npm ci`, with no tag, `cache: false`, and `package.json`, `package-lock.json` and the pins as its inputs. Make `typecheck`, `test` and `test-seam` depend on it, and run `tsc` from `node_modules/.bin`. Name `install` in the comments of `action/moon.yml` and `.moon/workspace.yml`. Check that `sluice exec bolt/timber-applies-an-environment-in-a-github-job --worktree <dir>` passes, where `<dir>` is a new worktree of the branch's head in the scratchpad, outside the place, with no `node_modules`.

## 2. The seam

- [x] 2.1 Write the seam `System` in `action/src/system.ts` (design decision 2), its real profile in `action/src/node-system.ts`, and its fake beside the tests. Write one seam suite, `action/src/system.seam.test.ts`, that runs against both profiles. It covers running a program with an argument list and an environment, downloading bytes from a local HTTP server on `127.0.0.1`, writing a file with a mode, and removing a folder. Check that `devenv shell -- moon run action:test-seam` passes.

## 3. Reading the run

- [x] 3.1 Add `action/release.json` holding `{"timber": "0.0.0", "assets": {}}`. Write `action/src/release.ts`, which reads it from the action's own tree and refuses `0.0.0` (`timber-install`, "A tree that names no timber release installs nothing"). Check that `devenv shell -- moon run action:test` passes with its unit test.
- [x] 3.2 Write `action/src/machine.ts`, which maps the runner's `RUNNER_OS` and `RUNNER_ARCH` to the asset's name, and refuses any other runner by its system and machine (`timber-install`, "The runner's machine picks the asset"). Check that `devenv shell -- moon run action:test` passes with its unit test.
- [x] 3.3 Write `action/src/dispatch.ts`, which reads the event's name and the event file's `inputs`, and counts an empty value as not named (`run-inputs`, design decision 4). Write one table of wrong cases, one case for each kind of refusal, each answer compared as a snapshot. Check that `devenv shell -- moon run action:test` passes.
- [x] 3.4 Write `action/src/inputs.ts`, which reads `registry`, `signer`, the registry's login and `token`, and checks that `ACTIONS_ID_TOKEN_REQUEST_URL` and `ACTIONS_ID_TOKEN_REQUEST_TOKEN` are present (`run-inputs`). Write one table of wrong cases, with snapshots. Check that `devenv shell -- moon run action:test` passes.
- [x] 3.5 Write `action/src/credentials.ts`, which parses `credentials` into names and values (`credential-files`, "Each line names one credential" and "A wrong line is refused by its number"). Write one table of wrong cases, with snapshots. The test asserts that no snapshot holds a case's value. Check that `devenv shell -- moon run action:test` passes.
- [x] 3.6 Propose to Boom design decision 4 as a decision that binds timber-action and boomdrive-cloud: the dispatch's inputs are `drive`, `component`, and exactly one of `environment` and `after`. Cite `a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity` and `timber-runs-in-a-ci-job-by-its-own-action`. Check that `boom show <name>` lists the proposed version. No moon task runs a proposal.

## 4. Installing timber

- [x] 4.1 Write `action/src/install.ts`. Through `System`, it downloads the asset of the release that `release.json` names, checks its SHA-256 against the release's, and extracts `timber` into the run's `bin/` with the runner's `tar`. It extracts nothing on a mismatch, and fails naming the address and the answer on a failed download (`timber-install`). Unit tests use the fake `System`. Check that `devenv shell -- moon run action:test` passes.

## 5. The run's files

- [x] 5.1 Write `action/src/folder.ts` and `action/src/post.ts` (design decision 5). `folder.ts` makes the run's folder under `$RUNNER_TEMP` with mode `0700`, and saves its path to `$GITHUB_STATE`. `post.ts` reads the path back and removes the folder where it remains. Unit tests use a scratch folder. Check that `devenv shell -- moon run action:test` passes.
- [x] 5.2 In `action/src/credentials.ts`, write each credential to `credentials/<name>` with mode `0600`. Ask the runner to mask each credential's value, the registry's password and the token before anything else is printed (`credential-files`). Check that `devenv shell -- moon run action:test` passes with its unit tests.
- [x] 5.3 Write `action/src/bindings.ts`, which renders timber's `config.toml` for the run: `[store] registry`, `[signing] signer` with `workflow = "github-actions"`, `[credentials]` only where a credential is given, and no `[landing]`. Each value is a TOML string, escaped (`apply-run`, "The action writes timber's bindings for the run"). Compare it as a snapshot. Check that `devenv shell -- moon run action:test` passes.
- [x] 5.4 Write `action/src/docker.ts`, which renders the run's `docker/config.json` with `auths` for the registry's host alone, written with mode `0600` (`apply-run`, "The action writes the registry's login for the run"). Check that `devenv shell -- moon run action:test` passes with its unit test.
- [x] 5.5 Propose to Boom design decisions 5 and 7 as one decision that binds timber-action: every file of a run is in one folder of the run's own, removed by the main step and again by the post step, and the registry's login defaults to the job's own token. Check that `boom show <name>` lists the proposed version. No moon task runs a proposal.

## 6. The checkout and timber's runs

- [x] 6.1 Write `action/src/checkout.ts` (design decision 6). Through `System`, it runs git to clone the run's repository into `checkout/`, with the remote `origin`, every branch, every tag and `refs/sluice/*`. It checks out `$GITHUB_SHA` detached, and keeps the token as `http.<server>/.extraheader` in the checkout's local configuration. The token reaches git by `GIT_CONFIG_COUNT`, never by an argument. Unit tests use the fake `System` and assert the commands in order and that no argument holds the token. Check that `devenv shell -- moon run action:test` passes.
- [x] 6.2 Write `action/src/timber.ts`. It builds the command lines `timber apply <environment> [--component <c>] --drive <d> --json` and `timber follow [--component <c>] --drive <d> --json`, and the environment of each run: `XDG_CONFIG_HOME`, `XDG_STATE_HOME`, `XDG_DATA_HOME` and `DOCKER_CONFIG` set to the run's folders. It reads timber's answer: the kind from the JSON, timber's words for a failure, and a failure naming the exit code and the standard error where the output is not the answer form. For follow, it reads the dispatched channel from the answer, in the JSON shape that `crates/timber/src/commands/follow.rs` prints at the release that `release.json` will name (`apply-run`, `follow-run`). Check that `devenv shell -- moon run action:test` passes with its unit tests.
- [x] 6.3 Write `action/src/run.ts`, which ties the modules together through `System`:
  1. Read and refuse everything before the first act, in this order: the event, the dispatch, the identity token, the inputs, the credentials, the release file and the runner's machine.
  2. Make the folder, ask for the masks, install timber, check out, and write the credentials, the bindings and the Docker configuration.
  3. Run the apply or the follow.
  4. Set `answer` and `result` through `$GITHUB_OUTPUT`, and fail on any answer but `ok`.
  5. Remove the folder in a `finally`.

  Write one unit test for each main path, using the fake `System`:
  - a refusal, after which the fake records no download, file or process
  - an apply answered `ok`
  - an apply answered absent, with the folder removed
  - an `after` dispatch, which runs follow and no apply
  - a dispatched channel that follow does not name

  Check that `devenv shell -- moon run action:test` passes.
- [x] 6.4 Wire `action/src/main.ts` and `action/src/post.ts` to `node-system.ts` and `run.ts`. Check that `devenv shell -- moon run action:typecheck` passes. Also check that `GITHUB_EVENT_NAME=push devenv shell -- node action/src/main.ts` exits 1, printing an `::error::` that names `push`. No moon task runs the entry under a runner's environment.
- [x] 6.5 Write the README (design decision 12, `marketplace-action`). Its first block is the whole `.github/workflows/timber.yml` of design decision 12:
  - `workflow_dispatch` with the inputs `drive`, `component`, `environment` and `after`
  - `environment: ${{ inputs.environment }}`
  - the permissions `id-token: write`, `contents: read` and `packages: write`
  - the one step `uses: boomdrivedev/timber-action@v1`, with `registry` alone

  After it, cover each input and output, the `credentials` input by an example, and the step's failure on any answer but `ok`. Say that the apply finds the channel empty until the store's trade lands. Check it by hand, since no task reads Markdown (`no-task-reads-markdown`): copy the README's job into a file in the scratchpad, outside the tree, and check that `devenv shell -- actionlint <that file>` finds no error. Then read the README against `action.yml`'s inputs and outputs.
- [x] 6.6 Propose to Boom design decisions 6 and 8 as decisions that bind timber-action. Decision 6: the action makes its own checkout, with timber's fetches authorized for the run. Decision 8: an `after` dispatch runs `timber follow --component`, and fails where follow does not name the dispatched channel. Check that `boom show <name>` lists each proposed version. No moon task runs a proposal.

## 7. The release

- [x] 7.1 Write `action/scripts/release.ts` and its unit-tested modules (design decision 9, `action-release`):
  - the newest previous tag `v<x.y.z>`
  - the refusal of a timber version that is not `<major>.<minor>.<patch>`, or that lacks either Linux asset
  - the next version, from the inputs of `action.yml` at the previous tag and on main, read with `yaml`
  - the writing of `release.json` and of `package.json`'s version

  The next-version rule is one table of cases, covering the first release, a removed input, a newly required input, another timber version and an optional input added. Check that `devenv shell -- moon run action:test` passes.
- [x] 7.2 Write `.github/workflows/release.yml`: `workflow_dispatch` with the input `timber`, refused off main, with `contents: write`. Pin each action it uses by commit, install the Node of `.prototools`, run `npm ci` and `action/scripts/release.ts`, commit `chore(release): v<x.y.z>` off main as `github-actions[bot]`, push the tag, force-move `v<major>`, and run `gh release create` with notes that name the timber release. Add a root task, `lint-actions`, that runs actionlint over `.github/workflows/`, tagged `check-fast` and `check-static`, with inputs naming those files and the devenv pins. Check that `devenv shell -- moon run root:lint-actions` and `devenv shell -- treefmt --ci .github/workflows/release.yml` pass.
- [x] 7.3 Add to the README how a release is made: who starts the release workflow, with which timber version, and how the version and the major tag move. Check it against `action/scripts/release.ts` by reading it: no task reads Markdown (`no-task-reads-markdown`).
- [x] 7.4 Propose to Boom design decision 3 and the version rule as one decision that binds timber-action. A release names one timber release and each Linux asset's digest, in a release commit off main. Its major moves only when a caller's `with:` would break. Cite `a-release-tags-a-release-commit-off-main`, `main-names-version-0-0-0` and `timber-runs-in-a-ci-job-by-its-own-action`. Check that `boom show <name>` lists the proposed version. No moon task runs a proposal.
- [x] 7.5 Pin the action to timber v0.18.0 exactly (design decision 9). In `.github/workflows/release.yml`, make the input `timber` a `choice` whose one option, and default, is `0.18.0`. In the README's release section, say that a release names timber `0.18.0` alone until the design rules on a timber v2, and that timber `0.18.0` does not carry timber's sync of the drive's store by the job's identity (`6bd0536e`), so the apply answers absent until a release that carries it is taken. Check that `devenv shell -- moon run root:lint-actions` passes.
