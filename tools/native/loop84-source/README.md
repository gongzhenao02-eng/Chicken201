# 校园环路与室外层的构建

从仓库根目录运行。完整项目构建先生成共享校园数据和地标模型，再由 `tools/native/upgrade87.py` 完成以下步骤。单独重建这些资源需要 Python 3.12、NumPy、SciPy、Pillow，以及已生成的 `build/native/public/` 和 `dku-online/native/pack/landmarks.bin`。

```sh
python3 tools/native/upgrade87.py
python3 tools/native/regions86.py verify
```

1. 从共享数据中读取原始地面、步行栅格、建筑位置和道路顶点。每次构建都从同一批输入开始，避免重复叠加树木和碰撞。
2. 用 `canopy84.py` 重建植被模型。用 `bake84.py` 生成车道、路缘、校门、外卖柜、步道和周边景观。
3. 按现有场景分布切分植被与附属模型。分片清单写入 Web 的 `pack/iris86.json`，供 Godot 烘焙的完整源模型保留在 `build/native/iris84.bin`。
4. 由相邻目录的 `exterior87/build.py` 生成 V87 的室外细部和新增植被位置，更新共享网格、地面碰撞及场景清单。构建统计写入 `build/native/stats84.json` 和 `build/native/metrics.json`。

修改生成器后，请运行完整项目构建，使网页离线资源清单和原生工程同步更新。

## 路牌图集

`signs84.png` 由路牌内容和 Noto Sans CJK Bold 烘焙生成。正常构建使用随源码提供的这张图，保证不同系统的字形和版面一致。更改文字、配色或排列顺序后，在构建时传入本机字体路径。以下命令使用 Debian 或 Ubuntu 的 `fonts-noto-cjk` 包，TTC 序号 2 为简体中文字体。

```sh
DKU_SIGN_FONT=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc DKU_SIGN_INDEX=2 python3 tools/native/upgrade87.py
```

检查 `build/native/signs84.png` 的文字和配色，将通过检查的图集复制回本目录，并同步更新 `mesh83.py` 中的路牌内容摘要。新摘要见输出行 `Generated signs, label digest`。若使用单独的 OTF 文件，将 `DKU_SIGN_INDEX` 设为 0。
