"""Export the public campus guide as one portable, offline-searchable document."""
import json
from pathlib import Path
from urllib.parse import urlsplit

def export_guide(pack,output):
    campus=json.loads(Path(pack).read_bytes())
    hub=campus['hub91']
    rows={}
    for section in hub['groups']:
        for key in section['items']:
            t=campus['targets'][key]
            g=t['guide']
            url=urlsplit(g['url'])
            if url.scheme!='https' or not url.hostname or url.username or url.password:
                raise ValueError(key)
            rows[key]=[g['title'],g['purpose'],g['url'],t['keywords'],section['id'],g['status']]
    payload=json.dumps(dict(**hub,rows=rows),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    template=Path(__file__).with_name('release87').joinpath('services91.html').read_text(encoding='utf8')
    Path(output).write_text(template.replace('/*GUIDE*/',payload),encoding='utf8')

if __name__=='__main__':
    export_guide('dku-online/native/pack/campus.json','build/native/release/DKU-Resources-91.html')
