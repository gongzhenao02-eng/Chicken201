# DKU Online · 宿舍探索与「在 AB 见」

这次本机内测沿用 V91 校园及资源编号。Web 内测包和 Godot 工程均为 V103。进出门、人物对话与解锁说明见 doors103.md。宿舍指南见 residences101.md。原界面仍可能显示 V91。两个包可以独立运行。

## 单人体验

1. 在可写目录中完整解压便携包，用桌面 Chrome 或 Edge 打开最外层的 index.html。保留 native 和 data 文件，首次启动等资源就绪。服务端版可从同一台电脑的 /native/ 进入。Godot 4.8 导入工程根目录的 project.godot 后按 F5。
2. Web 单机按 M 打开地图，点「步行至 15F 西门」。到达后向红框玻璃门内走，或点门名。第三庭院东门通向 E 栋，南北门保留原空间。联机前后请主动返回单机再进入画廊。
3. 长廊两侧分别有九幅画。面朝作品按交互键（默认 Q），或点屏幕提示端详。用 Esc 退出。走到尽头右侧，面对画家交谈并选择一句回答。提前退出不会解锁。首答保存在当前档案中。以后按 X 切换星月夜，按 N 切回普通时段。J 保留原交互或巡视用途。切换档案需要分别完成。
4. Web 的手记或护照中可以打开「往右一点 · 第零站台」。它有八个章节、可保存的选择和结局。每一章都能进入对应的 3D 空间。F 章由长廊里的画家解锁。作品清单、图片来源和馆藏链接见 gallery-credits.json。
5. 校园广场的教室安排、公告、论坛目录和社团页沿用本地体验。教室计划不会向校方提交预约。服务端内测的活动报名、共享资料、改址、计时和讨论需要登录。

## 两人进入同一场活动

服务端包需要 Java 21 或更新版和 Python 3.10 或更新版。在解压目录执行 `python3 launch.py start`，Windows 可用 `py -3 launch.py start`。包内另附 Start.command 和 Start.cmd。看到 OK 后，在同一台电脑分别用普通窗口和隐私窗口打开 [活动页](http://127.0.0.1:18091/meet/)，登录终端打印的 host 和 reader 测试账号。前者发起活动，后者加入并报名，两边各点「去集合」再点「带路」。按 Ctrl+C 停止服务。启动器只绑定本机，不能直接把本机地址发给另一台电脑。详见服务端包的 meet100.md，包括五分钟步骤、数据库升级、停止和恢复流程。

## 开发者复现

补丁起点为 Chicken201 main 的 `ffcfc1d2ec7200a2de69a3e7ec4bb1648c6986db`。从该提交新建独立工作分支，在干净工作区用 `git apply --check` 检查后再应用补丁。已合入中间改动的工作区需先比对版本。回退时切回原分支并使用原包，恢复旧服务前还需要恢复配套数据库备份。不要覆盖现有活动库。完整构建需备齐仓库要求的原始素材、Node 依赖与 Java 依赖层。以下延续仓库内的 V91 构建参数。

```sh
python3 tools/native/build.py --v91
bash tools/native/verify87.sh --built
node tests/native/ab-routes.mjs
python3 tools/native/package.py --v91 --web-only
INCLUDE_GAME=build/native/release/DKU-Web-91.zip JOURNAL_OUTPUT=build/native/release JOURNAL_NAME=DKU-Campus-91.jar python3 tests/letters/package.py
python3 tools/native/portable87/build.py
python3 tests/native/v87/combined91.py
node tests/native/v87/portable93.cjs /path/to/extracted-portable
```

Web 原生页可追加 `?profile=1`，控制台用 `window.DKUProfile94.snapshot()` 读取本轮诊断。主画面提交间隔与 CPU 同步耗时分列。设备实际呈现时间需另行测量。Godot 的复现步骤见工程内 PLAY102.md 和 PLAY94.md。联机的其他命令见服务端包 meet100.md。
