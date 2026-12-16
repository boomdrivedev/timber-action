// The setup that an environment's installation names, which gets the
// repository's own tools onto the runner for timber's apply
// (installation-setup; an-installation-applied-in-ci-names-its-setup).
// The action knows proto alone, and refuses any other setup before it
// downloads one. proto is the release that action/setups.json pins, its
// asset for the runner's machine run only once its SHA-256 equals the
// pin's, extracted into the run's own folder with no `proto setup`, so no
// shell profile changes and nothing goes on the job's PATH. Every program
// runs with the runner's variables less the action's inputs.

import { join } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";
import { sha256 } from "./install.ts";
import { type Asset, assets } from "./machine.ts";
import type { ProtoAsset, SetupPins } from "./setup-pins.ts";
import type { Ran, System } from "./system.ts";
import { withoutInputs } from "./timber.ts";

/** The setups the action installs. */
export const knownSetups = ["proto"] as const;
export type Setup = (typeof knownSetups)[number];

function isKnown(name: string): name is Setup {
  return (knownSetups as readonly string[]).includes(name);
}

/**
 * Checks each name of an installation's setup, refusing every name the
 * action does not know, naming the installation, those names and the
 * setups it knows.
 */
export function checkSetups(wanted: string, names: readonly string[]): Checked<readonly Setup[]> {
  const unknown = names.filter((name) => !isKnown(name));
  if (unknown.length > 0) {
    const which = unknown.length === 1 ? "setup" : "setups";
    return refuse(
      `timber status names for ${wanted} the ${which} ${unknown.map((name) => JSON.stringify(name)).join(", ")}, which timber-action does not know: it knows ${knownSetups.join(", ")}`,
    );
  }
  return accept(names.filter(isKnown));
}

/** proto's asset for the runner's machine, by the asset of timber it takes. */
export function protoAssetFor(asset: Asset): ProtoAsset {
  return asset === assets.ARM64
    ? "proto_cli-aarch64-unknown-linux-gnu.tar.xz"
    : "proto_cli-x86_64-unknown-linux-gnu.tar.xz";
}

/** The address of a proto release's asset. */
export function protoUrl(version: string, asset: ProtoAsset): string {
  return `https://github.com/moonrepo/proto/releases/download/v${version}/${asset}`;
}

/** proto's home in the run's folder, `PROTO_HOME`. */
export function protoHome(folder: string): string {
  return join(folder, "proto");
}

/** The words of a program that exited other than 0: its exit code and its standard error. */
function exited(what: string, ran: Ran): string {
  return `${what} exited ${ran.code}: ${ran.stderr.trim()}`;
}

/**
 * Installs the pinned proto into the run's folder: downloads its asset
 * for the runner's machine, checks its SHA-256 against the pin's, and
 * extracts `proto` and `proto-shim` into `<run>/proto/bin` with the
 * runner's tar. Answers the path of proto.
 */
export async function installProto(
  system: System,
  pins: SetupPins,
  asset: Asset,
  folder: string,
): Promise<Checked<string>> {
  const { version } = pins.proto;
  const archiveName = protoAssetFor(asset);
  const pinned = pins.proto.assets[archiveName];
  const url = protoUrl(version, archiveName);
  system.print(`timber-action installs proto ${version} from ${url}`);
  const fetched = await system.download(url);
  if (!fetched.ok) return refuse(`the download of ${url} failed: ${fetched.answer}`);
  const got = sha256(fetched.bytes);
  if (got !== pinned) {
    return refuse(
      `${archiveName} of proto ${version} has the SHA-256 ${got} as downloaded, and action/setups.json names ${pinned}, so no proto is extracted`,
    );
  }
  const archive = join(folder, archiveName);
  const bin = join(protoHome(folder), "bin");
  await system.writeFile(archive, fetched.bytes, 0o600);
  await system.makeFolder(bin, 0o700);
  const inner = archiveName.replace(/\.tar\.xz$/, "");
  const args = [
    "-xJf",
    archive,
    "-C",
    bin,
    "--strip-components",
    "1",
    `${inner}/proto`,
    `${inner}/proto-shim`,
  ];
  system.print(["tar", ...args].join(" "));
  const tar = await system.run("tar", args, { env: withoutInputs(system.environment()) });
  if (tar.code !== 0) return refuse(exited(`tar's extraction of ${archiveName}`, tar));
  return accept(join(bin, "proto"));
}
