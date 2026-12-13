'use strict';

const clamp = (value, lower, upper) => Math.max(lower, Math.min(value, upper));

function validRect(rect) {
  return rect && [rect.x, rect.y, rect.width, rect.height].every(Number.isSafeInteger)
    && Math.abs(rect.x) < 1e6 && Math.abs(rect.y) < 1e6
    && rect.width > 0 && rect.width < 1e6 && rect.height > 0 && rect.height < 1e6;
}

function getWindowBounds(area) {
  const { x, y, width, height } = area;
  const margin = Math.min(18, Math.floor(Math.min(width, height) / 8));
  const gap = Math.min(10, Math.floor(height / 12));
  const size = Math.max(1, Math.min(64, width - 2 * margin, Math.floor((height - 2 * margin) / 3)));
  const right = x + width - margin;
  const panelWidth = Math.min(414, width - 2 * margin);
  const panelHeight = Math.max(1, Math.min(600, height - 2 * margin - size - gap));

  return {
    launcher: { x: right - size, y: y + margin, width: size, height: size },
    panel: { x: right - panelWidth, y: y + margin + size + gap, width: panelWidth, height: panelHeight },
    minimum: { width: Math.min(350, panelWidth), height: Math.min(440, panelHeight) },
  };
}

// Saved coordinates are in Electron display-independent pixels and may be negative.
function fitBounds(area, rect, minimum) {
  const width = clamp(rect.width, minimum.width, area.width);
  const height = clamp(rect.height, minimum.height, area.height);
  return {
    x: clamp(rect.x, area.x, area.x + area.width - width),
    y: clamp(rect.y, area.y, area.y + area.height - height),
    width, height,
  };
}

function restoreWindow(screen, kind, saved) {
  const primary = screen.getPrimaryDisplay();
  const display = saved ? screen.getDisplayMatching(saved) : primary;
  const area = display.workArea;
  const defaults = getWindowBounds(area);
  const minimum = kind === 'panel' ? defaults.minimum : defaults.launcher;
  if (!saved) return { bounds: defaults[kind], minimum };
  const rect = kind === 'panel' ? saved : { ...defaults.launcher, x: saved.x, y: saved.y };
  return { bounds: fitBounds(area, rect, minimum), minimum };
}

module.exports = { getWindowBounds, validRect, fitBounds, restoreWindow };
