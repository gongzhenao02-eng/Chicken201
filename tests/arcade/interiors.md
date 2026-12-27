# 星环号与跳跳校园的回归检查

## 场景和角色

- `tools/arcade/orbit-layout.mjs` 以房间锚点生成错位隔墙、连通区、斜切舰体和门口。任务站的编号由 `orbit.mjs` 固定。调整隔墙时，检查 `portals`、`bounds` 和 `walls` 在两个小地图上的位置。
- `orbit-fittings.mjs` 中的 `place` 会根据摆设尺寸计算移动、视线和镜头使用的边界。每个区域应保留任务点和出生点的净空。两端在加载时根据舱板生成顶棚和装饰。调整墙板高度或厚度时同步检查 `hull.js`、`bulkheads.gd` 中的板件选择条件。
- 船员和跳跃角色共用 3 套 DKU 骨骼预设。角色原点在鞋底，世界单位为米。骨架驱动层按大腿和小腿长度求解屈膝角，膝盖完全伸直为零。着地补偿同时作用于外观和服装挂点。替换模型时需要检查骨名映射、脚底取样范围、头盔和腕部挂点。
- 新增平台时，在两个 `crew` 模块中核对表面高度、小部件、旋转与坡面。跳跃分数和落点仍由 `ArcadeMatch` 裁定。客户端的接触修正不回写服务端坐标。

## 走廊与分批落地

本轮对照目录为 `build/tidal`。保留上一版 `build/shipyard` 中两个游戏的 `after` 目录作为各自的 `before`，包括操作序列、录像和游戏压缩包。录制前把 `ARCADE_REVIEW_ROOT` 设为 `build/tidal`，把 `OLD_URL` 和 `ARCADE_URL` 分别指向上一版与新版的本地测试服务。两台服务使用独立的临时数据库。

- `orbit-layout.mjs` 的每条折线都从一个舱室中心走到另一个舱室中心，包含沿途拐点。共用路段的岔口也应写入折线。`orbit-navigation.mjs` 按路程生成到任务台的下一站。舱室凹入时不能用两房间中心的连线判断门牌朝向。双端都在门槛两侧对实际地板多边形取样。
- 打包后运行 `node tests/arcade/ship-geometry.mjs server/src/main/resources/arcade/orbit.gz`。该测试检查门、墙、摆设、出生点及全体导航节点到任务台的路径。使用 `clearance.cjs` 和 `chase-clearance.gd` 检查 Web 和 Godot 三档镜头距离。Godot 脚本读取 `ARCADE_PACKS` 下的 `orbit.gz`。
- 用 `check.ps1` 的类路径编译 `MatchChecks.java`、`SharedFilm.java`、`WaveFilm.java` 和 `PassageFilm.java`。依次运行 `campus.SharedFilm after build/tidal`、`campus.WaveFilm build/tidal/hop/after/waves`、`campus.WaveFilm build/tidal/hop/after/mixed --mixed`、`campus.PassageFilm build/tidal/orbit/after/passages`。走廊测试将角色设在各起点，随后只发送移动输入，双向检查并导出正向录像数据。
- 用 `soak.cjs 1800 build/tidal/network.json` 做 30 分钟满房联机。另用 `mixed.cjs --full` 对两个游戏分别做实机客户端入房检查。后一项使用 Web、Godot 和 14 个测试连接，无弱网模拟，图片保存于各自的 `after/web` 和 `after/godot`。连续注册两批账号时按本地服务的限速分开执行。
- Web 的 `skin-clearance.cjs` 在 `ARCADE_CAPTURE` 指向 `hop/after`、`hop/after/waves`、`hop/after/mixed` 时，分别输出到对比目录下的 `skin-check.json`、`wave-check.json`、`mixed-check.json`。混合组另用 `ARCADE_SKIN_FPS` 设为 20、40 和 120，记录为 `mixed-20.json`、`mixed-40.json` 和 `mixed-120.json`，完成后清空该变量。Godot 的三组输出在 `hop` 下保存为 `clearance.log`、`wave-clearance.log`、`mixed-clearance.log`。
- 将 `ARCADE_CAPTURE` 指向 `build/tidal/hop/after/mixed`，执行 `node tests/arcade/skin-clearance.cjs build/tidal/downlink-check.json --jitter`。该检查沿用 30 分钟测试的单向延迟和重传参数，逐帧选取最近送达的快照。输入保持原样，检查客户端在重复使用旧位置、跳过中间位置时的网格穿插情况。
- 在常规回放之外，对 `hop` 运行 `detail-film.cjs --waves --film`。对 `orbit` 运行 `rooms-film.cjs --tidal --film`、`rooms-film.cjs --tidal --annex`。另把 `ARCADE_CAPTURE` 指向 `orbit/after/passages`，运行 `hud-film.cjs` 和 `passage-map.cjs`，得到带位置标记的实跑视频。地图上的长度为实际跑动距离。所有实机视频来自脚本输入回放，独立于弱网测试。
- 完成常规左右对比与鸟瞰视频后，执行 `highlights.cjs --tidal`、`interiors-review.cjs --tidal` 和 `check-review.cjs`。最终检查解码每一段视频，在桌面宽度和窄屏下检查交互页。网页还会比对两个下载包与满房测试记录中的摘要。

## 构建和长测

在仓库根目录运行 `node tools/arcade/packs.mjs`，用 Maven 构建 `server/pom.xml` 后运行 `tests/arcade/check.ps1`。长测创建 32 个测试账号，请指向使用临时数据库的独立本地服务。以下示例在 PowerShell 操作，服务和测试各开一个终端。

```powershell
java -jar server/target/dku-campus-1.0.0.jar --server.port=8166 '--spring.datasource.url=jdbc:h2:mem:soak;DATABASE_TO_LOWER=TRUE'
```

```powershell
$env:ARCADE_URL = 'http://127.0.0.1:8166'
node tests/arcade/soak.cjs 1800 build/interiors/soak.json
```

脚本使用 Node.js、ws 或 Playwright。两间房同时计时。注册、换局和未全员进入游玩的时间不计入 1,800 秒。上行和下行各排队 50 ± 10 毫秒，按 1,400 字节分段抽样 2% 丢失，命中时该消息增加一个往返的重传等待，维持 WebSocket 的有序交付。建连、登录和握手使用本地网络。该测试覆盖同机多人服务和协议行为，无法测量真实公网链路、Wi-Fi 或 32 台设备的绘制性能。

## 画面、接触与回放

跳跳校园的多人检查还需编译 `LandingChecks.java` 和 `WaveFilm.java`。运行 `campus.LandingChecks` 检查支撑者在起跳、断线或退出时的状态。运行 `campus.WaveFilm build/interiors/waves` 录制分批落地、蓄力和起跳，运行 `campus.WaveFilm build/interiors/mixed --mixed` 生成 15 局逆序与错时起跳轨迹。逐个将 `ARCADE_CAPTURE` 指向这两个目录，在 Web 和 Godot 上运行下方的蒙皮检查。Web 检查可选用 `ARCADE_SKIN_FPS` 指定 20、40、60 或 120 帧，默认 60 帧。比较踩头高度时按每名玩家的支撑者编号配对，间距取鞋底最低点与头顶最高点的竖向差。

- 使用与 `check.ps1` 相同的类路径编译 `SharedFilm.java`，将 `build/arcade-check` 加入类路径，运行 `campus.SharedFilm after`。把上一个版本的原始操作、轨迹、游戏包和录像放到 `build/interiors/{hop,orbit}/before`，本版放在同游戏的 `after` 子目录。两个版本的静态客户端分开运行，分别设置 `OLD_URL` 和 `ARCADE_URL`。
- 设置 `ARCADE_GAME` 为 `hop` 或 `orbit`，`ARCADE_CAPTURE` 为相应版本目录。用 `replay.cjs` 生成截图，`hud-film.cjs` 录制正式视角。Web 渲染需要 Playwright、sharp、Chromium 和 FFmpeg，路径分别可由 `CHROME` 和 `FFMPEG` 指定。使用 `ARCADE_REVIEW_ROOT=build/interiors`、`HOP_SHOT=hop-full` 运行 `compare.cjs` 校验操作与帧数。运行 `detail-film.cjs --film` 生成半速近景。
- `rooms-film.cjs --film` 在两台客户端用相同的观察机位检查全部 31 个区域，选取 8 个连续展示。设置 `SHIP_TOUR=1` 用 `hud-film.cjs` 导出全舰鸟瞰，随后取消此变量并运行 `compare.cjs --flyover`。
- `clearance.cjs` 检查镜头和门洞。跳跳校园运行 `skin-clearance.cjs build/interiors/skin-check.json`，暗星计划运行 `orbit-sole.cjs build/interiors/orbit/sole.json`。原生检查需要把 `ARCADE_CAPTURE` 和 `ARCADE_PACKS` 设为回放目录和游戏包目录的绝对路径，使用 Godot 4 在 `arcade-godot` 项目下以 `--headless --script` 执行 `tests/arcade/skin-clearance.gd`。两端脚部测试使用实际蒙皮点和程序化平台表面，覆盖记录的姿势和站位。
- `interiors-review.cjs` 生成离线目录并对照长测包摘要。`check-review.cjs` 使用 FFmpeg 逐帧解码，再在浏览器检查页面和媒体切换。可将 `REVIEW_BROWSER` 指向带 H.264 解码器的浏览器。所有录像、回放和报告均放在 `build` 下，独立于游戏资源。
