# DKU Online · 校园场景与 NPC 导览

**Chicken201** · [启动校园](#启动校园) · [开发导航](docs/) · [NPC 编辑](docs/DKU-NPC-Director.md) · [V58 整合进度](https://github.com/gongzhenao02-eng/Chicken201/pull/2) · [Chicken101](https://github.com/gongzhenao02-eng/Chicken101)

<img width="32%" alt="水岸庭院" src="dku-online/src/native/gallery/02.webp"> <img width="32%" alt="田径场" src="dku-online/src/native/gallery/15.webp"> <img width="32%" alt="木栈道" src="dku-online/src/native/gallery/18.webp">

在昆山杜克大学的数字校园里自由漫步，寻找教室、参加活动、记录校园手记。这条主线包含 [V55 校园场景](docs/campus55.md) 和 [26 处室外 NPC 导览点](docs/DKU-NPC-Director.md)。[V58 整合提案](https://github.com/gongzhenao02-eng/Chicken201/pull/2) 已纳入 [V57 绿化](https://github.com/gongzhenao02-eng/Chicken201/pull/1) 与新地标。需要体验整合版时请核对 PR 的合并状态和目标分支。

## 启动校园

从 Git 克隆的仓库根目录执行命令。3D 构建使用 Python 3.12、Node.js 24、Pillow 和 NumPy。首次运行请在 Python 虚拟环境中执行 `python3 -m pip install Pillow==11.3.0 numpy==2.3.5`。

| 体验 | 运行命令 | 打开位置 |
| --- | --- | --- |
| 浏览器 3D 漫游 | `bash tools/native/launch.sh web` | [本机 8092 端口的校园](http://127.0.0.1:8092/native/)，保持终端开启 |
| 学术楼三层巡视 | 同上，或在游戏首页点「进入 AB」 | [直接到中庭](http://127.0.0.1:8092/native/?ab=visit) · [楼层和操作说明](docs/ab-tour.md) |
| 网页版人物和动作 | 进入校园后按 U 换装，Y 选动作，F7 预览 | [人物工作台](http://127.0.0.1:8092/native/lab/) · [启动、兼容模式和测试](docs/web-characters.md) |
| Godot 3D 应用 | `bash tools/native/launch.sh app` | 需可执行的 `godot` 命令，生成工程在 `build/native/app/` |
| 经典 Java 桌面版 | `java tools/Build.java --run` | JDK 17 或以上，[桌面端指南](desktop/) |

已下载独立网页包时，解压后在包含 `Start-DKU.cjs` 的目录运行 `node Start-DKU.cjs`，访问终端显示的网址。已下载桌面 JAR 时，运行 `java -jar DKU-Online.jar`。账号、同步与多人功能另需配套服务端。

## 开发入口

| 工作内容 | 源码与数据 |
| --- | --- |
| 校园建筑、植被、门位 | [场景生成](tools/native/) · [共享校园数据](shared/campus/) · [入口登记](shared/doors/) |
| Web 与 Godot | [TypeScript](dku-online/src/native/main.ts) · [GDScript](godot/native/campus.gd) · [共享数据](shared/) |
| 对话与 NPC 位置 | [导览数据](shared/campus/npc/npc-defaults.json) · [Web 逻辑](dku-online/src/native/npc-director/) · [Godot 逻辑](godot/native/npc_director.gd) |
| 角色与动作 | [角色生成](tools/cast/) · [动作与肖像](shared/cast/) |
| 论坛、频道、服务端 | [论坛界面](dku-online/forum/) · [频道](dku-online/channels.js) · [Spring Boot](server/src/main/) |
| 经典版与校园资料 | [Java 源码](desktop/src/) · [地点与社团](data/) · [图片](images/) · [音乐](music/) |

### 核对版本

| 目标 | 从这里开始 |
| --- | --- |
| 校园漫游和 NPC 对话 | [main](https://github.com/gongzhenao02-eng/Chicken201/tree/main) · 进入单机校园后，到南门找 Mei，按 Q 或使用触屏交互 |
| V57 植被与地面 | [PR #1](https://github.com/gongzhenao02-eng/Chicken201/pull/1) · 查看材质与植物变更 |
| V58 南门、校名墙与天文台 | [PR #2](https://github.com/gongzhenao02-eng/Chicken201/pull/2) · 包含 V57 的工作，核对这份整合提案即可 |

本地体验候选版时，在独立工作目录检出该 PR 的提交。合并进度、测试结果和冲突以 PR 页面为准。

## 验证与交接

修改 3D 场景后运行 `bash tools/native/verify.sh`。先看[构建与检查说明](docs/)，再选择对应模块的测试。双端构建会生成 `dku-online/native/` 与 `build/native/`，请在源码目录修改。独立包名称中的 `26` 是兼容旧脚本的编号。

[玩家手册](docs/next/DKU-Online-Manual.txt) · [自动化检查](https://github.com/gongzhenao02-eng/Chicken201/actions) · [待合并工作](https://github.com/gongzhenao02-eng/Chicken201/pulls) · [历版说明](docs/history/)

## 制作与授权

Zhen'ao Gong、Xueyao Jiang 开发。校园资料及照片来源包括昆山杜克大学官网。[校徽来源](https://www.dukekunshan.edu.cn/favicon-192x192.png)。音乐 *Carefree* 和 *Dream Culture* 由 Kevin MacLeod 创作，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授权。原曲链接与完整署名见游戏内 Credits 及[历版说明](docs/history/)。
