import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { noRelease, readRelease, releaseFile } from "./release.ts";
import { table } from "./table.ts";

const digest = "a".repeat(64);
const linux = { "timber-x86_64-linux.tar.gz": digest, "timber-aarch64-linux.tar.gz": digest };
const assets = { ...linux, "timber-aarch64-darwin.tar.gz": digest };

test("main's release file pins timber's fix build timber-09e0fce, with a SHA-256 for both Linux assets", () => {
  const read = readRelease(readFileSync(releaseFile, "utf8"));
  assert.ok(read.ok);
  assert.equal(read.value.timber, "timber-09e0fce");
  assert.deepEqual(read.value.assets, {
    "timber-x86_64-linux.tar.gz":
      "677292b3c530820a3411ed0bc13b8bab1e55b1316efdac8ed06daf728bc18bcc",
    "timber-aarch64-linux.tar.gz":
      "a4480cdb7d68f66544e67a629c1f193d53c7e103d03c730b4e72a08830bbd704",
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
  for (const timber of ["timber-09e0fce", "timber-09e0fceff2c3f40183b7f33409f7201ec5072c39"]) {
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
