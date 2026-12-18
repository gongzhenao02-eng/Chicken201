"""Export the V54 additions in metres. One editable mesh per catalogue item."""
import argparse
import csv
import json
from pathlib import Path
import numpy as np
import export52
import return54
from bloom import Sculpture
from . import read, specs, studio
from .audit import inventory

def output(directory):
    directory.mkdir(parents=True,exist_ok=True)
    rows=inventory()
    topics={}
    sites=specs()
    parts={}
    def add(name,p,c,f,base,grade=40):
        parts[name]=(p-base,c,f,np.asarray(base),0.,1.,grade)
    def wall(name,s,x,z,grade):
        add(name,*s.shade(),[x,0,z],grade)
    return54.build(Sculpture,wall)
    export52.export(directory/'AB.glb',parts,{},revision=54)
    for g in read():
        key=g['key']
        notes=[]
        x,z,nx,nz=sites[key]
        topics[key]=dict(topic=g['topic'],site=sites[key],style=g['style'])
        p,c,f=studio(g,sites[key],False,notes).shade()
        used=np.zeros(len(p),bool)
        local={}
        def store(name,*args):
            add(name,*args)
            local[name]=parts[name]
        for r in notes:
            i=r['start']
            j=i+r['count']
            used[i:j]=True
            tri=f[(f[:,0]>=i)&(f[:,0]<j)]-i
            assert len(tri)==r['triangles'] and tri.min()>=0 and tri.max()<j-i
            store(r['ref']+' '+r['name'],p[i:j],c[i:j],tri,(p[i:j].min(0)+p[i:j].max(0))*.5)
        tri=f[~used[f[:,0]]]
        assert not used[tri].any()
        # Put the foundation first so per-site exports are centred on its origin.
        base=key+' Base'
        remap=(~used).cumsum()-1
        add(base,p[~used],c[~used],remap[tri],[x,0,z])
        export52.export(directory/'sites'/(key+'.glb'),{base:parts[base],**local},{},recenter=True,revision=54)
    export52.export(directory/'DKU-V54.glb',parts,{},revision=54)
    (directory/'index.json').write_text(json.dumps(dict(sites=topics,objects=rows),ensure_ascii=False))
    with (directory/'DKU-V54-Checklist.csv').open('w',newline='',encoding='utf-8-sig')as stream:
        w=csv.writer(stream)
        w.writerow(['点位','主题','物件号','名称','审核','计数号','归并至','东向中心X米','高度Y米','南向中心Z米','顶点数','三角形数','造型指纹','用途'])
        for r in rows:
            mid=np.round((np.array(r['lo'])+r['hi'])*.5,3)
            w.writerow([r['key'],r['topic'],r['ref'],r['name'],r['reason'],r['no']or '',r['first'],*mid,
                        r['count'],r['triangles'],r['shape'],'艺术化校园展陈'])
    print('Exported',len(parts),'objects including supports and 2 AB components')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination',type=Path)
    output(parser.parse_args().destination)
