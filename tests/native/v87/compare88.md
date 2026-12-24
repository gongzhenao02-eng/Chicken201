# V87 与 V88 的 Godot 可见性复测

在包含提交 `82ee9a3` 的 Git 仓库根目录运行。使用 Linux、Python 3.12 和 Godot 4.8 编辑器，按项目 README 安装构建依赖。已生成 V88 原生工程时可跳过前两行。

```sh
python3 tools/native/build.py --v88
python3 tools/native/native87.py
python3 tests/native/v87/compare88.py
```

测试在独立临时目录使用同一份场景，逐机位交替运行两版筛选代码，检查可见数量、节点显示状态和实例变换。标准路径含环路 432 个机位、出生点与西溪各 144 步转向，另测 25 个场景的 224 个组合。最后应输出 `SMOKE 60 camera turns` 并正常退出。

比较 `SCAN87` 与 `SCAN88`、`PAN87` 与 `PAN88` 的 P50 和 P95，单位为微秒。建议独立运行三次，各取中位数。计时仅覆盖 CPU 可见性筛选和实例更新，不含 GPU 渲染、界面和一致性检查。
