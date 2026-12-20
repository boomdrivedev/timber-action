// Installs, for one run, the timber release that the release file names:
// the asset for the runner's machine, from the release or the fix build's
// prerelease that its tag names on github.com/boomdrivedev/timber, run
// only once its SHA-256 equals the one the release file names
// (a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build).
// timber goes into the run's own bin/ folder, and nothing goes on the
// job's PATH.

import { createHash } from "node:crypto";
import { join } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";
import type { Asset } from "./machine.ts";
import type { Release } from "./release.ts";
import type { System } from "./system.ts";

/** The address of an asset of the timber release that a tag names, a version's or a fix build's. */
export function assetUrl(tag: string, asset: Asset): string {
  return `https://github.com/boomdrivedev/timber/releases/download/${tag}/${asset}`;
}

/** The SHA-256 the release file names for the asset, refused where it names none. */
export function digestOf(release: Release, asset: Asset): Checked<string> {
  const digest = release.assets[asset];
  if (digest === undefined) {
    return refuse(
      `the release file names no SHA-256 of ${asset} of the timber release ${release.timber}`,
    );
  }
  return accept(digest);
}

/** The SHA-256 of bytes, in lowercase hexadecimal. */
export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/**
 * Downloads the asset into the run's folder, checks its digest, and
 * extracts timber into the run's bin/ with the runner's tar. Answers the
 * path of timber.
 */
export async function install(
  system: System,
  release: Release,
  asset: Asset,
  folder: string,
): Promise<Checked<string>> {
  const digest = digestOf(release, asset);
  if (!digest.ok) return digest;
  const url = assetUrl(release.timber, asset);
  const fetched = await system.download(url);
  if (!fetched.ok) return refuse(`the download of ${url} failed: ${fetched.answer}`);
  const got = sha256(fetched.bytes);
  if (got !== digest.value) {
    return refuse(
      `${asset} of the timber release ${release.timber} has the SHA-256 ${got} as downloaded, and the release file names ${digest.value}, so no timber is extracted`,
    );
  }
  const archive = join(folder, asset);
  const bin = join(folder, "bin");
  await system.writeFile(archive, fetched.bytes, 0o600);
  await system.makeFolder(bin, 0o700);
  const path = system.environment().PATH ?? "/usr/bin:/bin";
  const tar = await system.run("tar", ["-xzf", archive, "-C", bin, "timber"], {
    env: { PATH: path },
  });
  if (tar.code !== 0) {
    return refuse(
      `tar could not extract timber from ${asset}: it exited ${tar.code}: ${tar.stderr.trim()}`,
    );
  }
  return accept(join(bin, "timber"));
}
