# Verify

The work meets each requirement and scenario of the change's specs, read
in the code and its tests. Every task is done and the change is valid.
The merge queue's run exited 0 but ran no check in this place, and this
stage ran no test.

## Checks

`sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names`,
once, on `e2e59a9`, against the bolt at `9e8f6c3`, exited 0 and printed:

```text
left out: #check-static runs only in forge
left out: #check-openspec runs only in forge
ran nothing: every required check runs only in a pool
```

So this stage has no result of its own for format, lint, typecheck or
`check-openspec`: the pool `forge` runs them at the merge. Neither
required check runs a test. That the tests pass rests on the apply
stage's runs, which the ticked tasks name, 6.3 for the whole of them.

## OpenSpec

- `openspec instructions apply --change timbers-action-signs-in-to-githubs-registry-too --json`:
  `state` is `all_done`, each of the 17 tasks done.
- `openspec validate timbers-action-signs-in-to-githubs-registry-too --strict`:
  "Change 'timbers-action-signs-in-to-githubs-registry-too' is valid".

## Requirements and scenarios

"Held by" names the test that states the behaviour. It was read, not run.
Each test named in quotes below begins `GitHub's registry: `, but where
"the older test" stands.

### github-registry-login

**Each run signs in to GitHub's registry with the job's own token.** Met.
`registryLogins` in `action/src/github-registry.ts` gives `ghcr.io` the
runner's `GITHUB_ACTOR` with `github-token` where the sign-in's host is
another one, and `run.ts` writes it before any target's run, so no event
differs. The log's line is printed after the one that names the registry.

- An account on the cloud's own registry, and each event: held by "an
  account on the cloud's own registry logs in to ghcr.io alone, on a
  dispatched apply, a dispatched follow, a push and a deleted branch",
  which looks at each run of timber and counts the log's line.
- An account on another outside registry: held by the older test "the
  sign-in's registry is the one the bindings and the login name".

**An account on GitHub's registry has one login.** Met.

- Both registries are the same one: held by "an account on ghcr.io has the
  one login and the log that it had". That a failure gains nothing is held
  by "no other failure gains the line".

**An older version is read where it was published.** Met, as far as the
action goes: timber is a stand-in in these tests, refused by the old store
unless it finds the job's login. The read by timber itself on GitHub is the
proof that design.md leaves to a person.

- A move of a channel: held by "a push's follow moves a channel off a
  version published to ghcr.io", with the bindings on
  `registry.timber.dev` alone.
- An apply of an older version: held by "an apply of an older version reads
  it from ghcr.io, for an account on the cloud's own registry", with the
  real profile, at the version's revision.

**A failure on GitHub's registry says what the job's token reads.** Met.
`run()` adds the line in the one place that prints the failures of a
target's run.

- A package of another repository: held by "a refusal there says what the
  job's own token reads", for a follow and an apply, the outputs timber's
  own.
- A failure of another store, and two failures: held by "no other failure
  gains the line".

### apply-run

**The action writes the registry's login for the run.** Met.
`writeDockerConfig` takes the list of logins, and writes one file with the
mode `0600` in a folder with the mode `0700`. The three scenarios are held
by the tests named above, and by "two logins stand under their two hosts,
in one file with mode 0600".

### run-inputs

**The action's inputs.** Met. `action.yml` declares `github-token`, not
required, with the default `${{ github.token }}`, held by "the root
action's github-token is not required and is the job's own token". The
other defaults are as they were.

- A checkout's token of its own: the tests of `run.test.ts` give `token`
  and `github-token` two values. "the job's own token is in its mask and
  the Docker configuration alone" holds that the checkout never gets the
  second.

**The job's own token is not empty.** Met. `readInputs` refuses it right
after an empty `token`, before the sign-in, held by the case
`no-github-token` and its snapshot. Each other case keeps its words.

### credential-files

**Each value is masked before anything is printed.** Met. `run.ts` asks for
the mask of `github-token` with the others, before the sign-in. Held by the
older test "an apply answered ok sets the outputs, and the step succeeds",
whose first four lines are the masks. The runner replaces a masked value.

### marketplace-action

**The README says what the job's own token reads.** Met.

- An account that has moved: the bullet of `packages: write` says to keep
  it whichever registry the account has, and why.
- A version of another repository: "Older versions on GitHub's registry"
  names "Manage Actions access" and the role to give. The table of inputs
  says that no step gives `github-token`.

## The rest of the change

- No commit touches `.github/workflows/`, `action/release.json`, `push/`,
  `system.ts`, `node-system.ts` or `cache-run.test.ts`. The push action
  gives `writeDockerConfig` a list of its one login.
- Each modified requirement keeps every scenario that it has in
  `openspec/specs/`, with the words changed only where the behaviour is.
