import assert from "node:assert/strict";
import { test } from "node:test";
import {
  namesGithubRegistry,
  registryLogins,
  secondRegistryWords,
  tokenReadsWords,
} from "./github-registry.ts";

const inputs = { username: "robot", password: "registry-password", githubToken: "ghs_job" };
const signedIn = (host: string, hosted: boolean) => ({
  registry: { host, root: "acme/shop", address: `${host}/acme/shop` },
  hosted,
});
const github = { host: "ghcr.io", username: "octocat", password: "ghs_job" };

test("GitHub's registry: the cloud's own registry gives a login to ghcr.io alone", () => {
  assert.deepEqual(registryLogins(signedIn("registry.timber.dev", true), inputs, "octocat"), [
    github,
  ]);
});

test("GitHub's registry: another outside registry gives both logins, each with its own username and password", () => {
  assert.deepEqual(registryLogins(signedIn("registry.example.com", false), inputs, "octocat"), [
    { host: "registry.example.com", username: "robot", password: "registry-password" },
    github,
  ]);
});

test("GitHub's registry: a registry on ghcr.io gives the one login of registry-username and registry-password", () => {
  assert.deepEqual(registryLogins(signedIn("ghcr.io", false), inputs, "octocat"), [
    { host: "ghcr.io", username: "robot", password: "registry-password" },
  ]);
});

test("GitHub's registry: a host that only begins with ghcr.io counts as another one", () => {
  assert.deepEqual(registryLogins(signedIn("ghcr.io.example.com", false), inputs, "octocat"), [
    { host: "ghcr.io.example.com", username: "robot", password: "registry-password" },
    github,
  ]);
  assert.equal(namesGithubRegistry("OCI registry ghcr.io.example.com/acme/shop"), false);
});

test("GitHub's registry: the words name the registry, the token, and what a package needs", () => {
  assert.equal(
    secondRegistryWords(),
    "timber-action signs in to ghcr.io too, with the job's own token, for each version that was published there",
  );
  assert.equal(
    tokenReadsWords("acme/web"),
    "this run reads ghcr.io with the job's own token, which reads the packages that acme/web publishes: grant the job packages: write, and for any other package give acme/web a role under Manage Actions access in the package's settings on GitHub",
  );
  assert.equal(namesGithubRegistry("OCI registry ghcr.io/acme-inc/shop/acme/web"), true);
  assert.equal(namesGithubRegistry("registry ghcr.io/acme-inc"), true);
});
