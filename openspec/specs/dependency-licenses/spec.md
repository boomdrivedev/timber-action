# dependency-licenses Specification

## Purpose
The gate's read of the license of each package that timber-action's npm tree resolves, and of the license each of its `package.json` states, so that no dependency binds timber-action's own license, MIT OR Apache-2.0.

## Requirements

### Requirement: The gate reads each package of each tracked lockfile

`root:licenses` SHALL read, with `check-licenses.sh`, the license of each package under `node_modules/` of each `package-lock.json` that git tracks, each dev, optional and peer dependency and each platform's build among them. A lockfile with no `packages` map SHALL fail. The task SHALL be tagged `check-static`, so each branch's gate runs it.

#### Scenario: A lockfile of npm 6

- **WHEN** a tracked `package-lock.json` has no `packages` map
- **THEN** the task fails, naming the lockfile

#### Scenario: A tree with no package file

- **WHEN** the tree tracks no `package.json` and no `package-lock.json`
- **THEN** the task passes, and says that the tree resolves no dependency

#### Scenario: An installed package git does not track

- **WHEN** a `package.json` under `node_modules/` is on disk and git does not track it
- **THEN** the task does not read it

### Requirement: The gate fails a package whose license would bind timber-action's

`root:licenses` SHALL read each package's license as an SPDX expression, and pass it where the licenses on the script's list satisfy it, AND binding tighter than OR. A license WITH an exception SHALL pass only where the list holds the two together. A package SHALL fail where it has no license, a license that is not a string, or an expression the script cannot read.

#### Scenario: Each package's license is on the list

- **WHEN** `root:licenses` reads a tracked lockfile whose packages are each under a license on the list, or under an OR of licenses with one on it
- **THEN** the task passes and says how many packages it read

#### Scenario: A package with a license off the list

- **WHEN** a package of a tracked lockfile has no license, or a license that the list does not satisfy, such as GPL-3.0-only or MIT AND GPL-3.0-only
- **THEN** the task fails, naming the lockfile, the package, its version and its license

### Requirement: Each package.json states timber-action's license

`root:licenses` SHALL fail each tracked `package.json` whose `license` is not `MIT OR Apache-2.0`. It SHALL fail a tracked `package.json` that names a dependency where no lockfile it reads is beside it, or above it holding its folder as a workspace.

#### Scenario: A package.json under MIT alone

- **WHEN** a tracked `package.json` states `"license": "MIT"`, or no license
- **THEN** the task fails, naming the file and the license that is due

#### Scenario: A package.json with a dependency and no lockfile

- **WHEN** a tracked `package.json` names a dependency, and no tracked lockfile is beside it or above it holding its folder
- **THEN** the task fails, naming the file

### Requirement: The list holds only licenses that leave timber-action free

The list of `check-licenses.sh` SHALL hold only licenses that leave timber-action free to be MIT OR Apache-2.0: the family's list, as boom's `deny.toml` holds it. A license SHALL join it only in the change that brings a package that needs it.

#### Scenario: The list

- **WHEN** the list of `check-licenses.sh` is read
- **THEN** each license it holds is permissive, and none of GPL, LGPL, AGPL, MPL or another copyleft license is among them

### Requirement: The check's cases hold

`root:licenses-cases` SHALL run `check-licenses.sh` over package files of its own in scratch folders, and over a scratch git repository as the gate runs it, and SHALL fail where the script passes a package it fails by these requirements, or fails one it passes.

#### Scenario: The cases with the list as it is

- **WHEN** `root:licenses-cases` runs
- **THEN** every case holds

#### Scenario: A list that lets GPL-3.0 in

- **WHEN** the list of `check-licenses.sh` holds GPL-3.0-only, and `root:licenses-cases` runs
- **THEN** the cases of a package under GPL-3.0-only fail
