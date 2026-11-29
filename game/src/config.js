// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. "Emberfall Clash" is a best-of-3 fighting game:
// two fighters, 60-second rounds, health bars and a super meter each.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds in a round; the round ends early on a KO. */
export const ROUND_SECONDS = 60;
/** Rounds a fighter must win to take the match. */
export const ROUNDS_TO_WIN = 2;
/** Seconds the "ROUND 1 / FIGHT!" banner shows before punches can land. */
export const INTRO_SECONDS = 1.6;
/** Seconds the KO / TIME banner stays up before the next round starts. */
export const ROUND_END_SECONDS = 2.4;
/** Seconds the match-winner screen lingers before input is accepted. */
export const MATCH_END_DELAY = 1.2;

export const GRAVITY = 2200;
export const JUMP_SPEED = 780;
export const WALK_MIN_X = 36;
export const WALK_MAX_X = FIELD.width - 36;

/** Body size of a standing fighter, in logical pixels. */
export const BODY = { width: 64, height: 132 };
/** How far apart the fighters stand when a round starts. */
export const SPAWN_GAP = 340;

/** Super meter: 0..100. A fireball costs FIREBALL_COST. */
export const METER_MAX = 100;
export const FIREBALL_COST = 25;
export const METER_ON_HIT_DEALT = 9;
export const METER_ON_HIT_TAKEN = 5;
export const METER_ON_BLOCK = 3;

export const PROJECTILE = { speed: 460, width: 46, height: 26, radius: 14 };

/** Chip damage taken while blocking a hit, and the knockback applied on block. */
export const CHIP = 1;
export const BLOCK_KNOCKBACK = 90;
/** Seconds after the last landed hit before the combo counter resets. */
export const COMBO_WINDOW = 1.4;
/** Combo hits add this much bonus damage per hit beyond the first. */
export const COMBO_BONUS = 0.5;

/** How many sparks / damage numbers / projectiles can exist at once. */
export const POOL_SIZE = 48;
/** Drifting ember motes that float over the shrine stage. */
export const EMBER_COUNT = 46;

export const PALETTE = {
  skyTop: '#2b1a4e',
  skyMid: '#7a2d4d',
  skyLow: '#e2703a',
  moon: '#ffe9b0',
  moonGlow: 'rgba(255, 233, 176, 0.25)',
  toriiFar: '#5a2438',
  toriiNear: '#b3372e',
  toriiDark: '#7e231f',
  lanternStone: '#8d8a86',
  lanternGlow: '#ffb347',
  ground: '#241a20',
  groundTop: '#3a2a26',
  groundLine: '#57403a',
  panel: 'rgba(16, 10, 18, 0.82)',
  panelEdge: '#6b4a5a',
  text: '#f5ead9',
  muted: '#c9a98f',
  accent: '#ffb347',
  healthFull: '#7ddc5a',
  healthLow: '#e5534b',
  healthBack: '#2a1620',
  meter: '#ff9d2e',
  meterBack: '#2a1620',
  p1: '#4fc3f7',
  p2: '#ff7a45',
  shadow: 'rgba(0, 0, 0, 0.35)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const DISPLAY_FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the match record is kept between visits (this browser only). */
export const RECORD_KEY = 'emberfall-clash.record';
