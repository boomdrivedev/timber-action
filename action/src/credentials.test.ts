import assert from "node:assert/strict";
import { test } from "node:test";
import { readCredentials } from "./credentials.ts";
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
