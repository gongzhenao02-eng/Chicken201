"""Reproduce the V53 change inventory from the actual geometry builders.
Usage: PYTHONPATH=tools/cast:tools/doors python3 tools/native/checklist53.py
Each group below is ONE category, even across different buildings. Mesh
bounds in the JSON output are transformed to the campus coordinate system.
"""
import json

# Group functionally equivalent work, including all new fixtures that
# illuminate the same surface, and the components of a single new object.
MERGE = """
Rill1 Rill3 Cove4
Rill2 Cove1
Rill5 Waters4
Rill6 Music14 Trellis13 Read8 Plant7 Hall6 Slot3 Shade3 Lake2 Lake7 Span2 Commons9
Rill7 Shade5 Single9 Arc10
Rill8 Cove7 Miles5
Rill9 Lake9 Span3 Reeds9 Commons10
Rill10 Plant6 Slot4
Rill11 Span11
Trellis1 Slot2 Lake3
Trellis2 Cross1
Trellis3 Miles11
Trellis6 Arc2
Trellis10 Shade7
Trellis11 Trellis12
Chalk4 Cove5 Shade8
Chalk5 Grad3
Chalk8 Dorm4 Reeds5
Read2 Play2
Read3 Play5
Read4 Arc12
Read9 Waters8
Play8 Team2
Dorm1 Dorm2 Crest5 Front4 Slot5
Dorm7 Single7
Dorm8 Crest10 Lake6 Front5
Dorm9 Shade4
Dorm11 Reeds8
Plant3 Plant4
Plant8 Single10 Crest9
Plant9 Front2 Slot1
Plant10 Slot9
Grad1 Grad2
Grad7 Lake10
Grad8 Slot10
Grad9 Front9
Grad11 Crest14 South6 South10 Team12
Single2 Single3
Hall1 Hall2
Hall5 Lake11 Single5
Hall11 Commons11
Arc7 Slot7
Arc11 Crest6
Crest1 Crest3
Crest2 Crest4
Crest11 Crest12
Lake1 Commons8 South7
Lake12 Front1
Front7 South9
Cove9 Span1
Commons2 South8
South11 Shade11
Miles3 Miles4
Miles7 Cross6
Miles10 Cross8
Cross2 Cross5
Cross7 Dorm5
Span5 Waters2
Span9 Commons7
Waters6 Cove3
Team3 Team8
Music6 Music7
Weather3 Weather11
Weather6 Weather10
Music3 South2
Music10 South4
Span8 Cove8 Read10
Trellis8 Arc9
Weather8 Cross9
Rill13 Chalk9 Reeds6
Grad10 South5
Trellis9 Read1
Reeds1 Reeds4
"""
# Corrections authored directly in the V52 mesh generators and shaders.
# A new lamp or water spout already represented above is not counted here.
DIRECT = [
    ('Rill','斜切池石重新放样，沿中线折转，低角没入真实水面','north52.py'),
    ('Rill','用反射方向计算近池壁的遮挡，避免浅池里倒映出远处整片湖天','elements.glsl'),
    ('Rill','压低石板入水处的明度，区分干湿，外墙不受这条水线影响','surface.glsl'),
    ('Rill','纠正排水沟整排偏向一侧的原点，让两端落在对称位置','north52.py'),
    ('Chalk','按相邻石块的倾斜和弧度计算缝隙遮蔽，压住石块相交处的白亮轮廓','survey_parts52.py'),
    ('Chalk','白石加入浅色矿物纹和背光面的草色反射，减少纯白过曝','surface.glsl'),
    ('Chalk','用每块石头的椭圆外轮廓重烘接地阴影，长椅、蓝椅、柱脚和花池一起校正','ground41.py'),
    ('Play','蓝椅从同向排列改为两组朝各自小桌内收，背向行人和面向草坪的座位都保留','north52.py'),
    ('Arc','木顶由饱和红褐改为五种低饱和原木板色，避免从远处看成密集红条','alignment52.py'),
    ('Cove','保留两座窄池的幕墙反射，同时抬起暗部青色，减少大块纯黑','surface.glsl'),
]
TITLES = """
溢流堰与回水口 池角斜拼与封端 水线釉面马赛克 水位刻度 池廊及步行照明 排水沟与铺地箅子 检修井盖 铺地主题镶嵌 石材勒脚收口 纹样地钉
水面落叶 近地小动物 扶手回弯与落脚 坡道与路缘高差 触觉提示铺装 柱梁连接角码 顶网张紧器 檐口披水收边 雨链与卵石盘 长座靠背与木坐垫
座板端部收口 物品挂钩 攀援藤与垂花 可调草坪投光灯 三叶草地被 白色野雏菊 散石与页岩过渡 标牌背部夹具 草缘耐候钢边条 喷灌头
低位景观说明牌 桌椅防外张支撑 家具防沉脚垫 翻开的纸本读物 木芯铅笔 旋盖保温杯 流苏围巾 地面方位盘 水陆鸟类 靠背厚度
扶手折叠轴销 桌下层板 围棋残局 藤编野餐篮 帆布收纳袋 蓝白拼花毯 双扣背包 楼号与入口名称 花坛双横杆 观赏穗草
门垫金属压条 玻璃通知纸 窗面装饰与防鸟撞图形 读卡器感应面与护罩 灯杆检修盖 折纸小景 投信口 门底百叶风口 门扇插销 消防柜开合与封签
柜侧防撞管 窗内百叶 防滑处理 铺装检修识别点 通风帽 回卷式水管盘 消防栓接头与手轮 树根滴灌 冬季新梢 檐下吸声板
台阶侧挡与收口 高窗遮阳鳍片 开窗撑杆与驱动器 纸质宣传展示 旗幡与安装座 燕巢 雨篷拉杆 檐槽与落水管 刮泥梳 玻璃边缘和密封
金属锁芯 雨伞筒 窗台香草种植槽 室内梯梁与平台 门槛斜面 地弹簧盒 风幕机 橡胶门吸 木护墙与画轨 楼梯转角挂画
门扇操作与方向提示 木顶错缝 圆柱包板拼缝 柱脚环形地拼 顶装扬声器 喷淋头 花池挡土端板 朱红花烛 公共导向牌 滑板防滑楔
双色角堇 扶手触读凸点 拉手安装座 雨篷分块封板 柱角保护套 羽状蕨叶 幕墙拉索驳接 台阶刻度镶条 滑门传动及止挡 自动门探测器
浅灰檐板 高窗清洗吊轨 行李车与随车箱包 迎宾陶盆棕榈 步行引导线与脚印 门楣镜头 半球外壳 侧板拼缝 固定玻璃安全标识 坡道护轮条
等高线浮雕 独立活动展架 扶栏木握套 骑行地面图示 可视对讲 阅览展示窗 跌水口与动态波纹 浮叶与荷花 蓝紫鸢尾 桥头伸缩缝
高窗排水嘴 写生坐垫与画具袋 翻页式欢迎牌 雨棚声学木肋 壁挂急救箱 消毒液泵与接盘 室外还书口 折扇门饰 端头防撞石柱 社团签到台
夹页与乐谱 来宾胸卡 便携座椅 路中反光道钉 菱形预告线 沥青裂缝与补丁 路肩渗水层 路侧反光警示 骑行纪念桩 间断路肩边线
树池围护 竹管昆虫旅馆 过街图标和警示灯 弯道广角镜 减速梳线 观测地坪与生态砖 石桥泄水嘴 救生圈与绳具 压顶定位点 橡胶靠垫
岸边菖蒲 系船柱 临水爬梯 码头板端木塞 模型帆船 取样浮标 观鸟镜 蓝黄排球 比分与换人牌 分格水壶架
训练标志碟 敏捷梯 磁吸战术板 分队背心 脚轮刹车楔 立柱防撞软包 泡沫轴 跳绳 生态浮床及系留 千屈菜花序
铜钱草 竹制围篱 可拆装排练台 电钢琴 人声麦克风 木吉他 音箱与走线 木箱鼓 金属片手鼓 机械节拍器
监听调音台 头戴式耳机 吉他效果器 气象百叶箱 风速计 风向标和风向袋 雨量筒 日晷 温度探头 蒸发皿
气象数据采集盒 池中折板放样 近水倒影遮挡 石板干湿边界 长边沟中心校正 石缝环境遮蔽 矿物纹理与反射 接地阴影 蓝椅朝向 木顶色差
窄水池反射暗部
""".split()

def collect():
    from studio53 import install
    from bloom import Sculpture
    groups=[]
    install(Sculpture,lambda *args:None,None,None,groups)
    return groups

def inventory(groups):
    units={}
    for name,area,site,items in groups:
        for j,(caption,tag,lo,hi) in enumerate(items,1):
            units[name+str(j)]=dict(area=area,zone=name,caption=caption,tag=tag,lo=lo,hi=hi)
    for j,(name,caption,src) in enumerate(DIRECT):
        old=units[name+'1']
        units['Direct'+str(j+1)]=dict(area=old['area'],zone=name,caption=caption,tag='修补',source=src)
    parent={}
    for group in MERGE.strip().splitlines():
        first,*more=group.split()
        for key in [first]+more:
            assert key in units and key not in parent,key
            parent[key]=first
    categories={}
    for key,detail in units.items():
        categories.setdefault(parent.get(key,key),[]).append(dict(ref=key,**detail))
    assert len(categories)==len(TITLES)==len(set(TITLES))
    return [dict(no=i,title=TITLES[i-1],key=k,details=items) for i,(k,items) in enumerate(categories.items(),1)]

if __name__=='__main__':
    result=inventory(collect())
    print(json.dumps(result,ensure_ascii=False,indent=2))
