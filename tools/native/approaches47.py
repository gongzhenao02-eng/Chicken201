"""Site-specific entrance details. Z runs south. Measurements are estimates.
Use shared geometry for Godot and Web. No photo is included in the game."""
import math
from fieldwork import box,tile,quad
from court47 import SILVER, MILK, STONE, IRON, BLACK

def directory(s,x,y,z,word,east=False,lower='BUILDING',west=False):
    # Two posts, a thin white rule and real vector lettering. The camera
    # looks towards -X at AB and towards -Z at IB.
    from lakeshore42 import ALPHA
    letters=dict(ALPHA,F='k04:ad',B='k0139da:adjnk',U='0flo94',G='415flondc',M='k0c4o')
    def p(u,h,d):
        if west:return (x-d,y+h,z+u)
        return (x+d,y+h,z-u) if east else (x+u,y+h,z+d)
    def b(c,u,h,d,w,v,t):
        box(s,c,*p(u,h,d),t if east else w,v,w if east else t)
    for a in (-1,1):
        b('392f2e',a*.939,.978,0,.087,1.912,.123)
        b('d5d5cb',a*.883,1.258,.076,.013,1.316,.009)
        b('d5d5cb',0,1.258+.656*a,.076,1.781,.013,.009)
    b('162944',0,1.258,.01,1.817,1.331,.123)
    quad(s,MILK,[p(-.109,1.659,.083),p(-.011,1.815,.083),p(.009,1.815,.083),p(.109,1.659,.083)],1.,True)
    for i in range(6):b('d5d5cb',.031*(i-2.5),1.622,.083,.014,.047,.004)
    b(MILK,0,1.572,.083,.212,.014,.005)
    for line,h in [(word,1.423),(lower,1.208)]:
        for k,char in enumerate(line):
            def point(c,dx,dy):
                a=int(c,36)
                return p((k-(len(line)-1)*.5)*.146+(a%5-2)*.0245+dx,h-.034*(a//5)+dy,.085)
            for stroke in letters[char].split(':'):
                for a,r in zip(stroke,stroke[1:]):
                    v,t=int(a,36),int(r,36)
                    u=(v%5-t%5)*.0245
                    w=(t//5-v//5)*.034
                    f=.0115/math.hypot(u,w)
                    quad(s,'fff9e6',[point(g,a1*w*f,-a1*u*f)for g,a1 in
                                      [(a,-1),(a,1),(r,1),(r,-1)]],1.15,True)
    b(MILK,0,.925,.083,.385,.01,.005)

def innovation(s):
    # 4977-4983. Portal, stair nosings, recessed granite mat, twin handrails,
    # planting wall and the stanchions under the right hand side of the eaves.
    x=-149.547
    box(s,'a39e94',x,.326,152.08,11.91,.653,5.387)
    tile(s,'b4b1a6',x,.671,152.08,11.91,5.387)
    for j in range(-7,8):tile(s,'888a83',x+j*.798,.674,152.08,.009,5.376)
    for j in range(1,10):tile(s,'888a83',x,.674,149.386+j*.538,11.91,.008)
    box(s,'231f1d',x,.685,151.384,9.594,.018,1.68)
    for j in range(28):tile(s,'332f2a',x,.696,150.574+j*.06,9.55,.018)
    # The stair itself stops at 157.47. Seven courses reach the plaza,
    # covering the complete lawn seam in the south approach.
    from detail67 import Plane,paving
    paving(Plane(s,x,157.47,0,1),0,2.051,11.86,4.102,.04,.913,.586,c='aaa9a4')
    for i in range(6):
        z=154.77+(i+.5)*.45
        y=.68-.106*(i+1)
        box(s,'8f918b',x,y/2,z,11.93,y,.449)
        box(s,'9e9f9b',x,y+.052,z-.221,11.928,.104,.015)
        box(s,'c0bbb1',x,y+.102,z-.21,11.94,.024,.047)
        box(s,'545957',x,y+.077,z-.212,11.923,.018,.025)
        for j in range(-4,5):
            tile(s,'565852',x+1.272*j,y+.003,z,.014,.437)
            if j%2==0:
                box(s,IRON,x+1.272*j,y+.045,z-.214,.236,.061,.014)
                box(s,'ffdfaf',x+1.272*j,y+.056,z-.201,.185,.022,.014)
    for sign in (-1,1):
        for dx in (4.79,5.86):
            u=x+sign*dx
            for t in (-.89,0,1.35,2.7):
                v=.68-.636*max(0,t)/2.7
                s.reed(SILVER,(u,v-.021,154.77+t),(u,v+.879,154.77+t),.019,7)
                s.disk(IRON,u,v+.014,154.77+t,.059,.021,n=9)
            path=[(153.77,1.395),(153.77,1.518),(153.81,1.556),(154.79,1.556),
                  (157.47,.915),(157.73,.915),(157.78,.887),(157.78,.762)]
            for (z,h),(v,k) in zip(path,path[1:]):
                s.reed('c2caca',(u,h,z),(u,k,v),.029,9)
    for u,z,w,d in [(-155.77,153.82,.34,8.47),(-158.086,155.61,4.61,.32)]:
        box(s,'aaa8a0',u,.375,z,w,.75,d)
        box(s,'c7c7bd',u,.76,z,w+.033,.059,d+.034)
        for k in range(6):box(s,'7c8281',u,.104+k*.106,z,w+.014,.009,d+.014)
    for j in range(2):
        for u in (-139.26,-137.93,-136.60):
            s.disk(BLACK,u,.075,152.98+j*.94,.196,.043,n=13)
            s.disk(BLACK,u,.519,152.98+j*.94,.037,.884,n=8)
            s.disk(SILVER,u,.947,152.98+j*.94,.054,.117,n=8)
        box(s,'1a3761',-137.93,.871,152.98+j*.94,2.656,.063,.023)
    # 4980 shows the round corner column and an unbroken timber soffit.
    for u in (-157.753,-141.061):
        s.disk('989d96',u,2.29,152.618,.363,4.58,n=23)
        s.disk('595e5a',u,4.54,152.618,.374,.114,n=23)
    for u,width in [(-139.195,9.078),(-157.198,4.088)]:
        box(s,'969893',u,4.69,151.99,width,.268,5.12)
        box(s,'d4d0c6',u,4.819,154.59,width,.535,.172)
        for k in (-1,1):
            box(s,'d5d2cc',u+k*(width/2-.05),4.823,152.02,.101,.531,5.219)
        for i in range(23):
            box(s,'976044' if i%3 else '925a3e',u,4.522,149.54+.2174*i,width,.061,.212)
        for j in range(round(width/2.4)):
            s.disk('ffe4af',u-width/2+1.12+2.4*j,4.479,153.69,.093,.032,n=10)
    directory(s,-157.851,.038,157.734,'INNOVATION')

def mat(s,x,z,w,d,h=.081):
    box(s,'2d3334',x,h-.017,z,w,.034,d)
    for j in range(16):tile(s,'454b4b',x,h+.003,z+d*((j+.5)/16-.5),w-.07,.019)
    for i in (-1,1):box(s,SILVER,x+i*w*.5,h,z,.036,.026,d)

def west(s):
    # 025, 028, 5028: chairs on paving, planter cutouts off the walking axis.
    # V49 supplies the lobby and the paving. Keep the actual folding chairs.
    for v in [15.7,27.72]:
        u=-116.10
        s.disk('34584b',u,.792,v,.483,.039,n=19)
        for a in (0.,1.57):
            for sign in (-1,1):
                dx=.303*math.cos(a)*sign
                dz=.303*math.sin(a)*sign
                s.reed('365346',(u+dx,.067,v+dz),(u-dx,.781,v-dz),.021,6)
        for a in (.28,2.52,4.37):
            def seat(t,y,b):
                return (u+math.cos(a)*(.858+b)-math.sin(a)*t,y,v+math.cos(a)*t+math.sin(a)*(.858+b))
            for h,b in [(.483,-.133),(.484,-.023),(.485,.087),(.489,.186),(.784,.242),(.90,.278)]:
                s.reed('365847',seat(-.224,h,b),seat(.224,h,b),.049,6)
            for t in (-.206,.206):
                s.reed('3d5d54',seat(t,.06,.192),seat(t,.484,-.189),.017,6)
                s.reed('385342',seat(t,.06,-.191),seat(t,.476,.158),.017,6)
                s.reed('385342',seat(t,.476,.158),seat(t,.946,.283),.018,6)

def sports(s):
    # IMG_3690. Black entrance runner with a steel divider between paired
    # leaves and an open bay. The central opening is free to the trigger.
    x=339.409
    mat(s,x,-8.78,5.41,2.103,.017)
    box(s,IRON,x,.106,-9.56,5.32,.178,.123)
    for dx in (-2.389,-1.199,0.,2.383):
        box(s,'30383c',x+dx,1.512,-9.571,.117,2.653,.121)
        box(s,'a4aaad',x+dx,1.513,-9.503,.083,2.612,.037)
    for dx in (-1.79,-.599):
        box(s,'415663',x+dx,1.512,-9.575,1.083,2.553,.051)
        box(s,IRON,x+dx,1.317,-9.54,1.073,.048,.022)
        box(s,'82878a',x+dx,.319,-9.534,1.081,.164,.041)
    for dx in (-1.367,-1.024):
        box(s,SILVER,x+dx,1.356,-9.417,.039,.848,.042)
        for y in (.952,1.76):box(s,'929c9a',x+dx,y,-9.471,.035,.03,.131)
    for dx in (0.,2.383):
        box(s,'3d5564',x+dx,1.534,-9.056,.067,2.501,.942)
        box(s,SILVER,x+dx,1.534,-8.59,.099,2.61,.115)
        for h in (.262,2.802,1.323):
            box(s,SILVER,x+dx,h,-9.061,.087,.066,.969)
    # Narrow header and transom above both pairs (not a second door).
    box(s,'535f64',x,2.847,-9.498,5.037,.091,.193)
    for j in range(4):
        u=x+(j-1.5)*1.193
        box(s,'415360',u,3.268,-9.575,1.183,.781,.039)
        box(s,'838b8c',u-.5965,3.268,-9.519,.036,.797,.057)
    box(s,'596266',x,3.684,-9.482,4.973,.075,.113)
    box(s,'262e33',x,2.757,-9.346,4.963,.047,.065)
    # Recessed dark lobby visible between the two opened leaves.
    # Recess the rear plane and return the two jambs into the entrance.
    box(s,'162126',x+1.19,1.478,-10.55,2.364,2.641,.061)
    for side in (-1,1):
        box(s,'495157',x+1.1915+side*1.167,1.494,-10.04,.057,2.656,1.011)
    box(s,'777c7d',x+1.19,.186,-10.04,2.322,.024,1.021)
    box(s,'383c3e',x+1.19,2.811,-10.04,2.322,.063,1.021)
    for j in range(40):tile(s,'242a2b',x+(j-19.5)*.131,.022,-8.78,.009,2.067)
    # F07. Two independent open leaves with metal perimeter frames,
    # paired handles and white discs on the side glass.
    for q in (-1,1):
        u=x+(0. if q<0 else 2.383)
        box(s,'8c9698',u,1.57,-8.489,.081,2.598,.064)
        for h in (.258,2.822):
            box(s,'a2a9ac',u,h,-8.972,.074,.074,1.051)
        for side in (-1,1):
            b=u+.076*side
            s.reed('bec6c5',(b,1.01,-8.694),(b,1.576,-8.694),.019,7)
            for h in (1.035,1.55):s.reed('929a9a',(u,h,-8.694),(b,h,-8.694),.013,6)
        s.reed('eaeadd',(u-.071,1.626,-8.942),(u+.071,1.626,-8.942),.074,12)
    for u in (2.735,):
        s.disk('afb5b5',x+u,.711,-8.542,.065,.999,n=10)
        s.reed('424b4a',(x+u,1.191,-8.55),(x+u,1.229,-8.532),.063,10)

def wdr(s):
    # 4127. Short white canopy at the door, spandrel above, left panel.
    x=-11.69
    box(s,'b8b7ae',x,.046,154.827,8.74,.088,5.53)
    for i in range(8):tile(s,'747c77',x+1.075*(i-3.5),.093,154.827,.017,5.493)
    for i in range(5):tile(s,'838682',x,.094,152.446+1.184*i,8.719,.021)
    mat(s,x,153.2,5.668,1.49,.101)
    box(s,'c9cfcc',x,3.836,153.327,8.689,.534,2.713)
    box(s,'666f74',x,3.544,153.327,8.477,.048,2.637)
    box(s,'e5e4de',x-3.967,1.82,153.32,.748,3.628,2.763)
    box(s,'bfc1b8',x-3.135,1.737,152.496,1.436,3.437,.815)
    box(s,'333a40',x-3.155,1.66,152.946,.672,.422,.067)
    for i in range(6):
        box(s,'abb2ae',x+.813-1.261*(i-2),3.832,154.692,.013,.537,.023)
        box(s,'535956',x+.813-1.261*(i-2),3.517,153.37,.019,.029,2.558)
    for side in (-1,1):
        box(s,'bbc2c1',x+1.795*side,1.658,152.475,.102,3.288,.129)
        box(s,'768592',x+1.991*side,1.698,152.42,.31,3.321,.056)
        box(s,'292e2f',x+.959*side,3.493,154.256,1.342,.065,.152)
    s.disk(IRON,x+3.122,.558,153.224,.033,1.102,n=8)
    box(s,'244569',x+3.12,1.154,153.224,.511,.336,.062)

def library(s):
    # The deep fins end above a strip of darker entrance paving (021).
    box(s,'b4afa5',123.923,.041,51.885,5.621,.079,7.481)
    for i in range(8):tile(s,'727770',123.456,.081,48.692+i*.914,4.682,.013)
    tile(s,'343d42',122.621,.086,51.885,1.876,4.786)
    for j in range(20):tile(s,'616965',121.748+j*.091,.091,51.885,.017,4.732)
    for side in (-1,1):
        s.disk(SILVER,123.12,.545,51.88+side*2.734,.062,.961,n=9)
        box(s,'263638',121.67,1.563,51.88+side*3.448,.044,.536,.651)
        box(s,IRON,121.651,.863,51.88+side*3.448,.052,1.636,.063)

def red(s):
    # The one-storey reading room has a wider red reveal than the upper
    # lounge. Its leaves and returns now share one survey in fronts51.
    box(s,'c6c5bb',205.5,.031,-151.33,5.081,.058,4.72)
    for j in range(4):
        box(s,'938f87',205.5,.062,-150.944+j*.584,5.064,.009,.017)

def community(s):
    # 072. The east lobby is the narrow projecting bay of two offset
    # rectangular limestone frames. Keep the surveyed central aisle free.
    for x,w,h,z,d in [(179.28,8.62,11.77,-8.419,4.173),
                       (193.83,18.10,13.47,-9.142,2.789)]:
        t=.697 if w<10 else 1.21
        for side in (-1,1):
            a=x+side*(w-t)*.5
            box(s,'dedace',a,.5*h,z,t,h,d)
            box(s,'9d9c94',a-side*(t*.5+.024),.5*h,z,.06,h,d-.088)
            for q in range(int(h/.886)):
                box(s,'a9aaa3',a,.636+q*.886,z+d*.5+.004,t,.016,.014)
        box(s,'eee8dc',x,h,z,w,t,d)
        box(s,'666e70',x,h-.5*t-.052,z,w-2*t,.117,d-.075)
        for q in range(1,round(w/1.22)):
            box(s,'acaca4',x+w*(q/round(w/1.22)-.5),h,z+d*.5+.01,.018,t,.02)
        for q in range(1,round(w/1.8)):
            s.disk('ffe7c1',x+w*(q/round(w/1.8)-.5),h-.5*t-.12,z+.738,.087,.041,n=8)
    for j in range(-2,3):
        box(s,'43596c',179.28+j*1.362,7.459,-8.287,1.345,7.56,.065)
        box(s,'50616b',179.28+j*1.362,7.459,-8.164,.075,7.564,.074)
    for h in (3.66,5.855,7.978,10.1):
        box(s,'53616a',179.28,h,-8.186,7.91,.075,.139)
    mat(s,179.28,-8.217,5.21,1.68,.017)

def install(S,put,flat):
    for k in ('fw42Berry','fw43Root1'):
        items=[p for p in flat[k] if -155.3<p[0]<-148.5 and 159<p[2]<160]
        for p in flat[k]:
            if -158<p[0]<-157 and 159<p[2]<160:p[0],p[2]=-165.57,156.81
        for j,p in enumerate(items):
            p[0]=-157.43-2.68*j
            p[2]=156.796 if k=='fw42Berry' else 156.411
    flat['lantern'][:]=[p for p in flat['lantern'] if not (-205<p[0]<-57 and 108<p[2]<169)]
    for k in ('fw42Litter','fw42Green'):
        for p in flat[k]:
            if -155<p[0]<-144.6 and 149<p[2]<158.1:
                if k=='fw42Green':p[0],p[2]=-157.42,152.023
                else:p[0],p[2]=-142.32,157.91
    # The 42 surround used to stand across the WDR forecourt, over six
    # metres ahead of the actual doors. Return it to the glazed facade.
    for p in flat['fw42Entry']:p[2]=154.19
    for k in ('fwBorder0','fw43Edge','fw43Root0','fw43Root1'):
        for p in flat[k]:
            if 337.89<p[0]<341.099 and -7.3<p[2]<-4.8:p[0]-=6.36
    for name,func,x,z,material in [
        ('Community',community,186,-8.76,44),
        ('IB',innovation,-149.547,154,26),('West',west,-110,22,24),
        ('SC',sports,339.41,-9.38,38),('WDR',wdr,-11.69,153,38),
        ('Library',library,122,52,24),('Residence',red,205.5,-152,24)]:
        s=S()
        func(s)
        put('fw47'+name,s,x,z,material)
    s=S()
    directory(s,-61.861,.637,-28.63,'ACADEMIC',True)
    put('fw47Gate',s,-62,-28,24)
