import assert from "node:assert/strict";
import { test } from "node:test";
import {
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

// The next-version rule, one case for each kind of release.
const cases: {
  case: string;
  previous: { version: string; timber: string; inputs: Inputs } | undefined;
  timber: string;
  inputs: Inputs;
  next: string;
}[] = [
  {
    case: "the first release",
    previous: undefined,
    timber: "0.18.0",
    inputs: before,
    next: "1.0.0",
  },
  {
    case: "an input removed",
    previous: { version: "1.3.0", timber: "0.18.0", inputs: before },
    timber: "0.18.0",
    inputs: { registry: required, token: optional },
    next: "2.0.0",
  },
  {
    case: "an input made required",
    previous: { version: "1.3.0", timber: "0.18.0", inputs: before },
    timber: "0.18.0",
    inputs: { ...before, signer: required },
    next: "2.0.0",
  },
  {
    case: "a required input added",
    previous: { version: "1.3.0", timber: "0.18.0", inputs: before },
    timber: "0.18.0",
    inputs: { ...before, cloud: required },
    next: "2.0.0",
  },
  {
    case: "another timber release",
    previous: { version: "1.2.3", timber: "0.13.0", inputs: before },
    timber: "0.14.0",
    inputs: before,
    next: "1.3.0",
  },
  {
    case: "an optional input added",
    previous: { version: "1.3.0", timber: "0.14.0", inputs: before },
    timber: "0.14.0",
    inputs: { ...before, cloud: optional },
    next: "1.3.1",
  },
];

test("the next version, case by case", () => {
  for (const each of cases) {
    assert.equal(nextVersion(each.previous, each.timber, each.inputs), each.next, each.case);
  }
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
    }),
    { serializers: [(text: unknown) => String(text)] },
  );
  assert.equal(
    withVersion('{\n  "name": "timber-action",\n  "version": "0.0.0"\n}\n', "1.3.0"),
    '{\n  "name": "timber-action",\n  "version": "1.3.0"\n}\n',
  );
});
