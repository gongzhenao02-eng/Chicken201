"""Merge the Web-only west wing with the shared nineteen works at build time."""
from pathlib import Path
import json,shutil

def extend_gallery(dest):
    source=Path('dku-online/src/native87/west108')
    core=json.loads(Path('shared/gallery94/catalog.json').read_bytes())
    wing=json.loads((source/'catalog.json').read_bytes())
    if len(core)!=19 or core[-1]['id']!='END' or len(wing)!=16:
        raise ValueError('Check gallery layout')
    for n,row in enumerate(wing):
        if row['id']!=f'W{n+1:02d}' or row['side']!='W' or row['file']!=f'{n+20}.webp' or row['small']!=f'{n+20}-s.webp':
            raise ValueError('Check west gallery order')
        for key in ('file','small'):
            path=dest/row[key]
            path.unlink(missing_ok=True)
            shutil.copyfile(source/row[key],path)
    destfile=dest/'catalog.json'
    destfile.unlink(missing_ok=True)
    destfile.write_text(json.dumps(core[:-1]+wing+core[-1:],ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
