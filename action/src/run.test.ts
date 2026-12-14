import assert from "node:assert/strict";
import { test } from "node:test";
import { assetUrl, sha256 } from "./install.ts";
import { releaseFile } from "./release.ts";
import { run } from "./run.ts";
import type { Ran } from "./system.ts";
import { FakeSystem } from "./system.fake.ts";

const asset = "timber-x86_64-linux.tar.gz";
const bytes = new TextEncoder().encode("timber 0.18.0");
const root = "/runner/temp/timber-action-1";
const timber = `${root}/bin/timber`;
const sha = "c1".repeat(20);
const printed = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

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
    GITHUB_SHA: sha,
    RUNNER_TEMP: "/runner/temp",
    RUNNER_OS: "Linux",
    RUNNER_ARCH: "X64",
    ACTIONS_ID_TOKEN_REQUEST_URL: "https://token.actions.example/x",
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: "id-bearer",
    INPUT_REGISTRY: "ghcr.io/acme/timber",
    INPUT_SIGNER: "main",
    "INPUT_REGISTRY-USERNAME": "octocat",
    "INPUT_REGISTRY-PASSWORD": "ghs_password",
    INPUT_TOKEN: "ghs_token",
    INPUT_CREDENTIALS: "onepassword=ops_ab\n",
  });
  fake.placeFolder("/runner");
  fake.placeFolder("/runner/temp");
  fake.place("/runner/event.json", JSON.stringify({ inputs }));
  fake.place(releaseFile, JSON.stringify({ timber: "0.18.0", assets: { [asset]: sha256(bytes) } }));
  fake.served.set(assetUrl("0.18.0", asset), bytes);
  fake.programs.set("tar", (args, _options, system) => {
    system.place(`${args[3]}/timber`, "#!timber", 0o755);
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
  fake.setEnv("GITHUB_EVENT_NAME", "push");
  assert.equal(await run(fake), 1);
  assert.deepEqual(fake.acts, []);
  assert.equal(fake.printed.length, 1);
  assert.match(fake.printed[0] ?? "", /^::error::.*push/);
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
  const [ran, ...others] = timberRuns(fake);
  assert.deepEqual(others, []);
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
  assert.deepEqual(fake.printed.slice(0, 3), [
    "::add-mask::ops_ab",
    "::add-mask::ghs_password",
    "::add-mask::ghs_token",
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

test("an after dispatch runs a follow of its component, and no apply", async () => {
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
