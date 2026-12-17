// The release's logic, each part a value in and a value out: the newest
// previous release, the timber release a release names, the next version,
// the files a release commit writes, and whether a published release moves
// its major tag (action-release). A release names one timber release by
// its tag v<x.y.z>, and the SHA-256 of each asset the action installs, the
// two Linux archives and the macOS one, in a release commit off main
// (a-release-tags-a-release-commit-off-main). The commit that names a
// stuck release's fix build names its tag timber-<commit> and the SHA-256
// of each of those archives that it holds
// (a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build). Every
// tag is read by the forms that src/release.ts holds. One release commit
// releases both actions, the root's and the push action, which install its
// one release file's timber (timbers-action-pushes-a-checks-jobs-cache-entries).

import { parse } from "yaml";
import { accept, type Checked, refuse } from "../src/checked.ts";
import { sha256 } from "../src/install.ts";
import { type Asset, assets } from "../src/machine.ts";
import { fixBuildTagForm, isTag, noRelease, readRelease, versionTagForm } from "../src/release.ts";
import type { Fetched } from "../src/system.ts";

/** A version as `release.yml` gives it, `<major>.<minor>.<patch>`, with no `v`. */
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
  const releases = tags.filter((tag) => versionTagForm.test(tag));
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
  if (!versionTagForm.test(tag)) {
    return refuse(`the published tag is not v<major>.<minor>.<patch>: ${JSON.stringify(tag)}`);
  }
  const [major] = triple(tag.slice(1));
  const sameMajor = published.filter(
    (each) => versionTagForm.test(each) && triple(each.slice(1))[0] === major,
  );
  const newest = newestTag([...sameMajor, tag]) ?? tag;
  const majorTag = `v${major}`;
  if (newest === tag) return accept({ major: majorTag, move: true });
  return accept({ major: majorTag, move: false, newest });
}

/**
 * The tag of the timber release that a run of the release script names: a
 * version's tag `v<x.y.z>` or a fix build's `timber-<commit>`, as given, or
 * a version `<x.y.z>`, as `release.yml` gives it, as its tag `v<x.y.z>`.
 * It refuses `v0.0.0`, which names no release, and any other value.
 */
export function timberTag(given: string): Checked<string> {
  const tag = semver.test(given) ? `v${given}` : given;
  if (!isTag(tag)) {
    return refuse(
      `the timber release is not a version <major>.<minor>.<patch>, its tag v<major>.<minor>.<patch>, or a fix build's tag timber-<commit> of 7 to 40 lowercase hexadecimal digits: ${JSON.stringify(given)}`,
    );
  }
  if (tag === noRelease)
    return refuse(`${noRelease} names no timber release: ${JSON.stringify(given)}`);
  return accept(tag);
}

/** Whether the tag is a stuck release's fix build's, `timber-<commit>`. */
export function isFixBuild(tag: string): boolean {
  return fixBuildTagForm.test(tag);
}

/** Whether the download answered 404, the answer of an asset its release does not hold. */
function notFound(fetched: Fetched): boolean {
  return !fetched.ok && /^404\b/.test(fetched.answer);
}

/**
 * Each asset's SHA-256. A version's release holds each asset the action
 * installs, and is refused naming each one it lacks. A fix build holds the
 * archives it was built for: each that answers 404 is one it lacks, left
 * out. Any other failed download of a fix build is refused, and so is a
 * fix build that holds none.
 */
export function digestsOf(
  tag: string,
  downloads: Readonly<Record<Asset, Fetched>>,
): Checked<Partial<Record<Asset, string>>> {
  const named = (asset: Asset) => {
    const fetched = downloads[asset];
    return `${asset} (${fetched.ok ? "ok" : fetched.answer})`;
  };
  const missing = assets.filter((asset) => !downloads[asset].ok);
  if (isFixBuild(tag)) {
    const failed = missing.filter((asset) => !notFound(downloads[asset]));
    if (failed.length > 0) {
      return refuse(
        `the download of ${failed.map(named).join(" and ")} of the timber release ${tag} failed, and only 404 says that a fix build lacks an asset`,
      );
    }
    if (missing.length === assets.length) {
      return refuse(
        `the timber release ${tag} holds no asset the action installs: it lacks ${missing.map(named).join(" and ")}`,
      );
    }
  } else if (missing.length > 0) {
    return refuse(
      `the timber release ${tag} does not hold each asset the action installs: it lacks ${missing.map(named).join(" and ")}`,
    );
  }
  const digests: Partial<Record<Asset, string>> = {};
  for (const asset of assets) {
    const fetched = downloads[asset];
    if (fetched.ok) digests[asset] = sha256(fetched.bytes);
  }
  return accept(digests);
}

/**
 * The tag of the timber release that a previous release's file names. The
 * releases made before the file named the tag, v1.0.0 to v1.0.2, name the
 * version `<x.y.z>`, which is the tag `v<x.y.z>`; any other file is read
 * as the action reads it.
 */
export function previousTimber(text: string): Checked<string> {
  const read = readRelease(inTagForm(text));
  return read.ok ? accept(read.value.timber) : refuse(read.words);
}

/** A release file whose timber is a version `<x.y.z>`, with its tag in its place; any other text as it is. */
function inTagForm(text: string): string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return text;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return text;
  const { timber } = parsed as Record<string, unknown>;
  if (typeof timber !== "string" || !semver.test(timber)) return text;
  return JSON.stringify({ ...parsed, timber: `v${timber}` });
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

/** The previous release: its version, the tag of the timber release it names, and each action's inputs. */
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
 * release names another timber release than the previous one's tag;
 * else the patch.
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

/** The release file that a release commit, or the commit that names a fix build, writes. */
export function renderRelease(
  timber: string,
  digests: Readonly<Partial<Record<Asset, string>>>,
): string {
  const lines = assets
    .filter((asset) => digests[asset] !== undefined)
    .map((asset) => `    ${JSON.stringify(asset)}: ${JSON.stringify(digests[asset])}`);
  return `{\n  "timber": ${JSON.stringify(timber)},\n  "assets": {\n${lines.join(",\n")}\n  }\n}\n`;
}

/** package.json with the action's version written in. */
export function withVersion(packageJson: string, version: string): string {
  const manifest = JSON.parse(packageJson) as Record<string, unknown>;
  manifest.version = version;
  return `${JSON.stringify(manifest, null, 2)}\n`;
}
