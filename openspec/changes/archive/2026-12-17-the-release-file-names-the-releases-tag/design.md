# Design

## Context

See proposal.md for why. `action/src/release.ts` `readRelease` reads
`action/release.json` into `{ timber, assets }`, where `timber` is a
version `<x.y.z>`, and refuses `0.0.0` as naming no release. Both
actions call it before their first act: the root's in `run.ts`, the
push's in `cache-run.ts`. `action/src/install.ts` `assetUrl` builds
`releases/download/v${version}/${asset}`, `digestOf` takes the file's
digest of the runner's asset, and `install` downloads, checks the
SHA-256 and extracts. `action/scripts/release.ts` takes a timber version,
downloads the three assets, and writes the file and the action's version;
`action/scripts/version.ts` holds its logic, and `action/scripts/major.ts`
decides the major tag's move by `version.ts` `majorMove`.

sluice-action owns the shape that this change takes
(`a-rule-two-tools-apply-has-one-owner@9141538ac2c2`). At ae218a1, its
`action/release.json` names the fix build's tag:

```json
{
  "sluice": "sluice-a70d071",
  "assets": {
    "sluice-x86_64-linux.tar.gz": "8d71e13f…",
    "sluice-aarch64-linux.tar.gz": "45bae416…",
    "sluice-aarch64-darwin.tar.gz": "8b082ed9…"
  }
}
```

and its `action/src/release.ts` reads the pin into its release's tag and
builds each address as `releases/download/${tag}/${archive}`. A fix
build is `sluice-<commit>` of 7 to 40 lowercase hexadecimal digits, read
as it is. boomdrive-design ruled on 2026-12-17 that both actions take
this one shape, and that the file names the release's tag, a version's
`v<x.y.z>` or a fix build's `<tool>-<commit>`.

timber's fix build of main 8425f0c is the prerelease `timber-8425f0c` of
`boomdrivedev/timber`, whose target is
`8425f0c85b0cbe0fbd4f1788f49c04921344ad57`. It holds
`timber-x86_64-linux.tar.gz`
(`79ff030c29153aea05d28353fdfffea67e55a39d5f9eebaadd76256ae518c9b3`),
`timber-aarch64-linux.tar.gz`
(`519ba392d450636ff4c2a76836c372f6ecbb2e361402b9b7cb524b298d1685b2`) and
`SHA256SUMS`, and no darwin archive.

## Decisions

1. **The file names the tag as it is.** `timber` holds the tag of
   timber's release on `boomdrivedev/timber`: `v<x.y.z>` for a version,
   `timber-<commit>` of 7 to 40 lowercase hexadecimal digits for a fix
   build, as sluice-action's fix-build form. `readRelease` refuses any
   other value, naming it as the file holds it, or naming it missing.
   `Release.timber` is that tag, and nothing derives another name from
   it.
   - sluice-action at ae218a1 holds a version as `<x.y.z>` and reads its
     tag as `v<x.y.z>`. The ruling names the tag itself, `v<x.y.z>`, so
     timber-action holds the tag as it is, and sluice-action's version
     form waits on a change of sluice-action's own.
   - Not taken: accepting a bare `<x.y.z>` beside the tag forms, as
     sluice-action reads it. The ruling names one form, and a second
     form in the reader is a rule of timber-action's own.
2. **Main names `v0.0.0`.** Main's file is `{"timber": "v0.0.0",
   "assets": {}}`. `v0.0.0` has the tag's form and names no release
   (`no-file-of-a-tree-carries-a-version@7566375ce1d5`: a value that a
   format requires, and that names no release, is no version), so
   `readRelease` refuses it as now, before any act.
3. **The install downloads from the tag.** `assetUrl(tag, asset)` is
   `https://github.com/boomdrivedev/timber/releases/download/${tag}/${asset}`.
   Each refusal of `digestOf` and `install` names the release as "the
   timber release `<tag>`". The digest check and the extraction are as
   before.
4. **The release script writes the tag.** `timberTag` reads the run's
   argument: a version `<x.y.z>`, as `release.yml` gives it, names the
   tag `v<x.y.z>`; a tag `v<x.y.z>` or `timber-<commit>` names itself;
   `v0.0.0` and any other value are refused. For a version, the script
   makes a release as before and writes the tag into the file. For a
   fix build, it writes `action/release.json` alone, the file of the
   commit that names the fix build
   (`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build`,
   point 4): no version, no `package.json` and no step output, since
   that commit is no release.
5. **A fix build pins the archives it holds.** A version's release must
   hold all three archives, as now. A fix build is built for the systems
   that the stuck release stops, and `timber-8425f0c` holds the two
   Linux archives alone. So `digestsOf` takes each archive that a fix
   build holds, takes an answer of 404 as one it lacks, refuses any
   other failed download, and refuses a fix build that holds none. The
   action at that commit refuses a runner whose archive the file names
   no digest of, by `digestOf`, before any download.
6. **A previous release reads in either form.** The release script
   reads the newest tag's file for the timber release it named. The
   releases `v1.0.0` to `v1.0.2` name `0.18.0`, so `previousTimber`
   reads a bare version as its tag `v<x.y.z>`, and reads any other file
   by `readRelease`. A release for `0.18.0` after `v1.0.2` then moves
   the patch, not the minor.
7. **One form of a version's tag.** `release.ts` exports
   `versionTagForm`, `v<x.y.z>`, and `version.ts` reads every tag by it:
   the newest previous release, and the published tag of the major
   tag's move. `major.ts` reads the published tag through `majorMove`,
   so it reads the tag form as the release file does, and its
   behaviour is unchanged.

## Risks and trade-offs

- A tag of the action made before this change keeps its own code and its
  own file, so a caller of `@v1` is unchanged until the next release.
- A fix build's commit that lacks a runner's archive refuses that
  runner. `timber-8425f0c` serves the Linux publish jobs that it was
  built for, and a macOS runner at that commit is refused before any
  download.
- `release.yml` still gives the version `0.18.0` and builds its notes'
  link as `v$TIMBER`. The script takes that version as the tag
  `v0.18.0`, so the workflow is unchanged.
