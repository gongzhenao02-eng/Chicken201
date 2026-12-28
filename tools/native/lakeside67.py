"""V58 volume 4. Survey planes: x east, z south. Local offsets in metres."""
from math import cos,sin,pi,hypot
from detail67 import Plane,box,tile,quad,joints,rail,curtain,blades,paving,STEEL,STONE,DARK,WHITE
from survey_parts52 import hedge
from west_axes import LANDINGS
from conference48 import RIVER,LAGOON,LOBBY


QUAY_CUT=1.29


def quay_joint(a,slot,step):
    # 4043, 4045, 4048. The screen runs across the joint. Behind it,
    # two stone cheeks turn back to the shadowed wall under the roof cut.
    left,right=slot-QUAY_CUT,slot
    pier_edge=slot-(step-min(step*.315,1.369))*.5
    for low,high in ((pier_edge,left),(right,slot+.218)):
        joints(a,(low+high)*.5,.056,.53,high-low,15.209,1.72,'c4bfb4',19)
    # The base storey projects farther than the upper cladding. Close
    # the plinth above its sill and take the joints around both returns.
    mid=(left+right)*.5
    joints(a,mid,.056,.34,right-left,4.72,1.56,'b1ab9f',6)
    joints(a,mid,4.776,-1.145,right-left,11.06,.155,'918e87',14)
    for j in range(6,19):
        y=.056+j*15.209/19
        for x in (left+.004,right-.004):
            a(x,y,-.3075,.012,.015,1.675,'948e82')
    return left,right


def waterside_bay(a,u,w,i):
    # The central pier reaches grade. The single light starts one panel above
    # its counterpart. A recessed slot separates it from the head course.
    pier=min(w*.315,1.369)
    joints(a,u,.056,.431,pier,14.72,.532,'cecabe',18)
    a(u,14.949,.282,pier,.319,.123,'4b4f4f')
    for q in (-1,1):
        width=(w-pier)*.5-.218
        x=u+q*(pier+width)*.5
        if i==2 and q==1:
            # This side of the bay is built with the recessed joint.
            continue
        if i==6 and q==1:
            # 4049. One narrow stacked light, then the limestone return
            # at the ramp. Keep the whole fold behind the horizontal rails.
            edge=u+pier*.5
            light=.74
            curtain(a,edge+light*.5,.235,light,1,
                    [.171,2.04,4.013,4.612,7.94,8.433,11.41,11.919,15.084],'848786')
            end=u+w*.5
            start=edge+light
            joints(a,(start+end)*.5,.056,.79,end-start,15.173,.94,'cecabe',19)
            continue
        sill=.789 if q==-1 else .171
        if q==-1:joints(a,x,.036,.399,width,.744,.395,'cbc8bc',1)
        curtain(a,x,.275,width,1 if q==-1 else 2,[sill,4.013,4.612,7.94,8.433,11.41,11.919,15.084],'8e928f')
        a(x+q*(width*.5-.046),7.683,.413,.064,14.817,.243,'464a49')
        if q==1:
            a(x,9.561,.521,.081,11.139,.338,'deddd4')
            a(x,2.101,.546,.089,3.914,.439,'d9d7d0')
            a(x,4.313,.361,width-.089,.432,.057,'3f494b')
        if q==-1:
            # E04. A sill only on the single light, with a metal reveal.
            # 4053. A graphite rib beside the single pane, not a new sash.
            a(x-width*.5-.054,7.898,.452,.142,14.331,.071,'434948')
            a(x,.801,.47,width+.041,.053,.344,'b9bbb7')
            if i==3:
                # An open high vent returns at the top hinge.
                for edge in (-1,1):
                    a.line('555c5b',(x+edge*width*.461,4.011,.385),
                           (x+edge*width*.461,3.293,.579),.019,6)
                quad(a.s,'456477',[a.p(x+side*width*.464,y,d) for side,y,d in
                     [(-1,3.293,.572),(1,3.293,.572),(1,4.01,.384),(-1,4.01,.384)]],both=True)
                a(x,3.29,.581,width*.928,.043,.06,'535759')
            for sign in (-1,1):
                a(x+sign*(width*.5-.035),2.405,.394,.048,3.229,.186,'495153')
            a(x,4.303,.337,width-.069,.471,.043,'303c43')
            if i%3!=0:
                for j in range(9):
                    a(x+width*(j-4)/10.4,13.661,.343,width/12,2.59,.027,'495356' if j%2 else '44494c')
    x=u-w*.5
    a(x,7.944,1.014,.099,14.866,.151,'d1d3cf')
    for y in (4.704,8.251,11.756):
        a(x,y,.659,.097,.111,.687,'a2a6a3')
        a(x,y-.071,.528,.211,.202,.134,'565e5e')
        a(u,y-.073,.981,w-.011,.046,.209,'818689')
        a(x+.413,y,.569,.053,.089,.864,'a8acaa')
    cut=QUAY_CUT if i==2 else 0
    a(u-cut*.5,15.231,.644,w-cut-.017,.067,.656,'45494a')


def west_bay(a,u,w,j,wing):
    # Two lights are separated by a granite strip in alternate bays.
    # The other bays have continuous glazing with a narrow central fin.
    low=wing==-1
    top=13.173 if low else 15.842
    pair=(j+wing)%2==1
    width=w*(.661 if pair else .546)
    sill=1.113 if pair else .242
    stone='c9c4b9' if j%3 else 'd1cbbc'
    if low:levels=[sill,3.146,3.486,6.518,6.774,9.779,10.102,11.272,top]
    else:levels=[sill,3.8,4.339,7.743,8.126,11.694,12.198,13.795,top]
    a(u,top*.5,.143,w-.003,top,.268,'4c4c45')
    if pair:
        joints(a,u,.064,1.008,width,sill-.064,.793,stone,1,2)
    curtain(a,u,.497,width,2,levels,'898f8d')
    # Wrap the returns into the recessed dark window. Give each jamb
    # a deep shadow on its glass side and a slim metal inner bead.
    cheek=(w-width)*.5
    for side in (-1,1):
        x=u+side*(width+cheek)*.5
        joints(a,x,.021,1.001,cheek-.004,top-.021,.89,stone,14 if low else 18)
        a(u+side*(width*.5-.013),(top+sill)*.5,.757,.032,top-sill,.479,'8c887f')
        a(u+side*(width*.5-.047),(top+sill)*.5,.602,.039,top-sill,.102,'c9ccc6')
    if pair:
        joints(a,u,sill,.863,.826,top-sill,.427,'484946',14 if low else 17)
        for q in (-1,1):
            a(u+q*.439,(top+sill)*.5,.758,.047,top-sill,.375,'aaafa7')
            a(u+q*(width+.824)*.25,top-1.328,.624,(width-.823)*.5,.052,.095,'c3c3bc')
        a(u,top-.164,.861,width+.039,.328,.444,stone)
        a(u,top-.341,.753,width,.026,.394,'646059')
    else:
        a(u,top*.5,1.058,.141,top-.084,.417,WHITE)
        a(u,top-.341,.624,width,.682,.102,'333c3d')
    if (j+2*wing)%4 in (1,3):
        # Each folded curtain stops within its metal return.
        h=(1.079 if j%2 else 2.022)*(.839 if low else 1.)
        left=.432 if pair else .094
        width0=(.5*width-left-.058)/13
        for t in range(13):
            a(u+left+(t+.5)*width0,(6.507 if low else 7.686)-h*.5,.539,width0-.005,h,.016,
              ('8e9b8f','767f75','94a097')[t%3])
    from water_detail80 import west_vent
    west_vent(a,u,w,j,wing)
    # The final blade and the three rails end one bay before the lobby.
    stop=wing==0 and j==1
    if stop:
        a(u+.16,top*.54,.805,.407,top*.889,.193,'434542')
        # Hinged transom, only at the return directly beside the lobby.
        if wing==0:
            for q in (-1,1):
                a.line('606767',(u-.991+.374*q,top-.452,.571),
                       (u-.991+.374*q,top-1.293,.852),.022,7)
            quad(a.s,'516b76',[a.p(u-.991+.371*q,h,d) for q,h,d in
                 ((-1,top-1.292,.849),(1,top-1.292,.849),(1,top-.454,.568),(-1,top-.454,.568))],both=True)
            a(u-.991,top-1.29,.859,.771,.041,.058,'4d5251')
    else:
        for h in ((3.349,6.649,9.912) if low else (4.141,8.046,12.143)):
            a(u,h,1.357,w+.012,.134,.214,'e5e4db')
            for x in (-.866,.866):a(u+x,h-.004,.892,.071,.122,.916,'888d8b')
        post=9.982 if low else 12.213
        if not pair:a(u,.5*post+.036,1.344,.121,post-.072,.289,'e6e4df')
    if wing==0 and j==0:a(u+w*.5,6.157,1.377,.116,12.092,.163,WHITE)
    # Offset parapet and drip groove, no low white beam.
    cap=.448 if low else .638
    joints(a,u,top-.014,1.387,w-.004,cap,1.774,'cbc8bf',2,2)
    a(u,top-.027,.97,w,.063,.844,'605e57')
    if j%3==1:
        for i in range(4):
            h=.127+.063*cos(11*i+wing)
            a(u+.028*i,top+cap-.023-.5*h,1.395,.01+.006*i,h,.007,'b2a897')
    a(u,.119,.816,w,.211,.472,'464845')


def convention(S,put):
    from west69 import footways
    footways(S,put)
    for k,(z1,z2) in enumerate(((-9.734,1.79),(3.819,20.934),(22.45,35.36),(36.65,50.936))):
        s=S()
        z=(z1+z2)*.5
        a=Plane(s,LAGOON+RIVER*z,z,1,-RIVER)
        span=(z2-z1)*hypot(1,RIVER)
        # The back row runs past the trees. The front row is broken
        # for each seat, plaque, rail and ramp exit in lakeside69.
        b=S()
        t=Plane(b,a.x,z,1,-RIVER)
        hedge(b,t.p(-span/2,0,.796)[::2],t.p(span/2,0,.796)[::2],.547,.864,k+1190)
        put('fw69BackHedge'+str(k),b,a.x,z,51)
        for j in range(18):
            a(span*((j+.5)/18-.5),.049,3.719,span/18-.009,.019,1.69,'a9a89f')
        a(0,.048,2.748,span,.022,.146,'585950')
        put('fw67Lakeside'+str(k),s,a.x,z,28)
    s=S()
    a=Plane(s,LAGOON+RIVER*21.86,21.86,1,-RIVER)
    blades(a,-.908,1.582,1.159,1.118,.267,1195)
    blades(a,.933,1.311,.679,.585,.153,1196)
    a(0,.048,2.748,1.917,.022,.146,'585950')
    from random import Random
    r=Random(4059)
    a(0,.021,1.636,2.559,.092,2.094,'4e402d')
    for j in range(232):
        u=r.uniform(-1.402,1.268)
        d=r.uniform(.861,2.613)
        if abs(u+.378)<.434 and 1.265<d<1.98:continue
        for k in range(6):
            t=j*2.398+k*1.046
            h=.032+.117*r.random()*(.94+.34*cos(5*u+d))
            s.leaf(r.choice(('565e29','7f7b31','8d8236','474d29','645f2e')),
                   a.p(u,.071,d),t,.106+.083*r.random(),h,.019,.023)
    for i in range(217):
        s.leaf(r.choice(('916845','816535','987b47','b59452','705639')),
               a.p(r.uniform(-1.268,1.268),.081+r.random()*.014,2.568+r.uniform(-.51,.59)*r.random()**2),
               i*1.113,.079,.017,.031)
    from water_detail80 import underplant
    underplant(a)
    put('fw67GrassSign',s,a.x,a.z,51)
    from lakeside69 import beds
    beds(S,put)
    s=S()
    a=Plane(s,-224.28,54.18,0,-1)
    for u in (-1.71,1.71):
        for j in range(4):
            h=.117*(4-j)
            a(u,h*.5,1.68+j*.25,.264,h,.25,'b5b5ac')
            a(u,h-.006,1.68+j*.25,.266,.027,.242,'cecebf')
        a(u,.231,.828,.263,.462,1.473,'b5b5ac')
    curtain(a,3.789,.559,1.619,2,[.23,4.439,9.953,15.057])
    s.disk('9fa19f',-227.48,4.739,53.13,.251,.072,n=24)
    for j in range(13):
        u=2.284+.176*sin(j*4.193)
        d=1.85+j*.092
        y=.383+.051*cos(j)
        a.line('60623e',(u-.044,.046,d),(u,y,d),.009,5)
        for k in range(8):
            s.leaf(('515e37','616c3f','3f512d')[k%3],a.p(u,.046,d),2.399*k+j,.112,.221+.142*cos(k*.44),.032)
        s.blob('a4525b',a.p(u,y,d),(.051,.036,.045),6,3)
    from water_detail80 import gallery_rail
    gallery_rail(s)
    put('fw67GalleryEnd',s,-224,53,38)
    s=S()
    from trellis69 import floor
    floor(s)
    put('fw67TrellisFloor',s,-302,-59,28)


def east_return(s):
    # Join the front of the first planter to the actual terrace edge.
    # Keep the original roots, braces and the through-stair on the north.
    from waters64 import WELL_X,WELL_Z,QUAY_EDGE
    start=WELL_X+1.836
    span=QUAY_EDGE-start
    centre=start+span/2
    box(s,'50492d',centre,.369,WELL_Z,span,.448,3.861)
    for q in (-1,1):
        for i in range(6):
            x=start+span*(i+.5)/6
            box(s,'b5b1a3',x,.418,WELL_Z+q*1.97,span/6-.009,.539,.144)
            box(s,'d1cec2',x,.692,WELL_Z+q*1.97,span/6-.008,.056,.169)
        for j in range(7):
            box(s,'74695a',QUAY_EDGE-.19,.041+.037*j,WELL_Z+q*2.045,.417,.034,.014)


def wells(S,put):
    for q in (-1,1):
        s=S()
        x=-211.535+q*5.115
        from waters64 import QUAY_EDGE,WELL_Z
        for z in (-46.65,-55.1):
            a=Plane(s,x,z,q,0)
            water=q==1 and z==WELL_Z
            if water:
                east_return(s)
                a=Plane(s,QUAY_EDGE-2.16,z,1,0)
            # Outer face is wet. Leave the stair returns flat.
            for j in range(5):
                u=(j-2)*.776
                a(u,.04,2.049,.772,1.262,.244,'8c8b81')
                for i in range(13):
                    a(u,.594-i*.069,2.189,.761,.047,.044,'928f83' if i<8 else '5e584c')
                h=(.394 if water else .244)+.101*cos(j*3.1+q)
                a(u,h*.5-.267,2.221,.76,h,.024,'504737')
                for m in range(6):
                    rise=.071+.04*sin(m*3.78+j*.92)
                    a(u+(m-2.5)*.121,h-.278+rise/2,2.235,.119,rise,.009,'645948')
                a(u,.625,2.181,.766,.032,.113,'615e58')
                a(u,.681,2.074,.768,.065,.398,'c6c3ba')
            a=Plane(s,x,z,q,0)
            for j in range(4):
                box(s,'8c8981',x-q*1.664,.454,z-1.254+j*.837,.096,.417,.828)
            # Solid returns on the outer short edge. The two stair sides
            # and the staggered coping are authored in pool_corner.
            side=1 if z>-51 else -1
            for j in range(4):
                box(s,'b6b0a4',x-1.5+j,.455,z+side*1.994,.992,.492,.122)
                box(s,'c7c2b6',x-1.5+j,.703,z+side*1.984,.993,.061,.178)
        put('fw67Wells'+str(q),s,x,-51,28)
    from bridge69 import lights
    s=lights(S)
    put('fw67QuayCaps',s,-200,-21)


def install(S,put):
    from basin69 import wing
    wing(S,put)
    convention(S,put)
    wells(S,put)
    from meridian69 import avenue
    avenue(S,put)
