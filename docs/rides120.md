# Web118 · 1228 网页版角色、移动与骑行

## 切换出行方式

按 **Shift + F** 或点 HUD 的出行按钮，选择步行、滑板、自行车或滑板车。**F** 保留步行与滑板之间的快速切换，骑车时按 **F** 可直接下车。移动方向跟随镜头，可用 WASD、方向键或触屏摇杆。

| 单人手动模式 | 常速 | Shift 提速 | 空格 | C |
|---|---:|---:|---|---|
| 校园步行 | 1.86 米/秒 | 4.56 米/秒 | 跳跃 | 冲刺 |
| 室内步行 | 1.86 米/秒 | 3.68 米/秒 | 沿用房间规则 | 沿用房间规则 |
| 滑板 | 4.00 米/秒 | 6.00 米/秒 | 跳跃 | 短冲上限 6.65 米/秒 |
| 自行车 | 5.80 米/秒 | 8.70 米/秒 | 刹车 | 短加速至多 10.50 米/秒 |
| 滑板车 | 4.65 米/秒 | 7.25 米/秒 | 刹车 | 短加速至多 8.90 米/秒 |

上表给出满幅输入、直路、无阻挡的目标速度。单人自由滑板现按米制加速，反向输入可制动。上板默认跟随，途中可切换视角，下板恢复步行偏好。联机同步与计时玩法沿用共享移动规则。骑车时按方向加 **C** 才会加速，松开方向会滑行一小段后停下。自行车直道速度更快，滑板车起步更快、转向更灵活。

- 普通步行根据实际速度切换走跑姿势。走转跑阈值为 2.54 米/秒，跑转走阈值为 2.18 米/秒。脚步相位按碰撞后的位移推进。转身取近路，松键停下时可中止转身片段并进入收步。
- 骑行沿车头方向行进，急转和掉头会先减速。前后轮及车身中间的落点需通过通行区、水域与台阶检查。IB 水池桥面保留通行。靠门时如前轮先碰到门框，角色会下车，交给原门口引导。
- 单人进楼后自动步行。使用自动寻路、坐下、计时跑、近景或人物工作室时会收起自行车和滑板车。联网只保留原有步行和滑板。车辆选择保存在本次运行内。
- 车轮按实际位移旋转，曲柄跟随踩踏距离，滑行可停止踩踏。双手随车把转向，双脚按曲柄或踏板位置求解。骑车时临时收起相机、手账和作品夹。跟随视角能看到车身，离车后恢复原先平视偏好。

## 七个玩家身份

选择角色界面从 `campus.json` 的 `avatars` 枚举身份，存档使用同一个 ID。下表的模型编号、身高倍率和初始装扮来自 `cast.people` 与 `cast.atelier.defaults`。七个身份共用移动规则，服饰和身高倍率用于显示。

| 玩家 | 存档 ID | 模型编号 | 身高倍率 | 默认上装 | 默认随身物 |
|---|---|---|---:|---|---|
| 青禾 | `01-qinghe` | C000 | 0.978 | 湖绿背心 | 暖橙挎包 |
| 墨宁 | `02-moning` | C001 | 1.006 | 梅色西装 | 胶片相机 |
| 榛书 | `03-zhenshu` | C002 | 0.954 | 苔绿开衫 | 手账 |
| 星苒 | `04-xingran` | C003 | 0.986 | 淡紫卫衣 | 湖蓝挎包 |
| 林越 | `05-linyue` | C004 | 1.041 | 深绿西装 | 双肩包 |
| 闻澈 | `06-wenche` | C005 | 1.030 | 象牙长衣 | 作品夹 |
| 初代访客 | `legacy` | C006 | 1.000 | 青碧开衫 | 暖橙挎包 |

`campus.json` 的 `cast.people` 共 112 项，按 `kind` 分为 7 个玩家、46 个社团代表、55 个 NPC 和 4 只猫。网页玩家的增强骨架与经典骨架分别使用 `student.bin` 和经典角色资源，骑车动作以这两套骨架共有的关节为基础。

## 43 个向导模型的默认分配

[角色包清单](../asset-packs/43%20character%20and%20animation%20pack/cast.json) 的 43 个带骨骼模型均可在 [NPC Director 清单](../dku-online/src/native/npc-director/assets/cast.json) 中找到。后者还列出 `water-pavilion-duck` 和 `campus-robot` 两个静态模型，共 45 项。向导用 `cast` 字段指定模型，玩家身份另由上表的存档 ID 指定。

[向导编辑源](../shared/campus/npc/characters.json) 与生成的 `pack/npc-defaults.json` 将其中 26 个不同模型分配给 26 条向导记录。下表列出默认归属地点，实际位置可能随日程和本地编辑改变。重复姓名需结合地点或向导 ID 区分。

| 默认归属地点 | 向导 | 模型 ID |
|---|---|---|
| Academic Building | 小林 | `minimalist-tailoring` |
| Administration Building | 小云 | `sweater-and-wide-leg-pants` |
| Community Center E | 小乔 | `gpt-6-2-astra` |
| Community Center W | 小俊 | `varsity-jacket` |
| Conference Center | 小山 | `denim-jacket` |
| Duke Kunshan Observatory | 小任 | `rain-shell-and-backpack` |
| Duke Kunshan Square | 小宁 | `oversized-tee-and-cargos` |
| Employee Center Courtyard | 小陶 | `vintage-denim` |
| Faculty Residence Quad | 小晓 | `layered-techwear` |
| Food Pickup Locker | 小罗 | `campus-jacket` |
| Graduate Student Center | 小梅 | `mina` |
| Innovation Building | 小睿 | `hoodie-and-jeans` |
| Library | 小林 | `cardigan-and-tote` |
| North Gate | 小云 | `smart-casual` |
| Outdoor Basketball Court | 小乔 | `table-tennis` |
| Residence Hall | 小俊 | `jade` |
| Service Building | 小山 | `maker` |
| Soccer Field | 小任 | `graphic-streetwear` |
| South Gate | 小梅 | `cozy-knitwear` |
| Sports Complex | 小陶 | `sirocco` |
| Tennis Courts | 小晓 | `terra` |
| Undergraduate Student Residence Courtyard | 小罗 | `campus-event` |
| Visitor Center | 小梅 | `echo` |
| Water Pavilion | 小睿 | `nacre` |
| West Gate | 小林 | `lin` |
| WHU-DUKE Research Institute | 小云 | `quill` |

其余 17 个模型在这份默认向导表中未分配。其中 `sol`、`seed`、`mimo` 和 `music` 已在 V117.11 的悬疑主线中担任证人。按角色包顺序为 `gpt-6-2-sol-short-skirt`、`gemini-4-hydrogen`、`grok`、`kimi`、`claude-fable-5-2`、`claude-opus-5-5`、`gemini-4-carbon`、`glm`、`codex`、`mimo`、`longcat`、`music`、`minimax`、`seed`、`gemma-white-hair`、`sol`、`astra`。分配方法见[向导编辑说明](../shared/campus/npc/README.md)。

## 复验范围

在仓库根目录用 Node 24 运行。骑行测试需要已完成当前版本的网页构建。

```sh
node tests/native/npc-retarget.mjs
node tests/native/v87/rides120.mjs
node tests/native/v87/camera122.mjs
node tests/native/v87/foley122.mjs
```

- 向导重定向测试读取骨架、共享动作源和对话手势，检查 43 套骨架、301 个动作片段、258 组手势。
- 骑行测试检查起停、转身、跳跃、联机预测对照、IB 水池与桥、碰撞、AB/IB/LIB 六个入口的两车通行，以及两套玩家骨架的 96 个采样姿态。每种车的模型最多 5 次网格绘制、3,528 个三角面，仅统计车体。
- 这些是 CPU 侧测试。它们没有覆盖所有换装与身体比例组合、所有楼门、浏览器画面观感或多人服务器实测。
