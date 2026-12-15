import assert from "node:assert/strict";
import { test } from "node:test";
import { authorization, checkOut, checkOutRevision, readRepository } from "./checkout.ts";
import { FakeSystem } from "./system.fake.ts";

const sha = "c1".repeat(20);
const token = "ghs_job_token";
const repository = { server: "https://github.com", repository: "acme/web", sha };

function runner(): FakeSystem {
  const fake = new FakeSystem({ PATH: "/usr/bin:/bin" });
  fake.placeFolder("/run");
  fake.programs.set("git", (args, _options, system) => {
    if (args[0] === "clone") {
      const folder = args[args.length - 1] ?? "";
      system.placeFolder(folder);
      system.placeFolder(`${folder}/.git`);
      system.place(`${folder}/.git/config`, "[core]\n\tbare = false\n");
    }
    return { code: 0, stdout: "", stderr: "" };
  });
  return fake;
}

test("the checkout clones origin with every branch, tag and sluice record, and checks out the run's commit", async () => {
  const fake = runner();
  const checkedOut = await checkOut(fake, repository, token, "/run/checkout");
  assert.deepEqual(checkedOut, { ok: true, value: "/run/checkout" });
  assert.deepEqual(
    fake.actsOf("run").map((ran) => [ran.program, ...ran.args]),
    [
      [
        "git",
        "clone",
        "--quiet",
        "--no-checkout",
        "--origin",
        "origin",
        "https://github.com/acme/web",
        "/run/checkout",
      ],
      [
        "git",
        "-C",
        "/run/checkout",
        "fetch",
        "--quiet",
        "origin",
        "+refs/heads/*:refs/remotes/origin/*",
        "+refs/tags/*:refs/tags/*",
        "+refs/sluice/*:refs/sluice/*",
      ],
      ["git", "-C", "/run/checkout", "checkout", "--quiet", "--detach", sha],
    ],
  );
});

test("the token reaches git by GIT_CONFIG_COUNT and the local configuration, never by an argument", async () => {
  const fake = runner();
  await checkOut(fake, repository, token, "/run/checkout");
  const header = authorization(token);
  const encoded = Buffer.from(`x-access-token:${token}`).toString("base64");
  for (const ran of fake.actsOf("run")) {
    for (const argument of ran.args) {
      assert.ok(!argument.includes(token) && !argument.includes(encoded), argument);
    }
  }
  const [clone] = fake.actsOf("run");
  assert.equal(clone?.env.GIT_CONFIG_COUNT, "1");
  assert.equal(clone?.env.GIT_CONFIG_KEY_0, "http.https://github.com/.extraheader");
  assert.equal(clone?.env.GIT_CONFIG_VALUE_0, header);
  assert.equal(
    fake.text("/run/checkout/.git/config"),
    `[core]\n\tbare = false\n[http "https://github.com/"]\n\textraheader = ${header}\n`,
  );
});

test("a git that fails is refused, naming its command, its exit code and its words", async (t) => {
  const fake = runner();
  fake.programs.set("git", () => ({
    code: 128,
    stdout: "",
    stderr: "fatal: repository not found\n",
  }));
  const checkedOut = await checkOut(fake, repository, token, "/run/checkout");
  assert.equal(checkedOut.ok, false);
  t.assert.snapshot(checkedOut);
});

test("the runner names the run's repository and commit", (t) => {
  assert.deepEqual(
    readRepository({
      GITHUB_SERVER_URL: "https://github.com/",
      GITHUB_REPOSITORY: "acme/web",
      GITHUB_SHA: sha,
    }),
    { ok: true, value: repository },
  );
  t.assert.snapshot(
    readRepository({ GITHUB_SERVER_URL: "https://github.com", GITHUB_REPOSITORY: "acme" }),
  );
});

test("a revision is checked out detached in the checkout, with no token", async () => {
  const fake = runner();
  const r2 = "2f".repeat(20);
  assert.deepEqual(await checkOutRevision(fake, "/run/checkout", r2), { ok: true, value: r2 });
  assert.deepEqual(
    fake.actsOf("run").map((ran) => [ran.program, ...ran.args]),
    [["git", "-C", "/run/checkout", "checkout", "--quiet", "--detach", r2]],
  );
  const [ran] = fake.actsOf("run");
  assert.deepEqual(ran?.env, {
    PATH: "/usr/bin:/bin",
    GIT_TERMINAL_PROMPT: "0",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: "/dev/null",
  });
});

test("a revision git cannot check out is refused, naming it, git's exit code and its words", async (t) => {
  const fake = runner();
  fake.programs.set("git", () => ({
    code: 128,
    stdout: "",
    stderr: "fatal: reference is not a tree: 9f9f\n",
  }));
  const checkedOut = await checkOutRevision(fake, "/run/checkout", "9f".repeat(20));
  assert.equal(checkedOut.ok, false);
  t.assert.snapshot(checkedOut);
});
