// One folder for the run, under $RUNNER_TEMP with mode 0700, which holds
// every file of the run: timber, the credentials, timber's bindings, the
// registry's login, timber's state and data, and the checkout. The main
// step saves its path to $GITHUB_STATE, and removes it in a finally; the
// post step, which the runner runs after the job whatever its outcome,
// removes it again where it remains.

import { join } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";
import type { System } from "./system.ts";
import { fileCommand } from "./workflow.ts";

/** The name the main step saves the run's folder under, which the post step reads as STATE_folder. */
export const stateName = "folder";

const prefix = "timber-action-";

export interface RunFolder {
  readonly root: string;
  readonly bin: string;
  readonly credentials: string;
  /** XDG_CONFIG_HOME, which holds timber/config.toml. */
  readonly config: string;
  /** DOCKER_CONFIG, which holds config.json. */
  readonly docker: string;
  /** XDG_STATE_HOME. */
  readonly state: string;
  /** XDG_DATA_HOME. */
  readonly data: string;
  readonly checkout: string;
}

export function layout(root: string): RunFolder {
  return {
    root,
    bin: join(root, "bin"),
    credentials: join(root, "credentials"),
    config: join(root, "config"),
    docker: join(root, "docker"),
    state: join(root, "state"),
    data: join(root, "data"),
    checkout: join(root, "checkout"),
  };
}

/** Makes the run's folder under $RUNNER_TEMP, and saves its path for the post step. */
export async function makeRunFolder(system: System): Promise<Checked<RunFolder>> {
  const env = system.environment();
  const temp = env.RUNNER_TEMP ?? "";
  if (temp === "") return refuse("the runner gives no RUNNER_TEMP, the folder a run's files go in");
  const state = env.GITHUB_STATE ?? "";
  if (state === "") return refuse("the runner gives no GITHUB_STATE, which the post step reads");
  const root = await system.makeUniqueFolder(temp, prefix);
  await system.appendFile(state, fileCommand(stateName, root));
  return accept(layout(root));
}

/** The post step: removes the run's folder where it remains. */
export async function removeRunFolder(system: System): Promise<void> {
  const env = system.environment();
  const root = env[`STATE_${stateName}`] ?? "";
  const temp = env.RUNNER_TEMP ?? "";
  if (root === "" || temp === "") return;
  // Only a folder the main step made: one of the action's own under $RUNNER_TEMP.
  if (!root.startsWith(join(temp, prefix)) || root.slice(temp.length + 1).includes("/")) {
    system.print(`::warning::timber-action removes no folder outside ${temp}: ${root}`);
    return;
  }
  await system.removeFolder(root);
}
