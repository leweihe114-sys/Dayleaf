const assert = require("node:assert/strict");
const { test } = require("node:test");
const { timeLabel, inclusiveDays, validDay, dayOffset, monthOffset } = require("../../src/renderer/dates.js");

const notice = { dayFrom: "2026-12-13", duration: 4, dueAt: "2026-12-16T15:00" };
const label = (now, entry = notice) => timeLabel(entry, new Date(now));

test("calendar jumps respect month ends and the full supported date range", () => {
  assert.equal(monthOffset("2028-01-31", 1), "2028-02-29");
  assert.equal(dayOffset("0001-01-01", -1), null);
  assert.equal(dayOffset("9999-12-31", 1), null);
  assert.equal(validDay("2026-02-29"), false);
  assert.equal(inclusiveDays("2026-12-13", "2026-12-16"), 4);
  assert.equal(inclusiveDays("2026-12-31", "2027-01-01"), 2);
});

test("school notice uses local wall time and preserves exact date with countdown switched off", () => {
  const now = "2026-12-13T10:00:00";
  assert.equal(label(now).text, "12/16 周三 15:00");
  assert.equal(label(now).remaining, "剩 3 天 5 小时");
  const off = label(now, { ...notice, showRemaining: false });
  assert.equal(off.remaining, undefined);
  assert.equal(off.text, "12/16 周三 15:00");
  assert.equal(label("2026-12-15T14:59").level, "");
  assert.equal(label("2026-12-15T15:00").level, "soon");
  assert.equal(label("2026-12-16T12:15").remaining, "剩 2 小时 45 分");
  assert.equal(label("2026-12-16T14:59:50").remaining, "剩 1 分钟");
  assert.equal(label("2026-12-16T15:00:00").remaining, "时间到");
  assert.equal(label("2026-12-16T15:01:00").level, "late");
});

test("untimed multi-day schedules highlight the whole last day and respect the per-task switch", () => {
  const task = { dayFrom: "2026-12-13", duration: 2 };
  assert.equal(label("2026-12-13T10:00", task).text, "剩 2 天");
  assert.equal(label("2026-12-14T23:59", task).level, "soon");
  assert.equal(label("2026-12-15T00:00", task).level, "late");
  assert.equal(label("2026-12-14T09:00", { ...task, showRemaining: false }), null);
  assert.equal(label("2026-12-13T16:00", { ...task, duration: 1 }), null);
});
