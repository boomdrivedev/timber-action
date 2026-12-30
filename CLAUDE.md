# timber-action

The GitHub Action that runs one of timber's environment applies from a
GitHub workflow. timber is boomdrivedev/timber; its claims are in Boom,
`boom query --repository timber`, and this repository's are
`boom query --repository timber-action`.

## The family

This tool works with the others of the Boomdrive family: sluice (the
merge queue), Flume (places and their agents), Boomdrive (the runner),
timber, weir and boom. Before designing or fixing a behavior here, look at
how timber and the related tools do the same thing, in their code and
their claims, and reconcile rather than diverge.

## Specs

A fix or a chore that changes what a spec in `openspec/specs/` states
edits that spec's text in the same commit as the fix. It writes no
OpenSpec change: no proposal, no design, no tasks and no archive. The
person, 2026-12-18: "It just seems ridiculous to write an OpenSpec
change for what amounts to one tiny config version fix".

An OpenSpec change stays the way a change, new behaviour designed as
one, alters the specs: a proposal, a delta spec, and tasks, validated
with `sluice exec main -- check-openspec` and archived with
`openspec archive`.

OpenSpec's skills and commands under `.claude/` are tracked as the
OpenSpec `devenv.nix` pins writes them, and written again when its pin
moves.

## Structure

The drawing of what runs here and what it keeps is `structure/timber-action.c4`.
A box or an arrow changes in the commit that changes its code.

## Landing

Work lands on main only through sluice: work on a worktree branch and
`sluice submit main`. Never push to main. sluice's gate on every branch
requires `check-static`, each project's format, lint and typecheck,
with `root:licenses`, the licence of each package that a tracked
`package-lock.json` resolves and of each `package.json`, and
`check-openspec`, the root's `openspec`: plugin-openspec's program
`check-openspec`, pinned in `devenv.yaml`, over the specs and each open
change, validated as it would archive:
`devenv shell -- moon run ':#check-static' ':#check-openspec'`. A
merge runs both in the pool `forge` alone, on GitHub's runner through
sluice's action, so each merge proves that action. `sluice.yml` and `sluice-pr.yml` are what
`sluice init actions --force` writes from `.config/sluice.toml`, whose
`[pools.forge]` names the action's version in `action`. A broken version
named there stops this repository's own merges, so it takes a new one
only after another repository has had a signed run with it. Run every
repository tool through the shell, `devenv shell -- <command>`.

## Licence

timber-action is MIT OR Apache-2.0, under MadSwan LLC's copyright line,
and each commit of a contribution carries a DCO sign-off
(CONTRIBUTING.md). Each `package.json` states `"license": "MIT OR
Apache-2.0"`. A dependency's licence joins `check-licenses.sh`'s list only
in the change that brings the package that needs it.

## Commits

Stage by pathspec and commit the paths you wrote: `git add <paths>`, then
`git commit -m "<subject>" -- <paths>`. Never `-a`, never `add .`.
Conventional Commits subjects, scope the part of the tree touched. A
commit's type names the action's next version (CONTRIBUTING.md): one
that removes an action's input, makes one required or adds a required
input is breaking (`!`), one that moves the pin to another timber or adds
an input with a default is a `feat`, a fix of the action's run is a
`fix`, and any other makes a prerelease.
