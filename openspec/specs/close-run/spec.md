# close-run Specification

## Purpose
Runs timber's close of a branch whose deletion started the one timber workflow, so that timber closes each channel that the branch moved, and does nothing for a deleted tag.

## Requirements

### Requirement: A deleted branch runs timber's close once

On a `delete` event of a branch, the action SHALL run
`timber close --branch <branch> --drive <drive> --json` once, where the
branch is the deleted ref as the event file names it and the drive is
the action's `drive` input. It SHALL run it in the same checkout at the
run's commit, bindings, registry login and folders as any run, and
SHALL run no other timber command
(`every-merge-and-each-deploy-runs-one-timber-workflow`).

#### Scenario: A bolt's branch deleted

- **WHEN** the run's event is a `delete` whose `ref_type` is `branch` and whose `ref` is `bolt/flume-reads-its-store`, and `drive` is `d1`
- **THEN** timber is run once, as `timber close --branch bolt/flume-reads-its-store --drive d1 --json`, and no publish, follow or apply is run

#### Scenario: A branch that moved no channel

- **WHEN** the deleted branch is `fix/main--a-typo`, which no channel's pattern names
- **THEN** timber is run as `timber close --branch fix/main--a-typo --drive d1 --json` all the same, and timber judges what the branch moved

### Requirement: A deletion's event file names its ref and its type

On a `delete` event, the action SHALL read the deleted ref's name from
the event file's `ref` and its kind from `ref_type`. Where the event
file is not JSON, names no `ref`, or names a `ref_type` other than
`branch` or `tag`, the action SHALL fail naming what it lacks, before
anything is downloaded, written or run.

#### Scenario: A deletion with no ref

- **WHEN** the run's event is a `delete` whose event file names `ref_type` `branch` and no `ref`
- **THEN** the step fails naming `ref`, and nothing is downloaded, written or run

#### Scenario: A deletion of an unknown kind

- **WHEN** the run's event is a `delete` whose `ref_type` is `note`
- **THEN** the step fails naming `note`, and nothing is downloaded, written or run

### Requirement: A deleted tag does nothing

On a `delete` event of a tag, the action SHALL print one line naming
the tag and saying that a deleted tag asks nothing of timber, and the
step SHALL succeed. It SHALL download, write and run nothing, and set
no output. GitHub's `delete` trigger takes no filter, so every deleted
tag starts the run.

#### Scenario: A version's tag deleted

- **WHEN** the run's event is a `delete` whose `ref_type` is `tag` and whose `ref` is `v0.2.0`, and `drive` is empty
- **THEN** the step succeeds, its log names `v0.2.0`, nothing is downloaded, written or run, and no output is set

### Requirement: The step's outputs are close's answer

The action SHALL print close's answer to the run's log. It SHALL set
`answer` to the answer's kind, `ok`, `refused`, `unreadable` or
`absent`, and `result` to close's JSON answer as printed. Where close
printed no answer, it SHALL set neither.

#### Scenario: A branch's channels closed

- **WHEN** close answers `ok` and exits 0
- **THEN** the step succeeds, `answer` is `ok`, and `result` is close's JSON answer

#### Scenario: A close that printed no answer

- **WHEN** close exits 2 and prints no JSON
- **THEN** no output is set

### Requirement: The step fails where close fails

The step SHALL succeed only where close answered `ok` and exited 0.
Where close answers `refused`, `unreadable` or `absent`, the action
SHALL fail the step, carrying timber's words verbatim. Where close's
output is not timber's answer form, the action SHALL fail naming
close's exit code and its standard error.

#### Scenario: A close refused

- **WHEN** close answers refused, since the policy's signer does not list the run's workflow
- **THEN** the step fails carrying timber's words, and `answer` is `refused`

#### Scenario: A timber with no close

- **WHEN** the installed timber has no command `close`, exits 2 and prints its usage to standard error
- **THEN** the step fails naming 2 and timber's standard error
