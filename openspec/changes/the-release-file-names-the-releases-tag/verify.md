# Verify

## Checks

`sluice exec main`, on `47e491c`, ran the checks of `check-static`:
`root:format`, `action:lint`, `action:typecheck` and `action:install`
passed, "passed: 3 tasks". `action:lint`'s two warnings are the ones
that `metadata.test.ts` held before this change. `moon run action:test`
passed, 199 tests, and `moon run action:test-seam` passed, 30 tests.
`openspec validate --all --strict` passed, 13 items.

## The install of the fix build `timber-8425f0c`

deneb is a Mac on arm64, and the prerelease `timber-8425f0c` of
`boomdrivedev/timber` holds Linux archives alone, so the proof ran in
OrbStack's `docker run --rm --platform linux/amd64 node:24.24.0`, with
the tree mounted read-only. `uname -m` said `x86_64`, and `node
--version` said `v24.24.0`. A script outside the tree ran the action's
own `readRelease`, `assetFor("Linux", "X64")`, `digestOf` and `install`,
with the `NodeSystem` that the action runs, on a release file as the
commit that names the fix build will hold it:

```json
{
  "timber": "timber-8425f0c",
  "assets": {
    "timber-x86_64-linux.tar.gz": "79ff030c29153aea05d28353fdfffea67e55a39d5f9eebaadd76256ae518c9b3",
    "timber-aarch64-linux.tar.gz": "519ba392d450636ff4c2a76836c372f6ecbb2e361402b9b7cb524b298d1685b2"
  }
}
```

- The machine took `timber-x86_64-linux.tar.gz`, pinned at
  `79ff030c…18c9b3`, and the install downloaded
  `https://github.com/boomdrivedev/timber/releases/download/timber-8425f0c/timber-x86_64-linux.tar.gz`.
- It answered `{"ok":true,"value":"/tmp/timber-action-Laq0Md/bin/timber"}`.
  The run's folder held `bin`, the archive and `bin/timber`, and
  `sha256sum` of the archive gave
  `79ff030c29153aea05d28353fdfffea67e55a39d5f9eebaadd76256ae518c9b3`.
- `bin/timber --version` exited 0 and printed `timber revision
  8425f0c85b0cbe0fbd4f1788f49c04921344ad57, built by rustc 1.99.1
  (58cf8f9c3 2026-10-13) for x86_64-unknown-linux-musl`.

The same file with `timber-x86_64-linux.tar.gz` pinned at 64 zeros
downloaded the same address, and the install answered:

> timber-x86_64-linux.tar.gz of the timber release timber-8425f0c has
> the SHA-256 79ff030c29153aea05d28353fdfffea67e55a39d5f9eebaadd76256ae518c9b3
> as downloaded, and the release file names
> 0000000000000000000000000000000000000000000000000000000000000000, so
> no timber is extracted

The run's folder held nothing: no archive, no `bin/` and no `timber`.

## The release file of the commit that names the fix build

In the same container, on a copy of `action/`,
`node action/scripts/release.ts timber-8425f0c` exited 0, printed

> action/release.json names the timber release timber-8425f0c and the
> SHA-256 of timber-x86_64-linux.tar.gz and timber-aarch64-linux.tar.gz
>
> timber-8425f0c lacks timber-aarch64-darwin.tar.gz (404 Not Found), so
> the action at the commit refuses the runner of each

and wrote the release file above, byte for byte, leaving `package.json`
as it was. `node action/scripts/release.ts timber-0000000` exited 1,
naming the three archives and their 404, and wrote nothing.

Nothing ran on GitHub: no dispatch, no release and no push.
