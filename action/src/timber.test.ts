import assert from "node:assert/strict";
import { test } from "node:test";
import type { Dispatch } from "./dispatch.ts";
import { layout } from "./folder.ts";
import {
  closeArgs,
  exitKind,
  followArgs,
  publishArgs,
  publishedJson,
  readCommand,
  readFollow,
  readInstallation,
  readPublish,
  readRevision,
  readShould,
  readVersionFollow,
  statusArgs,
  timberArgs,
  timberEnv,
  verifyArgs,
  worst,
} from "./timber.ts";

// timber's answers in the form timber 0.18.0 prints them.
const printed = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const report = { answer: "ok", value: "sha256:3b1f" };
const absent = {
  answer: "absent",
  absent: {
    source: { seam: "store", profile: "drive d1" },
    what: "the channel stable of web holds no version",
  },
  drive: "d1",
};
const refused = {
  answer: "refused",
  refused: {
    source: { seam: "policy", profile: ".config/timber/policy.toml" },
    why: "signer",
    said: "main may not promote web/prod; its promoters are release\n",
  },
};
const followed = (channels: unknown[]) =>
  printed({ answer: "ok", value: { channels }, drive: "d1" });
const promoted = (name: string) => ({
  answer: "ok",
  value: { after: "promoted", promoted: "moved", to: { index: "sha256:9a" } },
  channel: { component: "web", name },
});
const held = (name: string) => ({
  answer: "ok",
  value: { after: "held", reports: [] },
  channel: { component: "web", name },
});

const dispatch = (target: Dispatch["target"], component?: string): Dispatch => ({
  drive: "d1",
  component,
  target,
});

test("an apply of an environment of a component", () => {
  assert.deepEqual(
    timberArgs(
      dispatch({ kind: "environment", environment: "production", channel: undefined }, "web"),
    ),
    ["apply", "production", "--component", "web", "--drive", "d1", "--json"],
  );
  assert.deepEqual(
    timberArgs(dispatch({ kind: "environment", environment: "production", channel: undefined })),
    ["apply", "production", "--drive", "d1", "--json"],
  );
});

test("an apply of a bolt's channel names the channel after the component", () => {
  assert.deepEqual(
    timberArgs(
      dispatch(
        { kind: "environment", environment: "preview", channel: "alpha/flume-reads-its-store" },
        "site",
      ),
    ),
    [
      "apply",
      "preview",
      "--component",
      "site",
      "--channel",
      "alpha/flume-reads-its-store",
      "--drive",
      "d1",
      "--json",
    ],
  );
});

test("an after channel runs a follow of its component, and names no channel", () => {
  assert.deepEqual(timberArgs(dispatch({ kind: "after", channel: "prod" }, "web")), [
    "follow",
    "--component",
    "web",
    "--drive",
    "d1",
    "--json",
  ]);
});

test("timber runs in the run's folders, with none of the action's inputs", () => {
  const env = timberEnv(
    {
      PATH: "/usr/bin",
      GITHUB_ACTIONS: "true",
      ACTIONS_ID_TOKEN_REQUEST_URL: "https://token",
      INPUT_TOKEN: "ghs_token",
      "INPUT_REGISTRY-PASSWORD": "ghs_password",
      INPUT_CREDENTIALS: "onepassword=ops_ab",
      XDG_CONFIG_HOME: "/home/runner/.config",
      DOCKER_CONFIG: "/home/runner/.docker",
    },
    layout("/run"),
  );
  assert.deepEqual(env, {
    PATH: "/usr/bin",
    GITHUB_ACTIONS: "true",
    ACTIONS_ID_TOKEN_REQUEST_URL: "https://token",
    XDG_CONFIG_HOME: "/run/config",
    XDG_STATE_HOME: "/run/state",
    XDG_DATA_HOME: "/run/data",
    DOCKER_CONFIG: "/run/docker",
  });
});

test("an apply answered ok succeeds, its result timber's answer", () => {
  const stdout = printed({ answer: "ok", value: { report }, drive: "d1" });
  assert.deepEqual(readCommand("apply", { code: 0, stdout, stderr: "" }), {
    answer: "ok",
    result: stdout.trim(),
    failed: undefined,
  });
});

test("an apply answered absent fails, carrying timber's words", (t) => {
  const outcome = readCommand("apply", { code: 4, stdout: printed(absent), stderr: "" });
  assert.equal(outcome.answer, "absent");
  t.assert.snapshot(outcome.failed);
});

test("an apply answered refused fails, carrying what the source said", (t) => {
  const outcome = readCommand("apply", { code: 1, stdout: printed(refused), stderr: "" });
  assert.equal(outcome.answer, "refused");
  t.assert.snapshot(outcome.failed);
});

test("a timber that crashed fails, naming its exit code and its standard error", (t) => {
  const outcome = readCommand("apply", {
    code: 101,
    stdout: "",
    stderr: "thread 'main' panicked at src/main.rs\n",
  });
  assert.equal(outcome.answer, undefined);
  t.assert.snapshot(outcome.failed);
});

test("the close of a deleted branch names the branch and the drive", () => {
  assert.deepEqual(closeArgs("bolt/flume-reads-its-store", "d1"), [
    "close",
    "--branch",
    "bolt/flume-reads-its-store",
    "--drive",
    "d1",
    "--json",
  ]);
});

test("a close answered ok succeeds, its result timber's answer", () => {
  const stdout = printed({
    answer: "ok",
    value: { branch: "bolt/flume-reads-its-store", closed: [] },
    drive: "d1",
  });
  assert.deepEqual(readCommand("close", { code: 0, stdout, stderr: "" }), {
    answer: "ok",
    result: stdout.trim(),
    failed: undefined,
  });
});

test("a close answered refused fails, carrying timber's words", (t) => {
  const outcome = readCommand("close", { code: 1, stdout: printed(refused), stderr: "" });
  assert.equal(outcome.answer, "refused");
  t.assert.snapshot(outcome.failed);
});

test("a close that exits 2 with no answer fails, naming 2 and its standard error", (t) => {
  const outcome = readCommand("close", {
    code: 2,
    stdout: "",
    stderr: "error: unrecognized subcommand 'close'\n",
  });
  assert.equal(outcome.answer, undefined);
  t.assert.snapshot(outcome.failed);
});

test("a follow that moved the dispatched channel succeeds", () => {
  const stdout = followed([promoted("prod"), promoted("beta")]);
  assert.deepEqual(readFollow({ code: 0, stdout, stderr: "" }, "prod", "web"), {
    answer: "ok",
    result: stdout.trim(),
    failed: undefined,
  });
});

test("a follow that held the dispatched channel succeeds", () => {
  const stdout = followed([held("prod")]);
  const outcome = readFollow({ code: 0, stdout, stderr: "" }, "prod", undefined);
  assert.equal(outcome.answer, "ok");
  assert.equal(outcome.failed, undefined);
});

test("a follow that names no dispatched channel fails, naming it and each channel followed", (t) => {
  const outcome = readFollow(
    { code: 0, stdout: followed([promoted("beta")]), stderr: "" },
    "prod",
    "web",
  );
  assert.equal(outcome.answer, undefined);
  t.assert.snapshot(outcome.failed);
});

test("a follow that exits 1 fails, carrying timber's words", (t) => {
  const stdout = followed([{ ...refused, channel: { component: "web", name: "prod" } }]);
  const outcome = readFollow({ code: 1, stdout, stderr: "" }, "prod", "web");
  assert.equal(outcome.answer, "refused");
  t.assert.snapshot(outcome.failed);
});

test("a follow answered absent before any channel fails, carrying timber's words", (t) => {
  const outcome = readFollow({ code: 4, stdout: printed(absent), stderr: "" }, "prod", "web");
  assert.equal(outcome.answer, "absent");
  t.assert.snapshot(outcome.failed);
});

// A publish's answers in the form timber 0.18.0 prints them.
const policy = { answer: "ok", value: { revision: "c1", installations: [], channels: [] } };
const version = (component: string, number: string, tag: string) => ({
  answer: "ok",
  value: {
    published: "version",
    component,
    version: number,
    tag,
    revision: "c1",
    branch: "main",
    index: "sha256:9a",
    artifacts: [],
  },
  component,
});
const unchanged = (component: string) => ({
  answer: "ok",
  value: { published: "unchanged", component, last: `${component}-v0.1.0` },
  component,
});
const published = (components: unknown[]) =>
  printed({ answer: "ok", value: { policy, components }, drive: "d1" });
const web = { component: "web", version: "0.2.0", tag: "v0.2.0" };

test("a publish of the head, and a follow of a version by its component", () => {
  assert.deepEqual(publishArgs("c1", "trunk", "d1"), [
    "publish",
    "c1",
    "--branch",
    "trunk",
    "--drive",
    "d1",
    "--json",
  ]);
  assert.deepEqual(followArgs(web, "trunk", "d1"), [
    "follow",
    "0.2.0",
    "--component",
    "web",
    "--branch",
    "trunk",
    "--drive",
    "d1",
    "--json",
  ]);
});

test("a publish of one component names its version and its tag", () => {
  const stdout = published([version("web", "0.2.0", "v0.2.0")]);
  const outcome = readPublish({ code: 0, stdout, stderr: "" });
  assert.deepEqual(outcome, {
    kind: "ok",
    result: stdout.trim(),
    releases: [web],
    failed: undefined,
  });
  assert.equal(publishedJson(outcome.releases), '{"web":{"version":"0.2.0","tag":"v0.2.0"}}');
});

test("a publish of each component unchanged names no version", () => {
  const stdout = published([unchanged("web"), unchanged("api")]);
  const outcome = readPublish({ code: 0, stdout, stderr: "" });
  assert.deepEqual(outcome, { kind: "ok", result: stdout.trim(), releases: [], failed: undefined });
  assert.equal(publishedJson(outcome.releases), "{}");
});

test("a publish of two components, one refused, names the other and fails carrying the refusal", (t) => {
  const api = {
    answer: "refused",
    refused: {
      source: { seam: "build", profile: "moon" },
      why: "the verdict of api:image did not pass",
    },
    component: "api",
  };
  const stdout = published([version("web", "0.2.0", "v0.2.0"), api]);
  const outcome = readPublish({ code: 1, stdout, stderr: "" });
  assert.equal(outcome.kind, "refused");
  assert.deepEqual(outcome.releases, [web]);
  assert.equal(outcome.result, stdout.trim());
  t.assert.snapshot(outcome.failed);
});

test("a publish refused before any component names no version, and fails carrying timber's words", (t) => {
  const stdout = printed({
    answer: "refused",
    refused: {
      source: { seam: "landing", profile: "sluice" },
      why: "c1 has not landed on main",
    },
    drive: "d1",
  });
  const outcome = readPublish({ code: 1, stdout, stderr: "" });
  assert.equal(outcome.kind, "refused");
  assert.deepEqual(outcome.releases, []);
  assert.equal(outcome.result, stdout.trim());
  t.assert.snapshot(outcome.failed);
});

test("a publish that printed no JSON has no result, and fails naming its exit code and its standard error", (t) => {
  const outcome = readPublish({
    code: 101,
    stdout: "",
    stderr: "thread 'main' panicked at src/main.rs\n",
  });
  assert.equal(outcome.kind, "unreadable");
  assert.equal(outcome.result, undefined);
  assert.deepEqual(outcome.releases, []);
  t.assert.snapshot(outcome.failed);
});

test("a follow of a version that held a channel succeeds", () => {
  const outcome = readVersionFollow(
    { code: 0, stdout: followed([promoted("prod"), held("beta")]), stderr: "" },
    web,
  );
  assert.deepEqual(outcome, { kind: "ok", failed: undefined });
});

test("a follow of a version that exits 1 fails, carrying each refused channel's words", (t) => {
  const beta = {
    answer: "refused",
    refused: {
      source: { seam: "policy", profile: ".config/timber/policy.toml" },
      why: "signer",
      said: "main may not promote web/beta; its promoters are release\n",
    },
    channel: { component: "web", name: "beta" },
  };
  const stdout = followed([promoted("prod"), beta]);
  const outcome = readVersionFollow({ code: 1, stdout, stderr: "" }, web);
  assert.equal(outcome.kind, "refused");
  t.assert.snapshot(outcome.failed);
});

test("the worst of several exits: unreadable over refused over absent, and an exit of no kind unreadable", () => {
  assert.equal(worst([]), "ok");
  assert.equal(worst([exitKind(0), exitKind(4)]), "absent");
  assert.equal(worst([exitKind(4), exitKind(1)]), "refused");
  assert.equal(worst([exitKind(1), exitKind(3), exitKind(4)]), "unreadable");
  assert.equal(exitKind(101), "unreadable");
});

// status's and verify's answers in the form timber 0.18.0 prints them.
const installation = (name: string, component: string, should: unknown) => ({
  installation: name,
  component,
  channel: "stable",
  waits: false,
  approvers: [],
  should,
  runs: { answer: "absent", absent: { what: "no report" } },
  state: { answer: "absent", absent: { what: "no report" } },
});
const at = (version: string) => ({
  answer: "ok",
  value: { state: "at", version, index: "sha256:9a" },
});
const statusWith = (installations: unknown) =>
  printed({
    answer: "ok",
    value: { branch: "main", asked_at: 1, installations },
    drive: "d1",
    store: "timber_d1",
  });
const statusOf = (installations: unknown[]) =>
  statusWith({
    answer: "ok",
    value: { converged: 0, behind: 0, waiting: 0, unreadable: 0, installations },
  });
const r2 = "2f".repeat(20);
const verified = (revision: unknown) =>
  printed({
    answer: "ok",
    value: { component: "control-plane", version: "1.2.0", tag: "control-plane-v1.2.0", revision },
  });

test("status's read names the dispatched component where the dispatch names one", () => {
  assert.deepEqual(
    statusArgs(
      dispatch(
        { kind: "environment", environment: "staging", channel: undefined },
        "control-plane",
      ),
    ),
    ["status", "--component", "control-plane", "--drive", "d1", "--json"],
  );
  assert.deepEqual(
    statusArgs(dispatch({ kind: "environment", environment: "staging", channel: undefined })),
    ["status", "--drive", "d1", "--json"],
  );
});

test("verify's read names the version and its component", () => {
  assert.deepEqual(verifyArgs("1.2.0", "control-plane"), [
    "verify",
    "1.2.0",
    "--component",
    "control-plane",
    "--json",
  ]);
});

test("status names the version the installation of the dispatched component should run", () => {
  const stdout = statusOf([
    installation("staging", "web", at("0.9.0")),
    installation("staging", "control-plane", at("1.2.0")),
  ]);
  assert.deepEqual(
    readShould({ code: 0, stdout, stderr: "" }, "staging", "control-plane", undefined),
    {
      ok: true,
      value: { component: "control-plane", version: "1.2.0" },
    },
  );
});

test("status names the component of the one installation where the dispatch names none", () => {
  const stdout = statusOf([
    installation("production", "control-plane", at("1.1.0")),
    installation("staging", "control-plane", at("1.2.0")),
  ]);
  assert.deepEqual(readShould({ code: 0, stdout, stderr: "" }, "staging", undefined, undefined), {
    ok: true,
    value: { component: "control-plane", version: "1.2.0" },
  });
});

test("a status that printed no answer names none, naming its exit code and its standard error", (t) => {
  t.assert.snapshot(
    readShould(
      { code: 3, stdout: "", stderr: "store unreadable\n" },
      "staging",
      undefined,
      undefined,
    ),
  );
});

test("a status answered refused names none, in timber's words", (t) => {
  t.assert.snapshot(
    readShould({ code: 1, stdout: printed(refused), stderr: "" }, "staging", undefined, undefined),
  );
});

test("a status whose installations are unreadable names none, in timber's words", (t) => {
  const stdout = statusWith({
    answer: "unreadable",
    unreadable: { source: { seam: "policy", profile: "policy.toml" }, what: "policy.toml" },
  });
  t.assert.snapshot(readShould({ code: 0, stdout, stderr: "" }, "staging", undefined, undefined));
});

test("a status with no installation of the environment's name names none", (t) => {
  const stdout = statusOf([installation("production", "control-plane", at("1.1.0"))]);
  t.assert.snapshot(
    readShould({ code: 0, stdout, stderr: "" }, "staging", "control-plane", undefined),
  );
});

test("a status with two installations of the environment's name names none, naming their components", (t) => {
  const stdout = statusOf([
    installation("staging", "web", at("0.9.0")),
    installation("staging", "control-plane", at("1.2.0")),
  ]);
  t.assert.snapshot(readShould({ code: 0, stdout, stderr: "" }, "staging", undefined, undefined));
});

test("a status whose installation should run nothing, its channel empty, names none", (t) => {
  const stdout = statusOf([
    installation("staging", "control-plane", { answer: "ok", value: { state: "empty" } }),
  ]);
  t.assert.snapshot(readShould({ code: 0, stdout, stderr: "" }, "staging", undefined, undefined));
});

test("a status that cannot say what the installation should run names none, in timber's words", (t) => {
  const stdout = statusOf([installation("staging", "control-plane", absent)]);
  t.assert.snapshot(readShould({ code: 0, stdout, stderr: "" }, "staging", undefined, undefined));
});

// An installation of a pattern, named once for each channel that it follows.
const onChannel = (name: string, component: string, channel: string, should: unknown) => ({
  ...installation(name, component, should),
  channel,
});

test("status names the version of the installation of the dispatched channel", () => {
  const stdout = statusOf([
    onChannel("preview", "site", "alpha/a", at("0.31.0-bolt.a.1")),
    onChannel("preview", "site", "alpha/b", at("0.31.0-bolt.b.4")),
  ]);
  const found = readInstallation({ code: 0, stdout, stderr: "" }, "preview", "site", "alpha/b");
  assert.deepEqual(found, {
    ok: true,
    value: {
      wanted: "preview of site for alpha/b",
      should: { ok: true, value: { component: "site", version: "0.31.0-bolt.b.4" } },
      setup: { ok: true, value: [] },
    },
  });
});

test("a status with no installation of the dispatched channel names none, naming the channel", (t) => {
  const stdout = statusOf([onChannel("preview", "site", "alpha/a", at("0.31.0-bolt.a.1"))]);
  t.assert.snapshot(readShould({ code: 0, stdout, stderr: "" }, "preview", "site", "alpha/b"));
});

test("a status with two installations of one name and no channel dispatched names none, naming their components", (t) => {
  const stdout = statusOf([
    onChannel("preview", "site", "alpha/a", at("0.31.0-bolt.a.1")),
    onChannel("preview", "site", "alpha/b", at("0.31.0-bolt.b.4")),
  ]);
  t.assert.snapshot(readShould({ code: 0, stdout, stderr: "" }, "preview", undefined, undefined));
});

// The installation's setup, `setup` beside `applied_by`, in the forms a
// timber that reads the installation's binding hands it.
const withSetup = (setup: unknown, should: unknown = at("1.2.0")) =>
  statusOf([{ ...installation("staging", "control-plane", should), setup }]);
const setupOf = (stdout: string) => {
  const found = readInstallation({ code: 0, stdout, stderr: "" }, "staging", undefined, undefined);
  assert.equal(found.ok, true);
  return found.ok ? found.value.setup : undefined;
};

test("an installation whose status leaves setup out names no setup, as timber 0.19.0 answers", () => {
  const stdout = statusOf([installation("staging", "control-plane", at("1.2.0"))]);
  const found = readInstallation({ code: 0, stdout, stderr: "" }, "staging", undefined, undefined);
  assert.deepEqual(found, {
    ok: true,
    value: {
      wanted: "staging",
      should: { ok: true, value: { component: "control-plane", version: "1.2.0" } },
      setup: { ok: true, value: [] },
    },
  });
});

test("a setup of null names no setup", () => {
  assert.deepEqual(setupOf(withSetup(null)), { ok: true, value: [] });
});

test("a setup of [] names no setup", () => {
  assert.deepEqual(setupOf(withSetup([])), { ok: true, value: [] });
});

test('a setup of "proto" names proto', () => {
  assert.deepEqual(setupOf(withSetup("proto")), { ok: true, value: ["proto"] });
});

test('a setup of ["proto"] names proto, as "proto" does', () => {
  assert.deepEqual(setupOf(withSetup(["proto"])), { ok: true, value: ["proto"] });
});

test('a setup of ["proto", "proto"] names proto once, at its first place', () => {
  assert.deepEqual(setupOf(withSetup(["proto", "proto"])), { ok: true, value: ["proto"] });
});

test('a setup of {"proto": true} is refused, naming the installation and the value', (t) => {
  const setup = setupOf(withSetup({ proto: true }));
  assert.equal(setup?.ok, false);
  t.assert.snapshot(setup);
});

test('a setup of ["proto", 1] is refused, naming the installation and the value', (t) => {
  const setup = setupOf(withSetup(["proto", 1]));
  assert.equal(setup?.ok, false);
  t.assert.snapshot(setup);
});

test("an installation whose channel is empty still names its setup", () => {
  const stdout = withSetup("proto", { answer: "ok", value: { state: "empty" } });
  const found = readInstallation({ code: 0, stdout, stderr: "" }, "staging", undefined, undefined);
  assert.equal(found.ok, true);
  if (!found.ok) return;
  assert.equal(found.value.should.ok, false);
  assert.deepEqual(found.value.setup, { ok: true, value: ["proto"] });
});

test("verify names the revision of the version's tag, of 40 or 64 digits", () => {
  assert.deepEqual(readRevision({ code: 0, stdout: verified(r2), stderr: "" }), {
    ok: true,
    value: r2,
  });
  const sha256 = "2f".repeat(32);
  assert.deepEqual(readRevision({ code: 0, stdout: verified(sha256), stderr: "" }), {
    ok: true,
    value: sha256,
  });
});

test("a verify that printed no answer names none, naming its exit code and its standard error", (t) => {
  t.assert.snapshot(readRevision({ code: 101, stdout: "", stderr: "panicked\n" }));
});

test("a verify answered refused names none, in timber's words", (t) => {
  t.assert.snapshot(readRevision({ code: 1, stdout: printed(refused), stderr: "" }));
});

test("a verify whose revision is no commit names none", (t) => {
  t.assert.snapshot(readRevision({ code: 0, stdout: verified("main"), stderr: "" }));
});

// timber's errors in the one form, which every tool prints
// (every-tool-prints-an-error-in-one-json-form). Each test holds its
// expected words itself.
const errorOf = (kind: string, message: string, next: unknown = []) => ({
  error: { kind, message, next },
});
const applyOf = (answer: unknown, code = 1) =>
  readCommand("apply", { code, stdout: printed(answer), stderr: "" });

test("the one form: a command answered absent, refused or unreadable names its kind and its message", () => {
  for (const [kind, code] of [
    ["absent", 4],
    ["refused", 1],
    ["unreadable", 3],
  ] as const) {
    const answer = { ...errorOf(kind, "the store (drive d1) gave no version"), drive: "d1" };
    assert.deepEqual(applyOf(answer, code), {
      answer: kind,
      result: printed(answer).trim(),
      failed: `timber apply answered ${kind}: the store (drive d1) gave no version`,
    });
  }
});

test("the one form: a command's message of two lines stands as printed, but for its last line's end", () => {
  const message = "the store refused web\ndenied: permission_denied: write_package";
  const failed = `timber apply answered refused: ${message}`;
  assert.equal(applyOf(errorOf("refused", message)).failed, failed);
  assert.equal(applyOf(errorOf("refused", `${message}\n`)).failed, failed);
});

test("the one form: a command's next gives a line for each command that helps, in its order", () => {
  const failedOf = (next: string[]) =>
    applyOf(errorOf("absent", "the policy declares no channel stabel", next), 4).failed;
  const words = "timber apply answered absent: the policy declares no channel stabel";
  assert.equal(failedOf([]), words);
  assert.equal(failedOf(["timber policy"]), `${words}\nnext: timber policy`);
  assert.equal(
    failedOf(["timber policy", "timber status"]),
    `${words}\nnext: timber policy\nnext: timber status`,
  );
});

test("the one form: a command's error shows none of its further members", () => {
  const answer = {
    error: {
      kind: "refused",
      message: "the landing (branch, origin) refused: main has not landed 4f2a9c1",
      next: [],
      source: { seam: "landing", profile: "branch, origin" },
      what: "a revision",
      why: { not_landed: { branch: "main", revision: "4f2a9c1" } },
      said: "no such commit",
      unrecorded: "the store is read-only",
    },
  };
  assert.equal(
    applyOf(answer).failed,
    "timber apply answered refused: the landing (branch, origin) refused: main has not landed 4f2a9c1",
  );
});

test("the one form: a command's kind that the action does not know counts as unreadable, and the words name it", () => {
  const outcome = applyOf(errorOf("rate_limited", "the registry asks for a pause"));
  assert.equal(outcome.answer, "unreadable");
  assert.equal(outcome.failed, "timber apply answered rate_limited: the registry asks for a pause");
  assert.equal(applyOf(errorOf("ok", "no such kind"), 0).answer, "unreadable");
});

test("the one form: a command's error with no message in text gives its kind alone, then its commands", () => {
  const outcome = applyOf({ error: { kind: "refused" } });
  assert.equal(outcome.answer, "refused");
  assert.equal(outcome.failed, "timber apply answered refused");
  assert.equal(
    applyOf({ error: { kind: "refused", message: 7, next: ["timber policy"] } }).failed,
    "timber apply answered refused\nnext: timber policy",
  );
});

test("the one form: a command's next that is no list, or an item of it that is no text, is passed over", () => {
  const failedOf = (next: unknown) => applyOf(errorOf("refused", "main may not", next)).failed;
  const words = "timber apply answered refused: main may not";
  assert.equal(failedOf("timber policy"), words);
  assert.equal(failedOf([1, "timber policy", null]), `${words}\nnext: timber policy`);
});

test("the one form: a command's error that is a text, or that names no kind, is no answer", () => {
  for (const error of ["refused", { message: "main may not", next: [] }, { kind: 1 }]) {
    const stdout = printed({ error });
    assert.deepEqual(readCommand("apply", { code: 1, stdout, stderr: "crashed\n" }), {
      answer: undefined,
      result: stdout.trim(),
      failed: "timber apply printed no answer: it exited 1: crashed",
    });
  }
});

const beside = (error: { error: unknown }, name: Record<string, unknown>) => ({
  ...error,
  ...name,
});
const channelRefused = (name: string, next: string[]) =>
  beside(errorOf("refused", `main may not promote web/${name}`, next), {
    channel: { component: "web", name },
  });
const twoRefused = followed([
  channelRefused("prod", ["timber policy"]),
  channelRefused("beta", ["timber status"]),
]);
const twoRefusedWords =
  "web/prod: refused: main may not promote web/prod\nnext: timber policy\nweb/beta: refused: main may not promote web/beta\nnext: timber status";

test("the one form: a part of a follow, each of two channels refused, gives its command after its own message", () => {
  assert.deepEqual(readFollow({ code: 1, stdout: twoRefused, stderr: "" }, "prod", "web"), {
    answer: "refused",
    result: twoRefused.trim(),
    failed: `timber follow exited 1: ${twoRefusedWords}`,
  });
});

test("the one form: a part of a follow of a version, each of two channels refused, gives its command after its own message", () => {
  assert.deepEqual(readVersionFollow({ code: 1, stdout: twoRefused, stderr: "" }, web), {
    kind: "refused",
    failed: `timber follow 0.2.0 of web exited 1: ${twoRefusedWords}`,
  });
});

test("the one form: a part of a publish, its policy unreadable, fails with the policy's message", () => {
  const stdout = printed({
    answer: "ok",
    value: { policy: errorOf("unreadable", "policy.toml does not parse"), components: [] },
    drive: "d1",
  });
  assert.deepEqual(readPublish({ code: 3, stdout, stderr: "" }), {
    kind: "unreadable",
    result: stdout.trim(),
    releases: [],
    failed: "timber publish exited 3: the policy: unreadable: policy.toml does not parse",
  });
});

test("the one form: a part of a publish, one component refused, leaves the version of the other", () => {
  const api = beside(errorOf("refused", "api:image did not pass", ["timber status"]), {
    component: "api",
  });
  const stdout = published([version("web", "0.2.0", "v0.2.0"), api]);
  assert.deepEqual(readPublish({ code: 1, stdout, stderr: "" }), {
    kind: "refused",
    result: stdout.trim(),
    releases: [web],
    failed: "timber publish exited 1: api: refused: api:image did not pass\nnext: timber status",
  });
});

const shouldIn = (stdout: string, code = 0) =>
  readShould({ code, stdout, stderr: "" }, "staging", undefined, undefined);

test("the one form: a part of a status, or the whole of it, that is an error names no version, with its message", () => {
  assert.deepEqual(shouldIn(printed(errorOf("refused", "no such drive", ["timber status"])), 1), {
    ok: false,
    words: "timber status answered refused: no such drive\nnext: timber status",
  });
  assert.deepEqual(shouldIn(statusWith(errorOf("unreadable", "policy.toml does not parse"))), {
    ok: false,
    words: "timber status's installations answered unreadable: policy.toml does not parse",
  });
  assert.deepEqual(
    shouldIn(
      statusOf([
        installation("staging", "control-plane", errorOf("unreadable", "the store hung up")),
      ]),
    ),
    {
      ok: false,
      words: "timber status cannot say what staging should run: unreadable: the store hung up",
    },
  );
});

test("the one form: a part of an apply's reads, a verify refused, names no revision, with its message", () => {
  const stdout = printed(errorOf("refused", "no signer signed 1.2.0", ["timber policy"]));
  assert.deepEqual(readRevision({ code: 1, stdout, stderr: "" }), {
    ok: false,
    words: "timber verify answered refused: no signer signed 1.2.0\nnext: timber policy",
  });
});
