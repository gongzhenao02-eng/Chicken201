"""Compare local built releases with fixed Chromium network and CPU settings."""
from pathlib import Path
from contextlib import ExitStack, contextmanager
from urllib.request import build_opener,ProxyHandler
import sys,tempfile,socket,subprocess,time
http=build_opener(ProxyHandler({}))
@contextmanager
def serve(jar):
    with tempfile.TemporaryDirectory() as tmp:
        with socket.socket() as sock:
            sock.bind(('127.0.0.1',0))
            port=sock.getsockname()[1]
        base='http://127.0.0.1:'+str(port)
        p=subprocess.Popen(['java','-jar',str(jar.resolve(strict=True)),'--server.address=127.0.0.1','--server.port='+str(port),
            '--spring.datasource.url=jdbc:h2:mem:timing;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1'],cwd=tmp,stdout=subprocess.DEVNULL)
        try:
            for _ in range(160):
                if p.poll() is not None:raise RuntimeError('Startup failed')
                try:
                    with http.open(base+'/api/me',timeout=2):break
                except OSError:time.sleep(.35)
            else:raise TimeoutError('Startup')
            yield base
        finally:
            p.terminate()
            try:p.wait(10)
            except subprocess.TimeoutExpired:p.kill();p.wait()
if __name__=='__main__':
    old,new=map(Path,sys.argv[1:3])
    with ExitStack() as stack:
        a,b=[stack.enter_context(serve(jar)) for jar in (old,new)]
        subprocess.run(['node',str(Path(__file__).with_suffix('.cjs')),a,b],check=True,timeout=260)
