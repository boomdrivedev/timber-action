# Spec Delta

## MODIFIED Requirements

### Requirement: The action makes its own checkout

The action SHALL clone the run's repository into the run's own folder,
with the remote `origin`, every branch, every tag and sluice's records
under `refs/sluice/`, and SHALL check out the run's commit. The job runs
no step but the action's (`timber-runs-in-a-ci-job-by-its-own-action`),
so the action takes nothing from an earlier checkout. Every timber
command but an environment's apply SHALL run at the run's commit.

#### Scenario: A repository that sluice lands

- **WHEN** the run's repository holds `refs/sluice/` records, and the run's commit is `c1`
- **THEN** timber's reads before an apply, a follow or a publish run in a checkout at `c1` whose `origin` is the run's repository, holding those records, every branch and every tag

### Requirement: timber reads and writes the run's folders alone

Each timber command of the run SHALL run in the checkout, with
`XDG_CONFIG_HOME`, `XDG_STATE_HOME`, `XDG_DATA_HOME` and `DOCKER_CONFIG`
naming folders of the run's own. No timber or Docker file of the
runner's home is read or written. Where timber's apply runs in the
repository's shell, these four SHALL name the run's folders over any
value that the shell sets.

#### Scenario: A self-hosted runner with its own bindings

- **WHEN** the runner's home holds `~/.config/timber/config.toml` and `~/.docker/config.json`
- **THEN** timber reads neither, and both are as they were after the run

#### Scenario: A shell that sets XDG_CONFIG_HOME

- **WHEN** the repository's devenv shell sets `XDG_CONFIG_HOME` to a folder of the checkout
- **THEN** timber's apply sees `XDG_CONFIG_HOME` naming the run's own configuration folder, which holds the run's bindings

### Requirement: The action applies the dispatched environment once

For a dispatch that names an environment, the action SHALL run
`timber apply <environment> --drive <drive> --json` once, with
`--component <component>` where the dispatch names one. Before it, the
action SHALL run `timber status` and `timber verify` alone, which move
no channel and sign nothing, and SHALL run no other timber command.

#### Scenario: An environment of one component

- **WHEN** the dispatch names `drive` `d1`, `component` `web` and `environment` `production`
- **THEN** timber is run once as `timber apply production --component web --drive d1 --json`, after `timber status` and at most one `timber verify`, and no other timber command is run

## ADDED Requirements

### Requirement: An apply runs at the revision of the version it applies

For a dispatch that names an environment, the action SHALL run
`timber status --drive <drive> --json`, with `--component` where the
dispatch names one, and read the version that the one installation of
the environment's name should run. It SHALL then run `timber verify
<version> --component <component> --json` for that installation's
component, check out the revision that verify names, detached, and run
the apply there.

#### Scenario: Staging behind the default branch

- **WHEN** the run's commit is `c1`, status says the installation `staging` of `control-plane` should run `1.2.0`, and verify of `1.2.0` names the revision `r2`
- **THEN** timber runs `status --component control-plane --drive d1 --json`, then `verify 1.2.0 --component control-plane --json`, then `apply staging --component control-plane --drive d1 --json` in the checkout, whose head is then `r2` with no change to a tracked file

#### Scenario: The installation's component found by status

- **WHEN** the dispatch names no component, and status names one installation `staging`, of the component `control-plane`
- **THEN** verify is run with `--component control-plane`, and the apply with no `--component`, as the dispatch named none

### Requirement: A read that names no revision leaves the run's commit

Where status does not answer ok, names no installation of the
environment's name or more than one, or names no version that it should
run, or where verify does not answer ok or names no revision, the
action SHALL print why and run the apply in the checkout at the run's
commit. The reads SHALL set no output and fail nothing of their own.

#### Scenario: An empty channel

- **WHEN** status answers that the installation `staging` should run nothing, as its channel is empty
- **THEN** no verify runs, the log says that `staging` should run no version, timber's apply runs at the run's commit, and the step's outputs are the apply's

#### Scenario: A status that printed no answer

- **WHEN** `timber status` exits 3 and prints no JSON
- **THEN** the log names status's exit and its standard error, timber's apply runs at the run's commit, and the step's outputs are the apply's

#### Scenario: A verify that is refused

- **WHEN** status says `staging` should run `1.2.0`, and verify of `1.2.0` answers refused
- **THEN** the log carries verify's words, and timber's apply runs at the run's commit

### Requirement: A revision that cannot be checked out fails the step

Where git cannot check out the revision that verify names, the action
SHALL fail the step naming the revision, git's exit code and its
standard error. It SHALL run no apply and set no output.

#### Scenario: A revision not in the clone

- **WHEN** verify names the revision `r9`, and git's checkout of `r9` exits 128
- **THEN** the step fails naming `r9`, 128 and git's standard error, and no timber apply runs
