"use strict";

const SVG_NS = "http://www.w3.org/2000/svg";
const THEME_STORAGE_KEY = "dayperch-theme";
const THEME_OPTIONS = [
  ["snow", "初雪白"],
  ["auto", "跟随系统"],
  ["mint", "薄荷清玻"],
  ["warm", "暖纸晨光"],
  ["forest", "深林夜色"],
];

const byId = (id) => document.getElementById(id);
const plannerApi = window.planner;
const controls = {
  dayNumber: byId("day-number"),
  weekday: byId("weekday"),
  yearMonth: byId("year-month"),
  dateHeading: byId("date-heading"),
  today: byId("today-button"),
  previousDay: byId("previous-day"),
  nextDay: byId("next-day"),
  calendarButton: byId("calendar-button"),
  addTask: byId("add-task"),
  addGroup: byId("add-group"),
  quickForm: byId("quick-add-form"),
  quickTitle: byId("quick-title"),
  quickSubmit: byId("quick-submit"),
  windowMenu: byId("window-menu-button"),
  actionMenu: byId("action-menu"),
  confettiLayer: byId("confetti-layer"),
  taskView: byId("task-view"),
  announcement: byId("announcement"),
  feedback: byId("feedback"),
  feedbackText: byId("feedback-text"),
  retry: byId("retry-button"),
  confirmDialog: byId("confirm-delete"),
  confirmMessage: byId("confirm-message"),
  confirmSubmit: byId("confirm-submit"),
  datePicker: byId("date-picker"),
  calendarMonth: byId("calendar-month"),
  calendarGrid: byId("calendar-grid"),
  previousMonth: byId("previous-month"),
  nextMonth: byId("next-month"),
  jumpDate: byId("jump-date"),
};

const tabs = Array.from(document.querySelectorAll("[role='tab']"));
const initialDay = localDay();
const state = {
  day: initialDay,
  today: initialDay,
  tab: "pending",
  theme: loadSavedTheme(),
  data: null,
  loading: false,
  saving: false,
  request: 0,
  collapsed: new Set(),
  menuAnchor: null,
  progress: new Map(),
  hideDone: localStorage.getItem("hide-completed") === "true",
  deletingId: null,
  calendarDay: initialDay,
};

function loadSavedTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (THEME_OPTIONS.some(([key]) => key === saved)) return saved;
  } catch {
    // Ignore storage failures in restricted contexts.
  }
  return "snow";
}

function applyTheme(theme) {
  state.theme = THEME_OPTIONS.some(([key]) => key === theme) ? theme : "snow";
  document.documentElement.dataset.theme = state.theme;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, state.theme);
  } catch {
    // Ignore storage failures.
  }
  plannerApi?.setTheme?.(state.theme).catch(() => {});
}

function make(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

function svgEl(tag, attrs = {}) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    element.setAttribute(key, String(value));
  }
  return element;
}

function svgIcon(name, className = "svg-icon") {
  const svg = svgEl("svg", { class: className, viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" });
  const stroke = { stroke: "currentColor", "stroke-width": "1.7", "stroke-linecap": "round", "stroke-linejoin": "round" };

  const shapes = {
    trash: "M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7",
    pin: "M15 3l6 6-3 1-5 5-.7 4.2L5 12l4-.7 5-5L15 3zM9 16l-6 6",
    shrink: "M20 4l-6 6m0-5v5h5M4 20l6-6m0 5v-5H5",
    plus: "M5 12h14M12 5v14", enter: "M20 5v8a2 2 0 0 1-2 2H4m5-5-5 5 5 5",
    close: "M6 6l12 12M18 6L6 18",
    clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2",
  };
  if (Object.hasOwn(shapes, name)) svg.append(svgEl("path", { d: shapes[name], ...stroke }));
  else if (name === "chevron-down") {
    svg.append(svgEl("path", { d: "M6.5 9.5L12 15l5.5-5.5", ...stroke }));
  } else if (name === "more") {
    svg.append(
      svgEl("circle", { cx: 6, cy: 12, r: 1.35, fill: "currentColor" }),
      svgEl("circle", { cx: 12, cy: 12, r: 1.35, fill: "currentColor" }),
      svgEl("circle", { cx: 18, cy: 12, r: 1.35, fill: "currentColor" }),
    );
  } else if (name === "folder") {
    svg.append(svgEl("path", { d: "M12 11v5m-2.5-2.5h5", ...stroke }));
    svg.append(svgEl("path", {
      d: "M3.5 7.5a2.5 2.5 0 012.5-2.5h3.4a2 2 0 011.5.68l1.1 1.24a2 2 0 001.5.68H18a2.5 2.5 0 012.5 2.5v7.4A2.5 2.5 0 0118 20H6a2.5 2.5 0 01-2.5-2.5v-10z",
      ...stroke,
    }));
  } else if (name === "pause") {
    svg.append(
      svgEl("rect", { x: 7, y: 5.5, width: 3.2, height: 13, rx: 1.4, fill: "currentColor" }),
      svgEl("rect", { x: 13.8, y: 5.5, width: 3.2, height: 13, rx: 1.4, fill: "currentColor" }),
    );
  } else if (name === "moved") {
    svg.append(
      svgEl("path", { d: "M7 17L17 7", ...stroke }),
      svgEl("path", { d: "M9.5 7H17v7.5", ...stroke }),
    );
  } else if (name === "empty") {
    svg.setAttribute("viewBox", "0 0 48 48");
    svg.append(
      svgEl("rect", { x: 8, y: 10, width: 32, height: 28, rx: 7, stroke: "currentColor", "stroke-width": "1.6", opacity: "0.45" }),
      svgEl("path", { d: "M15 20h18M15 26h12M15 32h8", stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round", opacity: "0.6" }),
      svgEl("circle", { cx: 34, cy: 31, r: 5.5, fill: "currentColor", opacity: "0.18" }),
      svgEl("path", { d: "M31.6 31.1l1.7 1.7 3.2-3.4", stroke: "currentColor", "stroke-width": "1.7", "stroke-linecap": "round", "stroke-linejoin": "round" }),
    );
  }
  return svg;
}

function iconButton(className, label, name) {
  const button = make("button", `icon-button ${className}`);
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.append(svgIcon(name));
  return button;
}

function burstConfetti(rect) {
  if (!rect || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cx = Math.min(window.innerWidth - 64, rect.left + 78);
  const cy = rect.top + rect.height / 2;
  const colors = ["#227358", "#6ec99e", "#f2b866", "#e88479", "#74b4e8", "#c99ee6"];

  for (let i = 0; i < 12; i += 1) {
    const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
    const distance = 34 + Math.random() * 52;
    const dot = make("span", "confetti-dot");
    dot.style.left = `${cx - 2.75}px`;
    dot.style.top = `${cy - 2.75}px`;
    dot.style.background = colors[i % colors.length];
    dot.style.setProperty("--tx", `${Math.cos(angle) * distance}px`);
    dot.style.setProperty("--ty", `${Math.sin(angle) * distance - 4}px`);
    dot.style.setProperty("--rot", `${Math.round(Math.random() * 180)}deg`);
    if (i % 3 === 0) dot.style.borderRadius = "2px";
    controls.confettiLayer.append(dot);
    window.setTimeout(() => dot.remove(), 900);
  }
}

function renderDate() {
  const { day, today } = state;
  const relative = day === today ? "今天" : day === dayOffset(today, 1) ? "明天" :
    day === dayOffset(today, -1) ? "昨天" : "";
  const label = shortDay(day, today);
  controls.dayNumber.textContent = relative || label;
  controls.yearMonth.textContent = relative ? label : "";
  controls.weekday.textContent = weekday(day);
  controls.dateHeading.setAttribute("aria-label", `${shortDay(day, "")} ${weekday(day)}`);
  controls.today.hidden = day === today;
  controls.previousDay.disabled = day === minDay;
  controls.nextDay.disabled = day === maxDay;
}

function displayError(message, retry = false) {
  controls.feedback.hidden = !message;
  controls.feedbackText.textContent = message || "";
  controls.retry.hidden = !retry;
}

function cleanError(error, fallback) {
  if (!error || typeof error.message !== "string") return fallback;
  const message = error.message
    .replace(/^Error invoking remote method '[^']+':\s*/u, "")
    .replace(/^(?:Error|TypeError|RangeError):\s*/u, "");
  return message || fallback;
}

async function loadDay(day = state.day, { announce = false, clearFeedback = true } = {}) {
  if (!validDay(day)) return;

  closeMenu(false);
  const changingDay = day !== state.day;
  if (changingDay) {
    state.data = null;
    controls.taskView.scrollTop = 0;
  }
  state.day = day;
  state.loading = true;
  const request = ++state.request;
  if (clearFeedback) displayError("");
  renderDate();
  if (!state.data) renderList();

  try {
    if (!plannerApi) throw new Error("无法连接日栖桌面服务。");
    const data = await plannerApi.getDay(day);
    if (request !== state.request) return;
    state.data = data;
    state.today = data.today;
    state.loading = false;
    renderDate();
    state.progress = computeProgressMap(data);
    if (draft) updateDraft();
    renderList();
    if (announce) controls.announcement.textContent = controls.dateHeading.getAttribute("aria-label");
  } catch (error) {
    if (request !== state.request) return;
    state.loading = false;
    renderList();
    displayError(`日期加载失败。${cleanError(error, "请重试。")}`, true);
  }
}

function chooseDay(day) {
  if (!day || state.saving) return;
  if (day !== state.day && draft && !draft.id && !draft.changed && !controls.quickTitle.value) closeTask();
  return loadDay(day, { announce: day !== state.day });
}

function rowBelongsToTab(item) {
  if (state.tab !== "pending") return item.status === state.tab;
  return item.status === "pending" || item.status === "moved" ||
    (item.status === "completed" && (!state.hideDone || state.freshId === item.id));
}

function renderTabs() {
  const counts = { pending: 0, completed: 0, paused: 0 };
  for (const item of state.data?.items ?? []) {
    if (state.progress.has(item.id)) continue;
    if (item.status in counts) counts[item.status] += 1;
  }
  for (const tab of tabs) {
    const selected = tab.dataset.tab === state.tab;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    byId(`count-${tab.dataset.tab}`).textContent = state.data ? String(counts[tab.dataset.tab]) : "";
  }
  controls.taskView.setAttribute("aria-labelledby", `tab-${state.tab}`);
}

function selectTab(tabName, { focus = false } = {}) {
  if (tabName !== state.tab) {
    closeMenu(false);
    state.tab = tabName;
    controls.taskView.scrollTop = 0;
    renderList();
  }
  if (focus) byId(`tab-${state.tab}`).focus();
}

// Progress counts leaf tasks across the full hierarchy, including descendants
// scheduled later or paused. Filtering the current tab must not change it.
function computeProgressMap({ tasks, parents, day }) {
  const above = new Map(parents.map(p => [p.id, p.parentId]));
  const progress = new Map();
  for (const task of tasks) {
    for (let id = task.parentId; id; id = above.get(id)) {
      progress.set(id, { done: 0, total: 0 });
    }
  }
  for (const task of tasks) {
    if (progress.has(task.id)) continue;
    for (let id = task.parentId; id; id = above.get(id)) {
      const value = progress.get(id);
      value.total++;
      if (task.completedOn && task.completedOn <= day) value.done++;
    }
  }
  return progress;
}

function buildTree(items, parents) {
  const descriptions = new Map(parents.map((parent) => [parent.id, parent]));
  const nodes = new Map();
  const roots = [];

  function insert(id) {
    if (nodes.has(id)) return nodes.get(id);
    const description = descriptions.get(id);
    if (!description) return null;
    const node = { description, item: null, children: [] };
    nodes.set(id, node);
    const parent = insert(description.parentId);
    if (parent) parent.children.push(node);
    else roots.push(node);
    return node;
  }

  for (const item of items) {
    if (!descriptions.has(item.id)) descriptions.set(item.id, item);
    insert(item.id).item = item;
  }

  if (state.tab === "pending") {
    const occupied = new Set(parents.map((parent) => parent.parentId));
    for (const parent of parents) {
      if (parent.kind === "group" && !occupied.has(parent.id)) insert(parent.id);
    }
  }
  return roots;
}

function renderList() {
  const focused = document.activeElement;
  const focusKey = controls.taskView.contains(focused) ? focused.dataset.focusKey : null;
  renderTabs();
  controls.taskView.setAttribute("aria-busy", String(state.loading && !state.data));

  if (!state.data) {
    controls.taskView.replaceChildren();
    if (state.loading) renderEmpty("正在读取日程");
    else renderEmpty("无法显示日程");
    return;
  }

  const items = state.data.items.filter(rowBelongsToTab);
  const roots = buildTree(items, state.data.parents);
  const progressMap = state.progress;
  if (roots.length) {
    controls.taskView.replaceChildren(renderTree(roots, 1, progressMap));
  } else {
    const messages = {
      pending: state.data.items.some(i => i.status === "completed") ? ["这一天的待办已完成"] : ["这一天还没有待办", "在下方写下第一件事"],
      completed: ["这一天还没有完成记录"],
      paused: ["没有暂缓任务"],
    };
    renderEmpty(...messages[state.tab]);
  }
  if (focusKey) restoreRowFocus(focusKey);
  requestAnimationFrame(updateDecoration);
}

function renderEmpty(title, subtitle) {
  const empty = make("div", "empty");
  empty.append(svgIcon("empty", "empty-art"), make("h2", "", title));
  if (subtitle) empty.append(make("p", "", subtitle));
  controls.taskView.replaceChildren(empty);
}

function renderTree(nodes, depth, progressMap) {
  const list = make("ul", depth === 1 ? "tree-list" : "tree-list nested");
  for (const node of nodes) list.append(renderNode(node, depth, progressMap));
  return list;
}

function renderNode({ description, item, children }, depth, progressMap) {
  const { id, kind, title } = description;
  const branch = make("li");
  const row = make("div", "task-row");
  row.dataset.kind = kind;
  row.dataset.id = id;
  if (id === state.freshId && item?.status === "completed") row.classList.add("fresh");
  if (draft?.id === id) row.classList.add("editing");
  if (item) row.dataset.status = item.status;
  else row.dataset.context = "true";

  let nested, toggle;
  if (children.length) {
    const collapsed = state.collapsed.has(id);
    nested = renderTree(children, depth + 1, progressMap);
    nested.id = `branch-${id}`;
    nested.hidden = collapsed;
    toggle = iconButton("row-toggle", "", "chevron-down");
    toggle.dataset.focusKey = `fold-${id}`;
    toggle.setAttribute("aria-controls", nested.id);

    function updateToggle(hidden) {
      const label = `${hidden ? "展开" : "折叠"} ${title}`;
      toggle.setAttribute("aria-expanded", String(!hidden));
      toggle.setAttribute("aria-label", label);
      toggle.title = label;
      nested.hidden = hidden;
    }

    updateToggle(collapsed);
    toggle.addEventListener("click", () => {
      if (nested.hidden) state.collapsed.delete(id);
      else state.collapsed.add(id);
      updateToggle(state.collapsed.has(id));
      requestAnimationFrame(updateDecoration);
    });
  }

  if (kind === "group") {
    if (toggle) row.append(toggle);
    else row.append(make("span", "space"));
  } else row.append(renderStatus(description, item));

  const label = make("button", "row-title");
  label.type = "button";
  label.title = title;
  label.dataset.focusKey = `title-${id}`;
  const ink = make("span", "ink", title);
  label.append(ink);
  if (row.classList.contains("fresh")) {
    const pen = make("span", "pencil");
    pen.setAttribute("aria-hidden", "true");
    ink.append(pen);
  }
  label.addEventListener("click", () => {
    if (kind === "group" && toggle) toggle.click();
    else editEntry(description);
  });
  row.append(label);
  const detail = renderDetail(item);
  if (detail) row.append(detail);

  const progress = progressMap.get(id);
  if (kind === "task" && progress) {
    const meter = make("span", "progress", `${progress.done} / ${progress.total}`);
    meter.title = `全部子任务进度 ${meter.textContent}`;
    row.append(meter);
  }
  if (toggle && kind === "task") row.append(toggle);

  const actions = rowActions(description, item, depth);
  if (actions.length) {
    const more = iconButton("row-more", `操作 ${title}`, "more");
    more.dataset.focusKey = `options-${id}`;
    more.setAttribute("aria-haspopup", "menu");
    more.setAttribute("aria-expanded", "false");
    more.addEventListener("click", () => openMenu(more, actions));
    row.append(more);
  }

  branch.append(row);
  if (nested) branch.append(nested);
  return branch;
}

function renderStatus({ id, kind, title }, item) {
  if (!item || item.status === "completed" || item.status === "pending") {
    const completed = item?.status === "completed";
    const action = { type: completed ? "reopen" : "complete", id, day: state.day };
    const button = make("button", "row-check");
    button.type = "button";
    button.dataset.focusKey = `check-${id}`;
    button.setAttribute("role", "checkbox");
    button.setAttribute("aria-checked", String(completed));
    const actionLabel = completed ? "撤销完成" : "标为完成";
    button.setAttribute("aria-label", `${actionLabel} ${title}`);
    button.title = actionLabel;
    if (!item || item.autoCompleted || (!completed && state.progress.has(id))) {
      button.disabled = true;
      button.title = completed ? "撤销子任务后自动恢复" : "全部子任务完成后自动勾选";
      button.setAttribute("aria-label", title + "，" + button.title);
    } else if (!completed && (!item.actionable || state.day > state.today)) {
      button.disabled = true;
      button.title = item.actionable ? "可在计划日标为完成" : "这是一条历史排期";
    }
    const box = make("span", "checkbox-box");
    box.setAttribute("aria-hidden", "true");
    button.append(box);
    button.addEventListener("click", () => {
      mutateTask(action, actionLabel, button.dataset.focusKey, button.getBoundingClientRect());
    });
    return button;
  }

  const symbol = make("span", "status-symbol");
  symbol.setAttribute("aria-hidden", "true");
  if (item?.status === "moved") symbol.append(svgIcon("moved"));
  else if (item?.status === "paused") symbol.append(svgIcon("pause"));
  return symbol;
}

function renderDetail(item) {
  if (!item) return null;

  if (item.status === "moved") {
    if (!validDay(item.movedTo)) return make("span", "row-detail", "已移出");
    const link = make("button", "row-detail moved", `已移至${shortDay(item.movedTo, state.day)}`);
    link.type = "button";
    link.title = `查看 ${item.movedTo}`;
    link.dataset.focusKey = `destination-${item.id}`;
    link.addEventListener("click", () => chooseDay(item.movedTo));
    return link;
  }

  if (item.status === "paused") return make("span", "row-detail paused", "暂缓中");
  if (item.status === "pending" && !item.actionable) return make("span", "row-detail", "历史排期");
  if (item.status !== "pending" || (!item.dueAt && item.duration <= 1)) return null;
  const deadline = make("button", "deadline");
  deadline.type = "button";
  deadline.dataset.taskId = item.id;
  deadline.dataset.focusKey = `due-${item.id}`;
  deadline.addEventListener("click", () => {
    if (!beginTask(item.id)) return;
    if (item.dueAt) openCalendar("due");
    else openSchedule();
  });
  paintDeadline(deadline, item);
  return deadline;
}

function paintDeadline(el, item) {
  const label = timeLabel(item);
  el.hidden = !label;
  if (!label) return;
  const end = dayOffset(item.dayFrom, item.duration - 1);
  el.title = item.dueAt ? `截止 ${item.dueAt.replace("T", " ")}` : `共 ${item.duration} 天，至 ${end}`;
  if (item.remindBefore != null) el.title += item.remindBefore ? `，提前 ${item.remindBefore} 分钟提醒` : "，准时提醒";
  el.dataset.level = label.level || "";
  el.replaceChildren(make("span", "", label.text));
  if (label.remaining) el.append(make("span", "remaining", label.remaining));
}

function rowActions(description, item, depth) {
  const id = description.id;
  const day = state.day;
  const focusKey = `options-${id}`;
  const actions = [];
  if (item?.status === "pending" && item.actionable) {
    if (item.canMove) actions.push({ label: "移至今天", handler: () => mutateTask({ type: "moveToToday", id, day }, "移至今天", focusKey) });
    if (item.dueAt || item.duration > 1) {
      const showRemaining = item.showRemaining === false;
      actions.push({ label: showRemaining ? "显示剩余时间" : "隐藏剩余时间",
        handler: () => mutateTask({ type: "update", id, showRemaining }, "设置倒计时", focusKey) });
    }
    actions.push({ label: "暂缓任务", handler: () => mutateTask({ type: "pause", id, day }, "暂缓任务", focusKey) });
  }
  if (item?.status === "paused") {
    actions.push({ label: "恢复至今天", handler: () => mutateTask({ type: "resume", id }, "恢复至今天", focusKey) });
  }
  if (depth < 3) {
    const appendTask = description.kind === "task" ? "新增子任务" : "在分组中新建任务";
    actions.push({ label: appendTask, handler: () => beginTask(null, id) });
  }
  if (actions.length) actions.push({ divider: true });
  actions.push({
    label: description.kind === "task" ? "编辑任务" : "重命名分组",
    handler: () => editEntry(description),
  });
  actions.push({
    label: description.kind === "task" ? "删除任务" : "删除分组",
    danger: true,
    handler: () => openDeleteConfirm(description),
  });
  return actions;
}

function restoreRowFocus(focusKey) {
  const target = Array.from(controls.taskView.querySelectorAll("[data-focus-key]"))
    .find((element) => element.dataset.focusKey === focusKey);
  (target && !target.disabled ? target : controls.taskView).focus({ preventScroll: true });
}

function finishedMilestone(id) {
  if (state.day === state.today && !state.data.items.some(i =>
    i.status === "pending" && i.actionable && !state.progress.has(i.id))) return true;
  const all = new Map(state.data.parents.map(p => [p.id, p]));
  let parent = all.get(id);
  while (parent?.parentId) {
    parent = all.get(parent.parentId);
    const progress = state.progress.get(parent?.id);
    if (parent?.kind === "group" && progress && progress.done === progress.total) return true;
  }
  return false;
}

async function mutateTask(action, label, focusKey, rect) {
  if (state.saving) return;
  state.saving = true;
  displayError("");
  const day = state.day;
  try {
    await plannerApi.mutate(action);
    const complete = action.type === "complete" && state.day === day;
    if (complete && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      state.freshId = action.id;
      setTimeout(() => {
        if (state.freshId !== action.id) return;
        state.freshId = null;
        if (state.hideDone) renderList();
      }, 560);
    }
    if (draft?.id === action.id && action.showRemaining !== undefined) {
      draft.showRemaining = action.showRemaining;
    }
    controls.announcement.textContent = `${label}成功`;
    await loadDay();
    if (complete && state.day === day && state.data && finishedMilestone(action.id)) burstConfetti(rect);
  } catch (error) {
    displayError(`${label}失败。${cleanError(error, "请重试。")}`);
  } finally {
    state.saving = false;
    if (state.day === day && focusKey) restoreRowFocus(focusKey);
  }
}

function openMenu(anchor, actions) {
  if (state.menuAnchor === anchor) {
    closeMenu();
    return;
  }
  closeMenu(false);
  state.menuAnchor = anchor;
  anchor.setAttribute("aria-expanded", "true");

  const nodes = actions.map((entry) => {
    if (entry.divider) return make("div", "menu-divider");
    const button = make("button", entry.danger ? "menu-danger" : "");
    button.type = "button";
    button.tabIndex = -1;
    button.setAttribute("role", "menuitem");
    button.append(make("span", "", entry.label));
    if (entry.checked) button.append(make("span", "menu-check", "✓"));
    button.addEventListener("click", () => {
      closeMenu();
      entry.handler();
    });
    return button;
  });

  controls.actionMenu.replaceChildren(...nodes);
  controls.actionMenu.hidden = false;
  const target = anchor.getBoundingClientRect();
  const menu = controls.actionMenu.getBoundingClientRect();
  const canFitBelow = target.bottom + menu.height + 8 <= window.innerHeight;
  const top = canFitBelow ? target.bottom + 4 : target.top - menu.height - 4;
  controls.actionMenu.style.top = `${Math.max(6, top)}px`;
  controls.actionMenu.style.right = `${Math.max(6, window.innerWidth - target.right)}px`;
  controls.actionMenu.querySelector("button")?.focus();
}

function closeMenu(restoreFocus = true) {
  if (!state.menuAnchor) return;
  const anchor = state.menuAnchor;
  state.menuAnchor = null;
  controls.actionMenu.hidden = true;
  anchor.setAttribute("aria-expanded", "false");
  if (restoreFocus) anchor.focus({ preventScroll: true });
}

function openDeleteConfirm(description) {
  if (!state.data || state.saving || controls.confirmDialog.open) return;
  closeMenu(false);
  state.deletingId = description.id;
  const parents = state.data.parents;
  const descendants = collectDescendants(parents, description.id);
  const childCount = descendants.size - 1;
  const group = description.kind === "group";
  const checkbox = byId("delete-children");
  checkbox.checked = false;
  byId("delete-error").hidden = true;
  byId("delete-contents").hidden = !group || !childCount;
  byId("confirm-title").textContent = group ? "删除分组" : "删除任务";
  if (group) {
    const path = groupPath(description, new Map(parents.map(p => [p.id, p])));
    const tasks = parents.filter(p => p.kind === "task" && descendants.has(p.id)).length;
    const counts = [
      tasks && `${tasks} 项任务`,
      childCount > tasks && `${childCount - tasks} 个子分组`,
    ].filter(Boolean).join("和");
    const directKinds = new Set(parents.filter(p => p.parentId === description.id).map(p => p.kind));
    const destination = description.parentId
      ? `直接下级将移到「${parentTitle(description.parentId)}」。`
      : [
          directKinds.has("task") && "直属任务移至「未分组」",
          directKinds.has("group") && "子分组移至顶层",
        ].filter(Boolean).join("，") + "。";
    const updateConfirmation = () => {
      controls.confirmSubmit.textContent = childCount ? (checkbox.checked ? "全部删除" : "仅删除分组") : "删除分组";
      const summary = `确定删除分组「${path}」吗？`;
      controls.confirmMessage.textContent = !childCount ? summary : summary + (checkbox.checked
        ? `所有日期下的 ${counts} 将一起删除，无法恢复。`
        : `将保留所有日期下的 ${counts}。${destination}`);
    };
    checkbox.onchange = updateConfirmation;
    updateConfirmation();
  } else {
    controls.confirmSubmit.textContent = "删除任务";
    controls.confirmMessage.textContent = childCount > 0
      ? `确定要删除任务「${description.title}」吗？其下属的 ${childCount} 个子项也将一并删除且无法恢复。`
      : `确定要删除任务「${description.title}」吗？删除后无法恢复。`;
  }
  controls.confirmDialog.showModal();
  byId("confirm-cancel").focus();
}

function closeDeleteConfirm() {
  if (!state.saving) {
    state.deletingId = null;
    controls.confirmDialog.close();
  }
}

async function confirmDelete() {
  if (state.saving || !state.deletingId || !state.data) return;
  const id = state.deletingId;
  const entry = state.data.parents.find(p => p.id === id);
  if (!entry) return;
  const cascade = !byId("delete-contents").hidden && byId("delete-children").checked;
  const keepContents = entry.kind === "group" && !cascade;
  const removed = keepContents ? new Set([id]) : collectDescendants(state.data.parents, id);
  state.saving = true;
  controls.confirmSubmit.disabled = true;
  displayError("");
  try {
    if (!plannerApi) throw new Error("无法连接日栖桌面服务。");
    await plannerApi.mutate({ type: keepContents ? "ungroup" : "delete", id });
  } catch (error) {
    const issue = byId("delete-error");
    issue.textContent = `删除失败。${cleanError(error, "请重试。")}`;
    issue.hidden = false;
    return;
  } finally {
    state.saving = false;
    controls.confirmSubmit.disabled = false;
  }

  for (const key of removed) state.collapsed.delete(key);
  if (draft?.id && removed.has(draft.id)) closeTask();
  if (draft?.parentId && removed.has(draft.parentId)) {
    draft.parentId = keepContents ? entry.parentId : null;
  }
  const picker = byId("parent-picker");
  const list = byId("parent-list");
  const offset = list.scrollTop;
  closeDeleteConfirm();
  controls.announcement.textContent = `已删除${entry.title}`;
  await loadDay();
  if (picker.open) {
    if (!draft && picker.dataset.mode === "task") {
      picker.close();
      return;
    }
    renderParentList();
    list.scrollTop = offset;
    byId("pick-close").focus({ preventScroll: true });
  }
}

async function windowAction(action) {
  try {
    if (!plannerApi) throw new Error("无法连接日栖桌面服务。");
    await plannerApi[action]();
  } catch (error) {
    displayError(cleanError(error, "窗口操作失败。"));
  }
}

for (const tab of tabs) {
  tab.addEventListener("click", () => selectTab(tab.dataset.tab));
  tab.addEventListener("keydown", (event) => {
    const current = tabs.indexOf(tab);
    const next = {
      ArrowLeft: (current + tabs.length - 1) % tabs.length,
      ArrowRight: (current + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectTab(tabs[next].dataset.tab, { focus: true });
  });
}

controls.today.addEventListener("click", () => {
  chooseDay(state.today);
  controls.calendarButton.focus();
});
controls.previousDay.addEventListener("click", () => chooseDay(dayOffset(state.day, -1)));
controls.nextDay.addEventListener("click", () => chooseDay(dayOffset(state.day, 1)));
byId("confirm-close").addEventListener("click", closeDeleteConfirm);
byId("confirm-cancel").addEventListener("click", closeDeleteConfirm);
controls.confirmSubmit.addEventListener("click", confirmDelete);
controls.confirmDialog.addEventListener("cancel", (event) => {
  if (state.saving) event.preventDefault();
});

const decorations = [
  ["none", "关闭"], ["lantern", "春节"], ["mooncake", "中秋"],
  ["gift", "圣诞"], ["snowflake", "冬日"],
];

// Keep artwork subtle when a deadline or a long title enters its corner.
function updateDecoration() {
  const img = byId("decoration");
  if (img.hidden) return;
  const art = img.getBoundingClientRect();
  const overlaps = Array.from(controls.taskView.querySelectorAll(".deadline, .ink, .progress")).some(el => {
    const box = el.getBoundingClientRect();
    return box.bottom > art.top && box.top < art.bottom && box.right > art.left;
  });
  img.parentElement.classList.toggle("crowded", overlaps);
}

function applyDecoration(key) {
  const img = byId("decoration");
  img.hidden = key === "none";
  img.parentElement.classList.remove("crowded");
  img.onload = updateDecoration;
  if (!img.hidden) img.src = `holidays/${key}.svg`;
  localStorage.setItem("holiday", key);
}

function swatches(id, options, selected, apply) {
  const root = byId(id);
  for (const [key, name] of options) {
    const button = make("button", "swatch");
    button.type = "button";
    button.dataset.key = key;
    button.setAttribute("aria-pressed", String(key === selected));
    if (id === "holidays" && key !== "none") {
      const img = make("img");
      img.alt = "";
      img.src = `holidays/${key}.svg`;
      button.append(img);
    } else {
      button.append(make("span", "sample", key === "none" ? "∕" : ""));
    }
    button.append(name);
    button.onclick = () => {
      for (const b of root.children) b.setAttribute("aria-pressed", String(b === button));
      apply(key);
    };
    root.append(button);
  }
  apply(selected);
}

function hideDone(value) {
  state.hideDone = value;
  byId("hide-done").checked = value;
  localStorage.setItem("hide-completed", String(value));
  renderList();
}

const pin = byId("pin");
function paintPin(pinned) {
  pin.setAttribute("aria-pressed", String(pinned));
  pin.title = pinned ? "取消置顶" : "清单置顶";
}
pin.onclick = async () => {
  try {
    paintPin(await plannerApi.setPinned(pin.getAttribute("aria-pressed") !== "true"));
  } catch (error) {
    displayError(cleanError(error, "无法更改置顶状态。"));
  }
};

byId("hide-done").checked = state.hideDone;
byId("hide-done").onchange = e => hideDone(e.target.checked);
byId("hide-button").addEventListener("click", () => windowAction("hidePanel"));
controls.windowMenu.addEventListener("click", () => {
  openMenu(controls.windowMenu, [
    { label: "外观与节日装饰", handler: () => byId("appearance").showModal() },
    { label: "隐藏已完成任务", checked: state.hideDone, handler: () => hideDone(!state.hideDone) },
    { divider: true },
    { label: "新建分组", handler: () => openGroup() },
    { label: "管理分组", handler: () => openParentPicker("manage") },
    { label: "隐藏悬浮球", handler: () => windowAction("hideLauncher") },
    { divider: true },
    { label: "退出 Dayleaf", danger: true, handler: () => windowAction("quit") },
  ]);
});
controls.retry.addEventListener("click", () => loadDay());
byId("dismiss-feedback").addEventListener("click", () => {
  displayError("");
  controls.taskView.focus();
});

controls.actionMenu.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    closeMenu();
    return;
  }
  if (event.key === "Tab") {
    closeMenu();
    return;
  }
  const items = Array.from(controls.actionMenu.querySelectorAll("button"));
  const current = items.indexOf(document.activeElement);
  const next = {
    ArrowUp: (current + items.length - 1) % items.length,
    ArrowDown: (current + 1) % items.length,
    Home: 0,
    End: items.length - 1,
  }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  items[next]?.focus();
});
document.addEventListener("pointerdown", (event) => {
  if (!state.menuAnchor || controls.actionMenu.contains(event.target) || state.menuAnchor.contains(event.target)) return;
  closeMenu(false);
});
controls.taskView.addEventListener("scroll", () => {
  if (controls.taskView.contains(state.menuAnchor)) closeMenu();
});
window.addEventListener("resize", () => closeMenu());
window.addEventListener("blur", () => closeMenu(false));

function refreshForLocalDay() {
  const today = localDay();
  if (plannerApi && state.today !== today && !state.loading && !state.saving) {
    const day = state.day === state.today ? today : state.day;
    loadDay(day, { clearFeedback: false });
  } else if (state.data) {
    const tasks = new Map(state.data.tasks.map(task => [task.id, task]));
    for (const el of controls.taskView.querySelectorAll(".deadline")) {
      const task = tasks.get(el.dataset.taskId);
      if (task) paintDeadline(el, task);
    }
  }
}

window.addEventListener("focus", refreshForLocalDay);
window.setInterval(refreshForLocalDay, 30_000);

for (const el of document.querySelectorAll("[data-icon]")) el.prepend(svgIcon(el.dataset.icon));
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog && !state.saving) dialog.close();
  });
  dialog.querySelector(".dialog-header button").onclick = () => {
    if (!state.saving) dialog.close();
  };
}

document.addEventListener("DOMContentLoaded", () => {
  const observer = new ResizeObserver(updateDecoration);
  observer.observe(controls.taskView);
  controls.taskView.addEventListener("scroll", updateDecoration, { passive: true });
  swatches("themes", THEME_OPTIONS, state.theme, applyTheme);
  const holiday = decorations.find(([key]) => key === localStorage.getItem("holiday"));
  swatches("holidays", decorations, holiday?.[0] || "none", applyDecoration);
  plannerApi?.getPinned().then(paintPin).catch(() => displayError("无法读取置顶状态。"));
  loadDay();
});
