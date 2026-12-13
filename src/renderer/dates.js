"use strict";

const weekdayNames = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
const minDay = "0001-01-01";
const maxDay = "9999-12-31";

function padded(number) {
  return String(number).padStart(2, "0");
}

function localDay(now = new Date()) {
  return `${String(now.getFullYear()).padStart(4, "0")}-${padded(now.getMonth() + 1)}-${padded(now.getDate())}`;
}

function utcDate(day) {
  return new Date(`${day}T00:00:00Z`);
}

function formatDay(date) {
  const year = date.getUTCFullYear();
  if (!Number.isFinite(year) || year < 1 || year > 9999) return null;
  return date.toISOString().slice(0, 10);
}

function validDay(day) {
  return typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && formatDay(utcDate(day)) === day;
}

function dayOffset(day, amount) {
  const date = utcDate(day);
  date.setUTCDate(date.getUTCDate() + amount);
  return formatDay(date);
}

function monthOffset(day, amount) {
  const date = utcDate(day);
  const dayOfMonth = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + amount);
  const first = formatDay(date);
  if (!first) return null;
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  return `${first.slice(0, 7)}-${padded(Math.min(dayOfMonth, date.getUTCDate()))}`;
}

function shortDay(day, relativeTo) {
  const date = utcDate(day);
  const prefix = day.slice(0, 4) === relativeTo.slice(0, 4) ? "" : `${date.getUTCFullYear()}年`;
  return `${prefix}${date.getUTCMonth() + 1}月${date.getUTCDate()}日`;
}

function inclusiveDays(start, end) {
  return (utcDate(end) - utcDate(start)) / 86400000 + 1;
}

function weekday(day) {
  return weekdayNames[utcDate(day).getUTCDay()].replace("星期", "周");
}

// A date-only schedule includes the entire last civil day. Explicit deadlines
// use elapsed local time, including across a daylight-saving transition.
function timeLabel(item, now = new Date()) {
  const today = localDay(now);
  const end = dayOffset(item.dayFrom, item.duration - 1);
  const date = item.dueAt?.slice(0, 10);
  const show = item.showRemaining !== false;
  if (!date) {
    if (!show || item.duration < 2 || !end) return null;
    const days = inclusiveDays(today, end);
    if (days <= 0) return { text: "已过期", level: "late" };
    if (days === 1) return { text: "最后 1 天", level: "soon" };
    return { text: `剩 ${Math.min(days, item.duration)} 天` };
  }

  const offset = inclusiveDays(today, date) - 1;
  const prefix = offset === 0 ? "今天" : offset === 1 ? "明天"
    : `${date.slice(0, 4) === today.slice(0, 4) ? "" : date.slice(0, 4) + "/"}${Number(date.slice(5, 7))}/${Number(date.slice(8))} ${weekday(date)}`;
  const text = `${prefix} ${item.dueAt.slice(11)}`;
  const ms = new Date(item.dueAt).getTime() - now.getTime();
  const level = ms < -59999 ? "late" : ms <= 86400000 ? "soon" : "";
  if (!show) return { text, level };
  let remaining;
  if (ms < -59999) remaining = "已逾期";
  else if (ms <= 0) remaining = "时间到";
  else if (ms <= 3600000) remaining = `剩 ${Math.ceil(ms / 60000)} 分钟`;
  else if (ms <= 86400000) {
    const minutes = Math.ceil(ms / 60000);
    const extra = minutes % 60;
    remaining = `剩 ${Math.floor(minutes / 60)} 小时${extra ? " " + extra + " 分" : ""}`;
  } else {
    const hours = Math.floor(ms / 3600000);
    const extra = hours % 24;
    remaining = `剩 ${Math.floor(hours / 24)} 天${extra ? " " + extra + " 小时" : ""}`;
  }
  return { text, remaining, level };
}

if (typeof module !== "undefined") module.exports = { timeLabel, dayOffset, monthOffset, inclusiveDays, validDay };
