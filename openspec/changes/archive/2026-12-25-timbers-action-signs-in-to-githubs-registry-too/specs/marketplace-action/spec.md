# Spec Delta

## ADDED Requirements

### Requirement: The README says what the job's own token reads

The README SHALL say that each job signs in to `ghcr.io` with its own
token, and that the job keeps `packages: write` whichever registry the
account has: timber reads each version published there before, and writes
later claims beside it. It SHALL say that a package that another
repository published needs a role for this repository under "Manage
Actions access" in the package's settings, and that no workflow gives
`github-token`.

#### Scenario: An account that has moved

- **WHEN** a reader whose account has moved from `ghcr.io` to `registry.timber.dev` looks for whether the job still needs `packages: write`
- **THEN** the README says that it does, and why

#### Scenario: A version of another repository

- **WHEN** a reader looks for why a job was refused a package on `ghcr.io`
- **THEN** the README names the package's setting that lets the job read it
