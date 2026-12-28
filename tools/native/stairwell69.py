"""North stairwells of D and H, photos 3772–76 and Lobbies/H.
Distances along the normal increase towards the street. Each threshold,
step, side light and hand plate uses the same survey point as the door.
The two elevations are handed, including the stair visible through them.
"""
from math import cos, sin

from survey_parts52 import Plane, joints, hedge, quad
from panels52 import glass
from wayfinding67 import text
from study69 import add_tree, OCHRE

# x, z, stair side as seen from the road, width of one glazed bay,
# height of the apron, rise, end of landing, going, end of paved walk.
H=(86.647,-214.392,-1,1.536,.046,.122,1.671,.329,7.426)
D=(205.496,-224.386,1,1.574,.113,.126,1.664,.322,3.512)
STEPS=4
RECESS='4a4c4c'


def height(site,d):
    _,_,_,_,base,rise,top,going,_=site
    return base+rise*max(0,min(STEPS,STEPS-int((d-top)//going)))


def heights(grid):
    for site in (D,H):
        x,z,_,pitch,_,_,_,_,end=site
        for i in range(round((x-pitch)*4),round((x+pitch)*4)+1):
            for j in range(round((z-end)*4),round((z-.328)*4)+1):
                d=z-j*.25
                if abs(x-i*.25)<pitch and .163<d<end+.062:
                    grid[i*8192+j]=round(height(site,d)*1000)


def blocks(mask,x,z):
    for cx,cz,side,w,_,_,_,_,end in (D,H):
        d=cz-z
        # Keep the navigation trigger and the full tread clear. A
        # continuous approach is flanked by two distinct planted strips.
        mask[(abs(x-cx)<w-.153)&(d>.478)&(d<end+.185)]=1
        mask[(abs(x-cx)>w-.157)&(abs(x-cx)<5.902)&(d>.003)&(d<(3.43 if side>0 else 3.865))]=0
    for x0,z0 in ((89.816,-217.41),(84.082,-217.219)):
        mask[(x-x0)**2+(z-z0)**2<.426**2]=0


def surfaces(lawn,street,uv):
    for u,v in ((-227.91,-214.294),(-209.89,-192.073)):
        for pen in (lawn,street):
            pen.rectangle((uv(149.986,u),uv(158.601,v)),255 if pen is lawn else 0)
    for cx,cz,side,w,_,_,_,_,end in (D,H):
        for pen in (street,lawn):
            pen.rectangle((uv(cx-6.03,cz-(3.454 if side>0 else 4.007)),uv(cx+6.038,cz-.05)),255 if pen is lawn else 0)
            pen.rectangle((uv(cx-w,cz-end),uv(cx+w,cz+.04)),0)
    # The short return continues to the existing northern pedestrian
    # strip. Keep the grass between the strip and the campus loop.
    street.rectangle((uv(75.732,-221.55),uv(96.9,-218.319)),0)
    lawn.rectangle((uv(75.732,-221.55),uv(96.9,-218.319)),0)


def flight(a,site):
    _,_,_,w,base,_,top,going,end=site
    # One solid plinth below each tread. No diagonal faces or second
    # platform crossing a nose. The adjoining walkway ends at the toe.
    from detail67 import register_walk
    x,z=site[:2]
    register_walk(x,z-end*.5,0,-1,2*w,end)
    toe=top+STEPS*going
    h=height(site,.31)
    a(0,h*.5,top*.5-.08,2*w,h,top+.16,'a3a49f')
    for i in range(STEPS):
        d=top+going*(i+.5)
        h=height(site,d)
        a(0,h*.5,d,2*w,h,going,'b9bab6')
        a(0,h-.037,d+going*.5,2*w,.019,.009,'646968')
        for u in (-w*.34,w*.34):a(u,h+.001,d,.011,.005,going-.003,'797a72')
        for t in (.044,.073,.102):
            a(0,h+.002,d+going*.5-t,2*w-.046,.004,.01,'898984')
    # One riser above the brick apron, not a second platform.
    a(0,base*.5,(toe+end)/2,2*w,base,end-toe,'76706b' if site==D else '918f86')
    if site==D:
        n=4
        for j in range(n):
            for k in range(8):
                u=2*w*((k+.5)/8-.5)
                a(u,base+.001,toe+(j+.5)*(end-toe)/n,2*w/8-.008,.007,(end-toe)/n-.006,
                  ('83756c','7c6e67','736862','87776c')[(k*3+j)%4])
        a(0,base+.006,end-.019,w*2,.011,.042,'cac8bf')
    else:
        for j in range(7):
            for k in range(3):
                a(2*w*(k-1)/3,base+.002,toe+(j+.5)*(end-toe)/7,2*w/3-.012,.008,
                  (end-toe)/7-.009,('bcbab4','c4c2bc','b9b8b1')[(j+2*k)%3])


def stair_profile(a,w,h,top):
    # 3772, 3774, 3777. A shallow section behind the street pane, in
    # front of the existing building shell. No landing or portal in play.
    a(3*w,(top+h)/2,.106,4*w,top-h,.049,'384246')
    a(0,(top+3.798)/2,.106,2*w,top-3.798,.049,'384246')
    for level,ceiling in zip((h,4.72,8.82,12.92,17.02),(4.72,8.82,12.92,17.02,top)):
        mid=(level+ceiling)/2
        for y0,y1,d in ((mid,level,.242),(mid,ceiling,.165)):
            x0,x1=1.85*w,4.13*w
            quad(a.s,'b6bab5',[a.p(x,y,d) for x,y in
                ((x0,y0),(x1,y1),(x1,y1-.31),(x0,y0-.31))],both=True)
            a.line('727d7b',(x0,y0,d),(x1,y1,d),.033,6)
            if max(y0,y1)+.87>top:continue
            for j in range(5):
                t=j/4
                x=x0+(x1-x0)*t
                y=y0+(y1-y0)*t
                a(x,y+.42,d,.028,.84,.032,'838b8a')
            a.line('afb6b5',(x0,y0+.84,d),(x1,y1+.84,d),.028,6)
        a(1.425*w,mid-.155,.199,.85*w,.31,.116,'b6bab5')
        a(4.565*w,level-.155,.199,.87*w,.31,.116,'b6bab5')


def wall(a,site):
    _,_,s,w,_,_,_,_,_=site
    h=height(site,1.)
    base,top=.117,21.08
    head=3.798
    # Six glazed bays with two above the portal. A strip of stone fills
    # the remaining full-height wing. The cover, both returns and the
    # underside meet the opaque roof edge.
    centre=s*2*w
    blank=3.718 if s>0 else 2.796
    shell='d7d5ce'
    joints(a,centre,top+.034,.406,6*w+.076,23.065-top-.034,.656,shell,3,7)
    joints(a,s*(5*w+blank/2),.032,.407,blank,23.033,.779,shell,29,4 if s>0 else 3)
    a(-s*(w+.029),11.523,-.337,.094,23.016,1.475,'a5a7a2')
    a(centre,23.079,-.062,6*w+.119,.061,.981,'b5b5b0')
    levels=(head,6.437,9.091,11.736,14.302,16.676,18.94,top)
    if site==D:stair_profile(a,w,h,top)
    for j in range(7):
        u=s*(j-1)*w
        foot=head if j<2 else base
        a(u,(foot+top)/2,.346,.054,top-foot,.139,'333c3f')
        a(u,(foot+top)/2,.423,.042,top-foot,.036,'a2adad')
        if j==6:break
        stops=levels if j<2 else (base,*levels)
        for t,b in zip(stops,stops[1:]):
            mid=u+s*w/2
            if site!=D:
                a(mid,(b+t)/2,.339,w-.039,b-t-.018,.043,'638290')
            a(mid,b,.377,w-.038,.038,.055,'3b4a4e')
        if j>=2:a(u+s*w/2,.094,.324,w,.184,.159,'616762')
    # Slender, one-piece brushed header. The ceiling plate sits flush
    # under the return, with no decorative spots on either end.
    width=2*w-.508
    front=1.322
    back=.227
    lintel=head-.282
    for q in (-1,1):
        a(q*(w-.126),(h+lintel)*.5,(front+back)*.5,.252,lintel-h,front-back,RECESS)
        a(q*(w-.126),(h+lintel)*.5,front,.255,lintel-h,.052,'696969')
        a(q*(width/2+.018),(h+lintel)*.5,.827,.039,lintel-h,.923,'3a3d3d')
    a(0,head-.141,(front+back)*.5,2*w,.282,front-back,'626362')
    a(0,head-.266,.818,width-.034,.036,.938,'36393a')
    for r,y,c in ((.152,lintel-.014,'5d5d55'),(.125,lintel-.036,'ebe6d6')):
        a.s.disk(c,*a.p(0,y,.893),r,.022,n=20)
    a(0,(lintel+h)*.5,.196,width+.018,lintel-h,.064,'242728')
    glass(a,'corner' if s>0 else 'pair',width-.032,h+.025,h+2.487,lintel-.048,.316)
    a(0,h+.009,.963,1.89,.018,1.062,'4d4c49')
    # Distinct rubber inserts sit above the mat. The original very
    # fine lines formed a moving chevron a few metres from the doors.
    for j in range(12):a(0,h+.022,.496+.086*j,1.883,.008,.034,'3b3a37')


def entry(a,i):
    site=H if i==34 else D
    flight(a,site)
    wall(a,site)

def plate(a,i):
    # Name on the folded edge. The face pointing up the path is narrow.
    u,d=(2.08,3.128) if i==38 else (-2.17,3.416)
    a(u,.877,d,.42,1.754,.147,'4e504d')
    a(u,.942,d+.079,.395,1.621,.025,'6e706d')
    a(u,.097,d,.471,.186,.192,'616360')
    a(u,1.719,d,.527,.174,.192,'696965')
    a(u+.188,.862,d+.089,.029,1.584,.022,'19365b')
    text(a,u+.065,.819,d+.094,'UNDERGRADUATE RESIDENCE',1.341,.069,'1d3653',True)
    text(a,u-.081,1.433,d+.095,'D' if i==38 else 'H',.146,.178,'1a3451')


def planting(S,put,flat):
    # 3774. Continue the same transparent sheet above D's doorway.
    # Leave the street-level door, surrounds and H on their own finishes.
    x,z,_,w,*_=D
    pane=S()
    a=Plane(pane,x,z,0,-1)
    quad(pane,'9badb6',[a.p(u,y,.344) for u,y in
         ((w,.117),(5*w,.117),(5*w,21.08),(w,21.08))])
    quad(pane,'9badb6',[a.p(u,y,.344) for u,y in
         ((-w,3.798),(w,3.798),(w,21.08),(-w,21.08))])
    put('fw67GuardAtriumStairD',pane,x,z,38)
    for kind in ('fwRedApron','fwRedEntryDrain','fwRedEntryCanopy'):
        if kind in flat:flat[kind][:]=[p for p in flat[kind] if not (82<p[0]<90 and p[2]<-210)]
    for kind in ('canopy0','fwLime','fwFineTree','fw50Wash'):
        flat[kind][:]=[p for p in flat[kind] if not (81<p[0]<91 and -221.3<p[2]<-219.)]
    for x,z,k,t in ((89.816,-217.41,1.079,2.18),(84.082,-217.219,.756,5.214)):
        add_tree(flat,0,x,z,k,t,'fw50Wash')
    for site in (H,D):
        s=S()
        cx,cz,side,w,base,_,_,_,end=site
        a=Plane(s,cx,cz,0,-1)
        for q in (-1,1):
            # Soil stops before the final open strip. The planting beside
            # the three joints of the tread hides the outer cheek.
            width=3.87 if side<0 else 1.961
            length=3.627 if side<0 else 3.262
            u=q*(w+width*.5+.003)
            a(u,.034,length*.5+.197,width,.066,length,'534337')
            for j in range(6):
                z=.755+j*.491
                k=.983 if j<3 else .71
                a(q*(w+.193),.079,z,.361,.044,.51,'504130')
                for t in range(10):
                    angle=t*2.4
                    s.leaf('526137',a.p(q*(w+.178+.061*sin(angle)),.098,z+.176*cos(angle)),
                           angle,.189,.221*k,.019,.063)
            if side<0:
                hedge(s,a.p(q*(w+.31),0,3.52)[::2],a.p(q*(w+width-.19),0,3.52)[::2],
                      .676,.646,3810+q,('343b29','4e562d','666631','384323','55612d','485626'))
                hedge(s,a.p(q*(w+.567),0,.578)[::2],a.p(q*(w+.567),0,3.14)[::2],
                      .644,.637,3803+q,OCHRE)
        if side>0:
            from north69 import foliage
            water_point(s)
            foliage(s,207.205,209.379,3772)
            # Two unequal pockets wrap around the stair cheek. A break
            # in front of the end plate keeps the upright lettering clear.
            hedge(s,(203.552,-224.971),(203.552,-226.937),.659,.689,3776,OCHRE)
            hedge(s,(207.584,-225.007),(207.584,-226.795),.763,.802,3774,OCHRE)
        put('fw69StairBeds'+('D' if site==D else 'H'),s,cx,cz,51)


def street_light(S):
    # White pole and side-hung fabric next to the stair, IMG_3772/3.
    # Use just the school mark in the colour bands, no photo or slogan.
    from wayfinding67 import logo
    s=S()
    s.disk('e7e6e0',0,3.338,0,.104,6.676,.068,n=14)
    s.disk('babbb4',0,.071,0,.124,.142,n=12)
    s.reed('dbdbd8',(0,6.592,0),(0,6.775,-.866),.046,9)
    a=Plane(s,0,0,0,-1)
    a(0,6.771,.928,.211,.07,.752,'b3b8b6')
    a(0,6.732,.931,.165,.012,.573,'f8f0db')
    for y in (2.916,4.647):
        s.disk('a2a393',0,y,0,.108,.041,n=12)
        a(.389,y,0,.894,.018,.025,'b0b1a9')
        a(.132,y,0,.104,.055,.065,'8e928d')
    a(.483,3.773,.001,.614,1.688,.023,'f2f0e6')
    a(.483,4.32,.001,.614,.602,.028,'303547')
    a(.483,3.052,.001,.614,.243,.028,'213a61')
    for nz in (-1,1):
        a=Plane(s,-.483,0,0,nz)
        logo(a,0,4.301,.023,.411,True)
        text(a,0,3.746,.021,'DKU',.389,.136,'183551')
        text(a,0,3.039,.023,'Duke Kunshan University',.514,.048)
    return s


def west_planting(S,put,flat):
    # Looking back from the grey spine, 3797 and 3801–04: two staggered
    # greens and the gap for the side entrance. The inclined soil meets
    # the outside of the gallery. Nothing projects onto the crossing.
    from survey_parts52 import box,quad
    from random import Random
    from north69 import west_grade
    rng=Random(3801)
    s=S()
    for tag in ('v38Ground','fw43Root1','v38Hedge'):
        flat[tag][:]=[r for r in flat[tag] if not (150.05<r[0]<158.44 and -227.9<r[2]<-192)]
    for x,z,k,t in ((151.61,-223.14,1.104,1.28),(151.59,-217.385,.952,4.36),
                    (156.14,-225.76,.641,2.338),(153.21,-205.795,.97,3.267)):
        add_tree(flat,0,x,z,k,t,'fwLime' if k>.7 else 'fw50Wash')
    for i,(l,r) in enumerate(((-227.859,-214.317),(-209.83,-192.244))):
        h=.666 if i==0 else .507
        for j in range(2):
            x=153.436+1.352*j
            if i and j:x+=.944
            hedge(s,(x,l+1.402),(x,r-.224),.981,h-.17*j,3801+j+8*i,OCHRE)
    # Grade bends with the edge of the turning walk, then flattens.
    def y(z):
        if z<-225.08:return max(.053,.109+.556*(z+227.898)/2.818)
        return west_grade(z)
    for i in range(36):
        l=-227.894+i*.376
        r=l+.376
        quad(s,'6f694b',[(154.811,.036,l),(154.811,.036,r),(158.584,y(r),r),
                          (158.584,y(l),l)],both=True)
        for j in range(37):
            k=rng.uniform(.004,.996)
            x=154.816+k*3.751
            z=rng.uniform(l,r)
            h=.036+(y(z)-.036)*k
            for m in range(3):
                s.leaf(rng.choice(('5e633a','625831','8d7c4b','6a7137')),
                       (x,h,z),rng.random()*6.28,.095,rng.uniform(.031,.108),.019,.019)
    # Back row seen between the two whitewashed trunks.
    for j in range(9):
        z=-223.853+.945*j
        h=.748+.146*sin(4.21*j)+y(z)*.52
        s.blob(('3d4a2a','494e28','4b5634')[j%3],(156.844,h,z),(.798,h*.78,.791),9,6)
    put('fw69WestBankD',s,155.,-215.,51)


def water_point(s):
    # 3776. Below the foliage line with a small red and white marker.
    from survey_parts52 import box
    x,z=200.993,-227.107
    s.disk('af3033',x,.354,z,.146,.506,n=13)
    s.disk('8c212a',x,.611,z,.161,.053,n=12)
    s.blob('b22a30',(x,.63,z),(.139,.086,.139),11,5)
    s.reed('ac2732',(x-.177,.537,z),(x+.177,.537,z),.068,9)
    b=Plane(s,x-.189,z+.1,0,-1)
    b(0,.579,0,.024,.911,.024,'605b52')
    b(0,.914,0,.389,.252,.026,'bd2e33')
    b(-.094,.895,.016,.039,.103,.008,'e7e9de')
    b(-.094,.895,.016,.101,.038,.008,'e7e9de')
    b(.068,.928,.017,.087,.013,.007,'e7e9de')
    b(.068,.872,.017,.108,.015,.007,'e7e9de')
