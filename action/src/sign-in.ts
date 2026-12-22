// The run's sign-in to the cloud: the job's GitHub identity token, asked
// with the cloud's origin as its audience, traded at
// `POST <origin>/ci/v2/sync-token` for an answer that names the one
// registry of the drive's account and the drive's path in it
// (cloud-sign-in; timber-binds-the-registry-of-the-checkouts-drive). It is
// the trade that timber makes for itself, in timber's
// crates/timber/src/profiles/drive_store/drive/job.rs, read by the same
// rules: the action reads the registry's host from it before timber runs,
// for the registry's login. Both tokens are masked as they come, stay in
// memory, and are dropped: timber trades for its own.

import { accept, type Checked, refuse } from "./checked.ts";
import { type Registry, readRegistry } from "./inputs.ts";
import type { System } from "./system.ts";
import { masks } from "./workflow.ts";

/** timber's cloud, the address of a job that sets no TIMBER_CLOUD. */
export const timbersCloud = "https://app.timber.dev";

/** The registry that the sign-in names for the run. */
export interface SignedIn {
  readonly registry: Registry;
  /** Whether the registry is the cloud's own, which timber signs in to itself. */
  readonly hosted: boolean;
}

// The hosts that weir takes plain http for, as a URL writes each.
const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);
// The answers of a cloud that is busy, whatever their body.
const busy = new Set([429, 502, 503, 504]);
/** The waits before the second try and the third, in milliseconds. */
const waits = [2_000, 5_000];

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** The cloud's origin: TIMBER_CLOUD's, else timber's cloud, as timber reads it. */
export function cloudOrigin(env: Readonly<Record<string, string>>): Checked<string> {
  const address = env.TIMBER_CLOUD ?? "";
  if (address === "") return accept(timbersCloud);
  const refused = (why: string) =>
    refuse<string>(
      `TIMBER_CLOUD is not the address of a cloud, an https origin: ${JSON.stringify(address)} ${why}`,
    );
  if (!URL.canParse(address)) return refused("does not read as an address");
  const url = new URL(address);
  if (url.protocol === "http:" && !loopback.has(url.hostname))
    return refused("is plain http, which only a loopback host takes");
  if (url.protocol !== "https:" && url.protocol !== "http:")
    return refused("is neither https nor http");
  return accept(url.origin);
}

/** Signs in to the cloud for the drive, and answers the registry it names. */
export async function signIn(
  system: System,
  env: Readonly<Record<string, string>>,
  drive: string,
): Promise<Checked<SignedIn>> {
  const origin = cloudOrigin(env);
  if (!origin.ok) return origin;
  const cloud = origin.value;
  let last = "";
  for (let attempt = 0; attempt <= waits.length; attempt += 1) {
    if (attempt > 0) await system.wait(waits[attempt - 1] ?? 0);
    // The cloud takes each identity token once, so each try asks its own.
    const identity = await identityToken(system, env, cloud);
    if (!identity.ok) return identity;
    const sent = await system.send(`${cloud}/ci/v2/sync-token`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${identity.value}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ store: `timber_${drive}` }),
    });
    if (sent.ok && !busy.has(sent.status)) {
      return sent.status === 200
        ? readAnswer(system, cloud, drive, sent.text)
        : refuse(refusalWords(cloud, sent.status, sent.text));
    }
    last = sent.ok ? `it answered ${sent.status}` : `it was not reached: ${sent.words}`;
  }
  return refuse(`the sign-in to ${cloud} failed in each of three tries, and in the last ${last}`);
}

/** Asks the job's identity token for the cloud, and masks it. */
async function identityToken(
  system: System,
  env: Readonly<Record<string, string>>,
  cloud: string,
): Promise<Checked<string>> {
  const address = env.ACTIONS_ID_TOKEN_REQUEST_URL ?? "";
  const refused = (why: string) =>
    refuse<string>(`GitHub gave the job no identity token at ${address}: ${why}`);
  if (!URL.canParse(address)) return refused("it does not read as an address");
  const url = new URL(address);
  url.searchParams.set("audience", cloud);
  const sent = await system.send(url.href, {
    method: "GET",
    headers: { authorization: `Bearer ${env.ACTIONS_ID_TOKEN_REQUEST_TOKEN ?? ""}` },
  });
  if (!sent.ok) return refused(sent.words);
  if (sent.status !== 200) return refused(`it answered ${sent.status}`);
  const answer = parsed(sent.text);
  const token = isObject(answer) ? answer.value : undefined;
  if (typeof token !== "string" || token === "")
    return refused("it answered 200 with no token in it");
  mask(system, token);
  return accept(token);
}

/** Reads a 200 answer's registry, once its token is masked. Its words hold no other part of the answer. */
function readAnswer(system: System, cloud: string, drive: string, text: string): Checked<SignedIn> {
  const answer = parsed(text);
  if (!isObject(answer)) {
    return refuse(
      `${cloud} answered the sign-in of the drive ${drive} with no JSON object, so it named no registry`,
    );
  }
  if (typeof answer.token === "string") mask(system, answer.token);
  const named = answer.registry;
  if (named === undefined)
    return refuse(`${cloud} named no registry in its answer to the sign-in of the drive ${drive}`);
  if (named === null) {
    return refuse(
      `the account of the drive ${drive} names no registry, so this job has none to publish to or read from: an owner names one in the account's settings at ${cloud}, and then the job runs again`,
    );
  }
  const refused = (why: string) =>
    `${cloud} named a registry of no form for the drive ${drive}, ${JSON.stringify(named)}: ${why}`;
  // No other field, as timber reads it: one the cloud adds comes in a new
  // version of its answer (a-released-schema-version-only-grows).
  if (
    !isObject(named) ||
    typeof named.name !== "string" ||
    typeof named.path !== "string" ||
    typeof named.hosted !== "boolean" ||
    Object.keys(named).length !== 3
  ) {
    return refuse(refused("it is not an object of a name, a path and hosted alone"));
  }
  const registry = readRegistry(`${named.name}/${named.path}`, (why) =>
    refused(`its <name>/<path> ${why}`),
  );
  if (!registry.ok) return registry;
  return accept({ registry: registry.value, hosted: named.hosted });
}

/** The words of an answer that is neither 200 nor busy: the cloud's own where it gives them. */
function refusalWords(cloud: string, status: number, text: string): string {
  const answer = parsed(text);
  if (isObject(answer) && typeof answer.refused === "string" && typeof answer.words === "string")
    return `${cloud} refused the job's sign-in with ${status}, by ${answer.refused}: ${answer.words}`;
  return `${cloud} answered the job's sign-in with ${status} and no words of its own`;
}

function mask(system: System, token: string): void {
  for (const line of masks(token)) system.print(line);
}
