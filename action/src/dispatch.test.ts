import { test } from "node:test";
import { readDispatch } from "./dispatch.ts";
import { table } from "./table.ts";

// Each case is the dispatch's event file: `event` as JSON, or `event_text` as raw text.
interface DispatchCase {
  readonly event?: unknown;
  readonly event_text?: string;
}

test("the dispatch's table of cases", (t) => {
  for (const each of table("dispatch")) {
    const { event, event_text } = JSON.parse(each.text) as DispatchCase;
    const text = event_text ?? JSON.stringify(event);
    t.assert.snapshot({ case: each.name, answer: readDispatch(text) });
  }
});
