## MODIFIED Requirements

### Requirement: A release is a tag and its major tag

timber's publish SHALL push the tag `v<version>`, naming the commit that
main landed (`a-versions-tag-names-the-commit-that-main-landed`).
`v<major>` SHALL name the version of that major that `beta` holds: the
apply of the `github_release` installation on `beta` SHALL set it to the
version's commit, a move of `beta` back SHALL move it back, and a
version of another major SHALL leave it where it is (the person's card `req_c55cb4cfed7a4c6181e8`, GitHub releases from beta,
which departs from the accepted
`a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft`,
whose installation follows `stable`).
No other tag SHALL move. Main SHALL reach `v1.0.0`.

#### Scenario: A minor release made

- **WHEN** timber's publish names `1.3.0` for a landing while `beta` holds `1.2.3` and `v1` names its commit
- **THEN** `v1.3.0` names the landed commit, and `v1` still names `1.2.3`'s commit until the installation's apply for `1.3.0`

#### Scenario: A minor release

- **WHEN** `beta` moves to `1.3.0` while `v1` names `1.2.3` and `v2` does not exist
- **THEN** the apply sets `v1` to `v1.3.0`'s commit, `v1.2.3` still names its own, and no `v2` is made

#### Scenario: beta moves back

- **WHEN** `beta` moves back from `1.3.0` to `1.2.4`
- **THEN** the apply sets `v1` to `v1.2.4`'s commit, and `v1.3.0` still names its own

#### Scenario: stable moves back

- **WHEN** `stable` moves back from `1.3.0` to `1.2.4` while `beta` holds `1.3.0` and `v1` names its commit
- **THEN** `v1` still names `v1.3.0`'s commit, since no installation that moves it follows `stable`

#### Scenario: An older release published after a newer one

- **WHEN** a maintainer publishes the draft `v1.2.4` while `beta` holds `1.3.0` and `v1` names its commit
- **THEN** no tag moves, and `v1` still names `v1.3.0`'s commit

#### Scenario: A release published under another tag

- **WHEN** a GitHub release is published for the tag `beta`
- **THEN** no tag moves

#### Scenario: The first publish

- **WHEN** timber's first publish of the action runs
- **THEN** it counts from `v1.0.0`, which main reaches, and `v1.0.0` still names its release commit

### Requirement: A release has a GitHub release

timber's `github_release` installation on `beta` SHALL make the GitHub
release of each version that `beta` takes as a draft, with the version's
notes and no asset, in the apply that sets `v<major>`. It SHALL make
none for a version that `beta` has not taken, so none for a prerelease,
which beta does not take. No workflow SHALL publish a release, and no
job SHALL make one by a step of its own: a maintainer's publish of the
draft only lists it in the Marketplace (`marketplace-action`, and
the person's card `req_c55cb4cfed7a4c6181e8`).

#### Scenario: Release notes

- **WHEN** `beta` moves to `1.3.0`, and GitHub holds `v1.3.0` and no release of it
- **THEN** the GitHub release `v1.3.0` exists as a draft, titled `v1.3.0`, its text the version's notes

#### Scenario: A prerelease

- **WHEN** main's publish names a prerelease of `1.3.1`, and beta does not take it
- **THEN** no GitHub release is made for its tag

#### Scenario: A follow that failed

- **WHEN** main's publish names `1.3.0`, and the follow of it fails
- **THEN** no GitHub release of `v1.3.0` is made until `beta` takes `1.3.0`

#### Scenario: The job run again

- **WHEN** the installation's apply runs again for `1.3.0`, whose draft exists
- **THEN** it makes no second release, and the draft stays a draft

#### Scenario: A release a maintainer published

- **WHEN** a maintainer has published `v1.3.0`'s draft, and the installation's apply runs again for `1.3.0`
- **THEN** the release stays published

### Requirement: timber-action is one component of timber's policy

`.config/timber.toml` SHALL declare one component, `timber-action`, with
the tag prefix `v` and no outputs. Its paths SHALL be `action.yml`,
`*/action.yml` and `action/**`. Its signer `main` SHALL be the workflow
identity of `.github/workflows/timber.yml` on `main`, which claims
provenance and promotions. The policy SHALL install `github_release` on
`beta`, applied by `github-actions`, with no asset, `draft = true` and
the credential `timber-action-releases` (the person's card
`req_c55cb4cfed7a4c6181e8`, GitHub releases from beta).

#### Scenario: A landing of the README alone

- **WHEN** a landing changes `README.md` alone
- **THEN** timber's publish names no version of `timber-action`, and pushes no tag

#### Scenario: A landing that changes the action

- **WHEN** a landing changes `action/src/run.ts`
- **THEN** timber's publish names a version of `timber-action`, under the prefix `v`

#### Scenario: The draft's installation

- **WHEN** `.config/timber.toml` is read
- **THEN** it installs `github` of `timber-action` on `beta` with `runs = { ci = "github-actions" }` and the target `github_release` naming `credential = "timber-action-releases"`, `assets = []` and `draft = true`
