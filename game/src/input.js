// Gobble's Great Escape — keyboard, mouse and touch input.
// One job: turn presses and pointer moves into what the game loop reads.
// Held keys steer and change speed; one-shot presses (flap, start, pause) are queued
// as flags and taken once by the loop, so a press between frames is never lost.

export const ACTION_FLAP = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const FLAP = new Set(['ArrowUp', 'KeyW', 'Space']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let down = false;
  let actions = 0;
  let pointerY = null; // view-space y the pointer last hovered at, or null
  let pointerActive = false;

  function pressFlap(event) {
    if (!event.repeat) actions |= ACTION_FLAP;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (DOWN.has(event.code)) down = true;
    else if (FLAP.has(event.code)) pressFlap(event);
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    down = false;
    pointerActive = false;
  });

  // Mouse / touch: a click flaps (and confirms on menus); while the pointer is held
  // down the turkey glides toward the pointer's height, so the game plays with a mouse alone.
  target.addEventListener('pointerdown', (event) => {
    pointerActive = true;
    pointerY = event.clientY;
    actions |= ACTION_FLAP | ACTION_CONFIRM;
    event.preventDefault();
  });
  target.addEventListener('pointermove', (event) => {
    if (pointerActive) pointerY = event.clientY;
  });
  const releasePointer = () => {
    pointerActive = false;
    pointerY = null;
  };
  target.addEventListener('pointerup', releasePointer);
  target.addEventListener('pointercancel', releasePointer);
  target.addEventListener('pointerleave', releasePointer);

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    steer() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    ducking() {
      return down;
    },
    /** Pointer height in client pixels while held, else null. */
    pointerHeight() {
      return pointerActive ? pointerY : null;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
