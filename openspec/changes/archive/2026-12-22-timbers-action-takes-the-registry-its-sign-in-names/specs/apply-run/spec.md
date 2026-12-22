# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
own, whose `auths` holds the host of the sign-in's registry alone, with
`registry-username` and `registry-password`. Where the answer marks the
registry `hosted`, the cloud's own, `auths` SHALL hold no host, since
timber signs in there with the job's identity. The file SHALL be readable
and writable by the runner's user alone.

#### Scenario: GitHub's registry with the job's token

- **WHEN** the sign-in names `ghcr.io/acme/timber` and `shop`, and the username and password are left to their defaults
- **THEN** the run's Docker configuration logs in to `ghcr.io` as the run's actor with the job's token, and names no other registry

#### Scenario: The cloud's own registry

- **WHEN** the sign-in names `registry.timber.dev/acme` and `shop` with `hosted` true
- **THEN** the run's Docker configuration names no registry, and the bindings name `registry.timber.dev/acme/shop`
