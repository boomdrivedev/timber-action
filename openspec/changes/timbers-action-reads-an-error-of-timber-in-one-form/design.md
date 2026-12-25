# Design

## Context

See proposal.md for why. The code was read on 24 December 2026 at
`origin/main` c77a558, and timber's plan at `ee221cfe3` on
`change/timber-prints-each-error-in-one-form`.

### What timber will print

An answer that is one stays `{"answer": "ok", "value": …}`. An error is
`{"error": {"kind", "message", "next", …}}`, with no `answer`, for a whole
document and for each part inside one. What names the row, such as
`channel`, `component`, `build` or `drive`, stays beside `error`. `error`
also holds `source`, `what`, `why`, `said` and `unrecorded`; `message`
already carries all that a person needs of them. The exit codes stay: 0,
1 refused, 3 unreadable, 4 absent, and 2 with the usage as text.

### Who writes the form, and who reads it

The writer is timber alone (`crates/timber-seams/src/error.rs:30-37`,
`answer_json`). The readers of today's form:

| Reader | Where | Changes in |
|---|---|---|
| timber-action | `action/src/timber.ts:38` the four kinds, `:134-138` `kindOf`, `:141-159` `reasonWords`, `:162-186` `answered`, `noAnswer` and `parse`, and each later call of them | this change |
| timber-action's push | `action/src/cache-push.ts:90-94`, a `kindOf` of its own, and `:102-132` `readCachePush` | this change |
| headwater | `crates/headwater-lookups/src/timber.rs:279-352` | its own change |
| timber's plugin for herdr | `plugins/herdr/lib/words.jq:52-102`, `plugins/herdr/bin/status.sh:48` | timber's change |

A search of `origin/main` in every other repository of ours found no
reader: no tool, no other action, no plugin, no module for Nix, no page and
no test drive.

Twelve repositories run this action in a workflow, at `v1`: boom,
boomdrive, boomdrive-cloud, crew, flume, headwater, millpond,
plugin-openspec, rollway, sluice, staging-lib and weir, beside
sluice-action, timber and this one. None reads `outputs.answer`,
`outputs.result` or `outputs.published`. So no file of another repository
has to change with this one.

### Each version of the action runs one timber

`action/release.json` names one timber release with its digests, and both
actions install that one alone (action-release, "Each action installs the
release file's timber"). Today it is `v0.24.6`, on main and at the tag
`v1`. So no published version of the action meets the new form until a
commit moves that file. What runs more than one timber is the action's
code: the file moves by commits of its own, forward and back, on main and
on each bolt.

## Goals / Non-Goals

**Goals:**

- The reader is ready before `release.json` moves, so that move stays a
  commit of one file.
- What the log shows for today's form does not change by one letter.

**Non-Goals:**

- Reading `why`, `source` or any member of `error` but the three. Nothing
  in the action decides on them.
- One form for `result`. It stays what timber printed.

## Decisions

### 1. Both forms are read, until the installed timber prints the new one

This departs from
`until-an-outside-account-holds-data-each-tool-reads-only-the-newest-format@4c1fc17f2245`,
which keeps no code for an older form. The planner's brief asks for it. The
reason is the order: timber's release has to exist before `release.json`
can name it, and the action's reader has to stand before that. Reading
today's form ends with a later change (Migration Plan, 4).

*Not taken:* the new form alone, in the one landing that moves
`release.json`. It keeps no old code and holds to the rule in full. But it
waits on timber's release, each bolt that names a timber of its own would
have to move on the same day, and a move back to an older timber would show
no reason of any failure.

### 2. One pair of functions reads both forms

In `action/src/timber.ts`:

- `kindOf(value)` first looks for an object `error` with a text `kind`. It
  gives `absent`, `refused` or `unreadable` for those three words and
  `unreadable` for any other, `ok` among them. Else it reads `answer`, as
  today.
- `reasonWords(answer)` first looks for the same `error`, and gives the
  words of decision 3. Else it gives today's words.

`kindOf` is exported, and `cache-push.ts` drops its own copy, so the two
actions cannot differ. Every other function stays as it is, since each asks
only these two: `answered`, `readCommand`, `readInstallation`, `shouldOf`,
`readRevision`, `readFollow`, `readPublish`, `readVersionFollow` and
`readCachePush`.

`shouldOf` (`timber.ts:327`) asks for the state `at`, where a channel
stands. That is part of an answer, not of an error, and it stays.

*Not taken:* turning the new form into the old one before it is read. It
would hide `next`, and the later change would have to undo it.

### 3. The words are the kind, the message, then each command

```text
timber apply answered absent: the policy declares no channel stabel
next: timber policy
```

The start, `timber apply answered`, is the one that each caller sets today,
so no caller changes and a part keeps its own start, such as `web/prod: `.
The kind stays because it is the word of the output `answer`. `next: ` is
how sluice prints the same member in its text
(`crates/sluice/src/home.rs:197`), and how timber's plugin will show it.

One line's end at the end of `message` is cut, as `said`'s is today. The
failure goes through `error()` of `workflow.ts`, which writes each line's
end as `%0A`, so GitHub shows all the lines in one annotation.

timber's message for a refusal has "refused" in it too, so a line can read
`answered refused: the landing (…) refused: …`. That is accepted: taking
words out of the message would break the rule that it stands as printed.

*Not taken:* `source`, `why` and `said` beside the message, which would say
each thing twice.

### 4. A word that the action does not know counts as `unreadable`

The rule says that a reader takes such a word as an error of no known kind.
The output `answer` promises four words, and an exit that names no kind
already counts as `unreadable` (publish-run), so this one does too. The
log shows timber's own word.

### 5. A new spec, and no change to the others

`timber-errors` holds the reading for all commands. The other specs stay
true as they are. The bolts of version 2 change `apply-run` and
`cache-push`, so leaving those alone also keeps this change's archive apart
from theirs.

## Risks / Trade-offs

- [`release.json` moves to a timber of the new form on a branch that lacks
  this reader] → The step still fails by the exit code, but says "printed
  no answer". No check catches it, so the order below does.
- [A person's own workflow parses `result` for `.refused`] → It finds
  nothing once the action installs the new timber. The README says which
  form holds what. The commit that moves `release.json` names it in its
  message.
- [A source's words, inside `message`, hold a line that begins `::`] → The
  failure escapes line ends, so there it is text. The two lines that say
  why an apply runs at the run's commit, or installs no setup
  (`run.ts`, "at the run's commit" and "installs no setup for"), print such words as they are, today as after this
  change. That is a matter of its own, and this change leaves it.

## Migration Plan

1. This change lands on main as `fix(action)`. timber's publish names the
   version, and `beta` moves the major tag to it: `v1`, or `v2` where
   version 2 has landed before.
2. timber's `timber-prints-each-error-in-one-form` lands, and timber is
   published. Its plan waits on step 1. That is safe, and stricter than
   this repository needs, since no version of the action runs the new timber
   before step 3. It also waits on headwater, which reads timber on each
   computer.
3. A commit on the branch of version 2 moves `action/release.json` to that
   timber, as `feat(action)`. Not before 1 and 2. Version 1 stays on timber
   0.24, which prints today's form, for good: version 2 is the first that
   installs a timber of the new form. The workflows that name `v2` then run
   it.
4. A later change drops today's form: the second half of `kindOf` and
   `reasonWords`, the old answers in the tests, and the requirement "The
   action reads the form before it too". Not before `release.json` names a
   timber of the new form on main and on every open bolt.

No record changes, so the cloud in production has no step, and no computer
takes anything for this change. To go back after step 3, a commit puts the
earlier timber back in `release.json`; the reader reads its form until 4.

### What this meets of version 2

Version 2 is built on other branches. Read on 24 December 2026:

| Branch | What it shares with this change | What to do |
|---|---|---|
| `bolt/timbers-action-binds-the-registry-its-sign-in-names` (52756a5) | `timber.ts:101-117`, `timberEnv` alone; `cache-push.ts:47`, `readCacheInputs` alone; `run.test.ts`; other sections of the README. Its `sign-in.ts` reads the cloud's `refused` and `words` | No line in common. The cloud's calls keep their form, so `sign-in.ts` stays |
| `change/timbers-action-hands-timber-the-stores-token-and-writes-no-credential-file` (a5064a9) | A comment at `timber.ts:99-105`; `timber.test.ts:114-127`; the imports of `cache-run.ts`; `run.test.ts` | No line in common |
| the same, its open task 4.1 | It moves `release.json` to a timber not yet published, which may print the new form | That branch takes main with this change before it does the task |
| `bolt/timbers-action-runs-on-every-system` (a477e4f) | Nothing beside main | None |
| `bolt/timbers-action-hands-timber-the-stores-token`, `bolt/timbers-action-reads-a-run-that-names-its-files` | Nothing beside main yet | A branch of theirs that moves `release.json` takes main first |

Where version 2 lands first, `v1` never gets this reader. It needs none: it
stays on the timber that its own `release.json` names.

## Facts for the builder to check again

The build waits, and other changes land first. Before the first task:

1. `kindOf`, `reasonWords` and `answered` are still the only readers of an
   error: `grep -n "\.answer\|kindOf\|reasonWords\|\.refused\|\.absent\|\.unreadable" action/src/*.ts`.
   A new one asks the same two functions. `sign-in.ts`, once it is here, is
   the cloud's and stays.
2. The line numbers above, which other branches move.
3. The form in timber's plan as it stands then: `error` with `kind`,
   `message` and `next`, no `answer` beside it, and the row's names outside
   it. Read `crates/timber-seams/src/error.rs` where it has landed. Where it
   differs from this design, stop and say so.
4. `action/release.json`. Where it already names a timber that prints the
   new form, say so before you build: steps fail with no reason then.
5. No workflow of ours reads the outputs: `git grep -n
   "outputs\.\(answer\|result\)" origin/main -- .github` in each
   repository.
6. The README's sections "The push's outputs" and "Outputs", which version 2
   may have reworded.
