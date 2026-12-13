"use strict";

let calendarMode;
let selectedDay;

function renderCalendar({ focus = false } = {}) {
  const month = state.calendarDay.slice(0, 7);
  const first = `${month}-01`;
  const firstDate = utcDate(first);
  const next = monthOffset(first, 1);
  const final = next ? dayOffset(next, -1) : maxDay;
  const count = utcDate(final).getUTCDate();
  controls.calendarMonth.textContent = `${firstDate.getUTCFullYear()}年${firstDate.getUTCMonth() + 1}月`;
  controls.previousMonth.disabled = !monthOffset(first, -1) ||
    (calendarMode === "due" && month <= draft.dayFrom.slice(0, 7));
  controls.nextMonth.disabled = !next;
  const days = [];
  for (let i = 0; i < (firstDate.getUTCDay() + 6) % 7; i += 1) {
    const space = make("span");
    space.setAttribute("aria-hidden", "true");
    days.push(space);
  }
  let current;
  for (let number = 1; number <= count; number += 1) {
    const day = `${month}-${padded(number)}`;
    const button = make("button", "calendar-day", String(number));
    button.type = "button";
    button.tabIndex = day === state.calendarDay ? 0 : -1;
    button.dataset.date = day;
    const label = `${shortDay(day, "")} ${weekdayNames[utcDate(day).getUTCDay()]}`;
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-pressed", String(day === selectedDay));
    if (day === state.today) button.setAttribute("aria-current", "date");
    if (calendarMode === "due" && day < draft.dayFrom) button.disabled = true;
    button.addEventListener("click", () => pickDate(day));
    if (day === state.calendarDay) current = button;
    days.push(button);
  }
  controls.calendarGrid.replaceChildren(...days);
  if (focus) current?.focus();
}

function moveCalendar(day, focus = false) {
  if (!day) return;
  if (calendarMode === "due") {
    if (day < draft.dayFrom) day = draft.dayFrom;
    selectedDay = day;
    showDueDate();
  }
  state.calendarDay = day;
  controls.jumpDate.value = day;
  renderCalendar({ focus });
}

function openCalendar(mode = "jump") {
  calendarMode = mode;
  const due = mode === "due";
  byId("calendar-title").textContent = { jump: "选择日期", start: "开始日期", due: "截止时间" }[mode];
  byId("date-jump").hidden = due;
  byId("deadline-form").hidden = !due;
  controls.datePicker.classList.toggle("with-time", due);
  selectedDay = mode === "jump" ? state.day : mode === "start" ? scheduleStart : dayOffset(draft.dayFrom, draft.duration - 1);
  controls.jumpDate.setCustomValidity("");
  if (due) {
    const time = draft.dueAt?.slice(11) || "23:59";
    byId("due-hour").value = time.slice(0, 2);
    byId("due-minute").value = time.slice(3);
    byId("due-visible").checked = draft.showRemaining;
    byId("clear-due").hidden = !draft.dueAt;
    byId("due-error").hidden = true;
    for (const radio of byId("deadline-form").elements.before) {
      radio.checked = radio.value === String(draft.remindBefore ?? "");
    }
  }
  moveCalendar(selectedDay);
  controls.datePicker.showModal();
  controls.calendarGrid.querySelector("[tabindex='0']")?.focus();
}

function showDueDate() {
  byId("due-date").textContent = `${shortDay(selectedDay, state.today)} ${weekday(selectedDay)}`;
}

function pickDate(day) {
  if (!validDay(day)) return;
  if (calendarMode === "due") {
    moveCalendar(day, true);
    byId("due-error").hidden = true;
    return;
  }
  controls.datePicker.close();
  if (calendarMode === "start") {
    scheduleStart = day;
    renderSchedule();
  } else chooseDay(day);
}

function closeDeadline() {
  controls.datePicker.close();
  draft.changed = true;
  updateDraft();
  controls.quickTitle.focus();
}

byId("clear-due").onclick = () => {
  draft.dueAt = null;
  draft.remindBefore = null;
  closeDeadline();
};

for (const id of ["due-hour", "due-minute"]) {
  const input = byId(id);
  input.onfocus = input.onclick = () => input.select();
  input.onpaste = e => {
    const parts = e.clipboardData.getData("text").trim().match(/^(\d{1,2})[:：](\d{2})$/);
    if (!parts) return;
    e.preventDefault();
    byId("due-hour").value = padded(parts[1]);
    byId("due-minute").value = parts[2];
    byId("due-error").hidden = true;
  };
  input.oninput = () => {
    input.value = input.value.replace(/\D/g, "");
    byId("due-error").hidden = true;
    if (input.value.length === 2 && id === "due-hour") byId("due-minute").focus();
  };
  input.onblur = () => {
    if (input.value) input.value = padded(Number(input.value));
  };
  input.onkeydown = e => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    const range = id === "due-hour" ? 24 : 60;
    input.value = padded((Number(input.value) + (e.key === "ArrowUp" ? 1 : -1) + range) % range);
    input.select();
  };
}

byId("deadline-form").onsubmit = e => {
  e.preventDefault();
  const hour = padded(Number(byId("due-hour").value));
  const minute = padded(Number(byId("due-minute").value));
  const dueAt = `${selectedDay}T${hour}:${minute}`;
  const value = e.currentTarget.elements.before.value;
  const date = new Date(dueAt);
  const issue = byId("due-error");
  if (Number(hour) >= 24 || Number(minute) >= 60 ||
      !Number.isFinite(date.getTime()) || date.getHours() !== Number(hour)) {
    issue.textContent = "请输入本地有效时间，小时为 00–23，分钟为 00–59。";
    issue.hidden = false;
    return;
  }
  if (selectedDay < draft.dayFrom) return;
  draft.dueAt = dueAt;
  draft.duration = inclusiveDays(draft.dayFrom, selectedDay);
  draft.showRemaining = byId("due-visible").checked;
  draft.remindBefore = value === "" ? null : Number(value);
  closeDeadline();
};

controls.calendarButton.onclick = controls.dateHeading.onclick = () => openCalendar();
byId("cal-today").onclick = () => pickDate(localDay());
controls.previousMonth.addEventListener("click", () => moveCalendar(monthOffset(state.calendarDay, -1)));
controls.nextMonth.addEventListener("click", () => moveCalendar(monthOffset(state.calendarDay, 1)));
controls.calendarGrid.addEventListener("keydown", (event) => {
  const day = event.target.dataset.date;
  if (!day) return;
  const leap = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
  let target;
  if (leap) target = dayOffset(day, leap);
  else if (event.key === "PageUp") target = monthOffset(day, -1);
  else if (event.key === "PageDown") target = monthOffset(day, 1);
  else return;
  event.preventDefault();
  moveCalendar(target, true);
});
byId("date-jump").addEventListener("submit", (event) => {
  event.preventDefault();
  if (validDay(controls.jumpDate.value)) pickDate(controls.jumpDate.value);
  else {
    controls.jumpDate.setCustomValidity("请输入 0001 年至 9999 年的有效日期。");
    controls.jumpDate.reportValidity();
  }
});
controls.jumpDate.addEventListener("input", () => controls.jumpDate.setCustomValidity(""));
