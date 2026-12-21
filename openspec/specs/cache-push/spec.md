# cache-push Specification

## Purpose
Pushes the cache entries that a checks job's run left, from the checkout that the job names, by the push action `boomdrivedev/timber-action/push` as the repository's own step after sluice's, with the job's own token and no Nix.

## Requirements

### Requirement: The push action's inputs

The push action SHALL take `checkout`, `registry`, `registry-username`
and `registry-password`. `checkout` and `registry` SHALL be required.
The username SHALL default to the run's actor, and the password to the
job's own token
(`timbers-action-pushes-a-checks-jobs-cache-entries`).

#### Scenario: The fewest inputs

- **WHEN** a job gives `checkout` `/w/.git/sluice/.places/p1` and `registry` `ghcr.io/acme/timber` alone
- **THEN** the run logs in to `ghcr.io` as the run's actor with the job's token, and pushes from `/w/.git/sluice/.places/p1`

### Requirement: The checkout is a folder's absolute path

`checkout` SHALL be an absolute path on one line, with no control
character. An empty value, a relative path or any other value SHALL be
refused naming `checkout` and its value.

#### Scenario: A step id that names no step

- **WHEN** `checkout` is given as `${{ steps.checks.outputs.checkout }}` in a job with no step `checks`, so it is empty
- **THEN** the step fails naming `checkout`, and nothing is downloaded, written or run

#### Scenario: A relative path

- **WHEN** `checkout` is `work`
- **THEN** the step fails naming `checkout` and `work`, and nothing is downloaded, written or run

### Requirement: The push's registry names a host and a root

`registry` SHALL be a registry's host followed by a root's path,
`<host>/<root>`, as timber's `[store] registry` reads it and as the root
action reads its own `registry` (`run-inputs`). Any other value SHALL be
refused naming `registry` and its value.

#### Scenario: A host alone

- **WHEN** the push action's `registry` is `ghcr.io`
- **THEN** the step fails naming `registry` and `ghcr.io`, and nothing is downloaded, written or run

### Requirement: The push's login is not empty

`registry-username` and `registry-password` SHALL be non-empty. An empty
one SHALL be refused naming the input, and never the password's value.

#### Scenario: An empty password

- **WHEN** a job gives `registry-password` as `${{ secrets.MISSING }}`, which is empty
- **THEN** the step fails naming `registry-password`, and nothing is downloaded, written or run

### Requirement: The push needs no identity token

The push action SHALL ask for no identity token, no drive, no signer and
no credential. A push writes cache entries and nothing more, and signs
nothing (`a-host-pushes-only-the-cache-entries-of-its-own-tasks`), so a
checks job grants it `packages: write` and no `id-token: write`.

#### Scenario: A checks job's permissions

- **WHEN** the job grants `contents: read` and `packages: write` alone
- **THEN** the push runs, and timber's bindings for it name no signer and no credential

### Requirement: The push reads no event

The push action SHALL read no event of the run and no input of a
dispatch, and SHALL run on whatever event starts its job.

#### Scenario: sluice's dispatch

- **WHEN** the job runs on a `workflow_dispatch` whose inputs name `claim`, `branch`, `combination` and `runner`
- **THEN** the push runs as it runs on any event, and reads none of the dispatch's inputs

### Requirement: Every refusal of the push comes before its first act

The push action SHALL read its inputs, the release file and the runner's
machine before it downloads, writes or runs anything. A refusal SHALL
name what it refuses, and SHALL never print the password's value.

#### Scenario: An empty checkout and a wrong registry

- **WHEN** `checkout` is empty, and `registry` is `ghcr.io`
- **THEN** the step fails before anything is downloaded, written or run, and its words name no password

#### Scenario: A macOS runner

- **WHEN** the runner is macOS on X64
- **THEN** the step fails naming macOS and X64, and nothing is downloaded

### Requirement: The push installs timber as the root action does

The push action SHALL install the timber release whose tag the action's
release file names, from its asset for the runner's machine, only where
the asset's SHA-256 equals the release file's, into a folder of its own
run, and SHALL put nothing on the job's `PATH`, as `timber-install`
holds for the root action.

#### Scenario: A release on an x86_64 runner

- **WHEN** the release file names timber `v0.18.0`, and the runner is Linux on X64
- **THEN** the push downloads `timber-x86_64-linux.tar.gz` of the release `v0.18.0` of `boomdrivedev/timber`, checks its digest, and runs that asset's `timber`

#### Scenario: A release on a macOS runner on ARM64

- **WHEN** the release file names timber `v0.18.0`, and the runner is macOS on ARM64, as sluice's pool `macos-15` is
- **THEN** the push downloads `timber-aarch64-darwin.tar.gz` of the release `v0.18.0` of `boomdrivedev/timber`, checks its digest, and runs that asset's `timber`

#### Scenario: A fix build on an x86_64 runner

- **WHEN** the release file names `timber-e6edd1c`, and the runner is Linux on X64
- **THEN** the push downloads `timber-x86_64-linux.tar.gz` of the prerelease `timber-e6edd1c` of `boomdrivedev/timber`, checks its digest, and runs that asset's `timber`

#### Scenario: The push action used at a commit from before the pin

- **WHEN** a job uses `boomdrivedev/timber-action/push@b086a8d76c96fe191a9bb26cb4c61a6ac793c6b3`, whose release file names `0.0.0`
- **THEN** the step fails saying the tree names no timber release, and nothing is downloaded or written

#### Scenario: The push action used at main

- **WHEN** a job uses `boomdrivedev/timber-action/push@main`
- **THEN** the push installs the timber that the commit's `action/release.json` names, checked by the digests of that file

### Requirement: The checkout is a git checkout

Before it downloads timber, the push action SHALL check that `checkout`
is the working tree of a git repository. Where it is not, or where no
folder is there, the step SHALL fail naming `checkout`, its path and
git's words, and SHALL download and run no timber.

#### Scenario: A checkout that sluice released

- **WHEN** `checkout` names a folder that no longer exists
- **THEN** the step fails naming `checkout` and the folder, and no timber is downloaded or run

### Requirement: The push binds the store alone

timber's bindings for the push SHALL name the store's registry and
nothing else. The registry's login SHALL be a Docker configuration whose
`auths` holds the registry's host alone. Both SHALL be in the run's own
folder, readable and writable by the runner's user alone.

#### Scenario: ghcr.io

- **WHEN** `registry` is `ghcr.io/acme/timber`
- **THEN** timber's `config.toml` names `[store] registry = "ghcr.io/acme/timber"` and no `[signing]`, `[landing]` or `[credentials]`, and the login's `auths` names `ghcr.io` alone

### Requirement: The push runs timber's push of what the checkout left

The push action SHALL run `timber push --left --json` once, in the
checkout, so timber pushes only the cache entries that the checkout's
run left (`a-host-pushes-only-the-cache-entries-of-its-own-tasks`). It
SHALL run no other timber command.

#### Scenario: A checkout where moon ran

- **WHEN** `checkout` is `/w/.git/sluice/.places/p1`
- **THEN** timber is run as `timber push --left --json` with `/w/.git/sluice/.places/p1` as its working folder, once, and no other timber command is run

### Requirement: timber's push runs with the job's tools and the run's folders

timber's push SHALL run with the step's environment, its `PATH` and
`PROTO_HOME` among it, less the action's inputs, its saved state and
`TIMBER_DRIVE`, and with timber's configuration, state, data and Docker
folders the run's own. timber's build seam finds `git` and `moon` on
that `PATH`.

#### Scenario: The pool's setup

- **WHEN** the job's `PATH` holds proto's shims, put there by the setup that sluice's action installed
- **THEN** timber's push runs with that `PATH`, so its build seam runs the `moon` that the checkout's pins name

#### Scenario: A drive in the job's environment

- **WHEN** the job's environment sets `TIMBER_DRIVE` to `d1`
- **THEN** timber's push runs with no `TIMBER_DRIVE`, and asks for no identity token

### Requirement: The push's outputs

Where timber printed an answer, the push action SHALL set `result` to
timber's JSON answer as printed, and `answer` to the worse of the
answer's kind and the kind that timber's exit names: unreadable over
refused over absent over ok. Where timber printed no answer, it SHALL
set neither.

#### Scenario: Two entries pushed

- **WHEN** timber answers `ok` with two entries, each `ok`, and exits 0
- **THEN** `answer` is `ok`, and `result` is timber's answer as printed

#### Scenario: An entry refused

- **WHEN** timber answers `ok`, one of its entries answers `refused`, and it exits 1
- **THEN** `answer` is `refused`, and `result` is timber's answer as printed

### Requirement: The push's step fails on any answer but ok

The step SHALL succeed only where timber printed an answer and exited 0.
Otherwise it SHALL fail carrying timber's words: its whole refusal, or
each entry that did not answer `ok` by its build, or timber's exit code
and its standard error where timber printed no answer.

#### Scenario: A token that cannot write packages

- **WHEN** the job grants no `packages: write`, and timber's one entry answers refused in the registry's words, and timber exits 1
- **THEN** the step fails naming the entry's build and the registry's words

#### Scenario: A run that left nothing

- **WHEN** the checkout holds no run report, and timber answers `ok` with no entry and exits 0
- **THEN** the step succeeds, and `answer` is `ok`

#### Scenario: A timber that crashed

- **WHEN** timber exits 101 and prints no JSON
- **THEN** the step fails naming 101 and timber's standard error, and sets no output

### Requirement: The push's folder is removed

The push action SHALL remove its run's folder, with timber, its bindings
and the registry's login, when its main step ends, whatever its answer.
Its post step SHALL remove the folder where it remains.

#### Scenario: After a push

- **WHEN** a run of the push action ends, with any answer
- **THEN** the folder that held its timber, its bindings and its login no longer exists, and the job's `PATH` is as it was before the step
