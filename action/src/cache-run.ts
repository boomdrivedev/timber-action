// The push action's main step, through the seam: every refusal before the
// first act, then the run's folder, the password's mask, the check that
// the checkout is a git checkout, timber, timber's bindings of the store
// alone and the registry's login, then `timber push --left --json` once in
// the checkout, its answer as the step's outputs, and the folder removed
// whatever the answer (timbers-action-pushes-a-checks-jobs-cache-entries).

import { join } from "node:path";
import { renderStoreBindings } from "./bindings.ts";
import { cacheArgs, cacheEnv, readCacheInputs, readCachePush } from "./cache-push.ts";
import { askMasks } from "./credentials.ts";
import { writeDockerConfig } from "./docker.ts";
import { makeRunFolder } from "./folder.ts";
import { digestOf, install } from "./install.ts";
import { assetFor } from "./machine.ts";
import { readRelease, releaseFile } from "./release.ts";
import type { System } from "./system.ts";
import { error, fileCommand } from "./workflow.ts";

/** Runs the push's main step, and answers its exit code: 0 where timber's push answered ok, else 1. */
export async function runCachePush(system: System): Promise<number> {
  const fail = (words: string) => {
    system.print(error(words));
    return 1;
  };
  const env = system.environment();

  // Every refusal comes before the first download, file or process.
  const inputs = readCacheInputs(env);
  if (!inputs.ok) return fail(inputs.words);
  const release = readRelease(await system.readText(releaseFile));
  if (!release.ok) return fail(release.words);
  const asset = assetFor(env.RUNNER_OS, env.RUNNER_ARCH);
  if (!asset.ok) return fail(asset.words);
  const digest = digestOf(release.value, asset.value);
  if (!digest.ok) return fail(digest.words);
  const output = env.GITHUB_OUTPUT ?? "";
  if (output === "")
    return fail("the runner gives no GITHUB_OUTPUT, the file a step's outputs go in");

  const folder = await makeRunFolder(system);
  if (!folder.ok) return fail(folder.words);
  const run = folder.value;
  try {
    askMasks(system, [], [inputs.value.password]);
    const { checkout } = inputs.value;
    const options = { env: cacheEnv(env, run), cwd: checkout };

    // A checkout that is gone would otherwise fail timber's spawn, in
    // words that name timber and not the checkout.
    const git = await system.run("git", ["-C", checkout, "rev-parse", "--show-toplevel"], {
      env: options.env,
    });
    if (git.code !== 0) {
      return fail(
        `the input checkout is not a git checkout: git rev-parse in ${checkout} exited ${git.code}: ${git.stderr.trim()}`,
      );
    }

    const timber = await install(system, release.value, asset.value, run.root);
    if (!timber.ok) return fail(timber.words);
    await system.makeFolder(join(run.config, "timber"), 0o700);
    await system.writeFile(
      join(run.config, "timber", "config.toml"),
      renderStoreBindings(inputs.value.registry.address),
      0o600,
    );
    await writeDockerConfig(system, run.docker, [
      {
        host: inputs.value.registry.host,
        username: inputs.value.username,
        password: inputs.value.password,
      },
    ]);
    await system.makeFolder(run.state, 0o700);
    await system.makeFolder(run.data, 0o700);

    system.print(`timber ${cacheArgs.join(" ")}`);
    const ran = await system.run(timber.value, cacheArgs, options);
    if (ran.stdout !== "") system.print(ran.stdout.replace(/\n$/, ""));
    if (ran.stderr !== "") system.print(ran.stderr.replace(/\n$/, ""));
    const outcome = readCachePush(ran);
    if (outcome.answer !== undefined) {
      await system.appendFile(output, fileCommand("answer", outcome.answer));
    }
    if (outcome.result !== undefined) {
      await system.appendFile(output, fileCommand("result", outcome.result));
    }
    return outcome.failed === undefined ? 0 : fail(outcome.failed);
  } catch (thrown) {
    return fail(
      `timber-action's push failed: ${thrown instanceof Error ? thrown.message : String(thrown)}`,
    );
  } finally {
    await system.removeFolder(run.root);
  }
}
