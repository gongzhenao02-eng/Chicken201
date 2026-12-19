# DKU Online · V55 网页端南门与天文台

南门新增可穿行的地标塔、校名墙、旗台、地图浮雕、门亭和车道。天文台增加穹顶分瓣、开缝、转轴和坡道。取景图 06–09 来自 V55 游戏画面。尺寸依照场景锚点和参考影像估算，未做现场测绘。仓库仅包含生成模型所需的几何数据、程序化材质和游戏渲染图。

## 构建和复查

在仓库根目录运行下列命令。使用 Node.js 24、Python 3.12 和仓库工作流指定的 Pillow、NumPy。Windows 命令行需启用 Python UTF-8 模式。

```sh
python tools/native/build.py
node tests/native/landmarks.cjs
node tests/native/campus55.mjs
node tests/native/orbit.mjs
python tools/native/package.py
```

解压 `build/native/release/DKU-Web-26.zip`，在解压目录运行 `node Start-DKU.cjs`。进入游戏后按 O，切换到取景点 06–09。可沿南门两侧穿过门亭，绕过校名墙，再从东西、南北两个方向穿过塔底。按 M 可检查步行路线。

- `tools/native/landmarks/` 生成地标模型、矿物纹理和存档所需的新增通行格。模型摘要和离线缓存由构建脚本更新。修改源码后需重新构建。
- `dku-online/src/native/site.ts` 在模型加载成功后更新单机碰撞、步行图、地面高度和镜头限制。旧存档落在新障碍内时会移到附近可站立的位置。模型不可用时使用原版地形。
- 联机移动预测使用服务器原有碰撞图。塔下等新增通道只在单机开放。联机退出时重新检查当前位置。原版 V55 的场景编号、社团和门厅保持不变。
- 网页端在进入场景时预热着色器、纹理和反射渲染。首次进入需要额外准备时间。水面沿用原有采样次数，地标的细小构件只在近处绘制。Godot 沿用原有地标和入口标线。

完整回归检查见 `tools/native/verify.sh`。浏览器复查请同时覆盖第一次起步、经过水边、从远景靠近地标、暂停后继续走，以及离线重载。
