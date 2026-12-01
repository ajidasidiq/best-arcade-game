// Keyboard and pointer input. Held keys give a steering vector; the pointer
// steers the moth toward itself while held down; one-shot presses (start,
// restart, pause, mute) are queued as bit flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const KEY_VECTORS = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
};
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  /** Pointer position in CSS pixels, or null when the pointer is not steering. */
  let pointer = null;
  let pointerDown = false;

  window.addEventListener('keydown', (event) => {
    if (Object.hasOwn(KEY_VECTORS, event.code)) {
      held.add(event.code);
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    held.clear();
    pointerDown = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    pointerDown = true;
    pointer = { x: event.clientX, y: event.clientY };
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointermove', (event) => {
    pointer = { x: event.clientX, y: event.clientY };
  });
  window.addEventListener('pointerup', () => {
    pointerDown = false;
  });

  return {
    /**
     * The steering vector for this frame: keys first, else the pointer while it
     * is held. `moth` is the moth's current position in canvas pixels, so the
     * pointer direction is relative to it. Returns {x, y} with length 0 or 1.
     */
    steer(moth) {
      let x = 0;
      let y = 0;
      for (const code of held) {
        const vector = KEY_VECTORS[code];
        x += vector[0];
        y += vector[1];
      }
      if (x !== 0 || y !== 0) {
        const length = Math.hypot(x, y);
        return { x: x / length, y: y / length };
      }
      if (pointerDown && pointer && moth) {
        const dx = pointer.x - moth.x;
        const dy = pointer.y - moth.y;
        const length = Math.hypot(dx, dy);
        if (length > 6) return { x: dx / length, y: dy / length };
      }
      return { x: 0, y: 0 };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
