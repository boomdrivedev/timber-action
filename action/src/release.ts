// The release file, action/release.json: the actions' pin of timber on
// main (pin). It names the one timber release that each action of the tree
// installs, and the SHA-256 of each of its Linux assets, at each commit
// that main lands (action-release). A file that names 0.0.0 and no digest
// is a commit's from before the pin, and installs nothing (timber-install).

import { join } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";

export interface Release {
  /** The timber version, `<major>.<minor>.<patch>`. */
  readonly timber: string;
  /** Each asset's name and its SHA-256, in lowercase hexadecimal. */
  readonly assets: Readonly<Record<string, string>>;
}

/** The release file of the action's own tree. */
export const releaseFile: string = join(import.meta.dirname, "..", "release.json");

const version = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const digest = /^[0-9a-f]{64}$/;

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
  if (typeof timber !== "string" || !version.test(timber)) {
    return refuse(
      `the release file's timber is not a version <major>.<minor>.<patch>: ${JSON.stringify(timber)}`,
    );
  }
  if (timber === "0.0.0") {
    return refuse(
      "this tree of the action names no timber release (0.0.0): use a release tag of the action, such as boomdrivedev/timber-action@v1",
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
