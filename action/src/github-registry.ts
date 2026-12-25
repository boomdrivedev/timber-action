// GitHub's registry, which the run signs in to with the job's own token
// beside the registry that its sign-in to the cloud names
// (github-registry-login): a version stays where it was published
// (a-published-version-stays-where-it-was-published), so a job of an
// account that has left ghcr.io still reads its older versions there, and
// writes later claims beside them. Here are the run's logins, and the words
// that the action adds for that registry, each a function of values.

import type { Login } from "./docker.ts";
import type { Inputs, Registry } from "./inputs.ts";
import type { SignedIn } from "./sign-in.ts";

/** The host of GitHub's registry. */
export const githubRegistry = "ghcr.io";

/** Whether the run signs in to GitHub's registry beside its own: where its own is on another host. */
export function readsGithubRegistryToo(registry: Registry): boolean {
  return registry.host !== githubRegistry;
}

/**
 * The run's logins, one for each host: the sign-in's registry with the
 * inputs' username and password, but where it is the cloud's own; and
 * GitHub's, as the run's actor with the job's own token, where the
 * sign-in's is on another host.
 */
export function registryLogins(
  { registry, hosted }: SignedIn,
  inputs: Pick<Inputs, "username" | "password" | "githubToken">,
  actor: string,
): Login[] {
  const logins: Login[] = [];
  if (!hosted) {
    logins.push({ host: registry.host, username: inputs.username, password: inputs.password });
  }
  if (readsGithubRegistryToo(registry)) {
    logins.push({ host: githubRegistry, username: actor, password: inputs.githubToken });
  }
  return logins;
}

/** The log's line for the second registry. */
export function secondRegistryWords(): string {
  return `timber-action signs in to ${githubRegistry} too, with the job's own token, for each version that was published there`;
}

/** Whether a failure's words name a store on GitHub's registry, as timber's errors name it. */
export function namesGithubRegistry(words: string): boolean {
  return words.includes(`${githubRegistry}/`);
}

/** The line after a failure on GitHub's registry: what the job's own token reads there, for the run's repository. */
export function tokenReadsWords(repository: string): string {
  return `this run reads ${githubRegistry} with the job's own token, which reads the packages that ${repository} publishes: grant the job packages: write, and for any other package give ${repository} a role under Manage Actions access in the package's settings on GitHub`;
}
