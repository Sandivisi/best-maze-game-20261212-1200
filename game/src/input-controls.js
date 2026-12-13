// Keyboard and mouse: arrows/WASD to walk, F/C/X for tools,
// click a corridor to walk there, click tool buttons to use them.
const KEY_DIRECTIONS = {
  ArrowUp: 'north', KeyW: 'north',
  ArrowRight: 'east', KeyD: 'east',
  ArrowDown: 'south', KeyS: 'south',
  ArrowLeft: 'west', KeyA: 'west',
};

export function attachInput(canvas, handlers) {
  window.addEventListener('keydown', (event) => {
    const direction = KEY_DIRECTIONS[event.code];
    if (direction) {
      event.preventDefault();
      handlers.move(direction);
      return;
    }
    if (event.code === 'KeyF' || event.code === 'Space') { event.preventDefault(); handlers.flare(); }
    else if (event.code === 'KeyC') handlers.chisel();
    else if (event.code === 'KeyX') handlers.chalk();
    else if (event.code === 'KeyR') handlers.restart();
    else if (event.code === 'KeyN' || event.code === 'Enter') handlers.next();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(canvas, event);
    if (handlers.click(point.x, point.y)) return;
    handlers.clickMaze(point.x, point.y);
  });
}

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}
