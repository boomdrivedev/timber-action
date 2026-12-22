// The real profile of the seam: Node's own modules on the runner.

import { spawn } from "node:child_process";
import { constants } from "node:os";
import { appendFile, chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import type { Fetched, Ran, RunOptions, SendOptions, Sent, System } from "./system.ts";

/** How long one request may take, in milliseconds. */
const within = 20_000;

export class NodeSystem implements System {
  environment(): Readonly<Record<string, string>> {
    const environment: Record<string, string> = {};
    for (const [name, value] of Object.entries(process.env)) {
      if (value !== undefined) environment[name] = value;
    }
    return environment;
  }

  async readText(path: string): Promise<string | undefined> {
    try {
      return await readFile(path, "utf8");
    } catch (error) {
      if (isCode(error, "ENOENT")) return undefined;
      throw error;
    }
  }

  async download(url: string, headers: Readonly<Record<string, string>> = {}): Promise<Fetched> {
    let response: Response;
    try {
      response = await fetch(url, { headers, redirect: "follow" });
    } catch (error) {
      return { ok: false, answer: wordsOf(error) };
    }
    if (!response.ok) {
      await response.body?.cancel();
      const words = response.statusText === "" ? "" : ` ${response.statusText}`;
      return { ok: false, answer: `${response.status}${words}` };
    }
    try {
      return { ok: true, bytes: new Uint8Array(await response.arrayBuffer()) };
    } catch (error) {
      return { ok: false, answer: wordsOf(error) };
    }
  }

  async send(url: string, options: SendOptions): Promise<Sent> {
    try {
      const response = await fetch(url, {
        method: options.method,
        headers: options.headers,
        ...(options.body === undefined ? {} : { body: options.body }),
        redirect: "manual",
        signal: AbortSignal.timeout(within),
      });
      return { ok: true, status: response.status, text: await response.text() };
    } catch (error) {
      return { ok: false, words: wordsOf(error) };
    }
  }

  async wait(milliseconds: number): Promise<void> {
    await sleep(milliseconds);
  }

  run(program: string, args: readonly string[], options: RunOptions): Promise<Ran> {
    return new Promise((resolve) => {
      const child = spawn(program, [...args], {
        env: { ...options.env },
        ...(options.cwd === undefined ? {} : { cwd: options.cwd }),
        shell: false,
        stdio: ["ignore", "pipe", "pipe"],
      });
      const stdout: Buffer[] = [];
      const stderr: Buffer[] = [];
      const text = (chunks: Buffer[]) => Buffer.concat(chunks).toString("utf8");
      let settled = false;
      const settle = (ran: Ran) => {
        if (settled) return;
        settled = true;
        resolve(ran);
      };
      child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
      child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
      // A program that never started answers as a shell does, 127.
      child.on("error", (error) => {
        if (child.pid === undefined)
          settle({ code: 127, stdout: "", stderr: `${wordsOf(error)}\n` });
      });
      child.on("close", (code, signal) => {
        const signalled = signal === null ? 1 : 128 + (constants.signals[signal] ?? 0);
        settle({ code: code ?? signalled, stdout: text(stdout), stderr: text(stderr) });
      });
    });
  }

  async makeFolder(path: string, mode: number): Promise<void> {
    await mkdir(path, { recursive: true, mode });
    await chmod(path, mode);
  }

  async makeUniqueFolder(parent: string, prefix: string): Promise<string> {
    const folder = await mkdtemp(join(parent, prefix));
    await chmod(folder, 0o700);
    return folder;
  }

  async writeFile(path: string, data: string | Uint8Array, mode: number): Promise<void> {
    await writeFile(path, data, { mode });
    await chmod(path, mode);
  }

  async appendFile(path: string, text: string): Promise<void> {
    await appendFile(path, text, "utf8");
  }

  async removeFolder(path: string): Promise<void> {
    await rm(path, { recursive: true, force: true });
  }

  print(line: string): void {
    process.stdout.write(`${line}\n`);
  }
}

function isCode(error: unknown, code: string): boolean {
  return error instanceof Error && (error as NodeJS.ErrnoException).code === code;
}

function wordsOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const cause = error.cause instanceof Error ? `: ${error.cause.message}` : "";
  return `${error.message}${cause}`;
}
