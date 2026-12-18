# Verify: timber-action-is-released-as-a-draft-by-timbers-github-release

The code stage of the chore, on
`chore/timber-action-is-released-as-a-draft-by-timbers-github-release`
at `f969537`, cut from
`bolt/timber-actions-release-tags-a-commit-that-main-landed` at
`d587734`. The checks pass, every task is done, the change is valid, and
the work meets each requirement of its delta.

## The repository's checks

`devenv shell -- moon run ':#check-static'`: 9 tasks completed, among
them `root:format`, `root:lint`, `root:lint-actions` (actionlint over
`timber.yml`), `root:lint-shellcheck`, `root:licenses`, `action:lint`,
`action:typecheck` and `action:release`. `action:test`, run by hand,
passed its 155 tests.

## timber's own reading

timber v0.20.2 (`70844a8`), built from its tag with Nix:

- `timber init actions` in this checkout read main's landed head
  `ac1f566` and wrote `.github/workflows/timber.yml`.
- In a scratch clone whose local `main` held this change's policy, with
  no merge queue so the branch was the landing, `timber init actions`
  wrote the same bytes, and named `github of timber-action: its
  TIMBER_CREDENTIALS holds a line for timber-action-releases`. So
  `github_release` read the table with `draft = true`. `timber policy`
  answered `timber-action/beta` auto and `timber-action/stable` manual,
  bound to beta.
- `git diff --no-index` of timber's file against the committed one shows
  the step's comment, its `uses:` at `ac1f566` and `registry` alone.

## OpenSpec

- `openspec instructions apply`: `state: all_done`, each of the 4 tasks
  done.
- `openspec validate --all --strict`: 12 passed, 0 failed.

## The specs against the work

### action-release

- "A release is a tag and its major tag": no workflow moves a tag;
  `draft = true` makes stable's apply set `v<major>`, which timber's
  `github-release-target` spec gives, back moves included.
- "A release has a GitHub release": stable's `github_release`
  installation makes the draft with the version's notes and no asset;
  no workflow under `.github/workflows` runs `gh release`.
- "timber-action is one component of timber's policy":
  `.config/timber.toml` holds the component, `[signers.main]` naming
  `timber.yml` on `main`, and `[installations.timber-action.github]` as
  the scenario gives it.
- "Main's publish job publishes each landing": `timber.yml` is the one
  workflow, its one step at `ac1f566` with `registry`, and no other line
  differs from timber's file.

What no check here can run: the first publish and the first stable
apply, which wait on ops's environment `github`, its
`TIMBER_CREDENTIALS`, and the variables `TIMBER_DRIVE` and
`TIMBER_REGISTRY`.
