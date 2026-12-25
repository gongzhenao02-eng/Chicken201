# DKU Online V104 联合版

[游玩及本机启动说明](../tools/native/release87/PLAY104.md) · [代码仓库](https://github.com/gongzhenao02-eng/Chicken201)

## 合并来源

2026 年 12 月 25 日核对 11 个远程分支。共同起点为 V91 `ffcfc1d`。从累计补丁恢复的 V103 对应 Git 树 `c2dbc44b993e4e12173d2474f2e548248968a906`，保留了室内、校园服务、画廊、星月夜和八栋宿舍。在该树上合并 `main` 的 `2848b95`，逐项处理 11 个文件的冲突。两个版本序列中的 V92 和 V93 分别开发，功能以提交内容区分。

| 来源 | 合并处理 |
| --- | --- |
| [Jerry · 73cc741](https://github.com/gongzhenao02-eng/Chicken201/commit/73cc7413a0e8536699d715d3719d126c7c08e106) | 接入分辨率选择和动态调节、沿水步道与桥面、IB 台阶、学术楼加载修复，沿用 V103 的光照和分区加载 |
| [fulcrumlica-ai · 2848b95](https://github.com/gongzhenao02-eng/Chicken201/commit/2848b956930ffb20d00ae0afb24e92e0ef22bb6e) | 接入角色资源、26 人日程、进出建筑、档案记忆、离线答复和自选在线问答，接通现有步行导航 |
| v87、local/campus71、v57-campus-landscape、v58-campus-integration、codex/campus-landmarks-web | 分支尖端都是主线祖先 |
| character-and-animations-branch、codex/ab-interior-tour-web、codex/campus-characters-web | 角色资源和 AB 三层导览已整合，保留主线的动作修正和 75 个导览点 |
| frontend、import/v49-assets | 社区前端和资源分别已在 b127423、0ca134d 整合，沿用现在的入口和资源位置 |

## 游玩协调

单人 Web 版在「今日校园 → 校园 NPC」选人。室外按当时的位置规划步行路线，角色可能在途中离开。进入建筑后，导航改为相应的公共入口。四个庭院的八个主题馆仍由玩家从专属门位进入。按 Q 开始交谈，Esc 退出。N 调整光照，日程表另有校园时钟。F 画廊保留分段阅读、首次回答和星月夜存档。

向导和玩家共用路网，各自使用合适的可通行门位。每帧限制向导规划次数。门动画按附近网格查找角色，避免每个门位重复遍历 26 人。日程记忆随档案切换，载入过程中保护原有存档。关闭对话或更换角色后，迟到的回复不会覆盖新对话。

便携版和常规服务端使用本地答复。可选本机服务需单独配置且由玩家主动开启在线问答。验证了关停、无密钥、本机答复和模拟网络响应，未向真实模型服务发送内容。Godot 保留原生向导、宿舍、画廊和星月夜。新日程、寻人、在线问答和分辨率面板只在 Web 提供。

## 构建与复核

按仓库首页准备依赖，在仓库根目录执行。已构建 Web 资源时可以直接从第二条开始。

```sh
python3 tools/native/build.py --v104
bash tools/native/verify87.sh --built
python3 tools/native/package.py --v104
python3 tools/native/portable87/build.py
```

解压便携版后，在装有 Playwright 的环境，将 CHROME 指向 Chromium 可执行文件。以下命令的目录参数应为包含最外层 index.html 的目录。

```sh
node tests/native/v87/portable104.cjs /path/to/portable
node tests/native/v87/portable93.cjs /path/to/portable
node tests/native/v87/portable101.cjs /path/to/portable
node tests/native/v87/services92.cjs /path/to/portable
```

- 全日模拟覆盖 26 位向导、130 个日程点、52 次入楼和 23 个室内场景。检查室外目标、公共入口与回程。
- 24 栋建筑共 66 个启用门位，另有 2 个侧门和 6 个兼容旧名。1,470 项门位检查和 31,962 次门板姿态对照通过。
- 便携版在断网 Chromium 下检查设置、找人、对话存档、F 奖励唯一性、校园与学术楼切换、八栋宿舍。服务端核对 497 项静态资源、空库启动、两个账号和页面入口。Godot 检查门、宿舍、画廊与重新载入。
- 随交接包提供门动画 CPU 基准脚本与样本。Linux x64、Node 24、66 个门位、26 人初始位置，11 轮中位耗时由每次 30.879 微秒降至 2.468 微秒。测量范围只含门动画更新。浏览器验收使用软件渲染，未测真实 Mac 帧率。
