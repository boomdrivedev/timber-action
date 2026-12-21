## MODIFIED Requirements

### Requirement: A tree that names no timber release installs nothing

Where the release file names the tag `v0.0.0`, as main's tree does
while it names no stuck release's fix build, the action SHALL fail,
saying that its tree names no timber release and that a job uses a
release tag of the action. It SHALL download nothing, write nothing and
run nothing.

#### Scenario: The action used at main

- **WHEN** a job uses `boomdrivedev/timber-action@main` while main's release file names `v0.0.0`
- **THEN** the step fails saying the tree names no timber release, and nothing is downloaded or written
