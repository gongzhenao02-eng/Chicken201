# DKU Online V88 · 加载、转向与资源目录

V88 基于 [V87 的 82ee9a3](https://github.com/gongzhenao02-eng/Chicken201/commit/82ee9a3e3a4aacb16c01abc68054ffd42b283ab8)。原有场景模型、碰撞网格、相机距离与画质选项保持不变。构建脚本继续使用 native87 的源码目录，旧参数 `--v87` 等同于 `--v88`。复现旧版本时请检出对应提交。

## 构建和游玩

按[仓库说明](../../README.md#启动校园)安装依赖。在仓库根目录执行，命令可按需要选择。

| 任务 | 命令 |
| --- | --- |
| Web 开发预览 | `bash tools/native/launch.sh web` |
| Web 与 Godot 4.8 压缩包 | `bash tools/native/launch.sh packages` |
| 生成免服务器便携版 | 安装 `npm install --no-save --no-package-lock esbuild@0.28.2` 后，执行 `bash tools/native/launch.sh portable` |
| 仅打包已经构建的网页 | `python3 tools/native/package.py --v88 --web-only` |
| 旧浏览器无 DecompressionStream 时 | `python3 tools/native/build.py --v88 --raw-regions` 然后仅打包已构建的网页 |

发布包在 `build/native/release/`。将 Web 包整体解压并运行 `node Start-DKU.cjs`，便携版则解压后打开根目录的 index.html。自行托管时要让 .mjs 返回 JavaScript 类型。分片名以 .gz.bin 结尾，提供原始二进制，勿由服务器按 gzip 文件再次解码。浏览器禁用 Worker 时自动使用页面内解码。便携版继续单独压缩 4 MiB 数据块。

## 复测结果

| 项目 | V87 | V88 | 范围 |
| --- | ---: | ---: | --- |
| 首帧前分片与索引 | 78.31 MB | 37.29 MB | Chromium，352 × 210 视口，出生点动态画质，13 个响应 |
| 39 个分片总字节 | 182,088,088 | 83,593,237 | 不含分区索引、音乐、人物或其他游戏资源 |
| Godot 环路筛选 P95 | 8.85 ms | 7.43 ms | 432 个机位 |
| Godot 出生点转向筛选 P95 | 5.63 ms | 4.65 ms | 144 个角度 |
| Godot 西溪转向筛选 P95 | 10.44 ms | 7.78 ms | 144 个角度 |
| 资源目录首次布局中位数 | 141.2 ms | 11.6 ms | 2,099 条合成目录，关闭 3D |
| 连续 15 次搜索合计 | 21.2 ms | 14.1 ms | 5,680 条合成索引，关闭 3D |

Godot 数值取三轮交替测试的中位数。P95 是 95% 的样本不超过的耗时。仅计 CPU 筛选和更新，启动静态内存峰值约增加 0.40 MiB。Web 使用约 0.71 MiB 边界缓存和少量整数索引。全程游览后仍保留已加载的分区。软件渲染环境无法代表同学的实际 GPU 帧率。请在目标设备按 Shift + P，固定视角、分辨率、季节和画质，分开记录首次进场与第二圈的表现。

## 加载约束与测试

- 地图分片解压后核对长度，有 Web Crypto 时再核对 SHA-256。公共模型和出生点附近优先，镜头朝向用于提前加载。开启节省流量时跳过推测性加载。首次显示与地图跳转保留等待检查。正常第三人称行走时，如果整个分片的包围范围都在相机 90 米以外，允许稍后补入；近处缺少模型仍会等待。
- 仓库根目录运行 `bash tools/native/verify87.sh`。已有 V88 构建产物可加 `--built`。该脚本覆盖分片还原、延迟补入、镜头遮挡、路线与离线文件。运行 `node --disable-warning=ExperimentalWarning tests/native/v87/court88.mjs` 复核实例结果。[Godot 复测](../../tests/native/v87/compare88.md)说明如何交替运行两版。
- 资源构建检查使用 `python3 -B tests/native/v87/resource_catalog88.py`。安装 Playwright 和 Chromium 后可用 `CHROME=/path/to/chromium node --disable-warning=ExperimentalWarning tests/native/v87/resources88.cjs /path/to/unpacked-v87`。测试使用临时合成条目，原本的 59 个资源和 40 个地点均需保留。

## 下一批资源

1. 以稳定的资源 ID 关联 `data/campus-resources.tsv`、`server/src/main/resources/landmarks.json` 中的 resource 字段、`shared/language/targets.json` 的中英文标题与正文。桌面端要求官方 HTTPS 链接。地点和 NPC 关联需已存在。
2. 在 `shared/life/checks.tsv` 按 URL 登记核验结果。增加 checked 列，以 YYYY-MM-DD 记录新链接的实际核验日。旧条目沿用已有核验日期。办事流程可维护在 `shared/life/workflows.tsv`。重建后核对生成的服务目录和搜索入口。
3. 优先把标题、分类、关键词和入口放入列表。今后接入图片、PDF 等大附件时，在打开详情后再取；需要登录的内容留在有权限校验的服务端。当前版本没有接入新附件或账户数据。
