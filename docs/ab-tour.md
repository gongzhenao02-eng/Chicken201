# AB 学术楼三层巡视

## 进入游戏

在仓库根目录运行 `bash tools/native/launch.sh web`。Windows 可在装好根目录说明中的依赖后依次运行这两条命令。

```powershell
python -X utf8 tools/native/build.py --v91
python -m http.server 8092 --bind 127.0.0.1 --directory dku-online
```

打开[一楼中庭](http://127.0.0.1:8092/native/?ab=visit)。还可以打开[二楼 WLS](http://127.0.0.1:8092/native/?ab=visit&at=wls) 或[三楼 3030](http://127.0.0.1:8092/native/?ab=visit&at=3030)。普通校园首页、学术楼详情卡、东西两扇校内入口也能进楼。

| 操作 | 用法 |
| --- | --- |
| M 或「楼层图」 | 选楼层，点击地点或地图。可在步行和直接到达间切换，也能选择只巡本层、全楼巡视、速度和节日陈设。 |
| 自动巡视 | 一层 26 处、二层 30 处、三层 19 处。全程经过楼梯并返回中庭。 |
| J 和左右方括号 | 暂停或继续巡视，跳到上一处或下一处。 |
| WASD、方向键、双击地面 | 自由走动或指定可达位置。方向键和 Esc 可结束自动巡视。 |
| V、H | 切换第一人称与跟随视角，隐藏或恢复界面。 |

[普通校园入口](http://127.0.0.1:8092/native/) 可接续本地存档。直接巡视链接会从指定位置进入并更新当前游戏存档。首次直接入楼时室外材质会在后台准备，若已到出口会显示等待提示，可以后退取消。

## 内容与范围

- 一层包括中庭木墙、旗廊、钢琴、沙盘、展区、阅读区、餐饮区和教室。二层有 WLS、会议室、储物柜、阶梯通道、多功能厅和服务区。三层有连桥、玻璃门厅、办公走廊和自习区。
- 这是根据可见实景估算的游戏空间。楼层高度为 0、5.02、10.26 米。不可见的房间只表现边界，屏幕和展板为重绘图案，窗外采用游戏校园图景。此模型不适用于现实导航或测量。
- 新内饰只用于 Web 单机。联机时使用服务器原有的出入口、坐标和角色位置。Godot、桌面版与服务器共享模型保持原状。可用 [原房间入口](http://127.0.0.1:8092/native/?ab=legacy) 对照。

## 维护与验证

[可编辑 Blender 工程](../tools/native/ab/academic.blend) 包含旗帜与标牌图集。旗帜采用 [flag-icons 的 MIT 授权](../dku-online/src/native/ab/LICENSE-flag-icons.txt)。[Web 模块和游戏模型](../dku-online/src/native/ab/) 在构建时一并复制到 `dku-online/native/ab/`，由 `tools/native/build.py` 列入离线清单。常规构建直接使用已压缩的模型，无需安装 Blender。

- `plan.mjs` 保存可行走区域、碰撞、门位、楼梯和材质。模型的平面 X、Y 对应游戏 X、−Z，模型 Z 表示高度。修改家具或门后需要同步检查碰撞和 `places.mjs` 中的站位。
- `floor.mjs`、`paths.mjs` 和 `building.mjs` 负责移动、路径规划、场景切换和旧存档迁移。`appearance.mjs` 和 `guide.mjs` 负责显示、拾取、地图和导览。
- 常规构建完成后运行 `node tests/native/ab-tour.mjs` 检查双向巡视、门、楼梯、存档和联机切换。运行 `node tests/native/ab-routes.mjs` 检查两种陈设下所有不同地点之间的有向路线。

## 从 Blender 重新导出

使用 Blender 5.3.1 和 gltfpack 0.24。以下命令在仓库根目录运行，导出文件保存在 `build/ab/`。默认使用 CPU 烘焙，可在支持的显卡上设置环境变量 `AB_DEVICE=OPTIX`。快速试烘焙可在第一条命令末尾追加 `-- --preview`，结果为 `preview.glb`。仅在已有同版光照且建筑、照明和遮挡未变化时才使用 `-- --reuse-light`。

```sh
blender -b --factory-startup --disable-autoexec tools/native/ab/academic.blend --python-exit-code 1 -P tools/native/ab/export.py
gltfpack -i build/ab/academic-raw.glb -o build/ab/academic.glb -cc -vp 16 -vt 16 -vn 10 -km -kn
```

核对模型后将压缩文件复制到 `dku-online/src/native/ab/academic.glb`，再执行校园构建和两项测试。保留材质名和物件的 `finish` 属性，导出脚本会按它们合并网格和烘焙光照。
