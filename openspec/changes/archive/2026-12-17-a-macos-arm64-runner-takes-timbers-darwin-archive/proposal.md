# Proposal

## Why

timber-action refuses every runner that is not Linux on X64 or ARM64,
and each release pins only timber's two Linux archives. sluice's pool
names a macOS runner on ARM64, `pool-macos-arm64 = "macos-15"`, the only
runner that builds `cli:dist-aarch64-darwin`, which sluice's main
requires. With `boomdrivedev/timber-action/push@v1` in sluice's checks
job, the push refuses that runner, so the darwin archive's cache entry
never reaches timber's store. sluice's publish then refuses, since it
takes each output that a passing verdict names from its cache entry
(`a-publish-with-verdicts-asks-the-build-seam-for-nothing@6c7560548546`).

The person's rule, accepted 2026-12-16, says that a tool with no release
for a system that a pool names is stuck, with timber's macOS arm64
archive as its example
(`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build@dead0e25f435`).
boomdrive-design ruled on 2026-12-17 that an action that refuses a
system its pool names is that gap. Every family tool is published as an
archive for each processor and system it runs on
(`every-family-tool-has-a-command-line-for-each-system-and-a-site@008d87057759`),
and timber's release `v0.18.0` carries `timber-aarch64-darwin.tar.gz`.

`a-timber-release-runs-on-a-runner-with-no-nix@333abd580bb6` requires
each timber release to carry a Linux binary for x86_64 and for arm64
that runs with no Nix. It does not say the action runs on Linux alone,
so it holds as it is. timber `0.18.0`'s darwin binary links only macOS's
own libraries, so it too runs on a runner with no Nix.

## What Changes

- The runner's machine picks `timber-aarch64-darwin.tar.gz` on a macOS
  runner on ARM64. Both actions, Timber Apply and Timber Push, take it,
  since they share the pick. Every other runner, macOS on X64 among
  them, is refused before anything is downloaded, as now.
- An installation whose setup is proto, applied on a macOS runner on
  ARM64, gets `proto_cli-aarch64-apple-darwin.tar.xz` of the pinned
  proto. `action/setups.json` pins its SHA-256 beside the two Linux
  assets, at the digest that sluice's own pin names.
- A release writes the SHA-256 of `timber-aarch64-darwin.tar.gz` into
  `action/release.json` beside the two Linux archives. A timber release
  that lacks any of the three is refused when the release is written,
  as a missing Linux archive is now.
- The README says which runners each action takes, and that a release
  pins three archives.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `timber-install`: the runner's machine picks the darwin archive on a
  macOS runner on ARM64; macOS on X64 is refused.
- `cache-push`: the push installs the darwin archive on a macOS runner
  on ARM64, and refuses macOS on X64.
- `action-release`: a release names the digest of each of the three
  archives, and is refused where the timber release lacks any of them.
- `installation-setup`: proto's asset on a macOS runner on ARM64, and
  its pin in `action/setups.json`.

## Impact

- Changed: `action/src/machine.ts`, `action/src/setup.ts`,
  `action/src/setup-pins.ts`, `action/setups.json`,
  `action/scripts/version.ts`, `action/scripts/release.ts`, the comment
  of `action/src/release.ts`, their tests and snapshots, `README.md`, and
  the header comment of `.github/workflows/release.yml`.
- Unchanged: `action/release.json`'s form and main's `0.0.0`; the
  release workflow's version rule, its timber choice and its notes; each
  input and output of both actions.
- `action-release`'s Purpose still speaks of Linux assets: a delta spec
  cannot change the Purpose of a spec that exists.
- Callers: sluice's checks job on `macos-15`, once a release names the
  darwin archive.

## Out of scope

Each of these waits on work outside this change:

- **The release v1.0.2.** After this change lands, a maintainer
  dispatches `release.yml` with timber `0.18.0` and publishes the draft.
  sluice's pin commit waits on that release.
- **A macOS runner on X64, and Windows.** timber publishes no archive
  for them, so the action refuses them. A timber release that carries
  one comes first.
- **A timber later than `0.18.0`.** The release workflow offers `0.18.0`
  alone, and this change keeps that choice.
