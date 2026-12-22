# Design

## Context

See proposal.md for why. The facts that shape the approach:

- timber `e6edd1c`, today's pin, binds an account's drive in a job by
  its own trade at `POST /ci/v2/sync-token`. Its publish writes
  `<name>/<path>` and reads no `[store]` of the file. Its verify, status,
  follow and apply bind no store, and read each version in the store that
  the drive's record names.
- `timber verify` has no `--drive`. It takes its drive from
  `TIMBER_DRIVE`, else `local`, and `local` reads `[store]`. The action
  sets no `TIMBER_DRIVE`, so the release job's verify read the input
  `registry`, where nothing was published.
- timber reads the registry's credential from Docker's configuration, by
  the registry's host. The action must know that host before timber runs.
- The cloud serves version 2 of the trade in production and on staging.
  Its answer is `{token, store, expires_at, registry}`.
- GitHub's runner hands a step each input that its `with:` names, one
  that `action.yml` does not declare too, and an empty one as an empty
  variable.

## Goals / Non-Goals

**Goals:**

- One registry and drive path for a run, from one answer.
- Each refusal comes before a download.

**Non-Goals:**

- Holding timber's sync token for timber. timber trades for its own.
- A second registry login, for a version that was published before the
  account changed its registry.

## Decisions

### 1. The action makes the trade itself

A new module, `action/src/sign-in.ts`, gives
`signIn(system, env, drive): Promise<Checked<SignedIn>>`, where
`SignedIn` is `{ registry: Registry; hosted: boolean }` and `Registry` is
today's `{ host, root, address }`. It asks the identity token at
`ACTIONS_ID_TOKEN_REQUEST_URL` with `audience` set as a query parameter,
and posts the trade. It masks each token as it comes, and drops both.
`readRegistry` checks `<name>/<path>`, with the words of the caller, so
the push action's words for its input stay as they are.

Not taken: read timber's own refusal of a publish. The action would
still not know the login's host, and the refusal would come after the
download and the checkout.
Not taken: log in to `ghcr.io` on every run. An account may name another
registry that takes a login.

### 2. The bindings name the sign-in's registry

`[store] registry` holds `<name>/<path>`. timber reads it for no
account's drive in a job, and the file then names the same registry as
timber's own trade, whichever command reads it.

Not taken: a file with no `[store]`. A command that falls back to the
given layout would answer absent with no word of the registry.

### 3. `TIMBER_DRIVE` carries the drive to every command

`timberEnv` takes the run's drive and sets `TIMBER_DRIVE`, over the
runner's. The command lines stay as they are, `--drive` on each command
that takes it. `cacheEnv` of the push still runs without `TIMBER_DRIVE`,
so `timberEnv`'s drive is optional and the push gives none.

Not taken: `--drive` on verify. timber refuses the flag as unknown, so
every apply would fall back to the run's commit.

### 4. The seam gains `send` and `wait`

`send(url, { method, headers, body })` answers a status and a text,
whatever the status, or the words of a request that got no answer. It
follows no redirect, so no bearer goes to another host, and it stops
after 20 seconds. `wait(milliseconds)` waits. The fake records both as
acts and waits for nothing. The three tries are 2 and then 5 seconds
apart. `download` stays as it is.

### 5. The refusals

`readInputs` refuses first where `INPUT_REGISTRY` is set, whatever its
value, as the change that drops `credentials` does. `action.yml` stops
declaring the input, so the variable is set only where a step gives it:

> the input registry is gone, since a job learns its registry from the
> cloud when it signs in: remove it from the step, and name the registry
> once, in the account's settings

An account with no registry:

> the account of the drive d1 names no registry, so this job has none to
> publish to or read from: an owner names one in the account's settings
> at https://app.timber.dev, and then the job runs again

It is refused on every event, a deletion too, so one rule holds.

### 6. The login follows `hosted`

An outside registry gets `registry-username` and `registry-password` for
its host, as today. For the cloud's own registry the action writes no
login: its token service refuses GitHub's token as a password, and timber
signs in there with the job's identity from a later pin
(`docker-credential-timber-signs-in-to-the-clouds-registry@6f2fe340fbd2`).
Until that pin, a publish there fails in the registry's words.

### 7. The README names `v2`

A removed input is breaking, so timber's publish names the next major,
and `v1` stays at the last version that takes `registry`. The README's
two steps name `v2`, so one README shows one major. The claim's workflow
names `@v1`, which refuses a step with no `registry`. This departs from
its example, not from its rule. `start` and `timeout-minutes` come from
the claim. The job's `env` of SecretSpec waits on the change that drops
`credentials`.

### 8. Main's own publish proves the change, and a script proves staging

The proof of this change is main's own publish after it lands. The
timber workflow of timber-action runs the new action with no `registry`,
and the publish's answer names the store of the registry that the
sign-in names. boomdrive-ops reads that run. Where it fails, only
timber-action's own publish is red, and the rollback below puts it right.

The check on staging is a script that a person runs by hand, apart from
this change and together with timber's own `cli:sign-in-registry`, since
both read the same three settings. A person makes each thing that the
settings name: the repository, its staging drive and the token.

`action/scripts/sign-in-registry.ts`, the moon task
`action:sign-in-registry` with `cache: false`, the one tag
`check-sign-in-registry` and no gate tag. It is the counterpart of
timber's `cli:sign-in-registry` and reads the same three settings from
the host's `devenv.local.nix`: `TIMBER_TOOLS_SIGN_IN_REPOSITORY`,
`TIMBER_TOOLS_SIGN_IN_REGISTRY` (`<name>/<path>`) and
`TIMBER_TOOLS_SIGN_IN_TOKEN` (a token's file).

1. Refuse where a setting is missing, where the repository has no
   variable `TIMBER_DRIVE` of its own, where its default branch is not
   `main` or already holds `.config/timber.toml` or the workflow, or
   where GitHub does not hold the checkout's commit of the action. The
   organization's `TIMBER_DRIVE` names a production drive, so it does not
   count.
2. Take the README's workflow, name the action at the checkout's commit,
   and add the job's `TIMBER_CLOUD: https://timber.codecorral.dev`.
3. Push one commit: that workflow, a policy that declares nothing, and a
   file under `proof/`, with a `fix` subject so the publish names a
   version.
4. Wait up to 15 minutes for the run. Read the publish's answer in its
   log. Pass where the run succeeded and a version's store is
   `registry <the setting>`.
5. Remove the three files by a commit, whatever the answer.

Not taken: the test in timber's repository. It adds a `registry` line
that this action refuses.

### 9. This repository's workflow names a commit of this change

`timber.yml` can name no registry only once a commit of the action takes
none. The step names `b88205d056b361a69aee0bbac12e54a390eab3be`, this
branch's commit that holds the whole action and its checks. sluice lands
a branch by a merge, so that commit stays in main, as `180eb24` did, and
GitHub holds it once the change is on main, before the push's run asks
for it.

### 10. No claim goes to Boom

These are construction choices of this action, so they stay here
(`boom-holds-an-invariant-or-a-decision-only-where-it-guides-other-work`).

## Risks / Trade-offs

- [The cloud is down] → The step fails after three tries and names it.
  timber's own trade would fail too. A new run repeats all of it.
- [A second trade for each run] → It costs one read of the account.
- [The account changed its registry, and an older version sits in a
  private registry on another host] → timber reads it there with no
  login, and the read fails in that registry's words. Today's action has
  the same limit.
- [`v2` does not exist until beta's apply sets it, and that apply waits
  on the credential `timber-action-releases`] → The README is right once
  that apply runs. Until then a caller names a commit.
- [The change that drops `credentials` splits the same requirements of
  `action-release` and edits the same README lines] → Whichever lands
  second takes in the first, and drops from its delta what already
  stands.

## Migration Plan

1. `timber.yml` names `b88205d` with no `registry` line, and the change
   lands.
2. Main's publish runs the new action with no `registry`, and names the
   next major. boomdrive-ops reads in its log that the publish's store is
   the registry that the sign-in names.
3. Each caller removes `registry` and names `@v2`. The organization's
   `TIMBER_REGISTRY` goes once no workflow reads it.

To roll back, a caller names `@v1` and gives `registry` again, and
`timber.yml` names `180eb24` with its `registry` line.
