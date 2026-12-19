"""Exterior sections in metres, shared by the mesh and the walk grid."""
from math import hypot
from detail67 import Plane, box, quad, curtain, STEEL, DARK, STONE, WHITE

X,Z=26.622,-172.896
K=1/hypot(1,.043)
U=-3.96
HEAD,TOE,END=1.29,7.77,8.15
STAIRS=.549
RUN=.418


def local(x,z):
    x,z=x-X,z-Z
    return K*(-.043*x-z),K*(x-.043*z)


def rise(d):
    if d<=HEAD:return .67
    if d<=TOE:return .033+.637*(TOE-d)/(TOE-HEAD)
    return .004+.029*max(0,(END-d)/(END-TOE))


def heights(grid):
    for i in range(104,143):
        for j in range(-705,-666):
            u,d=local(i*.25,j*.25)
            if .06<=d<=HEAD and U-.96<u<STAIRS+1.87:y=.67
            elif abs(u-U)<.978 and HEAD<d<=END:y=rise(d)
            elif abs(u-STAIRS)<1.87 and HEAD<d<HEAD+6*RUN:
                y=.67*(6-int((d-HEAD)/RUN))/6
            else:continue
            grid[i*8192+j]=round(1000*y)


def obstacles(mask,x,z):
    u,d=local(x,z)
    mask[(u>U-.76)&(u<STAIRS+1.78)&(d>.41)&(d<=HEAD)]=1
    # The stand grid is ~0.478 m per cell. Reserve the cell on the
    # outside of each rail, keeping the inner 1.1 m clear after rounding.
    mask[(abs(u-U)<.81)&(d>.68)&(d<=END+.32)]=1
    mask[(abs(u-STAIRS)<1.78)&(d>1.)&(d<4.)]=1
    mask[(abs(abs(u-U)-1.065)<.255)&(d>HEAD)&(d<TOE)]=0
    mask[(u>U+.82)&(u<STAIRS-1.873)&(d>HEAD)&(d<HEAD+6*RUN)]=0


def service(S,put):
    # G26: one level landing ties the ramp and the stairs together.
    stone,metal,glass=S(),S(),S()
    a=Plane(stone,X,Z,1,-.043)
    b=Plane(metal,X,Z,1,-.043)
    l,r=U-.92,STAIRS+1.863
    a((l+r)/2,.335,(.06+HEAD)/2,r-l,.67,HEAD-.06,STONE)
    for i in range(6):
        h=.67*(6-i)/6
        d=HEAD+RUN*(i+.5)
        a(STAIRS,h/2,d,3.726,h,RUN,'c3bfb3')
        a(STAIRS,h+.002,d+.163,3.69,.004,.026,'656360')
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
        bank=name=='SC | East hall frame | projecting blade banks'
        side=name and name.startswith('VC | Limestone |')
        belt=name=='SC | Concourse | projecting architectural belt'
        strip=name in ('SC | Concourse | ceiling lights behind glass',
                       'SC | Upper halls | ceiling lights behind glass')
        colonnade=name=='SC | West forecourt | slender colonnade'
        if not (name in cuts or bank or side or belt or strip or colonnade):continue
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
            if colonnade:
                # 0334-0336. Only the three end supports lie in the
                # parking recess. Carry them behind its stone lining.
                z[x>316.45]-=1.74
            elif strip:
                # 0254/0323. The rectangular loop was wider than both
                # curtain walls, so the fixtures floated outside the corner.
                limit=.94 if name.startswith('SC | Upper') else .92
                x[:]=302.45+(x-302.45)*.982
                z[:]=-28.15+(z+28.15)*limit
            elif name in cuts:
                # Do not leave folded caps from the two removed western bays.
                if name=='Rounded perimeter arcade':
                    x[:]=np.maximum(x,cuts[name])
                else:
                    x[x<cuts[name]]=219.81
            elif bank:
                x[:]=324.48+(x-324.48)*((357.8-324.48)/(366.83-324.48))
            elif side:
                # Recess only the last two limestone bays at the glazed corner.
                z[x<214.21]=np.minimum(136.11,z[x<214.21])
                x[z>129.55]=np.maximum(211.67,x[z>129.55])
            elif belt:
                # Clear the former horizontal fascia under the inclined gallery.
                z[x<254.45]=np.minimum(z[x<254.45],-10.18)
            p[:]=(w-origin)/scale
            attr['min']=p.min(axis=0).tolist()
            attr['max']=p.max(axis=0).tolist()


def athletics(S,put):
    s=S()
    a=Plane(s,225.46,-10,0,1)
    span=28.96
    def sill(t):return 5.26-4.07*t/span
    for i in range(20):
        u,v=span*i/20,span*(i+1)/20
        p,q=sill(u),sill(v)
        quad(s,'617e8e',[a.p(t,h,1.93) for t,h in [(u,p),(v,q),(v,8.8),(u,8.8)]],both=True)
        quad(s,'60676a',[a.p(t,h-.27,d) for t,h,d in
                [(u,p,2.06),(v,q,2.06),(v,q,-.14),(u,p,-.14)]],both=True)
        quad(s,'cccfc9',[a.p(t,h,d) for t,h,d in
                [(u,p,2.07),(v,q,2.07),(v,q-.27,2.07),(u,p-.27,2.07)]],both=True)
        a(u,(8.88+p)/2,1.997,.069,8.88-p,.144,STEEL)
        if i%2==0:a(u,p/2,.18,.32,p-.12,.35,DARK)
    a(span/2,8.884,1.41,span,.232,2.831,'cccfc9')
    for h in (6.76,8.61):a(span/2,h,2.025,span,.065,.093,STEEL)
    # Return the sloping sill around the west corner.
    b=Plane(s,224.61,-7.97,-1,0)
    curtain(b,-8.56,.84,17.12,12,[5.26,6.76,8.61,8.81])
    for h in (5.12,8.89):b(-8.55,h,.2,17.12,.277,1.7,STONE)
    for start in (11.66,15.91):
        for j in range(5):
            y=start+.345*j
            b(-9.32,y,.564,19.34,.112,1.61,'515960')
            b(-9.32,y,1.384,19.34,.059,.043,STEEL)
            a(-.465,y,1.657,3.57,.112,1.46,'515960')
            a(-.465,y,2.404,3.57,.059,.043,STEEL)
    put('fw68Gallery',s,238,-10,38)
    s=S()
    # Narrow coping and a dark upstand around the existing jet array.
    for q in (-1,1):
        box(s,'252c30',371.95,.137,-.32+q*3.57,13.99,.27,.152)
        box(s,'444e50',371.95,.28,-.32+q*3.57,14.06,.034,.216)
        box(s,'252c30',371.95+q*6.953,.137,-.32,.152,.27,6.991)
        box(s,'444e50',371.95+q*6.953,.28,-.32,.216,.034,6.937)
    put('fw68Basin',s,372,0,28)


def public(S,put):
    s=S()
    for x,z,nx,nz,u,w in ((211.36,136.27,-1,0,-3.355,6.71),(211.36,136.27,0,1,1.427,2.854)):
        a=Plane(s,x,z,nx,nz)
        curtain(a,u,.064,w,round(w/1.38),[.56,3.26,5.45,5.98])
        a(u,.549,.083,w,.091,.24,STONE)
    for i in range(3):
        box(s,'565e5c',216.99,.117+i*.13,140.112-i*.46,9.12,.042,.042)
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
    s=S()
    a=Plane(s,179.28,-10.52,0,1)
    for q in (-1,1):
        a(q*3.159,4.263,2.372,.566,8.276,2.401,STONE)
        a(q*2.878,4.263,1.586,.042,8.276,.146,DARK)
    a(0,8.321,2.36,6.899,.468,2.514,STONE)
    for j in range(13):a(0,8.068,1.569+j*.157,5.76,.053,.151,'a97d56')
    a(-8.2,22.699,2.592,59.86,.528,2.981,'d9d7ce')
    for q in (-1,1):a(-8.2+q*29.686,16.086,2.592,.49,12.729,2.981,'d9d7ce')
    put('fw68Portal',s,171,-9,28)
    s=S()
    for j in range(12):
        for k in range(5):
            box(s,'f4f4eb',119.4+(j+.5)*.876,10.254,-25.25+(k+.5)*2.21,.863,.034,2.195)
    put('fw68Link',s,124,-19,28)


def academic(S,put):
    s=S()
    box(s,WHITE,-58.71,19.961,7.89,1.84,.775,128.49)
    for i in range(17):
        z=-55.91+i*7.98
        box(s,'dddcd4',-65.481,19.608,z,11.85,.296,.388)
    # Continuous opal glazing above the transverse bars, below the open sky.
    for j in range(16):
        z=-55.91+(j+.5)*7.98
        box(s,'e2e6e6',-65.481,19.691,z,11.851,.042,7.978)
        for i in range(1,5):
            box(s,'757d7f',-65.481,19.598,z+(i-2.5)*1.596,11.85,.152,.103)
    for i in range(1,5):
        box(s,'a3aaa9',-59.585-2.37*i,19.646,7.89,.061,.052,127.63)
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
    athletics(S,put)
    public(S,put)
    academic(S,put)
