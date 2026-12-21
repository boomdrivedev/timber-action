# Proposal

## Why

`cache-push`'s requirement "The push installs timber as the root action
does" holds the scenario "The push action used at main": main's release
file names `0.0.0`, so the push step fails. With the pin
(`timber-actions-release-tags-a-commit-that-main-landed`), main's
`action/release.json` names a timber release, so the scenario no longer
holds. That change amended the same scenario of `timber-install`, "A
tree that names no timber release installs nothing", but `cache-push`
came to main beside it, and the bolt's merge of main took it in
unamended. `timber-install`'s scenario of main names a literal timber
version, so each move of the pin would need a spec change.

## What Changes

- **The push action at a commit from before the pin.** The scenario
  that refuses a release file naming `0.0.0` names a commit from before
  main pinned timber, `b086a8d`, whose tree holds the push action and
  names `0.0.0`.
- **Each action at main installs the commit's pin.** The scenario "The
  push action used at main" of `cache-push` and the scenario "The action
  used at main" of `timber-install` say that the action installs the
  timber that the commit's `action/release.json` names, checked by that
  file's digests. Neither names a timber version, so the next move of
  the pin needs no spec change.

No code changes: the push action reads the release file through
`readRelease`, which installs the pinned timber and refuses `0.0.0` as
the root action does.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cache-push`: the requirement "The push installs timber as the root
  action does" splits its scenario of main into one at a commit from
  before the pin, which fails, and one at main, which installs the
  timber that the commit's `action/release.json` names.
- `timber-install`: the requirement "A tree that names no timber release
  installs nothing" has its scenario "The action used at main" say that
  the action installs the timber that the commit's
  `action/release.json` names, in place of a literal timber version.

## Impact

- `openspec/specs/cache-push/spec.md` and
  `openspec/specs/timber-install/spec.md` alone. No code, test, workflow
  or README changes.
- No new rule or decision: the change carries `timber-install`'s
  amendment to the push action, under `action-release`'s requirement
  "The release file pins one timber release", which says that each action
  of the tree installs the timber that the file names.

## Out of scope

Nothing waits on a later change. Every other requirement and scenario
of both capabilities holds as it is.
