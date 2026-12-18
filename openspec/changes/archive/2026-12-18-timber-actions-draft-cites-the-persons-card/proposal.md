# Proposal

## Why

`action-release` cites
`a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@ae270a3437b9`
for the github installation on beta. That version is withdrawn: the
person refused a rule for a configuration line. The choice is the
person's own, on card `req_c55cb4cfed7a4c6181e8`: GitHub releases from
beta.

## What Changes

- Each requirement that cited `ae270a3437b9` cites the person's card
  `req_c55cb4cfed7a4c6181e8` in its place, and the one that sets
  `v<major>` names the accepted claim it departs from,
  `a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft`,
  whose installation follows `stable`.
- No behavior changes.

Out of scope: the pin of timber, which waits on the GitHub release from
beta of the newest timber on beta that carries weir `c85d94c`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `action-release`: the citation of the draft's installation on beta.

## Impact

- `openspec/specs/action-release`, `.config/timber.toml` and
  `README.md`: words alone.
