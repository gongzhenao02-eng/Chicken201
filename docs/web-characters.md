# 网页版人物与动作

## 进入校园

按[仓库说明](../README.md#启动校园)准备好 Python、Pillow、NumPy 和 Node.js 24。下列命令在仓库根目录运行。Windows 上如果 Python 命令为 `python`，请用它替换 `python3`。

```sh
python3 tools/native/build.py
python3 -m http.server 8092 --bind 127.0.0.1 --directory dku-online
```

打开[校园首页](http://127.0.0.1:8092/native/)，选择语言并以游客进入。首次加载时可查看当前步骤，也可以返回首页。加载失败可重新加载。等「离线包已校验」出现后，再测试断网刷新。

需要分发本地体验包时，在构建后运行 `python3 tools/native/package.py`，完整解压生成的 `build/native/release/DKU-Web-26.zip`。安装 Node.js 后，Windows 可双击「启动DKU校园.cmd」，其余平台可在解压目录执行 `node Start-DKU.cjs`，打开 [4173 端口的校园](http://127.0.0.1:4173/native/)。保持服务窗口开启。启动器只复用同一版本的本地服务，端口冲突时可以设置 `DKU_PORT`。浏览器存档按来源区分，换端口后看不到原端口的存档。

## 试用人物

| 操作 | 可以验证的效果 |
| --- | --- |
| WASD 移动，按住 Shift 跑，空格跳 | 起步、方向切换、落地和停步。可在[学术楼](http://127.0.0.1:8092/native/?ab=visit)上楼观察脚与台阶的接触 |
| U | 在换装界面试穿或保存。取消会恢复进入换装前的穿搭 |
| Y | 预览表情和互动，双人动作使用本地搭档 |
| F7 | 在校园里做动作、看动作近景，或打开人物调试台 |
| [人物调试台](http://127.0.0.1:8092/native/lab/) | 切换角色和动作、逐帧检查、对比原版、调节外观与材质、导入导出 JSON 预设 |

调试台会在当前浏览器按角色保存草稿。点击「应用到校园」后切回同一来源的游戏标签页。需要撤回时，在调试台的预设面板恢复校园原有设置。

## 画质与兼容性

- 首帧使用较轻的室外材质。在 Windows 的动态和轻量画质下保留这套材质，避免驱动长时间编译影响切页。选择高清后可在支持并行编译的浏览器后台准备完整室外材质。编译期间切页或刷新可能较慢。
- 图形设备有问题时可使用[兼容模式](http://127.0.0.1:8092/native/?safe=1)，或在本地包目录运行 `node Open-Campus.cjs --safe`。这个模式限制渲染分辨率、关闭实时倒影和高开销材质编译。
- 使用[原版人物](http://127.0.0.1:8092/native/?cast=classic)检查原有造型和动作。精调模型或动作文件加载失败时，游戏会回退到原版人物。

## 范围与验证

精调覆盖已有的 7 个玩家角色，每个角色使用 60 根骨骼。精调动作文件有 53 项，与基础库按名称合并后调试台提供 76 项。模型和动作来源见[素材授权记录](../dku-online/src/native/pack/student-license.txt)。[团队单独整理的 43 个模型](../asset-packs/43%20character%20and%20animation%20pack/README.md)保留在素材目录中，未作为 43 个新增可选玩家角色接入。

模型、预设和调试台属于网页端。Pond 房间声明支持 `student-v1` 时，客户端才发送额外的外观和动作字段。服务器、Godot 与共享移动规则沿用原有实现。静态包提供本地单人体验。

构建后可在根目录执行以下命令。

```sh
node tests/native/characters.mjs
node tests/native/atelier.mjs
node tests/native/ab-tour.mjs
node tests/native/offline.mjs
```

第一项检查发布资源的散列值、模型装载、骨骼变换、换装、楼梯高度和联机数据兼容性。浏览器验收时再从首页进入，尝试步行、换装、动作近景和调试台应用，确认断网后能重新打开校园与调试台。
