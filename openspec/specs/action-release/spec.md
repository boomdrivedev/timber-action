# action-release Specification

## Purpose
Makes each release of the action. A release names one timber release and the digest of each of its assets that the action installs. Its version and its major tag move only as the rules for a caller's `uses:` and `with:` allow.

## Requirements

### Requirement: The major moves only when a caller's with: would break

Each version SHALL be the one timber's publish names under `cliff.toml`
from the commits since the newest release tag: a breaking change moves
the major, a feature the minor, a fix the patch, and any other makes a
prerelease of the next patch. A commit that removes an action's input,
makes one required or adds a required input SHALL be marked breaking.
One that moves the pin to another timber SHALL be a feature. No other
SHALL be marked breaking.

#### Scenario: A new timber release

- **WHEN** the newest release is `1.2.3`, and `feat(action): install timber 0.19.0` is the one commit since that touches the component
- **THEN** the version is `1.3.0`

#### Scenario: An input removed

- **WHEN** the newest release is `1.3.0`, and `feat(action)!: remove the input signer` lands
- **THEN** the version is `2.0.0`

#### Scenario: An optional input added

- **WHEN** the newest release is `1.3.0`, and `feat(action): add the input timeout, with a default` is the one commit since that touches the component
- **THEN** the version is `1.4.0`

#### Scenario: A fix

- **WHEN** the newest release is `1.3.0`, and a `fix(action)` commit is the one commit since that touches the component
- **THEN** the version is `1.3.1`

#### Scenario: Housekeeping alone

- **WHEN** the newest release is `1.3.0`, and only `chore(action)` and `test(action)` commits since touch the component
- **THEN** the version is a prerelease of `1.3.1`

### Requirement: A release is a tag and its major tag

timber's publish SHALL push the tag `v<version>`, naming the commit that
main landed (`a-versions-tag-names-the-commit-that-main-landed`).
`v<major>` SHALL name the version of that major that `beta` holds. No
other tag SHALL move.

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

### Requirement: A release has a GitHub release

timber's `github_release` installation on `beta` SHALL make the GitHub
release of each version that `beta` takes as a draft, with the version's
notes and no asset, in the apply that sets `v<major>`. It SHALL make
none for a version that `beta` has not taken, so none for a prerelease,
which beta does not take.

#### Scenario: Release notes

- **WHEN** `beta` moves to `1.3.0`, and GitHub holds `v1.3.0` and no release of it
- **THEN** the GitHub release `v1.3.0` exists as a draft, titled `v1.3.0`, its text the version's notes

#### Scenario: A prerelease

- **WHEN** main's publish names a prerelease of `1.3.1`, and beta does not take it
- **THEN** no GitHub release is made for its tag

#### Scenario: A follow that failed

- **WHEN** main's publish names `1.3.0`, and the follow of it fails
- **THEN** no GitHub release of `v1.3.0` is made until `beta` takes `1.3.0`

#### Scenario: The job run again

- **WHEN** the installation's apply runs again for `1.3.0`, whose draft exists
- **THEN** it makes no second release, and the draft stays a draft

#### Scenario: A release a maintainer published

- **WHEN** a maintainer has published `v1.3.0`'s draft, and the installation's apply runs again for `1.3.0`
- **THEN** the release stays published

### Requirement: The release file pins one timber release

`action/release.json` SHALL name one timber release by its tag on
`github.com/boomdrivedev/timber`, a version's `v<major>.<minor>.<patch>`
or a stuck release's fix build's `timber-<commit>`
(`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build`), and
the SHA-256 of its `timber-x86_64-linux.tar.gz`,
`timber-aarch64-linux.tar.gz` and `timber-aarch64-darwin.tar.gz`, on main
and at each commit that main lands.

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

#### Scenario: A version with no darwin asset

- **WHEN** the pin is moved to timber `v0.19.0`, whose release carries both Linux assets and no `timber-aarch64-darwin.tar.gz`
- **THEN** the move fails naming `v0.19.0` and `timber-aarch64-darwin.tar.gz`, and `action/release.json` is unchanged

#### Scenario: A fix build with no prerelease

- **WHEN** the pin is moved to `timber-0000000`, which has no prerelease
- **THEN** the move fails naming each of the three assets and its 404, and `action/release.json` is unchanged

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

### Requirement: timber-action is one component of timber's policy

`.config/timber.toml` SHALL declare one component, `timber-action`, with
the tag prefix `v` and no outputs. Its paths SHALL be `action.yml`,
`*/action.yml` and `action/**`.

#### Scenario: A landing of the README alone

- **WHEN** a landing changes `README.md` alone
- **THEN** timber's publish names no version of `timber-action`, and pushes no tag

#### Scenario: A landing that changes the action

- **WHEN** a landing changes `action/src/run.ts`
- **THEN** timber's publish names a version of `timber-action`, under the prefix `v`

#### Scenario: The draft's installation

- **WHEN** `.config/timber.toml` is read
- **THEN** it installs `github` of `timber-action` on `beta` with `runs = { ci = "github-actions" }` and the target `github_release` naming `credential = "timber-action-releases"`, `assets = []` and `draft = true`

### Requirement: git-cliff names each version and makes no release commit

`cliff.toml` SHALL give timber's publish the rule that names each
version from the Conventional Commits since the newest tag
`v<major>.<minor>.<patch>` that the landed commit reaches. Its
`[changelog]` SHALL name no output, so the action takes no release
commit (`a-release-commit-is-an-option-that-writes-only-git-cliffs-outputs`).

#### Scenario: A version named

- **WHEN** timber's publish names a version of `timber-action`
- **THEN** it commits nothing to the tree, and the version's tag names the commit that main landed

### Requirement: Each action installs the timber that the file names

Each action of the tree SHALL install the timber release that
`action/release.json` names at its commit. The file is the actions' pin
of timber, never the action's version
(`no-file-of-a-tree-carries-a-version`).

#### Scenario: The two actions at one commit

- **WHEN** a job runs the root's action and another runs `push/action.yml`, both at one commit
- **THEN** each installs the timber release that the file names at that commit

### Requirement: The major tag follows beta

The apply of the `github_release` installation on `beta` SHALL set
`v<major>` to the version's commit. A move of `beta` back SHALL move it
back, and a version of another major SHALL leave it where it is (the
person's card `req_c55cb4cfed7a4c6181e8`, GitHub releases from beta,
which departs from the accepted
`a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@d3a5f19da9b7`,
whose installation follows `stable`).

#### Scenario: A version of the next major

- **WHEN** `beta` moves from `1.3.0` to `2.0.0`
- **THEN** the apply sets `v2` to `v2.0.0`'s commit, and `v1` still names `v1.3.0`'s

### Requirement: Main reaches the first release

Main SHALL reach `v1.0.0`, so timber's publish counts each version from
a tag of the action's own.

#### Scenario: The first tag

- **WHEN** main's history is read
- **THEN** the commit that `v1.0.0` names is in it

### Requirement: No workflow publishes a release

No workflow SHALL publish a release, and no job SHALL make one by a step
of its own: a maintainer's publish of the draft only lists it in the
Marketplace (`marketplace-action`, and the person's card
`req_c55cb4cfed7a4c6181e8`).

#### Scenario: The workflows

- **WHEN** the workflows under `.github/workflows` are read
- **THEN** none publishes a release, and none holds a step that makes one beside timber's action

### Requirement: The policy's signer is main's workflow

The policy's signer `main` SHALL be the workflow identity of
`.github/workflows/timber.yml` on `main`, which claims provenance and
promotions.

#### Scenario: The signer

- **WHEN** `.config/timber.toml` is read
- **THEN** its signer `main` names `.github/workflows/timber.yml@refs/heads/main`, with the kinds `provenance` and `promotion`

### Requirement: The policy installs the draft on beta

The policy SHALL install `github_release` on `beta`, applied by
`github-actions`, with no asset, `draft = true` and the credential
`timber-action-releases` (the person's card `req_c55cb4cfed7a4c6181e8`,
GitHub releases from beta).

#### Scenario: A version that beta takes

- **WHEN** `beta` takes `1.3.0`
- **THEN** the installation's apply runs in GitHub Actions, and makes its release a draft with no asset

### Requirement: Main's one timber workflow publishes each landing

`.github/workflows/timber.yml` SHALL be the workflow `timber init
actions` writes from the policy: one job, `timber`, whose one step is
timber's action, run on each push of `main` and on the cloud's dispatch.
While timber's releases are stuck, the step SHALL name, by its full hash,
a commit of timber-action's main that takes no input `registry` and
installs timber's fix build. No other line SHALL differ from timber's
file, and no line SHALL read the variable `TIMBER_REGISTRY`.

#### Scenario: A landing that changes the action

- **WHEN** sluice lands a commit that changes `action/src/run.ts` on main
- **THEN** the job `timber` runs timber's action, which publishes that commit and tags its version on it

#### Scenario: The job's one step

- **WHEN** `.github/workflows/timber.yml` is read
- **THEN** `timber` holds the one step `uses: boomdrivedev/timber-action@<commit>`, whose `action.yml` at that commit declares no `registry`, the step gives `drive` and `credentials` alone, no other workflow is under `.github/workflows`, and no job installs timber or runs a timber command

#### Scenario: The beta's dispatch

- **WHEN** the cloud dispatches `timber.yml` with `environment: github` and `channel: beta` after `beta` moves to `1.3.0`
- **THEN** the job reads the secrets of the GitHub environment `github` alone, and timber's action applies the `github_release` installation, which leaves `v1.3.0`'s release a draft and sets `v1`

#### Scenario: The stable's dispatch

- **WHEN** `stable` moves to `1.3.0`
- **THEN** the cloud dispatches no apply of the installation `github`, which follows `beta`, and `v1` stays where `beta`'s apply set it

#### Scenario: Timber's file but one line

- **WHEN** `timber init actions` writes the workflow from the policy at main's landed head, and the step's `uses:` line, with the comment above it, is put back to `uses: boomdrivedev/timber-action@v1`
- **THEN** the file is the same, byte for byte
