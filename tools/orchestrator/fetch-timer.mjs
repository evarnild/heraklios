// The orchestrator's own fetch of origin (§112 B7): at most once every 60 s,
// started from its own timer and never from a request, so the 3 s page poll
// never waits on the network. The clock and the runner are injected; the time
// of the last successful fetch is kept in memory only.
const INTERVAL_MS = 60_000;
const FETCH_CAP_MS = 15_000;

/** The prompt-free environment (no credential dialog may block a headless run). */
const ENV = { GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' };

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
        const out = await runner.run('git', ['fetch', '--prune', '--quiet', 'origin'], { cwd: root, env: ENV, timeoutMs: FETCH_CAP_MS });
        if (out.code === 0) lastOk = new Date(now()).toISOString().replace(/:\d{2}\.\d{3}Z$/, 'Z');
      } finally {
        running = false;
      }
      return true;
    },
    last: () => lastOk,
  };
}
