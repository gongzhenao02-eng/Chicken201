# V76 版本比对与交接

这份整合版以 [Chicken201 主线 88e3472](https://github.com/gongzhenao02-eng/Chicken201/commit/88e3472f25bdddb701d66cf2407a59d64098caca) 为补丁起点，保留本地 V72 到 V75 的玻璃、移动、远景、植被、水面、实拍模型与旧存档恢复。比较日期为 2026 年 12 月 22 日。版本号用于本地交接，发布目录中的 26 沿用已有脚本约定。

## 从哪里开始体验

完整解压 Web 包，在包含 Start-DKU.cjs 的目录运行 `node Start-DKU.cjs`，打开终端显示的网址。默认地址为 [本机校园](http://127.0.0.1:4173/native/)。保留同一浏览器、主机名和端口可继续使用原本机手记。请使用独立的解压目录，以免混入上一次构建的资源。

| 功能 | 入口 | 验收要点 |
| --- | --- | --- |
| 校园漫游 | 游客进入，WASD 移动，M 看地图 | 南门互动、社区中心连桥、行政楼西门、天文台和水庭倒影 |
| [学术楼](ab-tour.md) | 校园概览的「进入 AB」，或学术楼东西门 | 三层共 75 处。用 M 查看楼层图，J 继续或暂停巡视 |
| [玩家与动作](web-characters.md) | U 换装，Y 互动，F7 人物工具 | 七种玩家身份，60 骨骼，合计 76 段可用动作。双人动作的本地搭档不代表真人在线 |
| [室外导览](DKU-NPC-Director.md) | 南门 NPC、交互键，或 NPC 编辑器 | 26 个布置点和 46 个可用模型是两种统计。43 个带骨骼，其余 3 个为静态模型 |
| [社区预览](../frontend-preview/README.md) | 校园概览或校园社区里的「社区预览」 | 地图、探索、活动、项目、消息、教师目录和资料。8 个气泡可回校园地点卡，主路连接地标塔观察点。学术楼可直接入楼 |
| 原有社区 | 预览顶栏「原社区」或游戏中的原入口 | 空间、论坛、频道、资料和校园世界从共享配置读取。预览的样例不会写入正式服务 |
| 兼容运行 | `node Open-Campus.cjs --safe` 或在地址后加 `?cast=classic` | 前者为兼容画质，后者用经典角色。通过社区地图返回时保留所选模式 |

Godot 工程从 project.godot 打开。它保留共享室外场景、通行数据、NPC 和手记。AB 三层精细导览、网页学生动作工具及新社区预览在 Web 端。Java 经典版与 Spring Boot 服务仍分别维护。静态启动器不运行账户、数据库或在线房间服务。

## 仓库分支

| 来源 | 比对结果 |
| --- | --- |
| main、local/campus71 · 88e3472 | 两个分支指向同一提交。按 Git 树核对完整基线 |
| v57-campus-landscape · fe26ef2、v58-campus-integration · 2f85706、codex/campus-landmarks-web · 34f5eca | 已在主线历史中，保留较新的实现 |
| codex/ab-interior-tour-web · 10ebeff | 后续人物分支已包含该提交，随同接入 |
| codex/campus-characters-web · cea599b | 接入三层室内、学生模型和动作、调试台、兼容启动及测试 |
| character-and-animations-branch · c0d6ac2 | 更新运行时 NPC 与可编辑资源包、动作重定向和手势测试 |
| frontend · c3ffeed | 保持原型可独立使用。构建时注入共享入口，编入本地 Web 包与离线缓存 |
| import/v49-assets · b45aa37 | 历史导入分支。仅在旧路径出现的文件能在主线找到相同内容，已有新版的同名文件沿用主线 |

## 合并中修复的问题

- 保留视锥外 NPC 的更新优化、反射相机缓存和旧版植被增量更新。兼容模式关闭近水庭反射，正常模式沿用原画质选项。
- 保留行政楼西门旧位置恢复，校验 223 个退役坐标。室内存档额外读取 AB 楼层，离开室内后走原校园逻辑。
- Godot 导入的根节点在 glTF 编号 593 处有空缺。现在按根节点表映射回原始编号，验证名称、分组和唯一性。28 个建筑组共 688 个近景部件可随距离双向切换。
- 社区预览顶部标明本机示例。活动和消息仅留在预览本机存储，教师评价只读。原有社区另开标签。桌面和移动窄屏均为地图与消息输入框预留空间。
- 共享清单的 374 个旧条目中，282 个是可直接匹配的场景目标，29 个由相机、角色、任务和印章集合提供，另有 19 个快捷键、10 个流程与 34 张缺失海报。新增路径点共 78 个。条目匹配只能证明数据存在。

## 重建和回归

在仓库根目录按 [启动说明](../README.md) 准备依赖。Web 和 Godot 资源共用一次构建。

```sh
python3 tools/native/build.py
node tests/native/integration76.mjs
node tests/native/offline.mjs
node tests/native/ab-tour.mjs
node tests/native/ab-routes.mjs
node tests/native/characters.mjs
node tests/native/npc-retarget.mjs
node tests/native/save.mjs
node tests/journey/routes.mjs
python3 tests/native/fieldwalk75.py
python3 tools/native/package.py
```

需要运行完整的双端检查时用 `bash tools/native/verify.sh`。该脚本还需要 Godot 和相应导出环境。修改社区预览请编辑 frontend-preview/index.html。修改原社区路径请编辑 shared/campus/rules.json。构建产物由脚本重建。

## 尚待验证

- data/clubs.tsv 里有 26 个社团引用的 34 张海报缺少原图。保留原文件名与社团资料，未填入替代图片。
- Spring Boot、PostgreSQL、在线账号、发布审核、跨设备联机仍需在有服务的环境中做端到端验证。Pond 仅在服务器声明支持时发送新版角色字段。
- 本次测试覆盖本机 WebKit 和 Godot 无窗口运行，未测真实手机、不同显卡的持续帧率，或 Windows 双击体验。当前 Java 环境只能跑无窗口测试。
