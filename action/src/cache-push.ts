// The push action: its own inputs, push/action.yml's, which the runner
// hands the step as INPUT_<NAME> variables with their defaults filled in
// (timbers-action-pushes-a-checks-jobs-cache-entries); timber's command
// line and the environment it runs in; and the reading of its answer.
// The push reads no identity token, no event and none of the root
// action's other inputs: it writes cache entries and nothing more, and
// signs nothing (a-host-pushes-only-the-cache-entries-of-its-own-tasks).
// A refusal names the input, and never the password's value.
//
// `timber push --left --json`, as timber 0.18.0 prints it, answers
// {"answer": "ok", "value": {"at", "entries": [...]}}, each entry
// {"build", "answer", ...} answered on its own, or a whole refusal; it
// exits with the worst entry's kind, an absent entry counting as ok
// (timber's commands/push.rs).

import { posix } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";
import type { RunFolder } from "./folder.ts";
import { input, type Registry, readRegistry } from "./inputs.ts";
import type { Ran } from "./system.ts";
import { exitKind, type Kind, kinds, reasonWords, timberEnv, worst } from "./timber.ts";

export interface CacheInputs {
  /** The folder that sluice's action checked out and ran the checks in, an absolute path. */
  readonly checkout: string;
  readonly registry: Registry;
  readonly username: string;
  readonly password: string;
}

// One line, with no control character.
const oneLine = /^[^\p{Cc}]+$/u;

/** Reads the push's inputs. */
export function readCacheInputs(env: Readonly<Record<string, string>>): Checked<CacheInputs> {
  const checkout = input(env, "checkout");
  if (checkout === "") {
    return refuse(
      `the input checkout is empty, and names the folder that sluice's action checked out and ran the checks in: ${JSON.stringify(checkout)}`,
    );
  }
  if (!oneLine.test(checkout) || !posix.isAbsolute(checkout)) {
    return refuse(
      `the input checkout is not a folder's absolute path, on one line with no control character: ${JSON.stringify(checkout)}`,
    );
  }
  const address = input(env, "registry");
  if (address === "")
    return refuse("the input registry is empty, and names the registry timber's store is in");
  const registry = readRegistry(
    address,
    (why) =>
      `the input registry is not a registry's host followed by a root's path, <host>/<root>: ${JSON.stringify(address)} ${why}`,
  );
  if (!registry.ok) return registry;
  const username = input(env, "registry-username");
  if (username === "") return refuse("the input registry-username is empty");
  const password = input(env, "registry-password");
  if (password === "") return refuse("the input registry-password is empty");
  return accept({ checkout, registry: registry.value, username, password });
}

/** The arguments of timber's one command for the push: what the checkout's run left. */
export const cacheArgs: readonly string[] = ["push", "--left", "--json"];

/**
 * The environment timber's push runs in: timber's environment for any
 * run, the step's PATH and PROTO_HOME among it, so its build seam runs
 * the job's git and moon, less TIMBER_DRIVE, so it binds the local drive
 * and asks for no job's cloud.
 */
export function cacheEnv(
  runner: Readonly<Record<string, string>>,
  folder: RunFolder,
): Record<string, string> {
  const env = timberEnv(runner, folder);
  delete env.TIMBER_DRIVE;
  return env;
}

/** What the step makes of timber's push: its outputs, and its failure's words. */
export interface CacheOutcome {
  /** The output answer; undefined where timber printed no answer. */
  readonly answer: Kind | undefined;
  /** The output result, timber's JSON answer as printed; undefined where it printed none. */
  readonly result: string | undefined;
  /** The step's failure, in timber's words; undefined where the step succeeds. */
  readonly failed: string | undefined;
}

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function kindOf(value: unknown): Kind | undefined {
  return isObject(value) && kinds.includes(value.answer as Kind)
    ? (value.answer as Kind)
    : undefined;
}

/**
 * The outcome of a push: `answer` the worse of timber's answer and its
 * exit, `result` its answer as printed, and the step's failure on any
 * exit but 0, in timber's words: its whole refusal, each entry that did
 * not answer ok by its build, or its exit code and standard error.
 */
export function readCachePush(ran: Ran): CacheOutcome {
  let printed: unknown;
  try {
    printed = JSON.parse(ran.stdout);
  } catch {
    printed = undefined;
  }
  const top = kindOf(printed);
  if (top === undefined || !isObject(printed)) {
    return {
      answer: undefined,
      result: undefined,
      failed: `timber push printed no answer: it exited ${ran.code}: ${ran.stderr.trim()}`,
    };
  }
  const answer = worst([top, exitKind(ran.code)]);
  const result = ran.stdout.trim();
  if (top !== "ok") {
    return { answer, result, failed: `timber push answered ${reasonWords(printed)}` };
  }
  if (ran.code === 0) return { answer, result, failed: undefined };
  const value = isObject(printed.value) ? printed.value : {};
  const entries = Array.isArray(value.entries) ? value.entries : [];
  const words = entries
    .map((each) => (isObject(each) ? each : {}))
    .filter((each) => kindOf(each) !== "ok")
    .map(
      (each) => `${typeof each.build === "string" ? each.build : "a build"}: ${reasonWords(each)}`,
    );
  const said = words.length === 0 ? ran.stderr.trim() : words.join("\n");
  return { answer, result, failed: `timber push exited ${ran.code}: ${said}` };
}
