# Héraklios (digital edition)

A browser-based, hotseat implementation of *Héraklios*, the 4-player ancient
hex wargame published as an insert in *Jeux & Stratégie* #6 (Dec 1980/Jan
1981, designed by François Marcela-Froideval). Built with TypeScript +
Phaser 3, rules and map data transcribed from a scan of the original
magazine.

## License and credits

The source code is released under the [MIT License](LICENSE).

*Héraklios* itself, including its rules text, tables, map, and unit-counter
artwork (`docs/research/`, `docs/markers_cells/`, `public/markers/`,
`src/data/map.ts`), and what is derived from that artwork, the silhouettes traced
from the scanned counters (`src/ui/counterArt/silhouettes.ts`), the readings of
its details by hand (`tools/counter-trace/details.mjs`) and the sheets
built from them (`docs/counter-trace/sheet.png`, `docs/counter-trace/crops.jpg`),
comes from a 1980 magazine insert in *Jeux & Stratégie*
and belongs to its original authors and publisher. That material is **not**
covered by the MIT license and is included here only as a non-commercial
fan preservation project. If you are a rights holder and want something
removed, please open an issue.

## Running it

You need Node.js with npm (tested with Node 22; check with `node -v`). Then,
in the project folder:

```
npm install
npm run dev
```

Open http://localhost:5173 in a browser. If that port is taken, `npm run dev`
moves to the next free one (for example 5174) and prints it: open the address
it prints. The Menu is the first screen: pick
the players and options there, then see "How to play" below. 2-4 players share
one screen/machine, taking turns.

### Play from a build

```
npm run build     # a fresh clone has no dist/ yet; rerun after pulling changes
npm run preview
```

`npm run preview` serves the built game and prints its address:
http://localhost:4173 by default, or the next free port if that one is taken
(for example 4174). Saving works there too (see "Saving and loading").

### For developers

```
npm test    # run the engine's unit tests (Vitest)
npm run build   # production build
npm run lint    # ESLint
npm run verify  # build + lint + test — run before considering a change done
npm run e2e     # browser smoke suite in Chromium: test-mode scenarios, the army builder, the language switch
```

`npm run e2e` needs a one-off `npx playwright install chromium` (about
720 MB, outside the repo) and port 5232 free. A second suite started from
another worktree is refused cleanly and leaves the first alone; started from
the same worktree it is refused too but can still break the first (it clears
`test-results/` on startup), so run one suite per worktree at a time. It is
separate from `verify`.

A red run is read before it is rerun. On Windows the run's output ends with
a line if the machine slept during it (a laptop on critical battery does:
Chromium then reports `ERR_NETWORK_IO_SUSPENDED` and the scenarios time out
waiting for the game); rerun such a run on mains power. The suite runs two
workers on purpose: with Playwright's default (five on a 20-thread machine)
the parallel software-rendered Chromiums starved each other and most runs
timed out although the game had loaded. Any other red run is a real failure:
open its trace (`npx playwright show-trace`, path printed with the failure)
instead of rerunning.

To make a change — intent, plan, build, review, merge — see
[`sdlc.md`](sdlc.md).

## How to play

1. **Menu** — pick 2, 3, or 4 players, the land-combat rule variant
   (see "Combining attacks" below; defaults to several-vs-several),
   whether turn order should be re-randomized each turn (see "Turn order"
   below; defaults to off), whether adjacent units may swap places (see
   "Swapping places with a neighbour"; defaults to on), an optional whole-game clock and/or round limit
   (see "Ending the game" below; both off by default), and which seats the
   computer should play (see "Computer opponent" below; defaults to all
   human).

   **Language.** The game is played in English or French. The Menu's
   **English | Français** switch (top right) changes it at once and the
   choice is remembered in the browser; with nothing remembered the game
   follows the browser's language (French for `fr*`, English otherwise). It
   is set from the Menu only, so a game plays in the language chosen before
   it began; a loaded game is shown in the language current at that moment
   but keeps the player names it was saved with. Every text
   the game shows, including unit and place names, comes from the two tables
   in `src/ui/i18n/`; the rules writeup here and the map editor stay as they
   are.
2. **Army Builder** — each player spends 400 purchase points on units from
   the shared roster (archers, infantry, cavalry, chariots, elephants,
   phalanxes, and four tiers of warships), subject to per-unit quantity
   caps, one player at a time ("pass the device"). The budget must be spent
   exactly — "Confirm army" stays dimmed and inert while any points are
   unspent or overspent, and the reason (over a unit's maximum, over or
   under budget) is written under the total — and a "Use default army" button offers a
   ready-made 400-point army as a starting point that can still be
   hand-adjusted afterward. Each row also has `»`, which adds as many of a
   type as the budget and its maximum allow, and `«`, which removes them all;
   each is dimmed while a click would change nothing. Each row shows the
   unit's original counter in the building player's colour, the rows in two
   columns of seven.
3. **Placement** — each player deploys their purchased units within their
   randomly assigned edge's 3-hex-deep band (green highlight; see
   "Deployment zone position" below). Ships also let the placing player pick
   an initial facing (see "Naval movement and combat" below) instead of
   always starting bow-first in a fixed direction. The armies of the seats
   that already placed (human or computer) are shown on the board from the
   first frame, dimmed in both views and with their ships' facing; they can't
   be clicked or moved, and the 4-hex gap around them shapes the green band.
   The player picks which unit type to place next: a list on the right shows
   each type still to place (counter, name, count left) with the current one
   highlighted, and clicking a row or pressing `N` (`Shift+N` goes back)
   switches to it. A picked type stays current until it runs out; with no
   pick the army is placed in roster order, one type at a time. The list is
   dimmed and inert while a ship's facing is pending, and choosing a type is
   not an undo step, but Undo and Redo put back the board and the chosen type
   together.
   Steps 2 and 3 are skipped
   for any seat the computer is playing — it buys and deploys its own army.
4. **Board** — turns proceed player by player, each running a Movement
   phase (click a unit, then a highlighted reachable hex — ships instead
   move one hex at a time; see "Naval movement and combat" below) followed
   by a Combat phase. In the Combat phase: click friendly units to build an
   attacking group (blue highlight), click eligible enemy units to add them
   as targets (amber = eligible but not yet chosen, red = chosen), then
   click **"Resolve attack"** to roll the combined combat. When a result forces a retreat, the owning player picks the
   destination: legal hexes are highlighted blue — click one. If there's no
   legal hex to retreat to but at least one neighboring hex holds a friendly
   unit that can make room (either directly, or by pushing one of *its own*
   friendly neighbors in turn), those are highlighted amber instead — click
   one to have it retreat and make room. If *that* unit also has no direct
   retreat, the same choice repeats for it, cascading through as many links
   as needed until someone reaches a real hex; only once the whole chain is
   resolved does the original unit take the first hex vacated. A retreating unit never
   takes a hex that is in an enemy zone of control, not even by pushing, and
   this holds at every link of the chain (rivers still block zone of control,
   and ships project none): a friendly unit whose hex is under enemy zone of
   control is not offered. A unit with no legal retreat and no friendly
   anywhere nearby able to make room, in a hex free of enemy zone of
   control, is eliminated instead. **Elephants** are the exception: instead
   of a chosen retreat, a die roll picks a random direction and the elephant
   drifts that way, hex by hex, for its full movement allowance — the panel
   narrates each step, and every hex it enters that's occupied triggers a
   real combat (elephant vs. that unit) rather than an automatic kill; a
   result that would force the elephant itself to retreat instead re-rolls
   a new direction with whatever movement it has left, and it's eliminated
   outright if the drift would carry it out of the land zone — off the map,
   into the sea, or into a marsh, which elephants may never enter at all.
   When it's a human seat's own turn (or that seat is watching an opponent's
   attack play out on their own board), each of those steps — the direction
   roll, every hex entered, every trample combat, a nested re-drift if a
   trampled unit is itself an elephant — pauses on an arrowhead drawn on the
   elephant's current hex pointing the way it just rolled (the same marker
   naval facing uses), with a **"▶ Continue"** button (also a bare map click,
   Space, or Enter) to advance to the next step (it only pauses after a step
   that shows something new: a log line, the arrow, a redraw or a combat
   report, never while the game merely waits for a die roll); a fully computer-played turn
   never pauses this way, resolving the whole cascade at the same speed as
   everything else the computer does. When a
   **defender** retreats, or is eliminated outright (DE/EX), the attacking
   side is then offered the chance to advance a unit *adjacent to* that hex
   into it (see
   [Shooting](#shooting-melee-force-vs-projectile-force) for why a unit that
   shot from range doesn't get the offer). "End phase" advances movement →
   combat → the next player's
   movement. The game ends when only one army remains on the board, or by
   whichever of the clock, round limit, or "End game" button the table
   agreed to (see "Ending the game" below).

On both the Placement and Board screens, hovering any hex shows a small
tooltip with its coordinate and terrain type (e.g. "(4, 9) — Plateau") —
useful for telling plain from plateau or marsh at a glance, or for pinning
down exactly which hex a rule, a bug, or a screenshot is talking about.

When the hex holds a unit, the tooltip adds the unit's characteristics, in
both views and for either player: its name and owner ("Infantry — Athens
(yellow)"), a line of its values (attack, then ranged attack and range for a
unit with a range, defense and movement allowance) and, on the Board only, a
state line (movement left, a ship's equipment as "equipment 1/3", and
"charged" for cavalry that has charged). Attack, ranged attack and defense
are the values in play, with the printed value in brackets where it differs:
a charging light cavalry shows "attack 6 (3)", a ship that has lost equipment
"attack 5 (15), defense 5 (15)". Placement shows no state line, since a unit
being placed has full movement and equipment. An empty hex shows its one line
as before. In Placement, hovering also shows earlier players' placed units
(the rules hide nothing). The labels are in English and French.

On the Board, each unit also carries a small mark on its counter (or its
figure in the Drawn view), always on and the same for human and computer seats.
Inside the counter's bottom edge, just left of the movement value, a dot says what the unit has done this phase. In the
movement phase, for the active player's units: a solid green dot is not moved
yet (the plain fact: a unit boxed in by an enemy's zone of control keeps it), a
half-filled amber dot has spent some of its movement (a ship that only turned
has), and an empty grey ring is done (nothing left). In the combat phase, for
the active player's units: a green dot with a sword can attack (it has a legal
target, by the engine's own legality test), a grey dot with a tick has
attacked (a ship that rammed this turn counts, since it cannot also board),
and a unit with no target shows nothing. A red dot with a cross marks any
player's unit that was attacked this combat phase; it is gone once the phase
ends. A cavalry unit that has charged also shows a yellow chevron at the
middle of the counter's right edge, until the end of its player's combat
phase. The marks follow their counter through a slide, lunge or fade and
change at once; Placement has none. They are drawn from the engine's
`unitStatuses` and change no rule.

### Saving and loading

The Board's **💾 Save / Load** button opens a panel with six save slots plus a
separate autosave, each showing the turn, active player, phase and timestamp
so you can tell them apart. **Saves are files on this PC**, reached through
a small local API: each slot is one `.json` file (`slot-1.json` ...
`slot-6.json`, `autosave.json`) in a `saves/` folder at the root of the
checkout (git ignores it; set `HERAKLIOS_SAVES_DIR` to keep them elsewhere,
or to share one folder between checkouts). The files are the same save
format as before, so one can be copied, backed up or opened by hand. The API
is part of the dev server (`npm run dev`) and of `npm run preview` (the
stable copy), on the same host and port, localhost only; a copy of `dist/`
served any other way has no API and cannot save. The server accepts only a
valid save (at most 2 MB) for a slot named 1-6 or `autosave`, and refuses
requests whose `Host` is not `localhost`, `127.0.0.1` or `[::1]` (so a
website rebound to this PC by DNS gets nothing) and requests from another
website's page. Reaching the dev server by a LAN name or address therefore
has no save API.

There is no browser fallback: if the server stops while a tab is open, a
save, load or delete says so in the panel ("The game server isn't answering —
nothing was saved"; a copy that stops partway reports how many it had
copied) and an autosave that fails says so in the Board's log.
**"Export to file"** / **"Import from file"** still round-trip a `.json`
save for backup, for moving between machines, or for handing a game to
someone else. The panel shows "Loading..." until the server has sent the
slot list; each button acts on a fresh read of its slot.

Saves an older build left in the browser's `localStorage` are not lost: while
one has no file yet, the panel offers **"Copy browser saves to files"**. It
copies each valid browser save into the file slot of the same number only if
that slot is empty (never overwriting), reports how many it copied and
skipped, and never changes or deletes the browser's copy. The offer goes away
once every browser save has been copied or its slot is taken.

The Menu's **"Load a game"** offers the same list (load and import
only) and drops you straight onto the board.

The game **autosaves at the start of each player's movement phase**, into its
own slot that manual saves never touch — so a closed tab or a browser crash
costs at most one turn. Saving is refused while a retreat or elephant drift is
still awaiting a choice: those sequences hold callbacks that can't be
serialized, so a save always lands on a stable position. It's also refused
mid-way through a computer seat's turn, which would otherwise capture a
half-finished position.

A save carries the whole session — the players and their assigned edges,
which seats are played by the computer and at what difficulty, the
combat-rule variant, every unit's position, facing, movement and damage, and
the per-phase record of which units have already attacked or rammed. Save
files made before computer seats existed still load, as the all-human games
they were; files made *since* won't open in an older build, which refuses
them rather than silently turning the computer's seats back into yours.
Loading a game clears the undo history, since undoing into a previous game's actions
would be meaningless.

### Undo and redo

Both the Placement screen and the Board have **↶ Undo / ↷ Redo** buttons
(also Ctrl+Z / Ctrl+Shift+Z, and Ctrl+Y for redo), labelled with the action
they'll take back — "Undo: Move fantassins", "Undo: Place archers". On the
board this covers moves, ship rotations, and building up an attack group
(selecting attackers and choosing targets), so a misclick that would
otherwise cost movement points is free to take back.

Two boundaries deliberately limit how far back it reaches:

- **A die roll is a commit point.** Rolling for a land combat, a ram, a
  boarding, or an elephant's drift direction discards the undo history, so a
  result can't be re-rolled by undoing and repeating the attack. (The Menu's
  test-mode shortcuts lift this, so the combat and drift code paths can be
  replayed while developing without starting a fresh game.)
- **Undo stops at the end of a phase**, so no player can rewind into another
  player's committed turn. During placement it's likewise scoped to the
  player currently deploying. A computer seat's turn is another player's
  turn by this rule: undo is unavailable while it plays, and picks up again
  from an empty history when your own phase begins.

Undo is also refused while a retreat, elephant drift, post-combat advance
offer, exchange-sacrifice choice or End-phase warning is still awaiting an answer — resolve it
first, the same rule "End phase" already follows. The advance-offer and
exchange-sacrifice panels are properly modal for the same reason: clicking
the board while one is open is ignored rather than (as in earlier builds)
silently falling through to select a unit or target underneath the panel.

### Abandoning a game

Army Builder, Placement, and the Board each have an **Abandon** button that
returns to the Menu — the only way back besides reloading the page, for a
misbuilt army, a misplaced unit, a wedged board, or one you just want to walk
away from. It's guarded by a confirm/cancel prompt (Phaser has no
`confirm()`, so this is a modal drawn on the canvas, not a browser dialog),
since it's the one control that discards in-progress work with no undo.
Unlike undo/redo/save-load/end-phase, it's deliberately available even mid
retreat/drift/advance/exchange-sacrifice choice — Abandon exists specifically
to escape a board wedged by exactly that kind of stuck state, so disabling it
in that situation would defeat its own purpose.

Abandoning does **not** clear the autosave: the game you just left is still
sitting in the Menu's **"Load a game"** > Autosave row if you change
your mind or abandoned by mistake, and it's overwritten the moment any other
game reaches the Board anyway.

### Deployment zone position

Per the rulebook, a player's units "must be placed along their assigned
edge of the map, within a strip no more than 3 hexes wide," with "a
minimum gap of 4 hexes" separating two different armies at the start
(`docs/research/02-rules-transcription.md`). The rulebook only bounds that
strip's *depth* — nothing limits how far along the edge a player may
spread out — so a player's legal placement area is simply their whole
edge's 3-hex-deep band, minus any hex within 4 of a unit an earlier player
has already placed (green highlight, live-updated as pieces go down; no
separate zone-picking step). Since every player is always assigned a
distinct edge (see the edge dice-off above), the 4-hex gap only ever
matters near a shared corner between two adjacent edges — opposite edges
(e.g. north vs. south) are always far enough apart on this map regardless
of where units sit.

If literally every hex on an edge is within 4 of an already-placed
neighbor (only possible on a very cramped edge), the gap constraint is
dropped rather than leaving the player with nowhere to click — see
`mapBounds.ts`'s `legalDeploymentHexes`, which is unit-tested
independently of the UI.

A fleet doesn't deploy in that land band at all: per the rulebook, each
edge has one specific named bay assigned to it (west → Anse d'Hypnos,
south → Pointe d'Eole, north → Baie d'Argos, east → Cap Zénon) and ships
may only start there, never in the coastal fringe or open sea. The
placement screen's highlight follows the type being placed: it switches
from the land band to that bay (and the camera follows) whenever that
type's domain changes, whether the player picks a ship or the land units
run out — see `mapBounds.ts`'s `legalNavalDeploymentHexes`.

Within the land band, the highlight also respects each land unit's normal
terrain-access restrictions — "chars et cavaleries sont interdits sur les
flancs abrupts ; chars, cavaleries et éléphants ne peuvent accéder aux
marais" (`docs/research/05-rules-french-original.md`; plateaux carry no
such restriction, only their attack-from-below combat bonus). Placing a
chariot or cavalry unit on a flanc-abrupt hex, or a chariot, cavalry, or
elephant unit on a marais hex, was previously possible at deployment even
though the same unit could never move onto that terrain afterward —
placement now runs the same `data/terrain.ts` `canEnterTerrain` check
movement already uses (via `engine/movement.ts`'s exported
`unitCategory`), so the highlighted hexes always match what a unit could
legally occupy.

### Moving through your own units

A unit may **pass through** a hex occupied by a unit of its own army, but may
never **end** its move there — per the rulebook, *"Une unité ne peut en aucun
cas se placer sur une case déjà occupée par une quelconque autre unité. Par
contre, au cours d'un mouvement, une unité peut traverser une case où se
trouve une unité de la même armée."* Enemy-occupied hexes stay impassable
outright.

"Same army" means the **same player**, not merely "not my current opponent":
in a 3- or 4-player game a unit may not walk through a third party's units
either. Note that in practice enemy zones of control usually stop a unit
before it could try — every unit projects ZOC onto its six neighbours, and
ZOC does not cross rivers, so the distinction is only visible where a river
shields the approach.

This also means a cavalry charge may run its straight line **through** a
friendly unit standing in the way, provided the destination itself is empty
and the line still costs exactly the charger's full movement allowance (see
[Cavalry charges and phalanxes](#cavalry-charges-and-phalanxes)).

### Swapping places with a neighbour

A digital-only **house rule**, not in the print rules. The rulebook says
*"Une unité ne peut en aucun cas se placer sur une case déjà occupée par une
quelconque autre unité. Par contre, au cours d'un mouvement, une unité peut
traverser une case où se trouve une unité de la même armée"*: a unit may pass
through a friendly one but never end on an occupied hex (see above). With
*Unit swaps* on, two of your own land units on **adjacent** hexes may also
**swap places** during the Movement phase, in one action.

- **On by default**, and on for every save made before the option existed.
  Turn it off on the Menu ("Unit swaps: off", beside the turn-order toggle)
  to play the print rules as written; it is saved with the game.
- **Each unit makes a normal one-hex move** into the other's hex, as if that
  hex were empty: the terrain must allow it (a chariot cannot swap onto a
  marsh), each pays the terrain cost plus the river extra if a river runs
  between the hexes, and each needs that much movement left. Units that
  can't both afford their step can't swap.
- **Zones of control still apply.** Leaving an enemy ZOC by a swap is fine,
  and a unit whose new hex is in one is simply there (as after any move). A
  unit starting in an enemy ZOC may not swap into another hex of the same
  enemy's ZOC, exactly as it may not step there.
- **Never a charge**: a swap clears each unit's charge flag.
- **On the board**: select a land unit; each friend it can swap with is
  ringed in green. Click one to swap (one undo step, "Swap A and B"). To select
  a ringed friend instead, click the selected unit again to deselect first.
  Ships never swap.
- **Dropping a selection**: in the movement phase, clicking an empty hex the
  selected unit cannot move to (a ship: no move there, or no path) deselects it,
  like clicking the unit again; a part-moved unit keeps its movement left.
- **The computer swaps too**, at every difficulty, whenever the option is on
  (a swap is one of the moves it is offered; with the option off it plays
  exactly as before). Random takes a swap like any other option. The other
  three levels score a swap by what it buys, in the same army points as their
  moves: **contact**, the rise in the pair's best attack from the hexes they
  would exchange (a strong attacker behind a weak one swaps forward to reach
  the enemy); and, for Expected value and Cautious, **shelter**, the fall in the
  pair's exposure to your strongest reply (a unit in danger swaps back behind a
  sturdier one). Greedy counts contact only. Cautious also prices your best
  reply against both units, as it does for a move. A swap is taken only when it
  is the best option and clears the same small score floor as a move, and it
  scores the exact opposite of the swap it would undo, so the computer never
  swaps a pair straight back. Swaps are rare in computer-against-computer
  games: a plain move toward the enemy usually scores higher.

### Combining attacks

Real *Héraklios* land combat lets several friendly units combine their
attack values against a single target, as long as each individually
satisfies its own weapon-range requirement (archers at exactly 2 hexes,
melee units adjacent). This digital edition supports that plus an optional
house-rule extension, chosen once at the Menu screen before a game starts:

- **Single-defender** (the literal rulebook rule): several attackers, but
  always exactly one target unit — every attacker in the group must be able
  to reach that one unit.
- **Multi-defender** (default; not in the original rulebook, which doesn't
  cover this case): both sides can be groups — several attackers *and*
  several defenders combined into one battle, as long as every attacker can
  reach at least one of the chosen defenders.

On an **EX (Échange)** result, per the rulebook ("les unités attaquées sont
retirées du jeu, ainsi que les unités attaquantes totalisant une force au
moins égale"): the defender(s) are always destroyed, and the attacking
player must choose which of their own units to also lose, totaling at
least the defenders' force — with only one attacker there's no real choice,
but a multi-unit attack group gets a prompt to pick which units to
sacrifice. The prompt takes only a loss with no unit to spare - the smallest
selections that reach the force - and refuses a larger one with a message
saying why (losing a unit the exchange never asked for is never a better play).

### Shooting: melee force vs. projectile force

Each counter carries two attack numbers — `attack (rangedAttack) range /
defense movement` — and the rulebook names the parenthesized one outright:
"le chiffre entre parenthèses correspond à la valeur d'attaque par
projectiles (flèches des archers, par exemple). Toutes les unités qui ont
une valeur nulle en force d'attaque par projectiles sont obligées de
combattre au contact." **Each attacker contributes the value matching how it
is engaging**: its melee value at contact, its projectile value when
shooting from range. Only Archers (`0 (2) 2`) and Fantassins-Archers
(`2 (2) 2`) have a projectile value at all among land units, so in practice
this is the archers' rule.

Three points the rulebook leaves to interpretation, resolved as follows (the
reasoning is recorded in full at `attackForceAgainst` in
`src/engine/combat.ts`):

- **A melee-capable shooter at contact uses its melee value.** Of the
  archer-infantry the rules say they shoot at two hexes and "ont en outre la
  possibilité de combattre au contact" — fighting at contact is described as
  an *additional* ability, i.e. the ordinary attack. On this roster it makes
  no numeric difference anyway: Fantassins-Archers are 2 either way.
- **A shooter may join a combined attack**, contributing its projectile
  value, because the combining rule states each attacker must satisfy "les
  conditions de proximité inhérentes à leurs types d'armes" and names
  archers-at-exactly-2 as its example — a per-attacker condition inside one
  combined attack. So archers firing from 2 hexes and infantry attacking
  from 1 add up normally.
- **A ranged result is an ordinary result, with one exception.** There is one
  combat-results table and no ranged variant, so AR/DR/EX resolve exactly as
  at contact, including the defender's retreat — and including an **AR**
  retreating a shooter that never closed, which is left literal because it is
  a forced move away from a threat. But **a shooter may not advance into the
  vacated hex**. The rulebook grants that advance "sans tenir compte des
  limites de déplacement qui lui sont propres ni ... des zones d'influence"
  and never mentions distance — because for the attacker it was written for
  there is nothing to mention: a melee attacker is adjacent to the hex it
  just attacked. Taken literally it would let an archer that never left its
  hex occupy a hex two away, crossing whatever sits between — including an
  occupied enemy hex, which nothing else in the game permits. That blocked
  case is what shows the literal reading can't be right, but the rule adopted
  is the general one: **advance requires adjacency**, so an archer is barred
  even where the intervening hex is empty. It changes nothing for a melee
  attacker, which was adjacent to the hex it attacked by definition. (One
  exception to *that*: a unit shoved backwards between the combat and the
  offer — trampled by a defending elephant's drift — is now excluded too,
  deliberately.)

Until this was fixed, every volley resolved at attack force **0** — the
CRT's 1-5 column, five of whose six faces are AE — so firing a plain archer
was a 5-in-6 chance of losing it for nothing.

### Cavalry charges and phalanxes

Per the rulebook: "à chaque fois qu'elle emploie son potentiel de
déplacement au maximum en ligne droite et que la dernière case où elle
aboutit jouxte une unité ennemie, il s'agit d'une charge" — whenever a
cavalry unit (light or heavy) spends its *entire* printed movement
allowance moving in one straight line and ends adjacent to an enemy unit,
that move is a **charge**, doubling its attack value for the rest of that
player's turn (light cavalry 3→6, heavy 6→12; the doubled value also counts
normally toward an EX exchange-sacrifice threshold). Any other cavalry move
— shorter than its full allowance, not a straight line, or not ending
adjacent to an enemy — is an ordinary attack at the printed value. The
Movement-phase log calls out "`<unit>` charges!" when a move qualifies.

Eligibility is recomputed from scratch for the exact destination hex the
player clicks, independently of the cheapest-path search that decides which
hexes are highlighted as reachable at all (`engine/movement.ts`'s
`reachableHexes`) — see that file's `evaluateCharge`/`straightLineMoveCost`
doc comments for why: the click-to-destination movement UI never exposes an
actual walked path for the engine to inspect, and reconstructing one out of
`reachableHexes`'s BFS would only recover an arbitrary tied-shortest path,
not necessarily a straight one. Instead, `evaluateCharge` independently
walks the specific straight line from the unit's pre-move hex to the
clicked destination and checks it's fully legal (on the map; free of enemy
units, though friendly ones may be passed through; ending on an empty hex;
not passing through — merely stopping on — an enemy zone of control) and
costs exactly the unit's full movement allowance — a unit that already spent
part of its allowance earlier in the same Movement phase can never charge on
a later move, even one that happens to be a straight line spending exactly
what's left, because that's not its FULL printed allowance. Since a
straight line can occasionally cost MORE than `reachableHexes`'s cheapest
route to that same hex (e.g. a direct line crossing a river that a detour
would avoid), a charging move deducts `evaluateCharge`'s straight-line cost,
not the cheaper cost the reachable-hex highlight was computed from — so a
charge always leaves the unit at exactly 0 movement remaining.

Separately — and regardless of charging — **phalanxes can never be
attacked by cavalry**, by charge or by an ordinary attack: "la cavalerie ne
peut effectuer de charge ou plus simplement d'attaques contre ces unités"
(`docs/research/05-rules-french-original.md`). A phalanx is filtered out of
`validTargets` for any cavalry attacker, which alone covers a single
attacker/single defender combat; combining attacks (see below) needs one
more check, since a phalanx can otherwise be reachable through a
non-cavalry groupmate's `validTargets` even while a cavalry unit sits
elsewhere in the same attack group — `attackerCanJoin`/`defenderCanJoin`
(the functions that gate joining either side of a combining-attacks group)
explicitly re-check the restriction against every member of the OTHER
side, not just the one candidate being added, so a phalanx is unreachable
by any group that contains cavalry and vice versa, regardless of the order
units join in. Every other unit type can still target (or be grouped
against) a phalanx normally.

### Turn order

The rulebook has each of the 4 players draw for edge at the start of the
game (highest 2 rolls choose E/W, the rest get N/S) and doesn't say anything
further about turn order, so the seating order fixed by that dice-off is
kept for the rest of the game by default. This edition also offers an
optional house rule, chosen once at the Menu screen before a game starts
(off by default, so existing behaviour is unchanged unless a player opts in):

- **Fixed order** (default; matches the rulebook): the seating order drawn
  at the initial dice-off holds for every turn of the game.
- **Re-randomized order**: turn order is reshuffled at the start of every
  new full turn (i.e. once every player has taken their movement and combat
  phases), rather than only once at the start of the game. The reshuffle
  never happens mid-turn — only at the seam between one full turn and the
  next — so within any single round every surviving player still acts
  exactly once; eliminated players are simply never selected as the next to
  act, same as under fixed order. Since the reshuffle is a fresh draw each
  time, it doesn't avoid picking the same player who just finished last —
  about 1 time in *n* (for *n* surviving players), whoever went last in one
  round also goes first in the next, giving them two turns back to back.

### The view at the start of a turn

At the start of each player's turn (their movement phase beginning, an
AI seat included) the Board's view jumps to the middle of that player's
land units still in play: the average of their positions, at the current
zoom, stopping at the board's edge. Ships don't count, and a player with no
land unit left leaves the view where it is. The same happens when the Board
opens on a game or a save is loaded. It doesn't happen between the
movement and combat phases or on undo/redo, and dragging and zooming stay
yours.

### Ending the movement phase with units unmoved

Clicking **End phase** in a human player's movement phase, while some of
their units have not moved at all and could have, asks first. A unit counts
as unmoved when it still has its full printed movement (a ship that only
turned has moved), and it is flagged only if the game offers it something to
do: a unit that is boxed in is not. A swap counts for both units. Land units
and ships are treated alike.

- **The view.** The camera moves the least that shows every flagged unit:
  nothing if they are all visible, a pan if they fit at the current zoom,
  else the smallest zoom-out (never past the wheel's limit, never zooming in).
  A magenta rectangle is drawn on each flagged unit, in both views.
- **The prompt.** It sits over the top of the log in the left panel, with the
  count of unmoved units, **End phase anyway**, **Cancel** and a "Don't warn
  me again this game" box. Cancel (or Escape) puts the camera back and
  changes nothing: the units, the phase and Undo are as they were. End phase
  anyway (or Enter) puts the camera back and ends the phase as usual.
- **While it is open**, board clicks, Undo/Redo, Save/Load, End game and End
  phase answer with "Resolve the pending choice first", and the Tables panel
  stays open (Escape closes only the panel first, then cancels the warning).
  Dragging, zooming and the view toggle still work, and Abandon still works.
- **Switching it off.** Ticking the box switches the warning off for that
  player, for the rest of the game; the other players are still warned. It
  is kept in memory only, not in the save file, so a new game, a load or an
  abandon warns again.
- **Not warned:** the combat phase, computer players, and a player with
  nothing to flag.

### The width of the game

The game canvas is 750 pixels tall and as wide as the browser window was
when the page loaded, never under 1100. A wider window shows more of the map
on the Board and in Placement (once the whole map fits, it is centred), keeps
the Tables and score panels at the right edge, and centres the army builder
as one block. A window 1100 pixels wide or less looks as it always did. The
width is read once: resizing the window changes nothing until the page is
reloaded.

### The Standard view and the Drawn view

The Board and Placement can show the map two ways, and a button at the
bottom left switches between them at any moment (on the Board it sits right
of **Abandon**; in Placement, above **Undo**). Its label names the view it
switches to (**Drawn view** / **Standard view**, **Vue dessinée** / **Vue
standard**).

- **Standard** is the print look and the default: terrain-coloured hexes and
  the unit counters (see "Unit counters: Vector and Scanned" below).
- **Drawn** paints the map as one landscape, all of it derived from the map's
  terrain and river data: a smoothed coastline with shallow water and a pale
  shore on the `coast` hexes; the four named bays as water inlets, each with
  a tint of its own; rivers that meander along their hexsides and wide
  rivers as broad water; plateaux with relief and hatched slopes on the sides
  their flanks face; marsh with pools and reeds; grass with light variation
  that is the same in every game; and a thin hex grid over it all. The
  landscape is painted once into a texture, so panning and zooming cost no
  more than in the Standard view. Each unit is a vector figure (infantry,
  phalanx, bow, rider, chariot, elephant, and a galley with 1, 2, 3 or 5
  rows of oars) on a base in its owner's colour, with a different base shape
  per player (round, square, diamond, shield) so the players differ by more
  than hue; the figures carry no text, the unit's numbers being in the hover
  tooltip. A ship's facing is the
  galley itself pointing that way, so the Drawn view draws no separate
  facing arrowhead; the elephant's drift arrow stays an arrow. In Placement
  the same holds: placed galleys point their chosen way, and the ship you
  have staged but not yet confirmed is drawn as a translucent galley that
  turns with the Turn buttons and goes when you confirm or cancel.

Switching changes only the look. The camera's scroll and zoom, the
selection, every highlight, label and prompt on screen, the history and the
computer's turn are untouched, and a switch is allowed at any time. The
choice is remembered in the browser (`heraklios.boardView`, like the
language) and is not part of a save, so loading a game keeps the view you
chose; with nothing remembered, or storage unavailable, the view is
Standard. Clicks, hover and the tooltip behave the same in both views: the
hex under the cursor is the one the board's own geometry says it is.

#### Animations

In both views the units move and fight on screen instead of jumping. The
game does not wait for it: every action changes the game exactly when it
always did, at every speed, so rules, log, saves, undo and the computer's
choices are the same whether you watch or not. Highlights, labels and the
movement-points readout show the new state at once; only the unit figures
take their time. Both views play the same steps, in the same order and at the
same speed; they differ only in what moves (below).

- **A move** slides the unit hex by hex along the path its cost was worked out
  on; a cavalry charge slides along its straight line. A ship turns in place
  at each rotation and slides at each forward step, and the Turn button turns
  the figure 60° (in the Standard view, the ship's facing mark). A swap
  slides the two units across each other together.
- **A land attack** is a clash: each attacker lunges part-way toward the
  nearest defender it fights (with several defenders, the nearest hex, ties by
  defender order) and back, then the result shows: an eliminated unit fades
  out, and a retreat, push, advance or exchange sacrifice each animate when
  it is committed, in the order the game commits them.
- **A ram** lunges into the target's hex side and back; a hit makes the target
  fade, a miss makes it shake. **A boarding** is a clash between the two
  ships; a ship whose equipment reaches zero fades and a ship that lost
  equipment and survives shakes; an undecided boarding shows no result.
- **An elephant's drift** animates each beat as it is committed: a hex entered
  is a one-hex slide, a trample a clash at the occupant's hex then its result,
  a dead elephant fades. The drift arrow appears once the slide has ended.
- **Computer turns** animate too: after each action the computer waits until
  its animation has finished, then its usual pause (at Off, the pause alone).
- **Cutting it short.** Any click anywhere on the page or any key press
  finishes every animation at once, the whole queue, and then does what the
  click or key would have done. Undo, redo, loading a game and switching view
  draw the new state at once, with no animation. A computer turn is not
  interrupted by a click; only its animations are finished.
- **Speed.** A button above the view toggle (shown in both views, one speed
  for both) steps **Speed: Normal**, **Slow**, **Off** and back. At Normal a hex step
  takes 180 ms, a 60° turn 120 ms, a clash 350 ms, a ram 400 ms, a fade
  300 ms and a shake 200 ms; Slow is exactly twice that, and Off is no
  animation (the figure jumps). A change of speed applies from the next
  animation. It is remembered in the browser (`heraklios.animationSpeed`, like
  the view), is not part of a save, and is Normal when nothing valid is
  remembered or storage is unavailable.

**In the Standard view** the counter itself slides, lunges, shakes and fades.
A ship's facing arrowhead belongs to its counter: it slides, lunges, shakes
and fades with it, and during a turn it rotates smoothly from the old facing
to the new one, never appearing at the destination ahead of the counter. The
counter image never rotates (its printed stats stay readable); only its
arrowhead turns. Everything else (hex fills and rings, the movement-points
readout, the A/B/C and range labels, the tooltip) shows the new state at once;
the drift arrow waits for the slide, as in the Drawn view. A player who has
never touched the Speed button sees the Standard view animate at Normal; set it
to Off for the old jump.

Placement never animates, in either view, and has no speed button. The movement
paths and the clash and shake cues are engine functions (`movePath.ts`,
`actionCue.ts`); the views only play them, through one planner, queue and set
of motion curves (`animationPlan.ts`, `unitAnimator.ts`, `unitMotions.ts`).

In a dev server only, the Menu has a **Figure gallery (dev)** button next to
the combat test mode: four players, each with all 14 unit types, to compare
the figures and bases side by side.

### Unit counters: Vector and Scanned

Every place that shows a unit as a counter (the Standard view's units on the
Board and in Placement, the army builder's rows, Placement's unit list) can
draw it in two styles, chosen on the Menu by the **Counters: Vector | Scanned**
switch under the language switch (**Pions: Vectoriel | Numérisé**). A click on
the other one applies it and restarts the Menu; the screens read the style as
they start, and no game in progress is affected beyond its look. The choice is
remembered in the browser (`heraklios.counterStyle`, like the language), is not
part of a save, and with nothing remembered, or storage unavailable, the style
is Vector. The Drawn view's figures are the same in both.

- **Vector** (the default) is drawn in code, at every zoom as sharp as the
  screen allows: a counter in the player's printed colour with the print's
  border, the unit's silhouette traced from the scan, and the values as text
  from `units.ts` in the print's layout: `attack (rangedAttack) range` over
  `defence movement` for a land unit (`0 (2) 2 / 1 3`), and `attack range`
  over `defence movement` for a ship, with no parenthesised ranged attack (as
  on the print, a trireme and a quinquereme show `20 2` and `25 2`, though
  their ranged attack is 2). Only the lettering of the digits differs from the
  print (a bold system sans-serif). Every counter has the printed counter's
  proportions, so none is off-centre or cut, and takes the space the PNG took.
- **Scanned** is the original PNG crops of the print in `public/markers/`,
  unchanged.

The Vector counters are not drawn by eye. `tools/counter-trace/` (run by hand
with `node tools/counter-trace/trace.mjs`, needing the scan, which is not in
the repository) finds the printed cell lines of the scan's four colour blocks,
averages the yellow copies of each of the 14 types (10 for the common ones, 1
for the quinquereme) after aligning them, undoes part of the scan's blur,
erases the printed digits and traces each silhouette to a smooth path. Its
output is committed: `src/ui/counterArt/silhouettes.ts` (the paths, the printed
colours, the print's digit layout, the scores), `docs/counter-trace/report.json`
and `docs/counter-trace/sheet.png` (per type: the scan average, the Vector
silhouette and their overlap) and `docs/counter-trace/crops.jpg` (the four blocks with the
found cell lines drawn on them, failed cells in red). Each silhouette's overlap with the plain averaged scan
(intersection over union of the inked areas at half ink) is at least 0.90, and a unit test
fails if a committed score falls below that or a type is missing; the tool
refuses to write anything unless all 400 crops of the four blocks are whole
cells. The numbers are in `docs/counter-trace/report.json`.

Thin printed lines that the half-ink trace drops are drawn as strokes over the
silhouette (§114): the bow strings of the archers and the foot archers, the
light cavalry's reins, the elephant's tusk outline, and on each of the four
ships a whole closed hull and its oars as separate strokes, so the banks of
oars can be counted (a trireme shows three). A second pass of the tool finds
them in regions named in `tools/counter-trace/details.mjs`; the report says,
per detail, how much of the scan's line the stroke covers (`present`) and, for
ships, the banks counted. The overlap score above stays that of the silhouette
alone.

### Ending the game

The rulebook lets the table agree on time and turn limits for the whole
game before it starts, alongside mutual elimination down to one surviving
army: *"à la fin de la partie est désigné vainqueur, le joueur dont l'armée
a la plus grande valeur (comptée en « points d'achats »)... On se fixera des
temps limites pour la partie entière (par exemple 2 heures)"*
(`docs/research/05-rules-french-original.md`). This edition offers three
ways to end a game, chosen once at the Menu screen before it starts (the
clock and round limit are independent — off by default, either, or both):

- **Clock limit**: Off, 30 minutes, 1 hour, or 2 hours, for the whole game.
  It's a whole-game limit, not a per-turn chess clock — the rulebook's
  separate *"3 minutes"*-per-turn suggestion, same sentence, isn't
  implemented — so the clock keeps running through every seat's turn
  (including the computer's) and through any open retreat/drift/advance/
  exchange-sacrifice prompt. It also survives save/load: a game saved
  Monday and reloaded Friday resumes with exactly the time it had left, not
  an instantly-expired one. Once a limit is set, the Board's HUD shows the
  time remaining, counting down live, plus a **Pause clock** button for a
  table that needs to stop for a break — press it again (now labeled
  **Resume clock**) to continue. The clock also pauses itself automatically
  whenever the browser tab or window is hidden, so switching away doesn't
  burn down the limit while nobody's looking at the board; either way the
  HUD shows **"(paused)"** next to the time remaining.
- **Round limit**: Off, 6, 8, or 12 full rounds (every player's Movement and
  Combat phases once).
- **"End game" button**: on the Board at any time, regardless of the two
  settings above — for a table that simply agrees a game is over. It asks
  for confirmation first, the same as Abandon, since it can't be undone.

Whichever of the three fires first, the game does **not** end on the spot:
every player still finishes the round already in progress, so nobody is
shorted a turn the others got to take. The status line reads **"FINAL
ROUND"** once that's happened, and the End game button relabels itself to
say so too. Once that final round completes, the winner is whoever holds
the highest **score**: the surviving army value in purchase points, plus the
rulebook's 30-point naval bonus (*"Le joueur dont les vaisseaux restent
seuls en mer obtient, lors du compte final, une bonification de 30
points"*) — the same figure the Game Over screen lists for every player,
with **(+30 at sea)** on the line of whoever holds the bonus. A player holds
it when they are the only one with a ship still afloat (not destroyed),
wherever it is; a galley up a river counts, and so does a rival who never
bought a ship or who lost the whole fleet. A damaged ship still counts at
its full purchase value. Two or more players tied at that score is a
**draw**: nobody is declared the winner, and the Game Over screen names
everyone who tied instead of picking one by seat order.

Elimination remains the other way a game can end, and it isn't affected by
any of the above: the moment only one player still has any units on the
board, that player wins immediately.

The bonus does not change that: the sole survivor wins whatever the scores,
and Game Over then only lists them.

**The Score panel.** The Board always shows a small panel at the bottom
right of the map area (in both views, never moved or scaled by panning and
zooming, with no close button). It lists every player in player order,
eliminated ones included at 0: a square and name in the player's colour,
their score, **(+30 at sea)** when they hold the naval bonus, and their
units left (land units and ships). The active player's row is marked with a
triangle and a highlighted background, and follows the turn, the computer's
included. The figures come from the same engine function Game Over and the
winner use, and change within a frame of any loss (combat, a retreat with
nowhere to go, an elephant's drift, a ram or boarding, undo, redo, a load);
a damaged ship changes nothing until it sinks. A click, drag or wheel on the
panel does not reach the map.

### Naval movement and combat

Ships have a **facing** (the direction their bow points) as well as a
movement allowance. The rulebook doesn't cover initial facing at all, so
placing a ship during Placement stages it on the clicked hex without
committing it yet — the same **Turn** buttons used during the Movement
phase (below) let the placing player pick its facing, shown live as the
same arrow overlay, before **"Confirm facing"** actually adds it to the
board (or **"Cancel"** to pick a different hex instead).

Movement itself is manual and hex-by-hex, one step at a time, rather than a
single destination click that silently solves the route: selecting a ship
during the Movement phase highlights only the single hex directly ahead of
its current bow (blue), the one hex a click can actually move it into at
that hex's terrain cost, plus the **Turn** buttons for rotating 60° in
place (1 movement point per turn, either direction, so a full reversal
costs 3) — movement and rotation may be freely interleaved, one click at a
time, watching the movement allowance debit as it goes. The left Turn button turns the ship 60° counter-clockwise on screen and the right one clockwise. Both Turn buttons
show a live arrowhead icon, in the ship's own color, for the facing that
click will actually turn it to, rather than a generic rotate glyph — the
same is true of the placing-player's facing picker above, since it reuses
the identical buttons.

If the one clickable forward hex would put the ship's bow directly against
an adjacent enemy ship, that's a **ramming** opportunity and the hex
highlights orange instead of blue (or, if the ship is already bow-on to an
enemy without moving at all, the **"Ram!"** button lights up so no click is
needed) — declaring one rolls 1d6 against the transcribed ramming table,
with a bonus based on how much movement is left unspent at the moment of
contact (up to +2). Other ramming opportunities the ship could still reach
this turn, however many hexes or turns of clicking away, are shown too — as
a dimmer orange hint on their hex — so the player knows an opportunity
exists without the game auto-navigating there for them: getting there still
means walking the ship over leg by leg, one Turn/forward click at a time,
same as any other move; clicking one of those distant hexes directly is a
no-op. Step-by-step movement also lets a player deliberately turn to a
costlier facing than the cheapest one at a hex that has both — impossible
under the old single destination-click model, which always silently took
the cheapest route. What it doesn't change is which contacts exist to walk
toward: a hint's displayed bonus is computed from the cheapest route to
that hex/facing, so hand-walking there by a costlier path can arrive with
less movement left, and a smaller bonus, than the hint implied (see "Known
simplifications" below). A ship that declares a ram — hit or miss — commits
the rest of its movement to the attempt and can't also board later that
turn.

Alongside that manual, one-step-at-a-time model, the selected ship's entire
remaining range is also shown at once: every hex it could still reach this
turn (by any combination of turning and moving forward) gets a small badge
reading how much movement would be left if it stopped there, and every one
of those hexes that ISN'T a ramming-contact hint (contacts keep the exact
treatment above, unchanged) is highlighted a third color, teal, distinct
from the forward hex's blue/orange. Clicking any of those teal hexes moves
the ship there directly in one atomic action, by whatever facing its
cheapest route ends on — the engine resolves the turning/moving
interleaving for that click, the same as the old destination-click model.
The two click kinds are deliberately not the same: the forward hex always
enters "without turning" (pinning the ship's current facing, so it can
never be silently spun onto a differently-faced ramming contact), while a
distant teal hex resolves to whatever facing gets there cheapest. Distant
ramming-contact hints stay exactly as described above either way — clicking
one is still a no-op; the only way to reach one is to walk the ship there
leg by leg.

**Boarding** is a Combat-phase action instead, and requires the two ships
to be adjacent with *parallel* facings (identical or exactly opposite) —
one ship's bow pointing directly at the other is a ramming angle, not a
boarding one. It resolves via the transcribed boarding table (force ratio ×
1d6), stripping equipment points (5 attack/5 defense each) from the losing
side; a ship reduced to 0 equipment is destroyed.
Ships and land units never attack each other in the Combat phase: boarding is
ship against ship, which the rulebook states. Barring land units (an archer
included) from targeting a ship is this edition's reading: the rulebook
describes only ship-against-ship sea combat and never says a land unit may
attack a ship, so the owner chose to forbid it.

The ramming bonus **extends** the printed per-ship-matchup table's success
range rather than narrowing it: the rulebook's own text (see
`src/data/navalRamming.ts`'s comments for the full quote and worked
examples) says each bonus point raises the upper bound of a successful die
roll by one, *on top of* whatever the printed row already gives at zero
bonus — 0 bonus succeeds on the printed row unchanged, +1 raises its upper
bound by one, +2 by two, with the bonus itself capped at +2. Nothing caps
the resulting range at the printed row's own width; the only real ceiling
is a d6's 6 faces, so a matchup whose printed row already reaches high
enough (quintirème vs. birème or galère, both printed as 1-2-3-4-5) becomes
an automatic hit at +1 bonus or higher, with nowhere further to go at +2.

### Message log

The Board's left column keeps every message of the game in a scrollable log,
not just the latest one: a combat report no longer vanishes when the next
message arrives. A "Turn N — <player>" heading ("Tour N — ..." in French)
starts each new turn or active player's messages, the newest entry is drawn
brighter, and an elephant drift reads as one entry that grows line by line
(it no longer starts with a copy of the combat report above it). The log has
its own fixed area, ending above the bottom-left buttons, so a long report
can never be drawn over them; when the history is taller than the area a
scrollbar appears. Scroll with the mouse wheel over the log (the map does not
zoom there; over the map the wheel zooms as before) or drag the scrollbar.
The view follows the newest message while it is at the bottom and stays put
when you have scrolled up. Undo and redo add their own messages and remove
none. The log is not saved: a new or loaded game starts with an empty one
(a load's first entry is "Game loaded."). The status line and the dialogs (retreat,
advance, exchange, the Save / Load panel itself) are not log entries; the
Board's prompts and the Save / Load panel's results are.

Each confirmed autosave adds an "Autosaved." line (a failed one keeps its
failure line). In the combat phase every click that changes the attack being
built adds one line describing all of it: "Attack: Heavy chariots (8) → Heavy
chariots, Light chariots (8), die +3 (2 Wide river at (20, 3) + 1 river
crossing)", with the attack and defence forces the roll will use and, when the
die modifier from terrain and river is not zero, that modifier and its parts.
With attackers but no target it carries the group's
estimated totals, marked `~`, then "choose a target": "Attack: Infantry,
Infantry-archers (melee ~4, ranged ~2), choose a target." (French "mêlée ~4,
distance ~2"). Melee adds every melee-capable unit's attack (a charging cavalry
doubled) and ranged every ranged value, so a unit with both counts in both; a
part that is 0 is left out. The exact force appears once a target is picked and
may differ. A ship selected for a ram or boarding shows no totals. Emptying
the group says "Attack cleared.". A refused click adds no
attack line, and the computer's attacks are not announced beforehand (their
combat report names every unit and force).

### The Tables panel

The Board's **📖 Tables** button (beside Save / Load) opens a panel over the
map with four tabs: **Terrain effects** (movement cost, die modifier, the
"+2 if the attackers come from below" cases, which units may not enter, and the
river crossing as a hexside), **Land combat** (the combat results table with a
legend), **Ramming** (attacker ship by defender ship, the faces that sink the
defender before any bonus) and **Boarding** (the boarding table; the tinted
cells are the print's no-result cells). Every value is read from the game's own
data through `src/engine/ruleTables.ts`, so the panel cannot disagree with the
rules being played; the result codes stay as printed in both languages. The
panel does not block the board: clicks outside it, panning and every button
work as usual, while a click on the panel itself never reaches the map. It
closes with **Close**, **Escape** or the button again, opens on Land combat
during the combat phase and on Terrain effects otherwise, and reopens on the
last tab chosen. While you build a land attack (attackers and a target), the
Land combat tab names the forces and highlights the ratio column and, in it,
the row each die face lands on after the terrain and river modifier (a
modified roll above 6 counts as 6). Ramming and boarding are not highlighted:
they resolve as soon as the target is picked. The panel is available during
every decision too (a retreat, push, advance or exchange choice, an elephant's
drift): it never hides, never opens by itself and never changes tab, and
clicking it, a tab or the Tables button never answers a question or continues a
drift. **Escape** with the panel open only closes it; Space and Enter still
continue a drift. The advance and exchange boxes are drawn below the panel's
area (whether or not it is open), so it never covers them; a retreat or push
highlight under the open panel is reached by dragging the map or closing the
panel. Once an attack is rolled, the Land combat tab keeps its ratio column and
marks, with an outlined bright cell, the one cell the roll landed on (the
computer's attacks too), until you start building another attack or the phase
ends. Opening it changes nothing in the game.

### Combat log detail

Every combat resolution's log entry is written to be auditable against the
printed tables in `docs/research/`, not just a bottom-line result:

- **Land combat** lists each attacker's/defender's individual and total
  force — for an attacker that shot rather than closed, the projectile value
  it actually contributed, so the per-unit lines always add up to the total
  (see "Shooting: melee force vs. projectile force" above) — the ratio *and*
  the exact CRT column it resolved to (name and
  index, so it can be checked directly against `src/data/combatTable.ts`),
  the die roll with every contributor to its modifier named separately —
  which terrain (and which defender's hex, for a multi-defender combat) and
  whether the river-crossing bonus also applied — and the result. An **EX**
  result additionally states the exchange-sacrifice threshold, but only when
  a sacrifice choice is actually still pending — a lone attacking unit on an
  EX result is destroyed outright with no choice ever offered (see
  "Combining attacks" above), so the line is suppressed there rather than
  stating a threshold nobody gets asked to meet.
- **Ramming** shows the effective success range for the bonus actually
  rolled next to the matchup's printed table row (e.g., for a trirème with
  bonus +1 against a galère: "Succeeds on: 1-2-3-4-5 (printed table row:
  1-2-3-4 — bonus +1 extends the upper bound)"), making the
  bonus-extends-the-range rule above visible in play rather than only in
  that comment. If the bonus pushes the range to cover every face (the d6
  ceiling described above), the note says so plainly instead ("bonus pushes
  the upper bound to a d6's 6th face, so every roll hits"). Also shown: the
  unused-movement-point count the bonus was computed from.
- **Boarding** shows both ships' attack/defense force entering the combat,
  the resolved boarding-CRT column, the die roll and result, and each
  ship's equipment points (and the attack/defense derived from them) before
  and after, explicitly saying so if a ship's equipment reaches 0 and it's
  sunk — equipment points are a ship's remaining fighting strength, so this
  is "how many attackers/defenders each ship has left." Unlike ramming,
  `src/data/navalBoarding.ts`'s table has no single win/lose die threshold
  to surface the same way — a roll resolves to one of several graduated,
  column-dependent outcomes on either side rather than a boolean hit/miss —
  so the boarding CRT column is the closest equivalent audit trail. Both the
  attack/defense force and the CRT column are read off the resolved
  `applyAction` result rather than recomputed in the UI, so the log can't
  silently drift from whatever was actually resolved against.

## Map editor

`npm run dev` also serves a standalone hex-map editor at `/map-editor.html`,
for hand-drawing the board instead of relying on the automated extraction
pipeline:

1. Enter a grid size (columns × rows) and click "Créer la carte".
2. Pick a terrain from the palette (Plaine, Rivière large, Flancs abrupts,
   Plateaux, Marais, Frange côtière, the four named-bay deployment zones —
   Anse d'Hypnos / Pointe d'Eole / Baie d'Argos / Cap Zénon — or Pleine mer),
   then click (or click-drag) hexes to paint them.
3. Toggle **"Mode rivière (arêtes)"** to place normal rivers, which run
   *along hex edges* rather than filling a hex — hovering highlights the
   nearest hexside, click to toggle a river on it.
4. Right-drag pans the view, the mouse wheel zooms.
5. **"Télécharger map.ts"** downloads a file that's a drop-in replacement for
   `src/data/map.ts`. "Exporter/Importer (JSON)" round-trips a save file for
   continuing an edit later; the current map also autosaves to
   `localStorage` so an accidental reload doesn't lose work.

It's plain HTML5 Canvas + TypeScript (no Phaser) and shares the same
`TerrainType`/color palette as the game itself, so what you paint is exactly
what the game will use — see `src/map-editor/`.

## Orchestrator

`npm run orchestrator` (from the main checkout, on `main`; `-- --port <n>`
overrides the default 5299) serves a local page at `http://127.0.0.1:5299/`
for running the intent workflow without a terminal coordinator. It lists every
intent with its gates and the next step (what waits on you first) and every
worktree with its session state, and wraps the existing scripts: Spawn and
Remove run `npm run spawn`, Ship shows `npm run deliver -- <id> --dry-run` and
only then, after a confirm dialog, runs the real ship. A gate button writes
the current UTC time and this clone's `<handle>@<computer>` (you did it, not
an agent) and commits it under your git identity, only when the gate's preconditions hold (recording
`intent_accepted` on a draft also sets `status: accepted`, in the same commit).
A row shows `running` or `needs you` while the page holds a live session for
that intent, whatever the hook log says. It can also launch
a headless Claude Code session per intent through the Agent SDK (implementer
in the worktree as the `heraklios-implementer` agent, reviewer or `/auto` in
the main checkout), stream its messages and answer its permission prompts and
questions with Allow/Deny clicks. Parity with a terminal session: tools your
settings already allow, or auto mode approves, run without a prompt; only what
would prompt reaches the page, where your click is the answer, nothing waiting
is ever allowed by default, and Stop denies whatever is pending. A session's
transcript keeps its last 2000 items, in memory. The Auto button's click is
your `/auto <id>` message: its confirm says it authorises recording
`plan_approved` (and `auto_authorized`) for that one intent. The click is a
bare `/auto <id>` to a headless session, so it can resume only the stops that
need no answer from you: no run yet, or a session closed mid-run; `spec
drafted` and `live check owed` (record the gate with its button first, then
click Auto); `escalate` (the click also means "I have read the report (and the diff, if
it asks for one)", and the confirm says so); `ready for /deliver` (re-runs the dry-run); and a stop whose
cause you have cleared (a red verify and the like). A stop that needs your
answer (`spec questions`, `decision needed`, `spec or plan amendment needed`,
`critical finding`, `plan exists unapproved`, `plan found the spec
incomplete`) is answered in a coordinator terminal with `/auto <id>` plus the
answer: the page disables Auto for it, with the reason, and the server refuses
the launch too. `out of rounds` is refused likewise: the intent continues by hand.

An intent whose `metadata.yml` lists `blocked_by:` intents not yet merged into
`main` shows `blocked by §a, §b (§c)` under its title, with each reason on
hover, and the queue's problems (a cycle, a broken record) show in a line above
the lists. Spawn stays enabled: the script refuses and the page shows its
message. Auto resumes a `blocked by <n>` or `blocked_by record broken` stop; the
run spawns only once every blocker is merged or the record is fixed.

Two maintainers, or one on two computers (§110): `maintainers.yml` lists each
maintainer's handle, the SHA-256 hash of their git email (never the address)
and their computers; each clone sets `git config heraklios.computer <label>`
once, and `npm run whoami` prints `<handle>@<computer>`. The gate buttons write
`YYYY-MM-DDTHH:MMZ <handle>@<computer>` (UTC), `/auto` and the skills write the
same with `by-agent`, `npm run deliver` records `delivered:` with the person who
asked, and `check:intent` accepts these forms and the old `YYYY-MM-DD` ones.
Each intent has a `holder:` on `main`: Spawn and Auto refuse one another person
holds (the page's Auto button is disabled with the reason), `npm run hold --
<id>` takes it over, and a live check's evidence is committed under the
intent's `live-check/` folder so the other computer can read what it approves.
Delivery copes with `main` moving on the other computer (§113):
`npm run deliver` fetches first, fast-forwards a behind `main`, carries
never-pushed local commits over `origin/main`, merges a behind intent branch
as reviewed (never rebased), settles the lint cap and size-baseline conflict
itself (the higher side), re-checks the size budget on the merged tree, lowers
a cap or baseline left above what verify measured, records the review's
`sampled:` slot in delivery order, and, when its push loses a race, merges
`origin/main`, re-checks and pushes again (never forced, at most three tries).
`npm run sessions` shows `origin/main moved: +N (§<id> delivered by <who>)`
(it fetches first, `--no-fetch` skips that; the orchestrator shows the same line), splits the
behind notice into rebase-before-review and reviewed (do not rebase),
`sdlc:scan --sample-due` counts `origin/main`'s reviews too, `check:intent`
fails a raised lint cap and routes an edit to `OVERVIEW.md` or the grid (edited
on an up-to-date `main` only). A changed `package-lock.json` from the other
computer stops delivery with "run `npm ci`, then re-run".
`/drain` leaves out an intent another person holds, and the inbox lists it as
`held by <who>` with `npm run hold -- <id>` (no rebase item); on a clone
`whoami` cannot identify, the inbox puts one `!` item first with whoami's message.

Two computers never draft the same id (§111): `npm run queue -- --next-id`
fetches `origin` first (the same fetch as `queue`, §112's: `--prune`, 15 s cap; `--no-fetch` skips it) and also counts
`origin/main` and the remote intent branches. `/intent` then runs `npm run
claim -- <id>`, which commits the new folder alone on `main` with its holder,
rebases any unpushed record commits (files under `intents/` only; anything else
makes it refuse) onto `origin/main`, and pushes `main`, never forced and never
another ref, at most 3 tries. If the other computer took the id first, the
draft (only the folder, nothing cites it yet) is renumbered and the report says
so. Offline, without an `origin`, or with `/intent --no-claim`, the folder stays
committed and unclaimed and the report says how to claim it later; `npm run
claim -- <id> --status` reads the last fetch. An abandoned claimed folder stays
on `main` and its id is never reused.

Intent branches are pushed while in progress (§112), so the other computer can
see the work. `npm run push-branch -- <id>` pushes exactly the intent's own
branch to `origin` (never forced, never `main`, never another branch, never with
a credential prompt; `pushed`, `up to date`, `rejected` or `origin not reached`
with exit 0, 0, 1, 3). It is the one push an agent may make, besides `/intent`'s claim (§111): `npm run spawn` runs
it once the worktree exists, the coordinator after each commit it makes on a
branch, and the implementer after each `## Progress` entry and its `in-review`
commit. `npm run queue` and `npm run sessions` run `git fetch --prune origin`
first (15 s cap, `--no-fetch` skips; an unreachable origin prints one line to
stderr and they go on with the last-fetched branches) and read `origin/<b>`
beside the local branch: the local copy speaks when it is ahead (`unpushed <n>`),
origin's when it is ahead (`behind origin <n>`) or diverged (plus a Problems line;
nothing is forced). Each intent shows `held <handle>@<computer>`, `here` or
`elsewhere` and `stale <n>d` (an other-held branch whose last pushed commit is
over 7 days old); `sessions` gains a `pushed` column and one `elsewhere` row per
intent the other computer holds, with no port, dirty count or session detail
(its session log is never shared). `npm run spawn` adopts a branch pushed from the
other computer (fast-forwarding a behind one, refusing a diverged one) and
refuses one held elsewhere with how long ago it was pushed. `npm run hold`
brings the branch to origin's tip, writes the holder on `main` and on the branch,
and pushes the branch. The orchestrator fetches by itself at most once a minute
(its 3 s poll never does), shows the last fetch time, and disables every button
of an intent held elsewhere (its server answers 409 with the same reason).
`npm run deliver` stops when the other computer pushed to the branch, and after
deleting the local branch deletes `origin/<b>` once its tip is in `main`
(`deleted origin/<b>`, `skipped`, or `LEFT` with the exact command).

It listens on 127.0.0.1 only, checks `Host` on every request and `Origin` on
every POST (like the save API), runs commands as argument arrays with no
shell, and writes page text only through `textContent`. It stores nothing:
`metadata.yml`, git and the session log stay the owners of the data, and its
list of launched sessions lives in memory until it stops. The interactive
terminal (the real `claude` command line in the page) is not built yet.
`npm run sessions -- --json`, `npm run queue -- --json` and `npm run inbox -- --json` feed the page; its "Waiting on you" panel is the inbox (below), read-only.

## Branches brought up to date from `main`

An open intent branch falls behind `main` each time another intent is delivered.
`npm run update-branch -- <id>` (coordinator only, from the main checkout, §123)
merges `main` into the branch, never a rebase, so no earlier commit hash changes and the
review stays valid. It runs when all of these hold: this computer holds the intent
(or nobody does), its worktree is on its own branch with nothing uncommitted and no
merge, rebase, cherry-pick or revert in progress, no live session holds the worktree,
`origin/<b>` has nothing the local branch lacks, the branch is behind `main` with commits
of its own, `main` carries no `Merge §<id>:` commit, and `git merge-tree` reports no
conflict. It starts the merge without committing, runs `npm ci` when `package-lock.json`
changed, runs `npm run verify` on the uncommitted merge, and commits
`§<id>: update from main (<hash>)` only on a green; on a red it aborts the merge, so
nothing is reset and nothing red is left. It never pushes (the coordinator then runs
`push-branch`), never resolves a conflict, and has `--check` (reports, writes no ref or
file). Results: `updated`, `up to date`, `skipped: <reason>` (exit 0), `conflict` or
`not clean` (4), `red` (5), `refused` (1).

`/auto` runs it by itself, on the maintainer's `/auto` or `/drain` message, before a
review round, before the live check and before the ship dry run (a delivery moves
`main`, so the next drain pass reaches one of these for every open run). A conflict stops the
run with `update from main conflict` (the inbox says `rebase <id>, then /drain`), a red
verify with `update from main red`. A maintainer's "update <id>" asks for it once outside a run.
The inbox shows a behind branch only when nothing else will move it: `update <id>`, `rebase <id>`
with the conflicted paths, or `update §<id> by hand: <reason>` (origin ahead, diverged, an
operation in progress, a prior merge on `main`). `npm run deliver` accepts such a merge after
`reviewed-commit` when its second parent is in `main` (or, after a rebase of
unpushed `main` commits, when merging it into `main` gives exactly `main`'s tree, so it
brings nothing `main` lacks) and its tree is exactly git's merge of
its parents (`accepted after reviewed-commit: ... update from main`); it reads the branch's
first-parent line, so `main`'s commits are not listed as the branch's own. The scan prints
`Branch updates from main: <n>` and `check:intent` a note `updates from main: <n>`,
neither counted as a change or as rework.

## Drain and the inbox

`/drain` (a coordinator skill, `.claude/skills/drain/SKILL.md`) runs `/auto`'s
steps for every accepted, unmerged intent that can move, several at once, and
ends with the inbox. It stops for the same reasons `/auto` does, and it records
only `auto_authorized` and `plan_approved`, for the intents the owner's
`/drain` message covers (`/drain <id> ...` narrows it), that run only: an
intent accepted later needs a new `/drain`. `intent_accepted`, `spec_accepted`,
`live_checked` and every `/deliver`, merge into `main`, push (except an intent's own branch by `npm run push-branch`), rebase and branch or worktree
removal stay the owner's. It keeps at most five runs open and one heavy step
(`verify`, mutants, e2e, a live check) at a time, waits for background agents
instead of polling, and writes no ledger: each run's state is its
`metadata.yml`. After a merge it starts what the merge unblocked and lists the
open branches now behind `main` as a conflict (`rebase <id>`) for the owner to ask for;
a clean one is brought up to date by its own run (below), and the drain never rebases.
A `ready for /deliver` intent gets its dry run once per drain and again after
`main` moves, then waits in the inbox as a delivery; a recorded `spec_accepted`
or `live_checked` clears its stop; a `blocked_by record broken` stop stays with
the owner ("fix `blocked_by` in §<id>'s metadata.yml, then `/drain`").

`npm run inbox` (`-- --json` for data) lists every intent that waits on the
owner, in this order: an intent that blocks another open one, answers that
unblock a run (sessions in `needs you` rank here too), `spec_accepted`,
live-check approvals, `out of rounds`, deliveries (blockers before what they
block, then by id), accepted intents the drain does not cover (drafts waiting
for `accept <id>` rank with them), and branches behind `main` (computed by the script itself, so
`npm run sessions` lists the same). Each item shows the stop and
the words to type (for example `spec accepted 115`, `/deliver 109`), and a
live-check stop its evidence page (the last link in review.md's `## Live check`). `npm run sessions` prints the same list
under "Waiting on you"; the ranking is `scripts/inbox-lib.mjs`, and none of the
three places keeps its own copy. The stop lists it shares with the
orchestrator's Auto button are `scripts/stops-lib.mjs`.

## Unity shell (experimental)

A second front end, under `unity/`, hosts the same TypeScript engine in a
Unity 6 (6000.6.12f1) Windows project. The engine is bundled to one JavaScript
file (`npm run unity:bundle`) and runs inside V8 (ClearScript) on a single
worker thread; C# draws, routes clicks, keeps the save files and words the log,
and contains no rule.

**A whole hotseat game is playable on its flat board (§93).** The shell opens
on a setup panel: 2 to 4 players with an editable name each, the combat mode
(several units against several, or against one), randomized turn order, swaps
allowed, a round limit (empty: off) and a seed (random, editable). Start asks
the engine for a config (`setupConfig`: every seat's default army, edges drawn
from W, E, N, S by a shuffle seeded from the game seed, so a seed fixes the
whole start) and deploys it with the engine's `autoDeploy`.

In play, click one of your units to select it: its listed destinations are
yellow, and a click on one moves it. Click the friendly unit it can swap with,
or an enemy ship it can board. A selected ship has Turn left, Turn right and
Ram buttons when the engine lists them. In the combat phase, click your own
units to add or remove them as attackers (a ship that can board is selected for
boarding instead), and the enemies the engine says that group may take on turn
amber (`attackTargets`, the same rule the web game's highlight uses); click
them to choose defenders (red), then Attack. The engine checks the whole group
before anything is rolled (`applyLandAttack`): a group the rules refuse is
logged with its reason, the game is unchanged and no die is drawn, and the
group stays so you can fix it. A retreat, push, advance or exchange question
is shown naming the seat it is addressed to (not always the active player) and
is answered by clicking an orange hex or unit, or a button. Game over shows the
result from the engine's `winnerIds` (one winner, a draw between several, or
"Nobody is left"). A scrolling log gives one line per action and event, in
English, and a counter line (`engine calls N, main thread M, legal L, changes
C`) shows that every engine call runs off the main thread and that the legal
actions are listed once per change.

Saves are six slots plus an autosave, as `slot-1.json` to `slot-6.json` and
`autosave.json` in a `saves` folder under Unity's `Application.persistentDataPath`
(on Windows `%USERPROFILE%\AppData\LocalLow\DefaultCompany\Heraklios\saves`; the
log's first line names it). Each file is the engine's `save()` text, the same
`SavedGame` format as the web game's, so a web save copied into the folder loads
in the shell and a shell save copied into the web game's `saves/` loads there.
The slot list shows each file's turn, active player, phase and time
(`describeSave`, validated by `parseSavedGame`), and a file the engine refuses
is shown with its error and is not loaded. A load draws a fresh seed (a save
stores no rng state) and logs it. The autosave is written at the start of each
player's movement phase, as in the web game. The scripted "Run demo" and "Run
parity" buttons remain on the setup panel.

Still missing in the shell: the Menu, Army Builder and Placement screens
(armies are the defaults, placed automatically), computer seats (§96), undo and
redo (§97), the clock limit, the Tables panel, French text, and a 3D board.
The C# is outside `npm run verify`; it is checked by `npm run unity:parity` and
by hand.

`npm run unity:parity` checks, without Unity, that the engine run inside V8
under .NET plays seeded games to the byte-identical result Node gives;
`npm run unity:parity -- --unity` repeats it inside a built Windows player. A
bundle stamp and a generated set of C# types make a stale bundle or stale types
fail loudly. Setup, the commands and the machine-load rule are in
`docs/runbook.md`, section 5. The web game is unchanged, and `npm run verify`
does not run any of this.

## Project structure

- `src/data/` — the rules as data: unit stats, terrain effects, the land
  combat-results table, and the naval ramming/boarding tables, all
  transcribed from the scanned rulebook.
- `src/data/map.ts` — the actual board's hex terrain, derived from the
  scanned map (see `tools/map-extract/README.md` for how).
- `src/engine/` — pure game logic: hex math, army validation, movement/ZOC,
  combat resolution, turn sequencing, the undo/redo history primitive, an
  injectable die roll, a headless action layer (`actions.ts`'s
  `legalActions`/`applyAction`, enumerating and applying every
  move/attack/end-phase a player can take, plus the `PlayerAgent` interface
  in `agent.ts` for the retreat/push/advance/exchange decisions a human or a
  bot answers), the computer opponent described below (`combatOdds.ts`'s
  exact CRT odds, `heuristicAgent.ts`, `randomAgent.ts`, plus
  `seatControl.ts`/`seatRouter.ts` for which seat is played by whom and
  which agent answers each decision) and the headless
  self-play harness that soaks it (`fuzzHarness.ts`), and the save-file
  format and its validation. A whole game can also run without the Phaser
  scenes: `deployment.ts` holds the deployment zones, `deployUnit` and
  `autoDeploy` (what Placement and the computer seats' deployment use);
  `gameSession.ts` is a JSON `GameSession` (the state, the attacked/rammed
  sets and the open combat) that turns a land combat's choices - retreat,
  push, advance, exchange sacrifice, and an elephant's drift with its
  trampled units - into questions and answers (`combatResolution.ts` is the
  resumable machine behind it, `sessionAgents.ts` answers its questions with a
  `PlayerAgent`, and the self-play harness settles its combats this way); and
  `host.ts` is the one JSON entry (`newGame`/`load`, then `legalActions`,
  `apply`, `question`, `state`, `save`) with a required seeded random
  generator, the turn-order shuffle included. The web game settles its combats
  through the same session: `BoardScene` builds one per land attack, answers
  each question with the seat that owns it (its own prompts for a human, a
  `HeuristicAgent` for a computer seat) and, for an elephant's drift, asks the
  session to pause after each step so it can show the board at that beat and
  wait for Continue; it keeps only the presentation. Fully
  unit-tested and independent of Phaser (the browser-side half of saving —
  the client of the save API, the read-only import of old `localStorage`
  saves and file download/upload — lives in `src/ui/saveStorage.ts`).
- `unity/` — the Unity shell described above (C# and generated files only; no
  TypeScript tool reads it). Its two seams into the engine are
  `src/engine/hostJson.ts` (a JSON-string facade over `host.ts`) and
  `src/engine/parity.ts` (the payload the parity gate hashes).
- `server/` — the save API: `saveApi.ts` is the pure request handler (slot
  allow-list, origin check, size cap, validation, tested against an in-memory
  file system), `fileSaveFs.ts` the real files, `saveApiPlugin.ts` the Vite
  plugin that serves it on the dev and preview servers. Storage only; no
  game rule.
- `src/scenes/` — the Phaser UI: menu, army builder, placement, board,
  game-over.
- `src/ui/` — shared rendering helpers (hex grid rendering/camera, session
  state shared across scenes). The board is drawn through one `BoardView`
  interface with two implementations: `standardBoardView.ts` and the Drawn
  view (`drawnBoardView.ts`, with its pure geometry in `landscape/` and its
  pure figure shapes in `figures/`).
- `src/ui/counterArt/` — the Vector counters (§108): `silhouettes.ts` (generated
  by `tools/counter-trace/`), `counterLayout.ts` (pure: geometry, value text,
  colours) and `vectorCounters.ts` (draws them into canvas textures).
- `tools/counter-trace/` — the one-off tool that traces the Vector counters from
  the scan (see "Unit counters: Vector and Scanned"); its pure helpers are
  unit-tested.
- `tools/map-extract/` — one-off scripts used to derive `map.ts` from the
  scanned board image (not run at build time; the source scan itself isn't
  included since it's copyrighted magazine content).
- `src/map-editor/` + `map-editor.html` — the standalone interactive map
  editor (see above): `editorState.ts` (pure grid/river model), `camera.ts`
  (pan/zoom + hexside hit-testing), `render.ts` (Canvas 2D drawing),
  `input.ts` (mouse handling), `serialize.ts` (map.ts generation + JSON
  save/load), `main.ts` (wires it all to the DOM). The pure modules are
  unit-tested independently of the DOM.
- `tools/orchestrator/` — the orchestrator page and server (see above), plain
  `.mjs` with no framework: `orchestrator-lib.mjs` (next step, gate rules,
  Host/Origin checks, role prompts), `state.mjs`, `server.mjs`/`actions.mjs`/
  `session-routes.mjs` (the routes, tested with an injected runner and file
  system), `sdk-sessions.mjs` (headless sessions, tested with a fake SDK
  `query`), `node-io.mjs`/`orchestrator.mjs` (the real glue) and `public/`.
- `docs/research/` — the original research this project is built on: the
  game's history, a full rules transcription, a plain-reference copy of
  every table, and a list of sources. Start at
  [`docs/research/README.md`](docs/research/README.md).

## Computer opponent

Any seat can be played by the computer. On the menu screen, each of the four
seats has its own button cycling **Human → AI easy → AI normal → AI hard →
AI cautious**; pick the ones you want before choosing the number of players
(which is also what starts the game — seats beyond the count you pick are
ignored).

A computer seat sets itself up: it takes the ready-made 400-point army and
deploys it into its own edge's zone, so the army-building and placement
screens only appear for seats a human actually plays. On the board its turn
runs on its own, one action at a time with a short pause between them so you
can follow it, and the status line names the seat as the computer's. While
it's playing, undo/redo and save/load are unavailable — but if one of *your*
units is forced to retreat by its attack, it still asks you where to go.
The choice of seats is saved with the game, so loading a save resumes
against the same opponents.

It plays through the same `legalActions`/`applyAction` layer the board scene
does, so it is bound by exactly the same rules as a player — it cannot make
a move the UI wouldn't allow.

**How it decides.** The combat-results table is small and fully known: one
die, six faces, and a pure resolution function. So the agent doesn't
simulate or sample a candidate attack, it solves it — `combatOdds.ts`
evaluates all six faces and gets the exact outcome distribution, then prices
each outcome in purchase points (the same currency that decides a game on
time). Movement is scored on what it buys: distance closed toward the enemy,
the defensive value of the ground, staying out of enemy zones of control,
and above all the value of the attack the destination makes possible — which
is how it finds cavalry charges, since a charge is simply a move whose
attack is worth twice as much.

**Four difficulty levels.** The first three are in increasing strength;
the fourth is a different playing style rather than a stronger one — see
below for why:

| Level | How it plays |
| --- | --- |
| Random | Picks uniformly among the legal options, unit swaps included. |
| Greedy | Goes for the biggest expected damage to you, and ignores what the attempt might cost it. Swaps places with a neighbour when that brings a stronger attacker into contact. |
| Expected value | Weighs damage against its own risk, declines attacks that aren't worth making, and concentrates several units into one attack when that pushes the force ratio into a better column. Swaps places with a neighbour to bring a stronger attacker into contact, or to put a sturdier unit in the way of your best reply. |
| Cautious | Everything expected value does, plus a bounded look at your best reply: before committing to a move, it clones the board, plays the move out, and prices the strongest attack you could make against the specific unit that just moved — discounting a move for handing you a strong counter against that unit, not just for what the move buys outright. It does the same for a swap, against both units of the pair. |

The fourth level does not simulate your movement or search more than one
ply — see `heuristicAgent.ts` for why a genuine rollout turned out to be a
much larger job than the other three tiers, and what stayed in scope
instead. It shares expected value's combat logic exactly and only re-scores
its own movement choices, so — measured over hundreds of self-play games —
it is **not reliably stronger than expected value** in total army value at
the end of a game, even though it does provably make different, more
risk-averse choices in specific positions. It was shipped once under the
name "Expert," which claimed an ordering the numbers didn't support; this is
the corrected framing.

## Known simplifications

A few places trade a little rules fidelity for a shippable scope — flagged
here rather than silently:

- **A computer seat's army is the default one, deployed almost at random
  within its zone.** It doesn't choose a composition to suit the map or the
  opponents, and it doesn't arrange a line — it takes the same ready-made
  400-point army the army-builder's own "default army" button offers, and
  scatters it over legal hexes in its deployment band (respecting terrain, so
  no cavalry on marsh). It follows exactly one piece of tactical judgement:
  cavalry, chariots and heavy infantry are kept off plateaux where there's
  room, since a plateau's only benefit is defensive and conditional (+2
  against attacks from below) and those are the units you want free to
  advance and charge — the archers, phalanxes and elephants that hold ground
  get the high ground instead. That is a preference, not a rule: plateaux are
  legal for every land unit, and a crowded band will still put a chariot on
  one rather than fail to field the army. Everything after deployment is
  played properly.
- **The computer opponent doesn't predict where a drifting elephant ends
  up.** It commands them perfectly well — the self-play armies its tests are
  built from now include one per side, so the AI moves and fights with
  elephants and resolves drifts headlessly when one is forced — but when
  *weighing* an attack it scores a drifting elephant as surviving. A real
  drift can end anywhere from
  unharmed to dead, depending on a second die roll, whatever it tramples,
  and how far the cascade runs, so pricing it properly is lookahead rather
  than arithmetic. The assumption understates rather than overstates the
  value of hitting an elephant, which keeps the error on the cautious side.
- **A ramming-contact hint's bonus assumes the cheapest route to it.**
  `findRammingContacts` reports every reachable (hex, facing) a ship could
  end up bow-on to an enemy from, each with the bonus that route's leftover
  movement would earn — but a distant hint is only ever a "you could end up
  here," not a commitment to a specific path. If the player hand-walks the
  ship there by a costlier sequence of turns/moves than the cheapest one
  (deliberately, or by taking a detour along the way), less movement is left
  on arrival, and the bonus actually available at that contact is smaller
  than what the cheapest-route hint implied. Step-by-step movement makes
  this easier to hit than the old destination-click model did, where only a
  deliberate rotate-then-click could waste movement this way — but the hint
  itself is a highlight only, carrying no bonus figure, so the number a
  player actually sees, at the ram prompt, is always the true one.
- **Non-galley ships forced into the coastal fringe/wide rivers** ("removed
  from the game" per the rulebook) has no code path today, since nothing in
  this implementation forces a ship's position outside its own chosen
  moves — there's no naval retreat/drift mechanic that could push one there
  involuntarily.
- **Map terrain**: the currently shipped `src/data/map.ts` was extracted from
  the scanned board via a semi-automated pipeline (per-page grid calibration
  + color classification + river-hexside detection — see
  `tools/map-extract/`) rather than hand-transcribed. It's a reasonably close
  match to the original but not pixel-perfect (a few isolated hexes near the
  page fold may differ by one terrain category). The **map editor**
  (`/map-editor.html`, see above) exists specifically so the board can be
  redrawn by hand instead of relying on that extraction — use it and
  download a new `map.ts` if you want full control over the layout.
