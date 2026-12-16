# Verify

The verify stage of `timbers-action-runs-the-setup-an-applied-installation-names`,
on `change/timbers-action-runs-the-setup-an-applied-installation-names` at
`3acdeac`, cut from `bolt/timbers-action-applies-at-the-versions-revision`
at `aaa6a0e`. Verdict: the checks pass and the work holds, so the change
is archived.

## The repository's checks

`sluice exec bolt/timbers-action-applies-at-the-versions-revision`, run
once, ran the checks that the head's changes affect against the bolt:

| Task | Outcome |
|---|---|
| `root:format` | passed: 73 files formatted, 0 changed |
| `action:lint` | passed: 50 files, no fixes |
| `action:typecheck` | passed |

`action:install` ran as their dependency. sluice recorded the 3 results
for `3acdeac`. These are the gate's static checks; the stage ran no wider
suite, so `action:test` was not run here. Its tests are read below
against each scenario.

## OpenSpec

- `openspec instructions apply --change timbers-action-runs-the-setup-an-applied-installation-names --json`:
  state `all_done`, each of the 10 tracked tasks done.
- `openspec validate timbers-action-runs-the-setup-an-applied-installation-names --strict`:
  the change is valid.
- `.openspec.yaml` sets `retire_capabilities: true`, so the archive
  deletes `openspec/specs/repository-shell/spec.md`, each of whose 12
  requirements the delta removes by its exact name.
- Each requirement that the deltas of `apply-run` and `run-inputs` remove
  is named as in `openspec/specs/`: "timber reads and writes the run's
  folders alone" and "Every refusal comes before the first act".

## The specs against the work

### installation-setup

| Requirement | Where it holds |
|---|---|
| The action reads the installation's setup from status | `timber.ts` `readInstallation` and `setupOf`; `run.ts` `runDispatch`. Tests: `run.test.ts` "an installation that names proto installs it…" and 'a setup of ["proto"] installs proto as "proto" does'; `timber.test.ts` each shape of `setup`. |
| An installation with no setup applies with the runner's variables | `run.ts` prints why and passes no variables. Tests: "an installation that names no setup installs none, says so, and applies with the runner's PATH", "a status that printed no answer installs no setup…". |
| A setup the action does not know is refused | `setup.ts` `checkSetups`, run before verify. Tests: 'a setup of ["proto", "devenv"] fails the step…' (status alone runs, no download, no output), 'a setup of {"proto": true} fails the step naming the setup of staging…'. |
| proto is installed from the release the action pins | `setup.ts` `protoAssetFor`, `protoUrl`, `installProto`. Tests: X64 and ARM64 in `setup.test.ts`; "a runner whose PATH holds a proto still downloads the pinned proto, and runs only its own". |
| proto's asset runs only once its digest matches the pin's | `installProto` compares `sha256` before any write or `tar`. Tests: the differing digest (no `tar`, both digests named) and the 404, in `setup.test.ts` and `run.test.ts`. |
| The setup installs the version's own pins | `installPins` runs `proto install` in the checkout after the checkout of the revision. Tests: the run's order `git checkout r2`, `tar`, `proto install`, `timber apply`; "a checkout with no .prototools runs no proto install…". |
| A proto install that fails fails the step | `exited` names the program, its code and its standard error. Tests: `tar` exiting 2, `proto install` exiting 1 with no apply and no output. |
| timber's apply runs with the setup's tools | `setupVariables`: `PROTO_HOME` `<run>/proto`, `PATH` `<run>/proto/shims:<run>/proto/bin:` before the runner's. Tests check the apply's `PROTO_HOME`, `PATH` and the run's `XDG_CONFIG_HOME`. |
| Only an environment's apply runs with a setup | Only the environment branch of `runDispatch` installs; `runPush` and the follow pass no variables. Test: "an after dispatch installs no setup, and follows with the runner's PATH". |
| No program of the setup sees the action's inputs | `tar` runs with `withoutInputs`, and `proto install` with `setupVariables` over `withoutInputs`. Tests: no `INPUT_`/`STATE_` name and no value holding `ops_ab` for `tar`; no `INPUT_` name for `tar` or `proto` in the whole run. |
| The action installs no Nix and no devenv | No code reads `devenv.nix` or runs `nix` or `devenv`. Test: "a checkout that holds devenv.nix and .prototools runs no nix or devenv…". |
| The setup puts nothing on the job's PATH | proto and its home live in the run's folder, which `run` removes in `finally`; no `proto setup` runs. Test: "a run that installed proto removes its folder, puts nothing on PATH…". |
| The setups' pins name proto's release with its digests | `setup-pins.ts` `readSetupPins`; `action/setups.json` holds design decision 4's digests. Tests: the tree's file reads; a table of 7 wrong files, `latest` among them, each refused naming `action/setups.json` and the key. |

### apply-run

"timber reads and writes only the run's folders": `timberEnv` sets the
four folders over the setup's variables or the runner's. Tests:
`timber.test.ts` "timber runs in the run's folders…", and the proto run's
apply seeing `XDG_CONFIG_HOME` as the run's where the runner sets its own.

### run-inputs

"Every refusal comes before anything is downloaded, written or run":
`run.ts` reads `action/setups.json` with the release file, before the
run's folder. Test: setups' pins with no aarch64 asset, on a follow, are
refused naming `action/setups.json` with no act.

### repository-shell

Retired. `shell.ts`, `shell-pins.ts`, `action/shell.json` and their tests
are deleted, and `action/moon.yml`'s `test` task reads `setups.json` in
place of `shell.json`.

## README and Boom

- `README.md`'s opening, "The installation's setup" and "Runners" say
  what installation-setup says; `grep -i -e devenv -e nix` finds only
  the lines that say the action refuses them and installs neither.
- `boom show timbers-action-installs-the-installations-setup-from-its-own-pins`
  lists `22c74f99b6e5` proposed, binding timber-action.
- `boom show timbers-action-applies-in-the-repositorys-devenv-shell`
  shows `cdf989952979` withdrawn with the reason task 5.3 gives.
