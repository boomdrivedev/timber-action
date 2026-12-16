// The action's main step, through the seam: every refusal before the first
// act, then the run's folder, the masks, timber, the checkout, the
// credentials, timber's bindings and the registry's login, then timber's
// one command for a dispatch, or a push's publish and the follow of each
// version it named, their answers as the step's outputs, and the folder
// removed whatever the answer. An environment's apply runs at the
// revision of the version its installation should run, which status and
// verify name, and at the run's commit where they name none (apply-run),
// with the runner's variables.

import { join } from "node:path";
import { renderBindings } from "./bindings.ts";
import { accept, type Checked } from "./checked.ts";
import { checkOut, checkOutRevision, readRepository } from "./checkout.ts";
import { askMasks, readCredentials, writeCredentials } from "./credentials.ts";
import type { Dispatch } from "./dispatch.ts";
import { writeDockerConfig } from "./docker.ts";
import { type Event, readEvent } from "./event.ts";
import { makeRunFolder, type RunFolder } from "./folder.ts";
import { inputVariable, readInputs } from "./inputs.ts";
import { digestOf, install } from "./install.ts";
import { type Asset, assetFor } from "./machine.ts";
import { readRelease, releaseFile } from "./release.ts";
import { readSetupPins, type SetupPins, setupPinsFile } from "./setup-pins.ts";
import type { Ran, System } from "./system.ts";
import {
  followArgs,
  type Kind,
  publishArgs,
  publishedJson,
  readApply,
  readFollow,
  readPublish,
  readRevision,
  readShould,
  readVersionFollow,
  statusArgs,
  timberArgs,
  timberEnv,
  verifyArgs,
  worst,
} from "./timber.ts";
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
  const credentials = readCredentials(env[inputVariable("credentials")] ?? "");
  if (!credentials.ok) return fail(credentials.words);
  const release = readRelease(await system.readText(releaseFile));
  if (!release.ok) return fail(release.words);
  const pins = readSetupPins(await system.readText(setupPinsFile));
  if (!pins.ok) return fail(pins.words);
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

    const timberRun: TimberRun = async (args, how = {}) => {
      system.print(`timber ${args.join(" ")}`);
      const ran = await system.run(timber.value, args, {
        env: timberEnv(env, run),
        cwd: run.checkout,
      });
      if (ran.stdout !== "" && how.read !== true) system.print(ran.stdout.replace(/\n$/, ""));
      if (ran.stderr !== "") system.print(ran.stderr.replace(/\n$/, ""));
      return ran;
    };
    const failures =
      event.value.kind === "dispatch"
        ? await runDispatch(
            system,
            output,
            event.value.dispatch,
            {
              folder: run,
              sha: repository.value.sha,
              pins: pins.value,
              asset: asset.value,
            },
            timberRun,
          )
        : await runPush(system, output, event.value, repository.value.sha, timberRun);
    for (const words of failures) fail(words);
    return failures.length === 0 ? 0 : 1;
  } catch (thrown) {
    return fail(
      `timber-action failed: ${thrown instanceof Error ? thrown.message : String(thrown)}`,
    );
  } finally {
    await system.removeFolder(run.root);
  }
}

/**
 * Runs timber once with the arguments, printing its command line, its
 * standard error and, for any command but a read, its answer. timber runs
 * with the runner's variables, its folders the run's.
 */
type TimberRun = (args: string[], how?: { readonly read?: boolean }) => Promise<Ran>;

/** Where an environment's apply runs: the run's folder and commit, the setups' pins and the runner's machine. */
interface ApplyAt {
  readonly folder: RunFolder;
  readonly sha: string;
  readonly pins: SetupPins;
  readonly asset: Asset;
}

/**
 * Runs a dispatch's one command and sets its outputs; answers the step's
 * failures. An environment's apply runs in the checkout at the revision
 * that the reads name, or at the run's commit where they name none.
 */
async function runDispatch(
  system: System,
  output: string,
  dispatch: Dispatch,
  at: ApplyAt,
  timberRun: TimberRun,
): Promise<string[]> {
  if (dispatch.target.kind === "environment") {
    const environment = dispatch.target.environment;
    const revision = await readVersionRevision(dispatch, environment, timberRun);
    if (revision.ok) {
      const checkedOut = await checkOutRevision(
        system,
        at.folder.checkout,
        revision.value.revision,
      );
      if (!checkedOut.ok) return [checkedOut.words];
      system.print(
        `timber-action applies ${environment} at ${revision.value.version} of ${revision.value.component}, its revision ${revision.value.revision}`,
      );
    } else {
      system.print(
        `timber-action applies ${environment} at the run's commit ${at.sha}: ${revision.words}`,
      );
    }
  }
  const ran = await timberRun(timberArgs(dispatch));
  const target = dispatch.target;
  const outcome =
    target.kind === "environment"
      ? readApply(ran)
      : readFollow(ran, target.channel, dispatch.component);
  if (outcome.answer !== undefined) {
    await system.appendFile(output, fileCommand("answer", outcome.answer));
  }
  await system.appendFile(output, fileCommand("result", outcome.result));
  return outcome.failed === undefined ? [] : [outcome.failed];
}

/**
 * Runs a push's publish of the head once, then the follow of each version
 * it named, in its answer's order, whatever an earlier follow answered,
 * and sets the outputs where the publish answered; answers the step's
 * failures (publish-run).
 */
async function runPush(
  system: System,
  output: string,
  push: Extract<Event, { kind: "push" }>,
  head: string,
  timberRun: TimberRun,
): Promise<string[]> {
  const publish = readPublish(await timberRun(publishArgs(head, push.branch, push.drive)));
  const kinds: Kind[] = [publish.kind];
  const failures = publish.failed === undefined ? [] : [publish.failed];
  for (const release of publish.releases) {
    const follow = readVersionFollow(
      await timberRun(followArgs(release, push.branch, push.drive)),
      release,
    );
    kinds.push(follow.kind);
    if (follow.failed !== undefined) failures.push(follow.failed);
  }
  if (publish.result !== undefined) {
    await system.appendFile(output, fileCommand("answer", worst(kinds)));
    await system.appendFile(output, fileCommand("result", publish.result));
    await system.appendFile(output, fileCommand("published", publishedJson(publish.releases)));
  }
  return failures;
}

/** The version that the environment's installation should run, its component and its revision. */
interface VersionRevision {
  readonly component: string;
  readonly version: string;
  readonly revision: string;
}

/**
 * Reads, by status and then verify, the revision of the version that the
 * environment's installation should run; or why the reads name none.
 * Neither read moves a channel or signs, and neither fails the step.
 */
async function readVersionRevision(
  dispatch: Dispatch,
  environment: string,
  timberRun: TimberRun,
): Promise<Checked<VersionRevision>> {
  const should = readShould(
    await timberRun(statusArgs(dispatch), { read: true }),
    environment,
    dispatch.component,
  );
  if (!should.ok) return should;
  const { component, version } = should.value;
  const revision = readRevision(await timberRun(verifyArgs(version, component), { read: true }));
  if (!revision.ok) return revision;
  return accept({ component, version, revision: revision.value });
}
