# Proposal

## Why

An installation applied in CI names its setup, such as `setup =
"proto"`, and timber's action installs it from its own release, checked
by its digest, before it applies at the version's revision
(`an-installation-applied-in-ci-names-its-setup@2d37ca07917f`). The
action on its bolt does otherwise: where the version's revision holds
`devenv.nix`, it installs Nix and devenv on a GitHub-hosted runner and
applies in the repository's devenv shell. That breaks
`nix-is-installed-on-a-github-hosted-runner-only-to-build-nix-packages@0d6f717edaec`,
since an apply builds no Nix package, and point 4 of
`timbers-action-is-a-github-marketplace-action@ce4e1f263377`, by which
the action installs timber and the named setup and no Nix. The planner
holds the bolt `timbers-action-applies-at-the-versions-revision` until
the action follows the person's ruling of 2026-12-15.

## What Changes

- For a dispatch that names an environment, the action reads the
  installation's setup from the `timber status` answer that it already
  reads for the installation's version: the installation's `setup`, one
  name or a list of names in their install order.
- The action knows one setup, `proto`. It pins proto's release `0.63.1`
  and the SHA-256 of its two Linux assets in a new tracked file,
  `action/setups.json`. It downloads the asset for the runner's machine
  from `github.com/moonrepo/proto`, checks its digest, and extracts
  `proto` and `proto-shim` into the run's own folder.
- In the checkout at the version's revision, the action runs `proto
  install`, with `PROTO_HOME` in the run's folder, so the adapter's
  programs are the version's own `.prototools` pins. timber's apply then
  runs with proto's `shims` and `bin` folders first on its `PATH`.
- The action refuses a setup that it does not know, `nix` and `devenv`
  among them, naming it, before it installs any setup, and applies
  nothing.
- Where the installation names no setup, or status names no one
  installation, the action prints why, installs no setup, and applies
  with the runner's variables. timber `0.18.0` and `0.19.0`, whose status
  names no setup, keep today's apply.
- **BREAKING** for a repository with `devenv.nix` that relied on the
  bolt's devenv shell: the action no longer looks for `devenv.nix`,
  installs no Nix and no devenv, and enters no devenv shell. The bolt has
  not landed on main, so no release of the action has done so.
  `action/shell.json` and the code that read it go.
- The follow of an `after` channel, a push's publish and its follows,
  and the reads of status and verify install no setup and run with the
  runner's variables.
- No input or output of `action.yml` changes, so the major does not
  move.

## Capabilities

### New Capabilities

- `installation-setup`: the setup that an installation applied in CI
  names: how the action reads it from timber, which setups it knows, how
  it installs proto and the version's `.prototools` pins, and the
  variables that timber's apply then runs with.

### Modified Capabilities

- `repository-shell`: every requirement is removed, and the capability
  is retired. The action enters no devenv shell and installs no Nix and
  no devenv.
- `apply-run`: timber's four folders are the run's for every timber
  command, with no shell's values to stand over.
- `run-inputs`: the action reads `action/setups.json`, in place of
  `action/shell.json`, with its release file before the first act, and
  refuses it there.

## Impact

- `action/src/`: the read of the installation's setup from status, the
  install of proto, the run of `proto install`, and timber's apply with
  proto's variables, each with unit tests over the fake `System`. The
  devenv shell's code and its pins' reader go, with their tests.
- `action/setups.json`: new, the pins of proto's release.
  `action/shell.json`: removed.
- `action/moon.yml`: the `test` task reads `setups.json` in place of
  `shell.json`.
- `README.md`: the installation's setup in place of the repository's
  shell, and what each runner needs.
- Boom: a decision proposed for the setup's install, and the proposed
  version of `timbers-action-applies-in-the-repositorys-devenv-shell`
  withdrawn.
- Callers: no caller's workflow changes. A repository applies with its
  tools once timber's status names the installation's setup.

## Out of scope

Each of these waits on work outside this change:

- **A timber whose status names the installation's setup.** timber's
  change `an-environments-binding-names-its-setup`, on the bolt
  `an-environment-names-the-setup-its-ci-runs`, has timber read `setup`
  from the installation's binding and hand it to the action. Until a
  release of timber does, and a release of the action names that timber,
  status names no setup, and every apply runs with the runner's
  variables. The release of the action that names it waits on that
  timber release and on boomdrive-planner's word.
- **A setup other than proto.** The action knows `proto` alone. Another
  setup waits on a claim that names it and on a repository that needs
  it. `nix` and `devenv` stay refused for an apply, which builds no Nix
  package.
- **A publish or a follow with a setup.** A publish runs no build tool
  (`a-publish-runs-no-build-tool@425b9e23a77d`), and a follow runs no
  adapter, so neither needs the repository's tools.
- **A program's installed packages.** An Alchemy program's
  `node_modules` and the like are the adapter's to install in its
  checkout (`an-installation-applied-in-ci-names-its-setup`,
  consequences).
- **A token for proto's own downloads.** `proto install` runs with no
  GitHub token, as no input of the action reaches a program of the
  setup. A repository whose pins exhaust GitHub's anonymous rate waits
  on a later change that gives proto a token of its own.
- **A cache of proto's tools between runs.** Each run installs its
  setup from nothing, and restores no cache of an earlier run.
