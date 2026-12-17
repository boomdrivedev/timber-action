# Verify

## Checks

`sluice exec main`, on `b0310c1`, ran the checks of `check-static`:
`root:format`, `action:lint`, `action:typecheck` and `action:install`
passed, "passed: 4 tasks". `action:lint`'s two warnings are the ones
that `metadata.test.ts` held before this change. `moon run action:test`
passed, 168 tests, and `moon run action:test-seam` passed, 30 tests.
`openspec validate --all --strict` passed.

## timber 0.18.0's darwin archive runs with no Nix

Design ruled on 2026-12-17, through boomdrive-ops, that
`a-timber-release-runs-on-a-runner-with-no-nix@333abd580bb6` is a floor
and not a limit: nothing in it bars a darwin archive. The darwin
archive is to be checked for the property that the claim asks of the
Linux binaries, that it runs with no Nix, and the change stops short if
it needs anything under `/nix/store`.

On a Mac on arm64, `timber-aarch64-darwin.tar.gz` of timber's release
`v0.18.0`, SHA-256
`5798f5735b6c5bba67b733268395a08cc72b5ff4b5727ac7e80391ff414ea8d4`,
extracted with macOS's own `tar -xzf <archive> -C <bin> timber`:

- `otool -L` and `otool -l` name `/usr/lib/dyld`, the IOKit,
  CoreFoundation and Security frameworks, and `/usr/lib/libiconv.2.dylib`,
  `/usr/lib/libz.1.dylib` and `/usr/lib/libSystem.B.dylib`. No load
  command, rpath among them, names a path under `/nix`. The one
  `/nix/store` in the binary's strings is a text constant of timber's
  Nix cache, not a library.
- `env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin HOME=<an empty folder>
  timber --version`, outside any Nix shell, exits 0 and prints `timber
  revision 49c2c5eeb956173a52c8c34aedff385b3e8c11bf, built by rustc
  1.99.1 (58cf8f9c3 2026-10-13) for aarch64-apple-darwin`. With
  `DYLD_PRINT_LIBRARIES=1`, no image that dyld loads is under `/nix`.

proto `0.63.1`'s `proto_cli-aarch64-apple-darwin.tar.xz`, at the digest
`action/setups.json` pins, links the same system libraries alone, and
macOS's own `tar -xJf <archive> -C <bin> --strip-components 1
<inner>/proto <inner>/proto-shim` extracts both programs.
