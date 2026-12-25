import assert from "node:assert/strict";
import { test } from "node:test";
import { renderDockerConfig, writeDockerConfig } from "./docker.ts";
import { FakeSystem } from "./system.fake.ts";

test("the run's Docker configuration logs in to the registry's host alone, with mode 0600", async () => {
  const fake = new FakeSystem();
  fake.placeFolder("/run");
  const path = await writeDockerConfig(fake, "/run/docker", [
    { host: "ghcr.io", username: "octocat", password: "ghs_token" },
  ]);
  assert.equal(path, "/run/docker/config.json");
  assert.equal(fake.modeOf("/run/docker"), 0o700);
  assert.equal(fake.modeOf(path), 0o600);
  const config = JSON.parse(fake.text(path) ?? "") as { auths: Record<string, { auth: string }> };
  assert.deepEqual(Object.keys(config.auths), ["ghcr.io"]);
  assert.equal(
    Buffer.from(config.auths["ghcr.io"]?.auth ?? "", "base64").toString("utf8"),
    "octocat:ghs_token",
  );
});

test("GitHub's registry: two logins stand under their two hosts, in one file with mode 0600", async () => {
  const fake = new FakeSystem();
  fake.placeFolder("/run");
  const path = await writeDockerConfig(fake, "/run/docker", [
    { host: "registry.example.com", username: "robot", password: "registry-password" },
    { host: "ghcr.io", username: "octocat", password: "ghs_job" },
  ]);
  assert.deepEqual(
    fake.actsOf("write").map((write) => [write.path, write.mode]),
    [[path, 0o600]],
  );
  const encoded = (text: string) => Buffer.from(text, "utf8").toString("base64");
  assert.deepEqual(JSON.parse(fake.text(path) ?? ""), {
    auths: {
      "registry.example.com": { auth: encoded("robot:registry-password") },
      "ghcr.io": { auth: encoded("octocat:ghs_job") },
    },
  });
});

test("GitHub's registry: no login gives an empty auths", () => {
  assert.deepEqual(JSON.parse(renderDockerConfig([])), { auths: {} });
});
