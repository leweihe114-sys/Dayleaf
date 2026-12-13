'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { validRect } = require('./layout.cjs');

const themes = ['snow', 'mint', 'warm', 'forest', 'auto'];

function dataDirectory(appData, packaged, override) {
  // Keep the old profile, including Chromium storage for dayperch://panel.
  return !packaged && override ? path.resolve(override) : path.join(appData, 'DayPerch');
}

function loadPreferences(file) {
  let saved;
  try {
    saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('无法读取 Dayleaf 窗口设置。', error.message);
  }
  return {
    pinned: saved?.pinned === true,
    theme: themes.includes(saved?.theme) ? saved.theme : 'snow',
    panel: validRect(saved?.panel) ? saved.panel : null,
    launcher: validRect(saved?.launcher) ? saved.launcher : null,
    sent: saved?.sent && typeof saved.sent === 'object' && !Array.isArray(saved.sent) ? saved.sent : {},
  };
}

function savePreferences(file, preferences) {
  const temp = file + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(preferences), { mode: 0o600 });
  fs.renameSync(temp, file);
}

module.exports = { themes, dataDirectory, loadPreferences, savePreferences };
