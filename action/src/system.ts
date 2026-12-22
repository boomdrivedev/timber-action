// The one seam of the action: every effect it has on the runner. Each
// module that decides takes values and returns values; run.ts reaches the
// runner only through a System. node-system.ts is the real profile, and
// system.fake.ts the fake that the unit tests use. One suite,
// system.seam.test.ts, holds both to the same answers.

/** What a program answered: its exit code and what it printed. */
export interface Ran {
  /** The exit code, or 128 plus the signal's number where a signal ended it. */
  readonly code: number;
  readonly stdout: string;
  readonly stderr: string;
}

/** A download's bytes, or the answer that refused them. */
export type Fetched =
  | { readonly ok: true; readonly bytes: Uint8Array }
  | {
      readonly ok: false;
      /** The HTTP status and its words, or the error's words. */
      readonly answer: string;
    };

/** What a request sends: its method, its headers and its body, where it has one. */
export interface SendOptions {
  readonly method: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body?: string;
}

/** A request's answer, whatever its status, or the words of a request that got none. */
export type Sent =
  | { readonly ok: true; readonly status: number; readonly text: string }
  | { readonly ok: false; readonly words: string };

/** How a program runs: its whole environment, and its working folder. */
export interface RunOptions {
  /** The program's whole environment: it inherits no other variable. */
  readonly env: Readonly<Record<string, string>>;
  readonly cwd?: string;
}

export interface System {
  /** The runner's environment, as the step was given it. */
  environment(): Readonly<Record<string, string>>;

  /** A file's text, or undefined where no file is at the path. */
  readText(path: string): Promise<string | undefined>;

  /** Downloads the bytes at an address, following its redirects. */
  download(url: string, headers?: Readonly<Record<string, string>>): Promise<Fetched>;

  /**
   * Sends one request and answers its status and its text, whatever the
   * status. It follows no redirect, so no bearer goes to another host,
   * and it stops after 20 seconds.
   */
  send(url: string, options: SendOptions): Promise<Sent>;

  /** Waits so many milliseconds. */
  wait(milliseconds: number): Promise<void>;

  /** Runs a program with an argument list, never through a shell. */
  run(program: string, args: readonly string[], options: RunOptions): Promise<Ran>;

  /** Makes a folder and its parents, the folder itself with the mode. */
  makeFolder(path: string, mode: number): Promise<void>;

  /** Makes a new folder of its own under the parent, with mode 0700, and answers its path. */
  makeUniqueFolder(parent: string, prefix: string): Promise<string>;

  /** Writes a file, which then has the mode whatever the umask. */
  writeFile(path: string, data: string | Uint8Array, mode: number): Promise<void>;

  /** Appends text to a file, making it where it is not. */
  appendFile(path: string, text: string): Promise<void>;

  /** Removes a folder and all it holds. A folder that is not there is no error. */
  removeFolder(path: string): Promise<void>;

  /** Prints one line to the run's log. */
  print(line: string): void;
}
