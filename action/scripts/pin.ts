// The pin's move: `node action/scripts/pin.ts <timber version>`, run by a
// person or an agent on a branch. action/release.json is the actions' pin
// of timber (pin): the one timber release that each action of the tree
// installs, checked by the SHA-256 of each of its Linux assets. It refuses
// a version that is not `<x.y.z>` before it downloads anything, downloads
// both Linux assets of the timber release, refuses a release that lacks
// either, and writes action/release.json. It writes no other file, reads
// no tag and runs no git: the move lands as an ordinary commit through
// sluice's gate (action-release).

import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Checked } from "../src/checked.ts";
import { assetUrl } from "../src/install.ts";
import type { Asset } from "../src/machine.ts";
import { NodeSystem } from "../src/node-system.ts";
import type { Fetched } from "../src/system.ts";
import { digestsOf, linuxAssets, renderRelease, timberVersion } from "./version.ts";

const tree = join(import.meta.dirname, "..", "..");
const system = new NodeSystem();

function must<T>(checked: Checked<T>): T {
  if (checked.ok) return checked.value;
  console.error(`::error::${checked.words}`);
  process.exit(1);
}

const timber = must(timberVersion(process.argv[2] ?? ""));

const downloads = {} as Record<Asset, Fetched>;
for (const asset of linuxAssets) downloads[asset] = await system.download(assetUrl(timber, asset));
const digests = must(digestsOf(timber, downloads));

await writeFile(join(tree, "action", "release.json"), renderRelease(timber, digests));
console.log(`action/release.json names timber ${timber}`);
