"use strict";

let draft = null;
let groupDraft = null;
let scheduleStart;

function collectDescendants(parents, rootId) {
  const excluded = new Set([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const parent of parents) {
      if (parent.parentId && excluded.has(parent.parentId) && !excluded.has(parent.id)) {
        excluded.add(parent.id);
        changed = true;
      }
    }
  }
  return excluded;
}

function subtreeHeight(parents, rootId) {
  let maxChild = 0;
  for (const parent of parents) {
    if (parent.parentId === rootId) {
      const childHeight = subtreeHeight(parents, parent.id);
      if (childHeight > maxChild) maxChild = childHeight;
    }
  }
  return 1 + maxChild;
}

function eligibleParents(excludeId = null, depthLimit = 2) {
  const parents = state.data?.parents ?? [];
  const excluded = excludeId ? collectDescendants(parents, excludeId) : new Set();
  const maxAncestorDepth = Math.min(depthLimit, excludeId ? 3 - subtreeHeight(parents, excludeId) : 2);
  if (maxAncestorDepth <= 0) return [];

  const byParent = new Map();
  for (const parent of parents) {
    if (excluded.has(parent.id)) continue;
    if (!byParent.has(parent.parentId)) byParent.set(parent.parentId, []);
    byParent.get(parent.parentId).push(parent);
  }

  const choices = [];
  for (const parent of byParent.get(null) ?? []) {
    choices.push({ id: parent.id, label: parent.title });
    if (maxAncestorDepth >= 2) {
      for (const child of byParent.get(parent.id) ?? []) {
        choices.push({ id: child.id, label: `${parent.title} / ${child.title}` });
      }
    }
  }
  return choices;
}

function expandAncestors(parentId) {
  const parents = new Map((state.data?.parents ?? []).map((parent) => [parent.id, parent]));
  for (let id = parentId; id; id = parents.get(id)?.parentId) {
    state.collapsed.delete(id);
  }
}

function parentTitle(id, empty = "未分组") {
  return state.data?.parents.find(p => p.id === id)?.title || empty;
}

function groupPath(entry, byParentId) {
  const parts = [entry.title];
  let parent = byParentId.get(entry.parentId);
  while (parent && parts.length < 3) {
    parts.unshift(parent.title);
    parent = byParentId.get(parent.parentId);
  }
  return parts.join(" / ");
}

function groupOption(entry, name, label) {
  const row = make("div", "group-option");
  const remove = iconButton("group-delete", `删除分组 ${label}`, "trash");
  remove.setAttribute("aria-haspopup", "dialog");
  if (name.tagName !== "BUTTON") remove.append("删除");
  remove.onclick = () => openDeleteConfirm(entry);
  row.append(name, remove);
  return row;
}

function openParentPicker(mode = "task") {
  if (!state.data || state.saving) return;
  const picker = byId("parent-picker");
  picker.dataset.mode = mode;
  renderParentList();
  picker.showModal();
  byId("parent-list").scrollTop = 0;
}

function renderParentList() {
  const picker = byId("parent-picker");
  const mode = picker.dataset.mode;
  const list = byId("parent-list");
  const groups = new Map(state.data.parents.filter(p => p.kind === "group").map(p => [p.id, p]));
  list.replaceChildren();
  if (mode === "manage") {
    byId("pick-title").textContent = "管理分组";
    byId("new-group").hidden = false;
    const entries = new Map(state.data.parents.map(p => [p.id, p]));
    for (const group of groups.values()) {
      const label = groupPath(group, entries);
      list.append(groupOption(group, make("span", "name", label), label));
    }
    if (!groups.size) list.append(make("p", "no-groups", "暂无分组"));
    return;
  }
  const forGroup = mode === "group";
  const current = forGroup ? groupDraft : draft;
  byId("pick-title").textContent = forGroup ? "选择所属上级" : "选择分组或上级任务";
  byId("new-group").hidden = forGroup || (current.id && subtreeHeight(state.data.parents, current.id) >= 3);
  // Leave space for the task below a newly created group.
  const maxDepth = forGroup && groupDraft.attach ? 2 - groupDraft.attach : 2;
  const choices = eligibleParents(current.id, maxDepth);
  const ordered = [
    { id: null, label: forGroup ? "顶层分组" : "未分组" },
    ...choices.filter(p => groups.has(p.id)),
    ...choices.filter(p => !groups.has(p.id)),
  ];
  let heading = false;
  for (const { id, label } of ordered) {
    if (id && !groups.has(id) && !heading) {
      list.append(make("h3", "", "上级任务"));
      heading = true;
    }
    const button = make("button", "option", label);
    button.type = "button";
    button.setAttribute("aria-pressed", String(id === current.parentId));
    button.onclick = () => {
      current.parentId = id;
      current.changed = true;
      picker.close();
      if (forGroup) renderGroupParent();
      else { updateDraft(); controls.quickTitle.focus(); }
    };
    list.append(!forGroup && groups.has(id) ? groupOption(groups.get(id), button, label) : button);
  }
}

function renderGroupParent() {
  byId("group-parent").querySelector("span").textContent = parentTitle(groupDraft.parentId, "顶层分组");
}

function openGroup(entry = null) {
  if (!state.data || state.saving) return;
  const attach = !entry && draft ? (draft.id ? subtreeHeight(state.data.parents, draft.id) : 1) : 0;
  if (attach >= 3) {
    displayError("此任务已包含三级内容，无法再添加上级。");
    return;
  }
  groupDraft = { id: entry?.id || null, parentId: entry?.parentId || null, attach };
  byId("group-heading").textContent = entry ? "编辑分组" : "新建分组";
  byId("group-title").value = entry?.title || "";
  byId("group-save").textContent = entry ? "保存" : "创建";
  byId("group-error").hidden = true;
  renderGroupParent();
  byId("group-dialog").showModal();
  byId("group-title").select();
}

byId("new-group").onclick = () => {
  byId("parent-picker").close();
  openGroup();
};
byId("group-parent").onclick = () => openParentPicker("group");
byId("group-cancel").onclick = () => byId("group-dialog").close();
byId("group-form").onsubmit = async e => {
  e.preventDefault();
  if (state.saving) return;
  const { id, parentId, attach } = groupDraft;
  const title = byId("group-title").value.trim();
  const issue = byId("group-error");
  state.saving = true;
  try {
    if (!title) throw new Error("请输入分组名称。");
    const duplicate = state.data.parents.some(p => p.id !== id && p.kind === "group" &&
      p.parentId === parentId && p.title === title);
    if (duplicate) throw new Error("同一层级已有这个分组。");
    const result = await plannerApi.mutate({ type: id ? "update" : "create", id, title, kind: "group", parentId });
    if (parentId) expandAncestors(parentId);
    byId("group-dialog").close();
    await loadDay();
    if (attach && draft) {
      draft.parentId = result;
      draft.changed = true;
    }
    if (draft) {
      updateDraft();
      controls.quickTitle.focus();
    } else if (!id) {
      selectTab("pending");
      controls.taskView.querySelector(`[data-id="${result}"]`)?.scrollIntoView({ block: "nearest" });
    }
  } catch (error) {
    issue.textContent = cleanError(error, "无法保存分组。");
    issue.hidden = false;
  } finally {
    state.saving = false;
  }
};

function updateDraft() {
  const end = dayOffset(draft.dayFrom, draft.duration - 1);
  byId("parent-label").textContent = parentTitle(draft.parentId);
  byId("duration-button").textContent = `持续 ${draft.duration} 天`;
  byId("deadline-button").classList.toggle("active", Boolean(draft.dueAt));
  byId("due-label").textContent = draft.dueAt ? draft.dueAt.slice(11) : "截止时间";
  const info = byId("schedule-summary");
  info.hidden = !(draft.dueAt || draft.duration > 1 || draft.dayFrom !== state.day);
  const start = shortDay(draft.dayFrom, state.today);
  const range = draft.duration > 1 ? `${start} – ${shortDay(end, state.today)}` : start;
  info.textContent = `${range} ${weekday(end)}${draft.dueAt ? " " + draft.dueAt.slice(11) + " 截止" : ""}`;
  if (draft.remindBefore != null) {
    info.textContent += draft.remindBefore ? ` · 提前 ${draft.remindBefore} 分钟提醒` : " · 准时提醒";
  }
}

function beginTask(id = null, parentId = null) {
  if (!state.data || state.saving) return false;
  if (draft && draft.id === id && (!parentId || draft.parentId === parentId)) {
    controls.quickTitle.focus();
    return true;
  }
  if (draft && (controls.quickTitle.value !== draft.originalTitle || draft.changed)) {
    displayError("请先保存或取消底部正在编辑的任务。");
    controls.quickTitle.focus();
    return false;
  }
  const entry = id && state.data.tasks.find(t => t.id === id);
  if (id && !entry) return false;
  draft = {
    id, parentId: entry?.parentId ?? parentId, originalTitle: entry?.title || "",
    dayFrom: entry?.dayFrom ?? state.day, duration: entry?.duration ?? 1,
    dueAt: entry?.dueAt ?? null, showRemaining: entry?.showRemaining !== false,
    remindBefore: entry?.remindBefore ?? null,
  };
  controls.quickTitle.value = draft.originalTitle;
  controls.quickTitle.placeholder = id ? "编辑任务" : "添加任务";
  byId("task-options").hidden = false;
  controls.quickForm.classList.add("open");
  controls.addTask.hidden = !!id;
  updateDraft();
  renderList();
  if (id) controls.taskView.querySelector(".editing")?.scrollIntoView({ block: "nearest" });
  controls.quickTitle.focus();
  if (id) controls.quickTitle.select();
  return true;
}

function editEntry(entry) {
  if (entry.kind === "group") openGroup(entry);
  else beginTask(entry.id);
}

function closeTask() {
  draft = null;
  controls.quickTitle.blur();
  controls.quickTitle.value = "";
  controls.quickTitle.placeholder = "添加任务";
  byId("task-options").hidden = true;
  controls.addTask.hidden = false;
  controls.quickForm.classList.remove("open");
  controls.taskView.querySelector(".editing")?.classList.remove("editing");
  displayError("");
}

controls.quickForm.onsubmit = async e => {
  e.preventDefault();
  if (state.saving || state.loading || !state.data) return;
  const title = controls.quickTitle.value.trim();
  if (!draft || !title) {
    controls.quickTitle.focus();
    return;
  }
  const { id, parentId, dayFrom, duration, dueAt, showRemaining, remindBefore } = draft;
  const action = { type: id ? "update" : "create", id, title, kind: "task", parentId,
    dayFrom, duration, dueAt, showRemaining, remindBefore };
  state.saving = true;
  controls.quickSubmit.disabled = true;
  try {
    const result = await plannerApi.mutate(action);
    const previous = state.data.tasks.find(t => t.id === id);
    closeTask();
    if (parentId) expandAncestors(parentId);
    if (!id) selectTab("pending");
    const jump = !id || (previous && !previous.pausedOn && !previous.completedOn &&
      (previous.dayFrom !== dayFrom || previous.duration !== duration) &&
      (state.day < dayFrom || state.day > dayOffset(dayFrom, duration - 1)));
    await loadDay(jump ? dayFrom : state.day);
    controls.taskView.querySelector(`[data-id="${result}"]`)?.scrollIntoView({ block: "nearest" });
    controls.announcement.textContent = id ? "任务已更新" : "已新增任务";
  } catch (error) {
    displayError(cleanError(error, "任务保存失败。"));
  } finally {
    state.saving = false;
    controls.quickSubmit.disabled = false;
  }
};

function renderSchedule() {
  const duration = byId("duration");
  const days = duration.valueAsNumber;
  const end = Number.isSafeInteger(days) && days > 0 && dayOffset(scheduleStart, days - 1);
  byId("start-date").querySelector("span").textContent = shortDay(scheduleStart, "") + " " + weekday(scheduleStart);
  byId("schedule-end").textContent = end ? shortDay(end, "") + " " + weekday(end) +
    (draft.dueAt ? " " + draft.dueAt.slice(11) : "") : "—";
  duration.setCustomValidity(end ? "" : "请输入有效的持续天数。");
}

function openSchedule() {
  scheduleStart = draft.dayFrom;
  byId("duration").value = draft.duration;
  byId("duration-visible").checked = draft.showRemaining;
  renderSchedule();
  byId("schedule-dialog").showModal();
  byId("duration").select();
}

byId("schedule-form").onsubmit = e => {
  e.preventDefault();
  draft.dayFrom = scheduleStart;
  draft.duration = byId("duration").valueAsNumber;
  draft.showRemaining = byId("duration-visible").checked;
  draft.changed = true;
  if (draft.dueAt) draft.dueAt = dayOffset(scheduleStart, draft.duration - 1) + draft.dueAt.slice(10);
  byId("schedule-dialog").close();
  updateDraft();
  controls.quickTitle.focus();
};

byId("duration").oninput = renderSchedule;
byId("schedule-cancel").onclick = () => byId("schedule-dialog").close();
byId("start-date").onclick = () => openCalendar("start");
byId("quick-parent").onclick = () => openParentPicker();
byId("duration-button").onclick = openSchedule;
byId("deadline-button").onclick = () => openCalendar("due");
byId("cancel-task").onclick = closeTask;
controls.quickTitle.onfocus = () => { if (!draft) beginTask(); };
controls.addTask.onclick = () => beginTask();
controls.addGroup.onclick = () => openGroup();
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("dialog[open]") && draft && !state.saving) closeTask();
});
