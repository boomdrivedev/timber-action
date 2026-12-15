// The shell's pins, action/shell.json, which name the Nix release and the
// devenv that the action installs on a GitHub-hosted runner with no
// devenv: Nix by its version and the SHA-256 of its tarball for each
// Linux machine, and devenv by its version, the revision of its
// repository and that source's NAR hash (repository-shell). A change
// moves a pin; the release script leaves the file as it is.

import { join } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";

/** The systems of Nix's tarballs: a Linux runner on X64 or on ARM64. */
export const nixSystems = ["x86_64-linux", "aarch64-linux"] as const;
export type NixSystem = (typeof nixSystems)[number];

export interface ShellPins {
  readonly nix: {
    /** Nix's release, `<major>.<minor>.<patch>`. */
    readonly version: string;
    /** The SHA-256 of each tarball by its system, in lowercase hexadecimal. */
    readonly tarballs: Readonly<Record<NixSystem, string>>;
  };
  readonly devenv: {
    /** devenv's release, `<major>.<minor>.<patch>`. */
    readonly version: string;
    /** The commit of devenv's repository, 40 lowercase hexadecimal digits. */
    readonly revision: string;
    /** That source's NAR hash, `sha256-` and its base64. */
    readonly narHash: string;
  };
}

/** The shell's pins of the action's own tree. */
export const shellPinsFile: string = join(import.meta.dirname, "..", "shell.json");

const named = "action/shell.json";
const version = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const digest = /^[0-9a-f]{64}$/;
const revision = /^[0-9a-f]{40}$/;
const narHash = /^sha256-[A-Za-z0-9+/]{43}=$/;

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A part of the file, or an empty one where the key holds no object. */
function part(value: unknown): Json {
  return isObject(value) ? value : {};
}

/** Reads the shell's pins, refusing the file and naming the key that is wrong. */
export function readShellPins(text: string | undefined): Checked<ShellPins> {
  if (text === undefined) return refuse(`the action's tree holds no shell's pins, ${named}`);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return refuse(`${named} is not JSON: ${(error as Error).message}`);
  }
  if (!isObject(parsed)) return refuse(`${named} is not a JSON object`);
  const nix = part(parsed.nix);
  const devenv = part(parsed.devenv);
  const wrong = (key: string, what: string, value: unknown) =>
    refuse<ShellPins>(`${named}'s ${key} is not ${what}: ${JSON.stringify(value) ?? "missing"}`);

  for (const [key, value] of [
    ["nix.version", nix.version],
    ["devenv.version", devenv.version],
  ] as const) {
    if (typeof value !== "string" || !version.test(value)) {
      return wrong(key, "a version <major>.<minor>.<patch>", value);
    }
  }
  const tarballs = part(nix.tarballs);
  for (const system of nixSystems) {
    const each = tarballs[system];
    if (each === undefined) {
      return refuse(`${named}'s nix.tarballs names no SHA-256 of Nix's ${system} tarball`);
    }
    if (typeof each !== "string" || !digest.test(each)) {
      return wrong(`nix.tarballs.${system}`, "a SHA-256 of 64 lowercase hexadecimal digits", each);
    }
  }
  if (typeof devenv.revision !== "string" || !revision.test(devenv.revision)) {
    return wrong("devenv.revision", "a commit of 40 lowercase hexadecimal digits", devenv.revision);
  }
  if (typeof devenv.narHash !== "string" || !narHash.test(devenv.narHash)) {
    return wrong("devenv.narHash", "a NAR hash, sha256- and 44 base64 characters", devenv.narHash);
  }
  return accept({
    nix: {
      version: nix.version as string,
      tarballs: {
        "x86_64-linux": tarballs["x86_64-linux"] as string,
        "aarch64-linux": tarballs["aarch64-linux"] as string,
      },
    },
    devenv: {
      version: devenv.version as string,
      revision: devenv.revision,
      narHash: devenv.narHash,
    },
  });
}
