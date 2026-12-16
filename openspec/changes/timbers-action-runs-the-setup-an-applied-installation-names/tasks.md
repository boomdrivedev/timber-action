# Tasks

Each test file runs as `devenv shell -- node --test <file>`, which runs
that file's tests of the moon task `action:test` alone.

## 1. The setups' pins

- [x] 1.1 Write `action/setups.json` with the pins of design decision 4: proto `0.63.1`, and the SHA-256 of `proto_cli-x86_64-unknown-linux-gnu.tar.xz` and of `proto_cli-aarch64-unknown-linux-gnu.tar.xz`, keyed by asset name. First confirm each digest: download each asset and its `.sha256` from `https://github.com/moonrepo/proto/releases/download/v0.63.1/` into the scratchpad, and compare the asset's `sha256sum` with the file's and with design.md's. In `action/moon.yml`, add `setups.json` to the inputs of the `test` task, beside `release.json`. Check that `devenv shell -- treefmt --ci action/setups.json action/moon.yml` reports no change.
- [x] 1.2 Write `action/src/setup-pins.ts`, with `setupPinsFile`, the path of `action/setups.json` as `release.ts` gives `releaseFile`, and `readSetupPins(text)`, which answers proto's version and the digest of each of its two Linux assets by name. It refuses, naming `action/setups.json` and the key: no file, text that is not JSON or not an object, no `proto` object, a version that is not `<major>.<minor>.<patch>`, either asset missing, and a digest that is not 64 lowercase hex digits (installation-setup, "The setups' pins name proto's release with its digests"). Write `action/src/setup-pins.test.ts` as `shell-pins.test.ts` is: one test that the tree's own file reads, and one test over a table of wrong files, one for each kind of refusal, each answer a snapshot (`wrong-input-is-one-table-of-cases-for-each-input`). Write the snapshots with `devenv shell -- node --test --test-update-snapshots action/src/setup-pins.test.ts`, and read each one. Check that `devenv shell -- node --test action/src/setup-pins.test.ts` passes.

## 2. The installation's setup in status

- [x] 2.1 In `action/src/timber.ts`, find the one installation of the environment's name in status's answer once, with the answers and refusals that `readShould` gives today, and read from it both the version it should run, as `readShould` does, and its setup (design decisions 1 and 2). The setup's reader takes the installation's `setup`: a string as one name, an array of strings as names in their order, each name once at its first place, and a `setup` left out, `null` or `[]` as no setup. It refuses any other value, naming the installation and the value as JSON. The setup is read even where `should` is empty or not ok. In `action/src/timber.test.ts`, keep each test of `readShould`'s answers, and add a test for each shape of `setup`: left out, `null`, `[]`, `"proto"`, `["proto"]`, `["proto", "proto"]`, and the refused `{"proto": true}` and `["proto", 1]`; and one where `should` is empty and `setup` is `"proto"`. Check that `devenv shell -- node --test action/src/timber.test.ts` passes.

## 3. proto and the version's pins

- [x] 3.1 Write `action/src/setup.ts`, its part that knows and installs proto (design decisions 3 and 4; installation-setup, "A setup the action does not know is refused", "proto is installed from the release the action pins", "proto's asset runs only once its digest matches the pin's" and "A proto install that fails fails the step"):
  1. The known setups, `proto` alone, and a check of an installation's names that refuses each unknown name, naming the installation, the unknown names and the known ones.
  2. proto's asset for the runner's machine, from timber's asset: `X64` as `proto_cli-x86_64-unknown-linux-gnu.tar.xz` and `ARM64` as `proto_cli-aarch64-unknown-linux-gnu.tar.xz`, and its address `https://github.com/moonrepo/proto/releases/download/v<version>/<asset>`.
  3. The install: download the asset, compare its SHA-256 from `install.ts`'s `sha256` with the pin's, write it into the run's folder with mode `0600`, make `<run>/proto/bin` with mode `0700`, and run `tar -xJf <archive> -C <run>/proto/bin --strip-components 1 proto_cli-<target>/proto proto_cli-<target>/proto-shim`. It answers `<run>/proto/bin/proto`. A failed download refuses naming the address and the download's answer. A digest that differs refuses naming the asset, the pin's digest and the one downloaded, and runs no `tar`. A `tar` that exits other than 0 refuses naming `tar`, its exit code and its standard error.

  `tar` runs with the runner's variables less `INPUT_*` and `STATE_*`, from `timber.ts`'s `withoutInputs`, and its command line is printed. Write `action/src/setup.test.ts`, over the fake `System`, with a test for each of these:
  - an installation that names `devenv`, refused naming `devenv` and `proto`
  - an X64 runner: the address downloaded, the archive's mode, the `tar` command line, and `proto` answered
  - an ARM64 runner, whose asset is the aarch64 one
  - a digest that differs, with no `tar` run
  - a download that answers 404
  - a `tar` that exits 2
  - no program that sees a variable beginning `INPUT_` or `STATE_`

  Check that `devenv shell -- node --test action/src/setup.test.ts` passes.
- [x] 3.2 In `action/src/setup.ts`, write the setup's variables and the install of the version's pins (design decisions 5 and 6; installation-setup, "The setup installs the version's own pins", "timber's apply runs with the setup's tools" and "No program of the setup sees the action's inputs"). The variables are the runner's less `INPUT_*` and `STATE_*`, with `PROTO_HOME` set to `<run>/proto`, and `PATH` set to `<run>/proto/shims:<run>/proto/bin:` before the runner's `PATH`. Where `<checkout>/.prototools` exists, run `<run>/proto/bin/proto install` in the checkout with those variables, printing its command line, its standard output and its standard error. Where it exits other than 0, refuse naming `proto install`, its exit code and its standard error. Where `.prototools` is not there, run nothing and say so. In `action/src/setup.test.ts`, add a test for each of these:
  - the variables: `PROTO_HOME`, the `PATH` in that order, and no `INPUT_` variable
  - a checkout with `.prototools`, where `proto install` runs in the checkout with those variables
  - a checkout with no `.prototools`, where no `proto` runs
  - a `proto install` that exits 1, refused naming `proto install`, 1 and its standard error

  Check that `devenv shell -- node --test action/src/setup.test.ts` passes.

## 4. The run

- [x] 4.1 Remove the devenv shell (design decision 8). In `action/src/run.ts`, read `action/setups.json` with `readSetupPins` where it reads `action/shell.json` today, before the first act (run-inputs, "Every refusal comes before anything is downloaded, written or run"), and remove `repositoryShell`, the shell's pins and the Nix system from the run. An environment's apply then runs with the runner's variables. Delete `action/shell.json`, `action/src/shell.ts`, `action/src/shell.test.ts`, `action/src/shell.test.ts.snapshot`, `action/src/shell-pins.ts`, `action/src/shell-pins.test.ts` and `action/src/shell-pins.test.ts.snapshot`, and remove `shell.json` from the inputs of `action/moon.yml`'s `test` task. In `action/src/run.test.ts`, place the setups' pins in `runner()` in place of the shell's, turn the test of shell's pins with no `aarch64-linux` tarball into one of setups' pins with no `proto_cli-aarch64-unknown-linux-gnu.tar.xz`, refused naming `action/setups.json` with no act, and remove `inShell`, the shell's script and variables, and the six tests of the devenv shell. Check that `devenv shell -- node --test action/src/run.test.ts` passes, that `devenv shell -- moon run action:typecheck` passes, which shows no module imports a removed file, and that `git grep -n -e shell.json -e shell-pins -e devenvFile -e nixTarballUrl -e print-dev-env -- action/src action/moon.yml` finds nothing.
- [ ] 4.2 In `action/src/run.ts`, run an environment's dispatch in the order of design decision 7: status, the setup's names checked, verify, the checkout of the revision, each setup installed, and the apply with `timberEnv` over the setup's variables where one is installed, else over the runner's. A refusal of the setup's names, of proto's install or of `proto install` fails the step, with no apply run and no output set. Print one line naming the setup installed for the installation, or why none is. Rewrite the comment at the top of `run.ts` to say this order, and to name installation-setup in place of repository-shell. In `action/src/run.test.ts`, let `statusSays` take the installation's `setup`, have the fake `tar` place `proto` and `proto-shim` for `-xJf` beside its `timber` for `-xzf`, and write a test over the fake `System` for each of these:
  - status names `staging` with `setup` `"proto"`, verify names `r2`, and the checkout at `r2` holds `.prototools`. The runs go timber status, timber verify, git's checkout of `r2`, `tar`, `proto install` in the checkout, then timber apply. The apply sees `PROTO_HOME` as `<run>/proto`, a `PATH` that begins `<run>/proto/shims:<run>/proto/bin:`, and the run's `XDG_CONFIG_HOME` where the runner sets its own (apply-run, "timber reads and writes only the run's folders"). The outputs are the apply's.
  - `setup` `["proto"]`, which installs proto as `"proto"` does.
  - status names no `setup`. Nothing is downloaded for a setup, no `proto` runs, the log says `staging` names no setup, and the apply sees the runner's `PATH`.
  - status exits 3 and prints no JSON. No setup is installed, and the apply runs with the runner's `PATH`.
  - `setup` `["proto", "devenv"]`. The step fails naming `devenv` and `proto`, no verify runs, nothing is downloaded for a setup, no apply runs, and no output is set.
  - `setup` `{"proto": true}`. The step fails naming the `setup` of `staging`, and no apply runs.
  - proto's asset with another digest. The step fails naming the asset and both digests, no `tar` or apply runs, and no output is set.
  - `proto install` exits 1. The step fails naming `proto install`, 1 and its standard error, no apply runs, and no output is set.
  - a checkout with no `.prototools`. No `proto install` runs, and the apply's `PATH` begins with proto's folders.
  - a checkout at `r2` that holds `devenv.nix` and `.prototools`. No `nix` or `devenv` runs, and the apply's `PATH` begins with proto's folders.
  - a runner whose `PATH` holds a `proto`. The action downloads its pinned proto, and the only `proto` run is `<run>/proto/bin/proto`.
  - a dispatch of an `after` channel. Nothing is downloaded for a setup, no `proto` runs, and the follow sees the runner's `PATH`.
  - a run that installed proto. The run's folder is removed, nothing is appended to `GITHUB_PATH`, and neither `tar` nor `proto` saw a variable beginning `INPUT_`.

  Check that `devenv shell -- node --test action/src/run.test.ts` passes.

## 5. The README and the claims

- [ ] 5.1 In `README.md`, make these changes:
  - In the opening, say that the action installs timber and the setup that the installation names, checks out the repository, and runs timber's one command.
  - Replace the section "The repository's shell" with "The installation's setup". Say that the action reads the installation's `setup` from timber's status, installs proto from its pinned release, checked by its digest, runs `proto install` in the checkout at the version's revision, and applies with proto's folders first on `PATH`. Show the binding `setup = "proto"` of the claim's example. Say that a setup other than proto is refused, that an installation with no setup applies with the runner's variables, and that a follow and a publish install no setup.
  - In "Runners", replace the devenv list: every Linux runner on X64 or ARM64 with glibc gets proto `0.63.1` from the pins of `action/setups.json`, in the run's folder, with `tar` and `xz`. The action installs no Nix and no devenv, runs no `proto setup`, and leaves the job's `PATH` as it was.

  No moon task reads Markdown, since `treefmt.nix` excludes `*.md`, so check this by hand: read each changed section against installation-setup and apply-run, and the pins it names against `action/setups.json`, and check that `grep -n -i -e devenv -e nix README.md` finds no line about the action's own install.
- [ ] 5.2 Propose to Boom design decisions 1 to 8 as one decision that binds timber-action, such as `timbers-action-installs-the-installations-setup-from-its-own-pins`: the action reads the installation's setup from `timber status`, knows proto alone and refuses any other setup, installs proto's pinned release checked by its digest and the version's `.prototools` pins into the run's folder, applies with proto's folders first on `PATH`, and installs no Nix and no devenv. Load the skill `boom:proposing-claims` first. Cite `an-installation-applied-in-ci-names-its-setup`, `a-tool-runs-in-a-workflow-only-as-one-step-of-its-own-action`, `nix-is-installed-on-a-github-hosted-runner-only-to-build-nix-packages`, `timbers-action-is-a-github-marketplace-action` and `a-pool-names-the-setup-of-its-machines`. Name this change as its provenance. Check that `boom show <name>` lists the proposed version. No moon task runs a proposal.
- [ ] 5.3 Withdraw the proposed version `timbers-action-applies-in-the-repositorys-devenv-shell@cdf989952979` with `boom withdraw`, as an agent proposed it, with one reason: the accepted `an-installation-applied-in-ci-names-its-setup@2d37ca07917f` and `nix-is-installed-on-a-github-hosted-runner-only-to-build-nix-packages@0d6f717edaec` decide that an apply runs the installation's setup and installs no Nix, and this change removes the devenv shell. Check that `boom show timbers-action-applies-in-the-repositorys-devenv-shell` shows the version withdrawn. No moon task runs a withdrawal.
