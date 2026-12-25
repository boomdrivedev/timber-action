// timber's runs: the command lines of the apply, the follow, the publish,
// the follow of a version and the close of a deleted branch, the
// environment each runs in, and the reading of timber's answer. An apply
// names the channel that the dispatch names, the one that the
// environment's installation follows for this apply, such as one channel
// that the pattern alpha/* makes (each-bolt-moves-an-alpha-channel-of-its-own).
// The close names the deleted branch, as the publish and the follow name
// the pushed one, and timber judges which channels that branch moved.
// timber prints one JSON document, and exits 0, 1, 3 or 4 where it
// answers ok, refused, unreadable or absent. An answer that is one is
// {"answer": "ok", "value": ...}. An error is {"error": {"kind",
// "message", "next", ...}} with no answer beside it, its kind one of the
// other three (every-tool-prints-an-error-in-one-json-form). A timber
// from before that form, as 0.18.0 to 0.24.6 are, prints an error as
// {"answer": "refused", "refused": {...}}, the reason under its kind
// (timber-seams' answer_json). kindOf and reasonWords read both forms,
// for a whole document and for each part that is answered on its own, and
// nothing else here reads an error.
// A follow's ok answer holds each channel it followed, each
// answered on its own and naming its channel as {"component", "name"}
// (timber-core's Follows and PublishFollowed). A publish's ok answer holds
// the policy's answer and each component's, in the policy's order, each
// naming its component; a component's ok value is {"published":
// "version", "version", "tag", ...}, its version bare and its tag
// carrying the component's prefix, or {"published": "unchanged", ...}
// (timber-core's Publish). Before an environment's apply, two reads that
// move no channel and sign nothing find the revision it applies at:
// status's installations, each naming the version it should run as
// {"answer", "value": {"state": "at", "version", "index"} | {"state":
// "empty"}} (timber-core's InstallationStatus and HeadAt), and verify's
// version, naming the revision its tag names (timber-core's Verified).
// status names an installation once for each channel that it follows,
// its `channel` beside its name, so the one installation of a dispatched
// channel is the one of that `channel`.
// The same installation of status's answer names its setup, `setup`
// beside `applied_by`, one name or a list of names in their install
// order, where a timber that reads the installation's binding hands it
// (an-installation-applied-in-ci-names-its-setup); timber 0.18.0 and
// 0.19.0 name none.

import { accept, type Checked, refuse } from "./checked.ts";
import type { Dispatch } from "./dispatch.ts";
import type { RunFolder } from "./folder.ts";
import type { Ran } from "./system.ts";

const kinds = ["ok", "refused", "unreadable", "absent"] as const;
export type Kind = (typeof kinds)[number];

/**
 * The arguments of timber's one command for the dispatch: an apply, of the
 * dispatched channel where the dispatch names one, or a follow of the
 * component.
 */
export function timberArgs(dispatch: Dispatch): string[] {
  const component = dispatch.component === undefined ? [] : ["--component", dispatch.component];
  const drive = ["--drive", dispatch.drive, "--json"];
  const target = dispatch.target;
  if (target.kind === "after") return ["follow", ...component, ...drive];
  const channel = target.channel === undefined ? [] : ["--channel", target.channel];
  return ["apply", target.environment, ...component, ...channel, ...drive];
}

/** The arguments of status's read, of the dispatched component where the dispatch names one. */
export function statusArgs(dispatch: Dispatch): string[] {
  const component = dispatch.component === undefined ? [] : ["--component", dispatch.component];
  return ["status", ...component, "--drive", dispatch.drive, "--json"];
}

/** The arguments of verify's read of a version of a component. */
export function verifyArgs(version: string, component: string): string[] {
  return ["verify", version, "--component", component, "--json"];
}

/** The arguments of the publish of the push's head, on the pushed branch. */
export function publishArgs(head: string, branch: string, drive: string): string[] {
  return ["publish", head, "--branch", branch, "--drive", drive, "--json"];
}

/** The arguments of the follow of a version the publish named, by its component. */
export function followArgs(release: Release, branch: string, drive: string): string[] {
  return [
    "follow",
    release.version,
    "--component",
    release.component,
    "--branch",
    branch,
    "--drive",
    drive,
    "--json",
  ];
}

/** The arguments of the close of a deleted branch, in the drive. */
export function closeArgs(branch: string, drive: string): string[] {
  return ["close", "--branch", branch, "--drive", drive, "--json"];
}

/** The runner's variables less the action's inputs and saved state, each `INPUT_*` and `STATE_*`. */
export function withoutInputs(runner: Readonly<Record<string, string>>): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [name, value] of Object.entries(runner)) {
    if (!name.startsWith("INPUT_") && !name.startsWith("STATE_")) env[name] = value;
  }
  return env;
}

/**
 * The environment timber runs in: the runner's, without the action's own
 * inputs, which hold the credentials, the password and the token, and
 * with timber's configuration, state, data and Docker folders the run's.
 * Where the run has a drive, TIMBER_DRIVE names it over the runner's, so
 * `timber verify`, which takes no --drive, reads the version in the store
 * that the drive's record of it names.
 */
export function timberEnv(
  runner: Readonly<Record<string, string>>,
  folder: RunFolder,
  drive?: string,
): Record<string, string> {
  return {
    ...withoutInputs(runner),
    XDG_CONFIG_HOME: folder.config,
    XDG_STATE_HOME: folder.state,
    XDG_DATA_HOME: folder.data,
    DOCKER_CONFIG: folder.docker,
    ...(drive === undefined ? {} : { TIMBER_DRIVE: drive }),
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

/** The object `error` of an answer in the one form, where it names its kind in text. */
function errorOf(value: unknown): (Json & { readonly kind: string }) | undefined {
  const error = isObject(value) ? value.error : undefined;
  return isObject(error) && typeof error.kind === "string"
    ? { ...error, kind: error.kind }
    : undefined;
}

/**
 * The kind of an answer, or of a part answered on its own: its error's,
 * where a word that is none of an error's three counts as unreadable, else
 * the one that `answer` names; undefined where it is in neither form.
 */
export function kindOf(value: unknown): Kind | undefined {
  const error = errorOf(value);
  if (error !== undefined) {
    return error.kind === "absent" || error.kind === "refused" ? error.kind : "unreadable";
  }
  return isObject(value) && kinds.includes(value.answer as Kind)
    ? (value.answer as Kind)
    : undefined;
}

/**
 * An answer that is not ok, in timber's words: an error's kind as timber
 * printed it, its message, and each command of its next on a line of its
 * own; or, in the form before it, its source, what, why and what the
 * source said. A member that is missing or of another type is passed over.
 */
export function reasonWords(answer: Json): string {
  const error = errorOf(answer);
  if (error !== undefined) {
    const message =
      typeof error.message === "string" ? `: ${error.message.replace(/\n$/, "")}` : "";
    const next = (Array.isArray(error.next) ? error.next : [])
      .filter((command) => typeof command === "string")
      .map((command) => `\nnext: ${command}`);
    return `${error.kind}${message}${next.join("")}`;
  }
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

/** timber's answer, where its run printed one in timber's form. */
function answered(ran: Ran): Json | undefined {
  let printed: unknown;
  try {
    printed = JSON.parse(ran.stdout);
  } catch {
    return undefined;
  }
  return kindOf(printed) === undefined ? undefined : (printed as Json);
}

/** The words of a run that printed no answer: its exit code and its standard error. */
function noAnswer(command: string, ran: Ran): string {
  return `timber ${command} printed no answer: it exited ${ran.code}: ${ran.stderr.trim()}`;
}

/** Reads timber's run as JSON, or a failure naming its exit code and its standard error. */
function parse(command: string, ran: Ran): { answer: Json } | { failed: Outcome } {
  const answer = answered(ran);
  if (answer === undefined) {
    return {
      failed: { answer: undefined, result: ran.stdout.trim(), failed: noAnswer(command, ran) },
    };
  }
  return { answer };
}

/** The kind an exit code names, as timber exits; an exit that names no kind counts as unreadable. */
export function exitKind(code: number): Kind {
  return code === 0 ? "ok" : code === 1 ? "refused" : code === 4 ? "absent" : "unreadable";
}

const rank: Readonly<Record<Kind, number>> = { ok: 0, absent: 1, refused: 2, unreadable: 3 };

/** The worst of several kinds, unreadable over refused over absent over ok, as timber ranks its exits. */
export function worst(each: readonly Kind[]): Kind {
  return each.reduce<Kind>((worse, kind) => (rank[kind] > rank[worse] ? kind : worse), "ok");
}

/**
 * The kind of a run: the worst of its exit's and its parts' answers, and
 * unreadable where it printed no answer and exited 0.
 */
function runKind(ran: Ran, parts: readonly Kind[] | undefined): Kind {
  if (parts === undefined) return ran.code === 0 ? "unreadable" : exitKind(ran.code);
  return worst([exitKind(ran.code), ...parts]);
}

/**
 * The outcome of a single command, an apply or a close, named by its
 * command: its answer, and the step's failure on any answer but ok or any
 * exit but 0.
 */
export function readCommand(command: "apply" | "close", ran: Ran): Outcome {
  const parsed = parse(command, ran);
  if ("failed" in parsed) return parsed.failed;
  const kind = kindOf(parsed.answer) as Kind;
  const result = ran.stdout.trim();
  if (kind !== "ok") {
    return {
      answer: kind,
      result,
      failed: `timber ${command} answered ${reasonWords(parsed.answer)}`,
    };
  }
  if (ran.code !== 0) {
    return {
      answer: kind,
      result,
      failed: `timber ${command} answered ok and exited ${ran.code}: ${ran.stderr.trim()}`,
    };
  }
  return { answer: kind, result, failed: undefined };
}

/** The version that an installation should run, and its component. */
export interface Should {
  readonly component: string;
  readonly version: string;
}

/** The one installation of the environment's name in status's answer, as read once. */
export interface Installation {
  /** The installation as a person names it: its environment, and its component and its channel where the dispatch names them. */
  readonly wanted: string;
  /** The version it should run, or why status names none. */
  readonly should: Checked<Should>;
  /** Its setup's names in their install order, none where it names no setup; or the refusal of a setup of another form. */
  readonly setup: Checked<readonly string[]>;
}

/**
 * The one installation of the environment's name, of the component and of
 * the channel where each is named, in status's answer, with the version it
 * should run and its setup each read from it; or why status names no one
 * installation.
 */
export function readInstallation(
  ran: Ran,
  environment: string,
  component: string | undefined,
  channel: string | undefined,
): Checked<Installation> {
  const answer = answered(ran);
  if (answer === undefined) return refuse(noAnswer("status", ran));
  if (kindOf(answer) !== "ok") return refuse(`timber status answered ${reasonWords(answer)}`);
  const part = isObject(answer.value) ? answer.value.installations : undefined;
  if (kindOf(part) !== "ok") {
    return refuse(
      `timber status's installations answered ${reasonWords(isObject(part) ? part : {})}`,
    );
  }
  const value = isObject(part) && isObject(part.value) ? part.value : {};
  const listed = Array.isArray(value.installations) ? value.installations.filter(isObject) : [];
  const named = listed.filter(
    (each) =>
      each.installation === environment &&
      (component === undefined || each.component === component) &&
      (channel === undefined || each.channel === channel),
  );
  const wanted = `${environment}${component === undefined ? "" : ` of ${component}`}${channel === undefined ? "" : ` for ${channel}`}`;
  if (named.length === 0) return refuse(`timber status names no installation ${wanted}`);
  if (named.length > 1) {
    const of = named.map((each) => String(each.component)).join(", ");
    return refuse(
      `timber status names ${named.length} installations ${wanted}, of the components ${of}`,
    );
  }
  const [installation] = named as [Json];
  return accept({
    wanted,
    should: shouldOf(installation, wanted),
    setup: setupOf(installation, wanted),
  });
}

/**
 * The version that the one installation of the environment's name, of the
 * component and of the channel where each is named, should run, read from
 * status's answer; or why status names none.
 */
export function readShould(
  ran: Ran,
  environment: string,
  component: string | undefined,
  channel: string | undefined,
): Checked<Should> {
  const found = readInstallation(ran, environment, component, channel);
  return found.ok ? found.value.should : found;
}

/** The version that status's installation should run; or why it names none. */
function shouldOf(installation: Json, wanted: string): Checked<Should> {
  const should = installation.should;
  if (kindOf(should) !== "ok") {
    return refuse(
      `timber status cannot say what ${wanted} should run: ${reasonWords(isObject(should) ? should : {})}`,
    );
  }
  const head = isObject(should) && isObject(should.value) ? should.value : {};
  if (head.state === "empty") {
    return refuse(
      `timber status says ${wanted} should run no version: its channel ${String(installation.channel)} is empty`,
    );
  }
  if (
    head.state !== "at" ||
    typeof head.version !== "string" ||
    typeof installation.component !== "string"
  ) {
    return refuse(`timber status names no version that ${wanted} should run`);
  }
  return accept({ component: installation.component, version: head.version });
}

/**
 * The names of status's installation's setup, in their install order:
 * a string as one name, an array of strings as its names, each name once
 * at its first place, and a setup left out, null or [] as none. Any other
 * value is refused, naming the installation and the value.
 */
function setupOf(installation: Json, wanted: string): Checked<readonly string[]> {
  const setup = installation.setup;
  if (setup === undefined || setup === null) return accept([]);
  if (typeof setup === "string") return accept([setup]);
  if (Array.isArray(setup) && setup.every((each) => typeof each === "string")) {
    return accept([...new Set(setup)]);
  }
  return refuse(
    `timber status's setup of ${wanted} is neither a name nor a list of names: ${JSON.stringify(setup)}`,
  );
}

const commit = /^[0-9a-f]{40}([0-9a-f]{24})?$/;

/** The revision that verify's answer names for the version's tag; or why it names none. */
export function readRevision(ran: Ran): Checked<string> {
  const answer = answered(ran);
  if (answer === undefined) return refuse(noAnswer("verify", ran));
  if (kindOf(answer) !== "ok") return refuse(`timber verify answered ${reasonWords(answer)}`);
  const revision = isObject(answer.value) ? answer.value.revision : undefined;
  if (typeof revision !== "string" || !commit.test(revision)) {
    return refuse(`timber verify names no revision: ${JSON.stringify(revision) ?? "none"}`);
  }
  return accept(revision);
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

/** A version the publish named: its component, its version bare and its tag. */
export interface Release {
  readonly component: string;
  readonly version: string;
  readonly tag: string;
}

/** What the step makes of the publish: its kind, its answer, each version it named, and its failure's words. */
export interface PublishOutcome {
  /** The worst kind of the publish's exit and its answers. */
  readonly kind: Kind;
  /** The output result, the publish's JSON answer as printed; undefined where it printed none. */
  readonly result: string | undefined;
  /** Each component the publish gave a version, in its answer's order. */
  readonly releases: readonly Release[];
  /** The step's failure, in timber's words; undefined where the publish succeeded. */
  readonly failed: string | undefined;
}

/**
 * The outcome of a publish: each component it gave a version, and the
 * step's failure in timber's words for the publish's whole refusal, or
 * for the policy and each component that did not answer ok, or naming
 * the exit code and the standard error where timber printed no answer.
 */
export function readPublish(ran: Ran): PublishOutcome {
  const answer = answered(ran);
  if (answer === undefined) {
    return {
      kind: runKind(ran, undefined),
      result: undefined,
      releases: [],
      failed: noAnswer("publish", ran),
    };
  }
  const result = ran.stdout.trim();
  const top = kindOf(answer) as Kind;
  if (top !== "ok") {
    return {
      kind: runKind(ran, [top]),
      result,
      releases: [],
      failed: `timber publish answered ${reasonWords(answer)}`,
    };
  }
  const value = isObject(answer.value) ? answer.value : {};
  const components = Array.isArray(value.components) ? value.components : [];
  const parts: Kind[] = [];
  const words: string[] = [];
  const releases: Release[] = [];
  const policy = value.policy;
  const policyKind = kindOf(policy) ?? "unreadable";
  parts.push(policyKind);
  if (policyKind !== "ok") words.push(`the policy: ${reasonWords(isObject(policy) ? policy : {})}`);
  for (const each of components) {
    const component = isObject(each) ? each : {};
    const name = typeof component.component === "string" ? component.component : "a component";
    const kind = kindOf(component) ?? "unreadable";
    parts.push(kind);
    if (kind !== "ok") {
      words.push(`${name}: ${reasonWords(component)}`);
      continue;
    }
    const published = isObject(component.value) ? component.value : {};
    if (published.published !== "version") continue;
    if (typeof published.version !== "string" || typeof published.tag !== "string") {
      parts.push("unreadable");
      words.push(`${name}: unreadable: its answer names a version, and no version or no tag`);
      continue;
    }
    releases.push({ component: name, version: published.version, tag: published.tag });
  }
  const kind = runKind(ran, parts);
  const failed =
    words.length > 0
      ? `timber publish exited ${ran.code}: ${words.join("\n")}`
      : ran.code !== 0
        ? `timber publish answered ok and exited ${ran.code}: ${ran.stderr.trim()}`
        : undefined;
  return { kind, result, releases, failed };
}

/** The output published: each version the publish named, by its component, with its version and its tag. */
export function publishedJson(releases: readonly Release[]): string {
  const published: Record<string, { version: string; tag: string }> = {};
  for (const release of releases) {
    published[release.component] = { version: release.version, tag: release.tag };
  }
  return JSON.stringify(published);
}

/** What the step makes of a follow of a version: its kind, and its failure's words. */
export interface FollowOutcome {
  /** The worst kind of the follow's exit and its answers. */
  readonly kind: Kind;
  /** The step's failure, in timber's words; undefined where the follow succeeded. */
  readonly failed: string | undefined;
}

/**
 * The outcome of the follow of a version the publish named: the step's
 * failure, naming the follow's exit and each channel that did not answer
 * ok in timber's words, its whole refusal, or its exit code and its
 * standard error where timber printed no answer. A channel held, with
 * exit 0, is no failure.
 */
export function readVersionFollow(ran: Ran, release: Release): FollowOutcome {
  const command = `follow ${release.version} of ${release.component}`;
  const answer = answered(ran);
  if (answer === undefined) {
    return { kind: runKind(ran, undefined), failed: noAnswer(command, ran) };
  }
  const top = kindOf(answer) as Kind;
  if (top !== "ok") {
    return {
      kind: runKind(ran, [top]),
      failed: `timber ${command} answered ${reasonWords(answer)}`,
    };
  }
  const value = answer.value;
  const channels = isObject(value) && Array.isArray(value.channels) ? value.channels : [];
  const followed = channels.map((each) => (isObject(each) ? each : {}));
  const kind = runKind(
    ran,
    followed.map((each) => kindOf(each) ?? "unreadable"),
  );
  if (kind === "ok") return { kind, failed: undefined };
  const words = followed
    .filter((each) => kindOf(each) !== "ok")
    .map((each) => `${spelled(each.channel)}: ${reasonWords(each)}`);
  const said = words.length === 0 ? ran.stderr.trim() : words.join("\n");
  return { kind, failed: `timber ${command} exited ${ran.code}: ${said}` };
}
