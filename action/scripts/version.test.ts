import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { digestsOf, pinFindings, renderRelease, timberTag } from "./version.ts";

const bytes = (text: string) => ({ ok: true as const, bytes: new TextEncoder().encode(text) });
const notFound = { ok: false as const, answer: "404 Not Found" };
const digest = (text: string) => createHash("sha256").update(text).digest("hex");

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

test("a version's release that lacks a Linux asset is refused, naming it", (t) => {
  const refused = digestsOf("v0.13.0", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": notFound,
    "timber-aarch64-darwin.tar.gz": bytes("darwin"),
  });
  assert.equal(refused.ok, false);
  t.assert.snapshot(refused);
});

test("a version's release that lacks the darwin asset is refused, naming it", (t) => {
  const refused = digestsOf("v0.13.0", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": bytes("aarch64"),
    "timber-aarch64-darwin.tar.gz": notFound,
  });
  assert.equal(refused.ok, false);
  t.assert.snapshot(refused);
});

test("a version's release that lacks two assets is refused, naming each", (t) => {
  const refused = digestsOf("v0.13.0", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": notFound,
    "timber-aarch64-darwin.tar.gz": notFound,
  });
  assert.equal(refused.ok, false);
  t.assert.snapshot(refused);
});

test("a version's release with each of the three assets gives each digest", () => {
  const digests = digestsOf("v0.18.0", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": bytes("aarch64"),
    "timber-aarch64-darwin.tar.gz": bytes("darwin"),
  });
  assert.deepEqual(digests, {
    ok: true,
    value: {
      "timber-x86_64-linux.tar.gz": digest("x86_64"),
      "timber-aarch64-linux.tar.gz": digest("aarch64"),
      "timber-aarch64-darwin.tar.gz": digest("darwin"),
    },
  });
});

test("a fix build gives the digest of each archive it holds, and leaves out the darwin one where it answers 404", () => {
  const digests = digestsOf("timber-09e0fce", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": bytes("aarch64"),
    "timber-aarch64-darwin.tar.gz": notFound,
  });
  assert.deepEqual(digests, {
    ok: true,
    value: {
      "timber-x86_64-linux.tar.gz": digest("x86_64"),
      "timber-aarch64-linux.tar.gz": digest("aarch64"),
    },
  });
});

test("a fix build that lacks a Linux archive, that has no prerelease, or whose download fails other than 404, is refused", (t) => {
  const noArm64 = digestsOf("timber-09e0fce", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": notFound,
    "timber-aarch64-darwin.tar.gz": bytes("darwin"),
  });
  const none = digestsOf("timber-0000000", {
    "timber-x86_64-linux.tar.gz": notFound,
    "timber-aarch64-linux.tar.gz": notFound,
    "timber-aarch64-darwin.tar.gz": notFound,
  });
  const failed = digestsOf("timber-09e0fce", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": { ok: false, answer: "503 Service Unavailable" },
    "timber-aarch64-darwin.tar.gz": notFound,
  });
  for (const refused of [noArm64, none, failed]) assert.equal(refused.ok, false);
  t.assert.snapshot({ noArm64, none, failed });
});

test("the pin's release file, a version's with each of the three assets", (t) => {
  t.assert.snapshot(
    renderRelease("v0.18.0", {
      "timber-x86_64-linux.tar.gz": "a".repeat(64),
      "timber-aarch64-linux.tar.gz": "b".repeat(64),
      "timber-aarch64-darwin.tar.gz": "c".repeat(64),
    }),
    { serializers: [(text: unknown) => String(text)] },
  );
});

test("the pin's release file, a fix build's with the archives it holds", (t) => {
  t.assert.snapshot(
    renderRelease("timber-09e0fce", {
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
const darwin = "timber-aarch64-darwin.tar.gz";
const pin = (assets: Record<string, string>, timber = "v0.18.0") =>
  JSON.stringify({ timber, assets });

// The gate's rule over the pin and the manifest, one case for each fault.
const pins: { case: string; release: string | undefined; manifest: string }[] = [
  { case: "main's two files", release: mainRelease, manifest: mainManifest },
  { case: "a release file that is missing", release: undefined, manifest: mainManifest },
  { case: "a release file that is not JSON", release: "{", manifest: mainManifest },
  {
    case: "a timber 0.18.0 that is no tag",
    release: pin({ [x64]: "a".repeat(64), [arm64]: "b".repeat(64) }, "0.18.0"),
    manifest: mainManifest,
  },
  { case: "a timber v0.0.0 with no digest", release: pin({}, "v0.0.0"), manifest: mainManifest },
  {
    case: `a version with no digest of ${arm64}`,
    release: pin({ [x64]: "a".repeat(64), [darwin]: "c".repeat(64) }),
    manifest: mainManifest,
  },
  {
    case: `a version with no digest of ${darwin}`,
    release: pin({ [x64]: "a".repeat(64), [arm64]: "b".repeat(64) }),
    manifest: mainManifest,
  },
  {
    case: `a fix build with no digest of ${arm64}`,
    release: pin({ [x64]: "a".repeat(64) }, "timber-09e0fce"),
    manifest: mainManifest,
  },
  {
    case: `a fix build with the digest of ${darwin}`,
    release: pin(
      { [x64]: "a".repeat(64), [arm64]: "b".repeat(64), [darwin]: "c".repeat(64) },
      "timber-09e0fce",
    ),
    manifest: mainManifest,
  },
  {
    case: "an asset the action does not install",
    release: pin({
      [x64]: "a".repeat(64),
      [arm64]: "b".repeat(64),
      [darwin]: "c".repeat(64),
      "timber-x86_64-darwin.tar.gz": "d".repeat(64),
    }),
    manifest: mainManifest,
  },
  {
    case: "a digest that is not a SHA-256",
    release: pin({ [x64]: "a".repeat(64), [arm64]: "ABC", [darwin]: "c".repeat(64) }),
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
