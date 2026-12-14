# Tasks

## 1. The major tag's rule

- [x] 1.1 In `action/scripts/version.ts`, add the pure rule for the major tag (design decision 2, `action-release`, "A release is a tag and its major tag"). It takes the published tag and the tag of every published release, which may or may not include the published tag itself. It refuses a tag that is not `v<x.y.z>`, naming it. Otherwise it answers the major tag `v<x>`, and whether the tag is the newest published release of that major. Where the tag is not the newest, it names the newest. It compares versions within the tag's major alone, and passes over published tags of another form. In `action/scripts/version.test.ts`, add one table of cases for the rule:
  - the first release published
  - a newer minor published
  - an older release published after a newer one
  - a newer release of another major published
  - the tag `beta`

  Check that `devenv shell -- moon run action:test` passes.
- [x] 1.2 Write `action/scripts/major.ts <tag>`, in the form of `action/scripts/release.ts` (design decision 2):
  1. It refuses the tag by 1.1's rule before it runs anything, printing an `::error::` and exiting 1.
  2. It lists the tag of each published release through `NodeSystem`, with `gh api --paginate repos/$GITHUB_REPOSITORY/releases --jq '.[] | select(.draft | not) | .tag_name'`.
  3. It prints its answer. Where it holds the tag, the answer names the newest published release of the major.
  4. It writes `major` and `move` (`true` or `false`) to `$GITHUB_OUTPUT` where the runner gives one.

  Its header comment says what it decides and names `action-release`. Check that `devenv shell -- moon run action:typecheck` passes. Then check that `devenv shell -- node action/scripts/major.ts beta` exits 1, printing an `::error::` that names `beta`. No moon task runs the script past its refusal, since it asks GitHub.

## 2. The release and the major tag's workflow

- [x] 2.1 Make each release a draft (design decision 1, `action-release`, "A release has a GitHub release"):
  - In `action/scripts/release.ts`, stop writing the output `major`, and take it out of the header comment.
  - In `.github/workflows/release.yml`, make the GitHub release with `gh release create "v$VERSION" --verify-tag --draft`, with the same title and notes.
  - In `release.yml`, take out `git tag --force "$MAJOR"`, its push and the `MAJOR` variable.
  - Rewrite `release.yml`'s header comment: the release pushes its tag and makes a draft, a maintainer publishes the draft with the Marketplace chosen, and `major-tag.yml` moves the major tag on that publish.

  Check that `devenv shell -- moon run root:lint-actions` and `devenv shell -- moon run action:typecheck` pass.
- [x] 2.2 Write `.github/workflows/major-tag.yml` (design decision 2). It runs on `release` with `types: [published]`, with `permissions: contents: write` and `concurrency: {group: major-tag, cancel-in-progress: false}`. Its one job runs on `ubuntu-latest`, with these steps:
  1. `actions/checkout` at the commit that `release.yml` pins.
  2. The Node of `.prototools`, read and set up as `release.yml` does, with `actions/setup-node` at the commit that `release.yml` pins.
  3. `npm ci --ignore-scripts` in `action`.
  4. `node action/scripts/major.ts "$TAG"`, with `TAG` from `github.event.release.tag_name` and `GH_TOKEN` the job's token.
  5. Where `move` is `true`, `git tag --force "$MAJOR" "$TAG"` and `git push --force origin "refs/tags/$MAJOR"`.

  Its header comment says that a maintainer's publish starts it, and names `action-release` and `timbers-action-is-a-github-marketplace-action`. Check that `devenv shell -- moon run root:lint-actions` and `devenv shell -- treefmt --ci .github/workflows/major-tag.yml` pass. No moon task runs a workflow: the first release's publish proves it.
- [x] 2.3 Propose to Boom design decisions 1 and 2 as one decision that binds timber-action. Each release is a draft that a maintainer publishes from its page with the Marketplace chosen, which lists it. `v<major>` moves on that publish to the newest published release of its major. Load the skill `boom:proposing-claims` first. Cite `timbers-action-is-a-github-marketplace-action` and `a-release-tags-a-release-commit-off-main`. Check that `boom show <name>` lists the proposed version. No moon task runs a proposal.

## 3. The README and the listing

- [x] 3.1 Rewrite the README's "Releases" section by design decision 4 (`marketplace-action`). Keep what it says of the timber release and the version rule. Replace the release's last steps with these:
  - The release workflow pushes the tag `v<x.y.z>` and makes a draft GitHub release.
  - A maintainer with two-factor authentication publishes the draft from its page with "Publish this Action to the GitHub Marketplace" chosen. That lists the release.
  - On that publish, `major-tag.yml` moves `v<x>` where the release is the newest published release of its major.
  - A release published without the Marketplace is listed by editing it and choosing the Marketplace.
  - A draft that is not wanted is deleted with its tag, with `gh release delete v<x.y.z> --cleanup-tag`.
  - The first listing waits on the owner of `boomdrivedev`, who accepts the Marketplace Developer Agreement and chooses Deployment as the primary category.
  - To roll back, move `v<x>` back to the previous release's commit.

  Check it by reading it against `.github/workflows/release.yml` and `.github/workflows/major-tag.yml`, since no task reads Markdown (`no-task-reads-markdown`).
- [ ] 3.2 Propose to Boom a new version of `timber-action-is-listed-as-timber-apply-in-layers-and-orange` that adds the primary category Deployment and no other category (design decision 3). Load the skill `boom:proposing-claims` first. The name, the branding and the category are public once listed, so the person accepts them together before the first listing. Check that `boom show timber-action-is-listed-as-timber-apply-in-layers-and-orange` names the new version as its newest. No moon task runs a proposal.

## Workflow follow-up

- Once the change lands, a maintainer runs `release.yml` from main, which pushes `v1.0.0` and makes its draft.
- The person accepts `timber-action-is-listed-as-timber-apply-in-layers-and-orange` in Boom.
- The owner of `boomdrivedev` accepts GitHub's Marketplace Developer Agreement, then publishes the draft `v1.0.0` with "Publish this Action to the GitHub Marketplace" chosen, under Deployment. `major-tag.yml` then makes `v1`.
