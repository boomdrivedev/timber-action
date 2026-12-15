import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readShellPins, shellPinsFile } from "./shell-pins.ts";

const digest = "a".repeat(64);
const good = {
  nix: { version: "2.36.1", tarballs: { "x86_64-linux": digest, "aarch64-linux": digest } },
  devenv: {
    version: "2.4.0",
    revision: "b".repeat(40),
    narHash: "sha256-MCSbrGsgWXod/Qzk4v5tYO/fev1d5OcEGZ2vzVAvMfQ=",
  },
};

test("the tree's shell's pins name Nix and devenv with their digests", () => {
  const read = readShellPins(readFileSync(shellPinsFile, "utf8"));
  assert.equal(read.ok, true);
});

test("a shell's pins that are wrong are refused, naming the file and the key", (t) => {
  for (const text of [
    undefined,
    "{",
    "[]",
    JSON.stringify({ ...good, devenv: { ...good.devenv, version: "v2.4.0" } }),
    JSON.stringify({ ...good, nix: { ...good.nix, tarballs: { "x86_64-linux": digest } } }),
    JSON.stringify({
      ...good,
      nix: { ...good.nix, tarballs: { ...good.nix.tarballs, "x86_64-linux": "ABC" } },
    }),
    JSON.stringify({ ...good, devenv: { ...good.devenv, revision: "v2.4.0" } }),
    JSON.stringify({ ...good, devenv: { ...good.devenv, narHash: `sha256:${"a".repeat(64)}` } }),
  ]) {
    const read = readShellPins(text);
    assert.equal(read.ok, false);
    t.assert.snapshot({ text, read });
  }
});
