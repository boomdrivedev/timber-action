// What GitHub's Marketplace reads of the action: its one metadata file at
// the tree's root, its unique name, its one-line description and its
// branding (marketplace-action), so an edit that breaks the listing fails
// before a release. The tree's one other action, push/action.yml, which
// the Marketplace does not list, is read here too
// (timbers-action-pushes-a-checks-jobs-cache-entries).

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";

const tree = join(import.meta.dirname, "..", "..");
const read = (path: string) =>
  parse(readFileSync(join(tree, path), "utf8")) as Record<string, unknown>;
const metadata = read("action.yml");
const push = read("push/action.yml");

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

test("the action declares no input registry, and the push still requires its own", () => {
  assert.equal(Object.hasOwn(metadata.inputs as object, "registry"), false);
  const inputs = push.inputs as Record<string, Record<string, unknown>>;
  assert.equal(inputs.registry?.required, true);
});

test("GitHub's registry: the root action's github-token is not required and is the job's own token", () => {
  const inputs = metadata.inputs as Record<string, Record<string, unknown>>;
  assert.equal(inputs["github-token"]?.required, false);
  assert.equal(inputs["github-token"]?.default, "${{ github.token }}");
  assert.equal(Object.hasOwn(push.inputs as object, "github-token"), false);
});

test("the branding is layers in orange", () => {
  assert.deepEqual(metadata.branding, { icon: "layers", color: "orange" });
});

test("the push action's checkout and registry are required", () => {
  const inputs = push.inputs as Record<string, Record<string, unknown>>;
  assert.equal(inputs.checkout?.required, true);
  assert.equal(inputs.registry?.required, true);
});

test("the push action logs in as the run's actor with the job's own token by default", () => {
  const inputs = push.inputs as Record<string, Record<string, unknown>>;
  assert.equal(inputs["registry-username"]?.required, false);
  assert.equal(inputs["registry-username"]?.default, "${{ github.actor }}");
  assert.equal(inputs["registry-password"]?.required, false);
  assert.equal(inputs["registry-password"]?.default, "${{ github.token }}");
});

test("the push action's main and post name files of the tree, from push/", () => {
  const runs = push.runs as Record<string, unknown>;
  assert.equal(runs.using, "node24");
  assert.equal(runs.main, "../action/src/cache-main.ts");
  assert.equal(runs.post, "../action/src/post.ts");
  for (const step of [runs.main, runs.post]) {
    assert.ok(existsSync(join(tree, "push", step as string)), String(step));
  }
});

// Folders that hold no file of the tree: git's, the dev dependencies', the
// shell's and moon's.
const outside = new Set([".git", "node_modules", ".devenv", ".moon"]);

function metadataFiles(folder: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (outside.has(entry.name)) continue;
    const path = join(folder, entry.name);
    if (entry.isDirectory()) found.push(...metadataFiles(path));
    else if (entry.name === "action.yml" || entry.name === "action.yaml") {
      found.push(relative(tree, path));
    }
  }
  return found;
}

test("the tree holds action.yml and push/action.yml, and no other action metadata file", () => {
  assert.deepEqual(metadataFiles(tree).sort(), ["action.yml", "push/action.yml"]);
});
