import assert from "node:assert/strict";
import { test } from "node:test";
import { askMasks, readCredentials, writeCredentials } from "./credentials.ts";
import { FakeSystem } from "./system.fake.ts";
import { table } from "./table.ts";

test("a value holds the rest of its line, = and all, without its line ending", () => {
  assert.deepEqual(readCredentials("onepassword=ops_ab==\r\n"), {
    ok: true,
    value: [{ name: "onepassword", value: "ops_ab==" }],
  });
});

// Each case is the input credentials, as the runner gives it. A snapshot
// holds the names that a case's credentials give, never their values.
test("the credentials' table of cases, whose snapshots hold no value", (t) => {
  for (const each of table("credentials")) {
    const read = readCredentials(each.text);
    const answer = read.ok
      ? { ok: true, names: read.value.map((credential) => credential.name) }
      : read;
    const snapshot = JSON.stringify({ case: each.name, answer });
    for (const line of each.text.split(/\r?\n/)) {
      const value = line.slice(line.indexOf("=") + 1);
      if (line.includes("=") && value !== "") assert.ok(!snapshot.includes(value), each.name);
    }
    t.assert.snapshot({ case: each.name, answer });
  }
});

test("each credential is a file of its own with mode 0600, and its name maps to its path", async () => {
  const fake = new FakeSystem();
  fake.placeFolder("/run");
  const files = await writeCredentials(
    fake,
    [
      { name: "onepassword", value: "ops_ab" },
      { name: "dash0", value: "dash0_token" },
    ],
    "/run/credentials",
  );
  assert.deepEqual(files, {
    onepassword: "/run/credentials/onepassword",
    dash0: "/run/credentials/dash0",
  });
  assert.equal(fake.modeOf("/run/credentials"), 0o700);
  assert.equal(fake.text("/run/credentials/onepassword"), "ops_ab");
  assert.equal(fake.modeOf("/run/credentials/onepassword"), 0o600);
  assert.equal(fake.text("/run/credentials/dash0"), "dash0_token");
  assert.equal(fake.modeOf("/run/credentials/dash0"), 0o600);
});

test("no credential writes no file and no folder", async () => {
  const fake = new FakeSystem();
  assert.deepEqual(await writeCredentials(fake, [], "/run/credentials"), {});
  assert.deepEqual(fake.acts, []);
});

test("each value, the password and the token are masked, each line of each", () => {
  const fake = new FakeSystem();
  askMasks(
    fake,
    [{ name: "onepassword", value: "ops_ab%" }],
    ["ghs_password", "line one\nline two"],
  );
  assert.deepEqual(fake.printed, [
    "::add-mask::ops_ab%25",
    "::add-mask::ghs_password",
    "::add-mask::line one",
    "::add-mask::line two",
  ]);
});
