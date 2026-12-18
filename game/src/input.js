// Mouse and keyboard for Ember & Tide. Input only reports what happened, in
// stage coordinates; the main loop decides what a click means for the duel.

export function createInput(canvas, toStage) {
  const queue = [];
  let mouse = { x: -100, y: -100 };

  canvas.addEventListener('mousemove', (event) => {
    mouse = toStage(event.clientX, event.clientY);
  });
  canvas.addEventListener('mousedown', (event) => {
    const at = toStage(event.clientX, event.clientY);
    mouse = at;
    queue.push({ type: 'click', x: at.x, y: at.y });
  });
  canvas.addEventListener('touchstart', (event) => {
    const touch = event.changedTouches[0];
    if (!touch) return;
    const at = toStage(touch.clientX, touch.clientY);
    mouse = at;
    queue.push({ type: 'click', x: at.x, y: at.y });
    event.preventDefault();
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    queue.push({ type: 'key', key: event.key });
    if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
  });

  return {
    get mouse() { return mouse; },
    takeActions() {
      return queue.splice(0, queue.length);
    },
  };
}

/** True when the point lies inside the rect (rotation ignored: close enough). */
export function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}
