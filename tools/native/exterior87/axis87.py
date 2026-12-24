"""Surveyed centre axis. Static detail only; the original animated water,
cloth and reflector shader keep ownership of the moving surfaces."""
from pathlib import Path
from math import sin, cos, pi
import gzip
import json
import struct
import numpy as np
from mesh83 import Frame, face, tint


def _tower():
    # Read each crease from the shipped pleats. Two panel normals meet at
    # each valley. Their bisector points outwards even at the arched feet.
    src=Path(__file__).resolve().parent.parent/'native/pack/landmarks.bin'
    buf=gzip.decompress(src.read_bytes())
    end=20+struct.unpack_from('<I',buf,12)[0]
    scene=json.loads(buf[20:end])
    shell=next(n for n in scene['nodes'] if n['name']=='Gate.Pleats')
    attrs=scene['meshes'][shell['mesh']]['primitives'][0]['attributes']
    def vertices(key,k):
        a=scene['accessors'][attrs[key]]
        v=scene['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and 'byteStride' not in v
        offset=end+8+v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(buf,'<f4',a['count']*k,offset).reshape(-1,k)
    uv=vertices('TEXCOORD_0',2)
    valleys=(uv[:,0]==0)&(uv[:,1]==.83)
    rows=vertices('POSITION',3)[valleys].reshape(-1,2,15,3)
    normal=vertices('NORMAL',3)[valleys].reshape(rows.shape)
    order=rows[...,1].argsort(axis=2)[...,None]
    rows=np.take_along_axis(rows,order,axis=2)
    assert len(rows)==96 and np.allclose(rows[:,0],rows[:,1],atol=1e-5)
    n=np.take_along_axis(normal,order,axis=2).sum(axis=1)
    n/=np.linalg.norm(n,axis=-1,keepdims=True)
    p=rows[:,0]+shell['translation']
    t=np.cross(np.gradient(p,axis=1),n)
    t/=np.linalg.norm(t,axis=-1,keepdims=True)
    # Shade the recessed joint only. The bright crests remain fully reflective.
    w=(.005+.014*np.clip(1-p[...,1]/23,0,1))[...,None]
    p=p+n*(1.9*w)
    a,b=p-w*t,p+w*t
    for j in range(len(rows)):
        for k in range(11):
            col=('7b8998','7d8b99','83919f','8996a4','919eaa',
                 '96a3ae','a1aab6','a7b0b8','b2b8bd','bbbfc4','c5c9cd')[k]
            face([a[j,k],b[j,k],b[j,k+1],a[j,k+1]],col,'F')


def _poles():
    for x in (164.17,166.1,168.03):
        f=Frame((x,168.51),layer='M')
        # Lock the luff to its two small, existing metal rings. Leave all
        # vertices beyond the luff free for the original wind simulation.
        f.beam((.088,11.04,0),(.088,12.19,0),.025,'ced4d0')
        for y in (11.065,12.179):
            f.box(.072,y-.025,0,.075,.05,.061,'a6acaa','e5e6df')
        f.beam((.054,1.2,-.079),(.086,12.224,-.01),.013,'5c6269')
        f.beam((.054,1.2,.079),(.086,12.224,.01),.013,'c2bcae')
        f.box(.047,1.145,0,.074,.14,.196,'687783','b9c0c1',layer='F')
        f.post(0,0,.508,.028,.096,'758494',10,.082,'F')
        for j in range(6):
            a=(j+.5)*pi/3
            f.post(.181*cos(a),.181*sin(a),.098,.026,.016,'8e958e',6,layer='F')


def _basin():
    f=Frame((166.06,189.78),layer='M')
    # A 12.4% sloping tray. Follow its existing front and side arrises,
    # leaving the water, continent mesh and nozzle footprints untouched.
    def side(x,z):
        return f.p(x,.085-.124*z,z)
    for sign in (-1,1):
        x=sign*19.7
        for j in range(10):
            z0=-j*1.03-.004
            z1=z0-1.022
            rim=[side(x,z1),side(x,z0),side(x+sign*.165,z0),side(x+sign*.165,z1)]
            face(rim if sign>0 else rim[::-1],tint('485255',1-.04*(j%3)),'M')
            lip=[side(x,z1),side(x,z0),side(x+sign*.025,z0),side(x+sign*.025,z1)]
            lip=[(a,b+.009,c) for a,b,c in lip]
            face(lip if sign>0 else lip[::-1],'a8acaa','F')
    for j in range(36):
        x=(j-17.5)*1.105
        f.rect(x,.108,1.099,.197,.087,'444f55')
        f.rect(x,.203,1.099,.026,.094,'9b9e9c','F')
        f.rect(x,-10.375,1.099,.14,1.375,'596266')
        f.rect(x,1.18,.018,1.942,.079,'686c6a','F')
    # Thin dark collars around the existing two rows of 25 silver outlets.
    for z in (-.37,-9.93):
        y=.089-z*.124
        for i in range(-12,13):
            x=i*1.533333
            for j in range(8):
                def v(k,r):
                    u=j*pi/4+k*pi/4
                    return f.p(x+r*cos(u),y+.124*r*sin(u),z-r*sin(u))
                face([v(0,.058),v(0,.096),v(1,.096),v(1,.058)],'4a5458','F')


def _lawn():
    for sign in (-1,1):
        f=Frame((166.13+16.1*sign,69.5),layer='M')
        # Recessed backless seats, stopped short of the two crossings.
        f.box(0,.005,0,.59,.295,28.4,'6a7275','aaa89f')
        f.box(0,.295,0,.625,.083,28.45,'a5a49d','c2bfb7')
        for k in range(20):
            z=(k-9.5)*1.422
            f.rect(0,z,.627,1.411,.386,tint('c4c1b8',1-.012*((k*3)%5)),'F')
        for z in (-8.3,0,8.3):
            f.box(0,.38,z,.563,.042,6.36,'423731')
            for k in range(5):
                f.box((k-2)*.112,.42,z,.104,.054,6.36,'775038',
                      ('aa754c','ab7851','99683e','a46f44','a37453')[k])
            for dz in (-1.59,1.59):
                f.rect(0,z+dz,.554,.019,.478,'64442b','F')
        f.rect(sign*1.48,0,2.31,30.7,.042,'958f87')
        for i in range(29):
            z=(i-14)*1.057
            for k in range(3):
                f.rect(sign*(.717+.766*k),z,.758,1.048,.051,
                       tint('bcbab3',1-.015*((i*7+k*3)%5)),'M')
        f.rect(sign*2.705,0,.137,30.7,.05,'dedbd2')
        for z in (-13.32,13.32):
            x=sign*3.23
            f.box(x,0,z,.28,.052,.27,'5c6261','73756e',layer='F')
            f.post(x,z,.04,.254,.058,'343e40',6)
            f.box(x,.27,z,.163,.124,.17,'384449')
            f.box(x,.392,z,.16,.046,.166,'e2d7b2')
            f.box(x,.438,z,.2,.042,.203,'333c3f')
        # White double-sided banners at the outside edge of the footway.
        x=sign*4.28
        f.post(x,0,0,3.84,.046,'b7c1c6',8,.032)
        f.box(x,3.51,0,1.042,.034,.034,'949e9d')
        for side in (-1,1):
            u=x+side*.273
            f.box(u,2.794,0,.434,.72,.027,'e5e7dc')
            f.box(u,2.795,0,.441,.054,.035,'293e61',layer='F')


def _arcade():
    f=Frame((219.805,144.515),layer='M')
    # Additional narrow blades occupy the intervals between the existing
    # 3.061 m roof beams over the open pedestrian bays of the visitor centre.
    for bay in range(10):
        for k in range(1,6):
            x=(bay+k/6)*3.06135
            f.box(x,7.056,-3.946,.08,.154,7.85,'7b8280','9a9e97',True)
    # Stone caps and horizontal reveals follow the existing raised planter.
    for i in range(20):
        x=2.64+i*1.442
        f.box(x,.622,-.594,1.43,.052,.37,'a8a198','d1cec3')
        f.box(x,.32,-.775,1.436,.027,.035,'857e73',layer='F')
    # Make the vertical foot visible all the way to the planter cap.
    for k in range(6):
        x=k*6.1226
        f.box(x,.572,0,.424,.138,.475,'676e70','949a99')
        f.box(x,.692,0,.372,.068,.408,'818788','a7ada8')
    # The south glass before the colonnade nearly touched the unpaved
    # verge in the original scene. Continue the jointed paved walk.
    f.rect(15.18,-3.83,29.56,5.96,.074,'8e8d87')
    for k in range(26):
        for j in range(5):
            f.rect(.97+k*1.136,-1.445-1.191*j,1.122,1.18,.083,
                   tint('b6b0a5',.96+.016*((k*17+3*j)%5)))
    f.rect(15.18,-.812,29.57,.088,.089,'676258')


def _library():
    # The two glazed planes of the SE return are in fw68Reading,
    # projected beyond the older library podium. Vary blade width and
    # density on the existing 1.245 / 1.13 m mullion grid.
    for f,count,pitch in [
        (Frame((125.45,57.146),(0,-1)),16,-1.245),
        (Frame((118.681,77.145)),6,1.13)
    ]:
        for j in range(count):
            for k,t in enumerate((.29,.61,.80)):
                if k==2 and j%3!=2:continue
                x=(j+t)*pitch
                col=('8c8e78','676f65','b1ae96')[(j+k)%3]
                depth=(.157,.21,.116)[k]
                f.box(x,.194,depth*.5-.008,.048,8.432,depth,col,
                      tint(col,1.06),layer='M')
                face([f.p(x+dx,y,depth+.005)
                      for dx,y in ((-.024,.216),(.024,.216),(.024,8.596),(-.024,8.596))],
                     tint(col,1.19),'F')
        f.box(count*pitch*.5,4.153,.144,abs(count*pitch),.133,.321,
              '313c42','626a66',True)
        f.box(count*pitch*.5,8.644,.145,abs(count*pitch),.094,.323,
              '404c51','818987',True)
    # Edge catches and thin crossbars face the lawn. Use the existing
    # upper glass dimensions, keeping the main door and its route clear.
    f=Frame((123.06,76.795),(0,-1))
    for j in range(28):
        x=(j+.5)*48.455/28
        f.box(x,9.534,.095,.044,8.332,.105,'a6b3b2','c5cfcf')
        for y in (13.614,15.416,17.171):
            f.box(x,y,.154,.074,.064,.055,'c6cecb',layer='F')
    for y in (14.235,15.437,16.334,17.201):
        f.box(24.225,y,.106,48.45,.028,.05,'b2bebd')
    # Dark, alternating diagonal flags on the walk outside the SE corner.
    # This is a flush apron, separate from the planted wall/verge.
    f=Frame((128.18,69.54))
    for i in range(5):
        for j in range(14):
            x=i*.942;z=j*1.048
            a,b,c,d=(f.p(x+dx,.087,z+dz) for dx,dz in
                     [(0,0),(0,1.048),(.942,1.048),(.942,0)])
            if (i+j)%2:
                a,b,c,d=b,c,d,a
            scale=1-.019*((i*2+j*5)%4)
            face([a,b,c,c],tint('868b8e',scale),'M')
            face([a,c,d,d],tint('999c9d',scale),'M')


def _community():
    # Extend from the original east lobby roof edge (fw62East).
    # Each short roof section shares exact edge coordinates with the
    # next one. The three open slots per bay still show the sky.
    x0,x1=140.76,202.71
    z0=-5.88
    bay=(x1-x0)/12
    f=Frame((x0,z0),layer='L')
    def rise(d):
        return 23.412+1.29*(d/5.72)**2
    def blade(x,d,w,h,shade):
        y=rise(d)
        f.box(x,y-h*.5,d,w,h,.43,shade,'dfdfd6',True)
    def rib(x,w,shade):
        for j in range(7):
            d1=5.72*j/7
            d2=5.72*(j+1)/7
            f.beam((x,rise(d1),d1),(x,rise(d2),d2),w,shade,.44)
    for j in range(1,12):
        rib(j*bay,.285,'c5c7bf')
    for j in range(12):
        x=(j+.5)*bay
        for d in ((1.62,2.82,4.02) if 0<j<11 else ()):
            blade(x,d,bay,.279,'cdd0c9')
        blade(x,5.676,bay-.01,.628,'e1e0d9')
        f.box(x,rise(5.676)-.259,5.90,bay-.02,.058,.032,'a5aba9',layer='M')
    # Fill the outermost edge at each cheek so the upswept profile
    # reads from the side as one continuous return.
    def sheet(a,b,p,q):
        def at(x,z,side):return f.p(x,rise(z)+side*.211,z)
        def row(side):return [at(a,p,side),at(a,q,side),at(b,q,side),at(b,p,side)]
        face(row(1),'dcddd7','L')
        face(row(-1)[::-1],'d7d6cc','L')
    for j in range(7):
        d1,d2=5.72*j/7,5.72*(j+1)/7
        if j in (0,6):
            sheet(0,x1-x0,d1,d2)
        else:
            sheet(0,bay,d1,d2)
            sheet(11*bay,12*bay,d1,d2)
            for i in range(1,12):
                sheet(i*bay-.34,i*bay+.34,d1,d2)
    for j in range(1,11):
        a,b=j*bay+.34,(j+1)*bay-.34
        for k in range(1,6):
            d1,d2=5.72*k/7,5.72*(k+1)/7
            for x,sign in ((a,1),(b,-1)):
                rim=[f.p(x,rise(d)+h,d) for h,d in
                     ((-.211,d1),(.211,d1),(.211,d2),(-.211,d2))]
                face(rim if sign>0 else rim[::-1],'c3c6bf','L')
        for d,sign in ((5.72/7,1),(5.72*6/7,-1)):
            rim=[f.p(x,rise(d)+h,d) for h,x in
                 ((-.211,a),(-.211,b),(.211,b),(.211,a))]
            face(rim if sign>0 else rim[::-1],'c3c6bf','L')
    for x in (0,x1-x0):
        for j in range(7):
            d1=5.72*j/7
            d2=5.72*(j+1)/7
            f.beam((x,rise(d1),d1),(x,rise(d2),d2),.43,'deded5',.544,'L')
    f=Frame((146.728,-8.955),layer='F')
    for j in range(1,28):
        x=j*54.795/28
        for y in (16.391,17.444,18.497,19.55):
            f.box(x,y-.044,.013,.092,.088,.056,'afb8b6','d2d4ce')


def _avenue():
    # Narrow paving strips facing the trees outside the two parallel walks.
    # Stop ahead of the water feature and at the eastern plaza.
    for z,direction in ((-4.97,-1),(19.96,1)):
        f=Frame((47.34,z),layer='M')
        for j in range(24):
            x=(j+.5)*3.04
            f.rect(x,0,3.027,.278,.073,tint('a85b42',.962+.017*(j%4)))
            f.rect(x,.164*direction,3.024,.05,.077,'cab8a2','F')
            f.rect(x,-.166*direction,3.024,.046,.074,'695650','F')


def build():
    _tower()
    _poles()
    _basin()
    _lawn()
    _arcade()
    _library()
    _community()
    _avenue()
