import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readRelease, releaseFile } from "./release.ts";
import { table } from "./table.ts";

const digest = "a".repeat(64);
const assets = {
  "timber-x86_64-linux.tar.gz": digest,
  "timber-aarch64-linux.tar.gz": digest,
  "timber-aarch64-darwin.tar.gz": digest,
};

test("main's release file names v0.0.0, no timber release, and is refused", (t) => {
  assert.deepEqual(JSON.parse(readFileSync(releaseFile, "utf8")), {
    timber: "v0.0.0",
    assets: {},
  });
  const read = readRelease(readFileSync(releaseFile, "utf8"));
  assert.equal(read.ok, false);
  t.assert.snapshot(read);
});

test("a release commit's file names its timber release by the tag v<x.y.z>", () => {
  assert.deepEqual(readRelease(JSON.stringify({ timber: "v0.18.0", assets })), {
    ok: true,
    value: { timber: "v0.18.0", assets },
  });
});

test("a fix build's commit names it by its prerelease's tag, timber-<commit>, as it is", () => {
  const linux = {
    "timber-x86_64-linux.tar.gz":
      "79ff030c29153aea05d28353fdfffea67e55a39d5f9eebaadd76256ae518c9b3",
    "timber-aarch64-linux.tar.gz":
      "519ba392d450636ff4c2a76836c372f6ecbb2e361402b9b7cb524b298d1685b2",
  };
  for (const timber of ["timber-8425f0c", "timber-8425f0c85b0cbe0fbd4f1788f49c04921344ad57"]) {
    assert.deepEqual(readRelease(JSON.stringify({ timber, assets: linux })), {
      ok: true,
      value: { timber, assets: linux },
    });
  }
});

test("a tree with no release file is refused", () => {
  assert.deepEqual(readRelease(undefined), {
    ok: false,
    words: "the action's tree holds no release file, action/release.json",
  });
});

// Each case is action/release.json as a tree would hold it.
test("the release file's table of wrong cases", (t) => {
  for (const each of table("release")) {
    const answer = readRelease(each.text);
    assert.equal(answer.ok, false, each.name);
    t.assert.snapshot({ case: each.name, answer });
  }
});
