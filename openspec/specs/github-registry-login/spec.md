# github-registry-login Specification

## Purpose
How a run of the root action signs in to GitHub's registry with the job's
own token, beside the registry that its sign-in to the cloud names, so
that a job still reads each version that was published there before the
account took another registry.

## Requirements

### Requirement: Each run signs in to GitHub's registry with the job's own token

Each run that runs timber SHALL give timber a login to `ghcr.io` beside
the registry that the sign-in names, where that registry is on another
host. The login SHALL be the run's actor with the input `github-token`,
the job's own token
(`an-outside-registry-is-reached-with-the-callers-own-credential`). It
SHALL be the same on a dispatch, a push and a deleted branch. The log
SHALL hold one line that names `ghcr.io` and says so.

#### Scenario: An account on the cloud's own registry

- **WHEN** a push's sign-in names `registry.timber.dev/acme` and `shop` with `hosted` true
- **THEN** timber finds a login to `ghcr.io` as the run's actor with the job's own token, and none to `registry.timber.dev`, and the log names `ghcr.io`

#### Scenario: An account on another outside registry

- **WHEN** the sign-in names `registry.example.com/acme` and `shop` with `hosted` false, and the step gives `registry-username` and `registry-password`
- **THEN** timber finds a login to `registry.example.com` with those two, and one to `ghcr.io` with the job's own token

#### Scenario: Each event

- **WHEN** an account on the cloud's own registry has a dispatched apply, a dispatched follow, a push and a deleted branch
- **THEN** each of the four runs finds the same login to `ghcr.io`

### Requirement: An account on GitHub's registry has one login

Where the sign-in names a registry on `ghcr.io`, the run SHALL have one
login there, `registry-username` with `registry-password`. The action
SHALL print no line about a second registry, and SHALL add nothing to a
failure.

#### Scenario: Both registries are the same one

- **WHEN** the sign-in names `ghcr.io/acme-inc` and `shop`, and the step gives a `registry-password` of its own
- **THEN** the one login to `ghcr.io` holds that password, and the log names no second registry

### Requirement: An older version is read where it was published

A command of timber that reads a version whose record names a registry on
`ghcr.io` SHALL find the job's login there, whichever registry the account
now has (`a-published-version-stays-where-it-was-published`). The run's
bindings SHALL still name the sign-in's registry alone, so no version is
published to `ghcr.io` from such a job.

#### Scenario: A move of a channel

- **WHEN** the account has moved from `ghcr.io/acme-inc` to the cloud's own registry, `beta` was at `0.1.0`, published to `ghcr.io`, and a push publishes `0.2.0` to `registry.timber.dev`
- **THEN** the follow that moves `beta` to `0.2.0` reads the claims of `0.1.0` from `ghcr.io` with the job's own token, and the step succeeds

#### Scenario: An apply of an older version

- **WHEN** `stable` is still at `0.1.0`, published to `ghcr.io`, and an environment that follows `stable` is applied
- **THEN** `timber verify` and `timber apply` read `0.1.0` from `ghcr.io`, and the apply runs at the revision of `0.1.0`

### Requirement: A failure on GitHub's registry says what the job's token reads

Where the sign-in names a registry on another host, and a failure of the
step names `ghcr.io/`, the action SHALL add one line after timber's words.
It SHALL say that the run read `ghcr.io` with the job's own token, which
reads the packages that the run's repository publishes. It SHALL say to
grant the job `packages: write`, and to give the repository a role under
"Manage Actions access" in the settings of any other package.

#### Scenario: A package of another repository

- **WHEN** a follow in the job of `acme/web` exits 1, refused by the store `OCI registry ghcr.io/acme-inc/shop/acme/web` with `denied`
- **THEN** the step fails with timber's words as printed, and then one line that names `ghcr.io`, `acme/web`, `packages: write` and `Manage Actions access`

#### Scenario: A failure of another store

- **WHEN** a publish is refused by the store `OCI registry registry.timber.dev/acme/shop/acme/web`
- **THEN** the step fails with timber's words alone

#### Scenario: Two failures

- **WHEN** a push's two follows both fail, and the second alone names `ghcr.io/`
- **THEN** the line stands after the second one's words, and the first one's words stand alone
