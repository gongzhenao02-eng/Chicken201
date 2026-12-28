# 综合体育馆 · 四层导览与首层方位

单人进馆后按 M 打开平面图。图上方为北，橙色箭头表示当前位置和朝向。切换楼层只预览，点图上的数字或下方同号按钮可以前往该区。S 表示中央旋梯，E 表示可通往校园的门。在本层把指针移到目标上，或用键盘聚焦对应按钮，可查看步行路线及估算距离。

## 设计依据

[有方刊载的 Perkins&Will 设计说明](https://www.archiposition.com/items/20230821064738)附有[综合体育馆一层平面图](https://image.archiposition.com/2023/08/20230821191315youfang49-e1692667676866.jpg)。图纸按北箭头阅读，西端为泳池，东端为多功能场。游戏根据这条顺序重新布置，并让三层挑空正对主球场。平面图直接绘制游戏场地，不包含原图或照片。

| 楼层 | 游戏空间 | 公开资料与推定范围 |
| --- | --- | --- |
| 1F | 从西往东依次为泳池、更衣廊、含咖啡区与攀岩墙的中庭、主篮球场及南侧看台、多功能训练场 | 上述首层图提供分区关系。西端 25 米八泳道泳池、四线攀岩墙和 180 座看台参考[校方场地介绍与照片](https://athletics.dukekunshan.edu.cn/sport-complex/facilities/)。东端一片安排排球练习，另一片画出纵向训练场。家具、隔墙和设备位置经过简化。 |
| 2F | 两间壁球室及舞蹈、武道、瑜伽空间 | 校方场地介绍能确认设施，具体楼层和相对位置按游戏空间推定。 |
| 3F | 260 米双道环廊、主场俯看区、力量、划船、单车及功能训练区 | [体育中心课程页](https://athletics.dukekunshan.edu.cn/sport-complex/programs-and-services/)确认功能训练区在三层。跑道尺寸参考场地介绍，其余布置推定。 |
| 4F | 六片羽毛球场、十张乒乓球台 | [羽毛球社活动页](https://athletics.dukekunshan.edu.cn/sport-clubs-list/badminton-club/)确认羽毛球区在四层。球台数量参考场地介绍，东西分布按游戏边界推定。 |

[开馆公告](https://athletics.dukekunshan.edu.cn/latest-in-athletics/its-go-time/)确认公共场馆共四层。实景首层图在中庭南北标有入口，游戏为兼容校园路网和旧存档保留南、西、东三扇可用门。建筑总尺度、开间、场边净距、柜台、楼梯形态与位置均有简化。隐藏剧情和人物为游戏内容，导览仅供游戏使用。

## 三层器材

[单车实拍](https://newstatic.dukekunshan.edu.cn/dkumain/wp-content/uploads/athletics/2024/08/24114500/s_Indoor-facilities-2.webp)可见黄色宽车架、双叉和黑色传动罩。[划船机实拍](https://newstatic.dukekunshan.edu.cn/dkumain/wp-content/uploads/athletics/2024/08/24114455/s_Indoor-facilities-1.webp)可见深色圆筒、黄色细环与斜支架。模型按照片估计比例。

[校方场地介绍](https://athletics.dukekunshan.edu.cn/sport-complex/facilities/)只说明两类器材合计 30 台。照片无法确认完整排数与各类台数。游戏暂沿用原有 30 辆单车和 10 台划船机，比官网合计多 10 台。待核实后调整 [gym111.mjs](../dku-online/src/native87/gym111.mjs) 的 `studioRows`，模型、地图与碰撞共用该配置。跑步机独立计数。

## 实现与回归检查

单人场馆采用向西为正的 X 轴、向北为正的 Z 轴。相对校园旋转 180°，门法向随场景切换。地图、模型与交互共用内场坐标。联机恢复原始门对象和站立区域。现有活动、场边剧情、分数和存档格式保留。

从仓库根目录运行以下检查。运动控制、站立区域和字体样式取自已构建的网页目录。浏览器检查需本地 Playwright 和 Chromium，可用 CHROME 指定可执行程序。

| 检查 | 覆盖内容 |
| --- | --- |
| `node tests/native/v87/field111.mjs` | 三扇门、五个游戏场景、33 个落点、存档迁移和活动成绩。 |
| `node tests/native/v87/sport119.mjs` | 实际步行穿门、室内外朝向、联机恢复和 270 条路径逐段通行。 |
| `node tests/native/v87/venues118.mjs` | 保留 V118 的旧模型前缀基准，V119 用独立的 `venues119.json` 验证五层全部实例。检查新几何与站立区、相机和交互视线。附加 V117.6 的 Git 树 ID 可回放原始模型。 |
| `node tests/native/v87/directory119.cjs` | 中英双语、桌面与窄屏、只预览不换层、路线、泳池落点、楼梯、队员和返回校园。设置 `DKU_SCREENSHOTS` 可输出双语四层导览图。 |
