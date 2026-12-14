## ADDED Requirements

### Requirement: A release is listed by its maintainer's publish

A release SHALL be listed in GitHub's Marketplace when a maintainer with
two-factor authentication publishes its draft from the release's page
with "Publish this Action to the GitHub Marketplace" chosen. GitHub
offers no API that lists a release, and lists none that a workflow
publishes, so no workflow of the repository publishes a release
(`timbers-action-is-a-github-marketplace-action`).

#### Scenario: A release published with the Marketplace chosen

- **WHEN** a maintainer publishes the draft `v1.3.0` with "Publish this Action to the GitHub Marketplace" chosen
- **THEN** the Marketplace's listing of `Timber Apply` offers `v1.3.0`, and `v1` names its commit

#### Scenario: A release published without the Marketplace

- **WHEN** a maintainer publishes the draft `v1.3.0` with the Marketplace left unchosen
- **THEN** the listing does not offer `v1.3.0` until a maintainer edits the release and chooses the Marketplace, and `v1` names its commit

### Requirement: The first listing is the owner's act

The first listing SHALL wait on the owner of `boomdrivedev`, who accepts
GitHub's Marketplace Developer Agreement and then publishes the first
release's draft with the Marketplace chosen, under the primary category
Deployment (`timbers-action-is-a-github-marketplace-action`, outcome 5).

#### Scenario: Before the owner accepts the agreement

- **WHEN** a maintainer opens the draft `v1.0.0` before the owner of `boomdrivedev` has accepted the Marketplace Developer Agreement
- **THEN** the release's page offers "Publish this Action to the GitHub Marketplace" disabled, and the Marketplace lists no `Timber Apply`

#### Scenario: The first listing

- **WHEN** the owner, having accepted the agreement, publishes the draft `v1.0.0` with the Marketplace chosen and the primary category Deployment
- **THEN** the Marketplace lists `Timber Apply` under Deployment, with the icon `layers` in `orange`, offering `v1.0.0`
