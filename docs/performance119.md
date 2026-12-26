# V119 校园漫游性能 / Campus walk performance

## 改动与取舍 / What changed

- 原有画质档位、分辨率策略、模型、光照贴图和星月夜材质沿用 V118 的设置。主相机额外剔除视锥外的几何块。它使用独立的索引缓冲区，并在反射等其他视角使用前还原原始网格。新索引的分配与更新合计每帧最多 512 KiB。
- WebGL 直接引用符合布局要求的 GLB 属性。重叠数据保留独立副本，其他布局走标准解析器。静态校园按场景节点分批让出主线程。引用原始数组会延长部分输入缓冲区的生命周期。
- 天空仅在云层会影响颜色时计算对应细节。指南针复用底图，NPC 避免重复目标扫描。公开的 NPC 坐标查询依然返回独立快照。

Quality presets, adaptive resolution, models, lighting maps and Starry Night materials carry over from V118. Main-camera culling excludes offscreen sections with a private, reversible index buffer and a 512 KiB per-frame update budget. Packed GLB accessors borrow input memory when safe. Aliased ranges retain private copies. Other layouts use Three's default path. Static roots yield between batches. Borrowing can retain source buffers for longer. Sky shading skips work with zero color contribution. The compass reuses its base map. Guide target scans share results without exposing a mutable coordinate pair.

## 浏览器实测 / Browser replay

在 Linux 容器的 Chromium 软件渲染环境中，两个版本各运行三次。视口为 1050 × 700，动态模式下行走与转向结束时的绘制缓冲区均为 556 × 371。测试从南门向导 Mei 身旁开始，按 W 行走，向左拖动镜头，按 Home 复位。每次分别统计包含 WebGL 绘制的动画帧间隔，再取三次结果的中位数。单位为毫秒，越低越好。

Three runs per version on Chromium with software rasterization in a Linux container. Viewport 1050 × 700, adaptive drawing buffer 556 × 371 at the end of the walking and turning phases in both builds. Start beside Mei at the south gate, walk with W, drag left, then reset with Home. Values are medians of three per-run percentiles of animation frame intervals containing WebGL draws. Lower is better, in milliseconds.

| 场景 / Phase | V118 P50 | V119 P50 | V118 P95 | V119 P95 |
| --- | ---: | ---: | ---: | ---: |
| 进场 / Cold | 98.9 | 96.9 | 209.6 | 237.3 |
| 静止 / Still | 107.7 | 83.2 | 145.0 | 147.2 |
| 步行 / Walk | 85.6 | 76.8 | 171.5 | 119.9 |
| 转向 / Turn | 97.5 | 90.3 | 151.8 | 155.4 |

步行 P95 降低约 30%。转向时每帧提交的三角形中位数从 289,594 降到 220,390，绘制调用从 121 降到 99。静止、转向和冷启动的 P95 有回退。进场数据含离屏预热及首次主场景绘制。场景首次编译着色器仍会停顿。看到向导提示的用时中位数从 5.19 秒增至 5.72 秒。每次测试的调度与终点存在差异，不能由此推断真机帧率。

Walking P95 fell by around 30%. Turning submitted a median 220,390 triangles and 99 calls per frame, down from 289,594 and 121. Still, turning and cold P95 regressed. Cold includes offscreen warm-up and the initial world draw. Initial shader compilation can still stall. Median time to the guide prompt rose from 5.19 s to 5.72 s. Scheduling and route endpoints vary. These measurements do not establish hardware frame rates.

## 对照检查 / Cross-checks

- 静态校园解析中位数约 345 → 195 毫秒。Node 24 的 8 次预热后测量使用同一份数据与 Three 加载器。排除下载、校验、GC 准备和 GPU 工作，环路贴图解码使用测试替身。
- 五个 GLB 对照了 9,311 个节点与 12,388 个属性。统计到的临时复制量从 265,093,693 降至 7,917,127 字节。这一数字不等于常驻内存节省量。
- 424 帧指南针和 8 组天空的对照测试未发现 RGBA 差异。几何可见性单独检查索引和镜面还原。

Eight warm Node 24 runs with the same Three loader measured a median of 345 → 195 ms for the static campus parser. Downloads, digest, GC preparation and GPU work were excluded. The loop image decoder was stubbed. The five GLB comparisons checked 9,311 nodes and 12,388 attributes. Instrumented transient copy traffic fell from 265,093,693 to 7,917,127 bytes. Resident memory savings were not measured. RGBA matched in 424 compass frames and eight guarded versus unconditional sky cases. Separate checks cover visible indices and mirror restoration.

## 复测 / Reproduction

从仓库根目录运行。指南针与导览员对照使用 V118 的完整 Git 树，需要本地有该版本的历史。
Run from the repository root with Node 24, project build prerequisites, Playwright and Chromium. Compass and guide comparisons require Git history containing the V118 tree.

```bash
python3 tools/native/build.py --v119
bash tools/native/verify87.sh --built
node tests/native/v87/compass119.cjs
python3 -m http.server 8104 --bind 127.0.0.1 -d dku-online
```

在另一个终端运行。Run in a second terminal.

```bash
mkdir -p build/roam
export TABLET_URL='http://127.0.0.1:8104/native/?lang=en'
node tests/native/v87/sky119.cjs
OUTPUT=build/roam TAG=campus node tests/native/v87/roam118.cjs
node tests/native/npc-ui.cjs
```
