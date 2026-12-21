# Proposal

## Why

timber's move check refused beta for every version until timber main
2cbefac. The publish jobs of timber and sluice run timber-8425f0c, whose
check still refuses, so timber's releases are stuck. The fix build of
2cbefac is the prerelease `timber-2cbefac` of `boomdrivedev/timber`.

Under
`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build@dead0e25f435`,
point 4, "A commit of the action's repository names that tag and the
SHA-256 of each archive. The action at that commit checks each archive,
as it checks a release." Point 6 puts that commit on the branch by a
fast-forward, and point 7 undoes the fix build once the next version
publishes. sluice-action's main does this: at ae218a1 its
`action/release.json` names `sluice-a70d071`.

The spec `action-release` says "Main's release file SHALL name the tag
`v0.0.0` and no digest", and `action/src/release.test.ts` asserts it. So
the commit that names `timber-2cbefac` cannot land on main without
contradicting the spec and failing `action:test`. The ruling, from
boomdrive-planner, 2026-12-17: "the accepted claim
a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build@dead0e25f435
outranks the spec, which is out of date. … main's release file names the
stuck release's fix build, with its digests, and the next timber
release's file replaces it".

## What Changes

- Main's release file names `v0.0.0` and no digest while no stuck
  release's fix build is named. The commit that names a fix build lands
  on main, and main's file then names the fix build's tag and the
  SHA-256 of each archive it holds.
- Once a release of the action names timber's next version, a commit
  through the gate puts `v0.0.0` back in main's release file. The
  release itself still pushes no branch.
- `action/src/release.test.ts` checks main's release file as either
  form, and checks the refusal of `v0.0.0` on the literal file.
- The words that say main's file names `v0.0.0` say when it does:
  `action/src/release.ts`'s comments, the README, and the scenarios of
  `timber-install` and `cache-push` that use the action at main.
- `action/release.json` names `timber-2cbefac`, as
  `node action/scripts/release.ts timber-2cbefac` wrote it: the digests
  of `timber-x86_64-linux.tar.gz` and `timber-aarch64-linux.tar.gz`, and
  none of `timber-aarch64-darwin.tar.gz`, which the fix build lacks
  (404 Not Found).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `action-release`: main's release file names no timber release, or a
  stuck release's fix build; the next version's release replaces it.
- `timber-install`: the action at main installs nothing while main's
  file names `v0.0.0`.
- `cache-push`: the push action at main installs nothing while main's
  file names `v0.0.0`.

## Impact

- Changed: `action/release.json`, `action/src/release.ts`'s comments,
  `action/src/release.test.ts` and its snapshot, and `README.md`.
- Unchanged: `.github/workflows/`, the release script, the install, each
  input and output of both actions.
- Callers: a workflow that uses the action at this landing's full hash
  installs `timber-2cbefac` on a Linux runner. A workflow at `@v1`
  installs what it did before. The action at main installs
  `timber-2cbefac` until the commit that puts `v0.0.0` back.

## Out of scope

- **timber's and sluice's publish jobs.** ops moves each `ci.yml` from its
  curl block to timber-action at this landing's full hash, in a change of
  its own repository.
- **The commit that puts `v0.0.0` back.** It waits on the release of the
  action that names timber's next version.
- **A macOS fix build.** `timber-2cbefac` holds no
  `timber-aarch64-darwin.tar.gz`, so the action at this landing refuses
  a macOS runner on ARM64 before any download.
