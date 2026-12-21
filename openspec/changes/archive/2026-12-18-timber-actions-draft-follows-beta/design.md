# Design

## Context

The bolt's landing #31 installed `github_release` on `stable` with
`draft = true`, applied by `timber.yml`'s job at the cloud's dispatch
(`a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@c5e6f8e4d972`).
No member can sign a move of `stable`, so nothing applies it.

## Goals / Non-Goals

**Goals:**

- Each release version that beta takes gets its draft, and `v<major>`
  names it.

**Non-Goals:**

- No change to `stable` or its policy.
- No change to the credential or to `timber.yml`'s step.

## Decisions

1. The installation follows `beta`
   (`a-timber-action-release-is-listed-by-a-maintainers-publish-of-its-draft@ae270a3437b9`,
   option 1, the person's choice). Not taken: stable with `draft = true`,
   since no member can sign its move; and a workflow of timber-action's
   own that moves `v<major>`, since it moves a tag outside timber's
   installation.

## Risks / Trade-offs

- `@v<major>` names each version beta takes before any person lists it.
- The decision is proposed, not accepted; a reject puts the
  installation back on `stable`.
