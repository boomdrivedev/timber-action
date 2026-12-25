# timber-errors Specification

## Purpose
Says how the action and its push action read an error of timber, in the one form that every tool prints and in the form that timber printed before, and what the step's log shows of it, so that a person reads why a run failed and which commands help.

## Requirements

### Requirement: The action reads an error in the one form

Wherever the action reads an answer of timber, a whole document or a part
answered on its own inside one, it SHALL read an object `error` with a text
`kind` as an error (`every-tool-prints-an-error-in-one-json-form`). It
SHALL take what stands beside `error`, such as `channel`, `component` or
`build`, as the name of the part.

#### Scenario: A whole answer

- **WHEN** timber's apply prints `{"error": {"kind": "absent", "message": "the store (drive d1) holds no version on the channel stable of web", "next": []}, "drive": "d1"}` and exits 4
- **THEN** the step fails carrying the message, `answer` is `absent`, and `result` is that JSON as printed

#### Scenario: One component of a publish

- **WHEN** the publish answers a version `0.2.0` of `web` and an `error` of the kind `refused` beside `component` `api`, and exits 1
- **THEN** follow is run for `web`, and the step fails naming `api` and the error's message

#### Scenario: One cache entry

- **WHEN** the push action's timber answers `ok`, one of its entries holds `build` `c3d4` and an `error` of the kind `refused`, and it exits 1
- **THEN** the step fails naming `c3d4` and the error's message, and `answer` is `refused`

#### Scenario: A read before an apply

- **WHEN** status answers `ok`, and what the installation `staging` should run holds an `error` of the kind `unreadable`
- **THEN** the log carries the error's message, and timber's apply runs at the run's commit

### Requirement: The action reads the form before it too

Where an answer holds no such `error`, the action SHALL read `answer` as
one of `ok`, `refused`, `unreadable` and `absent`, with the value or the
reason beside it, and SHALL show the same words of that reason as before.
A document in neither form is no answer of timber's.

#### Scenario: A timber from before the one form

- **WHEN** timber's apply prints `{"answer": "refused", "refused": {"source": {"seam": "policy", "profile": "policy file"}, "why": "signer", "said": "main may not promote web/prod"}}` and exits 1
- **THEN** the step fails with `timber apply answered refused by policy (policy file): signer` and, on the next line, `main may not promote web/prod`

#### Scenario: A command line that timber does not know

- **WHEN** timber prints its usage as text on standard error, nothing on standard output, and exits 2
- **THEN** the step fails naming 2 and timber's standard error, as for any run that printed no answer

### Requirement: A failed step shows the message and each command that helps

For an error in the one form, the action's words SHALL be its `kind`, then
`message` as timber printed it, but for its last line's end, then each
command of `next` in its order, as `next: <command>` on a line of its own.
It SHALL show no other member of `error`.

#### Scenario: A command that helps

- **WHEN** timber's apply prints an `error` of the kind `absent`, the `message` `the policy declares no channel stabel` and the `next` `["timber policy"]`
- **THEN** the step fails with `timber apply answered absent: the policy declares no channel stabel` and, on the next line, `next: timber policy`

#### Scenario: A source's own words

- **WHEN** `message` holds two lines, the second `denied: permission_denied: write_package`, and `next` is empty
- **THEN** the step's failure holds both lines as printed, and no line that begins `next:`

#### Scenario: Two channels refused

- **WHEN** a follow exits 1, and the errors of `web/prod` and `web/beta` each name one command in `next`
- **THEN** each channel's command stands on the line after its own message

### Requirement: A kind that the action does not know is still an error

Where an error's `kind` is any other word than `absent`, `refused` or
`unreadable`, the action SHALL count it as `unreadable` in the output
`answer` and in the worst of several answers. Its words SHALL name the word
that timber printed.

#### Scenario: A new word

- **WHEN** timber's apply prints an `error` of the kind `rate_limited` with the `message` `the registry asks for a pause` and exits 1
- **THEN** the step fails with `timber apply answered rate_limited: the registry asks for a pause`, and `answer` is `unreadable`

### Requirement: An error with a member missing still fails the step

Where an error holds no text `message`, the action's words SHALL be its
`kind` alone, then each command of `next`. Where `next` is missing or is no
list, or an item of it is no text, the action SHALL pass over it.

#### Scenario: No message

- **WHEN** timber's apply prints `{"error": {"kind": "refused"}}` and exits 1
- **THEN** the step fails with `timber apply answered refused`, and `answer` is `refused`
