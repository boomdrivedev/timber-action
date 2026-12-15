// The action's own checkout of the run's repository: the job runs no step
// but the action's (timber-runs-in-a-ci-job-by-its-own-action). The clone
// has the remote origin, every branch, every tag and sluice's records
// under refs/sluice/, and checks out the run's commit detached. timber's
// landing fetches from origin on its own, so the checkout's local
// configuration keeps the token as http.<server>/.extraheader, as
// actions/checkout does. The token reaches git through GIT_CONFIG_COUNT
// and the configuration file, never through an argument; the checkout
// goes with the run's folder. An environment's apply runs at the revision
// of the version it applies, checked out in the same checkout, detached,
// with no token (apply-run).

import { join } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";
import type { System } from "./system.ts";

export interface Repository {
  /** The forge's address, such as https://github.com. */
  readonly server: string;
  /** owner/name. */
  readonly repository: string;
  /** The run's commit. */
  readonly sha: string;
}

/** The run's repository and commit, as the runner names them. */
export function readRepository(env: Readonly<Record<string, string>>): Checked<Repository> {
  const server = (env.GITHUB_SERVER_URL ?? "").replace(/\/+$/, "");
  const repository = env.GITHUB_REPOSITORY ?? "";
  const sha = env.GITHUB_SHA ?? "";
  if (!/^https?:\/\/[^\s/]+$/.test(server)) {
    return refuse(
      `the runner's GITHUB_SERVER_URL is not a forge's address: ${JSON.stringify(server)}`,
    );
  }
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
    return refuse(
      `the runner's GITHUB_REPOSITORY is not owner/name: ${JSON.stringify(repository)}`,
    );
  }
  if (!/^[0-9a-f]{40}([0-9a-f]{24})?$/.test(sha)) {
    return refuse(`the runner's GITHUB_SHA is not a commit: ${JSON.stringify(sha)}`);
  }
  return accept({ server, repository, sha });
}

/** The header that authorizes git's fetches with the token, as actions/checkout writes it. */
export function authorization(token: string): string {
  return `AUTHORIZATION: basic ${Buffer.from(`x-access-token:${token}`, "utf8").toString("base64")}`;
}

/** The environment git runs in: the runner's PATH, no prompt, and no configuration but the checkout's. */
function gitEnv(system: System): Record<string, string> {
  return {
    PATH: system.environment().PATH ?? "/usr/bin:/bin",
    GIT_TERMINAL_PROMPT: "0",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: "/dev/null",
  };
}

/** Clones the run's repository into the folder and checks out the run's commit. */
export async function checkOut(
  system: System,
  repository: Repository,
  token: string,
  folder: string,
): Promise<Checked<string>> {
  const key = `http.${repository.server}/.extraheader`;
  const header = authorization(token);
  const env = gitEnv(system);
  const withToken = {
    ...env,
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: key,
    GIT_CONFIG_VALUE_0: header,
  };
  const url = `${repository.server}/${repository.repository}`;
  const git = async (args: string[], gitEnv: Record<string, string>) => {
    const ran = await system.run("git", args, { env: gitEnv });
    return ran.code === 0
      ? accept(ran)
      : refuse<typeof ran>(
          `git ${args[0] === "-C" ? args[2] : args[0]} exited ${ran.code}: ${ran.stderr.trim()}`,
        );
  };

  const cloned = await git(
    ["clone", "--quiet", "--no-checkout", "--origin", "origin", url, folder],
    withToken,
  );
  if (!cloned.ok) return cloned;
  // The checkout's local configuration keeps the header for timber's own fetches.
  await system.appendFile(
    join(folder, ".git", "config"),
    `[http "${repository.server}/"]\n\textraheader = ${header}\n`,
  );
  const fetched = await git(
    [
      "-C",
      folder,
      "fetch",
      "--quiet",
      "origin",
      "+refs/heads/*:refs/remotes/origin/*",
      "+refs/tags/*:refs/tags/*",
      "+refs/sluice/*:refs/sluice/*",
    ],
    env,
  );
  if (!fetched.ok) return fetched;
  const checkedOut = await git(
    ["-C", folder, "checkout", "--quiet", "--detach", repository.sha],
    env,
  );
  if (!checkedOut.ok) return checkedOut;
  return accept(folder);
}

/** Checks out a revision in the run's checkout, detached, refusing naming it where git cannot. */
export async function checkOutRevision(
  system: System,
  folder: string,
  revision: string,
): Promise<Checked<string>> {
  const ran = await system.run("git", ["-C", folder, "checkout", "--quiet", "--detach", revision], {
    env: gitEnv(system),
  });
  if (ran.code !== 0) {
    return refuse(
      `git could not check out the revision ${revision}: it exited ${ran.code}: ${ran.stderr.trim()}`,
    );
  }
  return accept(revision);
}
