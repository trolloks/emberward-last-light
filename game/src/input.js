import { BOARD_X, BOARD_Y, COLS, ROWS, TILE, tileAt } from './data.js';

export function canvasToTile(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const logicalX = (event.clientX - rect.left) * 760 / rect.width;
  const logicalY = (event.clientY - rect.top) * 600 / rect.height;
  const x = Math.floor((logicalX - BOARD_X) / TILE);
  const y = Math.floor((logicalY - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y, terrain: tileAt(x, y) };
}

export function setupInput(canvas, handlers) {
  canvas.addEventListener('pointermove', (event) => handlers.onHover(canvasToTile(canvas, event)));
  canvas.addEventListener('pointerleave', () => handlers.onHover(null));
  canvas.addEventListener('click', (event) => {
    const point = canvasToTile(canvas, event);
    if (point) handlers.onTile(point);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if ([' ', 'm', 'a', 'q', 'e', 'escape', 'enter', '1', '2', '3'].includes(key)) {
      event.preventDefault();
      handlers.onKey(key);
    }
  });
}
