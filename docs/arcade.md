# DKU Arcade · 校园游乐场

| 游戏 | 人数 | 玩法 |
|---|---:|---|
| 校园大冲关 · Campus Rush | 2–16 | 21 张赛道地图。选择「立体赛道」可直接查看 V8.6 新增的六关。 |
| 跳跳校园 · Campus Hop | 1–16 | 蓄力起跳，精准落地，支持多人接力。 |
| 搬家大作战 · Moving Day | 2–16 | 组队抓取、转向，穿过移动门搬运家具。 |
| 暗星计划 · Dark Orbit | 5–16 | 在轨道空间站完成任务，讨论并投票寻找潜伏者。 |

在仓库根目录用 JDK 17 和 Maven 执行 `mvn -f server/pom.xml spring-boot:run -Dspring-boot.run.arguments=--server.port=8127`，然后在浏览器打开 [游乐场](http://127.0.0.1:8127/arcade/)。在 PowerShell 中请将整个 `-D` 参数用引号括起来。用 Godot 4.5 打开 [arcade-godot/project.godot](../arcade-godot/project.godot) 即可连接同一服务。使用不同账号，通过房间码加入同一局。

四个[游戏包](../server/src/main/resources/arcade)均已提交。修改关卡后在仓库根目录运行 `node tools/arcade/packs.mjs` 重新生成。Web 端入口见 [arcade](../server/src/main/resources/static/arcade)，联机测试见 [tests/arcade](../tests/arcade)。
