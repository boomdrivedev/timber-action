// The runner's machine picks the asset of the timber release: a Linux
// runner on X64 or on ARM64 (a-timber-release-runs-on-a-runner-with-no-nix).
// Any other runner is refused before anything is downloaded.

import { accept, type Checked, refuse } from "./checked.ts";

export const assets = {
  X64: "timber-x86_64-linux.tar.gz",
  ARM64: "timber-aarch64-linux.tar.gz",
} as const;

export type Asset = (typeof assets)[keyof typeof assets];

/** The asset for the runner that `RUNNER_OS` and `RUNNER_ARCH` name. */
export function assetFor(system: string | undefined, machine: string | undefined): Checked<Asset> {
  if (system === "Linux" && (machine === "X64" || machine === "ARM64")) {
    return accept(assets[machine]);
  }
  return refuse(
    `timber-action runs on a Linux runner on X64 or ARM64, and this runner is ${system ?? "an unnamed system"} on ${machine ?? "an unnamed machine"}`,
  );
}
