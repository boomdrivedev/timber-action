import assert from "node:assert/strict";
import { mkdtemp, readFile, realpath, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { layout, makeRunFolder } from "./folder.ts";
import { NodeSystem } from "./node-system.ts";
import { post } from "./post.ts";

// The real profile in a scratch folder, with the environment a step is given.
class ScratchSystem extends NodeSystem {
  readonly printed: string[] = [];
  private readonly env: Record<string, string>;
  constructor(env: Record<string, string>) {
    super();
    this.env = env;
  }
  override environment(): Readonly<Record<string, string>> {
    return this.env;
  }
  override print(line: string): void {
    this.printed.push(line);
  }
}

let scratch: string;
let temp: string;
let state: string;

beforeEach(async () => {
  scratch = await realpath(await mkdtemp(join(tmpdir(), "timber-action-folder-")));
  temp = join(scratch, "temp");
  state = join(scratch, "state");
  await new NodeSystem().makeFolder(temp, 0o755);
  await writeFile(state, "");
});

afterEach(async () => {
  await rm(scratch, { recursive: true, force: true });
});

const exists = (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  );

test("the run's folder is made under RUNNER_TEMP with mode 0700, and saved for the post step", async () => {
  const system = new ScratchSystem({ RUNNER_TEMP: temp, GITHUB_STATE: state });
  const made = await makeRunFolder(system);
  assert.ok(made.ok);
  assert.ok(made.value.root.startsWith(join(temp, "timber-action-")), made.value.root);
  assert.equal((await stat(made.value.root)).mode & 0o777, 0o700);
  assert.deepEqual(made.value, layout(made.value.root));
  assert.equal(await readFile(state, "utf8"), `folder=${made.value.root}\n`);
});

test("a runner with no RUNNER_TEMP is refused, and nothing is made", async (t) => {
  const made = await makeRunFolder(new ScratchSystem({ GITHUB_STATE: state }));
  assert.equal(made.ok, false);
  assert.equal(await readFile(state, "utf8"), "");
  t.assert.snapshot(made);
});

test("the post step removes the run's folder where it remains, and again with no error", async () => {
  const made = await makeRunFolder(new ScratchSystem({ RUNNER_TEMP: temp, GITHUB_STATE: state }));
  assert.ok(made.ok);
  const system = new NodeSystem();
  await system.makeFolder(made.value.credentials, 0o700);
  await system.writeFile(join(made.value.credentials, "onepassword"), "ops_ab", 0o600);
  const posting = new ScratchSystem({ RUNNER_TEMP: temp, STATE_folder: made.value.root });
  await post(posting);
  assert.equal(await exists(made.value.root), false);
  await post(posting);
  assert.deepEqual(posting.printed, []);
});

test("the post step removes no folder outside the action's own under RUNNER_TEMP", async () => {
  const other = join(scratch, "other");
  await new NodeSystem().makeFolder(other, 0o700);
  for (const root of [other, temp, `${temp}/timber-action-1/../../other`]) {
    const posting = new ScratchSystem({ RUNNER_TEMP: temp, STATE_folder: root });
    await post(posting);
    assert.equal(posting.printed.length, 1, root);
  }
  assert.equal(await exists(other), true);
  assert.equal(await exists(temp), true);
});

test("a post step whose main step saved no folder removes nothing", async () => {
  const posting = new ScratchSystem({ RUNNER_TEMP: temp });
  await post(posting);
  assert.equal(await exists(temp), true);
});
