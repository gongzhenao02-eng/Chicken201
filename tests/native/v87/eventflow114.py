"""Run a campus integration test on a disposable H2 file with isolated test identities.
Usage: CHROME=/path/to/chromium python tests/native/v87/eventflow114.py /path/to/test.jar [exchange115.cjs]
No URL, login or existing database is accepted.
"""
from pathlib import Path
import http.cookiejar
import json
import secrets
import socket
import subprocess
import sys
import tempfile
import time
from urllib import request

jar=Path(sys.argv[1]).resolve(strict=True)
test=Path(sys.argv[2]).resolve(strict=True) if len(sys.argv)>2 else Path(__file__).with_suffix('.cjs').resolve()
if test.parent!=Path(__file__).resolve().parent or test.suffix!='.cjs':
    raise ValueError('Choose a browser integration test from tests/native/v87.')
opener=request.build_opener(request.ProxyHandler({}),request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
app=None
def stop():
    if app is not None and app.poll() is None:
        app.terminate()
        try:app.wait(20)
        except subprocess.TimeoutExpired:app.kill();app.wait()

def start():
    global app
    app=subprocess.Popen(cmd,cwd=work,stdout=out,stderr=subprocess.STDOUT)
    for _ in range(240):
        if app.poll() is not None:break
        try:
            with opener.open(url+'/api/me',timeout=5) as r:
                identity=json.load(r)
                assert identity['id']==0
                return identity['csrf']
        except OSError:time.sleep(.35)
    raise RuntimeError('Temporary H2 test server failed to start.')

with tempfile.TemporaryDirectory(prefix='dku-qa-events-') as work, (Path(work)/'app.log').open('w') as out:
    with socket.socket() as s:
        s.bind(('127.0.0.1',0))
        port=s.getsockname()[1]
    url='http://127.0.0.1:'+str(port)
    cmd=['java','-jar',str(jar),'--server.address=127.0.0.1','--server.port='+str(port),
        '--spring.datasource.url=jdbc:h2:file:./event-test;DATABASE_TO_LOWER=TRUE;WRITE_DELAY=0',
        '--spring.datasource.username=campus','--spring.datasource.password=',
        '--spring.config.location=classpath:/application.properties']
    try:
        token=start()
        user={'username':'local-event-setup','password':secrets.token_urlsafe(24)}
        body=json.dumps(dict(user,nickname='Local test setup')).encode()
        with opener.open(request.Request(url+'/api/register',body,{'Content-Type':'application/json','X-CSRF-TOKEN':token}),timeout=20) as r:
            assert json.load(r)['role']=='USER'
        stop()
        print('PASS loopback-only test server migrated a fresh temporary database.',flush=True)
        subprocess.run(cmd+['--promote-developer','--account='+user['username']],cwd=work,stdout=out,stderr=subprocess.STDOUT,check=True,timeout=100)
        start()
        print('PASS disposable test fixture initialized.',flush=True)
        subprocess.run(['node',str(test),url],input=json.dumps(user),text=True,check=True,timeout=150)
    finally:
        stop()
