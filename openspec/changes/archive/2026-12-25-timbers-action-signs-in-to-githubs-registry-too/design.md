# Design

## Context

See proposal.md for why. The code was read on 25 December 2026 at
`9e8f6c3`, which holds timber-action's main `00c517a`, and timber's at the
tag `v0.24.6`, which `action/release.json` names.

Boom's newest version of each claim that this design rests on is
accepted: `an-outside-registry-is-reached-with-the-callers-own-credential@14d68377cccb`,
`timber-binds-the-registry-of-the-checkouts-drive@0530fb986adc`,
`a-published-version-stays-where-it-was-published@34e1ca977684`,
`a-change-of-registry-takes-effect-at-the-next-publish@c11693ac8bd2` and
`an-attestation-is-kept-only-beside-its-digest@15a33c196a2f`.

### How the run logs in today

`run.ts` gives `writeDockerConfig` one login or none: the sign-in's host
with `registry-username` and `registry-password`, or an empty `auths`
where the answer is `hosted`. timber reads a registry's credential from
that file alone, by the registry's host
(`crates/timber/src/profiles/store/registry/client.rs`, `credential`).
Where the file names no host, timber asks with no login, so it reads a
public package and is refused a private one.

### Which commands read an older version

An account's drive binds no store for reading. timber opens the store that
each version's record names (`crates/timber-core/src/stored.rs`,
`crates/timber/src/profiles/store/recorded.rs`). For an account that has
moved from `ghcr.io` to another registry:

| Run | Command | Reaches `ghcr.io` |
|---|---|---|
| A push | `publish` | Never. It writes and reads in the sign-in's registry. It learns that a component is unchanged from the drive's records (`publish.rs`, `published`). |
| A push | `follow <version>` | Yes, on each move. The version is new, but the follow then walks the channel's whole chain, and reads each older version's claims where that version is, and attaches a claim that is missing there (`promotion.rs`, `mirror`). |
| A dispatch of an after channel | `follow` | Yes: the version that the installations report may be an older one, and the walk of the chain is the same. |
| A dispatch of an environment | `status` | Never. It reads the drive's records alone. |
| A dispatch of an environment | `verify` | Yes, where the installation should run an older version. |
| A dispatch of an environment | `apply` | Yes, where the channel's head is an older version: it judges the version there, its target reads it there, and its report is attached there. The target `github_release` also reads the version that GitHub marks latest. |
| A deleted branch | `close` | Not known. `v0.24.6` has no such command. It gets the same login. |
| The push action | `push --left` | Never. It binds the store that its input names, for cache entries alone, and reads no version. |

So a job needs more than a read. The claim of a move and the report of an
apply are written beside the version that they are about, which on
`ghcr.io` needs `packages: write`.

### What the job's own token reads on GitHub

GitHub links a package to the repository whose job first published it with
that job's token, and jobs of that repository then reach it. A package
that was published in another way, or by another repository, is reached
only where its settings give the repository a role under "Manage Actions
access", or where it is public. GitHub's registry takes the job's own
token and a classic personal token, and documents no other token.

timber opens a recorded registry for the checkout's own repository,
`<root>/<owner>/<name>`, so no command of `v0.24.6` reads another
repository's version by itself. Two cases still meet the limit: a version
of the same repository that a host published with a person's token, and an
adapter's tool that reads another repository's package with the run's
Docker configuration.

## Goals / Non-Goals

**Goals:**

- One rule for every event, with no choice for a workflow to make.
- An account on `ghcr.io` sees no difference, in the run or in the log.

**Non-Goals:**

- To judge whether a run will need an older version. The records that say
  so are read by timber, after the action writes the login.
- A credential for any other registry that the account has left.

## Decisions

### 1. The login is made in every job

The action writes `ghcr.io` into `auths` in each run whose sign-in names
another host. A new module, `action/src/github-registry.ts`, holds the
registry's host, the function that gives the run's logins from the
sign-in's answer, the inputs and the actor, and the words of decision 4.
`writeDockerConfig` takes a list of logins in place of one or none, and
the push action gives it a list of one.

Not taken: a login only where a record names `ghcr.io`. The action would
read timber's records before timber runs, a second reader of them.
Not taken: a login where a command was refused, and a second try. A follow
that stops part way has already moved a channel.

### 2. An input of its own holds the job's own token

`action.yml` gains `github-token`, with the default `${{ github.token }}`.
GitHub hands an action the job's token only through an input's default.
The input's description says that no step gives it. An empty one is
refused, as `token` is, right after it in `readInputs`.

Not taken: `token`. A caller gives it the token of a GitHub App or a
fine-grained token, so that a pushed tag starts other workflows, and
`ghcr.io` documents neither as a login.
Not taken: `registry-password`. A caller whose account has another
outside registry gives it that registry's password.

The username is the runner's `GITHUB_ACTOR`, the value that
`registry-username` defaults to, which a caller may give another value.

### 3. One host has one login

`auths` maps a host to one login. Where the sign-in's registry is on
`ghcr.io`, `registry-username` and `registry-password` stay the one login,
as today, and `github-token` is not used. A caller who gives a password
there chose it for that account's packages, old and new.

### 4. The action's words after a failure on GitHub's registry

timber's words name the store that refused, as `OCI registry
ghcr.io/<root>/<owner>/<name>` or `registry ghcr.io/<root>`, in both forms
of its errors. Where a failure's words hold `ghcr.io/`, and the run's
registry is on another host, the action adds one line to that failure:

> this run reads ghcr.io with the job's own token, which reads the
> packages that acme/web publishes: grant the job packages: write, and for
> any other package give acme/web a role under Manage Actions access in
> the package's settings on GitHub

`run()` adds it where it prints `failures`, so one place covers the apply,
the follow, the publish and the close. The outputs stay timber's own. A
verify that fails before an apply only prints why, and the apply then
meets the same refusal and fails with the line.

Not taken: the line only on a word such as `denied`. Those words are
GitHub's own, and it may change them. The line is true whichever way
`ghcr.io` failed.

### 5. The log names the second registry

After the line that names the sign-in's registry, the run prints:

> timber-action signs in to ghcr.io too, with the job's own token, for each
> version that was published there

A person who reads a run then sees that the login was made. Where both are
the same registry, no such line stands.

### 6. No seam gains an operation

The logins are one file, written with the mode `0600` by `writeFile`, as
today. The seam suite, `system.seam.test.ts`, already holds the fake and
the real profile to that. The run's own behaviour is proven in
`run.test.ts` with the fake, and in `apply.github.test.ts` with the real
profile, a stand-in timber that reads the Docker configuration, and a
fake GitHub on this machine.

### 7. No claim goes to Boom

`an-outside-registry-is-reached-with-the-callers-own-credential` already
says that a job reaches its forge's registry with its own token. The input,
the one login for each host and the words are construction of this action
(`boom-holds-an-invariant-or-a-decision-only-where-it-guides-other-work`).

## Risks / Trade-offs

- [The job's token is in the run's Docker configuration on an account that
  had an empty one] → It is the token that an account on `ghcr.io` has
  there today, in a file that the runner's user alone reads, removed when
  the run ends.
- [timber asked a public package on `ghcr.io` with no login, and now asks
  with one] → A job that grants no right to packages may be refused where
  it was not before. Version 2's workflow grants `packages: write`, and the
  line of decision 4 names the grant.
- [An owner deletes an old package on `ghcr.io`] → timber refuses the move
  naming the store and the index, as
  `a-published-version-stays-where-it-was-published` says. The added line
  does not cause it and does not solve it.
- [`v0.24.6` makes no sign-in to `registry.timber.dev`] → A job of an
  account there fails at its first private read or its first write there,
  with or without this change. The proof below waits on the pin.

## Migration Plan

1. The change lands on the branch that holds version 2 of the action, and
   goes to main with the whole of it. `v1` stays where it is.
2. A caller who moves to `v2` changes nothing for this.

To roll back, revert the commits. No state is written in either registry.

### The proof that a person makes

The real proof is a run on GitHub, and it is a person's: no agent starts
it, and no task of this change stands for it. It needs:

- version 2 of the action, whose `action/release.json` names a timber that
  signs in to `registry.timber.dev`;
- a repository whose drive published a version to `ghcr.io`, as a private
  package, and whose account then took `registry.timber.dev`;
- a channel of that drive that still is at the older version.

The person merges a change into the repository. The run passes where its
log names `registry.timber.dev/<account>/<drive>` as the registry and
`ghcr.io` as the second sign-in, the publish names the store on
`registry.timber.dev`, and the follow moves the channel off the older
version and answers `ok`. The follow reads the older version's claims, so
it cannot answer `ok` where `ghcr.io` refused the job.
