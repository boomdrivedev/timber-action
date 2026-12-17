# Design

## Context

See proposal.md for why. `action/src/machine.ts` `assetFor` reads
`RUNNER_OS` and `RUNNER_ARCH` and answers one of two Linux assets, or
refuses. Both actions call it before their first act: the root's in
`run.ts`, the push's in `cache-run.ts`. `install.ts` downloads the
answer's asset and checks it against the digest that `action/release.json`
names for it. For an installation whose setup is proto, `setup.ts`
`protoAssetFor` maps the timber asset to proto's asset, and
`setup-pins.ts` reads proto's digests from `action/setups.json`.
`action/scripts/version.ts` holds `linuxAssets`, the assets a release
downloads, digests and writes into `action/release.json`.

timber's release `v0.18.0` carries three archives:
`timber-x86_64-linux.tar.gz`, `timber-aarch64-linux.tar.gz` and
`timber-aarch64-darwin.tar.gz`. `otool -L` of the darwin archive's
`timber` names only macOS's own frameworks and `/usr/lib` libraries, and
macOS's own `tar -xzf <archive> -C <bin> timber` extracts it.

sluice-action takes the same three runners, by one table that pairs each
runner with sluice's archive and proto's
(`sluice-action/action/src/machine.ts`). Its `action/setups.json` pins
proto `0.63.1`'s `proto_cli-aarch64-apple-darwin.tar.xz` at
`8bfde4c862381eeb6e82d0858bb6215732cbd1e384e4eae45da8fa08095e0ffd`, as
sluice's own `devenv.nix` does, and as proto's GitHub release gives it.

## Decisions

1. **One table of runners.** `machine.ts` holds each runner that timber
   publishes an archive for: Linux on X64, Linux on ARM64 and macOS on
   ARM64, each with its asset. `assetFor` answers the asset of the row
   that `RUNNER_OS` and `RUNNER_ARCH` name, and refuses any other runner
   in sluice-action's words, naming the runners it takes. An empty
   variable is named as an unnamed system or machine, as sluice-action
   names it. `Asset` is the type of a row's asset, and `assets` lists
   them in the table's order.
2. **A release pins each asset of the table.** `version.ts` downloads,
   digests and writes `assets`, all three, in the table's order. A
   timber release that lacks any of them is refused, naming each one it
   lacks. `readRelease` stays as it is: it reads any asset's name, and
   `install.ts`'s `digestOf` refuses a runner whose asset the release
   file names no digest for.
3. **proto follows the runner on macOS.** `protoAssetFor` maps each
   timber asset to proto's asset for the same runner by a record keyed
   by `Asset`, so a new row of the table does not typecheck until its
   proto asset is named. `action/setups.json` pins
   `proto_cli-aarch64-apple-darwin.tar.xz` at the digest that sluice's
   pin names, and `readSetupPins` requires all three, as sluice-action's
   `readSetups` does. The extraction is unchanged: macOS's own `tar`
   takes `-xJf`, `--strip-components 1` and the two member names.
   - Not taken: refusing an installation that names proto on a macOS
     runner. It would leave Timber Apply on that runner able to apply
     only an installation with no setup, where sluice-action already
     installs proto there from the same pin.

## Risks and trade-offs

- A macOS runner on X64, such as `macos-13`, stays refused, since timber
  publishes no archive for it. sluice's pool names none.
- The tests run on the fake `System`, so no test runs the darwin binary.
  The check of its libraries above, and the first run of sluice's checks
  job on `macos-15` after the release, are what show it runs.
