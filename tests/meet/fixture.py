"""Isolated V100 fixture and real HTTP clients. No external accounts or channels."""
import os,sys,uuid,tempfile,threading
from pathlib import Path
from contextlib import contextmanager
from datetime import datetime,timedelta
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'letters'))
import demo
demo.JAR=Path(os.environ.get('MEET_JAR','build/meet100/DKU-Meet-100.jar')).resolve()
def token(**kwargs):return dict(kwargs,clientId=str(uuid.uuid4()))
@contextmanager
def campus():
    if not demo.JAR.exists():raise SystemExit('Set MEET_JAR to the built beta jar')
    with tempfile.TemporaryDirectory(prefix='meet-test-') as t:
        d=demo.Demo(Path(t)/'beta')
        try:
            d.start();d.users()
            d.channel=d.dev.post('channels',{'name':'[隔离内测] Common Core','owner':d.state['ids']['owner'],'public':False})['id']
            for u in ('reader','other'):
                d.owner.post(f'channels/{d.channel}/manage',{'action':'invite','account':d.state['ids'][u]})
            yield d
        except Exception:
            print('\n'.join(d.log.read_text().splitlines()[-12:]))
            raise
        finally:d.stop()
def event(d,cap=1):
    now=datetime.now(demo.ZONE)
    return token(title='[隔离内测] Common Core 写作互助',organizer='学生写作小组',participation='仅限游戏内交流',
     starts_at=now.isoformat(),ends_at=(now+timedelta(hours=1)).isoformat(),
     place='Academic Building',place_id='place:academic-building',gate='学术楼西门',gate_id='door:academic-building-west-fo8vj0',
     channel_id=d.channel,mode_name='LIMITED',capacity=cap,members_only=True,waitlist=True,
     meet_stop='room',meet_resource='resource:wls-writing')
