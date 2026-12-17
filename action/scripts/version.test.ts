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
  previousTimber,
  renderRelease,
  timberTag,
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
    timber: "v0.18.0",
    actions: root(before),
    next: "1.0.0",
  },
  {
    case: "an input removed",
    previous: { version: "1.3.0", timber: "v0.18.0", actions: root(before) },
    timber: "v0.18.0",
    actions: root({ registry: required, token: optional }),
    next: "2.0.0",
  },
  {
    case: "an input made required",
    previous: { version: "1.3.0", timber: "v0.18.0", actions: root(before) },
    timber: "v0.18.0",
    actions: root({ ...before, signer: required }),
    next: "2.0.0",
  },
  {
    case: "a required input added",
    previous: { version: "1.3.0", timber: "v0.18.0", actions: root(before) },
    timber: "v0.18.0",
    actions: root({ ...before, cloud: required }),
    next: "2.0.0",
  },
  {
    case: "another timber release",
    previous: { version: "1.2.3", timber: "v0.13.0", actions: root(before) },
    timber: "v0.14.0",
    actions: root(before),
    next: "1.3.0",
  },
  {
    case: "an optional input added",
    previous: { version: "1.3.0", timber: "v0.14.0", actions: root(before) },
    timber: "v0.14.0",
    actions: root({ ...before, cloud: optional }),
    next: "1.3.1",
  },
  {
    case: "the push action's first release",
    previous: { version: "1.3.0", timber: "v0.18.0", actions: root(before) },
    timber: "v0.18.0",
    actions: both(before, { checkout: required, registry: required }),
    next: "1.3.1",
  },
  {
    case: "an input of the push action removed",
    previous: { version: "1.4.0", timber: "v0.18.0", actions: both(before, push) },
    timber: "v0.18.0",
    actions: both(before, {
      checkout: required,
      registry: required,
      "registry-password": optional,
    }),
    next: "2.0.0",
  },
  {
    case: "a required input added to the push action",
    previous: { version: "1.4.0", timber: "v0.18.0", actions: both(before, push) },
    timber: "v0.18.0",
    actions: both(before, { ...push, drive: required }),
    next: "2.0.0",
  },
];

test("the next version, case by case", () => {
  for (const each of cases) {
    assert.equal(nextVersion(each.previous, each.timber, each.actions), each.next, each.case);
  }
});

const sha = (letter: string) => letter.repeat(64);
// v1.0.2's release file, which names the version and not its tag.
const v102 = JSON.stringify({
  timber: "0.18.0",
  assets: {
    "timber-x86_64-linux.tar.gz": sha("a"),
    "timber-aarch64-linux.tar.gz": sha("b"),
    "timber-aarch64-darwin.tar.gz": sha("c"),
  },
});

test("a previous release's file names its timber release's tag, in either form", (t) => {
  assert.deepEqual(previousTimber(v102), { ok: true, value: "v0.18.0" });
  assert.deepEqual(previousTimber(JSON.stringify({ timber: "v0.19.0", assets: {} })), {
    ok: true,
    value: "v0.19.0",
  });
  assert.deepEqual(previousTimber(JSON.stringify({ timber: "timber-8425f0c", assets: {} })), {
    ok: true,
    value: "timber-8425f0c",
  });
  t.assert.snapshot(
    ["{", JSON.stringify({ timber: "0.0.0", assets: {} }), JSON.stringify({ timber: "0.18" })].map(
      (text) => ({ text, answer: previousTimber(text) }),
    ),
  );
});

test("the same timber after v1.0.2, whose file names the version, moves the patch", () => {
  const previous = previousTimber(v102);
  assert.ok(previous.ok);
  const actions = root(before);
  const after = { version: "1.0.2", timber: previous.value, actions };
  assert.equal(nextVersion(after, "v0.18.0", actions), "1.0.3");
  assert.equal(nextVersion(after, "v0.19.0", actions), "1.1.0");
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

test("the timber release a run names is its tag: a version, a version's tag or a fix build's", () => {
  assert.deepEqual(timberTag("0.18.0"), { ok: true, value: "v0.18.0" });
  assert.deepEqual(timberTag("v0.18.0"), { ok: true, value: "v0.18.0" });
  assert.deepEqual(timberTag("timber-8425f0c"), { ok: true, value: "timber-8425f0c" });
  const full = "timber-8425f0c85b0cbe0fbd4f1788f49c04921344ad57";
  assert.deepEqual(timberTag(full), { ok: true, value: full });
});

test("a timber release of any other form, or v0.0.0, is refused, naming it", (t) => {
  t.assert.snapshot(
    [
      "",
      "0.18",
      "v0.18",
      "0.0.0",
      "v0.0.0",
      "v0.18.0-rc.1",
      "sluice-8425f0c",
      "timber-8425F0C",
    ].map((given) => ({ given, answer: timberTag(given) })),
  );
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
  const refused = digestsOf("v0.13.0", {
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
  const digests = digestsOf("v0.18.0", {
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

test("a fix build gives the digest of each archive it holds, and leaves out each that answers 404", () => {
  const digests = digestsOf("timber-8425f0c", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": bytes("aarch64"),
    "timber-aarch64-darwin.tar.gz": { ok: false, answer: "404 Not Found" },
  });
  assert.deepEqual(digests, {
    ok: true,
    value: {
      "timber-x86_64-linux.tar.gz": createHash("sha256").update("x86_64").digest("hex"),
      "timber-aarch64-linux.tar.gz": createHash("sha256").update("aarch64").digest("hex"),
    },
  });
});

test("a fix build whose download fails other than 404, or that holds no archive, is refused", (t) => {
  const failed = digestsOf("timber-8425f0c", {
    "timber-x86_64-linux.tar.gz": bytes("x86_64"),
    "timber-aarch64-linux.tar.gz": { ok: false, answer: "503 Service Unavailable" },
    "timber-aarch64-darwin.tar.gz": { ok: false, answer: "404 Not Found" },
  });
  const none = digestsOf("timber-0000000", {
    "timber-x86_64-linux.tar.gz": { ok: false, answer: "404 Not Found" },
    "timber-aarch64-linux.tar.gz": { ok: false, answer: "404 Not Found" },
    "timber-aarch64-darwin.tar.gz": { ok: false, answer: "404 Not Found" },
  });
  assert.equal(failed.ok, false);
  assert.equal(none.ok, false);
  t.assert.snapshot({ failed, none });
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
    renderRelease("v0.18.0", {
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

test("the release file of the commit that names a fix build, with the archives it holds", (t) => {
  t.assert.snapshot(
    renderRelease("timber-8425f0c", {
      "timber-x86_64-linux.tar.gz":
        "79ff030c29153aea05d28353fdfffea67e55a39d5f9eebaadd76256ae518c9b3",
      "timber-aarch64-linux.tar.gz":
        "519ba392d450636ff4c2a76836c372f6ecbb2e361402b9b7cb524b298d1685b2",
    }),
    { serializers: [(text: unknown) => String(text)] },
  );
});
