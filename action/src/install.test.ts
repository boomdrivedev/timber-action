import assert from "node:assert/strict";
import { test } from "node:test";
import { assetUrl, install, sha256 } from "./install.ts";
import type { Release } from "./release.ts";
import { FakeSystem } from "./system.fake.ts";

const asset = "timber-x86_64-linux.tar.gz";
const bytes = new TextEncoder().encode("timber's release bytes");
// A version's tag, and a stuck release's fix build's.
const version = "v0.18.0";
const fixBuild = "timber-8425f0c";

function runner(tag: string): FakeSystem {
  const fake = new FakeSystem({ PATH: "/usr/bin:/bin" });
  fake.placeFolder("/run");
  fake.served.set(assetUrl(tag, asset), bytes);
  fake.programs.set("tar", (args, _options, system) => {
    system.place(`${args[3]}/timber`, "#!timber", 0o755);
    return { code: 0, stdout: "", stderr: "" };
  });
  return fake;
}

const release = (timber: string, digest: string): Release => ({
  timber,
  assets: { [asset]: digest },
});

test("an asset is downloaded from the tag that the release file names", () => {
  assert.equal(
    assetUrl(version, asset),
    "https://github.com/boomdrivedev/timber/releases/download/v0.18.0/timber-x86_64-linux.tar.gz",
  );
  assert.equal(
    assetUrl(fixBuild, asset),
    "https://github.com/boomdrivedev/timber/releases/download/timber-8425f0c/timber-x86_64-linux.tar.gz",
  );
});

test("an asset whose digest matches is extracted into the run's bin/, a version's or a fix build's", async () => {
  for (const tag of [version, fixBuild]) {
    const fake = runner(tag);
    const installed = await install(fake, release(tag, sha256(bytes)), asset, "/run");
    assert.deepEqual(installed, { ok: true, value: "/run/bin/timber" }, tag);
    assert.deepEqual(fake.actsOf("download"), [{ kind: "download", url: assetUrl(tag, asset) }]);
    assert.deepEqual(
      fake.actsOf("run").map((ran) => [ran.program, ...ran.args]),
      [["tar", "-xzf", `/run/${asset}`, "-C", "/run/bin", "timber"]],
    );
    assert.equal(fake.modeOf("/run/bin"), 0o700);
    assert.equal(fake.text("/run/bin/timber"), "#!timber");
  }
});

test("a fix build's darwin asset is downloaded from its prerelease's tag, and extracted as a Linux one is", async () => {
  const darwin = "timber-aarch64-darwin.tar.gz";
  const fake = runner("timber-e6edd1c");
  fake.served.set(assetUrl("timber-e6edd1c", darwin), bytes);
  const fix: Release = { timber: "timber-e6edd1c", assets: { [darwin]: sha256(bytes) } };
  const installed = await install(fake, fix, darwin, "/run");
  assert.deepEqual(installed, { ok: true, value: "/run/bin/timber" });
  assert.deepEqual(fake.actsOf("download"), [
    {
      kind: "download",
      url: "https://github.com/boomdrivedev/timber/releases/download/timber-e6edd1c/timber-aarch64-darwin.tar.gz",
    },
  ]);
  assert.deepEqual(
    fake.actsOf("run").map((ran) => [ran.program, ...ran.args]),
    [["tar", "-xzf", `/run/${darwin}`, "-C", "/run/bin", "timber"]],
  );
});

test("an asset whose digest differs is refused, naming the release's tag, and nothing is extracted", async (t) => {
  for (const tag of [version, fixBuild]) {
    const fake = runner(tag);
    const installed = await install(fake, release(tag, "0".repeat(64)), asset, "/run");
    assert.equal(installed.ok, false);
    assert.deepEqual(fake.actsOf("run"), []);
    assert.deepEqual(fake.actsOf("write"), []);
    t.assert.snapshot(installed);
  }
});

test("a download that fails is refused, naming the address and its answer", async (t) => {
  const fake = runner(version);
  fake.served.clear();
  const installed = await install(fake, release(version, sha256(bytes)), asset, "/run");
  assert.equal(installed.ok, false);
  assert.deepEqual(fake.actsOf("run"), []);
  t.assert.snapshot(installed);
});

test("a tar that fails is refused, naming its exit code and its words", async (t) => {
  const fake = runner(version);
  fake.programs.set("tar", () => ({
    code: 2,
    stdout: "",
    stderr: "tar: timber: Not found in archive\n",
  }));
  const installed = await install(fake, release(version, sha256(bytes)), asset, "/run");
  assert.equal(installed.ok, false);
  t.assert.snapshot(installed);
});

test("a release file that names no digest of the asset is refused before any download", async (t) => {
  const fake = runner(version);
  const installed = await install(fake, { timber: version, assets: {} }, asset, "/run");
  assert.equal(installed.ok, false);
  assert.deepEqual(fake.acts, []);
  t.assert.snapshot(installed);
});

test("a fix build that holds no archive for the runner is refused before any download", async (t) => {
  const darwin = "timber-aarch64-darwin.tar.gz";
  const fake = runner(fixBuild);
  const installed = await install(fake, release(fixBuild, sha256(bytes)), darwin, "/run");
  assert.equal(installed.ok, false);
  assert.deepEqual(fake.acts, []);
  t.assert.snapshot(installed);
});
