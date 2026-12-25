# apply-run Specification

## Purpose
Runs timber's apply of the dispatched environment in a job whose one step is the action: the checkout, timber's bindings and the registry's login that the run needs, and the step's outputs and failure from timber's answer.

## Requirements

### Requirement: The action makes its own checkout

The action SHALL clone the run's repository into the run's own folder,
with the remote `origin`, every branch, every tag and sluice's records
under `refs/sluice/`, and SHALL check out the run's commit. The job runs
no step but the action's (`timber-runs-in-a-ci-job-by-its-own-action`),
so the action takes nothing from an earlier checkout. Every timber
command but an environment's apply SHALL run at the run's commit; an
environment's apply SHALL run on its version's own files.

#### Scenario: A repository that sluice lands

- **WHEN** the run's repository holds `refs/sluice/` records, and the run's commit is `c1`
- **THEN** timber's reads before an apply, a follow or a publish run in a checkout at `c1` whose `origin` is the run's repository, holding those records, every branch and every tag

### Requirement: The checkout fetches with the action's token

The checkout's fetches SHALL be authorized with the action's `token`,
which defaults to the job's own token, and the action SHALL remove the
checkout, with the token kept in it, when it ends.

#### Scenario: A private repository

- **WHEN** the run's repository is private and `token` is the job's token with `contents: read`
- **THEN** the clone succeeds, and no checkout of the run remains once the action ends

### Requirement: The action writes timber's bindings for the run

The action SHALL write timber's bindings file in a configuration folder
of the run's own. It SHALL hold `[store] registry` as the run's sign-in
names it, `<name>/<path>`, `[signing]` with `signer` and
`workflow = "github-actions"`, and `[credentials]` where any credential
is given. It SHALL hold no `[landing]`, so timber takes the landing from
the checkout.

#### Scenario: One credential

- **WHEN** the sign-in names the registry `ghcr.io/acme/timber` and the path `shop`, `signer` is `main`, and `credentials` holds `onepassword=ops_ab`
- **THEN** the bindings name the registry `ghcr.io/acme/timber/shop`, the signer `main` with `workflow = "github-actions"`, and `onepassword` at its file's absolute path, and no `[landing]`

### Requirement: The action writes the registry's login for the run

The action SHALL write a Docker configuration in a folder of the run's
own, readable and writable by the runner's user alone. Its `auths` SHALL
hold the host of the sign-in's registry, with `registry-username` and
`registry-password`, but not where the answer marks the registry
`hosted`, the cloud's own, where timber signs in with the job's identity.
It SHALL hold `ghcr.io` too, with the job's own token, where the
sign-in's registry is on another host. It SHALL hold no other host.

#### Scenario: GitHub's registry with the job's token

- **WHEN** the sign-in names `ghcr.io/acme/timber` and `shop`, and the username and password are left to their defaults
- **THEN** the run's Docker configuration logs in to `ghcr.io` as the run's actor with the job's token, and names no other registry

#### Scenario: The cloud's own registry

- **WHEN** the sign-in names `registry.timber.dev/acme` and `shop` with `hosted` true
- **THEN** the run's Docker configuration names `ghcr.io` alone, with the job's own token, and the bindings name `registry.timber.dev/acme/shop`

#### Scenario: Another outside registry

- **WHEN** the sign-in names `registry.example.com/acme` and `shop` with `hosted` false
- **THEN** the run's Docker configuration names `registry.example.com` and `ghcr.io`, and no other registry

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

### Requirement: The step's outputs are timber's answer

The action SHALL print timber's answer to the run's log. It SHALL set
the output `answer` to the answer's kind, `ok`, `refused`, `unreadable`
or `absent`, and the output `result` to timber's JSON answer as printed.

#### Scenario: An environment brought to its channel's head

- **WHEN** timber's apply answers `ok`
- **THEN** the step succeeds, `answer` is `ok`, and `result` is timber's JSON answer

### Requirement: The step fails on any answer but ok

Where timber answers `refused`, `unreadable` or `absent`, the action
SHALL fail the step, carrying timber's words verbatim. Where timber's
output is not its answer form, the action SHALL fail naming timber's
exit code and its standard error.

#### Scenario: An empty channel

- **WHEN** timber's apply answers absent, naming the channel `stable` of `web`
- **THEN** the step fails carrying timber's words, and `answer` is `absent`

#### Scenario: A timber that crashed

- **WHEN** timber exits 101 and prints no JSON
- **THEN** the step fails naming 101 and timber's standard error

### Requirement: An apply runs on its version's own files

An environment's apply SHALL run in the checkout at the revision of the
version it applies, the head of the channel that its installation
follows, which `timber apply` reads, with no change to a tracked file,
and not at the run's commit, the ref the job was dispatched on
(`every-live-stage-is-applied-the-same-way`). An adapter that applies a
version only at its revision, as timber's `alchemy` does, takes it.

#### Scenario: Production behind main's head

- **WHEN** the dispatch runs on main's head `h`, and `stable`, which the installation `production` of `control-plane` follows, names `1.2.0`, landed at `r1` before `h`
- **THEN** timber's apply runs in a checkout at `r1`, holding `r1`'s files and no change to a tracked file, and an adapter that applies only at the version's revision takes it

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

### Requirement: A revision that cannot be checked out fails the step

Where git cannot check out the revision that verify names, the action
SHALL fail the step naming the revision, git's exit code and its
standard error. It SHALL run no apply and set no output.

#### Scenario: A revision not in the clone

- **WHEN** verify names the revision `r9`, and git's checkout of `r9` exits 128
- **THEN** the step fails naming `r9`, 128 and git's standard error, and no timber apply runs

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

### Requirement: Every timber command runs for the run's drive

Each timber command of the run SHALL run with `TIMBER_DRIVE` naming the
run's drive, over any value that the runner's variables give. So
`timber verify`, which takes no `--drive`, reads the version in the store
that the drive's record of it names, as the apply does
(`a-published-version-stays-where-it-was-published`).

#### Scenario: A release job's verify

- **WHEN** the dispatch names `drive` `d1`, the sign-in names `ghcr.io/acme/timber/shop`, and the publish of `1.1.0` recorded the store `registry ghcr.io/acme/timber/shop`
- **THEN** `timber verify 1.1.0 --component web --json` runs with `TIMBER_DRIVE` `d1`, answers the version's revision, and the apply runs at that revision

#### Scenario: A push's publish and follows

- **WHEN** a push names `drive` `d1`, and the runner's variables set `TIMBER_DRIVE` to `d2`
- **THEN** the publish and each follow run with `TIMBER_DRIVE` `d1`
