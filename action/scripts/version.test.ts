import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  digestsOf,
  majorMove,
  newestTag,
  pinFindings,
  renderRelease,
  timberVersion,
} from "./version.ts";

const bytes = (text: string) => ({ ok: true as const, bytes: new TextEncoder().encode(text) });

test("the newest release is the newest tag v<x.y.z>", () => {
  assert.equal(
    newestTag(["v1.2.3", "v1.10.0", "v1.9.9", "v2", "v3.0.0-rc.1", "other", ""]),
    "v1.10.0",
  );
  assert.equal(newestTag(["v1", ""]), undefined);
});

// The major tag's rule, one case for each kind of publish and its refusal.
const publishes: { case: string; tag: string; published: string[] }[] = [
  { case: "the first release published", tag: "v1.0.0", published: [] },
  { case: "a newer minor published", tag: "v1.3.0", published: ["v1.2.3", "v1.3.0"] },
  {
    case: "an older release published after a newer one",
    tag: "v1.2.4",
    published: ["v1.3.0", "v1.2.4", "v1.2.3"],
  },
  {
    case: "a newer release of another major published",
    tag: "v1.3.0",
    published: ["v2.0.0", "v1.3.0", "v1.2.3", "nightly"],
  },
  { case: "the tag beta", tag: "beta", published: ["v1.3.0"] },
];

test("the major tag's move on a publish, case by case", (t) => {
  t.assert.snapshot(
    Object.fromEntries(publishes.map((each) => [each.case, majorMove(each.tag, each.published)])),
  );
});

test("a timber version that is not <major>.<minor>.<patch> is refused", (t) => {
  assert.deepEqual(timberVersion("0.18.0"), { ok: true, value: "0.18.0" });
  t.assert.snapshot(timberVersion("v0.18.0"));
});

test("a timber release that lacks a Linux asset is refused, naming it", (t) => {
  const refused = digestsOf("0.13.0", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": { ok: false, answer: "404 Not Found" },
  });
  assert.equal(refused.ok, false);
  t.assert.snapshot(refused);
});

test("a timber release with both Linux assets gives each digest", () => {
  const digests = digestsOf("0.18.0", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": bytes("aarch64"),
  });
  assert.ok(digests.ok);
  assert.match(digests.value["timber-x86_64-linux.tar.gz"], /^[0-9a-f]{64}$/);
  assert.notEqual(
    digests.value["timber-x86_64-linux.tar.gz"],
    digests.value["timber-aarch64-linux.tar.gz"],
  );
});

test("the pin's release file", (t) => {
  t.assert.snapshot(
    renderRelease("0.18.0", {
      "timber-x86_64-linux.tar.gz": "a".repeat(64),
      "timber-aarch64-linux.tar.gz": "b".repeat(64),
    }),
    { serializers: [(text: unknown) => String(text)] },
  );
});

const action = join(import.meta.dirname, "..");
const mainRelease = readFileSync(join(action, "release.json"), "utf8");
const mainManifest = readFileSync(join(action, "package.json"), "utf8");
const x64 = "timber-x86_64-linux.tar.gz";
const arm64 = "timber-aarch64-linux.tar.gz";
const pin = (assets: Record<string, string>, timber = "0.18.0") =>
  JSON.stringify({ timber, assets });

// The gate's rule over the pin and the manifest, one case for each fault.
const pins: { case: string; release: string | undefined; manifest: string }[] = [
  { case: "main's two files", release: mainRelease, manifest: mainManifest },
  { case: "a release file that is missing", release: undefined, manifest: mainManifest },
  { case: "a release file that is not JSON", release: "{", manifest: mainManifest },
  {
    case: "a timber v0.18.0",
    release: pin({ [x64]: "a".repeat(64), [arm64]: "b".repeat(64) }, "v0.18.0"),
    manifest: mainManifest,
  },
  { case: "a timber 0.0.0 with no digest", release: pin({}, "0.0.0"), manifest: mainManifest },
  {
    case: `no digest of ${arm64}`,
    release: pin({ [x64]: "a".repeat(64) }),
    manifest: mainManifest,
  },
  {
    case: "a third asset",
    release: pin({
      [x64]: "a".repeat(64),
      [arm64]: "b".repeat(64),
      "timber-x86_64-darwin.tar.gz": "c".repeat(64),
    }),
    manifest: mainManifest,
  },
  {
    case: "a digest that is not a SHA-256",
    release: pin({ [x64]: "a".repeat(64), [arm64]: "ABC" }),
    manifest: mainManifest,
  },
  {
    case: 'a manifest that names "version": "1.1.0"',
    release: mainRelease,
    manifest: JSON.stringify({ ...JSON.parse(mainManifest), version: "1.1.0" }),
  },
];

test("what the gate finds wrong with the pin, case by case", (t) => {
  assert.deepEqual(pinFindings(mainRelease, mainManifest), [], "main's two files");
  t.assert.snapshot(
    Object.fromEntries(pins.map((each) => [each.case, pinFindings(each.release, each.manifest)])),
  );
});
