# Tasks

## 1. The pin

- [x] 1.1 Check that `timber-09e0fce` writes only store versions that production's cloud speaks: timber at `09e0fce` pins `boomdrivedev/schemas` at a set that production speaks, and production's newest set holds each version it writes unchanged and marked `stable`.
- [x] 1.2 Take main's reader of the release file into `action/src/release.ts`, and main's `assetUrl` into `action/src/install.ts`. `action/scripts/pin.ts` takes the tag, by main's `timberTag`.
- [x] 1.3 Run `devenv shell -- node action/scripts/pin.ts timber-09e0fce`, and check each digest against the file GitHub serves at `releases/download/timber-09e0fce/` and against its `SHA256SUMS`. Commit as a `feat`.

## 2. The workflow and the words

- [ ] 2.1 `.github/workflows/timber.yml`'s step names the pin's commit `22b24e1e46309dee473efd45a7f132b746db974c` by its full hash, and its comment says why.
- [ ] 2.2 `.config/timber.toml`'s comment and the README cite `a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@d3a5f19da9b7`, and the README names the pin and its tag form.
- [ ] 2.3 `devenv shell -- moon run ':#check-static' action:test action:test-seam` passes; no task reads Markdown (`no-task-reads-markdown`).
