# Contributing to timber-action

timber-action takes changes from anyone, as pull requests on
[boomdrivedev/timber-action](https://github.com/boomdrivedev/timber-action).
Its checks run in its devenv shell:

```sh
devenv shell -- moon run ':#check-static' ':#check-openspec'
```

## License

timber-action is licensed under either of the Apache License, Version 2.0
([LICENSE-APACHE](LICENSE-APACHE)), or the MIT license
([LICENSE-MIT](LICENSE-MIT)), at your option.

Unless you explicitly state otherwise, any contribution intentionally
submitted for inclusion in timber-action by you, as defined in the
Apache-2.0 license, shall be dual licensed as above, without any
additional terms or conditions. You keep the copyright in your
contribution, and you sign no agreement.

## Type each commit by what it does to a caller

Each landing that changes an action's metadata or `action/**` is a
version of the action. timber's publish names it from the Conventional
Commits since the newest release, under `cliff.toml`, so each commit's
type decides how far the version moves for a job that uses `@v1`:

- A commit that removes an input of either action, makes one required or
  adds a required input is breaking, written `<type>(<scope>)!:`. It
  moves the major.
- A commit that moves the pin, `action/release.json`, to another timber
  release is a `feat`, and so is one that adds an input with a default.
  Each moves the minor.
- A commit that fixes the action's run is a `fix`. It moves the patch.
- Any other commit, such as `build`, `ci`, `docs`, `refactor`, `test` or
  `chore`, makes a prerelease and no draft.

## Sign off each commit

Each commit of a contribution carries a `Signed-off-by:` line with its
author's name and email. With the line, the author certifies the
Developer Certificate of Origin 1.1, below. `git commit -s` writes it:

```sh
git commit -s -m "docs: say what the action installs"
```

To sign off a commit that has no line, run `git commit --amend -s` for
the last commit, or `git rebase --signoff main` for each commit of a
branch.

## Developer Certificate of Origin 1.1

```text
Developer Certificate of Origin
Version 1.1

Copyright (C) 2004, 2006 The Linux Foundation and its contributors.

Everyone is permitted to copy and distribute verbatim copies of this
license document, but changing it is not allowed.


Developer's Certificate of Origin 1.1

By making a contribution to this project, I certify that:

(a) The contribution was created in whole or in part by me and I
    have the right to submit it under the open source license
    indicated in the file; or

(b) The contribution is based upon previous work that, to the best
    of my knowledge, is covered under an appropriate open source
    license and I have the right under that license to submit that
    work with modifications, whether created in whole or in part
    by me, under the same open source license (unless I am
    permitted to submit under a different license), as indicated
    in the file; or

(c) The contribution was provided directly to me by some other
    person who certified (a), (b) or (c) and I have not modified
    it.

(d) I understand and agree that this project and the contribution
    are public and that a record of the contribution (including all
    personal information I submit with it, including my sign-off) is
    maintained indefinitely and may be redistributed consistent with
    this project or the open source license(s) involved.
```
