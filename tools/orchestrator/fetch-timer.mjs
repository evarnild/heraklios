// The orchestrator's own fetch of origin (§112 B7): at most once every 60 s,
// started from its own timer and never from a request, so the 3 s page poll
// never waits on the network. The clock and the runner are injected; the time
// of the last successful fetch is kept in memory only.
import { stamp } from '../../scripts/branch-copy-lib.mjs';
import { PROMPT_FREE_ENV } from '../../scripts/push-branch-lib.mjs';

const INTERVAL_MS = 60_000;
const FETCH_CAP_MS = 15_000;

/**
 * `tick()` runs one `git fetch --prune --quiet origin` unless one is running
 * or the last one started less than `intervalMs` ago; `last()` is the time of
 * the last fetch that succeeded (ISO, minute precision), or null.
 */
export function createFetchTimer({ runner, root, now = () => Date.now(), intervalMs = INTERVAL_MS }) {
  let running = false;
  let startedAt = null;
  let lastOk = null;
  return {
    async tick() {
      if (running || (startedAt !== null && now() - startedAt < intervalMs)) return false;
      running = true;
      startedAt = now();
      try {
        const out = await runner.run('git', ['fetch', '--prune', '--quiet', 'origin'], { cwd: root, env: PROMPT_FREE_ENV, timeoutMs: FETCH_CAP_MS });
        if (out.code === 0) lastOk = stamp(now());
      } finally {
        running = false;
      }
      return true;
    },
    last: () => lastOk,
  };
}
