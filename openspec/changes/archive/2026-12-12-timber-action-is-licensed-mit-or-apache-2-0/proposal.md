# Proposal

## Why

Each tool of the family is licensed MIT OR Apache-2.0, and each user
chooses one of the two licenses
(`each-tool-is-licensed-mit-or-apache-2-0@8a2fd4e35b19`). timber-action's
tree carries the MIT license alone, in `LICENSE`, under a copyright line
that names "agentplot", which breaks
`each-tools-copyright-line-names-madswan-llc@f5f6a713e4c7`. No file of
timber-action's says that a contribution comes in with a Developer
Certificate of Origin sign-off
(`a-contribution-comes-in-with-a-dco-sign-off@5e27eb48c1c2`). No gate
reads the license of a dependency, so the first package that the
action's npm tree takes under GPL-3.0, or with no license, could bind
timber-action's license unseen
(`a-tools-dependencies-leave-its-license-free@76620f367e51`).

boom made this change first, and the family's other tools took it. This
change takes boom's two license files, its contribution terms and its
list of licenses. timber-action has no crate for cargo-deny to read: its
action is TypeScript under npm
(`timber-runs-an-environments-apply-as-a-github-action`, proposed), so
its check reads npm's lockfiles
(`timber-actions-license-check-reads-each-package-lock-with-jq`,
proposed).

## What Changes

- `LICENSE` becomes `LICENSE-MIT`, the MIT license under the line
  `Copyright (c) 2026 MadSwan LLC`, 2026 the year of the tree's first
  commit; `LICENSE-APACHE` holds the Apache License, Version 2.0, as the
  Apache Software Foundation gives it. Both are boom's files byte for
  byte, and `treefmt.nix` excludes both by name.
- The README's license section names the two licenses and MadSwan LLC,
  and `CONTRIBUTING.md` states the Developer Certificate of Origin 1.1,
  byte for byte boom's, and `git commit -s`.
- `check-licenses.sh` reads, with jq, the license of each package that a
  tracked `package-lock.json` resolves, as an SPDX expression against the
  family's list, and the license that each tracked `package.json`
  states, which is `MIT OR Apache-2.0`. `root:licenses` runs it, tagged
  `check-static`, so each branch's gate runs it.
  `root:licenses-cases` runs its cases, tagged `check-fast`.
- Shell comes into the tree: shfmt formats it under treefmt, and
  `root:lint-shellcheck` lints it, tagged `check-static`. devenv.nix pins
  jq 1.8.2 and shellcheck 0.11.0, each asserted of nixpkgs' build
  (`tools-at-their-pinned-versions@274efe1244ff`).

## Capabilities

### New Capabilities

- `dependency-licenses`: the gate fails a package of timber-action's npm
  tree whose license would bind timber-action's, and a `package.json`
  that states another license than timber-action's.

### Modified Capabilities

None.

## Impact

- `LICENSE` to `LICENSE-MIT`, `LICENSE-APACHE`, `README.md`,
  `CONTRIBUTING.md`, `CLAUDE.md`.
- `check-licenses.sh`, `check-licenses-cases.sh`, `moon.yml`,
  `.moon/workspace.yml`, `devenv.nix`, `treefmt.nix`.
- The tree has no manifest yet: no `package.json`, no Cargo manifest and
  no Nix package. The action's `package.json`, which
  `timber-runs-an-environments-apply-as-a-github-action` brings, states
  `"license": "MIT OR Apache-2.0"`, and `root:licenses` fails it
  otherwise.
- `.claude/skills/openspec-*`, OpenSpec's own skills as the pinned
  openspec writes them, keep the `license: MIT` that OpenSpec gives them.

## Out of scope

- The action's packages. `root:licenses` reads them once
  `timber-runs-an-environments-apply-as-a-github-action` tracks
  `action/package-lock.json`. Until a lockfile is tracked, the tree
  resolves no dependency, and the task passes.
- A package whose lockfile entry names no license. It fails, and the
  change that brings it decides how its license is read.
