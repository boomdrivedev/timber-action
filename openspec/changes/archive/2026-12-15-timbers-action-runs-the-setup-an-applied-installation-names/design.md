# Design

## Context

On the bolt `timbers-action-applies-at-the-versions-revision`, an
environment's run goes: every refusal, the run's folder, the masks,
timber's install, the clone at the run's commit, the credentials, the
bindings and the Docker login; then `timber status` and `timber verify`
(`readShould`, `readRevision` in `timber.ts`), the checkout of the
version's revision (`checkOutRevision`), and, where that checkout holds
`devenv.nix`, devenv found or built with Nix and the shell entered
(`shell.ts`, pinned by `action/shell.json` through `shell-pins.ts`).
timber's apply then runs with `timberEnv` over the shell's variables or
the runner's. Every effect goes through the seam `System`, and the unit
tests run over its fake. See proposal.md for why the shell goes.

What timber gives this change:

- `timber status --json` answers each installation as `{"installation",
  "component", "channel", ..., "applied_by", "should", ...}`, in
  `value.installations.value.installations`
  (`crates/timber-core/src/status.rs`, `InstallationStatus`). Its
  installations come from the policy at the branch's landed head
  (`the-policy-is-read-from-a-landed-revision`), so they answer even
  where `should` cannot read the drive's store. timber `0.19.0`, the
  newest release, names no `setup`.
- timber's change `an-environments-binding-names-its-setup` reads
  `setup` from the installation's binding in `.config/timber.toml`, such
  as `setup = "proto"`, and hands the name to the action. It is not yet
  written.
- An adapter's runs run in the checkout with the host's variables less
  what its definition drops
  (`an-adapter-definitions-runs-run-in-the-checkout-and-its-read-knows-no-version`),
  so `PATH` and `PROTO_HOME` reach them as timber's apply has them.

What proto gives it, read at proto's tag `v0.63.1` on 2026-12-15:

- Each release carries `proto_cli-<target>.tar.xz` for
  `x86_64-unknown-linux-gnu` and `aarch64-unknown-linux-gnu`, each
  holding `proto_cli-<target>/proto` and `proto_cli-<target>/proto-shim`
  beside a README, a changelog and a licence, and a `.sha256` of each.
- proto's own installer extracts both programs into `$PROTO_HOME/bin`,
  then runs `proto setup`, which writes the user's shell profiles.
- `proto install`, with no argument, installs every tool that the
  `.prototools` files it reads pin, into `$PROTO_HOME/tools`, and links
  each into `$PROTO_HOME/shims` and `$PROTO_HOME/bin`.
- The family's hosts run proto `0.63.1`, and moon `2.6.1`, which this
  repository pins, sets up the same.

## Goals / Non-Goals

**Goals:**

- An environment's apply finds the version's own pinned tools, from the
  setup that its installation names, with the job still one step.
- The action installs no Nix and no devenv, and installs only a setup
  whose digest it checks.
- With a timber whose status names no setup, a run does what it does
  today with the runner's variables.

**Non-Goals:**

- Reading timber's policy file. The action reads what timber answers.
- Any setup but proto, and any runner but Linux on X64 or ARM64 with
  glibc.
- Installing a program's packages, such as `node_modules`.

## Decisions

### 1. The setup is read from status's installation

The action reads `setup` from the same installation of status's answer
that names the version: the one of the environment's name, of the
dispatched component where one is named. `setup` beside `applied_by` is
where timber's change `an-environments-binding-names-its-setup` is to
hand the name. The reader takes a string as one name, and an array of
strings as names in their install order, each name once at its first
place. A `setup` left out, `null` or `[]` names no setup. Any other
value is refused (decision 3).

The installation is found once, and both the version and the setup are
read from it. Where `should` names no version, as for an empty channel
or a store the job cannot reach, the setup is still read.

- Not taken: the action reads `.config/timber.toml` itself. It would
  read timber's policy beside timber, at a revision of its own choosing,
  and diverge from timber's reader.
- Not taken: an input of the action naming the setup. The binding names
  it (`an-installation-applied-in-ci-names-its-setup`, point 1), and a
  second place could name another.
- Not taken: a dispatch input. The cloud's dispatch names the
  environment, and the binding can change between the dispatch and the
  run.
- Not taken: a reader of one shape alone. The claim allows one name or
  a list, and timber's change is not yet written; a reader of both
  serves either.

### 2. No setup known applies with the runner's variables

Where status does not answer, names no one installation, or the
installation names no setup, the action prints one line that says why,
installs nothing, and runs the apply with the runner's variables, as
today. The apply's answer stays the step's (installation-setup, "An
installation with no setup applies with the runner's variables").

- Not taken: failing the step where no setup is known. timber `0.18.0`
  and `0.19.0` name none, and every apply of today's releases would
  fail.

### 3. proto alone is known, and anything else is refused at once

`setup.ts` knows `proto`. Right after status's read, before verify, the
checkout of the revision and any download, the action checks every name.
A name it does not know, or a `setup` of another form, fails the step
naming the installation, the value and the known setups, `proto`. No
apply runs and no output is set. `nix` and `devenv` are refused as any
unknown name: an apply builds no Nix package
(`nix-is-installed-on-a-github-hosted-runner-only-to-build-nix-packages`).

- Not taken: skipping an unknown name. The apply would run without the
  tools that the binding asks for, and fail in an adapter's words.

### 4. proto from its release asset, pinned in action/setups.json

The action downloads
`https://github.com/moonrepo/proto/releases/download/v<version>/proto_cli-<target>.tar.xz`,
`<target>` `x86_64-unknown-linux-gnu` on X64 and
`aarch64-unknown-linux-gnu` on ARM64, into the run's folder. It checks
its SHA-256 with `install.ts`'s `sha256` against `action/setups.json`,
and only then runs
`tar -xJf <archive> -C <run>/proto/bin --strip-components 1 proto_cli-<target>/proto proto_cli-<target>/proto-shim`.

`action/setups.json` holds:

```json
{
  "proto": {
    "version": "0.63.1",
    "assets": {
      "proto_cli-x86_64-unknown-linux-gnu.tar.xz": "f4712f107ab31403ca3454e3cefcc96433f8970dbedc3cb310624ca537a64ea0",
      "proto_cli-aarch64-unknown-linux-gnu.tar.xz": "8809a83ebd818aeb34d9144a55c1726dd959212bc745ed9c6c0f9367a153893b"
    }
  }
}
```

The digests are those of GitHub's release assets and of their `.sha256`
files on 2026-12-15, and the x86_64 one that of the asset as
downloaded. The file is keyed by asset name, as `release.json` is.
`run.ts` reads it with the release file, before the first act, and
refuses it there (run-inputs, "Every refusal comes before anything is
downloaded, written or run"), whatever the dispatch. The release script
leaves it as it is, so main and every release carry the same pins, and
a change moves a pin.

- Not taken: proto's install script. It installs whatever release a
  redirect names, unchecked, and runs `proto setup`, which writes the
  runner user's shell profiles.
- Not taken: `moonrepo/setup-toolchain` or `moonrepo/setup-proto`. A
  second action in the job that can sign timber's moves breaks
  `a-tool-runs-in-a-workflow-only-as-one-step-of-its-own-action`.
- Not taken: the musl assets. proto's own installer takes the gnu build
  on a glibc runner, as GitHub's Ubuntu runners are.
- Not taken: the newest proto, `0.65.0`. The family's hosts and moon
  `2.6.1` run `0.63.1`, so the job's tools match the hosts'.
- Not taken: the pins in `release.json`. The release script writes that
  file from the timber release alone.

### 5. The version's pins, installed into the run's folder

`PROTO_HOME` is `<run>/proto`. Once the checkout is at the revision that
the apply runs at, and where it holds `.prototools` at its root, the
action runs `<run>/proto/bin/proto install` in the checkout. proto runs
with the runner's variables less `INPUT_*` and `STATE_*`, with
`PROTO_HOME` set and `PATH` beginning `<run>/proto/shims:<run>/proto/bin`.
Its command line, its standard output and its standard error go to the
log. Where it exits other than 0, the step fails naming `proto install`,
its exit and its standard error. It runs with no standard input, so it
never waits on a prompt.

Where the checkout holds no `.prototools`, nothing is installed but
proto, and the log says so.

- Not taken: `PROTO_HOME` at `~/.proto`. On a self-hosted runner, the
  run's tools would outlive it and mix with the runner's own.
- Not taken: the runner's `proto`. Its version is not the action's pin,
  and the claim asks the action to install the setup it checks.
- Not taken: `proto install` before the checkout of the revision. The
  pins would be the run's commit's and not the version's.

### 6. timber's apply runs with proto's variables

The setup's variables are the runner's, with `PROTO_HOME` set and `PATH`
of `<run>/proto/shims`, `<run>/proto/bin` and then the runner's `PATH`,
the order proto's own activation writes. timber's apply runs with
`timberEnv` over them, so the action's inputs are out and the run's
four folders stand over any value. The reads, a follow and a push's
publish and follows keep the runner's variables.

### 7. The order of an environment's run

After the folder, the masks, timber's install, the clone, the
credentials, the bindings and the Docker login:

1. `timber status`; the installation found, and its setup checked.
2. `timber verify`, where status names a version.
3. The checkout of the revision, where verify names one.
4. Each setup installed: proto's download, its digest, its extraction,
   then `proto install` where the checkout holds `.prototools`.
5. `timber apply`, with the setup's variables or the runner's.

The setup comes after the checkout, so its pins are the revision's, and
after the reads, which need no tool of the repository's.

### 8. The devenv shell goes whole

`shell.ts`, `shell-pins.ts`, `action/shell.json` and their tests go.
The action no longer reads `devenv.nix`, and `RUNNER_ENVIRONMENT`
decides nothing: the setup installs the same way on every runner. The
capability `repository-shell` is retired, its every requirement removed:
the change's `.openspec.yaml` sets `retire_capabilities: true`, so its
archive deletes `openspec/specs/repository-shell/spec.md`, and no spec
of that name remains to validate.

- Not taken: keeping `repository-shell` with one requirement that the
  action enters no shell. Its purpose would still describe the devenv
  shell that this change removes.
The proposed decision `timbers-action-applies-in-the-repositorys-devenv-shell`
is withdrawn, as the accepted
`an-installation-applied-in-ci-names-its-setup` decides otherwise.

### 9. The release

No input or output of `action.yml` changes. By the version rule
(action-release, "The major moves only when a caller's with: would
break"), the next release moves the minor where it names another timber
release, and the patch otherwise. No release has carried the devenv
shell, which stays on the bolt.

## Risks / Trade-offs

- [timber's change hands the setup in another key or shape than
  `setup` beside `applied_by`.] → The action reads one key of the
  installation, in one function with its tests. Until a timber names
  it, the action installs no setup and says so in the log, so a
  mismatch shows as a run with no setup, never as a wrong install.
- [proto downloads each pinned tool from its own source, and GitHub's
  anonymous rate limit or a tool's outage fails `proto install`.] → The
  step fails in proto's words. A token for proto waits on a later
  change (proposal, out of scope).
- [`proto install` writes a tracked file, such as a lockfile missing a
  record, so the apply's check at the version's revision refuses a
  change to a tracked file.] → The refusal names the checkout. The
  repository lands its pins whole, as its hosts' install writes them.
- [A `.prototools` above the checkout, on a self-hosted runner, adds
  pins of its own.] → The checkout is under the runner's temporary
  folder, which holds none on a GitHub-hosted runner, and the runner's
  operator keeps that folder.
- [`tar` needs `xz` to extract proto.] → GitHub's Ubuntu runners hold
  it. Where `tar` cannot extract, the step fails with tar's words.
- [Each run downloads proto and every pinned tool.] → No cache is kept
  between runs, as a pool's job restores none either. A cache waits on a
  later change.

## Migration Plan

No caller's workflow changes. A repository that wants its tools in an
apply names `setup = "proto"` in the installation's binding once timber
reads it, and pins its tools in `.prototools`. The behaviour ships in
the action's next release from main. To roll it back, move the major tag
back to the previous release's commit by hand, as the README says.
