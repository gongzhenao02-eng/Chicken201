"""Compare two unpacked DKU distributions in a local-only browser context."""
import argparse, contextlib, functools, http.server, json, os, subprocess, threading
from pathlib import Path
from hashlib import sha256

ROOT=Path(__file__).resolve().parents[3]
TEST=ROOT/'tests/native/v87'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

@contextlib.contextmanager
def server(directory):
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(directory))) as svc:
        thread=threading.Thread(target=svc.serve_forever,daemon=True)
        thread.start()
        try:
            yield 'http://127.0.0.1:%d/native/' % svc.server_port
        finally:
            svc.shutdown()
            thread.join()

def run(script,*args,**env):
    subprocess.run(['node',TEST/script,*args],cwd=ROOT,env=dict(os.environ,**env),check=True)

def check(root,files):
    for name,digest in files.items():
        file=root/'native'/name
        if sha256(file.read_bytes()).hexdigest()!=digest:
            raise RuntimeError(f'Package mismatch: {name}')

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    for dest in ('baseline','web','portable','output'):
        ap.add_argument('--'+dest,required=True,type=lambda x:Path(x).resolve())
    ap.add_argument('--minutes',type=float,default=30)
    a=ap.parse_args()
    if a.minutes<0:
        ap.error('Negative duration')
    if a.output.exists() and any(a.output.iterdir()):
        ap.error('Choose an empty output directory')
    if os.environ.get('SHOTS') or os.environ.get('VIEWS'):
        ap.error('SHOTS/VIEWS are for individual diagnostics. Run all views in this suite.')
    check(a.baseline,json.loads((TEST/'v117-static.json').read_bytes()))
    check(a.web,json.loads((ROOT/'build/native/static.json').read_bytes())['files'])
    a.output.mkdir(parents=True,exist_ok=True)
    run('compass117.cjs',a.web/'native')
    run('story-camera117.cjs',a.portable)
    with server(a.baseline) as url:
        run('cameras117.cjs',a.output/'original',TABLET_URL=url,SOAK_MINUTES='0')
    with server(a.web) as url:
        run('diagnostics117.cjs',TABLET_URL=url)
        run('cameras117.cjs',a.output/'candidate',a.output/'original',TABLET_URL=url,SOAK_MINUTES=str(a.minutes))
    paired=json.loads((a.output/'candidate/results.json').read_bytes())['results']
    assert len(paired)==108 and sum(row['mirrors'] for row in paired)>0
    assert sum(row['triangles'] for row in paired)<=sum(row['original'] for row in paired)
    print('PASS V117 comparison, diagnostics, compass and offline story tests')

if __name__=='__main__':
    main()
