// The fake profile of the seam, which the unit tests use: a runner in
// memory. It keeps every file and folder in a table, answers each download
// from the bytes it serves, answers each request from the queue of its
// address, and runs each program by the handler given for
// it. It records each act, so a test sees what a run did, in order. The
// seam suite, system.seam.test.ts, proves it against the real profile.

import { dirname } from "node:path";
import type { Fetched, Ran, RunOptions, SendOptions, Sent, System } from "./system.ts";

/** One act of a run on the runner, in the order it happened. */
export type Act =
  | { readonly kind: "download"; readonly url: string }
  | {
      readonly kind: "send";
      readonly url: string;
      readonly method: string;
      readonly headers: Readonly<Record<string, string>>;
      readonly body: string | undefined;
    }
  | { readonly kind: "wait"; readonly milliseconds: number }
  | {
      readonly kind: "run";
      readonly program: string;
      readonly args: readonly string[];
      readonly env: Readonly<Record<string, string>>;
      readonly cwd: string | undefined;
    }
  | { readonly kind: "folder"; readonly path: string; readonly mode: number }
  | { readonly kind: "write"; readonly path: string; readonly mode: number }
  | { readonly kind: "append"; readonly path: string; readonly text: string }
  | { readonly kind: "remove"; readonly path: string };

/** A program of the fake: what it answers for its arguments and options. */
export type Program = (
  args: readonly string[],
  options: RunOptions,
  system: FakeSystem,
) => Ran | Promise<Ran>;

interface File {
  bytes: Uint8Array;
  mode: number;
}

export class FakeSystem implements System {
  readonly acts: Act[] = [];
  readonly printed: string[] = [];
  readonly files = new Map<string, File>();
  readonly folders = new Map<string, number>();
  readonly served = new Map<string, Uint8Array>();
  /** The answers of each address, which its requests take in turn. An address with none left is no server. */
  readonly answers = new Map<string, Sent[]>();
  readonly programs = new Map<string, Program>();
  private readonly env: Record<string, string>;
  private unique = 0;

  constructor(env: Readonly<Record<string, string>> = {}) {
    this.env = { ...env };
  }

  environment(): Readonly<Record<string, string>> {
    return { ...this.env };
  }

  /** Sets a variable of the runner's environment. */
  setEnv(name: string, value: string): void {
    this.env[name] = value;
  }

  /** Puts a file in place, as the runner would hold it before the step. */
  place(path: string, data: string | Uint8Array, mode = 0o644): void {
    this.files.set(path, { bytes: bytesOf(data), mode });
  }

  /** A file's text, read with no act recorded. */
  text(path: string): string | undefined {
    const file = this.files.get(path);
    return file === undefined ? undefined : new TextDecoder().decode(file.bytes);
  }

  /** A file's or a folder's mode, read with no act recorded. */
  modeOf(path: string): number | undefined {
    return this.files.get(path)?.mode ?? this.folders.get(path);
  }

  /** The acts of one kind, in order. */
  actsOf<K extends Act["kind"]>(kind: K): Extract<Act, { kind: K }>[] {
    return this.acts.filter((act): act is Extract<Act, { kind: K }> => act.kind === kind);
  }

  async readText(path: string): Promise<string | undefined> {
    return this.text(path);
  }

  async download(url: string): Promise<Fetched> {
    this.acts.push({ kind: "download", url });
    const bytes = this.served.get(url);
    if (bytes === undefined) return { ok: false, answer: "404 Not Found" };
    return { ok: true, bytes: new Uint8Array(bytes) };
  }

  async send(url: string, options: SendOptions): Promise<Sent> {
    const { method, headers, body } = options;
    this.acts.push({ kind: "send", url, method, headers: { ...headers }, body });
    return (
      this.answers.get(url)?.shift() ?? { ok: false, words: `fetch failed: no server at ${url}` }
    );
  }

  async wait(milliseconds: number): Promise<void> {
    this.acts.push({ kind: "wait", milliseconds });
  }

  async run(program: string, args: readonly string[], options: RunOptions): Promise<Ran> {
    this.acts.push({
      kind: "run",
      program,
      args: [...args],
      env: { ...options.env },
      cwd: options.cwd,
    });
    const handler = this.programs.get(program);
    if (handler === undefined) {
      return { code: 127, stdout: "", stderr: `spawn ${program} ENOENT\n` };
    }
    return handler([...args], options, this);
  }

  async makeFolder(path: string, mode: number): Promise<void> {
    this.acts.push({ kind: "folder", path, mode });
    for (let parent = dirname(path); !this.folders.has(parent); parent = dirname(parent)) {
      if (parent === dirname(parent)) break;
      this.folders.set(parent, 0o755);
    }
    this.folders.set(path, mode);
  }

  async makeUniqueFolder(parent: string, prefix: string): Promise<string> {
    this.within(parent);
    this.unique += 1;
    const path = `${parent}/${prefix}${this.unique}`;
    this.acts.push({ kind: "folder", path, mode: 0o700 });
    this.folders.set(path, 0o700);
    return path;
  }

  async writeFile(path: string, data: string | Uint8Array, mode: number): Promise<void> {
    this.within(dirname(path));
    this.acts.push({ kind: "write", path, mode });
    this.files.set(path, { bytes: bytesOf(data), mode });
  }

  async appendFile(path: string, text: string): Promise<void> {
    this.within(dirname(path));
    this.acts.push({ kind: "append", path, text });
    const before = this.files.get(path);
    const added = bytesOf(text);
    if (before === undefined) {
      this.files.set(path, { bytes: added, mode: 0o644 });
      return;
    }
    const bytes = new Uint8Array(before.bytes.length + added.length);
    bytes.set(before.bytes);
    bytes.set(added, before.bytes.length);
    before.bytes = bytes;
  }

  async removeFolder(path: string): Promise<void> {
    this.acts.push({ kind: "remove", path });
    const within = (each: string) => each === path || each.startsWith(`${path}/`);
    for (const each of [...this.files.keys()]) if (within(each)) this.files.delete(each);
    for (const each of [...this.folders.keys()]) if (within(each)) this.folders.delete(each);
  }

  print(line: string): void {
    this.printed.push(line);
  }

  /** Puts a folder in place, as the runner would hold it before the step. */
  placeFolder(path: string, mode = 0o755): void {
    this.folders.set(path, mode);
  }

  /** Refuses as the runner does where a folder is not there. */
  private within(folder: string): void {
    if (!this.folders.has(folder)) {
      throw Object.assign(new Error(`ENOENT: no such file or directory, '${folder}'`), {
        code: "ENOENT",
      });
    }
  }
}

function bytesOf(data: string | Uint8Array): Uint8Array {
  return typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
}
