# DKU Online · V119 校园漫步 / Campus Walk

**[V119 双语使用指南 / Bilingual guide](tools/native/release87/PLAY119.md)**

开局选择语言后，打开「校园地图 → 校园导览」进入宿舍、画廊或体育馆。收起平板可继续漫游。需要快速查询活动、教室或社团时，直接打开「今日校园」可跳过三维加载。用 `?menu=classic` 可进入原侧栏。

Choose a language and open **Campus Map → Campus tours** to find residence halls, the gallery and the Sports Complex. Put the tablet away to walk. Open **Campus Today** for events, study plans or clubs without loading the 3D world. Use `?menu=classic` to open the previous sidebar.

[V119 性能与画面验证 / Performance and visual checks](docs/performance119.md) · [V118 性能复测 / Performance replay](docs/performance118.md) · [V117 团队合并 / Team integration](docs/integration117.md)

**Chicken201** · [启动校园](#启动校园) · [开发导航](docs/) · [NPC 编辑](docs/DKU-NPC-Director.md) · [V76 整合说明](docs/integration76.md) · [Chicken101](https://github.com/gongzhenao02-eng/Chicken101)

<img width="32%" alt="水岸庭院" src="dku-online/src/native/gallery/02.webp"> <img width="32%" alt="田径场" src="dku-online/src/native/gallery/15.webp"> <img width="32%" alt="木栈道" src="dku-online/src/native/gallery/18.webp">

从南门出发，在校园中与 26 位导览员互动。Web 端可巡视学术楼三层、换装和预览动作，还可以通过社区地图打开八个校园地点。沿校园环路可绕行天文台。[V77 水庭和环路](docs/model-calibration/west-court-77.md)与 [V78 中庭和桥前铺装](docs/model-calibration/courts-78.md)记录了实拍参照、模型估算和复查方法。完整入口与端别差异见 [V76 交接说明](docs/integration76.md)。

**[V119 网页版](tools/native/release87/PLAY119.md)** 打开校园后，可在 [DKU OS](docs/DKU-OS.md) 的 15 个应用中查看地图、日历和活动。收起平板即可回到原来的校园位置。新版按[航拍资料](docs/model-calibration/aerial-92.md)调整了建筑外观、铺装、光照和水面反射，并更新了受地形影响的向导路线。

**[V111 Sports Complex · 综合体育馆](tools/native/release87/PLAY111.md)** 单人探索四层体育馆。M 打开导览，Q 在旋梯换层或与 Ivy、Miles、Nora 交谈。完成排球、篮球、羽毛球三场练习，找出器材登记册背后的故事。

**[V110 Eight Windows · 双语宿舍](tools/native/release87/PLAY110.md)** 选择 English，进入 Explore residence halls。A–H 各有英文馆名、角色、故事和收藏。按 M 找人，按 Q 交谈，阅读中可切换中英文。

**[V109 八扇窗](tools/native/release87/PLAY109.md)** 进入 A–E、G、H 找星形标记旁的新人物，按 M 查看线索和纪念册。G 栋右边是 24 点，左边是《借光》。

**[V108 F 栋西翼](tools/native/release87/PLAY108.md)** 新增 16 幅作品和 Stella 的故事《留灯的人》。进入 F 栋，按 M 选择「西翼 · 找 Stella」，或在两道红门之间左转。

**[V107 室内与碰撞](tools/native/release87/PLAY107.md)** 更新 23 处公共室内的墙面、照明、地面与镜头，校准学术楼三层、八栋宿舍和室外单人通行网格。

**[V106 Web 性能更新](tools/native/release87/PLAY106.md)** 优化校园移动时的建筑筛选、地图绘制和短时间内的宿舍回访。星月夜、各栋正门和联动任务继续可用。[对照测试](docs/web-performance106.md)

**[V105 正门与联动任务](tools/native/release87/PLAY105.md)** 给四个庭院补齐了八栋正门，保留东西门和公共大厅。单人模式从 A 栋银杏邮局老邵处接下《放映前的十一秒》，按顺序查访八位角色。F 栋画廊的星月夜剧情独立保留。见[门位与剧情复查](docs/lobbies105.md)。

**[V104 联合版](tools/native/release87/PLAY104.md)** 将 V92 的分辨率、滨水地形和 AB 修复以及 V93 的向导行程接入 V103 的室内、门和社区服务。单人模式在「今日校园 → 校园 NPC」中选人，可前往当前地点或公共入口，保留 A–H 主题馆的独立门位。在线文字问答默认为关闭。详见[构建与检查](docs/integration104.md)。

**[V93 校园 NPC](tools/native/release87/PLAY93.md)** 为 26 位导览员安排独立行程，使用角色包中的 26 个不同模型和配套动作。Web 单机模式下，导览员每天按时穿过校园，进入和离开 23 个常规室内场景。打开「今日 → 校园 NPC」可查看行程，或导入[角色 JSON](shared/campus/npc/characters.json)。行程、互动记忆与预设对话均可离线运行。使用源码启动本机服务时可选配 [DeepSeek 对话](shared/campus/npc/README.md)。

**V92 网页版**调整了 IB 台阶、桥面、沿水步道与铺装纹理，修复了学术楼室内加载报错。在「通用设置 → 渲染分辨率」选择自动、720p、1080p、2K（1440p）或 4K（2160p）。浏览器会保存选择。使用动态画质时，识别到 Apple 芯片的 Mac 默认在室外优先渲染 1080p，持续低帧率时逐级降至 900p、720p，负载减轻后回升。按 Shift + P 可查看实际渲染尺寸与帧率。

**V91 室内与社区整合版**保留 24 个室内场景和 66 个启用门位。另有 6 个旧门名会转到现在的入口。Web 单机的[学术楼三层巡视](docs/ab-tour.md)有 75 个不同停靠点。Godot 和联机模式沿用原有室内布局。两个客户端按最终室外碰撞图生成本机导航，绕开新增树木和路缘。

**校园服务** 在 Web 校园概览、社区和资源目录均有入口。可查询图书馆的 27 个学习空间、起草及发布公告、跳到 9 个论坛或频道、探索 46 个社团与对应的 3D 展位。查找教室、社团和学校资源可按 Ctrl / ⌘ + K。便携版完整解压后也可直接打开根目录的「校园服务.html」。

教室申请需本人确认发送邮件，研讨室与团队室由校方 EMS 处理。保存到本机的日历计划不代表校方预约成功。公告默认仅本机可见。合包模式中，开发者可发布全校公告，频道负责人可在自己的有效频道内发布。标有「本机」的论坛包含本机示例，正式交流请登录后进入「在线频道」。

[V91 校园资源](docs/model-calibration/resources-91.md)包含 157 个用途、9 个分类和 14 份办事清单。按 R 搜索，或单独打开发布包中的 DKU-Resources-91.html。

[V90 漫步界面与资源入口](docs/model-calibration/hud-90.md)说明公告、活动与目录的数据来源。点击右侧第四项「资源」或按 R 搜索，点击左上头像可查看个人页。

[V89 环路人行道与出入口](docs/model-calibration/walk-89.md)记录北侧宿舍与教工公寓两处复拍位置、铺装尺寸、车架布局和存档回归测试。按 M 选择校园环路，可以双向走完全程。

[V88 性能与资源目录](docs/model-calibration/performance-88.md)说明如何构建、复测和新增资源。网页优先读取镜头前方的分区，行走时可以继续移动并等待远处景物补齐。资源搜索支持中文输入法，扩容时将长列表分批显示。

[V87 室外对照表与构建说明](docs/model-calibration/details-87.md)列出 32 组实景与模型的差异。按 M 打开地图，选择顺时针或逆时针走一圈，沿途查看校门、外卖柜、西溪步道与运动场。切换到秋季日光，可观察球场两侧的树冠、主轴草纹和亲水平台。按 Shift + P 查看网页版帧耗时。

[V82 的 200 处新细节和性能对照](docs/model-calibration/details-82.md)覆盖看台、体育馆、书院、公共空间、教学楼、水庭、绿地与环路。两端在加载时建立空间索引，漫步时只对视野附近的分组做逐个检查。

[V81 的 200 处近景改动](docs/model-calibration/details-81.md)分布在 9 个区域。沿东看台、体育馆、书院、连桥和水庭步行，可查看新增构件、植被和铺装。Web 与 Godot 使用同一份几何数据。

[V80 现场细节与复核机位](docs/model-calibration/details-80.md)覆盖西门、北环停车区、天文台、西溪、会议中心、教学区和运动区。水庭的木平台全年可见，冬季可看见沿石岸展开的浅滩。旧存档如果刚好落在新增车辆下方，载入时会移到邻近可通行位置。

[V79 实拍与模型对照](docs/model-calibration/details-79.md)记录了湖心亭北岸、图书馆至行政楼的铺地、书院、北环路和体育区的变化。文中附有复拍坐标及两端检查方法。

## 启动校园

从 Git 克隆的仓库根目录执行命令。建议使用 Python 3.12 和 Node.js 24 或更新版本。首次运行请在 Python 虚拟环境中执行 `python3 -m pip install Pillow==13.0.0 numpy==2.3.5 scipy==1.17.0`。

| 体验 | 运行命令 | 打开位置 |
| --- | --- | --- |
| 浏览器 3D 漫游 | `bash tools/native/launch.sh web` | [本机 8092 端口的校园](http://127.0.0.1:8092/native/)，保持终端开启 |
| [校园服务页面](dku-online/hub/) | 同上 | [服务首页](http://127.0.0.1:8092/hub/) · [预约](http://127.0.0.1:8092/hub/#rooms) · [公告](http://127.0.0.1:8092/hub/#notices) · [论坛](http://127.0.0.1:8092/hub/#forums) · [社团](http://127.0.0.1:8092/hub/#clubs) |
| 学术楼三层巡视 | 同上，或在游戏首页点「进入 AB」 | [直接到中庭](http://127.0.0.1:8092/native/?ab=visit) · [楼层和操作说明](docs/ab-tour.md) |
| 网页版人物和动作 | 进入校园后按 U 换装，Y 选动作，F7 预览 | [人物工作台](http://127.0.0.1:8092/native/lab/) · [启动、兼容模式和测试](docs/web-characters.md) |
| 社区预览 | 校园概览或校园社区 → 社区预览 | [地图与活动](http://127.0.0.1:8092/native/community.html) · 本机示例。点「原社区」进入原有页面 |
| Godot 3D 应用 | `bash tools/native/launch.sh app` | 需 Godot 4.8 的 `godot` 命令，生成工程在 `build/native/app87/` |
| Web 与 Spring Boot 合包 | `bash tools/native/launch.sh combined` | 另需 JDK 21、Maven 3.9。生成 `build/native/release/DKU-Campus-119.jar` |
| 经典 Java 桌面版 | `java tools/Build.java --run` | JDK 17 或以上，[桌面端指南](desktop/) |

已下载独立网页包时，解压后在包含 `Start-DKU.cjs` 的目录运行 `node Start-DKU.cjs`，访问终端显示的网址。已下载桌面 JAR 时，运行 `java -jar DKU-Online.jar`。账号、同步与多人功能另需配套服务端。

要在本机联调账号、活动、频道与房间，先构建 Web 与 Spring Boot 合包。将生成的 `DKU-Campus-119.jar` 放入新的可写目录，在该目录中运行 `java -jar DKU-Campus-119.jar`。默认在当前目录的 `var/` 中使用 H2，访问[服务首页](http://127.0.0.1:8080/)、[三维校园](http://127.0.0.1:8080/native/)或[学术楼中庭](http://127.0.0.1:8080/native/?ab=visit)。联机需要已加入同一频道的账号。社区预览、个人原型页和集市仍使用浏览器本机数据。

## 开发入口

| 工作内容 | 源码与数据 |
| --- | --- |
| 校园建筑、植被、门位 | [场景生成](tools/native/) · [共享校园数据](shared/campus/) · [入口登记](shared/doors/) |
| V92 网页室外与分区加载 | [Web 端](dku-online/src/native87/) · [Godot 端](godot/native87/) · [环路](tools/native/loop84-source/) · [室外场景](tools/native/exterior87/) |
| Web 与 Godot 基础模块 | [TypeScript](dku-online/src/native/main.ts) · [GDScript](godot/native/campus.gd) · [共享数据](shared/) |
| V93 导览员与行程 | [角色数据](shared/campus/npc/characters.json) · [编辑指南](shared/campus/npc/README.md) · [Web 逻辑](dku-online/src/native/npc-director/) · [Godot 逻辑](godot/native/npc_director.gd) |
| 角色与动作 | [角色生成](tools/cast/) · [动作与肖像](shared/cast/) |
| 论坛、频道、服务端 | [论坛界面](dku-online/forum/) · [频道](dku-online/channels.js) · [Spring Boot](server/src/main/) |
| 经典版与校园资料 | [Java 源码](desktop/src/) · [地点与社团](data/) · [图片](images/) · [音乐](music/) |

### 核对版本

[主线基准 88e3472](https://github.com/gongzhenao02-eng/Chicken201/commit/88e3472f25bdddb701d66cf2407a59d64098caca) 已包含 V57 绿化和 V58 地标。可查阅 [分支对照、入口与本地验证步骤](docs/integration76.md)。

## 验证与交接

构建校园后运行 `node tests/native/v87/services92.cjs` 测试校园服务。需要 Playwright 与 Chromium，可用 `CHROME` 指定浏览器路径。只更改目录数据时运行 `python3 tools/native/services92.py` 重新生成数据文件。

修改 V119 场景后运行 `bash tools/native/verify87.sh`。生成网页包和 Godot 工程包用 `bash tools/native/launch.sh packages`。便携版依赖及复查步骤见[构建说明](docs/model-calibration/performance-88.md)。`dku-online/native/` 与 `build/native/` 在重建时会更新，请在源码目录修改。旧的 `verify.sh` 仍用于基线测试。

已有本次构建时可加 `--built` 复用。以下命令在仓库根目录执行，Godot 检查使用独立存档。合包检查会启动临时服务并验证入口、脚本与资源清单。

```bash
bash tools/native/verify87.sh --built
node tests/native/ab-routes.mjs
node tests/native/offline.mjs
XDG_DATA_HOME="$(mktemp -d)" godot --headless --path build/native/app87 --script "$PWD/tests/native/v87/interiors91.gd"
bash tools/native/launch.sh combined --built
python3 tests/native/v87/combined91.py
```

仓库沿用[社团资料缺图清单](migration/missing.json)。26 个社团的 34 张原海报尚未提供，条目和已有图片均保留。

[玩家手册](docs/next/DKU-Online-Manual.txt) · [自动化检查](https://github.com/gongzhenao02-eng/Chicken201/actions) · [待合并工作](https://github.com/gongzhenao02-eng/Chicken201/pulls) · [历版说明](docs/history/)

## 制作与授权

Zhen'ao Gong、Xueyao Jiang 开发。校园资料及照片来源包括昆山杜克大学官网。[校徽来源](https://www.dukekunshan.edu.cn/favicon-192x192.png)。音乐 *Carefree* 和 *Dream Culture* 由 Kevin MacLeod 创作，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授权。原曲链接与完整署名见游戏内 Credits 及[历版说明](docs/history/)。
