import assert from "node:assert/strict";
import { test } from "node:test";
import { cacheArgs, cacheEnv, readCacheInputs, readCachePush } from "./cache-push.ts";
import { layout } from "./folder.ts";
import { table } from "./table.ts";

// timber's answers in the form timber 0.18.0 prints them.
const printed = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const pushed = (build: string) => ({
  build,
  answer: "ok",
  value: { digest: "sha256:3b1f", held_at: null },
});
const left = (entries: unknown[]) =>
  printed({ answer: "ok", value: { at: "/w/.git/sluice/.places/p1", entries } });
const ran = (code: number, stdout: string, stderr = "") => ({ code, stdout, stderr });

// Each case is the step's environment, as the runner gives it. The
// snapshot shows a password as the runner masks it, so no answer holds
// one; a refusal never names it.
test("the push's inputs' table of cases", (t) => {
  for (const each of table("cache-inputs")) {
    const env = JSON.parse(each.text) as Record<string, string>;
    const answer = readCacheInputs(env);
    const password = env["INPUT_REGISTRY-PASSWORD"] ?? "";
    if (answer.ok) assert.equal(answer.value.password, password, each.name);
    else if (password !== "") assert.ok(!answer.words.includes(password), each.name);
    const shown = answer.ok ? { ...answer, value: { ...answer.value, password: "***" } } : answer;
    t.assert.snapshot({ case: each.name, answer: shown });
  }
});

test("the push runs timber's push of what the checkout left, as JSON", () => {
  assert.deepEqual(cacheArgs, ["push", "--left", "--json"]);
});

test("two entries pushed, and exit 0: the step succeeds, answering ok", () => {
  const answer = left([pushed("b7e1"), pushed("c3d4")]);
  assert.deepEqual(readCachePush(ran(0, answer)), {
    answer: "ok",
    result: answer.trim(),
    failed: undefined,
  });
});

test("an entry refused, and exit 1: the step fails naming its build and its words", () => {
  const answer = left([
    pushed("b7e1"),
    {
      build: "c3d4",
      answer: "refused",
      refused: {
        source: { seam: "store", profile: "ghcr.io/acme/timber" },
        what: "acme/web/cache/moon:c3d4",
        said: "denied: permission_denied: write_package\n",
      },
    },
  ]);
  assert.deepEqual(readCachePush(ran(1, answer)), {
    answer: "refused",
    result: answer.trim(),
    failed:
      "timber push exited 1: c3d4: refused by store (ghcr.io/acme/timber): acme/web/cache/moon:c3d4\ndenied: permission_denied: write_package",
  });
});

test("a whole refusal fails the step in timber's words", () => {
  const answer = printed({
    answer: "unreadable",
    unreadable: {
      source: { seam: "build", profile: "moon" },
      what: "/w/.git/sluice/.places/p1/.moon/cache/runReport.json",
      why: "expected value at line 1 column 1",
    },
  });
  assert.deepEqual(readCachePush(ran(3, answer)), {
    answer: "unreadable",
    result: answer.trim(),
    failed:
      "timber push answered unreadable by build (moon): /w/.git/sluice/.places/p1/.moon/cache/runReport.json: expected value at line 1 column 1",
  });
});

test("a run that left nothing, and exit 0: the step succeeds", () => {
  const answer = left([]);
  assert.deepEqual(readCachePush(ran(0, answer)), {
    answer: "ok",
    result: answer.trim(),
    failed: undefined,
  });
});

test("an entry absent, and exit 0: the step succeeds, as timber counts it", () => {
  const answer = left([
    pushed("b7e1"),
    {
      build: "c3d4",
      answer: "absent",
      absent: {
        source: { seam: "build", profile: "moon" },
        what: "the archive of c3d4 on this host",
      },
    },
  ]);
  assert.deepEqual(readCachePush(ran(0, answer)), {
    answer: "ok",
    result: answer.trim(),
    failed: undefined,
  });
});

test("a timber that printed no JSON fails naming its exit and its standard error, and sets no output", () => {
  assert.deepEqual(
    readCachePush(ran(101, "", "thread 'main' panicked at crates/timber/src/main.rs:12:5\n")),
    {
      answer: undefined,
      result: undefined,
      failed:
        "timber push printed no answer: it exited 101: thread 'main' panicked at crates/timber/src/main.rs:12:5",
    },
  );
});

test("timber's push gets the job's PATH and PROTO_HOME, and the run's folders, and no drive, input or state", () => {
  const folder = layout("/runner/temp/timber-action-1");
  const env = cacheEnv(
    {
      TIMBER_DRIVE: "d1",
      "INPUT_REGISTRY-PASSWORD": "ghs_password",
      STATE_folder: "/runner/temp/timber-action-0",
      PATH: "/home/runner/.proto/shims:/usr/bin:/bin",
      PROTO_HOME: "/home/runner/.proto",
    },
    folder,
  );
  assert.deepEqual(env, {
    PATH: "/home/runner/.proto/shims:/usr/bin:/bin",
    PROTO_HOME: "/home/runner/.proto",
    XDG_CONFIG_HOME: folder.config,
    XDG_STATE_HOME: folder.state,
    XDG_DATA_HOME: folder.data,
    DOCKER_CONFIG: folder.docker,
  });
});

// timber's errors in the one form, which every tool prints
// (every-tool-prints-an-error-in-one-json-form).
const errorOf = (kind: string, message: string, next: readonly string[]) => ({
  error: { kind, message, next },
});

test("the one form: a whole refusal fails the step with its message and its command", () => {
  const answer = printed(errorOf("unreadable", "the run's report does not parse", ["moon check"]));
  assert.deepEqual(readCachePush(ran(3, answer)), {
    answer: "unreadable",
    result: answer.trim(),
    failed: "timber push answered unreadable: the run's report does not parse\nnext: moon check",
  });
});

test("the one form: an entry refused beside one pushed is named by its build, with its command", () => {
  const answer = left([
    pushed("b7e1"),
    {
      build: "c3d4",
      ...errorOf("refused", "the store refused it\ndenied: write_package\n", ["timber status"]),
    },
  ]);
  assert.deepEqual(readCachePush(ran(1, answer)), {
    answer: "refused",
    result: answer.trim(),
    failed:
      "timber push exited 1: c3d4: refused: the store refused it\ndenied: write_package\nnext: timber status",
  });
});

test("the one form: an entry absent, and exit 0: the step succeeds, as timber counts it", () => {
  const answer = left([
    pushed("b7e1"),
    { build: "c3d4", ...errorOf("absent", "no archive of c3d4 on this host", []) },
  ]);
  assert.deepEqual(readCachePush(ran(0, answer)), {
    answer: "ok",
    result: answer.trim(),
    failed: undefined,
  });
});
