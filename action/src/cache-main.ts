// The push action's main step, which push/action.yml names as runs.main:
// the push on the runner's own system. Its post step is the root
// action's, post.ts, which removes the run's folder where it remains.

import { runCachePush } from "./cache-run.ts";
import { NodeSystem } from "./node-system.ts";

process.exitCode = await runCachePush(new NodeSystem());
