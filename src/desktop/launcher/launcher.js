'use strict';

const button = document.querySelector('button');
let drag;
let moved = false;

button.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || !event.isPrimary) return;
  moved = false;
  drag = { left: window.screenX, top: window.screenY, x: event.screenX, y: event.screenY };
  button.setPointerCapture(event.pointerId);
});

button.addEventListener('pointermove', (event) => {
  if (!drag || !button.hasPointerCapture(event.pointerId)) return;
  const dx = event.screenX - drag.x;
  const dy = event.screenY - drag.y;
  if (!moved && Math.hypot(dx, dy) < 4) return;
  moved = true;
  window.launcher.move({ x: drag.left + dx, y: drag.top + dy }).catch(console.error);
});
button.addEventListener('lostpointercapture', () => { drag = null; });

button.addEventListener('click', (event) => {
  if (event.detail && moved) return;
  window.launcher.togglePanel().catch(console.error);
});

function updateLabel() {
  const verb = button.getAttribute('aria-expanded') === 'true' ? '收起' : '展开';
  button.setAttribute('aria-label', '今天剩余 ' + button.textContent + ' 项，' + verb + ' Dayleaf 待办');
}

window.launcher.onCountChange((count) => {
  button.textContent = count === null ? '–' : String(count);
  button.dataset.digits = String(Math.min(6, button.textContent.length));
  updateLabel();
});

window.launcher.onPanelVisibility((open) => {
  button.setAttribute('aria-expanded', String(open));
  updateLabel();
});

window.launcher.onThemeChange((theme) => {
  document.documentElement.dataset.theme = theme || 'snow';
});
