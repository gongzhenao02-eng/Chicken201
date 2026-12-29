"""Small indexed mesh builder shared by the Blender source and the browser pack.
Coordinates are right-handed, Y up, in the same metres as the campus GLB.
"""
from math import sin, cos, sqrt, pi, tau, atan2
import json, struct, gzip, hashlib, pathlib, random
from collections import defaultdict, Counter
from itertools import chain

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[2]
ASSETS = ROOT / "dku-online" / "native" / "pack"

# Surface families for the single small WebGL program.
STEEL, SATIN, JOINT, STONE, EDGE, FIXTURE, LENS, GLOW = range(8)
CERAMIC, GASKET, SPINDLE, GRASS, PAVER, RAMP, AGGREGATE, GRILLE, INSET, BRONZE = range(8,18)
LABEL = 18
ASHLAR, TYPE, EMBLEM, REVEAL, CORNICE, STAFF, BANNER, SLATE, CASCADE, PLAZA = range(19,29)
# 29 / 30 are taken from the existing stainless relief in the main campus GLB.
GLASS,ALLOY,TRAVERTINE,BITUMEN,MARK,NOTICE=range(31,37)
NAMES = ["Mirror steel","Brushed stainless","Shadow reveal","Pearl granite","Coping",
         "Lamp housing","Step uplight","Baffle light","Ivory shell","Overlapping seal",
         "Pivot plate","Meadow","Field brick","Tread","Exposed aggregate","Bronze grate",
         "Dark inlay","Gunmetal ring","Riser engraving","Quartzite","Raised bronze","Enamel",
         "Recessed pointing","Capstone","Satin flagstaff","Campus flag","Pool coping","Spillway","Plaza",
         "Polished map","Cut edge","Dark glazing","Aluminium","Pale ashlar","Carriageway","Traffic paint","Pole banner"]
BATCHES = []
UP = (0,1,0)
DOWN = (0,-1,0)
def vadd(a,b): return (a[0]+b[0],a[1]+b[1],a[2]+b[2])
def sub(a,b): return (a[0]-b[0],a[1]-b[1],a[2]-b[2])
def scale(a,k): return (a[0]*k,a[1]*k,a[2]*k)
def dot(a,b): return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
def cross(a,b):
    return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def mag(a): return sqrt(dot(a,a))
def unit(a):
    d=mag(a)
    if d<1.e-12: raise ValueError("zero normal")
    return scale(a,1/d)
def lerp(a,b,t): return a+(b-a)*t
def mix(a,b,t): return vadd(a,scale(sub(b,a),t))
def clamp(v,l=0,h=1): return max(l,min(v,h))
def smooth(v):
    t=clamp(v)
    return t*t*(3-2*t)
def tint(rgb,m): return tuple(max(0,min(255,round(v*m))) for v in rgb)
def polar(rad,angle,y):return (rad*cos(angle),y,rad*sin(angle))
def face_normal(p):
    n=cross(sub(p[1],p[0]),sub(p[2],p[0]))
    if len(p)==4:n=vadd(n,cross(sub(p[2],p[0]),sub(p[3],p[0])))
    return unit(n)
def pack_color(rgb):
    return tuple(round(255*(i/255)**2.2) for i in rgb)+(255,)

class Batch:
    def __init__(self,name,site,lod,origin):
        self.name=name
        self.site=site
        self.lod=lod
        self.origin=origin
        self.parts=defaultdict(list)
        self.section=name
        BATCHES.append(self)

    def part(self,name):
        self.section=name
        return self

    def face(self,p,kind,rgb,front=None,normals=None,ao=1.0):
        p=tuple(p)
        assert len(p) in (3,4)
        n=face_normal(p)
        shade=tuple(ao) if isinstance(ao,(tuple,list)) else (ao,)*len(p)
        if front is not None and dot(n,front)<0:
            p=p[::-1]
            n=scale(n,-1)
            shade=shade[::-1]
            if normals is not None: normals=normals[::-1]
        if normals is None:normals=(n,)*len(p)
        assert len(shade)==len(normals)==len(p)
        assert all(dot(normal,n)>-.08 for normal in normals), (self.section,p,kind,n,normals)
        self.parts[self.section].append((p,normals,kind,rgb,shade))

    def span(self,a,b,kind,rgb,front=None,ao=1.,closed=False):
        assert len(a)==len(b)
        for i in range(len(a) if closed else len(a)-1):
            j=(i+1)%len(a)
            self.face([a[i],a[j],b[j],b[i]],kind,rgb,front,ao=ao)

    def box(self,x,y,z,w,h,d,kind,rgb,omit=(),bevel=0):
        a=x-w/2; b=x+w/2; u=z-d/2; v=z+d/2; low=y-h/2; top=y+h/2
        rect=[(a,u),(b,u),(b,v),(a,v)]
        outer=[(X,low,Z) for X,Z in rect]
        mid=[(X,top-bevel,Z) for X,Z in rect]
        crown=[(a+bevel,top,u+bevel),(b-bevel,top,u+bevel),(b-bevel,top,v-bevel),(a+bevel,top,v-bevel)]
        assert bevel<min(h,w/2,d/2)
        if 'bottom' not in omit:self.face(outer,kind,rgb,DOWN)
        if 'top' not in omit:self.face(crown,kind,rgb,UP)
        for i,side in enumerate(['north','east','south','west']):
            j=(i+1)%4
            if side not in omit:self.face([outer[i],mid[i],mid[j],outer[j]],kind,rgb,ao=(.84,1,1,.84))
            if bevel:self.face([mid[i],crown[i],crown[j],mid[j]],kind,tint(rgb,1.04))

    def lathe(self,c,axis,profile,n=24,angle=0):
        """Profile sweeps a radius and axial offset. Each band owns an outward-facing material."""
        y=unit(axis)
        x=unit(cross(y,UP if abs(y[1])<.98 else (0,0,1)))
        z=cross(x,y)
        rays=[vadd(scale(x,cos(angle+tau*i/n)),scale(z,sin(angle+tau*i/n))) for i in range(n)]
        last=None
        for r,h,k,rgb in profile:
            ring=[vadd(vadd(c,scale(ray,r)),scale(y,h)) for ray in rays]
            if last is not None and k is not None:
                dr=r-pr; dh=h-ph
                normal=[unit(vadd(scale(ray,dh),scale(y,-dr))) for ray in rays]
                for i in range(n):
                    j=(i+1)%n
                    front=vadd(normal[i],normal[j])
                    if r==0:
                        self.face((last[i],last[j],ring[i]),k,rgb,front)
                    elif pr==0:
                        self.face((last[i],ring[j],ring[i]),k,rgb,front)
                    else:
                        self.face((last[i],last[j],ring[j],ring[i]),k,rgb,front,
                                  (normal[i],normal[j],normal[j],normal[i]))
            last=ring;pr=r;ph=h

def write_glb(meta):
    """Only four attributes. No skin, images, extensions or anonymous extra scenes."""
    blobs=bytearray()
    g={'asset':{'version':'2.0','generator':'DKU landmark study'},'scene':0,'scenes':[{'nodes':[],'extras':meta}],
       'nodes':[],'meshes':[],'buffers':[],'bufferViews':[],'accessors':[],
       'materials':[{'name':'Site finish','pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.73},'doubleSided':True}]}
    def accessor(seq,fmt,ctype,typ,bounds=False):
        while len(blobs)%4:blobs.append(0)
        offset=len(blobs)
        out=struct.Struct('<'+fmt).pack
        for a in seq: blobs.extend(out(*a))
        vi=len(g['bufferViews'])
        g['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(blobs)-offset,
                                 'target':34963 if typ=='SCALAR' else 34962})
        info={'bufferView':vi,'count':len(seq),'componentType':ctype,'type':typ}
        if bounds:
            info['min']=[float(min(c)) for c in zip(*seq)];info['max']=[float(max(c)) for c in zip(*seq)]
        if ctype==5121:info['normalized']=True
        g['accessors'].append(info)
        return len(g['accessors'])-1
    report={}
    for o in BATCHES:
        vertex={}; indices=[]
        for face,normals,kind,rgb,shade in chain.from_iterable(o.parts.values()):
            color=pack_color(rgb)
            ids=[]
            for corner,(p,n,a) in enumerate(zip(face,normals,shade)):
                if kind in {BANNER,NOTICE}:uv=(kind+.5*a[0],a[1])
                elif kind==LABEL:uv=(kind+.5*a,int(corner<2))
                else:uv=(kind,round(a,3))
                v=(tuple(round(x,6) for x in p),tuple(round(x,5) for x in n),color,uv)
                ids.append(vertex.setdefault(v,len(vertex)))
            tris=((0,1,2),(0,2,3)) if len(face)==4 else ((0,1,2),)
            for ia,ib,ic in tris:
                assert mag(cross(sub(face[ib],face[ia]),sub(face[ic],face[ia])))>1e-10,(o.name,face)
                indices.extend([(ids[ia],),(ids[ib],),(ids[ic],)])
        pos,normal,col,role=zip(*vertex)
        assert len(pos)<65535
        attrs={'POSITION':accessor(pos,'3f',5126,'VEC3',True),
               'NORMAL':accessor(normal,'3f',5126,'VEC3'),
               'COLOR_0':accessor(col,'4B',5121,'VEC4'),
               'TEXCOORD_0':accessor(role,'2f',5126,'VEC2')}
        primitive={'attributes':attrs,'indices':accessor(indices,'H',5123,'SCALAR'),'material':0}
        g['meshes'].append({'name':o.name,'primitives':[primitive]})
        i=len(g['nodes'])
        g['nodes'].append({'name':o.name,'mesh':i,'translation':list(o.origin),'extras':{'site':o.site,'level':o.lod}})
        g['scenes'][0]['nodes'].append(i)
        report[o.name]={'triangles':len(indices)//3,'vertices':len(vertex),'sections':len(o.parts)}
    while len(blobs)%4:blobs.append(0)
    g['buffers'].append({'byteLength':len(blobs)})
    header=json.dumps(g,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    raw=struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(blobs),len(header),b'JSON')+header+struct.pack('<I4s',len(blobs),b'BIN\0')+blobs
    payload=gzip.compress(raw,compresslevel=9,mtime=0)
    (ASSETS/'landmarks.bin').write_bytes(payload)
    # The height bytes are runtime data, not a useful part of a human-readable report.
    overview=json.loads(json.dumps(meta))
    if 'entry' in overview:overview['entry']['relief'].pop('values',None)
    stats=dict(meshes=report,bytes=len(payload),unpacked=len(raw),sha256=hashlib.sha256(payload).hexdigest(),survey=overview)
    (ROOT/'build'/'native'/'landmarks.json').write_text(json.dumps(stats,indent=2)+'\n',encoding='utf8')
    print(json.dumps(report),len(payload),'bytes')
    return stats
