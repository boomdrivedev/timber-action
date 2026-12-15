# Tasks

## 1. The shell's pins

- [x] 1.1 Write `action/shell.json` with the pins of design decision 10: Nix `2.36.1` with the SHA-256 of its `x86_64-linux` and `aarch64-linux` tarballs, and devenv `2.4.0` at `b904dcb51fe48c30db250038241507f60752f222` with its NAR hash. First confirm each value: download each tarball from `https://releases.nixos.org/nix/nix-2.36.1/nix-2.36.1-<system>.tar.xz` into the scratchpad and compare its `sha256sum`, and run `nix flake prefetch --json github:cachix/devenv/b904dcb51fe48c30db250038241507f60752f222` and compare its `hash`. In `action/moon.yml`, add `shell.json` to the inputs of the `test` task, beside `release.json`. Check that `devenv shell -- treefmt --ci action/shell.json action/moon.yml` reports no change.
- [x] 1.2 Write `action/src/shell-pins.ts`, with `shellPinsFile`, the path of `action/shell.json` as `release.ts` gives `releaseFile`, and `readShellPins(text)`. It answers the Nix version, the digest of each tarball by its system, and devenv's version, revision and NAR hash. It refuses, naming `action/shell.json` and the key: no file, text that is not JSON or not an object, a version that is not `<major>.<minor>.<patch>`, a tarball missing for `x86_64-linux` or `aarch64-linux`, a digest that is not 64 lowercase hex digits, a revision that is not 40 lowercase hex digits, and a NAR hash that is not `sha256-` and 44 base64 characters (`repository-shell`, "The shell's pins name Nix and devenv with their digests"). Write `action/src/shell-pins.test.ts`, as `release.test.ts` is: a test that the tree's own file reads, and one test over a table of wrong files, one for each kind of refusal, each answer a snapshot (`wrong-input-is-one-table-of-cases-for-each-input`). Write the snapshots with `devenv shell -- node --test --test-update-snapshots action/src/shell-pins.test.ts`, and read each one. Check that `devenv shell -- moon run action:test` passes.
- [x] 1.3 In `action/src/run.ts`, read `action/shell.json` with the release file, before the first act, and fail the step on its refusal (`run-inputs`, "Every refusal comes before the first act"). In `action/src/run.test.ts`, add a test over the fake `System`: a dispatch of an `after` channel, whose pins name no `aarch64-linux` tarball, fails naming `action/shell.json`, and the fake records no download, file or process. Check that `devenv shell -- moon run action:test` passes.

## 2. The version's revision

- [x] 2.1 In `action/src/timber.ts`, write the command lines of the two reads (design decision 1): `status [--component <c>] --drive <d> --json`, with `--component` where the dispatch names one, and `verify <version> --component <c> --json`. Write their readers, from the JSON shapes in design.md's Context, which `crates/timber-core/src/status.rs` and `crates/timber-core/src/verify.rs` print at timber's tag `v0.18.0`:
  - status's reader answers the version and the component of the one installation of the environment's name, of the dispatched component where one is named. Otherwise it answers why not: the run printed no answer, with its exit code and standard error; status or its installations' part did not answer `ok`, in timber's words; no installation of that name, or more than one; its `should` empty, or not `ok` in timber's words.
  - verify's reader answers `value.revision` where it is 40 or 64 lowercase hex digits. Otherwise it answers why not: no answer, an answer that is not `ok` in timber's words, or no such revision.

  In `action/src/timber.test.ts`, write a unit test for each answer and for each why not. Check that `devenv shell -- moon run action:test` passes.
- [x] 2.2 In `action/src/checkout.ts`, add the checkout of a revision in the run's checkout: `git -C <checkout> checkout --quiet --detach <revision>`, with the same environment as `checkOut`'s own checkout, which holds no token. Where git exits other than 0, it refuses naming the revision, git's exit code and its standard error (`apply-run`, "A revision that cannot be checked out fails the step"; design decision 4). In `action/src/checkout.test.ts`, test the command line, its environment with no token, and the refusal on exit 128. Check that `devenv shell -- moon run action:test` passes.
- [x] 2.3 In `action/src/run.ts`, run an environment's dispatch as design decisions 1, 3 and 11 say. Run status, then verify where status names a version, then the checkout of the revision where verify names one, then the apply in the checkout. Run the reads with the runner's variables, as every timber command runs today. Print each read's command line and its standard error, and not its JSON. Then print one line: the version and the revision checked out, or why the apply runs at the run's commit. Fail the step on a checkout that fails, with no apply and no output set. In `action/src/run.test.ts`, write a test over the fake `System` for each of these:
  - status names `1.2.0` of `control-plane` for `staging`, and verify names `r2`. timber runs status, verify and apply in that order, git checks out `r2` before the apply, and the outputs are the apply's.
  - the dispatch names no component. verify takes `--component control-plane` from status, and the apply has no `--component`.
  - status says `staging` should run nothing. No verify or checkout of a revision runs, the log says why, and the apply runs at the run's commit.
  - status exits 3 and prints no JSON. The log names 3 and its standard error, and the apply runs.
  - verify answers refused. The log carries its words, and the apply runs.
  - git's checkout of `r9` exits 128. The step fails naming `r9` and 128, no apply runs, and neither `answer` nor `result` is set.
  - a dispatch of an `after` channel runs no status and no verify.

  Check that `devenv shell -- moon run action:test` passes.

## 3. The repository's shell

- [x] 3.1 Write `action/src/shell.ts`, its part that finds devenv (design decisions 7, 8 and 9; `repository-shell`, "The runner's devenv is used where it has one", "A GitHub-hosted runner gets devenv from the action's pins", "Nix's tarball runs only once its digest matches the pin's", "devenv is built only from the pinned revision", "A self-hosted runner with no devenv is refused" and "The shell puts nothing on the job's PATH"):
  1. Where `devenv version` exits 0 with the runner's `PATH`, it answers `devenv`.
  2. Else, where `RUNNER_ENVIRONMENT` is `github-hosted`, it installs Nix where `nix --version` does not exit 0. It downloads `https://releases.nixos.org/nix/nix-<version>/nix-<version>-<system>.tar.xz` for the runner's machine, `X64` as `x86_64-linux` and `ARM64` as `aarch64-linux`, into the run's folder. It checks the tarball's SHA-256 against the pins with `install.ts`'s `sha256`, extracts it with `tar -xJf`, and runs `sh <folder>/nix-<version>-<system>/install --no-daemon --no-channel-add --no-modify-profile`. It then runs `nix build --extra-experimental-features "nix-command flakes" --accept-flake-config --out-link <run>/devenv "github:cachix/devenv/<revision>?narHash=<narHash>#devenv"`, by `$HOME/.nix-profile/bin/nix` or by the runner's `nix`, and answers `<run>/devenv/bin/devenv`.
  3. Else it refuses, naming `devenv.nix` and the runner's lack of `devenv`.

  Each program runs with the runner's variables less `INPUT_*` and `STATE_*`. A failed download, a digest that differs, and an exit other than 0 of `tar`, the installer or the build each refuse in the words that the spec names. Write `action/src/shell.test.ts`, over the fake `System`:
  - the runner's devenv, with nothing downloaded
  - a GitHub-hosted X64 runner with no devenv and no Nix: the download's address, the `tar`, installer and build command lines in order, and the devenv answered
  - a GitHub-hosted runner with Nix, with nothing downloaded and the build run by `nix`
  - a digest that differs, with no `tar` run
  - a download that answers 404
  - an installer that exits 1
  - a build that exits 1
  - a self-hosted runner with no devenv, with nothing downloaded
  - a runner with no `RUNNER_ENVIRONMENT`, refused as a self-hosted one
  - no program that sees a variable beginning `INPUT_` or `STATE_`

  Check that `devenv shell -- moon run action:test` passes.
- [x] 3.2 In `action/src/shell.ts`, write the entry of the shell (design decision 6; `repository-shell`, "An apply runs in the repository's devenv shell", "The shell's entry sees none of the action's inputs" and "A shell that cannot be entered fails the step"). Run `<devenv> print-dev-env` in the checkout, and write what it prints to `<run>/shell.sh` with mode `0600`. Run `bash -c 'source "$0" >&2; exec env -0' <run>/shell.sh` in the checkout. Answer the variables it prints, split on NUL bytes, each part's name and value split at its first `=`. Print both command lines and each one's standard error, and never the script. Refuse an exit other than 0 of either, naming the program, the exit code and the standard error. Each runs with the runner's variables less `INPUT_*` and `STATE_*`. In `action/src/shell.test.ts`, test these:
  - the variables read, with a value that holds `=` and one that holds a newline
  - the script's mode
  - a log that holds no line of the script
  - `print-dev-env` that exits 1
  - `bash` that exits 1
  - no `INPUT_` variable seen

  Check that `devenv shell -- moon run action:test` passes.
- [x] 3.3 In `action/src/run.ts`, once the checkout is at the revision that the apply runs at, read `devenv.nix` at the checkout's root (design decisions 5 and 11). Where it is there, find devenv, enter the shell, and run timber's apply with `timberEnv` over the shell's variables. Where it is not, run the apply with the runner's variables. A refusal of either fails the step, with no apply run and no output set. In `action/src/run.test.ts`, write a test over the fake `System` for each of these:
  - a checkout with `devenv.nix`, on a runner with devenv, whose shell sets `PATH` and `XDG_CONFIG_HOME`. The apply sees the shell's `PATH` and the run's own `XDG_CONFIG_HOME` (`apply-run`, "timber reads and writes the run's folders alone").
  - a checkout with no `devenv.nix`, with no devenv run.
  - a self-hosted runner with no devenv. The step fails, nothing is downloaded, no apply runs, and no output is set.
  - `print-dev-env` that exits 1. The step fails, and no apply runs.
  - a dispatch of an `after` channel whose run's commit holds `devenv.nix`, with no devenv run (`repository-shell`, "Only an environment's apply enters the shell").
  - a run on a GitHub-hosted runner that installed Nix and built devenv. The run's folder is removed, and nothing is appended to `GITHUB_PATH`.

  Check that `devenv shell -- moon run action:test` passes.

## 4. The README and the claims

- [x] 4.1 In `README.md`, make these changes:
  - Say that for an environment, the action asks timber which version the installation should run, checks its revision out, and applies there, and that it applies at the run's commit where timber names no version.
  - Say that where the version's revision holds `devenv.nix`, the apply runs in the repository's devenv shell, so an adapter finds the repository's tools. Say that a follow and a publish do not enter it.
  - In "Runners", say that a GitHub-hosted runner, for a repository with `devenv.nix`, gets Nix and devenv from the pins of `action/shell.json` when it has no `devenv`, and that this takes minutes. Say that a self-hosted runner needs `devenv` on its `PATH`. Say that the job's `PATH` stays as it was.

  No task reads Markdown (`no-task-reads-markdown`), so check this by hand: read each changed section against `repository-shell` and `apply-run`, and the pins it names against `action/shell.json`.
- [x] 4.2 Propose to Boom design decisions 1 to 4 and 11 as one decision that binds timber-action, such as `timbers-action-applies-at-the-revision-of-the-version-it-applies`. Before an environment's apply, the action reads from `timber status` the version that the installation should run, and from `timber verify` its revision. It checks that revision out and applies there. Where the reads name no revision, it applies at the run's commit, and timber answers. Load the skill `boom:proposing-claims` first. Cite `an-adapter-definitions-runs-run-in-the-checkout-and-its-read-knows-no-version`, `staging-deploys-from-a-github-job-and-production-from-the-persons-mac` and `timber-runs-in-a-ci-job-by-its-own-action`. Name this change as its provenance. Check that `boom show <name>` lists the proposed version. No moon task runs a proposal.
- [ ] 4.3 Propose to Boom design decisions 5 to 10 as one decision that binds timber-action, such as `timbers-action-applies-in-the-repositorys-devenv-shell`. Where the version's revision holds `devenv.nix`, the action enters the repository's devenv shell, as sluice enters a toolchain. timber's apply runs with the shell's variables, with the run's folders over them. The action takes devenv from the runner. On a GitHub-hosted runner with none, it installs Nix and devenv, each pinned with its digest. It refuses a self-hosted runner with none. Load the skill `boom:proposing-claims` first. Cite `staging-deploys-from-a-github-job-and-production-from-the-persons-mac`, `timber-runs-in-a-ci-job-by-its-own-action`, `a-timber-release-runs-on-a-runner-with-no-nix` and `every-working-copy-is-equipped-by-one-sequence`. Name this change as its provenance. Check that `boom show <name>` lists the proposed version. No moon task runs a proposal.
