#!/bin/sh
# root:licenses: the licence of each package that an npm lockfile of the
# tree resolves, and the licence that each package.json of the tree states
# (a-tools-dependencies-leave-its-license-free;
# each-tool-is-licensed-mit-or-apache-2-0).
#
# It reads the files it is given, or, with none, each package.json and
# package-lock.json that git tracks. Of each lockfile it reads every
# package under node_modules/, each dev, optional and peer dependency and
# each platform's build among them, by the licence that npm 7 and later
# write beside it: an SPDX expression, which passes where the licences of
# the list below satisfy it. A package with no licence, with a licence
# that is not a string, or with an expression it cannot read fails, as
# does a lockfile with no packages map (npm 6's). The tree's own packages,
# the lockfile's root and each folder it links, are no dependency: each
# package.json states MIT OR Apache-2.0, and a package.json that names a
# dependency has a lockfile beside it, or above it where that lockfile
# holds its folder as a workspace.
#
# It prints each failure as one line, check-licenses: <file>: <what>,
# and exits non-zero where any fails; otherwise it says what it read.
set -eu

# The licences that leave timber-action free to be MIT OR Apache-2.0: the
# family's list, as boom's deny.toml holds it. A licence joins it in the
# change that brings the package that needs it.
allow='[
  "Apache-2.0",
  "BSD-3-Clause",
  "CDLA-Permissive-2.0",
  "ISC",
  "MIT",
  "MIT-0",
  "Unicode-3.0",
  "Zlib"
]'
own='MIT OR Apache-2.0'

if [ "$#" -eq 0 ]; then
  # One path to a line: no path of the tree holds a line break.
  tracked=$(git ls-files -- ':(glob)**/package.json' ':(glob)**/package-lock.json')
  if [ -z "$tracked" ]; then
    echo "check-licenses: the tree tracks no package.json and no package-lock.json, so it resolves no dependency"
    exit 0
  fi
  IFS='
'
  set -f
  # shellcheck disable=SC2086 # split on line breaks alone, with no glob
  set -- $tracked
  set +f
  unset IFS
fi

exec jq -n -r --argjson allow "$allow" --arg own "$own" '
# Whether the licences of $allow satisfy the SPDX expression in the
# input: AND binds tighter than OR, a parenthesis groups, and a licence
# WITH an exception passes only where the list holds the two together.
# An expression it cannot read is an error.
def satisfied($allow):
  def disjunction:
    def term:
      .t[.i] as $token
      | if $token == "(" then
          .i += 1
          | disjunction
          | if .t[.i] == ")" then .i += 1 else error("no ) closes a (") end
        elif $token == null or ($token | IN(")", "AND", "OR", "WITH")) then
          error("no licence where one is due")
        elif .t[.i + 1] == "WITH" then
          (.t[.i + 2] // error("no exception after WITH")) as $exception
          | .v = any($allow[]; . == "\($token) WITH \($exception)")
          | .i += 3
        else
          .v = any($allow[]; . == $token)
          | .i += 1
        end;
    def conjunction:
      term
      | until(.t[.i] != "AND"; .v as $left | .i += 1 | term | .v = ($left and .v));
    conjunction
    | until(.t[.i] != "OR"; .v as $left | .i += 1 | conjunction | .v = ($left or .v));
  {t: [scan("[()]|[^\\s()]+")], i: 0}
  | disjunction
  | if .i < (.t | length) then error("\(.t[.i]) where it should end") else .v end;

# The folder of a path: "." for one at the root.
def folder: if test("/") then sub("/[^/]*$"; "") else "." end;

# The failure of a licence $license of the package $name, or nothing.
def licence_failure($name; $license):
  if $license == null then "\($name): names no licence"
  elif ($license | type) != "string" then
    "\($name): its licence is no SPDX expression: \($license | tojson)"
  else
    try (if $license | satisfied($allow) then empty else "\($name): \($license) is not on the list" end)
    catch "\($name): cannot read its licence \($license | tojson): \(.)"
  end;

reduce inputs as $doc (
  {failures: [], packages: 0, lockfiles: [], manifests: 0, dependent: []};
  input_filename as $file
  | if $file | test("(^|/)package-lock\\.json$") then
      if ($doc.packages | type) != "object" then
        .failures += ["\($file): holds no packages map: write it with npm 7 or later"]
      else
        .lockfiles += [{folder: ($file | folder), keys: ($doc.packages | keys)}]
        | reduce (
            $doc.packages
            | to_entries[]
            | select((.key | test("(^|/)node_modules/")) and .value.link != true)
          ) as $p (.;
            .packages += 1
            | "\($file): \($p.value.name // ($p.key | sub("^.*node_modules/"; ""))) \($p.value.version // "")" as $name
            | .failures += [licence_failure($name; $p.value.license)]
          )
      end
    else
      .manifests += 1
      | if $doc.license != $own then
          .failures += ["\($file): states \(if $doc.license == null then "no licence" else $doc.license | tojson end) where \($own | tojson) is due"]
        else . end
      | if [$doc.dependencies, $doc.devDependencies, $doc.optionalDependencies, $doc.peerDependencies]
           | map(objects | keys[]) | length > 0
        then .dependent += [$file] else . end
    end
)
| . as $read
| .failures += [
    .dependent[]
    | (folder) as $folder
    | select(
        any($read.lockfiles[];
          .folder == $folder
          or (.folder == "." and any(.keys[]; . == $folder))
          or (.folder as $above
              | ($folder | startswith($above + "/"))
              and any(.keys[]; . == ($folder | ltrimstr($above + "/")))))
        | not)
    | "\(.): names a dependency, and no package-lock.json beside it, or above it with its folder as a workspace, is read"
  ]
| if .failures != [] then
    (.failures | map("check-licenses: \(.)\n") | join("") | halt_error(1))
  else
    "check-licenses: \(.packages) packages of \(.lockfiles | length) package-lock.json, each under a licence on the list, and \(.manifests) package.json, each \($own)"
  end
' "$@"
