import { test } from "node:test";
import { readInputs } from "./inputs.ts";
import { table } from "./table.ts";

// Each case is the step's environment, as the runner gives it.
test("the inputs' table of cases", (t) => {
  for (const each of table("inputs")) {
    const env = JSON.parse(each.text) as Record<string, string>;
    t.assert.snapshot({ case: each.name, answer: readInputs(env) });
  }
});
