"""Audit and compare two sets of V119 route recordings.

Read-only w.r.t. source captures. A whole run is the statistical unit. Keep
runs with differing conditions in the output and label them for investigation.
"""
import argparse
import collections
import json
import statistics as st
from pathlib import Path

import numpy as np

from analyze import aggregate, frames, intervals, read, spans, summarize, submit_clock, wall_intervals


SCENES = {
    'touch-run':'模拟触屏摇杆', 'touch-look':'模拟触屏拖动', 'atrium':'学术楼中庭',
    'spawn':'出生点', 'walk':'步行', 'run-jump':'奔跑及连续跳跃', 'turn':'原地快速转身',
    'pointer':'鼠标转向', 'sports':'运动场首访', 'brook':'西溪步道首访', 'plaza':'主广场',
    'library':'图书馆外', 'waterfront':'水岸转向', 'mirror':'沿水步行', 'bridge':'桥梁',
    'academic':'学术楼外', 'ab-atrium':'学术楼中庭', 'ab-2':'学术楼二层', 'ab-3':'学术楼三层',
    'ab-1':'学术楼一层', 'dorm-a':'A 栋宿舍', 'dorm-h':'H 栋宿舍', 'residence':'北侧宿舍区',
    'pickup':'北侧取餐点', 'forest':'植被密集区', 'dense':'建筑密集区', 'skate':'滑板',
    'pitch-ramp':'运动场坡道','brook-walk':'西溪步道','gate':'南门','north-stop':'北侧取餐点',
    'pitch-ramp-return':'运动场坡道复访','brook-walk-return':'西溪步道复访',
    'sports-2':'运动场复访', 'brook-2':'西溪步道复访', 'gold':'夏季傍晚',
    'night':'冬季夜间', 'storm':'春季暴雨', 'clearing':'秋季放晴', 'ab-revisit':'学术楼复访',
    'schedules':'切换 NPC 日程', 'loop':'顺时针环路起步', 'size-auto':'自动分辨率',
    'size-720':'720p', 'size-1080':'1080p', 'size-1440':'1440p', 'size-2160':'2160p',
    'gallery-1':'F 楼画廊首访','gallery-forward':'沿画廊奔跑','gallery-turn':'画廊转身',
    'gallery-2':'F 楼画廊复访','gallery-3':'F 楼画廊三访',
    'env-quad':'广场水岸','env-lake':'桥梁湖面','env-basin':'广场水池','env-pool':'喷泉水池',
    'env-library':'图书馆玻璃','env-visitor':'访客中心玻璃','env-canal':'南门水道','env-gallery':'展厅玻璃',
    'env-sunset':'夏日傍晚','env-night':'冬夜','env-downpour':'春季暴雨','env-starry':'星月夜',
    'gym-main':'入口攀岩墙','gym-arc':'主篮球馆','gym-pool':'恒温泳池','gym-stairs2':'二层旋梯',
    'gym-squash':'壁球室','gym-dance':'舞蹈室','gym-track':'室内跑道','gym-rail':'球场上空',
    'gym-row':'划船训练','gym-stairs4':'四层旋梯','gym-line':'羽毛球场','gym-table':'乒乓球区',
    'gym-volley':'排球主场','gym-hoops':'篮球西翼','gym-flight':'羽毛球东翼',
    'gym-main-again':'入口复访','gym-exit':'体育中心外'
}
for place, label in [('atrium','学术楼中庭'),('level1','学术楼一层'),('level2','学术楼二层'),
                     ('level3','学术楼三层'),('hallA','宿舍 A'),('hallH','宿舍 H')]:
    SCENES[place+'-first']=label+'首访'
    SCENES[place+'-repeat']=label+'复访'
for place, label in [('spin-gate','南门跑步终点'),('dense','建筑密集区'),('brook-walk','西溪'),('waterfront','水岸')]:
    SCENES[place+'-first']=label+'首轮转身'
    SCENES[place+'-repeat']=label+'连续转身'
CHANGES = {'enter/ab':'首次进入学术楼', 'exit/ab':'首次回校园', 'enter/ab2':'再进学术楼',
           'enter/dorm-A':'进入宿舍 A', 'enter/dorm-H':'切换到宿舍 H', 'exit/dorm-H':'从宿舍回校园',
           'exit/dorm-A':'从宿舍回校园', 'floor/0':'转到一层', 'floor/1':'转到二层', 'floor/2':'转到三层'}
CHANGES.update({'enter/dorm-F':'进入 F 楼画廊','exit/dorm-F':'离开画廊','enter/gym':'进入体育中心',
    'exit/gym-exit':'离开体育中心','exit/ab2':'再次离开学术楼',
    **{'floor/'+k:'体育中心 · '+v for k,v in SCENES.items() if k.startswith('gym-')},
    **{'jump/'+k:'地图 · '+v for k,v in {
      'gate':'校门','south-gate':'南门','pitch-ramp':'运动场','brook-walk':'西溪步道','plaza':'主广场',
      'academic':'学术楼','library':'图书馆','bridge':'桥梁','waterfront':'水岸','dense':'建筑密集区',
      'north-stop':'北侧宿舍区','food-pickup-locker':'北侧取餐点','sw-turn':'西南拐角',
      'visitor':'访客中心','lens':'展厅','pond':'水塘','fountain':'喷泉','guide':'向导'}.items()}})
PLAY = [
    ('fps','主画面提交 FPS'),('low1','1% Low FPS'),('low01','0.1% Low FPS'),
    ('p50','P50 提交间隔 ms'),('p95','P95 提交间隔 ms'),('p99','P99 提交间隔 ms'),
    ('max','最长提交间隔 ms'),('per33.3','每分钟超过 33.3 ms'),('per50','每分钟超过 50 ms'),
    ('per100','每分钟超过 100 ms'),('per200','每分钟超过 200 ms'),
    ('callbackMsFps','回调频率 Hz'),('frameCpuMs','CPU 主线程帧函数均值 ms'),
    ('frameCpuMs95','CPU 主线程帧函数 P95 ms'),('gpuMs','GPU 主通道均值 ms'),
    ('gpuMs95','GPU 主通道 P95 ms'),('calls','每帧绘制调用'),('triangles','每帧三角形'),
    ('geometryCount','已分配几何体均值'),('textureCount','已分配纹理均值'),
    ('mainMs','主通道 CPU 墙钟耗时 ms'),('visibilityMs','可见性阶段 ms'),
    ('npcMs','NPC 阶段 ms'),('castMs','玩家角色阶段 ms'),('hudMs','HUD 阶段 ms'),
    ('waitingN','区块等待回调数'),('heldMs','移动因分区等待累计 ms')
]
TOTAL = [
    ('first','导航至首次校园场景提交 ms'),('ready','冷启动至可操作 ms'),('warm','同配置热启动 ms'),
    ('jump/','地图跳转中位 ms'),('jump/95','地图跳转 P95 ms'),('floor/','学术楼换层中位 ms'),
    ('jumpsSecond','跳转至第二次提交中位 ms'),('jumpsSecond95','跳转至第二次提交 P95 ms'),
    ('jumpsNextMax','跳转后 3 个间隔的最大值 ms'),('insideSecond','进出或换层至第二次提交中位 ms'),
    ('insideSecond95','进出或换层至第二次提交 P95 ms'),('insideNextMax','进出或换层后 3 个间隔的最大值 ms'),
    ('map-dom','构建地图面板中位 ms'),('map-domMax','构建地图面板最慢 ms'),
    ('ui/KeyM','按 M 至第 2 次回调中位 ms'),('ui/Escape','按 Esc 至第 2 次回调中位 ms'),
    ('maxGapIncludingMenus','含菜单与切换的最长提交间隔 ms'),('maxCpu','含首帧的最大主线程帧函数 ms'),
    ('longAfter','进入游戏后主线程长任务数'),('peakGeo','几何体峰值'),('peakTex','纹理峰值'),
    ('usedMiB','结束前 V8 已用堆 MiB'),('heapMiB','结束前 performance.memory 已用 MiB'),
    ('privateMiB','结束时浏览器进程组私有提交 MiB'),('rssMiB','结束时工作集之和 MiB（共享页可能重复）'),
    ('dedicatedMiB','结束时 PDH 专用显存 MiB'),('sharedMiB','结束时 PDH 共享显存 MiB'),
    ('stageMiB','待提交分区数据峰值 MiB'),('bufferMiB','bufferData 累计 MiB'),
    ('uploadMs','上传 API 累计墙钟耗时 ms'),('glCompileCallsMs','编译及链接 API 调用累计 ms'),
    ('compile-asyncMax','最长 compileAsync 调用 ms'),('maxreadMs','单分区最慢读取 ms'),
    ('maxunpackMs','单分区最慢解包 ms'),('maxverifyMs','单分区最慢校验 ms'),
    ('maxprepareMs','单分区最慢准备 ms'),('maxpublishMs','单分区最慢发布 ms'),
    ('publishMs','分区发布累计 ms'),('blocked','分区阻塞累计 ms'),
    ('failed','失败分区数'),('remaining','待加载分区数')
]


def inspect(path, result):
    d=read(path)
    cfg,start,log=d['info'],d['start'],d['log']
    raw,c,flags=frames(d)
    wall=wall_intervals(submit_clock(raw,c,flags))
    phases,offset=spans(d)
    times=log.get('sizes',[])
    counts=collections.Counter()
    issues=[]
    def flag(condition,text):
        if condition:issues.append(text)
    flag(cfg['crashes'] or cfg['errors'],'页面异常')
    flag(any('landmark' in x.lower() or 'keeping first-frame outdoor' in x.lower()
             for x in cfg.get('warnings',[])),'地标或室外材质回退')
    flag(not cfg.get('landmarks'),'未记录地标包校验值')
    flag(any(url!='/api/me' for code,url in cfg['httpErrors']),'意外 HTTP 错误')
    flag(raw['overwritten'] or any(ev[0]=='lost' for ev in log['events']),'丢帧记录或上下文丢失')
    flag(not start['focus'] or any(not focus or vis!='visible' for t,vis,focus in log['visibility'] if t>=start['ready']),'前台状态异常')
    flag(flags['background'].any() or start['hidden'],'进入后台')
    flag('swiftshader' in start['renderer'].lower(),'软件渲染')
    flag(start['sw'],'冷启动已有 SW 控制')
    flag(any(not s['valid'] for s in log['checks']),'不可通行检查点')
    if not times:issues.append('旧样本仅记录离散分辨率')
    elif cfg['prefs']['resolution']!='auto' and 'sizes-' not in path.name:
        flag(any([w,h]!=start['size'] for t,w,h in times),'固定分辨率变化')
    for i,(t,w,h) in enumerate(times):
        stop=times[i+1][0] if i+1<len(times) else offset+c['atMs'][-1]
        counts[f'{w}×{h}']+=round(stop-t,2)
    totals=result['totals']
    for a in result['arrivals']:
        flag(a['missing'] or a.get('crossedMarker'),a['action']+' 未在本段检测到目的场景提交')
    if totals.get('JSHeapUsedSize') is not None:totals['usedMiB']=totals['JSHeapUsedSize']/2**20
    totals['longAfter']=sum(t>start['ready'] for t,ms in log['long'])
    warm=path.with_name(path.name.replace('.json.gz','-warm.json.gz'))
    if warm.exists():
        w=read(warm)
        totals['warm']=w['start']['ready']
        if 'info' in w:
            flag(w['info']['errors'] or w['info']['crashes'],'热启动页面异常')
        flag(not w['start']['sw'],'热启动未受 SW 控制')
    elif 'metrics1' in d and not path.name.startswith(('environment-','sports-','gallery-')):issues.append('缺少热启动记录')
    # Include the final frame after an intentionally held menu or loading
    # interval. This is an independent partition, not a percentile filter.
    segments=np.full(len(c['atMs']),'启动',dtype=object)
    for name,i,j,t in phases:
        group=name.split('/',1)[0]
        segments[i:j]={'play':'游玩','jump':'跳转','enter':'进入','exit':'离开','floor':'换层',
                       'boot':'启动','tail':'操作后','menu':'菜单','map':'地图'}.get(group,group)
    segments[flags['background']]='后台'
    valid=flags['submitted']&(wall>0)
    part={name:intervals(wall[(segments==name)&valid]) for name in sorted(set(segments))}
    assert sum(v.get('n',0) for v in part.values())==int(valid.sum())
    checks=[{k:e[k] for k in ['label','scene','mode','weather','season','quality','resolution','stars','pace','floor']} for e in log['checks']]
    result['audit']={'time':cfg['time'],'issues':issues,'sizesMs':dict(counts),'observations':times,
                     'visibility':log['visibility'],'allSubmitsByEndingAction':part,
                     'surfaces':{e['label']:e['surface'] for e in log['checks'] if 'surface' in e},
                     'settings':{'browser':cfg['browser'],'entry':start.get('entry'),'gpu':start['renderer'],'viewport':start['viewport'],
                     'size':start['size'],'prefs':cfg['prefs'],'landmarks':cfg.get('landmarks'),
                      'thirdPerson':cfg.get('thirdPerson',False),'headless':cfg['headless'],'timer':start['timer'],
                     'parallel':start['parallel']},'checks':checks,'boardSteps':log.get('boardSteps')}
    if d.get('devices') is not None and 'rate' in d:
        result['audit']['settings']['simulation']={'rate':d['rate'], 'mode':d['mode'], **d['devices']}
    result['file']=path.parent.name+'/'+path.name
    return result['audit']


def collect(folder,kind):
    files=sorted(folder.glob(kind+'-[0-9]*.json.gz'))
    files=[p for p in files if p.name[:-8].split('-')[-1].isdigit()]
    if not files:raise FileNotFoundError(folder/kind)
    result=summarize(files)
    for f,run in zip(files,result['runs']):inspect(f,run)
    result['median']['totals']=aggregate([r['totals'] for r in result['runs']])
    return result


def numeric(n,places=2):
    if n is None:return '未测'
    if n==0:return '0'
    if abs(n)<.01:places=max(places,4)
    if abs(n)>=10000:places=0
    return f'{n:,.{places}f}'


def change(a,b):
    if a is None or b is None:return '未测'
    if abs(a)<1e-10:return '持平' if abs(b)<1e-10 else '基数为零'
    return f'{(b/a-1)*100:+.1f}%'


def table(a,b,columns):
    out=['| 测试指标 | 优化前 | 优化后 | 变化幅度 |','|---|---:|---:|---:|']
    for key,label in columns:
        if key not in a and key not in b:continue
        v,w=a.get(key),b.get(key)
        out.append(f'| {label} | {numeric(v)} | {numeric(w)} | {change(v,w)} |')
    return out


def write_report(folder,name,a,b):
    folder.mkdir(parents=True,exist_ok=True)
    results={'before':a,'after':b}
    A,B=a['median'],b['median']
    reference=a['runs'][0]['audit']
    issues=[]
    if len(a['runs'])!=len(b['runs']) or len(a['runs'])<3:issues.append('配对不足三轮或两组轮数不同')
    for r in a['runs']+b['runs']:
        q=r['audit']
        for reason in q['issues']:issues.append(r['file']+' '+reason)
        if q['settings']!=reference['settings']:issues.append(r['file']+' 设备或配置差异')
        if q['checks']!=reference['checks']:issues.append(r['file']+' 场景条件差异')
        if q['boardSteps'] and not all(v['ticks']==v['wanted'] for v in q['boardSteps']):
            issues.append(r['file']+' 滑板实际步数发生变化')
        def trajectory(steps):
            return [(v['key'],v['wanted'],[round(x,5) for x in v['pos']]) for v in steps or []]
        if trajectory(q['boardSteps'])!=trajectory(reference['boardSteps']):
            issues.append(r['file']+' 滑板路线终点不一致')
    results['issues']=issues
    (folder/(name+'.json')).write_text(json.dumps(results,ensure_ascii=False,indent=1,allow_nan=False),encoding='utf8')
    cfg=reference['settings']
    lines=[f'# {name} 性能对照','',f"原版 {len(a['runs'])} 轮，优化版 {len(b['runs'])} 轮。数据来自独立前台会话。"
           '每轮先在实际游玩区间汇总，再取各轮中位数。变化幅度按优化后除以原版再减一计算。','',
           f"浏览器版本 {cfg['browser']}，{cfg['gpu']}。CSS 视口 {cfg['viewport'][0]} × {cfg['viewport'][1]}，"
           f"初始绘制尺寸 {cfg['size'][0]} × {cfg['size'][1]}。画质 {cfg['prefs']['quality']}，分辨率设置 {cfg['prefs']['resolution']}。",'']
    em=cfg.get('simulation')
    if em:
        lines.extend([f"**桌面浏览器模拟** · {em['mode']}。DevTools 设定 CPU 减速 {em['rate']} 倍，"
                      f"设备像素比 {em['dpr']}，触点数 {em['touch']}。GPU 仍为上方所列的真实桌面适配器。"
                      "该测试不能代表手机、Mac 或其他处理器的实机帧率。",''])
    if issues:lines.extend(['**条件核查备注**','',*['- '+s for s in issues],''])
    else:lines.extend(['未发现设备、前台状态、配置、脚本场景或滑板步数不符。每轮仍有输入采样、驱动调度与网络时序差异。',''])
    lines+=['## 游玩区间','',
            'FPS 取主画面提交次数除以区间总秒数。1% Low 与 0.1% Low 采用最慢相应比例帧间隔的均值取倒数，样本数向上取整。'
            'CPU 为主线程本帧函数包含等待的墙钟时间。GPU 来自通过有效性检查的主通道定时器。额外通道计入绘制和三角形总量。','',
            *(['滑板段固定按键步数。在同一显示帧执行多个逻辑步时，脚本对跨越按键边界的余下步重采样意图。逐段核对坐标。真实键盘输入延迟另用 motion.cjs 测量。',''] if reference['boardSteps'] else []),
            *table(A['scenes']['all'],B['scenes']['all'],PLAY),'',
            '## 全程与切换','',
            '冷启动从新浏览器配置的首次导航起计，操作终点为校园画面已就绪且启动层已关闭。热启动沿用同一访客的缓存与存档。'
            '跳转和进出从操作脚本发出切换命令计到目标场景首次提交。在下一次脚本动作前，额外统计第二次提交与首次提交后至多三个间隔，覆盖切换后残留的绘制停顿。菜单保持静止也会延长全程最长间隔。'
            '地图 DOM 指标只量到同步构建结束。两次动画回调只作为界面响应的代理值。','',
            *table(A['totals'],B['totals'],TOTAL),'',
            '### 各项切换所需毫秒','',
            *table(A['changes'],B['changes'],[(k,CHANGES.get(k,k)) for k in sorted(set(A['changes'])|set(B['changes']))]),'',
            '## 分场景对照','',
            '箭头两侧分别为原版与优化版。短片段的 0.1% Low 可能只包含一帧，请结合完整游玩区间和每轮结果看。','',
            '| 场景 | 提交 FPS | 1% Low | 0.1% Low | P95 ms | P99 ms | 最长 ms | CPU ms | GPU ms |',
            '|---|---:|---:|---:|---:|---:|---:|---:|---:|']
    for key in dict.fromkeys([*SCENES,*A['scenes'],*B['scenes']]):
        if key=='all' or key not in A['scenes'] and key not in B['scenes']:continue
        row=[SCENES.get(key,key)]
        for field in ['fps','low1','low01','p95','p99','max','frameCpuMs','gpuMs']:
            row.append(' → '.join(numeric(r['scenes'].get(key,{}).get(field),2 if 'Ms' in field else 1) for r in [A,B]))
        lines.append('| '+' | '.join(row)+' |')
    lines+=['','## 每轮实测','',
            '| 版本 | 轮次 | 游玩秒数 | 提交样本 | FPS | 1% Low | 0.1% Low | P95 ms | P99 ms | 最长 ms | 超过 50 ms | 冷 / 热启动 ms |',
            '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
    for side,label in [(a,'原版'),(b,'优化')]:
        for i,r in enumerate(side['runs'],1):
            values=r['scenes']['all']
            row=[label,str(i)]+[numeric(values.get(key),0 if key in ['n','over50'] else 2)
                 for key in ['s','n','fps','low1','low01','p95','p99','max','over50']]
            row+=[' / '.join(numeric(r['totals'].get(k),0) for k in ['ready','warm'])]
            lines.append('| '+' | '.join(row)+' |')
    lines+=['','## 实际渲染尺寸','',
            '括号中为从启动就绪到采样结束的秒数，含菜单和自动切档。每个尺寸的切换时间戳保留在配套 JSON 文件。','']
    for side in [a,b]:
        for r in side['runs']:
            sizes='，'.join(f'{wh}（{s/1000:.2f} 秒）' for wh,s in r['audit']['sizesMs'].items())
            lines.append('- '+r['file']+'　'+(sizes or '无连续记录'))
    if reference.get('surfaces'):
        lines+=['','## 室外材质阶段','',
            '每段开始和结束时分别检查上一帧的不透明室外绘制列表。仅能确定两个时点，区间内仍可能刚好发生切换。'
            '动态档会在运行压力较低时开始编译，同一个档位下也可能一端先显示完整光照。冷启动路线反映该策略的综合体验。'
            '严格对比完整室外材质请另看光照就绪后开始的组。室内或未见室外材质记为 —。','',
            '| 场景 | 原版各轮 | 优化版各轮 |','|---|---|---|']
        def stage(probe):
            names={'entry':'入场','light':'轻量','full':'完整','other':'—'}
            return '+'.join(names.get(k, k) for k in probe.get('phase','?').split('+'))
        def phases_for(group, key):
            values=[]
            for run in group['runs']:
                obs=run['audit']['surfaces']
                x,y=(stage(obs.get(s+'/'+key,{})) for s in ['start','end'])
                values.append(x if x==y else x+'→'+y)
            return '，'.join(values)
        for start in reference['surfaces']:
            if not start.startswith('start/'):continue
            key=start[6:]
            lines.append(f"| {SCENES.get(key,key)} | {phases_for(a,key)} | {phases_for(b,key)} |")
    (folder/(name+'.md')).write_text('\n'.join(lines)+'\n',encoding='utf8')
    print(name,'issues',len(issues),*issues[:4])
    for r in [A,B]:
        print(*(numeric(r['scenes']['all'].get(k)) for k in ('fps','low1','low01','p95','p99','max','frameCpuMs','gpuMs')))


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('before',type=Path)
    p.add_argument('after',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('name')
    p.add_argument('kind',nargs='?',default='normal')
    opt=p.parse_args()
    write_report(opt.output,opt.name,collect(opt.before,opt.kind),collect(opt.after,opt.kind))
