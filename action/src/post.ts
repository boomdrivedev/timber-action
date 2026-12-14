// The action's post step, which action.yml names as runs.post: the runner
// runs it after the job, whatever its outcome, and it removes the run's
// folder where the main step left it.

export { removeRunFolder as post } from "./folder.ts";
