# Verify: timber-actions-release-tags-a-commit-that-main-landed

The verify stage of the change, on
`change/timber-actions-release-tags-a-commit-that-main-landed` at
`c56b306`, cut from `bolt/timber-actions-release-tags-a-commit-that-main-landed`
at `c96c47e`. The checks pass, every task is done, the change is valid,
and the work meets each requirement and scenario of its specs.

## The repository's checks

`sluice exec bolt/timber-actions-release-tags-a-commit-that-main-landed`,
run once, with no command: the checks that the head touched since
`c96c47e`.

| Task | Outcome |
|---|---|
| `root:format` | passed: 70 files, 0 changed |
| `root:lint` | passed |
| `root:lint-actions` | passed |
| `root:lint-shellcheck` | passed |
| `root:licenses` | passed: 24 packages of 1 `package-lock.json`, and 1 `package.json`, MIT OR Apache-2.0 |
| `action:lint` | passed: 46 files, no fixes |
| `action:typecheck` | passed |
| `action:release` | passed |

8 tasks passed, and sluice recorded their results for `c56b306`.
`action:test` and `action:test-seam` are `check-fast` and not
`check-static`, so the run named neither, and this stage ran neither.

## OpenSpec

- `openspec instructions apply --change timber-actions-release-tags-a-commit-that-main-landed --json`:
  `state: all_done`, each of the 14 tasks `done: true`.
- `openspec validate timber-actions-release-tags-a-commit-that-main-landed --strict`:
  `Change 'timber-actions-release-tags-a-commit-that-main-landed' is valid`.

## The specs against the work

### action-release

- **The release file pins one timber release.** `action/release.json`
  names timber `0.18.0` and a SHA-256 of `timber-x86_64-linux.tar.gz`
  and of `timber-aarch64-linux.tar.gz`, and
  `git diff --quiet v1.0.0 HEAD -- action/release.json` exits 0, so it is
  the file that `v1.0.0` holds. Each action reads it through
  `action/src/release.ts`, whose test asserts main's file names `0.18.0`
  with a SHA-256 of both Linux assets. Both scenarios hold.
- **The pin moves by an ordinary commit.** `action/scripts/pin.ts`
  refuses the version by `timberVersion`, downloads both Linux assets,
  refuses by `digestsOf`, and writes `action/release.json` alone by
  `renderRelease`. It runs no git and writes no other file. The
  workflows are `publish.yml` and `major-tag.yml`: neither writes
  `action/release.json` or makes a commit, and neither computes a
  version (`major-tag.yml` moves `v<x>` alone). `release.yml` and
  `action/scripts/release.ts` are gone. Both scenarios hold.
- **A timber release without both Linux assets moves no pin.**
  `node action/scripts/pin.ts v0.18.0` exits 1 with
  `the timber version is not <major>.<minor>.<patch>: "v0.18.0"`, before
  any download, and the tree stays clean. A release that lacks
  `timber-aarch64-linux.tar.gz` is refused naming it
  (`version.test.ts.snapshot`), and the script exits before it writes.
  Both scenarios hold.
- **The gate holds the pin.** `action:release`, tagged `check-static`,
  runs `node scripts/check-release.ts` over `pinFindings`. It passed on
  the tree. `pinFindings` gives, for `0.0.0` and no digest,
  `action/release.json: this tree of the action names no timber release (0.0.0)`;
  for no arm64 digest,
  `action/release.json: names no digest of timber-aarch64-linux.tar.gz`;
  and for `"version": "1.1.0"`,
  `action/package.json: names the version "1.1.0"`. All four scenarios
  hold.
- **timber-action is one component of timber's policy.**
  `.config/timber.toml` declares `timber-action` with `outputs = []`,
  `paths = ["action.yml", "*/action.yml", "action/**"]` and
  `prefix = "v"`, and `[signers.main]` names
  `.github/workflows/publish.yml@refs/heads/main` with `provenance` and
  `promotion`, in the form of sluice's policy. `README.md` is outside the
  paths, so timber's `derive` finds no commit for it and names no
  version. Both scenarios hold.
- **git-cliff names each version and makes no release commit.**
  `cliff.toml` is sluice's with its links to `boomdrivedev/timber-action`,
  `breaking_always_bump_major = true`, no `initial_tag`, and no `output`.
  The scenario holds.
- **Main's publish job publishes each landing.** `publish.yml` runs on
  each push of `main`, with `permissions: contents: read` at the top. Its
  job `publish` has the concurrency group `timber-publish` with
  `cancel-in-progress: false`, `id-token`, `contents` and `packages`
  written, and the one step `id: timber`,
  `uses: boomdrivedev/timber-action@v1`, with `registry` and `drive` from
  `vars.TIMBER_REGISTRY` and `vars.TIMBER_DRIVE`. Its output `published`
  is the step's. No job installs timber or runs a timber command. Both
  scenarios hold.
- **The major moves only when a caller's with: would break.** timber's
  `derive` (`timber-core/src/version.rs`) makes a release by git-cliff's
  bump where a commit since the last release tag is `feat`, `fix` or
  breaking, and a prerelease of the next patch otherwise. With
  `features_always_bump_minor` and `breaking_always_bump_major`, the
  five scenarios give `1.3.0`, `2.0.0`, `1.4.0`, `1.3.1` and a
  prerelease of `1.3.1`. `CONTRIBUTING.md` and `CLAUDE.md` say which type
  each commit takes. Each commit of this change that touches the
  component is `chore(action)`, `docs(action)` or `build(action)`.
- **A release is a tag and its major tag.** `3b820b4` merges `v1.0.0`
  with `-s ours`: `git merge-base --is-ancestor v1.0.0 HEAD` exits 0, and
  `git diff --quiet 3b820b4^1 3b820b4` exits 0. `major-tag.yml` and
  `majorMove` are unchanged, and their snapshot holds the published,
  older and `beta` cases. The scenarios hold.
- **A release has a GitHub release.** The job `draft` needs `publish`,
  runs where `!cancelled()` and `published` names `timber-action` at a
  version with no `-`, and has `contents: write`. It leaves a tag that has
  a release, drafts among them, and succeeds; reads `timber` from
  `action/release.json` at the tag; and runs
  `gh release create "$TAG" --verify-tag --draft --title "$TAG"` with notes
  that name the timber release. `run.ts` writes `published` before the
  step fails on a follow, so a failed follow still gives the draft. The
  four scenarios hold.
- **The three removed requirements** name their reason and migration,
  and the work has no release commit, no `0.0.0` on main and no release
  workflow.

### timber-install

- **A tree that names no timber release installs nothing.**
  `readRelease` still refuses `0.0.0` with
  `this tree of the action names no timber release (0.0.0): use a release tag of the action`,
  and `release.test.ts` holds `{ "timber": "0.0.0", "assets": {} }` among
  the wrong files. Main's file names `0.18.0`, so `@main` installs it.
  Both scenarios hold.

## Boom

`boom show a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft`
names `59e7426851cb`, proposed, as its newest version, amending
`a3479d63ac11`, citing `a-versions-tag-names-the-commit-that-main-landed@ade12a012b73`
and `timbers-action-is-a-github-marketplace-action@ce4e1f263377`, and
saying why it departs from point 6 and why `v<major>` moves. Its
acceptance is the person's.

## Commits

Each commit since `v1.0.0` carries one `Signed-off-by:` line.
