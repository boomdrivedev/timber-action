// The major tag's move: `node action/scripts/major.ts <tag>`, run by
// .github/workflows/major-tag.yml when a maintainer publishes a release. It
// decides whether `v<major>` moves to the published tag: it moves where the
// tag is the newest published release of its major, and stays where it is
// otherwise (action-release). It reads each tag by the form of a version's
// tag, `v<x.y.z>`, that action/src/release.ts holds for the release file,
// and refuses a published tag of any other form before it runs anything.
// It lists the tag of each published release with `gh`, leaving out
// drafts, prints its answer, and writes `major` and `move` to
// $GITHUB_OUTPUT where the runner gives one.

import type { Checked } from "../src/checked.ts";
import { NodeSystem } from "../src/node-system.ts";
import { fileCommand } from "../src/workflow.ts";
import { majorMove } from "./version.ts";

const system = new NodeSystem();
const env = system.environment();

function must<T>(checked: Checked<T>): T {
  if (checked.ok) return checked.value;
  console.error(`::error::${checked.words}`);
  process.exit(1);
}

const tag = process.argv[2] ?? "";
must(majorMove(tag, []));

const args = [
  "api",
  "--paginate",
  `repos/${env.GITHUB_REPOSITORY ?? ""}/releases`,
  "--jq",
  ".[] | select(.draft | not) | .tag_name",
];
const listed = await system.run("gh", args, { env });
if (listed.code !== 0) {
  console.error(`::error::gh ${args.join(" ")} exited ${listed.code}: ${listed.stderr.trim()}`);
  process.exit(1);
}

const answer = must(majorMove(tag, listed.stdout.split("\n")));
if (answer.move) {
  console.log(`${tag} is the newest published release of ${answer.major}, which moves to it`);
} else {
  console.log(
    `${answer.newest} is the newest published release of ${answer.major}, which stays on it`,
  );
}
const output = env.GITHUB_OUTPUT ?? "";
if (output !== "") {
  await system.appendFile(output, fileCommand("major", answer.major));
  await system.appendFile(output, fileCommand("move", String(answer.move)));
}
