// The input credentials: one credential on each line, as <name>=<value>.
// The name is the text before the first =, of letters, digits, - and _.
// The value is the rest of the line, without its line ending. A blank line
// is skipped. A line with no value, <name>=, names no credential for the
// run: GitHub gives each run only its own environment's secrets, so one
// step lists every environment's credentials, and a credential with no
// value is an error only where the installation being applied names it,
// which timber's apply refuses (a-targets-credential-is-a-file-the-host-names).
// Such a line is answered apart, by its name and its number, for the log.
// A line with no =, no name or a name of another form, and two lines of
// one name whatever their values, are refused. A refusal names the line's
// number, and the name where the line has one, and never a value.

import { join } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";
import type { System } from "./system.ts";
import { masks } from "./workflow.ts";

export interface Credential {
  readonly name: string;
  readonly value: string;
}

/** A line that gave its name no value: the name, and the line's number. */
export interface NoValue {
  readonly name: string;
  readonly line: number;
}

/** What the credentials input names: each credential with a value, and apart each name with none. */
export interface Credentials {
  /** Each credential whose line gave a value, in their lines' order. */
  readonly credentials: Credential[];
  /** Each name whose line gave no value, in their lines' order. */
  readonly noValue: NoValue[];
}

const name = /^[A-Za-z0-9_-]+$/;

/** Reads the credentials input as the runner gives it, untrimmed. */
export function readCredentials(text: string): Checked<Credentials> {
  const credentials: Credential[] = [];
  const noValue: NoValue[] = [];
  const lineOf = new Map<string, number>();
  const lines = text.split("\n");
  for (const [index, raw] of lines.entries()) {
    const number = index + 1;
    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    if (line.trim() === "") continue;
    const equals = line.indexOf("=");
    if (equals < 0) {
      return refuse(
        `line ${number} of the input credentials holds no =, and each line is <name>=<value>`,
      );
    }
    const named = line.slice(0, equals);
    const value = line.slice(equals + 1);
    if (named === "") {
      return refuse(`line ${number} of the input credentials names no credential before its =`);
    }
    if (!name.test(named)) {
      return refuse(
        `line ${number} of the input credentials names ${JSON.stringify(named)}, which is not a name of letters, digits, - and _`,
      );
    }
    const before = lineOf.get(named);
    if (before !== undefined) {
      return refuse(`lines ${before} and ${number} of the input credentials both name ${named}`);
    }
    lineOf.set(named, number);
    if (value === "") noValue.push({ name: named, line: number });
    else credentials.push({ name: named, value });
  }
  return accept({ credentials, noValue });
}

/** The log's line for a name whose line gave no value: its name and its line's number, and no value. */
export function noValueWords({ name, line }: NoValue): string {
  return `line ${line} of the input credentials gives ${name} no value, so this run names no credential ${name}, and timber's apply refuses it where the installation it applies names it`;
}

/**
 * Asks the runner to mask each credential's value and each other secret,
 * the registry's password, the checkout's token and the job's own token,
 * before the run prints anything else.
 */
export function askMasks(
  system: System,
  credentials: readonly Credential[],
  secrets: readonly string[],
): void {
  for (const value of [...credentials.map((credential) => credential.value), ...secrets]) {
    for (const line of masks(value)) system.print(line);
  }
}

/**
 * Writes each credential's value, and nothing else, to a file of its own
 * in the folder, with mode 0600. Answers each name and its file's absolute
 * path, for timber's [credentials].
 */
export async function writeCredentials(
  system: System,
  credentials: readonly Credential[],
  folder: string,
): Promise<Record<string, string>> {
  const files: Record<string, string> = {};
  if (credentials.length === 0) return files;
  await system.makeFolder(folder, 0o700);
  for (const { name, value } of credentials) {
    const path = join(folder, name);
    await system.writeFile(path, value, 0o600);
    files[name] = path;
  }
  return files;
}
