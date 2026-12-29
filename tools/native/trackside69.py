"""The short residence wings seen while walking north along the track.

3733–3747 and the reverse pass in 3883–3892 show three upper rows,
a lower roof, and an open ground level. Keep the four-storey court wings
to the west. Coordinates use the survey grid, positive Z to the south.
"""
from math import pi,cos,sin
import numpy as np
from survey_parts52 import Plane,box,joints,quad,curtain
from exterior87.flight import WING_TOP as HEAD, WING_PITCH as BAY

# Cut through the solid infill between complete window modules.
JOINT={"A":241.024,"B":248.132,"C":246.838}
DECK=4.307
TENNIS=266.127
COURT_NORTH=-94.655
COURT_SOUTH=-64.197
# Projected limits from the short-end elevations in F1294 / 1344 and
# F1354 / 1370 / 1383 / 1410. The parapet setback and daylight opening
# pitch are independent of the structural floor spacing at the stair.
STEP=HEAD-3.623
CASES={'Cast':(2.932,2.878,.684),'Reveal':(1.831,2.636,.083),'Slim':(1.451,2.482,.045)}
def centres(height):
    if height>21.:return [6.638+4.686*j for j in range(4)]
    return [6.827+3.931*j for j in range(3 if height>16. else 2)]



def trim(doc,raw,offset,extra):
    from colleges69 import source_reader,stream
    read=source_reader(doc,raw,offset)
    def save(p,arrays,ix):
        if len(ix)==0:raise ValueError('lost the retained side of the court')
        for k,v in arrays.items():
            p['attributes'][k]=stream(doc,extra,v)
        p['indices']=stream(doc,extra,ix,True)
    for j,node in enumerate(doc['nodes']):
        label=node.get('name','')
        if label=='Low entrance pavilion 2':
            # The imported 26 m red strip ran right through the open
            # corner. The red study room to its west is a different node.
            doc['scenes'][0]['nodes'].remove(j)
            node.pop('mesh')
            continue
        tag,role=None,None
        if label.startswith(('15A | ','15B | ','15C | ')):
            tag,suffix=label[2],label[6:]
            if suffix in ('projecting limestone window cases','satin frames and glazing'):role='window'
            # A's glazing is already clipped at both ends by end_panes.
            if tag=='A' and role=='window':continue
            if suffix in ('articulated limestone panels','roof plant louver slats'):role='cut'
            if tag=='B' and suffix in ('red bay panel seams','red panelized courtyard lounge'):role='old'
        elif label.startswith(('FD2 | 15A | Folded rooftop laps','FD2 | 15B | Folded rooftop laps','FD2 | 15C | Folded rooftop laps')):
            tag=label[8]
            role='cut'
        elif label in ('Residential floors','Screened roof plant 3'):
            tag,role='A','cut'
        elif label in ('Residential floors.001','Residential floors.002',
                       'Screened roof plant 3.001','Screened roof plant 3.002'):
            tag='ABC'[int(label[-1])]
            role='cut'
        if role is None:continue
        joint=JOINT[tag]
        if 'roof plant' in label:joint-=.725
        scale=np.array(node.get('scale',[1.]*3))
        origin=np.array(node.get('translation',[0.]*3))
        assert 'rotation' not in node and 'matrix' not in node
        for p in doc['meshes'][node['mesh']]['primitives']:
            parts={k:read(i) for k,i in p['attributes'].items()}
            xyz=parts['POSITION']*scale+origin
            x,y,z=xyz.T
            gone=(x>236.)&(z<-134.91) if role=='old' else x>joint
            if not np.any(gone):continue
            faces=read(p['indices']).reshape(-1,3)
            counts=gone[faces].sum(1)
            ids,indices=np.unique(faces[counts==0],return_inverse=True)
            kept={k:list(v[ids]) for k,v in parts.items()}
            indices=indices.ravel().tolist()
            # Split only the shell and roof. Each old glass lite is
            # removed as a unit, preserving the glazing compiler order.
            cut=faces[(counts==1)|(counts==2)]
            assert role=='cut' or not len(cut),label
            for tri in cut:
                base=len(kept['POSITION'])
                for u,v in zip(tri,np.roll(tri,-1)):
                    if not gone[u]:
                        for k,arr in parts.items():kept[k].append(arr[u])
                    if gone[u]!=gone[v]:
                        t=(joint-x[u])/(x[v]-x[u])
                        for k,arr in parts.items():kept[k].append(arr[u]*(1-t)+arr[v]*t)
                for i in range(base+2,len(kept['POSITION'])):indices.extend((base,i-1,i))
            save(p,kept,indices)


def room(a,i):
    # Keep the two existing game entrances on their axes but in the
    # shadow of the service cores, behind the line of piers. In 3744
    # the light service leaf is visible against the dark tile.
    d=-2.416 if i==48 else -2.029
    lo,hi=(-2.819,2.419) if i==48 else (-2.493,2.781)
    depth=3.35
    mid=(lo+hi)/2
    joints(a,mid,0,d,hi-lo,4.182,.179,'434442',7,6)
    joints(a,mid,0,d-depth,hi-lo,4.17,.148,'424442',7,6)
    a(mid,2.091,d-depth/2,hi-lo-.117,4.18,depth-.15,'383b3a')
    for u,q in ((lo,1),(hi,-1)):
        side=Plane(a.s,*a.p(u,0,d-depth/2)[::2],0,q)
        joints(side,0,0,.01,depth+.161,4.163,.143,'464846',7,4)
        if (i==48 and q==-1) or (i==41 and q==1):
            side(0,1.216,.052,1.022,2.418,.044,'232426')
            side(0,1.215,.085,.943,2.329,.038,'d0cfc7')
            side(-.363,1.107,.122,.061,.092,.055,'777976')
            side(0,2.171,.118,.204,.089,.031,'a09e95')
    a(0,1.309,d+.022,1.936,2.497,.043,'262828')
    for q in (-1,1):
        a(q*.468,1.315,d+.058,.919,2.409,.047,'6d716e')
        a(q*.075,1.316,d+.105,.035,.424,.039,'a8aaa4')
        a(q*.464,2.337,d+.085,.158,.074,.016,'bfc3bf')
    a(0,2.585,d+.098,2.043,.089,.185,'606565')
    a(0,.039,d*.5,2.16,.054,abs(d)+.102,'888781')


def frame(S,put,flat):
    # Frames face +Z in local space. Hinge the small vent under the
    # short fixed pane only. No bar across the neighbouring tall light.
    for label,(w,h,lip) in CASES.items():
        for low in (False,True):
            s=S()
            a=Plane(s,0,0,0,1)
            head=.145 if lip>.1 else -.164
            edge=.192 if lip>.1 else .119
            for q in (-1,1):
                jamb=q*(w/2-edge/2)
                top=q*(h/2-edge/2)
                a(jamb,0,(lip-.291)/2,edge,h-2*edge,lip+.291,'c2c2bd')
                a(0,top,(lip-.291)/2,w,edge,lip+.291,'d8d7cf' if q>0 else 'c0c0b9')
                a(jamb,0,lip,edge,h-2*edge,.009,'b6ac9d' if lip>.1 else 'cbc6bb')
                if lip>.1:
                    # A projecting folded head and two shadowed returns.
                    a(0,top,lip,w,edge,.026,'c6bca8' if q>0 else '9c9487')
                    a(jamb-q*(edge*.5-.012),0,(lip+head)*.5,.027,h-2*edge,lip-head,
                      '8b8377' if q>0 else 'b7ac99')
                    a(jamb+q*(edge*.5-.016),0,lip+.013,.027,h-.035,.027,'a19887')
                a(q*(w/2-edge-.035),0,head,.072,h-2*edge,.099,'303537')
                a(0,q*(h/2-edge-.044),head,w-2*edge,.09,.101,'33393a')
            a(0,h/2-edge-.129,head+.023,w-2*edge,.084,.066,'383d3e')
            a(0,-h/2+edge-.018,lip+.018,w+.022,.034,.071,'a5a8a7')
            x0,x1=-w*.5+edge+.048,w*.5-edge-.048
            y0,y1=-h*.5+edge+.041,h*.5-edge-.134
            split=.047*w
            bar=y0+(y1-y0)*.482
            a(split,(y0+y1)/2,head,.075,y1-y0,.129,'4b5153')
            a((x1+split)/2,bar,head+.019,x1-split,.075,.113,'4b5253')
            for left,right,bottom,top,c in ((x0,split-.03,y0,y1,'70919a'),
                                             (split+.03,x1,bar+.028,y1,'728c96'),
                                             (split+.03,x1,y0,bar-.033,'607981')):
                u=(left+right)/2
                a(u,(top+bottom)/2,head-.019,right-left,top-bottom,.031,c)
                if low:continue
                for side in (left,right):a(side,(top+bottom)/2,head+.05,.024,top-bottom,.033,'8b9598')
                for sill in (bottom,top):a(u,sill,head+.051,right-left,.022,.029,'849094')
            if not low:
                for h0 in (-.162,.16):a((x1+split)/2+h0,bar-.051,head+.095,.081,.019,.068,'a4aaac')
                a((x1+split)/2,bar-.051,head+.131,.327,.016,.024,'858988')
                a(0,h/2-edge-.007,.5*(lip+head+.07),w-edge*2,.019,lip-head-.067,'494847')
                a(0,-h/2+.043,lip+.012,w-.008,.018,.018,'8b908d')
            if not low:
                from detail79 import dorm_reveal
                dorm_reveal(a,w,h,edge,head,lip)
            key='fw69Track'+label
            put(('far' if low else '')+key,s,0,0,38)
        # put registers a default instance. Only use the measured sites.
        flat[key].clear()


def elevation(s,flat,x,z,nx,nz,width,lights=(),height=HEAD,slit=None,top=0):
    """Cladding returns all the way into each bank of window cases."""
    a=Plane(s,x,z,nx,nz)
    count=max(1,round(width/1.11))
    # A recessed backplane prevents daylight between modular infills
    # and leaves enough depth for the dark reveals beside the stair.
    a(width/2,(height+DECK)/2,-.364,width,height-DECK,.106,'575856')
    if top>0:
        joints(a,width/2,top,0,width,height-top,.288,'d8d7cf',5,count)
    else:
        levels=centres(height)
        rows=len(levels)
        bands=[]
        for u,k in lights:
            half=CASES[k][0]*.5+.001
            bands.append((u-half,u+half,k))
        if slit:bands.append((slit[0]-slit[1]*.5,slit[0]+slit[1]*.5,None))
        def fill(u,v,b,f):
            if v-u<=.009 or f-b<=.009:return
            a((u+v)*.5,(b+f)*.5,-.168,v-u-.005,f-b-.005,.336,'d8d7d0')
        intervals=[]
        for j,centre in enumerate(levels):
            b=(levels[j-1]+centre)*.5 if j else DECK
            f=(levels[j+1]+centre)*.5 if j+1<rows else height
            intervals.append((b,centre,f))
            start=0.
            for left,right,kind in sorted(bands):
                assert start<=left<right<=width,(x,z,start,left,right,width)
                fill(start,left,b,f)
                if kind:
                    half=CASES[kind][1]*.5-.001
                    fill(left,right,b,centre-half)
                    fill(left,right,centre+half,f)
                    u=.5*(left+right)
                    X,Y,Z=a.p(u,centre,0)
                    angle=pi/2*nx if nx else pi if nz<0 else 0.
                    flat['fw69Track'+kind].append([round(X,4),round(Y,4),round(Z,4),1.,angle])
                start=right
            fill(start,width,b,f)
        if slit:
            pos,w=slit
            curtain(a,pos,-.083,w,1,[DECK+.034]+[DECK+BAY*j for j in range(1,rows)]+[height-.112],'586466')
            for j in range(1,rows):a(pos,DECK+BAY*j-.177,-.028,w-.045,.333,.024,'546771')
        # Real horizontal stone courses fold across all the returns.
        # Clip them at the edges of every opening, even the narrow slot.
        courses=round((height-DECK)/.871)
        for row in range(1,courses):
            y=DECK+row*(height-DECK)/courses
            start=0.
            for l,r,kind in sorted(bands):
                if kind and all(abs(y-h)>CASES[kind][1]*.5+.008 for h in levels):continue
                if l>start+.035:a((start+l)/2,y,.002,l-start,.012,.014,'949490')
                start=r
            if width>start+.01:a((start+width)/2,y,.002,width-start,.012,.014,'949490')
        for i in range(1,count):
            u=i*width/count
            for b,centre,f in intervals:
                t=next((item for item in bands if item[0]<u<item[1]),None)
                if t is not None and not t[2]:continue
                gap=CASES[t[2]][1]*.5+.011 if t else 0.
                for lo,hi in ((b,centre-gap),(centre+gap,f)) if t else ((b,f),):
                    a(u,(lo+hi)/2,.003,.013,hi-lo,.014,'a3a49e')
    for y,h,colour in ((height-.025,.065,'aeb1af'),(DECK+.04,.081,'b4b4ac')):
        a(width*.5,y,-.144,width+.023,h,.366,colour)


def stair(s):
    # 3738 to 3740 then 3883 across the corner. Four lights to the
    # north, three to the east. The two leaves of the folded frame meet
    # at the glass corner. There is no extra red post at the junction.
    x,z=263.,-136.23
    toe,top=4.521,HEAD-1.244
    centre=(toe+top)/2
    a=Plane(s,x,z,0,-1)
    b=Plane(s,x,z,1,0)
    for plane,q,w,n in ((a,1,6.561,4),(b,-1,4.384,3)):
        distance=w-.408
        plane(q*w*.5,(toe+DECK)/2,-.139,w,toe-DECK,.279,'d9d9d1')
        plane(q*w*.5,toe+.043,.204,w,.083,.718,'6b2729')
        u=q*(distance-.075)/2
        # F1354/1383/1410. The thin silver noses are opaque even where
        # a reflected window crosses the actual edge of the stair glass.
        # Blue finishes in this batch are interpreted as glazing.
        lights=distance+.116
        sill,head=toe+.33,top-.31
        curtain(plane,u,.081,lights,n,[sill,7.864,DECK+BAY,11.327,
                DECK+2*BAY,15.212,head],'999e98')
        for i in range(1,n):
            station=u+lights*(i/n-.5)
            plane(station,(sill+head)*.5,.195,.102,head-sill,.055,'c7c9bc')
            plane(station+.042,(sill+head)*.5,.226,.019,head-sill,.018,'7f837e')
        # A dark strip behind each slab, with two narrow edges.
        plane(q*w*.5,(top+HEAD)/2,-.147,w,HEAD-top,.286,'d0cfc4')
        for j in (1,2):
            y=DECK+j*BAY
            plane(u,y-.172,.128,distance+.051,.345,.027,'576b76')
            plane(u,y,.168,distance+.085,.065,.064,'94998f')
        for h in (toe+.196,top-.191):
            plane(q*(w-.56)/2,h,.231,w+.56,.395,.71,'92232a')
            plane(q*(w-.56)/2,h,.594,w+.566,.399,.029,'be2d39')
            for i in range(n):
                plane(q*(w*i/n+.139),h,.614,.018,.392,.011,'79232a')
        d=q*(w-.201)
        plane(d,centre,.233,.409,top-toe-.386,.723,'8c2527')
        plane(d,centre,.601,.41,top-toe-.022,.041,'bb2935')
        plane(d-q*.196,centre,.397,.024,top-toe-.772,.409,'741f28')
        for j in range(1,11):plane(d,toe+(top-toe)*j/11,.627,.397,.012,.014,'6d272c')
    box(s,'b9bcb5',x+.128,centre,z-.128,.109,top-toe-.68,.108)


def cap(s,x0,x1,z0,z1,h=HEAD):
    box(s,'8b8982',(x0+x1)/2,h-.176,(z0+z1)/2,x1-x0,.294,z1-z0)
    box(s,'aaa99e',(x0+x1)/2,DECK-.048,(z0+z1)/2,x1-x0,.092,z1-z0)
    # Thin folded seams, parallel to those on the adjacent high roof.
    n=max(1,round((x1-x0)/.723))
    for j in range(1,n):
        x=x0+j*(x1-x0)/n
        box(s,'c7c6bb',x,h-.023,(z0+z1)/2,.027,.026,z1-z0-.149)


def wings(S,put,flat):
    frame(S,put,flat)
    def cast(*sites):return tuple((u,'Cast') for u in sites)
    # F1354/1410: the east end of A repeats the slit on C. The last
    # two window columns terminate one course below the first two. Cut
    # above the unchanged game entrance only. Keep three side bays.
    s=S()
    xa=JOINT['A']
    def a(*args,**kwargs):elevation(s,flat,*args,**kwargs)
    cap(s,xa,251.096,-79.242,-71.536,23.05)
    cap(s,xa,251.954,-86.636,-79.242,23.05)
    cap(s,xa,251.954,-94.032,-86.636,HEAD)
    a(251.096,-71.536,1,0,7.706,(),23.05,slit=(6.816,1.132))
    a(251.096,-79.242,0,1,.858,(),23.05)
    a(251.954,-79.242,1,0,7.394,cast(1.848,5.546),23.05)
    a(251.954,-86.636,1,0,7.396,cast(1.85,5.547))
    a(251.954,-86.636,0,-1,251.954-xa,(),23.05,top=HEAD-.099)
    a(251.954,-94.032,0,-1,251.954-xa)
    a(xa,-71.536,0,1,251.096-xa,cast(1.647,4.972,8.374),23.05)
    a(xa,-94.032,-1,0,7.396,(),23.05,top=HEAD-.099)
    put('fw69ShortWingA',s,246.,-82.78,38)

    # One lower end projects beyond the third row on both blocks.
    lower=STEP
    for label in ('B','C'):
        s=S()
        start=JOINT[label]
        def wall(*args,**kwargs):elevation(s,flat,*args,**kwargs)
        if label=='B':
            cap(s,start,263.,-136.23,-120.43)
            cap(s,248.538,263.,-120.43,-109.984)
            cap(s,250.354,261.596,-109.984,-102.57,lower)
            # Below the third storey two tall lights wrap the return.
            wall(250.354,-102.57,0,1,11.242,cast(1.865,5.621,9.377),lower)
            # The oblique F1354 view separates the straight stone return
            # from the glazed vertical slot on A behind it.
            wall(261.596,-102.57,1,0,7.414,(),lower)
            wall(250.354,-109.984,-1,0,7.414,cast(1.856,5.561),lower)
            wall(248.538,-120.43,-1,0,10.446,cast(1.727,5.223,8.719))
            wall(248.538,-109.984,0,1,1.816)
            wall(261.596,-109.984,0,1,1.404)
            wall(250.354,-109.984,0,1,11.242,(),HEAD,top=lower-.087)
            wall(263.,-109.984,1,0,21.862,
                 cast(1.837,5.547,9.258)+tuple((u,'Reveal') for u in (13.188,16.329,19.879)))
            wall(256.439,-136.23,0,-1,256.439-start,
                 ((1.218,'Slim'),(3.596,'Slim'),(6.392,'Cast')))
            stair(s)
            # Short return to the unchanged high wing on the west.
            wall(start,-120.429,0,1,248.538-start)
            high=(-136.23,-120.43,-134.972,-121.377)
        else:
            cap(s,start,264.578,-168.922,-161.686)
            cap(s,start,263.726,-161.686,-153.744)
            cap(s,250.5,257.145,-176.992,-168.922)
            cap(s,257.145,264.578,-177.497,-168.922,lower)
            wall(start,-153.744,0,1,263.726-start,cast(1.656,5.041,8.444,11.846,15.228))
            wall(263.726,-153.744,1,0,7.942,(),slit=(6.347,1.135))
            wall(263.726,-161.686,0,1,.852)
            wall(264.578,-161.686,1,0,7.236,cast(1.792,5.409))
            wall(264.578,-168.922,1,0,8.575,cast(2.151,6.154),lower)
            # 3746. A half-metre step in the blank wall, not another
            # window grid. Keep the shadow joint at the vertical return.
            wall(264.578,-177.497,0,-1,7.433,(),lower)
            wall(257.145,-177.497,-1,0,.505,(),lower)
            wall(257.145,-176.992,0,-1,6.645)

            wall(257.145,-168.922,1,0,8.07,(),HEAD,top=lower-.072)
            wall(264.578,-168.922,0,-1,7.433,(),HEAD,top=lower-.072)
            wall(250.5,-176.992,-1,0,8.07,cast(2.031,6.039))
            wall(250.5,-168.922,0,-1,250.5-start,cast(1.838))
            high=(-168.922,-153.744,-167.976,-154.691)
        b,f,b2,f2=high
        joints(Plane(s,start,(b+f)/2,1,0),0,HEAD-.099,.007,f-b,19.15-HEAD+.101,
               .169,'d6d5cb',5,round((f-b)/1.102))
        box(s,'636868',start-.762,19.917,(b2+f2)/2,.077,1.568,f2-b2)
        for j in range(11):
            box(s,'8b9290',start-.708,19.218+j*.137,(b2+f2)/2,.075,.057,f2-b2)
        put('fw69ShortWing'+label,s,256.,(b+f)/2,38)
