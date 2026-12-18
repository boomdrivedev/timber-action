# Design

## Context

The release file, `action/release.json`, names the timber release that a
tree of the action installs. A release commit off main names a version's
tag, `v<x.y.z>`, and main's file names `v0.0.0`, which names no release,
so the action at main installs nothing. A stuck release's fix build is
named by its prerelease's tag, `timber-<commit>`, and
`node action/scripts/release.ts timber-<commit>` writes the file of the
commit that names it.

The claim
`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build@dead0e25f435`
puts that commit on the action's branch (points 4 and 6) and undoes the
fix build once the next version publishes (point 7). boomdrive-planner
ruled on 2026-12-17 that the claim outranks the spec, and that "main's
release file names the stuck release's fix build, with its digests, and
the next timber release's file replaces it".

`timber-2cbefac`, the prerelease of timber main 2cbefac, has its tag at
`2cbefacf69bf5b0f71e332176a7959033b579345`. It holds
`timber-x86_64-linux.tar.gz`
(`7f40f7b2c9f7cb97198dd68a43246668a541abd394639888716ef2bf152213ef`),
`timber-aarch64-linux.tar.gz`
(`2a26b21c976b0a8c9e197026839b186cd51fd7876ae9fe4944aa2bafc2d0de60`) and
`SHA256SUMS`. It holds no macOS archive.

## Decisions

1. **The commit that names a fix build lands on main.** Main's release
   file names `v0.0.0` and no digest while no fix build is named, and
   the fix build's tag and digests from the commit that names it. That
   is the planner's ruling, under the claim's points 4 and 6. The commit
   lands through sluice's gate, since timber-action's gate is not stopped
   by timber's stuck release.
2. **A commit puts `v0.0.0` back after the next version's release.** A
   release commit stays off main and pushes no branch, so the release
   that names timber's next version leaves main's file naming the fix
   build. A commit through the gate then puts `v0.0.0` and no digest
   back, as the claim's point 7 removes the policy's entry with a commit
   through the gate. The action at main then installs nothing again.
   - Not taken: the release workflow writes `v0.0.0` on main. It would
     push main, which only sluice moves, and a release pushes no branch.
   - Not taken: main keeps naming the fix build until the next one. The
     action at main would install a stale build, and `@main` would stop
     meaning "no release".
3. **The test reads main's file in either form.** The test of main's
   file accepts `v0.0.0` with no digest, or a fix build's tag with a
   digest of at least one asset that the action installs and only such
   assets. The refusal of `v0.0.0` moves to a test of the literal file,
   so it is checked whichever form main holds. The snapshot keeps the
   refusal's words.
   - Not taken: a test that requires a fix build on main. It would fail
     at the commit that puts `v0.0.0` back.

## Risks and trade-offs

- While main names `timber-2cbefac`, a job at `@main` installs it on a
  Linux runner and refuses a macOS runner on ARM64. Every caller of the
  released action uses `@v1` or a full hash, and the action's own
  workflows use none of it.
- The commit that puts `v0.0.0` back is a step that someone must take
  after the next release. Nothing in the gate fails while it waits, since
  either form passes the test.
