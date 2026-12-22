// The seam suite: the same answers of the real profile, node-system.ts, and
// of the fake, system.fake.ts. The fake has no tests of its own
// (a-fake-is-proved-by-its-seams-suite-alone).

import assert from "node:assert/strict";
import { mkdtemp, realpath, rm, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { NodeSystem } from "./node-system.ts";
import type { RunOptions, System } from "./system.ts";
import { FakeSystem } from "./system.fake.ts";

/** What the suite needs of a profile beside its System. */
interface Profile {
  readonly system: System;
  /** An empty folder the suite writes in. */
  readonly scratch: string;
  /** A program that prints each argument on a line, then SEAM_WORD, HOME and its folder, prints `to stderr` on its standard error, and exits with SEAM_EXIT. */
  readonly echo: { readonly program: string; readonly args: readonly string[] };
  /** Addresses that serve the suite's bytes, redirect to them, and answer 404. */
  readonly addresses: { readonly found: string; readonly moved: string; readonly missing: string };
  /** Addresses of requests: one that answers 403 with the request's method, bearer and body, one that redirects to it, and one with no server. */
  readonly requests: { readonly echoed: string; readonly moved: string; readonly none: string };
  setEnv(name: string, value: string): void;
  modeOf(path: string): Promise<number | undefined>;
  close(): Promise<void>;
}

const served = new TextEncoder().encode("timber's bytes\n");

const echoes = `
for (const argument of process.argv.slice(2)) console.log(argument);
console.log("WORD=" + (process.env.SEAM_WORD ?? "-"));
console.log("HOME=" + (process.env.HOME ?? "-"));
console.log("CWD=" + process.cwd());
process.stderr.write("to stderr\\n");
process.exitCode = Number(process.env.SEAM_EXIT ?? "0");
`;

async function realProfile(): Promise<Profile> {
  const scratch = await realpath(await mkdtemp(join(tmpdir(), "timber-action-seam-")));
  const script = join(scratch, "echo.mjs");
  await writeFile(script, echoes);
  const server = createServer((request, response) => {
    if (request.url === "/asset") {
      response.writeHead(200, { "content-type": "application/octet-stream" });
      response.end(served);
    } else if (request.url === "/moved") {
      response.writeHead(302, { location: "/asset" });
      response.end();
    } else if (request.url === "/echoed") {
      const chunks: Buffer[] = [];
      request.on("data", (chunk: Buffer) => chunks.push(chunk));
      request.on("end", () => {
        response.writeHead(403);
        response.end(
          `${request.method} ${request.headers.authorization} ${Buffer.concat(chunks).toString("utf8")}`,
        );
      });
    } else if (request.url === "/moved-request") {
      response.writeHead(307, { location: "/echoed" });
      response.end("moved");
    } else {
      response.writeHead(404, "Not Found");
      response.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  // A port that a server held and let go, so nothing listens on it.
  const gone = createServer();
  await new Promise<void>((resolve) => gone.listen(0, "127.0.0.1", resolve));
  const closed = (gone.address() as AddressInfo).port;
  await new Promise<void>((resolve) => gone.close(() => resolve()));
  const set: string[] = [];
  return {
    system: new NodeSystem(),
    scratch: join(scratch, "space"),
    echo: { program: process.execPath, args: [script] },
    addresses: { found: `${origin}/asset`, moved: `${origin}/moved`, missing: `${origin}/missing` },
    requests: {
      echoed: `${origin}/echoed`,
      moved: `${origin}/moved-request`,
      none: `http://127.0.0.1:${closed}`,
    },
    setEnv(name, value) {
      process.env[name] = value;
      set.push(name);
    },
    async modeOf(path) {
      try {
        return (await stat(path)).mode & 0o777;
      } catch {
        return undefined;
      }
    },
    async close() {
      for (const name of set) delete process.env[name];
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await rm(scratch, { recursive: true, force: true });
    },
  };
}

async function fakeProfile(): Promise<Profile> {
  const fake = new FakeSystem();
  fake.placeFolder("/scratch");
  fake.programs.set("/bin/echo-seam", (args, options: RunOptions) => ({
    code: Number(options.env.SEAM_EXIT ?? "0"),
    stdout: [
      ...args,
      `WORD=${options.env.SEAM_WORD ?? "-"}`,
      `HOME=${options.env.HOME ?? "-"}`,
      `CWD=${options.cwd ?? "-"}`,
      "",
    ].join("\n"),
    stderr: "to stderr\n",
  }));
  const origin = "http://127.0.0.1:1";
  fake.served.set(`${origin}/asset`, served);
  fake.served.set(`${origin}/moved`, served);
  const requests = {
    echoed: `${origin}/echoed`,
    moved: `${origin}/moved-request`,
    none: "http://127.0.0.1:2",
  };
  fake.answers.set(requests.echoed, [{ ok: true, status: 403, text: "POST Bearer b1 {}" }]);
  fake.answers.set(requests.moved, [{ ok: true, status: 307, text: "moved" }]);
  return {
    system: fake,
    scratch: "/scratch/space",
    echo: { program: "/bin/echo-seam", args: [] },
    addresses: { found: `${origin}/asset`, moved: `${origin}/moved`, missing: `${origin}/missing` },
    requests,
    setEnv: (name, value) => fake.setEnv(name, value),
    modeOf: async (path) => fake.modeOf(path),
    close: async () => {},
  };
}

for (const [name, make] of [
  ["the runner", realProfile],
  ["the fake", fakeProfile],
] as const) {
  describe(`System on ${name}`, () => {
    let profile: Profile;
    let system: System;
    before(async () => {
      profile = await make();
      system = profile.system;
      await system.makeFolder(profile.scratch, 0o700);
    });
    after(async () => profile.close());

    const echo = (args: readonly string[], options: RunOptions) =>
      system.run(profile.echo.program, [...profile.echo.args, ...args], options);

    test("a program gets each argument as given, through no shell", async () => {
      const args = ["one", "two words", "$HOME", "a;b", "*", ""];
      const ran = await echo(args, { env: {} });
      assert.equal(ran.code, 0);
      assert.deepEqual(ran.stdout.split("\n").slice(0, args.length), args);
    });

    test("a program gets the environment given and no other variable", async () => {
      const ran = await echo([], { env: { SEAM_WORD: "given" } });
      assert.match(ran.stdout, /^WORD=given$/m);
      assert.match(ran.stdout, /^HOME=-$/m);
    });

    test("a program answers its exit code and its standard error", async () => {
      const ran = await echo([], { env: { SEAM_EXIT: "3" } });
      assert.equal(ran.code, 3);
      assert.equal(ran.stderr, "to stderr\n");
    });

    test("a program runs in the folder given", async () => {
      const ran = await echo([], { env: {}, cwd: profile.scratch });
      assert.match(ran.stdout, new RegExp(`^CWD=${profile.scratch}$`, "m"));
    });

    test("a program that is not there answers 127", async () => {
      const ran = await system.run(join(profile.scratch, "no-such-program"), [], { env: {} });
      assert.equal(ran.code, 127);
      assert.match(ran.stderr, /ENOENT/);
    });

    test("a download answers the bytes served, through a redirect", async () => {
      for (const address of [profile.addresses.found, profile.addresses.moved]) {
        const fetched = await system.download(address);
        assert.ok(fetched.ok, address);
        assert.deepEqual(fetched.bytes, served);
      }
    });

    test("a download of an address that answers 404 names 404", async () => {
      const fetched = await system.download(profile.addresses.missing);
      assert.equal(fetched.ok, false);
      assert.match(fetched.ok ? "" : fetched.answer, /^404\b/);
    });

    const request = { method: "POST", headers: { authorization: "Bearer b1" }, body: "{}" };

    test("a send answers the status and the text, whatever the status", async () => {
      assert.deepEqual(await system.send(profile.requests.echoed, request), {
        ok: true,
        status: 403,
        text: "POST Bearer b1 {}",
      });
    });

    test("a send follows no redirect", async () => {
      assert.deepEqual(await system.send(profile.requests.moved, request), {
        ok: true,
        status: 307,
        text: "moved",
      });
    });

    test("a send to no server answers its words", async () => {
      const sent = await system.send(profile.requests.none, request);
      assert.equal(sent.ok, false);
      assert.match(sent.ok ? "" : sent.words, /fetch failed: ./);
    });

    test("a file is written with its mode, over a file of another mode", async () => {
      const path = join(profile.scratch, "credential");
      await system.writeFile(path, "before", 0o644);
      await system.writeFile(path, "ops_ab", 0o600);
      assert.equal(await system.readText(path), "ops_ab");
      assert.equal(await profile.modeOf(path), 0o600);
    });

    test("a file in a folder that is not there is refused", async () => {
      await assert.rejects(system.writeFile(join(profile.scratch, "no", "file"), "x", 0o600), {
        code: "ENOENT",
      });
    });

    test("a folder is made with its parents and its mode", async () => {
      const path = join(profile.scratch, "made", "docker");
      await system.makeFolder(path, 0o700);
      assert.equal(await profile.modeOf(path), 0o700);
    });

    test("each unique folder is new, under its parent, with mode 0700", async () => {
      const first = await system.makeUniqueFolder(profile.scratch, "run-");
      const second = await system.makeUniqueFolder(profile.scratch, "run-");
      assert.notEqual(first, second);
      for (const folder of [first, second]) {
        assert.ok(folder.startsWith(join(profile.scratch, "run-")), folder);
        assert.equal(await profile.modeOf(folder), 0o700);
      }
    });

    test("text is appended to a file, which is made where it is not", async () => {
      const path = join(profile.scratch, "output");
      await system.appendFile(path, "answer=ok\n");
      await system.appendFile(path, "result={}\n");
      assert.equal(await system.readText(path), "answer=ok\nresult={}\n");
    });

    test("a folder is removed with all it holds, and again with no error", async () => {
      const folder = join(profile.scratch, "removed");
      await system.makeFolder(join(folder, "credentials"), 0o700);
      await system.writeFile(join(folder, "credentials", "onepassword"), "ops_ab", 0o600);
      await system.removeFolder(folder);
      await system.removeFolder(folder);
      assert.equal(await system.readText(join(folder, "credentials", "onepassword")), undefined);
      assert.equal(await profile.modeOf(folder), undefined);
    });

    test("a file that is not there reads as undefined", async () => {
      assert.equal(await system.readText(join(profile.scratch, "absent")), undefined);
    });

    test("the environment holds each variable the step was given", () => {
      profile.setEnv("TIMBER_ACTION_SEAM", "given");
      assert.equal(system.environment().TIMBER_ACTION_SEAM, "given");
    });
  });
}
