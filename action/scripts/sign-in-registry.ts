// The proof of the sign-in on staging (cloud-sign-in):
// `moon run action:sign-in-registry`, run by hand. It pushes the README's
// timber workflow, its action at this checkout's commit and its job's
// TIMBER_CLOUD the cloud's test copy, to a repository registered with a
// staging drive, and passes only where that push's run succeeds and its
// publish names the store that the sign-in names. It is the counterpart
// of timber's own `cli:sign-in-registry`, and reads the same three
// settings, which a host names in its devenv.local.nix:
//
//   TIMBER_TOOLS_SIGN_IN_REPOSITORY  the repository, `<owner>/<name>`
//   TIMBER_TOOLS_SIGN_IN_REGISTRY    the drive's registry as staging's
//                                    sign-in names it, `<name>/<path>`
//   TIMBER_TOOLS_SIGN_IN_TOKEN       the file of a token that may push to
//                                    the repository, write its workflows,
//                                    and read its variables and runs
//
// Its token is a file that a person makes, so no gate task runs it
// (no-gate-check-needs-a-persons-sign-in), and a host that names no
// setting is refused naming each, before anything reaches GitHub. It
// removes the files that it pushed by a commit, whatever the run
// answered; the published version stays where it was published.

import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { accept, type Checked, refuse } from "../src/checked.ts";
import { readRegistry } from "../src/inputs.ts";
import { NodeSystem } from "../src/node-system.ts";
import type { System } from "../src/system.ts";

/** The cloud's test copy, where the proof's job signs in. */
export const staging = "https://timber.codecorral.dev";

const action = "boomdrivedev/timber-action";
const api = "https://api.github.com";
const workflowFile = ".github/workflows/timber.yml";
const policyFile = ".config/timber.toml";
const policy = `# timber-action's proof of a job's sign-in, removed at the proof's end:
# it declares no component, no channel pattern and no installation.
`;

/** How long the proof waits for the push's run, and how often it asks. */
const completes = 15 * 60_000;
const asks = 10_000;

type Variables = Readonly<Record<string, string>>;

export interface Settings {
  readonly repository: string;
  /** `<name>/<path>`, as the sign-in names it. */
  readonly registry: string;
  readonly tokenFile: string;
}

/** The proof's settings, or the words naming each that is missing or of no form. */
export function readSettings(env: Variables): Checked<Settings> {
  const read = (name: string) => (env[name] ?? "").trim();
  const repository = read("TIMBER_TOOLS_SIGN_IN_REPOSITORY");
  const registry = read("TIMBER_TOOLS_SIGN_IN_REGISTRY");
  const tokenFile = read("TIMBER_TOOLS_SIGN_IN_TOKEN");
  const wanting: string[] = [];
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) {
    wanting.push(
      "TIMBER_TOOLS_SIGN_IN_REPOSITORY, `<owner>/<name>`, a repository registered with a staging drive that no channel depends on",
    );
  }
  if (!readRegistry(registry, (why) => why).ok) {
    wanting.push(
      "TIMBER_TOOLS_SIGN_IN_REGISTRY, `<name>/<path>`, the drive's registry as staging's sign-in names it, such as `ghcr.io/acme-inc/shop`",
    );
  }
  if (tokenFile === "") {
    wanting.push(
      "TIMBER_TOOLS_SIGN_IN_TOKEN, the file of a token that may push to the repository, write its workflows, and read its variables and runs",
    );
  }
  if (wanting.length === 0) return accept({ repository, registry, tokenFile });
  return refuse(
    `the proof of the sign-in runs only where the host names each of its settings: in devenv.local.nix, set env.${wanting.join("; set env.")}`,
  );
}

/** The README's timber workflow, its first yaml block, with the action at the commit and the job's cloud staging. */
export function proofWorkflow(readme: string, commit: string): Checked<string> {
  const block = /^```yaml\n([\s\S]*?)^```$/m.exec(readme)?.[1];
  if (block === undefined) return refuse("README.md holds no yaml block, the timber workflow");
  if (/^\s*registry:/m.test(block))
    return refuse("README.md's timber workflow holds a registry line, which the action refuses");
  const uses = /uses: boomdrivedev\/timber-action@\S+/g;
  const steps = /^ {4}steps:\n/gm;
  if (block.match(uses)?.length !== 1 || block.match(steps)?.length !== 1) {
    return refuse(
      "README.md's timber workflow does not hold one job with steps and one step of timber's action",
    );
  }
  return accept(
    block
      .replace(uses, `uses: ${action}@${commit}`)
      .replace(steps, `    env:\n      TIMBER_CLOUD: ${staging}\n    steps:\n`),
  );
}

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The JSON document that starts at the lines' first, or undefined where none does. */
function documentAt(lines: readonly string[]): unknown {
  if (!lines[0]?.startsWith("{")) return undefined;
  // timber's document closes on a line of its own `}`, or is one line.
  const end = lines.findIndex((line, index) => line === "}" || (index === 0 && line.endsWith("}")));
  try {
    return JSON.parse(lines.slice(0, end + 1).join("\n"));
  } catch {
    return undefined;
  }
}

/**
 * Reads the job's log for the publish's answer, which the action prints
 * after its line `timber publish ...`: the version that it published to
 * the registry, or why the log proves none. The words name both
 * registries where the publish went to another.
 */
export function readLog(log: string, registry: string): Checked<string> {
  // Each line of a job's log starts with its moment.
  const lines = log
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z ?/, ""));
  const at = lines.findIndex((line) => line.startsWith("timber publish "));
  if (at < 0) return refuse("the job's log holds no line `timber publish ...`");
  const answer = documentAt(lines.slice(at + 1));
  const value = isObject(answer) && isObject(answer.value) ? answer.value : {};
  const components = Array.isArray(value.components) ? value.components.filter(isObject) : [];
  const versions = components
    .map((each) => each.value)
    .filter(isObject)
    .filter((each) => each.published === "version");
  if (versions.length === 0) {
    return refuse(
      `the publish answered no version: ${answer === undefined ? "its answer is not in the log" : JSON.stringify(answer)}`,
    );
  }
  const named = `registry ${registry}`;
  for (const version of versions) {
    const store = isObject(version.store) ? version.store.profile : undefined;
    if (store !== named) {
      return refuse(
        `the publish of ${String(version.version)} names the store ${JSON.stringify(store)}, and the sign-in's is ${JSON.stringify(named)}`,
      );
    }
  }
  return accept(versions.map((each) => String(each.version)).join(", "));
}

/** A refusal of the proof, in its own words. */
class Refused extends Error {}

function must<T>(checked: Checked<T>): T {
  if (checked.ok) return checked.value;
  throw new Refused(checked.words);
}

/** GitHub and git, with the proof's token alone. */
class GitHub {
  private readonly system: System;
  private readonly settings: Settings;
  private readonly token: string;
  /** The proof's own folder, which holds the clone. */
  private readonly folder: string;
  readonly clone: string;

  constructor(system: System, settings: Settings, token: string, folder: string) {
    this.system = system;
    this.settings = settings;
    this.token = token;
    this.folder = folder;
    this.clone = join(folder, "clone");
  }

  private get headers(): Record<string, string> {
    return {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${this.token}`,
      "user-agent": "timber-action",
      "x-github-api-version": "2022-11-28",
    };
  }

  /** What GitHub answers at the path: its status, and its JSON where it gives one. */
  async read(path: string): Promise<{ status: number; body: Json }> {
    const sent = await this.system.send(`${api}/${path}`, { method: "GET", headers: this.headers });
    if (!sent.ok) throw new Refused(`GitHub was not reached at ${path}: ${sent.words}`);
    let body: unknown;
    try {
      body = JSON.parse(sent.text);
    } catch {
      body = {};
    }
    return { status: sent.status, body: isObject(body) ? body : {} };
  }

  /** What GitHub holds at the path, refused naming the path where it answers no 200. */
  async json(path: string): Promise<Json> {
    const { status, body } = await this.read(path);
    if (status === 200) return body;
    throw new Refused(`GitHub answered ${path} with ${status}: ${String(body.message ?? "")}`);
  }

  /** The text at a path that GitHub redirects to its file of. */
  async text(path: string): Promise<Checked<string>> {
    const fetched = await this.system.download(`${api}/${path}`, this.headers);
    return fetched.ok ? accept(new TextDecoder().decode(fetched.bytes)) : refuse(fetched.answer);
  }

  /** git in the clone, with none of the host's configuration and the token's file as its one credential. */
  async git(...args: string[]): Promise<string> {
    const helper =
      '!f() { test "$1" = get || exit 0; echo username=x-access-token; printf \'password=%s\\n\' "$(cat "$PROOF_TOKEN")"; }; f';
    const ran = await this.system.run("git", args, {
      cwd: args[0] === "clone" ? this.folder : this.clone,
      env: {
        PATH: this.system.environment().PATH ?? "",
        HOME: this.folder,
        GIT_CONFIG_NOSYSTEM: "1",
        GIT_CONFIG_GLOBAL: "/dev/null",
        GIT_TERMINAL_PROMPT: "0",
        GIT_CONFIG_COUNT: "1",
        GIT_CONFIG_KEY_0: "credential.helper",
        GIT_CONFIG_VALUE_0: helper,
        PROOF_TOKEN: this.settings.tokenFile,
        GIT_AUTHOR_NAME: "timber-action's proof",
        GIT_AUTHOR_EMAIL: "proof@timber-action.invalid",
        GIT_COMMITTER_NAME: "timber-action's proof",
        GIT_COMMITTER_EMAIL: "proof@timber-action.invalid",
      },
    });
    if (ran.code !== 0)
      throw new Refused(`git ${args[0]} exited ${ran.code}: ${ran.stderr.trim()}`);
    return ran.stdout.trim();
  }
}

/** Refuses a repository that the proof may not stand on, and a commit of the action that GitHub does not hold. */
async function checkRepository(github: GitHub, repository: string, commit: string): Promise<void> {
  const held = await github.read(`repos/${action}/commits/${commit}`);
  if (held.status !== 200) {
    throw new Refused(
      `GitHub does not hold this checkout's commit ${commit} of ${action}: it answered ${held.status}, so push the branch first`,
    );
  }
  const branch = (await github.json(`repos/${repository}`)).default_branch;
  if (branch !== "main") {
    throw new Refused(
      `the default branch of ${repository} is ${String(branch)}, and the README's workflow runs on a push of main`,
    );
  }
  // The repository's own variable: the organization's names a production drive.
  const drive = await github.read(`repos/${repository}/actions/variables/TIMBER_DRIVE`);
  if (drive.status !== 200) {
    throw new Refused(
      `${repository} sets no variable TIMBER_DRIVE of its own, which names its staging drive: GitHub answered ${drive.status}`,
    );
  }
  for (const file of [policyFile, workflowFile]) {
    const { status } = await github.read(`repos/${repository}/contents/${file}?ref=main`);
    if (status !== 404) {
      throw new Refused(
        `main of ${repository} already holds ${file}, or GitHub does not say: it answered ${status}. The proof adds and removes that file, so remove it where an earlier proof left it`,
      );
    }
  }
}

/** Waits for the run of the timber workflow that the push of the head started, once it is complete. */
async function runOf(
  system: System,
  github: GitHub,
  repository: string,
  head: string,
): Promise<Json> {
  const until = Date.now() + completes;
  let seen = "GitHub started none";
  while (Date.now() < until) {
    const found = await github.json(`repos/${repository}/actions/runs?event=push&head_sha=${head}`);
    const runs = Array.isArray(found.workflow_runs) ? found.workflow_runs.filter(isObject) : [];
    const ours = runs.find((each) => String(each.path).startsWith(workflowFile));
    if (ours?.status === "completed") return ours;
    if (ours !== undefined) seen = `${String(ours.html_url)} is ${String(ours.status)}`;
    await system.wait(asks);
  }
  throw new Refused(`no run of ${head} completed within ${completes / 60_000} minutes: ${seen}`);
}

/** The log of the run's one job, asked again while GitHub does not yet give it. */
async function logOf(
  system: System,
  github: GitHub,
  repository: string,
  run: Json,
): Promise<string> {
  const { jobs } = await github.json(`repos/${repository}/actions/runs/${String(run.id)}/jobs`);
  const job = Array.isArray(jobs) ? jobs.filter(isObject)[0] : undefined;
  if (job === undefined) throw new Refused(`the run ${String(run.html_url)} holds no job`);
  let answer = "";
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (attempt > 0) await system.wait(asks);
    const log = await github.text(`repos/${repository}/actions/jobs/${String(job.id)}/logs`);
    if (log.ok) return log.value;
    answer = log.words;
  }
  throw new Refused(`GitHub gave no log of the run ${String(run.html_url)}: ${answer}`);
}

/** Runs the proof, and answers its exit code. */
async function prove(system: System): Promise<number> {
  const env = system.environment();
  const settings = must(readSettings(env));
  const { repository, registry } = settings;
  const token = ((await system.readText(settings.tokenFile)) ?? "").trim();
  if (token === "") {
    throw new Refused(
      `TIMBER_TOOLS_SIGN_IN_TOKEN names a file that is not there or is empty: ${settings.tokenFile}`,
    );
  }
  const tree = join(import.meta.dirname, "..", "..");
  const at = await system.run("git", ["-C", tree, "rev-parse", "HEAD"], { env });
  if (at.code !== 0) throw new Refused(`git rev-parse exited ${at.code}: ${at.stderr.trim()}`);
  const commit = at.stdout.trim();
  const readme = (await system.readText(join(tree, "README.md"))) ?? "";
  const workflow = must(proofWorkflow(readme, commit));

  const folder = await mkdtemp(join(tmpdir(), "timber-action-proof-"));
  const github = new GitHub(system, settings, token, folder);
  let pushed = false;
  const proof = `proof/${Date.now()}`;
  const files = [workflowFile, policyFile, proof];
  try {
    await checkRepository(github, repository, commit);
    await github.git("clone", "--quiet", `https://github.com/${repository}.git`, github.clone);
    for (const [file, text] of [
      [workflowFile, workflow],
      [policyFile, policy],
      [proof, `${commit}\n`],
    ] as const) {
      await mkdir(dirname(join(github.clone, file)), { recursive: true });
      await writeFile(join(github.clone, file), text);
    }
    await github.git("add", "--", ...files);
    await github.git("commit", "--quiet", "-m", `fix(proof): sign in at ${commit.slice(0, 7)}`);
    const head = await github.git("rev-parse", "HEAD");
    await github.git("push", "--quiet", "origin", "HEAD:refs/heads/main");
    pushed = true;
    system.print(`pushed ${head} to main of ${repository}, with the action at ${commit}`);

    const run = await runOf(system, github, repository, head);
    const address = String(run.html_url);
    system.print(`${address} concluded ${String(run.conclusion)}`);
    const read = readLog(await logOf(system, github, repository, run), registry);
    if (!read.ok) throw new Refused(`${read.words}: ${address}`);
    if (run.conclusion !== "success") {
      throw new Refused(
        `the run concluded ${String(run.conclusion)}, though its publish named registry ${registry}: ${address}`,
      );
    }
    system.print(
      `${address} published ${read.value} to registry ${registry}, with the action at ${commit}`,
    );
  } finally {
    // A failure here is the proof's own: files left on main refuse the next one.
    if (pushed) {
      try {
        await github.git("rm", "--quiet", "--", ...files);
        await github.git("commit", "--quiet", "-m", "chore(proof): remove the proof's files");
        await github.git("push", "--quiet", "origin", "HEAD:refs/heads/main");
      } catch (thrown) {
        process.exitCode = 1;
        console.error(
          `::error::main of ${repository} still holds ${files.join(", ")}: ${(thrown as Error).message}`,
        );
      }
    }
    await system.removeFolder(folder);
  }
  return process.exitCode === 1 ? 1 : 0;
}

if (import.meta.main) {
  try {
    process.exitCode = await prove(new NodeSystem());
  } catch (thrown) {
    if (!(thrown instanceof Refused)) throw thrown;
    console.error(`::error::${thrown.message}`);
    process.exitCode = 1;
  }
}
