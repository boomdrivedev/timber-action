# Proposal

## Why

`timbers-action-is-a-github-marketplace-action@07cf4261eb5d` makes
`boomdrivedev/timber-action` a GitHub Marketplace action. Each release
is a published GitHub release of its version tag, listed in the
Marketplace, and `v1` moves to the newest release of major version 1.
The action already has its `action.yml` at the root, its name, its
one-line description, its branding and the README's whole job
(`marketplace-action`). It is not listed yet, and its release cannot be
listed as it is made.

GitHub lists a release in the Marketplace only when a person with
two-factor authentication publishes it from the release's page, with
"Publish this Action to the GitHub Marketplace" chosen. Its REST API
has no parameter for this, and a release that a workflow publishes is
never listed. The release workflow publishes each GitHub release
itself, and moves `v<major>` at the same time. So no release it makes
could be listed, and `v1` would name a release that the Marketplace
does not offer.

## What Changes

- The release workflow pushes the release's tag and makes its GitHub
  release as a draft. It no longer publishes the release or moves the
  major tag.
- A maintainer publishes each release's draft from the release's page,
  with "Publish this Action to the GitHub Marketplace" chosen. That
  publish lists the release.
- A new workflow runs when a release is published. It moves `v<major>`
  to the published release's commit where that release is the newest
  published release of its major. A release published later than a
  newer one of its major moves no tag.
- The README's release section says how a release is made, published,
  listed and rolled back. It also says what the first listing waits on.
- A decision is proposed to Boom: each release is listed by a
  maintainer's publish of its draft, and `v<major>` moves on that
  publish. The listing's primary category is Deployment.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `action-release`: a release makes a draft GitHub release, and its
  major tag moves only when the release is published, to the newest
  published release of its major.
- `marketplace-action`: each release is listed by a maintainer's publish
  of its draft, and the first listing waits on the owner of
  `boomdrivedev`.

## Impact

- Changed: `.github/workflows/release.yml` and
  `action/scripts/release.ts`.
- New: `.github/workflows/major-tag.yml`, `action/scripts/major.ts`, and
  the rule for the major tag in `action/scripts/version.ts`, with its
  cases in `action/scripts/version.test.ts`.
- The README's release section.
- Maintainers: each release now waits on a maintainer's publish from
  its page before callers of `@v<major>` get it.
- No caller of the action changes. `action.yml`'s inputs and outputs and
  the README's job stay as they are.

## Out of scope

Each of these waits on something outside this change:

- **The first listing.** It waits on the owner of `boomdrivedev`, who
  accepts GitHub's Marketplace Developer Agreement and publishes the
  first release's draft with the Marketplace chosen
  (`timbers-action-is-a-github-marketplace-action`, outcome 5). That
  release is made after this change lands, so the workflow that moves
  the major tag is in its commit.
- **The listing's name and branding in Boom.**
  `timber-action-is-listed-as-timber-apply-in-layers-and-orange` is
  proposed and not yet accepted. The person accepts it before the first
  listing, since the name and the branding are public for good once
  listed.
- **Reaching the drive's timber store, and a release that names a later
  timber.** These wait on the timber release that carries the store's
  trade by the job's identity, and on the design's ruling on a timber
  v2, as `timber-runs-an-environments-apply-as-a-github-action` left
  them. A release names timber `0.18.0` alone until then.
- **A check that no other action metadata file is in the tree.** The
  spec already states it. A unit test of it would read the whole tree,
  and the test task's key would change with every file. A later change
  of this repository can add it as a task of its own.
