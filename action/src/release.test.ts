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

test("main's release file pins timber's fix build timber-e6edd1c, with a SHA-256 for each of its three assets", () => {
  const read = readRelease(readFileSync(releaseFile, "utf8"));
  assert.ok(read.ok);
  assert.equal(read.value.timber, "timber-e6edd1c");
  assert.deepEqual(read.value.assets, {
    "timber-x86_64-linux.tar.gz":
      "819848ed94ce654befbaaf2345b8a277a55ab4b4252422d61662157bbc0a139a",
    "timber-aarch64-linux.tar.gz":
      "b72b106ecceb8cb0b3fed1df3791cbd7163b812d6c07f2078c68aea2cd529b53",
    "timber-aarch64-darwin.tar.gz":
      "9316a89760e14154e77a056161c62531f8741793d1afb0b3e00b76140abe64cc",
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
