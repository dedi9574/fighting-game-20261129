// The screenshot scenes behind ?shot=title|fight|clash|ko. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot driving BOTH fighters (walk into range,
// strike, throw a fireball when the meter allows), so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { emptyInput } from './world.js';
import { SCREEN_FIGHT, SCREEN_TITLE } from './render.js';

const TITLE_STEPS = 30;
const FIGHT_INTRO_STEPS = Math.ceil(1.6 / STEP);
const FIGHT_STEPS = 240;
const CLASH_STEPS = 120;
const KO_LIMIT_STEPS = 720;

/** The autopilot's brain for one fighter: chase, strike in range, fireball when rich. */
function autopilot(world, index, random, forceSpecial, backAway) {
  const input = emptyInput();
  const me = world.state.fighters[index];
  const foe = world.state.fighters[1 - index];
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'block' || me.state === 'ko') return input;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  if (backAway) {
    // Open the distance first, so a fireball thrown next is still in
    // flight at capture instead of hitting the foe at once.
    input[away] = true;
    return input;
  }
  if (forceSpecial && me.meter >= 25 && me.onGround) {
    input.specialPressed = true;
    return input;
  }
  if (dist > 140) {
    input[toward] = true;
    if (random() < 0.012) input.dashPressed = true;
    if (random() < 0.008) input.jumpPressed = true;
    if (me.meter >= 25 && dist > 320 && random() < 0.06) input.specialPressed = true;
    return input;
  }
  // In range: strike. The presses are edge-triggered, so mashing is safe —
  // a new swing only starts once the last one has recovered.
  const roll = random();
  if (roll < 0.55) input.jabPressed = true;
  else if (roll < 0.82) input.kickPressed = true;
  else if (roll < 0.92) input.uppercutPressed = true;
  else if (me.meter >= 25) input.specialPressed = true;
  else input.jabPressed = true;
  return input;
}

function stepFight(world, steps, random, specialAtEnd) {
  for (let i = 0; i < steps; i += 1) {
    // The forced special starts a little before the end: the fighters first
    // open the distance (so the fireball is still in flight at capture,
    // not already landed), then throw; the fireball's startup (~10-12
    // steps) must pass so the projectile is flying at capture.
    const backAway = specialAtEnd && i >= steps - 44 && i < steps - 24;
    const force = specialAtEnd && i >= steps - 24;
    const in1 = autopilot(world, 0, random, force, backAway);
    const in2 = autopilot(world, 1, random, force, backAway);
    world.step(STEP, in1, in2);
    if (world.state.phase !== 'fight') break;
  }
}

/**
 * Set `world` to the named scene (title, fight, clash or ko; any other name
 * is title) and return the screen to draw over it.
 */
export function stageShot(name, world, seed = 1) {
  const random = createRandom((seed | 0) * 7919 + 13);
  world.reset();
  if (name !== 'fight' && name !== 'clash' && name !== 'ko') {
    for (let i = 0; i < TITLE_STEPS; i += 1) world.step(STEP, emptyInput(), emptyInput());
    return { screen: SCREEN_TITLE };
  }
  if (name === 'clash') {
    // Both fighters battered, meters full, specials about to collide.
    world.state.fighters[0].health = 40;
    world.state.fighters[1].health = 44;
    world.state.fighters[0].meter = 100;
    world.state.fighters[1].meter = 100;
    for (let i = 0; i < FIGHT_INTRO_STEPS; i += 1) world.step(STEP, emptyInput(), emptyInput());
    stepFight(world, CLASH_STEPS, random, true);
    return { screen: SCREEN_FIGHT };
  }
  if (name === 'ko') {
    // BARA one clean hit from falling; KAZE finishes the round.
    world.state.fighters[1].health = 6;
    world.state.fighters[0].meter = 100;
    for (let i = 0; i < FIGHT_INTRO_STEPS; i += 1) world.step(STEP, emptyInput(), emptyInput());
    for (let i = 0; i < KO_LIMIT_STEPS; i += 1) {
      const in1 = autopilot(world, 0, random, false);
      const in2 = autopilot(world, 1, random, false);
      world.step(STEP, in1, in2);
      if (world.state.phase !== 'fight') break;
    }
    return { screen: SCREEN_FIGHT };
  }
  // fight: a mid-fight frame, both fighters hurt, a fireball in flight.
  world.state.fighters[0].meter = 60;
  world.state.fighters[1].meter = 60;
  for (let i = 0; i < FIGHT_INTRO_STEPS; i += 1) world.step(STEP, emptyInput(), emptyInput());
  stepFight(world, FIGHT_STEPS, random, true);
  return { screen: SCREEN_FIGHT };
}
