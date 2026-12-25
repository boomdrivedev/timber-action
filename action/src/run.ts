// The action's main step, through the seam, for each event of the one
// timber workflow (every-merge-and-each-deploy-runs-one-timber-workflow):
// the inputs and the event first, and a target of nothing, a push that
// deleted its ref or a deleted tag, prints its words and ends there with
// no act. Otherwise every other refusal before the first act, then the
// masks and the sign-in to the cloud for the run's drive, whose answer
// names the run's one registry (cloud-sign-in), the run's folder, a line
// for each credential with no value, which names no credential for the
// run, timber, the checkout at the run's commit, the credentials with
// values, timber's bindings and the run's logins, to its one registry
// where that is not the cloud's own, and to GitHub's registry with the
// job's own token where the one registry is on another host
// (github-registry-login), and then the target's run: a dispatch's one
// command; a push's publish of its branch and the follow of each version
// it named on that branch; or a deleted branch's one close. Their answers
// are the step's outputs, and the folder is removed whatever the answer. An
// environment's dispatch runs in this order: timber status, where the
// installation of the environment, and of the dispatched channel where the
// dispatch names one, is found and its setup's names checked, each name
// the action does not know refused; timber verify, where status names the
// version the installation should run; the checkout of the revision verify
// names (apply-run); each setup the installation names installed, proto
// from its pinned release and then the checkout's .prototools pins
// (installation-setup); and timber's apply, of the dispatched channel
// where the dispatch names one, with the setup's variables, or the
// runner's where the installation names no setup or status names no one
// installation. The apply runs at the run's commit where the reads name no
// revision.

import { join } from "node:path";
import { renderBindings } from "./bindings.ts";
import { accept, type Checked, refuse } from "./checked.ts";
import { checkOut, checkOutRevision, readRepository } from "./checkout.ts";
import { askMasks, noValueWords, readCredentials, writeCredentials } from "./credentials.ts";
import type { Dispatch } from "./dispatch.ts";
import { writeDockerConfig } from "./docker.ts";
import { type Event, readEvent } from "./event.ts";
import { makeRunFolder, type RunFolder } from "./folder.ts";
import {
  namesGithubRegistry,
  readsGithubRegistryToo,
  registryLogins,
  secondRegistryWords,
  tokenReadsWords,
} from "./github-registry.ts";
import { inputVariable, readInputs } from "./inputs.ts";
import { digestOf, install } from "./install.ts";
import { type Asset, assetFor } from "./machine.ts";
import { readRelease, releaseFile } from "./release.ts";
import { checkSetups, installPins, installProto, type Setup, setupVariables } from "./setup.ts";
import { readSetupPins, type SetupPins, setupPinsFile } from "./setup-pins.ts";
import { signIn } from "./sign-in.ts";
import type { Ran, System } from "./system.ts";
import {
  closeArgs,
  followArgs,
  type Installation,
  type Kind,
  publishArgs,
  publishedJson,
  readCommand,
  readFollow,
  readInstallation,
  readPublish,
  readRevision,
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
  // A target of nothing asks nothing of timber: no other read, and no act.
  if (event.value.kind === "nothing") {
    system.print(event.value.words);
    return 0;
  }
  const target = event.value;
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

  // The sign-in names the run's one registry, before anything is
  // downloaded, written or run.
  askMasks(system, credentials.value.credentials, [
    inputs.value.password,
    inputs.value.token,
    inputs.value.githubToken,
  ]);
  const drive = target.kind === "dispatch" ? target.dispatch.drive : target.drive;
  const signedIn = await signIn(system, env, drive);
  if (!signedIn.ok) return fail(signedIn.words);
  const { registry } = signedIn.value;
  system.print(
    `timber-action takes the registry ${registry.address}, which the sign-in of the drive ${drive} names`,
  );
  if (readsGithubRegistryToo(registry)) system.print(secondRegistryWords());

  const folder = await makeRunFolder(system);
  if (!folder.ok) return fail(folder.words);
  const run = folder.value;
  try {
    for (const each of credentials.value.noValue) system.print(noValueWords(each));
    const timber = await install(system, release.value, asset.value, run.root);
    if (!timber.ok) return fail(timber.words);
    const checkout = await checkOut(system, repository.value, inputs.value.token, run.checkout);
    if (!checkout.ok) return fail(checkout.words);
    const files = await writeCredentials(system, credentials.value.credentials, run.credentials);
    await system.makeFolder(join(run.config, "timber"), 0o700);
    await system.writeFile(
      join(run.config, "timber", "config.toml"),
      renderBindings({
        registry: registry.address,
        signer: inputs.value.signer,
        credentials: files,
      }),
      0o600,
    );
    await writeDockerConfig(
      system,
      run.docker,
      registryLogins(signedIn.value, inputs.value, env.GITHUB_ACTOR ?? ""),
    );
    await system.makeFolder(run.state, 0o700);
    await system.makeFolder(run.data, 0o700);

    const timberRun: TimberRun = async (args, how = {}) => {
      system.print(`timber ${args.join(" ")}`);
      const ran = await system.run(timber.value, args, {
        env: timberEnv(how.env ?? env, run, drive),
        cwd: run.checkout,
      });
      if (ran.stdout !== "" && how.read !== true) system.print(ran.stdout.replace(/\n$/, ""));
      if (ran.stderr !== "") system.print(ran.stderr.replace(/\n$/, ""));
      return ran;
    };
    const failures =
      target.kind === "dispatch"
        ? await runDispatch(
            system,
            output,
            target.dispatch,
            {
              folder: run,
              sha: repository.value.sha,
              pins: pins.value,
              asset: asset.value,
            },
            timberRun,
          )
        : target.kind === "push"
          ? await runPush(system, output, target, repository.value.sha, timberRun)
          : await runClose(system, output, target, timberRun);
    for (const words of failures) {
      // timber's words stay first, and the outputs stay timber's own.
      fail(
        readsGithubRegistryToo(registry) && namesGithubRegistry(words)
          ? `${words}\n${tokenReadsWords(repository.value.repository)}`
          : words,
      );
    }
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
 * for the run's drive, with the setup's variables where they are given, else the runner's, its
 * folders the run's over either.
 */
type TimberRun = (
  args: string[],
  how?: { readonly read?: boolean; readonly env?: Readonly<Record<string, string>> },
) => Promise<Ran>;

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
 * that the reads name, or at the run's commit where they name none, with
 * the variables of the setup its installation names.
 */
async function runDispatch(
  system: System,
  output: string,
  dispatch: Dispatch,
  at: ApplyAt,
  timberRun: TimberRun,
): Promise<string[]> {
  let variables: Readonly<Record<string, string>> | undefined;
  if (dispatch.target.kind === "environment") {
    const { channel } = dispatch.target;
    // The environment as the log names it, with the dispatched channel where one is named.
    const environment =
      channel === undefined
        ? dispatch.target.environment
        : `${dispatch.target.environment} for ${channel}`;
    const found = readInstallation(
      await timberRun(statusArgs(dispatch), { read: true }),
      dispatch.target.environment,
      dispatch.component,
      channel,
    );
    let setups: readonly Setup[] = [];
    if (found.ok) {
      const { setup, wanted } = found.value;
      if (!setup.ok) return [setup.words];
      const checked = checkSetups(wanted, setup.value);
      if (!checked.ok) return [checked.words];
      setups = checked.value;
    }
    const revision = await readVersionRevision(found, timberRun);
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
    if (!found.ok) {
      system.print(`timber-action installs no setup for ${environment}: ${found.words}`);
    } else if (setups.length === 0) {
      system.print(
        `timber-action installs no setup: timber status says ${found.value.wanted} names no setup`,
      );
    } else {
      system.print(
        `timber-action installs the setup ${setups.join(", ")} for ${found.value.wanted}`,
      );
      const installed = await installSetups(system, setups, at);
      if (!installed.ok) return [installed.words];
      variables = installed.value;
    }
  }
  const ran = await timberRun(timberArgs(dispatch), { env: variables });
  const target = dispatch.target;
  const outcome =
    target.kind === "environment"
      ? readCommand("apply", ran)
      : readFollow(ran, target.channel, dispatch.component);
  if (outcome.answer !== undefined) {
    await system.appendFile(output, fileCommand("answer", outcome.answer));
  }
  await system.appendFile(output, fileCommand("result", outcome.result));
  return outcome.failed === undefined ? [] : [outcome.failed];
}

/**
 * Installs each setup in its order into the run's folder, proto and then
 * the checkout's pins, and answers the variables timber's apply runs with.
 */
async function installSetups(
  system: System,
  setups: readonly Setup[],
  at: ApplyAt,
): Promise<Checked<Readonly<Record<string, string>>>> {
  const variables = setupVariables(system.environment(), at.folder.root);
  for (const setup of setups) {
    switch (setup) {
      case "proto": {
        const proto = await installProto(system, at.pins, at.asset, at.folder.root);
        if (!proto.ok) return proto;
        const pinned = await installPins(system, proto.value, at.folder.checkout, variables);
        if (!pinned.ok) return refuse(pinned.words);
        break;
      }
    }
  }
  return accept(variables);
}

/**
 * Runs a push's publish of the head on the pushed branch once, then the
 * follow of each version it named on the same branch, in its answer's
 * order, whatever an earlier follow answered, and sets the outputs where
 * the publish answered; answers the step's failures (publish-run).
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

/**
 * Runs a deleted branch's close once, in the checkout at the run's commit,
 * and sets its outputs where close printed an answer; answers the step's
 * failure on any answer but ok or any exit but 0 (close-run).
 */
async function runClose(
  system: System,
  output: string,
  close: Extract<Event, { kind: "close" }>,
  timberRun: TimberRun,
): Promise<string[]> {
  const outcome = readCommand("close", await timberRun(closeArgs(close.branch, close.drive)));
  if (outcome.answer !== undefined) {
    await system.appendFile(output, fileCommand("answer", outcome.answer));
    await system.appendFile(output, fileCommand("result", outcome.result));
  }
  return outcome.failed === undefined ? [] : [outcome.failed];
}

/** The version that the environment's installation should run, its component and its revision. */
interface VersionRevision {
  readonly component: string;
  readonly version: string;
  readonly revision: string;
}

/**
 * Reads, by verify, the revision of the version that status's
 * installation should run; or why the reads name none. Neither read moves
 * a channel or signs, and neither fails the step.
 */
async function readVersionRevision(
  found: Checked<Installation>,
  timberRun: TimberRun,
): Promise<Checked<VersionRevision>> {
  if (!found.ok) return refuse(found.words);
  const should = found.value.should;
  if (!should.ok) return refuse(should.words);
  const { component, version } = should.value;
  const revision = readRevision(await timberRun(verifyArgs(version, component), { read: true }));
  if (!revision.ok) return revision;
  return accept({ component, version, revision: revision.value });
}
