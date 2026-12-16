# Tasks

## 1. The push's inputs and its answer

- [ ] 1.1 In `action/src/bindings.ts`, add `renderStoreBindings(registry)`, the text of timber's `config.toml` for a push: its header comment and `[store] registry = "<host>/<root>"` alone, the value escaped by `tomlString` (`cache-push`, "The push binds the store alone"; design decision 3). In `action/src/bindings.test.ts`, add a snapshot test of it for `ghcr.io/acme/timber`, and one for a registry that needs escaping. Write the snapshots with `devenv shell -- node --test --test-update-snapshots action/src/bindings.test.ts`, and read each new one: it names no `[signing]`, `[landing]` or `[credentials]`. Check that `devenv shell -- moon run action:test` passes.
- [ ] 1.2 Write `action/src/cache-push.ts` with `readCacheInputs(env)`, which reads `checkout`, `registry`, `registry-username` and `registry-password` through `input`, and `registry` through `readRegistry` (`cache-push`, "The push action's inputs", "The checkout is a folder's absolute path", "The push's registry names a host and a root", "The push's login is not empty"; design decision 2). It refuses:
  - an empty `checkout`, a relative one, and one with a line break or a control character, naming `checkout` and its value;
  - a `registry` that is not `<host>/<root>`, in `readRegistry`'s words;
  - an empty `registry-username` or `registry-password`, naming the input and never the password's value.

  It reads no identity token, no event and no other input. Write one table of cases, `action/src/cases/cache-inputs/`, each case the step's environment as the runner gives it, compared as snapshots by a test in `action/src/cache-push.test.ts` (`wrong-input-is-one-table-of-cases-for-each-input`): the fewest inputs with no identity token, no checkout, a relative checkout, a checkout with a line break, a registry host alone, no registry, no registry username and no registry password. Write the snapshots with `devenv shell -- node --test --test-update-snapshots action/src/cache-push.test.ts`, and read each: no answer holds `ghs_password`. Check that `devenv shell -- moon run action:test` passes.
- [ ] 1.3 In `action/src/cache-push.ts`, add the push's command line, `push --left --json`; its environment, `timberEnv` of the runner and the run's folder less `TIMBER_DRIVE`; and `readCachePush(ran)`, which answers `answer`, `result` and the step's failure as design decision 6 says, with `exitKind`, `worst` and `reasonWords` of `timber.ts` (`cache-push`, "timber's push runs with the job's tools and the run's folders", "The push's outputs", "The push's step fails on any answer but ok"). Leave `timber.ts` unchanged. Write a unit test in `action/src/cache-push.test.ts` for each:
  - two entries `ok` and exit 0, which succeeds with `answer` `ok`
  - one entry refused and exit 1, which fails naming the entry's build and its words, with `answer` `refused`
  - a whole refusal `unreadable`, which fails in timber's words
  - no entry and exit 0, which succeeds
  - an entry `absent` and exit 0, which succeeds
  - no JSON and exit 101, which fails naming 101 and the standard error, and sets no output
  - an environment with `TIMBER_DRIVE`, `INPUT_REGISTRY-PASSWORD`, `STATE_folder`, `PATH` and `PROTO_HOME`, of which timber gets `PATH` and `PROTO_HOME` alone, beside the run's four folders

  Check that `devenv shell -- moon run action:test` passes.

## 2. The push's run and its action

- [ ] 2.1 Write `action/src/cache-run.ts`, whose `runCachePush(system)` runs a push in the order of design decision 4: every refusal, `GITHUB_OUTPUT`'s absence among them, before the first act; then the run's folder through `makeRunFolder`; the password's mask; `git -C <checkout> rev-parse --show-toplevel`, failing naming `checkout`, its path and git's words; timber's install through `install`; `renderStoreBindings` and `writeDockerConfig` into the run's folder, with its state and data folders; `timber push --left --json` once, in the checkout, printing its command line and its output; `answer` and `result` through `$GITHUB_OUTPUT`; and the folder removed in a `finally` (`cache-push`). Leave `run.ts` unchanged. Write a unit test for each path in `action/src/cache-run.test.ts`, over the fake `System`:
  - a push answered `ok` in a job with no identity token: the programs run in order, timber's working folder is the checkout, `config.toml` holds `[store]` alone, the login's `auths` holds `ghcr.io` alone with mode `0600`, both outputs are set, the password is masked and printed nowhere else, and the run's folder is removed
  - an empty `checkout`, after which the fake records no download, file or process
  - a checkout that git refuses, which fails naming `checkout`, and downloads and runs no timber
  - an asset whose digest differs, which extracts and runs no timber
  - an entry refused, which fails with `answer` `refused` and `result` set
  - a timber that printed no JSON, which fails and sets no output

  Check that `devenv shell -- moon run action:test` passes.
- [ ] 2.2 Write `action/src/cache-main.ts`, which sets `process.exitCode` to `runCachePush(new NodeSystem())`, and `push/action.yml` (design decision 1): `name: Timber Push`; a one-line `description` that names the push of a checks job's cache entries with the job's own token; the inputs `checkout` and `registry`, required, and `registry-username` and `registry-password`, defaulting to `${{ github.actor }}` and `${{ github.token }}`, each described; the outputs `answer` and `result`; and `runs` with `using: node24`, `main: ../action/src/cache-main.ts` and `post: ../action/src/post.ts`. Add `/push/action.yml` to the inputs of `action:test` in `action/moon.yml`. In `action/src/metadata.test.ts`, assert that `push/action.yml`'s `checkout` and `registry` are required, that its login defaults to the actor and the job's token, that its `main` and `post` name files of the tree from `push/`, and that the tree, outside `.git`, `node_modules`, `.devenv` and `.moon`, holds `action.yml` and `push/action.yml` and no other `action.yml` or `action.yaml` (`marketplace-action`, "One action metadata file, at the root"). Check that `devenv shell -- moon run action:test action:typecheck` passes, and that `devenv shell -- treefmt --ci push/action.yml action/moon.yml` changes nothing.
- [ ] 2.3 Propose to Boom design decisions 2 to 6 as one decision that binds timber-action: the push action takes `checkout` and `registry`, logs in with the job's own token by default, asks for no identity token and reads no event, runs `timber push --left --json` in the checkout with the job's tools and no drive, and fails its step on any answer but `ok`. Load the skill `boom:proposing-claims` first, and cite `timbers-action-pushes-a-checks-jobs-cache-entries` and `a-host-pushes-only-the-cache-entries-of-its-own-tasks`. Check that `boom show <name>` lists the proposed version. No moon task runs a proposal.

## 3. A release of both actions

- [ ] 3.1 In `action/scripts/version.ts`, key the inputs by each action's metadata file, `action.yml` and `push/action.yml`, and make `nextVersion` move the major where an action that the previous release held breaks a caller's `with:`; an action that it did not hold breaks no caller (`action-release`, "The major moves only when a caller's with: would break"; design decision 8). In `action/scripts/release.ts`, read both files at the previous release's tag, where `git show <tag>:push/action.yml` failing means the release did not hold the push, and both files in the tree. In `action/scripts/version.test.ts`, add the cases "the push action's first release", where `1.3.0` with no push action and a push action with two required inputs gives `1.3.1`, "an input of the push action removed", where `1.4.0` gives `2.0.0`, and "a required input added to the push action", where `1.4.0` gives `2.0.0`, beside the existing cases. Check that `devenv shell -- moon run action:test` passes.
- [ ] 3.2 Propose to Boom a new version of `a-timber-action-release-names-one-timber-release-and-its-digests` whose point 4 reads the inputs of `action.yml` and `push/action.yml` at the previous release, an action that it did not hold breaking no caller, and which says that both actions install the one release file's timber (design decision 8). Load the skill `boom:proposing-claims` first, and cite `timbers-action-pushes-a-checks-jobs-cache-entries`. Check that `boom show a-timber-action-release-names-one-timber-release-and-its-digests` lists the proposed version. No moon task runs a proposal.

## 4. The listing and the README

- [ ] 4.1 In `README.md`, after main's publish job, add the section of design decision 10 (`marketplace-action`, "The README shows a checks job's push"):
  - the checks job that `sluice init actions` writes, with the push between its two `# sluice:` lines, as design decision 10 shows it;
  - why the job grants `packages: write`, and that the push needs no `id-token: write`;
  - that the push runs `moon` from the job's `PATH`, which the pool's setup gives it, and pushes only what the checkout's run left;
  - the push's inputs and its outputs, each in a table of its own;
  - in the release section, that each release releases both actions, which install its one timber release.

  No task reads Markdown (`no-task-reads-markdown`), so check this by hand. Copy the checks job into a workflow file of its own in the scratchpad, outside the tree, under `on: workflow_dispatch` with the input `runner`, and check that `devenv shell -- actionlint <the file>` finds no error. Then read the README's inputs and outputs of the push against `push/action.yml`.
- [ ] 4.2 Propose to Boom a new version of `timbers-action-is-a-github-marketplace-action` whose point 1 names `push/action.yml` as the tree's one other action metadata file, which the Marketplace does not list (design decision 9). Load the skill `boom:proposing-claims` first, and cite `timbers-action-pushes-a-checks-jobs-cache-entries`. Check that `boom show timbers-action-is-a-github-marketplace-action` lists the proposed version. No moon task runs a proposal.
