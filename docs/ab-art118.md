# AB 学术楼室内光照与展陈

本轮在 V117.6 的 Web 学术楼上增补细节。三层平面、可通行区域、镜头碰撞、原展陈、旗帜、节日开关和 75 个导览站位保持原样。进入 `/native/?ab=visit` 后，按 M 打开楼层图，在一楼选择“看展 · 水乡小品”，在二楼选择“看展 · 桥影组画”。入口跟随楼层图的步行或直接到达选项。三楼没有新增展览入口。

## 取景依据

查阅了[昆山杜克大学校园照片](https://www.dukekunshan.edu.cn/zh-hans/photo-gallery/)、[学校新闻《藏画于楼》](https://news.dukekunshan.edu.cn/zh-hans/campus-news/discovering-masterpieces-inside-dkus-academic-building/)、[同文英文版](https://news.dukekunshan.edu.cn/campus-news/discovering-masterpieces-inside-dkus-academic-building/)和 [Duke Today 的虚拟校园介绍](https://today.duke.edu/2018/02/duke-kunshan-launches-virtual-campus-tour)。下表的链接指向实际核对的照片或校方导览截图，仅供查证。游戏不会请求这些地址，仓库中未加入校方照片。

| 画面 | 从照片可见 | 在游戏中的处理 |
| --- | --- | --- |
| [中庭正面](https://newstatic.dukekunshan.edu.cn/mainsite/2024/01/07160942/ab-7-2.jpg)与 [Duke 导览斜视](https://today.duke.edu/sites/default/files/legacy-files/styles/story_hero/public/dkuvirtual.jpg?itok=r4i7ZeO7) | 细横木条间有长短不同的暖光，上部采光偏冷，白色折返梯、玻璃栏板和灰地毯围着蓝黄绿色软椅 | 在原模型 62 段真实缝隙里放入灯片。沿原顶梁区分透光顶板与侧廊，日夜亮度跟随游戏时段。沿用座椅和地毯的阴影，仅调材质和受光。 |
| [一楼走廊正面](https://newstatic.dukekunshan.edu.cn/news/2025/04/24163822/A-glimpse-into-Chinas-past-1-2.jpg)与[斜视](https://newstatic.dukekunshan.edu.cn/news/2025/04/24163842/A-glimpse-into-Chinas-past-2-2.jpg) | 大小不一的横竖黑白照片、细黑框、宽白卡纸、玻璃高光、小型标签 | 西侧展架和书柜之间新增两组共 12 幅原创水乡墨绘。使用有厚度的边框、内衬、纸面和随视线变化的微弱反光。 |
| [一楼三联画](https://newstatic.dukekunshan.edu.cn/news/2025/04/24164047/The-Life-of-Blooming.jpg)和[展墙侧影](https://newstatic.dukekunshan.edu.cn/news/2025/04/24164230/Scenery.jpg) | 三块竖画之间留缝，左侧有金色小牌，画框在白墙上投下短阴影 | 保留原图集里的三幅画，补金色说明牌和贴墙阴影。 |
| [二楼转角](https://newstatic.dukekunshan.edu.cn/news/2025/04/24164409/Mediterranean-corner.jpg) | 四块黄色和两块橙红色画布分组陈列，深色轮廓很醒目。校方文章注明每幅 120 × 100 厘米 | 利用原模型二楼电梯左侧空墙，以四幅、两幅的节奏并排挂在同一面墙上。用原创的桥拱、日轮和水纹串联画面。 |

## 还原范围

照片跨越不同年份。校方资料能确认楼层、展陈形式和部分尺寸，画作的精确墙位、木墙灯具数量、色温和照度无法单从照片测定。游戏里的槽位依据现有 GLB，画框位置避开原有家具、导视和行走区域。二楼不加转角隔墙，保留原走廊的宽度和视线。新增画面、英文作品名和展签均为游戏创作，与学校实际馆藏的作者、题名和内容无对应关系。灯光和接触阴影采用近似计算。

## 实现与复核

- `dku-online/src/native87/ab/art118.mjs` 首次进楼时绘制一张 1024 × 768 的 Canvas 图集。所有新增物件共用一个不透明网格和一个材质，共 622 个三角形、1,244 个顶点，索引与属性合计 44,784 字节。图集按 RGBA8 计算约 3 MiB，含完整 mip 链约 4 MiB。每个可见渲染通道至多新增一次绘制，无新增反射目标或动态阴影通道。
- `appearance.mjs` 先记录原拾取列表，再安装新增网格。原 GLB 的中庭地面和部分回廊表面共享平滑法线，水平面顶点法线的垂直分量约 0.576，低于原镜面门槛 0.94。改用几何面法线确定朝向，对这部分区域只用原镜面混合权重的 52%。低画质和移动档仍关闭地面反射。楼层牌只修正背面采样方向。
- 在仓库根目录运行 `node tests/native/v87/ab-art118.mjs` 和 `node tests/native/v87/ab107.mjs`。前者直接解码原学术楼 GLB，检验 71 个原网格、灯槽的 310 个射线采样点、展面朝向、楼层牌正反阅读方向、单合批预算、拾取、反射中断及资源释放。后者覆盖碰撞和镜头。首项测试以 CPU 代替绘制，实际色彩和远景细纹需在浏览器复核。
- 首次进入时，`art118.mjs` 仅在展览安装成功后登记两个额外观展位置，卸载时撤销。楼层图 `guide.mjs` 使用原有行走控制器和视角设置，保留全楼与各楼层的巡视编号、顺序和停留时间。`node tests/native/v87/wayfinding118.mjs` 在构建完成后检查路线。测试从 75 个原站位分别走向两处展览，覆盖开关圣诞树的 300 种组合，再运行中英文步行和直接到达流程。
- 示意机位使用 Three.js 世界坐标，顺序为眼位、目标、垂直视角。中庭可用 `[-7.65,1.6,2.4] → [1,4.1,-6.9] 64°`，二楼旗廊用 `[-1.546,6.62,7.614] → [.72,6.95,-6.4] 60°`，西侧小画框用 `[-11.88,1.8,-22.95] → [-8.17,1.82,-22.14] 42°`，电梯展墙用 `[17.21,6.62,7.85] → [17.21,6.65,11.32] 65°`。
