# Design

## Context

This repository holds only the kit: devenv, moon's root project with
treefmt and statix, sluice, flume and OpenSpec. timber, at
`boomdrivedev/timber`, already has the commands that the action runs.

- `timber apply <environment> [--component <c>] --drive <d> --json` and
  `timber follow [--component <c>] --drive <d> --json`. Each prints
  `{"answer": "ok" | "refused" | "unreadable" | "absent", ...}` and
  exits 0, 1, 3 or 4 by the answer, or 2 for bad arguments.
- timber reads its bindings from `$XDG_CONFIG_HOME/timber/config.toml`
  and its state from `$XDG_STATE_HOME/timber`. It reads a registry's
  login from `$DOCKER_CONFIG/config.json`, else `~/.docker`.
- `[signing] signer = "<name>"` with `workflow = "github-actions"` signs
  each claim with the job's identity through Sigstore. timber asks
  `ACTIONS_ID_TOKEN_REQUEST_URL` at each signature
  (`timber-signs-in-a-ci-job-by-its-workflow-identity`).
- `[credentials]` maps a name to the absolute path of a file that holds
  that credential alone. A literal value is unreadable.
- With no `[landing]`, timber takes sluice where the checkout's `HEAD`
  holds `.config/sluice.toml`, else a plain branch, with the remote
  `origin`. The landing fetches what it reads from `origin` itself
  (`git fetch --refmap= origin ...`), so the checkout's `origin` must
  answer timber's own fetches.
- Release assets are `timber-<system>.tar.gz`, each holding `timber`,
  with `<system>` one of `x86_64-linux`, `aarch64-linux` and
  `aarch64-darwin`, on tags `v<x.y.z>`. No release publishes a digest or
  an attestation.

GitHub's Marketplace lists an action from a public repository whose
root holds its one action metadata file, under a `name` that no listed
action, no GitHub account and no Marketplace category holds. `branding`
takes one of the Feather icons that GitHub supports and one of nine
colors. GitHub's documentation names one way to list a release: the
release's page, with "Publish this Action to the GitHub Marketplace"
chosen.

See proposal.md for what is out of scope and what each part waits on.

## Goals / Non-Goals

**Goals:**

- Every check of the dispatch, the inputs and the runner comes before
  the first download, file or process.
- No credential, password or token outlives the run or reaches its log.
- The action's logic is proved by unit tests that start no process
  (`logic-is-tested-as-units-and-few-tests-run-the-binary`), and each
  input's refusals by one table of cases
  (`wrong-input-is-one-table-of-cases-for-each-input`).

**Non-Goals:**

- No timber logic in the action. The action never reads the policy, a
  channel or a report. timber answers each of them.
- No option to install a timber version other than the one that the
  release names.
- No support for runners other than Linux, and no build for Windows.

## Decisions

### 1. A Node 24 action in TypeScript, run with no build and no dependency

`action.yml` at the repository's root declares `runs.using: node24`,
`main: action/src/main.ts` and `post: action/src/post.ts`. Node 24 runs
TypeScript by stripping its types, so the tagged tree is the code that
runs. The code imports only `node:` modules. It writes the runner's
workflow commands itself: outputs to `$GITHUB_OUTPUT`, the run's folder
to `$GITHUB_STATE` for the post step, `::add-mask::`, and `::error::`.
`tsconfig.json` sets `erasableSyntaxOnly`, `verbatimModuleSyntax`,
`allowImportingTsExtensions`, `noEmit` and `strict`, so `tsc` refuses
any syntax that Node cannot strip. TypeScript, `@types/node` and the
release script's YAML reader are dev dependencies alone, in
`action/package.json`, locked by `action/package-lock.json`.

- Not taken: a composite action in shell. timber's plugins are shell,
  but each test of a shell script starts a process, so no unit test
  could prove the action's logic.
- Not taken: TypeScript bundled into `dist/`. That keeps a build output
  in step with its sources in every release commit, or on main.
- Not taken: a Docker action. It runs on Linux alone, and pulls an image
  at each run.

### 2. Logic in pure modules, effects behind one seam

Each module that decides takes values and returns values: the release
file, the machine's asset, the dispatch, the inputs, the credentials,
the bindings' TOML, the Docker configuration, the checkout's and
timber's command lines, and the reading of timber's answer. One seam,
`System`, holds every effect:

- reading the environment and the event file
- downloading bytes over HTTPS
- running a program with an argument list and an environment, never
  through a shell
- writing files with a mode, and removing a folder
- printing to the log

`run.ts` ties the modules together through `System`. Its real profile
is `node-system.ts`, and its fake lives beside the tests. Unit tests use
the fake and a scratch folder. One seam suite runs against both
profiles: it runs a real program, serves bytes from a local HTTP server
on `127.0.0.1`, and writes and removes files.

### 3. The release file names the timber release and its digests

`action/release.json` holds `{"timber": "0.0.0", "assets": {}}` on main.
A release commit writes the timber version, and the SHA-256 of
`timber-x86_64-linux.tar.gz` and `timber-aarch64-linux.tar.gz` as
downloaded when the release is made. It also writes the action's own
version into `action/package.json`, which main holds at `0.0.0`. The
action reads `release.json` from its own tree, by `import.meta.dirname`.
It refuses `0.0.0`, and it refuses any asset whose digest differs.

- Not taken: the action's version equal to timber's. The action's major
  moves with its inputs, and timber's major does not
  (`timber-runs-in-a-ci-job-by-its-own-action`, outcome 6).
- Not taken: trusting the asset as downloaded. The digest pins the bytes
  that the release saw, and timber's releases publish no digest.

### 4. The dispatch contract

The action reads the event file's `inputs`: `drive`, `component`, and
exactly one of `environment` and `after`. GitHub gives an empty string
for an optional input left out, so an empty value counts as not named.
The cloud's dispatch and the job that timber's setup writes declare the
same four inputs. The job's `environment:` is the dispatch's
`environment`, so its GitHub environment holds that environment's
secrets alone (`timber-runs-in-a-ci-job-by-its-own-action`, outcome 4).

- Not taken: the four as the action's own inputs, defaulting to
  `github.event.inputs`. The job's `with:` would grow by four lines
  that only repeat the event.
- Not taken: the drive in the action's inputs. The cloud chooses the
  drive at each dispatch
  (`a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity`).

### 5. One folder for the run, removed twice over

The main step makes one folder under `$RUNNER_TEMP` with mode `0700`,
and saves its path to `$GITHUB_STATE`. It holds `bin/timber`,
`credentials/<name>` (mode `0600`), `config/timber/config.toml`,
`docker/config.json` (mode `0600`), `state/`, `data/` and `checkout/`.
timber runs with `XDG_CONFIG_HOME`, `XDG_STATE_HOME`, `XDG_DATA_HOME`
and `DOCKER_CONFIG` set to those folders. The main step removes the
folder in a `finally`. The post step, which the runner runs after the
job whatever its outcome, removes it again where it remains.

### 6. The action's own checkout, with timber's fetches authorized

The job runs no step but the action's, so the action clones the
repository. The clone uses the remote `origin` at
`$GITHUB_SERVER_URL/$GITHUB_REPOSITORY`, fetches every branch, every tag
and `refs/sluice/*`, and checks out `$GITHUB_SHA` detached. timber's
landing fetches from `origin` on its own. So the checkout's local
configuration holds `http.<server>/.extraheader` with the token, as
`actions/checkout` does. The token reaches git through
`GIT_CONFIG_COUNT` for the clone, never through an argument, and the
checkout goes with the run's folder.

- Not taken: no token kept in the checkout. timber's own fetch of a
  private repository would then fail.

### 7. The registry's login: GitHub's registry by default

`registry-username` defaults to `${{ github.actor }}`, and
`registry-password` defaults to `${{ github.token }}`. With the
permission `packages: write`, the defaults log in to `ghcr.io` with no
secret. Another registry that takes a username and a password gets them
from the job's secrets.

- Not taken: credential helpers such as ECR's `ecr-login`. They need a
  program on the runner, and AWS's credentials from another step (see
  the proposal's out of scope).

### 8. Follow for an after channel, narrowed to its component

`timber follow` takes no channel ("It SHALL take no channel"), so the
action runs it for the dispatch's component, and moves each `after`
channel of that component to what its environments last reported. The
action then finds the dispatched channel in follow's answer, so that a
dispatch for a channel that the policy does not make fails, naming the
channels that follow named.

### 9. The release workflow

`.github/workflows/release.yml` runs on `workflow_dispatch` with the
input `timber`, on main alone, with `contents: write`. It pins each
action that it uses by commit, and installs the Node of `.prototools`.

The input `timber` is a `choice` whose one option, and default, is
`0.18.0`. timber's main after `1fe3b667` changed its store's schema v1
in place, and production's cloud refuses it until the design rules on a
timber v2, so a release names timber `0.18.0` exactly. GitHub refuses a
dispatch that gives another value, and actionlint holds the default to
the options. The apply's and follow's answers that `timber.ts` reads are
the ones timber `0.18.0` prints.

- Not taken: a free `timber` input. Any later timber would be one
  dispatch away.
- Not taken: `release.json` naming `0.18.0` on main. Main names `0.0.0`
  (`main-names-version-0-0-0`).

`action/scripts/release.ts` does the release's logic:

1. It reads the previous release, the newest tag `v<x.y.z>`.
2. It downloads both Linux assets of the timber release, and refuses
   where either is missing.
3. It compares the inputs of `action.yml` at the previous tag with
   main's, and computes the next version.
4. It writes `release.json` and `package.json`.

The workflow then commits `chore(release): v<x.y.z>` off main as
`github-actions[bot]`. It pushes the tag, force-moves `v<major>`, and
makes the GitHub release with `gh release create`, with notes that name
the timber release. The release script's next-version rule and file
writing are unit-tested. The workflow's git and `gh` steps are proved by
the first release.

### 10. Tooling: one moon project, `action`

`.moon/workspace.yml` lists `action: 'action'` with `language:
typescript`. `.prototools` pins `node`, and `.moon/toolchains.yml`
declares Node from it and no JavaScript toolchain, as boomdrive-cloud
and weir declare none. The project's `install` task installs its dev
dependencies, and each task that reads them depends on it. The
project's tasks:

| Task | Runs | Tags |
|---|---|---|
| `install` | `npm ci`, never cached | none |
| `lint` | Biome's linter | `check-fast`, `check-static` |
| `typecheck` | `tsc --noEmit`, after `install` | `check-fast`, `check-static` |
| `test` | `node --test` over the unit tests, after `install` | `check-fast` |
| `test-seam` | `node --test` over the seam suite, after `install` | `check-fast` |

- Not taken: moon's JavaScript toolchain installing the packages. moon
  runs that install with the user's `$SHELL`. On a nix-darwin host,
  zsh's startup files reset PATH when sluice runs it, and proto's Node
  is no longer on it. moon also skips that install in a run given
  `--force`, as a gate that may not replay is.

The root's treefmt adds Biome's formatter for TypeScript and JSON. Its
lint adds actionlint over `.github/workflows/`. devenv pins Biome and
actionlint. Snapshots and the tables of wrong cases are excluded from
formatting, each with its reason.

### 11. The listing's metadata: `Timber Apply`, one line, `layers` in orange

`action.yml` carries:

```yaml
name: Timber Apply
description: Apply a timber environment in a GitHub job, signed with the job's own identity.
author: boomdrivedev
branding:
  icon: layers
  color: orange
```

The name names the tool and its one act in timber's terms
(`names-use-the-domains-terms`). On 2026-12-10, no Marketplace action
and no GitHub account held `timber-apply`. A unit test reads
`action.yml` and holds the name, the one line and the branding to GitHub's
sets, so an edit that breaks the listing fails before a release.

- Not taken: `Timber`. A GitHub account holds that name, and GitHub
  refuses an action named for an account that another owner holds.
- Not taken: `Timber Action`. It names the kind of thing, not what it
  does.
- Not taken: the icon `package`. Many listed actions show it, and
  `layers` reads as stacked timber.

### 12. The README leads with the user's whole job

The README's first block is the whole `.github/workflows/timber.yml`, as
`timbers-action-is-a-github-marketplace-action` (outcome 2) lists it,
with the fewest inputs:

```yaml
name: timber
on:
  workflow_dispatch:
    inputs:
      drive: {required: true}
      component: {}
      environment: {}
      after: {}
jobs:
  timber:
    runs-on: ubuntu-latest
    environment: ${{ inputs.environment }}
    permissions:
      id-token: write
      contents: read
      packages: write
    steps:
      - uses: boomdrivedev/timber-action@v1
        with:
          registry: ghcr.io/acme/timber
```

Each input and output, the `credentials` input among them, follows it.
`contents: read` lets the action clone the repository, since a job that
names its permissions is granted no other. `packages: write` lets the
default login push to `ghcr.io` (decision 7).

- Not taken: the README showing the step alone, as the example of
  `timber-runs-in-a-ci-job-by-its-own-action` does. The user would still
  assemble the trigger, the permissions and the environment.

## Risks / Trade-offs

- [Node 24's type stripping prints an experimental warning on some
  24.x releases] → The warning goes to the log alone. `tsc`'s
  `erasableSyntaxOnly` keeps the code inside what Node strips.
- [A GitHub-hosted runner's Node 24 changes under the action] → The
  action uses only `node:` modules that are stable in Node 24.
- [The apply fails on every runner until the store's trade lands] →
  The step fails carrying timber's "absent" answer, which names the empty
  channel. The proposal names the units that it waits on.
- [The digests are computed when the release is made, from GitHub's
  copy] → An asset replaced before the release is pinned as replaced.
  timber's release publishing its own digest or attestation would close
  this, as a unit of timber.
- [GitHub's documentation lists a release in its Marketplace only from
  the release's page] → The release workflow makes each release, and
  listing it is a later change of this repository. The first listing is
  the owner's act.
- [The name and the branding are public for good once listed] → The
  first listing is the owner's act, so the owner sees both before they
  are public. Until then, a later change renames at no cost.
- [Another action takes `Timber Apply` before the first listing] → GitHub
  refuses the publish naming the name, and a change picks another.
- [Moving `v<major>` rewrites a tag that callers resolve] → Only a
  release of the same major moves it, and only to a release whose
  inputs a caller's `with:` still fits.

## Migration Plan

No caller runs the action yet. The first release, `1.0.0`, names timber
`0.18.0`, whose Linux binaries run with no Nix. To roll
back a release, move `v<major>` back to the previous release's commit.
