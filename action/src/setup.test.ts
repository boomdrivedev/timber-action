import assert from "node:assert/strict";
import { test } from "node:test";
import { sha256 } from "./install.ts";
import { checkSetups, installPins, installProto, protoUrl, setupVariables } from "./setup.ts";
import type { SetupPins } from "./setup-pins.ts";
import type { Ran } from "./system.ts";
import { FakeSystem } from "./system.fake.ts";

const root = "/runner/temp/timber-action-1";
const x86 = "proto_cli-x86_64-unknown-linux-gnu.tar.xz";
const arm = "proto_cli-aarch64-unknown-linux-gnu.tar.xz";
const darwin = "proto_cli-aarch64-apple-darwin.tar.xz";
const x86Bytes = new TextEncoder().encode("proto 0.63.1 for x86_64");
const armBytes = new TextEncoder().encode("proto 0.63.1 for aarch64");
const darwinBytes = new TextEncoder().encode("proto 0.63.1 for aarch64 macOS");
const pins: SetupPins = {
  proto: {
    version: "0.63.1",
    assets: { [x86]: sha256(x86Bytes), [arm]: sha256(armBytes), [darwin]: sha256(darwinBytes) },
  },
};
const timberX64 = "timber-x86_64-linux.tar.gz";
const timberArm64 = "timber-aarch64-linux.tar.gz";
const timberDarwin = "timber-aarch64-darwin.tar.gz";
const ok: Ran = { code: 0, stdout: "", stderr: "" };

/** A runner whose programs answer ok but those given otherwise, serving proto's three assets. */
function machine(programs: Record<string, Ran> = {}): FakeSystem {
  const fake = new FakeSystem({
    PATH: "/usr/bin:/bin",
    HOME: "/home/runner",
    INPUT_CREDENTIALS: "onepassword=ops_ab",
    INPUT_TOKEN: "ghs_token",
    STATE_folder: root,
  });
  fake.placeFolder(root, 0o700);
  fake.served.set(protoUrl("0.63.1", x86), x86Bytes);
  fake.served.set(protoUrl("0.63.1", arm), armBytes);
  fake.served.set(protoUrl("0.63.1", darwin), darwinBytes);
  for (const program of ["tar", `${root}/proto/bin/proto`]) {
    fake.programs.set(program, () => programs[program] ?? ok);
  }
  return fake;
}

const commandLines = (fake: FakeSystem) =>
  fake.actsOf("run").map((ran) => [ran.program, ...ran.args]);

const extract = (asset: string) => {
  const inner = asset.replace(/\.tar\.xz$/, "");
  return [
    "tar",
    "-xJf",
    `${root}/${asset}`,
    "-C",
    `${root}/proto/bin`,
    "--strip-components",
    "1",
    `${inner}/proto`,
    `${inner}/proto-shim`,
  ];
};

test("an installation that names devenv is refused, naming devenv and proto", (t) => {
  const checked = checkSetups("staging", ["proto", "devenv"]);
  assert.equal(checked.ok, false);
  t.assert.snapshot(checked);
  assert.deepEqual(checkSetups("staging", ["proto"]), { ok: true, value: ["proto"] });
});

test("an X64 runner downloads proto's x86_64 asset, extracts it into the run's folder, and answers its proto", async () => {
  const fake = machine();
  assert.deepEqual(await installProto(fake, pins, timberX64, root), {
    ok: true,
    value: `${root}/proto/bin/proto`,
  });
  assert.deepEqual(
    fake.actsOf("download").map((each) => each.url),
    [`https://github.com/moonrepo/proto/releases/download/v0.63.1/${x86}`],
  );
  assert.equal(fake.modeOf(`${root}/${x86}`), 0o600);
  assert.equal(fake.modeOf(`${root}/proto/bin`), 0o700);
  assert.deepEqual(commandLines(fake), [extract(x86)]);
  assert.ok(fake.printed.includes(extract(x86).join(" ")));
});

test("an ARM64 runner downloads proto's aarch64 asset", async () => {
  const fake = machine();
  assert.deepEqual(await installProto(fake, pins, timberArm64, root), {
    ok: true,
    value: `${root}/proto/bin/proto`,
  });
  assert.deepEqual(
    fake.actsOf("download").map((each) => each.url),
    [`https://github.com/moonrepo/proto/releases/download/v0.63.1/${arm}`],
  );
  assert.deepEqual(commandLines(fake), [extract(arm)]);
});

test("a macOS runner on ARM64 downloads proto's darwin asset, and extracts it into the run's folder", async () => {
  const fake = machine();
  assert.deepEqual(await installProto(fake, pins, timberDarwin, root), {
    ok: true,
    value: `${root}/proto/bin/proto`,
  });
  assert.deepEqual(
    fake.actsOf("download").map((each) => each.url),
    [`https://github.com/moonrepo/proto/releases/download/v0.63.1/${darwin}`],
  );
  assert.deepEqual(commandLines(fake), [extract(darwin)]);
});

test("an asset whose digest differs from the pin's is refused, and no tar runs", async (t) => {
  const fake = machine();
  fake.served.set(protoUrl("0.63.1", x86), new TextEncoder().encode("another asset"));
  const installed = await installProto(fake, pins, timberX64, root);
  assert.equal(installed.ok, false);
  t.assert.snapshot(installed);
  assert.deepEqual(commandLines(fake), []);
  assert.equal(fake.modeOf(`${root}/${x86}`), undefined);
});

test("a download that answers 404 is refused, naming the address", async (t) => {
  const fake = machine();
  fake.served.delete(protoUrl("0.63.1", x86));
  const installed = await installProto(fake, pins, timberX64, root);
  assert.equal(installed.ok, false);
  t.assert.snapshot(installed);
  assert.deepEqual(commandLines(fake), []);
});

test("a tar that exits 2 is refused, naming tar, 2 and its standard error", async (t) => {
  const fake = machine({ tar: { code: 2, stdout: "", stderr: "xz: Cannot exec: No such file\n" } });
  const installed = await installProto(fake, pins, timberX64, root);
  assert.equal(installed.ok, false);
  t.assert.snapshot(installed);
});

test("no program of the setup sees a variable of the action's inputs or its state", async () => {
  const fake = machine();
  await installProto(fake, pins, timberX64, root);
  const ran = fake.actsOf("run");
  assert.ok(ran.length > 0);
  for (const each of ran) {
    const names = Object.keys(each.env);
    assert.deepEqual(
      names.filter((name) => name.startsWith("INPUT_") || name.startsWith("STATE_")),
      [],
    );
    assert.ok(!Object.values(each.env).some((value) => value.includes("ops_ab")));
    assert.equal(each.env.PATH, "/usr/bin:/bin");
  }
});

const checkout = `${root}/checkout`;
const proto = `${root}/proto/bin/proto`;

test("the setup's variables name the run's proto home, its shims and bin first on PATH, and no input", () => {
  const variables = setupVariables(machine().environment(), root);
  assert.equal(variables.PROTO_HOME, `${root}/proto`);
  assert.equal(variables.PATH, `${root}/proto/shims:${root}/proto/bin:/usr/bin:/bin`);
  assert.equal(variables.HOME, "/home/runner");
  assert.deepEqual(
    Object.keys(variables).filter((name) => name.startsWith("INPUT_") || name.startsWith("STATE_")),
    [],
  );
});

test("a checkout with .prototools runs proto install in the checkout with the setup's variables", async () => {
  const fake = machine({ [proto]: { code: 0, stdout: "", stderr: "Installed bun 1.3.0\n" } });
  fake.place(`${checkout}/.prototools`, 'bun = "1.3.0"\n');
  const variables = setupVariables(fake.environment(), root);
  assert.deepEqual(await installPins(fake, proto, checkout, variables), {
    ok: true,
    value: undefined,
  });
  const ran = fake.actsOf("run");
  assert.deepEqual(
    ran.map((each) => [each.program, ...each.args]),
    [[proto, "install"]],
  );
  assert.equal(ran[0]?.cwd, checkout);
  assert.deepEqual(ran[0]?.env, variables);
  assert.ok(fake.printed.includes(`${proto} install`));
  assert.ok(fake.printed.includes("Installed bun 1.3.0"));
});

test("a checkout with no .prototools runs no proto, and says so", async () => {
  const fake = machine();
  const variables = setupVariables(fake.environment(), root);
  assert.deepEqual(await installPins(fake, proto, checkout, variables), {
    ok: true,
    value: undefined,
  });
  assert.deepEqual(fake.actsOf("run"), []);
  assert.ok(fake.printed.some((line) => line.includes("no .prototools")));
});

test("a proto install that exits 1 is refused, naming proto install, 1 and its standard error", async (t) => {
  const fake = machine({
    [proto]: { code: 1, stdout: "", stderr: "Failed to download bun 1.3.0: 503\n" },
  });
  fake.place(`${checkout}/.prototools`, 'bun = "1.3.0"\n');
  const installed = await installPins(
    fake,
    proto,
    checkout,
    setupVariables(fake.environment(), root),
  );
  assert.equal(installed.ok, false);
  t.assert.snapshot(installed);
});
