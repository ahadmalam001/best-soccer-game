// Keyboard and mouse input. The game reads this module's state each frame:
// a movement vector, held action buttons, and the latest mouse position and
// click on the pitch (in pitch coordinates, converted by main.js).

export const keys = new Set();
export const mouse = { x: 0, y: 0, inside: false, clicked: false, clickX: 0, clickY: 0 };
export let shootHeld = false;
export let passPressed = false;
export let sprintHeld = false;

const PREVENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ']);

export function attachInput(canvas, onKey) {
  window.addEventListener('keydown', (e) => {
    if (PREVENT.has(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.key.toLowerCase());
    if (e.key === ' ' || e.key.toLowerCase() === 'j') shootHeld = true;
    if (e.key.toLowerCase() === 'x' || e.key.toLowerCase() === 'k') passPressed = true;
    if (e.key === 'Shift') sprintHeld = true;
    if (onKey) onKey(e.key.toLowerCase());
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.toLowerCase());
    if (e.key === ' ' || e.key.toLowerCase() === 'j') shootHeld = false;
    if (e.key === 'Shift') sprintHeld = false;
  });
  window.addEventListener('blur', () => {
    keys.clear();
    shootHeld = false;
    sprintHeld = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.clickX = e.clientX - r.left;
    mouse.clickY = e.clientY - r.top;
    mouse.clicked = true;
  });
}

// Normalised movement vector from WASD or the arrow keys.
export function moveVector() {
  let x = 0;
  let y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.hypot(x, y);
    x *= inv;
    y *= inv;
  }
  return { x, y };
}

export function consumePass() {
  const p = passPressed;
  passPressed = false;
  return p;
}

export function consumeClick() {
  const c = mouse.clicked;
  mouse.clicked = false;
  return c ? { x: mouse.clickX, y: mouse.clickY } : null;
}
