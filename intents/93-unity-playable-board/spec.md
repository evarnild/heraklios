<!-- generated-by: heraklios/spec@0.1.0 -->
# §93 spec — A whole hotseat game is playable on the Unity shell's flat board, with a setup panel and save/load

Accepted intent: [intent.md](intent.md) (amended 2026-12-12: computer seats → §96, undo → §97).

Written against `main` at `4d01f9d`.

## Sources that apply

| Source | What it settles |
| --- | --- |
| The owner, `/auto 93` question round (2026-12-12) | "Split in three"; "Yes, BoardScene moves too" (for §96/§97's seams; here it applies to the one shared seam this spec adds, B6); "Small setup panel"; "Slots + autosave + log" |
| `intents/85-unity-shell/spec.md` B10 | "`src/engine/hostJson.ts`: a string facade over `host.ts`. It holds no rule. Every argument and result is a JSON string, so C# never builds script source from data" |
| `src/engine/actions.ts:420-431` | "combat-phase enumeration is one attacker vs. one defender only … A future … agent that wants to combine attacks can still do so by calling `applyAction` directly with a larger `attackerIds`/`defenderIds` it assembles itself, exactly as `BoardScene` does" |
| `src/engine/host.ts:84-86` | "A turn action is checked only by `applyAction`'s own errors, so a combined attack is accepted (A3)" |
| `src/scenes/BoardScene.ts:1934-1947` | the defender eligibility a group gets: `commonValidTargets` (single-defender) or `unionValidTargets`, then filtered by `defenderCanJoin` (`src/engine/combat.ts:471, 487, 533`) |
| `src/engine/combatResolution.ts:48-73, 228` | the `Question` kinds (retreat, pushTarget, advance, exchangeSacrifice), the `SessionEvent` kinds, and `questionAnswers` |
| `src/ui/session.ts:82, 120-128` | the web game's edges: W, E, N, S, "assignEdgesRandomly … every player rolls 'at once'" |
| `README.md:188-232` "Saving and loading" | slots 1-6 plus a separate autosave; "autosaves at the start of each player's movement phase"; saving "refused while a retreat or elephant drift is still awaiting a choice" |
| `README.md` "Known simplifications" | none removed |

## Behaviour

### Setup

- **B1. The setup panel.** The shell opens on a panel with:
  - players: 2, 3 or 4 (default 2);
  - each player's name (default "Player 1" … "Player N");
  - the host's options: combat mode (default several-vs-several,
    `'multi-defender'`, as the web Menu), randomized turn order (default
    off), swaps allowed (default on), round limit (default off, or a number);
  - a seed (default: a random integer, shown and editable);
  - Start, Load (B14), and the §85 "Run demo" button, kept as it is.
- **B2. The engine builds the config.** A new facade call
  `setupConfig(playerCount, seed)` returns a `HostConfig` for 2-4 players:
  each seat's `defaultArmySelection()`, no placements (so `autoDeploy`
  places every seat), and edges drawn from W, E, N, S by a seeded shuffle
  (the web game's "every player rolls at once", made deterministic). The
  panel's names and options are written onto that config, then `newGame(config,
  seed)` is called. `defaultConfig()` is unchanged, so §85's demo (seed 1,
  51 steps) and parity gate are untouched.

### Turn play

- **B3. Moves.** The panel shows the active player, the phase, and the turn
  or round. Clicking a unit of the active player selects it. Its listed
  `landMove`/`navalMove` destinations are highlighted, and clicking one
  applies that listed action. The listing is fetched once per game change
  (after each apply), never per frame (§70 condition 2).
- **B4. Swaps.** With swaps allowed, a listed `landSwap` for the selected
  unit is offered by clicking the friendly neighbour it names.
- **B5. Ships.** For a selected ship, its listed `navalRotate` entries are
  two buttons (turn left, turn right). Its listed `ram` is a button. A listed
  `board` is offered by clicking the enemy ship it names. Moves work as in B3.
- **B6. Land attacks, including combined ones.**
  - In the combat phase, the player builds a group. Clicking own units adds
    or removes attackers, and clicking a highlighted enemy adds or removes a
    defender. "Attack" resolves the group, and "Clear" empties it.
  - **Amended 2026-12-12** (the owner, gap 2 of the plan: "Refuse at Attack
    + clear"). Any of the active player's own units can be clicked into the
    group; the shell doesn't decide which attackers may join. Whenever the
    attackers change, the chosen defenders are cleared. A group the rules
    don't allow is refused when "Attack" is pressed (next bullet but one).
  - Which defenders are highlighted comes from the engine. A new facade
    call, `attackTargets(attackerIdsJson)`, returns the ids of the enemies a
    group may take on in the current combat mode. It calls one new engine
    function, shared with `BoardScene`'s `refreshCombatHighlights`
    (`BoardScene.ts:1934-1947` today: `commonValidTargets`/`unionValidTargets`,
    filtered by `defenderCanJoin`). The scene calls the same function, so
    both front ends highlight from one rule (architecture principle 6).
  - Resolving goes through a new facade call,
    `applyLandAttack(attackerIdsJson, defenderIdsJson)`. **Amended
    2026-12-12** (the owner, gap 1: "Engine checks the group"). `applyAction`'s
    `landAttack` case checks only that both lists are non-empty and that
    every id is a living unit (`actions.ts:371-382`); it does not check the
    rules of a group. So a new engine function validates the whole group
    first, before anything is rolled: the combat phase, the attackers being
    the active player's and not yet having attacked this phase, the
    defenders being enemies each attacker may take on (the rules
    `attackerCanJoin`, `commonValidTargets`/`unionValidTargets` and
    `defenderCanJoin` already encode), the single-defender limit, and
    cavalry against a phalanx. Only a group it accepts goes on to
    `host.apply({ kind: 'landAttack', … })`. A refusal comes back as
    `{ ok: false, … }` with the engine's reason as data, shown in the log,
    and the game is unchanged and nothing is rolled. The function reuses the
    existing combat rules rather than restating them. `BoardScene` already
    prevents these groups through its clicks, so it doesn't need to call it
    (B19 stays as it is).
  - The arguments are JSON arrays of unit ids that C# took from engine
    output. C# builds no script source (§85 B10).
- **B7. Questions.** When an apply returns a step with a `question`, the
  panel shows a prompt naming the seat it is addressed to
  (`question.player`), which may not be the active player. The choices are
  exactly `legal()`'s answers (`questionAnswers`):
  - retreat: the option hexes, clicked;
  - push target: the candidate units, clicked;
  - advance: the candidate units, clicked, or "Don't advance";
  - exchange sacrifice: each listed sacrifice as a button naming its units.

  The game continues only through those answers.
- **B8. Drift and other consequences** show through the step's `events`
  (push, driftStarted, driftCombat, retreat, eliminated, advance, sacrifice)
  in the log, and the board redraws once after the step. The shell sets no
  drift pause: the host never sets `pauseAfterDriftStep` (`CLAUDE.md`).
- **B9. End phase.** An "End phase" button applies the listed `endPhase`. It
  is disabled while a question is open.
- **B10. Game over.** When `state.gameOver` is true, the panel shows the
  result from `state.winnerIds`, as the engine defines it (`state.ts:184-195`)
  and `GameOverScene` shows it: one id is that player's win, two or more are
  a draw between them, and none means nobody is left. **Amended 2026-12-12**
  (the owner, gap 3: "Yes, as the engine says"); the first draft wrongly
  read an empty list as a draw. No further turn action is offered. "New game" returns to
  the setup panel.

### Log

- **B11. The message log** is a scrolling list in the panel, in English. It
  has one line per applied action and per event: who moved where, the
  attack's odds column, die and outcome as the engine's `LandAttackResult`
  gives them, ram and boarding results, each event in B8, each question and
  the answer chosen, a refused action with its reason, saves and loads. The
  text is the shell's own: the web game's `src/ui/i18n/` can't be read from
  C#. It states only what the engine returned and computes nothing.

### Saves

- **B12. Slots.** Six slots plus an autosave, as files
  `slot-1.json` … `slot-6.json` and `autosave.json` in a `saves` folder
  under `Application.persistentDataPath`. These are the web save API's file
  names (`README.md:193-194`). A file holds `save()`'s output verbatim.
- **B13. Save.** A "Save" button opens the slot list, and choosing a slot
  writes it. Save is disabled while a question is open, since the host
  refuses then. A refused or failed write says so in the log.
- **B14. Load.** The slot list (from the setup panel or in play) shows, for
  each filled slot, the turn, active player, phase and file time, read
  through a new facade call `describeSave(savedJson)`. That call validates
  with `parseSavedGame` and returns those fields or the validation error.
  Choosing a slot calls `load(text, seed)` with a new random seed, and logs
  the seed. A file the engine refuses is shown with its error and isn't
  loaded.
- **B15. Autosave** writes `autosave.json` at the start of each player's
  movement phase, as the web game does (`README.md:226`). It is skipped,
  with a log line, while a question is open.
- **B16. Interchange.** A web save (`saves/slot-N.json` from the dev server)
  copied into the shell's folder loads in the shell. A shell save copied into
  the web game's `saves/` loads there. Both use the same `SavedGame` format,
  validated by the same `parseSavedGame`.

### Hosting

- **B17. Threading.** Every engine call goes through §85's `EngineWorker`
  queue. While one runs, the panel shows "Engine working… <method> <ms>"
  and ignores clicks, as §85 does today.
- **B18. DTOs.** The new facade calls and their result shapes are added to
  `HostJson`, the DTO generator's input, and `npm run unity:dtos`
  regenerates the C# types. The bundle stamp covers them.
- **B19. The web game.** The only change to it is `BoardScene` calling the
  shared eligibility function of B6. Its highlights and its play are
  unchanged.

## Interpretations

- **I1. Edge assignment (B2).** The web game shuffles edges with
  `Math.random` at the Menu (`src/ui/session.ts:120-128`). The shell draws
  them from the game seed instead, so a seed fixes the whole start. This is
  digital-only (no print rule), recorded at `setupConfig`.
- **I2. The seed on load (B14).** A save stores no rng state, so a loaded
  game gets a fresh seed, as the web game's loads do (each has its own
  `Math.random`). The seed is logged so a session can be replayed from that
  point. Recorded at the load call.
- **I3. Default names (B1).** The web game's country names live in
  `src/ui/i18n/` (`countryNames()`), which C# can't read. The shell defaults
  to "Player N", and the panel lets each be edited.

## Acceptance criteria

- **AC1 (B2, I1).** `setupConfig(n, seed)` for n = 2, 3, 4 gives n distinct
  edges from W, E, N, S, the default army per seat and no placements. The
  same seed gives the same config, and a different seed can give a
  different one. `newGame` on it deploys every seat. Out-of-range n is
  refused. (test: `hostJson.test.ts`)
- **AC2 (B2).** `defaultConfig()` is byte-identical to `main`, and §85's demo
  measurement and `npm run unity:parity` are unchanged. (test: the existing
  `hostJson`/demo tests; `npm run unity:parity` → `PARITY OK`)
- **AC3 (B6).** The shared eligibility function returns, for
  single-defender and multi-defender modes, the same ids `BoardScene`'s
  highlight computed before. That includes the phalanx case the
  `defenderCanJoin` filter exists for. (test: `combat.test.ts` or a new
  engine test file; e2e for the scene)
- **AC4 (B6).** `attackTargets` and `applyLandAttack`: a two-attacker
  combined attack is accepted and resolves. Each kind of illegal group the
  validation of B6 names (wrong phase, an attacker not the active player's
  or already used, a defender no attacker may take on, two defenders in
  single-defender mode, cavalry against a phalanx) comes back as
  `{ ok: false }` with the engine's reason, leaves the state unchanged and
  draws nothing from the rng. Malformed JSON is an error result, not a throw.
  (test: the validation's own engine test, and `hostJson.test.ts`)
- **AC5 (B14).** `describeSave` returns turn, active player and phase for a
  valid save, and the validation error for an invalid one. (test:
  `hostJson.test.ts`)
- **AC6 (B16).** A save produced by the web game's capture path loads
  through `hostJson.load`, and one produced by `hostJson.save` passes
  `parseSavedGame` and loads in the web game's load path. (test: a
  round-trip test in `src/engine`)
- **AC7 (B19).** `npm run verify` is green and `npm run e2e` passes,
  including the combat scenarios that exercise highlights. The lint warning
  count doesn't rise.
- **AC8 (B18).** `npm run unity:dtos` output is committed and up to date
  (the check `unity:bundle -- --check` or the DTO check §85 added).
- **AC9 (B1-B15, live).** In Unity, the owner:
  - starts a 3-player game from the setup panel;
  - moves land units and a ship (with a rotation);
  - makes a combined attack;
  - answers a retreat addressed to the defender;
  - ends phases until an autosave is written;
  - saves to slot 2, starts a new game and loads slot 2;
  - copies a web save in and loads it;
  - plays on to a game over, or loads a save near one.

  (manual: the live check)
- **AC10 (B17).** No engine call is made from Unity's main thread, and
  `legal()` is called once per game change, not per frame. A counter in the
  shell, shown in the panel or the log, proves it during the live check.
  (manual; plus the §85 thread guard)

## Non-functional

- **Engine/presentation split:** the new logic is in `src/engine`:
  `setupConfig`, the shared eligibility function, `attackTargets`,
  `applyLandAttack` and `describeSave` (the facade calls in `hostJson.ts`,
  logic in engine modules), all unit-tested. The C# shell holds
  presentation, file input/output and the log's wording only.
- **Save format:** unchanged. No `GameState` shape change and no
  `SAVE_VERSION` bump.
- **Undo boundaries:** none. The shell has no undo (§97).
- **AI / harness:** `legalActions`/`applyAction` and the fuzz harness are
  unchanged. Computer seats are §96.
- **Review tier:** Reviewed, set in `metadata.yml` as §85 did: the C# is
  outside `npm run verify`'s tests.
- **Live checks:** owed for the Unity shell (AC9) and for the web game
  (`src/scenes/BoardScene.ts` is touched, rule 1). The web check is that
  combat highlights look as before in both combat modes.

## Out of scope

- Computer seats (§96) and undo/redo (§97).
- The Menu, Army Builder and Placement screens: armies are the defaults,
  placed by `autoDeploy`.
- The clock limit (needs real-time accounting in the shell), abandoning a
  game, the Tables panel, combat log detail, the Standard/Drawn views,
  animations, French text.
- The 3D board, macOS/Linux, mobile, WebGL.

## Assumptions I made

1. **"Small setup panel" fields** are the host's options except the clock
   limit, plus names and seed. The clock needs a running timer in the shell
   and is left out (Out of scope).
2. **The autosave is in** ("Slots + autosave + log"), at the web game's
   timing.
3. **The new facade calls take ids as JSON strings**, which §85 B10 allows:
   C# passes strings it got from the engine and never builds script source.
4. **The §85 demo button stays,** because §85's live check and parity
   measurements rely on it.
5. **Edges seeded, names "Player N":** I1 and I3. Both are easy to change if
   you prefer otherwise.
6. **review_tier: reviewed,** as for §85 (C# outside the tests). The
   owner reads the diff.
7. **No blocked_by:** §85 is merged, and §96/§97 depend on this, not the
   other way round.
8. **The shared eligibility function** is the only `src/scenes` change.
   §96 and §97 move the larger scene loops.
