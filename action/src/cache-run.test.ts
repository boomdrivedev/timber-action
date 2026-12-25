import assert from "node:assert/strict";
import { test } from "node:test";
import { runCachePush } from "./cache-run.ts";
import { assetUrl, sha256 } from "./install.ts";
import { releaseFile } from "./release.ts";
import type { Ran } from "./system.ts";
import { FakeSystem } from "./system.fake.ts";

const asset = "timber-x86_64-linux.tar.gz";
const bytes = new TextEncoder().encode("timber 0.18.0");
const root = "/runner/temp/timber-action-1";
const timber = `${root}/bin/timber`;
const checkout = "/w/.git/sluice/.places/p1";
const printed = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const left = (entries: unknown[]) => printed({ answer: "ok", value: { at: checkout, entries } });
const pushed = (build: string) => ({ build, answer: "ok", value: { digest: "sha256:3b1f" } });

/**
 * A runner whose step is the push action in sluice's checks job, which
 * grants no identity token, whose git answers so for the checkout, and
 * whose timber answers so.
 */
function runner(answers: (args: readonly string[]) => Ran, git?: () => Ran): FakeSystem {
  const fake = new FakeSystem({
    PATH: "/home/runner/.proto/shims:/usr/bin:/bin",
    PROTO_HOME: "/home/runner/.proto",
    GITHUB_ACTIONS: "true",
    GITHUB_EVENT_NAME: "workflow_dispatch",
    GITHUB_EVENT_PATH: "/runner/event.json",
    GITHUB_OUTPUT: "/runner/output",
    GITHUB_STATE: "/runner/state",
    RUNNER_TEMP: "/runner/temp",
    RUNNER_OS: "Linux",
    RUNNER_ARCH: "X64",
    INPUT_CHECKOUT: checkout,
    INPUT_REGISTRY: "ghcr.io/acme/timber",
    "INPUT_REGISTRY-USERNAME": "octocat",
    "INPUT_REGISTRY-PASSWORD": "ghs_password",
  });
  fake.placeFolder("/runner");
  fake.placeFolder("/runner/temp");
  fake.place(
    releaseFile,
    JSON.stringify({ timber: "v0.18.0", assets: { [asset]: sha256(bytes) } }),
  );
  fake.served.set(assetUrl("v0.18.0", asset), bytes);
  fake.programs.set("tar", (args, _options, system) => {
    system.place(`${args[3]}/timber`, "#!timber", 0o755);
    return { code: 0, stdout: "", stderr: "" };
  });
  fake.programs.set("git", git ?? (() => ({ code: 0, stdout: `${checkout}\n`, stderr: "" })));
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
const errors = (fake: FakeSystem) => fake.printed.filter((line) => line.startsWith("::error::"));

test("a push answered ok, in a job with no identity token, sets the outputs and removes its folder", async () => {
  const answer = left([pushed("b7e1"), pushed("c3d4")]);
  // What timber finds in the run's folder as it runs.
  const found: { config?: string; login?: string; loginMode?: number } = {};
  const fake = runner(() => {
    found.config = fake.text(`${root}/config/timber/config.toml`);
    found.login = fake.text(`${root}/docker/config.json`);
    found.loginMode = fake.modeOf(`${root}/docker/config.json`);
    return { code: 0, stdout: answer, stderr: "" };
  });
  assert.equal(await runCachePush(fake), 0);

  assert.deepEqual(
    fake.actsOf("run").map((ran) => [ran.program, ran.args]),
    [
      ["git", ["-C", checkout, "rev-parse", "--show-toplevel"]],
      ["tar", ["-xzf", `${root}/${asset}`, "-C", `${root}/bin`, "timber"]],
      [timber, ["push", "--left", "--json"]],
    ],
  );
  const [ran] = timberRuns(fake);
  assert.equal(ran?.cwd, checkout);
  assert.equal(ran?.env.PATH, "/home/runner/.proto/shims:/usr/bin:/bin");
  assert.equal(ran?.env.PROTO_HOME, "/home/runner/.proto");
  assert.equal(ran?.env.XDG_CONFIG_HOME, `${root}/config`);
  assert.equal(ran?.env.DOCKER_CONFIG, `${root}/docker`);
  assert.equal(ran?.env["INPUT_REGISTRY-PASSWORD"], undefined);

  assert.deepEqual(
    fake.actsOf("write").map((write) => [write.path, write.mode]),
    [
      [`${root}/${asset}`, 0o600],
      [`${root}/config/timber/config.toml`, 0o600],
      [`${root}/docker/config.json`, 0o600],
    ],
  );
  assert.equal(
    found.config,
    '# timber\'s bindings for one push of timber-action, removed when the push ends.\n\n[store]\nregistry = "ghcr.io/acme/timber"\n',
  );
  const login = JSON.parse(found.login ?? "{}") as { auths: Record<string, { auth: string }> };
  assert.deepEqual(Object.keys(login.auths), ["ghcr.io"]);
  assert.equal(
    Buffer.from(login.auths["ghcr.io"]?.auth ?? "", "base64").toString(),
    "octocat:ghs_password",
  );
  assert.equal(found.loginMode, 0o600);

  assert.deepEqual(outputs(fake), { answer: "ok", result: answer.trim() });
  assert.equal(fake.printed[0], "::add-mask::ghs_password");
  assert.deepEqual(
    fake.printed.filter((line) => line.includes("ghs_password")),
    ["::add-mask::ghs_password"],
  );
  assert.deepEqual(errors(fake), []);
  assert.equal(fake.modeOf(root), undefined);
  assert.deepEqual(fake.actsOf("remove"), [{ kind: "remove", path: root }]);
});

test("an empty checkout is refused before any download, file or process", async () => {
  const fake = runner(() => assert.fail("timber ran"));
  fake.setEnv("INPUT_CHECKOUT", "");
  assert.equal(await runCachePush(fake), 1);
  assert.deepEqual(fake.acts, []);
  assert.equal(fake.printed.length, 1);
  assert.match(fake.printed[0] ?? "", /^::error::the input checkout is empty/);
});

test("a checkout that git refuses fails naming checkout, and downloads and runs no timber", async () => {
  const fake = runner(
    () => assert.fail("timber ran"),
    () => ({
      code: 128,
      stdout: "",
      stderr: `fatal: cannot change to '${checkout}': No such file or directory\n`,
    }),
  );
  assert.equal(await runCachePush(fake), 1);
  assert.deepEqual(fake.actsOf("download"), []);
  assert.deepEqual(timberRuns(fake), []);
  assert.deepEqual(errors(fake), [
    `::error::the input checkout is not a git checkout: git rev-parse in ${checkout} exited 128: fatal: cannot change to '${checkout}': No such file or directory`,
  ]);
  assert.equal(fake.text("/runner/output"), undefined);
  assert.equal(fake.modeOf(root), undefined);
});

test("a push on a macOS runner on ARM64, as sluice's pool macos-15 is, installs and runs timber's darwin asset", async () => {
  const darwin = "timber-aarch64-darwin.tar.gz";
  const darwinBytes = new TextEncoder().encode("timber 0.18.0 for aarch64 macOS");
  const answer = left([pushed("d9e0")]);
  const fake = runner(() => ({ code: 0, stdout: answer, stderr: "" }));
  fake.setEnv("RUNNER_OS", "macOS");
  fake.setEnv("RUNNER_ARCH", "ARM64");
  fake.place(
    releaseFile,
    JSON.stringify({
      timber: "v0.18.0",
      assets: { [asset]: sha256(bytes), [darwin]: sha256(darwinBytes) },
    }),
  );
  fake.served.set(assetUrl("v0.18.0", darwin), darwinBytes);
  assert.equal(await runCachePush(fake), 0);
  assert.deepEqual(
    fake.actsOf("download").map((each) => each.url),
    [assetUrl("v0.18.0", darwin)],
  );
  assert.deepEqual(
    fake.actsOf("run").map((ran) => [ran.program, ran.args]),
    [
      ["git", ["-C", checkout, "rev-parse", "--show-toplevel"]],
      ["tar", ["-xzf", `${root}/${darwin}`, "-C", `${root}/bin`, "timber"]],
      [timber, ["push", "--left", "--json"]],
    ],
  );
  assert.deepEqual(outputs(fake), { answer: "ok", result: answer.trim() });
  assert.equal(fake.modeOf(root), undefined);
});

test("a push at the commit that names a fix build installs and runs the fix build's asset", async () => {
  const fixBuild = "timber-8425f0c";
  const fixBytes = new TextEncoder().encode("timber's fix build of main 8425f0c");
  const answer = left([pushed("d9e0")]);
  const fake = runner(() => ({ code: 0, stdout: answer, stderr: "" }));
  fake.place(
    releaseFile,
    JSON.stringify({ timber: fixBuild, assets: { [asset]: sha256(fixBytes) } }),
  );
  fake.served.set(assetUrl(fixBuild, asset), fixBytes);
  assert.equal(await runCachePush(fake), 0);
  assert.deepEqual(
    fake.actsOf("download").map((each) => each.url),
    [
      "https://github.com/boomdrivedev/timber/releases/download/timber-8425f0c/timber-x86_64-linux.tar.gz",
    ],
  );
  assert.deepEqual(
    fake.actsOf("run").map((ran) => ran.program),
    ["git", "tar", timber],
  );
  assert.deepEqual(outputs(fake), { answer: "ok", result: answer.trim() });
  assert.equal(fake.modeOf(root), undefined);
});

test("a push on a macOS runner on X64 is refused before any download, file or process", async () => {
  const fake = runner(() => assert.fail("timber ran"));
  fake.setEnv("RUNNER_OS", "macOS");
  fake.setEnv("RUNNER_ARCH", "X64");
  assert.equal(await runCachePush(fake), 1);
  assert.deepEqual(fake.acts, []);
  assert.deepEqual(fake.printed, [
    "::error::timber-action runs on Linux on X64 or ARM64, or macOS on ARM64, the runners timber publishes an archive for, and this runner is macOS on X64",
  ]);
});

test("an asset whose digest differs is neither extracted nor run", async () => {
  const fake = runner(() => assert.fail("timber ran"));
  fake.served.set(assetUrl("v0.18.0", asset), new TextEncoder().encode("another timber"));
  assert.equal(await runCachePush(fake), 1);
  assert.deepEqual(
    fake.actsOf("run").map((ran) => ran.program),
    ["git"],
  );
  assert.match(errors(fake)[0] ?? "", /has the SHA-256 .* so no timber is extracted/);
  assert.equal(fake.modeOf(root), undefined);
});

test("an entry refused fails the step, with answer refused and result set", async () => {
  const answer = left([
    pushed("b7e1"),
    {
      build: "c3d4",
      answer: "refused",
      refused: {
        source: { seam: "store", profile: "ghcr.io/acme/timber" },
        what: "acme/web/cache/moon:c3d4",
        said: "denied: permission_denied: write_package\n",
      },
    },
  ]);
  const fake = runner(() => ({ code: 1, stdout: answer, stderr: "" }));
  assert.equal(await runCachePush(fake), 1);
  assert.deepEqual(outputs(fake), { answer: "refused", result: answer.trim() });
  assert.deepEqual(errors(fake), [
    "::error::timber push exited 1: c3d4: refused by store (ghcr.io/acme/timber): acme/web/cache/moon:c3d4%0Adenied: permission_denied: write_package",
  ]);
  assert.equal(fake.modeOf(root), undefined);
});

test("a timber that printed no JSON fails the step, and sets no output", async () => {
  const fake = runner(() => ({ code: 101, stdout: "", stderr: "thread 'main' panicked\n" }));
  assert.equal(await runCachePush(fake), 1);
  assert.equal(fake.text("/runner/output"), undefined);
  assert.deepEqual(errors(fake), [
    "::error::timber push printed no answer: it exited 101: thread 'main' panicked",
  ]);
  assert.equal(fake.modeOf(root), undefined);
});

// timber's error in the one form, which every tool prints
// (every-tool-prints-an-error-in-one-json-form).
test("the one form: an entry refused sets the outputs, and ends the log with its message and its command", async () => {
  const answer = left([
    pushed("b7e1"),
    {
      build: "c3d4",
      error: {
        kind: "refused",
        message: "the store refused acme/web/cache/moon:c3d4\ndenied: write_package",
        next: ["timber status"],
      },
    },
  ]);
  const fake = runner(() => ({ code: 1, stdout: answer, stderr: "" }));
  assert.equal(await runCachePush(fake), 1);
  assert.deepEqual(outputs(fake), { answer: "refused", result: answer.trim() });
  const failure =
    "::error::timber push exited 1: c3d4: refused: the store refused acme/web/cache/moon:c3d4%0Adenied: write_package%0Anext: timber status";
  assert.deepEqual(errors(fake), [failure]);
  assert.equal(fake.printed.at(-1), failure);
  assert.equal(fake.modeOf(root), undefined);
});
