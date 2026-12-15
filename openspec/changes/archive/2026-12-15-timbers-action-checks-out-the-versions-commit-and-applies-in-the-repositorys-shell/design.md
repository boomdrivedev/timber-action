# Design

## Context

`run.ts` reads and refuses everything before the first act. Then it
makes the run's folder, masks the secrets, installs timber, clones the
repository into `<run>/checkout` and checks out `GITHUB_SHA` detached
(`checkout.ts`), writes the credentials, timber's bindings and the
Docker login, and runs one timber command for a dispatch, or a publish
and its follows for a push. Every timber command runs with `timberEnv`:
the runner's variables less `INPUT_*` and `STATE_*`, with
`XDG_CONFIG_HOME`, `XDG_STATE_HOME`, `XDG_DATA_HOME` and `DOCKER_CONFIG`
set to the run's folders. Every effect goes through the seam `System`,
and the unit tests run over its fake.

What timber `v0.18.0`, the release that each release of the action
names, gives this change:

- `timber apply <installation> [--component <c>] [--branch main]
  [--drive <d>] --json` converges one installation on its channel's
  head. timber reads the policy from the branch's landed head, never
  from the checkout (`the-policy-is-read-from-a-landed-revision`). Where
  the adapter's definition names `at_revision = true`, as timber's
  `alchemy` does, the apply is refused, naming both revisions, unless
  `git rev-parse HEAD` in the checkout is the revision that the
  version's index names, and refused where a tracked file has a change
  (`crates/timber/src/profiles/target/adapter/mod.rs`, `at_revision`).
- `timber status [--component <c>] [--drive <d>] --json` reads, moves
  nothing and asks no signer or target. It prints `{"answer", "value":
  {"installations": {"answer", "value": {"installations": [...]}}}}`.
  Each installation is `{"installation", "component", "channel", ...,
  "should": {"answer", "value": {"state": "at", "version", "index"} |
  {"state": "empty"}}}` (`crates/timber-core/src/status.rs`,
  `InstallationStatus` and `HeadAt`).
- `timber verify <version> [--component <c>] --json` prints `{"answer",
  "value": {"component", "version", "tag", "revision", "index", ...}}`,
  where `revision` is the commit that the version's tag names
  (`crates/timber-core/src/verify.rs`, `Verified`). It has no `--drive`.

The action's checkout already holds every branch and every tag, so the
revision of any landed version is in it.

sluice enters a repository's shell the same way on every working copy
(`every-working-copy-is-equipped-by-one-sequence`). Its toolchain
command, for a devenv repository `devenv print-dev-env`, prints shell
code. sluice runs `bash -c 'source "$0" >&2; exec "$@"' <script> env -0`
in the working copy and reads the variables that the script leaves
(`crates/sluice/src/profiles/checks.rs`, `Context::argv` and
`command_env`). The family's hosts run devenv `2.4.0`, the tag `v2.4.0`
of `cachix/devenv` at `b904dcb51fe48c30db250038241507f60752f222`. A
GitHub-hosted runner has no Nix
(`a-timber-release-runs-on-a-runner-with-no-nix`), and gives the
runner's user `sudo` with no password.

See proposal.md for the motivation and for what is out of scope.

## Goals / Non-Goals

**Goals:**

- An environment's apply runs in a checkout at the revision of the
  version that its installation should run, so an `at_revision`
  adapter's check holds.
- An environment's apply runs with the variables of the repository's
  devenv shell at that revision, so the adapter's programs are the
  repository's pins.
- The job stays one step: the action finds or installs what the shell
  needs on a GitHub-hosted runner.
- With timber `0.18.0`, whose status in a job names no version, a run
  does what it does today, with two reads more.

**Non-Goals:**

- Reading an adapter's definition. The action does not know which
  adapter an installation names.
- Caching Nix's store between runs. Each run on a GitHub-hosted runner
  installs and realises from nothing.
- Any shell but devenv's, and any runner but Linux on X64 or ARM64.

## Decisions

### 1. The revision comes from status, then verify

Before an environment's apply, the action runs
`timber status [--component <c>] --drive <d> --json`. It takes the one
installation whose `installation` is the dispatched environment, and
whose `component` is the dispatched one where the dispatch names one.
Where that installation's `should` answers `ok` with `state` `at`, it
runs `timber verify <version> --component <its component> --json`, and
takes `value.revision` where it is a commit of 40 or 64 lowercase hex
digits. The apply itself keeps its command line, `--component` only
where the dispatch names one.

The status read and the apply each read the channel's head on their
own. Where the channel moves between them, the apply's check refuses,
naming both revisions, and the next dispatch applies the newer version.
verify names the revision of the version's tag, and the check compares
the index's revision. A publish makes both from the one landed revision
that it publishes, so they differ only for a tag moved by hand, which
the check refuses.

- Not taken: the version's tag in the checkout. Its name carries the
  component's tag prefix, which only timber's policy gives.
- Not taken: the index's revision read from the registry. The action
  would read timber's store itself, beside timber.
- Not taken: a field of status, or a flag of apply, that names the
  revision. Each is a change of timber's, and the action names timber
  `0.18.0`, which verify serves already.
- Not taken: a dispatch input that names the version. The cloud's
  dispatch names the environment, and the channel may move between the
  dispatch and the run.

### 2. Every environment's apply runs at the revision

The action checks out the version's revision for every environment's
apply, whatever adapter it names. The action cannot tell an
`at_revision` adapter from another without reading timber's adapter
definitions: timber's own, the host's and the repository's
(`timber-meets-each-system-through-an-adapter`). Any adapter's runs, at
the version's revision, see the files that the version was built from.

- Not taken: a check out for an `at_revision` adapter alone. No timber
  command answers which adapter an installation names.

### 3. A read that names no revision leaves the run's commit

Where status or verify names no revision (apply-run, "A read that names
no revision leaves the run's commit"), the action prints one line that
says why, with the read's words, and applies at the run's commit. The
step's outputs and failure stay the apply's (apply-run, "The step's
outputs are timber's answer"). An empty channel then still answers
`absent` in timber's words, as today, and timber `0.18.0` behaves as
today.

The reads' command lines and their standard error are printed, as every
timber command's are. Their JSON is not printed: the log's answer is the
apply's.

- Not taken: failing the step on a read that names no revision. The
  step would end with no apply's answer, and an empty channel would fail
  in the action's words and not timber's.

### 4. A checkout of the revision that fails is the step's failure

The action runs `git -C <checkout> checkout --quiet --detach <revision>`
with the same environment as the checkout's own `checkout`, the token
kept out of the command line. Where git exits other than 0, the step
fails naming the revision and git's words, and no apply runs: the
action knows the version's revision and cannot reach it.

### 5. The repository's shell is devenv, found by devenv.nix

Once the checkout is at the revision that the apply runs at, the action
looks for `devenv.nix` at its root. Where it is there, the apply runs in
the repository's devenv shell (repository-shell). The follow, the
publish and the reads never enter it.

- Not taken: an input naming the command that prints the shell. It adds
  an input that no caller needs yet.
- Not taken: sluice's `[tests] toolchain` read from the repository. An
  operator of timber need not use sluice.

### 6. The shell is entered once, and timber runs with its variables

The action runs `devenv print-dev-env` in the checkout and writes what
it prints to `<run>/shell.sh`, mode `0600`. It runs
`bash -c 'source "$0" >&2; exec env -0' <run>/shell.sh` in the checkout,
and splits what that prints on NUL bytes, each part a name and a value
at its first `=`. timber's apply then runs with `timberEnv` over those
variables in place of the runner's: the action's inputs out, and the
run's four folders set over any value that the shell gives. devenv and
`bash` run with the runner's variables less `INPUT_*` and `STATE_*`.

This is sluice's entry, so the family enters a devenv shell one way.
devenv's own files stay in the runner's home, and timber's in the run's
folders.

- Not taken: `devenv shell -- <timber> apply ...`. devenv and its Nix
  would run with timber's configuration and data folders, the shell's
  values would stand over the run's, and the fake could not show which
  variables timber saw.

### 7. devenv is the runner's, else the action's on a GitHub-hosted runner

1. Where `devenv version` exits 0 with the runner's `PATH`, the action
   uses that `devenv` and installs nothing.
2. Else, where `RUNNER_ENVIRONMENT` is `github-hosted`, the action
   installs Nix where `nix --version` does not exit 0, builds devenv with
   Nix, and uses that devenv.
3. Else the step fails, naming `devenv.nix` and the runner's lack of
   `devenv`, and installs nothing.

GitHub sets `RUNNER_ENVIRONMENT` to `github-hosted` or `self-hosted`. A
runner that sets neither counts as self-hosted.

- Not taken: setup steps in the job before the action. The job runs no
  step but the action's (`timber-runs-in-a-ci-job-by-its-own-action`,
  outcome 8), and its operator "needs no Nix or installer of their own".
- Not taken: installing Nix on a self-hosted runner. The action would
  change a machine that its operator keeps, beyond the one run.
- Not taken: a composite action around `cachix/install-nix-action`. The
  action is `node24`, and would hold a third party's action and leave
  Node for the shell's steps.

### 8. Nix from its upstream release tarball, for the runner's user

The action downloads
`https://releases.nixos.org/nix/nix-<version>/nix-<version>-<system>.tar.xz`,
`<system>` `x86_64-linux` or `aarch64-linux` from the runner's machine,
into the run's folder. It checks its SHA-256 against
`action/shell.json`, as it checks timber's assets, extracts it with
`tar -xJf`, and runs
`sh <unpacked>/nix-<version>-<system>/install --no-daemon --no-channel-add --no-modify-profile`.
The installer makes `/nix` with `sudo` and gives it to the runner's
user. The action then runs Nix as `$HOME/.nix-profile/bin/nix`, and puts
nothing on the job's `PATH`.

The pin is Nix `2.36.1`, the release that `https://nixos.org/nix/install`
names on 2026-12-15, with the digests that it names:
`f2e2db957cdd61d1553e1080e984044413cf46c714ce06ba2e2cc9b84297e678` for
`x86_64-linux` and
`ca50328973f037ebb2be99c06929b460c225360d400a41c7d31ea005138333ec` for
`aarch64-linux`.

- Not taken: a multi-user install. It adds build users and a daemon for
  one job's builds on a machine that ends with the job.
- Not taken: `curl https://nixos.org/nix/install | sh`. The release it
  installs moves with no change of the action's.
- Not taken: another installer of Nix. It is a third party's binary and
  Nix distribution, where upstream's tarball serves.

### 9. devenv built by Nix at a pinned revision

The action runs
`nix build --extra-experimental-features "nix-command flakes" --accept-flake-config --out-link <run>/devenv "github:cachix/devenv/<revision>?narHash=<narHash>#devenv"`,
and uses `<run>/devenv/bin/devenv`. The NAR hash makes Nix refuse any
other source. `--accept-flake-config` takes the cache that devenv's
flake names, so Nix substitutes devenv and does not compile it, where
the runner's user may set a cache. The out-link keeps the build in the
run's folder, which the run removes.

The pin is devenv `2.4.0`, the revision
`b904dcb51fe48c30db250038241507f60752f222`, which the family's hosts
run. Its NAR hash,
`sha256-MCSbrGsgWXod/Qzk4v5tYO/fev1d5OcEGZ2vzVAvMfQ=`, is the one that
`nix flake prefetch --json github:cachix/devenv/b904dcb51fe48c30db250038241507f60752f222`
gave on 2026-12-15. The flake's package `devenv` is the CLI.

- Not taken: `nix profile install`. It writes the runner user's
  profile, and its command's name differs across Nix's releases.
- Not taken: nixpkgs' devenv. It pins a nixpkgs revision as well, and
  nixpkgs may trail devenv's release.

### 10. The pins are a tracked file of their own

`action/shell.json` holds:

```json
{
  "nix": {
    "version": "2.36.1",
    "tarballs": {
      "x86_64-linux": "f2e2db957cdd61d1553e1080e984044413cf46c714ce06ba2e2cc9b84297e678",
      "aarch64-linux": "ca50328973f037ebb2be99c06929b460c225360d400a41c7d31ea005138333ec"
    }
  },
  "devenv": {
    "version": "2.4.0",
    "revision": "b904dcb51fe48c30db250038241507f60752f222",
    "narHash": "sha256-MCSbrGsgWXod/Qzk4v5tYO/fev1d5OcEGZ2vzVAvMfQ="
  }
}
```

`run.ts` reads it with the release file, before the first act, and
refuses it there (run-inputs). A change moves a pin. The release
script, which writes `release.json` whole, leaves it as it is, and main
carries the same pins as every release.

- Not taken: the pins in `release.json`. The release script writes that
  file from the timber release alone, and main's names no timber.

### 11. The order of an environment's run

After the folder, the masks, timber's install, the checkout at the
run's commit, the credentials, the bindings and the Docker login:

1. `timber status`, then `timber verify` where status names a version.
2. The checkout of the revision, where verify names one.
3. `devenv.nix` looked for; where it is there, devenv found or installed,
   and the shell entered.
4. `timber apply`, with the shell's variables or the runner's.

The reads run before the shell, so a read never waits on the shell, and
the shell is that of the revision that the apply runs at.

### 12. The release

No input or output of `action.yml` changes. By the version rule
(action-release, "The major moves only when a caller's with: would
break"), the next release moves the minor where it names another timber
release, and the patch otherwise.

## Risks / Trade-offs

- [A run on a GitHub-hosted runner installs Nix, builds devenv and
  realises the repository's shell from nothing, which takes minutes, and
  longer where the shell builds a package that no cache holds.] → A
  repository names its own cache in its `devenv.yaml`. Keeping Nix's
  store between runs waits on a later change.
- [A repository's shell that changes a tracked file when entered, such
  as a formatter run at entry, makes the apply's check refuse "a change
  to a tracked file".] → The refusal names the checkout. The repository
  keeps its tracked files as they landed, which its gate already checks.
- [The channel moves between the status read and the apply.] → The
  apply's check refuses naming both revisions, and applies nothing. The
  next dispatch applies the newer version.
- [The shell's variables carry the job's `GITHUB_*` and its identity
  token's request variables to the repository's shell's code.] → timber
  hands the same variables to each adapter's runs today. The action's
  inputs, with every credential, never reach the shell.
- [`RUNNER_ENVIRONMENT` is not set on an old runner.] → The runner
  counts as self-hosted, and a repository with `devenv.nix` is refused
  in words that name the lack of `devenv`.
- [Nix's tarball needs `xz` to extract.] → GitHub's Ubuntu runners hold
  it. Where `tar` cannot extract it, the step fails with tar's words.

## Migration Plan

No caller's workflow changes. The behaviour ships in the action's next
release. To roll it back, move the major tag back to the previous
release's commit by hand, as the README says.
