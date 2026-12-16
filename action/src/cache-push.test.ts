import assert from "node:assert/strict";
import { test } from "node:test";
import { readCacheInputs } from "./cache-push.ts";
import { table } from "./table.ts";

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
