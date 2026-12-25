# credential-files Specification

## Purpose
Turns the action's `credentials` input into one file for each credential, which timber hands to an adapter's tool for one run, so that no value outlives the run or reaches the run's log.

## Requirements

### Requirement: Each line names one credential

The `credentials` input SHALL hold one credential on each line as
`<name>=<value>`. The name is the text before the first `=`, of letters,
digits, `-` and `_`. The value is the rest of the line, without its line
ending. A blank line SHALL be skipped. An input with no credential
SHALL write no file.

#### Scenario: A token with `=` in it

- **WHEN** `credentials` holds the line `onepassword=ops_ab==`
- **THEN** the credential `onepassword` holds `ops_ab==`

#### Scenario: No credentials

- **WHEN** `credentials` is empty
- **THEN** no credential file is written, and timber's bindings name no `[credentials]`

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

### Requirement: Each value is masked before anything is printed

The action SHALL ask the runner to mask each credential's value, the
registry's password, the checkout's token and the job's own token, before
it prints anything of the run.

#### Scenario: A tool that prints the credential

- **WHEN** the adapter's tool prints the value of `onepassword`
- **THEN** the run's log shows the runner's mask in its place

#### Scenario: A tool that prints the login to GitHub's registry

- **WHEN** the adapter's tool prints the value of `github-token`
- **THEN** the run's log shows the runner's mask in its place

### Requirement: Each credential is a file of its own for the one run

The action SHALL write each value, and nothing else, to a file of its
own in a folder of the run's own under the runner's temporary folder.
The file SHALL be readable and writable by the runner's user alone.
timber's bindings SHALL name the file, by its absolute path, under the
credential's name in `[credentials]`.

#### Scenario: One credential

- **WHEN** `credentials` holds `onepassword=ops_ab`
- **THEN** one file holds `ops_ab` alone with mode `0600`, and the bindings' `[credentials]` maps `onepassword` to its absolute path

### Requirement: No credential outlives the run

The action SHALL remove each credential's file, the folder that holds
them and the run's Docker configuration when it ends, whatever its
answer. Where the main step did not remove them, as when its process
was ended, the action's post step SHALL remove them.

#### Scenario: An apply that fails

- **WHEN** timber's apply answers refused
- **THEN** the step fails, and no credential file or Docker configuration of the run remains

#### Scenario: A main step that was ended

- **WHEN** the main step's process ended before it removed the run's folder
- **THEN** the post step removes it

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
