"""Exterior sections in metres, shared by the mesh and the walk grid."""
from math import hypot
from detail67 import Plane, box, quad, curtain, STEEL, DARK, STONE, WHITE

X,Z=26.622,-172.896
K=1/hypot(1,.043)
U=-3.96
HEAD,TOE,END=1.29,7.77,8.15
# 4024/25. Both runs meet along the same diagonal. Exact dimensions
# are reconciled to the surveyed lobby level and accessible ramp.
LEFT,RIGHT=-2.66,2.78
COUNT,RUN=7,.364


def local(x,z):
    x,z=x-X,z-Z
    return K*(-.043*x-z),K*(x-.043*z)


def rise(d):
    if d<=HEAD:return .67
    if d<=TOE:return .033+.637*(TOE-d)/(TOE-HEAD)
    return .004+.029*max(0,(END-d)/(END-TOE))


def heights(grid):
    for i in range(104,147):
        for j in range(-723,-666):
            u,d=local(i*.25,j*.25)
            walk=max(d-HEAD,u-RIGHT)
            if .06<=d<=HEAD and U-.96<u<RIGHT:y=.67
            elif abs(u-U)<.978 and HEAD<d<=END:y=rise(d)
            elif u>=LEFT and d>.21 and 0<walk<COUNT*RUN:
                y=.67*(COUNT-int(walk/RUN))/COUNT
            else:continue
            grid[i*8192+j]=round(1000*y)


def obstacles(mask,x,z):
    u,d=local(x,z)
    mask[(u>U-.76)&(u<RIGHT)&(d>.41)&(d<=HEAD)]=1
    # The stand grid is ~0.478 m per cell. Reserve the cell on the
    # outside of each rail, keeping the inner 1.1 m clear after rounding.
    mask[(abs(u-U)<.81)&(d>.68)&(d<=END+.32)]=1
    mask[(u>LEFT+.14)&(u<RIGHT+COUNT*RUN+.14)&(d>.53)&(d<HEAD+COUNT*RUN+.13)]=1
    mask[(abs(abs(u-U)-1.065)<.255)&(d>HEAD)&(d<TOE)]=0
    mask[(u>U+.82)&(u<LEFT+.06)&(d>HEAD)&(d<HEAD+COUNT*RUN+.16)]=0
    mask[(abs(u-RIGHT-COUNT*RUN-.112)<.24)&(d>.22)&(d<HEAD+COUNT*RUN)]=0


def service(S,put):
    stone,metal,glass=S(),S(),S()
    a=Plane(stone,X,Z,1,-.043)
    b=Plane(metal,X,Z,1,-.043)
    l,r=U-.92,RIGHT
    a((l+r)/2,.335,(.06+HEAD)/2,r-l,.67,HEAD-.06,STONE)
    for i in range(COUNT):
        h=.67*(COUNT-i)/COUNT
        d=HEAD+RUN*(i+.5)
        right=r+(i+1)*RUN
        # Each riser turns through 90 degrees. The side run terminates
        # against the glass kerb, without double-covered top faces.
        a((LEFT+right)/2,h/2,d,right-LEFT,h,RUN,'b7b5ad')
        a(right-RUN/2,h/2,(d-RUN*.5+.208)/2,RUN,h,d-RUN*.5-.208,'b7b5ad')
        a((LEFT+right)/2,h+.002,d+.139,right-LEFT-.039,.004,.023,'585650')
        a(right-.043,h+.002,(d+.352)/2,.023,.004,d-.076,'585650')
        a((LEFT+right)/2,h-.043,d+.184,right-LEFT,.015,.007,'77746c')
        for j in range(1,int((right-LEFT)/1.054)):
            a(LEFT+1.058*j,h+.002,d,.008,.004,RUN,'86817a')
    a(r+COUNT*RUN+.112,.362,(HEAD+COUNT*RUN+.203)/2,.222,.722,HEAD+COUNT*RUN-.203,'a7a79f')
    a(r+COUNT*RUN+.112,.736,(HEAD+COUNT*RUN+.203)/2,.23,.032,HEAD+COUNT*RUN-.191,'c0bfb5')
    # Sloped stone cheek on each side, continuous with the landing.
    for u in (U-1.023,U+1.023):
        for j in range(2):
            d,e=((HEAD,HEAD+COUNT*RUN),(HEAD+COUNT*RUN,TOE))[j]
            for q in (-1,1):
                quad(stone,'70726e',[a.p(u+.078*q,y,z) for y,z in
                     ((rise(d)+.041,d),(rise(e)+.041,e),(.004,e),(.004,d))],both=True)
            quad(stone,'888982',[a.p(u+x,rise(z)+.041,z) for x,z in
                     ((-.078,d),(.078,d),(.078,e),(-.078,e))],both=True)
    for d,e in ((HEAD,TOE),(TOE,END)):
        quad(stone,'c1bbaf',[a.p(U+u,rise(v),v) for u,v in
             ((-.92,d),(-.92,e),(.92,e),(.92,d))],both=True)
        for u in (l,U+.92):
            quad(stone,'8e8e87',[a.p(u,y,z) for y,z in
                 ((rise(d),d),(rise(e),e),(-.01,e),(-.01,d))],both=True)
    # Finish the verge under both handrail shoes, including the bottom flare.
    for u in (U-1.129,U+1.129):
        a(u,.028,4.755,.425,.064,6.93,'aaa89e')
    for u in (U-.904,U+.904):
        b.line(STEEL,(u,.96+rise(TOE),TOE),(u,.96+rise(HEAD),HEAD),.034)
        for j in range(6):
            d=HEAD+j*(TOE-HEAD)/5
            b(u,rise(d)+.48,d,.051,.96,.061,STEEL)
            b(u,rise(d)+.016,d,.105,.032,.132,DARK)
            if j<5:
                e=d+(TOE-HEAD)/5
                quad(glass,'9fb3bc',[b.p(u,rise(v)+h,v) for v,h in
                     ((d+.034,.07),(e-.034,.07),(e-.034,.887),(d+.034,.887))],both=True)
    put('fw68G26',stone,X,Z,28)
    put('fw68Steel',metal,X,Z,24)
    put('fw67GuardService',glass,X,Z)


def setbacks(doc,raw,n):
    """Adjust the original framing before facade registration and culling.
    Only independently indexed position streams can be edited in place.
    """
    import numpy as np
    from collections import Counter
    from daylight78 import recess
    recess(doc['nodes'])
    nodes=doc['nodes']
    meshes=doc['meshes']
    uses=Counter(p['attributes']['POSITION'] for m in meshes for p in m['primitives'])
    cuts={
        'Rounded perimeter arcade':219.65,
        'VC | Pergola | outer support footing':219.36,
        'VC | Pergola | support connection plates':219.56,
    }
    for node in nodes:
        name=node.get('name')
        if name in ('Curved steel arcade post','Curved steel arcade post.001'):
            # Leave node references intact without drawing a post in the approach.
            node.pop('mesh',None)
            continue
        library_fin=name=='LIB | Podium | layered vertical fins'
        glass_cap=name=='AB | East curtain wall | mullions and caps'
        side=name and name.startswith('VC | Limestone |')
        undercroft=name in ('Ground-floor common rooms.003','15D | ground-level curtain wall')
        if not (library_fin or glass_cap or name in cuts or side or undercroft):continue
        for prim in meshes[node['mesh']]['primitives']:
            idx=prim['attributes']['POSITION']
            if uses[idx]!=1:raise ValueError('shared geometry: '+name)
            attr=doc['accessors'][idx]
            view=doc['bufferViews'][attr['bufferView']]
            off=28+n+view.get('byteOffset',0)+attr.get('byteOffset',0)
            p=np.ndarray((attr['count'],3),'<f4',raw,off,(view.get('byteStride',12),4))
            scale=np.array(node.get('scale',[1.]*3))
            origin=np.array(node.get('translation',[0.]*3))
            w=p*scale+origin
            x,y,z=w.T
            if undercroft:
                # 3787–89. Set both the infill and its framing behind the
                # two round supports. Keep the next entry stair on its axis.
                front=(x<208.61)&(z<-223.86)
                z[front]+=2.196
            elif library_fin:
                b=w.reshape(-1,24,3)
                mid=b.mean(axis=1,keepdims=True)
                north=mid[:,0,2]<28.5
                # 023 has wider open intervals between narrow fins.
                b[north,:,0]=mid[north,:,0]+(b[north,:,0]-mid[north,:,0])*.63
                b[north,:,2]=28.322+(b[north,:,2]-28.322)*.754
                # Keep the bottom clear within both entrance surrounds.
                for xx,zz in ((40.47,52.86),(121.10,51.88)):
                    front=(abs(mid[:,0,0]-xx)<.67)&(abs(mid[:,0,2]-zz)<5.48)
                    start=6.197 if xx<60. else 3.669
                    b[front,:,1]=np.maximum(start,b[front,:,1])
            elif glass_cap:
                # Each extruded member in the source has six unshared
                # quads. Keep the glazing axes, reduce heavy black caps.
                b=w.reshape(-1,24,3)
                size=np.ptp(b,axis=1)
                mid=b.mean(axis=1,keepdims=True)
                vertical=size[:,1]>1.
                assert vertical.sum()==81 and len(b)==1067, 'AB curtain extrusion layout'
                b[vertical,:,2]=mid[vertical,:,2]+.53*(b[vertical,:,2]-mid[vertical,:,2])
                b[vertical,:,0]=mid[vertical,:,0]+.65*(b[vertical,:,0]-mid[vertical,:,0])
                b[~vertical,:,1]=mid[~vertical,:,1]+.58*(b[~vertical,:,1]-mid[~vertical,:,1])
                # Three slab joints formerly duplicated the rail above.
                # They are short point fixings on the mullions in 4959.
                for y0 in (4.95,10.25,15.4):
                    m=(abs(mid[:,0,1]-y0)<.01)&(~vertical)
                    start=np.argmin(b[m,:,2],axis=1)
                    end=np.argmax(b[m,:,2],axis=1)
                    left=b[m][np.arange(m.sum()),start,2]
                    right=b[m][np.arange(m.sum()),end,2]
                    frac=np.clip(.058/(right-left),0.,1.)
                    zz=left[:,None]+(b[m,:,2]-left[:,None])*frac[:,None]
                    b[m,:,0]+=.001584*((zz-7.89)**2-(b[m,:,2]-7.89)**2)+.031
                    b[m,:,2]=zz
            elif name in cuts:
                # Do not leave folded caps from the two removed western bays.
                if name=='Rounded perimeter arcade':
                    x[:]=np.maximum(x,cuts[name])
                else:
                    x[x<cuts[name]]=219.81
            elif side:
                # Recess only the last two limestone bays at the glazed corner.
                z[x<214.21]=np.minimum(136.11,z[x<214.21])
                x[z>129.55]=np.maximum(211.67,x[z>129.55])
            p[:]=(w-origin)/scale
            attr['min']=p.min(axis=0).tolist()
            attr['max']=p.max(axis=0).tolist()


def public(S,put):
    s=S()
    for x,z,nx,nz,u,w in ((211.36,136.27,-1,0,-3.355,6.71),(211.36,136.27,0,1,1.427,2.854)):
        a=Plane(s,x,z,nx,nz)
        curtain(a,u,.064,w,round(w/1.38),[.56,3.26,5.45,5.98])
        a(u,.549,.083,w,.091,.24,STONE)
    for i in range(3):
        box(s,'565e5c',216.99,.117+i*.13,140.112-i*.46,9.12,.042,.042)
    from detail79 import visit
    visit(Plane(s,211.36,136.27,-1,0))
    put('fw68Arrival',s,214,136,38)
    s=S()
    # South end of the reading room podium projects beyond the upper glass.
    a=Plane(s,125.42,67.113,1,0)
    curtain(a,0,0,19.98,16,[.14,4.21,8.66])
    for z in (57.14,77.09):
        b=Plane(s,122.05,z,0,1 if z>60 else -1)
        curtain(b,0,.025,6.78,6,[.14,4.21,8.66])
        for i in range(7):b((i-3)*1.126,4.4,.187,.116,8.56,.412,'50595b')
    for i in range(17):a((i-8)*1.245,4.4,.14,.119,8.56,.437,'555d5f')
    a(0,8.714,-3.11,20.41,.138,7.18,STEEL)
    put('fw68Reading',s,123,68,38)


def academic(S,put):
    s=S()
    box(s,WHITE,-58.71,19.961,7.89,1.84,.775,128.49)
    # 4959 / 4960. The opal panels terminate on the actual glazed arc.
    # Each shallow joint is shorter than the beam below it. The last
    # support is clipped against each segment of the curved wall head.
    from court47 import wall,PITCH
    def root(z):return wall(z)-.093
    edge=-59.596
    for i in range(17):
        z=-55.91+i*7.98
        a=root(z)
        box(s,'b6b9b7',(a+edge)/2,19.562,z,edge-a,.409,.583)
        box(s,'858c8d',(a+edge)/2,19.354,z,edge-a,.033,.615)
        if i==16:continue
        t=z+7.98
        cuts=[z]+[7.89+j*PITCH for j in range(-38,39) if z+.001<7.89+j*PITCH<t-.001]+[t]
        for u,v in zip(cuts,cuts[1:]):
            quad(s,'dde0dd',[(root(u),19.67,u),(root(v),19.67,v),
                             (edge,19.67,v),(edge,19.67,u)],both=True)
            # The dark inner shoe follows the curved mullion head.
            quad(s,'666e6f',[(root(d)+.149,h,d) for d,h in
                 ((u,19.39),(v,19.39),(v,19.66),(u,19.66))],both=True)
        for j in range(1,6):
            x=edge-j*2.576
            # Monotone on each side of the centre rib. Clip the support
            # to a .14 m reveal where it enters the curved head.
            ends=[]
            for u,v in zip(cuts,cuts[1:]):
                a,b=root(u)+.14,root(v)+.14
                if a<=x:ends.append(u)
                if b<=x:ends.append(v)
                if (a-x)*(b-x)<0:ends.append(u+(x-a)*(v-u)/(b-a))
            if not ends:continue
            start,end=max(z+.277,min(ends)),min(t-.277,max(ends))
            if end-start>.18:
                box(s,'626c6e',x,19.578,(start+end)/2,.168,.274,end-start)
                box(s,'99a09f',x,19.438,(start+end)/2,.199,.024,end-start)
        # Recess the last rail behind the solid cream perimeter.
        box(s,'737976',edge-.119,19.531,z+3.99,.096,.237,7.43)
    box(s,WHITE,-64.305,19.979,71.73,9.61,.765,.718)
    box(s,STONE,-68.778,.614,73.252,.214,.073,4.243)
    put('fw68AB',s,-64,8,28)
    s=S()
    # IB north, from the reflecting pool. Leave the opening untouched.
    for j in range(34):
        box(s,('b67748','b87d51','ab6d43')[j%3],-149.113,15.812,116.45-j*.175,16.13,.122,.171)
    box(s,'50453a',-149.113,15.922,110.62,16.155,.173,.141)
    for x in (-157.21,-141.017):
        box(s,'6c6051',x,15.684,113.54,.125,.158,5.899)
    put('fw68Soffit',s,-149,113,26)
    s=S()
    # The right cheek faces the observer on the west side of the opening.
    a=Plane(s,-158.047,113.063,0,-1)
    a(0,10.125,.151,1.647,11.251,.421,'d6d4cc')
    for h in (7.46,12.281):
        a(.077,h,.377,.768,.947,.041,DARK)
        a(.077,h,.408,.688,.841,.033,'526471')
    a(1.545,10.32,.666,1.422,11.635,1.464,'d8d6ce')
    put('fw68Reveal',s,-159,113,38)


def install(S,put):
    from gymcourt69 import basin
    basin(S,put)
    public(S,put)
    academic(S,put)
