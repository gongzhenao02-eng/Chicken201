# DKU Online Web V118 · 帧间隔复查 / Frame pacing

本版基于 V117 的 `26eab3c`。上游主分支 `db9d895` 已经由 `b16e847` 合入。自动画质在持续过载时先降低渲染分辨率和反射更新频率。软件渲染或严重负载下的第三人称漫游还会使用 72 米远裁剪、近景材质和按需缩小的向导贴图。靠近南门会恢复浮雕。高画质、观景、高清截图和室内场景不走这条步行路径。

V118 builds on V117 at `26eab3c`, which contains upstream `db9d895` through merge `b16e847`. Dynamic quality first budgets pixels and reflection updates. Software rendering or sustained severe overload can use a 72 m far plane, cheaper materials and smaller shared guide maps outdoors. Approaching the south gate restores the fine relief. High quality, scenic views, HD capture and interiors bypass the walking path.

## 复测 / Replay

从仓库根目录构建后，运行以下命令。浏览器测试需要 Playwright 和 Chromium。也可以把 CHROME 设为本机浏览器可执行文件。使用临时访客存档。测试结束后关闭本机静态服务。

Run from the repository root with the Web prerequisites, Playwright and Chromium. CHROME can point to a local executable. The browser test creates a temporary guest profile. Stop the loopback server after the run.

```bash
python3 tools/native/build.py --v118
bash tools/native/verify87.sh --built
python3 -m http.server 8104 --bind 127.0.0.1 -d dku-online
```

另开终端运行以下命令。Use a separate terminal for the tests.

```bash
mkdir -p build/roam
export TABLET_URL='http://127.0.0.1:8104/native/?lang=en'
OUTPUT=build/roam node tests/native/v87/roam118.cjs
node tests/native/npc-ui.cjs
```

记录冷启动、静止、按住 W 移动、按住鼠标左键转向四段。脚本检查指南针角度改变并按 Home 恢复。每行 interval 数组依次是有 WebGL 绘制的帧回调间隔中位数、P95 和最大值，单位为毫秒。冷启动含一次小尺寸天空预热。静态文件服务不提供 /api/hosts，离线对话测试会主动断网。

The four phases are cold start, standing still, holding W, and turning with a left drag. The test asserts a heading change and resets north with Home. Each interval array contains the median, p95 and maximum gap in milliseconds between animation callbacks observing WebGL submissions. Cold start includes a small sky warmup. A static file server has no /api/hosts endpoint. The dialogue test deliberately disconnects.

记录每次测试的浏览器、设备、窗口大小和渲染分辨率。比较启动时的绘制量、对话耗时、连续行走和转向间隔时分开报告。着色器初次编译、区域切换和换装仍可能出现长帧。

Record the browser, hardware, viewport and drawing-buffer size. Keep launch work, dialogue latency and sustained movement results separate. First-time compilation, region transitions and outfit changes can still cause slow frames.
