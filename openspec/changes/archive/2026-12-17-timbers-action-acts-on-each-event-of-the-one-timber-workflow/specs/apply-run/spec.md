# Spec Delta

## MODIFIED Requirements

### Requirement: The action applies the dispatched environment once

For a dispatch that names an environment, the action SHALL run
`timber apply <environment> --drive <drive> --json` once, with
`--component <component>` where the dispatch names one, and
`--channel <channel>` where it names one. Before it, the action SHALL
run `timber status` and `timber verify` alone, which move no channel and
sign nothing, and SHALL run no other timber command.

#### Scenario: An environment of one component

- **WHEN** the dispatch names `drive` `d1`, `component` `web` and `environment` `production`
- **THEN** timber is run once as `timber apply production --component web --drive d1 --json`, after `timber status` and at most one `timber verify`, and no other timber command is run

#### Scenario: A bolt's preview

- **WHEN** the dispatch names `drive` `d1`, `component` `site`, `environment` `preview` and `channel` `alpha/flume-reads-its-store`
- **THEN** timber is run once as `timber apply preview --component site --channel alpha/flume-reads-its-store --drive d1 --json`, after `timber status` and at most one `timber verify`

### Requirement: An apply runs at the revision of the version it applies

For a dispatch that names an environment, the action SHALL run
`timber status --drive <drive> --json`, with `--component` where the
dispatch names one, and read the version that the one installation of
the environment's name, of the dispatched channel where the dispatch
names one, should run. It SHALL then run `timber verify <version>
--component <component> --json` for that installation's component,
check out the revision that verify names, detached, and run the apply
there.

#### Scenario: Staging behind the default branch

- **WHEN** the run's commit is `c1`, status says the installation `staging` of `control-plane` should run `1.2.0`, and verify of `1.2.0` names the revision `r2`
- **THEN** timber runs `status --component control-plane --drive d1 --json`, then `verify 1.2.0 --component control-plane --json`, then `apply staging --component control-plane --drive d1 --json` in the checkout, whose head is then `r2` with no change to a tracked file

#### Scenario: The installation's component found by status

- **WHEN** the dispatch names no component, and status names one installation `staging`, of the component `control-plane`
- **THEN** verify is run with `--component control-plane`, and the apply with no `--component`, as the dispatch named none

#### Scenario: One bolt's channel of a pattern

- **WHEN** the dispatch names `environment` `preview`, `component` `site` and `channel` `alpha/b`, and status names the installation `preview` of `site` twice, for the channel `alpha/a` at `0.31.0-bolt.a.1` and for `alpha/b` at `0.31.0-bolt.b.4`
- **THEN** verify is run as `verify 0.31.0-bolt.b.4 --component site --json`, and the apply runs at the revision it names

### Requirement: A read that names no revision leaves the run's commit

Where status does not answer ok, names no installation of the
environment's name, of the dispatched channel where the dispatch names
one, or more than one, or names no version that it should run, or where
verify does not answer ok or names no revision, the action SHALL print
why and run the apply in the checkout at the run's commit. The reads
SHALL set no output and fail nothing of their own.

#### Scenario: An empty channel

- **WHEN** status answers that the installation `staging` should run nothing, as its channel is empty
- **THEN** no verify runs, the log says that `staging` should run no version, timber's apply runs at the run's commit, and the step's outputs are the apply's

#### Scenario: A status that printed no answer

- **WHEN** `timber status` exits 3 and prints no JSON
- **THEN** the log names status's exit and its standard error, timber's apply runs at the run's commit, and the step's outputs are the apply's

#### Scenario: A verify that is refused

- **WHEN** status says `staging` should run `1.2.0`, and verify of `1.2.0` answers refused
- **THEN** the log carries verify's words, and timber's apply runs at the run's commit

#### Scenario: A channel that status names for no installation

- **WHEN** the dispatch names `environment` `preview` and `channel` `alpha/b`, and status names the installation `preview` for the channel `alpha/a` alone
- **THEN** no verify runs, the log names `preview` and `alpha/b`, and timber's apply runs at the run's commit with `--channel alpha/b`
