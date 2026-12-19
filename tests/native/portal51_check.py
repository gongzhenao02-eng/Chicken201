"""Check the actual client meshes as well as the panel schedule."""
from pathlib import Path
import json, math, struct, sys
import numpy as np

sys.path.insert(0,'tools/native')
from fronts51 import BANKS, CANTILEVERS, LOGGIAS, FRONTS, glass
from west_axes import LANDINGS
from site50 import SIDE
from court47 import NORTH, SOUTH, ISLAND, wall

root=Path('build/native')
data=json.loads((root/'public/campus.json').read_bytes())
registry={v['no']:v for v in data['doors'] if v['active']}
profiles=data['fronts51']['profiles']
assert data['fronts51']['shared']==[30,64,65]
assert len(registry)==66 and len(data['exteriorPortals46'])==20
assert set(profiles)==set(BANKS)
# Positions are in left-to-right order viewed from outside.
for key,sequence in {
    'academic':'FRLFRLF','pool':'FRL','west':'FFSSRL','lake':'FFSSFFRL',
    'eastAB':'RLFRL','island':'RL','southAB':'RLRL','gym':'FRLF',
    'court':'FRLRLF','ibS':'FRFSSSSFLF','ibN':'FRFSSSSFLF',
    'passage':'RL','red':'RL','corner':'FRLF','dorm':'RL',
    'staff':'RL','foyer':'RLRL','pair':'RL','twoPairs':'RLRL'
}.items():
    profile=profiles[key]
    assert sequence==profile['panels'] and len(sequence)==sum(profile[k] for k in ('manual','fixed','track'))
    pieces=[]
    def record(*args):pieces.append(args)
    dots=[]
    record.line=lambda color,start,end,radius,n:dots.append((start,end,radius))
    glass(record,key,len(sequence),.09,2.55,3.31,.4)
    if key=='ibS':
        assert len(dots)==4 and len({a[0] for a,_,_ in dots})==4
        assert all(a[1]==b[1] and r==.045 for a,b,r in dots)
        assert sum(p[-1]=='919b99' for p in pieces)==10
        assert all(abs(p[4]-(3.31-.09-.007))<1e-6 for p in pieces if p[-1]=='526c7c')
    else:assert not dots
    assert all(min(p[3:6])>0 for p in pieces)
    # Identify the projecting handle section independently of the metal finish.
    pulls=[p[0] for p in pieces if p[3]==.046 and p[5]==.057 and p[4]>.8]
    assert len(pulls)==len(set(pulls))==profile['manual']
    for role,x,w in BANKS[key].spans(len(sequence)):
        assert sum(x<u<x+w for u in pulls)==int(role in 'LR')

def glb(path):
    raw=path.read_bytes()
    n,=struct.unpack_from('<I',raw,12)
    g=json.loads(raw[20:20+n])
    def vertices(name):
        obj,=[q for q in g['nodes'] if q.get('name')==name]
        prim,=g['meshes'][obj['mesh']]['primitives']
        a=g['accessors'][prim['attributes']['POSITION']]
        view=g['bufferViews'][a['bufferView']]
        assert 0<a['count']<65536 and a['componentType']==5126 and a['type']=='VEC3'
        p=np.ndarray((a['count'],3),'<f4',raw,28+n+view.get('byteOffset',0)+a.get('byteOffset',0),
                     (view.get('byteStride',12),4))
        assert np.isfinite(p).all()
        return p*obj.get('scale',[1]*3)+obj.get('translation',[0]*3)
    return vertices

verts=glb(root/'public/iris.bin')
layout=data['iris']['campus']

def mesh(name):
    t,=layout[name]
    assert t[3:]==[1,0]
    return verts(name)+t[:3]

def check_pulls(name,origin,normal,key,w,base,h,depth,offset=0.):
    nx,nz=np.array(normal)/math.hypot(*normal)
    p=mesh(name)-[origin[0],0,origin[1]]
    local=np.column_stack((p[:,0]*nz-p[:,2]*nx,p[:,1],p[:,0]*nx+p[:,2]*nz))
    bottom=.315 if key in ('pool','lake','west','passage','ibS','ibN') else .634
    if key in ('ibS','island','eastAB'):bottom=.184
    # Explicitly check a corner of each visible handle. A frame alone or
    # handles accidentally left at the V50 positions will fail this check.
    for role,x,size in BANKS[key].spans(w,offset):
        if role not in 'RL':continue
        u=x+size-.139 if role=='R' else x+.139
        corner=[u+.023,base+bottom,depth+.224+.057/2]
        error=np.abs(local-corner).max(axis=1).min()
        assert error<.001,(name,key,u,error)
        if key in ('ibS','island','eastAB'):
            top=[u+.023,h-.172,depth+.224+.057/2]
            assert np.abs(local-top).max(axis=1).min()<.001
    if key in ('ibS','ibN'):
        for role,x,size in BANKS[key].spans(w,offset):
            if role not in 'SLR':continue
            d=depth+(.039 if role=='S' else 0)
            corner=[x+.0105,h-.054+.087/2,d+.071+.079/2]
            assert np.abs(local-corner).max(axis=1).min()<.001,(role,x)

for key,i,normal in (('west',1,(-1,1/6)),('lake',4,(1,-.222)),('academic',5,(-1,0)),('pool',0,(-1,0))):
    width,base,h,_,d,u=FRONTS[key]
    check_pulls('fw50Hardware',LANDINGS[i] if i else (LANDINGS[5][0],SIDE),normal,key,width,base,h,d,u)
for i,key in ((9,'ibS'),(10,'ibN')):
    check_pulls('fw51'+key,(-149.547,registry[i]['localAnchor'][2]),registry[i]['normal'],key,
                1.1515*9,.731 if i==9 else .615,3.688 if i==9 else 3.572,.431)
check_pulls('fw50Innovation',(-128,116.16),(0,-1),'passage',3.078,.093,2.948,.244)
p=mesh('fw50Innovation')
for x in (-96,-72):
    # Continuous window stool, with no ground-level door rails or mat.
    assert not np.any((abs(p[:,0]-x)<1.58)&(p[:,1]<.24)&(p[:,2]<115.777))
check_pulls('fw47Lobby',(-72.034,NORTH),(1,0),'eastAB',5.026,.64,3.871,.047)
check_pulls('fw47Lobby',(wall(ISLAND)+.497,ISLAND),(1,0),'island',2.46,.64,3.318,.047)
check_pulls('fw47South',(SOUTH,71.678),(0,1),'southAB',4.26,.64,3.296,.047)
check_pulls('fw51Cobalt',(26.096,-185.114),(1,-.043),'staff',1.965,.285,2.708,.509)
check_pulls('fw51Foyer',(26.622,-172.896),(1,-.043),'foyer',4.18,.721,3.381,.714)
check_pulls('fw51Sport',(239.84,-46.313),(0,-1),'court',6.088,.322,2.987,.512)
assert len(mesh('fw51Rear'))>300
rear=mesh("fw51Rear")
assert len(rear[(rear[:,0]>378.26)&(rear[:,1]<.20)&(rear[:,1]>.09)])>=12
assert len(layout['fwScreenAccess'])==1 and len(layout['fwScreen'])==5
outer=glb(root/'app/campus.bin')
for group,(x,z,angle,w) in CANTILEVERS.items():
    suffix='ABCDEFGH'.index(group[-1])
    for node in ('Inclined courtyard bay supports'+(f'.{suffix:03d}' if suffix else ''),
                 'FD2 | '+group+' | Support foot connection collars'):
        p=outer(node)-[x,0,z]
        u=p[:,0]*math.cos(angle)-p[:,2]*math.sin(angle)
        assert abs(u).min()>1.32 and u.min()<-2 and u.max()>2,(node,abs(u).min())
    key,=[k for k,v in layout.items() if k.startswith('fw50Loggia')
          and math.hypot(x-v[0][0],z-v[0][2])<.03]
    origin=layout[key][0]
    # Assembly points are rounded to two decimals in the plan. The
    # exported red panels carry the full orientation used for joinery.
    angle,=[row[-1] for k,rows in layout.items() if k.startswith('fwRed') and k.endswith('b1t0')
            for row in rows if math.hypot(row[0]-x,row[2]-z)<.03]
    if group not in LOGGIAS:continue
    check_pulls(key,(origin[0],origin[2]),(math.sin(angle),math.cos(angle)),'dorm',
                2.184,.097,2.826,-2.946,-.36 if w>8 else .18 if w>7.5 else .095)
print('PASS V51 facade panels, fixed lights, pull coordinates, ground sills, coalesced entries and supports')
