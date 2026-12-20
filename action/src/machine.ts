// The runner's machine picks the asset of the timber release: a Linux
// runner on X64 or on ARM64 (a-timber-release-runs-on-a-runner-with-no-nix),
// or a macOS runner on ARM64, a system that a pool names
// (a-tools-workflows-run-its-release-or-a-stuck-releases-fix-build). These
// are the runners timber publishes an archive for. Any other runner, macOS
// on X64 among them, is refused before anything is downloaded.

import { accept, type Checked, refuse } from "./checked.ts";

/** Each runner timber publishes an archive for, as `RUNNER_OS` and `RUNNER_ARCH` name it, and its asset. */
export const runners = [
  { system: "Linux", arch: "X64", asset: "timber-x86_64-linux.tar.gz" },
  { system: "Linux", arch: "ARM64", asset: "timber-aarch64-linux.tar.gz" },
  { system: "macOS", arch: "ARM64", asset: "timber-aarch64-darwin.tar.gz" },
] as const;

export type Asset = (typeof runners)[number]["asset"];

/** Each asset of a timber release that the action installs, in the order of the runners. */
export const assets: readonly Asset[] = runners.map((runner) => runner.asset);

/** The asset for the runner that `RUNNER_OS` and `RUNNER_ARCH` name. */
export function assetFor(system: string | undefined, arch: string | undefined): Checked<Asset> {
  const runner = runners.find((each) => each.system === system && each.arch === arch);
  if (runner !== undefined) return accept(runner.asset);
  const named = (value: string | undefined, what: string) =>
    value === undefined || value === "" ? `an unnamed ${what}` : value;
  return refuse(
    `timber-action runs on Linux on X64 or ARM64, or macOS on ARM64, the runners timber publishes an archive for, and this runner is ${named(system, "system")} on ${named(arch, "machine")}`,
  );
}
