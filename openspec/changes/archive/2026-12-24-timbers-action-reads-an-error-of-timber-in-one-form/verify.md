# Verify

The work meets each requirement and scenario of the change's spec, read in
the code and its tests. Every task is done and the change is valid. The
merge queue's run exited 0 but ran no check in this place, and this stage
ran no test.

## Checks

`sluice exec bolt/timbers-action-reads-the-one-form-of-an-error`, once, on
`be538df`, against the bolt at `c77a558`, exited 0 and printed:

```text
left out: #check-static runs only in forge
left out: #check-openspec runs only in forge
ran nothing: every required check runs only in a pool
```

So format, lint, typecheck and `check-openspec` are first proven for this
head in the pool `forge`, at the merge. Neither required check runs
`action:test`. That the tests pass rests on the apply stage's runs, which
the ticked tasks 1.1 to 2.2 name.

## OpenSpec

- `openspec instructions apply --change timbers-action-reads-an-error-of-timber-in-one-form --json`:
  `state` is `all_done`, 9 of 9 tasks complete.
- `openspec validate timbers-action-reads-an-error-of-timber-in-one-form --strict`:
  "Change 'timbers-action-reads-an-error-of-timber-in-one-form' is valid".

## Requirements and scenarios

"Held by" names the test that states the behaviour. It was read, not run.

### The action reads an error in the one form

`kindOf` in `action/src/timber.ts` reads an object `error` with a text
`kind` before `answer`, and `cache-push.ts` uses the same function. Its own
copy is gone. No other file of `action/src` reads an error of timber.

- A whole answer: met. Held by "a command answered absent, refused or
  unreadable names its kind and its message".
- One component of a publish: met. Held by "a publish with one component
  refused follows the other, and fails with its message" in `run.test.ts`.
- One cache entry: met. Held by "an entry refused beside one pushed is named
  by its build, with its command", and through the step in
  `cache-run.test.ts`.
- A read before an apply: met. `shouldOf` puts the error's words in its
  refusal, held by "a part of a status, or the whole of it, that is an error
  names no version, with its message". The step's test of an error in the
  one form that falls back to the run's commit does it with verify's
  answer. No step's test does it with status's.

### The action reads the form before it too

- A timber from before the one form: met. The second half of `reasonWords`
  is as it was, and no snapshot differs from `c77a558`. The snapshots hold
  the same words with the profile `.config/timber/policy.toml`.
- A command line that timber does not know: met. An empty standard output
  is no answer, and `noAnswer` names the exit and the standard error. Held
  by "a close that exits 2 with no answer fails".

### A failed step shows the message and each command that helps

- A command that helps: met. Held by "a command's next gives a line for each
  command that helps, in its order".
- A source's own words: met. Held by "a command's message of two lines
  stands as printed, but for its last line's end".
- Two channels refused: met. Held by the two tests "a part of a follow" and
  "a part of a follow of a version".
- No other member of `error` is shown: held by "a command's error shows none
  of its further members".

### A kind that the action does not know is still an error

- A new word: met. `kindOf` gives `unreadable`, `ok` as an error's kind
  included, and the words name timber's own word. Held by "a command's kind
  that the action does not know counts as unreadable, and the words name it".

### An error with a member missing still fails the step

- No message: met. Held by "a command's error with no message in text gives
  its kind alone, then its commands". A `next` that is no list, or an item
  that is no text, is passed over, held by a test of its own.

## The rest of the change

- `README.md` says the form under "The push's outputs" and "Outputs", and
  `next: <command>` stands in it twice, as task 3.1 asks.
- `action/release.json` still names timber `v0.24.6`, which prints the form
  before. The move to a timber of the new form is a later commit, as the
  design's Migration Plan says.
