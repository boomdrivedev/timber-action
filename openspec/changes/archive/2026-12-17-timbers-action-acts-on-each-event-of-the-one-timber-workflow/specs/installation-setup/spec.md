# Spec Delta

## MODIFIED Requirements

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
