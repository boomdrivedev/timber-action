# Proposal

## Why

timber-action's next version installs timber's first release after
`a-publish-runs-no-build-tool` lands. That release is timber's fix build
`timber-09e0fce`, a GitHub prerelease built at timber's `09e0fce`
(#249), which takes weir at `ebe2035`, which holds `c85d94c`. timber's
newest GitHub release is `v0.19.0`, and no later version has one.

The bolt's release file names a timber version `<x.y.z>`, and its reader
refuses a fix build's tag. Main's reader names a timber release by its
tag, a version's `v<x.y.z>` or a fix build's `timber-<commit>`
(`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build`).

`timber.yml`'s step names timber-action's `ac1f566`, which installs
`timber-2cbefac`, until the pin moves.

## What Changes

- `action/release.json` names `timber-09e0fce` and the SHA-256 of
  `timber-x86_64-linux.tar.gz` and `timber-aarch64-linux.tar.gz`.
- The reader of the release file is main's: the file names a timber
  release by its tag, and `v0.0.0` names none. Each action downloads its
  asset from that tag.
- `action/scripts/pin.ts` takes the tag, or a version as its tag.
- `timber.yml`'s step names this change's commit
  `22b24e1e46309dee473efd45a7f132b746db974c`, which names
  `timber-09e0fce`.
- The requirement that sets `v<major>` cites
  `a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@d3a5f19da9b7`,
  the accepted version it departs from.

## Capabilities

### New Capabilities

### Modified Capabilities

- `action-release`: the release file's tag, the pin's move, the gate's
  check, `timber.yml`'s step, and the citation of the draft's claim.
- `timber-install`: the asset is downloaded from the tag the release
  file names, and `v0.0.0` names no release.
- `cache-push`: the push's asset, from the tag.

## Impact

- `action/release.json`, `action/src/release.ts`, `action/src/install.ts`,
  `action/scripts/pin.ts`, `action/scripts/version.ts` and their tests.
- `.github/workflows/timber.yml`, `.config/timber.toml`'s comment and
  `README.md`.
