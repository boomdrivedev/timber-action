# Design

## Context

timber's versions after `v0.19.0` have no GitHub release. timber's fix
build `timber-e6edd1c` is a GitHub prerelease built at
`e6edd1cd901a87138f69888de83119ecf5c74615`, with
`timber-x86_64-linux.tar.gz`, `timber-aarch64-linux.tar.gz`,
`timber-aarch64-darwin.tar.gz` and `SHA256SUMS`. `e6edd1c` is timber's
`09e0fce` with #253, which builds the macOS archive in timber's gate on
the pool's Mac and changes no source of timber's own beyond its tests.
So it writes the store versions that `09e0fce` wrote, and its publish
runs no build tool (`a-publish-runs-no-build-tool`).

The bolt's `machine.ts` takes Linux alone. Main's, from `14f2f76`, holds
one table of the runners timber publishes an archive for.

## Goals / Non-Goals

**Goals:**

- Each action of the tree installs `timber-e6edd1c`, checked by its
  digests, on Linux on X64 or ARM64 and on macOS on ARM64.
- `timber.yml`'s job runs the action at the commit that names it.

**Non-Goals:**

- No change to the bolt's flow: the pin moves by an ordinary commit
  through the gate, and no workflow writes it.
- No macOS runner on X64: timber publishes no archive for it.

## Decisions

1. The release file names `timber-e6edd1c` and the SHA-256 of each of
   its three archives. `pin.ts` downloaded each from
   `releases/download/timber-e6edd1c/`, and each equals the
   prerelease's `SHA256SUMS`:
   - `timber-x86_64-linux.tar.gz`:
     `819848ed94ce654befbaaf2345b8a277a55ab4b4252422d61662157bbc0a139a`
   - `timber-aarch64-linux.tar.gz`:
     `b72b106ecceb8cb0b3fed1df3791cbd7163b812d6c07f2078c68aea2cd529b53`
   - `timber-aarch64-darwin.tar.gz`:
     `9316a89760e14154e77a056161c62531f8741793d1afb0b3e00b76140abe64cc`
2. `machine.ts` is main's: a table of the three runners and their
   assets, and `assets`, each asset in the table's order. Every other
   runner, macOS on X64 among them, is refused before any download, in
   main's words. Not taken: a darwin entry added to the bolt's map by
   machine, since a map keyed by `RUNNER_ARCH` alone cannot hold two
   systems on ARM64.
3. `pin.ts`, `digestsOf`, `renderRelease` and `pinFindings` take
   `assets` in place of the Linux pair. A release that lacks any of the
   three moves no pin, naming each one missing, and the gate requires
   each digest and no other asset. Not taken: main's rule that a fix
   build may lack an archive, since `timber-e6edd1c` holds all three and
   the bolt's gate holds the pin to each.
4. proto's asset follows the runner by main's table in `setup.ts`, and
   `setups.json` pins `proto_cli-aarch64-apple-darwin.tar.xz` at
   `8bfde4c862381eeb6e82d0858bb6215732cbd1e384e4eae45da8fa08095e0ffd`,
   the SHA-256 of the file that proto `v0.63.1`'s release serves and
   that its `.sha256` names. The pins are read only with all three.
5. `timber.yml`'s step names `180eb24fe957c45a96aac51b806f612c736c0033`,
   the commit of this change that names `timber-e6edd1c`, by its full
   hash. It still names `registry`, which the action of this tree
   requires. sluice lands the branch by a merge, so main reaches the
   commit.

## Risks / Trade-offs

- A timber fix build without the darwin archive cannot be pinned on this
  bolt until it takes main's partial rule.
- `timber.yml` names a commit of this branch until `v1` installs a timber
  version that carries `timber init actions` and the `draft` key.
