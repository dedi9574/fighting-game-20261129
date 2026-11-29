// Keyboard and mouse input. Two players share one keyboard; the mouse
// drives the title-screen buttons and the pause button. Keys are read as
// held state, and the caller polls `pressed()` once per simulation step so
// an attack fires exactly once per key press, never once per frame.
import { emptyInput } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_BACK = 4;

/** Player 1: A/D move, W jump, S block, F jab, G kick, T uppercut, H special, Left Shift dash. */
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', uppercut: 'KeyT', special: 'KeyH', dash: 'ShiftLeft',
};
/** Player 2: arrows move / jump / block, J jab, K kick, U uppercut, L special, Right Shift dash. */
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'KeyJ', kick: 'KeyK', uppercut: 'KeyU', special: 'KeyL', dash: 'ShiftRight',
};

const UI_KEYS = {
  confirm: ['Enter', 'Space'],
  pause: ['Escape', 'KeyP'],
  back: ['Escape'],
};

export function createInput(target) {
  const held = new Set();
  const pressedQueue = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };
  let paused = false;

  function codeOf(event) {
    return event.code || event.key;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const code = codeOf(event);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) event.preventDefault();
    held.add(code);
    pressedQueue.add(code);
  }

  function onKeyUp(event) {
    held.delete(codeOf(event));
  }

  function onBlur() {
    held.clear();
  }

  function toLogical(event) {
    const rect = target.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  function onMouseMove(event) {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
  }

  function onMouseDown(event) {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('blur', onBlur);
  target.addEventListener('mousemove', onMouseMove);
  target.addEventListener('mousedown', onMouseDown);
  target.addEventListener('mouseup', onMouseUp);
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
  }

  function build(keys) {
    const input = emptyInput();
    input.left = held.has(keys.left);
    input.right = held.has(keys.right);
    input.jump = held.has(keys.jump);
    input.block = held.has(keys.block);
    input.jabPressed = pressedQueue.has(keys.jab);
    input.kickPressed = pressedQueue.has(keys.kick);
    input.uppercutPressed = pressedQueue.has(keys.uppercut);
    input.specialPressed = pressedQueue.has(keys.special);
    input.dashPressed = pressedQueue.has(keys.dash);
    input.jumpPressed = pressedQueue.has(keys.jump);
    return input;
  }

  return {
    /** The two fighters' inputs for this step; clears the pressed queue. */
    poll() {
      const p1 = build(P1_KEYS);
      const p2 = build(P2_KEYS);
      pressedQueue.clear();
      return { p1, p2 };
    },
    /** UI actions pressed since the last poll: confirm / pause / back. */
    uiActions() {
      let actions = 0;
      for (const code of UI_KEYS.confirm) if (pressedQueue.has(code)) actions |= ACTION_CONFIRM;
      for (const code of UI_KEYS.pause) if (pressedQueue.has(code)) actions |= ACTION_PAUSE;
      return actions;
    },
    /** Mouse position in logical 1280x720 coordinates, and whether it was clicked since the last poll. */
    mouseState() {
      const state = { x: mouse.x, y: mouse.y, clicked: mouse.clicked, down: mouse.down };
      mouse.clicked = false;
      return state;
    },
    /** True while the pause key was pressed this step (also toggled by the pause button). */
    get paused() {
      return paused;
    },
    set paused(value) {
      paused = value;
    },
    detach() {
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
      target.removeEventListener('blur', onBlur);
      target.removeEventListener('mousemove', onMouseMove);
      target.removeEventListener('mousedown', onMouseDown);
      target.removeEventListener('mouseup', onMouseUp);
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
      }
    },
  };
}
