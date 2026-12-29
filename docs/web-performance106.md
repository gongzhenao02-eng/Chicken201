# Web 性能复查 · V106

对照组取自 V105 提交 `0bc80754c2ef6ea9647079dab3a345fa09b2f75f`。先在仓库根目录运行 `bash tools/native/verify87.sh` 生成资源并完成常规检查。已完成同一版本构建时可带 `--built`。下列对照测试使用 Node 24，浏览器对照另需 Playwright 和 Chromium 可执行文件。让浏览器渲染、打包和基准测试分开运行，减少机器负载对尾部耗时的影响。

```bash
node tests/native/v87/visibility106.mjs 0bc8075
node tests/native/v87/roomperf106.mjs --compare 0bc8075
CHROME=/path/to/chromium node tests/native/v87/roomcanvas106.cjs 0bc8075
CHROME=/path/to/chromium node tests/native/v87/maskcanvas106.cjs 0bc8075
```

| 检查 | 比较内容 |
| --- | --- |
| 校园环路 | 预热后在相同的 360 个机位交替测试两版。检查建筑索引、上传范围、遮挡和可见物件。combined 为建筑筛选、测绘批次裁剪和遮挡三个步骤的合计耗时。 |
| 宿舍短时回访 | A–E、G、H 栋的场景组装，另测 F 栋窗景复用、异步切换、失败重试和释放。检查中英文字样和画质切换。 |
| 室内画布 | 浏览器内检查室内画布像素，统计离开后立即回访时场景组装的耗时。 |
| 校园地图 | 以最终通行网格对照首次绘制、缓存、局部变动和预热中途打开，另测非整字节行宽。模拟浏览器提供的空闲时段。 |

耗时来自主线程计时，含调度等待，不含整帧 GPU 时间。请求空闲时段的切片目标无法保证每次回调的总耗时。实际播放仍需在目标设备上记录帧间隔、首次进入新区和触发星月夜时的表现。内存较小的设备及省电模式会减少或禁用额外房间缓存。
