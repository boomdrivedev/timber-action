# Design

## Context

The bolt `bolt/timber-actions-release-tags-a-commit-that-main-landed`
publishes each landing of main from `publish.yml`. A second job of that
workflow makes each release's draft by `gh release create`, and
`major-tag.yml` moves `v<major>` on a maintainer's publish by a step of
its own. Since then the person accepted three decisions that take both
jobs away:

- `every-merge-and-each-deploy-runs-one-timber-workflow@9bd399a55c1e`:
  one workflow, `timber.yml`, which `timber init actions` writes, with
  one job of one step, timber's action.
- `a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@c5e6f8e4d972`:
  timber's `github_release` installation on `stable`, with
  `draft = true`, makes the draft and sets `v<major>`; a maintainer's
  publish only lists the release.
- `a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build@dead0e25f435`:
  a workflow that a stuck release stops runs the action at a commit that
  names a fix build, by its full hash.

timber main `70844a8`, v0.20.2, carries `timber init actions` and the
table's `draft` key. v0.20.2 has no GitHub release, so no action can
download it. timber's fix build `timber-2cbefac` carries both, and
timber-action's main `ac1f566` names it with the SHA-256 of its two
Linux archives. The released action `v1` is `v1.0.2`, which installs
timber `0.18.0`, which has neither.

## Decisions

### 1. timber writes timber.yml, and two lines name the fix build

`timber init actions` at v0.20.2 writes `.github/workflows/timber.yml`
from the policy at the landed head. Two lines then differ from timber's
file, and no other:

- `uses: boomdrivedev/timber-action@ac1f56638787cfcb935fb41984584ae95ca201f5`
  in place of `@v1`, the fix-build path of
  `a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build`,
  points 4 and 5. timber's own `ci.yml` names the same commit.
- `registry: ${{ vars.TIMBER_REGISTRY }}`, since the action at `ac1f566`
  refuses an empty `registry`, and timber's file names none
  (`timber-binds-the-registry-of-the-checkouts-drive@91e962547a77`).

timber v0.20.2 writes `@v1` as a constant, and its policy has no entry
that names an action's commit for a stopped workflow (point 5). So the
two lines are written by hand, as timber's `ci.yml` was, and a comment
over the step says why and what puts `@v1` back. `timber init actions`
run again names the file as one that differs, and `--force` writes
timber's own again.

- Not taken: `@v1`. It runs timber `0.18.0`, whose publish runs moon on
  a runner with none, and whose `github_release` refuses `draft`.
- Not taken: moving this branch's pin to a fix build. The bolt's gate
  task `action:release` and the pin's rule take a version alone, and
  the workflow runs the action at a ref, not the tree. main's line
  already holds the commit that names the fix build.

### 2. The component keeps no outputs

The release carries the version's notes and no asset: a caller runs the
tree at the tag, and `assets = []` is the table's release of notes
alone, as crew's is. A component output, such as `action/release.json`
built by a task, needs a pool on GitHub's machines that builds the task
and pushes its cache entry, since a publish runs no build tool
(`a-publish-runs-no-build-tool`,
`a-bolts-merge-builds-the-same-files-as-a-merge-into-main@5ae057099787`).
timber-action's gate runs on deneb, which pushes no cache entry, so the
publish of such an output fails.

- Not taken: the output `release.json`, built by a moon task. It needs a
  pool workflow, a verdict signer and an acceptance, none of which
  timber-action has, for an asset no caller reads.

### 3. stable, beta and the installation

beta and stable are timber's own channels: beta takes each landing,
stable is manual and bound to beta
(`beta-takes-each-landing-and-stable-waits-where-others-take-it`). The
policy writes no channel table. The installation is `github` of
`timber-action`, as timber's, sluice's and crew's are named, applied by
`ci = "github-actions"`, with the credential `timber-action-releases`.
Its GitHub environment `github` holds `TIMBER_CREDENTIALS`, which
timber's setup makes
(`timbers-setup-makes-each-installations-github-environment@49ba9b5f7d96`).

### 4. The major tag's rule goes

`action/scripts/major.ts` and `majorMove` in `action/scripts/version.ts`
served `major-tag.yml` alone. They go with it, with `newestTag`, which
only `majorMove` read.

## Risks

- `@v1` names a version whose release is still a draft until a
  maintainer lists it. The decision accepts this.
- The token in `timber-action-releases` writes releases and tags. GitHub
  can refuse a token that may not write workflows a move of `v<major>`
  past a commit that changes `.github/workflows`. ops gives the token
  that permission too, or the first such apply names the refusal.
