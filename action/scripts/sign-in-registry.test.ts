import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { proofWorkflow, readLog, readSettings, staging } from "./sign-in-registry.ts";

const named = {
  TIMBER_TOOLS_SIGN_IN_REPOSITORY: "acme/proof",
  TIMBER_TOOLS_SIGN_IN_REGISTRY: "ghcr.io/acme-inc/shop",
  TIMBER_TOOLS_SIGN_IN_TOKEN: "/run/token",
};
const settings = Object.keys(named) as (keyof typeof named)[];

test("each setting that is missing or of no form is named, and no other", () => {
  const none = readSettings({});
  assert.ok(!none.ok);
  for (const setting of settings) assert.ok(none.words.includes(setting), none.words);
  for (const [setting, value] of [
    ["TIMBER_TOOLS_SIGN_IN_REPOSITORY", "acme"],
    ["TIMBER_TOOLS_SIGN_IN_REPOSITORY", "acme/proof/more"],
    ["TIMBER_TOOLS_SIGN_IN_REGISTRY", "ghcr.io"],
    ["TIMBER_TOOLS_SIGN_IN_REGISTRY", "https://ghcr.io/acme-inc/shop"],
    ["TIMBER_TOOLS_SIGN_IN_TOKEN", " "],
  ] as const) {
    const refused = readSettings({ ...named, [setting]: value });
    assert.ok(!refused.ok, value);
    assert.deepEqual(
      settings.filter((each) => refused.words.includes(each)),
      [setting],
    );
  }
  assert.deepEqual(readSettings(named), {
    ok: true,
    value: {
      repository: "acme/proof",
      registry: "ghcr.io/acme-inc/shop",
      tokenFile: "/run/token",
    },
  });
});

const commit = "c1".repeat(20);

test("the workflow made from the README holds the commit, TIMBER_CLOUD and no registry line", () => {
  const readme = readFileSync(join(import.meta.dirname, "..", "..", "README.md"), "utf8");
  const made = proofWorkflow(readme, commit);
  assert.ok(made.ok, made.ok ? "" : made.words);
  assert.ok(made.value.startsWith("name: timber\n"));
  assert.ok(made.value.includes(`- uses: boomdrivedev/timber-action@${commit}\n`));
  assert.ok(made.value.includes(`    env:\n      TIMBER_CLOUD: ${staging}\n    steps:\n`));
  assert.doesNotMatch(made.value, /registry:/);
  assert.doesNotMatch(made.value, /@v\d/);
});

test("a README whose workflow names a registry, or holds none, is refused", () => {
  const step =
    "    steps:\n      - uses: boomdrivedev/timber-action@v2\n        with:\n          registry: r\n";
  assert.equal(proofWorkflow(`\`\`\`yaml\n${step}\`\`\`\n`, commit).ok, false);
  assert.equal(proofWorkflow("no workflow\n", commit).ok, false);
});

/** A job's log, as GitHub serves it, whose publish answers these components. */
function logOf(components: unknown[]): string {
  const answer = { answer: "ok", value: { components }, drive: "d1" };
  return [
    "\uFEFF2026-12-22T10:00:00.0000000Z ##[group]Run boomdrivedev/timber-action",
    "2026-12-22T10:00:01.0000000Z timber publish abc --branch main --drive d1 --json",
    ...JSON.stringify(answer, null, 2)
      .split("\n")
      .map((line) => `2026-12-22T10:00:02.0000000Z ${line}`),
    "2026-12-22T10:00:03.0000000Z timber follow 0.1.1 --component proof",
    "2026-12-22T10:00:03.0000000Z {}",
  ].join("\n");
}
const versionIn = (profile: string) => ({
  component: "proof",
  answer: "ok",
  value: { published: "version", version: "0.1.1", store: { seam: "store", profile } },
});
const registry = "ghcr.io/acme-inc/shop";

test("a log whose publish names the sign-in's store passes, naming the version", () => {
  assert.deepEqual(readLog(logOf([versionIn(`registry ${registry}`)]), registry), {
    ok: true,
    value: "0.1.1",
  });
});

test("a log whose publish names another store fails naming both", () => {
  const read = readLog(logOf([versionIn("registry ghcr.io/other/shop")]), registry);
  assert.ok(!read.ok);
  assert.ok(read.words.includes("registry ghcr.io/other/shop"), read.words);
  assert.ok(read.words.includes(`registry ${registry}`), read.words);
});

test("a log with no publish, or whose publish names no version, fails", () => {
  const unchanged = { component: "proof", answer: "ok", value: { published: "unchanged" } };
  for (const log of ["", "timber publish abc\nthread panicked\n", logOf([unchanged])])
    assert.equal(readLog(log, registry).ok, false);
});
