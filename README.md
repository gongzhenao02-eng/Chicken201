# DKU Online · V87 校园漫步

**Chicken201** · [启动校园](#启动校园) · [开发导航](docs/) · [NPC 编辑](docs/DKU-NPC-Director.md) · [V76 整合说明](docs/integration76.md) · [Chicken101](https://github.com/gongzhenao02-eng/Chicken101)

<img width="32%" alt="水岸庭院" src="dku-online/src/native/gallery/02.webp"> <img width="32%" alt="田径场" src="dku-online/src/native/gallery/15.webp"> <img width="32%" alt="木栈道" src="dku-online/src/native/gallery/18.webp">

从南门出发，在校园中与 26 处室外导览 NPC 互动。Web 端可巡视学术楼三层、换装和预览动作，还可以通过社区地图打开八个校园地点。沿校园环路可绕行天文台。[V77 水庭和环路](docs/model-calibration/west-court-77.md)与 [V78 中庭和桥前铺装](docs/model-calibration/courts-78.md)记录了实拍参照、模型估算和复查方法。完整入口与端别差异见 [V76 交接说明](docs/integration76.md)。

[V87 室外对照表与构建说明](docs/model-calibration/details-87.md)列出 32 组实景与模型的差异。按 M 打开地图，选择顺时针或逆时针走一圈，沿途查看校门、外卖柜、西溪步道与运动场。切换到秋季日光，可观察球场两侧的树冠、主轴草纹和亲水平台。按 Shift + P 查看网页版帧耗时。

[V82 的 200 处新细节和性能对照](docs/model-calibration/details-82.md)覆盖看台、体育馆、书院、公共空间、教学楼、水庭、绿地与环路。两端在加载时建立空间索引，漫步时只对视野附近的分组做逐个检查。

[V81 的 200 处近景改动](docs/model-calibration/details-81.md)分布在 9 个区域。沿东看台、体育馆、书院、连桥和水庭步行，可查看新增构件、植被和铺装。Web 与 Godot 使用同一份几何数据。

[V80 现场细节与复核机位](docs/model-calibration/details-80.md)覆盖西门、北环停车区、天文台、西溪、会议中心、教学区和运动区。水庭的木平台全年可见，冬季可看见沿石岸展开的浅滩。旧存档如果刚好落在新增车辆下方，载入时会移到邻近可通行位置。

[V79 实拍与模型对照](docs/model-calibration/details-79.md)记录了湖心亭北岸、图书馆至行政楼的铺地、书院、北环路和体育区的变化。文中附有复拍坐标及两端检查方法。

## 启动校园

从 Git 克隆的仓库根目录执行命令。V87 在 Python 3.12 与 Node.js 24 下验证。首次运行请在 Python 虚拟环境中执行 `python3 -m pip install Pillow==13.0.0 numpy==2.3.5 scipy==1.17.0`。

| 体验 | 运行命令 | 打开位置 |
| --- | --- | --- |
| 浏览器 3D 漫游 | `bash tools/native/launch.sh web` | [本机 8092 端口的校园](http://127.0.0.1:8092/native/)，保持终端开启 |
| 学术楼三层巡视 | 同上，或在游戏首页点「进入 AB」 | [直接到中庭](http://127.0.0.1:8092/native/?ab=visit) · [楼层和操作说明](docs/ab-tour.md) |
| 网页版人物和动作 | 进入校园后按 U 换装，Y 选动作，F7 预览 | [人物工作台](http://127.0.0.1:8092/native/lab/) · [启动、兼容模式和测试](docs/web-characters.md) |
| 社区预览 | 校园概览或校园社区 → 社区预览 | [地图与活动](http://127.0.0.1:8092/native/community.html) · 本机示例。点「原社区」进入原有页面 |
| Godot 3D 应用 | `bash tools/native/launch.sh app` | 需 Godot 4.8 的 `godot` 命令，生成工程在 `build/native/app87/` |
| 经典 Java 桌面版 | `java tools/Build.java --run` | JDK 17 或以上，[桌面端指南](desktop/) |

已下载独立网页包时，解压后在包含 `Start-DKU.cjs` 的目录运行 `node Start-DKU.cjs`，访问终端显示的网址。已下载桌面 JAR 时，运行 `java -jar DKU-Online.jar`。账号、同步与多人功能另需配套服务端。

## 开发入口

| 工作内容 | 源码与数据 |
| --- | --- |
| 校园建筑、植被、门位 | [场景生成](tools/native/) · [共享校园数据](shared/campus/) · [入口登记](shared/doors/) |
| V87 室外与分区加载 | [Web 端](dku-online/src/native87/) · [Godot 端](godot/native87/) · [环路](tools/native/loop84-source/) · [室外场景](tools/native/exterior87/) |
| Web 与 Godot 基础模块 | [TypeScript](dku-online/src/native/main.ts) · [GDScript](godot/native/campus.gd) · [共享数据](shared/) |
| 对话与 NPC 位置 | [导览数据](shared/campus/npc/npc-defaults.json) · [Web 逻辑](dku-online/src/native/npc-director/) · [Godot 逻辑](godot/native/npc_director.gd) |
| 角色与动作 | [角色生成](tools/cast/) · [动作与肖像](shared/cast/) |
| 论坛、频道、服务端 | [论坛界面](dku-online/forum/) · [频道](dku-online/channels.js) · [Spring Boot](server/src/main/) |
| 经典版与校园资料 | [Java 源码](desktop/src/) · [地点与社团](data/) · [图片](images/) · [音乐](music/) |

### 核对版本

[主线基准 88e3472](https://github.com/gongzhenao02-eng/Chicken201/commit/88e3472f25bdddb701d66cf2407a59d64098caca) 已包含 V57 绿化和 V58 地标。可查阅 [分支对照、入口与本地验证步骤](docs/integration76.md)。

## 验证与交接

修改 V87 场景后运行 `bash tools/native/verify87.sh`。生成网页包和 Godot 工程包用 `bash tools/native/launch.sh packages`。便携版依赖及复查步骤见[构建说明](docs/model-calibration/details-87.md)。`dku-online/native/` 与 `build/native/` 在重建时会更新，请在源码目录修改。旧的 `verify.sh` 仍用于基线测试。

[玩家手册](docs/next/DKU-Online-Manual.txt) · [自动化检查](https://github.com/gongzhenao02-eng/Chicken201/actions) · [待合并工作](https://github.com/gongzhenao02-eng/Chicken201/pulls) · [历版说明](docs/history/)

## 制作与授权

Zhen'ao Gong、Xueyao Jiang 开发。校园资料及照片来源包括昆山杜克大学官网。[校徽来源](https://www.dukekunshan.edu.cn/favicon-192x192.png)。音乐 *Carefree* 和 *Dream Culture* 由 Kevin MacLeod 创作，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授权。原曲链接与完整署名见游戏内 Credits 及[历版说明](docs/history/)。
