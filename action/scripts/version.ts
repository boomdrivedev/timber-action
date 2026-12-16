// The release's logic, each part a value in and a value out: the newest
// previous release, the timber release a release names, the next version,
// the files a release commit writes, and whether a published release moves
// its major tag (action-release). A release names one timber release and
// the SHA-256 of each of its Linux assets, in a release commit off main
// (a-release-tags-a-release-commit-off-main). One release commit releases
// both actions, the root's and the push action, which install its one
// release file's timber (timbers-action-pushes-a-checks-jobs-cache-entries).

import { parse } from "yaml";
import { accept, type Checked, refuse } from "../src/checked.ts";
import { sha256 } from "../src/install.ts";
import { type Asset, assets } from "../src/machine.ts";
import type { Fetched } from "../src/system.ts";

const semver = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;

type Triple = [number, number, number];

function triple(version: string): Triple {
  const [major, minor, patch] = version.split(".").map(Number);
  return [major ?? 0, minor ?? 0, patch ?? 0];
}

function compare(a: Triple, b: Triple): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** The newest release among the tags, `v<x.y.z>`; undefined where none is one. */
export function newestTag(tags: readonly string[]): string | undefined {
  const releases = tags.filter((tag) => tag.startsWith("v") && semver.test(tag.slice(1)));
  releases.sort((a, b) => compare(triple(a.slice(1)), triple(b.slice(1))));
  return releases.at(-1);
}

/**
 * What a published release does to its major tag `v<x>`: it moves there
 * where the release is the newest published release of that major, and
 * otherwise stays on `newest`, the newest one.
 */
export type MajorMove =
  | { readonly major: string; readonly move: true }
  | { readonly major: string; readonly move: false; readonly newest: string };

/**
 * The major tag's move on the publish of `tag`, given the tag of every
 * published release, with or without `tag` itself. It refuses a tag that is
 * not `v<x.y.z>`, compares versions within the tag's major alone, and passes
 * over published tags of another form.
 */
export function majorMove(tag: string, published: readonly string[]): Checked<MajorMove> {
  if (!tag.startsWith("v") || !semver.test(tag.slice(1))) {
    return refuse(`the published tag is not v<major>.<minor>.<patch>: ${JSON.stringify(tag)}`);
  }
  const [major] = triple(tag.slice(1));
  const sameMajor = published.filter(
    (each) =>
      each.startsWith("v") && semver.test(each.slice(1)) && triple(each.slice(1))[0] === major,
  );
  const newest = newestTag([...sameMajor, tag]) ?? tag;
  const majorTag = `v${major}`;
  if (newest === tag) return accept({ major: majorTag, move: true });
  return accept({ major: majorTag, move: false, newest });
}

/** The timber version a release names, refused where it is not `<major>.<minor>.<patch>`. */
export function timberVersion(version: string): Checked<string> {
  if (!semver.test(version)) {
    return refuse(`the timber version is not <major>.<minor>.<patch>: ${JSON.stringify(version)}`);
  }
  return accept(version);
}

/** The Linux assets of a timber release, in the order a release file names them. */
export const linuxAssets: readonly Asset[] = [assets.X64, assets.ARM64];

/** Each Linux asset's SHA-256, refused naming each asset the timber release lacks. */
export function digestsOf(
  timber: string,
  downloads: Readonly<Record<Asset, Fetched>>,
): Checked<Record<Asset, string>> {
  const missing = linuxAssets.filter((asset) => !downloads[asset].ok);
  if (missing.length > 0) {
    const answers = missing.map((asset) => {
      const fetched = downloads[asset];
      return `${asset} (${fetched.ok ? "ok" : fetched.answer})`;
    });
    return refuse(
      `timber ${timber} has no release with each Linux asset: it lacks ${answers.join(" and ")}`,
    );
  }
  const digests = {} as Record<Asset, string>;
  for (const asset of linuxAssets) {
    const fetched = downloads[asset];
    if (fetched.ok) digests[asset] = sha256(fetched.bytes);
  }
  return accept(digests);
}

/** Each input of an action.yml, and whether a caller must give it. */
export type Inputs = Readonly<Record<string, { readonly required: boolean }>>;

export function inputsOf(actionYml: string): Inputs {
  const metadata = parse(actionYml) as { inputs?: Record<string, { required?: unknown } | null> };
  const inputs: Record<string, { required: boolean }> = {};
  for (const [name, input] of Object.entries(metadata.inputs ?? {})) {
    inputs[name] = { required: input?.required === true || input?.required === "true" };
  }
  return inputs;
}

/** Each action metadata file of the tree, by its path from the tree's root. */
export const actionFiles: readonly string[] = ["action.yml", "push/action.yml"];

/** The inputs of each action a tree holds, keyed by its metadata file. */
export type Actions = Readonly<Record<string, Inputs>>;

/** The previous release: its version, the timber release it names, and each action's inputs. */
export interface Previous {
  readonly version: string;
  readonly timber: string;
  readonly actions: Actions;
}

/** What breaks a caller's `with:`: an input removed, made required, or added required. */
export function breaks(previous: Inputs, current: Inputs): string[] {
  const broken: string[] = [];
  for (const [name, before] of Object.entries(previous)) {
    const now = current[name];
    if (now === undefined) broken.push(`the input ${name} is removed`);
    else if (now.required && !before.required) broken.push(`the input ${name} is made required`);
  }
  for (const [name, input] of Object.entries(current)) {
    if (previous[name] === undefined && input.required)
      broken.push(`the required input ${name} is added`);
  }
  return broken;
}

/**
 * What breaks a caller's `with:` of any action the previous release held,
 * each named by its metadata file. An action that the previous release
 * did not hold breaks no caller, whatever inputs it requires.
 */
export function actionBreaks(previous: Actions, current: Actions): string[] {
  const broken: string[] = [];
  for (const [file, before] of Object.entries(previous)) {
    const now = current[file];
    if (now === undefined) broken.push(`${file}: the action is removed`);
    else broken.push(...breaks(before, now).map((words) => `${file}: ${words}`));
  }
  return broken;
}

/**
 * The next version: 1.0.0 first; the major where a caller's `with:` of an
 * action the previous release held would break; else the minor where the
 * release names another timber; else the patch.
 */
export function nextVersion(
  previous: Previous | undefined,
  timber: string,
  actions: Actions,
): string {
  if (previous === undefined) return "1.0.0";
  const [major, minor, patch] = triple(previous.version);
  if (actionBreaks(previous.actions, actions).length > 0) return `${major + 1}.0.0`;
  if (previous.timber !== timber) return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

/** The release file a release commit writes. */
export function renderRelease(timber: string, digests: Readonly<Record<Asset, string>>): string {
  const lines = linuxAssets.map(
    (asset) => `    ${JSON.stringify(asset)}: ${JSON.stringify(digests[asset])}`,
  );
  return `{\n  "timber": ${JSON.stringify(timber)},\n  "assets": {\n${lines.join(",\n")}\n  }\n}\n`;
}

/** package.json with the action's version written in. */
export function withVersion(packageJson: string, version: string): string {
  const manifest = JSON.parse(packageJson) as Record<string, unknown>;
  manifest.version = version;
  return `${JSON.stringify(manifest, null, 2)}\n`;
}
