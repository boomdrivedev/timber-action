// The registry's login for the run: a Docker configuration in the run's
// DOCKER_CONFIG, whose auths holds the registry's host alone, readable and
// writable by the runner's user alone. timber reads it in place of
// ~/.docker. The cloud's own registry gets no login here: timber signs in
// there with the job's identity
// (docker-credential-timber-signs-in-to-the-clouds-registry).

import { join } from "node:path";
import type { System } from "./system.ts";

/** A login to one registry, by its host. */
export interface Login {
  readonly host: string;
  readonly username: string;
  readonly password: string;
}

/** The text of the run's docker/config.json, its auths empty where the run logs in to no registry. */
export function renderDockerConfig(login: Login | undefined): string {
  const auths: Record<string, { auth: string }> = {};
  if (login !== undefined) {
    const auth = Buffer.from(`${login.username}:${login.password}`, "utf8").toString("base64");
    auths[login.host] = { auth };
  }
  return `${JSON.stringify({ auths }, null, 2)}\n`;
}

/** Writes the run's Docker configuration into its folder, and answers the file's path. */
export async function writeDockerConfig(
  system: System,
  folder: string,
  login: Login | undefined,
): Promise<string> {
  await system.makeFolder(folder, 0o700);
  const path = join(folder, "config.json");
  await system.writeFile(path, renderDockerConfig(login), 0o600);
  return path;
}
