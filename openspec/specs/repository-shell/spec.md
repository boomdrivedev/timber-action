# repository-shell Specification

## Purpose
The repository's own shell that timber's apply of an environment runs in: how the action finds the repository's devenv shell, how it gets devenv onto the runner, how it enters the shell, and the variables that timber's apply then sees, so that an adapter finds the repository's tools on its `PATH`.

## Requirements

### Requirement: An apply runs in the repository's devenv shell

Where the checkout that an environment's apply runs in holds
`devenv.nix` at its root, the action SHALL run `devenv print-dev-env`
in the checkout, source what it prints with `bash` in the checkout, and
run timber's apply with the variables that the sourced script leaves
(`staging-deploys-from-a-github-job-and-production-from-the-persons-mac`).
The action SHALL NOT print the script.

#### Scenario: A repository whose shell holds alchemy

- **WHEN** the checkout at the version's revision holds `devenv.nix`, and its shell puts a folder holding `alchemy` first on `PATH`
- **THEN** timber's apply runs with that `PATH`, so its `alchemy` adapter's runs find the shell's `alchemy`

#### Scenario: The log of an entry

- **WHEN** the action enters the repository's shell
- **THEN** the log shows the command lines of `devenv print-dev-env` and of its sourcing, and devenv's standard error, and none of the script that devenv printed

### Requirement: A repository with no devenv shell applies with the runner's variables

Where the checkout that an environment's apply runs in holds no
`devenv.nix` at its root, the action SHALL run timber's apply with the
runner's variables, and SHALL run no devenv and install nothing for a
shell.

#### Scenario: A repository with no devenv.nix

- **WHEN** the checkout at the version's revision holds no `devenv.nix` at its root
- **THEN** timber's apply runs with the runner's `PATH`, and no devenv, Nix or `bash` is run or downloaded

### Requirement: Only an environment's apply enters the shell

The action SHALL enter the repository's shell for the apply of an
environment alone. A follow of an `after` channel, a push's publish and
its follows, and the reads of status and verify SHALL run with the
runner's variables, whatever the checkout holds.

#### Scenario: A follow in a repository with a devenv shell

- **WHEN** the dispatch names an `after` channel, and the run's commit holds `devenv.nix`
- **THEN** timber's follow runs with the runner's `PATH`, and no devenv is run

### Requirement: The shell's entry sees none of the action's inputs

devenv, Nix, Nix's installer and `bash` SHALL each run with the
runner's variables less each variable whose name begins `INPUT_` or
`STATE_`, so no credential, password or token of the action's inputs
reaches the repository's shell.

#### Scenario: A credential given to the action

- **WHEN** `credentials` holds `onepassword=ops_ab`, and the action enters the repository's shell
- **THEN** no program of the entry sees a variable `INPUT_CREDENTIALS`, or any variable holding `ops_ab`

### Requirement: A shell that cannot be entered fails the step

Where `devenv print-dev-env` or the sourcing of its script exits other
than 0, the action SHALL fail the step naming the program, its exit code
and its standard error. It SHALL run no apply and set no output.

#### Scenario: A devenv.nix that does not evaluate

- **WHEN** `devenv print-dev-env` exits 1 with an evaluation error on its standard error
- **THEN** the step fails naming `devenv print-dev-env`, 1 and that error, no timber apply runs, and neither `answer` nor `result` is set

### Requirement: The runner's devenv is used where it has one

Where `devenv version` exits 0 with the runner's `PATH`, the action
SHALL enter the shell with that `devenv`, and SHALL install neither Nix
nor devenv.

#### Scenario: A self-hosted runner with devenv

- **WHEN** the runner's `PATH` holds a `devenv` that answers `devenv version` with exit 0
- **THEN** the shell is entered by that `devenv`, and nothing is downloaded for Nix or devenv

### Requirement: A GitHub-hosted runner gets devenv from the action's pins

Where the runner has no `devenv` and `RUNNER_ENVIRONMENT` is
`github-hosted`, the action SHALL install the Nix release that
`action/shell.json` names, from its tarball for the runner's machine,
for the runner's user alone, unless `nix --version` exits 0 with the
runner's `PATH`. It SHALL then build devenv with that Nix from the
revision of devenv that the file names, and enter the shell with it.

#### Scenario: A GitHub-hosted runner on X64

- **WHEN** `RUNNER_ENVIRONMENT` is `github-hosted`, the runner is Linux on X64, and neither `devenv` nor `nix` runs from the runner's `PATH`
- **THEN** the action downloads the `x86_64-linux` tarball of the Nix release that `action/shell.json` names, installs it, builds devenv at the revision the file names, and enters the shell with that devenv

#### Scenario: A GitHub-hosted runner that has Nix

- **WHEN** `RUNNER_ENVIRONMENT` is `github-hosted`, no `devenv` runs from the runner's `PATH`, and `nix --version` exits 0
- **THEN** no Nix is downloaded, and devenv is built by the runner's `nix`

### Requirement: Nix's tarball runs only once its digest matches the pin's

The action SHALL compute the SHA-256 of the downloaded Nix tarball, and
SHALL extract and run its installer only where the digest equals the
one that `action/shell.json` names for that tarball. Where they differ,
or the download fails, it SHALL fail the step naming the tarball, and
both digests or the download's answer, and run no apply.

#### Scenario: A tarball replaced after the pin

- **WHEN** the downloaded Nix tarball has a digest other than the one `action/shell.json` names for it
- **THEN** the step fails naming the tarball, the digest the file names and the digest downloaded, and no installer is extracted or run

### Requirement: devenv is built only from the pinned revision

The action SHALL build devenv from the flake reference of devenv's
repository at the revision that `action/shell.json` names, with the NAR
hash that the file names, so that Nix refuses any other source. A build
that fails SHALL fail the step naming Nix's exit code and its standard
error, and run no apply.

#### Scenario: A build that fails

- **WHEN** Nix's build of devenv exits 1
- **THEN** the step fails naming the build's exit code 1 and Nix's standard error, and no timber apply runs

### Requirement: A self-hosted runner with no devenv is refused

Where the checkout holds `devenv.nix`, the runner has no `devenv`, and
`RUNNER_ENVIRONMENT` is not `github-hosted`, the action SHALL fail the
step, saying that the repository's shell is devenv and that the runner
has no `devenv` on its `PATH`. It SHALL install nothing and run no
apply.

#### Scenario: A self-hosted runner with no devenv

- **WHEN** `RUNNER_ENVIRONMENT` is `self-hosted`, the checkout holds `devenv.nix`, and no `devenv` runs from the runner's `PATH`
- **THEN** the step fails naming `devenv.nix` and the runner's lack of `devenv`, and nothing is downloaded or installed

### Requirement: The shell puts nothing on the job's PATH

The action SHALL keep devenv's build in the run's own folder, and
remove it with that folder whatever the run's answer. Nix's installer
SHALL modify no shell profile of the runner's user. The job's `PATH`
SHALL be as it was before the step.

#### Scenario: After a run that installed Nix and devenv

- **WHEN** a run on a GitHub-hosted runner installed Nix and built devenv, and ended with any answer
- **THEN** the run's folder, with devenv's build, no longer exists, no shell profile of the runner's user names Nix, and the job's `PATH` is as it was before the step

### Requirement: The shell's pins name Nix and devenv with their digests

`action/shell.json` SHALL name a Nix release by its version, the
SHA-256 of its tarball for `x86_64-linux` and for `aarch64-linux`, and
devenv by its version, the revision of devenv's repository and that
source's NAR hash. A file that names any of these wrongly SHALL be
refused, naming the file and the key, before the first act.

#### Scenario: A revision of devenv that is not a commit

- **WHEN** `action/shell.json` names devenv's revision as `v2.4.0`
- **THEN** the step fails naming `action/shell.json` and devenv's revision, and nothing is downloaded, written or run
