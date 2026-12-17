'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { profile, nearBall } = require('../src/glass/profile.cjs');

function setup(t) {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'glass-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return path.join(dir, 'tasks.json');
}
const task = { id: 'a', name: '交稿', k: 0, start: '2026-12-17', end: '2026-12-17', done: [] };

test('Glass shares a durable revision across windows and rejects stale or invalid writes', (t) => {
  const file = setup(t);
  const model = profile(file);
  assert.deepEqual(model.read().data.tasks, []);
  model.commit(0, { tasks: [task] });
  assert.throws(() => model.commit(0, { tasks: [] }), /清单已更新/);
  assert.throws(() => model.commit(1, { tasks: [task, task] }), /无效任务/);
  assert.throws(() => model.commit(1, { tasks: [{ ...task, end: '2026-02-30' }] }), /无效日期/);
  assert.throws(() => model.commit(1, { tasks: [{ ...task, k: 3 }] }), /无效周期/);
  assert.deepEqual(profile(file).read(), { revision: 1, data: { tasks: [task] } });
});
test('Glass wakes postponed tasks after restart and leaves manual pauses alone', (t) => {
  const file = setup(t);
  profile(file).commit(0, {
    tasks: [
      { ...task, until: '2026-12-18T09:00' },
      { ...task, id: 'b', until: 'manual' },
    ],
  });
  const model = profile(file);
  assert.ok(model.tick(Date.parse('2026-12-18T10:00'), {}, () => true).changed);
  const [a, b] = profile(file).read().data.tasks;
  assert.equal(a.until, undefined);
  assert.equal(a.start, '2026-12-18');
  assert.equal(a.end, a.start);
  assert.equal(b.until, 'manual');
});
test('Glass only reminds for an active deadline once', (t) => {
  const file = setup(t),
    due = { ...task, k: 1, time: '10:30', rem: 30 };
  profile(file).commit(0, {
    tasks: [
      due,
      { ...due, id: 'b', done: [task.start] },
      { ...due, id: 'c', until: 'manual' },
      { ...due, id: 'd', rem: 0 },
    ],
  });
  const events = [],
    sent = {};
  for (let i = 0; i < 2; i++)
    profile(file).tick(Date.parse('2026-12-17T10:10'), sent, (x) => events.push(x.id));
  assert.deepEqual(events, ['a']);
});
test('Glass preview stays on a secondary display at every edge', () => {
  const area = { x: -1440, y: 0, width: 1440, height: 900 };
  for (const x of [-1440, -64])
    for (const y of [0, 440, 836]) {
      const r = nearBall(area, { x, y, width: 64, height: 64 });
      assert.ok(r.x >= area.x && r.y >= 0 && r.x + r.width <= 0 && r.y + r.height <= 900);
    }
});
