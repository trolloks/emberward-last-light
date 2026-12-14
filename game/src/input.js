import { screenToTile } from './renderer.js';

export function setupInput(canvas, handlers) {
  canvas.addEventListener('pointermove', (event) => handlers.onHover(screenToTile(canvas, event)));
  canvas.addEventListener('pointerleave', () => handlers.onHover(null));
  canvas.addEventListener('click', (event) => {
    const point = screenToTile(canvas, event);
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
