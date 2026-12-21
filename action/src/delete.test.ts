import { test } from "node:test";
import { readDeletion } from "./delete.ts";
import { table } from "./table.ts";

// Each case is the deletion's event file: `event` as JSON, or `event_text` as raw text.
interface DeleteCase {
  readonly event?: unknown;
  readonly event_text?: string;
}

test("the deletion's table of cases", (t) => {
  for (const each of table("delete")) {
    const { event, event_text } = JSON.parse(each.text) as DeleteCase;
    const text = event_text ?? JSON.stringify(event);
    t.assert.snapshot({ case: each.name, answer: readDeletion(text) });
  }
});
