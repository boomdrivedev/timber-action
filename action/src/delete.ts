// The run's deletion: the deletion of a branch closes it, and timber
// judges which channels that branch moved
// (every-merge-and-each-deploy-runs-one-timber-workflow). GitHub runs a
// delete trigger from the default branch, and its event file names the
// deleted ref in `ref`, as git names it without refs/heads/ or
// refs/tags/, and its kind in `ref_type`, branch or tag. The trigger
// takes no filter, so every deleted tag starts the run too, and a deleted
// tag asks nothing of timber. A file that is not JSON, no ref, or a kind
// of another name is refused before the first act.

import { accept, type Checked, refuse } from "./checked.ts";

/** What the deletion names: a branch, which the run closes, or a tag, which asks nothing. */
export type Deletion =
  | {
      readonly kind: "branch";
      /** The deleted branch, as the event file names it. */
      readonly branch: string;
    }
  | {
      readonly kind: "tag";
      /** The deleted tag, as the event file names it. */
      readonly tag: string;
    };

/** Reads the deletion from the event file's text: the deleted ref and its kind. */
export function readDeletion(eventText: string): Checked<Deletion> {
  let event: unknown;
  try {
    event = JSON.parse(eventText);
  } catch (error) {
    return refuse(`the run's event file is not JSON: ${(error as Error).message}`);
  }
  const fields = isObject(event) ? event : {};
  const ref = fields.ref;
  if (typeof ref !== "string" || ref === "") {
    return refuse("the deletion's event file names no ref: its ref is empty or not given");
  }
  const refType = fields.ref_type;
  if (refType === "branch") return accept({ kind: "branch", branch: ref });
  if (refType === "tag") return accept({ kind: "tag", tag: ref });
  if (refType === undefined || refType === null || refType === "") {
    return refuse(
      "the deletion's event file names no ref_type: its ref_type is empty or not given",
    );
  }
  return refuse(
    `the deletion's event file names the ref_type ${typeof refType === "string" ? refType : JSON.stringify(refType)}, and a deletion is of a branch or a tag`,
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
