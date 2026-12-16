import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readRelease, releaseFile } from "./release.ts";

const digest = "a".repeat(64);

test("main's release file pins timber 0.18.0, with a SHA-256 for both Linux assets", () => {
  const read = readRelease(readFileSync(releaseFile, "utf8"));
  assert.ok(read.ok);
  assert.equal(read.value.timber, "0.18.0");
  assert.deepEqual(Object.keys(read.value.assets).sort(), [
    "timber-aarch64-linux.tar.gz",
    "timber-x86_64-linux.tar.gz",
  ]);
  for (const each of Object.values(read.value.assets)) assert.match(each, /^[0-9a-f]{64}$/);
});

test("a release file names its timber release and digests", () => {
  const text = JSON.stringify({
    timber: "0.18.0",
    assets: { "timber-x86_64-linux.tar.gz": digest, "timber-aarch64-linux.tar.gz": digest },
  });
  assert.deepEqual(readRelease(text), {
    ok: true,
    value: {
      timber: "0.18.0",
      assets: { "timber-x86_64-linux.tar.gz": digest, "timber-aarch64-linux.tar.gz": digest },
    },
  });
});

test("a release file that is wrong is refused, naming what is wrong", (t) => {
  for (const text of [
    undefined,
    "{",
    "[]",
    JSON.stringify({ timber: "v0.18.0", assets: {} }),
    JSON.stringify({ timber: "0.0.0", assets: {} }),
    JSON.stringify({ timber: "0.18.0", assets: [] }),
    JSON.stringify({ timber: "0.18.0", assets: { "timber-x86_64-linux.tar.gz": "ABC" } }),
  ]) {
    const read = readRelease(text);
    assert.equal(read.ok, false);
    t.assert.snapshot({ text, read });
  }
});
