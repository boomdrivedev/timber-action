# Tasks

## 1. The runners and the pin

- [ ] 1.1 Take main's `machine.ts` from `14f2f76`, with its `setup.ts`, `setup-pins.ts` and `setups.json` for proto's darwin asset, and check proto `v0.63.1`'s darwin digest against the file GitHub serves and its `.sha256`. Verified by `action:test`.
- [ ] 1.2 `pin.ts`, `digestsOf`, `renderRelease` and `pinFindings` take each asset that `machine.ts` names. Verified by `action:test` and `action:release`.
- [ ] 1.3 Run `devenv shell -- node action/scripts/pin.ts timber-e6edd1c`, and check each digest against the file GitHub serves at `releases/download/timber-e6edd1c/` and against its `SHA256SUMS`. Commit as a `feat`. Verified by `action:release`.

## 2. The workflow and the words

- [ ] 2.1 `.github/workflows/timber.yml`'s step names the pin's commit `180eb24fe957c45a96aac51b806f612c736c0033` by its full hash, and its comment says why. No moon task reads the workflow's step; checked by reading it.
- [ ] 2.2 The README says each action runs on macOS on ARM64, and names the pin, its three assets and pin.ts's downloads. No task reads Markdown (`no-task-reads-markdown`).
- [ ] 2.3 `devenv shell -- moon run ':#check-static' action:test action:test-seam` passes.
