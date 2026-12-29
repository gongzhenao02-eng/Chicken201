# DKU Online V86 · Godot 桌面工程

用 Godot 4.8 打开 `project.godot`，按 F5。原生场景已随工程附带。单独运行此工程无需 Web 文件或重建步骤。沿用已有存档目录、人物、游戏逻辑、地图、镜头范围和画质设置。

## 为什么启动更轻

- 主校园、人物、猫、衣装、岸线、远景和环路改用预先生成的 Godot 场景。主校园保留 879 个根节点、796 个静态网格节点、1,775 个表面和 290 个材质。剔除 2,054 个进入校园即被隐藏的旧树冠占位节点。四季植被仍由原有的动态实例系统绘制。
- 保存并验证原模型的节点编号、名称和分区，保持 28 组远近景切换。环路 178 个网格及 1,792 × 720 像素图集保留，图集像素与原版逐字节相同。人物和猫的骨骼、蒙皮绑定、顶点和表面在生成时回读检查。
- 把 1,632 个布景原型提前转换为原生网格，避免进校时再逐一重建表面。只对使用双面不透明材质的勘测模型消除顶点索引完全相同的重复三角形，保留最后一次出现的方向和顺序。共 667 个原型发生变化，参与检查的模型由 9,229,873 个三角形降至 6,538,945 个。半透明护栏、树冠、阴影及可见距离规则保持原样。
- 工程文件合计约 292 MiB，V85 约 378 MiB。两者均为解压后的文件总量。

## 对照复测

以下命令在 V86 工程目录执行。Linux 例子为每轮创建单独的访客存档，避免修改日常游戏进度。对照测试使用同一份脚本，V85 工程无需改动。

```sh
XDG_DATA_HOME="$(mktemp -d)" godot --headless --script profile86.gd
XDG_DATA_HOME="$(mktemp -d)" godot --headless --path /absolute/path/to/V85 --script "$PWD/profile86.gd"
godot --headless --script test_loop83.gd
python3 sync86.py
```

Godot 4.8 Linux x86_64 无头模式下，按每个机位实际交给 MultiMesh 的可见实例数乘对应网格三角形数汇总。该指标仅覆盖布景批次，未计算 GPU 裁剪、像素填充、人物或地形。它可以衡量几何提交量，不能换算为设备帧率。

| 测试 | V85 每次平均提交 | V86 每次平均提交 | 降幅 | 两版可见记录总数 | 两版变换校验值 |
|---|---:|---:|---:|---:|---:|
| 校园环路 432 个机位 | 754,223 | 617,133 | 18.2% | 353,956 | 1545113811 |
| 出生点 144 个视角 | 165,688 | 137,970 | 16.7% | 56,640 | 4059757050 |
| 西溪木栏步道 144 个视角 | 1,016,757 | 770,488 | 24.2% | 136,748 | 782516590 |

环路覆盖透视、俯视、季节、降雨、日夜和画质切换。另两组测试沿单轴移动 8 米并旋转一周。两版的人物与猫共 3,192 个骨骼姿态记录，校验值均为 `1345794428`。最后执行 60 次镜头旋转检查场景更新。引擎版本和平台浮点差异可能影响校验值。

## 重新生成模型

只在需要更新模型时执行。使用配套 V86 Web 工程和 Python 3.11 以上版本。在 Godot 工程根目录，把 WEB 改成 Web 工程的绝对路径。分区文件需先合并还原为原始的 `iris.bin`。

```sh
set -e
WEB=/absolute/path/to/web
(cd "$WEB" && python3 performance86/regions86.py join)
godot --headless --script bake_campus86.gd -- "$WEB/assets/dku-campus-geometry.glb"
godot --headless --script bake_scenes86.gd -- "$WEB/native/pack"
godot --headless --script bake_meshes85.gd -- "$WEB/native/pack/iris.bin"
godot --headless --script bake_iris86.gd
python3 sync86.py
rm -f pack/iris85.bin.bytes
```

`bake_meshes85.gd` 和 `mesh_stream85.gd` 仅在重建时用于中间转换。原始 `iris.bin` 的 SHA-256 为 `ef9e953089182fbb90684e3305f0e289cbfa56046db6709b4b517666533b106f`。场景构建程序检查源文件摘要，逐项回读生成结果，验证通过才替换对应文件。`sync86.py` 更新生成资源的大小和摘要，核对清单中的 167 项资源。原始输入记录保留在 `sourceAssets86`，其中 `iris85.bin` 指中间文件。模型内容或节点结构发生变化时，应同步更新清单、分区和材质映射，并重新跑机位对照。
