// An environment's apply end to end, on the version's own files (apply-run;
// every-live-stage-is-applied-the-same-way): the action's main step over
// the real profile, with real git, in a job that a fake GitHub serves. The
// fake GitHub, on 127.0.0.1, serves a scratch repository over git's HTTP,
// as a private repository that answers the action's token alone, and the
// timber release's asset; it gives the job its identity token, and stands
// in for the cloud at TIMBER_CLOUD, whose answer to the sign-in names the
// registry that the job chooses. timber is a stand-in that answers status and verify as
// timber does, verify for the drive that TIMBER_DRIVE names alone, and
// whose apply makes the check that timber's alchemy adapter makes
// before it runs alchemy (`at_revision = true`, in timber's
// crates/timber/src/profiles/target/adapter/mod.rs): the checkout's
// head is the revision the version names, and no tracked file holds a
// change; otherwise it refuses naming both revisions. Where the job says
// that its version is on ghcr.io, verify and apply are refused by the store
// there, unless the run's Docker configuration logs in to ghcr.io with the
// job's own token, and to registry.timber.dev not at all
// (github-registry-login).

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, normalize } from "node:path";
import { after, before, test } from "node:test";
import { authorization } from "./checkout.ts";
import { assetUrl, sha256 } from "./install.ts";
import { NodeSystem } from "./node-system.ts";
import { releaseFile } from "./release.ts";
import { run } from "./run.ts";
import type { Fetched } from "./system.ts";

const repository = "acme/control-plane";
const token = "ghs_token";
const jobToken = "ghs_job";
const tag = "v0.19.0";
const asset = "timber-x86_64-linux.tar.gz";
const program = "alchemy.run.ts";
const landed = "// control-plane's program as 1.2.0 landed\n";
const later = "// control-plane's program as main's head holds it\n";

let scratch = "";
let served = "";
let github: Server;
let origin = "";
const assets = new Map<string, Uint8Array>();
/** The revision that the version 1.2.0 names, behind main's head. */
let version = "";
/** Main's head, the commit the dispatch ran on. */
let head = "";

/** git with no configuration but the one given, in a folder. */
function git(folder: string, ...args: string[]): string {
  return execFileSync("git", ["-C", folder, ...args], {
    encoding: "utf8",
    env: {
      PATH: process.env.PATH ?? "/usr/bin:/bin",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_AUTHOR_NAME: "acme",
      GIT_AUTHOR_EMAIL: "acme@example.com",
      GIT_COMMITTER_NAME: "acme",
      GIT_COMMITTER_EMAIL: "acme@example.com",
    },
  }).trim();
}

/** The registry of the drive's account, as the cloud names it. */
interface AccountRegistry {
  readonly name: string;
  readonly path: string;
  readonly hosted: boolean;
}
const onGithub: AccountRegistry = { name: "ghcr.io/acme", path: "shop", hosted: false };
/** The registry that the running job's sign-in names. The tests run one at a time. */
let accountRegistry = onGithub;

/** What GitHub and the cloud answer the job's sign-in, by path, each to its bearer alone. */
const signIn: Readonly<Record<string, { bearer: string; answer: object }>> = {
  "/token": { bearer: "Bearer id-bearer", answer: { count: 1, value: "id-token" } },
  "/ci/v2/sync-token": {
    bearer: "Bearer id-token",
    answer: {
      token: "sync-token",
      store: "timber_d1",
      expires_at: "2026-12-22T10:00:00Z",
      get registry() {
        return accountRegistry;
      },
    },
  },
};

/** Answers a request as GitHub would: the job's sign-in, the release's asset, or the repository's files to the action's token alone. */
async function answer(url: string, header: string | undefined): Promise<Fetched> {
  const path = new URL(url, origin).pathname;
  const bytes = assets.get(path);
  if (bytes !== undefined) return { ok: true, bytes };
  const signed = signIn[path];
  if (signed !== undefined) {
    if (header !== signed.bearer) return { ok: false, answer: "401" };
    return { ok: true, bytes: new TextEncoder().encode(JSON.stringify(signed.answer)) };
  }
  if (!path.startsWith(`/${repository}/`)) return { ok: false, answer: "404" };
  if (`AUTHORIZATION: ${header}` !== authorization(token)) return { ok: false, answer: "401" };
  const file = normalize(join(served, path.slice(`/${repository}/`.length)));
  if (!file.startsWith(`${served}/`)) return { ok: false, answer: "404" };
  try {
    return { ok: true, bytes: await readFile(file) };
  } catch {
    return { ok: false, answer: "404" };
  }
}

before(async () => {
  scratch = await realpath(await mkdtemp(join(tmpdir(), "timber-action-github-")));
  github = createServer((request, response) => {
    void answer(request.url ?? "/", request.headers.authorization).then((found) => {
      if (found.ok) {
        response.writeHead(200, { "content-type": "application/octet-stream" });
        response.end(found.bytes);
      } else {
        response.writeHead(Number(found.answer));
        response.end();
      }
    });
  });
  await new Promise<void>((resolve) => github.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${(github.address() as AddressInfo).port}`;

  // The scratch repository: 1.2.0 landed, tagged, and a later landing on main.
  const work = join(scratch, "work");
  await mkdir(work);
  git(work, "init", "--quiet", "--initial-branch", "main");
  await writeFile(join(work, program), landed);
  git(work, "add", program);
  git(work, "commit", "--quiet", "--message", "feat: control-plane 1.2.0");
  git(work, "tag", "control-plane-v1.2.0");
  version = git(work, "rev-parse", "HEAD");
  await writeFile(join(work, program), later);
  git(work, "commit", "--quiet", "--all", "--message", "feat: a later landing");
  head = git(work, "rev-parse", "HEAD");
  served = join(scratch, "served");
  git(scratch, "clone", "--quiet", "--bare", work, served);
  git(served, "update-server-info");
});

after(async () => {
  await new Promise<void>((resolve) => github.close(() => resolve()));
  await rm(scratch, { recursive: true, force: true });
});

/** How a job differs from one whose account is on ghcr.io. */
interface Account {
  /** The registry that the job's sign-in names. */
  readonly registry?: AccountRegistry;
  /** Whether timber reads 1.2.0 from ghcr.io with the job's own token alone. */
  readonly reads?: boolean;
}

/** The stand-in timber: status and verify answer as given, and apply checks the checkout as the alchemy adapter does. */
function standIn(verify: object, reads: boolean): string {
  const status = {
    answer: "ok",
    value: {
      installations: {
        answer: "ok",
        value: {
          installations: [
            {
              installation: "production",
              component: "control-plane",
              channel: "stable",
              applied_by: "github-actions",
              should: { answer: "ok", value: { state: "at", version: "1.2.0", index: "sha256:1" } },
            },
          ],
        },
      },
    },
  };
  return `#!${process.execPath}
const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const [command] = process.argv.slice(2);
const say = (answer, code) => {
  process.stdout.write(JSON.stringify(answer, null, 2) + "\\n");
  process.exitCode = code;
};
const git = (...args) => execFileSync("git", ["-C", process.cwd(), ...args], { encoding: "utf8" }).trim();
const refused = (said) => say({ answer: "refused", refused: { source: { seam: "target", profile: "alchemy" }, what: "version 1.2.0", why: "said", said } }, 1);
const readsOldStore = () => {
  const { auths } = JSON.parse(readFileSync(join(process.env.DOCKER_CONFIG, "config.json"), "utf8"));
  const login = Buffer.from(auths["ghcr.io"]?.auth ?? "", "base64").toString("utf8");
  return login === ${JSON.stringify(`hubot:${jobToken}`)} && auths["registry.timber.dev"] === undefined;
};
if (${reads} && (command === "verify" || command === "apply") && !readsOldStore())
  say({ answer: "refused", refused: { source: { seam: "store", profile: "OCI registry ghcr.io/acme/shop/${repository}" }, why: "said", said: "denied" } }, 1);
else if (command === "status") say(${JSON.stringify(status)}, 0);
else if (command === "verify" && process.env.TIMBER_DRIVE !== "d1") say({ answer: "absent", absent: { what: "version 1.2.0" } }, 4);
else if (command === "verify") { const verify = ${JSON.stringify(verify)}; say(verify, verify.answer === "ok" ? 0 : 1); }
else if (command === "apply") {
  const head = git("rev-parse", "HEAD");
  if (head !== ${JSON.stringify(version)}) refused("the checkout " + process.cwd() + " is at " + head + ", and version 1.2.0 is of ${version}: the alchemy adapter applies a version only in a checkout at its revision");
  else if (git("status", "--porcelain", "--untracked-files=no") !== "") refused("the checkout holds a change to a tracked file");
  else say({ answer: "ok", value: { head, program: readFileSync(${JSON.stringify(program)}, "utf8") } }, 0);
} else say({ answer: "unreadable", unreadable: { what: command } }, 3);
`;
}

/** A job dispatched to apply production of control-plane on main's head, whose timber is the stand-in. */
class Job extends NodeSystem {
  readonly log: string[] = [];
  readonly folder: string;
  private release = "";

  constructor(name: string) {
    super();
    this.folder = join(scratch, name);
  }

  async start(verify: object, account: Account = {}): Promise<void> {
    accountRegistry = account.registry ?? onGithub;
    await mkdir(join(this.folder, "temp"), { recursive: true });
    await mkdir(join(this.folder, "home"));
    await mkdir(join(this.folder, "archive"));
    await writeFile(
      join(this.folder, "archive", "timber"),
      standIn(verify, account.reads ?? false),
      { mode: 0o755 },
    );
    execFileSync("tar", [
      "-czf",
      join(this.folder, asset),
      "-C",
      join(this.folder, "archive"),
      "timber",
    ]);
    const bytes = await readFile(join(this.folder, asset));
    assets.set(new URL(assetUrl(tag, asset)).pathname, bytes);
    this.release = JSON.stringify({ timber: tag, assets: { [asset]: sha256(bytes) } });
    const inputs = { drive: "d1", component: "control-plane", environment: "production" };
    await writeFile(join(this.folder, "event.json"), JSON.stringify({ inputs }));
  }

  override environment(): Readonly<Record<string, string>> {
    return {
      PATH: process.env.PATH ?? "/usr/bin:/bin",
      HOME: join(this.folder, "home"),
      GITHUB_ACTIONS: "true",
      GITHUB_EVENT_NAME: "workflow_dispatch",
      GITHUB_EVENT_PATH: join(this.folder, "event.json"),
      GITHUB_OUTPUT: join(this.folder, "output"),
      GITHUB_STATE: join(this.folder, "state"),
      GITHUB_SERVER_URL: origin,
      GITHUB_REPOSITORY: repository,
      GITHUB_ACTOR: "hubot",
      GITHUB_SHA: head,
      RUNNER_TEMP: join(this.folder, "temp"),
      RUNNER_OS: "Linux",
      RUNNER_ARCH: "X64",
      ACTIONS_ID_TOKEN_REQUEST_URL: `${origin}/token`,
      ACTIONS_ID_TOKEN_REQUEST_TOKEN: "id-bearer",
      TIMBER_CLOUD: origin,
      INPUT_SIGNER: "main",
      "INPUT_REGISTRY-USERNAME": "octocat",
      "INPUT_REGISTRY-PASSWORD": "ghs_password",
      INPUT_TOKEN: token,
      "INPUT_GITHUB-TOKEN": jobToken,
      INPUT_CREDENTIALS: "",
    };
  }

  override async readText(path: string): Promise<string | undefined> {
    return path === releaseFile ? this.release : super.readText(path);
  }

  /** github.com is the fake GitHub. */
  override download(url: string, headers?: Readonly<Record<string, string>>): Promise<Fetched> {
    return super.download(url.replace(/^https:\/\/github\.com\//, `${origin}/`), headers);
  }

  override print(line: string): void {
    this.log.push(line);
  }

  /** The step's outputs, as the runner reads $GITHUB_OUTPUT. */
  async outputs(): Promise<Record<string, string>> {
    const lines = (await readFile(join(this.folder, "output"), "utf8")).split("\n");
    const found: Record<string, string> = {};
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index] ?? "";
      const heredoc = /^([^=<]+)<<(.+)$/.exec(line);
      if (heredoc !== null) {
        const end = lines.indexOf(heredoc[2] ?? "", index + 1);
        found[heredoc[1] ?? ""] = lines.slice(index + 1, end).join("\n");
        index = end;
      } else if (line.includes("=")) {
        found[line.slice(0, line.indexOf("="))] = line.slice(line.indexOf("=") + 1);
      }
    }
    return found;
  }
}

test("a dispatch of a version behind main's head applies on that version's files, and the adapter takes it", async () => {
  const job = new Job("behind");
  await job.start({
    answer: "ok",
    value: {
      component: "control-plane",
      version: "1.2.0",
      tag: "control-plane-v1.2.0",
      revision: version,
      index: "sha256:1",
    },
  });
  assert.notEqual(version, head);
  assert.equal(await run(job), 0, job.log.join("\n"));
  const outputs = await job.outputs();
  assert.equal(outputs.answer, "ok");
  assert.deepEqual(JSON.parse(outputs.result ?? ""), {
    answer: "ok",
    value: { head: version, program: landed },
  });
  assert.ok(
    job.log.includes(
      `timber-action applies production at 1.2.0 of control-plane, its revision ${version}`,
    ),
    job.log.join("\n"),
  );
});

test("an apply on main's head, where the reads name no revision, is refused by the adapter naming both revisions", async () => {
  const job = new Job("head");
  await job.start({
    answer: "refused",
    refused: { what: "version 1.2.0 of control-plane", why: "said", said: "no index" },
  });
  assert.equal(await run(job), 1);
  const outputs = await job.outputs();
  assert.equal(outputs.answer, "refused");
  const said = JSON.parse(outputs.result ?? "").refused.said as string;
  assert.match(said, new RegExp(`is at ${head}, and version 1\\.2\\.0 is of ${version}`));
});

test("GitHub's registry: an apply of an older version reads it from ghcr.io, for an account on the cloud's own registry", async () => {
  const job = new Job("older");
  await job.start(
    {
      answer: "ok",
      value: {
        component: "control-plane",
        version: "1.2.0",
        tag: "control-plane-v1.2.0",
        revision: version,
        index: "sha256:1",
      },
    },
    {
      registry: { name: "registry.timber.dev/acme", path: "shop", hosted: true },
      reads: true,
    },
  );
  assert.equal(await run(job), 0, job.log.join("\n"));
  const outputs = await job.outputs();
  assert.equal(outputs.answer, "ok");
  assert.deepEqual(JSON.parse(outputs.result ?? ""), {
    answer: "ok",
    value: { head: version, program: landed },
  });
  assert.ok(
    job.log.includes(
      `timber-action applies production at 1.2.0 of control-plane, its revision ${version}`,
    ),
    job.log.join("\n"),
  );
});
