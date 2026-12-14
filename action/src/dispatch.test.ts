import { test } from "node:test";
import { readDispatch } from "./dispatch.ts";
import { table } from "./table.ts";

// Each case is the run's event name and its event file: `event` as JSON,
// `event_text` as raw text, or neither where no event file is there.
interface DispatchCase {
  readonly event_name: string;
  readonly event?: unknown;
  readonly event_text?: string;
}

test("the dispatch's table of cases", (t) => {
  for (const each of table("dispatch")) {
    const { event_name, event, event_text } = JSON.parse(each.text) as DispatchCase;
    const text = event_text ?? (event === undefined ? undefined : JSON.stringify(event));
    t.assert.snapshot({ case: each.name, answer: readDispatch(event_name, text) });
  }
});
