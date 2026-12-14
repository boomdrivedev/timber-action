// The release: `node action/scripts/release.ts <timber version>`, run by
// .github/workflows/release.yml from main's head. It reads the previous
// release, downloads both Linux assets of the timber release, computes the
// next version from the inputs of action.yml at the previous release and
// now, and writes action/release.json and action/package.json's version
// for the release commit. It prints the version, and writes `version` and
// `major` to $GITHUB_OUTPUT where the runner gives one.

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Checked } from "../src/checked.ts";
import { assetUrl } from "../src/install.ts";
import type { Asset } from "../src/machine.ts";
import { NodeSystem } from "../src/node-system.ts";
import { readRelease } from "../src/release.ts";
import type { Fetched } from "../src/system.ts";
import { fileCommand } from "../src/workflow.ts";
import {
  digestsOf,
  inputsOf,
  linuxAssets,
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

const timber = must(timberVersion(process.argv[2] ?? ""));

const tag = newestTag((await git("tag", "--list", "v*")).split("\n"));
let previous: Previous | undefined;
if (tag !== undefined) {
  const release = must(readRelease(await git("show", `${tag}:action/release.json`)));
  previous = {
    version: tag.slice(1),
    timber: release.timber,
    inputs: inputsOf(await git("show", `${tag}:action.yml`)),
  };
}

const downloads = {} as Record<Asset, Fetched>;
for (const asset of linuxAssets) downloads[asset] = await system.download(assetUrl(timber, asset));
const digests = must(digestsOf(timber, downloads));

const inputs = inputsOf(await readFile(join(tree, "action.yml"), "utf8"));
const version = nextVersion(previous, timber, inputs);

await writeFile(join(tree, "action", "release.json"), renderRelease(timber, digests));
const manifest = join(tree, "action", "package.json");
await writeFile(manifest, withVersion(await readFile(manifest, "utf8"), version));

console.log(`v${version} names timber ${timber}${tag === undefined ? "" : `, after ${tag}`}`);
const output = env.GITHUB_OUTPUT ?? "";
if (output !== "") {
  await system.appendFile(output, fileCommand("version", version));
  await system.appendFile(output, fileCommand("major", `v${version.split(".")[0]}`));
}
