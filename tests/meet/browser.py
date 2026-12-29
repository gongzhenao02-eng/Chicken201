"""Playwright end-to-end, using independent sessions. All event and game actions come from the UI."""
import json,os,time,sys,re
from pathlib import Path
from fixture import campus
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('MEET_SHOTS','build/meet100/evidence'));out.mkdir(exist_ok=True,parents=True)
def photograph(page,name):
    page.screenshot(path=out/(name+'.png'),timeout=30000)
def click(page,name):
    page.get_by_role('button',name=name,exact=True).first.click(timeout=15000)
def login(page,user):
    page.goto(d.origin+'/meet/')
    click(page,'登录')
    page.locator('dialog [name=username]').fill('demo-'+user)
    page.locator('dialog [name=password]').fill(d.state['secret'])
    page.locator('dialog button[type=submit]').click()
    page.locator('nav button').last.filter(has_text='演示').wait_for()
def watch(page,role):
    state[role]={};offline[role]=False
    def frame(payload):
        m=json.loads(payload)
        old=state[role];offline[role]=False
        s=m.get('self',{})
        if not s:return
        changed=(s['sceneId'],s.get('level'))!=(old.get('sceneId'),old.get('level'))
        state[role]=s
        if changed:print('scene',role,s['sceneId'],s.get('level'),flush=True)
        for p in m.get('upsert',[]):
            assert p['sceneId']==s['sceneId'] and p['level']==s['level']
            peers[role][p['id']]=p
            if p['wave']:waves.add(role)
        for k in m.get('gone',[]):peers[role].pop(k,None)
        if changed and s['sceneId']=='academic-building':seen[role].add(s['level'])
    def opened(ws):
        if '/api/pond/ws' not in ws.url:return
        def disconnected(*args):
            peers[role].clear();offline[role]=True
            print('closed',role,flush=True)
        ws.on('framereceived',frame);ws.on('close',disconnected)
    page.on('websocket',opened)
    page.on('console',lambda m:print(role,m.text[:190]) if m.type=='error' else None)
    page.on('pageerror',lambda e:print(role,'page error',str(e)[:140]))
    page.on('response',lambda r:print(role,r.status,r.url.split('/')[-1][:110]) if r.status>=400 else None)
def wait_for(ok,timeout=30):
    until=time.monotonic()+timeout
    while not ok():
        if time.monotonic()>until:raise TimeoutError()
        a.wait_for_timeout(220)
def command(page,cn,en):
    page.locator('#meet100 button').filter(has_text=re.compile('^('+cn+'|'+en+')$')).first.click(timeout=45000)
state={};offline={};peers={'A':{},'B':{}};seen={'A':set(),'B':set()};waves=set()
with campus() as d,sync_playwright() as pw:
 with pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),headless=True,
   args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--mute-audio']) as browser:
    a=browser.new_context(viewport={'width':1440,'height':900},locale='zh-CN').new_page()
    second=pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),headless=True,
       args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--mute-audio']) if '--split' in sys.argv else browser
    b=second.new_context(viewport={'width':390,'height':844},has_touch=True,locale='zh-CN').new_page()
    watch(a,'A');watch(b,'B')
    requests=[]
    b.on('request',lambda r:requests.append(r.url))
    try:
        login(a,'owner');login(b,'reader')
        click(a,'发起互助活动')
        a.locator('dialog [name=title]').fill('[内测] Common Core 写作互助')
        click(a,'发布活动')
        a.get_by_role('link',name='去集合').wait_for()
        b.reload()
        b.locator('input[type=search]').fill('论文写作')
        b.get_by_text('WLS 写作辅导').wait_for()
        if '--light' in sys.argv:
            b.screenshot(path=out/'search.png',full_page=True)
        b.get_by_role('link',name='查看活动').click()
        click(b,'报名')
        b.get_by_role('link',name='去集合').wait_for()
        click(b,'收藏活动')
        b.get_by_text('已收藏 ✓').wait_for()
        with b.expect_download() as download:click(b,'添加到日历')
        assert 'BEGIN:VEVENT' in download.value.path().read_text()
        for width,height in ((844,390),(390,844)):
            b.set_viewport_size({'width':width,'height':height})
            assert b.evaluate('document.body.scrollWidth<=innerWidth+1')
        assert not any('/native/' in r or '.glb' in r for r in requests)
        print('PASS UI signup, saved event, iCalendar, mobile & landscape, zero 3D requests',flush=True)
        b.locator('#toast').wait_for(state='hidden')
        photograph(b,'registration')
        if '--light' in sys.argv:
            click(a,'分享给参加者')
            b.get_by_text('WLS 写作与语言讲义',exact=True).wait_for()
            click(a,'准备好了');click(b,'准备好了');click(a,'开始 5 分钟')
            b.locator('#clock').filter(has_text=':').wait_for()
            a.screenshot(path=out/'discussion.png',full_page=True)
            click(a,'更正地点或时间')
            a.locator('dialog select[name=meet_stop]').select_option('desk')
            a.locator('dialog input[name=reason]').fill('改到窗边')
            click(a,'发布更正')
            b.get_by_text('确认变更').wait_for()
            b.get_by_role('heading',name='[内测] Common Core 写作互助').scroll_into_view_if_needed()
            photograph(b,'correction')
            click(b,'确认变更')
            b.get_by_text('确认变更').wait_for(state='hidden')
            b.locator('textarea').fill('在三楼继续讨论');click(b,'发布留言')
            a.get_by_text('在三楼继续讨论').wait_for()
            photograph(b,'thread')
            b.reload();b.get_by_text('在三楼继续讨论').wait_for()
            print('PASS UI share, ready, clock, new destination, confirmation and persistent thread',flush=True)
        else:
            address=a.url
            a.set_viewport_size({'width':550,'height':390})
            b.set_viewport_size({'width':540,'height':380})
            for p in [a,b]:
                p.get_by_role('link',name='低画质集合' if '--safe' in sys.argv else '去集合').click()
                if p.locator('[data-lang=zh]').first.is_visible():p.locator('[data-lang=zh]').first.click(timeout=12000)
                role='A' if p is a else 'B'
                retries=0
                while not state[role]:
                    wait_for(lambda:state[role] or offline[role],160)
                    if not state[role]:
                        if retries>=3:raise TimeoutError('No successful handshake')
                        retries+=1;offline[role]=False
                        command(p,'重新连接','Reconnect')
            for p in [a,b]:
                print('HUD',p.locator('#meet100').inner_text(timeout=16000),flush=True)
                if p.locator('#meet100 button').filter(has_text='重新连接').count():
                    command(p,'重新连接','Reconnect')
            wait_for(lambda:all(peers.values()),30)
            photograph(a,'outside')
            print('PASS distinct browser contexts see each other outside',flush=True)
            command(b,'经西门','West gate')
            for p in (a,b):command(p,'带路','Guide')
            def journey(level):
                until=time.monotonic()+240
                stairs=False
                while time.monotonic()<until:
                    for p in (a,b):
                        if p.locator('#meet100 button').filter(has_text='重新连接').count():
                            command(p,'重新连接','Reconnect')
                            command(p,'带路','Guide')
                    if int(time.monotonic())%12==0:
                        print('walk',[(r,round(state[r].get('x',0),2),round(state[r].get('y',0),2),state[r].get('level')) for r in 'AB'],flush=True)
                    if all(state[r].get('sceneId')=='academic-building' and state[r].get('level')==level for r in 'AB') and all(peers.values()):
                        if all('停止带路' not in p.locator('#meet100').inner_text() and 'Stop' not in p.locator('#meet100').inner_text() for p in (a,b)):return
                    if state['A'].get('level') in (3,4) and not stairs:
                        stairs=True;photograph(a,'stairs'+str(level))
                    a.wait_for_timeout(850)
                raise TimeoutError('route')
            journey(1)
            assert all({0,1,3}<=z for z in seen.values()),seen
            command(a,'挥手','Wave');wait_for(lambda:'B' in waves)
            print('PASS both AB entrances, stairs, 2F room and live wave',flush=True)
            photograph(a,'room-A');photograph(b,'room-B')
            for p in (a,b):command(p,'互动.*','Discuss.*')
            command(a,'分享 WLS 讲义','Share handouts');command(b,'收藏讲义','Save handout')
            for p in (a,b):command(p,'准备好了.*','Ready.*')
            command(a,'开始 5 分钟','Start 5 min')
            wait_for(lambda:all(':' in p.locator('#meet100 span').inner_text() for p in (a,b)))
            photograph(a,'clock-A');photograph(b,'handout-B')
            command(a,'改到三楼工位','Move to 3F')
            for p in (a,b):command(p,'按新地点带路','New route')
            journey(2)
            assert all({2,4}<=z for z in seen.values())
            photograph(a,'desk-A');photograph(b,'desk-B')
            for p in (a,b):p.goto(address)
            b.locator('textarea').fill('在三楼继续讨论');click(b,'发布留言')
            a.get_by_text('在三楼继续讨论').wait_for()
            b.reload();b.get_by_text('在三楼继续讨论').wait_for()
            b.get_by_role('link',name='我的活动').click()
            b.get_by_text('WLS 写作与语言讲义',exact=True).wait_for()
            print('PASS share, clock, corrected 3F desk, saved handout, protected thread',flush=True)
    except Exception:
        for role,p in [('A',a),('B',b)]:
            try:
                print('Failure',role,p.url,p.locator('body').inner_text(timeout=2000)[-350:],state.get(role,{}),flush=True)
                photograph(p,'failure-'+role)
            except Exception:pass
        raise
