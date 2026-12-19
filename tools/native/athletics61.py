"""Volume 01. Stands in local coordinates. Field and hall in metres."""
from math import sin,cos,pi
from survey_parts52 import box,quad,tile,Plane,joints,curtain
from campus55.form import Design

def face(s,i,far):
    # Inner side of the walk opens onto the tier stairs. Never cap an aisle.
    box(s,'c1bfaf',-5.63,.955,0,3.08,1.91,14.91)
    box(s,'d4d0c4',-5.63,1.915,0,3.14,.04,14.94)
    box(s,'d4d1cc',1.36,1.993,0,10.99,.154,16.99)
    box(s,'aaaba8',5.94,6.387,0,.34,1.19,16.98)
    box(s,'233666',5.757,6.437,0,.033,.93,16.985)
    box(s,'d8d7ce',5.946,7.002,0,.409,.07,16.98)
    for sign in (-1,1):
        for j in range(7):
            h=.2735*(j+1)
            box(s,'c7c5b8',-6.99+.415*j,h*.5,sign*7.975,.417,h,1.05)
        s.reed('505c60',(-7.1,1.13,7.4*sign),(-4.14,2.99,7.4*sign),.043,6)
    box(s,'dedacd',-7.117,1.988,0,.31,.131,14.92)
    box(s,'40494d',-7.061,3.043,0,.055,.069,14.868)
    box(s,'606767',-7.055,2.148,0,.044,.057,14.852)
    for j in range(0,91,5 if far else 1):
        box(s,'495256',-7.06,2.545,(j-45)*.164,.064,1.01,.026 if j%5 else .046)
    if far:return
    a=Plane(s,-7.17,0,-1,0)
    for j in range(-5,6):
        a(j*1.277,.94,.006,.013,1.85,.013,'9b9b94')
        for y in (.354,1.509):a.line('8d8b84',(j*1.277+.31,y,0),(j*1.277+.31,y,.014),.022,6)
    for y in (.093,.959,1.886):a(0,y,.008,14.89,.016,.014,'999a90')
    box(s,'404b47',-6.707,1.941,0,.19,.014,14.861)
    for j in range(68):tile(s,'828b8a',-6.704,1.952,.215*(j-34),.168,.033)
    for j in range(12):tile(s,'959990',-5.424,1.942,(j-5.5)*1.24,2.22,.012)

def portal(s):
    a=Design(s,(-5.53,0,-1,0),'event','','',None)
    a(0,5.195,0,10.16,.839,.114,'243766')
    a.words(0,5.212,.068,'INTRAMURAL  TRACK  MEET',.324)
    for side in (-1,1):
        a(side*4.251,5.199,.074,1.038,.046,.012,'d0dfd9')
        a(side*4.251,5.296,.074,.747,.046,.012,'f3ba42')
        a(side*4.251,5.102,.074,.747,.046,.012,'f3ba42')
        for j in range(4):
            u=3.7+j*.294
            a(side*u,4.247,.01,.031,.031,.04,'737573')
        for j in range(2):
            x=5.93
            s.reed('747a75',(x,.04,side*4.71),(x,3.37,side*(2.358+j*.304)),.089,7)
        box(s,'fff8e0',-4.952,.488,side*4.807,.239,.171,.039)

def floodlight(s,far):
    for q in (-1,1):
        box(s,'7a8282',q*2.081,21.412,0,.067,2.53,.066)
        s.reed('7e8991',(0,19.16,0),(q*1.926,20.49,0),.061,6)
    for y in (20.45,22.624):box(s,'848e90',0,y,0,4.26,.078,.15)
    if far:return
    for i in range(16):
        def p(j,h,r):return (r*cos(j*pi/8),h,r*sin(j*pi/8))
        s.reed('778383',p(i,12,.859),p(i+1,12,.859),.069,6)
        if i%2==0:
            s.reed('828e91',p(i,11.57,.19),p(i,12,.86),.046,5)
            s.reed('d1d0c5',p(i,.71,.245),p(i,.048,.517),.042,5)
            s.disk('687376',*p(i,.063,.561),.041,.115,n=6)
    s.disk('a3a6a1',0,.035,0,.628,.062,n=16)
    box(s,'797e78',.86,12.187,0,.367,.43,.312)
    box(s,'eeefe4',.26,1.568,0,.054,.923,.196)

def start(s):
    # Aligned with stadium31: lane 1 on the grass side.
    for lane,glyph in enumerate(('26227','71747','71717','55711','74717','74757','71111','75757')):
        for j,row in enumerate(glyph):
            for i in range(3):
                if int(row)&(4>>i):
                    u=34.55+(lane+.5)*1.19+(i-1)*.192
                    v=51.21+(j-2)*.329
                    tile(s,'f2f0e4',317.09+u-.017*v,.021,-140+v+.017*u,.196,.333)

def install(S,put,flat):
    s=S()
    start(s)
    put('fw61Start',s,355,-88)
    from survey_parts52 import hedge
    # Two flights flanking the tunnel, running away from the gate.
    s=S()
    for sign in (-1,1):
        for j in range(12):
            z=-140+sign*(5.175+j*.34)
            y=.161*(j+1)
            box(s,'d0cbbd',364.88,y/2,z,2.03,y,.341)
            box(s,'cbc8b9',363.824,(y+.14)/2,z,.128,y+.14,.345)
            box(s,'59615f',363.815,y+.571,z,.031,.965,.036)
        for x in (363.822,365.76):
            s.reed('434947',(x,1.134,-140+sign*5.04),(x,3.062,-140+sign*9.12),.036,7)
    put('fw61Gate',s,365,-140)
    # Inset service doors, their lamps, the hedge at the rear of the stand.
    s=S()
    a=Plane(s,377.98,-170.5,1,0)
    for q in (-1,1):
        a(q*1.57,1.33,.05,2.73,2.66,.12,'a8a69f')
        a(q*1.58,1.266,.143,1.177,2.526,.139,'333b3b')
        a(q*1.58,1.254,.213,1.075,2.432,.041,'e5e4db')
        a(q*1.968,1.069,.265,.183,.037,.097,'787d79')
        a(q*2.478,1.664,.168,.372,.39,.119,'285376')
        a(q*1.58,2.808,.362,.567,.037,.344,'fff4de')
    hedge(s,(379.55,-193),(379.55,-176),.94,.627,3643)
    for q in (-1,1):
        box(s,'535e62',379.09,.445,-160.24+q*1.27,4.84,.853,.139)
        for j in range(4):box(s,'75818a',377.02+1.45*j,1.212,-160.24+q*1.27,.056,2.38,.064)
    for j in range(6):tile(s,'828986',378.1+.476*j,.044,-160.24,.445,2.4)
    put('fw61Rear',s,379,-171,38)
    for i,(x,z) in enumerate(((351,-211),(276,-75),(360,-74))):
        s=S()
        for q in (-1,1):hedge(s,(x-1.5,z+q*1.133),(x+1.5,z+q*1.133),.512,.403,3619+i)
        put('fw61Island'+str(i),s,x,z,28)
    for i in range(3):
        s=S()
        a=Plane(s,266.62,-76-i*20,1,0)
        for j in range(6):
            u=-10+j*4
            for y in (.106,2.1,4.154):a(u,y,0,.111,.107,.11,'1a5745')
            a(u,2.116,0,.073,4.21,.079,'153f39')
            if j<5:
                a(u+2,1.003,0,3.974,1.812,.031,'1f5446')
                for q in (-1,1):a.line('497361',(u+2-1.93*q,.139,.024),(u+2+1.93*q,1.844,.024),.013,4)
        for y in (.111,2.121,4.153):a(0,y,0,20,.054,.058,'215345')
        a(0,.041,.351,20,.065,.164,'61635c')
        hedge(s,(267.33,a.z-9.97),(267.33,a.z+9.97),.54,.385,i+3723)
        put('fw61Tennis'+str(i),s,a.x,a.z,28)
    hall(S,put,flat)

def hall(S,put,flat):
    from survey_parts52 import hedge
    for k,rows in flat.items():
        if k.startswith(('fw43Root','fw43Edge')):
            for p in rows:
                if 331<p[0]<344 and -9<p[2]<-4:
                    p[0]+= -4.31 if p[0]<337 else 6.98
        if k.startswith(('canopy','fwLime','fwFineTree','fwBorder','fw50Wash')):
            rows[:]=[p for p in rows if not(331<p[0]<344 and -9<p[2]<-4 or 380<p[0]<387 and -23<p[2]<-17)]
    s=S()
    a=Plane(s,380.3,-28,1,0)
    for u in (-16.94,-13.94,-10.94,-4.94,-1.94,1.06,4.06,7.06,10.06,13.06,16.06):
        joints(a,u,.135,1.261,.466,13.374,1.218,'d8d5cc',16,1)
        a(u,13.522,1.087,.593,.139,1.179,'cac5b7')
    a(0,13.343,1.128,35.54,.553,.648,'d2d0c6')
    for u in (-17.45,17.45):joints(a,u,0,1.47,1.1,17.6,1.36,'d8d5c6',19)
    for j in range(30):a(-17.4+1.2*j,18.09,1.237,.048,8.9,.077,'65727a')
    for z1,z2 in ((-44,-23.36),(-16.8,-12.68)):
        hedge(s,(382.147,z1),(382.147,z2),.933,.598,3653)
        box(s,'7f827e',381.74,.034,(z1+z2)/2,.176,.057,z2-z1)
    sign=Design(s,(382.47,-23.61,1,0),'hall','','',None)
    sign(0,.876,0,1.233,1.746,.211,'575e60')
    sign(0,1.663,.025,1.334,.218,.249,'444d56')
    sign.words(0,1.485,.127,'SPORTS',.171,'b3d4ef')
    sign.words(0,1.249,.127,'COMPLEX',.158,'b3d4ef')
    for j in range(6):sign(-.079,.98-.067*j,.124,.787-.066*(j%3),.024,.013,'d3d7ce')
    put('fw61Ribs',s,381,-28,38)
    s=S()
    tile(s,'d7d4ca',337.446,.035,-6.41,13.57,6.39)
    for j in range(15):tile(s,'a7a69e',330.83+j*.949,.044,-6.41,.015,6.374)
    for j in range(7):tile(s,'a7a69e',337.446,.044,-9.299+j*.952,13.57,.017)
    for x in (341.677,342.975):
        tile(s,'375e89',x,.047,-7.05,.604,.348)
        flat['fwScoot0'].append([x,.036,-7.98,.77,.02])
    tile(s,'8d5444',343.29,.05,-4.725,.946,.588)
    for x in (332.33,344.49,365.22):
        a=Plane(s,x,-6.41,0,1)
        w=4.96 if x<350 else 2.85
        joints(a,0,8.774,.194,w,10.107,.417,'deddd5',4,3)
    for i in range(12):
        x=347.93+1.386*i
        box(s,'c2c2b9',x,13.98,-6.736,1.373,1.014,.289)
        box(s,'b5bbb8',x,6.56,-9.72,.052,4.171,.073)
    for i in range(42):
        x=314.2+i*.351
        h=.402+.133*(1+sin(.193*i))
        box(s,'a69786',x,h/2,-5.077,.349,h,.521)
        for j in range(4):box(s,('ae7651','966247','b8805c')[j%3],x,h+.037,-5.41+.198*j,.339,.063,.179)
    put('fw61Foyer',s,340,-6,38)
    for i,(x,z,nx,nz) in enumerate([(226,-23,-1,0),(238,-10,0,1),(369,-10,0,1),(302,-46.31,0,-1)]):
        s=S()
        a=Plane(s,x,z,nx,nz)
        for y in (4.432,8.771):
            a(0,y,.924,18.231,.241,2.327,'dbdad2')
            a(0,y-.17,.872,18.034,.094,2.112,'555e65')
        for j in range(6):
            a(0,9.512+.378*j,1.674,18.021,.121,.712,'535963')
        for j in range(-6,7):a(j*1.496,6.52,1.532,.064,3.967,.095,'b4babc')
        if i==3:
            curtain(a,0,.33,5.44,4,[.12,2.91,4.197])
            a(0,3.357,.967,5.814,.167,1.968,'bbc1bf')
        put('fw61Hall'+str(i),s,x,z,38)
    s=S()
    for j in range(7):
        x=368+1.877*j
        s.disk('abaea6',x,.425,-49,.176,.84,n=10)
        s.disk('e9e6d3',x,.717,-49,.18,.081,n=10)
    for i in range(9):
        x=383.04+i*.81
        s.reed('eeeadd',(x,.042,-49.2),(x+1.57,.042,-47.87),.041,4)
    for q in (-1,1):
        box(s,'afaca0',388+2.037*q,.427,-44.382,.18,.83,5.96)
        for j in range(7):box(s,'5b6565',388+2.037*q,1.22,-47.28+.97*j,.061,.839,.061)
        box(s,'7f8988',388+2.037*q,1.649,-44.382,.066,.074,5.92)
    box(s,'555b59',388,.025,-47.31,4.102,.041,.253)
    put('fw61Corner',s,381,-47)
