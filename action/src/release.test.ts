import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { noRelease, readRelease, releaseFile } from "./release.ts";
import { table } from "./table.ts";

const digest = "a".repeat(64);
const assets = {
  "timber-x86_64-linux.tar.gz": digest,
  "timber-aarch64-linux.tar.gz": digest,
  "timber-aarch64-darwin.tar.gz": digest,
};

test("main's release file pins timber's release v0.24.6, with a SHA-256 for each of its three assets", () => {
  const read = readRelease(readFileSync(releaseFile, "utf8"));
  assert.ok(read.ok);
  assert.equal(read.value.timber, "v0.24.6");
  assert.deepEqual(read.value.assets, {
    "timber-x86_64-linux.tar.gz":
      "c415754f6e1e2473c298b1cd7e19e9e51fe7771e5ff82d3e40d9971f8c3c8c04",
    "timber-aarch64-linux.tar.gz":
      "10eb9bcfcfc7b804ec4d55e6b74256d09a9684b85b8dee9dddde871e4a9b836a",
    "timber-aarch64-darwin.tar.gz":
      "e68a453fcb7aa0a76bc0a0dfa5a458dab517a11a159610c17798cb4b06ab21cb",
  });
});

test("v0.0.0 names no timber release, and is refused", (t) => {
  const read = readRelease(JSON.stringify({ timber: noRelease, assets: {} }));
  assert.equal(read.ok, false);
  t.assert.snapshot(read);
});

test("a release file names a version's timber release by its tag v<x.y.z>", () => {
  assert.deepEqual(readRelease(JSON.stringify({ timber: "v0.18.0", assets })), {
    ok: true,
    value: { timber: "v0.18.0", assets },
  });
});

test("a release file names a fix build by its prerelease's tag, timber-<commit>, as it is", () => {
  for (const timber of ["timber-e6edd1c", "timber-e6edd1cd901a87138f69888de83119ecf5c74615"]) {
    assert.deepEqual(readRelease(JSON.stringify({ timber, assets })), {
      ok: true,
      value: { timber, assets },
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
