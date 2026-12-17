import assert from "node:assert/strict";
import { test } from "node:test";
import { assetFor, assets } from "./machine.ts";

test("a Linux runner on X64 takes the x86_64 asset", () => {
  assert.deepEqual(assetFor("Linux", "X64"), { ok: true, value: "timber-x86_64-linux.tar.gz" });
});

test("a Linux runner on ARM64 takes the aarch64 asset", () => {
  assert.deepEqual(assetFor("Linux", "ARM64"), { ok: true, value: "timber-aarch64-linux.tar.gz" });
});

test("a macOS runner on ARM64 takes the darwin asset", () => {
  assert.deepEqual(assetFor("macOS", "ARM64"), {
    ok: true,
    value: "timber-aarch64-darwin.tar.gz",
  });
});

test("the assets the action installs are the three runners' own", () => {
  assert.deepEqual(assets, [
    "timber-x86_64-linux.tar.gz",
    "timber-aarch64-linux.tar.gz",
    "timber-aarch64-darwin.tar.gz",
  ]);
});

test("any other runner is refused, naming its system and machine", (t) => {
  for (const [system, machine] of [
    ["macOS", "X64"],
    ["Windows", "X64"],
    ["Linux", "ARM"],
    [undefined, undefined],
    ["", ""],
  ] as const) {
    const asset = assetFor(system, machine);
    assert.equal(asset.ok, false);
    t.assert.snapshot({ system, machine, asset });
  }
});
