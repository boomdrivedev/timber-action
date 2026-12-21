# Tasks

## 1. The policy

- [x] 1.1 Install `github` of `timber-action` on `beta` in `.config/timber.toml`, with `runs = { ci = "github-actions" }` and its `github_release` target naming `credential = "timber-action-releases"`, `assets = []` and `draft = true`, citing `a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@ae270a3437b9` (`action-release`, "timber-action is one component of timber's policy"). Check that `devenv shell -- moon run ':#check-static'` passes, and that `timber policy` reads the file in a repository of it alone. No moon task reads timber's policy.

## 2. The README

- [x] 2.1 Rewrite the README's "Releases" paragraphs on the draft for beta: beta's apply of the `github` installation makes the draft and sets `v<x>`, a prerelease gets none, a move of beta back moves `v<x>` back, and a rollback moves beta back. Check it by reading it against `.config/timber.toml`, since no task reads Markdown (`no-task-reads-markdown`).
