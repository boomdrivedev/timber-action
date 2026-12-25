# Proposal

## New names

- `timber-errors`: the spec that says how the action reads an error of
  timber, and what it shows of one.

The change brings no other name. It reads `error`, `kind`, `message` and
`next`, the names of the accepted rule
`every-tool-prints-an-error-in-one-json-form@964c1dff6018`. It adds no
input and no output.

## Why

timber's next form of an error is `{"error": {"kind", "message", "next"}}`,
the one form that every tool of the family prints. Today's action takes it
for no answer at all: the step fails with "printed no answer", and the
person who reads the log does not see the reason. The action has to read
the new form before it installs a timber that prints it.

## What Changes

- **The action reads an error in the one form**, for a whole answer and for
  each part of one: a channel followed, a component published, a cache
  entry pushed, and status's installations and the version that one should
  run.
- **It still reads today's form**, `{"answer": "refused", "refused": {…}}`,
  since the timber that it installs today prints that.
- **A failed step shows the reason and the commands that help**: `message`
  as timber printed it, then each command of `next` on a line of its own.
- **A kind that the action does not know counts as `unreadable`** in the
  output `answer`. The log shows timber's own word.

What does not change: the outputs' names, the four words of `answer`,
`result` as timber printed it, what the log shows for today's form, and an
answer that is one, with the place where a channel stands.

Out of scope:

- **The move of `action/release.json` to a timber that prints the new
  form.** It is a later commit of its own, and waits on this change and on
  timber's `timber-prints-each-error-in-one-form`.
- **Reading the new form alone.** A later change drops today's form, once
  the action installs a timber that prints the new one.
- **The answer of a sign-in to the cloud**, which version 2 of the action
  reads. A call to the cloud keeps its own form, `refused` and `words`.

## Capabilities

### New Capabilities

- `timber-errors`: how the action, and its push action, read an error of
  timber in either form, and what the step's log shows of it.

### Modified Capabilities

None. The specs of each command say that a step fails "carrying timber's
words", and that holds in both forms. `timber-errors` says what those words
are in the new one.

## Impact

- **Code**: `action/src/timber.ts` and `action/src/cache-push.ts`, with
  their tests.
- **Docs**: the README's two sections on outputs.
- **Callers**: none has to change. A workflow that parses `result` sees the
  new form once the action installs a timber that prints it. No workflow of
  ours parses it.
- **Release**: a `fix(action)`, so a patch.
