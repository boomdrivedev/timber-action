# Spec Delta

## REMOVED Requirements

### Requirement: An apply runs in the repository's devenv shell

**Reason**: An installation applied in CI names its setup, and the
action installs that setup and enters no devenv shell
(`an-installation-applied-in-ci-names-its-setup`).

**Migration**: Name `setup = "proto"` in the installation's binding, and
pin the adapter's programs in `.prototools`. timber's apply then runs
with proto's folders on its `PATH` (installation-setup, "timber's apply
runs with the setup's tools").

### Requirement: A repository with no devenv shell applies with the runner's variables

**Reason**: The action no longer reads `devenv.nix`. Whether an apply
runs with a setup is read from the installation's binding.

**Migration**: An installation that names no setup applies with the
runner's variables (installation-setup, "An installation with no setup
applies with the runner's variables").

### Requirement: Only an environment's apply enters the shell

**Reason**: No run enters a devenv shell.

**Migration**: Only an environment's apply installs a setup
(installation-setup, "Only an environment's apply runs with a setup").

### Requirement: The shell's entry sees none of the action's inputs

**Reason**: No devenv, Nix or `bash` runs to enter a shell.

**Migration**: The setup's programs see none of the action's inputs
(installation-setup, "No program of the setup sees the action's
inputs").

### Requirement: A shell that cannot be entered fails the step

**Reason**: No run enters a devenv shell.

**Migration**: A proto that cannot be installed, or pins that `proto
install` cannot install, fail the step (installation-setup, "A proto
install that fails fails the step").

### Requirement: The runner's devenv is used where it has one

**Reason**: The action runs no devenv
(`timbers-action-is-a-github-marketplace-action`, point 4).

**Migration**: A repository applied in CI names `setup = "proto"`, and
keeps its devenv shell for its hosts.

### Requirement: A GitHub-hosted runner gets devenv from the action's pins

**Reason**: Nix is installed on a GitHub-hosted runner only in a job
that builds Nix packages, and an apply builds none
(`nix-is-installed-on-a-github-hosted-runner-only-to-build-nix-packages`).

**Migration**: The action installs proto from the pins of
`action/setups.json` (installation-setup, "proto is installed from the
release the action pins").

### Requirement: Nix's tarball runs only once its digest matches the pin's

**Reason**: The action installs no Nix.

**Migration**: proto's asset runs only once its digest matches the pin's
(installation-setup).

### Requirement: devenv is built only from the pinned revision

**Reason**: The action builds no devenv.

**Migration**: None: the action installs proto alone, from its pinned
release.

### Requirement: A self-hosted runner with no devenv is refused

**Reason**: The action needs no devenv on any runner. It installs the
installation's setup the same way on every runner, in the run's own
folder.

**Migration**: A self-hosted runner needs no `devenv` on its `PATH`.

### Requirement: The shell puts nothing on the job's PATH

**Reason**: No devenv is built and no Nix is installed.

**Migration**: The setup puts nothing on the job's PATH
(installation-setup).

### Requirement: The shell's pins name Nix and devenv with their digests

**Reason**: `action/shell.json` goes with the devenv shell.

**Migration**: `action/setups.json` names proto's release with its
digests (installation-setup, "The setups' pins name proto's release
with its digests").
