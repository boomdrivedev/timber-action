// The action's main step, which action.yml names as runs.main: the run on
// the runner's own system.

import { NodeSystem } from "./node-system.ts";
import { run } from "./run.ts";

process.exitCode = await run(new NodeSystem());
