import assert from "node:assert/strict";
import { test } from "node:test";
import type { Dispatch } from "./dispatch.ts";
import { layout } from "./folder.ts";
import { readApply, readFollow, timberArgs, timberEnv } from "./timber.ts";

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
    timberArgs(dispatch({ kind: "environment", environment: "production" }, "web")),
    ["apply", "production", "--component", "web", "--drive", "d1", "--json"],
  );
  assert.deepEqual(timberArgs(dispatch({ kind: "environment", environment: "production" })), [
    "apply",
    "production",
    "--drive",
    "d1",
    "--json",
  ]);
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
  assert.deepEqual(readApply({ code: 0, stdout, stderr: "" }), {
    answer: "ok",
    result: stdout.trim(),
    failed: undefined,
  });
});

test("an apply answered absent fails, carrying timber's words", (t) => {
  const outcome = readApply({ code: 4, stdout: printed(absent), stderr: "" });
  assert.equal(outcome.answer, "absent");
  t.assert.snapshot(outcome.failed);
});

test("an apply answered refused fails, carrying what the source said", (t) => {
  const outcome = readApply({ code: 1, stdout: printed(refused), stderr: "" });
  assert.equal(outcome.answer, "refused");
  t.assert.snapshot(outcome.failed);
});

test("a timber that crashed fails, naming its exit code and its standard error", (t) => {
  const outcome = readApply({
    code: 101,
    stdout: "",
    stderr: "thread 'main' panicked at src/main.rs\n",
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
