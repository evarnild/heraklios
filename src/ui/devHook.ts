/**
 * Dev-only test hook for the browser smoke suite (`npm run e2e`,
 * intents/32-e2e-smoke-suite spec B4). Installed from `main.ts` only under
 * `import.meta.env.DEV`, so a production build never contains it — which
 * `e2e/global-setup.ts` checks before every run.
 *
 * The canvas has no DOM to query, so a browser test reads the game and finds
 * what to click through `window.__heraklios`. It never changes game state;
 * `seed` only swaps `Math.random` so dice are reproducible.
 */
import Phaser from 'phaser';
import { createSeededRng } from '../engine/rng';
import { reachableHexes, swapStep } from '../engine/movement';
import { pickButton, matchingButtons, type ButtonCandidate } from './devHookMatch';
import { validateArmy } from '../engine/army';
import { session } from './session';
import type { LandCombatHighlight } from '../engine/ruleTables';
import type { RulesTab } from './rulesPanel';
import type { EndMoveWarningSnapshot } from './endMoveWarning';
import { scorePanelSnapshot, type ScorePanelSnapshot } from './scorePanel';
import { GHOST_SHIP_ID, type UnitMark } from './boardView';
import { landscapeBuilds } from './landscape/paintLandscape';
import { animationSpeed, type AnimationSpeed } from './animationSpeed';
import type { CameraScan } from './cameraStrays';
import { counterStyleReading } from './devHookCounters';
import type { CounterReading } from './devHookCounters';
import type { CounterStyle } from './counterStylePreference';
import type { PlacementPickerSnapshot } from './placementPicker';

type Hex = { q: number; r: number };
type Point = { x: number; y: number };

/**
 * `BoardScene`'s "busy" fields, read by name (spec Interpretations: no
 * public method added to the scene). `idle()` throws if one disappears, so a
 * rename breaks the suite loudly instead of making `idle()` always true.
 */
const BUSY_FIELDS = ['aiRunning', 'decisionPending', 'retreatChoice', 'driftState'] as const;

interface BoardInternals extends Phaser.Scene {
  mapView: {
    toScreen(h: Hex): Point;
    viewKind: 'standard' | 'drawn';
    tooltipText(): string | null;
    tooltipBox(): { x: number; y: number; width: number; height: number } | null;
    cameraStrays(): CameraScan;
    unitMarks(): Record<string, UnitMark>;
    drawnInspect(): { unitDrawings: number; ghostRotation: number | null; unitRotations: Record<string, number>; hudLeaks: number } | null;
  };
}

export interface BoardObjects {
  unitDrawings: number;
  hudLeaks: number;
  ghostRotation: number | null;
  unitRotations: Record<string, number>;
  ghosts: number;
}

export interface DevHook {
  scenes(): string[];
  state(): unknown;
  testScenario(): string | null;
  seed(n: number): void;
  reachable(unitId: string): string[];
  /** The ids of the units `unitId` can swap places with (§54), read from the engine's `swapStep`. */
  swappable(unitId: string): string[];
  centerOn(hex: Hex): void;
  hexToCanvas(hex: Hex): Point | null;
  /** The main camera's midpoint in canvas coordinates (read-only; §43). */
  viewCentre(): Point;
  buttonCount(label: string): number;
  buttonToCanvas(label: string, index?: number): Point;
  /** What is pending on the board — empty when a human could act. */
  busy(): string[];
  idle(): boolean;
  /**
   * The hexes a pending retreat or push-target choice highlights (empty if
   * none). A test answers the prompt by clicking one, as a player would, so
   * a scenario never depends on whether the roll caused a retreat.
   */
  pendingHexes(): Hex[];
  /** The retreat or push-target choice being asked, with the hexes it highlights, or null (§73). */
  pendingChoice(): { kind: 'retreat' | 'pushTarget'; hexes: Hex[] } | null;
  /** The elephant drift arrow being shown: the hex it starts on and its facing, or null (§73). */
  driftArrow(): { hex: Hex; facing: number } | null;
  /**
   * While the Placement scene is up: the unit type it is placing now (null
   * once all are placed), the hexes it accepts a click on for it, and the
   * type list with its row centres (§100). Read-only; a scenario clicks, as a player would (§40).
   */
  placement(): { current: string | null; legalHexes: Hex[]; picker: PlacementPickerSnapshot };
  /**
   * While the ArmyBuilder scene is up: the active seat's counts per unit type,
   * the total cost, and which `«` / `»` buttons are dimmed. Read-only (§51).
   */
  armyBuilder(): {
    counts: Record<string, number>;
    total: number;
    dimmed: Record<string, { clear: boolean; fill: boolean }>;
  };
  /** The Board's message history, headings included (§49). */
  logEntries(): { kind: 'heading' | 'entry'; text: string }[];
  /** The Board's log panel: its bounds, scroll state (in lines) and the scrollbar thumb's centre, if shown (§49). */
  logPanel(): {
    top: number;
    bottom: number;
    left: number;
    right: number;
    offset: number;
    total: number;
    visible: number;
    thumb: Point | null;
  };
  /** The main camera's zoom (§49: the wheel over the log must not change it). */
  cameraZoom(): number;
  /**
   * True when the scene's display list is in non-decreasing depth order, i.e.
   * nothing drawn at a lower depth sits after (and so over) a higher one
   * (the figures re-stacking in `UnitLayer.setUnits`). Read-only.
   */
  displayListSorted(): boolean;
  /** Which board view the surface is showing (§64). */
  boardView(): 'standard' | 'drawn';
  /** The remembered animation speed (§66). */
  animationSpeed(): AnimationSpeed;
  /** The chosen counter style (§108) and every counter image the active scenes show: texture, style, display size. */
  counterStyle(): { style: CounterStyle; counters: CounterReading[] };
  /** A unit's figure on the canvas, where it is drawn right now (mid-slide included; §66), or null. */
  unitCanvas(unitId: string): Point | null;
  /** The main camera's scroll (§64: a view toggle must not move it). */
  cameraScroll(): Point;
  /** The id of the Board's selected unit, or null (§64: a view toggle keeps the selection). */
  selectedUnitId(): string | null;
  /**
   * The Drawn view's objects (read-only; §64): its unit figures, the staged
   * ship's ghost rotation in radians (null if none), and the view's world
   * objects the HUD camera would render (`hudLeaks`, must be 0). All zero/null
   * in the Standard view. `ghosts` counts the ghost containers on the scene's
   * display list (not the view's own reference), in either view; `unitRotations`
   * is each unit figure's rotation by id.
   */
  boardObjects(): BoardObjects;
  /**
   * The phase marker (§82) each drawn unit is showing, by unit id: its status
   * and charge flag, and where the mark and its counter are drawn (the same
   * point while the mark rides its counter). In Placement no unit has a status.
   */
  unitMarks(): Record<string, UnitMark>;
  /**
   * Display-list objects both cameras would render (read-only; §67), each as
   * its type and depth (`strays`), with how many objects it `examined` and how
   * many only the HUD camera renders (`hudOnly`, a positive control: a reader
   * that looked at nothing reports none). `strays` must be empty in either
   * view: a world object the view
   * forgot to list in `mapObjects()` shows here, which `boardObjects().hudLeaks`
   * (it checks only the listed ones) cannot see.
   */
  hudStrays(): CameraScan;
  /** How many landscapes this page has baked (§64: pan and zoom must not bake). */
  landscapeBuilds(): number;
  /** The hover tooltip's text while it is visible, else null (§74). */
  tooltipText(): string | null;
  /** The tooltip's screen box while it is visible, else null (§74). */
  tooltipBox(): { x: number; y: number; width: number; height: number } | null;
  /** The Board's Tables panel: open or not, its tab, and the land table's highlight (§55). Read-only. */
  rulesPanel(): { open: boolean; tab: RulesTab | null; highlight: LandCombatHighlight | null; left?: number };
  /** The End-phase warning (§83): open or not, the flagged and marked unit ids, the seats switched off. Read-only. */
  endMoveWarning(): EndMoveWarningSnapshot;
  /** The Board's score panel: its rectangle, whether every row fits, and per row what is drawn (§81). */
  scorePanel(): ScorePanelSnapshot;
}

/** `BoardScene` members the log readers use, by name; guarded like `BUSY_FIELDS`. */
const LOG_MEMBERS = ['logHistory', 'logPanel'] as const;

interface LogInternals {
  logHistory: { entries(): readonly { kind: 'heading' | 'entry'; text: string }[] };
  logPanel: {
    bounds: { left: number; top: number; width: number; bottom: number };
    offset: number;
    total: number;
    visible: number;
    thumbRect(): { x: number; y: number; width: number; height: number } | null;
  };
}

/** `BoardScene` members whose own `snapshot()` a reader of the same name returns; guarded like `LOG_MEMBERS`. */
type SnapshotMember = 'rulesPanel' | 'endMoveWarning';

/** `PlacementScene` members `placement()` reads, by name; guarded like `BUSY_FIELDS`. */
const PLACEMENT_MEMBERS = ['currentType', 'currentLegalHexes', 'picker'] as const;

interface PlacementInternals {
  currentType(): string | null;
  picker: { snapshot(): PlacementPickerSnapshot };
  currentLegalHexes(): Hex[];
}

/** `ArmyBuilderScene` members `armyBuilder()` reads, by name; guarded like `PLACEMENT_MEMBERS`. */
const ARMY_BUILDER_MEMBERS = ['playerIndex', 'clearBtns', 'fillBtns'] as const;

interface ArmyBuilderInternals {
  playerIndex: number;
  clearBtns: Record<string, { alpha: number }>;
  fillBtns: Record<string, { alpha: number }>;
}

/** The shape of `BoardScene.retreatChoice` this hook reads. */
interface PendingChoice {
  kind: 'retreat' | 'choosePushTarget';
  legalHexes?: Hex[];
  pushTargets?: { position: Hex }[];
}

export function installDevHook(game: Phaser.Game): void {
  const hook: DevHook = {
    ...sceneReaders(game),
    ...boardReaders(game),
    ...mapReaders(game),
    ...viewReaders(game),
  };
  (window as unknown as { __heraklios: DevHook }).__heraklios = hook;
}

function board(game: Phaser.Game): BoardInternals {
  if (!game.scene.isActive('Board')) throw new Error('Board scene is not active');
  return game.scene.getScene('Board') as BoardInternals;
}

/** The Board or the Placement scene: either draws the map through a `mapView`. */
function mapScene(game: Phaser.Game): BoardInternals {
  const scene = game.scene.getScenes(true).find((sc) => 'mapView' in sc);
  if (!scene) throw new Error('No active scene with a map');
  return scene as BoardInternals;
}

function buttons(game: Phaser.Game): ButtonCandidate[] {
  return game.scene.getScenes(true).flatMap((scene) => scene.children.list.flatMap((obj) => candidate(scene, obj)));
}

/** The game's scenes, its state, the dice seed and the buttons a test clicks. */
function sceneReaders(game: Phaser.Game): Pick<
  DevHook,
  'scenes' | 'state' | 'testScenario' | 'seed' | 'buttonCount' | 'buttonToCanvas' | 'placement' | 'armyBuilder'
> {
  return {
    scenes: () => game.scene.getScenes(true).map((s) => s.scene.key),
    // A JSON copy: GameState is JSON-safe (saves serialize it), and a copy
    // means nothing a test does to the result reaches the game.
    state: () => (session.gameState ? JSON.parse(JSON.stringify(session.gameState)) : null),
    testScenario: () => session.testScenario,
    seed: (n) => {
      Math.random = createSeededRng(n);
    },
    buttonCount: (label) => matchingButtons(buttons(game), label).length,
    buttonToCanvas: (label, index) => pickButton(buttons(game), label, index),
    placement: () => placementSnapshot(game),
    armyBuilder: () => armyBuilderSnapshot(game),
  };
}

/** What the Board is doing and has on offer: moves, pending choices, busy/idle, log, panels. */
function boardReaders(game: Phaser.Game): Pick<
  DevHook,
  | 'reachable'
  | 'swappable'
  | 'busy'
  | 'idle'
  | 'pendingHexes'
  | 'pendingChoice'
  | 'driftArrow'
  | 'selectedUnitId'
  | 'logEntries'
  | 'logPanel'
  | 'rulesPanel'
  | 'endMoveWarning'
  | 'scorePanel'
> {
  // `idle` calls this same function, so the two never disagree.
  const busy = (): string[] => {
    if (!game.scene.isActive('Board')) return ['Board not active'];
    const b = board(game) as unknown as Record<string, unknown>;
    for (const f of BUSY_FIELDS) {
      if (!(f in b)) throw new Error(`devHook: BoardScene has no "${f}" field any more — update BUSY_FIELDS`);
    }
    const reasons: string[] = BUSY_FIELDS.filter((f) => b[f] !== false && b[f] !== null);
    const tweens = board(game).tweens.getTweens().length;
    if (tweens) reasons.push(`${tweens} tween(s)`);
    return reasons;
  };
  return {
    reachable: (unitId) => {
      const st = session.gameState;
      const unit = st?.units.find((u) => u.id === unitId);
      if (!st || !unit) throw new Error(`No unit ${unitId}`);
      return [...reachableHexes(st, unit).keys()];
    },
    swappable: (unitId) => {
      const st = session.gameState;
      const unit = st?.units.find((u) => u.id === unitId);
      if (!st || !unit) throw new Error(`No unit ${unitId}`);
      return st.units.filter((o) => swapStep(st, unit, o) !== null).map((o) => o.id);
    },
    busy,
    idle: () => busy().length === 0,
    pendingHexes: () => pendingChoice(game)?.hexes ?? [],
    pendingChoice: () => pendingChoice(game),
    driftArrow: () => driftArrow(board(game)),
    selectedUnitId: () => selectedUnitId(board(game)),
    logEntries: () => logInternals(board(game)).logHistory.entries().map((e) => ({ kind: e.kind, text: e.text })),
    logPanel: () => logPanelSnapshot(logInternals(board(game)).logPanel),
    rulesPanel: () => memberSnapshot(board(game), 'rulesPanel'),
    endMoveWarning: () => memberSnapshot(board(game), 'endMoveWarning'),
    scorePanel: () => scorePanelSnapshot(board(game)),
  };
}

/** The map surface: the camera, hex positions, what is drawn on it and its tooltip. */
function mapReaders(game: Phaser.Game): Pick<
  DevHook,
  | 'centerOn'
  | 'hexToCanvas'
  | 'viewCentre'
  | 'cameraZoom'
  | 'cameraScroll'
  | 'displayListSorted'
  | 'boardView'
  | 'boardObjects'
  | 'unitMarks'
  | 'hudStrays'
  | 'unitCanvas'
  | 'tooltipText'
  | 'tooltipBox'
> {
  return {
    centerOn: (hex) => {
      const b = mapScene(game);
      const w = b.mapView.toScreen(hex);
      b.cameras.main.centerOn(w.x, w.y);
    },
    hexToCanvas: (hex) => {
      const b = mapScene(game);
      return worldToCanvas(b.cameras.main, b.mapView.toScreen(hex));
    },
    viewCentre: () => {
      const cam = mapScene(game).cameras.main;
      return { x: cam.x + cam.width / 2, y: cam.y + cam.height / 2 };
    },
    cameraZoom: () => board(game).cameras.main.zoom,
    cameraScroll: () => ({ x: mapScene(game).cameras.main.scrollX, y: mapScene(game).cameras.main.scrollY }),
    displayListSorted: () => displayListSorted(mapScene(game)),
    boardView: () => mapScene(game).mapView.viewKind,
    boardObjects: () => boardObjects(mapScene(game)),
    unitMarks: () => mapScene(game).mapView.unitMarks(),
    hudStrays: () => mapScene(game).mapView.cameraStrays(),
    unitCanvas: (unitId) => unitCanvas(mapScene(game), unitId),
    tooltipText: () => mapScene(game).mapView.tooltipText(),
    tooltipBox: () => mapScene(game).mapView.tooltipBox(),
  };
}

/** Page-wide view settings and counters, not tied to one scene. */
function viewReaders(game: Phaser.Game): Pick<DevHook, 'animationSpeed' | 'landscapeBuilds' | 'counterStyle'> {
  return {
    animationSpeed: () => animationSpeed(),
    landscapeBuilds: () => landscapeBuilds(),
    counterStyle: () => counterStyleReading(game),
  };
}

function placementSnapshot(game: Phaser.Game): ReturnType<DevHook['placement']> {
  if (!game.scene.isActive('Placement')) throw new Error('Placement scene is not active');
  const p = game.scene.getScene('Placement') as unknown as PlacementInternals;
  for (const m of PLACEMENT_MEMBERS) {
    if (!(m in p)) throw new Error(`devHook: PlacementScene has no "${m}" any more — update PLACEMENT_MEMBERS`);
  }
  return { current: p.currentType(), legalHexes: p.currentLegalHexes(), picker: p.picker.snapshot() };
}

/** `BoardScene.retreatChoice` read by name (§73); `pendingHexes` can't tell a push from a retreat. */
function pendingChoice(game: Phaser.Game): ReturnType<DevHook['pendingChoice']> {
  const choice = (board(game) as unknown as { retreatChoice: PendingChoice | null }).retreatChoice;
  if (!choice) return null;
  if (choice.kind === 'retreat') return { kind: 'retreat', hexes: choice.legalHexes ?? [] };
  return { kind: 'pushTarget', hexes: (choice.pushTargets ?? []).map((u) => u.position) };
}

const DRIFT_ARROW_MEMBERS = ['driftArrowElephant', 'driftArrowFacing'] as const;

/** The drift arrow's fields read by name, guarded like `BUSY_FIELDS` (§73). */
function driftArrow(scene: Phaser.Scene): ReturnType<DevHook['driftArrow']> {
  const b = scene as unknown as Record<string, unknown>;
  for (const m of DRIFT_ARROW_MEMBERS) {
    if (!(m in b)) throw new Error(`devHook: BoardScene has no "${m}" any more — update DRIFT_ARROW_MEMBERS`);
  }
  const elephant = b.driftArrowElephant as { position: Hex } | null;
  const facing = b.driftArrowFacing as number | undefined;
  return elephant && facing !== undefined ? { hex: { ...elephant.position }, facing } : null;
}

/** `BoardScene.selected` read by name, guarded like `BUSY_FIELDS`. */
function selectedUnitId(scene: Phaser.Scene): string | null {
  const b = scene as unknown as Record<string, unknown>;
  if (!('selected' in b)) throw new Error('devHook: BoardScene has no "selected" field any more - update selectedUnitId');
  return (b.selected as { id: string } | null)?.id ?? null;
}

function boardObjects(scene: BoardInternals): BoardObjects {
  const ghosts = scene.children.list.filter((o) => o.name === GHOST_SHIP_ID).length;
  const drawn = scene.mapView.drawnInspect() ?? { unitDrawings: 0, hudLeaks: 0, ghostRotation: null, unitRotations: {} };
  return { ...drawn, ghosts };
}

function displayListSorted(scene: Phaser.Scene): boolean {
  const list = scene.children.list as unknown as { depth: number }[];
  return list.every((obj, i) => i === 0 || list[i - 1]!.depth <= obj.depth);
}

function memberSnapshot<K extends SnapshotMember>(scene: Phaser.Scene, member: K): ReturnType<DevHook[K]> {
  const b = scene as unknown as Record<string, unknown>;
  if (!(member in b)) throw new Error(`devHook: BoardScene has no "${member}" any more — update SnapshotMember`);
  return (b[member] as { snapshot(): ReturnType<DevHook[K]> }).snapshot();
}

function armyBuilderSnapshot(game: Phaser.Game): ReturnType<DevHook['armyBuilder']> {
  if (!game.scene.isActive('ArmyBuilder')) throw new Error('ArmyBuilder scene is not active');
  const a = game.scene.getScene('ArmyBuilder') as unknown as ArmyBuilderInternals;
  for (const m of ARMY_BUILDER_MEMBERS) {
    if (!(m in a)) throw new Error(`devHook: ArmyBuilderScene has no "${m}" any more — update ARMY_BUILDER_MEMBERS`);
  }
  const counts = { ...session.armySelections[a.playerIndex]! };
  const dimmed: Record<string, { clear: boolean; fill: boolean }> = {};
  for (const id of Object.keys(counts)) {
    dimmed[id] = { clear: a.clearBtns[id]!.alpha < 1, fill: a.fillBtns[id]!.alpha < 1 };
  }
  return { counts, total: validateArmy(counts).totalCost, dimmed };
}

function logInternals(scene: Phaser.Scene): LogInternals {
  const b = scene as unknown as Record<string, unknown>;
  for (const m of LOG_MEMBERS) {
    if (!(m in b)) throw new Error(`devHook: BoardScene has no "${m}" any more — update LOG_MEMBERS`);
  }
  return b as unknown as LogInternals;
}

function logPanelSnapshot(panel: LogInternals['logPanel']): ReturnType<DevHook['logPanel']> {
  const { bounds, offset, total, visible } = panel;
  const th = panel.thumbRect();
  return {
    top: bounds.top,
    bottom: bounds.bottom,
    left: bounds.left,
    right: bounds.left + bounds.width,
    offset,
    total,
    visible,
    thumb: th ? { x: th.x + th.width / 2, y: th.y + th.height / 2 } : null,
  };
}

/** A visible, interactive text object as a click target, at the pixel the camera that renders it draws it. */
function candidate(scene: Phaser.Scene, obj: Phaser.GameObjects.GameObject): ButtonCandidate[] {
  if (!(obj instanceof Phaser.GameObjects.Text) || !obj.visible || !obj.input?.enabled) return [];
  const cam = scene.cameras.cameras.find((c) => (obj.cameraFilter & c.id) === 0);
  if (!cam) return [];
  const b = obj.getBounds();
  const centre = { x: b.centerX, y: b.centerY };
  const pt = obj.scrollFactorX === 0 ? fixedToCanvas(cam, centre) : worldToCanvas(cam, centre);
  return pt ? [{ label: obj.text, ...pt }] : [];
}

/** A scroll-factor-0 (HUD) object: only the camera's viewport offset applies. */
function fixedToCanvas(cam: Phaser.Cameras.Scene2D.Camera, p: Point): Point | null {
  if (cam.zoom !== 1) throw new Error('devHook: a HUD object on a zoomed camera is not supported');
  return inside(cam, { x: cam.x + p.x, y: cam.y + p.y });
}

/** A unit figure's canvas position where it is drawn right now (§66). */
function unitCanvas(scene: BoardInternals, unitId: string): Point | null {
  const obj = scene.children.getByName(unitId) as Phaser.GameObjects.Container | null;
  return obj ? worldToCanvas(scene.cameras.main, { x: obj.x, y: obj.y }) : null;
}

/** A world point through the camera's scroll and zoom; null if off-viewport. */
function worldToCanvas(cam: Phaser.Cameras.Scene2D.Camera, w: Point): Point | null {
  // getWorldPoint is affine; invert it from three samples (as in the §30 probe).
  const o = cam.getWorldPoint(0, 0);
  const ex = cam.getWorldPoint(1, 0);
  const ey = cam.getWorldPoint(0, 1);
  const a = ex.x - o.x;
  const c = ey.x - o.x;
  const b = ex.y - o.y;
  const d = ey.y - o.y;
  const det = a * d - b * c;
  const dx = w.x - o.x;
  const dy = w.y - o.y;
  return inside(cam, { x: (d * dx - c * dy) / det, y: (-b * dx + a * dy) / det });
}

function inside(cam: Phaser.Cameras.Scene2D.Camera, p: Point): Point | null {
  return p.x >= cam.x && p.x < cam.x + cam.width && p.y >= cam.y && p.y < cam.y + cam.height ? p : null;
}
