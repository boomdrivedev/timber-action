import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readRelease, releaseFile } from "./release.ts";

const digest = "a".repeat(64);

test("main's release file names no timber release, and is refused", (t) => {
  const read = readRelease(readFileSync(releaseFile, "utf8"));
  assert.equal(read.ok, false);
  t.assert.snapshot(read);
});

test("a release commit's file names its timber release and digests", () => {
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
    JSON.stringify({ timber: "0.18.0", assets: [] }),
    JSON.stringify({ timber: "0.18.0", assets: { "timber-x86_64-linux.tar.gz": "ABC" } }),
  ]) {
    const read = readRelease(text);
    assert.equal(read.ok, false);
    t.assert.snapshot({ text, read });
  }
});
