// The run's push: main's workflow publishes a landing on a push of the
// repository's default branch (mains-ci-job-runs-timber-follow-after-its-publish).
// The cloud gives timber.publish only for a push on the default branch
// (a-ci-job-reaches-its-drives-timber-store-by-its-forge-identity), so
// the action refuses a push of any other ref before its first act. The
// event file names the pushed ref and the repository's default branch.

import { accept, type Checked, refuse } from "./checked.ts";

export interface Push {
  /** The repository's default branch, which the push landed on. */
  readonly branch: string;
}

/** Reads the push from the event file's text: its default branch, where the push is of it. */
export function readPush(eventText: string): Checked<Push> {
  let event: unknown;
  try {
    event = JSON.parse(eventText);
  } catch (error) {
    return refuse(`the run's event file is not JSON: ${(error as Error).message}`);
  }
  const repository = isObject(event) && isObject(event.repository) ? event.repository : {};
  const branch = repository.default_branch;
  if (typeof branch !== "string" || branch === "") {
    return refuse(
      "the push's event file names no default branch: its repository.default_branch is empty or not given",
    );
  }
  const ref = isObject(event) ? event.ref : undefined;
  if (ref !== `refs/heads/${branch}`) {
    return refuse(
      `timber-action publishes a push of the default branch ${branch} alone, and this push is of ${typeof ref === "string" && ref !== "" ? ref : "no ref"}`,
    );
  }
  return accept({ branch });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
