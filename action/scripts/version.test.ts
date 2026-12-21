import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { digestsOf, pinFindings, renderRelease, timberTag } from "./version.ts";

const bytes = (text: string) => ({ ok: true as const, bytes: new TextEncoder().encode(text) });

test("the pin's timber release is a tag: a version's, the version as its tag, or a fix build's", () => {
  assert.deepEqual(timberTag("v0.18.0"), { ok: true, value: "v0.18.0" });
  assert.deepEqual(timberTag("0.18.0"), { ok: true, value: "v0.18.0" });
  assert.deepEqual(timberTag("timber-09e0fce"), { ok: true, value: "timber-09e0fce" });
  const full = "timber-09e0fceff2c3f40183b7f33409f7201ec5072c39";
  assert.deepEqual(timberTag(full), { ok: true, value: full });
});

test("a timber release of another form, or v0.0.0, is refused", (t) => {
  for (const given of [
    "",
    "0.18",
    "v0.18",
    "release-0.18.0",
    "v0.18.0-rc.1",
    "sluice-09e0fce",
    "timber-09E0FCE",
    "v0.0.0",
    "0.0.0",
  ]) {
    t.assert.snapshot({ given, answer: timberTag(given) });
  }
});

test("a timber release that lacks a Linux asset is refused, naming it", (t) => {
  const refused = digestsOf("v0.13.0", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": { ok: false, answer: "404 Not Found" },
    "timber-aarch64-darwin.tar.gz": bytes("darwin"),
  });
  assert.equal(refused.ok, false);
  t.assert.snapshot(refused);
});

test("a timber release that lacks the darwin asset is refused, naming it", (t) => {
  const refused = digestsOf("timber-09e0fce", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": bytes("aarch64"),
    "timber-aarch64-darwin.tar.gz": { ok: false, answer: "404 Not Found" },
  });
  assert.equal(refused.ok, false);
  t.assert.snapshot(refused);
});

test("a timber release that lacks two assets is refused, naming each", (t) => {
  const refused = digestsOf("v0.13.0", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": { ok: false, answer: "404 Not Found" },
    "timber-aarch64-darwin.tar.gz": { ok: false, answer: "404 Not Found" },
  });
  assert.equal(refused.ok, false);
  t.assert.snapshot(refused);
});

test("a timber release with each of the three assets gives each digest", () => {
  const digests = digestsOf("timber-e6edd1c", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": bytes("aarch64"),
    "timber-aarch64-darwin.tar.gz": bytes("darwin"),
  });
  assert.ok(digests.ok);
  assert.deepEqual(digests.value, {
    "timber-x86_64-linux.tar.gz": createHash("sha256").update("x86_64").digest("hex"),
    "timber-aarch64-linux.tar.gz": createHash("sha256").update("aarch64").digest("hex"),
    "timber-aarch64-darwin.tar.gz": createHash("sha256").update("darwin").digest("hex"),
  });
});

test("the pin's release file", (t) => {
  t.assert.snapshot(
    renderRelease("timber-e6edd1c", {
      "timber-x86_64-linux.tar.gz": "a".repeat(64),
      "timber-aarch64-linux.tar.gz": "b".repeat(64),
      "timber-aarch64-darwin.tar.gz": "c".repeat(64),
    }),
    { serializers: [(text: unknown) => String(text)] },
  );
});

const action = join(import.meta.dirname, "..");
const mainRelease = readFileSync(join(action, "release.json"), "utf8");
const mainManifest = readFileSync(join(action, "package.json"), "utf8");
const x64 = "timber-x86_64-linux.tar.gz";
const arm64 = "timber-aarch64-linux.tar.gz";
const darwin = "timber-aarch64-darwin.tar.gz";
const each = { [x64]: "a".repeat(64), [arm64]: "b".repeat(64), [darwin]: "c".repeat(64) };
const pin = (assets: Record<string, string>, timber = "v0.18.0") =>
  JSON.stringify({ timber, assets });

// The gate's rule over the pin and the manifest, one case for each fault.
const pins: { case: string; release: string | undefined; manifest: string }[] = [
  { case: "main's two files", release: mainRelease, manifest: mainManifest },
  { case: "a release file that is missing", release: undefined, manifest: mainManifest },
  { case: "a release file that is not JSON", release: "{", manifest: mainManifest },
  {
    case: "a timber 0.18.0 that is no tag",
    release: pin(each, "0.18.0"),
    manifest: mainManifest,
  },
  { case: "a timber v0.0.0 with no digest", release: pin({}, "v0.0.0"), manifest: mainManifest },
  {
    case: `no digest of ${arm64}`,
    release: pin({ [x64]: "a".repeat(64), [darwin]: "c".repeat(64) }),
    manifest: mainManifest,
  },
  {
    case: `no digest of ${darwin}`,
    release: pin({ [x64]: "a".repeat(64), [arm64]: "b".repeat(64) }),
    manifest: mainManifest,
  },
  {
    case: "a fourth asset",
    release: pin({ ...each, "timber-x86_64-darwin.tar.gz": "d".repeat(64) }),
    manifest: mainManifest,
  },
  {
    case: "a digest that is not a SHA-256",
    release: pin({ ...each, [arm64]: "ABC" }),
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
