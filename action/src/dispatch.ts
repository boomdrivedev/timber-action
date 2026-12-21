// The run's workflow dispatch: the cloud's one way to start an apply's job
// (the-cloud-reaches-github-through-the-one-boomdrive-app-in-every-stage).
// The event file's inputs name the drive, the component, and exactly one
// of the environment to apply and the after channel to follow. With the
// environment, they may name the channel that the environment's
// installation follows for this apply, such as one channel that the
// pattern alpha/* makes (each-bolt-moves-an-alpha-channel-of-its-own);
// with after, a channel is refused, since a follow takes none. Each name is
// one word. GitHub gives an empty string for an optional input left out,
// so an empty value counts as not named.

import { accept, type Checked, refuse } from "./checked.ts";

/** What the dispatch asks the run to do: apply an environment, or follow an after channel. */
export type Target =
  | {
      readonly kind: "environment";
      readonly environment: string;
      /** The channel the installation follows for this apply, where the dispatch names one. */
      readonly channel: string | undefined;
    }
  | { readonly kind: "after"; readonly channel: string };

export interface Dispatch {
  /** The drive's id. */
  readonly drive: string;
  /** The component, where the dispatch names one. */
  readonly component: string | undefined;
  readonly target: Target;
}

const drive = /^[A-Za-z0-9_-]+$/;
// One word: no whitespace and no control character.
const word = /^[^\s\p{Cc}]+$/u;

/** Reads the dispatch from the event file's text. */
export function readDispatch(eventText: string): Checked<Dispatch> {
  let event: unknown;
  try {
    event = JSON.parse(eventText);
  } catch (error) {
    return refuse(`the run's event file is not JSON: ${(error as Error).message}`);
  }
  const inputs = isObject(event) && isObject(event.inputs) ? event.inputs : {};

  const named: Record<string, string | undefined> = {};
  for (const name of ["drive", "component", "environment", "channel", "after"]) {
    const value = inputs[name];
    if (value === undefined || value === null || value === "") {
      named[name] = undefined;
    } else if (typeof value !== "string") {
      return refuse(`the dispatch's input ${name} is not text: ${JSON.stringify(value)}`);
    } else {
      named[name] = value;
    }
  }

  if (named.drive === undefined) {
    return refuse("the dispatch names no drive: its input drive is empty or not given");
  }
  if (!drive.test(named.drive)) {
    return refuse(
      `the dispatch's drive is not a drive's id, of letters, digits, - and _: ${JSON.stringify(named.drive)}`,
    );
  }
  for (const name of ["component", "environment", "channel", "after"]) {
    const value = named[name];
    if (value !== undefined && !word.test(value)) {
      return refuse(
        `the dispatch's ${name} is not one word: it holds whitespace or a control character: ${JSON.stringify(value)}`,
      );
    }
  }
  const { environment, channel, after } = named;
  if (environment !== undefined && after !== undefined) {
    return refuse(
      "the dispatch names both environment and after, and names exactly one of the two",
    );
  }
  if (channel !== undefined && after !== undefined) {
    return refuse(
      "the dispatch names both channel and after, and a follow of an after channel takes no channel",
    );
  }
  const target: Target | undefined =
    environment !== undefined
      ? { kind: "environment", environment, channel }
      : after !== undefined
        ? { kind: "after", channel: after }
        : undefined;
  if (target === undefined) {
    return refuse(
      "the dispatch names neither environment nor after, and names exactly one of the two",
    );
  }
  return accept({ drive: named.drive, component: named.component, target });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
