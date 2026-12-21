// The run's event, which chooses what the action does in the one timber
// workflow (every-merge-and-each-deploy-runs-one-timber-workflow). The
// event file is read once, and the event's name and file give one of four
// targets: a workflow dispatch, which applies an environment or follows
// an after channel for the cloud; a push of a branch, which publishes the
// merge and follows each version it named
// (mains-ci-job-runs-timber-follow-after-its-publish); a deleted branch,
// which timber's close closes; or nothing, with the words that say why,
// for a push that deleted its ref and for a deleted tag. Any other event is
// refused. A dispatch names its own drive, and the input drive, where it
// is given, names the same; a push of a branch and a deleted branch take
// their drive from the input alone, and a target of nothing needs none.

import { accept, type Checked, refuse } from "./checked.ts";
import { readDeletion } from "./delete.ts";
import { type Dispatch, readDispatch } from "./dispatch.ts";
import { readPush } from "./push.ts";

/** What the run's event asks the action to do. */
export type Event =
  | { readonly kind: "dispatch"; readonly dispatch: Dispatch }
  | {
      readonly kind: "push";
      /** The pushed branch, which the push's merge landed on. */
      readonly branch: string;
      /** The drive's id, from the input drive. */
      readonly drive: string;
    }
  | {
      readonly kind: "close";
      /** The deleted branch, whose channels timber closes. */
      readonly branch: string;
      /** The drive's id, from the input drive. */
      readonly drive: string;
    }
  | {
      readonly kind: "nothing";
      /** The words that say why the run does nothing. */
      readonly words: string;
    };

/** Reads the run's target from the event's name, the event file's text and the checked input drive. */
export function readEvent(
  eventName: string | undefined,
  eventText: string | undefined,
  drive: string | undefined,
): Checked<Event> {
  if (eventName !== "workflow_dispatch" && eventName !== "push" && eventName !== "delete") {
    return refuse(
      `timber-action runs in a workflow_dispatch, a push or a delete, and this run's event is ${eventName === undefined || eventName === "" ? "not named" : eventName}`,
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
  if (eventName === "push") {
    const push = readPush(eventText);
    if (!push.ok) return push;
    if (push.value.kind === "nothing") return accept(push.value);
    if (drive === undefined) {
      return refuse(
        "the push names no drive: the input drive is empty, and names the drive a push publishes to",
      );
    }
    return accept({ kind: "push", branch: push.value.branch, drive });
  }
  const deletion = readDeletion(eventText);
  if (!deletion.ok) return deletion;
  if (deletion.value.kind === "tag") {
    return accept({
      kind: "nothing",
      words: `timber-action does nothing for this deletion: it deleted the tag ${deletion.value.tag}, and a deleted tag asks nothing of timber`,
    });
  }
  if (drive === undefined) {
    return refuse(
      `the deletion of the branch ${deletion.value.branch} names no drive: the input drive is empty, and names the drive in which a deleted branch is closed`,
    );
  }
  return accept({ kind: "close", branch: deletion.value.branch, drive });
}
