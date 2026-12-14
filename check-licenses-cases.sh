#!/bin/sh
# The cases of root:licenses' read of each dependency's licence, which
# root:licenses-cases runs: each writes a package-lock.json or a
# package.json of its own into a scratch folder, runs check-licenses.sh
# over them, and reads its exit and its words
# (a-tools-dependencies-leave-its-license-free). The last cases run it
# with no file in a scratch git repository, as the gate runs it, to read
# the files that git tracks there. It needs no network. It prints each
# failure as one line, check-licenses-cases: <case>: <what>, exits
# non-zero where any case fails, and says every case holds otherwise.
set -eu

here=$(cd "$(dirname "$0")" && pwd)
scratch=$(mktemp -d "${SLUICE_TMP:-${TMPDIR:-/tmp}}/check-licenses.XXXXXX")
trap 'rm -rf "$scratch"' EXIT
cases=0
failed=0

# A scratch folder of its own for the next case: $dir.
fresh() {
  cases=$((cases + 1))
  dir=$scratch/$cases
  mkdir -p "$dir"
}

# A package-lock.json in $dir whose one dependency, `dep` 1.0.0, has the
# licence field `$1`, JSON: `"MIT"`, or `null` for none.
lock() {
  printf '{"lockfileVersion": 3, "packages": {"": {"name": "app", "license": "MIT OR Apache-2.0"}, "node_modules/dep": {"version": "1.0.0", "license": %s}}}\n' "$1" >"$dir/package-lock.json"
}

# check-licenses.sh's exit and its words, over the files `$@` of $dir.
run() {
  status=0
  out=$(cd "$dir" && sh "$here/check-licenses.sh" "$@" 2>&1 </dev/null) || status=$?
}

# A failure of the case `$1`, saying `$2`, where the test after them fails.
expect() {
  named=$1
  what=$2
  shift 2
  if ! "$@"; then
    echo "check-licenses-cases: $named: $what"
    printf '%s\n' "$out" | sed 's/^/  /'
    failed=1
  fi
}

# `$1` holds `$2`.
says() {
  case $1 in *"$2"*) ;; *) return 1 ;; esac
}

# `$1` does not hold `$2`.
lacks() {
  ! says "$1" "$2"
}

# A dependency whose licence `$2` (JSON) passes, in the case named `$1`.
passes() {
  fresh
  lock "$2"
  run package-lock.json
  expect "$1" "check-licenses refused it" [ "$status" -eq 0 ]
}

# A dependency whose licence `$2` (JSON) fails, in the case named `$1`,
# its failure saying `$3`.
fails() {
  fresh
  lock "$2"
  run package-lock.json
  expect "$1" "check-licenses passed it" [ "$status" -ne 0 ]
  expect "$1" "check-licenses did not name the package" says "$out" "dep 1.0.0"
  expect "$1" "check-licenses did not say \"$3\"" says "$out" "$3"
}

passes "a dependency under MIT" '"MIT"'
passes "a dependency under MIT OR Apache-2.0, in parentheses" '"(MIT OR Apache-2.0)"'
passes "a dependency under MIT OR GPL-3.0" '"MIT OR GPL-3.0-only"'
passes "a dependency under GPL-3.0 OR (MIT AND ISC)" '"GPL-3.0-only OR (MIT AND ISC)"'
fails "a dependency under GPL-3.0" '"GPL-3.0-only"' "GPL-3.0-only is not on the list"
fails "a dependency under MIT AND GPL-3.0" '"MIT AND GPL-3.0-only"' "is not on the list"
fails "a dependency under GPL-3.0 OR MIT AND GPL-2.0, AND first" \
  '"GPL-3.0-only OR MIT AND GPL-2.0-only"' "is not on the list"
fails "a dependency under MIT-0's prefix, MIT-" '"MIT-"' "MIT- is not on the list"
fails "a dependency under Apache-2.0 WITH an exception off the list" \
  '"Apache-2.0 WITH LLVM-exception"' "is not on the list"
fails "a dependency with no licence" 'null' "names no licence"
fails "a dependency whose licence is an object" '{"type": "MIT"}' "no SPDX expression"
fails "a dependency under an unclosed parenthesis" '"(MIT"' "cannot read its licence"
fails "a dependency whose licence is in a file" '"SEE LICENSE IN LICENSE.md"' \
  "cannot read its licence"

fresh
printf '{"lockfileVersion": 3, "packages": {"": {"name": "app"}, "node_modules/a": {"version": "1.0.0", "license": "MIT"}, "node_modules/a/node_modules/b": {"version": "2.0.0", "license": "GPL-3.0-only"}}}\n' >"$dir/package-lock.json"
run package-lock.json
expect "a nested dependency under GPL-3.0" "check-licenses passed it" [ "$status" -ne 0 ]
expect "a nested dependency under GPL-3.0" "check-licenses did not name b" says "$out" "b 2.0.0"

fresh
printf '{"lockfileVersion": 3, "packages": {"": {"name": "app"}, "node_modules/own": {"resolved": "own", "link": true}, "own": {"name": "own"}}}\n' >"$dir/package-lock.json"
run package-lock.json
expect "the root and a linked folder, which name no licence" "check-licenses refused them" \
  [ "$status" -eq 0 ]

fresh
printf '{"lockfileVersion": 1, "dependencies": {"dep": {"version": "1.0.0"}}}\n' >"$dir/package-lock.json"
run package-lock.json
expect "npm 6's lockfile" "check-licenses passed it" [ "$status" -ne 0 ]
expect "npm 6's lockfile" "check-licenses did not say why" says "$out" "holds no packages map"

fresh
printf '{"name": "app", "license": "MIT OR Apache-2.0"}\n' >"$dir/package.json"
run package.json
expect "a package.json under MIT OR Apache-2.0, with no dependency" "check-licenses refused it" \
  [ "$status" -eq 0 ]

fresh
printf '{"name": "app", "license": "MIT"}\n' >"$dir/package.json"
run package.json
expect "a package.json under MIT alone" "check-licenses passed it" [ "$status" -ne 0 ]
expect "a package.json under MIT alone" "check-licenses did not say what is due" \
  says "$out" 'states "MIT" where "MIT OR Apache-2.0" is due'

fresh
printf '{"name": "app"}\n' >"$dir/package.json"
run package.json
expect "a package.json with no licence" "check-licenses passed it" [ "$status" -ne 0 ]
expect "a package.json with no licence" "check-licenses did not say so" \
  says "$out" "states no licence"

fresh
printf '{"name": "app", "license": "MIT OR Apache-2.0", "devDependencies": {"dep": "1.0.0"}}\n' >"$dir/package.json"
run package.json
expect "a package.json with a dependency and no lockfile" "check-licenses passed it" \
  [ "$status" -ne 0 ]
expect "a package.json with a dependency and no lockfile" "check-licenses did not say so" \
  says "$out" "names a dependency, and no package-lock.json"

fresh
printf '{"name": "app", "license": "MIT OR Apache-2.0", "devDependencies": {"dep": "1.0.0"}}\n' >"$dir/package.json"
lock '"MIT"'
run package.json package-lock.json
expect "a package.json with a dependency and its lockfile" "check-licenses refused it" \
  [ "$status" -eq 0 ]

fresh
mkdir -p "$dir/member"
printf '{"name": "member", "license": "MIT OR Apache-2.0", "dependencies": {"dep": "1.0.0"}}\n' >"$dir/member/package.json"
printf '{"lockfileVersion": 3, "packages": {"": {"name": "app"}, "member": {"name": "member"}, "node_modules/dep": {"version": "1.0.0", "license": "ISC"}}}\n' >"$dir/package-lock.json"
run member/package.json package-lock.json
expect "a workspace's package.json and the lockfile above it" "check-licenses refused it" \
  [ "$status" -eq 0 ]

fresh
mkdir -p "$dir/other"
printf '{"name": "other", "license": "MIT OR Apache-2.0", "dependencies": {"dep": "1.0.0"}}\n' >"$dir/other/package.json"
printf '{"lockfileVersion": 3, "packages": {"": {"name": "app"}}}\n' >"$dir/package-lock.json"
run other/package.json package-lock.json
expect "a package.json under a lockfile that does not hold its folder" "check-licenses passed it" \
  [ "$status" -ne 0 ]

# As the gate runs it: no file named, in a git repository.
fresh
git -C "$dir" init -q
run
expect "a tree that tracks no package file" "check-licenses refused it" [ "$status" -eq 0 ]
expect "a tree that tracks no package file" "check-licenses did not say so" \
  says "$out" "resolves no dependency"

fresh
git -C "$dir" init -q
mkdir -p "$dir/action" "$dir/action/node_modules/dep"
printf '{"name": "action", "license": "MIT OR Apache-2.0", "devDependencies": {"dep": "1.0.0"}}\n' >"$dir/action/package.json"
printf '{"lockfileVersion": 3, "packages": {"": {"name": "action"}, "node_modules/dep": {"version": "1.0.0", "license": "GPL-3.0-only"}}}\n' >"$dir/action/package-lock.json"
printf '{"name": "dep", "license": "GPL-3.0-only"}\n' >"$dir/action/node_modules/dep/package.json"
git -C "$dir" add action/package.json action/package-lock.json
run
expect "a tracked lockfile with a dependency under GPL-3.0" "check-licenses passed it" \
  [ "$status" -ne 0 ]
expect "a tracked lockfile with a dependency under GPL-3.0" "check-licenses did not name it" \
  says "$out" "action/package-lock.json: dep 1.0.0: GPL-3.0-only is not on the list"
expect "an installed package.json that git does not track" "check-licenses read it" \
  lacks "$out" "node_modules/dep/package.json"

if [ "$failed" -ne 0 ]; then
  exit 1
fi
echo "check-licenses-cases: all $cases cases hold"
