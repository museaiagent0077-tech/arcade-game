// Prism Panic — keyboard and mouse input. One job: turn raw DOM events
// into a small, frame-stable snapshot the simulation reads each tick.
// The paddle follows the mouse when the pointer is over the canvas; the
// arrow keys (or A/D) move it the same way, so both controls feel identical.
export function createInput(canvas) {
  const keys = new Set();
  const freshPresses = new Set();
  let mouseX = null;
  let mouseClicked = false;
  let anyKeyPressed = false;

  const onKeyDown = (event) => {
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) {
      anyKeyPressed = true;
      freshPresses.add(event.code);
    }
    keys.add(event.code);
  };
  const onKeyUp = (event) => keys.delete(event.code);
  const onMouseMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
  };
  const onMouseDown = (event) => {
    onMouseMove(event);
    mouseClicked = true;
  };
  const onBlur = () => keys.clear();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    // -1, 0 or +1 from the keys held this frame.
    axis() {
      const left = keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0;
      const right = keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0;
      return right - left;
    },
    pointerX() {
      return mouseX;
    },
    // True once per click; callers consume it.
    takeClick() {
      const clicked = mouseClicked;
      mouseClicked = false;
      return clicked;
    },
    // True once per fresh key press; callers consume it.
    takeAnyKey() {
      const pressed = anyKeyPressed;
      anyKeyPressed = false;
      return pressed;
    },
    pressed(code) {
      return keys.has(code);
    },
    // True once per fresh (non-repeat) keydown of this code; consumed.
    takeCode(code) {
      if (!freshPresses.has(code)) return false;
      freshPresses.delete(code);
      return true;
    },
    // Space (or a click) cycles the prism colour; consumed by the caller.
    // A fresh keydown is used, not the held-key set: a quick tap's
    // keydown and keyup can both land between two frames, and the held
    // set would have forgotten the tap by the time the frame runs.
    takeCycleRequest() {
      if (this.takeCode('Space')) return true;
      return this.takeClick();
    },
  };
}
