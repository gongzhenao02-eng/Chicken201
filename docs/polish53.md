# DKU Online · 校园近景 V53

本轮按功能跨地点合并。319 条构件或算法记录合为 211 类，其中 31 类修补、166 类补景、14 类兼有两者。相同的照明、扶手、门牌或挂旗在多栋楼出现时沿用同一编号。新增生活场景属于艺术创作，坐标为游戏内的米制数值。已有出入口注册表保持不变。

## 在场景里检查

| 模块 | 地点与关注点 | 快照名 |
| --- | --- | --- |
| court53 | 会议中心北池折板、水线与格栅廊，白石缝隙、地影和蓝椅朝向 | Rim, DawnArch-gold, StoneFront, Board |
| rooms53 | 15C、设备间、研究生楼门区、IB 木顶廊与 AB 西侧梯道 | Sunroom, P3838a, Steps-night, Columns, Slot |
| walk53 | 会议中心、AB、IB 各门区，AB 西侧双池与人行横穿 | D01, 45-Gate, D05, Iris, D10, D09 |
| garden53 | 环路过街、桥面、码头、场边设施与浮床 | Sign, WalkNight-night, Deck, Team, Lotus |
| life53 | 红楼排练台和草坪观测角 | Stage, Stage-night, Air |

IB 北侧两座矮墩与通行掩码同步向门厅退让 1.168 米。验收时检查横向人行线 Z = 114.16、66 个启用入口各自的室外点和触发点。临水装饰与舞台上的器材沿用所在结构的碰撞范围。

## 重建与复查

在项目根目录使用现有环境。生成的清单、独立 GLB 和预览图写入 build。

```sh
python3 tools/native/fieldwork.py
bash tools/native/verify.sh
node tests/pond/tasks.mjs
node tests/pond/path.mjs
python3 tools/native/export53.py build/polish53
mkdir -p build/polish53/shots
godot --path build/native/app --resolution 1440x900 --audio-driver Dummy \
  -s "$PWD/tests/native/polish53_album.gd" -- "$PWD/build/polish53/shots" \
  "Rim,StoneFront,D01,D05,IBNorth,WalkNight-night,Team,Stage,Air"
```

- `tools/native/checklist53.py` 将建模步骤合并，输出变化的编号、所属地点、性质与包围盒。全局修补记录对应源文件。引用序号依赖各建模步骤的顺序，插入或重排时需复核分组。
- `build/polish53/changes.json` 为完整清单。`locations.json` 按 X 向东、Z 向南记录原点和朝向。合并 GLB 保留 27 组本轮网格及 23 组相关旧网格。完整建筑、动态水面和碰撞需在游戏中检查。
- `tests/native/polish53_check.py` 比较编译后的顶点、索引范围、重复计数样例、24 处实体阻挡、132 个门口点及 15 条步道。沿湖与道路连续性测试保留在已有用例内。
- 快照由 Godot 的实际视口输出。复查脚本最后一个参数可换为用逗号分隔的机位名。使用夜景时保留机位名中的 `-night`。
