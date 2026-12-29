"""DKU Online • local AB beta. Python standard library + Java 21. No production configuration."""
from pathlib import Path
import argparse,json,os,re,secrets,shutil,socket,subprocess,sys,time,zipfile
from http.cookiejar import CookieJar
from urllib import parse,request
HERE=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('command',choices=['start','stop','build'],nargs='?',default='start')
parser.add_argument('--port',type=int,default=18091)
parser.add_argument('--jar',type=Path)
args=parser.parse_args()
built=HERE/'DKU-Campus-117.jar'
home=HERE/'.meet-local'
signal=home/'stop'
if args.command=='stop':
    if not home.is_dir():raise SystemExit('No local beta directory.')
    signal.touch()
    print('Stop requested. The local database will be kept.')
    raise SystemExit(0)
if not shutil.which('java'):raise SystemExit('Java 21 or newer required.')
version=subprocess.run(['java','-version'],capture_output=True,text=True)
if not (v:=re.search(r'version "(\d+)',version.stderr)) or int(v[1])<21:raise SystemExit('Java 21 or newer required.')
if args.command=='build':
    root=HERE.parents[1]
    if not (root/'tools/native/build.py').exists():raise SystemExit('Run build from the complete source checkout.')
    for cmd in (['node','tests/meet/geometry.mjs'],[sys.executable,'tools/native/build.py','--v117'],[sys.executable,'tools/native/package.py','--v117']):
        subprocess.run(cmd,check=True,cwd=root)
    subprocess.run([sys.executable,'tests/letters/package.py'],check=True,cwd=root,
       env=dict(os.environ,INCLUDE_GAME='build/native/release/DKU-Web-117.zip',JOURNAL_NAME=built.name,JOURNAL_OUTPUT=str(HERE)))
jars=list(HERE.glob('*.jar'))
jar=args.jar.resolve() if args.jar else built if built.exists() else jars[0] if len(jars)==1 else None
if not jar or not jar.is_file():raise SystemExit('Place the combined jar by launch.py or specify --jar.')
with zipfile.ZipFile(jar) as z:
    prefix='BOOT-INF/classes/'
    def read(name):return z.read(prefix+name)
    manifest=json.loads(read('static/native/pack/campus.json'))
    if json.loads(read('geometry/pond.json'))['contentRevision']!=manifest['contentRevision']:raise SystemExit('Incompatible campus model')
    ab=json.loads(read('ab-meet100.json'))
    if ab['revision'] not in read('static/native/pond.mjs').decode() or len(ab['stops'])!=75:raise SystemExit('Incompatible AB model')
    for name in ['static/native/meet100.mjs','static/meet/index.html','static/native/ab/academic.glb','db/migration/V10__meet.sql']:
        if not z.getinfo(prefix+name).file_size:raise SystemExit('Missing '+name)
with socket.socket() as check:
    # A closed loopback session can leave this port in TIME_WAIT. On POSIX,
    # allow a quick restart, but never reuse a listening server's socket.
    if os.name=='posix':check.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
    try:check.bind(('127.0.0.1',args.port))
    except OSError:raise SystemExit('Port busy. Stop the existing instance or set --port.')
home.mkdir(mode=0o700,exist_ok=True)
signal.unlink(missing_ok=True)
base='http://127.0.0.1:'+str(args.port)
cmd=['java','-jar',str(jar),'--server.address=127.0.0.1','--server.port='+str(args.port),
    '--spring.profiles.active=local-meet','--spring.datasource.url=jdbc:h2:file:./ab-beta;DATABASE_TO_LOWER=TRUE;WRITE_DELAY=0',
    '--spring.datasource.username=campus','--spring.datasource.password=','--spring.config.location=classpath:/application.properties']
log=(home/'server.log').open('a',encoding='utf8')
class Local:
    def __init__(self):
        self.opener=request.build_opener(request.ProxyHandler({}),request.HTTPCookieProcessor(CookieJar()))
    def call(self,path,body=None):
        headers={}
        if body is not None:
            headers={'X-CSRF-TOKEN':self.call('/api/me')['csrf'],'Content-Type':'application/json'}
            if path=='/login':
                body=parse.urlencode(body).encode()
                headers['Content-Type']='application/x-www-form-urlencoded'
            else:body=json.dumps(body).encode()
        with self.opener.open(request.Request(base+path,body,headers),timeout=12) as r:
            data=r.read()
            return json.loads(data) if data and path.startswith('/api/') else data
def start():
    global server
    server=subprocess.Popen(cmd,cwd=home,stdout=log,stderr=subprocess.STDOUT)
    for _ in range(200):
        if server.poll() is not None:break
        try:
            if not Local().call('/api/me')['id']:return
        except OSError:time.sleep(.25)
    raise RuntimeError('Startup failed. Check .meet-local/server.log.')
def shutdown():
    if server is not None and server.poll() is None:
        server.terminate();server.wait(timeout=30)
server=None
try:
    print('Starting Spring Boot on loopback. Checking migrations and session login…',flush=True)
    start()
    file=home/'local-users.json'
    if not file.exists():
        # Unique local credentials. Never use campus passwords in this isolated beta.
        accounts={u:{'username':'beta-'+u+'-'+secrets.token_hex(2),'password':secrets.token_urlsafe(13)} for u in ['host','reader','setup']}
        with file.open('x') as out:
            file.chmod(0o600);json.dump(accounts,out)
    accounts=json.loads(file.read_text())
    def login(u):
        data=accounts[u]
        who=Local()
        try:who.call('/login',data)
        except request.HTTPError as err:
            if err.code!=401:raise
            who.call('/api/register',dict(data,nickname={'host':'内测组织者','reader':'内测成员','setup':'本地初始化'}[u]))
            who.call('/login',data)
        return who,who.call('/api/me')
    dev,profile=login('setup')
    if profile['role']!='DEVELOPER':
        shutdown()
        subprocess.run(cmd+['--promote-developer','--account='+accounts['setup']['username']],cwd=home,stdout=log,stderr=subprocess.STDOUT,check=True)
        start();dev,profile=login('setup')
    a,host=login('host');b,reader=login('reader')
    channel=next((c for c in a.call('/api/channels') if c['owner_id']==host['id'] and not c['archived'] and not c['public_read']),None)
    if not channel:channel=dev.call('/api/channels',{'owner':host['id'],'public':False,'name':'[本地内测] 写作互助'})
    if not b.call('/api/channels'):
        a.call('/api/channels/'+str(channel['id'])+'/manage',{'action':'invite','account':reader['id']})
    # A local project channel, separate from the invitation-only AB group.
    # Never widen the audience of an existing room. Membership is opt-in.
    commons='校园互助 · Campus exchange'
    if not any(c['owner_id']==host['id'] and c['name']==commons for c in a.call('/api/channels')):
        dev.call('/api/channels',{'owner':host['id'],'public':True,'name':commons,
            'intro':'本机内测频道 · Local beta. 请勿公开个人信息。Keep personal details private.'})
    assert b.call('/meet/') and b.call('/api/meet') is not None
    t=a.call('/api/pond/ticket',{'protocolVersion':1,'channel':channel['id'],'worldRevision':manifest['contentRevision']})
    assert t.get('ticket') and b.call('/native/meet100.mjs')
    print('OK · HTTP, login, database, meeting and Pond ticket · AB '+ab['revision'])
    print(base+'/hub/index.html#commons  ·  校园互助 / Campus exchange')
    print(base+'/meet/  ·  Open in two separate browser profiles.')
    for key in ['host','reader']:print(key,accounts[key]['username'],accounts[key]['password'])
    print('Local test users only. Ctrl+C or python3 launch.py stop to exit.',flush=True)
    while not signal.exists():
        if server.poll() is not None:raise SystemExit('Unexpected server exit. Check .meet-local/server.log.')
        time.sleep(.4)
except KeyboardInterrupt:pass
finally:
    shutdown();log.close();signal.unlink(missing_ok=True)
