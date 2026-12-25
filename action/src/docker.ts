// The run's logins to its registries: a Docker configuration in the run's
// DOCKER_CONFIG, whose auths holds the host of each login it is given and no
// other, readable and writable by the runner's user alone. timber reads it
// in place of ~/.docker. The cloud's own registry gets no login: timber signs in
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

/** The text of the run's docker/config.json, one of its auths for each login, and none where there is no login. */
export function renderDockerConfig(logins: readonly Login[]): string {
  const auths: Record<string, { auth: string }> = {};
  for (const { host, username, password } of logins) {
    auths[host] = { auth: Buffer.from(`${username}:${password}`, "utf8").toString("base64") };
  }
  return `${JSON.stringify({ auths }, null, 2)}\n`;
}

/** Writes the run's Docker configuration into its folder, and answers the file's path. */
export async function writeDockerConfig(
  system: System,
  folder: string,
  logins: readonly Login[],
): Promise<string> {
  await system.makeFolder(folder, 0o700);
  const path = join(folder, "config.json");
  await system.writeFile(path, renderDockerConfig(logins), 0o600);
  return path;
}
