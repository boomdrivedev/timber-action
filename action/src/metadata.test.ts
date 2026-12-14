// What GitHub's Marketplace reads of the action: its one metadata file at
// the tree's root, its unique name, its one-line description and its
// branding (marketplace-action), so an edit that breaks the listing fails
// before a release.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";

const metadata = parse(
  readFileSync(join(import.meta.dirname, "..", "..", "action.yml"), "utf8"),
) as Record<string, unknown>;

test("the action is listed as Timber Apply", () => {
  assert.equal(metadata.name, "Timber Apply");
});

test("the description is one line that names the apply of a timber environment and the publish of a landing", () => {
  const description = metadata.description;
  assert.equal(typeof description, "string");
  assert.doesNotMatch(description as string, /[\r\n]/);
  assert.match(description as string, /timber environment/);
  assert.match(description as string, /landing/);
});

test("the input drive is not required, and defaults to empty", () => {
  const inputs = metadata.inputs as Record<string, Record<string, unknown>>;
  assert.equal(inputs.drive?.required, false);
  assert.equal(inputs.drive?.default, "");
});

test("the branding is layers in orange", () => {
  assert.deepEqual(metadata.branding, { icon: "layers", color: "orange" });
});
