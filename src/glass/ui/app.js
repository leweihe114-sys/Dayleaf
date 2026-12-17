'use strict';
const role = new URLSearchParams(location.search).get('role'),
  api = window.glass,
  send = api.command,
  initial = api.read();
document.body.dataset.role = role;
let revision = initial.revision,
  isPinned = initial.pinned;
const defs = [
  'M12 10H43C75 10 92 25 92 49C92 74 74 90 44 90H12V10ZM31 68C30 39 41 29 72 29C72 60 62 71 37 71L58 43Z',
];
function svg(path, w = 36, c = 'currentColor', app = false) {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    w +
    '" height="' +
    w +
    '" viewBox="0 0 100 100" fill="' +
    c +
    '">' +
    (app
      ? '<rect width="100" height="100" rx="23" fill="#19334B"/><g transform="translate(12 12) scale(.76)">'
      : '') +
    '<path fill-rule="evenodd" d="' +
    path +
    '"/>' +
    (app ? '</g>' : '') +
    '</svg>'
  );
}
function word(v = 0, width = 136, c = 'currentColor') {
  let cn = v === 2;
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" viewBox="' +
    (cn ? '0 0 126 62' : '0 0 261 75') +
    '" fill="none" stroke="' +
    c +
    '" stroke-width="' +
    [7.7, 4.5, 4.1][v] +
    '" stroke-linecap="' +
    (v === 1 ? 'square' : 'round') +
    '" stroke-linejoin="round">' +
    (cn
      ? '<path d="M10 55V9H48V54H10M11 31H39M69 20H87M79 6V56M77 22Q74 35 64 44M79 25L88 34M90 10H120M92 56V23H119V54H92M100 11V24Q100 36 95 39M110 10V32Q110 37 118 37"/>'
      : '<g ' +
        (v === 1 ? 'transform="translate(9 0) skewX(-7)"' : '') +
        '><path d="M7 55V10H21C51 10 51 55 21 55Z"/><path transform="translate(5 0)" d="M80 25V55M80 40A15 15 0 1 1 50 40A15 15 0 1 1 80 40M91 25L104 54M118 25L103 60Q99 70 90 68M131 8V49Q131 55 136 55" /><path transform="translate(6 0)" d="M146 40H174C174 20 146 19 146 40C146 56 161 60 172 51" /><path transform="translate(9 0)" d="M212 25V55M212 40A15 15 0 1 1 182 40A15 15 0 1 1 212 40M229 55V23Q229 8 243 10M222 26H240"/>' +
        (v === 1 ? '<path d="M2 10H14M2 55H14M78 55H90M130 8H136M232 55H244"/>' : '') +
        '</g>') +
    '</svg>'
  );
}
const paths = {
  deadline: 'M5 21V4Q9 1 14 4Q17 6 20 4V14Q17 16 14 14Q9 11 5 14',
  habit: 'M4 10C4 2 16 0 20 8M20 4V9H15M20 14C20 22 8 24 4 16M4 20V15H9M9 13L11 15L15 10',
  range: 'M4 8V5H20V8M8 3V7M16 3V7M4 10V17Q4 20 7 20H17Q20 20 20 17V10ZM8 15H16',
  pin: 'M9 4H19M11 4L9 11L5 14H19L15 11L17 4M12 14V21',
  expand: 'M4 10V4H10M14 20H20V14M5 5L10 10M19 19L14 14',
  history: 'M3 6V11H8M3 11A9 9 0 1 1 5 18M12 7V12L16 14',
  plus: 'M4 12H20M12 4V20',
  clock: 'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L16 14',
  left: 'M15 6L9 12L15 18',
  right: 'M9 6L15 12L9 18',
  enter: 'M20 5V13H5M10 8L5 13L10 18',
  down: 'M6 9L12 15L18 9',
  check: 'M4 12L10 18L21 6',
  more: 'M5 12h.1M12 12h.1M19 12h.1',
  leaf: 'M4 19Q1 4 20 4Q21 22 4 19ZM4 19L14 10',
};
function icon(n, w = 20, col = 'currentColor') {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="' +
    w +
    '" height="' +
    w +
    '" fill="none" stroke="' +
    col +
    '" stroke-width="' +
    (n === 'more' ? 3.3 : 1.8) +
    '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[n] +
    '"/></svg>'
  );
}
function custom(j, w, c = 'currentColor') {
  if (j === 2) return word(0, w, c);
  if (j === 5) return word(2, w * 0.51, c);
  return word(0, w, c)
    .replace('stroke-width="7.7"', 'stroke-width="6.8"')
    .replace('M7 55V10H21C51 10 51 55 21 55Z', 'M7 55V10H20A22.5 22.5 0 0 1 20 55Z')
    .replace('M91 25L104 54M118 25L103 60Q99 70 90 68', 'M91 25L104 53M118 25L103 59Q99 68 87 68')
    .replace('M131 8V49Q131 55 136 55', 'M131 9V47Q131 54 138 54')
    .replace('M229 55V23Q229 8 243 10M222 26H240', 'M229 55V27Q229 9 246 9M223 26H242')
    .replace('stroke-linecap="round"', 'stroke-linecap="butt"');
}
paths.monthView =
  'M4 6Q4 5 6 5H18Q20 5 20 7V18Q20 20 18 20H6Q4 20 4 18ZM8 3V7M16 3V7M4 10H20M8 14h.2M12 14h.2M16 14h.2M8 17h.2M12 17h.2';
paths.weekView = 'M4 6Q4 5 6 5H18Q20 5 20 7V18Q20 20 18 20H6Q4 20 4 18ZM8 3V7M16 3V7M4 10H20M8 14H16';
paths.sun =
  'M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.5 6.5M17.5 17.5L19 19M5 19L6.5 17.5M17.5 6.5L19 5';
paths.moon = 'M20 14A9 9 0 0 1 10 4A8.5 8.5 0 1 0 20 14Z';
const $ = (s) => document.querySelector(s),
  main = $('main'),
  modal = $('dialog'),
  toast = $('#toast'),
  pad = (n) => String(n).padStart(2, '0'),
  iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()),
  dt = (s) => new Date(s + 'T12:00'),
  shift = (s, n) => {
    let d = dt(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  },
  diff = (a, b) => Math.round((dt(b) - dt(a)) / 86400000),
  today = () => iso(new Date()),
  md = (s) => +s.slice(5, 7) + ' 月 ' + +s.slice(8) + ' 日',
  wd = (s) => '日一二三四五六'[dt(s).getDay()],
  esc = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;'),
  uid = () => crypto.randomUUID(),
  seq = (n) => Array.from({ length: n }, (_, i) => i),
  btn = (a, t, c = '', h = '') =>
    '<button type=button data-a="' +
    a +
    '" class="' +
    c +
    '" ' +
    (h ? 'title="' + h + '" aria-label="' + h + '"' : '') +
    '>' +
    t +
    '</button>',
  ic = (a, k, h) => btn(a, icon(k, 18), 'dots', h),
  types = ['普通', '截止', '持续', '习惯'],
  icons = ['check', 'deadline', 'range', 'habit'],
  key = 'glass';
let day = today(),
  mode = 0,
  draft = '',
  undo,
  tm,
  cache = {},
  state;
const holidays = {},
  terms = {};
for (let [s, n] of [
  ['01-01', 3],
  ['02-15', 9],
  ['04-04', 3],
  ['05-01', 5],
  ['06-19', 3],
  ['09-25', 3],
  ['10-01', 7],
])
  for (let i of seq(n)) holidays[shift('2026-' + s, i)] = '休';
for (let d of ['01-04', '02-14', '02-28', '05-09', '09-20', '10-10']) holidays['2026-' + d] = '班';
'小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'
  .split(' ')
  .forEach(
    (x, i) =>
      (terms[
        '2026-' +
          pad(1 + (i >> 1)) +
          '-' +
          pad([5, 20, 4, 18, 5, 20, 5, 20, 5, 21, 5, 21, 7, 23, 7, 23, 7, 23, 8, 23, 7, 22, 7, 22][i])
      ] = x),
  );
const lunarFmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { day: 'numeric', month: 'long' });
function lunar(s) {
  if (terms[s]) return terms[s];
  let a = lunarFmt.formatToParts(dt(s)),
    d = parseInt(a.find((t) => t.type == 'day').value);
  return d === 1
    ? a.find((t) => t.type == 'month').value
    : d === 30
      ? '三十'
      : d === 20
        ? '二十'
        : ['初', '十', '廿'][Math.floor((d - 1) / 10)] + '一二三四五六七八九十'[(d - 1) % 10];
}
state = initial.data;
function save() {
  const r = api.write(revision, state);
  if (!r) throw Error('窗口未连接');
  revision = r.revision;
  if (r.error) {
    state = r.data;
    undo = peakUndo = null;
    draw();
    if (role === 'peek') reportPeek('保存失败，请重试', false);
    else message('保存失败 · ' + r.error);
    throw Error(r.error);
  }
}
function message(t, u = false) {
  clearTimeout(tm);
  toast.innerHTML = esc(t) + (u ? btn('undo', '撤销') : '');
  toast.hidden = false;
  tm = setTimeout(() => (toast.hidden = true), 4500);
}
let undoDay;
function commit(fn, t) {
  peakUndo = null;
  $('#undoPeek').hidden = true;
  undoDay = day;
  undo = structuredClone(state);
  fn();
  modal.close();
  draw();
  message(t, true);
  save();
}
const done = (t, s) => t.done.includes(t.k < 2 ? t.start : s),
  sleep = (t) => t.until && (t.until === 'manual' || Date.parse(t.until) > Date.now()),
  due = (t) => Date.parse(t.end + 'T' + (t.time || '23:59')),
  color = (t) =>
    t.k === 1
      ? due(t) - Date.now() < 86400000
        ? 'r'
        : due(t) - Date.now() < 259200000
          ? 'o'
          : 'b'
      : t.k >= 2
        ? 'g'
        : 'b',
  priority = (t) => (t.k === 1 ? due(t) : t.k === 3 ? 9e15 : 8e15);
for (let [s, n] of [
  ['01-01', 3],
  ['02-05', 9],
  ['04-03', 3],
  ['05-01', 5],
  ['06-09', 1],
  ['09-15', 1],
  ['10-01', 7],
])
  for (let i of seq(n)) holidays[shift('2027-' + s, i)] = '休';
for (let d of ['01-31', '02-14', '05-08', '09-26', '10-09']) holidays['2027-' + d] = '班';
const business = (s) => holidays[s] === '班' || (!holidays[s] && ![0, 6].includes(dt(s).getDay())),
  known = (s) => /^202[67]-/.test(s),
  weekIndex = (s) => (dt(s).getDay() + 6) % 7;
function occurs(t, s) {
  if (s < t.start || (t.k === 2 && s > t.end)) return false;
  let r = t.rule || 0,
    n = t.every || 1;
  if (r === 1) return business(s);
  if (t.skip && !business(s)) return false;
  if (!r) return diff(t.start, s) % n === 0;
  if (r === 2)
    return (
      t.days.includes(weekIndex(s)) && Math.floor((diff(t.start, s) + weekIndex(t.start)) / 7) % n === 0
    );
  let d = dt(s),
    a = dt(t.start),
    last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return (
    ((d.getFullYear() - a.getFullYear()) * 12 + d.getMonth() - a.getMonth()) % n === 0 &&
    d.getDate() === (t.num === 0 ? last : t.clamp ? Math.min(t.num, last) : t.num)
  );
}
function upcoming(t, from, count = 5) {
  let out = [],
    s = from > t.start ? from : t.start;
  if (!s || (t.rule === 2 && !t.days.length)) return [];
  for (let i = 0; i < 3661 && out.length < count && s.length === 10; i++, s = shift(s, 1)) {
    if (t.k === 2 && s > t.end) break;
    if (occurs(t, s)) out.push(s);
  }
  return out;
}
function ruleName(t) {
  let n = t.every || 1,
    r = t.rule || 0;
  return r === 1
    ? '工作日'
    : '每' +
        (n > 1 ? n : '') +
        ['天', '', '周', '月'][r] +
        (r === 2
          ? t.days.map((j) => '一二三四五六日'[j]).join('、')
          : r === 3
            ? t.num
              ? t.num + ' 日'
              : '末'
            : '') +
        (t.skip ? ' · 仅工作日' : '');
}
function opts(id, values, v) {
  return (
    '<select id="' +
    id +
    '">' +
    values
      .map(
        ([k, x]) => '<option value="' + k + '" ' + (+v === k ? 'selected' : '') + '>' + x + '</option>',
      )
      .join('') +
    '</select>'
  );
}
function rulesUI() {
  let t = edit,
    r = t.rule || 0;
  return (
    '<div class=rules>' +
    tabs(['按天', '工作日', '按周', '按月'], r, 'rule') +
    (r === 1
      ? '<p class=hint>节假日休息，调休上班日照常安排。</p>'
      : '<label class=bt>重复间隔' +
        opts(
          'every',
          seq(12).map((i) => [i + 1, '每 ' + (i + 1) + ' ' + ['天', '', '周', '个月'][r]]),
          t.every || 1,
        ) +
        '</label>') +
    (r === 2
      ? '<div class=weekset>' +
        [...'一二三四五六日']
          .map((x, i) => btn('weekday:' + i, x, t.days.includes(i) ? 'chosen' : '', '周' + x))
          .join('') +
        '</div>'
      : '') +
    (r === 3
      ? '<label class=bt>每月日期' +
        opts('num', [[0, '最后一天'], ...seq(31).map((i) => [i + 1, i + 1 + ' 日'])], t.num) +
        '</label>' +
        (t.num > 28
          ? '<label class=bt>当月没有这一天' +
            opts(
              'clamp',
              [
                [0, '跳过该月'],
                [1, '改为月末'],
              ],
              +!!t.clamp,
            ) +
            '</label>'
          : '')
      : '') +
    (r === 1
      ? ''
      : '<label class=bt>跳过休息日<input id=skip type=checkbox ' +
        (t.skip ? 'checked' : '') +
        '></label>') +
    '</div>'
  );
}
function preview() {
  let t = edit,
    dates = upcoming(t, t.start),
    empty = !dates.length;
  $('#calc').innerHTML =
    '<div class="notice preview">' +
    (empty
      ? t.rule === 2 && !t.days.length
        ? '请选择至少一个星期。'
        : '这段时间没有符合规则的日期，请调整。'
      : '<div class=bt><b>从开始日算起</b><span>' +
        ruleName(t) +
        '</span></div><div class=nextdates>' +
        dates
          .map(
            (d) =>
              '<div title="' +
              d +
              '">' +
              +d.slice(5, 7) +
              '/' +
              +d.slice(-2) +
              '<small>周' +
              wd(d) +
              (holidays[d] ? ' · ' + holidays[d] : '') +
              '</small></div>',
          )
          .join('') +
        '</div>') +
    ((t.rule === 1 || t.skip) &&
    (!known(t.start) || dates.some((d) => !known(d)) || t.k === 3 || !known(t.end))
      ? '<div class=estimate>2026、2027 年按调休表，其他年份按周一至周五估算。</div>'
      : '') +
    '</div>';
}
function rrinit(t) {
  t.rule ??= 0;
  t.days ??= [weekIndex(t.start)];
  t.num ??= +t.start.slice(-2);
  t.every ??= 1;
}
function list(s) {
  return state.tasks
    .filter(
      (t) =>
        !sleep(t) &&
        ((t.k >= 2 ? occurs(t, s) : s >= t.start && s <= t.end) ||
          (t.k === 1 && s === today() && s > t.end && (!done(t, s) || t.completedOn === s))),
    )
    .sort((a, b) => priority(a) - priority(b));
}
function counter(t) {
  let n = due(t) - Date.now();
  return n < 0
    ? '已逾期'
    : n < 36e5
      ? '剩 ' + Math.ceil(n / 6e4) + ' 分钟'
      : n < 864e5
        ? '剩 ' + Math.floor(n / 36e5) + ' 小时'
        : '剩 ' + diff(today(), t.end) + ' 天';
}
function label(t) {
  if (t.k < 2) return t.k ? counter(t) : '待办';
  return t.k === 2
    ? +t.end.slice(5, 7) + '/' + +t.end.slice(-2) + ' 结束'
    : t.done.length
      ? '已做 ' + t.done.length + ' 次'
      : '周期';
}
function row(t) {
  let ok = done(t, day);
  return (
    '<div class="t ' +
    (ok ? 'done ' : '') +
    color(t) +
    '">' +
    btn('edit:' + t.id, icon(t.k >= 2 ? 'habit' : icons[t.k], 18), 'ico', '编辑任务') +
    btn(
      'edit:' + t.id,
      '<strong>' +
        esc(t.name) +
        '</strong><small>' +
        [
          '普通任务',
          (t.end === today() ? '今天' : t.end === shift(today(), 1) ? '明天' : md(t.end)) +
            ' ' +
            t.time +
            ' 截止',
          t.k >= 2 ? ruleName(t) : '',
          t.k >= 2 ? ruleName(t) : '',
        ][t.k] +
        '</small>',
      'grow',
    ) +
    (ok ? '' : '<em>' + label(t) + '</em>') +
    btn(
      'done:' + t.id,
      '<i>' + (ok ? icon('check', 14) : '') + '</i>',
      'tick',
      ok ? '取消完成' : '完成任务',
    ) +
    ic('more:' + t.id, 'more', '任务操作') +
    '</div>'
  );
}

const tabs = (arr, i, a) =>
  '<div class=tabs>' +
  arr.map((x, j) => btn(a + ':' + j, x, i === j ? 'active' : '')).join('') +
  '</div>';
let onlyDue = false;
let pick,
  moveTask,
  quietOnly = true,
  aim,
  baseMonth,
  offer;
function dayInfo(s) {
  let items = list(s).filter((t) => !done(t, s) && t.id !== moveTask?.id);
  let ends = items.filter((t) => t.k === 1 && t.end === s);
  return { s, items, ends };
}
function chooseDate(type, t) {
  aim = type;
  moveTask = t;
  pick = type === 'jump' ? day : day < today() ? today() : day;
  baseMonth = pick.slice(0, 7) + '-01';
  quietOnly = true;
  showDays(type !== 'jump');
}
function showDays(recommend = false) {
  let start = day > today() ? day : today(),
    startM = start.slice(0, 7) + '-01';
  if (recommend) baseMonth = startM;
  let first = shift(baseMonth, -weekIndex(baseMonth)),
    end = shift(baseMonth, 32).slice(0, 7) + '-01',
    n = 7 * Math.ceil(diff(first, end) / 7);
  let choices = seq(14)
    .map((i) => shift(start, i))
    .filter((s) => s !== moveTask?.start && (!quietOnly || business(s)))
    .map(dayInfo);
  offer = choices.sort((a, b) => a.ends.length - b.ends.length || a.items.length - b.items.length)[0];
  if (recommend && offer) {
    pick = offer.s;
    baseMonth = pick.slice(0, 7) + '-01';
    return showDays();
  }
  let outside = pick.slice(0, 7) !== baseMonth.slice(0, 7);
  let cur = dayInfo(pick),
    jump = aim === 'jump',
    task = moveTask?.name || draft.trim();
  let cal = seq(n)
    .map((i) => {
      let s = shift(first, i),
        z = dayInfo(s),
        tag = holidays[s] || '',
        off = s.slice(0, 7) !== baseMonth.slice(0, 7),
        blocked = !jump && s < today();
      return (
        '<button type=button ' +
        (blocked ? 'disabled ' : '') +
        'data-a="pick:' +
        s +
        '" class="slot ' +
        (s === pick ? 'sel ' : '') +
        (off ? 'off ' : '') +
        (s === today() ? 'now ' : '') +
        (!business(s) ? 'restday ' : '') +
        '" title="' +
        md(s) +
        ' · ' +
        z.items.length +
        ' 项待办，' +
        z.ends.length +
        ' 项截止">' +
        +s.slice(-2) +
        '<sup>' +
        tag +
        '</sup><div class="load ' +
        (z.ends.length ? 'urgent' : '') +
        '">' +
        seq(Math.min(z.items.length, 4))
          .map((j) => '<i></i>')
          .join('') +
        '</div></button>'
      );
    })
    .join('');
  let preview = cur.items
    .slice()
    .sort((a, b) => Number(b.k === 1 && b.end === pick) - Number(a.k === 1 && a.end === pick))
    .map((t) => '<div class="sample ' + color(t) + '">' + icon(icons[t.k], 14) + esc(t.name) + '</div>')
    .join('');
  let hint = jump
    ? ''
    : '<div class="bt suggestions">' +
      btn(
        'best',
        icon('leaf', 16) +
          (offer ? '建议 ' + md(offer.s) + ' · ' + offer.items.length + ' 项待办' : '没有匹配日期'),
        'accent',
      ) +
      btn('business', (quietOnly ? '✓ ' : '') + '只推荐工作日', quietOnly ? 'active' : '') +
      '</div>';
  openBox(
    jump ? '跳到日期' : moveTask ? '重新安排' : '找空档',
    (!jump ? '<div class=subject>' + esc(task || '选择更轻松的一天') + '</div>' : '') +
      hint +
      '<div class="bt datepick"><b>' +
      baseMonth.slice(0, 4) +
      ' 年 ' +
      +baseMonth.slice(5, 7) +
      ' 月</b><div class=row>' +
      ic('earlier', 'left', '上个月') +
      btn('now', '今天', 'chip') +
      ic('laterMonth', 'right', '下个月') +
      '</div></div><div class=days>' +
      [...'一二三四五六日'].map((d) => '<div>' + d + '</div>').join('') +
      '</div><div class=monthslots>' +
      cal +
      '</div><div class="bt slotkey"><span>每点一项，最多四点</span><span class=hot>红点表示有任务截止</span></div>' +
      (jump
        ? ''
        : outside
          ? '<div class=notice>点选上方日期，查看当天安排。</div>'
          : '<div class=overview><div class=bt><b>' +
            md(pick) +
            '　周' +
            wd(pick) +
            '</b><span>' +
            cur.items.length +
            ' 项待办　' +
            cur.ends.length +
            ' 项截止</span></div>' +
            (preview ? '<div class=samplebox>' + preview + '</div>' : '') +
            '</div><p class=hint>从 ' +
            md(start) +
            ' 起比较 14 天，优先选截止项少的日子，再看待办数量。未计算任务时长。' +
            (!known(start) || !known(shift(start, 13)) ? ' 调休表外按周一至周五估算。' : '') +
            '</p>' +
            btn('assign', task ? '安排到 ' + md(pick) : '查看 ' + md(pick), 'primary')),
  );
}
function useDay(s) {
  day = s;
  modal.close();
  draw();
}
function place() {
  if (pick < today()) return;
  if (moveTask) {
    let t = moveTask;
    return commit(
      () => {
        day = pick;
        t.start = t.end = pick;
      },
      '已移至 ' + md(pick),
    );
  }
  useDay(pick);
  if (draft.trim()) quick();
}

function calendar() {
  let first = mode ? day.slice(0, 8) + '01' : day,
    begin = shift(first, -((dt(first).getDay() + 6) % 7)),
    count = mode
      ? Math.ceil((diff(begin, first) + new Date(+day.slice(0, 4), +day.slice(5, 7), 0).getDate()) / 7) *
        7
      : 7;
  let cells = seq(count)
    .map((i) => {
      let s = shift(begin, i),
        all = list(s)
          .filter((t) => !mode || !onlyDue || (t.k === 1 && t.end === s))
          .sort((a, b) => Number(b.k === 1 && b.end === s) - Number(a.k === 1 && a.end === s)),
        pending = all.filter((t) => !done(t, s)),
        num = +s.slice(-2),
        tag = (state.rest && holidays[s]) || '',
        cls = (s === day ? ' sel' : '') + (mode && s.slice(0, 7) !== day.slice(0, 7) ? ' off' : ''),
        to = 'day:' + s,
        mark = '<span class="' + (s === today() ? 'today' : '') + '">' + num + '</span>',
        p = all.length ? (1 - pending.length / all.length) * 100 : 0;
      if (!mode)
        return btn(
          to,
          (pending.some((t) => t.k === 1 && t.end === s)
            ? '<u class=urgentmark title="当天有截止任务"></u>'
            : '') +
            wd(s) +
            '<div class=ring><svg width=39 height=39><circle cx="19.5" cy="19.5" r="17" fill="none" stroke="var(--line)" stroke-width="2"/><circle cx="19.5" cy="19.5" r="17" fill="none" stroke="var(--a)" stroke-width="2.5" pathLength="100" stroke-dasharray="' +
            p +
            ' 100"/></svg>' +
            num +
            '</div><small class="' +
            (tag === '班' ? 'o' : 'g') +
            '">' +
            (tag || (s === today() ? '今天' : pending.length ? pending.length + ' 项' : '')) +
            '</small>',
          cls,
          md(s) + ' 已完成 ' + (all.length - pending.length) + ' / ' + all.length,
        );

      return btn(
        to,
        '<div class=bt><div><b class="' +
          (s === today() ? 'today' : '') +
          '">' +
          num +
          '</b><small>' +
          (state.lunar ? lunar(s) : '') +
          '</small></div><span>' +
          tag +
          (all.length > 3 ? ' +' + (all.length - 3) : '') +
          '</span></div>' +
          pending
            .concat(all.filter((t) => done(t, s)))
            .slice(0, 3)
            .map(
              (t) =>
                '<div class="event ' +
                (done(t, s) ? 'past ' : '') +
                color(t) +
                '">' +
                (t.k === 1 && t.end === s ? '⚑ ' : '') +
                esc(t.name) +
                '</div>',
            )
            .join(''),
        'cell' + cls,
        md(s) + ' · ' + pending.length + ' 项待办',
      );
    })
    .join('');
  let nav =
      '<div class=row>' +
      ic('prev', 'left', mode ? '上个月' : '上一周') +
      btn(
        'swap',
        icon(mode ? 'weekView' : 'monthView', 16) + (mode ? '单周' : '月历规划'),
        'chip swap',
        mode ? '返回单周' : '打开月历规划',
      ) +
      ic('next', 'right', mode ? '下个月' : '下一周') +
      '</div>',
    title = mode
      ? day.slice(0, 4) + ' 年 ' + +day.slice(5, 7) + ' 月'
      : day === today()
        ? '今天'
        : md(day);
  return (
    '<div class="bt bar">' +
    btn(
      'jump',
      '<b>' +
        title +
        '</b><small>' +
        (!mode ? (day === today() ? md(day) + '　' : '') + '周' + wd(day) : '') +
        '</small>' +
        icon('down', 15),
      'datejump',
      '跳到日期',
    ) +
    (mode === 2
      ? '<div>' +
        btn('dueOnly', (onlyDue ? '✓ ' : '') + '只看截止', onlyDue ? 'active filter' : 'filter') +
        btn('lunar', (state.lunar ? '✓ ' : '') + '农历', state.lunar ? 'active filter' : 'filter') +
        btn('rest', (state.rest ? '✓ ' : '') + '休 / 班', state.rest ? 'active filter' : 'filter') +
        '</div>'
      : '') +
    nav +
    '</div>' +
    (mode
      ? '<div class=days>' + [...'一二三四五六日'].map((d) => '<div>' + d + '</div>').join('') + '</div>'
      : '') +
    '<div class="' +
    ['strip', 'mini', 'grid'][mode] +
    '">' +
    cells +
    '</div>' +
    (mode
      ? '<div class="bt legend">' +
        (onlyDue ? ['24 小时内', '3 天内', '更晚截止'] : ['24 小时内', '3 天内', '一般任务', '周期任务'])
          .map((n, i) => '<div><i class="' + 'robg'[i] + '"></i>' + n + '</div>')
          .join('') +
        '</div>'
      : '')
  );
}
function draw() {
  if (role === 'ball') return ballUpdate();
  if (role === 'peek') return renderPeek();
  send('wide', mode === 2);
  state.dark = glassPick.dark;
  document.body.classList.toggle('dark', temp?.dark ?? state.dark);
  main.className = 'glass ' + (state.horizontal ? 'land ' : '') + ['week', 'month', 'wide'][mode];
  let arr = list(day),
    pending = arr.filter((t) => !done(t, day)),
    focus = state.tasks
      .filter((t) => t.k === 1 && !sleep(t) && !done(t, day) && t.end >= (day > today() ? day : today()))
      .sort((a, b) => due(a) - due(b))[0];
  let header =
    '<div class="head bt"><div class=brand>' +
    svg(defs[0], 29, 'var(--a)') +
    custom(3, 88) +
    '</div>' +
    '<div class=tools>' +
    (mode === 2 ? btn('layout', state.horizontal ? '上下排' : '左右排', 'layout chip') : '') +
    btn('pin', icon('pin', 17), isPinned ? 'active dots' : 'dots', '置顶') +
    ic('history', 'history', '历史记录') +
    btn('theme', icon(state.dark ? 'sun' : 'moon', 18), 'dots', '切换深浅主题') +
    ic('settings', 'more', '设置') +
    btn('hide', '－', 'dots', '收起') +
    '</div></div>';
  let panel =
    (mode === 2
      ? '<div class="bt bar"><h2>' +
        md(day) +
        '</h2><small>周' +
        wd(day) +
        '　' +
        lunar(day) +
        '</small></div>'
      : '') +
    '<div class="bt progress"><strong>' +
    (mode && onlyDue ? '全部' : '') +
    '待办 ' +
    pending.length +
    ' 项</strong>' +
    btn('history', '已完成 ' + (arr.length - pending.length) + ' / ' + arr.length) +
    '</div><div class=list>' +
    (pending
      .concat(arr.filter((t) => done(t, day)).sort((a, b) => (a.order || 0) - (b.order || 0)))
      .map(row)
      .join('') || '<div class=empty>' + icon('leaf', 24) + '这一天没有待办</div>') +
    '</div>' +
    (mode === 2 && focus && !onlyDue
      ? btn(
          'edit:' + focus.id,
          icon('deadline', 15) +
            esc(focus.name.slice(0, 10)) +
            '　' +
            md(focus.end) +
            ' · ' +
            work(day > today() ? day : today(), focus.end) +
            ' 工作日',
          'hint accent',
        )
      : '') +
    '<div class=add>' +
    ic('new', 'plus', '选择任务类型') +
    '<input id=quick aria-label="快速添加" maxlength=80 placeholder="写下任务，回车保存" value="' +
    esc(draft) +
    '">' +
    ic('save', 'enter', '快速保存') +
    '</div><div class="bt foot">' +
    btn('deadline', icon('deadline', 15) + '设为截止 · ' + md(day)) +
    btn('free', icon('leaf', 15) + ' 找空档', 'free') +
    (day !== today() ? btn('today', '回到今天') : btn('repeatNew', icon('habit', 15) + ' 周期任务')) +
    '</div>';
  main.innerHTML =
    header +
    (mode === 2
      ? '<div class=split><div>' + calendar() + '</div><div class=schedule>' + panel + '</div></div>'
      : calendar() + panel);
  main.prepend(snow);
}
function work(a, b) {
  let n = 0;
  for (let i = 0; i <= diff(a, b); i++) {
    let d = shift(a, i);
    if (holidays[d] === '班' || (!holidays[d] && ![0, 6].includes(dt(d).getDay()))) n++;
  }
  return n;
}
function openBox(name, content) {
  toast.hidden = true;
  modal.innerHTML =
    '<div class=bt><h2>' + esc(name) + '</h2>' + btn('close', '✕', '', '关闭') + '</div>' + content;
  if (!modal.open) modal.showModal();
}
const line = (a, t, b = '›') => btn(a, t + '<small>' + b + '</small>', 'line'),
  field = (l, id, v, type = 'date') =>
    '<label class=bt>' +
    l +
    '<input required type="' +
    type +
    '" id="' +
    id +
    '" value="' +
    v +
    '"></label>';
let edit;
function editor(t, k) {
  editingExisting = !!t;
  edit = t
    ? structuredClone(t)
    : {
        id: uid(),
        name: draft,
        k,
        start: k === 1 && day > today() ? today() : day,
        end: day,
        time: '18:00',
        done: [],
        rem: 0,
      };
  openBox(
    t ? '编辑任务' : '新建任务',
    '<form><input id=title maxlength=80 required placeholder="任务名称" value="' +
      esc(edit.name) +
      '"><div id=fields></div><div id=calc></div><button class=primary>✓　保存任务</button></form>',
  );
  fields();
  $('#title').focus();
}
function fields() {
  rrinit(edit);
  let { k, start, end, time, rem } = edit;
  $('#fields').innerHTML =
    tabs(['普通', '截止', '周期任务'], Math.min(k, 2), 'kind') +
    field(['安排在', '开始显示', '开始日期', '开始日期'][k], 'start', start) +
    (k === 1 ? field('截止日期', 'end', end) + field('截止时间', 'time', time || '18:00', 'time') : '') +
    (k >= 2
      ? rulesUI() +
        '<label class=bt>结束方式<select id=repeat><option value=3 ' +
        (k === 3 ? 'selected' : '') +
        '>长期重复</option><option value=2 ' +
        (k === 2 ? 'selected' : '') +
        '>指定结束日期</option></select></label>'
      : '') +
    (k === 2 ? field('结束日期', 'end', end) : '') +
    (k === 1
      ? '<label class=bt>桌面提醒<select id=rem>' +
        [0, 15, 30, 60]
          .map(
            (n) =>
              '<option value="' +
              n +
              '" ' +
              (n === rem ? 'selected' : '') +
              '>' +
              (n ? '提前 ' + n + ' 分钟' : '关闭') +
              '</option>',
          )
          .join('') +
        '</select></label>'
      : '');
  calc();
}
function calc() {
  if (edit.k >= 2) {
    if (!edit.start) return;
    return preview();
  }
  let a = $('#start').value,
    b = $('#end')?.value,
    n = diff(a, b || a);
  $('#calc').innerHTML =
    !b || !a
      ? ''
      : '<div class=notice>' +
        (n < 0
          ? '结束日期不能早于开始日期'
          : n > 3660
            ? '最长支持十年'
            : n +
              1 +
              ' 个自然日，' +
              work(a, b) +
              ' 个工作日' +
              (!known(a) || !known(b) ? '（2026、2027 年以外按周一至周五估算）' : '')) +
        '</div>';
}
function quick() {
  if (!draft.trim()) return editor(null, 0);
  let name = draft.trim();
  draft = '';
  commit(
    () => state.tasks.push({ id: uid(), name, k: 0, start: day, end: day, time: '', done: [], rem: 0 }),
    '已添加到 ' + md(day),
  );
  $('#quick').focus();
}
function historyView(k = 0) {
  let items = [];
  for (let t of state.tasks) {
    if (k && sleep(t)) items.push([t, t.until]);
    if (!k) for (let d of t.done) items.push([t, d]);
  }
  openBox(
    '历史记录',
    tabs(['已完成', '已暂缓'], k, 'hist') +
      '<div class=history>' +
      (items
        .sort((a, b) => b[1].localeCompare(a[1]))
        .map(
          ([t, d]) =>
            '<div class=bt><div><strong>' +
            esc(t.name) +
            '</strong><br><small>' +
            (d === 'manual' ? '手动恢复' : d.replace('T', ' ')) +
            '</small></div>' +
            btn('restore:' + t.id + ':' + (k ? 'wait' : d), '恢复', 'chip') +
            '</div>',
        )
        .join('') || '<div class=empty>暂无记录</div>') +
      '</div>',
  );
}
function stamp(d) {
  return iso(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}
function pause(t) {
  let soon = stamp(new Date(Date.now() + 3600000)),
    am = shift(today(), 1) + 'T08:00';
  openBox(
    '暂缓到…',
    '<p>' +
      esc(t.name) +
      '</p>' +
      line('later:' + t.id + ':1', '一小时后', soon.slice(-5)) +
      line('later:' + t.id + ':2', '明天早上', '08:00') +
      line('later:' + t.id + ':3', '手动恢复') +
      field('自选时间', 'when', soon, 'datetime-local') +
      '<div id=warn></div>' +
      btn('later:' + t.id + ':0', '确认暂缓', 'primary'),
  );
}
function later(t, i) {
  let v = [
      $('#when').value,
      stamp(new Date(Date.now() + 3600000)),
      shift(today(), 1) + 'T08:00',
      'manual',
    ][i],
    x = Date.parse(v);
  if (i !== '3' && (!x || x <= Date.now()))
    return ($('#warn').innerHTML = '<p class=hot>请选择未来的时间</p>');
  if (t.k === 1 && x >= due(t) - t.rem * 60000 && $('#warn').dataset.v !== v) {
    $('#warn').dataset.v = v;
    $('#warn').innerHTML = '<p class=notice>恢复时间已到或超过提醒或截止时间，再点一次确认。</p>';
    return;
  }
  commit(
    () => {
      t.until = v;
      t.paused = day;
    },
    i === '3' ? '已暂缓' : '已暂缓至 ' + v.replace('T', ' '),
  );
}
function wake(t) {
  if (t.k === 0 && t.start < today()) t.start = t.end = today();
  delete t.until;
}
modal.onsubmit = (e) => {
  e.preventDefault();
  let name = $('#title').value.trim(),
    start = $('#start').value,
    end = $('#end')?.value || start;
  if (!name || end < start || diff(start, end) > 3660)
    return ($('#calc').textContent = '请检查名称和日期');
  let first;
  if (edit.k >= 2) {
    first = upcoming(edit, start, 1)[0];
    if (!first) return preview();
  }
  let old = state.tasks.find((t) => t.id === edit.id);
  Object.assign(edit, {
    name,
    start,
    end,
    time: $('#time')?.value || '',
    rem: +($('#rem')?.value || 0),
    alerted: false,
  });
  if (!old) draft = '';
  if (old && old.k !== edit.k && (old.k < 2 || edit.k < 2)) edit.done = [];
  if (old && edit.k < 2 && edit.done.length) edit.done = [start];
  commit(() => {
    if (old) Object.assign(old, edit);
    else state.tasks.push(edit);
    if (edit.k >= 2 && !occurs(edit, day)) day = upcoming(edit, day, 1)[0] || first;
    else if (day < start || (edit.k !== 3 && day > end)) day = start;
  }, '任务已保存');
};
document.onchange = (e) => {
  let el = e.target;
  if (['every', 'num', 'skip', 'clamp'].includes(el.id)) {
    edit[el.id] = el.id === 'skip' ? el.checked : +el.value;
    fields();
    return;
  }
  if (e.target.id === 'repeat') {
    edit.k = +e.target.value;
    if (edit.end < edit.start) edit.end = edit.start;
    fields();
  }
};
document.oninput = (e) => {
  let el = e.target;
  if (el.id === 'quick') draft = el.value;
  if (el.id === 'start' && el.value && edit.rule !== 3) edit.num = +el.value.slice(-2);
  if (['start', 'end', 'time', 'rem'].includes(el.id)) {
    edit[el.id] = el.id === 'rem' ? +el.value : el.value;
    calc();
  }
};

document.onkeydown = (e) => {
  if (e.isComposing || role !== 'panel' || peek.contains(e.target)) return;
  if (e.target.id === 'quick' && e.key === 'Enter') {
    e.preventDefault();
    quick();
  } else if (
    !modal.open &&
    e.target.tagName !== 'INPUT' &&
    ['ArrowLeft', 'ArrowRight'].includes(e.key)
  ) {
    day = shift(day, e.key === 'ArrowLeft' ? -1 : 1);
    draw();
  }
};
document.onclick = (e) => {
  let b = e.target.closest('button[data-a]');
  if (!b) return;
  let [a, x, y] = b.dataset.a.split(':'),
    t = state.tasks.find((z) => z.id === x);
  switch (a) {
    case 'layout':
      state.horizontal = !state.horizontal;
      save();
      break;
    case 'dueOnly':
      onlyDue = !onlyDue;
      break;
    case 'swap':
      mode = mode ? 0 : 2;
      break;
    case 'jump':
      return chooseDate('jump');
    case 'free':
      return chooseDate('free', t);
    case 'pick':
      if (aim === 'jump') return useDay(x);
      pick = x;
      baseMonth = x.slice(0, 7) + '-01';
      return showDays();
    case 'best':
    case 'business':
      if (a === 'business') quietOnly = !quietOnly;
      return showDays(true);
    case 'now':
      if (aim === 'jump') return useDay(today());
      pick = today();
      baseMonth = pick.slice(0, 7) + '-01';
      return showDays();
    case 'earlier':
    case 'laterMonth':
      baseMonth = shift(baseMonth, a === 'earlier' ? -1 : 32).slice(0, 7) + '-01';
      return showDays();
    case 'assign':
      return place();
    case 'today':
      day = today();
      break;
    case 'day':
      day = x;
      break;
    case 'prev':
    case 'next': {
      let n = a === 'prev' ? -1 : 1;
      if (!mode) day = shift(day, n * 7);
      else {
        let d = dt(day),
          i = d.getDate();
        d.setDate(1);
        d.setMonth(d.getMonth() + n);
        d.setDate(Math.min(i, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
        day = iso(d);
      }
      break;
    }
    case 'restoreBall':
      modal.close();
      send('reset');
      return;
    case 'pin':
      send('pin');
      return;
    case 'hide':
      send('hide');
      return;
    case 'quit':
      send('quit');
      return;
    case 'settings':
      return openBox(
        '设置',
        line('restoreBall', '重置悬浮球位置') +
          line('paint', '配色', paints[glassPick.i][0]) +
          line('theme', '外观', state.dark ? '深色' : '浅色') +
          line('history', '历史记录') +
          line('quit', '退出 Dayleaf Glass') +
          '<details style="margin:14px 10px 0"><summary style="cursor:pointer;font-size:13px;color:var(--sub)">使用说明</summary><p class=hint>悬停查看今天，单击收起或展开，拖动可移位。键盘按 ↓。</p><p class=hint>点日期跳转，按回车保存。用「找空档」选日，点 ＋ 选类型，点任务右侧 ··· 暂缓。</p><p class=hint>任务保存在本机，提醒需要保持应用运行。仅 2026、2027 年含调休数据。</p></details>',
      );
    case 'paint':
      return openColors();
    case 'theme':
      state.dark = !state.dark;
      glassPick.dark = state.dark;
      storeLook();
      paint(glassPick);
      modal.close();
      break;
    case 'rest':
    case 'lunar':
      state[a] = !state[a];
      save();
      break;
    case 'history':
      return historyView();
    case 'hist':
      return historyView(+x);
    case 'repeatNew':
      return editor(null, 3);
    case 'save':
      return quick();
    case 'new':
      return editor(null, 0);
    case 'deadline':
      return editor(null, 1);
    case 'edit':
      return editor(t);
    case 'rule':
      edit.rule = +x;
      edit.every = 1;
      edit.skip = false;
      fields();
      return;
    case 'weekday':
      edit.days = edit.days.includes(+x) ? edit.days.filter((v) => v !== +x) : [...edit.days, +x].sort();
      fields();
      return;
    case 'kind':
      edit.k = x === '2' ? (edit.k >= 2 ? edit.k : 3) : +x;
      if (!state.tasks.find((z) => z.id === edit.id) && edit.end === day)
        edit.start = +x === 1 && day > today() ? today() : day;
      fields();
      return;
    case 'close':
      return modal.close();
    case 'done': {
      if (e.detail > 1) return;
      let ok = done(t, day),
        date = t.k < 2 ? t.start : day,
        positions = new Map(
          [...document.querySelectorAll('.tick')].map((i) => [
            i.dataset.a,
            i.getBoundingClientRect().top,
          ]),
        );
      commit(
        () => {
          if (ok) t.done = t.done.filter((d) => d !== date);
          else {
            t.done.push(date);
            t.order = Date.now();
            t.completedOn = day;
          }
        },
        ok ? '已恢复待办' : '已完成 · ' + t.name.slice(0, 13),
      );
      let item = document.querySelector('[data-a="done:' + x + '"]'),
        zone = $('.list');
      zone.scrollTop = ok ? item.parentNode.offsetTop - zone.offsetTop : zone.scrollHeight;
      if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
        for (let i of zone.querySelectorAll('.tick')) {
          let dy = positions.get(i.dataset.a) - i.getBoundingClientRect().top;
          i.parentNode.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], {
            duration: 320,
            easing: 'ease-out',
          });
        }
      return;
    }
    case 'restore':
      return commit(() => {
        if (y === 'wait') {
          wake(t);
          day = t.start > today() ? t.start : today();
        } else {
          t.done = t.done.filter((z) => z !== y);
          day = y;
        }
      }, '已恢复');
    case 'more':
      return openBox(
        t.name,
        line('edit:' + x, '编辑任务') +
          (t.k === 0 && !done(t, day) ? line('free:' + x, '找空档并改期') : '') +
          line('pause:' + x, '暂缓到…') +
          line('delete:' + x, t.k > 1 ? '删除整个系列' : '删除任务'),
      );
    case 'delete':
      return commit(() => (state.tasks = state.tasks.filter((z) => z !== t)), '已删除');
    case 'pause':
      return pause(t);
    case 'later':
      return later(t, y);
    case 'undo':
      day = undoDay || day;
      state = undo;
      toast.hidden = true;
      save();
      break;
  }
  draw();
};
const paints = [
  ['海盐蓝', '#68c8cb'],
  ['紫藤', '#b395ed'],
  ['蔷薇', '#e98abb'],
  ['燕麦', '#c3a183'],
  ['松林', '#38a482'],
  ['岩灰', '#8996ae'],
];
const factory = () => ({ v: 2, i: 0, dark: true, snow: false }),
  swatch = (p) => paints[p.i][1];
let glassPick = { ...factory(), dark: state.dark },
  temp = null;
const paletteBox = $('#palette'),
  root = document.body;
function storeLook() {
  state.look = glassPick;
  save();
  return true;
}
function mixPaint(c, b, n) {
  return 'color-mix(in srgb,' + c + ' ' + n + '%,' + b + ')';
}
const orb = $('#orb');
const peek = $('#peek'),
  quickToday = $('#quickToday'),
  shortList = $('#shortList');
let openTimer,
  closeTimer,
  pinned = false,
  holdTimer,
  held = false,
  feedbackTimer,
  peakUndo = null;
peek.insertAdjacentHTML(
  'afterbegin',
  '<div class="bt peekHead"><div class=row><b>今天</b><small id=peekDate></small></div><div class=row><button id=stick aria-label="固定小窗" title="固定小窗" aria-pressed=false>' +
    icon('pin', 17) +
    '</button><button id=hidePeek title="关闭小窗" aria-label="关闭小窗">✕</button></div></div><div class="bt peekProgress"><span id=leftCount></span><span id=doneCount></span></div><div class=meter><i></i></div>',
);
$('#addToday').innerHTML = icon('enter', 18);
$('#jumpToday').innerHTML = '打开今日清单 ' + icon('right', 14);
function renderPeek() {
  if (peek.hidden) return;
  let d = today(),
    tasks = list(d),
    active = tasks.filter((t) => !done(t, d)),
    finished = tasks.filter((t) => done(t, d)).sort((a, b) => (a.order || 0) - (b.order || 0));
  $('#peekDate').textContent = md(d) + ' · 周' + wd(d);
  $('#leftCount').textContent = active.length
    ? '待办 ' + active.length + ' 项'
    : tasks.length
      ? '今日已完成'
      : '今天暂无任务';
  $('#doneCount').textContent = '已完成 ' + finished.length + ' / ' + tasks.length;
  $('#peek .meter i').style.width = (tasks.length ? (finished.length * 100) / tasks.length : 0) + '%';
  let prev = shortList.scrollTop,
    focus = document.activeElement?.dataset.task;
  shortList.innerHTML =
    active
      .concat(finished)
      .map((t) => {
        let ok = done(t, d),
          detail =
            t.k === 1
              ? (t.end === d ? '今天' : t.end === shift(d, 1) ? '明天' : md(t.end)) +
                ' ' +
                t.time +
                ' 截止'
              : t.k >= 2
                ? ruleName(t)
                : '';
        return (
          '<div class="shortRow ' +
          color(t) +
          (ok ? ' checked' : '') +
          '"><button type=button data-task="' +
          t.id +
          '" role=checkbox aria-checked="' +
          ok +
          '" aria-label="' +
          esc(t.name) +
          '" title="' +
          (ok ? '取消完成' : '完成') +
          '"><i>' +
          (ok ? icon('check', 13) : '') +
          '</i></button><div class=shortTitle title="' +
          esc(t.name) +
          '"><strong>' +
          esc(t.name) +
          '</strong>' +
          (detail && !ok ? '<small>' + esc(detail) + '</small>' : '') +
          '</div>' +
          (ok
            ? ''
            : t.k === 1
              ? '<em>' + counter(t) + '</em>'
              : t.k >= 2
                ? icon('habit', 15, 'var(--calm)')
                : '') +
          '</div>'
        );
      })
      .join('') || '<div class=shortEmpty>' + icon('leaf', 24) + '写下今天的第一件事</div>';
  shortList.scrollTop = prev;
  if (focus) shortList.querySelector('[data-task="' + focus + '"]')?.focus({ preventScroll: true });
}
function reportPeek(msg, canUndo) {
  clearTimeout(feedbackTimer);
  $('#peekNote').textContent = msg;
  $('#undoPeek').hidden = !canUndo;
  feedbackTimer = setTimeout(() => {
    $('#peekNote').textContent = '';
    $('#undoPeek').hidden = true;
    peakUndo = null;
  }, 5400);
}
function doPeek(fn, msg) {
  clearTimeout(tm);
  toast.hidden = true;
  peakUndo = structuredClone(state.tasks);
  fn();
  draw();
  save();
  reportPeek(msg, true);
}
function submitToday() {
  let name = quickToday.value.trim(),
    d = today();
  if (!name) {
    quickToday.focus();
    return;
  }
  let id = uid();
  doPeek(
    () => state.tasks.push({ id, name, k: 0, start: d, end: d, time: '', done: [], rem: 0 }),
    '已添加',
  );
  quickToday.value = '';
  quickToday.focus({ preventScroll: true });
  let node = shortList.querySelector('[data-task="' + id + '"]').parentElement;
  shortList.scrollTop = Math.max(0, node.offsetTop - shortList.clientHeight + node.offsetHeight);
}
$('#peekForm').onsubmit = (e) => {
  e.preventDefault();
  submitToday();
};
quickToday.onkeydown = (e) => {
  if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.stopPropagation();
};
shortList.onclick = (e) => {
  let b = e.target.closest('[data-task]');
  if (!b || e.detail > 1) return;
  let t = state.tasks.find((z) => z.id === b.dataset.task),
    d = today(),
    ok = done(t, d),
    target = t.k < 2 ? t.start : d;
  doPeek(
    () => {
      if (ok) t.done = t.done.filter((s) => s !== target);
      else {
        t.done.push(target);
        t.completedOn = d;
        t.order = Date.now();
      }
    },
    ok ? '已恢复' : '已完成',
  );
};
$('#undoPeek').onclick = () => {
  if (!peakUndo) return;
  state.tasks = peakUndo;
  peakUndo = null;
  save();
  draw();
  reportPeek('已撤销', false);
};
$('#stick').onclick = (e) => {
  pinned = !pinned;
  send('hold', pinned);
  let b = e.currentTarget;
  b.setAttribute('aria-pressed', String(pinned));
  b.title = pinned ? '取消固定' : '固定小窗';
  b.setAttribute('aria-label', b.title);
  reportPeek(pinned ? '已固定' : '已取消固定', !!peakUndo);
};
$('#hidePeek').onclick = () => send('dismiss');
$('#jumpToday').onclick = () => send('today');
if (role === 'peek') {
  peek.hidden = false;
  quickToday.onfocus = () => send('hold', true);
  quickToday.onblur = () => send('hold', pinned);
  window.onblur = () => {
    if (!pinned) send('dismiss');
  };
  document.onkeydown = (e) => {
    if (e.key === 'Escape') send('dismiss');
  };
}
if (role === 'ball' || role === 'peek') {
  document.documentElement.onpointerenter = () => send('enter');
  document.documentElement.onpointerleave = () => send('leave');
}
let dragging,
  moved = false;
orb.onpointerdown = (e) => {
  if (e.button !== 0) return;
  moved = false;
  dragging = { x: e.screenX, y: e.screenY, left: screenX, top: screenY };
  orb.setPointerCapture(e.pointerId);
};
orb.onpointermove = (e) => {
  if (!dragging || !orb.hasPointerCapture(e.pointerId)) return;
  const dx = e.screenX - dragging.x,
    dy = e.screenY - dragging.y;
  if (!moved && Math.hypot(dx, dy) < 5) return;
  moved = true;
  send('move', { x: dragging.left + dx, y: dragging.top + dy });
};
orb.onlostpointercapture = () => {
  dragging = null;
};
orb.onclick = (e) => {
  if (!moved || !e.detail) send('toggle');
  moved = false;
};
orb.onkeydown = (e) => {
  if (e.key === 'ArrowDown') send('preview');
};
function ballUpdate() {
  const tasks = list(today()),
    left = tasks.filter((t) => !done(t, today())).length;
  $('#remaining').textContent = left;
  orb.setAttribute('aria-label', '今天剩余 ' + left + ' 项，单击切换清单');
  orb.dataset.size = left > 99 ? 'tiny' : 'normal';
  orb.style.setProperty(
    '--progress',
    tasks.length ? ((tasks.length - left) * 360) / tasks.length + 'deg' : '0deg',
  );
}
const snow = $('#snowfall'),
  motion = matchMedia('(prefers-reduced-motion: reduce)');
let raf = 0,
  stampSnow = 0,
  lastSky = '',
  snowTimer = 0;
function winterScene(p) {
  root.classList.toggle('wintertime', p.snow);
  if (!p.snow || role !== 'panel' || document.hidden) {
    cancelAnimationFrame(raf);
    raf = 0;
    lastSky = '';
    return;
  }
  let w = main.clientWidth,
    h = main.clientHeight,
    id = [w, h, p.dark, motion.matches].join();
  if (lastSky === id) return;
  lastSky = id;
  let c = snow.getContext('2d'),
    ratio = Math.min(1.6, devicePixelRatio || 1);
  snow.width = Math.round(w * ratio);
  snow.height = Math.round(h * ratio);
  c.scale(ratio, ratio);
  let snowflakes = Array.from(
    { length: Math.min(126, Math.max(50, Math.round((w * h) / 4400))) },
    () => {
      let z = Math.random() ** 2;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.65 + z * 1.65,
        v: 12 + z * 25,
        a: Math.random() * 6.28,
        b: 0.4 + Math.random() * 0.52,
      };
    },
  );
  cancelAnimationFrame(raf);
  raf = 0;
  stampSnow = 0;
  function fall(now) {
    if (!stampSnow || now - stampSnow >= 36) {
      let dt = stampSnow ? Math.min(0.09, (now - stampSnow) / 1000) : 0;
      stampSnow = now;
      c.clearRect(0, 0, w, h);
      for (let f of snowflakes) {
        f.y += f.v * dt;
        f.x += (3 + Math.cos(now * 0.001 + f.a) * 9 + Math.sin(now * 0.00042) * 6) * dt;
        if (f.y > h + 3) {
          f.y = -3;
          f.x = Math.random() * w;
        }
        if (f.x > w + 4) f.x = -4;
        if (f.x < -4) f.x = w + 4;
        c.globalAlpha =
          f.b *
          (0.85 + 0.15 * Math.sin(now * 0.002 + f.a)) *
          (f.y < 170 || f.x < 30 || f.x > w - 30 ? 1 : 0.54);
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        c.fill();
        if (!p.dark) {
          c.lineWidth = 0.55;
          c.strokeStyle = '#6493ac8a';
          c.stroke();
        }
      }
    }
    if (!motion.matches) raf = requestAnimationFrame(fall);
  }
  fall(performance.now());
}
function refreshWinter() {
  lastSky = '';
  winterScene(temp || glassPick);
}
new ResizeObserver(() => winterScene(temp || glassPick)).observe(main);
document.addEventListener('visibilitychange', refreshWinter);
motion.addEventListener('change', refreshWinter);
function paint(p) {
  let c = swatch(p),
    dark = p.dark,
    rgb = c
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16)),
    [r, g, b] = rgb,
    hi = Math.max(...rgb),
    lo = Math.min(...rgb),
    diff = hi - lo,
    hue =
      diff === 0
        ? 0
        : 60 * (r === hi ? (g - b) / diff : g === hi ? 2 + (b - r) / diff : 4 + (r - g) / diff);
  let lum = (r * 0.21 + g * 0.72 + b * 0.07) / 255;
  let set = (k, v) => root.style.setProperty('--' + k, v),
    blend = (v, n) => mixPaint(c, v, n);
  root.classList.toggle('dark', dark);
  for (let k of ['a', 'solid', 'sub', 'mist', 'sel', 'surface', 'base', 'ink', 'drop', 'wash'])
    root.style.removeProperty('--' + k);
  set('chipcolor', c);
  if (p.i !== 0) {
    set('a', dark ? blend('white', 50) : blend('#08111f', 40));
    set('ink', dark ? blend('#ffffff', 5) : blend('#080f19', 11));
    set('sub', dark ? blend('white', 27) : blend('#17202a', 24));
    set('solid', dark ? blend('#0c111e', 17) : blend('white', 7));
    set('sel', mixPaint('var(--a)', 'transparent', dark ? 17 : 13));
    set('mist', blend('transparent', dark ? 24 : 32));
    set('surface', dark ? '#00000030' : '#ffffff96');
    set('drop', mixPaint(blend('#080c1d', 27), 'transparent', 28));
  }
  if (p.i !== 0) {
    let a = dark ? 80 : 68,
      z = dark ? '#070c18' : '#ffffff',
      layer = (n, k) =>
        mixPaint(
          blend(
            z,
            Math.round(
              n *
                (dark
                  ? Math.min(1, 0.57 / Math.max(0.01, lum))
                  : Math.min(1, 0.63 / Math.max(0.01, 1 - lum))),
            ),
          ),
          'transparent',
          Math.min(99, a + k),
        );
    set(
      'base',
      'linear-gradient(145deg,' +
        layer(dark ? 36 : 8, -2) +
        ',' +
        layer(dark ? 16 : 17, 5) +
        ' 55%,' +
        layer(dark ? 31 : 32, 0) +
        ')',
    );
  }
  winterScene(p);
  if (!temp) return;
  let toggle = main.querySelector('[data-a=theme]');
  if (toggle) toggle.innerHTML = icon(dark ? 'sun' : 'moon', 18);
  paletteBox
    .querySelectorAll('[data-hue]')
    .forEach((el) => el.setAttribute('aria-pressed', String(+el.dataset.hue === p.i)));
  paletteBox
    .querySelectorAll('[data-light]')
    .forEach((el) => el.setAttribute('aria-pressed', String(!!+el.dataset.light === p.dark)));
  $('#snowCheck').checked = p.snow;
}
function openColors() {
  modal.close();
  toast.hidden = true;
  temp = { ...glassPick };
  paletteBox.innerHTML =
    '<div class="bt colorTop"><h2>配色</h2>' +
    btn('dismissPaint', '✕', 'dots', '取消并关闭') +
    '</div><div class=lighting><button data-light=1>' +
    icon('moon', 17) +
    '深色</button><button data-light=0>' +
    icon('sun', 17) +
    '浅色</button></div><div class=paints>' +
    paints
      .map(
        ([n, c], i) =>
          '<button data-hue="' +
          i +
          '" style="--hue:' +
          c +
          '"><span>' +
          icon('check', 17) +
          '</span>' +
          n +
          '</button>',
      )
      .join('') +
    '</div><div class=seasonTitle>季节主题</div><label class="snowcard"><i class=crystal aria-hidden=true>❄</i><span>冬日初雪<small>只在窗口内飘雪，边缘微积雪</small></span><input type=checkbox id=snowCheck aria-label="冬日初雪"></label><div class=actions>' +
    btn('resetPaint', '恢复默认') +
    btn('dismissPaint', '取消') +
    btn('applyPaint', '应用', 'apply') +
    '</div>';
  root.classList.add('coloring');
  paletteBox.showModal();
  paint(temp);
}
function leaveColors(ok) {
  if (ok) {
    glassPick = { ...temp };
    state.dark = glassPick.dark;
  }
  temp = null;
  paletteBox.close();
  root.classList.remove('coloring');
  paint(glassPick);
  if (ok) {
    let y = $('.list').scrollTop;
    draw();
    $('.list').scrollTop = y;
    message(
      storeLook()
        ? '已应用' + paints[glassPick.i][0] + (glassPick.snow ? ' · 冬日初雪' : '')
        : '保存失败',
    );
  }
}
paletteBox.oncancel = (e) => {
  e.preventDefault();
  leaveColors(false);
};
paletteBox.onclick = (e) => {
  let b = e.target.closest('button');
  if (!b) return;
  e.stopPropagation();
  if (b.dataset.hue !== undefined) temp.i = +b.dataset.hue;
  if (b.dataset.light !== undefined) temp.dark = !!+b.dataset.light;
  if (b.dataset.a === 'resetPaint') temp = factory();
  if (b.dataset.a === 'dismissPaint') return leaveColors(false);
  if (b.dataset.a === 'applyPaint') return leaveColors(true);
  paint(temp);
};
paletteBox.oninput = (e) => {
  let el = e.target;
  if (el.id === 'snowCheck') temp.snow = el.checked;

  paint(temp);
};
paletteBox.onkeydown = (e) => e.stopPropagation();
function redraw() {
  let y = $('.list')?.scrollTop || 0,
    focused = document.activeElement.id === 'quick',
    pos = $('#quick')?.selectionStart;
  draw();
  if ($('.list')) $('.list').scrollTop = y;
  if (focused) {
    $('#quick').focus();
    $('#quick').setSelectionRange(pos, pos);
  }
}
let lastDay = today();
api.listen((name, value) => {
  if (name === 'state') {
    if (value.revision <= revision) return;
    const prior = state.tasks.find((t) => t.id === edit?.id);
    revision = value.revision;
    state = value.data;
    glassPick = state.look || factory();
    undo = peakUndo = null;
    toast.hidden = true;
    $('#undoPeek').hidden = true;
    if (modal.open && $('#title') && edit && edit.id && editingExisting && JSON.stringify(prior) !== JSON.stringify(state.tasks.find((t) => t.id === edit.id))) {
      modal.close();
      message('任务已在其他窗口更新，请重新打开');
    }
    paint(temp || glassPick);
  } else if (name === 'today') {
    modal.close();
    if (paletteBox.open) leaveColors(false);
    day = today();
    mode = 0;
  } else if (name === 'pin') isPinned = value;
  else if (name === 'closed') {
    pinned = false;
    $('#stick').setAttribute('aria-pressed', 'false');
    quickToday.blur();
    return;
  } else if (name === 'tick') {
    if (day === lastDay && lastDay !== today()) day = today();
    lastDay = today();
    if (document.activeElement.id === 'quick') return;
  }
  redraw();
});
let editingExisting = false;
glassPick = state.look || factory();
paint(glassPick);
draw();
