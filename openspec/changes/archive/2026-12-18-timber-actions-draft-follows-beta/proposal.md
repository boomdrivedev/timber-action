# Proposal

## Why

No member can sign a move of `stable` yet, so the `github_release`
installation on `stable` never applies: no draft is made and `v<major>`
never moves. The person, 2026-12-18: "Why don't we just fucking publish
a release for each beta? I don't get why it has to go to stable". The
proposed decision
`a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@ae270a3437b9`
moves the installation to beta: each version that beta takes gets a
draft and moves `v<major>`, and a maintainer's publish only lists it in
the Marketplace. stable stays as
`beta-takes-each-landing-and-stable-waits-where-others-take-it` says.

## What Changes

- `.config/timber.toml` installs `github` of `timber-action` on `beta`,
  with `draft = true`, no asset and its credential as before.
- `v<major>` names the version of its major that beta holds; a move of
  beta back moves it back.
- Each version that beta takes gets its draft. beta takes releases
  alone, so a prerelease gets none.
- The cloud's dispatch of `timber.yml` for the installation names
  `channel: beta`.

Out of scope, each waiting on a later change: the credential, which
stays `timber-action-releases` in the job's `TIMBER_CREDENTIALS` until
design settles whether the job's own token can move `v<major>`; the
step's commit, which moves to the bolt's commit that pins timber
`0.21.0` once timber's GitHub release of it exists; and `@v1` in the
step, once `v1` installs timber `0.21.0` or later.

## Capabilities

### New Capabilities

### Modified Capabilities

- `action-release`: the draft and `v<major>` follow beta instead of
  stable.

## Impact

- `.config/timber.toml`, `README.md` and `openspec/specs/action-release`.
- `v<major>` moves with beta, before any person lists the release.
