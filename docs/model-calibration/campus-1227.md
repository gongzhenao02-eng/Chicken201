# DKU Online 校园建模与通行巡检 · 2026-12-27

以 gongzhenao02-eng/Chicken201 的 origin/main 为基线，核对远程 HEAD 为 508e04b9595400f44e42db7b746d75afbd2f8661，恰与问题图版本相同。另建 codex/campus-exploration-1227 工作树，未回退主分支，未改原工作区或推送、部署。游戏版本标签沿用团队 V117.11。旧 D 盘目录仅供查阅资料。

Web 版已做多轮结构、画面和玩家交互回归。最终 78 项 Node 检查通过，另通过植被脚本、744 个入口网格探针和门侧控制器测试。构建原包 933 个条目，另附启动巡检版.cmd。交付包共 934 个条目，已核对与解压目录逐文件一致并复核 670 个离线资源的哈希。经原版启动器运行默认打包模块，实际按 W 走过南桥、按 M 打开地图，未检测到页面或着色器错误。静态站点不提供 /api/hosts 联机接口。 原版配套的 72 条门记录和服务端网格均未重写。服务端 pond.json 与基线逐字段比较，仅 contentRevision 有变化。

## 六项试玩反馈

|问题|判定|处理|对照机位|
|---|---|---|---|
|CCTE 门前池与路|几何及通行复测|西北角有约 2.34 × 4.02 m 的铺装伸入水面，旧的水域底色和骑行限制又跨在门前。收回石板，侵入水面的 73 个顶点已清零。补压顶与衔接，明确左右两片水域，保留围水限制。入口地垫到广场有约 16 mm 的缓降。|pool|
|IB 西路|实机复测 · 高程估计|原脚底高度基本为 4 mm。用西门台阶、坡道和两端平台作为控制点，在约 35 m 内设置连续纵坡，中央高点约 25.5 cm，两端接入原路面。同步调整树井、排水槽、植床及脚底高度。缺现场水准数据。|ibTop|
|西、北停车区|结构及通行复测|西区按建筑斜轴划分车道和绿岛，重新对齐标线与边石，统一沥青高程。北区处理车道口横向台阶，车道磨耗和草边单独着色。保留车位和车辆的既有分布，未实测每个泊位尺寸。|lotTop|
|室外空气墙|抽样实走及网格复查|识别与旧树木锚点吻合、独立的小块障碍，重新按现有树干设置实体边界，补回导航连接。与栏杆、设施或岸线连在一起的障碍保守保留。额外验证不能穿过水池、树干和建筑。|35|
|建筑入口|按开放表逐门实测|基线所有正向用例都能通过。沿立面走进门框凹处时，玩家可能绕过触发平面。修正侧向触发、朝向选择和跨门判断，仍检查视线、门宽和返回位置。六个原有停用门保留。|ccDoor|
|植被与草坪|程序扫描及重点实机抽查|检查树位与步道、门口、建筑和设施的关系。缩减树撑，细化树冠，修正坡上悬空的 85 丛地被和 45 株修剪灌木。西南花坛重做弧形收边，移除宿舍通道、柱廊与西北路侧误放植物。|g31|

## 普通玩家通行

共 212 项实际键鼠测试，另测 30 条高程与水池路线。28 处旧树位计入 73 条路线。

沿用项目既有开放表。登记的 72 个门中，66 个启用，另有两个侧入口复用原场景。52s 为 CCTW 东门，27s 为学生公寓附加南门。未启用的六处为会议中心南、北门，AB 北、南门，图书馆南门与 CCTE 东门。按原配置分别改走会议中心东、西门，AB 西、东门，图书馆东门及 CCTE 南门。无触发器的玻璃扇、纯装饰门和房间门不按开放入口统计，未逐扇添加室内。模型中一期与二期服务楼的后勤门构件（GLB 节点 569、816）、岗亭门扇及 IB 东侧门廊未另开传送。门表的现实通行权均标为 unknown，只据游戏配置测试。

从车道中线和侧边分别验证。blocked 用例预期行走一段后停在实体前，open 用例预期走完整段。地图和骑行使用单独的水域范围，因此另测单车与滑板车。旧版过街和正门并非普遍失效，修复集中在树位残留、旧车位、池边与门框侧面。

CCTE 西池铺装由最东 x = 126.903 m 退至 124.209 m，西池沿从 124.386 m 开始。水面为 53 mm，池沿为 85 mm。入口残留的 462 个水域像素清零。原骑行水域范围也横穿正门，修正后单车与滑板车均能到达入口。社团名录的地面图案原被池沿及广场压住，已移到干路并保留任务位置。

IB 西侧实走 z = 114、133.75、149 m 三处的脚底高度由 4、4、4 mm 变为 15、255、45 mm。坡段最大纵坡约 2.33%，台阶单级 80 mm，平台 575 mm。双向各走通约 37 m。北停车场接入处的路缘跳差由 58 mm 降至 7 mm，减速带保留。西停车场两条车道、斜向进出、车位与绿岛分开核对。

停车场初版把四个低绿岛整片封闭，实机发现可步行的树间草坪也被挡住。已只保留树干等实体。路面测试首轮有一条仍按旧阻挡预期判为失败，保留原记录，按穿越要求重走并另加直冲树干与无树处横穿。最终道路专项 30 条累计前进 500.19 m，记录 17,756 个脚底样本。另一组 73 条包含 42 条应通路线和 31 条应阻测试。两组有交叉，不能相加视为独立位置。

检查 3,397 棵树，11,849 个低位植物及支架中心与 901 块步道和 66 个活动门口的二维区域未见交叉。草皮蒙版对 901 块铺装和 64 个平地门口作 53,161 次采样，越界由 225 个区域的 2,879 次降至 0。拼缝处有重复采样，两处天文台坡面门不在蒙版统计内。此检查不能排除每片树叶与设施相碰。

在校界内，本地站立网格比基线开放 19,420 个原禁行格。两株移栽树的新位置占用原来可走的 6 格，检查旧存档可迁移。保留水域、围栏、玻璃、树干和实体墙。到达目标与寻路图在打包时重新生成。侧向触发在 194 个控制器取样点通过，另用浏览器真实按键重走 53 个门侧场景和 8 个沿墙转入场景。正面 68 处最大返回误差为 0.00 m，未给无法从侧面走入门框的另外 15 个入口虚设侧向用例。

720 × 460 的桌面窗口中，宿舍公共大厅按钮与打开平板的按钮重叠。调整两个入口操作的位置，保留 W 默认进入 A–H 主题厅和单独选择公共大厅的功能。原版八个按钮中心均命中平板按钮，修改后八个都可点击并往返。

|测试|基线|本轮|
|---|---|---|
|正面进出|68/68|68/68|
|沿门框侧向进出|0/53|53/53|
|沿墙转入|—|8/8|
|点击宿舍公共大厅|0/8|8/8|
|原树位及绕树通行|0/28|28/28|
|全部室外通行与阻挡|—|73/73|
|CCTE 骑行|0/2|2/2|
|道路及水池|17/17|30/30|

<details><summary>开放入口列表</summary><div class="tablebox"><table><thead><tr><th>门号</th><th>开放入口</th><th>进入及离开</th><th>到达场景</th><th>返回误差</th><th>结果</th></tr></thead><tbody><tr><td>1</td><td>会议中心西门</td><td>W / Shift+Q</td><td>conference-center</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>4</td><td>会议中心东门</td><td>Shift+Q / S</td><td>conference-center</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>5</td><td>学术楼西门</td><td>W / Shift+Q</td><td>academic-building</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>6</td><td>学术楼东门</td><td>Shift+Q / S</td><td>academic-building</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>9</td><td>创新楼南门</td><td>W / Shift+Q</td><td>innovation-building</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>10</td><td>创新楼北门</td><td>Shift+Q / S</td><td>innovation-building</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>11</td><td>创新楼西门</td><td>W / Shift+Q</td><td>innovation-building</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>12</td><td>武大–杜克研究院南门</td><td>Shift+Q / S</td><td>whu-duke-research-institute</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>13</td><td>武大–杜克研究院东门</td><td>W / Shift+Q</td><td>whu-duke-research-institute</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>14</td><td>武大–杜克研究院西门</td><td>Shift+Q / S</td><td>whu-duke-research-institute</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>15</td><td>图书馆东门</td><td>W / Shift+Q</td><td>library</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>17</td><td>一期服务楼南门</td><td>W / Shift+Q</td><td>service-building-i</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>18</td><td>一期服务楼北门</td><td>Shift+Q / S</td><td>service-building-i</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>19</td><td>二期服务楼南门</td><td>W / Shift+Q</td><td>service-building-ii</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>20</td><td>二期服务楼西门</td><td>Shift+Q / S</td><td>service-building-ii</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>21</td><td>教师公寓西翼南门</td><td>W / Shift+Q</td><td>faculty-residence-quad-west</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>22</td><td>教师公寓西翼北门</td><td>Shift+Q / S</td><td>faculty-residence-quad-west</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>23</td><td>教师公寓东翼东门</td><td>W / Shift+Q</td><td>faculty-residence-quad-west</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>24</td><td>教师公寓东翼北门</td><td>Shift+Q / S</td><td>faculty-residence-quad-west</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>25</td><td>教师公寓南翼南门</td><td>W / Shift+Q</td><td>faculty-residence-quad-west</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>26</td><td>教师公寓南翼东门</td><td>Shift+Q / S</td><td>faculty-residence-quad-west</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>27</td><td>学生公寓北门</td><td>W / Shift+Q</td><td>residence-hall</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>28</td><td>学生公寓南门</td><td>Shift+Q / S</td><td>residence-hall</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>29</td><td>学生公寓西门</td><td>W / Shift+Q</td><td>residence-hall</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>30</td><td>教师公寓北翼北门</td><td>Shift+Q / S</td><td>faculty-residence-quad-north</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>31</td><td>教师公寓北翼东门</td><td>W / Shift+Q</td><td>faculty-residence-quad-north</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>32</td><td>研究生中心南门</td><td>Shift+Q / S</td><td>graduate-student-center</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>33</td><td>研究生中心西门</td><td>W / Shift+Q</td><td>graduate-student-center</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>34</td><td>本科生宿舍四院北门</td><td>Shift+Q / W lobby</td><td>residence-15h-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>35</td><td>本科生宿舍四院南门</td><td>W / W lobby</td><td>residence-15g-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>36</td><td>本科生宿舍四院北翼西门</td><td>Shift+Q / W lobby</td><td>residence-15h-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>37</td><td>本科生宿舍四院南翼东门</td><td>W / W lobby</td><td>residence-15g-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>38</td><td>本科生宿舍二院北门</td><td>Shift+Q / W lobby</td><td>residence-15d-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>39</td><td>本科生宿舍二院南门</td><td>W / W lobby</td><td>residence-15c-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>40</td><td>本科生宿舍二院北翼西门</td><td>Shift+Q / W lobby</td><td>residence-15d-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>41</td><td>本科生宿舍二院南翼东门</td><td>W / W lobby</td><td>residence-15c-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>42</td><td>本科生宿舍三院北门</td><td>Shift+Q / W lobby</td><td>gallery-15f</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>43</td><td>本科生宿舍三院南门</td><td>W / W lobby</td><td>residence-15e-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>44</td><td>本科生宿舍三院北翼西门</td><td>Shift+Q / W lobby</td><td>gallery-15f</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>45</td><td>本科生宿舍三院南翼东门</td><td>W / W lobby</td><td>residence-15e-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>46</td><td>本科生宿舍一院北门</td><td>Shift+Q / W lobby</td><td>residence-15b-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>47</td><td>本科生宿舍一院南门</td><td>W / W lobby</td><td>residence-15a-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>48</td><td>本科生宿舍一院北翼东门</td><td>Shift+Q / W lobby</td><td>residence-15a-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>49</td><td>本科生宿舍一院南翼西门</td><td>W / W lobby</td><td>residence-15b-102</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>50</td><td>社区中心西楼南门</td><td>Shift+Q / S</td><td>community-center-w</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>51</td><td>社区中心西楼北门</td><td>W / Shift+Q</td><td>community-center-w</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>52</td><td>社区中心西楼西门</td><td>Shift+Q / S</td><td>community-center-w</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>53</td><td>社区中心东楼南门</td><td>W / Shift+Q</td><td>community-center-e</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>54</td><td>社区中心东楼北门</td><td>Shift+Q / S</td><td>community-center-e</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>56</td><td>行政楼南门</td><td>Shift+Q / S</td><td>administration-building</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>57</td><td>行政楼西门</td><td>W / Shift+Q</td><td>administration-building</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>58</td><td>访客中心南门</td><td>Shift+Q / S</td><td>visitor-center</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>59</td><td>访客中心北门</td><td>W / Shift+Q</td><td>visitor-center</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>60</td><td>员工中心二院南门</td><td>Shift+Q / S</td><td>employee-center-courtyard-ii</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>61</td><td>员工中心二院北门</td><td>W / Shift+Q</td><td>employee-center-courtyard-ii</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>62</td><td>员工中心一院西门</td><td>Shift+Q / S</td><td>employee-center-courtyard-i</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>63</td><td>员工中心一院东门</td><td>W / Shift+Q</td><td>employee-center-courtyard-i</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>64</td><td>员工中心一院西翼北门</td><td>Shift+Q / S</td><td>employee-center-courtyard-i</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>65</td><td>员工中心一院东翼北门</td><td>W / Shift+Q</td><td>employee-center-courtyard-i</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>66</td><td>综合体育馆南门</td><td>Shift+Q / S</td><td>sports-complex</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>67</td><td>综合体育馆西门</td><td>W / Shift+Q</td><td>sports-complex</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>68</td><td>综合体育馆东门</td><td>Shift+Q / S</td><td>sports-complex</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>69</td><td>昆山杜克天文台南门</td><td>W / Shift+Q</td><td>duke-kunshan-observatory</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>70</td><td>昆山杜克天文台北门</td><td>Shift+Q / S</td><td>duke-kunshan-observatory</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>71</td><td>湖心亭北门</td><td>W / Shift+Q</td><td>water-pavilion</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>72</td><td>湖心亭西门</td><td>Shift+Q / S</td><td>water-pavilion</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>52s</td><td>社区中心西楼东门</td><td>Shift+Q / Shift+Q</td><td>community-center-w</td><td>0 m</td><td><span class="tag">通过</span></td></tr><tr><td>27s</td><td>学生公寓附加南门</td><td>Shift+Q / Shift+Q</td><td>residence-hall</td><td>0 m</td><td><span class="tag">通过</span></td></tr></tbody></table></div></details>

## 室外 19–36 实机复查

|编号|地点|状态|处理及限制|参考|机位|
|---|---|---|---|---|---|
|19|南门斑马线|改后实机复查|过街口保持平顺，路缘两端收坡。补分段石、排水缝及触觉提示点。铺装与过街中心线按原校门关系对齐，盲道尺寸待量测。|8997_0 南入口广场，盲道仅有远景|19|
|20|入口地图浮雕|改后实机复查|保留金属轮廓，限制顶面过曝，增加细微轧制明暗，侧壁维持原有色差。缺少正上方近照，未添加虚构地图标注。|8997_1 入口浮雕材质与底座|20|
|21|东侧岗亭和路口|改后实机复查|为斑马线旁的转角加短路缘、边框和排水细节，给岗亭玻璃增加暗衬和视差。项目机位标签为南门东侧岗亭，按问题画面定位。|8998_0 入口区域的路缘和铺装，仅参考构造|21|
|22|访客中心前场|降档可见|原版全画质的近处板缝连续，降低采样后远缝容易断续。保留原分缝与台阶，改善铺面颗粒和门区层次。没有把低分辨率锯齿作为错位重铺。|9001_1 连廊和前场|22|
|23|IB 南侧入口|改后实机复查|圆岛原有竖直矩形叶片在侧光下排成黑圈。改成渐尖叶缘并调整颜色，给南立面玻璃增加随视角变化的背衬。|1088 创新楼前绿岛及幕墙|23|
|24|ADM 西门|改后实机复查|完善门框凹口、踏面和门下细节，减弱门扇的暗实感。保留原门的开启和出入逻辑。|1158 行政楼入口竖向分格|24|
|25|主湖与水阁|灰绿未复现|原版全画质可见水阁完整倒影。本机降档也仍有反射，未复现截图的整片灰绿。细化近岸扰动和低档波形，保留原有岸线、桥和镜像通道。|1067 湖面反射与水阁|25|
|26|AB 东南玻璃幕墙|改后实机复查|保留实拍中的连续深色玻璃和白色檐架，增加室内侧柱影、楼板和视角变化。背后为着色模拟，不能从街上看到独立室内场景。|0893 斜看檐架和幕墙|26|
|27|AB 东庭铺地|改后实机复查|接回原有铺砖着色，补回中间灰色带的板缝与石材色差，距离变远时减弱高频纹理。|1016 中轴铺地边界|27|
|28|中央草坪与雕塑|改后实机复查|用两个尺度的草色和细纹区分草坪、修剪带和边缘，保留雕塑位置与通道。未凭远景猜测草种。|1016 中央草坪和横向道路|28|
|29|图书馆东入口|改后实机复查|补门洞进深、门槛和檐底收边，保留竖向遮阳构件与原反射，增强门玻璃背后的投影。|0733 图书馆百叶和幕墙|29|
|30|CCTE 南入口|改后实机复查|门框、踏面和门内明暗分层。西北铺装退到池沿，分别判定两池的反射范围，避免入口中间干路染水色。|0640 社区中心正立面|30|
|31|宿舍内街|改后实机复查|视线命中 courtyard bay red 粉末涂层，航拍可见真实红板。降低日照下的饱和与高亮，保留宿舍红色标识，优化步行街铺地。|1410 宿舍红色端墙与步行街|31|
|32|宿舍绿化近景|改后实机复查|按原图使用 g31 机位。缩细树撑、细化叶片外轮廓，移除横跨通道的杜鹃，坡地地被与修剪灌木按局部高度落地。|8994_0 校园同类树木和支架|g31|
|33|足球场和跑道|改后实机复查|按实拍保留交替草纹，降低明暗对比并引入细纤维、跑道颗粒，保留原场线和编号。|1294 草条、场线与跑道|33|
|34|体育馆长立面|改后实机复查|降低底层玻璃覆盖度，恢复柱影与分格凹口，上层保留较强反光。未凭远景改动楼层及挑檐尺寸。|1240 跑道边远景，需补体育馆正立面|34|
|35|西南环路广场|改后实机复查|收回草面边界，铺装和花坛沿连续弧线分开，保留树井，检查远近与斜视的遮挡。|5135_1 校园同类弧形草缘和排水缝|35|
|36|室外球场步道|改后实机复查|按球场原斜轴计算砖缝和错缝，土带单独加腐殖土颗粒。球场、标线和围栏保持原位。|0294 球场、树带及周边道路|36|

## 室内 01–18 保留与补拍


依据六张汇总图中的第 4–6 张、现有 Web 场景及进出测试。以下各项均保留现有美术和布局，待核实后再逐栋改。现场补拍优先覆盖入口和主要流线。每段从门外路牌开始，连续走到房间再回头拍，保留门洞、柱子、转角的相互关系。请避开可识别的人脸、门禁信息、屏幕和私人区域。

|编号|现场和当前问题|拍摄位置、方向和要确认的结构|后续人工任务|
|---|---|---|---|
|01|IB 大堂过空|南门向北拍中庭全高，二层向下看座组，左右角各回望入口|按跨数确定挑空轮廓、楼梯和座组净距|
|02|IB 工作坊前厅重复展台|从门厅进工坊拍左右墙与门牌，侧拍工作台和设备边界|分清展览与实际工位，确认哪些门开放|
|03|图书馆长轴重复灯牌|东入口沿借还台到阅览区拍一趟，再拍垂直主轴的横向视角|按真实分区缩短连续重复模块，标灯带和吊牌高度|
|04|书脊整排复制|同一区两组书架正立面、端面和斜上俯拍，记录层数、通道宽度|制作端板、书挡、疏密不同的书组，避免复制整排|
|05|CCTE 像通用展厅|南门进门后左右各转 90°，回拍水池方向，拍完整通往连廊的路径|确定服务台、通行和等候区与轴线关系|
|06|CCTW 桌椅方块化|就餐区全景加座椅侧后低角度，近拍桌脚、座垫与边缘|按实际组合制可复用桌椅，保留椅后净空|
|07|ADM 办公区缺接待分区|西门进门正前及门内两侧看等候区，回望接待台和访客分界|标前台、候客、受限区域，不开放办公门|
|08|VC 连拱和展具重复|入口沿导览台横移，抬拍檐下与顶棚，反向拍门厅|检查拱架是否存在、数量及导览台形状|
|09|水阁窗框和空地|从栈道贯穿入口，站中央环拍柱根、屋架和临水窗台|确认玻璃开启方式和家具范围，保留弧形屋盖|
|10|会议中心桌椅同质|会议室门口至讲台，再从角落斜拍桌脚、走线及墙体接口|确认桌型、座位间距和分隔构造|
|11|体育馆泳池像平面蓝条|在许可时段从池端平视、侧廊斜看水线和出发台，近拍溢水槽|分开池底线、浮标、水面和池沿，核实泳道数|
|12|划船机和地垫重复|从首排拍整组，再斜拍滑轨、脚踏、把手和地垫缝|辨认型号，按器材净距分组复用|
|13|乒乓区球桌与挡板支脚简化|场边正视、桌下斜视、网柱近景，补挡板接头|按真实脚架和包边做近远两级模型|
|14|力量区缺把手、杠片与关节|架区全景，空机侧前方与后方，近拍握把、铰链和片架|按器械类别制作小件实例并核对活动范围|
|15|舞蹈房地板和墙顶单调|对角拍镜面分格和把杆，低角度拍木板方向，仰拍灯位|核查镜面及灯网间距，制作错缝和木纹|
|16|Hall A 金树剪影过整齐|门厅看树位、回廊俯看空间净空，另需团队主题设定图|仅细化树叶分簇、轮廓和层次，保留银杏邮局故事|
|17|Hall D 齿轮棱角与金属响应|入口仰拍中庭、二楼俯拍楼梯宽度，另需齿轮设定图|仅调整轮缘倒角和金属粗糙度，保留钟表中庭和任务|
|18|Hall F 展陈五金和局部照明|入口正视与展墙侧视，近拍挂件和洗墙灯，另需团队策展设定|仅优化画框、固定件和照明，保留画作、触发器与剧情|

室内代码复查重点为 `dku-online/src/native87/` 的 `atlas119.mjs`、`ib119.mjs`、`lib119.mjs`、`campus119.mjs`、`community119.mjs`、`gym111.mjs`、`natatorium111.mjs`、`rooms101.mjs` 与 `hall94.mjs`。现存 AB 逐帧图志只能核对 AB，自助借还台、行政等候区等不能从 AB 类推。主题装置由团队确认设定，实拍仅约束房间尺度。室内清单核对截图和实现，门口实测单列，未将器械和每一处家具净距计为已实测。


## 实机对照与性能

包含 66 组前后对照，独立机位 62 个。编号 19、20、21、36 分别与标定机位 g01、g04、g06、g05 共用相机。完整画质使用固定渲染尺寸 1920 × 1080，晴天、季节索引 1、neutral 光照、相同相机、时间和随机种子。用项目相机回放接口载入室外资源，等待光照和完整着色器，检查增强标志。降档为 dynamic 路径下固定 896 × 504，取场景就绪而增强渲染仍关闭的帧。降档比较说明采样和渲染路径差异，不能代表另一台设备自动调档的全过程。正常玩家键盘测试另行运行。

同名实机图片位于单独交付的巡检目录 before/ 和 after/。按表中机位拼接 .png。门表与装饰构件见 evidence/door-register.csv 和 evidence/facade-nodes.csv。实测详情见 evidence/passage/passage-1227.html。原始实拍和截图不进仓库。

同机 Windows，Edge / WebGL 2，RTX 5080 Laptop（ANGLE D3D11），1280 × 720 高画质，晴天，关人群。在 12 个相同机位逐帧微调偏航，每轮每处预热 7 帧，记录 20 帧。每版共 960 帧。计时包含绘制及 1 像素同步读回，受系统负载、着色器缓存和调度影响。此项没有模拟完整玩法的帧率、低端手机性能、网络或冷启动。同一浏览器的两个独立页面先各热身一轮，再按 AB、BA、BA、AB 的次序轮流切到前台取样。A 为原版，B 为修改版。

单次受控绘制中位数 6.00 → 5.20 (-13.3%) ms，P95 9.10 → 8.10 (-11.0%) ms。平均绘制调用 321.6 → 321.6，提交三角形 866,098 → 866,860。每轮计时有波动。四轮中位数原版为 5.1、5.1、6.6、6.9 ms，修改版为 4.8、5.2、4.6、6.3 ms。此前各自独立启动的一轮为 6.3 → 6.4 ms，另一次基线为 8.1 ms。未见持续的大幅退化，也无法由此确认稳定提速。首次载入时先显示简化材质，本机自动化测试中等到完整光照与着色器的时间有时达到数分钟，首次编译耗时仍需单独评估。离线资源总量 421.80 → 422.83 MiB。

|机位|中位数 ms|P95 ms|绘制调用|三角形|
|---|---|---|---|---|
|19|4.70 → 4.15|5.90 → 5.40|383 → 383|788,136 → 791,294|
|22|7.00 → 6.25|8.80 → 8.80|317 → 316|691,321 → 691,143|
|25|5.60 → 5.20|7.60 → 7.60|244 → 245|758,624 → 759,946|
|26|6.95 → 6.10|9.60 → 8.80|355 → 354|1,012,484 → 1,013,592|
|28|5.40 → 4.70|8.20 → 6.90|457 → 457|778,800 → 779,262|
|30|8.10 → 7.00|10.00 → 9.40|252 → 252|508,305 → 507,131|
|31|8.05 → 6.50|11.40 → 10.20|532 → 532|1,667,670 → 1,667,872|
|33|5.95 → 5.20|8.40 → 6.60|505 → 505|1,760,314 → 1,760,226|
|35|5.10 → 5.00|7.30 → 6.90|299 → 299|904,969 → 906,327|
|ib|5.75 → 4.65|7.90 → 6.50|230 → 232|662,140 → 664,064|
|parking|3.40 → 3.40|4.80 → 4.50|211 → 210|782,586 → 783,588|
|poolEdge|4.70 → 4.05|8.10 → 7.40|74 → 74|77,829 → 77,869|
|全部|6.00 → 5.20|9.10 → 8.10|322 → 322|866,098 → 866,860|

## 仍需核对

本轮交付 Web 版。复查了修改后的 18 项室外视角与相关近景。未单独验证各处的夜间、风雨、冬季响应或多设备表现。普通玩家路径与立面侧向进门使用 Web 本地逻辑。保留联机权威网格及原有入口表，服务端配套 pond.json 随构建更新内容修订号。未启动远程联机服，也未验证 Godot、移动端或低配显卡。本次提供的六张汇总图用于定位，实机对照来自主线和本地修改版分别构建后的画面。

实拍依据为本机校园照片库、已留存的 1,450 帧航拍拆帧和项目自带的机位标定。只取相关帧对照。Drive 目录中有 13 个更新的视频，尝试读取 CCT 与体育馆、IB 两个文件时均返回 413，超过当前单文件 256 MiB 限制。本轮没有使用这些新视频。照片索引和航拍帧号见各项实机参考图。

还需现场确认的室外位置包括 IB 西门两端接坡、平台与树池的标高，北停车场的进出口转角及车位宽度，CCTE 两池边缘、门槛和干路的剖面，以及南门盲道、岗亭背面、体育馆北立面。建议沿行进方向低机位连续拍，再垂直道路侧拍，带上地砖或尺作比例。盲道、坡高和小五金为视觉估计。入口的玻璃视差只模拟浅层纵深。

空气墙检查综合了整图网格和指定路线实走。没有人工遍历每一平方厘米，与栏杆、花坛、车架或柱脚共用的 67 处旧树位保守保留，后续需对照实拍拆分。东南校界另有两个新增站立格需吸附到相邻导航格，已验证均能规划到图书馆。历史关闭门和装饰门未开放。室内家具逐项列为待补拍，未经实景确认的空间与 Hall A、D、F 剧情保留。

视觉上仍有改进空间。ADM 西门在背光下仍深，地图浮雕在强反射下仍偏亮，宿舍红板仍是显眼的红色，IB 绿篱还可见少量暗色叶尖。没有实测色卡或精确竖向剖面，未把这些细节认定为与实景完全一致。

## 改动文件

- dku-online/src/native/motion.ts
- dku-online/src/native/outdoor107.mjs
- dku-online/src/native87/approaches.mjs
- dku-online/src/native87/iris.ts
- dku-online/src/native87/loop83.mjs
- dku-online/src/native87/residences101.mjs
- dku-online/src/native87/surface.ts
- docs/model-calibration/campus-1227.md
- docs/model-calibration/interior-followup-1227.md
- server/src/main/resources/geometry/pond.json
- shared/campus/landmarks58.glsl
- shared/campus/surface87.glsl
- tests/native/innovation65.mjs
- tests/native/planting_edges.py
- tests/native/v87/approaches.mjs
- tests/native/v87/door-recess.mjs
- tests/native/v87/outdoor107.mjs
- tests/native/v87/rides120.mjs
- tools/native/exterior87/aprons.py
- tools/native/exterior87/axis87.py
- tools/native/exterior87/banks87.py
- tools/native/exterior87/build.py
- tools/native/exterior87/flight.py
- tools/native/exterior87/grove87.py
- tools/native/exterior87/planting_edges.py
- tools/native/exterior87/west.py
- tools/native/innovation65.py
- tools/native/landmarks/bake107.cjs
- tools/native/landscape57.py
- tools/native/loop84-source/canopy84.py
- tools/native/loop84-source/curb84.py
