# Spec Delta

## ADDED Requirements

### Requirement: timber reads and writes only the run's folders

Each timber command of the run SHALL run in the checkout, with
`XDG_CONFIG_HOME`, `XDG_STATE_HOME`, `XDG_DATA_HOME` and `DOCKER_CONFIG`
naming folders of the run's own. No timber or Docker file of the
runner's home is read or written. These four SHALL name the run's
folders over any value that the runner's variables give, with or
without the installation's setup.

#### Scenario: A self-hosted runner with its own bindings

- **WHEN** the runner's home holds `~/.config/timber/config.toml` and `~/.docker/config.json`
- **THEN** timber reads neither, and both are as they were after the run

#### Scenario: A runner that sets XDG_CONFIG_HOME

- **WHEN** the runner's variables set `XDG_CONFIG_HOME` to a folder of the runner's user, and the installation names proto
- **THEN** timber's apply sees `XDG_CONFIG_HOME` naming the run's own configuration folder, which holds the run's bindings

## REMOVED Requirements

### Requirement: timber reads and writes the run's folders alone

**Reason**: Its last clause and its scenario stood the run's folders
over a devenv shell's values, and the action enters no devenv shell.

**Migration**: "timber reads and writes only the run's folders" holds
the same folders over the runner's variables, with or without the
installation's setup.
