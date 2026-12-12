# Tasks

Work in the place on `chore/timber-action-is-licensed-mit-or-apache-2-0`,
cut from `bolt/timber-action-is-licensed`. Every command runs inside the
devenv shell. The license files, the contribution terms and the list of
licenses are boom's.

## 1. The licenses

- [x] 1.1 `LICENSE` becomes `LICENSE-MIT`, the MIT license under the line `Copyright (c) 2026 MadSwan LLC`, and `LICENSE-APACHE` holds the Apache License, Version 2.0, each byte for byte boom's; `treefmt.nix` excludes both by name. The tree has no manifest to state the license. Check: `moon run root:format`.

## 2. The licenses of the npm tree

- [x] 2.1 devenv.nix puts jq 1.8.2 and shellcheck 0.11.0 in the shell, each asserted of nixpkgs' build; `treefmt.nix` formats shell with shfmt; `root:lint-shellcheck` runs shellcheck over every tracked `*.sh`, tagged `check-fast` and `check-static`. Check: `moon run root:format root:lint root:lint-shellcheck`.
- [x] 2.2 `check-licenses.sh` reads each tracked `package-lock.json` and `package.json` as `dependency-licenses` says, against boom's list. `root:licenses` runs it, with its inputs each `package.json` and `package-lock.json` outside `node_modules/` and what git ignores, tagged `check-fast` and `check-static`. Check: `moon run root:licenses` passes on the tree, which tracks no package file.
- [x] 2.3 `check-licenses-cases.sh` holds the cases of `dependency-licenses`, and `root:licenses-cases` runs it, tagged `check-fast`. Check: `moon run root:licenses-cases` passes, and fails with a copy of `check-licenses.sh` whose list holds GPL-3.0-only.
- [x] 2.4 The decision that the check reads each lockfile with a jq script of the tree's own is proposed to Boom, `timber-actions-license-check-reads-each-package-lock-with-jq`, caused by `a-tools-dependencies-leave-its-license-free`. Check: `boom show timber-actions-license-check-reads-each-package-lock-with-jq` lists the proposed version. No moon task runs a proposal.

## 3. The words

- [x] 3.1 The README's license section names the two licenses and MadSwan LLC; `CONTRIBUTING.md` states the Developer Certificate of Origin 1.1 and `git commit -s`; `CLAUDE.md` and `.moon/workspace.yml` name `root:licenses` among the static tasks. Check: `moon run root:format`. No task reads Markdown for its words (`no-task-reads-markdown`), so the README and CONTRIBUTING.md are read against boom's by hand.

## 4. The spec and the checks

- [x] 4.1 `dependency-licenses` as this change gives it. Check: `openspec validate --all --strict`; no moon task validates the specs.
- [x] 4.2 The checks of the projects this change touches: `moon run ':#check-static' root:licenses-cases`.
