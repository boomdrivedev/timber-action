import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readSetupPins, setupPinsFile } from "./setup-pins.ts";

const digest = "a".repeat(64);
const x86 = "proto_cli-x86_64-unknown-linux-gnu.tar.xz";
const arm = "proto_cli-aarch64-unknown-linux-gnu.tar.xz";
const darwin = "proto_cli-aarch64-apple-darwin.tar.xz";
const good = {
  proto: { version: "0.63.1", assets: { [x86]: digest, [arm]: digest, [darwin]: digest } },
};

test("the tree's setups' pins name proto's release with its digests", () => {
  const read = readSetupPins(readFileSync(setupPinsFile, "utf8"));
  assert.equal(read.ok, true);
});

test("pins of each of proto's three assets are read, each by its name", () => {
  assert.deepEqual(readSetupPins(JSON.stringify(good)), { ok: true, value: good });
});

test("setups' pins that are wrong are refused, naming the file and the key", (t) => {
  for (const text of [
    undefined,
    "{",
    "[]",
    JSON.stringify({}),
    JSON.stringify({ proto: { ...good.proto, version: "latest" } }),
    JSON.stringify({ proto: { ...good.proto, assets: { [x86]: digest } } }),
    JSON.stringify({ proto: { ...good.proto, assets: { [x86]: digest, [arm]: digest } } }),
    JSON.stringify({ proto: { ...good.proto, assets: { ...good.proto.assets, [x86]: "ABC" } } }),
  ]) {
    const read = readSetupPins(text);
    assert.equal(read.ok, false);
    t.assert.snapshot({ text, read });
  }
});
