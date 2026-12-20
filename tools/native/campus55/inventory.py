"""Rebuild and locate each named feature. Never count instances or LOD proxies.
The editorial merges below retain secondary coordinates, including references
on a different elevation, to make cross-checks possible after a revision."""
from . import all_zones,court,make
from pathlib import Path
import csv
import numpy as np
from bloom import Sculpture

# Stable name prefixes, independent of order in the mesh stream.
MERGES={
    '斜墙石缝':'池角通长','对角线湿边':'斜向错行','大格餐箱':'白色独立',
    '桥影下的连续':'连续浅水','设置两侧斜接':'池角通长',
    '固定窄窗':'单侧固定玻璃','门头亮窗':'门头封闭','入口防水铺垫':'门外吸水格毯',
    '顶面排水槽':'雨水顺落水','旗面正反':'深蓝双面','立柱边短绳':'弧带中央',
    '斜背侧板':'低矮斜背从','灯头压出三道':'临水角沿灰石','屋顶下塞入':'单坡屋面',
    '猫钻洞':'下方预留拱顶','定位球白点':'弧顶禁区线','落水支管':'外露落水管',
    '花池观赏草':'疏植穗状','低框内侧金属坡口':'玻璃窗下低框','大叶常绿灌丛外缘':'靠玻璃的大叶灌木'}
def group(rows):
    def pick(prefix):
        hit=[i for i,r in enumerate(rows) if r['feature'].startswith(prefix)]
        assert len(hit)==1,(prefix,hit)
        return hit[0]
    group={i:[r]for i,r in enumerate(rows)}
    for secondary,main in MERGES.items():
        group[pick(main)].extend(group.pop(pick(secondary)))
    return list(group.values())

def generate(inspect=None):
    items={};rows=[]
    def put(key,s,x,z,slot):
        v,c,f=s.shade()
        assert key not in items
        assert 0<len(v)<65536 and np.isfinite(v).all() and np.isfinite(c).all()
        assert 0<=f.min()<=f.max()<len(v) and len(f)
        centre=np.array([x,0,z])
        items[key]=(v-centre,c,f,centre,0.,1.,slot)
        if inspect:inspect(key,v,x,z,slot)
    court.pool(Sculpture,put,rows)
    make(Sculpture,put,all_zones(),rows)
    entries=group(rows)
    # Canonical shape hashes discard world position, cardinal orientation,
    # scale, mesh tessellation repeats, and colour. Review intent separately.
    known={}
    for i,entry in enumerate(entries):
        for r in entry:
            assert known.setdefault(r['shape'],i)==i,r['feature']
    return items,entries

def write(path,entries):
    with Path(path).open('w',encoding='utf-8-sig',newline='') as out:
        writer=csv.writer(out)
        writer.writerow(['编号','区域','设计与校正','依据或设计范围','模型节点','中心 XYZ（米）','包围盒 XYZ（米）','形状核对码'])
        for i,entry in enumerate(entries,1):
            def field(k):
                return ' ／ '.join(dict.fromkeys(str(x[k]) for x in entry))
            writer.writerow([f'D{i:03}',*[field(k)for k in ('zone','feature','source','mesh','center','size','shape')]])
