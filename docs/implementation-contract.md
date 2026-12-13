# Dayleaf 开发接口

应用沿用 `com.dayperch.planner`、旧版 DayPerch 的用户数据目录和 `dayperch://panel` 来源，保留历史任务与浏览器偏好。主进程与存储使用 CommonJS，渲染层使用本地 HTML、CSS 和 JS。开发版可以通过 `DAYPERCH_DATA_DIR` 指定独立数据目录。

## 任务存储

`src/core/store.cjs` 导出 `createStore(path)` 和 `countPending(snapshot)`。文件版本仍为 1，使用临时文件原子替换。日期为本地民用日期 `YYYY-MM-DD`，计算连续天数时避免夏令时偏差。

`store.getDay(day)` 返回以下字段。

- `day` 是请求的日期，`today` 是本机当天。
- `parents` 保留所有条目的 `id, title, kind, parentId`，用于组织树和选择上级。
- `tasks` 为全量任务快照，含排期、暂缓、移动及完成情况。若父任务的后代任务全部完成，快照会推导其 `completedOn` 并标记 `autoCompleted`，不修改原始手动记录。
- `items` 包括当天排期、完成、移出及当前全部暂缓记录，含 `status, actionable, canMove` 和可选的 `movedTo`。历史任务同一天可能同时有历史排期和当前暂缓状态。
- `countPending` 只统计当日可操作的待办叶子，排除分组与有任务后代的父任务。

`store.mutate(action)` 成功返回目标 ID，失败时抛错。上级 ID 可以是分组、任务或 null，最多三级。

- `create` 传入 `kind, title, parentId`。任务还需要 `dayFrom, duration`，天数包含首尾。可选的 `dueAt` 是最后一天的本地时间 `YYYY-MM-DDTHH:mm`，`showRemaining` 默认 true，`remindBefore` 为 null 或提前分钟数 0、15、30、60。
- `update` 对指定 ID 更新部分字段。调整有截止时间的排期时同步提交对应的截止日期。`delete` 连同子项一起删除。
- `ungroup` 仅删除指定分组，将它的直接下级移交给原上级或顶层，保留任务 ID、历史和其余层级。界面默认使用此操作，用户明确勾选同时删除内容后才对分组调用 `delete`。
- `complete` 和 `reopen` 使用 `id, day`，只允许当天或过去完成，完成后结束后续排期。撤销子任务后自动完成状态同步解除。
- `pause` 从本机当天开始暂缓，`resume` 恢复到今天。`moveToToday` 只移动所选的过去日期，保留原日期的移出记录。
- 每次修改后重新读取快照。分组和父任务的进度来自所有叶子，折叠与筛选不改变计数。

## 桌面与渲染

- `src/desktop/main.cjs` 维护两个独立窗口。主进程刷新今日数字并按分钟检查系统提醒，启动、唤醒及任务变动时也检查。`desktop.json` 保存置顶、位置、尺寸、主题和提醒去重信息。
- 面板的 `window.planner` 暴露 Promise 方法 `getDay, mutate, hidePanel, hideLauncher, getPinned, setPinned, setTheme, quit`。悬浮球使用独立 preload。主进程验证 IPC 来源。
- `src/renderer/dates.js` 实现日期与倒计时，`planner.js` 负责列表和窗口，`editor.js` 负责底部任务编辑和分组窗口，`calendar.js` 复用一套日历进行日期跳转、排期和截止设置。
- 运行 `npm test` 覆盖存储、日期、提醒和窗口边界。跨平台验收需额外检查原生通知权限、前后台置顶、显示器缩放和托盘恢复。
