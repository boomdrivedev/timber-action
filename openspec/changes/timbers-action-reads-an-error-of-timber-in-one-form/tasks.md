# Tasks

Every command runs from the checkout's root as written, one at a time. Each
new test's name begins `the one form: `, and holds its expected words in the
test itself, so no snapshot changes. A check that names tests passes only
when its output lists each of them by name: with a pattern that matches
none, node still counts the file as one pass and exits 0. No moon task runs one test by its
name, so those checks call `node --test`, the program of `action:test`. Read
design.md's "Facts for the builder to check again" first.

## 1. The root action

- [x] 1.1 In `action/src/timber.ts`, let `kindOf` read `error` before `answer`, with a word that it does not know as `unreadable`, and export it (design 2, 4). Let `reasonWords` give an `error`'s kind, its message and each command of `next` (design 3), and pass over a member that is missing or of another type. Correct the comments of both and the file's first comment, which says how timber prints an answer. In `action/src/timber.test.ts`, test through `readCommand`: each of the three kinds with its exit; a message of two lines, with and without a last line's end; a `next` of none, one and two commands; further members that are not shown; the kind `rate_limited`; no `message`; a `next` that is no list, and one with an item that is no text; an `error` that is a text, or that has no `kind`, as no answer. Verify with `sluice exec main -- node --test --test-name-pattern "^the one form: a command" action/src/timber.test.ts`, each test named so.
- [x] 1.2 In `action/src/timber.test.ts`, test each part that is answered on its own, in the new form: `readFollow` and `readVersionFollow` with two channels refused, each command after its own message; `readPublish` with the policy unreadable, and with one component refused beside one version; `readShould` with a whole refusal, with the installations unreadable, and with a version that cannot be said; `readRevision` refused. Verify with `sluice exec main -- node --test --test-name-pattern "^the one form: a part" action/src/timber.test.ts`, each test named so.
- [x] 1.3 Verify that the words of today's form did not change with `sluice exec main -- node --test action/src/timber.test.ts`, and that `git diff --exit-code "$(git merge-base origin/main HEAD)" -- action/src/timber.test.ts.snapshot` finds nothing.
- [x] 1.4 In `action/src/run.test.ts`, test the step in the new form: an apply refused sets `answer` and `result` as printed, and its last line in the log is one `::error::` with the message and `%0Anext: ` and the command; a verify refused shows its message, and the apply runs at the run's commit; a publish with one component refused follows the other. Verify with `sluice exec main -- node --test --test-name-pattern "^the one form: " action/src/run.test.ts`.

## 2. The push action

- [x] 2.1 In `action/src/cache-push.ts`, drop the file's own `kindOf` for the one of `timber.ts`, and correct its first comment. In `action/src/cache-push.test.ts`, test in the new form: a whole refusal; an entry refused beside one pushed, named by its build, with its command; an entry absent with exit 0, which fails nothing. Verify with `sluice exec main -- node --test action/src/cache-push.test.ts`, whose tests of today's form stay as they are.
- [ ] 2.2 In `action/src/cache-run.test.ts`, test that an entry refused in the new form sets `answer` and `result`, and ends the log with its message and its command. Verify with `sluice exec main -- node --test --test-name-pattern "^the one form: " action/src/cache-run.test.ts`.

## 3. The README

- [ ] 3.1 In `README.md`, under "The push's outputs" and "Outputs", say that a failed step shows timber's message and then each command that helps, as `next: <command>`; that an error in `result` is an object `error` with `kind`, `message` and `next`, or, from a timber before that form, names its kind in `answer`; and that a kind the action does not know is `unreadable` in `answer`. The words speak of any project. No moon task reads Markdown. Verify that `grep -c "next: <command>" README.md` prints 2.

## 4. The files together

- [ ] 4.1 Format with `devenv shell -- treefmt`, which runs with no sluice, and lint the files with `sluice exec main -- biome lint action/src/timber.ts action/src/timber.test.ts action/src/run.test.ts action/src/cache-push.ts action/src/cache-push.test.ts action/src/cache-run.test.ts`.
- [ ] 4.2 Verify the types of the package with `sluice exec main -- moon run action:typecheck`.

## Workflow follow-up

- The commit of tasks 1 and 2 is a `fix(action)`, so that the landing makes
  a release and the major tag moves to it. The README's is `docs(readme)`.
- Whoever moves `action/release.json` to a timber that prints the new form
  checks first that this change is on that branch (design, Migration Plan).
- A later change drops today's form (design, Migration Plan, 4).
