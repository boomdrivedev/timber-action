# Proposal

## Why

`publish.yml` publishes each landing and then, in a second job, makes a
draft GitHub release by a step of its own, and `major-tag.yml` moves
`v<major>` by a step of its own when a maintainer publishes the draft.
The accepted decisions take both away. Every merge and each deploy runs
one workflow, `timber.yml`, that `timber init actions` writes
(`every-merge-and-each-deploy-runs-one-timber-workflow@9bd399a55c1e`).
timber's `github_release` installation on `stable`, with `draft = true`,
makes each release's draft and sets `v<major>` in the same apply
(`a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@c5e6f8e4d972`,
`timbers-action-is-a-github-marketplace-action@20db3a7d24d9`). timber
v0.20.2 and its fix build `timber-2cbefac` carry both features.

## What Changes

- **One workflow, timber's.** `.github/workflows/timber.yml` is the file
  `timber init actions` writes from the policy. Its one job's one step
  is timber's action. `publish.yml` and `major-tag.yml` go, with
  `action/scripts/major.ts` and the major tag's rule in
  `action/scripts/version.ts`, which only `major.ts` reads.
- **The step runs the fix build until timber's next release.** The
  released action, `@v1`, installs timber `0.18.0`, which has no `draft`
  key, no `init actions` and a publish that runs moon. timber's releases
  are stuck, and v0.20.2 has no GitHub release to download. So the step
  names timber-action's main `ac1f566` by its full hash, which installs
  timber's fix build `timber-2cbefac`, checked by digest, as timber's
  own publish does
  (`a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build@dead0e25f435`,
  points 4 and 5). That action still requires `registry`, so the step
  names `registry: ${{ vars.TIMBER_REGISTRY }}`, which timber's file
  does not write. These are the two lines that differ from what timber
  writes.
- **stable makes the draft and sets `v<major>`.** `.config/timber.toml`
  installs `github_release` on `stable` for the component
  `timber-action`, applied in CI, with `draft = true`, no assets, and
  the credential `timber-action-releases`. beta takes each landing, and
  stable waits for a person's approval. stable holds release versions
  alone, so no prerelease gets a draft.
- **The signer is timber.yml's.** `[signers.main]` names the identity
  of `.github/workflows/timber.yml` on `main`.
- The README's release section says that stable's apply makes the
  draft and sets `v<major>`, and that a maintainer's publish lists the
  draft and moves no tag.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `action-release`: the major tag follows `stable`; timber's
  `github_release` installation on `stable` makes each release's draft;
  the policy names that installation and timber.yml's signer; and
  `timber.yml`, as `timber init actions` writes it with the fix build's
  action, publishes each landing.

## Impact

- New: `.github/workflows/timber.yml`.
- Changed: `.config/timber.toml`, `action/scripts/version.ts` and its
  tests, `action/moon.yml`, `README.md`.
- Removed: `.github/workflows/publish.yml`,
  `.github/workflows/major-tag.yml`, `action/scripts/major.ts`.
- Callers: no input or output of either action changes.
- Maintainers: a maintainer approves `stable`'s move and then publishes
  the draft with the Marketplace chosen. Nobody moves `v<major>` by
  hand.

## Out of scope

These wait on work outside this change:

- **The released action.** A later commit names `@v1` in the step again,
  as `timber init actions` writes it, once `v1` installs a timber
  release that carries `init actions` and `draft`. That waits on a
  timber release with archives on GitHub, and on a timber-action
  version that pins it.
- **The registry input.** timber-action's action at `ac1f566` requires
  `registry`, where `timber-binds-the-registry-of-the-checkouts-drive@91e962547a77`
  has the job learn its registry at sign-in. A later change of the
  action takes the input away, and then the step names none.
- **The installation's GitHub environment.** timber's setup makes the
  environment `github` with the secret `TIMBER_CREDENTIALS`, a line
  `timber-action-releases=<token>` for a token that writes the
  repository's releases and tags
  (`timbers-setup-makes-each-installations-github-environment@49ba9b5f7d96`).
  ops sets it, with the variables `TIMBER_DRIVE` and `TIMBER_REGISTRY`.
- **main's own line.** This change lands on the bolt
  `bolt/timber-actions-release-tags-a-commit-that-main-landed`. main
  holds `release.yml` and `major-tag.yml` of the older release, and the
  bolt's landing on main takes main in.
