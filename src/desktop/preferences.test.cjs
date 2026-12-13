'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { dataDirectory, loadPreferences, savePreferences, themes } = require('./preferences.cjs');

test('the Dayleaf rename keeps the DayPerch user and Chromium profile, except for dev overrides', () => {
  const appData = path.resolve('mock-app-data');
  const previous = path.join(appData, 'DayPerch');
  assert.equal(dataDirectory(appData, true, 'ignored'), previous);
  assert.equal(dataDirectory(appData, false), previous);
  assert.equal(dataDirectory(appData, false, 'isolated'), path.resolve('isolated'));
});

test('preferences default to unpinned snow, persist independently and ignore malformed fields', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dayleaf-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'desktop.json');
  const defaults = { pinned: false, theme: 'snow', panel: null, launcher: null, sent: {} };
  assert.deepEqual(loadPreferences(file), defaults);
  for (const theme of themes) {
    const settings = {
      pinned: true, theme,
      panel: { x: 13, y: 30, width: 397, height: 630 },
      launcher: { x: -410, y: 41, width: 64, height: 64 },
      sent: { receipt: 1718200000000 },
    };
    savePreferences(file, settings);
    assert.deepEqual(loadPreferences(file), settings);
  }
  savePreferences(file, {
    pinned: 'yes', theme: 'unexpected', launcher: { x: 'a', y: 10, width: 64, height: 64 },
    panel: { x: 100, y: 70, width: -1, height: 10 }, sent: [],
  });
  assert.deepEqual(loadPreferences(file), defaults);
  assert.deepEqual(fs.readdirSync(dir), ['desktop.json']);
});
