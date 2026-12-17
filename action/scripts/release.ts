// The release: `node action/scripts/release.ts <timber>`, run by
// .github/workflows/release.yml from main's head. <timber> names the
// timber release: a version <x.y.z>, as release.yml gives it, or its tag
// v<x.y.z>, which a release names; or a stuck release's fix build by its
// prerelease's tag, timber-<commit>
// (a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build). It
// downloads each asset of that timber release that the action installs,
// the two Linux archives and the macOS one, from its tag.
//
// For a version, it reads the previous release, computes the next version
// from the inputs of action.yml and push/action.yml at the previous
// release and now, and writes action/release.json, naming the tag, and
// action/package.json's version for the release commit. An action
// metadata file that the previous release did not hold is an action it
// did not release. It prints the version, and writes `version` to
// $GITHUB_OUTPUT where the runner gives one.
//
// For a fix build, it writes action/release.json alone, naming the tag and
// the SHA-256 of each archive the fix build holds, for the commit that
// names the fix build, which is no release: no version, no package.json
// and no output. It names each archive the fix build lacks.

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Checked } from "../src/checked.ts";
import { assetUrl } from "../src/install.ts";
import { type Asset, assets } from "../src/machine.ts";
import { NodeSystem } from "../src/node-system.ts";
import type { Fetched } from "../src/system.ts";
import { fileCommand } from "../src/workflow.ts";
import {
  type Actions,
  actionFiles,
  digestsOf,
  type Inputs,
  inputsOf,
  isFixBuild,
  newestTag,
  nextVersion,
  type Previous,
  previousTimber,
  renderRelease,
  timberTag,
  withVersion,
} from "./version.ts";

const tree = join(import.meta.dirname, "..", "..");
const releaseJson = join(tree, "action", "release.json");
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

/** Each asset of the timber release that the tag names, as downloaded. */
async function downloadsOf(timber: string): Promise<Record<Asset, Fetched>> {
  const downloads = {} as Record<Asset, Fetched>;
  for (const asset of assets) downloads[asset] = await system.download(assetUrl(timber, asset));
  return downloads;
}

/** The release file of the commit that names a fix build, and no version. */
async function fixBuild(timber: string): Promise<void> {
  const downloads = await downloadsOf(timber);
  const digests = must(digestsOf(timber, downloads));
  await writeFile(releaseJson, renderRelease(timber, digests));
  const held = assets.filter((asset) => digests[asset] !== undefined);
  const lacked = assets.flatMap((asset) => {
    const fetched = downloads[asset];
    return fetched.ok ? [] : [`${asset} (${fetched.answer})`];
  });
  console.log(
    `action/release.json names the timber release ${timber} and the SHA-256 of ${held.join(" and ")}`,
  );
  if (lacked.length > 0) {
    console.log(
      `${timber} lacks ${lacked.join(" and ")}, so the action at the commit refuses the runner of each`,
    );
  }
}

/** The files of a release commit, which names a version's tag. */
async function release(timber: string): Promise<void> {
  const tag = newestTag((await git("tag", "--list", "v*")).split("\n"));
  let previous: Previous | undefined;
  if (tag !== undefined) {
    previous = {
      version: tag.slice(1),
      timber: must(previousTimber(await git("show", `${tag}:action/release.json`))),
      actions: await actionsAt(tag),
    };
  }

  const digests = must(digestsOf(timber, await downloadsOf(timber)));

  const actions: Record<string, Inputs> = {};
  for (const file of actionFiles) {
    actions[file] = inputsOf(await readFile(join(tree, file), "utf8"));
  }
  const version = nextVersion(previous, timber, actions);

  await writeFile(releaseJson, renderRelease(timber, digests));
  const manifest = join(tree, "action", "package.json");
  await writeFile(manifest, withVersion(await readFile(manifest, "utf8"), version));

  console.log(`v${version} names timber ${timber}${tag === undefined ? "" : `, after ${tag}`}`);
  const output = env.GITHUB_OUTPUT ?? "";
  if (output !== "") await system.appendFile(output, fileCommand("version", version));
}

const timber = must(timberTag(process.argv[2] ?? ""));
if (isFixBuild(timber)) await fixBuild(timber);
else await release(timber);
