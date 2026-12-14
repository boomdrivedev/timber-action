// The registry's login for the run: a Docker configuration in the run's
// DOCKER_CONFIG, whose auths holds the registry's host alone, readable and
// writable by the runner's user alone. timber reads it in place of
// ~/.docker.

import { join } from "node:path";
import type { System } from "./system.ts";

/** The text of the run's docker/config.json. */
export function renderDockerConfig(host: string, username: string, password: string): string {
  const auth = Buffer.from(`${username}:${password}`, "utf8").toString("base64");
  return `${JSON.stringify({ auths: { [host]: { auth } } }, null, 2)}\n`;
}

/** Writes the run's Docker configuration into its folder, and answers the file's path. */
export async function writeDockerConfig(
  system: System,
  folder: string,
  host: string,
  username: string,
  password: string,
): Promise<string> {
  await system.makeFolder(folder, 0o700);
  const path = join(folder, "config.json");
  await system.writeFile(path, renderDockerConfig(host, username, password), 0o600);
  return path;
}
