'use strict';
const fs = require('node:fs');
const { checkReminders, localDay } = require('../desktop/reminders.cjs');
const { fitBounds } = require('../desktop/layout.cjs');
function empty() {
  return { tasks: [], dark: true, rest: true, lunar: true };
}
function validate(s) {
  if (!s || !Array.isArray(s.tasks)) throw Error('无效清单');
  const seen = new Set();
  for (const t of s.tasks) {
    if (
      !t ||
      typeof t.id !== 'string' ||
      !/^[a-z0-9-]{1,64}$/i.test(t.id) ||
      seen.has(t.id) ||
      typeof t.name !== 'string' ||
      !t.name.trim() ||
      t.name.length > 80 ||
      ![0, 1, 2, 3].includes(t.k) ||
      !Array.isArray(t.done)
    )
      throw Error('无效任务');
    seen.add(t.id);
    for (const d of [t.start, t.end, ...t.done])
      if (
        typeof d !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
        localDay(new Date(d + 'T12:00')) !== d
      )
        throw Error('无效日期');
    if (t.k !== 3 && t.start > t.end) throw Error('无效日期范围');
    if (t.k === 1 && (!/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time) || ![0, 15, 30, 60].includes(t.rem)))
      throw Error('无效截止时间');
    if (
      t.k >= 2 &&
      (![0, 1, 2, 3].includes(t.rule) ||
        !Number.isInteger(t.every) ||
        t.every < 1 ||
        t.every > 12 ||
        !Array.isArray(t.days) ||
        t.days.some((x) => !Number.isInteger(x) || x < 0 || x > 6) ||
        !Number.isInteger(t.num) ||
        t.num < 0 ||
        t.num > 31)
    )
      throw Error('无效周期');
    if (t.until && t.until !== 'manual' && !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t.until))
      throw Error('无效暂缓时间');
  }
  if (s.look && (!Number.isInteger(s.look.i) || s.look.i < 0 || s.look.i > 5)) throw Error('无效配色');
}
function profile(file) {
  let current = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, 'utf8'))
    : { revision: 0, data: empty() };
  validate(current.data);
  function commit(revision, data) {
    if (revision !== current.revision) throw Error('清单已更新，请重试');
    validate(data);
    const next = { revision: revision + 1, data };
    fs.writeFileSync(file + '.tmp', JSON.stringify(next), { mode: 0o600 });
    fs.renameSync(file + '.tmp', file);
    current = next;
    return current;
  }
  function tick(now, sent, notify) {
    const data = structuredClone(current.data);
    const today = localDay(new Date(now));
    let changed = false;
    for (const t of data.tasks)
      if (t.until && Date.parse(t.until) <= now) {
        if (t.k === 0 && t.start < today) t.start = t.end = today;
        delete t.until;
        changed = true;
      }
    if (changed) commit(current.revision, data);
    const upcoming = data.tasks
      .filter((t) => t.k === 1 && t.rem && !t.until && !t.done.length)
      .map((t) => ({ id: t.id, title: t.name, dueAt: t.end + 'T' + t.time, remindBefore: t.rem }));
    return { changed, receipts: checkReminders(upcoming, now, sent, notify) };
  }
  return { commit, tick, read: () => current };
}
function nearBall(area, ball) {
  const width = Math.min(350, area.width),
    height = Math.min(514, area.height),
    gap = 5;
  let x = ball.x + ball.width - width,
    y = ball.y + ball.height + gap;
  if (y + height > area.y + area.height) {
    if (ball.y - height - gap >= area.y) y = ball.y - height - gap;
    else {
      x = ball.x - area.x > area.width / 2 ? ball.x - width - gap : ball.x + ball.width + gap;
      y = ball.y - height / 2;
    }
  }
  return fitBounds(area, { x: Math.round(x), y: Math.round(y), width, height }, { width, height });
}
module.exports = { profile, nearBall };
