# Design

## Context

`boomdrivedev/timber-action` is public and has no release and no tag.
Its `action.yml`, its README's job and the test of its listing's
metadata (`action/src/metadata.test.ts`) already meet GitHub's
Marketplace requirements (`marketplace-action`). On 2026-12-14 no
Marketplace action and no GitHub account held `timber-apply`.

`.github/workflows/release.yml` makes each release from main. It runs
`action/scripts/release.ts`, commits the release commit, pushes
`v<x.y.z>`, force-pushes `v<major>` and runs `gh release create`, which
publishes the GitHub release with the job's token.

What GitHub's documentation and REST API say
([Publishing actions in GitHub Marketplace](https://docs.github.com/en/actions/how-tos/create-and-publish-actions/publish-in-github-marketplace),
[Releases](https://docs.github.com/en/rest/releases/releases)):

- A release is listed when it is published from the release's page with
  "Publish this Action to the GitHub Marketplace" chosen. Publishing
  requires two-factor authentication.
- The choice is disabled until the account that owns the repository
  accepts the Marketplace Developer Agreement. The first publish also
  asks for a primary category.
- The removal of a listing is done for each published release, which
  shows that the listing is set for each release.
- Neither "Create a release" nor "Update a release" takes a parameter
  for the Marketplace.

GitHub's community reports the same: a release that a workflow
publishes is not listed, and a maintainer edits it to choose the
Marketplace. GitHub starts no workflow for an event that the job's token
makes, but does start one for a person's publish.

## Goals / Non-Goals

**Goals:**

- Each release can be listed: a maintainer publishes it once, from its
  page, with the Marketplace chosen.
- `v<major>` names only a release that is published, and the newest one
  of its major.
- Every rule that picks a tag is a pure function with one table of cases
  (`wrong-input-is-one-table-of-cases-for-each-input`).

**Non-Goals:**

- No change to `action.yml`, the action's code or the README's job.
- No token of a person in the repository's secrets, and no workflow that
  acts as a person.
- No automation of the Marketplace choice. GitHub offers none.

## Decisions

### 1. The release workflow makes a draft, and a maintainer publishes it

`release.yml` keeps its release commit and its tag `v<x.y.z>`. It makes
the GitHub release with `gh release create --draft --verify-tag`, with
the same notes, and it no longer moves `v<major>`. `release.ts` no
longer writes the output `major`, which nothing reads. A maintainer
opens the draft, chooses "Publish this Action to the GitHub
Marketplace", and publishes it. That one act lists the release and
starts decision 2's workflow.

- Not taken: the workflow publishes, and a maintainer then edits the
  release to choose the Marketplace. `v<major>` would name a release
  before it is listed, and the edit that lists a release that a workflow
  published is a workaround that GitHub does not document.
- Not taken: the workflow publishes with a maintainer's personal token.
  The repository would hold a person's token, and the API still takes no
  Marketplace parameter.
- Not taken: only the first release is listed. That breaks
  `timbers-action-is-a-github-marketplace-action`, outcome 3.

### 2. `v<major>` moves when a release is published

A new workflow, `.github/workflows/major-tag.yml`, runs on `release`
with `types: [published]` and `contents: write`. It is read from the
published tag's commit. Every release made after this change lands
holds it, since its release commit is main's head with the release's two
files written. It runs one at a time (`concurrency: major-tag`), and
pins each action by commit as `release.yml` does.

`action/scripts/major.ts <tag>` decides the move:

1. It refuses a tag that is not `v<x.y.z>`, naming it, before it runs
   anything.
2. It lists every published release's tag, with
   `gh api --paginate repos/<repository>/releases`, leaving out drafts.
3. It asks the pure rule in `action/scripts/version.ts` whether the tag
   is the newest published release of its major.
4. It writes `major` (`v<x>`) and `move` (`true` or `false`) to
   `$GITHUB_OUTPUT`, and prints its answer. Where it holds the tag, it
   names the newest published release of the major.

Where `move` is `true`, the workflow runs
`git tag --force v<x> v<x.y.z>` and `git push --force origin
refs/tags/v<x>`. The tag names a commit that is already on GitHub, so
the job's token with `contents: write` moves it.

The rule takes the published tags and the tag that was published. It
compares versions within the tag's major alone. A newer release of
another major does not hold the tag. A draft's tag is not published, so
a draft waiting on a maintainer never holds back an older release's
move.

- Not taken: moving `v<major>` when the release is made, as
  `release.yml` does. Callers of `@v1` would get a release that is not
  published and not listed.
- Not taken: comparing against every `v*` tag in git. A draft's tag is
  pushed with the draft, so a pending draft would hold back the move of
  an older release that is published.
- Not taken: a maintainer moves `v<major>` by hand. A step that is
  forgotten leaves callers on the previous release with no sign.

### 3. The listing's primary category is Deployment

At the first publish, the owner chooses Deployment as the primary
category and no other category. The action applies an environment,
which is a deployment. GitHub asks for the category on a release's
publish, so a later release can change it at no cost.

- Not taken: Continuous integration. The action runs in a CI job, but it
  builds and tests nothing.
- Not taken: Utilities. It says nothing of what the action does.

### 4. The README says how a release is published and listed

The README's release section says:

- A maintainer starts `release.yml`, which pushes the tag and makes a
  draft.
- A maintainer with two-factor authentication publishes the draft from
  its page with the Marketplace chosen, which lists it. On that publish,
  `major-tag.yml` moves `v<x>`.
- A release published without the Marketplace is listed by editing it
  and choosing the Marketplace.
- A draft that is not wanted is deleted with its tag, with
  `gh release delete v<x.y.z> --cleanup-tag`, since the next release
  counts from the newest tag.
- The first listing waits on the owner of `boomdrivedev`, who accepts
  the Marketplace Developer Agreement and chooses Deployment.
- To roll back, move `v<x>` back to the previous release's commit by
  hand.

No task reads Markdown (`no-task-reads-markdown`), so the section is
checked by reading it against the two workflows.

### 5. The decisions go to Boom

Decisions 1 and 2 are proposed to Boom as one decision that binds
timber-action. It cites `timbers-action-is-a-github-marketplace-action`
and `a-release-tags-a-release-commit-off-main`. Decision 3 is proposed
as a new version of
`timber-action-is-listed-as-timber-apply-in-layers-and-orange`, which
is still proposed. The listing's name, branding and category are public
once listed, so the person accepts them together.

## Risks / Trade-offs

- [Each release waits on a maintainer's publish] → GitHub offers no
  other way to list one. `gh release create` prints the draft's address
  in the run's log.
- [GitHub's documentation does not say that a draft made by a workflow
  offers the Marketplace choice on its page] → Where it does not, the
  maintainer publishes the draft and then edits the release to choose
  the Marketplace. `v<major>` has moved on the publish either way.
- [A maintainer publishes without the Marketplace] → `v<major>` moves,
  and the listing lags until the release is edited. The README says how
  to edit it.
- [A draft that is not wanted leaves its tag] → The next release counts
  from it. The README says to delete the draft with its tag.
- [Another action takes `Timber Apply` before the first listing] →
  GitHub refuses the publish naming the name, and a change of
  timber-action picks another.
- [`major-tag.yml` is read from the published tag's commit] → A release
  made before this change lands would not move `v<major>`. None exists.

## Migration Plan

No release exists. Once this change lands:

1. A maintainer runs `release.yml` from main, which pushes `v1.0.0` and
   makes its draft.
2. The owner of `boomdrivedev` accepts the Marketplace Developer
   Agreement.
3. The owner publishes the draft with the Marketplace chosen, under
   Deployment.
4. `major-tag.yml` makes `v1`.

To roll back a release, move `v<x>` back to the previous release's
commit. To unlist a release, edit it and clear the Marketplace choice.
