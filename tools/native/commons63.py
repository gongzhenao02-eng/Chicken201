"""Volume 03. Academic, research and public elevations. No new portals."""
from survey_parts52 import Plane,box,quad,tile,curtain,joints,hedge
from panels52 import glass
from campus55.form import Design
from math import cos,sin,pi


def surround(a,u,y,w,h,t,d,col='d9dad5'):
    a(u,y+h,d/2,w+t*2,t,d,col)
    a(u,y+h-t*.54,d/2,w,.037,d-.025,'464f51')
    for q in (-1,1):
        a(u+q*(w+t)*.5,y+h/2,d/2,t,h,d,col)
        a(u+q*(w-.035)*.5,y+h/2,d-.152,.039,h,.181,'636c70')


def academic(S,put,flat):
    # Keep the photographed lawn clear of duplicate pole and tree rows.
    s=S()
    # Keep the joints on the underside, behind the pale fascia.
    for j in range(5):
        box(s,'54595b',-68.79-j*.719,4.109,-20.91,.014,.013,22.871)
    # Coping continues around the display letters, leaving the stair dry.
    for z in (-17.29,-8.812):box(s,'485557',-61.57,.617,z,4.872,.047,.043)
    put('fw63East',s,-67,-21)
    s=S()
    for j in range(23):
        z=-15.75+j*3.964
        # Single slotted frame resting on the sides of the stone drain.
        x=-58.987
        box(s,'232b2a',x,.042,z,.271,.026,.483)
        for q in (-1,1):
            box(s,'929994',x+q*.128,.061,z,.022,.036,.482)
            box(s,'929994',x,.061,z+q*.231,.234,.036,.02)
        for k in range(11):box(s,'939b9c',x,.067,z-.208+.0416*k,.237,.022,.019)
        tile(s,'b5b6ae',-58.61,.042,z,.455,3.951)
        tile(s,'b6b5ad',-57.193,.049,z,2.113,.018)
    put('fw63Drain',s,-59,29)
    s=S()
    from court47 import wall, ISLAND
    a=Plane(s,wall(ISLAND)+.36,ISLAND,1,0)
    # The pull bars belong to panels52. The backing column is behind the
    # reflective skin and projected by window46, never in front of it.
    a(0,.649,1.805,3.272,.018,.452,'d7d7cd')
    put('fw63Island',s,-66,35,38)
    s=S()
    for x in (-76.2,-75.13,-74.08,-73.01):
        for j in range(4):box(s,'e5e6df',x,1.996+j*.045,72.356,.11,.016,.017)
    # 4965. Keep the two parking slots west of the new ramp and
    # the turning space clear. The former kerb ran across its centre.
    from detail67 import paving
    apron=Plane(s,-85.46,77.994,0,1)
    paving(apron,0,0,4.54,4.817,.047,1.136,.602,c='bcbcb6')
    for key,x,turn in (('fwScoot1',-87.05,.051),('fwScoot2',-85.941,-.18),
                       ('fwScoot3',-84.13,.136)):
        flat[key].append([x,.055,77.16,.927,turn])
    hedge(s,(-91.1,74.95),(-83.34,74.95),.98,.771,4964)
    hedge(s,(-82.35,72.72),(-82.35,74.5),1.443,1.07,4963)
    hedge(s,(-82.35,74.91),(-82.35,77.33),1.443,1.105,4965)
    put('fw63South',s,-77,76,28)
    from frontage66 import masonry
    s=S()
    a=Plane(s,-84.04,72.16,0,1)
    masonry(a,-4.81,4.81,.633,12.36,[(.994,1.61,1.03,10.94)],course=.58)
    a(1.302,5.985,.08,.616,9.91,.041,'2f414a')
    for j in range(1,6):a(1.302,1.03+1.652*j,.119,.616,.023,.035,'777873')
    a(0,12.39,.073,9.64,.081,.272,'c6c6bf')
    put('fw66SouthCheek',s,-84,72,38)
    s=S()
    a=Plane(s,-109.64,21.84355,-1,0)
    surround(a,3.64,0,18.082,13.372,.639,1.946,'cbc6b9')
    a(3.65,4.348,1.547,17.78,.218,.462,'bbb7ab')
    for j in range(15):
        a(3.627+(j-7)*1.17,13.269,1.261,.034,.167,1.414,'77776e')
    for q in (-1,1):
        a(q*4.937,1.798,1.551,.044,2.543,.045,'797e7c')
        a(q*4.937,.613,1.553,.255,.109,.231,'666865')
    for j in range(5):a(.04,.538,1.124+j*.211,6.751,.012,.025,'777a77')
    put('fw63West',s,-110,22,38)
    # 5036. The steel face belongs directly against the gravel strip.
    # The former second wall stood in the lawn, across the stair returns.
    from site50 import TROUGH
    s=S()
    for start,end in TROUGH:
        count=round((end-start)/1.45)
        pitch=(end-start)/count
        for j in range(count):
            z=start+(j+.5)*pitch
            box(s,'5a6161',-114.421,.259,z,.048,.432,pitch-.009)
            box(s,'a4a6a0',-114.41,.479,z,.071,.018,pitch-.007)
    put('fw63Cove',s,-114.42,49)


def innovation(S,put):
    import frontage66
    frontage66.install(S,put)
    for j in range(3):
        s=S()
        # 5003–5007. Run all three sections of the soffit from the
        # entrance jamb at -140 to the final high window at -68.
        x=-128+24*j
        for i in range(16):
            box(s,('93634a','825439','92603e')[i%3],x,3.998,112.967+i*.203,23.998,.037,.201)
        for i in range(7):
            s.disk('413b35',x+3.42*(i-3),3.969,114.741,.101,.032,n=12)
            s.disk('e6dfcb',x+3.42*(i-3),3.951,114.741,.073,.008,n=12)
        put('fw63Oak'+str(j),s,x,114,26)
    s=S()
    water=S()
    for x in (-132,-128,-124,-120):
        for q in (-1,1):box(s,'454746',x+.167*q,.535,98.2,.081,.079,10.322)
        tile(s,'a0957a',x,.516,98.2,.253,10.319)
        quad(water,'9cadb8',[(x+u,.545,z) for u,z in
               ((-.128,93.302),(-.128,103.35),(.128,103.35),(.128,93.302))])
        box(s,'4c4b48',x,.535,93.083,.341,.078,.091)
        box(s,'b4b09d',x,.547,93.288,.241,.025,.271)
        for j in range(8):
            for q in (-1,1):tile(s,'4c4944',x+q*.051,.561,93.179+j*.031,.082,.012)
    put('fw67GuardSluices',water,-126,100,28)
    put('fw63Sluices',s,-126,100,28)


def public(S,put):
    for i,(x,z,nx,nz,w) in enumerate(((40.47,52.86,-1,0,44),(121.1,51.88,1,0,45),
                                     (85,77.31,0,1,64),(83,28.31,0,-1,62))):
        s=S()
        a=Plane(s,x,z,nx,nz)
        if i==0:
            surround(a,0,.061,10.287,6.463,.519,2.179,'c6c9c5')
            glass(a,'twoPairs',4.589,.133,2.927,4.316,.683)
        if i in (0,1):
            a(0,3.576,1.161,9.261,.131,2.164,'b6bbba')
            for j in (-1,1):a(j*4.507,1.792,2.161,.087,3.529,.087,'888f8e')
        # 326–328. The upper curtain wall steps back from the podium.
        # Its horizontal caps follow the reading floors, not the entrance.
        a(0,8.81,1.102,w,.163,2.786,'838d90')
        upper=((57.28,52.55,48.55),(123.10,52.55,48.55),
               (90.19,76.82,65.82),(90.19,28.28,65.82))
        ux,uz,span=upper[i]
        face=Plane(s,ux,uz,nx,nz)
        for y in (9.371,13.32,17.873):
            cap=y>17
            face(0,y,.121,span+.41,.113 if cap else .055,.378 if cap else .198,'9fa9aa')
            if cap:
                for j in range(round(span/.39)):
                    face(-span/2+.194+j*.39,y+.26,.173,.049,.472,.226,'bcc2bd')
        if i==2:
            curtain(a,0,.699,w,34,[.161,3.874,4.373,8.547])
            for u in (-21,-7,7,21):
                hedge(s,(85+u-5,79.147),(85+u+5,79.147),1.08,.754,222+u)
        if i==3:
            for u in (-21,-8,6,21):
                a(u,.176,2.818,5.821,.355,.586,'aca89e')
                for j in range(5):a(u,.396,2.607+j*.105,5.795,.064,.096,'997051')
        put('fw63Library'+str(i),s,x,z,38)
    s=S()
    a=Plane(s,208.83,52.78,-1,0)
    surround(a,0,0,7.314,8.581,.572,2.384)
    for j in range(-12,13):
        u=j*1.991
        # Long uprights, suspended high bank and recessed lower wing.
        if j==5:continue
        base=8.85 if -4<=j<=4 else .064
        high,depth=(16.64,1.84) if j>4 else (24.477,2.791)
        a(u,(base+high)/2,depth/2,.229,high-base,depth,'d3d2cb')
        a(u+.099,(base+high)/2,depth,.031,high-base,.021,'91989a')
    a(0,8.84,1.417,16.181,.192,2.824,'c8c9c6')
    a(17.92,16.652,.977,12.213,.212,1.921,'c8c9c6')
    put('fw63Admin',s,a.x,a.z,38)
    s=S()
    a=Plane(s,26.096,-185.114,1,-.043)
    for q in (-1,1):a(q*1.263,1.832,.671,.476,3.591,1.212,'214583')
    a(0,3.573,.72,2.967,.289,1.236,'28487c')
    joints(a,-5.263,.174,.667,7.423,4.636,.714,'d1cab8',8,5)
    for j in range(14):a(-5.768,1.663+.137*j,.752,3.417,.066,.203,'657070')
    a=Plane(s,26.622,-172.896,1,-.043)
    a(0,4.391,1.179,12.24,.783,3.77,'d9d6ca')
    for j in range(14):a((j-6.5)*.843,4.38,3.071,.019,.785,.041,'a29e8e')
    put('fw63Service',s,27,-178,28)
    s=S()
    from wayfinding67 import junction
    junction(s)
    put('fw63Guide',s,41,-140)
    for i in range(4):
        s=S()
        x=151+31*i
        hedge(s,(x-15.5,-241.074),(x+15.5,-241.074),1.133,1.381,i+3757)
        box(s,'b4b2aa',x,.067,-240.296,31,.133,.303)
        for j in range(16):
            tile(s,'454947',x+(j-8)*1.927,.136,-240.299,.047,.253)
        for j in range(5):
            tile(s,'323837',x+j*.09,.142,-240.296,.061,.246)
        tile(s,'bbbcb4',x,.02,-228.43,30.98,1.951)
        # No evenly spaced light poles on the building-side footpath.
        put('fw63Ring'+str(i),s,x,-236,28)

def install(S,put,flat):
    academic(S,put,flat)
    innovation(S,put)
    public(S,put)
