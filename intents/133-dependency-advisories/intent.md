<!-- generated-by: heraklios/intent@0.1.8 -->
# §133 — Clear the open npm audit advisories, and report new ones without being asked

**Type:** fix
**Originator:** the owner: "draft the fix for the advisories", after the grid refresh of 2026-12-22
**Source:** `docs/sdlc-grid.md` → "The two we move", item 1; `npm audit` on `main` at 7a72f1a3

## Problem

`npm audit` reports 10 vulnerable packages (2 critical, 7 high, 1 moderate).
They come from seven advisories on four packages; the rest are their parents:

| Package | Installed | Advisories | Fixed in |
| --- | --- | --- | --- |
| `vite` | 8.3.4 | GHSA-p4f5-76q4-ffq7, critical | 8.3.7 |
| `cross-spawn` | 7.0.6 | GHSA-ghv9-86vm-4v8m, critical; GHSA-m6qr-m48x-3xhh and GHSA-w3gc-668g-rf8f, high | 7.1.1 |
| `minimatch` (under `typescript-estree`) | 11.0.1 | GHSA-cf2h-pxjq-68xw, high; GHSA-c859-jr93-m5j4, moderate | 11.0.8 |
| `semver` | 7.8.5 | GHSA-rfgr-cjwv-66j6, moderate | 7.8.6 |

All are development tools; `npm audit --omit=dev` finds 0.

**Nothing told anyone.** Five of the seven were published on 1 and 4 December and
were first seen on 22 December, because someone ran `npm audit` by hand. It is
the fourth time after §56, §63 and §91, each also found by chance.
`npm run verify`, `/review` and `npm run deliver` do not look.

## Outcome

- `npm audit` reports 0 on the branch, or each one left is listed in the plan's
  Progress with its reason.
- `npm run check:deps` lists open advisories by package, severity and fixed
  version. It exits 0 when there are none, 1 when there are, and 2 with "not
  checked" when the registry cannot be reached.
- Every `npm run deliver` ends with one line from that check: none, the count
  by severity, or "not checked". It never stops or fails a delivery.

## Constraints

- **Versions at least 14 days old** (the pin rule of §56 and §63), so not the
  newest: on 2026-12-22 `vite` 8.3.8 passes and 8.4.5 does not. The plan checks
  the dates again.
- **Smallest move that clears the advisory.** `vite` stays on 8.3; `vitest`
  stays at 5.0.3. `cross-spawn` and `semver` have fixes inside their parents'
  ranges.
- **`minimatch` is held by our own override** (`package.json` → `overrides`,
  11.0.1, §63). `typescript-eslint` 8.75.0 declares `^11.0.1` itself: the plan
  either raises the override or removes it with that upgrade.
- **Lint unchanged:** the same 17 warnings; the cap is never raised.
- **The game's build and dev server behave the same:** `npm run build` gives the
  same two pages, and the save API keeps its Host and Origin checks.
- **`npm run verify` stays offline** and does not run the check. An advisory
  published overnight must not turn a finished branch red.
- The deliver line sends only what `npm audit` itself sends, and waits a
  limited time.
- A clean `npm ci` works in a fresh worktree.
- Out of scope: automatic updates or pull requests, and the major upgrades that
  are available.

## Type-specific questions

### Fix
- **What broke:** expected, `npm audit` at 0 (the outcome of §56 and §91) and
  someone told when it is not; observed, 10 entries and no report.
- **Since when:** the advisories date from 2026-12-01 to 2026-12-16. The missing
  report dates from the start of the kit; the grid has listed it since October.
- **Impact:** no player, game or save. `vite`'s advisory applies only when the
  development server is opened to the network (`--host`); the project binds it
  to localhost. `cross-spawn`'s apply on Windows, which this project uses: the
  orchestrator's Agent SDK and eslint bring it in. The other two can slow a tool
  down on hostile input, which this repository does not feed them.
- **Reproduction:** `npm ci`, then `npm audit`.
- **The test that will fail first:** `scripts/deps-check-lib.test.mjs`: from a
  saved `npm audit --json` answer holding today's advisories, the check lists the
  four packages with severity and fixed version and gives exit 1. With the
  registry unreachable it gives "not checked", never "none".

## Assumptions I made

- **Where the check runs is my choice, for the owner to confirm when accepting:**
  at the end of `npm run deliver`, as a report. It runs several times a week,
  already needs the network, and shows its report to the owner. The alternatives
  were `npm run verify` (needs the network, and blocks unrelated work) and a
  scheduled run (nothing in the project runs on a schedule yet).
- One intent for both parts: clearing the list without the check would repeat
  §56, §63 and §91.
- `follows_up` is empty: the advisories were published after the versions were
  chosen, so no intent caused them.
- §116 and §127 also change `npm run deliver`; this adds one line at its end, so
  they are not blockers.
- The checked versions may be out of date when this is built; the plan re-runs
  `npm audit` first.
