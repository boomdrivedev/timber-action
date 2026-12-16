# Verify: timbers-action-checks-out-the-versions-commit-and-applies-in-the-repositorys-shell

The verify stage checked the branch
`change/timbers-action-checks-out-the-versions-commit-and-applies-in-the-repositorys-shell`
at `f5ff968`. The branch was cut from
`bolt/timbers-action-applies-at-the-versions-revision`, which is at `c96c47e`.

Result: the checks pass, every task is done, and the change is valid.
The work meets each requirement and scenario of its three specs. The
change is ready to archive.

## The repository's checks

`sluice exec bolt/timbers-action-applies-at-the-versions-revision` ran
the checks for the files that the branch changes since `c96c47e`.

| Task | Outcome |
|---|---|
| `root:format` | passed, 72 files, 0 changed |
| `action:install` | passed |
| `action:lint` | passed, 50 files, no fixes |
| `action:typecheck` | passed |

sluice recorded 3 results for `f5ff968`.

## OpenSpec

- `openspec instructions apply --change timbers-action-checks-out-the-versions-commit-and-applies-in-the-repositorys-shell --json`
  gives the state `all_done`: 12 of 12 tasks are done.
- `openspec validate timbers-action-checks-out-the-versions-commit-and-applies-in-the-repositorys-shell --strict`
  gives "Change '…' is valid".
- `openspec archive … --yes` ran first in a copy of the `openspec`
  folder outside the place. It updates `apply-run` (+3, ~3), creates
  `repository-shell` (+12) and updates `run-inputs` (~1). Its only
  warning, which does not block, is "Consider splitting changes with
  more than 10 deltas". `openspec validate <spec> --type spec --strict`
  passes for each of the three specs. The created `repository-shell`
  spec keeps the delta's Purpose.

## The work against timber 0.18.0

`readShould` and `readRevision` read the JSON that timber prints at the
tag `v0.18.0`. Status's answer is `Overview`: its `installations` is one
answer of `Installations`, whose `installations` is a list of
`InstallationStatus`. Each item has `installation`, `component`,
`channel` and `should`. `should` is one answer of `HeadAt`, tagged by
`state` as `empty`, or as `at` with `version` and `index`
(`crates/timber-core/src/status.rs`). Verify's value is `Verified`, with
`revision` (`crates/timber-core/src/verify.rs`). `crates/timber/src/commands/status.rs`
takes `--component`, `--drive` and `--json`. `verify.rs` takes the
version, `--component` and `--json`, and no `--drive`. The fixtures of
`run.test.ts` and `timber.test.ts` have these same shapes.

## The work against the specs

### apply-run (modified)

| Requirement | Where the work meets it |
|---|---|
| The action makes its own checkout | `run.ts` runs status and verify before `checkOutRevision`. A follow and a push run no read and no second checkout, so each timber command except an environment's apply runs at the run's commit. `run.test.ts` checks the checkouts `[sha, r2]` in order, and `[sha]` alone where no revision is named. |
| timber reads and writes the run's folders alone | `timberRun` runs `timberEnv(how.shell ?? env, run)`, and `timberEnv` sets the four folders over the shell's variables. `run.test.ts` gives a shell that sets `XDG_CONFIG_HOME` to a folder of the checkout. The apply then sees `${root}/config`, `${root}/docker` as `DOCKER_CONFIG`, the shell's `PATH` and no `INPUT_CREDENTIALS`. |
| The action applies the dispatched environment once | `runDispatch` runs `timberArgs` once, after one status and at most one verify. `run.test.ts` checks that the timber command lines are exactly status, verify and apply. |
| An apply runs at the revision of the version it applies | `statusArgs`, `verifyArgs`, `readShould` and `readRevision` in `timber.ts`, and `checkOutRevision` in `checkout.ts` (`git -C <checkout> checkout --quiet --detach <revision>`, with `gitEnv` and no token). `run.test.ts` covers "Staging behind the default branch" with the order verify < checkout of `r2` < apply. It covers "The installation's component found by status" with verify `--component control-plane` and the apply with no `--component`. `checkout.test.ts` checks the command line and an environment with no token. |
| A read that names no revision leaves the run's commit | `readVersionRevision` returns the read's words, and `runDispatch` prints them with the run's commit and then applies. Reads use `read: true`, so their JSON is not printed. `run.test.ts` covers the empty channel, status exit 3 with its standard error, and verify refused with its words. In each case the outputs are the apply's. `timber.test.ts` covers each case where status or verify names no version or revision. |
| A revision that cannot be checked out fails the step | `checkOutRevision` refuses, naming the revision, git's exit code and its standard error. `runDispatch` returns before the apply and before any output. `run.test.ts` gives `r9` with exit 128, and checks that there is no apply, no output, an error that names `r9` and 128, and that the folder is removed. `checkout.test.ts` checks the refusal. |

### repository-shell (new)

| Requirement | Where the work meets it |
|---|---|
| An apply runs in the repository's devenv shell | `repositoryShell` in `run.ts` reads `devenv.nix` at the checkout's root, then calls `findDevenv` and `enterShell`. `enterShell` writes the output of `print-dev-env` to `<run>/shell.sh` with mode 0600, runs `bash -c 'source "$0" >&2; exec env -0'`, and splits the variables on NUL bytes at the first `=`. `shell.test.ts` covers a value that holds `=`, a value that holds a newline, and the 0600 mode. It also checks that the log has both command lines and the standard error, and no line of the script. `run.test.ts` checks that the apply sees the shell's `PATH`. |
| A repository with no devenv shell applies with the runner's variables | `run.test.ts`: with no `devenv.nix`, no `devenv` or `bash` runs, and the apply sees the runner's `PATH`. |
| Only an environment's apply enters the shell | `runDispatch` enters the shell only for an environment target, after the reads. `run.test.ts` checks that an `after` dispatch whose commit holds `devenv.nix` runs no devenv and follows with the runner's `PATH`. It also checks that status runs with the runner's `PATH` while the apply runs in the shell. |
| The shell's entry sees none of the action's inputs | Every program in `shell.ts` runs through `runner`, which uses `withoutInputs(system.environment())`. Two `shell.test.ts` tests, one for the install and one for the entry, check that no program sees an `INPUT_` or `STATE_` variable, or any value that holds `ops_ab`. |
| A shell that cannot be entered fails the step | `enterShell` refuses on a non-zero exit of `print-dev-env` or `bash`, naming the program, the exit code and the standard error. `shell.test.ts` covers both. `run.test.ts` checks that `print-dev-env` exit 1 fails the step with "devenv print-dev-env exited 1: error: evaluation", with no apply and no output. |
| The runner's devenv is used where it has one | `findDevenv` returns `devenv` where `devenv version` exits 0. `shell.test.ts` checks that only that command runs and that nothing is downloaded. |
| A GitHub-hosted runner gets devenv from the action's pins | `installNix` downloads `nixTarballUrl(version, system)`, runs `tar -xJf` and then `sh …/install --no-daemon --no-channel-add --no-modify-profile`. `nix build … --out-link <run>/devenv github:cachix/devenv/<rev>?narHash=<encoded>#devenv` follows, run by `$HOME/.nix-profile/bin/nix` or by the runner's `nix`. `shell.test.ts` checks these command lines in order for X64 with no Nix. It also checks that a runner with Nix downloads nothing. `nixSystemOf` maps ARM64 to `aarch64-linux`. |
| Nix's tarball runs only once its digest matches the pin's | `installNix` compares `sha256(bytes)` with the pin before it writes or extracts anything. The refusal names the tarball and both digests. `shell.test.ts` covers a digest that differs, with no `tar` or `sh`, and a download that answers 404. |
| devenv is built only from the pinned revision | `devenvFlake` names the pinned revision and the percent-encoded NAR hash. `shell.test.ts` checks the exact reference and that a build exit 1 is refused with Nix's words. |
| A self-hosted runner with no devenv is refused | `findDevenv` refuses unless `RUNNER_ENVIRONMENT` is `github-hosted`, naming `devenv.nix` and the missing `devenv`. `shell.test.ts` covers `self-hosted` and an unset variable: no download, and no act other than `devenv version`. `run.test.ts` checks that the step fails with no Nix download, no apply and no output. |
| The shell puts nothing on the job's PATH | devenv's out-link, the tarball and the unpacked installer stay in the run's folder, which `run`'s `finally` removes. The installer gets `--no-modify-profile`. `run.test.ts` covers a GitHub-hosted run that installs Nix and builds devenv. The folder is removed, no file under it is left, `GITHUB_PATH` gets nothing appended, and `PATH` is unchanged. |
| The shell's pins name Nix and devenv with their digests | `action/shell.json` holds Nix 2.36.1 with both tarball digests, and devenv 2.4.0 at `b904dcb…` with its NAR hash. `readShellPins` refuses each wrong key and names the file and the key. `shell-pins.test.ts` reads the tree's own file and has one table of wrong files, with a snapshot for each answer. One row is the scenario's revision `v2.4.0`. `action/moon.yml` lists `shell.json` among the `test` task's inputs. |

### run-inputs (modified)

| Requirement | Where the work meets it |
|---|---|
| Every refusal comes before the first act | `run.ts` reads `action/shell.json` with the release file, before `makeRunFolder`. `run.test.ts` gives an `after` dispatch whose pins name no `aarch64-linux` tarball. The step fails and names `action/shell.json`, with no download, file or process. |

## The README and the claims

- `README.md` adds the sections "The version's revision" and "The
  repository's shell", and under "Runners" says what each runner needs.
  These match `apply-run` and `repository-shell`. The pins that the
  README names, Nix `2.36.1` and devenv `2.4.0`, match
  `action/shell.json`.
- `boom show timbers-action-applies-at-the-revision-of-the-version-it-applies`
  lists `953db4f7b838` as proposed. It binds `timber-action` and cites
  the three sources that task 4.2 names. Its origin is this change's
  `design.md`.
- `boom show timbers-action-applies-in-the-repositorys-devenv-shell`
  lists `cdf989952979` as proposed. It binds `timber-action` and cites
  the four sources that task 4.3 names. Its origin is this change's
  `design.md`.
- Both versions wait on a person's acceptance in Boom. That act is the
  person's, and it does not block the archive.
