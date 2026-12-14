// The runner's workflow commands, which the action writes itself: a line
// of $GITHUB_OUTPUT or $GITHUB_STATE, and the ::add-mask:: and ::error::
// commands of the log.

import { randomUUID } from "node:crypto";

/** A name and its value as a line of a file command, in the heredoc form where the value holds a line break. */
export function fileCommand(name: string, value: string): string {
  if (!/[\r\n]/.test(value)) return `${name}=${value}\n`;
  let delimiter = `timber_action_${randomUUID()}`;
  while (value.includes(delimiter)) delimiter = `timber_action_${randomUUID()}`;
  return `${name}<<${delimiter}\n${value}\n${delimiter}\n`;
}

function escapeData(text: string): string {
  return text.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
}

/** Asks the runner to mask each line of a value in the log. */
export function masks(value: string): string[] {
  return value
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .map((line) => `::add-mask::${escapeData(line)}`);
}

/** Marks the step's failure in the log. */
export function error(words: string): string {
  return `::error::${escapeData(words)}`;
}
