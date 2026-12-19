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
    # An uninterrupted sightline across the lawn, with a few trees at
    # its margins. Fair stalls and pennons follow the club-menu switch.
    for i,(x,z) in enumerate(((-41,-48),(-42,-36),(-37,-6),(-48,1))):
        flat['canopy4'].append([x,0,z,.87+i*.034,i*1.34])
        flat['fwLime'].append([x,0,z,.87+i*.034,i*1.34])
    s=S()
    for x,z,q in ((-48,-40,1),(-47,-5,-1),(-40,-13,1)):
        s.disk('e2e4dc',x,2.47,z,.064,4.94,.043,n=8)
        box(s,'e1e3dd',x+.414*q,4.886,z,.916,.054,.072)
        box(s,'a8afae',x+.837*q,4.876,z,.298,.079,.151)
    put('fw63Lawn',s,-45,-19)
    s=S()
    for j in range(17):
        z=-26.69+j*.713
        box(s,'eceee3',-68.23,1.791,z,.023,.046,.116)
        box(s,'676f71',-67.9,4.16,z,4.903,.034,.032)
    for j in range(6):
        box(s,'596161',-68.79+j*.873,4.137,-20.91,.014,.02,12.21)
    # Coping continues around the display letters, leaving the stair dry.
    for z in (-17.29,-8.812):box(s,'485557',-61.57,.617,z,4.872,.047,.043)
    put('fw63East',s,-67,-21)
    s=S()
    for j in range(23):
        z=-15.75+j*3.964
        box(s,'9c9f99',-58.771,.58,z,.459,.061,.571)
        for k in range(8):tile(s,'373e3d',-58.967+.054*k,.614,z,.023,.524)
        tile(s,'b6b5ad',-57.193,.049,z,2.113,.018)
    put('fw63Drain',s,-59,29)
    s=S()
    a=Plane(s,-65.71,34.9,1,0)
    for q in (-1,1):
        a(q*1.606,2.43,-1.16,.052,3.484,2.541,'4d6575')
        for d in (-2.375,-1.26,-.201):a(q*1.606,2.43,d,.068,3.549,.064,'bdc3bf')
    a(0,.701,.222,3.614,.077,.452,'d7d7cd')
    put('fw63Island',s,-66,35,38)
    s=S()
    for x in (-76.2,-75.13,-74.08,-73.01):
        for j in range(4):box(s,'e5e6df',x,1.996+j*.045,72.356,.11,.016,.017)
    for x in (-84.45,-83.37,-82.36):
        flat['bicycle'].append([x,.055,78.97,.986,.188])
    for j in range(7):
        z=73.2+j*.834
        box(s,'8e9187',-80.76,.072,z,.135,.138,.829)
    hedge(s,(-91.1,74.95),(-82.05,74.95),.98,.771,4964)
    put('fw63South',s,-77,76,28)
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
    s=S()
    for z in (39.88,57.927):
        for j in range(9):
            box(s,'70797b',-115.404,.302,z+(j-4)*1.432,.058,.571,1.417)
            box(s,'c9c8bc',-115.395,.599,z+(j-4)*1.432,.136,.036,1.426)
    put('fw63Cove',s,-115,49)


def innovation(S,put):
    # Upper stone wing on the west, continuous glazed laboratory wing
    # on the east. The glazing is divided at the actual column axes.
    for side,z in ((1,150.44),(-1,112.56)):
        for j in range(4):
            s=S()
            x=-130.97+19.979*j
            a=Plane(s,x,z,0,side)
            curtain(a,0,.173,19.981,12,[4.828,5.63,8.196,8.969,11.687,12.473,15.304,16.14],'9ea6a8')
            for i in range(12):
                u=(i-5.5)*19.981/12
                a(u,10.489,.427,.058,11.271,.593,'bcc4bf')
                for y in (5.117,8.493,12.073,15.836):
                    a(u,y,.724,.103,.124,.073,'666f6d')
                    for dy in (-.148,.148):a(u,y+dy,.311,1.612,.04,.163,'444f54')
            a(0,4.801,.022,19.98,.179,.889,'3e494e')
            a(0,16.261,.145,19.98,.127,1.043,'d6d6cd')
            if side==1:
                for i in (-1,0,1):
                    s.disk('434e50',x+i*6.659,2.443,z-.787,.204,4.758,n=12)
                    s.disk('7d8586',x+i*6.659,.151,z-.787,.262,.279,n=12)
            put('fw63Lab'+('S' if side>0 else 'N')+str(j),s,x,z,38)
    s=S()
    for sign,z in ((1,149.384),(-1,116.246)):
        a=Plane(s,-149.547,z,0,sign)
        for i in range(11):
            for q in (-1,1):a((i-5)*.92+.183*q,1.946,.806,.237,.048,.017,'dce1d8')
        for u in (-5.363,5.363):
            a(u,2.38,.756,.127,3.797,.591,'cfcec6')
            a(u,4.388,.471,.368,.213,.485,'35454c')
        for j in range(5):
            a(0,5.239+j*2.412,-.179,15.823,.131,.436,'7a888b')
        for j in range(8):a((j-3.5)*1.889,10.26,-.169,.067,10.658,.367,'b0b9bd')
    put('fw63Atrium',s,-149,132,38)
    s=S()
    for i in range(4):
        box(s,'ccc6b7',-148.22,.012*(4-i),115.73-.452*i,7.33,.024*(4-i),.449)
        tile(s,'7a786d',-148.22,.024*(4-i)+.008,115.58-.452*i,7.269,.045)
    for side in (-1,1):
        x=-148.22+side*3.661
        for i in range(4):box(s,'a7adab',x,.549,111.517+i*1.22,.047,1.049,.059)
        s.reed('bfc2bd',(x,1.033,111.48),(x,1.092,115.58),.038,7)
    put('fw63Bridge',s,-148,114)
    for j in range(3):
        s=S()
        x=-129+22*j
        for i in range(16):
            box(s,('93634a','825439','92603e')[i%3],x,3.998,112.967+i*.203,21.988,.037,.2)
        for i in range(7):
            s.disk('422f24',x+3.03*(i-3),3.961,114.741,.072,.042,n=8)
        put('fw63Oak'+str(j),s,x,114,26)
    s=S()
    for x in (-132,-128,-124,-120):
        for q in (-1,1):box(s,'696e6a',x+.156*q,.535,98.2,.062,.079,10.322)
        tile(s,'384a47',x,.524,98.2,.224,10.319)
    for j in range(7):box(s,'98948b',-121.996,.112,95.12+j*.857,3.41,.073,.077)
    for j in range(10):box(s,'c4bdb1',-132+j*1.595,.096,104.79,1.584,.069,2.121)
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
        for y in (8.81,9.371,13.32,17.873):
            a(0,y,1.102,w,.163,2.786,'838d90')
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
        y=8.85 if abs(j)<3 else .064
        high=19.841 if j>4 else 24.477
        a(u,(y+high)/2,1.522,.286,high-y,2.537,'d3d2cb')
        a(u+.114,(y+high)/2,2.786,.042,high-y,.035,'a2a9a9')
    a(0,8.79,1.421,50.557,.316,2.969,'c8c9c6')
    put('fw63Admin',s,a.x,a.z,38)
    s=S()
    a=Plane(s,26.096,-185.114,1,-.043)
    for q in (-1,1):a(q*1.263,1.832,.671,.476,3.591,1.212,'214583')
    a(0,3.573,.72,2.967,.289,1.236,'28487c')
    joints(a,-5.263,.174,.667,7.423,4.636,.714,'d1cab8',8,5)
    for j in range(14):a(-5.768,1.663+.137*j,.752,3.417,.066,.203,'657070')
    a=Plane(s,26.622,-172.896,1,-.043)
    for j in range(6):
        a(4.37,.052*(6-j),1.32+j*.418,3.726,.104*(6-j),.419,'c3bfb3')
    a(0,4.391,1.179,12.24,.783,3.77,'d9d6ca')
    for j in range(14):a((j-6.5)*.843,4.38,3.071,.019,.785,.041,'a29e8e')
    for u in (-4.867,-3.059):
        a.line('97a1a3',(u,.927,7.718),(u,1.631,1.329),.034)
        for j in range(6):a(u,.51+j*.121,7.662-j*1.249,.051,1.01,.061,'858986')
    quad(s,'c1bbaf',[a.p(u,y,d)for u,y,d in [(-4.88,.033,7.77),(-3.04,.033,7.77),
            (-3.04,.67,1.29),(-4.88,.67,1.29)]],1.,True)
    put('fw63Service',s,27,-178,38)
    s=S()
    a=Design(s,(41,-140,-1,0),'guide','','',None)
    for q in (-1,1):a(q*.627,1.007,0,.072,2.013,.079,'777e7d')
    a(0,1.292,0,1.27,1.64,.087,'182e51')
    for i,t in enumerate(('ACADEMIC','SERVICE','RESIDENCE')):
        a.words(0,1.784-i*.449,.062,t,.124)
        a(0,1.639-i*.449,.062,1.083,.017,.018,'8b988f')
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
        s.disk('d2d5d4',x,3.273,-229.541,.093,6.531,.063,n=9)
        box(s,'c6cccf',x,6.516,-230.336,.097,.104,1.633)
        box(s,'8d989b',x,6.475,-231.119,.362,.086,.801)
        put('fw63Ring'+str(i),s,x,-236,28)

def install(S,put,flat):
    academic(S,put,flat)
    innovation(S,put)
    public(S,put)
