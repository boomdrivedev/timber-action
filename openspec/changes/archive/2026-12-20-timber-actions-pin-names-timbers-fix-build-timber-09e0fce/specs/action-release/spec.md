## MODIFIED Requirements

### Requirement: A release is a tag and its major tag

timber's publish SHALL push the tag `v<version>`, naming the commit that
main landed (`a-versions-tag-names-the-commit-that-main-landed`).
`v<major>` SHALL name the version of that major that `beta` holds: the
apply of the `github_release` installation on `beta` SHALL set it to the
version's commit, a move of `beta` back SHALL move it back, and a
version of another major SHALL leave it where it is (the person's card `req_c55cb4cfed7a4c6181e8`, GitHub releases from beta,
which departs from the accepted
`a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@d3a5f19da9b7`,
whose installation follows `stable`).
No other tag SHALL move. Main SHALL reach `v1.0.0`.

#### Scenario: A minor release made

- **WHEN** timber's publish names `1.3.0` for a landing while `beta` holds `1.2.3` and `v1` names its commit
- **THEN** `v1.3.0` names the landed commit, and `v1` still names `1.2.3`'s commit until the installation's apply for `1.3.0`

#### Scenario: A minor release

- **WHEN** `beta` moves to `1.3.0` while `v1` names `1.2.3` and `v2` does not exist
- **THEN** the apply sets `v1` to `v1.3.0`'s commit, `v1.2.3` still names its own, and no `v2` is made

#### Scenario: beta moves back

- **WHEN** `beta` moves back from `1.3.0` to `1.2.4`
- **THEN** the apply sets `v1` to `v1.2.4`'s commit, and `v1.3.0` still names its own

#### Scenario: stable moves back

- **WHEN** `stable` moves back from `1.3.0` to `1.2.4` while `beta` holds `1.3.0` and `v1` names its commit
- **THEN** `v1` still names `v1.3.0`'s commit, since no installation that moves it follows `stable`

#### Scenario: An older release published after a newer one

- **WHEN** a maintainer publishes the draft `v1.2.4` while `beta` holds `1.3.0` and `v1` names its commit
- **THEN** no tag moves, and `v1` still names `v1.3.0`'s commit

#### Scenario: A release published under another tag

- **WHEN** a GitHub release is published for the tag `beta`
- **THEN** no tag moves

#### Scenario: The first publish

- **WHEN** timber's first publish of the action runs
- **THEN** it counts from `v1.0.0`, which main reaches, and `v1.0.0` still names its release commit

### Requirement: The release file pins one timber release

`action/release.json` SHALL name one timber release by its tag on
`github.com/boomdrivedev/timber`, a version's `v<major>.<minor>.<patch>`
or a stuck release's fix build's `timber-<commit>`
(`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build`), and
the SHA-256 of `timber-x86_64-linux.tar.gz` and of
`timber-aarch64-linux.tar.gz` of that timber release, on main and at
each commit that main lands. Each action of the tree SHALL install the
timber release that the file names at its commit. The file is the
actions' pin of timber, never the action's version
(`no-file-of-a-tree-carries-a-version`).

#### Scenario: Main's release file

- **WHEN** main's `action/release.json` is read once this change lands
- **THEN** it names `timber-09e0fce`, with `677292b3c530820a3411ed0bc13b8bab1e55b1316efdac8ed06daf728bc18bcc` for `timber-x86_64-linux.tar.gz` and `a4480cdb7d68f66544e67a629c1f193d53c7e103d03c730b4e72a08830bbd704` for `timber-aarch64-linux.tar.gz`, the SHA-256 of each file that GitHub serves at `releases/download/timber-09e0fce/`

#### Scenario: A version and main at one commit

- **WHEN** timber's publish tags `v1.1.0` on a commit whose release file names `timber-09e0fce`, and main is at that commit
- **THEN** a job that uses `boomdrivedev/timber-action@v1.1.0` and a job that uses `boomdrivedev/timber-action@main` each install `timber-09e0fce`, checked by the file's digests

### Requirement: The pin moves by an ordinary commit

The pin SHALL move only by a commit that writes `action/release.json`
and lands on main through sluice's gate, as any commit does.
`action/scripts/pin.ts <timber release>` SHALL take the release's tag,
or a version `<major>.<minor>.<patch>` as its tag
`v<major>.<minor>.<patch>`, download both Linux assets from that tag,
and write the file, naming the tag and each asset's SHA-256 as
downloaded. It SHALL write no other file, and make no commit, tag or
push. No workflow SHALL write the file.

#### Scenario: The pin moved to timber's fix build timber-09e0fce

- **WHEN** `node action/scripts/pin.ts timber-09e0fce` runs, and the prerelease `timber-09e0fce` carries both Linux assets
- **THEN** `action/release.json` names `timber-09e0fce` and the digest of each asset as downloaded from `releases/download/timber-09e0fce/`, and no other file of the tree changes

#### Scenario: The pin moved to timber 0.19.0

- **WHEN** `node action/scripts/pin.ts 0.19.0` runs, and timber's release `v0.19.0` carries both Linux assets
- **THEN** `action/release.json` names `v0.19.0` and the digest of each asset as downloaded, and no other file of the tree changes

#### Scenario: No workflow writes the pin

- **WHEN** the workflows under `.github/workflows` are read
- **THEN** none writes `action/release.json`, makes a commit or computes a version

### Requirement: A timber release without both Linux assets moves no pin

Where the timber release is neither a tag, `v<major>.<minor>.<patch>` or
`timber-<commit>`, nor a version `<major>.<minor>.<patch>`, where it is
`v0.0.0`, where it has no release, or where its release lacks either
Linux asset, the pin's move SHALL fail naming what is missing. It SHALL
write nothing.

#### Scenario: A timber release with no arm64 asset

- **WHEN** the pin is moved to timber `v0.19.0`, whose release has no `timber-aarch64-linux.tar.gz`
- **THEN** the move fails naming `timber-aarch64-linux.tar.gz`, and `action/release.json` is unchanged

#### Scenario: A version of another form

- **WHEN** the pin is moved to `0.19`
- **THEN** the move fails naming `0.19` before it downloads anything, and `action/release.json` is unchanged

#### Scenario: The tag that names no release

- **WHEN** the pin is moved to `v0.0.0`
- **THEN** the move fails naming `v0.0.0` before it downloads anything, and `action/release.json` is unchanged

### Requirement: The gate holds the pin

`action:release`, a check-static task, SHALL fail where
`action/release.json` is not JSON, names a timber that is not the tag of
a timber release, `v<major>.<minor>.<patch>` or `timber-<commit>`, or is
`v0.0.0`, lacks the SHA-256 of either Linux asset, or names another
asset. It SHALL fail where `action/package.json` names a `version`. Each
failure SHALL name the file and what is wrong.

#### Scenario: The tree as it lands

- **WHEN** `action:release` reads main's `action/release.json` and `action/package.json`
- **THEN** it passes

#### Scenario: A release file that names no timber release

- **WHEN** `action/release.json` names `v0.0.0` and no digest
- **THEN** `action:release` fails naming `action/release.json` and `v0.0.0`

#### Scenario: A release file that names a version and no tag

- **WHEN** `action/release.json` names `0.18.0`
- **THEN** `action:release` fails naming `action/release.json` and `0.18.0`

#### Scenario: A digest missing

- **WHEN** `action/release.json` names no digest of `timber-aarch64-linux.tar.gz`
- **THEN** `action:release` fails naming `action/release.json` and `timber-aarch64-linux.tar.gz`

#### Scenario: A version in the manifest

- **WHEN** `action/package.json` names `"version": "1.1.0"`
- **THEN** `action:release` fails naming `action/package.json` and its `version`

### Requirement: Main's publish job publishes each landing

`.github/workflows/timber.yml` SHALL be the workflow `timber init
actions` writes from the policy: one job, `timber`, whose one step is
timber's action, run on each push of `main` and on the cloud's dispatch.
While timber's releases are stuck, the step SHALL name timber-action's
commit `22b24e1e46309dee473efd45a7f132b746db974c`, which installs
timber's fix build `timber-09e0fce`, and `registry` from the variable
`TIMBER_REGISTRY`; no other line SHALL differ from timber's file.

#### Scenario: A landing that changes the action

- **WHEN** sluice lands a commit that changes `action/src/run.ts` on main
- **THEN** the job `timber` runs timber's action, which publishes that commit and tags its version on it

#### Scenario: The job's one step

- **WHEN** `.github/workflows/timber.yml` is read
- **THEN** `timber` holds the one step `uses: boomdrivedev/timber-action@22b24e1e46309dee473efd45a7f132b746db974c`, no other workflow is under `.github/workflows`, and no job installs timber or runs a timber command

#### Scenario: The beta's dispatch

- **WHEN** the cloud dispatches `timber.yml` with `environment: github` and `channel: beta` after `beta` moves to `1.3.0`
- **THEN** the job reads the secrets of the GitHub environment `github` alone, and timber's action applies the `github_release` installation, which leaves `v1.3.0`'s release a draft and sets `v1`

#### Scenario: The stable's dispatch

- **WHEN** `stable` moves to `1.3.0`
- **THEN** the cloud dispatches no apply of the installation `github`, which follows `beta`, and `v1` stays where `beta`'s apply set it

#### Scenario: Timber's file but two lines

- **WHEN** `timber init actions` writes the workflow from the policy at main's landed head, and the two lines are put back to `uses: boomdrivedev/timber-action@v1` with no `registry`
- **THEN** the file is the same, byte for byte
