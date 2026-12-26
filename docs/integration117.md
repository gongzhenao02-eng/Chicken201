# V117 · Web 合并与复查 / Web integration

合并提交 `b16e847` 的第一父提交为本地 V116 (`167871a`)，第二父提交为 Chicken201 的 main (`db9d895`)。两条线均从 `4f89fdc` 发展，版本号曾重复，复查时请以提交标识为准。

The first parent of `b16e847` is the V116 build. The second is the inspected main branch. Use the commit IDs above to distinguish the two releases called V105. The Web build combines the survey assets with the V116 gameplay and services.

## 操作路径 / Walkthrough

| 场景 / Scene | 操作 / Action | 应看到 / Expected |
| --- | --- | --- |
| 首次进入 / Start | 选择语言，打开地图、校园导览 / Choose language, Map, Campus tours | 宿舍和体育馆入口。收起平板继续行走 / Residence and sports entrances. Put the tablet away to walk. |
| 旧菜单 / Previous menu | 打开 `/native/?menu=classic` / Open this route | 保留原来的侧栏、存档和语言切换 / Original sidebar, saves and language switch. |
| 日程 / Schedule | 打开活动或教室安排，再回到日历 / Open Events or plan a room, then return to Calendar | 时间冲突、取消和跨日变化反映在对应日期 / Conflicts, cancellations and overnight plans appear on the relevant dates. |
| 团队 / Teams | 探索，论坛，项目 / Explore, Forums, Projects | 本地使用项目页，在线互助可筛选组队话题 / Local project tools and an online team topic in Campus exchange. |
| 向导 / Guides | 打开向导，选择角色、下一站及编辑器 / Choose a guide, next stop and editor | 26 人日程，跨场景路线和分开的角色记忆 / 26 schedules, indoor routes and isolated memories. |
| 收起应用 / Hide app | 互助中输入草稿，切换地图，重新进入 / Leave an exchange draft, switch to Map, return | 暂停轮询，恢复后刷新一次，保留草稿 / Polling pauses. Returning refreshes once and preserves the draft. |

本地教室计划和示例活动只在浏览器内生效。真实教室预约仍需在学校系统完成。服务器版使用本机测试账号。切换文件夹、端口或域名可能改变浏览器的存储范围。

Local classroom plans and sample events stay in the browser. Confirm actual reservations with the school. Server accounts are for local tests. Moving a folder, changing ports or changing the domain may affect browser storage.

## 复测 / Reproduce

从仓库根目录执行，先安装 README 中列出的构建依赖。浏览器测试需要 Playwright 和支持 WebGL 2 的 Chromium。可通过 CHROME 指定路径。CPU 对照使用 Node 24、同一批已烘焙的地图文件和相同的相机路径。必须保留合并提交才能读取前后两份代码。

Run from the repository root after installing the build dependencies in README. Browser tests need Playwright and a WebGL 2 Chromium build. Set CHROME if necessary. CPU comparisons use Node 24, identical baked maps and identical camera paths. Retain the merge history to load both revisions.

```bash
python3 tools/native/build.py --v117
bash tools/native/verify87.sh --built
node tests/native/v87/pause117.cjs
RUNS=8 node --single-threaded tests/native/v87/render116.mjs b16e847
MIXED=1 REFLECT=1 RUNS=3 node --single-threaded tests/native/v87/render116.mjs b16e847
```

依据 README 生成合包与便携包后，运行 `bash tests/native/v87/release114.sh`。复查平板和单机向导时可在一个终端运行 `python3 -m http.server 8104 --bind 127.0.0.1 -d dku-online`，另一个终端运行以下命令。

Build the combined JAR and Portable archive as described in README before running `bash tests/native/v87/release114.sh`. To exercise the tablet and solo guides, serve dku-online locally using the command above and run the following in a second terminal.

```bash
export TABLET_URL='http://127.0.0.1:8104/native/?lang=en'
node tests/native/tablet-calendar.cjs
node tests/native/npc-dom117.cjs
node tests/native/npc-ui.cjs
```

CPU 测量仅覆盖筛选、遮挡和相关提交准备。软件光栅化环境仍可能在首次绘制和场景切换时长时间停顿。在目标 Mac、普通集显和移动设备上，用 Shift + P 记录相同路径的帧时分布，分别测量冷启动、静止、持续行走和切换室内。

CPU measurements cover visibility, occlusion and related preparation only. Software rasterization can still stall on first draw and transitions. On target Mac, integrated graphics and mobile devices, use Shift + P to compare cold start, idle, movement and indoor transitions on the same route.
