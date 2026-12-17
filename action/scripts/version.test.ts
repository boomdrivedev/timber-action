import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import {
  type Actions,
  actionBreaks,
  digestsOf,
  type Inputs,
  inputsOf,
  majorMove,
  newestTag,
  nextVersion,
  renderRelease,
  timberVersion,
  withVersion,
} from "./version.ts";

const bytes = (text: string) => ({ ok: true as const, bytes: new TextEncoder().encode(text) });
const optional = { required: false };
const required = { required: true };
const before: Inputs = { registry: required, signer: optional, token: optional };
const push: Inputs = {
  checkout: required,
  registry: required,
  "registry-username": optional,
  "registry-password": optional,
};
// The root's action alone, as a release before the push action held it.
const root = (inputs: Inputs): Actions => ({ "action.yml": inputs });
// Both actions, the root's and the push action.
const both = (inputs: Inputs, pushInputs: Inputs): Actions => ({
  "action.yml": inputs,
  "push/action.yml": pushInputs,
});

// The next-version rule, one case for each kind of release.
const cases: {
  case: string;
  previous: { version: string; timber: string; actions: Actions } | undefined;
  timber: string;
  actions: Actions;
  next: string;
}[] = [
  {
    case: "the first release",
    previous: undefined,
    timber: "0.18.0",
    actions: root(before),
    next: "1.0.0",
  },
  {
    case: "an input removed",
    previous: { version: "1.3.0", timber: "0.18.0", actions: root(before) },
    timber: "0.18.0",
    actions: root({ registry: required, token: optional }),
    next: "2.0.0",
  },
  {
    case: "an input made required",
    previous: { version: "1.3.0", timber: "0.18.0", actions: root(before) },
    timber: "0.18.0",
    actions: root({ ...before, signer: required }),
    next: "2.0.0",
  },
  {
    case: "a required input added",
    previous: { version: "1.3.0", timber: "0.18.0", actions: root(before) },
    timber: "0.18.0",
    actions: root({ ...before, cloud: required }),
    next: "2.0.0",
  },
  {
    case: "another timber release",
    previous: { version: "1.2.3", timber: "0.13.0", actions: root(before) },
    timber: "0.14.0",
    actions: root(before),
    next: "1.3.0",
  },
  {
    case: "an optional input added",
    previous: { version: "1.3.0", timber: "0.14.0", actions: root(before) },
    timber: "0.14.0",
    actions: root({ ...before, cloud: optional }),
    next: "1.3.1",
  },
  {
    case: "the push action's first release",
    previous: { version: "1.3.0", timber: "0.18.0", actions: root(before) },
    timber: "0.18.0",
    actions: both(before, { checkout: required, registry: required }),
    next: "1.3.1",
  },
  {
    case: "an input of the push action removed",
    previous: { version: "1.4.0", timber: "0.18.0", actions: both(before, push) },
    timber: "0.18.0",
    actions: both(before, {
      checkout: required,
      registry: required,
      "registry-password": optional,
    }),
    next: "2.0.0",
  },
  {
    case: "a required input added to the push action",
    previous: { version: "1.4.0", timber: "0.18.0", actions: both(before, push) },
    timber: "0.18.0",
    actions: both(before, { ...push, drive: required }),
    next: "2.0.0",
  },
];

test("the next version, case by case", () => {
  for (const each of cases) {
    assert.equal(nextVersion(each.previous, each.timber, each.actions), each.next, each.case);
  }
});

test("each break names its action's metadata file, and a new action breaks nothing", () => {
  assert.deepEqual(actionBreaks(root(before), both(before, push)), []);
  assert.deepEqual(
    actionBreaks(
      both(before, push),
      both({ registry: required, token: optional }, { ...push, drive: required }),
    ),
    [
      "action.yml: the input signer is removed",
      "push/action.yml: the required input drive is added",
    ],
  );
  assert.deepEqual(actionBreaks(both(before, push), root(before)), [
    "push/action.yml: the action is removed",
  ]);
});

test("the newest previous release is the newest tag v<x.y.z>", () => {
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
    "timber-aarch64-darwin.tar.gz": bytes("darwin"),
  });
  assert.equal(refused.ok, false);
  t.assert.snapshot(refused);
});

test("a timber release that lacks the darwin asset is refused, naming it", (t) => {
  const refused = digestsOf("0.13.0", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": bytes("aarch64"),
    "timber-aarch64-darwin.tar.gz": { ok: false, answer: "404 Not Found" },
  });
  assert.equal(refused.ok, false);
  t.assert.snapshot(refused);
});

test("a timber release that lacks two assets is refused, naming each", (t) => {
  const refused = digestsOf("0.13.0", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": { ok: false, answer: "404 Not Found" },
    "timber-aarch64-darwin.tar.gz": { ok: false, answer: "404 Not Found" },
  });
  assert.equal(refused.ok, false);
  t.assert.snapshot(refused);
});

test("a timber release with each of the three assets gives each digest", () => {
  const digests = digestsOf("0.18.0", {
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

test("an action.yml's inputs, and which a caller must give", () => {
  const yml = [
    "name: Timber Apply",
    "inputs:",
    "  registry:",
    "    required: true",
    "  signer:",
    "    default: main",
    "  token:",
    "    required: false",
  ].join("\n");
  assert.deepEqual(inputsOf(yml), { registry: required, signer: optional, token: optional });
});

test("the release commit's release file and package.json", (t) => {
  t.assert.snapshot(
    renderRelease("0.18.0", {
      "timber-x86_64-linux.tar.gz": "a".repeat(64),
      "timber-aarch64-linux.tar.gz": "b".repeat(64),
      "timber-aarch64-darwin.tar.gz": "c".repeat(64),
    }),
    { serializers: [(text: unknown) => String(text)] },
  );
  assert.equal(
    withVersion('{\n  "name": "timber-action",\n  "version": "0.0.0"\n}\n', "1.3.0"),
    '{\n  "name": "timber-action",\n  "version": "1.3.0"\n}\n',
  );
});
