# Proposal

## Why

Every tool of the family is a command line that timber publishes as an
archive for each processor and system it runs on
(`every-family-tool-has-a-command-line-for-each-system-and-a-site@1c08e84c50cd`).
timber's fix build `timber-e6edd1c`, built at timber's
`e6edd1cd901a87138f69888de83119ecf5c74615` (#253), is one GitHub
prerelease with all three archives: `timber-x86_64-linux.tar.gz`,
`timber-aarch64-linux.tar.gz` and `timber-aarch64-darwin.tar.gz`.

timber-action's release file names `timber-09e0fce`, which holds no
macOS archive. The bolt's reader of the runner's machine, its pin's
move and its gate take the two Linux assets alone, so the action refuses
a macOS runner. A tool with no version for a pool's system is stuck, and
its workflows run a fix build, checked by digest
(`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build@d0b19605ecdb`).
Main's `machine.ts` takes a macOS runner on ARM64 with the darwin asset.

## What Changes

- `action/release.json` names `timber-e6edd1c` and the SHA-256 of each
  of its three archives, each as GitHub serves it at
  `releases/download/timber-e6edd1c/`.
- The runner's machine picks the asset by main's table: Linux on X64
  and ARM64, and macOS on ARM64, which takes
  `timber-aarch64-darwin.tar.gz`. Every other runner is refused before
  any download.
- `action/scripts/pin.ts` downloads each asset that the table names, and
  refuses a release that lacks any of them, naming each. `action:release`
  requires each digest and no other asset.
- An installation whose setup is proto gets
  `proto_cli-aarch64-apple-darwin.tar.xz` on that runner, pinned in
  `action/setups.json`.
- `timber.yml`'s step names this change's commit
  `180eb24fe957c45a96aac51b806f612c736c0033`, which names
  `timber-e6edd1c`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `action-release`: the release file's three digests, the pin's move,
  the gate's check, and `timber.yml`'s step.
- `timber-install`: a macOS runner on ARM64 takes the darwin asset.
- `cache-push`: the push takes the darwin asset on the same runner.
- `installation-setup`: proto's darwin asset and its pin.

## Impact

- `action/release.json`, `action/setups.json`, `action/src/machine.ts`,
  `action/src/setup.ts`, `action/src/setup-pins.ts`,
  `action/src/release.ts`, `action/scripts/pin.ts`,
  `action/scripts/version.ts`, `action/moon.yml` and their tests.
- `.github/workflows/timber.yml` and `README.md`.

## Out of scope

- A fix build that lacks an archive. The bolt's pin requires each of the
  three; main's reader of a partial fix build waits on the change that
  takes main's release flow into the bolt.
- `@v1` in `timber.yml`, which waits on a timber version that carries
  `timber init actions` and the `draft` key of `github_release`.
