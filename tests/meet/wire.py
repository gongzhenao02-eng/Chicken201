"""Real Pond sockets. Confirm that the server itself withdraws forbidden state."""
import json,time
from pathlib import Path
from fixture import campus,event,token
from websockets.sync.client import connect
from websockets.exceptions import ConnectionClosed
game=json.loads(Path('server/src/main/resources/geometry/pond.json').read_text())
ab=json.loads(Path('server/src/main/resources/ab-meet100.json').read_text())
base={'worldRevision':game['contentRevision'],'abRevision':ab['revision'],'protocolVersion':2}
class Peer:
    def __init__(self,client,d,key):
        self.client,self.d,self.ticket=client,d,key
        self.open()
    def open(self):
        b=self.client.post('pond/ticket',self.ticket)
        ws=self.ws=connect(self.d.origin.replace('http:','ws:')+'/api/pond/ws',origin=self.d.origin,proxy=None,open_timeout=5)
        ws.send(json.dumps({'ticket':b['ticket']}))
        self.peers={};self.seq=0;self.closed=False;self.update()
    def update(self):
        try:m=json.loads(self.ws.recv(timeout=3))
        except ConnectionClosed:
            self.closed=True;self.peers.clear();return
        self.last=m['self'];self.epoch=m['epoch']
        for state in m['upsert']:
            assert state['sceneId']==self.last['sceneId'] and state.get('level')==self.last.get('level')
            self.peers[state['id']]=state
        for id in m['gone']:self.peers.pop(id,None)
        self.seq+=1;self.ws.send(json.dumps(dict(epoch=self.epoch,seq=self.seq,x=0,y=0,run=False,stroll=False)))
def spin():
    for u in group:
        if not u.closed:u.update()
def until(predicate,n=15):
    for _ in range(n):
        spin()
        if predicate():return
    raise AssertionError([(u.closed,len(u.peers)) for u in group])
with campus() as d:
    raw=event(d,cap=3);row=d.owner.post('events',raw);eid=row['id']
    for client in [d.reader,d.other]:
        client.post(f'events/{eid}/enrol',token(action='join',revision=row['revision']))
    ticket={**base,'eventId':eid}
    group=[Peer(client,d,ticket) for client in (d.owner,d.reader,d.other)]
    a,b,c=group
    until(lambda:all(len(p.peers)==2 for p in group))
    block='blocks/'+str(d.state['ids']['other'])
    d.reader.put(block,{'blocked':True})
    until(lambda:len(a.peers)==2 and len(b.peers)==len(c.peers)==1)
    assert a.last['id'] in b.peers and a.last['id'] in c.peers
    d.reader.put(block,{'blocked':False})
    until(lambda:all(len(p.peers)==2 for p in group))
    print('PASS block in one direction eliminates server-side state in both directions')
    prev=c.last['id']
    c.ws.close();c.open()
    until(lambda:all(len(p.peers)==2 for p in group) and c.last['id'] in a.peers)
    assert prev not in a.peers and c.last['id'] in a.peers and c.last['id']!=prev
    old=dict(protocolVersion=1,worldRevision=game['contentRevision'],channel=d.channel)
    c.ws.close();c.ticket=old;c.open()
    until(lambda:len(a.peers)==len(b.peers)==1 and not c.peers)
    print('PASS reconnect without duplicate, separate room')
    c.ws.close();c.ticket=ticket;c.open()
    until(lambda:c.last['id'] in a.peers and len(a.peers)==2)
    def manage(role,action):
        d.owner.post(f'channels/{d.channel}/manage',dict(action=action,account=d.state['ids'][role],minutes=5,reason='isolated test'))
    manage('other','mute')
    until(lambda:c.closed and len(a.peers)==1)
    d.other.post('pond/ticket',ticket,403)
    manage('reader','remove')
    until(lambda:b.closed and not a.peers)
    d.reader.call(f'meet/{eid}',status=404);d.reader.post('pond/ticket',ticket,403)
    print('PASS mute and removal disconnect and prevent re-entry')
    d.owner.put('events/'+str(eid),{**raw,**token(revision=row['revision'],cancelled=True,reason='end')})
    until(lambda:a.closed)
    print('PASS cancellation closes remaining sockets')
