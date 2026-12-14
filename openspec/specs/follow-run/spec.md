# follow-run Specification

## Purpose
Runs timber's follow in the job for a dispatch that names a channel that an `after` makes, so that the job's own identity signs the policy's move.

## Requirements

### Requirement: The action follows the dispatched after channel's component

For a dispatch that names `after`, the action SHALL run
`timber follow --drive <drive> --json` once, with
`--component <component>` where the dispatch names one, in the same
checkout and bindings as an apply, and SHALL apply nothing. `timber
follow` takes no channel, so it moves each `after` channel of the
component (`timber-runs-in-a-ci-job-by-its-own-action`).

#### Scenario: An after channel of one component

- **WHEN** the dispatch names `drive` `d1`, `component` `web` and `after` `prod`
- **THEN** timber is run once as `timber follow --component web --drive d1 --json`, and no apply is run

### Requirement: The dispatched channel is among those followed

The action SHALL set the output `answer` to the kind of follow's answer
for the channel that the dispatch names, and `result` to timber's JSON
answer as printed. Where follow's answer names no such channel, the
action SHALL fail naming the dispatched channel and each channel that
follow names.

#### Scenario: A channel the policy does not make

- **WHEN** the dispatch names `after` `prod`, and follow answers for `beta` alone
- **THEN** the step fails naming `prod` and `beta`

### Requirement: The step fails where follow fails

The action SHALL fail the step where follow's exit is not 0, carrying
timber's words verbatim. A held channel, which follow answers with exit
0, SHALL not fail the step.

#### Scenario: A channel held

- **WHEN** follow answers that `prod` is held, and exits 0
- **THEN** the step succeeds, and `result` carries follow's answer

#### Scenario: A move refused

- **WHEN** follow exits 1, refusing the move of `prod`
- **THEN** the step fails carrying timber's words
