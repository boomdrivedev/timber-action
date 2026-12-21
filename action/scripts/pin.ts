// The pin's move: `node action/scripts/pin.ts <timber release>`, run by a
// person or an agent on a branch. action/release.json is the actions' pin
// of timber (pin): the one timber release that each action of the tree
// installs, by its tag, checked by the SHA-256 of each asset the action
// installs, the two Linux archives and the macOS one, as machine.ts names
// them. The release is a version's tag `v<x.y.z>`, or the version
// `<x.y.z>` as that tag, or a stuck release's fix build by its
// prerelease's tag, `timber-<commit>`
// (a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build). It
// refuses any other value before it downloads anything, downloads each
// asset from the tag, refuses a release that lacks any of them, naming
// each, and writes action/release.json. It writes no other file, reads no
// git tag and runs no git: the move lands as an ordinary commit through
// sluice's gate (action-release).

import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Checked } from "../src/checked.ts";
import { assetUrl } from "../src/install.ts";
import { type Asset, assets } from "../src/machine.ts";
import { NodeSystem } from "../src/node-system.ts";
import type { Fetched } from "../src/system.ts";
import { digestsOf, renderRelease, timberTag } from "./version.ts";

const tree = join(import.meta.dirname, "..", "..");
const system = new NodeSystem();

function must<T>(checked: Checked<T>): T {
  if (checked.ok) return checked.value;
  console.error(`::error::${checked.words}`);
  process.exit(1);
}

const timber = must(timberTag(process.argv[2] ?? ""));

const downloads = {} as Record<Asset, Fetched>;
for (const asset of assets) downloads[asset] = await system.download(assetUrl(timber, asset));
const digests = must(digestsOf(timber, downloads));

await writeFile(join(tree, "action", "release.json"), renderRelease(timber, digests));
console.log(`action/release.json names the timber release ${timber}`);
