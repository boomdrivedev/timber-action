// timber's runs: the command lines of the apply and the follow, the
// environment each runs in, and the reading of timber's answer. timber
// prints one JSON document, {"answer": "ok" | "refused" | "unreadable" |
// "absent", ...}, as timber 0.18.0 prints it (timber-seams' answer_json).
// A follow's ok answer holds each channel it followed, each answered on
// its own and naming its channel as {"component", "name"}
// (timber-core's Follows).

import type { Dispatch } from "./dispatch.ts";
import type { RunFolder } from "./folder.ts";
import type { Ran } from "./system.ts";

export const kinds = ["ok", "refused", "unreadable", "absent"] as const;
export type Kind = (typeof kinds)[number];

/** The arguments of timber's one command for the dispatch: an apply, or a follow of the component. */
export function timberArgs(dispatch: Dispatch): string[] {
  const component = dispatch.component === undefined ? [] : ["--component", dispatch.component];
  const drive = ["--drive", dispatch.drive, "--json"];
  return dispatch.target.kind === "environment"
    ? ["apply", dispatch.target.environment, ...component, ...drive]
    : ["follow", ...component, ...drive];
}

/**
 * The environment timber runs in: the runner's, without the action's own
 * inputs, which hold the credentials, the password and the token, and
 * with timber's configuration, state, data and Docker folders the run's.
 */
export function timberEnv(
  runner: Readonly<Record<string, string>>,
  folder: RunFolder,
): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [name, value] of Object.entries(runner)) {
    if (!name.startsWith("INPUT_") && !name.startsWith("STATE_")) env[name] = value;
  }
  return {
    ...env,
    XDG_CONFIG_HOME: folder.config,
    XDG_STATE_HOME: folder.state,
    XDG_DATA_HOME: folder.data,
    DOCKER_CONFIG: folder.docker,
  };
}

/** What the step makes of timber's run: its outputs, and its failure's words. */
export interface Outcome {
  /** The output answer, where timber answered for what was dispatched. */
  readonly answer: Kind | undefined;
  /** The output result: timber's JSON answer as printed. */
  readonly result: string;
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

/** An answer that is not ok, in timber's words: its source, what, why and what the source said. */
export function reasonWords(answer: Json): string {
  const kind = kindOf(answer) ?? "unreadable";
  const reason = answer[kind];
  if (!isObject(reason)) return kind;
  const source = isObject(reason.source)
    ? ` by ${String(reason.source.seam)} (${String(reason.source.profile)})`
    : "";
  const what = typeof reason.what === "string" ? `: ${reason.what}` : "";
  const why =
    reason.why === undefined
      ? ""
      : `: ${typeof reason.why === "string" ? reason.why : JSON.stringify(reason.why)}`;
  const said = typeof reason.said === "string" ? `\n${reason.said.replace(/\n$/, "")}` : "";
  const unrecorded =
    typeof reason.unrecorded === "string"
      ? `\nthe keeper did not record the refusal: ${reason.unrecorded}`
      : "";
  return `${kind}${source}${what}${why}${said}${unrecorded}`;
}

/** Reads timber's run as JSON, or a failure naming its exit code and its standard error. */
function parse(command: string, ran: Ran): { answer: Json } | { failed: Outcome } {
  let printed: unknown;
  try {
    printed = JSON.parse(ran.stdout);
  } catch {
    printed = undefined;
  }
  if (kindOf(printed) === undefined) {
    return {
      failed: {
        answer: undefined,
        result: ran.stdout.trim(),
        failed: `timber ${command} printed no answer: it exited ${ran.code}: ${ran.stderr.trim()}`,
      },
    };
  }
  return { answer: printed as Json };
}

/** The outcome of an apply: its answer, and the step's failure on any answer but ok. */
export function readApply(ran: Ran): Outcome {
  const parsed = parse("apply", ran);
  if ("failed" in parsed) return parsed.failed;
  const kind = kindOf(parsed.answer) as Kind;
  const result = ran.stdout.trim();
  if (kind !== "ok") {
    return { answer: kind, result, failed: `timber apply answered ${reasonWords(parsed.answer)}` };
  }
  if (ran.code !== 0) {
    return {
      answer: kind,
      result,
      failed: `timber apply answered ok and exited ${ran.code}: ${ran.stderr.trim()}`,
    };
  }
  return { answer: kind, result, failed: undefined };
}

/** A followed channel as a person names it: `<component>/<name>`, or its name where it has no component. */
function spelled(channel: unknown): string {
  if (!isObject(channel)) return JSON.stringify(channel);
  const name = String(channel.name);
  return typeof channel.component === "string" ? `${channel.component}/${name}` : name;
}

/**
 * The outcome of a follow for the dispatched after channel: the answer
 * for that channel, held among them, and the step's failure where follow
 * exits other than 0 or names no such channel.
 */
export function readFollow(ran: Ran, channel: string, component: string | undefined): Outcome {
  const parsed = parse("follow", ran);
  if ("failed" in parsed) return parsed.failed;
  const result = ran.stdout.trim();
  const top = kindOf(parsed.answer) as Kind;
  if (top !== "ok") {
    return { answer: top, result, failed: `timber follow answered ${reasonWords(parsed.answer)}` };
  }
  const value = parsed.answer.value;
  const channels = isObject(value) && Array.isArray(value.channels) ? value.channels : [];
  const followed = channels.filter(isObject);
  const dispatched = followed.find(
    (each) =>
      isObject(each.channel) &&
      each.channel.name === channel &&
      (component === undefined || each.channel.component === component),
  );
  if (dispatched === undefined) {
    const named = followed.map((each) => spelled(each.channel));
    const wanted = component === undefined ? channel : `${component}/${channel}`;
    return {
      answer: undefined,
      result,
      failed: `timber follow names no channel ${wanted}: it followed ${named.length === 0 ? "no channel" : named.join(", ")}`,
    };
  }
  const answer = kindOf(dispatched) ?? "unreadable";
  if (ran.code !== 0 || answer !== "ok") {
    const words = followed
      .filter((each) => kindOf(each) !== "ok")
      .map((each) => `${spelled(each.channel)}: ${reasonWords(each)}`);
    const said = words.length === 0 ? ran.stderr.trim() : words.join("\n");
    return { answer, result, failed: `timber follow exited ${ran.code}: ${said}` };
  }
  return { answer, result, failed: undefined };
}
