# V91 校园资源

## 面向同学

Web 版按 R，或点右侧第四项。常用入口、办事、分类、附近和收藏在同一页面。试试输入「我想找自习室」「饭卡丢了」「借相机」或 LIB1124。办事清单中的「已看」只统计打开过的说明。附近推荐来自角色的游戏坐标，楼宇和 NPC 关联只是导览线索。去官网核对真实的办事地点和开放情况。

Godot 版在资源页提供办事指南、分类、收藏以及地点和 NPC 关联。Web 压缩包与便携包根目录还有一个独立的 `DKU-Resources-91.html`，支持中文、英文、搜索、清单和本地收藏。这个小页面可以单独转发，不加载校园模型，收藏与游戏存档分开。

## 范围和来源

2026 年 12 月 24 日整理。原有 56 条加 101 条，共 157 个用途、153 个不同网址。4 个网址分别承载两项用途，保留原有 ID，方便旧存档继续打开。已查阅校方公开目录、说明页和可检索的网页内容。3 个登录入口 DKUHub、Canvas、Mercury 保持 unverified，不代表已测试账户内操作。网页链接会变动，目录不包含私人课程、实时余位或登录凭证。

9 类资源包含学业教务、图书与写作、校园系统、科研探索、创作与设备、职业发展、吃住出行、活动与运动、咨询与支持。14 份办事清单的排列顺序是项目建议。每项都有学校入口，具体资格和办理流程以官网为准。

- 官方入口包括 [教务处](https://registrar.dukekunshan.edu.cn/)、[学业咨询](https://academic-advising.dukekunshan.edu.cn/)、[图书馆](https://library.dukekunshan.edu.cn/)、[信息技术](https://it.dukekunshan.edu.cn/)、[学生生活](https://campus-life.dukekunshan.edu.cn/)和[职业服务](https://careerservices.dukekunshan.edu.cn/)等，逐条 URL 见 [资源表](../../data/campus-resources.tsv)。
- 常用页面如 [能预约的房间](https://it.dukekunshan.edu.cn/instructions/book-rooms/)和[预约方式](https://it.dukekunshan.edu.cn/news-and-updates/self-service-room-booking-now-available/)分开呈现。公告目录只打开校方活动页，不推测具体日程。
- 新条目更新 `data/campus-resources.tsv`、`server/src/main/resources/landmarks.json`、`shared/language/targets.json` 和 `shared/life/checks.tsv`。保留已有 ID，更新 `shared/life/groups91.json`、`shared/life/trails91.json` 时用不带 resource 前缀的短 ID。未分组的条目构建时自动进入「新增资源」。新增地点和 NPC 关联前确认游戏中已有该目标。
- 生成网页、搜索索引和 Godot 数据用 `bash tools/native/launch.sh packages`。独立版也可在已有构建后运行 `python3 -B tools/native/service_cards91.py` 更新。离线压缩包见 [V88 构建流程](performance-88.md)。

## 回归

在仓库根目录、已构建的 V91 上用以下命令复测。Godot 测试用临时存档目录。

```bash
bash tools/native/verify87.sh --built
python3 -B tests/native/v87/resource_catalog88.py
CHROME=/path/to/chromium node tests/native/v87/hub91.cjs
CHROME=/path/to/chromium node --disable-warning=ExperimentalWarning tests/native/v87/resources88.cjs
XDG_DATA_HOME="$(mktemp -d)" godot --headless --path build/native/app87 --script "$PWD/tests/native/v87/hub91.gd"
```

浏览器回归在启动 3D 前装入正式数据和日记界面，拦截测试中的外链点击，核对实际网址。目录默认分批显示，每批 48 条，输入中文期间等待输入法完成组合。游戏帧率仍取决于设备和画质设置。
