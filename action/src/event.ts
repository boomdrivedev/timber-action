// The run's event, which chooses what the action does: a workflow dispatch
// applies an environment or follows an after channel for the cloud, and a
// push of the default branch publishes the landing and follows each
// version it named (mains-ci-job-runs-timber-follow-after-its-publish).
// The event file is read once, and the event's name and file give one
// target. A dispatch names its own drive, and the input drive, where it
// is given, names the same; a push takes its drive from the input alone.

import { accept, type Checked, refuse } from "./checked.ts";
import { type Dispatch, readDispatch } from "./dispatch.ts";
import { readPush } from "./push.ts";

/** What the run's event asks the action to do. */
export type Event =
  | { readonly kind: "dispatch"; readonly dispatch: Dispatch }
  | {
      readonly kind: "push";
      /** The repository's default branch, which the push landed on. */
      readonly branch: string;
      /** The drive's id, from the input drive. */
      readonly drive: string;
    };

/** Reads the run's target from the event's name, the event file's text and the checked input drive. */
export function readEvent(
  eventName: string | undefined,
  eventText: string | undefined,
  drive: string | undefined,
): Checked<Event> {
  if (eventName !== "workflow_dispatch" && eventName !== "push") {
    return refuse(
      `timber-action runs in a workflow_dispatch or a push, and this run's event is ${eventName === undefined || eventName === "" ? "not named" : eventName}`,
    );
  }
  if (eventText === undefined) {
    return refuse("the run's event file, which GITHUB_EVENT_PATH names, is not there");
  }
  if (eventName === "workflow_dispatch") {
    const dispatch = readDispatch(eventText);
    if (!dispatch.ok) return dispatch;
    if (drive !== undefined && drive !== dispatch.value.drive) {
      return refuse(
        `the input drive names the drive ${drive}, and the dispatch names the drive ${dispatch.value.drive}`,
      );
    }
    return accept({ kind: "dispatch", dispatch: dispatch.value });
  }
  const push = readPush(eventText);
  if (!push.ok) return push;
  if (drive === undefined) {
    return refuse(
      "the push names no drive: the input drive is empty, and names the drive a push publishes to",
    );
  }
  return accept({ kind: "push", branch: push.value.branch, drive });
}
