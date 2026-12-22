# cloud-sign-in Specification

## Purpose
How a run of the root action signs in to the cloud with the job's GitHub
identity token, and learns from the answer the one registry and drive
path that all of its timber commands use.

## Requirements

### Requirement: A run signs in to the cloud for its drive

Each run that runs timber SHALL first sign in to the cloud once: it asks
the job's identity token with the cloud's origin as its audience, and
sends it as the bearer of `POST <origin>/ci/v2/sync-token` with the body
`{"store":"timber_<drive>"}`. The drive is the dispatch's, or the input
`drive` on a push and a deleted branch. It SHALL sign in after every
check of its inputs, and before it downloads or runs anything.

#### Scenario: A push

- **WHEN** the run's event is a push of `refs/heads/main`, `drive` is `d1`, and the job sets no `TIMBER_CLOUD`
- **THEN** the job's token is asked with the audience `https://app.timber.dev`, one `POST https://app.timber.dev/ci/v2/sync-token` names the store `timber_d1`, and then timber is downloaded

#### Scenario: A dispatch

- **WHEN** a dispatch names `drive` `d1` and `environment` `production`, and the action's input `drive` is empty
- **THEN** the sign-in names the store `timber_d1`

#### Scenario: A deleted tag

- **WHEN** the run's event is a `delete` of the tag `v0.2.0`
- **THEN** no identity token is asked, and nothing is sent to the cloud

### Requirement: The cloud's address is TIMBER_CLOUD, else timber's cloud

The cloud's origin SHALL be that of the job's variable `TIMBER_CLOUD`,
else `https://app.timber.dev`, as timber reads it. An address that is not
an `https` origin, or an `http` origin on a loopback host, SHALL be
refused naming `TIMBER_CLOUD` and the address, before anything is sent.

#### Scenario: The cloud's test copy

- **WHEN** the job's `env` sets `TIMBER_CLOUD` to `https://timber.codecorral.dev`
- **THEN** the token's audience is `https://timber.codecorral.dev`, and the sign-in goes there

#### Scenario: An address over plain http

- **WHEN** `TIMBER_CLOUD` is `http://cloud.example`
- **THEN** the step fails naming `TIMBER_CLOUD` and `http://cloud.example`, and nothing is sent, downloaded, written or run

### Requirement: The sign-in's answer names the run's registry

A 200 answer's `registry` SHALL be an object of the registry's `name`,
the drive's `path` in it and `hosted`. The run's one registry SHALL be
`<name>/<path>`. The log SHALL name it. No input, no variable and no
workflow SHALL name another
(`timber-binds-the-registry-of-the-checkouts-drive`).

#### Scenario: An outside registry

- **WHEN** the answer's `registry` is `{"name": "ghcr.io/acme-inc", "path": "shop", "hosted": false}`
- **THEN** the run's registry is `ghcr.io/acme-inc/shop`, and the log names it

#### Scenario: A variable that names another registry

- **WHEN** the job's `env` sets `TIMBER_REGISTRY` to `ghcr.io/other/timber`, and the answer names `ghcr.io/acme-inc` and `shop`
- **THEN** the run's registry is `ghcr.io/acme-inc/shop`

### Requirement: An account that names no registry is refused

Where a 200 answer's `registry` is `null`, the action SHALL fail the step
in its own words. They SHALL name the drive, say that its account names
no registry, and say that an owner names one in the account's settings at
the cloud's address. Nothing SHALL be downloaded, written or run.

#### Scenario: A free account with no registry

- **WHEN** a push names `drive` `d1`, and the cloud answers 200 with `"registry": null`
- **THEN** the step fails naming `d1`, the account's missing registry and `https://app.timber.dev`, no output is set, and nothing is downloaded, written or run

### Requirement: An answer of no form is refused

Where a 200 answer is not JSON, holds no `registry`, or holds one that is
neither `null` nor an object of a `name`, a `path` and `hosted` that make
a registry's host followed by a root's path, the action SHALL fail naming
the cloud's origin and the `registry` it gave. Its words SHALL hold no
part of the answer's token.

#### Scenario: An answer with no registry

- **WHEN** the cloud answers 200 with a token and no `registry`
- **THEN** the step fails naming `https://app.timber.dev` and that it named no registry, and its words hold no token

#### Scenario: A name with a scheme

- **WHEN** the answer's `registry` is `{"name": "https://ghcr.io/acme", "path": "shop", "hosted": false}`
- **THEN** the step fails naming that value, and nothing is downloaded, written or run

### Requirement: The cloud's refusal is carried in its words

Where the cloud answers another status whose body is
`{"refused", "words"}`, the action SHALL fail naming the status, the
check and the words verbatim. Any other answer SHALL fail naming the
cloud's origin and the status. An identity token that GitHub does not
give SHALL fail naming the token's address and its answer.

#### Scenario: A repository the drive does not hold

- **WHEN** the cloud answers 404 with `{"refused": "store", "words": "No drive of yours holds this repository."}`
- **THEN** the step fails naming `404`, `store` and `No drive of yours holds this repository.`, and nothing is downloaded, written or run

#### Scenario: No identity token given

- **WHEN** the job's token address answers 500
- **THEN** the step fails naming the token's address and 500, and nothing is sent to the cloud

### Requirement: A busy cloud is asked again

Where the cloud answers 429, 502, 503 or 504, or is not reached, the
action SHALL ask again, each time with a new identity token, for three
tries in all. The third failure SHALL fail the step naming the cloud's
origin, the last answer and the three tries.

#### Scenario: Busy once

- **WHEN** the cloud answers 503 and then 200 with a registry
- **THEN** two identity tokens were asked, and the run goes on

#### Scenario: Busy three times

- **WHEN** the cloud answers 503 three times
- **THEN** the step fails naming `https://app.timber.dev`, 503 and three tries, and nothing is downloaded, written or run

### Requirement: The sign-in's tokens stay in memory

The action SHALL ask the runner to mask the identity token and the
answer's token as soon as it holds each. It SHALL write neither to a
file, hand neither to a program, and print neither.

#### Scenario: A push that publishes

- **WHEN** a push signs in and publishes
- **THEN** no file written and no program's arguments or variables hold either token, and the log holds each in its mask's line alone

### Requirement: The sign-in is proven on staging, by hand

`action:sign-in-registry`, a check run by hand, SHALL push the README's
workflow, at the action's commit under test and with `TIMBER_CLOUD`
naming the cloud's test copy, to a repository registered with a staging
drive. It SHALL pass only where that push's job succeeds and its publish
names the store `registry <name>/<path>` that the sign-in names. No gate
task SHALL run it (`no-gate-check-needs-a-persons-sign-in`).

#### Scenario: A push on staging

- **WHEN** the check runs, told that the drive's registry is `ghcr.io/acme-inc/shop`
- **THEN** the pushed workflow holds no `registry` line, the job's publish answers a version in the store `registry ghcr.io/acme-inc/shop`, and the files that the check added are removed by a commit

#### Scenario: A sign-in that names another registry

- **WHEN** the job's publish names the store `registry ghcr.io/other/shop`
- **THEN** the check fails naming both registries and the run's address

#### Scenario: A setting missing

- **WHEN** the check runs with no repository, no registry or no token named
- **THEN** it fails naming each setting that is missing, and nothing reaches GitHub
