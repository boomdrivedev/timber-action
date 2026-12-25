# Tasks

Run each command from the checkout's root as written, one at a time. Each
new test's name begins `GitHub's registry: `. A check that names tests
passes only when its output lists each of them by name: with a pattern
that matches none, node still counts the file as one pass and exits 0. No
moon task runs one test by its name, so those checks call `node --test`,
the program of `action:test`, or of `action:test-github` and
`action:test-seam` where the task says so.

The proof on GitHub is a person's (design.md, "The proof that a person
makes"). It is no task here.

## 1. The input

- [x] 1.1 In `action.yml`, add the input `github-token`, not required, with the default `${{ github.token }}` and a description that says it is the job's own token, that the run signs in to GitHub's registry with it, and that no step gives it (design 2). In `action/src/metadata.test.ts`, test "GitHub's registry: the root action's github-token is not required and is the job's own token", and that `push/action.yml` declares no such input. Verify with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test --test-name-pattern "^GitHub's registry: " action/src/metadata.test.ts`.
- [x] 1.2 In `action/src/inputs.ts`, read `github-token` into `Inputs`, and refuse an empty one right after an empty `token`, as `the input github-token is empty`. Give `INPUT_GITHUB-TOKEN` a value in each case of `action/src/cases/inputs/` that comes to that line or passes it, add the case `no-github-token.json`, and write the snapshot again with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test --test-update-snapshots action/src/inputs.test.ts`. Read the snapshot's diff: the new case alone is refused for `github-token`, and each other case keeps its words. Verify with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test action/src/inputs.test.ts`.

## 2. The login

- [x] 2.1 In `action/src/docker.ts`, let `renderDockerConfig` and `writeDockerConfig` take a list of logins, none of them giving an empty `auths`, and correct the file's first comment. Give the push action's call in `action/src/cache-run.ts` a list of its one login. In `action/src/docker.test.ts`, test "GitHub's registry: two logins stand under their two hosts, in one file with mode 0600". Verify with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test action/src/docker.test.ts`.
- [x] 2.2 Verify that the push action's login did not change with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test --test-name-pattern "^a push answered ok, in a job with no identity token" action/src/cache-run.test.ts`, with no edit to that file.
- [x] 2.3 Add `action/src/github-registry.ts` with the host `ghcr.io`, the function that gives the run's logins (design 1, 3), and the words of design 4 and 5, each a function of values. Add `action/src/github-registry.test.ts`: the cloud's own registry gives `ghcr.io` alone; another outside registry gives both, each with its own username and password; a registry on `ghcr.io` gives the one login of `registry-username` and `registry-password`; and a host such as `ghcr.io.example.com` counts as another one. Verify with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test action/src/github-registry.test.ts`.
- [x] 2.4 In `action/src/run.ts`, write the logins of 2.3 with the runner's `GITHUB_ACTOR`, mask `github-token` with the other values before anything is printed, print the line of design 5 where there is a second registry, and correct the file's first comment. Give the runner of `action/src/run.test.ts` an `INPUT_GITHUB-TOKEN` and a `GITHUB_ACTOR` that differ from its other tokens and its username. Replace the test "a hosted registry gets no login" with "GitHub's registry: an account on the cloud's own registry logs in to ghcr.io alone, on a dispatched apply, a dispatched follow, a push and a deleted branch", and let "the sign-in's registry is the one the bindings and the login name" expect both logins. Verify with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test --test-name-pattern "^GitHub's registry: an account on the cloud's|^the sign-in's registry is the one" action/src/run.test.ts`.
- [x] 2.5 In `action/src/run.test.ts`, test "GitHub's registry: an account on ghcr.io has the one login and the log that it had", which finds one login with `registry-password` and no line on a second registry; and "GitHub's registry: the job's own token is in its mask and the Docker configuration alone", over each file written, each program's arguments and variables, and the log. Verify with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test --test-name-pattern "^GitHub's registry: (an account on ghcr|the job's own token)" action/src/run.test.ts`.

## 3. The reads of an older version

- [x] 3.1 In `action/src/run.test.ts`, test "GitHub's registry: a push's follow moves a channel off a version published to ghcr.io": the account is on `registry.timber.dev`, and the fake timber's follow answers refused by the store `OCI registry ghcr.io/acme-inc/shop/acme/web` unless the Docker configuration holds the job's own token for `ghcr.io`. The step succeeds, and the bindings that the publish found name `registry.timber.dev/acme/shop` alone. Verify with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test --test-name-pattern "^GitHub's registry: a push's follow" action/src/run.test.ts`.
- [x] 3.2 In `action/src/apply.github.test.ts`, let a job choose the registry that its sign-in names, and let the stand-in timber's `verify` and `apply` answer refused by the store `OCI registry ghcr.io/acme/shop/<repository>`, where the job asks for that, unless the file under `DOCKER_CONFIG` holds the job's own token for `ghcr.io` and no login to `registry.timber.dev`. Give the job `GITHUB_ACTOR` and `INPUT_GITHUB-TOKEN`. Test "GitHub's registry: an apply of an older version reads it from ghcr.io, for an account on the cloud's own registry", with the real profile. Verify with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test action/src/apply.github.test.ts`, the one file of `action:test-github`.
- [x] 3.3 Verify that the seam needed no new operation: `git diff --exit-code "$(git merge-base bolt/timbers-action-binds-the-registry-its-sign-in-names HEAD)" -- action/src/system.ts action/src/node-system.ts` finds nothing, and the file's mode holds in both profiles with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test --test-name-pattern "a file is written with its mode" action/src/system.seam.test.ts`, a test of `action:test-seam`.

## 4. The words of a refusal

- [x] 4.1 In `action/src/run.ts`, add the line of design 4 to each failure whose words hold `ghcr.io/`, where the run's registry is on another host. In `action/src/run.test.ts`, test "GitHub's registry: a refusal there says what the job's own token reads", for a follow refused in the form of `v0.24.6` and an apply refused in the one form, each with timber's words first and the line once, and the outputs timber's own. Verify with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test --test-name-pattern "^GitHub's registry: a refusal there" action/src/run.test.ts`.
- [x] 4.2 In `action/src/run.test.ts`, test "GitHub's registry: no other failure gains the line", for a publish refused by the store on `registry.timber.dev`, for a refusal on `ghcr.io` in a job whose account is on `ghcr.io`, and for the first of two follows of which the second alone names `ghcr.io/`. Verify with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- node --test --test-name-pattern "^GitHub's registry: no other failure" action/src/run.test.ts`.

## 5. The README

- [x] 5.1 In `README.md`, add `github-token` to the table under "Inputs", and say in the bullet of `packages: write` that timber also reads each version published to `ghcr.io` before the account took another registry, and writes later claims beside it. Under "Another registry" and "From `v1` to `v2`", say that each job signs in to `ghcr.io` too, with its own token, and that no step changes for it. Leave the example workflows as they are. No moon task reads Markdown. Verify that `grep -c '^| .github-token. |' README.md` prints 1, and that `git diff "$(git merge-base bolt/timbers-action-binds-the-registry-its-sign-in-names HEAD)" -- README.md | grep -cE '^[-+] +(packages|uses|- uses):'` prints 0.
- [x] 5.2 In `README.md`, add "### Older versions on GitHub's registry" under "The drive's store": a version stays where it was published; which commands read it there and that a publish never does; what the job's own token reads; the role under "Manage Actions access" that a package of another repository, or one that no job published, needs; that a public package needs none; the line that the step's failure adds; and that a registry on another host that the account has left gets no login. The words speak of any project. No moon task reads Markdown. Verify that `grep -c "Manage Actions access" README.md` prints 1 or more.

## 6. The files together

- [x] 6.1 Format with `devenv shell -- treefmt`, which runs with no sluice, and lint with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- biome lint action/src/inputs.ts action/src/docker.ts action/src/docker.test.ts action/src/github-registry.ts action/src/github-registry.test.ts action/src/run.ts action/src/run.test.ts action/src/apply.github.test.ts action/src/cache-run.ts action/src/metadata.test.ts`.
- [x] 6.2 Verify the types of the package with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- moon run action:typecheck`.
- [x] 6.3 Once everything is committed, run the whole gate once with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names`, with no command after it. Its required checks run only in the pool `forge`, so on this host it runs none of them: run them and every test here with `sluice exec bolt/timbers-action-binds-the-registry-its-sign-in-names -- moon run ':#check-static' ':#check-openspec' ':#check-fast'`. Name each red task and the failed test.

## Commits

- The commit of the code is a `feat(action)`: it adds an input with a
  default. The README's is `docs(readme)`.
- No commit touches `.github/workflows/`, `action/release.json` or
  `push/action.yml`.
