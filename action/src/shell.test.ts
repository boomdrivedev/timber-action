import assert from "node:assert/strict";
import { test } from "node:test";
import { sha256 } from "./install.ts";
import { devenvFlake, enterShell, findDevenv, nixTarballUrl } from "./shell.ts";
import type { ShellPins } from "./shell-pins.ts";
import type { Ran } from "./system.ts";
import { FakeSystem } from "./system.fake.ts";

const root = "/runner/temp/timber-action-1";
const tarball = new TextEncoder().encode("nix 2.36.1 for x86_64-linux");
const pins: ShellPins = {
  nix: {
    version: "2.36.1",
    tarballs: { "x86_64-linux": sha256(tarball), "aarch64-linux": "b".repeat(64) },
  },
  devenv: {
    version: "2.4.0",
    revision: "b904dcb51fe48c30db250038241507f60752f222",
    narHash: "sha256-MCSbrGsgWXod/Qzk4v5tYO/fev1d5OcEGZ2vzVAvMfQ=",
  },
};
const url = nixTarballUrl("2.36.1", "x86_64-linux");
const ok: Ran = { code: 0, stdout: "", stderr: "" };
const missing = (program: string): Ran => ({
  code: 127,
  stdout: "",
  stderr: `spawn ${program} ENOENT\n`,
});
const nix = "/home/runner/.nix-profile/bin/nix";

/** A runner of this environment, whose programs answer ok but those given otherwise. */
function machine(environment: string | undefined, programs: Record<string, Ran> = {}): FakeSystem {
  const fake = new FakeSystem({
    PATH: "/usr/bin:/bin",
    HOME: "/home/runner",
    ...(environment === undefined ? {} : { RUNNER_ENVIRONMENT: environment }),
    INPUT_CREDENTIALS: "onepassword=ops_ab",
    INPUT_TOKEN: "ghs_token",
    STATE_folder: root,
  });
  fake.placeFolder(root, 0o700);
  fake.served.set(url, tarball);
  for (const program of ["devenv", "nix", "tar", "sh", nix]) {
    fake.programs.set(program, () => programs[program] ?? ok);
  }
  return fake;
}

const commandLines = (fake: FakeSystem) =>
  fake.actsOf("run").map((ran) => [ran.program, ...ran.args]);

const build = (program: string) => [
  program,
  "build",
  "--extra-experimental-features",
  "nix-command flakes",
  "--accept-flake-config",
  "--out-link",
  `${root}/devenv`,
  devenvFlake(pins),
];

test("the runner's devenv enters the shell, and nothing is downloaded", async () => {
  const fake = machine("github-hosted");
  assert.deepEqual(await findDevenv(fake, pins, "x86_64-linux", root), {
    ok: true,
    value: "devenv",
  });
  assert.deepEqual(commandLines(fake), [["devenv", "version"]]);
  assert.deepEqual(fake.actsOf("download"), []);
});

test("a GitHub-hosted runner with no devenv and no Nix installs the pinned Nix and builds devenv", async () => {
  const fake = machine("github-hosted", { devenv: missing("devenv"), nix: missing("nix") });
  assert.deepEqual(await findDevenv(fake, pins, "x86_64-linux", root), {
    ok: true,
    value: `${root}/devenv/bin/devenv`,
  });
  assert.deepEqual(
    fake.actsOf("download").map((each) => each.url),
    ["https://releases.nixos.org/nix/nix-2.36.1/nix-2.36.1-x86_64-linux.tar.xz"],
  );
  assert.deepEqual(commandLines(fake), [
    ["devenv", "version"],
    ["nix", "--version"],
    ["tar", "-xJf", `${root}/nix-2.36.1-x86_64-linux.tar.xz`, "-C", `${root}/nix`],
    [
      "sh",
      `${root}/nix/nix-2.36.1-x86_64-linux/install`,
      "--no-daemon",
      "--no-channel-add",
      "--no-modify-profile",
    ],
    build(nix),
  ]);
  assert.equal(
    devenvFlake(pins),
    "github:cachix/devenv/b904dcb51fe48c30db250038241507f60752f222?narHash=sha256-MCSbrGsgWXod%2FQzk4v5tYO%2Ffev1d5OcEGZ2vzVAvMfQ%3D#devenv",
  );
  assert.equal(fake.modeOf(`${root}/nix-2.36.1-x86_64-linux.tar.xz`), 0o600);
});

test("a GitHub-hosted runner with Nix downloads nothing, and its nix builds devenv", async () => {
  const fake = machine("github-hosted", { devenv: missing("devenv") });
  assert.deepEqual(await findDevenv(fake, pins, "x86_64-linux", root), {
    ok: true,
    value: `${root}/devenv/bin/devenv`,
  });
  assert.deepEqual(fake.actsOf("download"), []);
  assert.deepEqual(commandLines(fake), [["devenv", "version"], ["nix", "--version"], build("nix")]);
});

test("a tarball whose digest differs from the pin's is refused, and no tar runs", async (t) => {
  const fake = machine("github-hosted", { devenv: missing("devenv"), nix: missing("nix") });
  fake.served.set(url, new TextEncoder().encode("another tarball"));
  const found = await findDevenv(fake, pins, "x86_64-linux", root);
  assert.equal(found.ok, false);
  t.assert.snapshot(found);
  assert.ok(!commandLines(fake).some(([program]) => program === "tar" || program === "sh"));
});

test("a download that answers 404 is refused, naming the address and the answer", async (t) => {
  const fake = machine("github-hosted", { devenv: missing("devenv"), nix: missing("nix") });
  fake.served.delete(url);
  const found = await findDevenv(fake, pins, "x86_64-linux", root);
  assert.equal(found.ok, false);
  t.assert.snapshot(found);
});

test("an installer that exits 1 is refused, naming its exit code and its words", async (t) => {
  const fake = machine("github-hosted", {
    devenv: missing("devenv"),
    nix: missing("nix"),
    sh: { code: 1, stdout: "", stderr: "sudo: a password is required\n" },
  });
  const found = await findDevenv(fake, pins, "x86_64-linux", root);
  assert.equal(found.ok, false);
  t.assert.snapshot(found);
  assert.ok(!commandLines(fake).some(([program]) => program === nix));
});

test("a build that exits 1 is refused, naming its exit code and Nix's words", async (t) => {
  const fake = machine("github-hosted", { devenv: missing("devenv") });
  fake.programs.set("nix", (args) =>
    args[0] === "--version" ? ok : { code: 1, stdout: "", stderr: "error: NAR hash mismatch\n" },
  );
  const found = await findDevenv(fake, pins, "x86_64-linux", root);
  assert.equal(found.ok, false);
  t.assert.snapshot(found);
});

test("a self-hosted runner with no devenv is refused, and nothing is downloaded or run", async (t) => {
  const fake = machine("self-hosted", { devenv: missing("devenv") });
  const found = await findDevenv(fake, pins, "x86_64-linux", root);
  assert.equal(found.ok, false);
  t.assert.snapshot(found);
  assert.deepEqual(fake.actsOf("download"), []);
  assert.deepEqual(commandLines(fake), [["devenv", "version"]]);
  assert.deepEqual(
    fake.acts.filter((act) => act.kind !== "run"),
    [],
  );
});

test("a runner with no RUNNER_ENVIRONMENT is refused as a self-hosted one", async () => {
  const unnamed = machine(undefined, { devenv: missing("devenv") });
  const selfHosted = machine("self-hosted", { devenv: missing("devenv") });
  assert.deepEqual(
    await findDevenv(unnamed, pins, "x86_64-linux", root),
    await findDevenv(selfHosted, pins, "x86_64-linux", root),
  );
  assert.deepEqual(unnamed.actsOf("download"), []);
});

test("no program sees a variable of the action's inputs or its saved state", async () => {
  const fake = machine("github-hosted", { devenv: missing("devenv"), nix: missing("nix") });
  await findDevenv(fake, pins, "x86_64-linux", root);
  const runs = fake.actsOf("run");
  assert.equal(runs.length, 5);
  for (const ran of runs) {
    const names = Object.keys(ran.env);
    assert.deepEqual(
      names.filter((name) => name.startsWith("INPUT_") || name.startsWith("STATE_")),
      [],
    );
    assert.ok(!Object.values(ran.env).some((value) => value.includes("ops_ab")));
    assert.equal(ran.env.PATH, "/usr/bin:/bin");
  }
});

const checkout = `${root}/checkout`;
const script =
  "export PATH='/nix/store/a-alchemy/bin:/usr/bin:/bin'\nexport SECRET_LOOKING_LINE=1\n";
const variables = "PATH=/nix/store/a-alchemy/bin:/usr/bin:/bin\0URL=https://x?a=b\0NOTE=one\ntwo\0";

/** A runner whose devenv prints the script and whose bash prints the variables, unless told otherwise. */
function shell(programs: Record<string, Ran> = {}): FakeSystem {
  const fake = machine("github-hosted");
  fake.placeFolder(checkout);
  fake.programs.set(
    "devenv",
    () => programs.devenv ?? { code: 0, stdout: script, stderr: "• Building shell\n" },
  );
  fake.programs.set(
    "bash",
    () => programs.bash ?? { code: 0, stdout: variables, stderr: "devenv 2.4.0\n" },
  );
  return fake;
}

test("the shell's variables are read, each at its first =, a value holding a newline whole", async () => {
  const fake = shell();
  assert.deepEqual(await enterShell(fake, "devenv", checkout, root), {
    ok: true,
    value: {
      PATH: "/nix/store/a-alchemy/bin:/usr/bin:/bin",
      URL: "https://x?a=b",
      NOTE: "one\ntwo",
    },
  });
  assert.deepEqual(
    fake.actsOf("run").map((ran) => [ran.program, ...ran.args, ran.cwd]),
    [
      ["devenv", "print-dev-env", checkout],
      ["bash", "-c", 'source "$0" >&2; exec env -0', `${root}/shell.sh`, checkout],
    ],
  );
});

test("the script is written into the run's folder with mode 0600", async () => {
  const fake = shell();
  await enterShell(fake, "devenv", checkout, root);
  assert.equal(fake.text(`${root}/shell.sh`), script);
  assert.equal(fake.modeOf(`${root}/shell.sh`), 0o600);
});

test("the log shows the command lines and their standard error, and no line of the script", async () => {
  const fake = shell();
  await enterShell(fake, "devenv", checkout, root);
  assert.deepEqual(fake.printed, [
    "devenv print-dev-env",
    "• Building shell",
    `bash -c source "$0" >&2; exec env -0 ${root}/shell.sh`,
    "devenv 2.4.0",
  ]);
  for (const line of script.split("\n").filter((each) => each !== "")) {
    assert.ok(!fake.printed.some((printed) => printed.includes(line)), line);
  }
});

test("a print-dev-env that exits 1 is refused, naming it, its exit code and its words", async (t) => {
  const fake = shell({
    devenv: { code: 1, stdout: "", stderr: "error: attribute 'alchemy' missing\n" },
  });
  const entered = await enterShell(fake, "devenv", checkout, root);
  assert.equal(entered.ok, false);
  t.assert.snapshot(entered);
  assert.deepEqual(
    fake.actsOf("run").map((ran) => ran.program),
    ["devenv"],
  );
});

test("a bash that exits 1 is refused, naming it, its exit code and its words", async (t) => {
  const fake = shell({ bash: { code: 1, stdout: "", stderr: "shell.sh: line 3: syntax error\n" } });
  const entered = await enterShell(fake, "devenv", checkout, root);
  assert.equal(entered.ok, false);
  t.assert.snapshot(entered);
});

test("no program of the entry sees a variable of the action's inputs", async () => {
  const fake = shell();
  await enterShell(fake, "devenv", checkout, root);
  for (const ran of fake.actsOf("run")) {
    assert.deepEqual(
      Object.keys(ran.env).filter((name) => name.startsWith("INPUT_") || name.startsWith("STATE_")),
      [],
    );
    assert.ok(!Object.values(ran.env).some((value) => value.includes("ops_ab")));
  }
});
