// The release: `node action/scripts/release.ts <timber version>`, run by
// .github/workflows/release.yml from main's head. It reads the previous
// release, downloads each asset of the timber release that the action
// installs, the two Linux archives and the macOS one, computes the
// next version from the inputs of action.yml and push/action.yml at the
// previous release and now, and writes action/release.json and
// action/package.json's version for the release commit. An action
// metadata file that the previous release did not hold is an action it
// did not release. It prints the version, and writes `version` to
// $GITHUB_OUTPUT where the runner gives one.

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Checked } from "../src/checked.ts";
import { assetUrl } from "../src/install.ts";
import { type Asset, assets } from "../src/machine.ts";
import { NodeSystem } from "../src/node-system.ts";
import { readRelease } from "../src/release.ts";
import type { Fetched } from "../src/system.ts";
import { fileCommand } from "../src/workflow.ts";
import {
  type Actions,
  actionFiles,
  digestsOf,
  type Inputs,
  inputsOf,
  newestTag,
  nextVersion,
  type Previous,
  renderRelease,
  timberVersion,
  withVersion,
} from "./version.ts";

const tree = join(import.meta.dirname, "..", "..");
const system = new NodeSystem();
const env = system.environment();

function must<T>(checked: Checked<T>): T {
  if (checked.ok) return checked.value;
  console.error(`::error::${checked.words}`);
  process.exit(1);
}

async function git(...args: string[]): Promise<string> {
  const ran = await system.run("git", ["-C", tree, ...args], { env });
  if (ran.code !== 0) {
    console.error(`::error::git ${args.join(" ")} exited ${ran.code}: ${ran.stderr.trim()}`);
    process.exit(1);
  }
  return ran.stdout;
}

/** Each action the release at the tag held, keyed by its metadata file. */
async function actionsAt(tag: string): Promise<Actions> {
  const actions: Record<string, Inputs> = {};
  for (const file of actionFiles) {
    const held = (await git("ls-tree", "--name-only", tag, "--", file)).trim() === file;
    if (held) actions[file] = inputsOf(await git("show", `${tag}:${file}`));
  }
  return actions;
}

const timber = must(timberVersion(process.argv[2] ?? ""));

const tag = newestTag((await git("tag", "--list", "v*")).split("\n"));
let previous: Previous | undefined;
if (tag !== undefined) {
  const release = must(readRelease(await git("show", `${tag}:action/release.json`)));
  previous = {
    version: tag.slice(1),
    timber: release.timber,
    actions: await actionsAt(tag),
  };
}

const downloads = {} as Record<Asset, Fetched>;
for (const asset of assets) downloads[asset] = await system.download(assetUrl(timber, asset));
const digests = must(digestsOf(timber, downloads));

const actions: Record<string, Inputs> = {};
for (const file of actionFiles) {
  actions[file] = inputsOf(await readFile(join(tree, file), "utf8"));
}
const version = nextVersion(previous, timber, actions);

await writeFile(join(tree, "action", "release.json"), renderRelease(timber, digests));
const manifest = join(tree, "action", "package.json");
await writeFile(manifest, withVersion(await readFile(manifest, "utf8"), version));

console.log(`v${version} names timber ${timber}${tag === undefined ? "" : `, after ${tag}`}`);
const output = env.GITHUB_OUTPUT ?? "";
if (output !== "") await system.appendFile(output, fileCommand("version", version));
