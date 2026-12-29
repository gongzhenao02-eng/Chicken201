# V54  学术楼北翼与校园开放日

## 学术楼北翼东端

从花庭北侧朝西看，旧场景里可以直接看到楼板底部和一条伸到室内的草皮。原有碰撞网格把这里作为建筑实体。修复沿着主体模型第 167 个节点的板边封闭东端。端墙中心约在 X −75.66 米、Z −61.72 米。端墙保持三跨固定玻璃，分设上亮、横档、石柱、玻璃防撞点和窗下花槽。建筑没有新增出入口。

相邻立面的尺度与玻璃语言用于推定端墙的窗格。没有该端墙的正射测量数据。开放日属于艺术化布景，不能用来推断现实校园的摊位或物件位置。

## 计数与复核

120 个主题点位，每处放置 21 件小型展品。逐件编号、范围、所在展示面和可编辑网格由同一套源数据生成。远景替身、底座、遮棚、墙体修复和同一物件的零件均不单独计数。

| 口径 | 件数 |
| --- | ---: |
| 目录中的物件 | 2,520 |
| 同类合并的后续实例 | 243 |
| 旧版已有、近似或辅助的背景件 | 156 |
| 分组后计入 | 2,121 |

计数先按造型配方、归一化的顶点集合归并，忽略配色、大小、平移与配件顺序。随后按人工整理的用途近似表做传递归并。例如球类、球拍、骑行器材里的同型单车分别合并。因共享几何母型和模块，数字表示当前规则下的目录分组。若要收紧题材边界，修改 audit.py 中的 FAMILIES 或 RESERVE 后重新生成清单。它不代表独立实景位置数或逐栋建筑纠错数。

## 运行

从仓库根目录使用项目原有 Python、Node.js 和 Godot 环境。

```sh
python3 tools/native/fieldwork.py
bash tools/native/verify.sh
node tests/pond/tasks.mjs
node tests/pond/path.mjs
PYTHONPATH=tools/native:tools/doors python3 -m art54.audit
PYTHONPATH=tools/native:tools/doors python3 -m art54.export build/exhibit54
```

导出目录下的 DKU-V54.glb 以校园坐标组织全部增量，sites 中的 120 个文件各自以展位底座为原点。AB.glb 只包含端墙与绿化收口。CSV 内的物件号对应 glTF 对象名前缀。X 向东，Y 向上，Z 向南，单位为米。需要挪动展位时，先以未放展台的 V53 网格为底重新烘焙，避免旧位置残留。原版站位可从 c6bf57f4 的 server/src/main/resources/geometry 取得。

```sh
mkdir -p build/shots54
godot --path build/native/app --resolution 1440x900 --audio-driver Dummy \
  -s "$PWD/tests/native/polish54_album.gd" -- "$PWD/build/shots54" Northeast,Face,Porch,H07,P01
```

实时客户端按展位合并网格。资源较紧时，Web 与 Godot 按同样的切换距离使用简化轮廓。回归检查会比较原始顶点与程序包里的顶点、远近景预算、同一展位物件之间的包围盒、门前站位和步道。120 个展位的 2,280 个正面站位可以行走。255 段铺装的总长度保留在 4,673.3 米。
