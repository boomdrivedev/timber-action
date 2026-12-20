import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readRelease, releaseFile } from "./release.ts";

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

test("a release file that is wrong is refused, naming what is wrong", (t) => {
  for (const text of [
    undefined,
    "{",
    "[]",
    JSON.stringify({ timber: "0.18.0", assets: {} }),
    JSON.stringify({ timber: "timber-09E0FCE", assets: {} }),
    JSON.stringify({ timber: "v0.0.0", assets: {} }),
    JSON.stringify({ timber: "v0.18.0", assets: [] }),
    JSON.stringify({ timber: "v0.18.0", assets: { "timber-x86_64-linux.tar.gz": "ABC" } }),
  ]) {
    const read = readRelease(text);
    assert.equal(read.ok, false);
    t.assert.snapshot({ text, read });
  }
});
