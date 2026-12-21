# Spec Delta

## MODIFIED Requirements

### Requirement: A wrong line is refused by its number

The action SHALL refuse `credentials` where a line holds no `=`, where a
name is empty or of another form, or where two lines give one name,
whatever their values. The refusal SHALL name the line's number, and the
name where the line has one, and SHALL never print a value.

#### Scenario: A line with no name

- **WHEN** the second line of `credentials` is `=ops_ab`
- **THEN** the step fails naming line 2, the value is not printed, and nothing is downloaded, written or run

#### Scenario: A name given twice

- **WHEN** lines 1 and 3 both name `onepassword`
- **THEN** the step fails naming `onepassword` and lines 1 and 3, and no value is printed

#### Scenario: A name given twice, once with no value

- **WHEN** line 1 of `credentials` is `cloudflare=` and line 2 is `cloudflare=cf_ab`
- **THEN** the step fails naming `cloudflare` and lines 1 and 2, and no value is printed

## ADDED Requirements

### Requirement: A line with no value names no credential for the run

A line `<name>=` with nothing after its `=` SHALL name no credential for
the run: the action SHALL write no file for it, SHALL leave it out of
timber's `[credentials]`, and SHALL print one line naming the
credential and its line's number. The action does not know which
credentials the applied installation names, so a credential with no
value is an error only where that installation names it, which
timber's apply refuses (`a-targets-credential-is-a-file-the-host-names`).

#### Scenario: A push that lacks one credential's secret

- **WHEN** the run is a push, which names no GitHub environment, and `credentials` is `cloudflare=` then `onepassword=ops_ab`
- **THEN** one file holds `ops_ab`, the bindings' `[credentials]` names `onepassword` alone, the log names `cloudflare` and line 1, and the run goes on to its publish

#### Scenario: No line with a value

- **WHEN** every line of `credentials` gives its name no value
- **THEN** no credential file is written, and timber's bindings name no `[credentials]`

#### Scenario: An installation that names the credential

- **WHEN** the dispatch applies `preview`, whose installation's target names the credential `cloudflare`, and the line of `cloudflare` has no value
- **THEN** timber's apply refuses, naming `cloudflare`, and the step fails carrying timber's words
