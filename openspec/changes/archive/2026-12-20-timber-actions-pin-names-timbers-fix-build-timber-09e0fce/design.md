# Design

## Context

timber's versions after `v0.19.0` have no GitHub release. timber's fix
build `timber-09e0fce` is a GitHub prerelease, not latest, built at
`09e0fceff2c3f40183b7f33409f7201ec5072c39`, with
`timber-x86_64-linux.tar.gz`, `timber-aarch64-linux.tar.gz` and
`SHA256SUMS`, and no macOS archive. Its publish runs no build tool
(`a-publish-runs-no-build-tool`). It carries timber's sync of the
drive's store by the job's identity (`6bd0536e`).

## Goals / Non-Goals

**Goals:**

- Each action of the tree installs `timber-09e0fce`, checked by its
  digests.
- `timber.yml`'s job runs the action at the commit that names it.

**Non-Goals:**

- No macOS runner: the prerelease holds no macOS archive.
- No change to the bolt's flow: the pin moves by an ordinary commit
  through the gate, and no workflow writes it.

## Decisions

1. Each version that timber at `09e0fce` writes is one that production's
   cloud speaks
   (`each-tool-offers-only-schema-versions-the-cloud-speaks@b31e31f4711e`).
   timber's devenv shell pins `boomdrivedev/schemas` at `a18422e`,
   "production speaks control-plane build bbcbaf8…", and timber writes
   versions 1, 2 and 3 of `stores/timber`
   (`crates/timber-verify/src/events/mod.rs`). Production's newest set,
   `ac3cdcf`, holds the files of those three versions unchanged, and
   marks each `stable`.
2. The release file names `timber-09e0fce`, in main's form. Each digest
   is the SHA-256 of the file GitHub serves at
   `releases/download/timber-09e0fce/`, and equals the prerelease's
   `SHA256SUMS`.
3. The reader is main's `action/src/release.ts`. The bolt's reader
   refused `timber-09e0fce`, since it took `<x.y.z>` alone. Main's names
   a timber release by its tag, `v<x.y.z>` or `timber-<commit>`, and
   `v0.0.0` names none. `assetUrl` takes the tag, as main's does. Not
   taken: a reader of the bolt's own that adds the fix build's form
   beside `<x.y.z>`, since it would give the file a second shape beside
   main's.
4. `pin.ts` takes the tag, or a version `<x.y.z>` as its tag `v<x.y.z>`,
   by main's `timberTag`, and refuses `v0.0.0` and any other value
   before any download. The gate's check still holds both Linux digests
   and no other asset.
5. `timber.yml`'s step names `22b24e1e46309dee473efd45a7f132b746db974c`,
   the commit of this change that names `timber-09e0fce`, by its full
   hash, as it named `ac1f566`. It still names `registry`, which the
   action of this tree requires. sluice lands the branch by a merge, so
   main reaches the commit.
6. The requirement that sets `v<major>` cites the accepted
   `a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@d3a5f19da9b7`,
   whose installation follows `stable`, as the version the person's
   card departs from.

## Risks / Trade-offs

- A release file of `<x.y.z>`, such as `v1.0.0`'s, is refused by this
  reader. Each commit runs its own reader, so a job that uses an older
  tag reads its file as that tag's reader does.
- `timber.yml` names a commit of this branch until `v1` installs a timber
  release that carries `timber init actions` and the `draft` key.
