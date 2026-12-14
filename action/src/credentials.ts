// The input credentials: one credential on each line, as <name>=<value>.
// The name is the text before the first =, of letters, digits, - and _.
// The value is the rest of the line, without its line ending. A blank line
// is skipped. A refusal names the line's number, and the name where the
// line has one, and never a value.

import { accept, type Checked, refuse } from "./checked.ts";

export interface Credential {
  readonly name: string;
  readonly value: string;
}

const name = /^[A-Za-z0-9_-]+$/;

/** Reads the credentials input as the runner gives it, untrimmed. */
export function readCredentials(text: string): Checked<Credential[]> {
  const credentials: Credential[] = [];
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
    if (value === "") {
      return refuse(`line ${number} of the input credentials gives ${named} no value`);
    }
    const before = lineOf.get(named);
    if (before !== undefined) {
      return refuse(`lines ${before} and ${number} of the input credentials both name ${named}`);
    }
    lineOf.set(named, number);
    credentials.push({ name: named, value });
  }
  return accept(credentials);
}
