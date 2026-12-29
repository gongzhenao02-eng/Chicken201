"""Two real 20 Hz clients walking both AB routes. Only simulated human input crosses the wire."""
from fixture import campus,event,token
from websockets.sync.client import connect
from pathlib import Path
import subprocess,time,json
from collections import deque
controls=json.loads(subprocess.check_output(['node','tests/meet/walk.mjs','--frames']))
world=json.loads(Path('server/src/main/resources/geometry/pond.json').read_text())
ab=json.loads(Path('server/src/main/resources/ab-meet100.json').read_text())
class Walk:
    def __init__(self,d,ticket,user,side):
        self.u,self.d,self.body,self.controls=user,d,ticket,deque(controls[side])
        self.levels=set();self.recovered=set();self.waves=0
        self.open()
    def open(self):
        d=self.d
        self.ws=connect(d.origin.replace('http:','ws:')+'/api/pond/ws',origin=d.origin,proxy=None)
        key=self.u.post('pond/ticket',self.body)
        self.ws.send(json.dumps({'ticket':key['ticket']}))
        self.seq=0;self.expected={};self.peers={};self.receive(2)
    def receive(self,timeout=0):
        while True:
            try:msg=json.loads(self.ws.recv(timeout=timeout))
            except TimeoutError:break
            timeout=0
            self.epoch=msg['epoch'];self.s=msg['self'];self.ack=msg['seq']
            if self.s['sceneId']=='academic-building':self.levels.add(self.s['level'])
            if msg['seq'] in self.expected:
                x,y=self.expected[msg['seq']]
                assert abs(x-self.s['x'])<.01 and abs(y-self.s['y'])<.01,('divergence',self.seq,msg['seq'],x,y,self.s)
            for other in msg['upsert']:
                self.peers[other['id']]=other
                if other['wave']:self.waves+=1
            for gone in msg['gone']:self.peers.pop(gone,None)
            assert all(other['sceneId']==self.s['sceneId'] and other['level']==self.s['level'] for other in self.peers.values())
    def reconnect(self):
        while self.ack!=self.seq:self.receive(3)
        prev=self.s;self.ws.close();self.open()
        assert self.s['sceneId']==prev['sceneId'] and self.s['level']==prev['level'] and self.s['x']==prev['x'] and self.s['y']==prev['y']
    def send(self,wait=False,wave=False):
        while self.seq-self.ack>=6:self.receive(2)
        self.seq+=1
        u=v=0
        if not wait and self.controls and not isinstance(self.controls[0],str):
            u,v,x,y=self.controls.popleft()
            self.expected[self.seq]=[x,y]
        self.ws.send(json.dumps(dict(seq=self.seq,x=u,y=v,wave=wave,epoch=self.epoch,run=False,stroll=False)))
with campus() as d:
    body=event(d,cap=2)
    e=d.owner.post('events',body);key=str(e['id'])
    d.reader.post('events/'+key+'/enrol',token(action='join',revision=e['revision']))
    ticket=dict(eventId=e['id'],worldRevision=world['contentRevision'],abRevision=ab['revision'],protocolVersion=2)
    a,b=pair=[Walk(d,ticket,user,side) for user,side in [(d.owner,'west'),(d.reader,'east')]]
    for target in ['atrium','room','desk']:
        e=d.owner.put('events/'+key,{**body,**token(reason='test',meet_stop=target,revision=e['revision'])})
        start=time.monotonic()
        waiting=0
        for frame in range(1500):
            for x in pair:x.send();x.receive()
            if a.s['sceneId']=='academic-building' and a.s['level'] in (0,3) and a.s['level'] not in a.recovered:
                a.recovered.add(a.s['level']);a.reconnect()
                start=time.monotonic()-frame*.05
            if all(isinstance(x.controls[0],str) for x in pair):
                waiting+=1
                if waiting==12:break
            time.sleep(max(0,start+(frame+1)*.05-time.monotonic()))
        for x in pair:
            assert x.controls.popleft()==target
            assert x.u.call('meet/'+key)['arrived'],(target,x.s)
            assert len(x.peers)==1
        if target=='atrium':
            a.send(True,True)
            for _ in range(5):
                b.receive(.25)
                if b.waves:break
            assert b.waves>0
            print('PASS atrium wave received')
        if target=='room':
            path='meet/'+key
            def act(user,action,**kw):
                user.post(path,token(action=action,revision=e['revision'],**kw))
            act(d.owner,'share',meet_resource='resource:wls-materials')
            for x in pair:act(x.u,'ready',ready=True)
            act(d.owner,'start',seconds=300)
            b.reconnect()
            assert b.u.call(path)['until']==a.u.call(path)['until']!=None
            assert b.u.call(path)['messages'][0]['resource_id']=='resource:wls-materials'
            print('PASS handout, readiness and running timer on reconnect')
        print('PASS authenticated motion, same-floor peer and server arrival',target,frame)
    assert all(x.levels=={0,1,2,3,4} for x in pair)
    assert a.recovered=={0,3}
    for x in pair:x.reconnect()
    print('PASS both staircases, desk reconnect')
    for x in pair:x.ws.close()
