"""Measured exterior additions, loaded once into both clients' mesh palettes."""
from pathlib import Path
from math import cos, sin, pi
import gzip, hashlib, json, struct
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'shared/campus/field44'
HEADER = struct.Struct('<3fHHII')
# Colours are interpreted from the field photographs in sRGB. Positions and
# topology come from the audited exterior, not from the photographs.
TONES = {
    'sport': '367cae 414e5a b25640 fdf9e9 245695 f1bd42 a0c6cd fff9e9 fffff3 e05229 f8f5e9 fcc546 - - - - 205764 396266 335d5d 596876 384854 ffeabb',
    'nets': '- - e1dfce',
    'entry': '555858 8b908e b5aa9b c5c8c2 a9adaa d2cfc5 43463e',
    'north': '9ca4a3 d5cbb8 b4afa0 786957',
    'south': 'b6b5ac 999d96 ccc6b4 796753',
    'basin': '343f41 908e84 254849 497c7d 555758 c3bfb5 535856 b8b8b1 59625d c4beb4 444849 767d78 838782 474f52 cfb98a 343f46',
    'jet': '5d6060 b5afa4', 'arrival': '666962 c8c6b9',
    'shrubs': '584733 867463 b7b4a4 355332 689047', 'shore': '62914c'
}
# Only detail meshes need separate distance models. Never remove the
# silhouettes of the baskets, the stone kerbs or the pool at a distance.
KEEP = {'sport':{0,1,2,3,4,5,6,7,8,9,11,16,19,20}, 'shrubs':{0,1,2,3}}
OFFSET = {'north':.028, 'south':.018, 'arrival':.021, 'jet':.033, 'shrubs':.033}

def court(x,z):
    dx,dz=x+276.045,z-128.975
    return (.9794*dx-.2018*dz)/.9996,(.174*dx+.9845*dz)/.9996

def court_grid(mask,x,z):
    # Small window on the world bitmask. Use the same oblique basis as the
    # deck and the gate cutouts, including the player body's clearance.
    cols=np.flatnonzero(abs(x.ravel()+276.045)<20)
    rows=np.flatnonzero(abs(z.ravel()-128.975)<24)
    patch=mask[np.ix_(rows,cols)]
    a,b=court(x.ravel()[None,cols],z.ravel()[rows,None])
    u,v=abs(a),abs(b)
    patch[(u<13.78)&(v<18.53)]=1
    patch[(abs(u-13.78)<.74)&(v<19.2)]=0
    patch[(abs(v-18.53)<.76)&(u>.71)&(u<14.32)]=0
    patch[(u<=.71)&(v<19.94)]=1
    patch[(abs(u-7.1)<1.29)&(abs(v-16.53)<1.04)]=0
    patch[(u>12.41)&(u<13.9)&(abs(v-15.03)<1.37)]=0
    mask[np.ix_(rows,cols)]=patch

def heights(grid):
    for a in range(-1180,-1028):
        for b in range(427,606):
            u,v=map(abs,court(a*.25,b*.25))
            if u<14.34 and v<19:
                grid[8192*a+b]=130 if v<14.06 else 124

def read_parts(key,zone):
    packed=(SOURCE/(key+'.bin')).read_bytes()
    assert hashlib.sha256(packed).hexdigest()==zone['sha256'],key
    blob=gzip.decompress(packed)
    i=0
    parts=[]
    while i<len(blob):
        x,y,z,scale,part,n,t=HEADER.unpack_from(blob,i)
        i+=HEADER.size
        points=np.frombuffer(blob,'<i2',n*3,i).reshape(-1,3)/scale+(x,y,z)
        i+=n*6
        faces=np.frombuffer(blob,'<u2',t*3,i).reshape(-1,3).astype(np.int32)
        i+=t*6
        assert faces.max()<n and scale in (500,1000)
        parts.append((part,points,faces))
    assert i==len(blob) and len(parts)==len(zone['parts'])
    assert sum(len(p[2]) for p in parts)==zone['triangles']
    return parts

def open_gates(points,faces,part):
    # The drawing shows the sliding leaves shut. Hold them clear at both
    # ends and move the boundary wires to the jambs; don't leave a walkable
    # invisible wall. Preserve the overhead beam.
    x,y,z=points.T
    u,v=court(x,z)
    jamb=(abs(v)>18.25)&(abs(u)<1.31)&(y<3.05)
    shift=np.where(jamb,np.where(u>0,1.31,-1.31)-u,0)
    x+=shift*.9845
    z-=shift*.174
    outer=(abs(v[faces]).min(1)>18.25)&(y[faces].min(1)<3.05)
    mid=(u[faces].min(1)<1.28)&(u[faces].max(1)>-1.28)
    drop=outer & mid & (np.max(abs(u[faces]),axis=1)<1.42)
    return faces[~drop]

def sculpture(S,key,parts,origin,low):
    from mesh import pigment
    s=S()
    for part,p0,faces in parts:
        if low and part not in KEEP[key]:continue
        # D07. Retain the pool, coping and slot drain. Parts 4–9 are
        # three raised tile skins and 12–15 are the old line of posts.
        if key=='basin' and (4<=part<=9 or part>=12):continue
        pos=p0.copy()
        if key=='nets':
            # Keep the four side goals anchored to the original posts.
            # The corners and roof stay fixed while the bag sags behind them.
            x,y,z=pos.T
            for side,cx,cz in [(1,349.002,-167.141),(1,349.254,-112.803),
                               (-1,282.472,-112.411),(-1,282.724,-167.018)]:
                subset=(abs(x-cx)<1.71)&(abs(z-cz)<2.85)
                f=np.clip(side*(x-cx)/.713,0,1)
                r=np.clip(y/1.914,0,1)
                k=np.maximum(0,1-((z-cz)/2.804)**2)
                x[subset]+=side*(f*k*(.341*np.sin(r*np.pi)+.05*np.sin(5*r*np.pi)))[subset]
                y[subset]-=(k*f*r*.126)[subset]
        if key=='sport' and 16<=part<=18:
            faces=open_gates(pos,faces,part)
        if key=='sport' and part>=19:
            # In the original layered files the floodlights penetrated
            # the shallow pitched roof. Seat them below its low tie beam.
            pos[:,1]=np.where(pos[:,1]>4.,pos[:,1]-1.51,pos[:,1])
        if not len(faces):continue
        x,y,z=pos.T
        # Broad spatial changes continue across neighbouring pieces. Do
        # not randomize individual vertices of the white paint or railings.
        light=np.ones_like(y)
        if key=='shore' or (key=='shrubs' and part>=3):
            light=.73+.15*np.sin(x*2+z)+.17*np.cos(z*1.7-x*2.9)+.93*y
        elif key in ('north','south','entry','arrival','jet','basin'):
            light=.98+.023*np.sin(x*.47+z)+.032*np.cos(z*1.7-x*.33)+.022*np.sin(x*1.7+z*1.51)
        elif key=='sport' and part<=2:
            light=.91+.062*np.sin(z*.24+x*.06)+.055*np.cos(x*.41-z*.082)
        color=light[:,None]*pigment(TONES[key].split()[part])
        pos-=origin
        s.facet(pos,color,faces)
    if key=='sport':roof_frame(s,low)
    return s

def install(S,objects,add,layout,data,g):
    source=json.loads((SOURCE/'survey.json').read_text())
    assert source['sourceHash']==json.loads((SOURCE.parent/'shore.json').read_text())['sourceHash']
    report={'sourceHash':source['sourceHash'],'zones':{}}
    for key,info in source['zones'].items():
        parts=read_parts(key,info)
        points=np.vstack([p for _,p,_ in parts])
        origin=np.round((points.max(0)+points.min(0))*.5,3)
        origin[1]=0.
        name=('fwFine44' if key in ('nets','shore') else 'fw44')+key.capitalize()
        for low in ([False,True] if key in KEEP else [False]):
            variant=('far' if low else '')+name
            objects[variant]=sculpture(S,key,parts,origin,low)
            data['relief36'][variant]={'shore':35,'shrubs':36,'nets':24,'sport':43}.get(key,42)
        add(name,float(origin[0]),float(origin[2]),y=OFFSET.get(key,0.))
        report['zones'][key]=[name,len(parts),len(objects[name].panels)]
    flat=layout['campus']
    for kind in ('lantern','bench'):
        def inside(row):
            u,v=court(row[0],row[2])
            return abs(u)<14.38 and abs(v)<19.14
        flat[kind][:]=[a for a in flat[kind] if not inside(a)]
    report['restoredTrees']=single_trees(g,flat,add,data)
    report['duplicateSupportsRemoved']=supports(S,flat,objects)
    tennis(S,objects,add,data)
    data['field44']=report
    print('Exterior survey',report)

def brace(S,lean,low):
    s=S()
    def section(h,extra):
        t=(h-.21)/1.27
        return (h,.237-.076*t+extra,.227-.047*t+extra,lean*t,-.03*t)
    s.skin('a','dcd6c3',[(-.05,.372,.357,0.,0.),section(.21,.014),
                          section(.78,.012),section(1.105,.012)],6 if low else 10)
    s.skin('a','694934',[section(1.119,.007),section(1.13,.043),
                          section(1.265,.046),section(1.27,.007)],7 if low else 10)
    for i in range(3):
        t=i*2*pi/3+.23
        a,b=sin(t),cos(t)
        x,z=.187*a+lean*.8,.185*b-.025
        s.reed('876241',(.866*a,-.048,.866*b),(x,1.31,z),.046,4 if low else 6)
        if low:continue
        s.reed('ae8356',(.819*a,.007,.819*b),(.782*a,.174,.782*b),.055,6)
    if not low:
        for h in (1.148,1.195,1.235):
            s.skin('a','af9263',[section(h-.012,.107),section(h+.012,.107)],10)
    return s

def supports(S,flat,objects):
    trees={(row[0],row[2]):(i,row) for i in range(7) for row in flat['canopy'+str(i)]}
    used=set()
    duplicates=0
    for key,lean in [('fwLime',.042),('fwFineTree',.099)]:
        keep=[]
        for x,y,z,k,a in flat[key]:
            if (x,z) in used:
                duplicates+=1
                continue
            used.add((x,z))
            _,row=trees[(x,z)]
            # Exact shared origin is also the key for camera occlusion.
            keep.append(list(row))
        flat[key][:]=keep
        objects[key]=brace(S,lean,False)
        objects['far'+key]=brace(S,lean,True)
    return duplicates


def roof_frame(s,low):
    # Follow the measured six pairs of posts. A tie and two pitched rafters
    # bear on each pair. Roof lights stay clear between the longitudinal runs.
    def P(x,y,z):
        return (.9845*x+.2018*z,y,-.174*x+.9794*z)
    def beam(a,b,w,c='96a8ae'):
        s.reed(c,P(*a),P(*b),w,5 if low else 6)
    def eave(x):return 9.395-.1146*abs(x)
    for z in (-18.05,-10.66,-3.46,3.78,11.06,18.05):
        beam((-13.86,7.59,z),(13.86,7.59,z),.11,'80929e')
        for side in (-1,1):
            beam((0,9.39,z),(13.86*side,7.79,z),.121,'b4c6ca')
            if low:continue
            for i in range(5):
                a=2.37*i*side
                b=a+1.185*side
                beam((a,7.58,z),(b,eave(b),z),.048)
                beam((a+2.37*side,7.58,z),(b,eave(b),z),.048)
            beam((10.85*side,7.6,z),(13.86*side,6.43,z),.088,'88979f')
            for u in (4.9,10.5):
                beam((u*side-1.,7.45,z),(u*side+1.,7.45,z),.089,'fff5d3')
    if low:return
    for x in range(-12,13,3):
        beam((x,eave(x)+.025,-18.95),(x,eave(x)+.025,18.95),.059)
    for x in (-14.31,14.31):
        beam((x,7.87,-19.),(x,7.87,19.),.116,'697d89')

def tennis(S,objects,add,data):
    # Keep the asymmetrical gates on the survey outlines. The visual net
    # curves down in the middle and is supported at the actual endpoints.
    for i,cz in enumerate((-204.09,-79.43)):
        cx=257.5+i
        name='fw44Tennis'+str(i)
        for low in (False,True):
            s=S()
            # A single plane subdivided on painted lines, common to both
            # detail levels. No overlapping green rectangle below the blue.
            from survey_parts52 import tile,box
            w,d=((7.62,17.87),(7.602,15.229))[i]
            dx,dz=((-0.023,.002),(.029,.004))[i]
            def divisions(limit,lines):
                return sorted([-limit,limit]+[q+e for q in lines for e in (-.039,.039)])
            xx=divisions(w,[-5.485,-4.115,0,4.115,5.485])
            zz=divisions(d,[-11.885,-6.4,6.4,11.885])
            for x0,x1 in zip(xx,xx[1:]):
                for z0,z1 in zip(zz,zz[1:]):
                    x,z=(x0+x1)*.5,(z0+z1)*.5
                    blue=abs(x)<5.53 and abs(z)<11.93
                    line=((x1-x0<.1 and (abs(x)>.1 or abs(z)<6.4))
                          or (z1-z0<.1 and (abs(z)>11 or abs(x)<4.12)))
                    color=('f2f3ea' if line else '316a98') if blue else '4c8053'
                    tile(s,color,x+dx,.047,z+dz,x1-x0,z1-z0)
            if i==1:
                for j in range(10):
                    z=-13.65+3.03*j
                    box(s,'1f5141',-7.41,1.074,z,.038,1.813,3.012)
                    box(s,'2d5146',-7.41,1.649,z-1.505,.072,3.24,.072)
                    if not low:
                        for n in range(23):
                            box(s,'3e635c',-7.41,2.63,z-1.452+n*.13,.012,1.261,.011)
                        for n in range(9):
                            box(s,'355d51',-7.41,2.113+n*.136,z,.014,.014,3.015)
                box(s,'2a5043',-7.41,3.256,-.025,.068,.063,30.33)
            for kind,pairs in data['furniture']:
                if kind not in ('fence','net'):continue
                a,b=np.array(pairs).T
                x,z=a.mean()-cx,-b.mean()-cz
                if abs(x)>10 or abs(z)>19:continue
                dx,dz=(np.ptp(a)/2,0) if np.ptp(a)>np.ptp(b) else (0,np.ptp(b)/2)
                net=kind=='net'
                if not net and i==1 and abs(x+cx-266.62)<1.12 and dz>dx:continue
                def p(u,h):
                    return (x+dx*u,h,z-dz*u)
                def top(u):
                    return .917+.148*u*u if net else 3.16
                n=2 if net else max(1,round((dx+dz)/1.54))
                for j in range(n+1):
                    u=2*j/n-1.
                    if not (net and j==1):s.reed('25514d',p(u,0),p(u,top(u)+.072),.054,6)
                for h in (1.,.074):
                    for j in range(n):
                        u,v=2*j/n-1.,2*(j+1)/n-1.
                        s.reed('f3f1d8' if net else '345952',p(u,top(u)*h),p(v,top(v)*h),.034 if h==1. else .018,5)
                if low or dx+dz<.25:continue
                count=round((dx+dz)*15)
                for j in range(1,count):
                    u=2*j/count-1.
                    s.reed('30494a',p(u,.075),p(u,top(u)),.0065,3)
                for j in range(1,9 if net else 21):
                    for k in range(2 if net else 1):
                        u,v=(k-1,k) if net else (-1,1)
                        h=j/(9 if net else 21)
                        s.reed('405859',p(u,top(u)*h),p(v,top(v)*h),.007,3)
            variant=('far' if low else '')+name
            objects[variant]=s
            data['relief36'][variant]=24
        add(name,cx,cz)


def single_trees(g,flat,add,data):
    # The old instancing pass traversed only children. Standalone crowns
    # carry their own translations, including two in the raised VC planter.
    known={(x,z) for i in range(7) for x,_,z,*_ in flat['canopy'+str(i)]}
    restored=[]
    for i in g['scenes'][0]['nodes']:
        node=g['nodes'][i]
        if not node.get('name','').startswith('DKU tree '):continue
        x,y,z=map(lambda t:round(t,3),node['translation'])
        assert (x,z) not in known
        raised=221<x<251 and 143.7<z<145.3
        family=4 if 'Upright' in node['name'] else 0
        size=max(.59,min(1.48,(y-(.65 if raised else 0.))/2.77))
        add('canopy'+str(family),x,z,size,i*2.39996%6.283185,.657 if raised else 0.)
        restored.append([x,z])
    # The two neighbouring instanced trees share this planter.
    for row in flat['canopy0']:
        if 221<row[0]<251 and 143.7<row[2]<145.3:row[1]=.657
    for i in range(20):
        add('v38Ground',222.45+1.45*i,144.52+.09*sin(i*2.1),.76+.091*cos(i*1.4),i*2.4,y=.657)
    data['vegetation38']['crownCounts']=[len(flat['canopy'+str(i)]) for i in range(7)]
    return restored
