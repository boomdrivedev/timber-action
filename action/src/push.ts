// The run's push: each merge into a branch that the one timber workflow
// names publishes it (every-merge-and-each-deploy-runs-one-timber-workflow).
// The action publishes whichever branch the push names, refs/heads/<branch>,
// and timber judges whether that branch's merge publishes: the action reads
// no policy (a-tools-action-reads-the-policy-from-the-tool), and the cloud
// gives timber.publish only for the branches it names
// (a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity). A push
// that deleted its ref, `deleted: true`, publishes nothing, whatever the
// ref: the same deletion's delete event closes a deleted branch, and its
// after names no commit. Any other ref, a tag's or none, is refused before
// the first act.

import { accept, type Checked, refuse } from "./checked.ts";

/** What the push asks the run to do: publish its branch, or nothing. */
export type Push =
  | {
      readonly kind: "branch";
      /** The pushed branch, as git names it, without refs/heads/. */
      readonly branch: string;
    }
  | {
      readonly kind: "nothing";
      /** The words that say why the push publishes nothing. */
      readonly words: string;
    };

const heads = "refs/heads/";

/** Reads the push from the event file's text: its branch, or nothing where it deleted its ref. */
export function readPush(eventText: string): Checked<Push> {
  let event: unknown;
  try {
    event = JSON.parse(eventText);
  } catch (error) {
    return refuse(`the run's event file is not JSON: ${(error as Error).message}`);
  }
  const fields = isObject(event) ? event : {};
  const ref = typeof fields.ref === "string" && fields.ref !== "" ? fields.ref : undefined;
  if (fields.deleted === true) {
    return accept({
      kind: "nothing",
      words: `timber-action publishes nothing for this push: it deleted ${ref ?? "its ref"}, and a deleted ref publishes nothing`,
    });
  }
  if (ref === undefined) {
    return refuse("the push's event file names no ref: its ref is empty or not given");
  }
  const branch = ref.startsWith(heads) ? ref.slice(heads.length) : "";
  if (branch === "") {
    return refuse(
      `timber-action publishes a push of a branch, refs/heads/<branch>, and this push is of ${ref}`,
    );
  }
  return accept({ kind: "branch", branch });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
