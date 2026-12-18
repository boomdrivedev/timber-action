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
permissions: {}
jobs:
  timber:
    runs-on: ubuntu-latest
    environment:
      name: ${{ inputs.environment }}
      deployment: false
    concurrency:
      group: timber-${{ inputs.environment || inputs.after || github.ref }}-${{ inputs.channel }}
      cancel-in-progress: false
    permissions:
      contents: write
      deployments: write
      id-token: write
      packages: write
    steps:
      - uses: boomdrivedev/timber-action@v1
        with:
          registry: ${{ vars.TIMBER_REGISTRY }}
          drive: ${{ vars.TIMBER_DRIVE }}
          credentials: ${{ secrets.TIMBER_CREDENTIALS }}
```

`timber init actions` writes this file from the repository's policy. The
step's `registry` is the one line that timber's file lacks: this major of
the action requires it, so add it to the file that timber writes.

The workflow reads two variables of the repository: `TIMBER_REGISTRY`,
the registry timber's store is in, as `<host>/<root>`, such as
`ghcr.io/acme/timber`, and `TIMBER_DRIVE`, the drive's id. The step's
`credentials` is the environment's one secret, `TIMBER_CREDENTIALS`
([Credentials](#credentials)).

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
- `id-token: write` lets timber reach the drive's store, and sign each
  publish, move, close and environment's report with the job's own
  identity.
- `packages: write` lets the default login push the version's artifacts
  to `ghcr.io`.
- The job's GitHub environment is the dispatch's `environment`, so a run
  gets the secrets of that environment alone. A push or a deletion names
  no environment, and gets none of an environment's secrets.
- `deployment: false` keeps GitHub from recording each run of the job as
  a deployment. GitHub fails the job where its environment holds a custom
  deployment protection rule.
- The concurrency group is the dispatch's `environment`, else its
  `after`, else the run's ref, with the dispatch's `channel`, and cancels
  no run in progress. So each environment runs one apply of a channel at
  a time, each after channel one follow, and each branch one publish.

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
      - uses: boomdrivedev/timber-action/push@v1
        with:
          checkout: ${{ steps.sluice.outputs.checkout }}
          registry: ghcr.io/acme/timber
      # sluice: end of your own steps
```

Name your own registry in `registry`, the one that the timber workflow
names by `TIMBER_REGISTRY`. The push needs no other step: it installs timber, logs in to the
registry, and pushes what the checks' run left in the checkout.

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

## The dispatch

The action reads what to do from the dispatch's inputs, not from its own:

| Input | |
|---|---|
| `drive` | The drive, by its id. Required. |
| `component` | The component of the environment or the channel. With none, timber finds the one component. |
| `environment` | The environment to apply: the action runs `timber apply <environment>`. |
| `channel` | With `environment`, the channel that the environment's installation follows for this apply, such as `alpha/flume-reads-its-store` for the installation that follows `alpha/*`: the action runs `timber apply <environment> --channel <channel>`. Refused with `after`, since a follow takes no channel. |
| `after` | The channel that an `after` makes: the action runs `timber follow` for its component. |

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
| `registry` | | Required. The registry timber's store is in, as `<host>/<root>`, such as `ghcr.io/acme/timber`. |
| `signer` | `main` | The signer that the policy names for this job's reports and moves. |
| `drive` | | The drive a push publishes to, and a deleted branch is closed in, by its id, of letters, digits, `-` and `_`. Required on a push and on a deleted branch. A dispatch names its drive itself, and `drive`, where given, names the same. |
| `credentials` | | One credential on each line, as `<name>=<value>`. A line with no value names no credential for the run. |
| `registry-username` | `${{ github.actor }}` | The username the run logs in to the registry with. |
| `registry-password` | `${{ github.token }}` | The password the run logs in to the registry with. |
| `token` | `${{ github.token }}` | The token the action's checkout, and timber's fetches from it, are authorized with. |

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

A registry that takes a username and a password gets them from the job's
secrets:

```yaml
        with:
          registry: registry.example.com/acme/timber
          registry-username: ${{ secrets.REGISTRY_USERNAME }}
          registry-password: ${{ secrets.REGISTRY_PASSWORD }}
```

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

## The drive's store

timber reads each channel from the drive's timber store, and records each
publish and each move there. A job reaches the store by its own identity.
The timber release that this action installs does not reach the drive's
store from a job. So status names no version, and an apply runs at the
run's commit, finds the channel empty and answers `absent`. A push's run
pushes the version's artifacts and its tag to the registry, and keeps its publish's and its follows' records in the run's
own store, which ends with the run: the drive's channels do not move.

## Runners

Each action runs on Linux on X64 or ARM64, and on macOS on ARM64, such
as GitHub's `macos-15`: the runners timber publishes an archive for. It
refuses any other runner, macOS on X64 among them, before it downloads
anything. It runs with the runner's own Node 24, `git` and `tar`. It
installs the timber release that its own release names, from the archive
for the runner's machine, checked against the SHA-256 that the release
recorded, into a folder of the run, and puts nothing on the job's
`PATH`.

Each such runner, Linux with glibc or macOS, gets proto `0.63.1` from
the pins of `action/setups.json`, for an installation that names it: the
action downloads proto's release asset for the runner's machine, checks
its SHA-256 against the pin's, and extracts it with the runner's `tar`,
and on Linux its `xz`, into the run's folder, where `proto install` puts
the version's tools too. The action installs no Nix and no devenv, runs no `proto
setup`, and leaves the job's `PATH` as it was: the run removes its folder,
with proto and every tool it installed.

## Releases

A release names one timber release. One release commit releases both
actions, `boomdrivedev/timber-action` and `boomdrivedev/timber-action/push`,
and each installs the timber release that its one release file names. A
maintainer of
`boomdrivedev/timber-action` starts the `release` workflow from main,
with the timber version it installs:

```console
gh workflow run release.yml --ref main -f timber=0.18.0
```

The workflow offers timber `0.18.0` alone. timber's main after
`1fe3b667` changed its store's schema v1 in place, and production's
cloud refuses it. A release names a later timber only once a timber
release writes the cloud's timber store v3 and boomdrive-planner says so.
timber `0.18.0` does not carry timber's sync of the drive's store by the
job's identity (`6bd0536e`). On it, an apply answers `absent`, and a
push's run pushes the version's artifacts and its tag. Its publish and
its follows reach the drive's store only with a timber release that
carries the sync.

The workflow refuses to run off main. `action/scripts/release.ts`
takes timber's version, `0.18.0`, as the release's tag `v0.18.0`, and
downloads `timber-x86_64-linux.tar.gz`, `timber-aarch64-linux.tar.gz`
and `timber-aarch64-darwin.tar.gz` from that tag. It refuses a timber
release that is not a version `<major>.<minor>.<patch>` or a tag, and a
release that lacks any of the three. It writes the tag and the SHA-256 of
each asset into `action/release.json`, and the action's version into
`action/package.json`, in a release commit off main,
`chore(release): v<x.y.z>`:

```json
{
  "timber": "v0.18.0",
  "assets": {
    "timber-x86_64-linux.tar.gz": "f3f599c2…",
    "timber-aarch64-linux.tar.gz": "546c6e54…",
    "timber-aarch64-darwin.tar.gz": "5798f573…"
  }
}
```

The action downloads each asset from the tag that the file names,
`https://github.com/boomdrivedev/timber/releases/download/<tag>/<asset>`,
and extracts none whose SHA-256 differs from the file's. Main's file
names `v0.0.0` and no digest, which names no release, so a job that uses
`@main` installs nothing, except while it names a stuck release's fix
build. The file's shape is sluice-action's: one shape for both actions.

The version follows the inputs of `action.yml` and of `push/action.yml`
at the previous release:

- The first release is `1.0.0`.
- An input of either action removed, an input made required, or a
  required input added moves the major: a caller's `with:` would break.
- An action that the previous release did not hold breaks no caller.
- Otherwise, a release that names another timber release moves the minor.
  A previous release whose file names a version, as `v1.0.0` to `v1.0.2`
  do, counts as naming that version's tag.
- Any other release moves the patch.

The workflow pushes the tag `v<x.y.z>`, naming the release commit, and
makes a draft GitHub release, whose notes name the timber release. Its
log gives the draft's address. No workflow publishes a release, since
GitHub's Marketplace lists no release that a workflow publishes.

A maintainer with two-factor authentication opens the draft and
publishes it from its page, with "Publish this Action to the GitHub
Marketplace" chosen. That publish lists the release in the Marketplace.
A release published without the Marketplace is listed by editing it and
choosing the Marketplace.

The publish starts the `major-tag` workflow. It moves the major tag
`v<x>` to the release's commit where the release is the newest published
release of major `x`, and leaves `v<x>` where it is otherwise. A draft
does not count, and a release of another major does not count. Every
other tag stays where it is.

A draft that is not wanted is deleted with its tag, since the next
release counts from the newest tag:

```console
gh release delete v<x.y.z> --cleanup-tag
```

The first listing waits on the owner of `boomdrivedev`. The owner
accepts GitHub's Marketplace Developer Agreement, then publishes the
first draft with the Marketplace chosen and Deployment as the primary
category.

To roll a release back, move `v<x>` back to the previous release's
commit by hand.

### A stuck release's fix build

Where a release of timber is stuck, its fix's commit is built on a host
and put on a GitHub prerelease of `boomdrivedev/timber` whose tag names
the commit, such as `timber-8425f0c`. A commit of timber-action names
that tag, and each workflow that the stuck release stops uses the action
at that commit by its full hash. The release script writes that commit's
file:

```console
node action/scripts/release.ts timber-8425f0c
```

It downloads each asset from the prerelease, writes the tag and the
SHA-256 of each asset that the prerelease holds into
`action/release.json`, and writes nothing else: that commit is no
release, and names no version. An asset that answers 404 is one the fix
build lacks, and the script names it; the action at that commit refuses
the runner that takes it, before any download. Any other failed download
refuses the fix build, and writes nothing.

That commit lands on main through the gate, so main's file names the fix
build from then on. Once a release of the action names timber's next
version, a commit through the gate puts `v0.0.0` and no digest back in
main's file.

## License

timber-action is licensed under either of

- the Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE)), or
- the MIT license ([LICENSE-MIT](LICENSE-MIT)),

at your option. Copyright (c) 2026 MadSwan LLC.

A contribution comes in under the same two licenses, with a Developer
Certificate of Origin sign-off on each of its commits
([CONTRIBUTING.md](CONTRIBUTING.md)).
