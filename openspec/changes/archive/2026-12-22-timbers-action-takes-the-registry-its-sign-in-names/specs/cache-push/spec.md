# Spec Delta

## MODIFIED Requirements

### Requirement: The push's registry names a host and a root

`registry` SHALL be a registry's host followed by a root's path,
`<host>/<root>`, as timber's `[store] registry` reads it. Any other value
SHALL be refused naming `registry` and its value.

#### Scenario: A host alone

- **WHEN** the push action's `registry` is `ghcr.io`
- **THEN** the step fails naming `registry` and `ghcr.io`, and nothing is downloaded, written or run
