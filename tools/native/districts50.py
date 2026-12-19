"""Photo details away from the lake, in the same campus reference frame."""
import math
import random
from fieldwork import box,tile,quad
from conference48 import Plane,IVORY,DARK,ALU,EDGE,GLASS,GASKET,LAMPS
from site50 import BUSH,SILVER

def lettering(s,plane,word,mid,h,d,height,ink):
    from lakeshore42 import ALPHA
    letters=dict(ALPHA,U='0flo94',Y='0c4:cm',B='k0139da:adjnk',G='415flondc',M='k0c4o')
    pitch=height*(1.198 if word=='UNIVERSITY' else .996)
    scale=height/4
    for j,ch in enumerate(word):
        if ch==' ':continue
        u=(j-(len(word)-1)*.5)*pitch+mid
        def pt(code):
            a=int(code,36)
            return u+(a%5-2)*scale*.756,h+(2-a//5)*scale,d
        for stroke in letters[ch].split(':'):
            for p,q in zip(stroke,stroke[1:]):
                plane.line(ink,pt(p),pt(q),height*.068,5)

def university_name(plane):
    # 3634. Compact architectural strokes on a twelve-unit grid. Raised
    # metal letters stay sharp at an oblique angle without a label decal.
    strokes={
        '昆':(((2,1),(10,1),(10,5),(2,5),(2,1)),((2,3),(10,3)),((2,6),(2,11),(5.4,10)),
             ((2,8),(5,8)),((7,6),(7,10),(7.6,11),(10.5,11),(11,10.4),(11,9)),
             ((7,8.4),(10.8,6.7))),
        '山':(((6,1),(6,10.2)),((1.4,3.3),(1.4,10.2),(10.6,10.2)),
             ((10.6,3.3),(10.6,11))),
        '杜':(((.5,4),(5.3,4)),((3.2,.7),(3.2,11.6)),((3.1,4),(1.9,6.8),(.4,8.9)),
             ((3.2,5),(5,7.1)),((5.9,4.6),(11.4,4.6)),((8.6,.8),(8.6,10.6)),
             ((5,10.6),(11.8,10.6))),
        '克':(((.7,2.2),(11.3,2.2)),((6,.3),(6,4.2)),
             ((2.3,4.2),(9.7,4.2),(9.7,7),(2.3,7),(2.3,4.2)),
             ((4.7,7),(4.1,9.3),(2.7,10.6),(.5,11.3)),
             ((7.2,7),(7.2,10.2),(8.1,11),(10.5,11),(11.3,10.5),(11.3,9))),
        '大':(((.6,4.3),(11.4,4.3)),((6,.5),(6,3.1),(5.4,6.3),(3.7,9.1),(.6,11.4)),
             ((6.1,4.4),(7.6,7.6),(9.4,9.9),(11.4,11.3))),
        '学':(((2,.7),(3.3,2.5)),((5.3,.4),(6.4,2.4)),((10,.4),(8.5,2.9)),
             ((.9,5.3),(.9,3.2),(11.2,3.2),(11.2,5.3)),
             ((2.8,5.2),(8.9,5.2),(6,7.1),(6,10.8),(5.5,11.3),(3.7,11.3)),
             ((.5,8),(11.5,8)))
    }
    for j,char in enumerate('昆山杜克大学'):
        def point(p):
            return .546+(j-2.5)*.493+(p[0]-6)*.0305,4.503+(6-p[1])*.0305,5.53
        for line in strokes[char]:
            for p,q in zip(line,line[1:]):
                plane.line('142951',point(p),point(q),.0157,6)

def plaque(s):
    # Three baselines, pale cladding clips, and the triangular relief.
    a=Plane(s,0,0,-1,0)
    university_name(a)
    lettering(s,a,'DUKE KUNSHAN',.546,4.126,5.526,.239,'142951')
    lettering(s,a,'UNIVERSITY',.546,3.803,5.526,.239,'193458')
    for j,c in enumerate(('1e3a66','367776','1e3a66')):
        x=-1.641
        path=(((x-.615,3.716),(x-.231,4.402),(x+.072,4.112),(x-.115,3.716)),
              ((x-.231,4.402),(x,4.681),(x+.213,4.358),(x+.072,4.112)),
              ((x+.072,4.112),(x+.213,4.358),(x+.627,3.716),(x+.371,3.716)))[j]
        quad(s,c,[a.p(x+(u-x)*1.13,y,5.52) for u,y in path],1.,True)
    for j in range(6):
        a(-2.877+1.149*j,4.673,5.48,.056,.056,.023,'625e54')
        a(-2.877+1.149*j,3.575,5.48,.056,.056,.023,'625e54')
    for j in range(3):
        box(s,'554d43',-5.11,3.466,(j-1)*2.723,.384,.048,.18)
        box(s,LAMPS,-5.11,3.433,(j-1)*2.723,.256,.021,.119)
    # Cast tables against the inner wall and folded shade stands. Neither
    # extends into the centre lane. The site changes its top banner by event.
    for i in range(3):
        x=-3.71+i*1.741
        box(s,'938e81',x,.785,4.215,1.696,.073,.651)
        for q in (-1,1):
            box(s,'575951',x+q*.716,.41,4.219,.044,.748,.425)
    for j in range(3):
        x=-4.15+.82*j
        s.disk('484d4b',x,.112,-4.011,.362,.114,n=10)
        s.disk('535955',x,1.38,-4.011,.03,2.536,n=8)
        s.disk(('254771','355349','30503e')[j],x,1.711,-4.011,.211,1.568,.099,n=9)
        s.disk('dddccd',x,1.387,-4.011,.189,.053,n=9)

def shelter(s):
    # The rounded slung bucket used on the grandstand is mounted here
    # over individual aluminium supports, with a separate end wheel.
    from precincts43 import shell
    for j in range(8):
        z=(j-3.5)*.704
        shell(s,-.087,.17,z,'2072cb' if j%2 else '216bbb',j,True)
        box(s,'c4c6bf',-.193,.391,z,.297,.058,.454)
    box(s,'e1e4e1',.125,.319,0,.088,.084,5.868)
    for j in range(8):
        for x in (-.327,.125):box(s,'e1e4df',x,.399,(j-3.5)*.704,.066,.111,.066)
    box(s,'d8d7cd',-.327,.312,0,.088,.084,5.868)
    for z in (-2.817,-1.367,1.367,2.817):
        box(s,'9ea5a2',.129,.245,z,1.302,.089,.108)
        for x in (-.403,.611):
            s.reed('454849',(x,.11,z-.059),(x,.11,z+.051),.105,9)
            box(s,'914c37',x,.217,z,.122,.101,.082)
    for z in (-3.027,3.027):
        s.reed('f1eee2',(-.433,2.231,z),(-.433,.304,z),.032,7)
        s.reed('ddddcf',(-.438,.29,z),(.867,.29,z),.033,6)
        s.reed('b3bdc2',(-.405,2.198,z),(-.307,1.963,z),.026,6)
    for h in (.296,1.337):
        box(s,'d4dad6',.866,h,0.,.065,.048,6.128)
    for j in (-1,1):
        u=1.23*j
        a=Plane(s,.831,0,-1,0)
        from wayfinding67 import logo,text
        logo(a,u-.316,1.596,.016,.364,True)
        for j,label in enumerate(('DUKE','KUNSHAN','UNIVERSITY')):
            text(a,u+.147,1.697-j*.107,.016,label,.415,.073)


def residence_bays(S,put,flat):
    import fronts51
    # Folded plate seams over the existing supports at the main elevated
    # red bays. Only use the actual first level of a continuous multi-storey
    # run. Smaller reveals belong to the low entrance or the return jamb.
    import re
    index=0
    for key,rows in list(flat.items()):
        match=re.fullmatch(r'fwRed(\d+)x(\d+)x(\d+)b1t0',key)
        if not match or int(match[2])<59:continue
        span,h=int(match[2])*.1,int(match[3])*.1
        for x,y,z,_,angle in rows:
            if not 6.7<y<7.9:continue
            s=S()
            a=Plane(s,x,z,math.sin(angle),math.cos(angle))
            top=y-h*.5-.395
            a(0,top-.053,.114,span+.51,.118,1.071,'652322')
            a(0,top-.014,.63,span+.54,.068,.104,'b5342e')
            for i in range(round(span/.917)):
                f=(i+.5)/round(span/.917)-.5
                a(f*span,top-.123,.027,.012,.024,.954,'452928')
                if i%2==1:
                    a(f*span,top-.115,.316,.124,.046,.091,'f5dab2')
            room=next((k for k,(bx,bz,_,_) in fronts51.CANTILEVERS.items()
                       if math.hypot(bx-x,bz-z)<.03),None)
            if room in fronts51.LOGGIAS:fronts51.lobby(a,span,top)
            elif room:fronts51.canopy(a,span,top)
            # Existing V supports stay visible. Thin expansion covers and
            # a folded drip under the red face stop short of the silver legs.
            for q in (-1,1):
                a(q*(span*.5+.137),top+.248,.683,.271,.564,.062,'ad2e2c')
                a(q*(span*.5+.278),top+.235,.677,.028,.537,.053,'71211f')
            for i in range(1,8):
                a((i/8-.5)*span,top+.236,.672,.014,.424,.021,'7e211e')
            put('fw50Loggia'+str(index),s,x,z,38 if room in fronts51.LOGGIAS else 52)
            index+=1
    return index

def innovation(S,put):
    # 4983, 4993, 5003–5007. The existing wooden soffit and silver round
    # columns set the alignment. Maintain the public entrance at -148.20.
    from fronts51 import glass
    s=S()
    a=Plane(s,-140.,116.16,0,-1)
    for j in range(9):
        mid=-(j+.5)*8.
        a(mid,2.354,-.102,7.994,4.69,.099,'303c40')
        for i in range(5):
            u=mid+1.599*(i-2)
            a(u,2.216,.039,1.571,3.323,.063,GLASS)
            a(u,4.233,.04,1.561,.721,.073,'435e70')
            a(u,3.834,.102,1.616,.092,.147,'5c696b')
            a(u,3.868,.18,1.611,.044,.025,ALU)
            a(u-.8,2.616,.087,.066,4.061,.179,GASKET)
            a(u-.8,2.612,.176,.041,4.07,.038,ALU)
        a(mid,4.617,.081,8.,.103,.244,DARK)
        a(mid,4.677,.193,8.,.063,.045,'785043')
        a(mid,4.515,.109,8.,.052,.127,ALU)
        if j==1:
            # Closed service leaves in the line of the windows.
            x=-140.-mid
            a(mid,1.961,.154,3.087,3.722,.114,'353331')
            glass(Plane(s,x,116.16,0,-1),'passage',3.078,.093,2.948,3.887,.244)
            for q in (-1,1):
                a(mid+q*1.56,1.981,.42,.085,3.794,.127,SILVER)
                a(mid+q*2.784,.332,.171,2.365,.546,.345,'cfcbbe')
                a(mid+q*2.784,.609,.215,2.375,.071,.443,'aea999')
                a(mid+q*2.784,.548,.361,2.374,.031,.039,'655f54')
        else:
            a(mid,.332,.171,7.984,.546,.345,'cfcbbe')
            a(mid,.609,.215,7.997,.071,.443,'aea999')
            a(mid,.548,.354,7.981,.031,.035,'655f54')
            for i in range(-2,3):a(mid+i*1.597,.318,.352,.013,.537,.024,'887c70')
    put('fw50Innovation',s,-104.,116.16,38)
    s=S()
    # Gray stretcher paving and the fine slot drain stop at the column bay.
    tile(s,'9f9b92',-104.,.077,114.476,71.976,3.399)
    put('fw50ArcadeStone',s,-104,114.476,54)
    s=S()
    box(s,'4e504e',-104,.091,112.899,71.978,.021,.079)
    box(s,'bbb7ab',-104,.103,112.928,71.978,.021,.018)
    for i in range(48):
        box(s,'b9b7ab',-139.251+1.5*i,.104,112.897,.042,.014,.072)
    put('fw50ArcadeChannel',s,-104.,112.902,52)

def observatory(S,put):
    # 5129, 5132, 5133. Stone stair alignment and the original observatory
    # surface stay untouched. The ring spans and hatch follow its radius.
    s=S()
    for j in range(72):
        a=math.tau*j/72.
        b=math.tau*(j+1)/72.
        def pos(ang,r,y):return (-237.+math.sin(ang)*r,y,170.8+math.cos(ang)*r)
        for y,h,r,c in ((1.177,.106,2.565,'5b5f5e'),(1.297,.08,2.557,'a2a6a4'),
                        (1.708,.031,2.567,'737772'),(1.764,.027,2.568,'dfded8')):
            quad(s,c,[pos(a,r,y),pos(b,r,y),pos(b,r,y+h),pos(a,r,y+h)],1.,True)
        if j%6==0:
            s.reed('787e7c',pos(a,2.557,1.277),pos(a,2.557,1.725),.012,5)
    for side in (-1,1):
        a=Plane(s,-237.,170.8,0,side)
        a(0,1.443,2.57,.483,.537,.039,'747a7b')
        a(0,1.428,2.604,.424,.492,.042,'9da4a5')
        a(.121,1.411,2.64,.063,.034,.027,'515354')
        for i in range(4):a(0,1.269+.043*i,2.628,.32,.017,.016,'777e80')
    put('fw50Observatory',s,-237.,170.8,52)
    s=S()
    rng=random.Random(5133)
    for x0 in (-240.17,-233.83):
        for z0 in (117.,123.,129.,135.,141.,147.,153.):
            for j in range(11):
                phi=j*math.tau/11.
                x=x0+.581*math.sin(phi)
                z=z0+.581*math.cos(phi)
                s.blob(rng.choice(BUSH[:4]),(x,.133,z),(.378,.248,.335),6,3)
                for i in range(9):
                    s.leaf(rng.choice(BUSH),(x,.162,z),rng.random()*6.28,.247+rng.random()*.187,
                           rng.uniform(.09,.273),.045,.031)
    put('fw50DomeGrass',s,-237,136.,51)

def install(S,put,flat,data):
    innovation(S,put)
    observatory(S,put)
    data['site50']['residenceBays']=residence_bays(S,put,flat)
