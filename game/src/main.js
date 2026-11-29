// Emberfall Clash: the game loop, screens and state machine. Fixed-timestep
// simulation (60 steps a second) with the DOM-free world; the renderer draws
// whatever the world holds. Screens: title, how-to, fight, paused. Modes:
// 2P versus on one keyboard, or versus a simple CPU guardian.
//
// ?shot=title|fight|clash|ko&seed=N stages one deterministic scene instead
// of playing: the frame is drawn once and window.__shotReady is set so a
// screenshot script knows the frame is ready.
import { MATCH_END_DELAY, RECORD_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_BLOCK, EVENT_DASH, EVENT_FIREBALL, EVENT_HIT, EVENT_JUMP,
  EVENT_KO, EVENT_UPPERCUT, PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END,
  PHASE_ROUND_END, createWorld, emptyInput,
} from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import {
  HOWTO_BACK_BUTTON, MATCH_BUTTONS, PAUSE_BUTTON, SCREEN_FIGHT,
  SCREEN_HOWTO, SCREEN_PAUSED, SCREEN_TITLE, TITLE_BUTTONS, createRenderer,
} from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const sound = createSound();
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number.parseInt(params.get('seed') || '1', 10) || 1;

const world = createWorld(createRandom(shotName ? shotSeed : (Math.random() * 2147483647) | 0));
const aiRandom = createRandom((Math.random() * 2147483647) | 0);

let screen = SCREEN_TITLE;
let mode = 'versus';
let paused = false;
let prevPhase = world.state.phase;
let record = { wins: 0, losses: 0 };
try {
  const saved = JSON.parse(window.localStorage.getItem(RECORD_KEY) || 'null');
  if (saved && typeof saved.wins === 'number') record = saved;
} catch {
  // Private mode or no storage: the record just lives for this visit.
}

function saveRecord() {
  try {
    window.localStorage.setItem(RECORD_KEY, JSON.stringify(record));
  } catch {
    // Nothing to do: the record is a nicety, not the game.
  }
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

/** The CPU guardian: approach, strike in range, block sometimes, jump a little. */
function cpuInput() {
  const next = emptyInput();
  const me = world.state.fighters[1];
  const foe = world.state.fighters[0];
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'ko' || me.state === 'win') return next;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  // Block when the foe is mid-swing and close.
  if (foe.state === 'attack' && dist < 190 && aiRandom() < 0.35) {
    next.block = true;
    return next;
  }
  if (dist > 150) {
    next[toward] = true;
    if (aiRandom() < 0.01) next.dashPressed = true;
    if (aiRandom() < 0.006) next.jumpPressed = true;
    if (me.meter >= 25 && dist > 320 && aiRandom() < 0.05) next.specialPressed = true;
    return next;
  }
  const roll = aiRandom();
  if (roll < 0.5) next.jabPressed = true;
  else if (roll < 0.78) next.kickPressed = true;
  else if (roll < 0.88) next.uppercutPressed = true;
  else if (me.meter >= 25) next.specialPressed = true;
  else next.jabPressed = true;
  return next;
}

function playEvents(events) {
  if (events & EVENT_KO) sound.ko();
  else if (events & EVENT_HIT) sound.hit(false);
  if (events & EVENT_BLOCK) sound.block();
  if (events & EVENT_FIREBALL) sound.fireball();
  if (events & EVENT_JUMP) sound.jump();
  if (events & EVENT_DASH) sound.dash();
  if (events & EVENT_UPPERCUT) sound.uppercut();
}

function handlePhaseChanges() {
  const phase = world.state.phase;
  if (phase === prevPhase) return;
  if (phase === PHASE_FIGHT && prevPhase === PHASE_INTRO) {
    sound.round();
    announce(`Round ${world.state.round} — fight!`);
  }
  if (phase === PHASE_ROUND_END) {
    const w = world.state.winner;
    announce(w >= 0
      ? `${world.state.fighters[w].def.name} takes round ${world.state.round}.`
      : `Round ${world.state.round} drawn — replaying the round.`);
  }
  if (phase === PHASE_MATCH_END) {
    const winner = world.state.fighters[world.state.matchWinner];
    if (world.state.matchWinner === 0) record.wins += 1;
    else record.losses += 1;
    saveRecord();
    announce(`${winner.def.name} wins the match! Press Enter for a rematch.`);
  }
  prevPhase = phase;
}

function startMatch(nextMode) {
  mode = nextMode;
  world.startMatch(nextMode);
  prevPhase = world.state.phase;
  screen = SCREEN_FIGHT;
  paused = false;
  sound.unlock();
  sound.round();
  announce(`Round 1 — ${world.state.fighters[0].def.name} versus ${world.state.fighters[1].def.name}. Fight!`);
}

function inRect(mouse, rect) {
  return mouse.x >= rect.x && mouse.x <= rect.x + rect.w
    && mouse.y >= rect.y && mouse.y <= rect.y + rect.h;
}

/** Debug handle for headless play-testing: screen, mode, health, round, pause. */
const debug = {
  screen, mode, paused,
  round: 1, phase: PHASE_INTRO, timer: 60,
  health: [100, 100], meter: [0, 0], roundsWon: [0, 0],
  winner: -1, matchWinner: -1,
};
window.__game = debug;

function syncDebug() {
  debug.screen = screen;
  debug.mode = mode;
  debug.paused = paused;
  debug.round = world.state.round;
  debug.phase = world.state.phase;
  debug.timer = world.state.timer;
  debug.health = world.state.fighters.map((f) => Math.max(0, Math.round(f.health)));
  debug.meter = world.state.fighters.map((f) => Math.round(f.meter));
  debug.roundsWon = world.state.fighters.map((f) => f.roundsWon);
  debug.winner = world.state.winner;
  debug.matchWinner = world.state.matchWinner;
}

/** The same inputs with every edge-triggered press cleared: held keys only. */
function heldOnly(inputs) {
  const strip = (i) => ({
    ...i,
    jabPressed: false, kickPressed: false, uppercutPressed: false,
    specialPressed: false, dashPressed: false, jumpPressed: false,
  });
  return { p1: strip(inputs.p1), p2: strip(inputs.p2) };
}

function updateTitle(dt, mouse, pressed) {
  // The shrine idles behind the title: embers drift, fighters stand ready.
  world.step(dt, emptyInput(), emptyInput());
  if (world.state.phase !== PHASE_INTRO) world.reset();
  prevPhase = world.state.phase;
  if (mouse.clicked) {
    if (inRect(mouse, TITLE_BUTTONS.versus)) { sound.unlock(); sound.click(); startMatch('versus'); return; }
    if (inRect(mouse, TITLE_BUTTONS.cpu)) { sound.unlock(); sound.click(); startMatch('cpu'); return; }
    if (inRect(mouse, TITLE_BUTTONS.howto)) { sound.click(); screen = SCREEN_HOWTO; return; }
  }
  if (pressed.has('Enter')) { sound.unlock(); startMatch('versus'); return; }
  if (pressed.has('KeyC')) { sound.unlock(); startMatch('cpu'); return; }
  if (pressed.has('KeyH')) screen = SCREEN_HOWTO;
}

function updateHowTo(mouse, actions, pressed) {
  if (mouse.clicked && inRect(mouse, HOWTO_BACK_BUTTON)) { sound.click(); screen = SCREEN_TITLE; return; }
  if (pressed.has('Escape') || pressed.has('Enter') || (actions & ACTION_CONFIRM)) screen = SCREEN_TITLE;
}

function updateMatchEnd(mouse, pressed) {
  if (world.state.phaseTime <= MATCH_END_DELAY) return;
  if (mouse.clicked && inRect(mouse, MATCH_BUTTONS.rematch)) { sound.click(); startMatch(mode); return; }
  if (mouse.clicked && inRect(mouse, MATCH_BUTTONS.title)) { sound.click(); screen = SCREEN_TITLE; world.reset(); return; }
  if (pressed.has('Enter')) { startMatch(mode); return; }
  if (pressed.has('Escape')) { screen = SCREEN_TITLE; world.reset(); }
}

// ---- Screenshot staging: one deterministic frame, then signal readiness. ----
if (shotName) {
  const staged = stageShot(shotName, world, shotSeed);
  screen = staged.screen;
  const mouse = { x: -1, y: -1, clicked: false, down: false };
  renderer.draw(world.state, { screen, mouse, mode: 'versus', record });
  syncDebug();
  window.__shotReady = true;
  // Keep redrawing the same frozen frame so resizes stay correct.
  const redraw = () => {
    renderer.draw(world.state, { screen, mouse, mode: 'versus', record });
    window.requestAnimationFrame(redraw);
  };
  window.requestAnimationFrame(redraw);
} else {
  // ---- The live game loop. ----
  let last = performance.now();
  let acc = 0;
  const pressed = new Set();
  const onKey = (event) => {
    if (!event.repeat) pressed.add(event.code || event.key);
    if (event.code === 'KeyM') {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    sound.unlock();
  };
  window.addEventListener('keydown', onKey);
  canvas.addEventListener('mousedown', () => sound.unlock());

  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    const actions = input.uiActions();
    const inputs = input.poll();
    const mouse = input.mouseState();
    if (screen === SCREEN_TITLE) {
      updateTitle(elapsed, mouse, pressed);
    } else if (screen === SCREEN_HOWTO) {
      updateHowTo(mouse, actions, pressed);
    } else {
      // Fight (or paused): pause toggling happens once per frame.
      if ((actions & ACTION_PAUSE) && world.state.phase !== PHASE_MATCH_END) {
        paused = !paused;
        sound.click();
      }
      if (mouse.clicked && inRect(mouse, PAUSE_BUTTON) && world.state.phase !== PHASE_MATCH_END) {
        paused = !paused;
        sound.click();
      }
      if (!paused) {
        if (world.state.phase === PHASE_MATCH_END) {
          updateMatchEnd(mouse, pressed);
        } else {
          // Fixed-step simulation; only the first sub-step sees fresh presses.
          acc += elapsed;
          let steps = 0;
          while (acc >= STEP && steps < 5) {
            acc -= STEP;
            steps += 1;
            const stepInputs = steps === 1 ? inputs : heldOnly(inputs);
            const p2 = mode === 'cpu' ? cpuInput() : stepInputs.p2;
            const events = world.step(STEP, stepInputs.p1, p2);
            playEvents(events);
            handlePhaseChanges();
          }
          if (steps === 5) acc = 0;
        }
      }
      screen = paused ? SCREEN_PAUSED : SCREEN_FIGHT;
    }
    pressed.clear();
    renderer.draw(world.state, { screen, mouse, mode, record });
    syncDebug();
    window.requestAnimationFrame(frame);
  }
  world.reset();
  announce('Emberfall Clash. Choose 2P Versus, VS CPU, or How to Play.');
  window.requestAnimationFrame(frame);
}
