// The rules of the action's release scripts, each a value in and a value
// out: the pin and what the gate finds wrong with it (action-release).
// action/release.json is the actions' pin of timber: one timber release, by
// its tag, and the SHA-256 of each asset of it that the action installs,
// the two Linux archives and the macOS one, on main and at each commit
// that main lands. A version's release holds each of the three; a stuck
// release's fix build holds both Linux archives and the macOS one where it
// was built for it
// (a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build). The
// pin is never the action's version: timber's publish names each version
// and tags it on the commit that main landed
// (a-versions-tag-names-the-commit-that-main-landed). Every tag is read by
// the forms that src/release.ts holds.

import { accept, type Checked, refuse } from "../src/checked.ts";
import { sha256 } from "../src/install.ts";
import { type Asset, assets, runners } from "../src/machine.ts";
import { fixBuildTagForm, isTag, noRelease, readRelease } from "../src/release.ts";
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

/** Whether the tag is a stuck release's fix build's, `timber-<commit>`. */
export function isFixBuild(tag: string): boolean {
  return fixBuildTagForm.test(tag);
}

/** The Linux assets of a timber release, which every release the pin names holds. */
const linuxAssets: readonly Asset[] = runners
  .filter((runner) => runner.system === "Linux")
  .map((runner) => runner.asset);

/** The assets that the release a tag names must hold: each the action installs for a version, the Linux ones for a fix build. */
function heldBy(tag: string): readonly Asset[] {
  return isFixBuild(tag) ? linuxAssets : assets;
}

/** Whether the download answered 404, the answer of an asset its release does not hold. */
function notFound(fetched: Fetched): boolean {
  return !fetched.ok && /^404\b/.test(fetched.answer);
}

/**
 * Each asset's SHA-256. A version's release holds each asset the action
 * installs, and is refused naming each one it lacks. A fix build holds
 * both Linux archives, and is refused naming each asset it lacks where it
 * lacks either; the macOS archive is one it holds where it was built for
 * it, and left out where it answers 404. Any other failed download of a
 * fix build is refused.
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
    if (linuxAssets.some((asset) => missing.includes(asset))) {
      return refuse(
        `the timber release ${tag} lacks a Linux asset: it lacks ${missing.map(named).join(" and ")}`,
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

/** The release file that the pin's move writes, naming the timber release by its tag and each asset it holds. */
export function renderRelease(
  timber: string,
  digests: Readonly<Partial<Record<Asset, string>>>,
): string {
  const lines = assets
    .filter((asset) => digests[asset] !== undefined)
    .map((asset) => `    ${JSON.stringify(asset)}: ${JSON.stringify(digests[asset])}`);
  return `{\n  "timber": ${JSON.stringify(timber)},\n  "assets": {\n${lines.join(",\n")}\n  }\n}\n`;
}

/**
 * What the gate finds wrong with the pin (action-release): one finding per
 * fault, each naming its file. `release` is the text of
 * action/release.json, undefined where the tree holds none, and `manifest`
 * the text of action/package.json. The release file must be one that
 * `readRelease` accepts, with a SHA-256 of each asset that its release
 * must hold, each asset the action installs for a version's tag and both
 * Linux assets for a fix build's, and of no asset the action does not
 * install; the manifest must be a JSON object that names no `version`
 * (no-file-of-a-tree-carries-a-version).
 */
export function pinFindings(release: string | undefined, manifest: string): string[] {
  const findings: string[] = [];
  const read = readRelease(release);
  if (!read.ok) findings.push(`action/release.json: ${read.words}`);
  else {
    for (const asset of heldBy(read.value.timber)) {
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
