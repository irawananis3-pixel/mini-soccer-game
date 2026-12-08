// Kampung Kickoff — keyboard + mouse input.
// Movement: WASD or arrow keys. X = pass, Space = shoot, Shift = sprint.
// Mouse: click buttons on menus; clicking the pitch shoots toward the click.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0, down: false };

  function toLocal(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const p = toLocal(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLocal(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
    mouse.clickX = p.x;
    mouse.clickY = p.y;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    // Movement vector from keys, normalised.
    moveVector() {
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
    },
    sprint() {
      return keys.has('shift');
    },
    // One-shot actions: true once per key press.
    consumePass() {
      if (keys.has('x')) {
        keys.delete('x');
        return true;
      }
      return false;
    },
    consumeShoot() {
      if (keys.has(' ')) {
        keys.delete(' ');
        return true;
      }
      return false;
    },
    consumeConfirm() {
      if (keys.has('enter')) {
        keys.delete('enter');
        return true;
      }
      if (mouse.clicked) {
        mouse.clicked = false;
        return true;
      }
      return false;
    },
    consumeClick() {
      if (mouse.clicked) {
        const p = { x: mouse.clickX, y: mouse.clickY };
        mouse.clicked = false;
        return p;
      }
      return null;
    },
    mouse,
    keys,
  };
}
