# timber-action

Apply a [timber](https://github.com/boomdrivedev/timber) environment in a
GitHub job, signed with the job's own identity.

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

## The dispatch

The action reads what to do from the dispatch's inputs, not from its own:

| Input | |
|---|---|
| `drive` | The drive, by its id. Required. |
| `component` | The component of the environment or the channel. With none, timber finds the one component. |
| `environment` | The environment to apply: the action runs `timber apply <environment>`. |
| `after` | The channel that an `after` makes: the action runs `timber follow` for its component. |

A dispatch names exactly one of `environment` and `after`. An empty input
counts as not named. The action runs only in a `workflow_dispatch`, and
refuses any other event.

## Inputs

| Input | Default | |
|---|---|---|
| `registry` | | Required. The registry timber's store is in, as `<host>/<root>`, such as `ghcr.io/acme/timber`. |
| `signer` | `main` | The signer that the policy names for this job's reports and moves. |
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
| `answer` | The kind of timber's answer: `ok`, `refused`, `unreadable` or `absent`. |
| `result` | timber's JSON answer, as timber printed it. |

The step fails on any answer but `ok`, carrying timber's words. A follow
sets `answer` to its answer for the dispatched channel, and fails where
it names no such channel. A channel that follow holds, because its
installations did not all last report one version, is `ok`.

## The drive's store

timber reads the channel from the drive's timber store, which a job
reaches by its own identity. The timber release that this action
installs does not reach the drive's store from a job yet, so the apply
finds the channel empty and answers `absent` until that lands in a timber
release that the action names.

## Runners

The action runs on a Linux runner on X64 or ARM64, with the runner's own
Node 24, `git` and `tar`. It installs the timber release that its own
release names, checked against the SHA-256 that the release recorded,
into a folder of the run, and puts nothing on the job's `PATH`.

## Releases

A release names one timber release. A maintainer of
`boomdrivedev/timber-action` starts the `release` workflow from main,
with the timber version it installs:

```console
gh workflow run release.yml --ref main -f timber=0.18.0
```

The workflow offers timber `0.18.0` alone. timber's main after
`1fe3b667` changed its store's schema v1 in place, and production's
cloud refuses it, so a release names timber `0.18.0` alone until the
design rules on a timber v2. timber `0.18.0` does not carry timber's sync
of the drive's store by the job's identity (`6bd0536e`), so the apply
answers `absent` until a release of the action names a timber release
that carries it.

The workflow refuses to run off main. `action/scripts/release.ts`
downloads `timber-x86_64-linux.tar.gz` and `timber-aarch64-linux.tar.gz`
of that timber release, and refuses a version that is not
`<major>.<minor>.<patch>` or a release that lacks either asset. It writes
the timber version and the SHA-256 of each asset into
`action/release.json`, and the action's version into
`action/package.json`, in a release commit off main,
`chore(release): v<x.y.z>`. Main keeps naming `0.0.0` and no digest, so a
job that uses `@main` installs nothing.

The version follows the inputs of `action.yml` at the previous release:

- The first release is `1.0.0`.
- An input removed, an input made required, or a required input added
  moves the major: a caller's `with:` would break.
- Otherwise, a release that names another timber release moves the minor.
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

## License

timber-action is licensed under either of

- the Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE)), or
- the MIT license ([LICENSE-MIT](LICENSE-MIT)),

at your option. Copyright (c) 2026 MadSwan LLC.

A contribution comes in under the same two licenses, with a Developer
Certificate of Origin sign-off on each of its commits
([CONTRIBUTING.md](CONTRIBUTING.md)).
