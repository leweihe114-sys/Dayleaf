'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { checkReminders, localDay } = require('./reminders.cjs');

const event = {
  id: 'exam', title: '期末考试', dueAt: '2026-06-18T00:10', remindBefore: 15,
  completedOn: null, pausedOn: null,
};
const due = new Date(2026, 5, 18, 0, 10).getTime();
const minute = 60_000;
const skip = () => assert.fail('Unexpected notification');

test('local date and advance reminders span midnight even before the scheduled day', () => {
  const sent = {};
  const now = due - 15 * minute;
  assert.equal(localDay(new Date(now)), '2026-06-17');
  assert.equal(localDay(new Date(due)), '2026-06-18');
  assert.equal(checkReminders([event], now - 1, sent, skip), false);
  assert.equal(checkReminders([event], now, sent, task => task.id === event.id), true);
  const restarted = JSON.parse(JSON.stringify(sent));
  assert.equal(checkReminders([{ ...event, title: '已改名' }], now + minute, restarted, skip), false);
  assert.equal(checkReminders([event], due + minute, restarted, skip), true);
  assert.deepEqual(restarted, {});
});

test('resume catches up in advance only before due, on-time only in that minute', () => {
  for (const remindBefore of [15, 30, 60]) {
    const tasks = [{ ...event, remindBefore }];
    assert.equal(checkReminders(tasks, due - remindBefore * minute - 1, {}, skip), false);
    assert.equal(checkReminders(tasks, due - 1, {}, () => true), true);
    assert.equal(checkReminders(tasks, due, {}, skip), false);
    assert.equal(checkReminders(tasks, due + 5 * minute, {}, skip), false);
  }
  const onTime = [{ ...event, remindBefore: 0 }];
  assert.equal(checkReminders(onTime, due - 1, {}, skip), false);
  assert.equal(checkReminders(onTime, due, {}, () => true), true);
  assert.equal(checkReminders(onTime, due + minute - 1, {}, () => true), true);
  assert.equal(checkReminders(onTime, due + minute, {}, skip), false);
});

test('disabled, paused, completed and invalid tasks never notify', () => {
  const tasks = [
    { remindBefore: null }, { remindBefore: undefined }, { remindBefore: 10 }, { remindBefore: '15' },
    { pausedOn: '2026-06-17' }, { completedOn: '2026-06-17' },
    { dueAt: null }, { dueAt: '2026-06-18T00:10Z' }, { dueAt: '2026-06-17T24:10' },
  ].map(fields => ({ ...event, ...fields }));
  assert.equal(checkReminders(tasks, due - minute, {}, skip), false);
});

test('shared due times, schedule changes and failed deliveries remain independent', () => {
  const sent = {};
  const now = due - minute;
  const delivered = [];
  const notify = task => { delivered.push(task.id); return true; };
  assert.equal(checkReminders([event], now, sent, () => false), false);
  assert.deepEqual(sent, {});
  assert.equal(checkReminders([event, { ...event, id: 'course' }], now, sent, notify), true);
  assert.equal(checkReminders([event, { ...event, dueAt: '2026-06-18T00:11' }], now, sent, notify), true);
  assert.deepEqual(delivered, ['exam', 'course', 'exam']);
});
