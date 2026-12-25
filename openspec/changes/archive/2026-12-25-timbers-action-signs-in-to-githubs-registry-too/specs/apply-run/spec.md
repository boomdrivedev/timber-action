# Spec Delta

## MODIFIED Requirements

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
