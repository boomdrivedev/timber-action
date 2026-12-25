// The action's own inputs, which the runner hands a step as INPUT_<NAME>
// variables with their defaults filled in, and the identity token's
// presence. timber signs the report and each move with the job's identity
// (timber-signs-in-a-ci-job-by-its-workflow-identity), so no apply runs
// that could not sign its report. A refusal names the input, and never a
// password's or a token's value.

import { accept, type Checked, refuse } from "./checked.ts";

export interface Registry {
  /** The registry's host, such as ghcr.io. */
  readonly host: string;
  /** The root's path under the host, such as acme/timber. */
  readonly root: string;
  /** `<host>/<root>`, as timber's `[store] registry` reads it. */
  readonly address: string;
}

export interface Inputs {
  readonly signer: string;
  readonly username: string;
  readonly password: string;
  readonly token: string;
  /** The job's own token, which the run signs in to GitHub's registry with. */
  readonly githubToken: string;
  /** The drive's id that the input drive names, where it names one. */
  readonly drive: string | undefined;
}

/** The variable that names an input, as the runner sets it. */
export function inputVariable(name: string): string {
  return `INPUT_${name.replace(/ /g, "_").toUpperCase()}`;
}

/** An input's value as the runner gives it, trimmed; empty where it is not given. */
export function input(env: Readonly<Record<string, string>>, name: string): string {
  return (env[inputVariable(name)] ?? "").trim();
}

// One word: no whitespace and no control character.
const word = /^[^\s\p{Cc}]+$/u;
// A drive's id: letters, digits, - and _.
const driveId = /^[A-Za-z0-9_-]+$/;

/**
 * Reads the inputs, after the identity token's presence. A step that still
 * gives registry, empty or not, is refused first: action.yml declares no
 * such input, so the runner sets its variable only where a step gives it.
 */
export function readInputs(env: Readonly<Record<string, string>>): Checked<Inputs> {
  if (env[inputVariable("registry")] !== undefined) {
    return refuse(
      "the input registry is gone, since a job learns its registry from the cloud when it signs in: remove it from the step, and name the registry once, in the account's settings",
    );
  }
  for (const name of ["ACTIONS_ID_TOKEN_REQUEST_URL", "ACTIONS_ID_TOKEN_REQUEST_TOKEN"]) {
    if ((env[name] ?? "") === "") {
      return refuse(
        `the job grants no identity token: ${name} is not set, so grant the job the permission id-token: write`,
      );
    }
  }
  const signer = input(env, "signer");
  if (!word.test(signer)) {
    return refuse(
      `the input signer is not one word: it is empty, or holds whitespace or a control character: ${JSON.stringify(signer)}`,
    );
  }
  const username = input(env, "registry-username");
  if (username === "") return refuse("the input registry-username is empty");
  const password = input(env, "registry-password");
  if (password === "") return refuse("the input registry-password is empty");
  const token = input(env, "token");
  if (token === "") return refuse("the input token is empty");
  const githubToken = input(env, "github-token");
  if (githubToken === "") return refuse("the input github-token is empty");
  const drive = input(env, "drive");
  if (drive !== "" && !driveId.test(drive)) {
    return refuse(
      `the input drive is not a drive's id, of letters, digits, - and _: ${JSON.stringify(drive)}`,
    );
  }
  return accept({
    signer,
    username,
    password,
    token,
    githubToken,
    drive: drive === "" ? undefined : drive,
  });
}

/**
 * A registry's host followed by a root's path, as timber's `[store]
 * registry` reads it; refused in the caller's words, which take what is
 * wrong with the address.
 */
export function readRegistry(address: string, words: (why: string) => string): Checked<Registry> {
  const refused = (why: string) => refuse<Registry>(words(why));
  const slash = address.indexOf("/");
  if (slash < 0) return refused("holds no /");
  const host = address.slice(0, slash);
  const root = address.slice(slash + 1);
  if (host === "" || root === "") return refused("has an empty host or root");
  if (!/^[^\s\p{Cc}]+$/u.test(address)) return refused("holds whitespace or a control character");
  if (host.endsWith(":") || address.includes("://")) return refused("names a scheme");
  if (root.split("/").some((part) => part === "")) return refused("has an empty part in its root");
  return accept({ host, root, address });
}
