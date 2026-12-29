"""Count subjects, not instances, colours or subdivisions of a mesh.
Rebuild with PYTHONPATH=tools/native python3 -m art54.audit
"""
import collections
import hashlib
import numpy as np
from . import read, shape, studio, specs

# These are useful on a stand but too close to older campus props, simplified
# full-size facilities, or supporting materials to claim as fresh subjects.
RESERVE = """
领夹收音器 电容话筒模型 等高线示板 印纹陶钵 投影暗盒 便携扩音器 舌位弓 空间混音头
触觉喇叭 次低音圆筒 迷你风琴 节拍摆杆 顶光眩光罩 旋转界面 电路教材样板 螺旋振子
燕巢屋檐模 仿生巢盘 水鸟栖架模 芦苇围圈 低位门把样框 头戴耳机 布艺伞套 雨链顶罩
百叶箱缩模 超声测风塔 风向袋转座 翻斗雨量计 蒸发量皿 湿球支架 日照时数记录器 天球经纬仪
题跋折屏 乐队曲目夹 琴谱架 桌面弦琴箱 舞台踏架 监看调色台 野餐提篮 竹篱折屏
球形拾像器 进攻倒计时器 行李衣架车 登机箱 行李平板车 急救箱教学模 刷卡验票台 闸机读卡样机
围巾卷 衣饰试戴镜 活动折页束 纪念邮册 明信片座 访客证架 马扎画凳 轻便折椅
迎新水瓶 登山背囊 迎宾果盏 立体贺卡 信件分拣盘 校园邮筒模型 快递手持机 伸缩路桩样
昆虫旅馆缩样 广角反光镜 凸起路钉 候车长凳缩模 休息区长凳模 减速带剖面 路侧感知盒 公益招贴架
触觉路口提示器 盲道凸点样件 消火栓剖模 观鸟窗样 定点鸟镜台 旋转喷头架 竹林听风筒 排气风帽
吸声板构造 遮阳百叶角样 雨篷悬挑模 落水陶当 雨斗样品 救生浮圈 系泊救生圈 系缆桩模
浮床纤维袋 航道浮标样 深海定点浮标 发言请求灯 花语留言卡 攀藤网盆 采茶背篓 树冠密度盘
湿地草毡样 前台按铃 线缆桥盒 礼仪手杖 公益捐书箱 校园折叠图册 微景观层架 会议胸麦夹
记分翻页架 得分局数牌 队伍分数牌 分队背心摞 训练标志碟 换人举牌 战术磁贴板 敏捷梯节点
肌肉放松滚轴 反应绳圈 水壶笼 防冲撞块 路灯检修篮模 折扇 盲文点阵阶 观测计时器
海图立架 楼层导向标样 透明叶脉展框 海水透明度管 海水剖面仪 吊盆支钩 鸟巢镜架 书脊修补料
手持风标 鸟翼标尺架 签名册 航海日志卷 铜管弱音器 自助借伞机样 导览伞桶 风洞模型
礼品盒 手摇风筝轮 影人操纵杆 捏塑木棒 手帕纸分配器 楼梯升降示件 斜撑幕墙样段 柱础莲座
伸缩缝量规 玻璃棒模型 泳池水样罐 盘管车 水车支座样 听音管 撑船篙 记号笔
竹简筒盒 丝绒首饰册 纪念徽章册 观察席坐包
""".split()

# Related editions in different exhibits share a single subject id.
FAMILIES = """
折射望远镜 取景放大镜
星座转盘 能量转盘 芳香部位转盘
光伏阵列模型 太阳能热水阵列模
深度相机 双镜头立体相机 动物足迹相机 全天空相机 旁轴相机 机器视觉盒
真空吸盘座 真空吊盘模
双耳采音盒 桌面全向音箱
水泵叶轮 离心叶轮
摄影腰包 救援腰包
云底测距仪 测距盘
电源转换盒 插座耐用演示架
磁芯绕组 变压线圈模 声响线圈
试釉杯 釉色样板
铅芯夹 自动铅笔
调焦筒 目镜转接环
手摇订书器 起钉片
开盘带机 磁带机 双轨录音器
金线绞 绣线剪
海底相机保护笼 摄影机笼
木拍板 打点竹板
玉镯 戒指款式模 纪念指环
纸偶收纳篓 道具筐
小号模型 军号喇叭口
竹笛音孔模 箫管
春联卷 录取卷轴样本
青花笔筒 桌面杂物杯
玻璃栽培罩 玻璃永生花罩
行程票篮 票据夹
团扇 彩绸扇 窗花扇片
花插针座 花市折伞架
手扎花篮 祝福纸花篮
大堂迎宾壶 公道杯 紫砂壶
调色纸卷筒 抄纸帘框
邮袋手推车 档案推车 地图阅览车 布草车 投影推车
投递车模型 无人接驳车模型 校巴缩模 电动货运车样 有轨电车模
水位涨落示盘 水位观察弯头
皮划艇模 乌篷船模 画舫船楼 明轮船模型 河面保洁船模
网球拍 羽毛球拍 乒乓球拍
网球 乒乓球 缝线棒球 足球 篮球 穿绳训练球
铅球模型 掷盘
公路车缩模 共享单车样机
三角反光牌 折叠湿地提醒牌
绕桩标锥 折叠路锥
渔夫帽 鸭舌帽
击球盔 骑行盔 飞行头盔 安全帽 水上运动帽
接球手套 守门员手套 指套手套 隔热手套 防滑手套
护胸甲 腿甲组
瑜伽垫卷 古法练功垫
握力锥 弹簧握力器
单叶木桨 弯柄桨头
便携风扇 光热风扇
志愿者马甲 反光衣
面巾套 浴袍卷 毛巾发卷 卷起的浴巾
披帛卷 长绸轴
天幕缩样 船篷遮阳棚样
靠颈靠垫 颈枕 干花枕
白鹤摆像 鹭鸟驻足雕样 野鸭浮样 洗澡小鸭
皮影屋脊 筒瓦屋脊
叶片烘干格 干燥筛架 晾坯小车
防水存物罐 恒湿小柜 镜头防潮罐
风车尾羽托 叠扇风车
沙燕风筝 菱形风筝骨架 箱式风筝模
节奏信号器 鸣响手摇鼓 拨浪鼓
落叶量筐 废纸篓 纸杯回收筒 废纸压缩筒
马头墙样房 戏台门楼 砖雕门楼
足迹铸样架 手印砖
书帖穿线台 球拍穿线台
色泽风化对照卡 床单色卡 写生明度标尺
番茄计时钟 倒计时沙漏 叠杯计时器
手持验票夹 手持库存终端 手持定位信标
浊水观察瓶 萤火观察瓶
分装乳液瓶 宠物清洁瓶 泡沫洗手瓶 护发素压瓶 洗衣液壶 叶面清洁壶 泡沫壶
电子导览台 文献检索台 报修终端模型
代表席议程夹 活动邀请函 宴会请柬函
毛巾梯样座 竹摇椅
包装绳球 放飞引绳球
珠针筒 针插枕
洗衣网袋 袜袋篮 客衣篮 脏衣袋
帆布鞋 短靴样鞋 足尖鞋
木制拖拉车 拼接火车车厢
刺猬摆件 积木小熊 赤松鼠雕件 布偶小兔 玉兔摆饰
圆宫灯 六角塔灯 竹篾圆灯
纸花球 绣球花灯
船台架 上船梯样
投影推车 货叉升降模
""".strip().splitlines()

def digest(points):
    # Discard source triangle order, all colour information, translation
    # and dimensions. Incidental collinear UV splits don't create a subject.
    p=points-points.min(0)
    p/=p.max(0)
    a=np.unique(np.rint(p*2000).astype('<i2'),axis=0)
    return hashlib.sha256(a.tobytes()).hexdigest()

def inventory():
    groups=read()
    sites=specs()
    rows=[]
    seen=set()
    for g in groups:
        here=[]
        studio(g,sites[g['key']],False,here)
        for r in sorted(here,key=lambda x:x['ref']):
            name=r['name']
            assert name not in seen
            seen.add(name)
            item=g['items'][int(r['ref'][-2:])-1]
            assert name==item[0]
            r['shape']=digest(shape(item)[0])
            r['recipe']=item[1][0]+''.join(sorted(item[1][1:]))
            rows.append(r)
    parent=list(range(len(rows)))
    def find(i):
        while i!=parent[i]:
            parent[i]=parent[parent[i]]
            i=parent[i]
        return i
    def link(seq):
        if not seq:return
        for i in seq[1:]:
            a,b=find(seq[0]),find(i)
            parent[max(a,b)]=min(a,b)
    for key in ('recipe','shape'):
        shared=collections.defaultdict(list)
        for i,r in enumerate(rows):shared[r[key]].append(i)
        for v in shared.values():link(v)
    ix={r['name']:i for i,r in enumerate(rows)}
    for line in FAMILIES:link([ix[s] for s in line.split() if s in ix])
    ids={}
    for i,r in enumerate(rows):
        if r['name'] in RESERVE:
            r.update(no=0,reason='背景与辅助件',first='')
            continue
        key=find(i)
        once=key not in ids
        if once:ids[key]=(len(ids)+1,r['ref'])
        n,ref=ids[key]
        r.update(no=n,reason='计入' if once else '合并',first=ref)
    return rows

if __name__=='__main__':
    print(collections.Counter(r['reason'] for r in inventory()))
