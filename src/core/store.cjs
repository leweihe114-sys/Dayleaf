const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const FILE_VERSION = 1;
const MAX_DEPTH = 3;
const DAY_MS = 24 * 60 * 60 * 1000;
const LAST_SUPPORTED_DAY = Date.parse('9999-12-31T00:00:00Z') / DAY_MS;

function dayNumber(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day.startsWith('0000')) {
    throw new Error('请选择有效的日期。');
  }

  // UTC is used only to count civil days. The actual current day is local.
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== day) {
    throw new Error('请选择有效的日期。');
  }
  return date.getTime() / DAY_MS;
}

function localDay(now = new Date()) {
  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function readState(filePath) {
  let contents;
  try {
    contents = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return { version: FILE_VERSION, entries: [] };
    throw error;
  }

  let state;
  try {
    state = JSON.parse(contents);
  } catch (error) {
    throw new Error('无法读取日栖的数据文件。', { cause: error });
  }
  if (state?.version !== FILE_VERSION || !Array.isArray(state.entries)) {
    throw new Error('日栖的数据文件格式不受支持。');
  }
  return state;
}

function writeState(filePath, state) {
  const directory = path.dirname(filePath);
  fs.mkdirSync(directory, { recursive: true });
  const temporaryPath = path.join(directory, `.dayperch-${randomUUID()}.tmp`);
  const descriptor = fs.openSync(temporaryPath, 'wx', 0o600);
  try {
    try {
      fs.writeFileSync(descriptor, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
      fs.fsyncSync(descriptor);
    } finally {
      fs.closeSync(descriptor);
    }
    fs.renameSync(temporaryPath, filePath);
  } catch (error) {
    try {
      fs.unlinkSync(temporaryPath);
    } catch {
      // Keep the original error if a temporary file cannot be removed.
    }
    throw error;
  }
}

function describeEntry({ id, title, kind, parentId }) {
  return { id, title, kind, parentId };
}

function taskIsOpen({ completedOn, pausedOn }) {
  return completedOn === null && pausedOn === null;
}

function scheduledStatus(task, day, ordinal) {
  if (task.completedOn === day) return 'completed';
  if (Object.hasOwn(task.moves, day)) return 'moved';
  if (task.completedOn !== null && day > task.completedOn) return null;
  if (task.pausedOn !== null && day >= task.pausedOn) return null;
  if (task.pauses.some(({ from, until }) => from <= day && day < until)) return null;

  const start = dayNumber(task.dayFrom);
  if (start <= ordinal && ordinal < start + task.duration) return 'pending';
  if (task.resumedDays.includes(day) || Object.values(task.moves).includes(day)) return 'pending';
  return null;
}

const SCHEDULE_FIELDS = ['dayFrom', 'duration', 'dueAt', 'showRemaining', 'remindBefore'];

function scheduleFields(source) {
  const schedule = {};
  for (const key of SCHEDULE_FIELDS) {
    if (source[key] !== undefined) schedule[key] = source[key];
  }
  return schedule;
}

function applySchedule(task, action) {
  Object.assign(task, scheduleFields(action));
  if (action.dueAt === null && action.remindBefore === undefined && task.remindBefore !== undefined) {
    task.remindBefore = null;
  }
  const { dayFrom, duration, dueAt, showRemaining, remindBefore } = task;
  const start = dayNumber(dayFrom);
  if (!Number.isSafeInteger(duration) || duration < 1 || duration > LAST_SUPPORTED_DAY - start + 1) {
    throw new Error('请输入有效的持续天数。');
  }
  if (dueAt != null) {
    if (typeof dueAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(dueAt)) {
      throw new Error('请选择有效的截止时间。');
    }
    if (dayNumber(dueAt.slice(0, 10)) !== start + duration - 1) {
      throw new Error('截止时间必须在排期的最后一天。');
    }
    // Local Date normalizes nonexistent times during a daylight-saving gap.
    if (action.dueAt !== undefined) {
      const date = new Date(dueAt);
      if (localDay(date) !== dueAt.slice(0, 10) || date.getHours() !== Number(dueAt.slice(11, 13))
          || date.getMinutes() !== Number(dueAt.slice(14))) {
        throw new Error('该截止时间在当前时区不存在。');
      }
    }
  }
  if (showRemaining !== undefined && typeof showRemaining !== 'boolean') {
    throw new Error('请选择是否显示剩余时间。');
  }
  if (remindBefore != null && (dueAt == null || ![0, 15, 30, 60].includes(remindBefore))) {
    throw new Error('请先设置截止时间，并选择有效的提醒时间。');
  }
}

function createEntry(entries, action) {
  const { kind, title, parentId = null } = action;
  if (kind !== 'group' && kind !== 'task') throw new Error('请选择有效的类型。');
  if (typeof title !== 'string' || !title.trim()) throw new Error('请输入名称。');

  let depth = 1;
  let ancestorId = parentId;
  while (ancestorId !== null) {
    const parent = entries.find(({ id }) => id === ancestorId);
    if (!parent) throw new Error('找不到所选上级。');
    depth += 1;
    if (depth > MAX_DEPTH) throw new Error('任务和分组最多支持三级。');
    ancestorId = parent.parentId;
  }

  const entry = { id: randomUUID(), title: title.trim(), kind, parentId };
  if (kind === 'group') return entry;

  applySchedule(entry, action);
  return {
    ...entry,
    completedOn: null,
    pausedOn: null,
    pauses: [],
    resumedDays: [],
    moves: {},
  };
}

function requirePending(task, day, ordinal) {
  if (!taskIsOpen(task) || scheduledStatus(task, day, ordinal) !== 'pending') {
    throw new Error('该日期没有可操作的待办。');
  }
}

function updateTask(task, action, today) {
  if (action.type === 'resume') {
    if (task.pausedOn === null) throw new Error('该任务目前没有暂缓。');
    if (task.pausedOn < today) task.pauses.push({ from: task.pausedOn, until: today });
    if (!task.resumedDays.includes(today)) task.resumedDays.push(today);
    task.pausedOn = null;
    return true;
  }

  const day = action.day;
  const ordinal = dayNumber(day);
  switch (action.type) {
    case 'complete':
      if (day > today) throw new Error('未来的待办当天才可以完成。');
      requirePending(task, day, ordinal);
      task.completedOn = day;
      return true;
    case 'reopen':
      if (task.completedOn !== day) throw new Error('该日期没有可撤销的完成记录。');
      task.completedOn = null;
      return true;
    case 'pause':
      requirePending(task, day, ordinal);
      task.pausedOn = today;
      return true;
    case 'moveToToday':
      if (day >= today) throw new Error('只有过去的待办可以移到今天。');
      if (Object.hasOwn(task.moves, day)) return false;
      requirePending(task, day, ordinal);
      task.moves[day] = today;
      return true;
    default:
      throw new Error('无法识别该操作。');
  }
}

function collectDescendants(entries, rootId) {
  const result = new Set([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const entry of entries) {
      if (entry.parentId && result.has(entry.parentId) && !result.has(entry.id)) {
        result.add(entry.id);
        changed = true;
      }
    }
  }
  return result;
}

function subtreeHeight(entries, rootId) {
  let maxChild = 0;
  for (const entry of entries) {
    if (entry.parentId === rootId) {
      const childHeight = subtreeHeight(entries, entry.id);
      if (childHeight > maxChild) maxChild = childHeight;
    }
  }
  return 1 + maxChild;
}

function ancestorDepth(entries, parentId) {
  let depth = 0;
  let current = parentId;
  while (current !== null) {
    const parent = entries.find(({ id }) => id === current);
    if (!parent) throw new Error('找不到所选上级。');
    depth += 1;
    if (depth >= MAX_DEPTH) throw new Error('任务和分组最多支持三级。');
    current = parent.parentId;
  }
  return depth;
}

function updateEntry(entries, action) {
  const entry = entries.find(({ id }) => id === action.id);
  if (!entry) throw new Error('找不到所选项目。');

  const nextTitle = action.title !== undefined ? action.title : entry.title;
  if (typeof nextTitle !== 'string' || !nextTitle.trim()) {
    throw new Error('请输入名称。');
  }

  const nextParentId = action.parentId !== undefined ? (action.parentId || null) : entry.parentId;
  if (nextParentId !== entry.parentId) {
    if (nextParentId !== null) {
      const descendants = collectDescendants(entries, entry.id);
      if (descendants.has(nextParentId)) {
        throw new Error('不能将项目移到自身或子项下。');
      }
    }
    const above = ancestorDepth(entries, nextParentId);
    const height = subtreeHeight(entries, entry.id);
    if (above + height > MAX_DEPTH) {
      throw new Error('任务和分组最多支持三级。');
    }
  }

  if (entry.kind === 'task') applySchedule(entry, action);
  entry.title = nextTitle.trim();
  entry.parentId = nextParentId;
  return entry.id;
}

function deleteEntry(entries, id) {
  if (!entries.some((entry) => entry.id === id)) {
    throw new Error('找不到所选项目。');
  }
  const toDelete = collectDescendants(entries, id);
  return entries.filter((entry) => !toDelete.has(entry.id));
}

// Dissolve one group without touching task history, IDs or deeper relationships.
function ungroup(entries, id) {
  const group = entries.find(entry => entry.id === id && entry.kind === 'group');
  if (!group) throw new Error('找不到所选分组。');
  for (const entry of entries) {
    if (entry.parentId === id) entry.parentId = group.parentId;
  }
  return entries.filter(entry => entry.id !== id);
}

// Include every task below each task, even across groups or outside the viewed day.
function taskDescendants(entries) {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const descendants = new Map();
  for (const task of entries) {
    if (task.kind !== 'task') continue;
    let parent = byId.get(task.parentId);
    for (let depth = 1; parent && depth < MAX_DEPTH; depth += 1) {
      if (parent.kind === 'task') {
        if (!descendants.has(parent.id)) descendants.set(parent.id, []);
        descendants.get(parent.id).push(task);
      }
      parent = byId.get(parent.parentId);
    }
  }
  return descendants;
}

// Derived completions never overwrite a manual completion or change v1 history.
// Each open intermediate task follows its descendants, already in the same list.
function automaticCompletion(task, descendants, today) {
  if (!taskIsOpen(task)) return null;
  let latest = null;
  for (const child of descendants.get(task.id) ?? []) {
    if (child.pausedOn !== null) return null;
    if (child.completedOn === null) {
      if (!descendants.has(child.id)) return null;
      continue;
    }
    if (child.completedOn > today) return null;
    if (latest === null || child.completedOn > latest) latest = child.completedOn;
  }
  return latest;
}

function countPending({ items, parents }) {
  const descendants = taskDescendants(parents);
  return items.filter((item) => item.kind === 'task' && item.status === 'pending'
    && item.actionable && !descendants.has(item.id)).length;
}

function createStore(filePath) {
  const dataPath = path.resolve(filePath);

  function getDay(day) {
    const ordinal = dayNumber(day);
    const today = localDay();
    const { entries } = readState(dataPath);
    const descendants = taskDescendants(entries);
    const items = [];
    const tasks = [];

    for (const entry of entries) {
      if (entry.kind !== 'task') continue;
      const completedOn = automaticCompletion(entry, descendants, today);
      const task = { dueAt: null, showRemaining: true, remindBefore: null, ...entry };
      if (completedOn) {
        task.completedOn = completedOn;
        task.autoCompleted = true;
      }
      tasks.push(task);
      const { pausedOn, moves } = task;
      const row = { ...describeEntry(entry), ...scheduleFields(entry) };
      const status = scheduledStatus(task, day, ordinal);

      if (status) {
        const actionable = status === 'pending' && taskIsOpen(task);
        const item = { ...row, status, actionable, canMove: actionable && day < today };
        if (status === 'completed' && task.autoCompleted) item.autoCompleted = true;
        if (status === 'moved') item.movedTo = moves[day];
        items.push(item);
      }

      if (pausedOn !== null) {
        items.push({ ...row, status: 'paused', actionable: false, canMove: false });
      }
    }

    return { day, today, items, tasks, parents: entries.map(describeEntry) };
  }

  function mutate(action) {
    if (!action || typeof action !== 'object') throw new Error('无法识别该操作。');
    const state = readState(dataPath);

    if (action.type === 'create') {
      const entry = createEntry(state.entries, action);
      state.entries.push(entry);
      writeState(dataPath, state);
      return entry.id;
    }

    if (action.type === 'update') {
      const id = updateEntry(state.entries, action);
      writeState(dataPath, state);
      return id;
    }

    if (action.type === 'delete' || action.type === 'ungroup') {
      state.entries = action.type === 'ungroup'
        ? ungroup(state.entries, action.id)
        : deleteEntry(state.entries, action.id);
      writeState(dataPath, state);
      return action.id;
    }

    const task = state.entries.find(({ id, kind }) => kind === 'task' && id === action.id);
    if (!task) throw new Error('找不到所选任务。');
    const today = localDay();
    if (automaticCompletion(task, taskDescendants(state.entries), today)) {
      throw new Error('该任务已自动完成，请先撤销子任务的完成记录。');
    }
    if (updateTask(task, action, today)) writeState(dataPath, state);
    return task.id;
  }

  return { getDay, mutate };
}

module.exports = { createStore, countPending };
