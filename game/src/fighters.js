// The two fighters and their move data. KAZE is a swift wind ronin: fast,
// light hits, quick recovery. BARA is a heavy ember brawler: slow, long
// recovery, but every hit lands like a falling lantern. Move timings are in
// seconds; ranges in logical pixels from the attacker's body edge.
//
// A move: startup (frames before the hitbox is live), active (hitbox live),
// recovery (vulnerable again), range, damage, hitstun, blockstun, knockback,
// launch (upward speed given to an airborne victim, 0 for grounded hits),
// meter (super meter gained by the attacker on a landed hit).

export const MOVE_JAB = 'jab';
export const MOVE_KICK = 'kick';
export const MOVE_UPPERCUT = 'uppercut';
export const MOVE_FIREBALL = 'fireball';
export const MOVE_AIR = 'air';

export const FIGHTERS = [
  {
    id: 'kaze',
    name: 'KAZE',
    title: 'Wind Ronin',
    blurb: 'Swift as a mountain gale. Light, fast strikes and a fireball that races across the shrine.',
    colors: {
      skin: '#f2c9a0', gi: '#3f7fc9', giDark: '#2b5a94', trim: '#f5ead9',
      belt: '#e8b13c', hair: '#20242e', headband: '#e8e8e8', accent: '#7fd4ff',
    },
    health: 100,
    walkSpeed: 300,
    dashSpeed: 780,
    dashTime: 0.16,
    jumpSpeed: 800,
    moves: {
      jab:       { startup: 0.07, active: 0.07, recovery: 0.11, range: 78,  damage: 4,  hitstun: 0.28, blockstun: 0.16, knockback: 90,  launch: 0,   meter: 9 },
      kick:      { startup: 0.13, active: 0.09, recovery: 0.20, range: 108, damage: 7,  hitstun: 0.38, blockstun: 0.22, knockback: 170, launch: 0,   meter: 11 },
      uppercut:  { startup: 0.12, active: 0.10, recovery: 0.30, range: 72,  damage: 11, hitstun: 0.55, blockstun: 0.30, knockback: 130, launch: 620, meter: 14 },
      fireball:  { startup: 0.16, active: 0.05, recovery: 0.26, range: 60,  damage: 8,  hitstun: 0.42, blockstun: 0.26, knockback: 120, launch: 0,   meter: 0 },
      air:       { startup: 0.05, active: 0.22, recovery: 0.10, range: 84,  damage: 6,  hitstun: 0.34, blockstun: 0.20, knockback: 140, launch: 0,   meter: 10 },
    },
  },
  {
    id: 'bara',
    name: 'BARA',
    title: 'Ember Brawler',
    blurb: 'Heavy as a temple bell. Slow, huge hits — one clean uppercut can end a round.',
    colors: {
      skin: '#c98d5f', gi: '#c94b2e', giDark: '#8f2f1c', trim: '#ffb347',
      belt: '#3a2a26', hair: '#1a1210', headband: '#ffb347', accent: '#ff7a45',
    },
    health: 115,
    walkSpeed: 225,
    dashSpeed: 640,
    dashTime: 0.18,
    jumpSpeed: 720,
    moves: {
      jab:       { startup: 0.10, active: 0.08, recovery: 0.16, range: 76,  damage: 6,  hitstun: 0.30, blockstun: 0.18, knockback: 110, launch: 0,   meter: 9 },
      kick:      { startup: 0.18, active: 0.10, recovery: 0.28, range: 112, damage: 10, hitstun: 0.42, blockstun: 0.24, knockback: 220, launch: 0,   meter: 11 },
      uppercut:  { startup: 0.16, active: 0.11, recovery: 0.38, range: 74,  damage: 15, hitstun: 0.60, blockstun: 0.32, knockback: 170, launch: 700, meter: 14 },
      fireball:  { startup: 0.20, active: 0.05, recovery: 0.32, range: 60,  damage: 11, hitstun: 0.46, blockstun: 0.28, knockback: 150, launch: 0,   meter: 0 },
      air:       { startup: 0.06, active: 0.24, recovery: 0.12, range: 86,  damage: 8,  hitstun: 0.36, blockstun: 0.22, knockback: 180, launch: 0,   meter: 10 },
    },
  },
];

/** The fighter definitions, in the order they appear on the versus screen. */
export function fighterDef(index) {
  return FIGHTERS[index % FIGHTERS.length];
}

/** The move table for one fighter definition. */
export function moveData(def, move) {
  return def.moves[move];
}
