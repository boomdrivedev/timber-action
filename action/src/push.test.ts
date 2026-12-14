import { test } from "node:test";
import { readPush } from "./push.ts";
import { table } from "./table.ts";

// Each case is the push's event file: `event` as JSON, or `event_text` as raw text.
interface PushCase {
  readonly event?: unknown;
  readonly event_text?: string;
}

test("the push's table of cases", (t) => {
  for (const each of table("push")) {
    const { event, event_text } = JSON.parse(each.text) as PushCase;
    const text = event_text ?? JSON.stringify(event);
    t.assert.snapshot({ case: each.name, answer: readPush(text) });
  }
});
