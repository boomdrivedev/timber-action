# Tasks

## 1. Each action's scenarios of main

- [x] 1.1 Check that the delta's scenarios hold of the code. `action/src/run.ts` and `action/src/cache-run.ts` each read the release file through `readRelease` of `action/src/release.ts` before their first download, and `readRelease` refuses `0.0.0` with the words the scenarios name. `git show b086a8d76c96fe191a9bb26cb4c61a6ac793c6b3:action/release.json` names `0.0.0`, and `git ls-tree b086a8d76c96fe191a9bb26cb4c61a6ac793c6b3 push/action.yml` names the push action. Check that `devenv shell -- moon run action:test` passes: `release.test.ts` holds that main's file names a timber release with a SHA-256 for both Linux assets and that `0.0.0` is refused, and `run.test.ts` and `cache-run.test.ts` run timber from the asset that the release file's digest checks. No moon task reads a scenario against a commit.
- [x] 1.2 Check that neither scenario of main names a timber version: `grep -n '0\.18\.0' openspec/changes/the-push-action-at-main-installs-the-pin/specs/*/spec.md` prints only `cache-push`'s scenario "A release on an x86_64 runner", which this change does not touch. No moon task reads Markdown.
- [x] 1.3 Validate the change. Check that `devenv shell -- openspec validate the-push-action-at-main-installs-the-pin --strict` and `devenv shell -- openspec validate --all --strict` pass. The change decides nothing new, so it proposes no claim to Boom: it carries `timber-install`'s amendment of "A tree that names no timber release installs nothing" to the push action.

## Workflow follow-up

- Archive the change with `devenv shell -- openspec archive the-push-action-at-main-installs-the-pin --yes`, and check that `openspec/specs/cache-push/spec.md` and `openspec/specs/timber-install/spec.md` hold the scenarios of the deltas and `devenv shell -- openspec validate --specs --strict` passes.
