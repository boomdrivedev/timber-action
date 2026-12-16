// The rules of the action's release scripts, each a value in and a value
// out: the newest release tag, whether a published release moves its major
// tag, and the pin and what the gate finds wrong with it (action-release). action/release.json is the actions'
// pin of timber: one timber release and the SHA-256 of each of its Linux
// assets, on main and at each commit that main lands. It is never the
// action's version: timber's publish names each version and tags it on the
// commit that main landed (a-versions-tag-names-the-commit-that-main-landed).

import { accept, type Checked, refuse } from "../src/checked.ts";
import { sha256 } from "../src/install.ts";
import { type Asset, assets } from "../src/machine.ts";
import { readRelease } from "../src/release.ts";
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

/** The timber version the pin names, refused where it is not `<major>.<minor>.<patch>`. */
export function timberVersion(version: string): Checked<string> {
  if (!semver.test(version)) {
    return refuse(`the timber version is not <major>.<minor>.<patch>: ${JSON.stringify(version)}`);
  }
  return accept(version);
}

/** The Linux assets of a timber release, in the order the release file names them. */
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

/** The release file that the pin's move writes. */
export function renderRelease(timber: string, digests: Readonly<Record<Asset, string>>): string {
  const lines = linuxAssets.map(
    (asset) => `    ${JSON.stringify(asset)}: ${JSON.stringify(digests[asset])}`,
  );
  return `{\n  "timber": ${JSON.stringify(timber)},\n  "assets": {\n${lines.join(",\n")}\n  }\n}\n`;
}

/**
 * What the gate finds wrong with the pin (action-release): one finding per
 * fault, each naming its file. `release` is the text of
 * action/release.json, undefined where the tree holds none, and `manifest`
 * the text of action/package.json. The release file must be one that
 * `readRelease` accepts, with a SHA-256 for each Linux asset and no other
 * asset; the manifest must be a JSON object that names no `version`
 * (no-file-of-a-tree-carries-a-version).
 */
export function pinFindings(release: string | undefined, manifest: string): string[] {
  const findings: string[] = [];
  const read = readRelease(release);
  if (!read.ok) findings.push(`action/release.json: ${read.words}`);
  else {
    for (const asset of linuxAssets) {
      if (read.value.assets[asset] === undefined) {
        findings.push(`action/release.json: names no digest of ${asset}`);
      }
    }
    for (const name of Object.keys(read.value.assets)) {
      if (!(linuxAssets as readonly string[]).includes(name)) {
        findings.push(`action/release.json: names ${name}, which is no Linux asset of timber`);
      }
    }
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(manifest);
  } catch {
    parsed = undefined;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    findings.push("action/package.json: is not a JSON object");
  } else if ("version" in parsed) {
    findings.push(
      `action/package.json: names the version ${JSON.stringify((parsed as Record<string, unknown>).version)}, and no file of the tree carries the action's version`,
    );
  }
  return findings;
}
