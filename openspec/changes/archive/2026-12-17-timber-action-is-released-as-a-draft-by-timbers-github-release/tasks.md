# Tasks

Each commit of this change that touches `action.yml`, `*/action.yml` or
`action/**` takes `build`, `ci`, `refactor`, `test`, `docs` or `chore`,
never `feat`, `fix` or `!`: no caller's run changes.

## 1. The policy

- [x] 1.1 Write `.config/timber.toml` as design decisions 2 and 3 give it (`action-release`, "timber-action is one component of timber's policy"): the component `timber-action` with no outputs; `[signers.main]` naming `.github/workflows/timber.yml` on `main`; and `[installations.timber-action.github]` on `stable`, `runs = { ci = "github-actions" }`, its `target.github_release` naming `credential = "timber-action-releases"`, `assets = []` and `draft = true`. Check that `devenv shell -- moon run root:format` passes. No moon task reads timber's policy: `timber init actions` in 2.1 reads it, and the first publish does.

## 2. One workflow, timber's

- [x] 2.1 Write `.github/workflows/timber.yml` with `timber init actions` at timber v0.20.2 (design decision 1, `action-release`, "Main's publish job publishes each landing"). Then change the step's `uses:` to `boomdrivedev/timber-action@ac1f56638787cfcb935fb41984584ae95ca201f5` and add `registry: ${{ vars.TIMBER_REGISTRY }}` to its `with:`, with a comment over the step that names `a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build`, points 4 and 5, and what puts `@v1` back. Check that `devenv shell -- moon run root:lint-actions root:format` passes, and that `git diff --no-index` of timber's file against the committed one shows those two lines and the comment alone. No moon task runs a workflow.
- [x] 2.2 Remove `.github/workflows/publish.yml` and `.github/workflows/major-tag.yml` (`action-release`, "A release has a GitHub release" and "A release is a tag and its major tag"), with `action/scripts/major.ts`, and `majorMove`, `MajorMove` and `newestTag` from `action/scripts/version.ts` and their tests (design decision 4). Write the snapshot again with `devenv shell -- node --test --test-update-snapshots action/scripts/version.test.ts`. Check that `devenv shell -- moon run action:typecheck action:lint action:test` passes, and that `git grep -n 'major-tag\|publish.yml\|majorMove'` finds nothing outside `openspec/` but the README's publish job for a user's repository, which `marketplace-action` keeps.

## 3. The README

- [x] 3.1 Rewrite the README's "Releases" section: `timber.yml` publishes each landing with the fix build's action until `@v1` comes back; stable's apply of the `github` installation makes the draft and sets `v<x>`; the environment `github` and its `TIMBER_CREDENTIALS`; a maintainer's publish lists the release and moves no tag; a draft not wanted is deleted and stable moved back; a rollback moves stable back. Check it by reading it against `.config/timber.toml` and `.github/workflows/timber.yml`, since no task reads Markdown (`no-task-reads-markdown`).

## Workflow follow-up

- ops sets the GitHub environment `github`, admitting `main` alone, with the secret `TIMBER_CREDENTIALS` holding `timber-action-releases=<token>`, a token that writes the repository's releases, tags and workflows; and the variables `TIMBER_DRIVE` and `TIMBER_REGISTRY`.
- A later change of the action removes its `registry` input (`timber-binds-the-registry-of-the-checkouts-drive`), and a later commit names `@v1` in the step again, once `v1` installs a timber release that carries `timber init actions` and `draft`.
- The bolt's landing on main takes main in, whose `release.yml` and `major-tag.yml` go with it.
