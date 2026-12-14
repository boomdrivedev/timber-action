# Verify

The change holds: the checks pass, every task is done, the change is
valid, and the work meets each requirement and scenario of its specs as
far as the repository can.

## Checks

`sluice exec bolt/timber-applies-an-environment-in-a-github-job`, on
`3bc7116`, ran the checks the branch's changes affect since `e356859`:

| Task | Outcome |
|---|---|
| `root:lint-actions` | passed |
| `root:format` | passed, 61 files formatted, 0 changed |
| `action:lint` | passed, 41 files, no fixes |
| `action:typecheck` | passed |
| `action:install` | ran, a dependency of `action:typecheck` |

"passed: 4 tasks", recorded under their keys for `3bc7116`.

## OpenSpec

- `openspec instructions apply --change timbers-action-is-listed-on-github-marketplace --json`:
  `state` is `all_done`, and each of the 7 tasks (1.1, 1.2, 2.1, 2.2,
  2.3, 3.1, 3.2) is `done`.
- `openspec validate timbers-action-is-listed-on-github-marketplace --strict`:
  "Change 'timbers-action-is-listed-on-github-marketplace' is valid".

## Requirements and scenarios

### `action-release`: A release is a tag and its major tag

- `release.yml` pushes `v$VERSION` alone. It no longer moves `v<major>`
  and `release.ts` no longer writes `major`.
- `major-tag.yml` runs on `release: published`, with `contents: write`
  and `concurrency: major-tag`. It runs `action/scripts/major.ts "$TAG"`,
  and only where `move` is `true` force-moves `v<x>` to the tag.
- `majorMove` in `action/scripts/version.ts` filters the published tags to
  `v<x.y.z>` of the tag's major, and moves where the tag is the newest of
  them. `major.ts` lists published releases with
  `select(.draft | not)`, so a draft never counts.
- Scenario "A minor release made": `release.yml` pushes `v1.3.0` and
  makes a draft. No publish has happened, so `major-tag.yml` has not run
  and `v1` stays. Met.
- Scenario "A minor release": on the publish, the case "a newer minor
  published" answers `{major: v1, move: true}`. The workflow moves `v1`
  alone, so `v1.2.3` stays and no `v2` is made. Met.
- Scenario "An older release published after a newer one": the case
  answers `{major: v1, move: false, newest: v1.3.0}`, and `major.ts`
  prints "v1.3.0 is the newest published release of v1, which stays on
  it". The move step is skipped. Met.
- Scenario "A release published under another tag": `major.ts` calls
  `majorMove("beta", [])` before it runs `gh`, prints
  `::error::the published tag is not v<major>.<minor>.<patch>: "beta"`,
  and exits 1. The move step does not run. Met.
- The case "a newer release of another major published" answers
  `move: true` for `v1.3.0` beside `v2.0.0` and `nightly`. This holds
  design decision 2: another major does not hold the tag, and a tag of
  another form is passed over.

The snapshot in `action/scripts/version.test.ts.snapshot` records the
five cases of the table that task 1.1 names. Reading `majorMove` gives the
same answers. The sluice run above was the checks the branch's changes
name, and it ran no `action:test`.

### `action-release`: A release has a GitHub release

- `release.yml` runs `gh release create "v$VERSION" --verify-tag --draft`
  with the notes "Installs timber $TIMBER (…/releases/tag/v$TIMBER)."
- No workflow in `.github/workflows` publishes a release. The only
  `gh release` call is this draft.
- Scenario "Release notes": the release `v1.3.0` is a draft whose notes
  name timber `0.14.0`. Met.

### `marketplace-action`: A release is listed by its maintainer's publish

- No workflow publishes a release. The README's "Releases" section says
  that a maintainer with two-factor authentication publishes the draft
  from its page with "Publish this Action to the GitHub Marketplace"
  chosen, and that a release published without it is listed by editing
  it.
- Scenario "A release published with the Marketplace chosen": GitHub
  lists the release on that publish, and the publish starts
  `major-tag.yml`, which moves `v1`. Met in the repository. The listing
  itself is GitHub's act, and the first release's publish proves it.
- Scenario "A release published without the Marketplace": `major-tag.yml`
  runs on any publish, so `v1` moves, and the README says how to list
  the release by editing it. Met in the repository. The listing is
  GitHub's act.

### `marketplace-action`: The first listing is the owner's act

- The README says that the first listing waits on the owner of
  `boomdrivedev`, who accepts GitHub's Marketplace Developer Agreement
  and publishes the first draft with the Marketplace chosen and
  Deployment as the primary category.
- Scenarios "Before the owner accepts the agreement" and "The first
  listing": both are GitHub's behavior and the owner's act. The
  repository holds what they rely on: a draft `v1.0.0` from `release.yml`,
  and `action.yml`'s name `Timber Apply` and branding `layers` in
  `orange`. The first listing proves them, after this change lands.

## README against the workflows

Task 3.1's section reads true against `release.yml` and `major-tag.yml`:
the tag and draft, the maintainer's publish with the Marketplace, the
`major-tag` move to the newest published release of the major, drafts
and other majors not counted, `gh release delete v<x.y.z> --cleanup-tag`,
the owner's first listing under Deployment, and the roll back by hand.

## Boom

- `boom show a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft`:
  newest `a3479d63ac11`, proposed, binds timber-action, cites
  `timbers-action-is-a-github-marketplace-action` and
  `a-release-tags-a-release-commit-off-main`, and changes
  `a-timber-action-release-names-one-timber-release-and-its-digests`.
  It waits on the person.
- `boom show timber-action-is-listed-as-timber-apply-in-layers-and-orange`:
  newest `70672a614d17`, proposed, adds the primary category Deployment
  and no other. No version is accepted. The person accepts the name, the
  branding and the category together before the first listing.

## What waits outside the repository

- The person accepts both proposed decisions in Boom.
- A maintainer runs `release.yml` from main once the change lands, which
  pushes `v1.0.0` and makes its draft.
- The owner of `boomdrivedev` accepts the Marketplace Developer
  Agreement and publishes the draft `v1.0.0` with the Marketplace chosen,
  under Deployment. `major-tag.yml` then makes `v1`.
