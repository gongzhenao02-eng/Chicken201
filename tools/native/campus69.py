"""Service hall. See 4013–15 and the two continuous turns in 4022–24."""
from math import cos,sin
from detail67 import Plane,blades,paving,curtain,rail
from survey_parts52 import hedge
from panels52 import glass
from study69 import COPPER,OCHRE


def cobalt(a):
    from detail79 import cobalt as hood
    hood(a)
    # Door and bright jambs are behind the thin folded edge of the hood.
    a(1.103,1.58,.751,.223,2.909,.482,'b2ada4')
    glass(a,'staff',1.965,.285,2.708,2.748,.509)
    a(0,2.843,.795,2.093,.179,.468,'343a3d')
    a(-.294,2.994,1.137,3.355,.116,1.52,'55595b')
    a(-.294,3.037,1.919,3.373,.087,.052,'464b50')
    a(-.294,2.941,1.207,3.343,.038,1.403,'333738')
    a.s.disk('eae4ce',*a.p(-.29,2.912,1.449),.078,.022,n=12)
    # One blue plate on the right-hand leaf. The print is not legible.
    a(.437,1.673,.626,.225,.154,.031,'bcc4c4')
    a(.437,1.675,.649,.202,.131,.023,'234f88')
    a(-.277,.14,.987,3.229,.273,1.229,'bab7ac')
    for i in range(4):
        h=.277*(4-i)*.25
        a(-.277,h*.5,1.744+i*.31,3.226,h,.313,'b7b5aa')
        a(-.277,h-.02,1.901+i*.31,3.226,.012,.012,'777973')
        for q in (-1,1):a(-.277+q*.536,h+.002,1.744+i*.31,.008,.004,.31,'79776e')
    a(-1.99,.206,1.759,.168,.407,2.284,'a6a599')


def utility(a):
    from detail79 import mechanical
    mechanical(a)
    # 4014, 4022. From the small door the metal wing runs NORTH,
    # away from the main glass entry. No invented letters on the high band.
    a(3.183,3.496,.444,.074,6.974,.803,'464949')
    a(10.818,3.344,.547,15.204,6.663,.529,'797c79')
    for j in range(23):
        u=3.571+j*.663
        a(u,3.169,.829,.655,6.232,.066,'878984' if j%3==0 else '898b88')
        a(u-.329,3.181,.851,.012,6.222,.037,'5d6160')
    curtain(a,10.146,.968,13.48,13,[4.041,4.976],'828888')
    a(5.187,3.344,1.558,3.641,.113,1.538,'515457')
    a(5.187,3.343,2.345,3.666,.139,.054,'a3a6a4')
    for u in (4.49,5.92):
        a(u,1.706,.913,1.397,2.87,.127,'555a5b')
        a(u-.673,1.706,.987,.039,2.87,.065,'43484a')
        a(u,3.303,1.369,.081,.092,.947,'4c5051')
    a(10.422,6.803,.776,14.468,.132,.296,'969790')
    rail(a,4.016,1.826,5.294,.284,.903,.76,4)
    a(4.018,.136,1.434,5.371,.276,.966,'a5a394')


def lobby_corner(a):
    # 4024, 4025. Recessed metal surround and one continuous glazed return.
    a(-3.964,2.491,.321,3.226,4.951,.484,'444949')
    a(-4.028,2.09,.622,.913,3.166,.104,'222628')
    for j in range(26):
        a(-4.028,.582+j*.12,.686,.868,.069,.09,'676966')
    a(-2.473,2.357,.661,.274,4.674,1.103,'44494b')
    glass(a,'foyer',4.18,.721,3.381,3.767,.714)
    for q in (-1,1):
        a(q*2.279,2.289,1.026,.376,3.175,.881,'8d8e89')
        a(q*2.108,2.29,1.496,.046,3.17,.063,'afb1ad')
    a(0,3.897,1.086,4.952,.338,.82,'94958e')
    a(0,3.713,1.116,4.196,.037,.774,'393e3f')
    a(0,2.051,1.539,.153,2.605,.097,'93958f')
    a(0,3.471,1.527,.126,.419,.074,'888b8a')
    # Perforated head, returned around the corner in the same module.
    a(.135,4.237,.71,5.514,.377,.227,'272b2e')
    for j in range(79):
        a(-2.538+j*.068,4.237,.844,.013,.339,.035,'535959')
    for j in range(4):
        a(2.544+j*.264,2.473,.629,.244,3.541,.093,'495e66')
        a(2.413+j*.264,2.454,.73,.044,3.633,.139,'535d61')
    for j in range(6):
        u=4.003+.966*j
        a(u,2.336,.346,.961,3.995,.077,'59737d')
        a(u-.48,2.336,.428,.038,3.993,.123,'636d6c')
        a(u,3.955,.457,.949,.579,.083,'3c4446')
        for i in range(10):a(u-.443+.097*i,3.961,.506,.016,.54,.064,'5a6161')
    a(3.534,2.372,.539,.044,4.137,.473,'4c5254')
    # Three shallow stone courses and a continuous straight return.
    a(1.737,4.815,1.826,14.76,.925,3.779,'8e8f89')
    for j in range(3):
        for k in range(12):
            a(-5.015+k*1.227,4.518+.307*j,3.732,1.217,.298,.093,'d2cfc7')
        for i in range(3):
            a(9.162,4.518+.307*j,.671+i*1.214,.122,.298,1.198,'d2d0c8')
    for i in range(14):
        for j in range(4):
            a(-5.099+i*1.051,4.324,.556+j*.889,1.042,.047,.88,'8e8a81')
    for u,d in ((-3.92,2.834),(-1.96,1.815),(-.892,2.88),(1.631,2.567),(4.739,2.914)):
        a.s.disk('494b4b',*a.p(u,4.29,d),.078,.023,n=12)
        a.s.disk('eee7d9',*a.p(u,4.271,d),.056,.02,n=12)
    a.s.disk('dfded7',*a.p(.73,4.151,2.117),.035,.307,n=9)
    a.s.disk('e2e0da',*a.p(.73,3.977,2.117),.121,.112,n=12)
    a.s.blob('373938',a.p(.73,3.921,2.117),(.094,.068,.094),10,5)
    a(-5.782,5.952,-.526,3.168,2.749,1.454,'999b95')
    for i in range(10):a(-5.76,5.789+i*.127,.23,2.964,.075,.094,'5b5e5b')


def beds(S,put,flat):
    s=S()
    # Opposite sides of the entrance do not have the same planting.
    # The low copper band follows the paved path past the staked tree.
    for x,z,b,e,w,h,color in [
        (28.087,-179.034,28.183,-182.952,1.071,.729,OCHRE),
        (28.179,-183.142,30.822,-183.17,.869,.692,OCHRE),
        (31.276,-179.197,31.524,-182.656,1.014,.394,COPPER),
        (32.869,-181.029,32.979,-183.52,.659,.266,COPPER),
        (29.093,-187.723,29.388,-196.32,1.098,.547,OCHRE)]:
        hedge(s,(x,z),(b,e),w,h,4023+round(z),color)
    put('fw69ServiceShrubs',s,30,-185,51)
    s=S()
    a=Plane(s,26.096,-185.114,1,-.043)
    blades(a,-3.949,7.464,3.046,.36,.18,4013)
    # Narrow face of a separate patch, stopping at the bottom riser.
    paving(a,-.266,4.749,3.663,3.798,.048,.606,.621,c='c3c0b7')
    a.line('a1362a',(4.142,.051,3.26),(4.142,.711,3.26),.061,10)
    a.line('943426',(4.142,.711,3.26),(4.349,.711,3.26),.066,10)
    a(4.372,.711,3.26,.059,.169,.156,'a3392d')
    from detail79 import copper_beds
    copper_beds(s)
    put('fw69ServiceBeds',s,30,-185,24)
    # The video shows low clumps behind the rail. Maintain all four
    # actual roots, using separate habits for the near and far rows.
    from study69 import add_tree
    # The fork and its pale braces lie on the bed side of the access walk.
    if not any(28<x<34 and -184<z<-179 for name in flat if name.startswith('canopy')
               for x,y,z,*_ in flat[name]):
        add_tree(flat,0,30.526,-181.754,.882,1.758,'fwLime')
    for name in ('canopy4','canopy0'):
        for r in list(flat[name]):
            if 28<r[0]<34 and -201<r[2]<-187:
                flat[name].remove(r)
                for tag in ('fwLime','fw50Wash','fwFineTree'):
                    flat[tag][:]=[p for p in flat[tag] if (p[0],p[2])!=(r[0],r[2])]
                r[3]=.751 if r[0]<30 else .683
                flat['canopy5'].append(r)
