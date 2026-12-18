# Tasks

## 1. Main's release file names timber's fix build

- [ ] 1.1 Run `devenv shell -- node action/scripts/release.ts timber-2cbefac` and commit the `action/release.json` it writes, unedited (`action-release`, "Main's release file names no timber release, or a stuck release's fix build"; design decision 1). Check that its digests equal those of `gh release view timber-2cbefac -R boomdrivedev/timber --json assets`, which only reads, and that the script names `timber-aarch64-darwin.tar.gz` as one the fix build lacks.
- [ ] 1.2 In `action/src/release.test.ts`, check main's release file as either form, `v0.0.0` with no digest, or a fix build's tag with a digest of at least one asset that the action installs and of no other, and check the refusal of `v0.0.0` on the literal file (design decision 3). In `action/src/release.ts`, say in the file's comment and in `noRelease`'s when main's file names `v0.0.0`. Update the snapshot with `devenv shell -- node --test --test-update-snapshots action/src/release.test.ts`, and read it. Check that `devenv shell -- moon run action:test action:typecheck action:lint` passes.

## 2. The README

- [ ] 2.1 In `README.md`, under Releases, say that main's file names `v0.0.0` while no fix build is named, that the commit that names a fix build lands on main through the gate, and that a commit puts `v0.0.0` back once a release of the action names timber's next version (design decision 2). No task reads Markdown, so read the README against the specs by hand, and check that `devenv shell -- moon run root:format` changes nothing.

## 3. The proof and the checks

- [ ] 3.1 In a Linux container on deneb, OrbStack's `docker run --rm --platform linux/amd64 node:24.24.0`, with the tree mounted read-only at the commit of 1.1, run the action's `readRelease`, `assetFor` for Linux on X64, `digestOf` and `install` on the tree's own release file, and show that it downloads from `releases/download/timber-2cbefac/`, checks the SHA-256, and extracts a `timber` whose `--version` names revision `2cbefacf69bf5b0f71e332176a7959033b579345`; then show that the same file with a wrong digest of `timber-x86_64-linux.tar.gz` is refused, and that no `timber` is extracted. No moon task can run it, since it downloads from GitHub and runs a Linux binary. Run nothing on GitHub.
- [ ] 3.2 Run `sluice exec main`, and `devenv shell -- moon run ':#check-static'` and `devenv shell -- moon run action:test`, and check that each passes. Check that `devenv shell -- openspec validate main-names-a-stuck-releases-fix-build --strict` says the change is valid.
