import assert from "node:assert/strict";
import { test } from "node:test";
import { assetUrl, sha256 } from "./install.ts";
import { releaseFile } from "./release.ts";
import { run } from "./run.ts";
import { protoUrl } from "./setup.ts";
import { setupPinsFile } from "./setup-pins.ts";
import type { Ran } from "./system.ts";
import { FakeSystem } from "./system.fake.ts";

const asset = "timber-x86_64-linux.tar.gz";
const bytes = new TextEncoder().encode("timber 0.18.0");
const root = "/runner/temp/timber-action-1";
const timber = `${root}/bin/timber`;
const sha = "c1".repeat(20);
const printed = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const protoAsset = "proto_cli-x86_64-unknown-linux-gnu.tar.xz";
const protoBytes = new TextEncoder().encode("proto 0.63.1 for x86_64");
const pins = {
  proto: {
    version: "0.63.1",
    assets: {
      [protoAsset]: sha256(protoBytes),
      "proto_cli-aarch64-unknown-linux-gnu.tar.xz": "b".repeat(64),
      "proto_cli-aarch64-apple-darwin.tar.xz": "d".repeat(64),
    },
  },
};

const tokenUrl = "https://token.actions.example/x?audience=https%3A%2F%2Fapp.timber.dev";
const tradeUrl = "https://app.timber.dev/ci/v2/sync-token";

/** Has the cloud answer the runner's one sign-in with this registry of the drive's account. */
function signsInTo(fake: FakeSystem, registry: unknown): void {
  const answer = {
    token: "sync-token",
    store: "timber_d1",
    expires_at: "2026-12-22T10:00:00Z",
    registry,
  };
  fake.answers.set(tokenUrl, [
    { ok: true, status: 200, text: JSON.stringify({ value: "id-token" }) },
  ]);
  fake.answers.set(tradeUrl, [{ ok: true, status: 200, text: JSON.stringify(answer) }]);
}

/** A runner whose step is the action, dispatched with these inputs, and whose timber answers so. */
function runner(
  inputs: Record<string, string>,
  answers: (args: readonly string[]) => Ran,
): FakeSystem {
  const fake = new FakeSystem({
    PATH: "/usr/bin:/bin",
    GITHUB_ACTIONS: "true",
    GITHUB_EVENT_NAME: "workflow_dispatch",
    GITHUB_EVENT_PATH: "/runner/event.json",
    GITHUB_OUTPUT: "/runner/output",
    GITHUB_STATE: "/runner/state",
    GITHUB_SERVER_URL: "https://github.com",
    GITHUB_REPOSITORY: "acme/web",
    GITHUB_ACTOR: "hubot",
    GITHUB_SHA: sha,
    RUNNER_TEMP: "/runner/temp",
    RUNNER_OS: "Linux",
    RUNNER_ARCH: "X64",
    ACTIONS_ID_TOKEN_REQUEST_URL: "https://token.actions.example/x",
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: "id-bearer",
    INPUT_SIGNER: "main",
    "INPUT_REGISTRY-USERNAME": "octocat",
    "INPUT_REGISTRY-PASSWORD": "ghs_password",
    INPUT_TOKEN: "ghs_token",
    "INPUT_GITHUB-TOKEN": "ghs_job",
    INPUT_CREDENTIALS: "onepassword=ops_ab\n",
  });
  fake.placeFolder("/runner");
  fake.placeFolder("/runner/temp");
  fake.place("/runner/event.json", JSON.stringify({ inputs }));
  fake.place(
    releaseFile,
    JSON.stringify({ timber: "v0.18.0", assets: { [asset]: sha256(bytes) } }),
  );
  fake.place(setupPinsFile, JSON.stringify(pins));
  signsInTo(fake, { name: "ghcr.io/acme-inc", path: "shop", hosted: false });
  fake.served.set(assetUrl("v0.18.0", asset), bytes);
  fake.served.set(protoUrl("0.63.1", protoAsset), protoBytes);
  fake.programs.set("tar", (args, _options, system) => {
    if (args[0] === "-xJf") {
      system.place(`${args[3]}/proto`, "#!proto", 0o755);
      system.place(`${args[3]}/proto-shim`, "#!proto-shim", 0o755);
    } else {
      system.place(`${args[3]}/timber`, "#!timber", 0o755);
    }
    return { code: 0, stdout: "", stderr: "" };
  });
  fake.programs.set("git", (args, _options, system) => {
    if (args[0] === "clone") {
      const folder = args[args.length - 1] ?? "";
      system.placeFolder(folder);
      system.placeFolder(`${folder}/.git`);
      system.place(`${folder}/.git/config`, "");
    }
    return { code: 0, stdout: "", stderr: "" };
  });
  fake.programs.set(timber, (args) => answers(args));
  return fake;
}

/** The step's outputs, as the runner reads $GITHUB_OUTPUT. */
function outputs(fake: FakeSystem): Record<string, string> {
  const text = fake.text("/runner/output") ?? "";
  const found: Record<string, string> = {};
  const lines = text.split("\n");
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

const timberRuns = (fake: FakeSystem) => fake.actsOf("run").filter((ran) => ran.program === timber);

test("a refusal comes before any download, file or process", async () => {
  const fake = runner({ drive: "d1", environment: "production" }, () => assert.fail("timber ran"));
  fake.setEnv("GITHUB_EVENT_NAME", "pull_request");
  assert.equal(await run(fake), 1);
  assert.deepEqual(fake.acts, []);
  assert.equal(fake.printed.length, 1);
  assert.match(fake.printed[0] ?? "", /^::error::.*pull_request/);
});

test("setups' pins that name no aarch64 asset of proto are refused before any download, file or process", async () => {
  const fake = runner({ drive: "d1", component: "web", after: "prod" }, () =>
    assert.fail("timber ran"),
  );
  fake.place(
    setupPinsFile,
    JSON.stringify({
      proto: { ...pins.proto, assets: { [protoAsset]: pins.proto.assets[protoAsset] } },
    }),
  );
  assert.equal(await run(fake), 1);
  assert.deepEqual(fake.acts, []);
  assert.equal(fake.printed.length, 1);
  assert.match(
    fake.printed[0] ?? "",
    /^::error::action\/setups\.json.*proto_cli-aarch64-unknown-linux-gnu\.tar\.xz/,
  );
});

test("an apply answered ok sets the outputs, and the step succeeds", async () => {
  const answer = printed({
    answer: "ok",
    value: { report: { answer: "ok", value: "sha256:3b1f" } },
    drive: "d1",
  });
  const fake = runner({ drive: "d1", component: "web", environment: "production" }, () => ({
    code: 0,
    stdout: answer,
    stderr: "",
  }));
  assert.equal(await run(fake), 0);
  const [status, ran, ...others] = timberRuns(fake);
  assert.deepEqual(others, []);
  assert.deepEqual(status?.args, ["status", "--component", "web", "--drive", "d1", "--json"]);
  assert.deepEqual(ran?.args, [
    "apply",
    "production",
    "--component",
    "web",
    "--drive",
    "d1",
    "--json",
  ]);
  assert.equal(ran?.cwd, `${root}/checkout`);
  assert.equal(ran?.env.XDG_CONFIG_HOME, `${root}/config`);
  assert.equal(ran?.env.DOCKER_CONFIG, `${root}/docker`);
  assert.equal(ran?.env.INPUT_TOKEN, undefined);
  assert.deepEqual(outputs(fake), { answer: "ok", result: answer.trim() });
  // The masks come before anything else the run prints.
  assert.deepEqual(fake.printed.slice(0, 4), [
    "::add-mask::ops_ab",
    "::add-mask::ghs_password",
    "::add-mask::ghs_token",
    "::add-mask::ghs_job",
  ]);
  assert.equal(fake.printed.filter((line) => line.startsWith("::error::")).length, 0);
  assert.deepEqual(
    fake.actsOf("write").map((write) => [write.path, write.mode]),
    [
      [`${root}/${asset}`, 0o600],
      [`${root}/credentials/onepassword`, 0o600],
      [`${root}/config/timber/config.toml`, 0o600],
      [`${root}/docker/config.json`, 0o600],
    ],
  );
  assert.equal(fake.modeOf(root), undefined);
});

test("an apply answered absent fails the step, and the run's folder is removed", async () => {
  const answer = printed({
    answer: "absent",
    absent: {
      source: { seam: "store", profile: "drive d1" },
      what: "the channel stable of web holds no version",
    },
    drive: "d1",
  });
  const fake = runner({ drive: "d1", environment: "production" }, () => ({
    code: 4,
    stdout: answer,
    stderr: "",
  }));
  assert.equal(await run(fake), 1);
  assert.equal(outputs(fake).answer, "absent");
  assert.match(fake.printed.at(-1) ?? "", /^::error::timber apply answered absent/);
  assert.equal(fake.modeOf(root), undefined);
  assert.deepEqual(
    [...fake.files.keys()].filter((path) => path.startsWith(root)),
    [],
  );
  assert.deepEqual(fake.actsOf("remove"), [{ kind: "remove", path: root }]);
});

test("an after dispatch runs a follow of its component, and no status, verify or apply", async () => {
  const answer = printed({
    answer: "ok",
    value: {
      channels: [
        {
          answer: "ok",
          value: { after: "promoted", promoted: "moved" },
          channel: { component: "web", name: "prod" },
        },
      ],
    },
    drive: "d1",
  });
  const fake = runner({ drive: "d1", component: "web", environment: "", after: "prod" }, () => ({
    code: 0,
    stdout: answer,
    stderr: "",
  }));
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [["follow", "--component", "web", "--drive", "d1", "--json"]],
  );
  assert.deepEqual(outputs(fake), { answer: "ok", result: answer.trim() });
});

test("a dispatched channel that follow does not name fails the step, naming each", async () => {
  const answer = printed({
    answer: "ok",
    value: {
      channels: [
        {
          answer: "ok",
          value: { after: "promoted", promoted: "moved" },
          channel: { component: "web", name: "beta" },
        },
      ],
    },
    drive: "d1",
  });
  const fake = runner({ drive: "d1", component: "web", after: "prod" }, () => ({
    code: 0,
    stdout: answer,
    stderr: "",
  }));
  assert.equal(await run(fake), 1);
  const failure = fake.printed.at(-1) ?? "";
  assert.match(failure, /^::error::.*web\/prod.*web\/beta/);
  assert.equal(fake.modeOf(root), undefined);
});

// status's and verify's answers in the form timber 0.18.0 prints them.
const r2 = "2f".repeat(20);
const ok = (stdout: string): Ran => ({ code: 0, stdout, stderr: "" });
const applied = printed({
  answer: "ok",
  value: { report: { answer: "ok", value: "sha256:3b1f" } },
  drive: "d1",
});
const shouldRun = (version: string) => ({
  answer: "ok",
  value: { state: "at", version, index: "sha256:9a" },
});
/** An installation of status's answer: staging of control-plane on stable, unless named otherwise. */
const installed = (
  should: unknown,
  how: {
    readonly installation?: string;
    readonly component?: string;
    readonly channel?: string;
    readonly setup?: unknown;
  } = {},
) => ({
  installation: how.installation ?? "staging",
  component: how.component ?? "control-plane",
  channel: how.channel ?? "stable",
  waits: false,
  approvers: [],
  should,
  ...(how.setup === undefined ? {} : { setup: how.setup }),
});
const statusSays = (installations: readonly unknown[]) =>
  printed({
    answer: "ok",
    value: {
      branch: "main",
      asked_at: 1,
      installations: {
        answer: "ok",
        value: { converged: 0, behind: 1, waiting: 0, unreadable: 0, installations },
      },
    },
    drive: "d1",
    store: "timber_d1",
  });
const verifiedAt = (revision: string) =>
  printed({
    answer: "ok",
    value: {
      component: "control-plane",
      version: "1.2.0",
      tag: "control-plane-v1.2.0",
      revision,
      index: "sha256:9a",
    },
  });

/** timber's answers to a dispatch of staging: status's, verify's and the apply's, ok. */
function staging(status: Ran, verify: Ran = ok(verifiedAt(r2))) {
  return (args: readonly string[]): Ran =>
    args[0] === "status" ? status : args[0] === "verify" ? verify : ok(applied);
}

/** Each revision git checked out in the checkout, in order. */
const checkedOut = (fake: FakeSystem) =>
  fake
    .actsOf("run")
    .filter((ran) => ran.program === "git" && ran.args[2] === "checkout")
    .map((ran) => ran.args.at(-1));

test("an environment's apply runs at the revision of the version that status and verify name", async () => {
  const status = statusSays([installed(shouldRun("1.2.0"))]);
  const fake = runner(
    { drive: "d1", component: "control-plane", environment: "staging" },
    staging(ok(status)),
  );
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [
      ["status", "--component", "control-plane", "--drive", "d1", "--json"],
      ["verify", "1.2.0", "--component", "control-plane", "--json"],
      ["apply", "staging", "--component", "control-plane", "--drive", "d1", "--json"],
    ],
  );
  assert.deepEqual(checkedOut(fake), [sha, r2]);
  const runs = fake.actsOf("run");
  const verifyAt = runs.findIndex((ran) => ran.program === timber && ran.args[0] === "verify");
  const r2At = runs.findIndex((ran) => ran.program === "git" && ran.args.at(-1) === r2);
  const applyAt = runs.findIndex((ran) => ran.program === timber && ran.args[0] === "apply");
  assert.ok(verifyAt < r2At && r2At < applyAt);
  assert.deepEqual(runs[r2At]?.args, [
    "-C",
    `${root}/checkout`,
    "checkout",
    "--quiet",
    "--detach",
    r2,
  ]);
  assert.deepEqual(outputs(fake), { answer: "ok", result: applied.trim() });
  // The reads print their command lines, and not their answers.
  assert.ok(fake.printed.includes("timber status --component control-plane --drive d1 --json"));
  assert.ok(!fake.printed.some((line) => line.includes('"installations"')));
  assert.ok(!fake.printed.some((line) => line.includes('"tag"')));
  assert.ok(fake.printed.some((line) => line.includes("1.2.0") && line.includes(r2)));
});

test("a dispatch that names no component verifies the component status names, and applies with none", async () => {
  const fake = runner(
    { drive: "d1", environment: "staging" },
    staging(ok(statusSays([installed(shouldRun("1.2.0"))]))),
  );
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [
      ["status", "--drive", "d1", "--json"],
      ["verify", "1.2.0", "--component", "control-plane", "--json"],
      ["apply", "staging", "--drive", "d1", "--json"],
    ],
  );
  assert.deepEqual(checkedOut(fake), [sha, r2]);
});

test("an installation that should run nothing applies at the run's commit, saying why", async () => {
  const fake = runner(
    { drive: "d1", environment: "staging" },
    staging(ok(statusSays([installed({ answer: "ok", value: { state: "empty" } })]))),
  );
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args[0]),
    ["status", "apply"],
  );
  assert.deepEqual(checkedOut(fake), [sha]);
  assert.ok(
    fake.printed.some(
      (line) => line.includes(sha) && line.includes("staging should run no version"),
    ),
  );
  assert.deepEqual(outputs(fake), { answer: "ok", result: applied.trim() });
});

test("a status that printed no answer applies at the run's commit, naming its exit and its words", async () => {
  const fake = runner(
    { drive: "d1", environment: "staging" },
    staging({ code: 3, stdout: "", stderr: "store unreadable\n" }),
  );
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args[0]),
    ["status", "apply"],
  );
  assert.ok(
    fake.printed.some((line) => line.includes("exited 3") && line.includes("store unreadable")),
  );
  assert.deepEqual(outputs(fake), { answer: "ok", result: applied.trim() });
});

test("a verify answered refused applies at the run's commit, carrying its words", async () => {
  const refusal = printed({
    answer: "refused",
    refused: { source: { seam: "store", profile: "drive d1" }, why: "no claim of 1.2.0 counts" },
  });
  const fake = runner(
    { drive: "d1", environment: "staging" },
    staging(ok(statusSays([installed(shouldRun("1.2.0"))])), {
      code: 1,
      stdout: refusal,
      stderr: "",
    }),
  );
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args[0]),
    ["status", "verify", "apply"],
  );
  assert.deepEqual(checkedOut(fake), [sha]);
  assert.ok(fake.printed.some((line) => line.includes("no claim of 1.2.0 counts")));
  assert.deepEqual(outputs(fake), { answer: "ok", result: applied.trim() });
});

test("a revision git cannot check out fails the step, with no apply and no output", async () => {
  const r9 = "9f".repeat(20);
  const fake = runner(
    { drive: "d1", environment: "staging" },
    staging(ok(statusSays([installed(shouldRun("1.2.0"))])), ok(verifiedAt(r9))),
  );
  const git = fake.programs.get("git");
  fake.programs.set("git", (args, options, system) =>
    args.at(-1) === r9
      ? { code: 128, stdout: "", stderr: `fatal: reference is not a tree: ${r9}\n` }
      : (git?.(args, options, system) ?? ok("")),
  );
  assert.equal(await run(fake), 1);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args[0]),
    ["status", "verify"],
  );
  assert.deepEqual(outputs(fake), {});
  assert.match(fake.printed.at(-1) ?? "", new RegExp(`^::error::.*${r9}.*exited 128`));
  assert.equal(fake.modeOf(root), undefined);
});

// The installation's setup: proto from the pins, and the version's own
// .prototools pins at the revision verify names.
const proto = `${root}/proto/bin/proto`;
const protoPath = `${root}/proto/shims:${root}/proto/bin:`;

/**
 * A runner dispatched to apply staging, whose status names the setup as
 * given, whose checkout at r2 holds the files given, and whose proto
 * answers `proto install` so.
 */
function withSetup(
  setup: unknown,
  atR2: Record<string, string> = { ".prototools": 'bun = "1.3.0"\n' },
  protoInstall: Ran = ok(""),
): FakeSystem {
  return settingUp(
    runner(
      { drive: "d1", environment: "staging" },
      staging(ok(statusSays([installed(shouldRun("1.2.0"), { setup })]))),
    ),
    atR2,
    protoInstall,
  );
}

/** The runner, whose checkout at r2 holds the files given, and whose proto answers `proto install` so. */
function settingUp(
  fake: FakeSystem,
  atR2: Record<string, string> = { ".prototools": 'bun = "1.3.0"\n' },
  protoInstall: Ran = ok(""),
): FakeSystem {
  fake.setEnv("GITHUB_PATH", "/runner/path");
  const git = fake.programs.get("git");
  fake.programs.set("git", (args, options, system) => {
    const ran = git?.(args, options, system) ?? ok("");
    if (args[2] === "checkout" && args.at(-1) === r2) {
      for (const [file, text] of Object.entries(atR2)) system.place(`${args[1]}/${file}`, text);
    }
    return ran;
  });
  fake.programs.set(proto, () => protoInstall);
  return fake;
}

/** Each run of the dispatch's order, by what it is: timber's commands, git's checkouts, proto's tar and proto. */
const order = (fake: FakeSystem) =>
  fake.actsOf("run").flatMap((ran) => {
    if (ran.program === timber) return [`timber ${ran.args[0]}`];
    if (ran.program === "git" && ran.args[2] === "checkout")
      return [`git checkout ${ran.args.at(-1)}`];
    if (ran.program === "tar" && ran.args[0] === "-xJf") return ["tar"];
    if (ran.program === proto) return [`proto ${ran.args.join(" ")}`];
    return [];
  });
const programsRun = (fake: FakeSystem) => fake.actsOf("run").map((ran) => ran.program);
const applyOf = (fake: FakeSystem) => timberRuns(fake).find((ran) => ran.args[0] === "apply");
const setupDownloads = (fake: FakeSystem) =>
  fake.actsOf("download").filter((each) => each.url !== assetUrl("v0.18.0", asset));

test("an installation that names proto installs it and the version's pins, and applies with proto's folders first on PATH", async () => {
  const fake = withSetup("proto");
  fake.setEnv("XDG_CONFIG_HOME", "/home/runner/.config");
  assert.equal(await run(fake), 0);
  assert.deepEqual(order(fake), [
    `git checkout ${sha}`,
    "timber status",
    "timber verify",
    `git checkout ${r2}`,
    "tar",
    "proto install",
    "timber apply",
  ]);
  const install = fake.actsOf("run").find((ran) => ran.program === proto);
  assert.equal(install?.cwd, `${root}/checkout`);
  assert.equal(install?.env.PROTO_HOME, `${root}/proto`);
  const apply = applyOf(fake);
  assert.equal(apply?.env.PROTO_HOME, `${root}/proto`);
  assert.equal(apply?.env.PATH, `${protoPath}/usr/bin:/bin`);
  assert.equal(apply?.env.XDG_CONFIG_HOME, `${root}/config`);
  assert.deepEqual(
    setupDownloads(fake).map((each) => each.url),
    [protoUrl("0.63.1", protoAsset)],
  );
  assert.ok(fake.printed.includes("timber-action installs the setup proto for staging"));
  assert.deepEqual(outputs(fake), { answer: "ok", result: applied.trim() });
});

test("on a macOS runner on ARM64, an installation that names proto installs timber's and proto's darwin assets", async () => {
  const darwin = "timber-aarch64-darwin.tar.gz";
  const darwinBytes = new TextEncoder().encode("timber 0.18.0 for aarch64 macOS");
  const protoDarwin = "proto_cli-aarch64-apple-darwin.tar.xz";
  const protoDarwinBytes = new TextEncoder().encode("proto 0.63.1 for aarch64 macOS");
  const fake = withSetup("proto");
  fake.setEnv("RUNNER_OS", "macOS");
  fake.setEnv("RUNNER_ARCH", "ARM64");
  fake.place(
    releaseFile,
    JSON.stringify({
      timber: "v0.18.0",
      assets: { [asset]: sha256(bytes), [darwin]: sha256(darwinBytes) },
    }),
  );
  fake.place(
    setupPinsFile,
    JSON.stringify({
      proto: {
        ...pins.proto,
        assets: { ...pins.proto.assets, [protoDarwin]: sha256(protoDarwinBytes) },
      },
    }),
  );
  fake.served.set(assetUrl("v0.18.0", darwin), darwinBytes);
  fake.served.set(protoUrl("0.63.1", protoDarwin), protoDarwinBytes);
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    fake.actsOf("download").map((each) => each.url),
    [assetUrl("v0.18.0", darwin), protoUrl("0.63.1", protoDarwin)],
  );
  assert.deepEqual(order(fake), [
    `git checkout ${sha}`,
    "timber status",
    "timber verify",
    `git checkout ${r2}`,
    "tar",
    "proto install",
    "timber apply",
  ]);
  assert.deepEqual(outputs(fake), { answer: "ok", result: applied.trim() });
});

test('a setup of ["proto"] installs proto as "proto" does', async () => {
  const fake = withSetup(["proto"]);
  assert.equal(await run(fake), 0);
  assert.deepEqual(order(fake), [
    `git checkout ${sha}`,
    "timber status",
    "timber verify",
    `git checkout ${r2}`,
    "tar",
    "proto install",
    "timber apply",
  ]);
  assert.ok(applyOf(fake)?.env.PATH?.startsWith(protoPath));
});

test("an installation that names no setup installs none, says so, and applies with the runner's PATH", async () => {
  const fake = withSetup(undefined);
  assert.equal(await run(fake), 0);
  assert.deepEqual(setupDownloads(fake), []);
  assert.ok(!programsRun(fake).includes(proto));
  assert.ok(
    fake.printed.some((line) => line.includes("staging") && line.includes("names no setup")),
  );
  assert.equal(applyOf(fake)?.env.PATH, "/usr/bin:/bin");
  assert.equal(applyOf(fake)?.env.PROTO_HOME, undefined);
});

test("a status that printed no answer installs no setup, and applies with the runner's PATH", async () => {
  const fake = runner(
    { drive: "d1", environment: "staging" },
    staging({ code: 3, stdout: "", stderr: "store unreadable\n" }),
  );
  assert.equal(await run(fake), 0);
  assert.deepEqual(setupDownloads(fake), []);
  assert.ok(!programsRun(fake).includes(proto));
  assert.equal(applyOf(fake)?.env.PATH, "/usr/bin:/bin");
  assert.ok(fake.printed.some((line) => line.startsWith("timber-action installs no setup")));
  assert.deepEqual(outputs(fake), { answer: "ok", result: applied.trim() });
});

test('a setup of ["proto", "devenv"] fails the step naming devenv and proto, with no verify, download, apply or output', async () => {
  const fake = withSetup(["proto", "devenv"]);
  assert.equal(await run(fake), 1);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args[0]),
    ["status"],
  );
  assert.deepEqual(setupDownloads(fake), []);
  assert.deepEqual(outputs(fake), {});
  assert.match(fake.printed.at(-1) ?? "", /^::error::.*"devenv".*it knows proto$/);
  assert.equal(fake.modeOf(root), undefined);
});

test('a setup of {"proto": true} fails the step naming the setup of staging, with no apply', async () => {
  const fake = withSetup({ proto: true });
  assert.equal(await run(fake), 1);
  assert.ok(!timberRuns(fake).some((ran) => ran.args[0] === "apply"));
  assert.deepEqual(outputs(fake), {});
  assert.match(fake.printed.at(-1) ?? "", /^::error::timber status's setup of staging /);
});

test("a proto asset whose digest differs fails the step naming it and both digests, with no tar, apply or output", async () => {
  const fake = withSetup("proto");
  const other = new TextEncoder().encode("another asset");
  fake.served.set(protoUrl("0.63.1", protoAsset), other);
  assert.equal(await run(fake), 1);
  assert.ok(!order(fake).includes("tar"));
  assert.ok(!timberRuns(fake).some((ran) => ran.args[0] === "apply"));
  assert.deepEqual(outputs(fake), {});
  const said = fake.printed.at(-1) ?? "";
  assert.ok(said.startsWith(`::error::${protoAsset}`));
  assert.ok(said.includes(sha256(other)) && said.includes(sha256(protoBytes)));
});

test("a proto install that exits 1 fails the step naming it, 1 and its standard error, with no apply or output", async () => {
  const fake = withSetup("proto", undefined, {
    code: 1,
    stdout: "",
    stderr: "Failed to download bun 1.3.0\n",
  });
  assert.equal(await run(fake), 1);
  assert.ok(!timberRuns(fake).some((ran) => ran.args[0] === "apply"));
  assert.deepEqual(outputs(fake), {});
  assert.equal(
    fake.printed.at(-1),
    "::error::proto install exited 1: Failed to download bun 1.3.0",
  );
});

test("a checkout with no .prototools runs no proto install, and applies with proto's folders first on PATH", async () => {
  const fake = withSetup("proto", {});
  assert.equal(await run(fake), 0);
  assert.ok(!programsRun(fake).includes(proto));
  assert.ok(applyOf(fake)?.env.PATH?.startsWith(protoPath));
});

test("a checkout that holds devenv.nix and .prototools runs no nix or devenv, and applies with proto's folders", async () => {
  const fake = withSetup("proto", { "devenv.nix": "{ }\n", ".prototools": 'bun = "1.3.0"\n' });
  assert.equal(await run(fake), 0);
  assert.ok(!programsRun(fake).some((program) => /(^|\/)(nix|devenv)$/.test(program)));
  assert.deepEqual(
    setupDownloads(fake).map((each) => each.url),
    [protoUrl("0.63.1", protoAsset)],
  );
  assert.ok(applyOf(fake)?.env.PATH?.startsWith(protoPath));
});

test("a runner whose PATH holds a proto still downloads the pinned proto, and runs only its own", async () => {
  const fake = withSetup("proto");
  fake.setEnv("PATH", "/opt/proto/bin:/usr/bin:/bin");
  fake.programs.set("proto", () => assert.fail("the runner's proto ran"));
  fake.programs.set("/opt/proto/bin/proto", () => assert.fail("the runner's proto ran"));
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    setupDownloads(fake).map((each) => each.url),
    [protoUrl("0.63.1", protoAsset)],
  );
  assert.deepEqual(
    programsRun(fake).filter((program) => program.endsWith("proto")),
    [proto],
  );
});

test("an after dispatch installs no setup, and follows with the runner's PATH", async () => {
  const fake = runner({ drive: "d1", component: "web", after: "prod" }, () =>
    ok(
      printed({
        answer: "ok",
        value: {
          channels: [
            {
              answer: "ok",
              value: { after: "held", reports: [] },
              channel: { component: "web", name: "prod" },
            },
          ],
        },
        drive: "d1",
      }),
    ),
  );
  assert.equal(await run(fake), 0);
  assert.deepEqual(setupDownloads(fake), []);
  assert.ok(!programsRun(fake).some((program) => program.endsWith("proto")));
  assert.equal(timberRuns(fake)[0]?.env.PATH, "/usr/bin:/bin");
});

test("a run that installed proto removes its folder, puts nothing on PATH, and gives no setup program an input", async () => {
  const fake = withSetup("proto");
  assert.equal(await run(fake), 0);
  assert.equal(fake.modeOf(root), undefined);
  assert.deepEqual(
    [...fake.files.keys()].filter((path) => path.startsWith(root)),
    [],
  );
  assert.deepEqual(
    fake.actsOf("append").filter((each) => each.path === "/runner/path"),
    [],
  );
  assert.equal(fake.environment().PATH, "/usr/bin:/bin");
  const setupRuns = fake
    .actsOf("run")
    .filter((ran) => (ran.program === "tar" && ran.args[0] === "-xJf") || ran.program === proto);
  assert.equal(setupRuns.length, 2);
  for (const each of setupRuns) {
    assert.deepEqual(
      Object.keys(each.env).filter((name) => name.startsWith("INPUT_")),
      [],
    );
  }
});

const zeros = "0".repeat(40);

/** A runner whose step is the action on a push of the ref, deleted or not, and whose timber answers so. */
function pusher(
  answers: (args: readonly string[]) => Ran,
  ref = "refs/heads/main",
  deleted = false,
): FakeSystem {
  const fake = runner({}, answers);
  fake.setEnv("GITHUB_EVENT_NAME", "push");
  fake.setEnv("INPUT_DRIVE", "d1");
  fake.place("/runner/event.json", JSON.stringify({ ref, deleted, after: deleted ? zeros : sha }));
  return fake;
}

// A publish's and a follow's answers in the form timber 0.18.0 prints them.
const policy = { answer: "ok", value: { revision: sha, installations: [], channels: [] } };
const version = (component: string, number: string) => ({
  answer: "ok",
  value: { published: "version", component, version: number, tag: `v${number}` },
  component,
});
const unchanged = (component: string) => ({
  answer: "ok",
  value: { published: "unchanged", component, last: "v0.1.0" },
  component,
});
const refusedComponent = (component: string) => ({
  answer: "refused",
  refused: {
    source: { seam: "build", profile: "moon" },
    why: `the verdict of ${component} did not pass`,
  },
  component,
});
const published = (components: unknown[]) =>
  printed({ answer: "ok", value: { policy, components }, drive: "d1" });
const followed = (component: string, answers: Record<string, string>) =>
  printed({
    answer: "ok",
    value: {
      channels: Object.entries(answers).map(([name, answer]) =>
        answer === "ok"
          ? {
              answer,
              value: { after: "promoted", promoted: "moved" },
              channel: { component, name },
            }
          : {
              answer,
              [answer]: {
                source: { seam: "policy", profile: "policy.toml" },
                why: `${name} may not move`,
              },
              channel: { component, name },
            },
      ),
    },
    drive: "d1",
  });
const publishOf = (branch: string) => [
  "publish",
  sha,
  "--branch",
  branch,
  "--drive",
  "d1",
  "--json",
];
const followOf = (component: string, number: string, branch = "main") => [
  "follow",
  number,
  "--component",
  component,
  "--branch",
  branch,
  "--drive",
  "d1",
  "--json",
];

test("a push publishes its head and follows the version, sets the outputs, and removes the run's folder", async () => {
  const publish = published([version("web", "0.2.0")]);
  const fake = pusher((args) =>
    args[0] === "publish"
      ? { code: 0, stdout: publish, stderr: "" }
      : { code: 0, stdout: followed("web", { beta: "ok" }), stderr: "" },
  );
  assert.equal(await run(fake), 0);
  const runs = timberRuns(fake);
  assert.deepEqual(
    runs.map((ran) => ran.args),
    [publishOf("main"), followOf("web", "0.2.0")],
  );
  for (const ran of runs) {
    assert.equal(ran.cwd, `${root}/checkout`);
    assert.equal(ran.env.INPUT_TOKEN, undefined);
  }
  assert.deepEqual(outputs(fake), {
    answer: "ok",
    result: publish.trim(),
    published: '{"web":{"version":"0.2.0","tag":"v0.2.0"}}',
  });
  assert.equal(fake.printed.filter((line) => line.startsWith("::error::")).length, 0);
  assert.deepEqual(fake.actsOf("remove"), [{ kind: "remove", path: root }]);
  assert.equal(fake.modeOf(root), undefined);
});

test("a publish that names no version follows nothing, and succeeds with published {}", async () => {
  const publish = published([unchanged("web")]);
  const fake = pusher(() => ({ code: 0, stdout: publish, stderr: "" }), "refs/heads/trunk");
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [publishOf("trunk")],
  );
  assert.deepEqual(outputs(fake), { answer: "ok", result: publish.trim(), published: "{}" });
});

test("a publish refused before any component follows nothing, and fails", async () => {
  const publish = printed({
    answer: "refused",
    refused: { source: { seam: "landing", profile: "sluice" }, why: "it has not landed on main" },
    drive: "d1",
  });
  const fake = pusher(() => ({ code: 1, stdout: publish, stderr: "" }));
  assert.equal(await run(fake), 1);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [publishOf("main")],
  );
  assert.deepEqual(outputs(fake), { answer: "refused", result: publish.trim(), published: "{}" });
  assert.match(fake.printed.at(-1) ?? "", /^::error::timber publish answered refused by landing/);
  assert.equal(fake.modeOf(root), undefined);
});

test("a publish that printed no answer follows nothing, sets no output, and fails naming its exit", async () => {
  const fake = pusher(() => ({ code: 101, stdout: "", stderr: "panicked\n" }));
  assert.equal(await run(fake), 1);
  assert.equal(timberRuns(fake).length, 1);
  assert.deepEqual(outputs(fake), {});
  assert.match(
    fake.printed.at(-1) ?? "",
    /^::error::timber publish printed no answer: it exited 101: panicked/,
  );
});

test("a publish of two components, one refused, follows the other and fails with answer refused", async () => {
  const publish = published([version("web", "0.2.0"), refusedComponent("api")]);
  const fake = pusher((args) =>
    args[0] === "publish"
      ? { code: 1, stdout: publish, stderr: "" }
      : { code: 0, stdout: followed("web", { beta: "ok" }), stderr: "" },
  );
  assert.equal(await run(fake), 1);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [publishOf("main"), followOf("web", "0.2.0")],
  );
  const set = outputs(fake);
  assert.equal(set.answer, "refused");
  assert.equal(set.published, '{"web":{"version":"0.2.0","tag":"v0.2.0"}}');
  const errors = fake.printed.filter((line) => line.startsWith("::error::"));
  assert.equal(errors.length, 1);
  assert.match(errors[0] ?? "", /api: refused by build/);
});

test("a follow that exits 1 fails the step, published still set, and each later follow still runs", async () => {
  const publish = published([version("web", "0.2.0"), version("api", "1.1.0")]);
  const fake = pusher((args) =>
    args[0] === "publish"
      ? { code: 0, stdout: publish, stderr: "" }
      : args[3] === "web"
        ? { code: 1, stdout: followed("web", { prod: "ok", beta: "refused" }), stderr: "" }
        : { code: 3, stdout: "", stderr: "store unreadable\n" },
  );
  assert.equal(await run(fake), 1);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [publishOf("main"), followOf("web", "0.2.0"), followOf("api", "1.1.0")],
  );
  const set = outputs(fake);
  assert.equal(set.answer, "unreadable");
  assert.equal(
    set.published,
    '{"web":{"version":"0.2.0","tag":"v0.2.0"},"api":{"version":"1.1.0","tag":"v1.1.0"}}',
  );
  const errors = fake.printed.filter((line) => line.startsWith("::error::"));
  assert.equal(errors.length, 2);
  assert.match(
    errors[0] ?? "",
    /^::error::timber follow 0\.2\.0 of web exited 1: web\/beta: refused/,
  );
  assert.match(
    errors[1] ?? "",
    /^::error::timber follow 1\.1\.0 of api printed no answer: it exited 3/,
  );
});

const bolt = "bolt/flume-reads-its-store";

test("a push of a bolt's branch publishes and follows on that branch", async () => {
  const publish = published([version("site", "0.31.0-bolt.flume-reads-its-store.2")]);
  const fake = pusher(
    (args) =>
      args[0] === "publish"
        ? { code: 0, stdout: publish, stderr: "" }
        : { code: 0, stdout: followed("site", { [`alpha/${bolt}`]: "ok" }), stderr: "" },
    `refs/heads/${bolt}`,
  );
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [publishOf(bolt), followOf("site", "0.31.0-bolt.flume-reads-its-store.2", bolt)],
  );
  assert.equal(outputs(fake).answer, "ok");
});

test("a push of a tag is refused before any download, file or process", async () => {
  const fake = pusher(() => assert.fail("timber ran"), "refs/tags/v1.0.0");
  assert.equal(await run(fake), 1);
  assert.deepEqual(fake.acts, []);
  assert.equal(fake.printed.length, 1);
  assert.match(fake.printed[0] ?? "", /^::error::.*refs\/tags\/v1\.0\.0/);
});

test("a push that deleted its branch does nothing, says so, and succeeds", async () => {
  const fake = pusher(() => assert.fail("timber ran"), `refs/heads/${bolt}`, true);
  assert.equal(await run(fake), 0);
  assert.deepEqual(fake.acts, []);
  assert.equal(fake.printed.length, 1);
  assert.ok(fake.printed[0]?.includes(`refs/heads/${bolt}`));
  assert.ok(!fake.printed[0]?.startsWith("::error::"));
  assert.deepEqual(outputs(fake), {});
});

test("a push with a credential of no value writes and binds the others, says so, and publishes", async () => {
  let bindings: string | undefined;
  const fake = pusher(() => {
    bindings = fake.text(`${root}/config/timber/config.toml`);
    return { code: 0, stdout: published([unchanged("web")]), stderr: "" };
  });
  fake.setEnv("INPUT_CREDENTIALS", "cloudflare=\nonepassword=ops_ab\n");
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [publishOf("main")],
  );
  assert.deepEqual(
    fake
      .actsOf("write")
      .map((write) => write.path)
      .filter((path) => path.startsWith(`${root}/credentials/`)),
    [`${root}/credentials/onepassword`],
  );
  assert.ok(
    bindings?.includes(`[credentials]\n"onepassword" = "${root}/credentials/onepassword"\n`),
  );
  assert.ok(!bindings?.includes("cloudflare"));
  assert.ok(fake.printed.some((line) => line.includes("cloudflare") && line.includes("line 1")));
  assert.equal(fake.printed.filter((line) => line.startsWith("::error::")).length, 0);
});

/** A runner whose step is the action on the deletion of the ref, of the kind, and whose timber answers so. */
function deleter(
  answers: (args: readonly string[]) => Ran,
  ref = bolt,
  refType = "branch",
  drive = "d1",
): FakeSystem {
  const fake = runner({}, answers);
  fake.setEnv("GITHUB_EVENT_NAME", "delete");
  fake.setEnv("INPUT_DRIVE", drive);
  fake.place("/runner/event.json", JSON.stringify({ ref, ref_type: refType, pusher_type: "user" }));
  return fake;
}

const closeOf = (branch: string) => ["close", "--branch", branch, "--drive", "d1", "--json"];

test("a deleted branch runs one close at the run's commit, sets its outputs, and removes the run's folder", async () => {
  const closed = printed({ answer: "ok", value: { branch: bolt, closed: [] }, drive: "d1" });
  const fake = deleter(() => ok(closed));
  assert.equal(await run(fake), 0);
  const runs = timberRuns(fake);
  assert.deepEqual(
    runs.map((ran) => ran.args),
    [closeOf(bolt)],
  );
  assert.equal(runs[0]?.cwd, `${root}/checkout`);
  assert.deepEqual(checkedOut(fake), [sha]);
  assert.deepEqual(outputs(fake), { answer: "ok", result: closed.trim() });
  assert.equal(fake.printed.filter((line) => line.startsWith("::error::")).length, 0);
  assert.deepEqual(fake.actsOf("remove"), [{ kind: "remove", path: root }]);
  assert.equal(fake.modeOf(root), undefined);
});

test("a deleted branch whose close is refused fails the step, carrying timber's words", async () => {
  const refusal = printed({
    answer: "refused",
    refused: {
      source: { seam: "policy", profile: ".config/timber/policy.toml" },
      why: "signer",
      said: "the policy's signer does not list this workflow\n",
    },
    drive: "d1",
  });
  const fake = deleter(() => ({ code: 1, stdout: refusal, stderr: "" }));
  assert.equal(await run(fake), 1);
  assert.equal(outputs(fake).answer, "refused");
  const failure = fake.printed.at(-1) ?? "";
  assert.match(failure, /^::error::timber close answered refused by policy/);
  assert.ok(failure.includes("does not list this workflow"));
  assert.equal(fake.modeOf(root), undefined);
});

test("a deleted branch whose close printed no answer fails the step naming its exit, with no output", async () => {
  const fake = deleter(() => ({
    code: 2,
    stdout: "",
    stderr: "error: unrecognized subcommand 'close'\n",
  }));
  assert.equal(await run(fake), 1);
  assert.deepEqual(outputs(fake), {});
  assert.equal(
    fake.printed.at(-1),
    "::error::timber close printed no answer: it exited 2: error: unrecognized subcommand 'close'",
  );
});

test("a deleted branch with no drive is refused naming drive before any download, file or process", async () => {
  const fake = deleter(() => assert.fail("timber ran"), bolt, "branch", "");
  assert.equal(await run(fake), 1);
  assert.deepEqual(fake.acts, []);
  assert.equal(fake.printed.length, 1);
  assert.match(fake.printed[0] ?? "", /^::error::.*names no drive/);
});

test("a deleted tag with no drive does nothing, says so, and succeeds", async () => {
  const fake = deleter(() => assert.fail("timber ran"), "v0.2.0", "tag", "");
  assert.equal(await run(fake), 0);
  assert.deepEqual(fake.acts, []);
  assert.equal(fake.printed.length, 1);
  assert.ok(fake.printed[0]?.includes("v0.2.0"));
  assert.ok(!fake.printed[0]?.startsWith("::error::"));
  assert.deepEqual(outputs(fake), {});
});

// A pattern's installation, preview of site, named once for each bolt's channel.
const previewOn = (channel: string, version: string, setup?: unknown) =>
  installed(shouldRun(version), { installation: "preview", component: "site", channel, setup });

test("a dispatch of a bolt's channel verifies, sets up and applies the installation of that channel", async () => {
  const fake = settingUp(
    runner(
      { drive: "d1", component: "site", environment: "preview", channel: "alpha/b" },
      staging(
        ok(
          statusSays([
            previewOn("alpha/a", "0.31.0-bolt.a.1"),
            previewOn("alpha/b", "0.31.0-bolt.b.4", "proto"),
          ]),
        ),
      ),
    ),
  );
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [
      ["status", "--component", "site", "--drive", "d1", "--json"],
      ["verify", "0.31.0-bolt.b.4", "--component", "site", "--json"],
      [
        "apply",
        "preview",
        "--component",
        "site",
        "--channel",
        "alpha/b",
        "--drive",
        "d1",
        "--json",
      ],
    ],
  );
  assert.deepEqual(order(fake), [
    `git checkout ${sha}`,
    "timber status",
    "timber verify",
    `git checkout ${r2}`,
    "tar",
    "proto install",
    "timber apply",
  ]);
  assert.ok(applyOf(fake)?.env.PATH?.startsWith(protoPath));
  assert.ok(
    fake.printed.includes("timber-action installs the setup proto for preview of site for alpha/b"),
  );
  assert.deepEqual(outputs(fake), { answer: "ok", result: applied.trim() });
});

test("a dispatch of a channel that status names for no installation applies at the run's commit, saying so", async () => {
  const fake = runner(
    { drive: "d1", component: "site", environment: "preview", channel: "alpha/b" },
    staging(ok(statusSays([previewOn("alpha/a", "0.31.0-bolt.a.1")]))),
  );
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [
      ["status", "--component", "site", "--drive", "d1", "--json"],
      [
        "apply",
        "preview",
        "--component",
        "site",
        "--channel",
        "alpha/b",
        "--drive",
        "d1",
        "--json",
      ],
    ],
  );
  assert.deepEqual(checkedOut(fake), [sha]);
  assert.ok(
    fake.printed.some(
      (line) => line.includes(sha) && line.includes("preview") && line.includes("alpha/b"),
    ),
  );
  assert.deepEqual(outputs(fake), { answer: "ok", result: applied.trim() });
});

// The sign-in to the cloud, which names the run's one registry (cloud-sign-in).

/** The bindings and the Docker configuration that the run's timber found, read as it ran. */
function reading(make: (answers: () => Ran) => FakeSystem) {
  const found = { bindings: "", docker: "" };
  const fake: FakeSystem = make(() => {
    found.bindings = fake.text(`${root}/config/timber/config.toml`) ?? "";
    found.docker = fake.text(`${root}/docker/config.json`) ?? "";
    return ok(published([unchanged("web")]));
  });
  return { fake, found };
}

/** Each login of a Docker configuration's text, `<username>:<password>` by its host. */
function loginsOf(text: string | undefined): Record<string, string> {
  const { auths } = JSON.parse(text ?? "") as { auths: Record<string, { auth: string }> };
  return Object.fromEntries(
    Object.entries(auths).map(([host, { auth }]) => [
      host,
      Buffer.from(auth, "base64").toString("utf8"),
    ]),
  );
}

/** Has the runner's timber tell what it finds each time it runs, before it answers. */
function eachTimberRun(fake: FakeSystem, tell: (command: string) => void): void {
  const answers = fake.programs.get(timber);
  fake.programs.set(timber, (args, options, system) => {
    tell(args[0] ?? "");
    return answers?.(args, options, system) ?? assert.fail("no timber");
  });
}

const hostedRegistry = { name: "registry.timber.dev/acme", path: "shop", hosted: true };
const secondRegistry =
  "timber-action signs in to ghcr.io too, with the job's own token, for each version that was published there";

test("the sign-in's registry is the one the bindings and the login name", async () => {
  const { fake, found } = reading(pusher);
  fake.setEnv("TIMBER_REGISTRY", "ghcr.io/other/timber");
  signsInTo(fake, { name: "registry.example.com/acme-inc", path: "shop", hosted: false });
  assert.equal(await run(fake), 0);
  assert.match(found.bindings, /^registry = "registry\.example\.com\/acme-inc\/shop"$/m);
  assert.deepEqual(loginsOf(found.docker), {
    "registry.example.com": "octocat:ghs_password",
    "ghcr.io": "hubot:ghs_job",
  });
  assert.ok(fake.printed.some((line) => line.includes("registry.example.com/acme-inc/shop")));
  // One sign-in, for the push's drive, before the first download, file or process.
  assert.deepEqual(
    fake.acts.slice(0, 3).map((act) => act.kind),
    ["send", "send", "folder"],
  );
  assert.deepEqual(
    fake.actsOf("send").map((each) => [each.url, each.body]),
    [
      [tokenUrl, undefined],
      [tradeUrl, '{"store":"timber_d1"}'],
    ],
  );
  // Neither token is in a file, a program or the log but its mask.
  const kept = JSON.stringify(fake.acts.filter((act) => act.kind !== "send"));
  for (const token of ["id-token", "sync-token"]) {
    assert.ok(!kept.includes(token) && !found.bindings.includes(token));
    assert.ok(!found.docker.includes(token));
    assert.deepEqual(
      fake.printed.filter((line) => line.includes(token)),
      [`::add-mask::${token}`],
    );
  }
});

test("GitHub's registry: an account on the cloud's own registry logs in to ghcr.io alone, on a dispatched apply, a dispatched follow, a push and a deleted branch", async () => {
  const publishes = (args: readonly string[]) =>
    ok(
      args[0] === "publish"
        ? published([version("web", "0.2.0")])
        : followed("web", { beta: "ok" }),
    );
  const runs: [FakeSystem, string[]][] = [
    [
      runner(
        { drive: "d1", environment: "staging" },
        staging(ok(statusSays([installed(shouldRun("1.2.0"))]))),
      ),
      ["status", "verify", "apply"],
    ],
    [runner({ drive: "d1", component: "web", after: "beta" }, publishes), ["follow"]],
    [pusher(publishes), ["publish", "follow"]],
    [
      deleter(() =>
        ok(printed({ answer: "ok", value: { branch: bolt, closed: [] }, drive: "d1" })),
      ),
      ["close"],
    ],
  ];
  for (const [fake, commands] of runs) {
    signsInTo(fake, hostedRegistry);
    const ran: string[] = [];
    eachTimberRun(fake, (command) => {
      ran.push(command);
      assert.deepEqual(loginsOf(fake.text(`${root}/docker/config.json`)), {
        "ghcr.io": "hubot:ghs_job",
      });
      assert.match(
        fake.text(`${root}/config/timber/config.toml`) ?? "",
        /^registry = "registry\.timber\.dev\/acme\/shop"$/m,
      );
    });
    assert.equal(await run(fake), 0, fake.printed.join("\n"));
    assert.deepEqual(ran, commands);
    assert.equal(fake.printed.filter((line) => line === secondRegistry).length, 1);
  }
});

test("GitHub's registry: an account on ghcr.io has the one login and the log that it had", async () => {
  const { fake, found } = reading(pusher);
  assert.equal(await run(fake), 0);
  assert.deepEqual(loginsOf(found.docker), { "ghcr.io": "octocat:ghs_password" });
  assert.deepEqual(
    fake.printed.filter((line) => line.includes("ghcr.io")),
    [
      "timber-action takes the registry ghcr.io/acme-inc/shop, which the sign-in of the drive d1 names",
    ],
  );
});

test("GitHub's registry: the job's own token is in its mask and the Docker configuration alone", async () => {
  // The token as it is, and as a login or a header would hold it.
  const forms = [
    "ghs_job",
    Buffer.from("hubot:ghs_job").toString("base64"),
    Buffer.from("x-access-token:ghs_job").toString("base64"),
  ];
  const holds = (text: string) => forms.some((form) => text.includes(form));
  const docker = `${root}/docker/config.json`;
  const applies = withSetup("proto");
  const publishes = pusher((args) =>
    ok(
      args[0] === "publish"
        ? published([version("web", "0.2.0")])
        : followed("web", { beta: "ok" }),
    ),
  );
  for (const fake of [applies, publishes]) {
    signsInTo(fake, hostedRegistry);
    const holding = new Set<string>();
    const look = () => {
      for (const path of fake.files.keys()) if (holds(fake.text(path) ?? "")) holding.add(path);
    };
    eachTimberRun(fake, look);
    assert.equal(await run(fake), 0);
    look();
    assert.deepEqual([...holding], [docker]);
    for (const ran of fake.actsOf("run")) {
      assert.ok(!holds(JSON.stringify([ran.program, ran.args, ran.env])), ran.program);
    }
    assert.ok(!holds(JSON.stringify([fake.actsOf("send"), fake.actsOf("append")])));
    assert.deepEqual(fake.printed.filter(holds), ["::add-mask::ghs_job"]);
  }
});

test("an account that names no registry is refused before any download, file or process", async () => {
  const none = () => assert.fail("timber ran");
  for (const fake of [
    runner({ drive: "d1", environment: "production" }, none),
    pusher(none),
    deleter(none),
  ]) {
    signsInTo(fake, null);
    assert.equal(await run(fake), 1);
    assert.deepEqual(
      fake.acts.map((act) => act.kind),
      ["send", "send"],
    );
    assert.deepEqual(outputs(fake), {});
    const failure = fake.printed.at(-1) ?? "";
    assert.match(failure, /^::error::the account of the drive d1 names no registry/);
    assert.ok(failure.includes("https://app.timber.dev"));
  }
});

test("a sign-in that the cloud refuses ends the log with the cloud's words, and sets no output", async () => {
  const none = () => assert.fail("timber ran");
  for (const fake of [
    runner({ drive: "d1", environment: "production" }, none),
    pusher(none),
    deleter(none),
  ]) {
    const refusal = { refused: "store", words: "No drive of yours\nholds this repository." };
    fake.answers.set(tradeUrl, [{ ok: true, status: 404, text: JSON.stringify(refusal) }]);
    assert.equal(await run(fake), 1);
    assert.deepEqual(
      fake.acts.map((act) => act.kind),
      ["send", "send"],
    );
    assert.deepEqual(outputs(fake), {});
    // The form of an error whose `next` is empty: its message, and no line `next:`.
    const failure =
      "::error::https://app.timber.dev refused the job's sign-in with 404, by store: No drive of yours%0Aholds this repository.";
    assert.deepEqual(errors(fake), [failure]);
    assert.equal(fake.printed.at(-1), failure);
  }
});

test("a deleted tag signs in to nothing", async () => {
  const fake = deleter(() => assert.fail("timber ran"), "v0.2.0", "tag");
  assert.equal(await run(fake), 0);
  assert.deepEqual(fake.acts, []);
});

test("status, verify, apply, publish, follow and close each run for the run's drive", async () => {
  const applies = withSetup("proto");
  const publishes = pusher((args) =>
    args[0] === "publish"
      ? ok(published([version("web", "0.2.0")]))
      : ok(followed("web", { beta: "ok" })),
  );
  const closes = deleter(() =>
    ok(printed({ answer: "ok", value: { branch: bolt, closed: [] }, drive: "d1" })),
  );
  const drives: [string | undefined, string | undefined][] = [];
  for (const fake of [applies, publishes, closes]) {
    fake.setEnv("TIMBER_DRIVE", "d2");
    assert.equal(await run(fake), 0);
    for (const ran of timberRuns(fake)) drives.push([ran.args[0], ran.env.TIMBER_DRIVE]);
  }
  assert.deepEqual(drives, [
    ["status", "d1"],
    ["verify", "d1"],
    ["apply", "d1"],
    ["publish", "d1"],
    ["follow", "d1"],
    ["close", "d1"],
  ]);
});

test("a step that gives registry is refused on a dispatch, a push and a delete before anything is sent, downloaded, written or run", async () => {
  const none = () => assert.fail("timber ran");
  for (const [fake, registry] of [
    [runner({ drive: "d1", environment: "production" }, none), ""],
    [pusher(none), "ghcr.io/acme/timber"],
    [deleter(none), ""],
  ] as const) {
    fake.setEnv("INPUT_REGISTRY", registry);
    assert.equal(await run(fake), 1);
    assert.deepEqual(fake.acts, []);
    assert.equal(fake.printed.length, 1);
    assert.match(
      fake.printed[0] ?? "",
      /^::error::the input registry is gone.*signs in.*remove it/,
    );
  }
});

// timber's errors in the one form, which every tool prints
// (every-tool-prints-an-error-in-one-json-form).
const errorOf = (kind: string, message: string, next: readonly string[]) => ({
  error: { kind, message, next },
});
const errors = (fake: FakeSystem) => fake.printed.filter((line) => line.startsWith("::error::"));

test("the one form: an apply refused sets the outputs, and ends the log with its message and its command", async () => {
  const refusal = printed({
    ...errorOf("refused", "main may not promote web/prod\nits promoters are release", [
      "timber policy",
    ]),
    drive: "d1",
  });
  const fake = runner({ drive: "d1", environment: "staging" }, (args) =>
    args[0] === "apply"
      ? { code: 1, stdout: refusal, stderr: "" }
      : staging(ok(statusSays([installed(shouldRun("1.2.0"))])))(args),
  );
  assert.equal(await run(fake), 1);
  assert.deepEqual(outputs(fake), { answer: "refused", result: refusal.trim() });
  const failure =
    "::error::timber apply answered refused: main may not promote web/prod%0Aits promoters are release%0Anext: timber policy";
  assert.deepEqual(errors(fake), [failure]);
  assert.equal(fake.printed.at(-1), failure);
  assert.equal(fake.modeOf(root), undefined);
});

test("the one form: a verify refused shows its message, and the apply runs at the run's commit", async () => {
  const refusal = printed(errorOf("refused", "no claim of 1.2.0 counts", ["timber policy"]));
  const fake = runner(
    { drive: "d1", environment: "staging" },
    staging(ok(statusSays([installed(shouldRun("1.2.0"))])), {
      code: 1,
      stdout: refusal,
      stderr: "",
    }),
  );
  assert.equal(await run(fake), 0);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args[0]),
    ["status", "verify", "apply"],
  );
  assert.deepEqual(checkedOut(fake), [sha]);
  assert.ok(
    fake.printed.includes(
      `timber-action applies staging at the run's commit ${sha}: timber verify answered refused: no claim of 1.2.0 counts\nnext: timber policy`,
    ),
  );
  assert.deepEqual(outputs(fake), { answer: "ok", result: applied.trim() });
});

test("the one form: a publish with one component refused follows the other, and fails with its message", async () => {
  const publish = published([
    version("web", "0.2.0"),
    { ...errorOf("refused", "api:image did not pass", ["timber status"]), component: "api" },
  ]);
  const fake = pusher((args) =>
    args[0] === "publish"
      ? { code: 1, stdout: publish, stderr: "" }
      : ok(followed("web", { beta: "ok" })),
  );
  assert.equal(await run(fake), 1);
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [publishOf("main"), followOf("web", "0.2.0")],
  );
  assert.deepEqual(outputs(fake), {
    answer: "refused",
    result: publish.trim(),
    published: '{"web":{"version":"0.2.0","tag":"v0.2.0"}}',
  });
  assert.deepEqual(errors(fake), [
    "::error::timber publish exited 1: api: refused: api:image did not pass%0Anext: timber status",
  ]);
});

// The older versions on GitHub's registry, for an account that has left it
// (github-registry-login).

const oldStore = "OCI registry ghcr.io/acme-inc/shop/acme/web";
/** A refusal by the store, in the form timber v0.24.6 prints it. */
const refusedBy = (store: string) => ({
  answer: "refused",
  refused: { source: { seam: "store", profile: store }, why: "said", said: "denied\n" },
});
const tokenReads =
  "this run reads ghcr.io with the job's own token, which reads the packages that acme/web publishes: grant the job packages: write, and for any other package give acme/web a role under Manage Actions access in the package's settings on GitHub";

test("GitHub's registry: a push's follow moves a channel off a version published to ghcr.io", async () => {
  let bindings = "";
  const fake: FakeSystem = pusher((args) => {
    if (args[0] === "publish") {
      bindings = fake.text(`${root}/config/timber/config.toml`) ?? "";
      return ok(published([version("web", "0.2.0")]));
    }
    const logins = loginsOf(fake.text(`${root}/docker/config.json`));
    return logins["ghcr.io"]?.endsWith(":ghs_job")
      ? ok(followed("web", { beta: "ok" }))
      : { code: 1, stdout: printed(refusedBy(oldStore)), stderr: "" };
  });
  signsInTo(fake, hostedRegistry);
  assert.equal(await run(fake), 0, fake.printed.join("\n"));
  assert.deepEqual(
    timberRuns(fake).map((ran) => ran.args),
    [publishOf("main"), followOf("web", "0.2.0")],
  );
  assert.match(bindings, /^registry = "registry\.timber\.dev\/acme\/shop"$/m);
  assert.ok(!bindings.includes("ghcr.io"));
  assert.equal(outputs(fake).answer, "ok");
});

test("GitHub's registry: a refusal there says what the job's own token reads", async () => {
  const publish = published([version("web", "0.2.0")]);
  const follows = pusher((args) =>
    args[0] === "publish"
      ? ok(publish)
      : { code: 1, stdout: printed(refusedBy(oldStore)), stderr: "" },
  );
  signsInTo(follows, hostedRegistry);
  assert.equal(await run(follows), 1);
  assert.deepEqual(errors(follows), [
    `::error::timber follow 0.2.0 of web answered refused by store (${oldStore}): said%0Adenied%0A${tokenReads}`,
  ]);
  assert.deepEqual(outputs(follows), {
    answer: "refused",
    result: publish.trim(),
    published: '{"web":{"version":"0.2.0","tag":"v0.2.0"}}',
  });

  const refusal = printed({
    ...errorOf("refused", `the store ${oldStore} refused the read of 1.2.0: denied`, [
      "timber status",
    ]),
    drive: "d1",
  });
  const applies = runner({ drive: "d1", environment: "staging" }, (args) =>
    args[0] === "apply"
      ? { code: 1, stdout: refusal, stderr: "" }
      : staging(ok(statusSays([installed(shouldRun("1.2.0"))])))(args),
  );
  signsInTo(applies, hostedRegistry);
  assert.equal(await run(applies), 1);
  assert.deepEqual(errors(applies), [
    `::error::timber apply answered refused: the store ${oldStore} refused the read of 1.2.0: denied%0Anext: timber status%0A${tokenReads}`,
  ]);
  assert.deepEqual(outputs(applies), { answer: "refused", result: refusal.trim() });
});

test("GitHub's registry: no other failure gains the line", async () => {
  // A publish refused by the account's own store.
  const newStore = "OCI registry registry.timber.dev/acme/shop/acme/web";
  const publishes = pusher(() => ({
    code: 1,
    stdout: printed(refusedBy(newStore)),
    stderr: "",
  }));
  signsInTo(publishes, hostedRegistry);
  assert.equal(await run(publishes), 1);
  assert.deepEqual(errors(publishes), [
    `::error::timber publish answered refused by store (${newStore}): said%0Adenied`,
  ]);

  // A refusal on ghcr.io, for an account that is on ghcr.io.
  const same = pusher(() => ({ code: 1, stdout: printed(refusedBy(oldStore)), stderr: "" }));
  assert.equal(await run(same), 1);
  assert.deepEqual(errors(same), [
    `::error::timber publish answered refused by store (${oldStore}): said%0Adenied`,
  ]);

  // Two follows that fail, of which the second alone names ghcr.io/.
  const follows = pusher((args) =>
    args[0] === "publish"
      ? ok(published([version("web", "0.2.0"), version("api", "1.1.0")]))
      : {
          code: 1,
          stdout: printed(refusedBy(args[3] === "web" ? newStore : oldStore)),
          stderr: "",
        },
  );
  signsInTo(follows, hostedRegistry);
  assert.equal(await run(follows), 1);
  assert.deepEqual(errors(follows), [
    `::error::timber follow 0.2.0 of web answered refused by store (${newStore}): said%0Adenied`,
    `::error::timber follow 1.1.0 of api answered refused by store (${oldStore}): said%0Adenied%0A${tokenReads}`,
  ]);
});
