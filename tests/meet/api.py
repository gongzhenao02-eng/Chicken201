"""Run with MEET_JAR=... python3 -B tests/meet/api.py on a disposable H2 database."""
from fixture import campus,event,token
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
import json
from pathlib import Path
with campus() as d:
    a,b,c=d.owner,d.reader,d.other
    body=event(d)
    e=a.post('events',body)
    assert a.post('events',body)['id']==e['id']
    k=str(e['id']);route='meet/'+k; ev='events/'+k
    def act(action,**args):return token(action=action,revision=e['revision'],**args)
    def list_(client):return client.call('meet?mine=true')['events']
    d.guest.call(route,status=404)
    outsider=d.guest.post('register',dict(username='nonmember',nickname='Test',password=d.state['secret']))
    client=d.guest
    client.post('login',{'username':'nonmember','password':d.state['secret']},204)
    client.call(route,status=404);client.call(ev,status=404)
    assert not client.call('meet')['events']
    assert a.call(route)['eligible']
    assert not b.call(route)['eligible']
    barrier=Barrier(2)
    def join(who):
        payload=act('join')
        barrier.wait(5)
        result=who.post(ev+'/enrol',payload)
        assert who.post(ev+'/enrol',payload)['replayed']
        return result['state'],who
    with ThreadPoolExecutor(2) as pool: seats=dict(pool.map(join,[b,c]))
    assert set(seats)=={'IN','WAIT'}
    x,b=seats['IN'],seats['WAIT']
    assert x.call(route)['eligible'] and not b.call(route)['eligible']
    b.post(route,act('post',body='pending'),403)
    leave=act('leave')
    x.post(ev+'/enrol',leave);x.post(ev+'/enrol',leave)
    assert b.call(route)['eligible'] and not x.call(route)['eligible']
    assert list_(b)[0]['state']=='IN'
    assert len([r for r in b.call('agenda?from='+d.D+'&to='+d.at(1,'00:00')[:10])['changes'] if r['kind']=='PROMOTION' and r['event_id']==e['id']])==1
    print('PASS private links, idempotence, 2-way race, WAIT restriction and single promotion')
    game=json.loads(Path('server/src/main/resources/geometry/pond.json').read_text())
    ab=json.loads(Path('server/src/main/resources/ab-meet100.json').read_text())
    ticket=dict(protocolVersion=2,worldRevision=game['contentRevision'],eventId=e['id'],abRevision=ab['revision'])
    b.post('pond/ticket',dict(ticket,abRevision='old'),409)
    x.post('pond/ticket',ticket,403)
    with ThreadPoolExecutor(2) as pool:
        rooms=list(pool.map(lambda who:who.post('pond/ticket',ticket)['roomId'],[a,b]))
    assert rooms[0]==rooms[1]
    old=dict(protocolVersion=1,channel=d.channel,worldRevision=game['contentRevision'])
    room=a.post('pond/ticket',old)
    assert b.post('pond/ticket',dict(old,invite=room['roomId']))['roomId']==room['roomId']!=rooms[0]
    print('PASS v2 concurrent tickets, invalid revision, v1 separate invitations')
    b.post(route,act('share',meet_resource='resource:wls-materials'),403)
    share=act('share',meet_resource='resource:wls-materials')
    a.post(route,share);a.post(route,share)
    assert len(b.call(route)['messages'])==1
    b.put('meet/bookmark',dict(meet_resource='resource:wls-materials',saved=True))
    assert not a.call('meet')['bookmarks']
    b.put(ev+'/save',{'saved':True})
    a.post(route,act('ready',ready=True));a.post(route,act('start',seconds=300),409)
    b.post(route,act('ready',ready=True))
    b.post(route,act('start',seconds=300),403)
    a.post(route,act('start',seconds=300))
    assert a.call(route)['until']==b.call(route)['until']!=None
    print('PASS sharing, private bookmark, server clock, ready and owner checks')
    post=act('post',body='Test comment 1');b.post(route,post);b.post(route,post)
    moved={**body,**token(revision=e['revision'],reason='改到三楼',meet_stop='desk')}
    e=a.put(ev,moved)
    a.put(ev,{**moved,**token()},409)
    assert b.call(route)['stop']=='desk' and not b.call(route)['until']
    b.post(ev+'/enrol',act('confirm'))
    assert b.call(route)['confirmed']==e['revision']
    assert list_(b)[0]['saved']
    d.stop();d.start();a=d.login('owner');b=d.login('reader' if b is d.reader else 'other')
    assert b.call('meet')['bookmarks']==['resource:wls-materials']
    assert list_(b)[0]['meet_stop']=='desk' and len(b.call(route)['messages'])==2
    print('PASS revision conflict, confirmation, restart, durable enrolment, messages and bookmarks')
    e=a.put(ev,{**moved,**token(revision=e['revision'],cancelled=True,reason='取消内测')})
    assert a.call(route)['cancelled'] and not b.call(route)['eligible']
    b.post('pond/ticket',ticket,403); b.post(route,act('post',body='no'),403)
    print('PASS cancellation revokes entry and writing')
