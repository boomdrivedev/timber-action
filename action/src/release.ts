// The release file, action/release.json, which names the timber release
// that this tree of the action installs, by its tag on
// github.com/boomdrivedev/timber, and the SHA-256 of each asset of it that
// the action installs. The tag is a version's, v<x.y.z>, or a stuck
// release's fix build's, timber-<commit>, the prerelease that the commit
// naming it pins
// (a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build). The
// shape is sluice-action's, which owns it: at ae218a1 its
// action/release.json names the tag, and its action/src/release.ts
// downloads from it (a-rule-two-tools-apply-has-one-owner). Main's names
// v0.0.0 and no digest, which names no release
// (no-file-of-a-tree-carries-a-version), while no stuck release's fix
// build is named. The commit that names a fix build lands on main, and
// main's file names the fix build until a commit puts v0.0.0 back after
// the release that names timber's next version. Only a release commit off
// main, or the commit that names a fix build, names a timber release.

import { join } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";

export interface Release {
  /** The tag of the timber release: `v<x.y.z>` for a version, `timber-<commit>` for a fix build. */
  readonly timber: string;
  /** Each asset's name and its SHA-256, in lowercase hexadecimal. */
  readonly assets: Readonly<Record<string, string>>;
}

/** The release file of the action's own tree. */
export const releaseFile: string = join(import.meta.dirname, "..", "release.json");

/** A version's tag, `v<major>.<minor>.<patch>`. */
export const versionTagForm = /^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
/** A fix build's tag, `timber-<commit>`, the commit as 7 to 40 lowercase hexadecimal digits. */
export const fixBuildTagForm = /^timber-[0-9a-f]{7,40}$/;
/** The tag that names no release, main's while no fix build is named. */
export const noRelease = "v0.0.0";

const digest = /^[0-9a-f]{64}$/;

/** Whether the text is the tag of a timber release, a version's or a fix build's. */
export function isTag(text: string): boolean {
  return versionTagForm.test(text) || fixBuildTagForm.test(text);
}

/** Reads the release file's text, refusing a tree that names no timber release. */
export function readRelease(text: string | undefined): Checked<Release> {
  if (text === undefined)
    return refuse("the action's tree holds no release file, action/release.json");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return refuse(`the release file is not JSON: ${(error as Error).message}`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return refuse("the release file is not a JSON object");
  }
  const { timber, assets } = parsed as Record<string, unknown>;
  if (typeof timber !== "string" || !isTag(timber)) {
    return refuse(
      `the release file's timber is not the tag of a timber release, a version's v<major>.<minor>.<patch> or a fix build's timber-<commit> of 7 to 40 lowercase hexadecimal digits: ${JSON.stringify(timber) ?? "missing"}`,
    );
  }
  if (timber === noRelease) {
    return refuse(
      `this tree of the action names no timber release (${noRelease}): use a release tag of the action, such as boomdrivedev/timber-action@v1`,
    );
  }
  if (typeof assets !== "object" || assets === null || Array.isArray(assets)) {
    return refuse("the release file's assets is not a JSON object");
  }
  for (const [name, each] of Object.entries(assets)) {
    if (typeof each !== "string" || !digest.test(each)) {
      return refuse(
        `the release file's digest of ${name} is not a SHA-256: ${JSON.stringify(each)}`,
      );
    }
  }
  return accept({ timber, assets: assets as Record<string, string> });
}
