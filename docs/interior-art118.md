# V117.7 公共室内建模记录

本轮覆盖 22 间单层公共大厅。重点重做图书馆、创新楼、社区中心西楼和东楼、访客中心、行政楼和会议中心，另 15 间按原有 NPC 和房间用途补充接待台、阅读空间及局部陈设。入口、房间、路线、服务点、座位和交互由 V117.6 的场景数据决定。新增的家具、墙体细部和照明随进入房间时创建的室内模型一起加载。

## 校方公开照片

下表列出实际查看的照片。链接用于核对取材，游戏没有下载、嵌入或在线请求这些照片。

| 原始资料 | 照片中可确认的细节 | 在游戏中的处理 |
| --- | --- | --- |
| [图书馆学习空间导览](https://library.dukekunshan.edu.cn/blog/study-spaces-in-dku-library/) · [长桌](https://newstatic.dukekunshan.edu.cn/library/2025/09/18153237/image-2.png) · [自习区](https://newstatic.dukekunshan.edu.cn/library/2025/09/18152933/image.png) · [临窗区](https://newstatic.dukekunshan.edu.cn/library/2025/09/18154009/image-17.png) | 浅色长桌内嵌深色电源带，白色窄灯横跨桌面。自习区有蓝灰三角形地毯，窗外有低绿篱和行道树 | 将桌灯、服务槽和书本放在窗边，蓝灰地毯按阅读区分块 |
| [校方新校园报道](https://news.dukekunshan.edu.cn/campus-news/a-look-inside-duke-kunshans-bigger-and-better-campus/) · [图书馆茶室](https://newstatic.dukekunshan.edu.cn/dkumain/wp-content/uploads/2023/03/09173038/Library-tea-room.jpg) | 深木竖格栅与成组横档，投影有明显方向 | 在西侧阅读空间做实体格栅，保留原有自习室入口 |
| [创新创业中心参访记录](https://ine.dukekunshan.edu.cn/dku-welcomes-local-primary-school-students-for-themed-campus-visit/) · [设备照片](https://newstatic.dukekunshan.edu.cn/ine/2026/03/15210718/%CF%83%C2%A2%E2%95%9B2-1024x683.jpg) | 深色机身、透绿色观察面、上方控制屏 | 以这些外观特征设计嵌入式设备柜和显示屏。房间功能另参考[媒体艺术实验室设施介绍](https://ah.dukekunshan.edu.cn/media-arts-lab/facilities/) |
| [学校餐饮介绍](https://globaled.dukekunshan.edu.cn/visiting/highlights/housing-and-dining/) · [座位](https://newstatic.dukekunshan.edu.cn/wp-content/uploads/globaled/2023/09/05091507/20230908-DSCF9281.jpg) · [窗边](https://newstatic.dukekunshan.edu.cn/wp-content/uploads/globaled/2025/09/04084931/Community-Center-Interiors-019-650x650.jpg) · [柜台](https://newstatic.dukekunshan.edu.cn/wp-content/uploads/globaled/2025/09/04084922/Community-Center-Interiors-018-650x650.jpg) | 橙白座椅、浅色餐桌、线性白灯、橙色竖向砖、木色吊顶、双屏和托盘 | 西楼的三组座位周边使用成排桌椅，档口加入拼砖、托盘和悬屏。地点参考[校方餐厅位置说明](https://gsi.dukekunshan.edu.cn/campus-life/) |
| [社区中心东楼剧场活动记录](https://lcc.dukekunshan.edu.cn/news/event-report-2nd-chinese-theater-night/) · [演出照片](https://newstatic.dukekunshan.edu.cn/wp-content/uploads/lcc/2025/12/11135100/chinese-theater-night-1024x683.jpg) | 黑色灯架、向下照射的舞台灯和背屏，舞台位于观众前方 | 在活动室附近以深色舞台框架及原创背屏图案表达演出功能 |
| [二期校园实拍](https://news.dukekunshan.edu.cn/campus-news/first-steps-around-duke-kunshans-stunning-new-phase-2-campus/) · [访客中心外观](https://newstatic.dukekunshan.edu.cn/dkumain/wp-content/uploads/2023/05/24114257/Visitor-Center.jpg) | 大玻璃窗、灰色连拱、遮阳格栅与浅色石材。这张照片只展示室外 | 入口上方的弧形构件和格栅呼应外立面。室内展架、导览浮雕、地面罗盘由游戏设计 |
| [二期校园实拍](https://news.dukekunshan.edu.cn/campus-news/first-steps-around-duke-kunshans-stunning-new-phase-2-campus/) · [行政楼内景](https://newstatic.dukekunshan.edu.cn/dkumain/wp-content/uploads/2023/05/24114442/Admin-Building-2.jpg) | 落地窗、橙色转椅、白色办公隔板、活动矮柜、悬吊线灯与浅灰地毯中的绿色条块 | 办公桌、临窗洽谈家具沿墙布置。线灯下方保留原有参观路线 |
| [学校会议中心](https://www.dukekunshan.edu.cn/zh-hans/conference-center/) · [会议室](https://www.dukekunshan.edu.cn/_astro/Duke-Kunshan_Photography_Campus_Interiors_06.CPUemnQw_BJHek.jpg) · [礼堂示例](https://www.dukekunshan.edu.cn/_astro/ab-8.f59vPijR_Z20aGkl.jpg) | 会议室照片中有浅木高背书桌、蓝色坐垫、黑色椅背、桌牌、吊挂投影机和条形灯。礼堂示例采用金色木饰面和竖向壁灯 | 两处会议区保留蓝椅和木桌的组合，靠墙缩排。投影和灯具全部设于头顶。茶歇区用原创热饮台和杯具 |
| [会议中心餐厅外景](https://www.dukekunshan.edu.cn/_astro/cc-dining-2.CRF9bPhT_Z1bW0NW.jpg) | 临水建筑有连续四跨的浅色弧面、分叉式支撑和大面积玻璃，夜间可看到水面灯光倒影 | 湖心亭沿用 V117 改编的单层空间，借用此处的建筑语言。室内梁架、软垫与窗外立面属于设计推想，这张照片不能确认湖心亭内部布置 |

## 近距离展陈与设施

- **创新楼。** [媒体艺术实验室设施说明](https://ah.dukekunshan.edu.cn/media-arts-lab/facilities/)列出 IB 1042 的后期工作站和 IB 1031 的照片打印设备。游戏按原有打印区与项目展台布置宽幅出纸口、半悬打印样张、色样、电脑和实体形态模型。屏幕图案和展品为原创，房号未用来重排原有地图。
- **会议中心。** 室内长廊展示剖面模型、会议座席、悬挂展画和图形投影。剖面根据上表的浅木桌和台阶构思。屏幕曲线、波形和图示用于装饰，没有日程、真实研究结果或即时统计。
- **宿舍公共设施。** [校方宿舍设施介绍](https://campus-life.dukekunshan.edu.cn/residence-life/amenities-policies/)与[二期本科生宿舍说明第 2 页](https://newstatic.dukekunshan.edu.cn/mainsite/2026/01/22160640/26.01.16-Phase-2-UG-Residence-Hall.pdf#page=2)确认公用厨房、冰箱、洗衣、烘干和打印设施。在一期宿舍、研究生中心和原有对应房间的本科生院落中，按原房间入口设置厨房设备、滚筒机组、折叠衣物及打印柜。数量、配色、收纳与摆放均为美术设计。没有有效入口数据的位置不生成房间陈设。
- **武大杜克研究院。** [校方二期介绍](https://news.dukekunshan.edu.cn/campus-news/a-look-inside-duke-kunshans-bigger-and-better-campus/)确认教学和研究用途。汇报屏幕、装置、观察窗、曲面模型、悬挂导览图和灯片属于原创展陈。没有将这些道具标为真实仪器或在研项目。
- **图书馆和行政楼。** 临窗阅读席有实际椅背、支脚和内退桌面。期刊陈列使用原创封面。行政工位加入文件夹、纸托、文具筒、矮柜和隔板，物件在不同桌面上交替出现。

## 比例与边界

**逐点沿用**　使用 V117 的 `campus.json`、各室内 `.stand` 位图和 `meterScale`。出口和门牌由原始房门数据定位。座位、NPC、可走格和镜头碰撞继续由原来的交互逻辑管理。这里的 1∶1 指相对原版数据的坐标一致，照片不提供测绘尺寸。

**玩法尺度适配**　[图书馆楼层图](https://library.dukekunshan.edu.cn/floor-plan/)区分多个真实楼层，游戏保留现有单层布局。七处室内都沿既有墙面内退设置家具，进深最多为相应隔墙厚度的 45%。小型封闭格块内如有原始服务点或餐厅座位，按格块轮廓补地台与家具，避免四面高墙挡住室内视线。地图上的每个交互座位保持原坐标，装饰座椅没有新增操作。

**导览浮雕**　访客中心的校园模型来自 `campus.json` 内原有的 `plans` 建筑轮廓和高度。轮廓按南北方向每隔约 7.5 米或更短距离取样，相邻等宽条带合并为一块实体。模型采用上北下南、右东左西的布局，厚度按原高度额外放大约 41%，橙色标出访客中心，浅青色标出图书馆。道路、室内分层、实时位置和无障碍信息不在这个展品中。

**艺术补充**　书脊和索书号色带、窗外的分层庭院、楼内标识的摆法、桌面物件、悬挂装置、室内投光与屏幕图案均为程序化设计。新增屏幕没有实时报价、活动内容或可操作设备。具体颜色、排列、尺寸、展台位置和灯具数量为游戏内构图选择。

## 公共大厅接待点

原墙体沿不可通行格外轮廓向上生成，部分 NPC 的占位会被圈在 5.56 米高的墙内。七个重点场景的 12 处人物点和 3 组餐厅座位按原占位轮廓安放低柜或餐桌。其余大厅的 20 处人物点中，18 处所在的独立格块可直接识别，另 2 处连接建筑墙体。

| 场景 | 人物点 | 按原角色和用途所作的美术补充 |
| --- | --- | --- |
| 天文台、湖心亭、武大杜克研究院 | 3 | 桌面望远镜与星图册、写生架与笔筒、项目终端与工作灯 |
| 教职工中心两座院落、两处教师公寓、研究生中心 | 5 | 阅读台、局部照明、书册与学习终端 |
| 一期宿舍楼和本科生四座院落的公共大厅 | 10 | 住宿接待点的文件格和咨询终端，公共客厅的阅读桌与书本 |
| 两座后勤楼 | 2 | 物资格、工作单收纳与台面终端 |

这些道具属于艺术补充。已有 NPC 的身份、动作、朝向逻辑、静默状态和对话条件全部保留。桌台中央留出人物区域，保留原花盆、旗帜、照明、房间指示牌和地面材质。独立宿舍房间、画廊、教学楼和体育馆另有专用渲染路径。

天文台志愿者与一期宿舍助理两处使用逐行核准的局部占位。对照原图中占位及外围一格的 10 × 10 位图，匹配后仅在临时绘墙副本上分别降低 63 和 64 格，重新生成背墙与侧墙。位图有变化则跳过该处调整。原始行走格、出入口检测、镜头碰撞和接触阴影仍用完整原图。

## 回归检查

使用 Node 24，在项目根目录运行下列命令。第一项从源码创建真实打包数据的实例并验证几何，后两项在完成构建后核对正式模块。

```sh
node tests/native/v87/interior-art118.mjs
node tests/native/v87/hallways107.mjs
node tests/native/v87/bilingual112.mjs
```

- 检查 2.68 米门楣以下新增实体的世界坐标包围盒，逐格排除占用可走范围。核对真实出口触发、镜头距离、互动目标与双语门牌。另检查书架中的独立斜放书、餐椅支撑、导览浮雕、洽谈家具和会议投影设备。
- 室内新增几何并入现有盒体实例批次，沿用门牌和接触阴影贴图。桌椅、格栅、灯具与墙体一起缓存和释放。测试同时检查贴图释放与单场景缓存大小。
- `tests/native/v87/desk-views118.json` 为每名公共大厅 NPC 保留一个原格单位的机位。前 20 处为公共大厅，后 12 处为重点场景。自动检查 32 个机位可走、目标人物存在、看向人物的四条视线均避开模型中的墙体和家具。另从人物周围 2.3 米处的 48 个方向检查可走机位的视线，并检查两处附墙占位在外围变化时会跳过调整。
- `tests/native/v87/interior-art118-views.json` 提供 15 个可走的展陈特写和纵深机位，覆盖媒体工作站、打印样张、会议模型、书刊、公共厨房与洗衣区、湖心亭、研究院等。
- 真实画面通过 `tests/native/v87/rooms118.cjs` 的入口、书架、窗边等机位单独检查。几何测试不测物理 GPU 帧率。
