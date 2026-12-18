# Verify

## Checks

`sluice exec main`, on `a8effab`, ran the checks of `check-static` that
the branch affects: `root:format`, `action:lint` and `action:typecheck`
passed, "passed: 3 tasks". `devenv shell -- moon run ':#check-static'`
passed. `action:lint`'s two warnings are the ones that
`metadata.test.ts` held before this change. `moon run action:test`
passed, 200 tests, and `moon run action:test-seam` passed, 30 tests.
`openspec validate main-names-a-stuck-releases-fix-build --strict` said
the change is valid, and `openspec validate --all --strict` passed, 13
items.

Before the test changed, at `0413267`, `action:test` failed 1 of 199 on
"main's release file names v0.0.0, no timber release, and is refused".
After it, the test of main's file passed on the tree's file, which names
`timber-2cbefac`, and on main's file at `cfccbb3`, `{ "timber":
"v0.0.0", "assets": {} }`, put in place for one run and restored. The
snapshot of the refusal of `v0.0.0` holds the same words as before.

## The release file

`gh release view timber-2cbefac -R boomdrivedev/timber --json assets`,
which only reads, gave the prerelease's target
`2cbefacf69bf5b0f71e332176a7959033b579345` and three assets:

| asset | digest |
|---|---|
| `timber-x86_64-linux.tar.gz` | `sha256:7f40f7b2c9f7cb97198dd68a43246668a541abd394639888716ef2bf152213ef` |
| `timber-aarch64-linux.tar.gz` | `sha256:2a26b21c976b0a8c9e197026839b186cd51fd7876ae9fe4944aa2bafc2d0de60` |
| `SHA256SUMS` | `sha256:ab40e4cb2a135bda7d0e0c6d7de7bbb50499c1aa817ee3f1ce6ff3f6f723f3f6` |

`devenv shell -- node action/scripts/release.ts timber-2cbefac` exited
0, printed

> action/release.json names the timber release timber-2cbefac and the
> SHA-256 of timber-x86_64-linux.tar.gz and timber-aarch64-linux.tar.gz
>
> timber-2cbefac lacks timber-aarch64-darwin.tar.gz (404 Not Found), so
> the action at the commit refuses the runner of each

and wrote `action/release.json`, the one file it changed, committed
unedited in `0413267`:

```json
{
  "timber": "timber-2cbefac",
  "assets": {
    "timber-x86_64-linux.tar.gz": "7f40f7b2c9f7cb97198dd68a43246668a541abd394639888716ef2bf152213ef",
    "timber-aarch64-linux.tar.gz": "2a26b21c976b0a8c9e197026839b186cd51fd7876ae9fe4944aa2bafc2d0de60"
  }
}
```

## The install of the fix build `timber-2cbefac`

deneb is a Mac on arm64, and `timber-2cbefac` holds Linux archives
alone, so the proof ran in OrbStack's `docker run --rm --platform
linux/amd64 node:24.24.0`, with the tree mounted read-only at
`a8effab`, whose release file is `0413267`'s. `uname -m` said `x86_64`,
and `node --version` said `v24.24.0`. A script outside the tree ran the
action's own `readRelease`, `assetFor("Linux", "X64")`, `digestOf` and
`install`, with the `NodeSystem` that the action runs, on the tree's own
release file:

- `readRelease` read `timber-2cbefac` and the two Linux digests. The
  machine took `timber-x86_64-linux.tar.gz`, pinned at `7f40f7b2…2213ef`,
  and the install downloaded
  `https://github.com/boomdrivedev/timber/releases/download/timber-2cbefac/timber-x86_64-linux.tar.gz`.
- It answered `{"ok":true,"value":"/tmp/timber-action-K6LsTB/bin/timber"}`.
  The run's folder held `bin`, `bin/timber` and the archive, and the
  SHA-256 of the archive on disk was
  `7f40f7b2c9f7cb97198dd68a43246668a541abd394639888716ef2bf152213ef`.
- `bin/timber --version` printed `timber revision
  2cbefacf69bf5b0f71e332176a7959033b579345, built by rustc 1.99.1
  (58cf8f9c3 2026-10-13) for x86_64-unknown-linux-musl`.

The same file with `timber-x86_64-linux.tar.gz` pinned at 64 zeros
downloaded the same address, and the install answered:

> timber-x86_64-linux.tar.gz of the timber release timber-2cbefac has
> the SHA-256 7f40f7b2c9f7cb97198dd68a43246668a541abd394639888716ef2bf152213ef
> as downloaded, and the release file names
> 0000000000000000000000000000000000000000000000000000000000000000, so
> no timber is extracted

The run's folder held nothing: no archive, no `bin/` and no `timber`.

Nothing ran on GitHub: no dispatch, no release and no push.
