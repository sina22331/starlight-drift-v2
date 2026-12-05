// input.js — keyboard and mouse. WASD / arrows fly the skiff, E scans,
// F docks at the station, M toggles the music, and clicking a world on
// the chart — or on the map itself — sets a navigation beacon to it.
export function makeInput(canvas, actions) {
  const keys = new Set();
  let mouseDown = false;

  function isTyping(event) {
    const tag = event.target && event.target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA';
  }

  window.addEventListener('keydown', (event) => {
    if (isTyping(event)) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    actions.onKeyDown(event.code);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousedown', (event) => {
    mouseDown = true;
    actions.onCanvasClick(event);
  });
  window.addEventListener('mouseup', () => {
    mouseDown = false;
  });

  return {
    keys,
    get mouseDown() {
      return mouseDown;
    },
  };
}
