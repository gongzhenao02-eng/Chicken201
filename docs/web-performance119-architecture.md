# DKU Online V119 Web 性能维护手册

锁定团队 V119 备份提交 `e03f4030d5e0b83b6c191b2738985e113a9475b4`，优化版游戏代码截至 `f321671`。参考 [V119 试玩说明](../tools/native/release87/PLAY119.md)、[主线性能说明](performance119.md) 和 [本次交付](web-performance119-handoff.md)。模块名保留开发时的编号。下文按运行顺序同时说明 V119 已有机制和本轮改动。

## 从源码找到运行中的模块

| 路径 | 用途 |
| --- | --- |
| `tools/native/build.py --v119` | 官方构建入口。根据版本选择校园、光照、角色、Web 和客户端数据，生成可发布内容 |
| `tools/native/finish.py` | 整合共享着色代码。`build.py` 还会注入地标校验值，直接把 TypeScript 去类型后放进成品目录会漏掉这些步骤 |
| `dku-online/src/native87/` | 现行 Web 入口、场景、分区、材质、DKU OS、AB、宿舍等。目录名沿用原生版接入时的编号 |
| `dku-online/src/native/` | 共用的相机、地标、NPC 导演等。构建把选中的文件编译或复制到 Web 的 `native/` |
| `shared/campus/`、`godot/` | 构建读取的共同素材、着色代码及独立客户端源。Web 使用 Three.js r180 和 WebGL 2 |
| `tools/native/package.py --v119 --web-only` | 生成含本地 HTTP 服务、资源清单和离线资源的 Web 发行包 |
| `tools/native/portable87/build.py` | 另行构建可携带包，须复核内联 Worker、资源地址与校验值 |
| `tools/native/verify87.sh --built`、`tests/native/v87/` | 项目原有集成测试。性能脚本及复现说明位于 [perf119](../tests/native/perf119/) |

**正式验收使用构建包。** 核对 `run116.mjs`、分块模块、地标二进制摘要与离线清单。模块直接运行和临时增量构建仅用于定位。若出现地标回退、资源错误、后台节流或上下文丢失，需独立标注。

## 一帧经过哪些系统

```text
浏览器事件与异步任务
├─ 键盘、指针、触屏 → controls / Orbit → 移动意图、视角目标
├─ DKU OS → home、present、openPanel、show → 地图、资源、设置、个人页
├─ 分区页和光照 Worker → 候选数据 → 校验、按预算发布
└─ 资源缓存、着色程序完成通知、联机同步、定期存档

requestAnimationFrame → main.ts frame / advanceFrame
├─ 读取时间差，处理页面可见性、平板、剧情、室内、相册等状态
├─ 采样控制与联机输入
├─ 本地累计时间 → 每 1/60 秒 pilot.tick 或 travel.step
│  ├─ 行走、跑步、滑板、跳跃、碰撞、地形高度、门和楼层
│  └─ 保留最后一组通过碰撞检查的位置供显示
├─ 圈速、任务、存档请求、NPC 导演、天气、提示、路线与 HUD
└─ LocalPose.sample → view.ts draw
   ├─ 相机、视角、环境、太阳、天气、材质、分辨率
   ├─ 可见性、分区预测、树木与地标、演员、动画、交互标记
   ├─ reflect47 → 共享室外平面反射目标，按层、画面和时钟决定是否更新
   ├─ 处在 AB 时按条件更新 floorReflection
   ├─ 主相机的保守剔除和深度预绘 → 主颜色渲染 → 恢复临时状态
   └─ 异步准备后续细节，按状态请求下一帧
```

`r.render` 返回只代表 CPU 已发出命令。驱动可以延后执行，浏览器还要合成 WebGL 和 DOM。主线程、GPU、合成器可并行，不能把各自的时间相加当成显示帧时间。窗口失去焦点和菜单期间的 rAF 也不能冒充校园在持续出新画面。

### 启动、移动与存档

1. `main.ts start` 加载语言、校园元数据、角色和本地身份，恢复日记，建立移动与碰撞状态。DKU OS 可早于三维场景就绪。玩家早期修改时间时，等其 NPC 生活记录加载后应用，保留原有日程进度。
2. `view.ts view` 创建渲染器和各相机，启动出生点分区与必要资源，准备入场程序。可见帧、分区安全就绪、允许移动、完整光照程序接管、离线包备齐是不同时间点。测试需分别记录。
3. 本地主循环限制一次接受的时间差为 120 毫秒。原先就有 60 Hz 步进及水平插值。这次让 `native/orbit.ts LocalPose` 同时处理滑板、跳跃高度与速度，向角色和跟随镜头提供同一时刻的显示姿态。地面约束和位置检查仍使用原来的运动数据。镜头使用有界的阻尼响应，处理正负 π 接缝、方向反转和减少动态效果偏好。
4. 跳转、跨门、换层、加载、联机位置校正和暂停重置显示历史。显示坐标只传给绘制函数。碰撞、任务判定、网络和存档继续使用真实模拟位置。页面隐藏时清输入并保存，回来时重置计时。平板存在时保留 UI 和联机事件循环，仅在允许时复用冻结背景，尺寸、画质、场景及特定状态改变会触发重新绘制。
5. 本地服务的浏览器存储以来源隔离，换端口会出现独立档案。独立试玩不读写用户原有来源的账户、浏览器缓存和存档。自动化在临时浏览器中使用本地访客，存档测试不代表线上账户同步已通过。

### 地图数据和离线资源

- V119 的 39 个室外分区承载同一份模型的不同数据页。原版 `regions86.mjs` 已支持视野和路径优先、转向预测、移动速度前瞻、跳转插队、后台填充和离线准备。启用节流时只有 1 个读取槽，通常最多 2 个。真实门和近区安全检查使用原范围，预测只影响优先级。
- 主线程先在脱离场景的几何体上安装属性。发布切片用约 1 毫秒的目标预算，紧急和在视野内的页用 1.6 毫秒。预算只控制片间让出机会，单项处理仍可能超时。发布完成后再切换可见数据。保留地面、门和碰撞数据的有效期。
- 原有 `region-codec88.mjs` 先解压并核对几何数据，再用可复用的暂存数组筛选反向重复三角面，为需要的片段预计算包围盒。已加载分区数量有界，保留已有的驻留策略。本轮增加光照数据解码入口。
- `daylight.ts` 与 `regions86.mjs` 复用解码协议，另设临时 Worker 解码 6 层光照图及 18 层反射探针。通过可转移缓冲交接，结束后释放 Worker。保留摘要核对和无 Worker 回退，避免和出生点页面争用同一解码队列。纹理在条件允许时与着色器编译重叠准备。
- 下载失败、离线缓存不完整、WebGL 上下文丢失为三类故障。逐项记录服务端请求、缓存版本、控制台、`webglcontextlost` 和恢复入口，禁止把失败后出现的空场景算作高帧率。

### 从提交到显示

1. `view.ts draw` 更新环境、分辨率、镜头、视锥以及校区和建筑批次，刷新区域、玩家、导游、门、轨迹和任务提示。可选的水面、橱窗和学术楼地面反射要在主画面前单独渲染。最后才是主画面提交。切换目标可能改变材质程序。只读最后一次 `renderer.info.render` 无法描述整帧成本。
2. `blocks85.mjs pinStaticTree` 只处理已完成组装且没有动画的整体。先求一次世界矩阵，之后允许批次显隐、索引范围、材质和实例数据改变。同一帧有多次反射时也不用重复沿静态分支向下走。动态门和会移动的物体必须放在别的根节点上。将来修改深层子节点时，应恢复矩阵传播，或在重新组装后再冻结。
3. `iris.ts` 只在相同场景、连续视角和一致画质等条件下，给两道远树冠阈值增加 6% 的退出缓冲。靠近时仍按原阈值恢复细节。保留软件渲染步行路径、观景模式和镜面范围。尝试过的额外分层剔除没有保留。
4. `depth105.mjs` 在 Three 已完成可见性判定之后，取当前不透明列表中适合的项目，提前写一次深度。由同一套顶点程序、实例矩阵、地面开口和稍宽松的人物让位窗口决定。正式着色仍按原顺序提交，同深度仍可绘制。这样会增加一部分三角形和绘制调用，减少被遮住像素的复杂着色。它只用于符合条件的 Windows 桌面主画面。透明玻璃、穿孔、混合远景、额外镜面、调试覆盖材质不参加。
5. 主通道 CPU 时间包含在 JavaScript 等驱动返回的时间。提交间隔还包含主线程之外的调度、GPU 背压与浏览器节拍。计时查询覆盖其括住的 GPU 命令。浏览器报告的合成反馈可以有重复帧，物理扫描输出和按键到实际发光需要外部测量。浏览器可见回调、游戏提交、定时器结果和合成反馈应保留各自独立的序列。

### 资源首次使用

- 团队 V119 已有 `geometry85.mjs parseCampus119`。单 BIN 的非压缩 GLB 满足约束时，紧凑属性直接借用输入数据，别名视图保留独立可写副本。独立根节点可以分批处理。布局不兼容时回到原加载器。本轮沿用该路径。
- 图书馆等地首次看到地标的长停顿，能在 `getProgramInfoLog` 的调用栈上找到。屏幕和反射目标原本走两个程序。地标已经在片元末端给出显示颜色，`native/landmarks.ts` 直接声明 GLSL3 接口，让相同源码共享。保留玻璃、楼体和反射的纹理与着色计算。
- 树叶、立体字、蒙皮的顶点格式也会影响驱动首次绘制。叶标识的 0 和 1 改为归一化字节 0 和 255，立体字角色编号使用精确的浮点整数。与相邻网格统一输入类型，避免异步链接完成后又同步生成布局。[ANGLE 的 D3D 程序实现](https://raw.githubusercontent.com/google/angle/main/src/libANGLE/renderer/d3d/ProgramExecutableD3D.cpp#L1094-L1123)解释了输入布局为何有影响。
- `warm105.mjs`、`view.ts` 和 `cast.ts` 用临时物体准备真实使用的天空、树木、人物、轨迹及镜面变体。只有确认程序链接成功时，才在绑定反射期间跳过驱动的成功日志读取，随即恢复调试状态。失败、没有相应接口、显式启用 `?shaderLogs=1` 时保留诊断。复查 [r180 的异步准备](https://raw.githubusercontent.com/mrdoob/three.js/r180/src/renderers/WebGLRenderer.js#L1330-L1369)、[首次使用时的日志读取](https://raw.githubusercontent.com/mrdoob/three.js/r180/src/renderers/webgl/WebGLProgram.js#L859-L875)和[着色器缓存键](https://raw.githubusercontent.com/mrdoob/three.js/r180/src/renderers/webgl/WebGLPrograms.js#L369-L384)是升级 Three 前的必要步骤。
- `surface.ts` 保留快速入场、完整室外、低档及移动端、可选细节程序。支持 [KHR 并行编译](https://developer.mozilla.org/en-US/docs/Web/API/KHR_parallel_shader_compile)时，首次切换低档先用可绘制的入场材质，目标程序就绪后接管。在这段等待期间画面还未达到目标档的最终效果。应分别记录按钮响应、等待过程最长卡顿和目标程序实际生效时间。
- 学术楼和部分导游的 RGBA 纹理可以逐条上传。原图只解码一次，完成时统一生成 mip 链。渲染中断保留重新上传的路径。已知的 WebGL 像素存储状态需要在交还主循环前恢复，避免重复同步查询，参阅 [WebGL 阻塞调用说明](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_best_practices#avoid_blocking_api_calls_in_production)。首次进入学术楼前还会分帧准备不同程序的首个顶点布局，使用独立小目标，避免污染正常镜面。

### 首次到达与材质就绪

- `stream105.mjs` 在 39 个区域发布完成后检查已解码静态对象。按 18 个环路站点周围的距离、面向、半径和覆盖站点数排序。只在符合条件的 Windows 桌面使用，要求报告至少 8 GB、细指针、未开省流、正常模式、没有后台隐藏或区域切换，且上一帧间隔小于 45 毫秒。低档和移动档不执行。总上限 48 MiB，常规批次至多四份、384 KiB，单份过大时仅允许单独处理至 2 MiB。预算统计顶点属性，实际驱动占用还包括对齐、索引和其他资源。
- 预上传对象只借用几何体。r180 的 [投影循环](https://raw.githubusercontent.com/mrdoob/three.js/r180/src/renderers/WebGLRenderer.js#L1663-L1704) 先调用 [WebGLObjects.update](https://raw.githubusercontent.com/mrdoob/three.js/r180/src/renderers/webgl/WebGLObjects.js#L9-L18)，随后才决定材质是否加入绘制列表。因此隐藏材质的代理能预备 [顶点属性](https://raw.githubusercontent.com/mrdoob/three.js/r180/src/renderers/webgl/WebGLGeometries.js#L66-L72)，无需颜色或深度绘制。[索引](https://raw.githubusercontent.com/mrdoob/three.js/r180/src/renderers/webgl/WebGLBindingStates.js#L25-L34) 仍按真实绘制需求上传。原几何体继续拥有 GPU 资源。判断是否已有释放监听器只用于跳过预取。Three 版本不同会停用这条路径。
- 扩大深度预绘的条件是室外正常视角中持续出现超过 18.5 毫秒的帧。负载累计约 0.32 秒后启用，恢复到 13 毫秒以内并累计约 1.8 秒后退回窄范围，反向样本会消退累计值。单次异常长帧和暂停不会单独触发切换。这个机制不改渲染尺寸。
- `palette105.mjs` 把完整外景按可达材质分成六组，低档铺装分成四组。只有满足程序源码和材质取值约束才会特化。某组编译失败时退回原来的通用程序，所有必要变体同时就绪后才换用。增加或重排材质类型时运行 `palette.cjs`、`surface_fallback.mjs`、`coverage.cjs`，覆盖普通、反射、晴雨和星月夜，对照未特化的同帧颜色。`?noPalette=1` 可用于故障隔离。
- `tools/native/npc-assets/guide-motion105.mjs` 按同一套 Web 角色模型、朝向、1.72 米拟合和脚底接触算法，生成独立的待机、行走和跑步采样。43 套带骨骼模型各取一个内容寻址的文件。组装时原精度保留，浮点字节按位置分组后用 gzip 压缩。`guideMotion105.mjs` 按需读取、校验对应的骨骼节点和名称，重绑到当前实例。每套素材都用新解析的场景和在线解算器复核。缺失、损坏、节点不匹配或没有解压能力时仍可走实时计算。日程、动作选择、蒙皮、对话表情、编辑器和桌面动作集独立保留。空闲模板按 32 MiB 预算回收，活动实例可以超过该上限。

### UI、室内与寻路

- DKU OS 减少快捷打开时被遮挡的桌面动画。Windows 精细指针下保留缩放和淡入，省去全窗口圆角的逐帧裁剪。部分 Intel D3D11 设备用原有的平板刷新节奏轻微更新状态图标。遵循减少动态效果偏好。
- 路网复用带符号的门索引，楼层数据在构建期准备并校验。室内查询先缩小候选范围。Windows 的楼层高度图按画布、楼层与尺寸复用，画布以弱引用作键。
- `rally111.mjs` 用纯色区间绘制投球条。色带边缘可能有像素取整差异。
### 在 Windows 上解读浏览器时间线

用 `adapters.py` 获取本次开机的 DXGI LUID。重启后重新读取。该值来自 [适配器描述](https://learn.microsoft.com/en-us/windows/win32/api/dxgi/ns-dxgi-dxgi_adapter_desc)。诊断进程通过 Chromium 的 [图形开关](https://raw.githubusercontent.com/chromium/chromium/main/ui/gl/gl_switches.cc) 和 [显示适配器选择](https://raw.githubusercontent.com/chromium/chromium/main/ui/gl/gl_display.cc) 请求 D3D11 和目标 LUID。以实际 WebGL 渲染器及浏览器诊断结果为准。显卡输出路由、驱动电源策略、双显卡复制路径和浏览器合成会影响结果。

- `trace.cjs display` 获取浏览器的显示反馈，`presentation.py` 同时给出去重结果和提交间隔。[Viz 显示反馈](https://raw.githubusercontent.com/chromium/chromium/main/components/viz/service/display/display.cc) 和 [DirectComposition 呈现](https://raw.githubusercontent.com/chromium/chromium/main/ui/gl/dcomp_presenter.cc) 可以帮助解释反馈合并、延迟和丢弃。外接高速摄影或光电设备才可以独立验证整条输入到屏幕的链路。
- `trace.cjs first-settings-loop` 重复收起平板。`first_panel.py` 可比较主线程、GPU 进程、回调间隔和合成反馈。只要跨过输入边界，相邻两个阶段都可能记到同一停顿，不能按阶段直接相加。检查 [Chromium 交换链 Present 代码](https://raw.githubusercontent.com/chromium/chromium/main/gpu/command_buffer/service/shared_image/dxgi_swap_chain_image_backing.cc#L223-L265) 和 [Microsoft 的呈现说明](https://learn.microsoft.com/en-us/windows/win32/api/dxgi/nf-dxgi-idxgiswapchain-present)。`Present` 范围包含调用驱动和某些情况下的同步，时间线能指向等待位置，不能单独判定是游戏、显卡驱动、浏览器还是桌面合成器的内部缺陷。
