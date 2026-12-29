"""Migrate a populated V9 database to V10, including a legacy drop-in event."""
from fixture import campus,event
from unittest.mock import patch
from os import environ
with patch.dict(environ,SPRING_FLYWAY_TARGET='9'):
    with campus() as d:
        old=event(d)
        for key in ('meet_stop','meet_resource','capacity','waitlist'):old.pop(key)
        old['mode_name']='DROPIN'
        existing=d.owner.post('events',old)
        assert 'meet_stop' not in existing
        d.stop()
        del environ['SPRING_FLYWAY_TARGET']
        d.start()
        owner=d.login('owner')
        migrated=owner.call('events/'+str(existing['id']))
        assert migrated['meet_stop'] is None and migrated['mode_name']=='DROPIN'
        created=owner.post('events',event(d))
        assert created['id']!=existing['id']
        assert owner.call('meet/'+str(created['id']))['eligible']
        print('PASS populated V9 → V10, preserved legacy mode, new room')
