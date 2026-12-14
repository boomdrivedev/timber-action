## MODIFIED Requirements

### Requirement: A release is a tag and its major tag

A release SHALL push the tag `v<version>`, naming its release commit.
When the release's GitHub release is published, `v<major>` SHALL move
to that commit where the release is the newest published release of its
major, and SHALL stay where it is otherwise. Every other tag SHALL stay
where it is.

#### Scenario: A minor release made

- **WHEN** release `1.3.0` is made while `v1` names `1.2.3`
- **THEN** `v1.3.0` names the release commit, and `v1` still names `1.2.3`'s commit

#### Scenario: A minor release

- **WHEN** release `1.3.0` is made, and its GitHub release is published, while `v1` names `1.2.3` and `v2` does not exist
- **THEN** `v1.3.0` and `v1` name the release commit, `v1.2.3` still names its own, and no `v2` is made

#### Scenario: An older release published after a newer one

- **WHEN** the GitHub release `v1.2.4` is published while `v1.3.0`'s is already published and `v1` names it
- **THEN** `v1` still names `v1.3.0`'s commit, and the run says that `v1.3.0` is the newest published release of `v1`

#### Scenario: A release published under another tag

- **WHEN** a GitHub release is published for the tag `beta`
- **THEN** the run fails naming `beta`, and no tag moves

### Requirement: A release has a GitHub release

Each release SHALL make a GitHub release for its tag, as a draft, whose
notes name the timber release that it installs. The release SHALL
publish no GitHub release: a maintainer publishes the draft
(`marketplace-action`).

#### Scenario: Release notes

- **WHEN** release `1.3.0` names timber `0.14.0`
- **THEN** the GitHub release `v1.3.0` exists as a draft, and its notes name timber `0.14.0`
