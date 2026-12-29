"""Exercise real Spring Boot and Flyway against an isolated H2 database."""
from pathlib import Path
import json,os,subprocess,sys,tempfile,socket,time,secrets,http.cookiejar
from urllib import request,parse,error
from concurrent.futures import ThreadPoolExecutor
jar=Path(sys.argv[1] if len(sys.argv)>1 else 'build/native/release/DKU-Campus-117.jar').resolve()
class Client:
    def __init__(self):
        self.http=request.build_opener(request.ProxyHandler({}),request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def call(self,route,payload=None,expect=200):
        method='GET';body=None;headers={}
        if payload is not None:
            method='PUT' if route.endswith('/focus') else 'POST'
            headers['X-CSRF-TOKEN']=self.call('/api/me')['csrf']
            if route=='/login':
                body=parse.urlencode(payload).encode()
                headers['Content-Type']='application/x-www-form-urlencoded'
            else:
                body=json.dumps(payload).encode();headers['Content-Type']='application/json'
        try:r=self.http.open(request.Request(base+route,data=body,headers=headers,method=method),timeout=18)
        except error.HTTPError as reason:r=reason
        with r:
            assert r.status==expect,(route,r.status,expect,r.read()[:130])
            if route=='/api/student/brief':assert 'no-store' in r.headers['Cache-Control']
            if expect==200:return json.loads(r.read())
    def user(self,username,secret,create=True):
        login={'username':username,'password':secret}
        if create:self.call('/api/register',dict(login,nickname=username))
        self.call('/login',login,204)
        return self.call('/api/me')['id']
with tempfile.TemporaryDirectory() as folder:
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    base='http://127.0.0.1:'+str(port)
    app=subprocess.Popen(['java','-jar',str(jar),'--server.address=127.0.0.1','--server.port='+str(port),
        '--spring.datasource.url=jdbc:h2:mem:student114;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1'],
        cwd=folder,stdout=subprocess.DEVNULL)
    try:
        g=Client()
        for i in range(140):
            if app.poll()!=None:raise RuntimeError('Spring stopped early')
            try:g.call('/api/me');break
            except OSError:time.sleep(.4)
        brief='/api/student/brief';prefs='/api/student/focus'
        info=g.call(brief)
        assert info['focus']['account']==0 and not info['replies']
        g.call(prefs,{},401)
        a,b,c=Client(),Client(),Client()
        secret=secrets.token_urlsafe(18)
        uid=a.user('student1',secret);assert b.user('student1',secret,False)==uid
        other=c.user('student2',secrets.token_urlsafe(18))
        body=dict(account=uid,revision=0,topics=['research','sport'],words=['排球','Data','data'],clubs=True,digest=True)
        r=a.call(prefs,body)
        assert r['revision']==1 and r['preferences']['words']==['排球','Data']
        assert b.call(brief)['focus']==r and c.call(brief)['focus']['revision']==0
        a.call(prefs,body,409)
        b.call(prefs,dict(body,revision=1,topics=['unknown']),400)
        b.call(prefs,dict(body,revision=1,words=['A']*13),400)
        b.call(prefs,dict(body,revision=1,words=['a'*43]),400)
        a.call(prefs,dict(body,account=other),409)
        def race(client):
            try:return client.call(prefs,dict(body,revision=1,words=['A' if client==a else 'B']))['revision']
            except AssertionError as e:
                assert e.args[0][1]==409
                return -1
        with ThreadPoolExecutor(2) as executor:assert sorted(executor.map(race,[a,b]))==[-1,2]
        assert b.call(brief)['focus']['revision']==2
        print('PASS actual server: guest and two students, separate devices, private no-store, migration, validation and concurrent update conflict.',flush=True)
        if len(sys.argv)>2:subprocess.run(['node',sys.argv[2],base],check=True)
    finally:
        app.terminate()
        try:app.wait(10)
        except subprocess.TimeoutExpired:app.kill();app.wait()
