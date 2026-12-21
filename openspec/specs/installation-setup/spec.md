# installation-setup Specification

## Purpose
The setup that an installation applied in CI names, which gets the repository's own tools onto the runner for timber's apply: how the action reads it from timber, which setups it knows, how it installs proto and the version's `.prototools` pins, and the variables that timber's apply then runs with, with no Nix and no devenv.

## Requirements

### Requirement: The action reads the installation's setup from status

For a dispatch that names an environment, the action SHALL read the
installation's setup from the `timber status` answer that names its
version: the `setup` of the one installation of the environment's name,
of the dispatched channel where the dispatch names one, one name or a
list of names in their install order
(`an-installation-applied-in-ci-names-its-setup`). It SHALL install each
setup in that order before the apply.

#### Scenario: An installation that names proto

- **WHEN** status names one installation `staging` of `control-plane` whose `setup` is `"proto"`
- **THEN** the action installs proto before timber's apply of `staging`

#### Scenario: A setup written as a list

- **WHEN** status names one installation `staging` whose `setup` is `["proto"]`
- **THEN** the action installs proto before timber's apply, as for `"proto"`

#### Scenario: A bolt's preview that names proto

- **WHEN** the dispatch names `environment` `preview` and `channel` `alpha/b`, and status names the installation `preview` for `alpha/b` with `setup` `"proto"`
- **THEN** the action installs proto before timber's apply of `preview` for `alpha/b`

### Requirement: An installation with no setup applies with the runner's variables

Where status names no one installation of the environment's name, of
the dispatched channel where the dispatch names one, or does not
answer, or the installation names no `setup` or an empty list, the
action SHALL print why, install no setup, and run timber's apply with
the runner's variables. A read that names no setup SHALL fail nothing of
its own.

#### Scenario: A timber whose status names no setup

- **WHEN** status names one installation `staging` with no `setup`, as timber `0.19.0` answers
- **THEN** the log says that `staging` names no setup, nothing is downloaded for a setup, and timber's apply runs with the runner's `PATH`

#### Scenario: A status that printed no answer

- **WHEN** `timber status` exits 3 and prints no JSON
- **THEN** no setup is installed, and timber's apply runs with the runner's `PATH`, its outputs the step's

### Requirement: A setup the action does not know is refused

The action SHALL know the setup `proto` alone. Where the installation
names another setup, such as `nix` or `devenv`, or a `setup` that is
neither a name nor a list of names, the action SHALL fail the step
naming it and the setups it knows, before it downloads any setup. It
SHALL run no apply and set no output
(`nix-is-installed-on-a-github-hosted-runner-only-to-build-nix-packages`).

#### Scenario: An installation that names devenv

- **WHEN** status names `staging` with the `setup` `["proto", "devenv"]`
- **THEN** the step fails naming `devenv` and `proto`, nothing is downloaded for a setup, no timber apply runs, and neither `answer` nor `result` is set

#### Scenario: A setup of another form

- **WHEN** status names `staging` with the `setup` `{"proto": true}`
- **THEN** the step fails naming status's `setup` of `staging`, and no timber apply runs

### Requirement: proto is installed from the release the action pins

For the setup `proto`, the action SHALL download, from
`github.com/moonrepo/proto`, the asset of the proto release that
`action/setups.json` names, for the runner's machine:
`proto_cli-x86_64-unknown-linux-gnu.tar.xz` on Linux on X64,
`proto_cli-aarch64-unknown-linux-gnu.tar.xz` on Linux on ARM64 and
`proto_cli-aarch64-apple-darwin.tar.xz` on macOS on ARM64. It SHALL
extract `proto` and `proto-shim` into a folder of the run's own, and run
proto from there alone.

#### Scenario: An X64 runner

- **WHEN** `action/setups.json` names proto `0.63.1`, and the runner is Linux on X64
- **THEN** the action downloads `https://github.com/moonrepo/proto/releases/download/v0.63.1/proto_cli-x86_64-unknown-linux-gnu.tar.xz`, and runs the `proto` it extracts into the run's folder

#### Scenario: A macOS runner on ARM64

- **WHEN** `action/setups.json` names proto `0.63.1`, and the runner is macOS on ARM64
- **THEN** the action downloads `https://github.com/moonrepo/proto/releases/download/v0.63.1/proto_cli-aarch64-apple-darwin.tar.xz`, and runs the `proto` it extracts into the run's folder

#### Scenario: A runner whose PATH holds proto

- **WHEN** the runner's `PATH` holds a `proto` of another version
- **THEN** the action still downloads its pinned proto, and runs no `proto` from the runner's `PATH`

### Requirement: proto's asset runs only once its digest matches the pin's

The action SHALL compute the SHA-256 of the downloaded proto asset, and
SHALL extract and run it only where the digest equals the one that
`action/setups.json` names for that asset. Where they differ, or the
download fails, it SHALL fail the step naming the asset, and both
digests or the download's answer, and run no apply.

#### Scenario: An asset replaced after the pin

- **WHEN** the downloaded `proto_cli-x86_64-unknown-linux-gnu.tar.xz` has a digest other than the one `action/setups.json` names for it
- **THEN** the step fails naming the asset, the digest the file names and the digest downloaded, and nothing is extracted, no proto runs and no timber apply runs

#### Scenario: A download that fails

- **WHEN** proto's asset address answers 404
- **THEN** the step fails naming the address and 404, and no timber apply runs

### Requirement: The setup installs the version's own pins

After proto is installed, where the checkout that the apply runs in
holds `.prototools` at its root, the action SHALL run `proto install` in
the checkout, with `PROTO_HOME` naming a folder of the run's own. The
checkout is then at the version's revision where the reads name one, so
the pins are the version's own. Where the checkout holds no
`.prototools`, the action SHALL run no `proto install`.

#### Scenario: The pins of the version's revision

- **WHEN** status says `staging` should run `1.2.0`, verify names the revision `r2`, and the checkout at `r2` holds `.prototools`
- **THEN** `proto install` runs in the checkout after it is at `r2` and before timber's apply

#### Scenario: A checkout with no .prototools

- **WHEN** the installation names proto, and the checkout holds no `.prototools` at its root
- **THEN** no `proto install` runs, and timber's apply runs with proto's folders on its `PATH`

### Requirement: A proto install that fails fails the step

Where `tar`'s extraction of proto, or `proto install`, exits other than
0, the action SHALL fail the step naming the program, its exit code and
its standard error. It SHALL run no apply and set no output.

#### Scenario: A pin that does not install

- **WHEN** `proto install` exits 1, naming a tool it cannot download on its standard error
- **THEN** the step fails naming `proto install`, 1 and that error, no timber apply runs, and neither `answer` nor `result` is set

### Requirement: timber's apply runs with the setup's tools

Where the installation's setup is installed, timber's apply SHALL run
with `PROTO_HOME` naming the run's proto folder, and with that folder's
`shims` and then its `bin` before the runner's `PATH`. The run's
configuration, state, data and Docker folders SHALL stand as for every
timber command.

#### Scenario: An adapter that runs bun

- **WHEN** the installation names proto, and the version's `.prototools` pins `bun`
- **THEN** timber's apply sees `PROTO_HOME` naming the run's proto folder and a `PATH` that begins with its `shims` and its `bin`, so the adapter's runs find the pinned `bun`

### Requirement: Only an environment's apply runs with a setup

The action SHALL install a setup for the apply of an environment alone.
A follow of an `after` channel, a push's publish and its follows, and
the reads of status and verify SHALL install no setup and run with the
runner's variables.

#### Scenario: A follow

- **WHEN** the dispatch names an `after` channel
- **THEN** nothing is downloaded for a setup, no `proto` runs, and timber's follow runs with the runner's `PATH`

### Requirement: No program of the setup sees the action's inputs

`tar` and `proto` SHALL each run with the runner's variables less each
variable whose name begins `INPUT_` or `STATE_`, so no credential,
password or token of the action's inputs reaches the setup or the
version's pins.

#### Scenario: A credential given to the action

- **WHEN** `credentials` holds `onepassword=ops_ab`, and the action installs proto and runs `proto install`
- **THEN** no program of the setup sees a variable `INPUT_CREDENTIALS`, or any variable holding `ops_ab`

### Requirement: The action installs no Nix and no devenv

The action SHALL install neither Nix nor devenv, and SHALL run no `nix`
and no `devenv`, whatever the checkout holds and whatever the runner
(`timbers-action-is-a-github-marketplace-action`, point 4).

#### Scenario: A checkout that holds devenv.nix

- **WHEN** the checkout at the version's revision holds `devenv.nix` and `.prototools`, and the installation names proto
- **THEN** no `nix` or `devenv` runs or is downloaded, and timber's apply runs with proto's folders on its `PATH`

### Requirement: The setup puts nothing on the job's PATH

The action SHALL keep proto, its home and each tool it installs in the
run's own folder, and SHALL remove them with that folder whatever the
run's answer. It SHALL run no `proto setup`, modify no shell profile of
the runner's user, and leave the job's `PATH` as it was before the step.

#### Scenario: After a run that installed proto

- **WHEN** a run installed proto and the version's pins, and ended with any answer
- **THEN** the run's folder, with proto and its home, no longer exists, no shell profile of the runner's user names proto, and the job's `PATH` is as it was before the step

### Requirement: The setups' pins name proto's release with its digests

`action/setups.json` SHALL name proto's release by its version and the
SHA-256 of `proto_cli-x86_64-unknown-linux-gnu.tar.xz`, of
`proto_cli-aarch64-unknown-linux-gnu.tar.xz` and of
`proto_cli-aarch64-apple-darwin.tar.xz`. A file that names any of these
wrongly SHALL be refused, naming the file and the key, before the first
act.

#### Scenario: A proto version that is not a release

- **WHEN** `action/setups.json` names proto's version as `latest`
- **THEN** the step fails naming `action/setups.json` and proto's version, and nothing is downloaded, written or run

#### Scenario: Pins with no darwin digest

- **WHEN** `action/setups.json` names no SHA-256 of `proto_cli-aarch64-apple-darwin.tar.xz`
- **THEN** the step fails naming `action/setups.json` and `proto_cli-aarch64-apple-darwin.tar.xz`, and nothing is downloaded, written or run
