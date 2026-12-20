## MODIFIED Requirements

### Requirement: The release file pins one timber release

`action/release.json` SHALL name one timber release by its tag on
`github.com/boomdrivedev/timber`, a version's `v<major>.<minor>.<patch>`
or a stuck release's fix build's `timber-<commit>`
(`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build`), and
the SHA-256 of `timber-x86_64-linux.tar.gz`, of
`timber-aarch64-linux.tar.gz` and of `timber-aarch64-darwin.tar.gz` of
that timber release, the asset of each runner the action takes, on main
and at each commit that main lands. Each action of the tree SHALL
install the timber release that the file names at its commit. The file
is the actions' pin of timber, never the action's version
(`no-file-of-a-tree-carries-a-version`).

#### Scenario: Main's release file

- **WHEN** main's `action/release.json` is read once this change lands
- **THEN** it names `timber-e6edd1c`, with `819848ed94ce654befbaaf2345b8a277a55ab4b4252422d61662157bbc0a139a` for `timber-x86_64-linux.tar.gz`, `b72b106ecceb8cb0b3fed1df3791cbd7163b812d6c07f2078c68aea2cd529b53` for `timber-aarch64-linux.tar.gz` and `9316a89760e14154e77a056161c62531f8741793d1afb0b3e00b76140abe64cc` for `timber-aarch64-darwin.tar.gz`, the SHA-256 of each file that GitHub serves at `releases/download/timber-e6edd1c/`

#### Scenario: A version and main at one commit

- **WHEN** timber's publish tags `v1.1.0` on a commit whose release file names `timber-e6edd1c`, and main is at that commit
- **THEN** a job that uses `boomdrivedev/timber-action@v1.1.0` and a job that uses `boomdrivedev/timber-action@main` each install `timber-e6edd1c`, checked by the file's digests

### Requirement: The pin moves by an ordinary commit

The pin SHALL move only by a commit that writes `action/release.json`
and lands on main through sluice's gate, as any commit does.
`action/scripts/pin.ts <timber release>` SHALL take the release's tag,
or a version `<major>.<minor>.<patch>` as its tag
`v<major>.<minor>.<patch>`, download each of the three assets from that
tag, and write the file, naming the tag and each asset's SHA-256 as
downloaded. It SHALL write no other file, and make no commit, tag or
push. No workflow SHALL write the file.

#### Scenario: The pin moved to timber's fix build timber-e6edd1c

- **WHEN** `node action/scripts/pin.ts timber-e6edd1c` runs, and the prerelease `timber-e6edd1c` carries each of the three assets
- **THEN** `action/release.json` names `timber-e6edd1c` and the digest of each asset as downloaded from `releases/download/timber-e6edd1c/`, and no other file of the tree changes

#### Scenario: The pin moved to timber's fix build timber-09e0fce

- **WHEN** `node action/scripts/pin.ts timber-09e0fce` runs, and the prerelease `timber-09e0fce` carries both Linux assets and no `timber-aarch64-darwin.tar.gz`
- **THEN** the move fails naming `timber-aarch64-darwin.tar.gz`, and no file of the tree changes

#### Scenario: The pin moved to timber 0.19.0

- **WHEN** `node action/scripts/pin.ts 0.19.0` runs, and timber's release `v0.19.0` carries each of the three assets
- **THEN** `action/release.json` names `v0.19.0` and the digest of each asset as downloaded, and no other file of the tree changes

#### Scenario: No workflow writes the pin

- **WHEN** the workflows under `.github/workflows` are read
- **THEN** none writes `action/release.json`, makes a commit or computes a version

### Requirement: A timber release without each asset moves no pin

Where the timber release is neither a tag, `v<major>.<minor>.<patch>` or
`timber-<commit>`, nor a version `<major>.<minor>.<patch>`, where it is
`v0.0.0`, where it has no release, or where its release lacks any of the
three assets, the pin's move SHALL fail naming each asset that is
missing. It SHALL write nothing.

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
`v0.0.0`, lacks the SHA-256 of any of the three assets, or names another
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

- **WHEN** `action/release.json` names no digest of `timber-aarch64-darwin.tar.gz`
- **THEN** `action:release` fails naming `action/release.json` and `timber-aarch64-darwin.tar.gz`

#### Scenario: An asset the action does not install

- **WHEN** `action/release.json` names a digest of `timber-x86_64-darwin.tar.gz`
- **THEN** `action:release` fails naming `action/release.json` and `timber-x86_64-darwin.tar.gz`

#### Scenario: A version in the manifest

- **WHEN** `action/package.json` names `"version": "1.1.0"`
- **THEN** `action:release` fails naming `action/package.json` and its `version`

### Requirement: Main's publish job publishes each landing

`.github/workflows/timber.yml` SHALL be the workflow `timber init
actions` writes from the policy: one job, `timber`, whose one step is
timber's action, run on each push of `main` and on the cloud's dispatch.
While timber's releases are stuck, the step SHALL name timber-action's
commit `180eb24fe957c45a96aac51b806f612c736c0033`, which installs
timber's fix build `timber-e6edd1c`, and `registry` from the variable
`TIMBER_REGISTRY`; no other line SHALL differ from timber's file.

#### Scenario: A landing that changes the action

- **WHEN** sluice lands a commit that changes `action/src/run.ts` on main
- **THEN** the job `timber` runs timber's action, which publishes that commit and tags its version on it

#### Scenario: The job's one step

- **WHEN** `.github/workflows/timber.yml` is read
- **THEN** `timber` holds the one step `uses: boomdrivedev/timber-action@180eb24fe957c45a96aac51b806f612c736c0033`, no other workflow is under `.github/workflows`, and no job installs timber or runs a timber command

#### Scenario: The beta's dispatch

- **WHEN** the cloud dispatches `timber.yml` with `environment: github` and `channel: beta` after `beta` moves to `1.3.0`
- **THEN** the job reads the secrets of the GitHub environment `github` alone, and timber's action applies the `github_release` installation, which leaves `v1.3.0`'s release a draft and sets `v1`

#### Scenario: The stable's dispatch

- **WHEN** `stable` moves to `1.3.0`
- **THEN** the cloud dispatches no apply of the installation `github`, which follows `beta`, and `v1` stays where `beta`'s apply set it

#### Scenario: Timber's file but two lines

- **WHEN** `timber init actions` writes the workflow from the policy at main's landed head, and the two lines are put back to `uses: boomdrivedev/timber-action@v1` with no `registry`
- **THEN** the file is the same, byte for byte

## RENAMED Requirements

- FROM: `### Requirement: A timber release without both Linux assets moves no pin`
- TO: `### Requirement: A timber release without each asset moves no pin`
