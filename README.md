# timber-action

Apply a [timber](https://github.com/boomdrivedev/timber) environment, or
publish and follow a landing, in a GitHub job, signed with the job's own
identity.

This is the whole job, `.github/workflows/timber.yml`. timber's cloud
starts it by workflow dispatch:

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

Name your own registry in `registry`. The job needs no other step: the
action installs timber, checks out the repository, and runs timber's one
command for the dispatch.

- `id-token: write` lets timber sign the environment's report, and each
  move, with the job's own identity.
- `contents: read` lets the action clone the repository. A job that names
  its permissions is granted no other.
- `packages: write` lets the default login push to `ghcr.io`.
- `environment: ${{ inputs.environment }}` gives the job the secrets of
  that GitHub environment alone.

## Main's publish job

This is the whole of main's publish job, `.github/workflows/publish.yml`.
Each push to `main` runs it:

```yaml
name: publish
on:
  push:
    branches: [main]
jobs:
  publish:
    runs-on: ubuntu-latest
    concurrency:
      group: timber-publish
      cancel-in-progress: false
    permissions:
      id-token: write
      contents: write
      packages: write
    steps:
      - uses: boomdrivedev/timber-action@v1
        with:
          registry: ghcr.io/acme/timber
          drive: <your drive's id>
```

Name your own registry in `registry`, and your drive's id in `drive`. The
job needs no other step: the action installs timber, checks out the
repository, publishes the pushed head and follows each version that the
publish named.

- `contents: write` lets timber push each version's tag to the
  repository, with the action's `token`.
- `id-token: write` lets timber reach the drive's store, and sign the
  publish and each move with the job's own identity. The policy's signer
  `main` lists this workflow on `main`.
- `packages: write` lets the default login push the version's artifacts
  to `ghcr.io`.
- The concurrency group runs one publish at a time and cancels none in
  progress. Where GitHub replaces a pending publish with a later push's,
  the later publish names a version from every commit since the newest
  tag, so no landing is lost.

## The dispatch

The action reads what to do from the dispatch's inputs, not from its own:

| Input | |
|---|---|
| `drive` | The drive, by its id. Required. |
| `component` | The component of the environment or the channel. With none, timber finds the one component. |
| `environment` | The environment to apply: the action runs `timber apply <environment>`. |
| `after` | The channel that an `after` makes: the action runs `timber follow` for its component. |

A dispatch names exactly one of `environment` and `after`. An empty input
counts as not named. Where the action's input `drive` is given, it names
the dispatch's drive, or the action refuses the run.

## The push

On a push of the repository's default branch, the action publishes the
run's commit, then follows each version that the publish named:

```console
timber publish <head> --branch <default branch> --drive <drive> --json
timber follow <version> --component <component> --branch <default branch> --drive <drive> --json
```

It runs one follow for each component that the publish gave a version, in
the order of the publish's answer, whatever another follow answered.
timber refuses a head that the landing has not landed, and the step then
fails with timber's words and runs no follow. A push names its drive by
the action's input `drive`, and the action refuses a push with none.

The action runs in a `workflow_dispatch` or a `push` of the default
branch. It refuses any other event, and a push of another branch or of a
tag, before it downloads, writes or runs anything.

## Inputs

| Input | Default | |
|---|---|---|
| `registry` | | Required. The registry timber's store is in, as `<host>/<root>`, such as `ghcr.io/acme/timber`. |
| `signer` | `main` | The signer that the policy names for this job's reports and moves. |
| `drive` | | The drive a push publishes to, by its id, of letters, digits, `-` and `_`. Required on a push. A dispatch names its drive itself, and `drive`, where given, names the same. |
| `credentials` | | One credential on each line, as `<name>=<value>`. |
| `registry-username` | `${{ github.actor }}` | The username the run logs in to the registry with. |
| `registry-password` | `${{ github.token }}` | The password the run logs in to the registry with. |
| `token` | `${{ github.token }}` | The token the action's checkout, and timber's fetches from it, are authorized with. |

### Credentials

Each line of `credentials` gives an adapter's tool one credential, by the
name that timber's `[credentials]` binds it under:

```yaml
      - uses: boomdrivedev/timber-action@v1
        with:
          registry: ghcr.io/acme/timber
          credentials: |
            onepassword=${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
            dash0=${{ secrets.DASH0_TOKEN }}
```

The name is the text before the first `=`, of letters, digits, `-` and
`_`. The value is the rest of the line. The action masks each value in
the log, writes each to a file of its own that only the runner's user can
read, and removes every file when the run ends, whatever its answer. A
wrong line is refused by its number, and never by its value.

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
| `answer` | The kind of timber's answer: `ok`, `refused`, `unreadable` or `absent`. On a push, `ok` where the publish and each follow exited 0, else the worst kind of their exits: `unreadable` over `refused` over `absent`. |
| `result` | timber's JSON answer, as timber printed it. On a push, the publish's answer. |
| `published` | On a push, one JSON object of each component that the publish gave a version, mapped to its `version` and its `tag`, such as `{"web":{"version":"0.2.0","tag":"v0.2.0"}}`. `{}` where the publish gave none. |

The step fails on any answer but `ok`, carrying timber's words. A follow
sets `answer` to its answer for the dispatched channel, and fails where
it names no such channel. A channel that follow holds, because its
installations did not all last report one version, is `ok`. Where the
publish prints no answer, the action sets no output, and fails naming
timber's exit code and its standard error.

A later job of main's workflow takes a release's tag from `published`
with `fromJSON`. Give the action's step an `id`, and the publish job an
output:

```yaml
jobs:
  publish:
    outputs:
      published: ${{ steps.timber.outputs.published }}
    steps:
      - id: timber
        uses: boomdrivedev/timber-action@v1
  cache:
    needs: publish
    if: fromJSON(needs.publish.outputs.published).flake
    runs-on: ubuntu-latest
    steps:
      - run: echo "the flake's release is $TAG"
        env:
          TAG: ${{ fromJSON(needs.publish.outputs.published).flake.tag }}
```

## The drive's store

timber reads each channel from the drive's timber store, and records each
publish and each move there. A job reaches the store by its own identity.
The timber release that this action installs does not reach the drive's
store from a job. So an apply finds the channel empty and answers
`absent`. A publish job pushes the version's artifacts and its tag to the
registry, and keeps its publish's and its follows' records in the run's
own store, which ends with the run: the drive's channels do not move.

## Runners

The action runs on a Linux runner on X64 or ARM64, with the runner's own
Node 24, `git` and `tar`. It installs the timber release that its pin,
`action/release.json`, names, checked against the SHA-256 that the pin
records, into a folder of the run, and puts nothing on the job's `PATH`.

## Releases

`action/release.json` is the pin of timber that both actions install:
one timber release and the SHA-256 of its `timber-x86_64-linux.tar.gz`
and `timber-aarch64-linux.tar.gz`, on main and at each commit that main
lands. A job that uses `@main`, a version's tag or a landed commit
installs the timber release that the file names there, checked by its
digests.

The pin names timber `0.18.0`. timber's main after `1fe3b667` changed
its store's schema v1 in place, and production's cloud refuses it. The
pin moves to a later timber only once a timber release writes the
cloud's timber store v3 and boomdrive-planner says so. timber `0.18.0`
does not carry timber's sync of the drive's store by the job's identity
(`6bd0536e`). On it, an apply answers `absent`, and a publish job pushes
the version's artifacts and its tag. Its publish and its follows reach
the drive's store only with a timber release that carries the sync.

A maintainer moves the pin on a branch:

```console
devenv shell -- node action/scripts/pin.ts <timber version>
```

The script downloads `timber-x86_64-linux.tar.gz` and
`timber-aarch64-linux.tar.gz` of that timber release, and refuses a
version that is not `<major>.<minor>.<patch>` or a release that lacks
either asset. It writes the timber version and the SHA-256 of each asset
into `action/release.json`, and writes no other file and makes no
commit. The maintainer commits the file as a `feat`, such as
`feat(action): install timber 0.19.0`, and lands it through sluice. The
gate's task `action:release` fails where `action/release.json` does not
name one timber release with the SHA-256 of both Linux assets, or names
`0.0.0`, and where `action/package.json` names a version.

Each landing on main that changes `action.yml`, `*/action.yml` or
`action/**` is a version of the action. On each push of main,
`.github/workflows/publish.yml` runs the released action, `@v1`, with
the drive and the registry from the repository variables `TIMBER_DRIVE`
and `TIMBER_REGISTRY`. timber's publish names the version under
`cliff.toml`, from the Conventional Commits since the newest tag
`v<x.y.z>` that the landed commit reaches, and pushes the tag `v<x.y.z>`
on the commit that main landed. No file of the tree carries the version,
and no workflow makes a release commit. Each commit's type decides how
far the version moves:

- A breaking commit, `<type>(<scope>)!:`, moves the major: one that
  removes an input of either action, makes one required or adds a
  required input, since a caller's `with:` would break.
- A `feat` moves the minor: one that moves the pin to another timber
  release, or adds an input with a default.
- A `fix` of the action's run moves the patch.
- Any other commit makes a prerelease of the next patch.

The workflow's job `draft` makes a draft GitHub release for each release
version that the publish named, whose notes name the timber release that
the pin names at its tag. It makes none for a prerelease, and leaves a
tag that has a release as it is. Its log gives the draft's address. No
workflow publishes a release, since GitHub's Marketplace lists no release
that a workflow publishes.

A maintainer with two-factor authentication opens the draft and
publishes it from its page, with "Publish this Action to the GitHub
Marketplace" chosen. That publish lists the release in the Marketplace.
A release published without the Marketplace is listed by editing it and
choosing the Marketplace.

The publish starts the `major-tag` workflow. It moves the major tag
`v<x>` to the release's commit where the release is the newest published
release of major `x`, and leaves `v<x>` where it is otherwise. A draft
does not count, and a release of another major does not count. Every
other tag stays where timber's publish put it.

A draft that is not wanted is deleted, and its tag stays:

```console
gh release delete v<x.y.z>
```

The first listing waits on the owner of `boomdrivedev`. The owner
accepts GitHub's Marketplace Developer Agreement, then publishes the
first draft with the Marketplace chosen and Deployment as the primary
category.

To roll a release back, move `v<x>` back to the previous release's
commit by hand.

## License

timber-action is licensed under either of

- the Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE)), or
- the MIT license ([LICENSE-MIT](LICENSE-MIT)),

at your option. Copyright (c) 2026 MadSwan LLC.

A contribution comes in under the same two licenses, with a Developer
Certificate of Origin sign-off on each of its commits
([CONTRIBUTING.md](CONTRIBUTING.md)).
