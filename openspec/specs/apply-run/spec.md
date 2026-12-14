# apply-run Specification

## Purpose
Runs timber's apply of the dispatched environment in a job whose one step is the action: the checkout, timber's bindings and the registry's login that the run needs, and the step's outputs and failure from timber's answer.

## Requirements

### Requirement: The action makes its own checkout

The action SHALL clone the run's repository into the run's own folder,
with the remote `origin`, every branch, every tag and sluice's records
under `refs/sluice/`, and SHALL check out the run's commit. The job runs
no step but the action's (`timber-runs-in-a-ci-job-by-its-own-action`),
so the action takes nothing from an earlier checkout.

#### Scenario: A repository that sluice lands

- **WHEN** the run's repository holds `refs/sluice/` records, and the run's commit is `c1`
- **THEN** timber runs in a checkout at `c1` whose `origin` is the run's repository, holding those records, every branch and every tag

### Requirement: The checkout fetches with the action's token

The checkout's fetches SHALL be authorized with the action's `token`,
which defaults to the job's own token, and the action SHALL remove the
checkout, with the token kept in it, when it ends.

#### Scenario: A private repository

- **WHEN** the run's repository is private and `token` is the job's token with `contents: read`
- **THEN** the clone succeeds, and no checkout of the run remains once the action ends

### Requirement: The action writes timber's bindings for the run

The action SHALL write timber's bindings file in a configuration folder
of the run's own. It SHALL hold `[store] registry` from `registry`,
`[signing]` with `signer` and `workflow = "github-actions"`, and
`[credentials]` where any credential is given. It SHALL hold no
`[landing]`, so timber takes the landing from the checkout.

#### Scenario: One credential

- **WHEN** `registry` is `ghcr.io/acme/timber`, `signer` is `main`, and `credentials` holds `onepassword=ops_ab`
- **THEN** the bindings name the registry `ghcr.io/acme/timber`, the signer `main` with `workflow = "github-actions"`, and `onepassword` at its file's absolute path, and no `[landing]`

### Requirement: The action writes the registry's login for the run

The action SHALL write a Docker configuration in a folder of the run's
own, whose `auths` holds the registry's host alone with
`registry-username` and `registry-password`. The file SHALL be readable
and writable by the runner's user alone.

#### Scenario: GitHub's registry with the job's token

- **WHEN** `registry` is `ghcr.io/acme/timber`, and the username and password are left to their defaults
- **THEN** the run's Docker configuration logs in to `ghcr.io` as the run's actor with the job's token, and names no other registry

### Requirement: timber reads and writes the run's folders alone

Each timber command of the run SHALL run in the checkout, with
`XDG_CONFIG_HOME`, `XDG_STATE_HOME`, `XDG_DATA_HOME` and `DOCKER_CONFIG`
naming folders of the run's own. No timber or Docker file of the
runner's home is read or written.

#### Scenario: A self-hosted runner with its own bindings

- **WHEN** the runner's home holds `~/.config/timber/config.toml` and `~/.docker/config.json`
- **THEN** timber reads neither, and both are as they were after the run

### Requirement: The action applies the dispatched environment once

For a dispatch that names an environment, the action SHALL run
`timber apply <environment> --drive <drive> --json` once, with
`--component <component>` where the dispatch names one, and SHALL run
no other timber command that writes.

#### Scenario: An environment of one component

- **WHEN** the dispatch names `drive` `d1`, `component` `web` and `environment` `production`
- **THEN** timber is run once as `timber apply production --component web --drive d1 --json`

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
