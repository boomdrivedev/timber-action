## MODIFIED Requirements

### Requirement: A tree that names no timber release installs nothing

Where the release file names version `0.0.0`, as a commit from before
main pinned timber does, the action SHALL fail, saying that its tree
names no timber release and that a job uses a release tag of the action.
It SHALL download nothing, write nothing and run nothing. From the pin
on, each commit that main lands names a timber release
(`action-release`).

#### Scenario: The action used at a commit from before the pin

- **WHEN** a job uses `boomdrivedev/timber-action@c96c47e040ab2cd2159077307c3cc51f1d4364dd`, whose release file names `0.0.0`
- **THEN** the step fails saying the tree names no timber release, and nothing is downloaded or written

#### Scenario: The action used at main

- **WHEN** a job uses `boomdrivedev/timber-action@main`, whose release file names timber `0.18.0`
- **THEN** the action installs timber `0.18.0`, checked by the digests of that file
