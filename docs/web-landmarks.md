# DKU Online · V58 南门与天文台

本次将 `codex/campus-landmarks-web` 的地标工作合入 V57。网页和 Godot 都使用折板塔、四脚拱洞、校名墙、旗台、地图浮雕、门亭、分道岛、天文台分瓣穹顶及草坡。尺寸依据旧模型锚点与参考影像估算，未做现场测绘。取景册 06–09 的小图沿用地标分支的游戏渲染，实时画面使用本版光照。

## 构建与验收

在仓库根目录使用 Node.js 24、Python 3.12 和仓库工作流指定的 Python 依赖及 Godot 4。构建仍保留发布脚本约定的 26 号文件名。

```sh
python3 tools/native/build.py
node tests/native/landmarks.cjs
godot --headless --path build/native/app -s "$PWD/tests/native/landmarks58.gd"
python3 tools/native/package.py
python3 tests/native/landscape57.py
```

完整回归使用 `bash tools/native/verify.sh`。额外的遮挡检查依照原生工作流运行 `tests/clear26/survey.gd` 和 `python3 tests/clear26/audit.py ci`。AB 西侧在现用门外的站立点取景。

- 解压 `build/native/release/DKU-Web-26.zip`，在解压目录运行 `node Start-DKU.cjs`。选游客进入，按 O 切到 06–09，检查主视角、配对视角及冷启动。按 M 查看路线。
- 用 Godot 导入 `build/native/release/DKU-Godot-26-project.zip` 解压出的 `project.godot`。从南门靠近校名墙两侧，绕过旗台，从两条轴线穿过塔下，再到天文台核对坡度和近距离镜头。
- `tests/native/campus55_album.gd` 支持固定机位 Gate58、School58、Spire58gold、Tower58gold、Arch58、Observatory58、Observatory58gold、South58gold、Gate58night。脚本参数在 `--` 后面依次为绝对路径的空目录和逗号分隔的机位名。相机瞄准点可以在建筑内部，玩家行走由独立路径测试覆盖。

## 数据与兼容性

- `tools/native/landmarks/` 生成 12 组几何。模型通过摘要校验后加载。两端使用相同的压缩几何与 `shared/campus/landmarks58.glsl`，金属反射采样 V57 校园高度和实时天空，坡面与铺装使用程序材质。旗帜及提示牌使用运行时字形蒙版。
- `site.ts` 计算单机站立格、导航图、高度和镜头限制。`register.cjs` 直接从该结果导出 Godot 的通行差异、图和毫米级高度采样。三块高度场按需插值，未覆盖区域继续使用原有地面。渲染时移出旧塔、旧穹顶及新铺装处的局部陈设，保留 V57 原始场景数据。
- 网页端先读取手记，地标就绪后复核落点和自定义向导路线。Godot 先装入通行图，再恢复手记。旧存档若落入新障碍，迁到相邻可站立点。合成测试覆盖 334 个新增格和 764 个受阻格，数字代表测试位置。
- 双端联机预测沿用服务器的基础通行图和版本号。新塔下通道在单机开放。退出联机时再次检验当前位置。要在线开放相同路线，需同步服务端通行图并升级客户端和服务端的内容版本。
