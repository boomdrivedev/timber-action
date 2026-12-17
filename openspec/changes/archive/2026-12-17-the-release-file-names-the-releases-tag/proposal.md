# Proposal

## Why

timber-action can install only a released version of timber.
`action/release.json` names a version, `{"timber": "<x.y.z>", "assets":
{…}}`, and `action/src/install.ts` downloads each asset from
`releases/download/v${version}/${asset}`. A stuck release's fix build
has no version. timber's fix build of main 8425f0c is the prerelease
tagged `timber-8425f0c` on `boomdrivedev/timber`, and no release file can
name it. So timber's and sluice's publish jobs install that build by a
hand-written curl, sha256 and tar block. That departs from
`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build@dead0e25f435`,
by which a fix build reaches a workflow through the tool's action at a
commit that names it, checked by digest, and from
`a-tool-runs-in-a-workflow-only-as-one-step-of-its-own-action@f003ba29d660`.

boomdrive-design ruled on 2026-12-17 that both actions take one shape:
the release file names the release's tag, a version's `v<x.y.z>` or a
fix build's `<tool>-<commit>`, with each asset's digest, and the install
downloads from that tag. sluice-action owns the shape, and timber-action
takes it (`a-rule-two-tools-apply-has-one-owner@9141538ac2c2`).

## What Changes

- `action/release.json` names the tag of timber's release under the key
  `timber`: `v<x.y.z>` for a version, `timber-<commit>` for a fix build.
  Reading it refuses a file whose `timber` is neither, naming what it
  holds. A bare version, the form before this change, is refused.
- Main's `action/release.json` names `v0.0.0` and no digest. It still
  names no release, and the action at main still installs nothing.
- The install downloads each asset from the tag that the file names,
  `releases/download/<tag>/<asset>`, and still extracts nothing whose
  SHA-256 differs from the file's.
- Every message that names timber's release names its tag.
- The release script writes the tag. A release of the action names
  `v<x.y.z>`, whether the run gives the version `<x.y.z>`, as
  `release.yml` does, or its tag. Given a fix build's tag
  `timber-<commit>`, the script writes `action/release.json` alone, for
  the commit that names the fix build: the tag and the digest of each
  archive that the prerelease holds, and no version.
- The release script reads a previous release's file in either form, so
  the releases `v1.0.0` to `v1.0.2`, whose files name `0.18.0`, count as
  naming `v0.18.0`.
- The release scripts read a version's tag `v<x.y.z>` by one form, which
  `action/src/release.ts` holds, so the major tag's move reads tags as
  the release file does.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `timber-install`: the release file names the tag; the action downloads
  from it; main's file names `v0.0.0`; a digest that differs is named
  with the tag.
- `cache-push`: the push installs from the tag that the file names, and
  main's file names `v0.0.0`.
- `action-release`: a release writes the tag `v<x.y.z>`; main's file
  names `v0.0.0`; a fix build's commit names `timber-<commit>`; a
  previous release whose file names a version counts as naming its tag.

## Impact

- Changed: `action/release.json`, `action/src/release.ts`,
  `action/src/install.ts`, `action/scripts/version.ts`,
  `action/scripts/release.ts`, `action/scripts/major.ts`'s comment,
  their tests and snapshots, the tests of `run.ts` and `cache-run.ts`
  that place a release file, and `README.md`.
- Unchanged: `.github/workflows/`, whose `release.yml` still gives timber
  `0.18.0`; each input and output of both actions; the assets and their
  order; the next-version rule.
- Callers: none until a commit names a release or a fix build. A tag of
  the action made before this change keeps its own reader and its own
  file.

## Out of scope

- **The commit that names timber's fix build `timber-8425f0c`.** ops
  makes it after this change lands, with
  `node action/scripts/release.ts timber-8425f0c`, and the workflows that
  the stuck release stops name that commit by its full hash.
- **timber's and sluice's publish jobs.** Each moves from its curl block
  to timber-action at that commit in a change of its own repository.
- **`timber.version` beside timber.** sluice-action writes
  `sluice.version` for a release
  (`a-tool-reads-its-version-from-the-package-that-installed-it@d44b4debc5ef`);
  timber-action writes none, before and after this change. It waits on a
  change of its own.
