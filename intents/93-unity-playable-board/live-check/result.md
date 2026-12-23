# §93 live check, steps 13 to 16 (web game)

- Date: 2026-12-23
- Branch checked: `011012ae35b2a2b574d3ca865a24ab463388e5a6`
- Compared with `main`: `ef2fe4e6b2bee4a53df2593262576dc4d8ca0035`
- Steps 1 to 12 (Unity) are owner only and not covered here.

Same script, same clicks, one server at a time on port 5293. Branch: 46 checks, 0 failed. `main`: 46 checks, 0 failed.
`branch/highlights.json` and `main/highlights.json` (every highlighted unit id and log line after each action) are identical, and so are the two `run.log.txt`.
30 of 31 screenshots are byte-identical; the other is the save panel (`step-16-save-01-panel-slot-1.png`), which shows the save time, and "Overwrote" on the branch because the script had already run once into that folder.

| Step | Tag | Did | Saw | Result | Files |
|---|---|---|---|---|---|
| 13 | agent | `npm run dev -- --port 5293 --strictPort --host 127.0.0.1` in the worktree; opened the page | Server ready, HTTP 200, the Menu, no page or console error | pass | `step-13-server-branch.txt`, `branch/step-14-multi-00-menu.png` |
| 14 | agent, owner judges | Menu mode "several units vs. several units", then Combat test mode. Moved phalanx, light cavalry and infantry one hex into contact, ended the movement phase, then the clicks in the first table below. Same on `main` | The sets below, the same on `main` | sets and log: pass; how it looks: owner judges | `branch/step-14-multi-*.png`, `branch/step-14-multi.webm`, same names in `main/`, both `highlights.json` |
| 15 | agent, owner judges | Menu mode "several units vs. one unit (rulebook)", same moves, then the clicks in the second table. Same on `main` | The sets below, the same on `main` | sets and log: pass; how it looks: owner judges | `branch/step-15-single-*.png`, `branch/step-15-single.webm`, same names in `main/`, both `highlights.json` |
| 16, save | agent | In the combat phase (several vs. several, no attack made yet), saved to slot 1; ended the phase; loaded slot 1 back | `slot-1.json` written (version 3, turn 1, Athens, combat phase), units equal to the board; after Load the state equals the saved one (game clock aside) | pass | `slot-1.json`, `branch/step-16-save-*.png`, `branch/step-16-save.webm` |
| 16, load a Unity save | agent | - | - | not done: needs a save made by the Unity shell, which waits for the owner | - |
| 16, clean up | agent | Stopped both servers by process id; `git status --short` in both checkouts | Worktree clean. `main` checkout: only `?? intents/78-drawn-map-with-counters/`, which was there before the check | pass (no change made by this check) | - |

## Step 14: highlighted units (branch = `main`)

Seat 0 (Athens, yellow) attacks; even ids are seat 0, odd ids seat 1. u0/u1 archers, u2/u3 infantry, u4/u5 infantry-archers, u7 heavy infantry, u8/u9 phalanx, u10/u11 light cavalry (all `test-u…`).

| Shot | Action | Attackers (blue) | Orange | Red | Log |
|---|---|---|---|---|---|
| 02 | select archers | u0 | u1 | - | |
| 03 | add infantry-archers | u0 u4 | u1 u3 u5 | - | |
| 04 | target u5 | u0 u4 | u1 u3 | u5 | |
| 05 | target u1 too | u0 u4 | u3 | u1 u5 | |
| 06 | remove infantry-archers u4 | u0 | - | u1 | "Removed from the combat (nothing left in range): Infantry-archers." (the target u5) |
| 07 | remove u0 | - | - | - | "Removed from the combat (nothing left in range): Archers.", "Attack cleared." |
| 08 | select phalanx | u8 | u7 u9 | - | |
| 09 | add light cavalry | u8 u10 | u7 u11 | - | the enemy phalanx u9 is no longer orange |
| 10 | click u9 | u8 u10 | u7 u11 | - | "Phalanxes can't be attacked by cavalry — remove the cavalry from the group first." |
| 11 | remove the cavalry | u8 | u7 u9 | - | |
| 12 | target u9 | u8 | u7 | u9 | |
| 13 | click the cavalry | u8 | u7 | u9 | "Light cavalry can't reach the current target(s)." |
| 14 | untarget u9 | u8 | u7 u9 | - | |
| 15 | add cavalry and infantry | u2 u8 u10 | u1 u3 u7 u11 | - | u9 still not orange |
| 16 | infantry out, target u7 and u11 | u8 u10 | - | u7 u11 | |
| 17 | Resolve attack (dice seeded) | | | | 11 against 5, 2:1, die 6, attacker retreats; the same on `main` |

## Step 15: highlighted units (branch = `main`)

| Shot | Action | Attackers (blue) | Orange | Red | Log |
|---|---|---|---|---|---|
| 02 | select infantry-archers | u4 | u1 u3 u5 | - | |
| 03 | add infantry | u2 u4 | u1 u3 | - | only the common targets |
| 04 | infantry alone (its own reach) | u2 | u1 u3 | - | |
| 05 | both again, click u5 | u2 u4 | u1 u3 | - | "Infantry-archers isn't reachable by the current attack group." |
| 06 | target u1 | u2 u4 | u3 | u1 | |
| 07 | click u3 (second target) | u2 u4 | u3 | u1 | "Single-defender mode: only one target per attack — resolve or deselect it first." |
| 08 | cleared, select phalanx | u8 | u7 u9 | - | |
| 09 | click light cavalry | u8 | u7 u9 | - | "Light cavalry has no eligible target in common with the current group." |

## How the sets were read

Twice after each action, and the two agreed every time: (1) the hexes handed to the map's highlight call, through a read-only wrapper the script puts on it in the page (no file changed); (2) the tint each unit's hex gained in the screenshot. `main` really was `main`: its server has no `src/engine/combatGroup.ts`.

## Notes

- In the start position no unit touches a phalanx, so the script first moves the phalanx, light cavalry and infantry one hex forward.
- Seen on both, so not a change of this branch: in the one-target mode, once a target is red the other common target stays orange although a click on it is refused (step 15, shot 07).
- Not covered: the Drawn view (all shots are the Standard view), ships' boarding highlights, and seat 1 as the attacker.

## Re-run

Start a dev server with `HERAKLIOS_SAVES_DIR` set to a scratch folder, then, from this folder:

    node check-93.mjs --out <new folder> --url http://127.0.0.1:5293/ --saves <that scratch folder>

Playwright is loaded from the §93 worktree (`../../93-unity-playable-board`); for another checkout add `--pw <checkout>/package.json`. Exit code 0 means every check passed. Compare two runs with `diff <a>/highlights.json <b>/highlights.json`.
