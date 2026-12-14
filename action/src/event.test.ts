import { test } from "node:test";
import { readEvent } from "./event.ts";
import { table } from "./table.ts";

// Each case is the run's event name, its event file and the checked input
// drive: `event` as JSON, `event_text` as raw text, or neither where no
// event file is there.
interface EventCase {
  readonly event_name: string;
  readonly event?: unknown;
  readonly event_text?: string;
  readonly drive?: string;
}

test("the event's table of cases", (t) => {
  for (const each of table("event")) {
    const { event_name, event, event_text, drive } = JSON.parse(each.text) as EventCase;
    const text = event_text ?? (event === undefined ? undefined : JSON.stringify(event));
    t.assert.snapshot({ case: each.name, answer: readEvent(event_name, text, drive) });
  }
});
