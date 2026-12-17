// The setup that an environment's installation names, which gets the
// repository's own tools onto the runner for timber's apply
// (installation-setup; an-installation-applied-in-ci-names-its-setup).
// The action knows proto alone, and refuses any other setup before it
// downloads one. proto is the release that action/setups.json pins, its
// asset for the runner's machine run only once its SHA-256 equals the
// pin's, extracted into the run's own folder with no `proto setup`, so no
// shell profile changes and nothing goes on the job's PATH. Then, in the
// checkout at the version's revision, `proto install` installs the
// version's own .prototools pins into the run's proto home, and timber's
// apply runs with that home's shims and bin first on its PATH. Every
// program runs with the runner's variables less the action's inputs.

import { join } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";
import { sha256 } from "./install.ts";
import type { Asset } from "./machine.ts";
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

/** proto's asset for each runner, by the asset of timber that runner takes. */
const protoAssets: Readonly<Record<Asset, ProtoAsset>> = {
  "timber-x86_64-linux.tar.gz": "proto_cli-x86_64-unknown-linux-gnu.tar.xz",
  "timber-aarch64-linux.tar.gz": "proto_cli-aarch64-unknown-linux-gnu.tar.xz",
  "timber-aarch64-darwin.tar.gz": "proto_cli-aarch64-apple-darwin.tar.xz",
};

/** proto's asset for the runner's machine, by the asset of timber it takes. */
export function protoAssetFor(asset: Asset): ProtoAsset {
  return protoAssets[asset];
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

/** The file at a checkout's root that pins the version's tools for proto. */
export const prototoolsFile = ".prototools";

/**
 * The setup's variables, which `proto install` and timber's apply run
 * with: the runner's less the action's inputs, with `PROTO_HOME` the run's
 * proto folder, and its `shims` and then its `bin` before the runner's
 * `PATH`, the order proto's own activation writes.
 */
export function setupVariables(
  runner: Readonly<Record<string, string>>,
  folder: string,
): Record<string, string> {
  const home = protoHome(folder);
  const path = runner.PATH ?? "";
  return {
    ...withoutInputs(runner),
    PROTO_HOME: home,
    PATH: [join(home, "shims"), join(home, "bin"), ...(path === "" ? [] : [path])].join(":"),
  };
}

/**
 * Installs the version's own pins: runs `proto install` in the checkout
 * with the setup's variables, where the checkout holds .prototools at its
 * root, printing its command line, its standard output and its standard
 * error. Where it holds none, runs nothing and says so.
 */
export async function installPins(
  system: System,
  proto: string,
  checkout: string,
  variables: Readonly<Record<string, string>>,
): Promise<Checked<undefined>> {
  if ((await system.readText(join(checkout, prototoolsFile))) === undefined) {
    system.print(
      `timber-action installs no tool with proto: the checkout holds no ${prototoolsFile}`,
    );
    return accept(undefined);
  }
  system.print(`${proto} install`);
  const ran = await system.run(proto, ["install"], { env: variables, cwd: checkout });
  if (ran.stdout !== "") system.print(ran.stdout.replace(/\n$/, ""));
  if (ran.stderr !== "") system.print(ran.stderr.replace(/\n$/, ""));
  if (ran.code !== 0) return refuse(exited("proto install", ran));
  return accept(undefined);
}
