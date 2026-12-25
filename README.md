# timber-action

Apply a [timber](https://github.com/boomdrivedev/timber) environment, or
publish and follow a landing, in a GitHub job, signed with the job's own
identity.

A repository runs one timber workflow, `.github/workflows/timber.yml`,
and this is the whole of it. A push of `main` or of a bolt's branch
starts it, as each merge into them does, and so does the deletion of a
branch or a tag. timber's cloud starts it by workflow dispatch for each
deploy:

```yaml
name: timber
on:
  push:
    branches: [main, 'bolt/**']
  delete:
  workflow_dispatch:
    inputs:
      drive: {required: true}
      component: {}
      environment: {}
      channel: {}
      after: {}
      start: {}
permissions: {}
jobs:
  timber:
    runs-on: ubuntu-latest
    timeout-minutes: 60
    environment:
      name: ${{ inputs.environment }}
      deployment: false
    concurrency:
      group: timber-${{ inputs.environment || inputs.after || (github.event_name == 'delete' && format('refs/heads/{0}', github.event.ref)) || github.ref }}-${{ inputs.channel }}-${{ inputs.component }}
      cancel-in-progress: false
    permissions:
      contents: write
      deployments: write
      id-token: write
      packages: write
    steps:
      - uses: boomdrivedev/timber-action@v2
        with:
          drive: ${{ vars.TIMBER_DRIVE }}
          credentials: ${{ secrets.TIMBER_CREDENTIALS }}
```

`timber init actions` writes this file from the repository's policy.
Where the file that it writes names `@v1`, name `@v2`: `v1` requires an
input `registry`, which timber's file does not give.

The workflow reads one variable of the repository, `TIMBER_DRIVE`, the
drive's id. The step's `credentials` is the environment's one secret,
`TIMBER_CREDENTIALS` ([Credentials](#credentials)).

The workflow names no registry. The job learns it when it signs in to
timber's cloud: an owner names one registry in the account's settings,
for all the account's drives, and each drive has its own path in it
([The drive's store](#the-drives-store)).

The job needs no other step. The action installs timber and the setup
that the installation names, checks out the repository, and runs
timber's command for the event: a push publishes the pushed branch, a
deleted branch is closed, and a dispatch applies its environment or
follows its after channel.

- `permissions: {}` grants the workflow's jobs nothing, and the job names
  its own. A job that names its permissions is granted no other.
- `contents: write` lets the action clone the repository, and lets timber
  push each version's tag to it, with the action's `token`.
- `deployments: write` is held as timber writes it. This release of the
  action makes no deployment record, so it leaves the grant unused.
- `id-token: write` lets the action sign in to timber's cloud, and lets
  timber reach the drive's store, and sign each publish, move, close and
  environment's report with the job's own identity.
- `packages: write` lets the default login push the version's artifacts
  to `ghcr.io`. Keep it whichever registry the account has: timber also
  reads each version that was published to `ghcr.io` before the account
  took another registry, and writes later claims beside it there
  ([Older versions on GitHub's registry](#older-versions-on-githubs-registry)).
- The job's GitHub environment is the dispatch's `environment`, so a run
  gets the secrets of that environment alone. A push or a deletion names
  no environment, and gets none of an environment's secrets.
- `deployment: false` keeps GitHub from recording each run of the job as
  a deployment. GitHub fails the job where its environment holds a custom
  deployment protection rule.
- `timeout-minutes: 60` ends a job that runs for longer than an hour.
- The concurrency group is the dispatch's `environment`, else its
  `after`, else the deleted branch on a deletion, else the run's ref,
  with the dispatch's `channel` and its `component`, and cancels no run
  in progress. So each environment runs one apply of a channel at a time,
  each component one follow of an after channel, and each branch one
  publish. A deletion runs from the default branch, so the group names
  the deleted branch: its close waits for that branch's last publish, and
  no run of `main` waits for the close.

## A checks job's push

Beside the timber workflow, the checks job that `sluice init actions`
writes runs the pool's checks by sluice's action. Its push of the cache
entries that the checks left is one step of the push action, between
sluice's two lines for your own steps:

```yaml
jobs:
  checks:
    if: github.event_name == 'workflow_dispatch'
    runs-on: ${{ inputs.runner }}
    permissions:
      contents: read
      packages: write
    steps:
      - uses: boomdrivedev/sluice-action@v1
        id: sluice
      # sluice: your own steps, after the checks, in $SLUICE_CHECKOUT
      - uses: boomdrivedev/timber-action/push@v2
        with:
          checkout: ${{ steps.sluice.outputs.checkout }}
          registry: ghcr.io/acme/timber
      # sluice: end of your own steps
```

Name your drive's registry in `registry`: the registry that the account's
settings name, then the drive's path in it, as the timber workflow's log
names it. The push does not sign in to the cloud, so it takes the
registry as an input. The push needs no other step: it installs timber,
logs in to the registry, and pushes what the checks' run left in the
checkout.

- `packages: write` lets the job's own token write the repository's cache
  entries to `ghcr.io`. The push signs nothing, so the job needs no
  `id-token: write`.
- `checkout` names the folder that sluice's action checked out and ran the
  checks in. The push pushes only the cache entries that the run in that
  folder left.
- timber's push runs `git` and `moon` from the job's `PATH`. The pool's
  setup, which sluice's action installs in the same job, puts them there.
  The push installs no setup of its own.

The push reads no event and no input of the dispatch. It refuses a wrong
input, and a `checkout` that is not a git checkout, before it downloads
timber.

### The push's inputs

| Input | Default | |
|---|---|---|
| `checkout` | | Required. The folder that sluice's action checked out and ran the checks in, as an absolute path, such as `${{ steps.sluice.outputs.checkout }}`. |
| `registry` | | Required. The registry timber's store is in, as `<host>/<root>`, such as `ghcr.io/acme/timber`. |
| `registry-username` | `${{ github.actor }}` | The username the push logs in to the registry with. |
| `registry-password` | `${{ github.token }}` | The password the push logs in to the registry with, which may write the repository's cache entries. |

### The push's outputs

| Output | |
|---|---|
| `answer` | The kind of timber's answer: `ok`, `refused`, `unreadable` or `absent`, the worse of its answer and its exit. |
| `result` | timber's JSON answer, as timber printed it. |

The step fails on any answer but `ok`, carrying timber's words: its whole
refusal, or each entry that did not answer `ok`, by its build. An entry
that answers `absent` while timber exits 0 does not fail the step. Where
timber prints no answer, the push sets no output, and fails naming
timber's exit code and its standard error. A failed push fails the checks
job.

A failed step shows timber's message and then each command that helps, on a
line of its own as `next: <command>`. An error in `result` is an object
`error` with `kind`, `message` and `next`. From a timber before that form,
it names its kind in its own `answer`, with the reason beside it. The output
`answer` is `unreadable` for a kind that the action does not know.

## The dispatch

The action reads what to do from the dispatch's inputs, not from its own:

| Input | |
|---|---|
| `drive` | The drive, by its id. Required. |
| `component` | The component of the environment or the channel. With none, timber finds the one component. |
| `environment` | The environment to apply: the action runs `timber apply <environment>`. |
| `channel` | With `environment`, the channel that the environment's installation follows for this apply, such as `alpha/flume-reads-its-store` for the installation that follows `alpha/*`: the action runs `timber apply <environment> --channel <channel>`. Refused with `after`, since a follow takes no channel. |
| `after` | The channel that an `after` makes: the action runs `timber follow` for its component. |
| `start` | The start of the apply, which the cloud's dispatch may name. This release of the action does not read it. |

A dispatch names exactly one of `environment` and `after`, and names
`channel` only with `environment`. An empty input counts as not named.
Where the action's input `drive` is given, it names the dispatch's drive,
or the action refuses the run.

### The version's revision

For an environment, the action first asks timber which version the
environment's installation should run, then that version's revision:

```console
timber status [--component <component>] --drive <drive> --json
timber verify <version> --component <component> --json
```

Neither moves a channel or signs anything, and the log shows neither's
answer. Where the dispatch names a channel, the action takes from status
the installation of that channel. The action checks the version's
revision out, detached, and runs timber's apply there, so an adapter that
runs only at the version's revision finds it. Where timber names no
version, because the channel is empty, no one installation has the
environment's name and the dispatched channel, or a read does not answer,
the log says why, and the action applies at the run's commit.
timber's apply then answers for itself. Where git cannot check the
revision out, the step fails naming it, and applies nothing.

### The installation's setup

An installation applied in CI names its setup in its binding, one name or
a list of names in their install order, so that its adapter finds the
repository's own tools, such as the `bun` that Alchemy runs:

```toml
[installations.control-plane.staging]
channel = "beta"
runs = { ci = "github-actions" }
setup = "proto"
```

The action reads the installation's `setup` from timber's status, the same
answer that names the version it should run. For `proto`, it installs
proto from the release that `action/setups.json` pins, and runs it only
once its SHA-256 matches the pin's. Then, where the checkout at the
version's revision holds `.prototools` at its root, it runs `proto
install` there, so the adapter's programs are the version's own pins.
timber's apply runs with proto's
`shims` and `bin` folders first on its `PATH`, and `PROTO_HOME` naming the
run's own proto folder. The log shows each command line, and no program of
the setup sees the action's inputs. timber's configuration, state, data
and Docker folders stay the run's whatever the runner sets.

The action knows `proto` alone. It refuses any other setup, `nix` and
`devenv` among them, naming it, before it downloads any setup, and applies
nothing. An installation with no setup, or a status that names no one
installation, applies with the runner's variables, and the log says why.

A follow, a push's publish and its follows, a deleted branch's close, and
the reads before an apply install no setup and run with the runner's
variables.

## The push

On a push of a branch, the action publishes the run's commit on that
branch, then follows each version that the publish named on it:

```console
timber publish <head> --branch <branch> --drive <drive> --json
timber follow <version> --component <component> --branch <branch> --drive <drive> --json
```

A push of any branch publishes it, `bolt/flume-reads-its-store` as
`main`. The action reads no policy: timber judges whether that branch's
merge publishes, and a bolt's version, such as
`0.31.0-bolt.flume-reads-its-store.2`, is followed as any other.

It runs one follow for each component that the publish gave a version, in
the order of the publish's answer, whatever another follow answered.
timber refuses a head that the landing has not landed, and the step then
fails with timber's words and runs no follow. A push names its drive by
the action's input `drive`, and the action refuses a push with none.

A push that deleted its ref does nothing: the action prints one line
naming the ref, and the step succeeds, having downloaded, written and run
nothing. The deletion's own `delete` event closes a deleted branch. A
push of a tag is refused, naming the tag's ref.

## A deleted branch

GitHub runs a `delete` trigger from the default branch, at its head. On
the deletion of a branch, the action runs timber's close of it once, in
the checkout at that head:

```console
timber close --branch <branch> --drive <drive> --json
```

timber judges which channels the branch moved. A deleted branch names its
drive by the action's input `drive`, and the action refuses one with
none. The close installs no setup. `answer` is the kind of close's
answer, and `result` its JSON answer. The step fails on any answer but
`ok`, carrying timber's words. Where close prints no answer, the action
sets no output, and fails naming timber's exit code and its standard
error.

GitHub's `delete` trigger takes no filter, so every deleted tag starts
the run too. A deleted tag asks nothing of timber: the action prints one
line naming the tag, and the step succeeds, having downloaded, written
and run nothing, and set no output.

The action runs in a `workflow_dispatch`, a `push` or a `delete`. It
refuses any other event, and a push of a tag, before it downloads, writes
or runs anything.

## Inputs

| Input | Default | |
|---|---|---|
| `signer` | `main` | The signer that the policy names for this job's reports and moves. |
| `drive` | | The drive a push publishes to, and a deleted branch is closed in, by its id, of letters, digits, `-` and `_`. Required on a push and on a deleted branch. A dispatch names its drive itself, and `drive`, where given, names the same. |
| `credentials` | | One credential on each line, as `<name>=<value>`. A line with no value names no credential for the run. |
| `registry-username` | `${{ github.actor }}` | The username the run logs in to the registry with. |
| `registry-password` | `${{ github.token }}` | The password the run logs in to the registry with. |
| `token` | `${{ github.token }}` | The token the action's checkout, and timber's fetches from it, are authorized with. |
| `github-token` | `${{ github.token }}` | The job's own token, which the run signs in to `ghcr.io` with where the account's registry is on another host. No step gives it. An empty one is refused. |

### Credentials

The timber workflow's step reads `credentials` from the GitHub
environment's one secret, `TIMBER_CREDENTIALS`. The secret holds a line
`<name>=<value>` for each credential that the environment's installation
names, and each line gives an adapter's tool one credential, by the name
that timber's `[credentials]` binds it under:

```text
onepassword=<the 1Password service account's token>
dash0=<the Dash0 token>
```

The name is the text before the first `=`, of letters, digits, `-` and
`_`. The value is the rest of the line. The action masks each value in
the log, writes each to a file of its own that only the runner's user can
read, and removes every file when the run ends, whatever its answer. A
wrong line is refused by its number, and never by its value: a line with
no `=`, a name of another form, and a name given on two lines, whatever
their values.

A line with no value, `<name>=`, names no credential for the run. The
action writes no file for it and leaves it out of timber's
`[credentials]`, and the log names the credential and its line's number.
GitHub gives each run the secrets of its own environment alone, so a
workflow that names each credential by a secret of its own gives such a
line for each secret that the run lacks. A credential with no value is an
error only where the installation being applied names it: timber's apply
then refuses it, naming it.

### Another registry

The account's owner names the registry once, in the account's settings,
and no step names it. The run logs in to that registry's host. By
default it logs in as the run's actor with the job's own token, which
`ghcr.io` takes. A registry that takes another username and password gets
them from the job's secrets:

```yaml
        with:
          registry-username: ${{ secrets.REGISTRY_USERNAME }}
          registry-password: ${{ secrets.REGISTRY_PASSWORD }}
```

The cloud's own registry, `registry.timber.dev`, takes no login from the
action, which uses neither input there.

Whichever other registry the account has, each job signs in to `ghcr.io`
too, as the run's actor with the job's own token, for the versions that
were published there before. No step changes for it
([Older versions on GitHub's registry](#older-versions-on-githubs-registry)).

### From `v1` to `v2`

`v2` takes no input `registry`. To move a caller of `v1`:

1. Name the registry in the account's settings, at
   `https://app.timber.dev`.
2. Remove `registry` from the step, and name
   `boomdrivedev/timber-action@v2`. A step that still gives `registry`,
   empty or not, is refused.
3. Remove the variable `TIMBER_REGISTRY` once no workflow reads it. The
   action reads no such variable.

Each job of `v2` signs in to `ghcr.io` with its own token, also where the
account's registry is on another host. No step changes for it, and the
job keeps `packages: write`.

The push action keeps its input `registry` in `v2`.

## Outputs

| Output | |
|---|---|
| `answer` | The kind of timber's answer: `ok`, `refused`, `unreadable` or `absent`. On a push, `ok` where the publish and each follow exited 0, else the worst kind of their exits: `unreadable` over `refused` over `absent`. On a deleted branch, its close's. |
| `result` | timber's JSON answer, as timber printed it. On a push, the publish's answer. On a deleted branch, its close's answer. |
| `published` | On a push, one JSON object of each component that the publish gave a version, mapped to its `version` and its `tag`, such as `{"web":{"version":"0.2.0","tag":"v0.2.0"}}`. `{}` where the publish gave none. |

The step fails on any answer but `ok`, carrying timber's words. A follow
sets `answer` to its answer for the dispatched channel, and fails where
it names no such channel. A channel that follow holds, because its
installations did not all last report one version, is `ok`. Where the
publish or a deleted branch's close prints no answer, the action sets no
output, and fails naming timber's exit code and its standard error.

A failed step shows timber's message and then each command that helps, on a
line of its own as `next: <command>`. An error in `result` is an object
`error` with `kind`, `message` and `next`. From a timber before that form,
it names its kind in its own `answer`, with the reason beside it. The output
`answer` is `unreadable` for a kind that the action does not know.

## The drive's store

Before it downloads anything, the run signs in to timber's cloud once,
with the job's GitHub identity token, for the drive that it publishes to
or applies from. The answer names the registry of the drive's account and
the drive's path in it, such as `ghcr.io/acme-inc` and `shop`. The run's
one registry is the two together, `ghcr.io/acme-inc/shop`: the log names
it, and every timber command of the run is for that drive.

Where the account names no registry, the job has none to publish to or
read from. The step fails naming the drive, before it downloads, writes
or runs anything. An owner names a registry in the account's settings,
and then the job runs again.

Where the cloud refuses the sign-in, the step fails with the cloud's own
words. A cloud that is busy or not reached is asked three times in all.

The job's variable `TIMBER_CLOUD`, set in the job's `env`, names another
cloud than `https://app.timber.dev`, by its `https` address, for the
action and for timber alike.

timber reads each channel from the drive's timber store, and records each
publish and each move there. A job reaches the store by its own identity.
The timber release that this action installs, `v0.24.6`, carries
timber's sync of the drive's store by the job's identity (`6bd0536e`). So
the publish and the follows of a push's run move the drive's channels,
and a dispatched apply reads the channel's head that a push's run wrote.

### Older versions on GitHub's registry

A published version stays in the registry that it was published to. An
account that had its packages on `ghcr.io` and then names another registry
keeps its older versions on `ghcr.io`, and timber reads them there. So
each job whose registry is on another host signs in to `ghcr.io` too, as
the run's actor with the job's own token, and the log says so.

- `timber follow` reaches `ghcr.io` when it moves a channel that has held
  an older version: it reads the claims of each version in the channel's
  chain where that version is, and writes a claim that is missing there.
- `timber verify` and `timber apply` reach it when the environment should
  run an older version. The apply's report is written beside that version.
- `timber publish` never does. It writes to the account's registry alone.

The job's own token reads and writes the packages that the workflow's own
repository publishes from its jobs, where the job grants `packages: write`.
Another package on `ghcr.io` needs one setting, made once by a person who
administers the package. This holds for a package that another repository
published, and for one that no job published, such as one pushed with a
person's own token. Open the package's settings on GitHub, and under
"Manage Actions access" add the workflow's repository, with the role
`Read` to read the package, or `Write` where timber also writes claims to
it. A public package needs no role to be read.

Where timber fails on something of `ghcr.io` in such a job, the step's
failure shows timber's words, then one line that says what the job's own
token reads there and names both remedies.

The action holds no credential of any other registry that the account has
left. Where older versions are in a registry on a host that is neither
`ghcr.io` nor the account's registry now, the run has no login there, so
timber reads them only where that registry serves them to anyone.

## Runners

Each action runs on Linux on X64 or ARM64, and on macOS on ARM64, such
as GitHub's `macos-15`: the runners timber publishes an archive for. It
refuses any other runner, macOS on X64 among them, before it downloads
anything. It runs with the runner's own Node 24, `git` and `tar`. It
installs the timber release that its pin, `action/release.json`, names,
from the archive for the runner's machine, checked against the SHA-256
that the pin records, into a folder of the run, and puts nothing on the
job's `PATH`. A pin that names no archive for the runner's machine is
refused before anything is downloaded.

Each such runner, Linux with glibc or macOS, gets proto `0.63.1` from
the pins of `action/setups.json`, for an installation that names it: the
action downloads proto's release asset for the runner's machine, checks
its SHA-256 against the pin's, and extracts it with the runner's `tar`,
and on Linux its `xz`, into the run's folder, where `proto install` puts
the version's tools too. The action installs no Nix and no devenv, runs
no `proto setup`, and leaves the job's `PATH` as it was: the run removes
its folder, with proto and every tool it installed.

## Releases

`action/release.json` is the pin of timber that both actions install:
one timber release, by its tag on `boomdrivedev/timber`, and the SHA-256
of its `timber-x86_64-linux.tar.gz`, `timber-aarch64-linux.tar.gz` and
`timber-aarch64-darwin.tar.gz`, on main and at each commit that main
lands. The tag is a version's,
`v<x.y.z>`, or a stuck release's fix build's, `timber-<commit>`, the
GitHub prerelease of that commit. A job that uses `@main`, a version's
tag or a landed commit installs the timber release that the file names
there, from
`https://github.com/boomdrivedev/timber/releases/download/<tag>/<asset>`,
checked by its digests. A file that names `v0.0.0` names no release. The
file's shape is sluice-action's: one shape for both actions.

```json
{
  "timber": "v0.24.6",
  "assets": {
    "timber-x86_64-linux.tar.gz": "c415754f…",
    "timber-aarch64-linux.tar.gz": "10eb9bcf…",
    "timber-aarch64-darwin.tar.gz": "e68a453f…"
  }
}
```

The pin names timber's release `v0.24.6`, built at timber's `a957b9ad`,
one GitHub release with an archive for each system timber runs on
(`every-family-tool-has-a-command-line-for-each-system-and-a-site`).

A maintainer moves the pin on a branch:

```console
devenv shell -- node action/scripts/pin.ts <timber release>
```

The script takes the release's tag, `v<x.y.z>` or `timber-<commit>`, or
a version `<x.y.z>` as its tag `v<x.y.z>`. It downloads
`timber-x86_64-linux.tar.gz`, `timber-aarch64-linux.tar.gz` and
`timber-aarch64-darwin.tar.gz` from that tag, and refuses a release of
another form, `v0.0.0`, or a release that lacks any of them, naming
each. It writes the tag and the SHA-256 of each asset into
`action/release.json`, and writes no other file and makes no commit. The
maintainer commits the file as a `feat`, such as
`feat(action): install timber 0.19.0`, and lands it through sluice. The
gate's task `action:release` fails where `action/release.json` does not
name one timber release by its tag with the SHA-256 of each of the
three assets and no other, or names `v0.0.0`, and where
`action/package.json` names a version.

Each landing on main that changes `action.yml`, `*/action.yml` or
`action/**` is a version of the action. On each push of main,
`.github/workflows/timber.yml` runs timber's action, with the drive and
the registry from the repository variables `TIMBER_DRIVE` and
`TIMBER_REGISTRY`. `timber init actions` writes the file from
`.config/timber.toml`. Its one step names the action as `@v1`, as timber
writes it. Two of its inputs differ from timber's file: `registry`, which
`v1` requires, and `credentials`, which holds the stored token below and
not the job's own. timber's
publish names the version under `cliff.toml`, from the Conventional
Commits since the newest tag `v<x.y.z>` that the landed commit reaches,
and pushes the tag `v<x.y.z>` on the commit that main landed. No file of
the tree carries the version, and no workflow makes a release commit.
Each commit's type decides how far the version moves:

- A breaking commit, `<type>(<scope>)!:`, moves the major: one that
  removes an input of either action, makes one required or adds a
  required input, since a caller's `with:` would break.
- A `feat` moves the minor: one that moves the pin to another timber
  release, or adds an input with a default.
- A `fix` of the action's run moves the patch.
- Any other commit makes a prerelease of the next patch.

beta takes each release version, and stable waits for a person's
approval. When beta moves to a version, the cloud dispatches
`timber.yml` for the installation `github` of `.config/timber.toml`,
which follows beta, the person's choice on card
`req_c55cb4cfed7a4c6181e8`, GitHub releases from beta. It departs from
the accepted
`a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@d3a5f19da9b7`,
whose installation follows stable.
Its apply of timber's `github_release` target, with `draft = true`,
makes the tag's GitHub release as a draft, with the version's notes,
and sets the major tag `v<x>` to the version's commit. beta takes no
prerelease, so a prerelease gets no draft. A move of beta back moves
`v<x>` back, a move of stable moves no tag, and a version of another
major leaves `v<x>` where it is. Every other tag
stays where timber's publish put it. No workflow publishes a release,
since GitHub's Marketplace lists no release that a workflow publishes.

The job reads the GitHub environment `github`, whose secret
`TIMBER_CREDENTIALS` holds the line `timber-action-releases=<token>`, a
token that writes the repository's releases, tags and workflows. The
job's own token cannot hold the workflows permission, so it cannot move
`v<x>` to a commit whose workflow files differ.

A maintainer with two-factor authentication opens the draft and
publishes it from its page, with "Publish this Action to the GitHub
Marketplace" chosen. That publish lists the release in the Marketplace,
and moves no tag. A release published without the Marketplace is listed
by editing it and choosing the Marketplace.

A draft that is not wanted is deleted, and its tag stays:

```console
gh release delete v<x.y.z>
```

The maintainer then moves beta back, and the next apply sets `v<x>`
back.

The first listing waits on the owner of `boomdrivedev`. The owner
accepts GitHub's Marketplace Developer Agreement, then publishes the
first draft with the Marketplace chosen and Deployment as the primary
category.

To roll a release back, move beta back to the previous release.

### A stuck release's fix build

Where a release of timber is stuck, its fix's commit is built on a host
and put on a GitHub prerelease of `boomdrivedev/timber` whose tag names
the commit, such as `timber-e6edd1c`. The pin moves to that tag as to any
timber release, by a commit that lands through the gate:

```console
devenv shell -- node action/scripts/pin.ts timber-e6edd1c
```

A fix build holds each of the three archives, as a version's release
does. The script refuses a fix build that lacks any of them, naming
each, and writes nothing. Each workflow that the stuck
release stops uses the action at a commit whose pin names the fix build,
by its full hash. Once timber's next version has a
release, the pin moves to its tag.

## License

timber-action is licensed under either of

- the Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE)), or
- the MIT license ([LICENSE-MIT](LICENSE-MIT)),

at your option. Copyright (c) 2026 MadSwan LLC.

A contribution comes in under the same two licenses, with a Developer
Certificate of Origin sign-off on each of its commits
([CONTRIBUTING.md](CONTRIBUTING.md)).
