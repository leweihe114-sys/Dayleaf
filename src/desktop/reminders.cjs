'use strict';

const MINUTE = 60_000;

function localDay(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, i) => String(part).padStart(i ? 2 : 4, '0')).join('-');
}

// Only retain delivery receipts through the scheduled minute. The task ID and
// local schedule survive restarts, while title edits do not trigger a second alert.
function checkReminders(tasks, now, sent, notify) {
  let changed = false;
  for (const [key, until] of Object.entries(sent)) {
    if (!Number.isFinite(until) || until <= now) {
      delete sent[key];
      changed = true;
    }
  }
  for (const task of tasks) {
    const { id, dueAt, remindBefore } = task;
    if (task.pausedOn || task.completedOn || ![0, 15, 30, 60].includes(remindBefore)) continue;
    if (typeof dueAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(dueAt)) continue;

    // A datetime with no zone is local, including tomorrow's early events.
    const date = new Date(dueAt);
    const due = date.getTime();
    if (!Number.isFinite(due) || localDay(date) !== dueAt.slice(0, 10)
      || date.getHours() !== Number(dueAt.slice(11, 13))) continue;
    // Catch up on resume only while an advance reminder is still useful.
    // An on-time reminder has the full clock minute to fire.
    if (now < due - remindBefore * MINUTE || now >= due + (remindBefore ? 0 : MINUTE)) continue;
    const key = JSON.stringify([id, dueAt, remindBefore]);
    if (Object.hasOwn(sent, key)) continue;
    if (notify(task)) {
      sent[key] = due + MINUTE;
      changed = true;
    }
  }
  return changed;
}

module.exports = { checkReminders, localDay };
