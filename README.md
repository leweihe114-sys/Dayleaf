<p align="center">
  <img src="build/icon.png" width="80" alt="Dayleaf">
</p>

<h1 align="center">日栖 Dayleaf</h1>

<p align="center">把今天的待办放在桌面上。收起清单时，悬浮球只显示还剩几件事。</p>
<p align="center">
  <a href="https://github.com/zyb926/Dayleaf/releases/latest">下载最新版本</a> ·
  <a href="#使用">使用说明</a> ·
  <a href="https://github.com/zyb926/Dayleaf/issues">反馈问题</a> ·
  <a href="LICENSE">MIT</a>
</p>

<p align="center">
  <img src="docs/images/home.png" width="42%" alt="今日清单，按分组展开子任务和完成进度">
  &nbsp;&nbsp;
  <img src="docs/images/deadline.png" width="42%" alt="选择截止日期、具体时刻和提前提醒">
</p>

## 下载与安装

从 [Releases](https://github.com/zyb926/Dayleaf/releases/latest) 的 **Assets** 中选择与你的电脑匹配的文件。日常使用无需安装 Node.js。

| 电脑 | 选择文件 | 安装方式 |
| --- | --- | --- |
| Mac · Apple 芯片（M 系列） | `*-mac-arm64.dmg` | 打开磁盘映像，把 Dayleaf 拖入「应用程序」 |
| Mac · Intel 芯片 | `*-mac-x64.dmg` | 打开磁盘映像，把 Dayleaf 拖入「应用程序」 |
| Windows · x64 | `*-win-x64.exe` | 运行安装程序 |
| Windows · x64 免安装 | `*-win-x64.zip` | 完整解压，打开文件夹中的 Dayleaf.exe |

首个公开版本的 macOS 安装包未经 Apple 公证，Windows 安装包未做代码签名，系统可能显示安全提示。可用同一版本的 `SHA256SUMS.txt` 核对下载文件。Windows 版本尚未在 Windows 真机上验证。

## 数据与隐私

Dayleaf 无需注册，任务与偏好保存在本机。应用沿用 DayPerch 的数据目录，任务存储在 `planner.json`，桌面设置存储在 `desktop.json`。反馈问题时请先遮盖截图里的私人信息，不要上传个人数据文件。

## 使用

- 默认显示「初雪白」面板。点桌面数字球打开或收起，数字只统计今天还有多少项具体任务。拖动数字球或面板标题可以移动，拖动面板右下角可以调整大小。左上角的图钉默认关闭，点亮后清单保持置顶。这些设置会保存到本机。
- 右键数字球可以隐藏或移回右上角。隐藏后，从 macOS 菜单栏或 Windows 系统托盘选择「显示悬浮球」。再次启动应用也会恢复入口。
- 点日期或日历可以选择日期，也可以直接输入 `YYYY-MM-DD` 跳转。左右箭头按天切换，「今天」回到当天。
- 从底部输入任务，回车保存。点「未分组」选择分组或上级任务，点「新建分组」可以在录入中创建并选中新分组。分组与任务共支持三级，点击箭头收起下级。
- 点标题旁的「…」→「管理分组」查看所有日期的分组，也可在任务的分组选择窗口点击分组右侧的垃圾桶。默认只删除分组，直属内容移到原上级。删除顶层分组后，直属任务归入「未分组」，子分组成为顶层分组。勾选「同时删除组内所有内容」并确认会永久删除所有日期的下级任务和分组。
- 点击任务文字在底部编辑。将鼠标移到条目上，点击「…」可以添加子任务、编辑、删除、暂缓或恢复。过去的待办可以手动「移至今天」，原日期保留移出记录。
- 勾选后任务留在原位并显示删除线，同时进入完成当天的「已完成」。提前完成会结束后续排期。子任务全部勾选后父任务自动完成，撤销子任务后父任务随之恢复。完成整个分组或当天最后一项待办时才庆祝。
- 在标题旁的「…」中开启「隐藏已完成任务」，或在「外观与节日装饰」切换主题和节日图案。装饰默认关闭。

### 截止时间与提醒

例如，周日收到周三下午三点体检的通知。

1. 在周日的清单输入「学校体检」，选择或新建「学校通知」分组。
2. 点「截止时间」，选择周三，填入 15:00。可选是否显示剩余时间，以及准时或提前 15、30、60 分钟提醒。提醒默认关闭。
3. 点「确定」，核对底部日期、星期与时间，回车保存。应用自动算出包含首尾的四天排期，周日至周三都能看到这件事。只想当天显示时，先切到周三再添加。

也可以点「持续」设开始日期与天数。修改天数会同步调整已有的截止日期并保留时刻。清除截止时间会取消提醒并保留排期。关闭倒计时后，已设的准确时间仍会显示。没有具体时刻的多日任务在最后一天突出显示，设有时刻的任务在最后 24 小时突出显示。

时间按本机时区计算。桌面提醒需要保持应用运行并允许系统通知，收起面板或隐藏数字球不影响提醒。电脑休眠时无法弹出通知，唤醒后仍未到期的提前提醒会尝试补发。应用退出后不会在后台提醒。

## 从源码运行

需要 Node.js 22.12 或更新版本和 npm。使用下面的命令安装、运行和测试。

```sh
npm ci
npm start
npm test
```

## 打包

在 macOS 上运行 `npm run dist:mac`，在 Windows 上运行 `npm run dist:win`。产物写入 `dist/`。GitHub Actions 也可以在对应系统上构建安装包。在 Actions 中手动运行 Build Dayleaf desktop packages，默认仅构建。勾选发布选项后，工作流会从 main 读取 package.json 的新版本号，测试通过后发布四个安装包和 SHA-256 校验文件。已存在的版本不会被覆盖。

## 分工开发

开发先从一条可提交的共同基线开始。任务逻辑、界面和桌面入口各自检出独立分支，文件边界和 IPC 数据结构见 [开发接口](docs/implementation-contract.md)。

```sh
git worktree add -b codex/task-core ../dayperch-core main
git worktree add -b codex/planner-ui ../dayperch-ui main
git worktree add -b codex/desktop-shell ../dayperch-desktop main
git worktree list
```

上面的命令适用于这些分支尚未创建的仓库。各开发任务在指定目录提交，主分支汇总代码并执行整合测试。

源码使用 [MIT 许可证](LICENSE)。

标题优先使用系统安装的 Snell Roundhand，未安装时使用 [Pinyon Script](https://github.com/google/fonts/tree/main/ofl/pinyonscript)（[SIL OFL 1.1](src/renderer/fonts/OFL.txt)）。节日装饰来自 Microsoft Fluent Emoji，见[素材出处与许可](src/renderer/holidays/CREDITS.md)。字体和图案随应用离线提供。
