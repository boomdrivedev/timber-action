# Spec Delta

## MODIFIED Requirements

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
