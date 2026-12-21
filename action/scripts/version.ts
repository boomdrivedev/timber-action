// The rules of the action's release scripts, each a value in and a value
// out: the pin and what the gate finds wrong with it (action-release).
// action/release.json is the actions' pin of timber: one timber release, by
// its tag, and the SHA-256 of each asset the action installs, the two Linux
// archives and the macOS one, as machine.ts names them, on main and at each
// commit that main lands. It is never the action's version: timber's
// publish names each version and tags it on the commit that main landed
// (a-versions-tag-names-the-commit-that-main-landed).

import { accept, type Checked, refuse } from "../src/checked.ts";
import { sha256 } from "../src/install.ts";
import { type Asset, assets } from "../src/machine.ts";
import { isTag, noRelease, readRelease } from "../src/release.ts";
import type { Fetched } from "../src/system.ts";

/** A version as a person gives it, `<major>.<minor>.<patch>`, with no `v`. */
const semver = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;

/**
 * The tag of the timber release the pin names: a version's tag
 * `v<x.y.z>`, a fix build's `timber-<commit>`, or a version `<x.y.z>` as
 * its tag `v<x.y.z>`. It refuses `v0.0.0`, which names no release, and
 * any other value.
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

/** Each asset's SHA-256, in the order of machine.ts's runners, refused naming each asset the timber release lacks. */
export function digestsOf(
  tag: string,
  downloads: Readonly<Record<Asset, Fetched>>,
): Checked<Record<Asset, string>> {
  const missing = assets.filter((asset) => !downloads[asset].ok);
  if (missing.length > 0) {
    const answers = missing.map((asset) => {
      const fetched = downloads[asset];
      return `${asset} (${fetched.ok ? "ok" : fetched.answer})`;
    });
    return refuse(
      `the timber release ${tag} lacks an asset the action installs, ${answers.join(" and ")}`,
    );
  }
  const digests = {} as Record<Asset, string>;
  for (const asset of assets) {
    const fetched = downloads[asset];
    if (fetched.ok) digests[asset] = sha256(fetched.bytes);
  }
  return accept(digests);
}

/** The release file that the pin's move writes, naming the timber release by its tag. */
export function renderRelease(timber: string, digests: Readonly<Record<Asset, string>>): string {
  const lines = assets.map(
    (asset) => `    ${JSON.stringify(asset)}: ${JSON.stringify(digests[asset])}`,
  );
  return `{\n  "timber": ${JSON.stringify(timber)},\n  "assets": {\n${lines.join(",\n")}\n  }\n}\n`;
}

/**
 * What the gate finds wrong with the pin (action-release): one finding per
 * fault, each naming its file. `release` is the text of
 * action/release.json, undefined where the tree holds none, and `manifest`
 * the text of action/package.json. The release file must be one that
 * `readRelease` accepts, with a SHA-256 for each asset the action installs
 * and no other asset; the manifest must be a JSON object that names no `version`
 * (no-file-of-a-tree-carries-a-version).
 */
export function pinFindings(release: string | undefined, manifest: string): string[] {
  const findings: string[] = [];
  const read = readRelease(release);
  if (!read.ok) findings.push(`action/release.json: ${read.words}`);
  else {
    for (const asset of assets) {
      if (read.value.assets[asset] === undefined) {
        findings.push(`action/release.json: names no digest of ${asset}`);
      }
    }
    for (const name of Object.keys(read.value.assets)) {
      if (!(assets as readonly string[]).includes(name)) {
        findings.push(
          `action/release.json: names ${name}, which is no asset of timber that the action installs`,
        );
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
