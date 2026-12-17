// The setups' pins, action/setups.json, which name the proto release
// that the action installs for an installation whose setup is proto: its
// version and the SHA-256 of its asset for each runner the action takes,
// by the asset's name, at the digests sluice's own pins name
// (installation-setup; an-installation-applied-in-ci-names-its-setup). A
// change moves a pin; the release script leaves the file as it is.

import { join } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";

/** proto's release assets: a Linux runner with glibc on X64 or on ARM64, and a macOS runner on ARM64. */
export const protoAssets = [
  "proto_cli-x86_64-unknown-linux-gnu.tar.xz",
  "proto_cli-aarch64-unknown-linux-gnu.tar.xz",
  "proto_cli-aarch64-apple-darwin.tar.xz",
] as const;
export type ProtoAsset = (typeof protoAssets)[number];

export interface SetupPins {
  readonly proto: {
    /** proto's release, `<major>.<minor>.<patch>`. */
    readonly version: string;
    /** The SHA-256 of each asset by its name, in lowercase hexadecimal. */
    readonly assets: Readonly<Record<ProtoAsset, string>>;
  };
}

/** The setups' pins of the action's own tree. */
export const setupPinsFile: string = join(import.meta.dirname, "..", "setups.json");

const named = "action/setups.json";
const version = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const digest = /^[0-9a-f]{64}$/;

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Reads the setups' pins, refusing the file and naming the key that is wrong. */
export function readSetupPins(text: string | undefined): Checked<SetupPins> {
  if (text === undefined) return refuse(`the action's tree holds no setups' pins, ${named}`);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return refuse(`${named} is not JSON: ${(error as Error).message}`);
  }
  if (!isObject(parsed)) return refuse(`${named} is not a JSON object`);
  const proto = parsed.proto;
  if (!isObject(proto)) {
    return refuse(`${named}'s proto is not an object: ${JSON.stringify(proto) ?? "missing"}`);
  }
  const wrong = (key: string, what: string, value: unknown) =>
    refuse<SetupPins>(`${named}'s ${key} is not ${what}: ${JSON.stringify(value) ?? "missing"}`);

  if (typeof proto.version !== "string" || !version.test(proto.version)) {
    return wrong("proto.version", "a version <major>.<minor>.<patch>", proto.version);
  }
  const assets = isObject(proto.assets) ? proto.assets : {};
  const digests = {} as Record<ProtoAsset, string>;
  for (const asset of protoAssets) {
    const each = assets[asset];
    if (each === undefined) {
      return refuse(`${named}'s proto.assets names no SHA-256 of proto's ${asset}`);
    }
    if (typeof each !== "string" || !digest.test(each)) {
      return wrong(`proto.assets.${asset}`, "a SHA-256 of 64 lowercase hexadecimal digits", each);
    }
    digests[asset] = each;
  }
  return accept({ proto: { version: proto.version, assets: digests } });
}
