// The action's main step, through the seam: every refusal before the first
// act, then the run's folder, the masks, timber, the checkout, the
// credentials, timber's bindings and the registry's login, then timber's
// one command, its answer as the step's outputs, and the folder removed
// whatever the answer.

import { join } from "node:path";
import { renderBindings } from "./bindings.ts";
import { checkOut, readRepository } from "./checkout.ts";
import { askMasks, readCredentials, writeCredentials } from "./credentials.ts";
import { writeDockerConfig } from "./docker.ts";
import { readEvent } from "./event.ts";
import { makeRunFolder } from "./folder.ts";
import { inputVariable, readInputs } from "./inputs.ts";
import { digestOf, install } from "./install.ts";
import { assetFor } from "./machine.ts";
import { readRelease, releaseFile } from "./release.ts";
import type { System } from "./system.ts";
import { readApply, readFollow, timberArgs, timberEnv } from "./timber.ts";
import { error, fileCommand } from "./workflow.ts";

/** Runs the main step, and answers its exit code: 0 where timber answered ok, else 1. */
export async function run(system: System): Promise<number> {
  const fail = (words: string) => {
    system.print(error(words));
    return 1;
  };
  const env = system.environment();

  // Every refusal comes before the first download, file or process. The
  // inputs come first, so the event takes the checked input drive.
  const inputs = readInputs(env);
  if (!inputs.ok) return fail(inputs.words);
  const eventPath = env.GITHUB_EVENT_PATH ?? "";
  const event = readEvent(
    env.GITHUB_EVENT_NAME,
    eventPath === "" ? undefined : await system.readText(eventPath),
    inputs.value.drive,
  );
  if (!event.ok) return fail(event.words);
  if (event.value.kind !== "dispatch") {
    return fail("timber-action does not yet publish a push");
  }
  const dispatch = event.value.dispatch;
  const credentials = readCredentials(env[inputVariable("credentials")] ?? "");
  if (!credentials.ok) return fail(credentials.words);
  const release = readRelease(await system.readText(releaseFile));
  if (!release.ok) return fail(release.words);
  const asset = assetFor(env.RUNNER_OS, env.RUNNER_ARCH);
  if (!asset.ok) return fail(asset.words);
  const digest = digestOf(release.value, asset.value);
  if (!digest.ok) return fail(digest.words);
  const repository = readRepository(env);
  if (!repository.ok) return fail(repository.words);
  const output = env.GITHUB_OUTPUT ?? "";
  if (output === "")
    return fail("the runner gives no GITHUB_OUTPUT, the file a step's outputs go in");

  const folder = await makeRunFolder(system);
  if (!folder.ok) return fail(folder.words);
  const run = folder.value;
  try {
    askMasks(system, credentials.value, [inputs.value.password, inputs.value.token]);
    const timber = await install(system, release.value, asset.value, run.root);
    if (!timber.ok) return fail(timber.words);
    const checkout = await checkOut(system, repository.value, inputs.value.token, run.checkout);
    if (!checkout.ok) return fail(checkout.words);
    const files = await writeCredentials(system, credentials.value, run.credentials);
    await system.makeFolder(join(run.config, "timber"), 0o700);
    await system.writeFile(
      join(run.config, "timber", "config.toml"),
      renderBindings({
        registry: inputs.value.registry.address,
        signer: inputs.value.signer,
        credentials: files,
      }),
      0o600,
    );
    await writeDockerConfig(
      system,
      run.docker,
      inputs.value.registry.host,
      inputs.value.username,
      inputs.value.password,
    );
    await system.makeFolder(run.state, 0o700);
    await system.makeFolder(run.data, 0o700);

    const args = timberArgs(dispatch);
    system.print(`timber ${args.join(" ")}`);
    const ran = await system.run(timber.value, args, {
      env: timberEnv(env, run),
      cwd: run.checkout,
    });
    if (ran.stdout !== "") system.print(ran.stdout.replace(/\n$/, ""));
    if (ran.stderr !== "") system.print(ran.stderr.replace(/\n$/, ""));
    const target = dispatch.target;
    const outcome =
      target.kind === "environment"
        ? readApply(ran)
        : readFollow(ran, target.channel, dispatch.component);
    if (outcome.answer !== undefined) {
      await system.appendFile(output, fileCommand("answer", outcome.answer));
    }
    await system.appendFile(output, fileCommand("result", outcome.result));
    return outcome.failed === undefined ? 0 : fail(outcome.failed);
  } catch (thrown) {
    return fail(
      `timber-action failed: ${thrown instanceof Error ? thrown.message : String(thrown)}`,
    );
  } finally {
    await system.removeFolder(run.root);
  }
}
