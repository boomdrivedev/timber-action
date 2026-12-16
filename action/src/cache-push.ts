// The push action's own inputs, push/action.yml's, which the runner hands
// the step as INPUT_<NAME> variables with their defaults filled in
// (timbers-action-pushes-a-checks-jobs-cache-entries). The push reads no
// identity token, no event and none of the root action's other inputs:
// it writes cache entries and nothing more, and signs nothing
// (a-host-pushes-only-the-cache-entries-of-its-own-tasks). A refusal
// names the input, and never the password's value.

import { posix } from "node:path";
import { accept, type Checked, refuse } from "./checked.ts";
import { input, type Registry, readRegistry } from "./inputs.ts";

export interface CacheInputs {
  /** The folder that sluice's action checked out and ran the checks in, an absolute path. */
  readonly checkout: string;
  readonly registry: Registry;
  readonly username: string;
  readonly password: string;
}

// One line, with no control character.
const oneLine = /^[^\p{Cc}]+$/u;

/** Reads the push's inputs. */
export function readCacheInputs(env: Readonly<Record<string, string>>): Checked<CacheInputs> {
  const checkout = input(env, "checkout");
  if (checkout === "") {
    return refuse(
      `the input checkout is empty, and names the folder that sluice's action checked out and ran the checks in: ${JSON.stringify(checkout)}`,
    );
  }
  if (!oneLine.test(checkout) || !posix.isAbsolute(checkout)) {
    return refuse(
      `the input checkout is not a folder's absolute path, on one line with no control character: ${JSON.stringify(checkout)}`,
    );
  }
  const registry = readRegistry(input(env, "registry"));
  if (!registry.ok) return registry;
  const username = input(env, "registry-username");
  if (username === "") return refuse("the input registry-username is empty");
  const password = input(env, "registry-password");
  if (password === "") return refuse("the input registry-password is empty");
  return accept({ checkout, registry: registry.value, username, password });
}
