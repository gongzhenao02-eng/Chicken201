# DKU Online 校园外景进度报告

2026 年 12 月 20 日 · 电脑网页版 · [模型提交 66660cf](https://github.com/gongzhenao02-eng/Chicken201/commit/66660cf09f5e8ef154b69cbb44e7e4fd3026fbea) · [图文交接报告（PDF）](./DKU-Online-Exterior-Handover-2026-12-20.pdf)

**整体进度估计约 65%，本轮暂停新增建模。** 当前版本可以构建和行走演示，建筑外观仍需人工复核。范围包括建筑外立面、挑檐与架空层顶面、门窗、植被、道路和水岸。室内细化与 Godot 端验收不在本轮范围内。

## 进度怎么算

我们根据已完成的修改和剩余复核工作，估算本轮进度约为 65%。四卷清单已通读，重点区域已修改并从多个方向复拍，发布包已完成一轮回归测试。余下工作主要是按同一条行走路线逐段复拍，修正尚不吻合的外立面和植被，再对每条要求记录结论。**1,500 条要求尚未逐项验收，目前无法计算通过率。**

| 清单 | 条目 | 参考视角 | 本轮状态 |
| --- | ---: | ---: | --- |
| 运动场馆 | 375 | 41 | 体育馆外壳、门位与看台通道已调整。仍需核对遮挡处和远景细节。 |
| 书院社区 | 382 | 42 | D 楼架空层、红框斜撑、庭院铺装已改。C 楼部分窗墙和楼端仍不吻合。 |
| 教学与公共设施 | 349 | 39 | AB 草坪与幕墙、IB 门廊和台阶、图书馆入口已改。临水侧还需沿线复查。 |
| 水岸与西区 | 394 | 44 | 水边台阶、桥面、坡道和部分树列已改。西侧花架前的地表边界仍有问题。 |
| **合计** | **1,500** | **166** | **已完成首轮阅读与对照，尚未逐项终验。** |

景观资料包共 182 组、789 张图片。四卷有 166 个参考视角，另有 43 组双向观察点。这些口径互有重叠，不能相加。已在修改前生成 166 个参考视角和 86 张双向画面。收尾构建另取 39 个机位截图抽查，未完成全部观察点的新旧双向复核。部分视频只查看了抽帧。报告只使用模型画面。

## 已完成的工作

| 区域 | 可见变化和复查位置 | 主要源文件 |
| --- | --- | --- |
| 学术楼 AB | 删除草坪中部的多余铺装与沿线绿篱，保留两侧横向通道。调整入口、临水幕墙、檐下顶面和坡道。参考 4952–4966。 | `survey37.py`、`survey68.py`、`shared/campus/elements.glsl` |
| 创新楼 IB 及水岸 | 调整后门和西侧台阶、临水连廊、窗框与水阶的衔接。检查坡顶折返和水边通行。参考 4972–5015。 | `innovation65.py`、`waterfront45.py`、`basin69.py` |
| 书院 | 修正红色挑窗不透明顶盖、檐底和斜撑，恢复 D 楼两端的架空层，重新排布 C、D 楼间深浅石带、绿带和通向网球场的转角。参考 3772–3838。 | `courts67.py`、`dwing69.py`、`dcourt69.py`、`trackgarden69.py` |
| 体育馆与运动场 | 调整外墙、百叶、门前场地和看台。校验 66、67 号入口的门槛、触发点和返回位置，保留原有门点编号。 | `hall69.py`、`gymcourt69.py`、`stand69.py`、`tools/doors/registry.py` |
| 植被与渲染 | 按位置区分常绿阔叶、柳树、观花小乔木、银杏、悬铃木、桂花和水杉等七类模型。修正树撑错位和玻璃反光闪点。 | `branch69.py`、`shrub69.py`、`clearance67.py`、`shared/campus/finish36.glsl` |

表中未注明目录的 Python 文件均在 `tools/native/`。树种名称描述模型类别，实际品种与逐株位置还需现场确认。

## 未完成项和验收方法

1. **优先复查 C 楼。** 对照 3830–3838，确认连续落地玻璃、窄窗和实墙分段。3834 对应位置还显示门框。3838 的双扇设备门与竖向玻璃缝需要先重定位，避免把构件装到错误一面。沿路前进、回头各复拍一次。
2. **复查 AB、IB 和窗台高度。** 在行人视高连续走完 AB 临水一侧、IB 后门和西侧台阶。重点看首层窗台、柱脚是否落地，转角有无悬空墙、接缝或高度跳变。
3. **复查植被与铺装。** 按 3841–3859、3890–3921 核对树池、绿篱和铺砖。按 4145–4148 核对西侧花架前的不规则草地色斑。对照实拍区分树形、树量和树位，不能从碰撞测试推断品种。
4. **补完连续路线。** 对 43 组双向观察点逐段确认朝向，再核对视频起止位置和遮挡。对 1,500 条分别记录通过、需修正、证据不足，并附对应机位。证据不足的位置保留待核状态。
5. **补充设备验证。** 在实际使用的电脑与手机上检查长时间拖动镜头、昼夜变化和远近模型切换。当前没有跨机型帧率结论。

## 最终构建与检查

- 网页资源版本为 `campus-26-a0914b5b9c50583a`。本次执行 39 项场景检查和 6 项入口、路线等补充检查，全部通过。下方列出本轮实际执行的检查范围。
- 共 72 个稳定门点编号，66 个启用。门点方向用例 504 个，失败 0 个。在书院路段往返步行和跑步时记录了 29,633 次移动更新，单次最大高度变化约 3.0 厘米。
- 检查 1,983 个树心、44 个独立灯位、14 段过街区域。常规路径采样 21,805 个点，水岸测试覆盖 10,895 个位置。不同测试有重叠。
- 收尾时按改动更新了树木数量、步道分段等固定预期，另加连续铺装、树撑姿态、弯道路段和往返行走检查。自动检查覆盖已编码的几何和运行规则。实拍一致性仍需人工判断。

<details>
<summary>展开查看复现命令</summary>

在仓库根目录使用项目配置的 Python 和 Node.js 环境。原始影像不参与构建。

```bash
set -e
python3 tools/native/build.py
for name in innovation65 frontage66 elements npc-director campus55 model water-court conference-walk orbit travel offline lookouts
do
  node "tests/native/$name.mjs"
done
node tests/native/landmarks.cjs
python3 tools/native/package.py
for name in textureless56 landscape57 vegetation38 field44 site50_check conference_check court_check portal51_check precincts43 alignment52_check campus55_check lakeshore42 west_check waterfront45 facades46 landscape41 landscape polish53_check polish54_check survey_checks exterior67 survey68
do
  python3 "tests/native/$name.py"
done
for name in survey68 track68 east-plaza residence69
do
  node "tests/native/$name.cjs"
done
for name in doors/import doors/probes journey/roles journey/routes native/passage
do
  node "tests/$name.mjs"
done
python3 tools/doors/registry.py
```

</details>
