// The action's post step, which action.yml names as runs.post: the runner
// runs it after the job, whatever its outcome, and it removes the run's
// folder where the main step left it.

import { removeRunFolder } from "./folder.ts";
import { NodeSystem } from "./node-system.ts";

await removeRunFolder(new NodeSystem());
