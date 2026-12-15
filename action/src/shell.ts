// The repository's devenv shell, which an environment's apply runs in
// where the checkout holds devenv.nix (repository-shell). devenv is the
// runner's where `devenv version` answers; else, on a GitHub-hosted
// runner, Nix is installed from its upstream release tarball for the
// runner's user, where the runner has no nix, and devenv is built by Nix
// from the revision that action/shell.json pins, with its NAR hash. A
// self-hosted runner with no devenv is refused. The tarball, Nix's
// unpacked installer and devenv's build stay in the run's folder, the
// installer modifies no shell profile, and nothing goes on the job's PATH.
// Every program runs with the runner's variables less the action's
// inputs.

import { join } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";
import { sha256 } from "./install.ts";
import { assets, type Asset } from "./machine.ts";
import type { NixSystem, ShellPins } from "./shell-pins.ts";
import type { Ran, System } from "./system.ts";
import { withoutInputs } from "./timber.ts";

/** The file at a checkout's root that makes devenv the repository's shell. */
export const devenvFile = "devenv.nix";

/** The system of Nix's tarball for the runner's machine, by the asset of timber it takes. */
export function nixSystemOf(asset: Asset): NixSystem {
  return asset === assets.ARM64 ? "aarch64-linux" : "x86_64-linux";
}

/** The address of Nix's release tarball for a system. */
export function nixTarballUrl(version: string, system: NixSystem): string {
  return `https://releases.nixos.org/nix/nix-${version}/nix-${version}-${system}.tar.xz`;
}

/**
 * The flake reference of devenv's CLI at the pinned revision, which Nix
 * refuses for any other source. The NAR hash is percent-encoded, as its
 * base64 can hold `+`, `/` and `=`, and Nix decodes the query.
 */
export function devenvFlake(pins: ShellPins): string {
  return `github:cachix/devenv/${pins.devenv.revision}?narHash=${encodeURIComponent(pins.devenv.narHash)}#devenv`;
}

/** Runs a program with the runner's variables less the action's inputs, printing its command line. */
function runner(system: System) {
  const env = withoutInputs(system.environment());
  return async (program: string, args: readonly string[], cwd?: string): Promise<Ran> => {
    system.print([program, ...args].join(" "));
    return system.run(program, args, { env, ...(cwd === undefined ? {} : { cwd }) });
  };
}

/** The words of a program that exited other than 0: its exit code and its standard error. */
function exited(what: string, ran: Ran): string {
  return `${what} exited ${ran.code}: ${ran.stderr.trim()}`;
}

/**
 * Finds the devenv that enters the repository's shell: the runner's, or
 * on a GitHub-hosted runner one built by Nix from the pins, installing
 * Nix where the runner has none. Answers the program to run.
 */
export async function findDevenv(
  system: System,
  pins: ShellPins,
  nixSystem: NixSystem,
  folder: string,
): Promise<Checked<string>> {
  const run = runner(system);
  if ((await run("devenv", ["version"])).code === 0) return accept("devenv");
  const env = system.environment();
  if (env.RUNNER_ENVIRONMENT !== "github-hosted") {
    return refuse(
      `the repository's shell is devenv, as the checkout's ${devenvFile} says, and this runner has no devenv on its PATH: a self-hosted runner needs devenv on its PATH`,
    );
  }
  let nix = "nix";
  if ((await run("nix", ["--version"])).code !== 0) {
    const installed = await installNix(system, pins, nixSystem, folder);
    if (!installed.ok) return installed;
    nix = installed.value;
  }
  const out = join(folder, "devenv");
  const built = await run(nix, [
    "build",
    "--extra-experimental-features",
    "nix-command flakes",
    "--accept-flake-config",
    "--out-link",
    out,
    devenvFlake(pins),
  ]);
  if (built.code !== 0) {
    return refuse(exited(`nix build of devenv ${pins.devenv.version}`, built));
  }
  return accept(join(out, "bin", "devenv"));
}

/**
 * Installs the pinned Nix for the runner's user from its release
 * tarball, run only once its SHA-256 equals the pin's, with no daemon, no
 * channel and no shell profile changed. Answers the path of its nix.
 */
async function installNix(
  system: System,
  pins: ShellPins,
  nixSystem: NixSystem,
  folder: string,
): Promise<Checked<string>> {
  const home = system.environment().HOME ?? "";
  if (home === "") return refuse("the runner gives no HOME, which Nix is installed for");
  const run = runner(system);
  const { version } = pins.nix;
  const pinned = pins.nix.tarballs[nixSystem];
  const name = `nix-${version}-${nixSystem}`;
  const tarball = `${name}.tar.xz`;
  const url = nixTarballUrl(version, nixSystem);
  system.print(`timber-action installs Nix ${version} from ${url}`);
  const fetched = await system.download(url);
  if (!fetched.ok) return refuse(`the download of ${url} failed: ${fetched.answer}`);
  const got = sha256(fetched.bytes);
  if (got !== pinned) {
    return refuse(
      `${tarball} has the SHA-256 ${got} as downloaded, and action/shell.json names ${pinned}, so no installer is extracted or run`,
    );
  }
  const archive = join(folder, tarball);
  const unpacked = join(folder, "nix");
  await system.writeFile(archive, fetched.bytes, 0o600);
  await system.makeFolder(unpacked, 0o700);
  const tar = await run("tar", ["-xJf", archive, "-C", unpacked]);
  if (tar.code !== 0) return refuse(exited(`tar's extraction of ${tarball}`, tar));
  const installer = await run("sh", [
    join(unpacked, name, "install"),
    "--no-daemon",
    "--no-channel-add",
    "--no-modify-profile",
  ]);
  if (installer.code !== 0) return refuse(exited(`Nix ${version}'s installer`, installer));
  return accept(join(home, ".nix-profile", "bin", "nix"));
}

/** The shell code that sources devenv's script and prints the variables it leaves, as sluice enters a toolchain. */
const sourcing = 'source "$0" >&2; exec env -0';

/** The variables that `env -0` printed: each part split on NUL bytes, its name and value at its first `=`. */
export function readVariables(printed: string): Record<string, string> {
  const variables: Record<string, string> = {};
  for (const part of printed.split("\0")) {
    const at = part.indexOf("=");
    if (at > 0) variables[part.slice(0, at)] = part.slice(at + 1);
  }
  return variables;
}

/**
 * Enters the repository's devenv shell in the checkout: `devenv
 * print-dev-env` prints its script into the run's folder, and `bash`
 * sources it and prints the variables it leaves, which this answers. The
 * log shows both command lines and their standard error, and never the
 * script.
 */
export async function enterShell(
  system: System,
  devenv: string,
  checkout: string,
  folder: string,
): Promise<Checked<Record<string, string>>> {
  const run = runner(system);
  const said = (ran: Ran) => {
    if (ran.stderr !== "") system.print(ran.stderr.replace(/\n$/, ""));
  };
  const printed = await run(devenv, ["print-dev-env"], checkout);
  said(printed);
  if (printed.code !== 0) return refuse(exited("devenv print-dev-env", printed));
  const script = join(folder, "shell.sh");
  await system.writeFile(script, printed.stdout, 0o600);
  const sourced = await run("bash", ["-c", sourcing, script], checkout);
  said(sourced);
  if (sourced.code !== 0) {
    return refuse(exited(`bash's sourcing of devenv print-dev-env's script ${script}`, sourced));
  }
  return accept(readVariables(sourced.stdout));
}
