"""Raised campus lettering. Reuse Campus UI outlines as short horizontal
spans on the face plane. No photograph or extra client texture is shipped."""
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageFont, ImageDraw
from survey_parts52 import Plane,quad,box,tile

@lru_cache(None)
def glyphs(text):
    font=ImageFont.truetype(str(Path(__file__).resolve().parents[2]/'shared/typography/CampusUI.otf'),24)
    l,t,r,b=font.getbbox(text)
    im=Image.new('L',(r-l+1,b-t))
    draw=ImageDraw.Draw(im)
    draw.text((-l,-t),text,fill=255,font=font)
    # The distributed subset lacks these characters. The strokes have the
    # same em box as the CJK characters in the name of the school.
    paths={'防':[(2,22,2,3,8,3,5,10,8,14,7,17,4,17),(14,1,16,5),(9,6,22,6),(14,6,13,13,9,21),(14,11,20,11,19,21,16,21)],
           '径':[(7,1,1,7),(7,7,1,14),(5,11,5,22),(9,3,20,3,16,8,9,12),(12,6,22,12),(10,14,20,14),(15,14,15,21),(8,21,22,21)]}
    paths['博']=[(5,1,5,23),(1,8,9,8),(8,4,23,4),(19,1,21,3),
                (10,15,10,7,21,7,21,15),(10,10,21,10),(10,13,21,13),(15,1,15,15),
                (8,17,23,17),(19,15,19,22,16,22),(11,18,13,21)]
    paths['美']=[(7,1,9,4),(17,1,15,4),(3,5,21,5),(5,9,19,9),(2,13,22,13),
                (12,5,12,14,10,18,7,20,2,22),(2,16,22,16),(13,16,16,20,22,22)]
    for j,ch in enumerate(text):
        if ch not in paths:continue
        u=round(font.getlength(text[:j]))-l
        draw.rectangle((u,0,u+23,im.height-1),fill=0)
        for line in paths[ch]:draw.line([(u+x,y) for x,y in zip(line[::2],line[1::2])],fill=255,width=2)
    rects=[]
    active={}
    for j in range(im.height):
        i=0
        while i<im.width:
            if im.getpixel((i,j))<99:i+=1;continue
            k=i
            while i<im.width and im.getpixel((i,j))>=99:i+=1
            key=k,i
            if key in active and active[key][3]==j:active[key][3]+=1
            else:
                rec=[k,i,j,j+1]
                rects.append(rec)
                active[key]=rec
    return im.width,im.height,rects

def text(a,u,y,d,label,w,h,ink='f2f2eb',rotate=False):
    width,height,spans=glyphs(label)
    def pt(x,v):
        x=(x/width-.5)*w
        v=(.5-v/height)*h
        return a.p(u+v,y-x,d) if rotate else a.p(u+x,y+v,d)
    for x0,x1,y0,y1 in spans:
        quad(a.s,ink,[pt(x0,y1),pt(x1,y1),pt(x1,y0),pt(x0,y0)])

def logo(a,x,y,d,k,white=False):
    # Mountain emblem, three disjoint facets and a negative-space chevron.
    for c,part in [('1f3d74',[(-.5,-.38),(-.143,.202),(.027,-.014),(-.22,-.38)]),
                   ('2c897a',[(-.123,.223),(0,.43),(.137,.205),(.046,.02)]),
                   ('1f3d74',[(.058,-.006),(.157,.171),(.50,-.38),(.294,-.38)])]:
        quad(a.s,'f4f5ef' if white else c,[a.p(x+i*k,y+j*k,d) for i,j in part],both=True)

def arrow(a,x,y,d,right=False,k=.093):
    q=1 if right else 0
    a(x,y,d,k*(1.6 if q else .31),k*(.31 if q else 1.6),.008,'f1f1ed')
    for sign in (-1,1):
        pts=[(.81,0),(.17,.71),(-.04,.51),(.43,0)]
        quad(a.s,'f1f1ed',[a.p(x+k*((-i if right=="left" else i) if q else sign*j),y+k*(sign*j if q else i),d+.005) for i,j in pts],both=True)

def hall_c(a,u,d):
    a(u,.059,d,.772,.112,.21,'8e8c81')
    a(u,.911,d,.722,1.717,.122,'aba797')
    a(u,1.723,d+.061,.724,.009,.018,'4d514d')
    a(u,1.775,d,.731,.016,.136,'d5d2c7')
    a(u+.353,.908,d+.063,.017,1.719,.012,'173756')
    logo(a,u-.232,1.58,d+.068,.126)
    ink='192e43'
    text(a,u-.082,1.286,d+.069,'C',.217,.263,ink)
    text(a,u-.048,1.018,d+.069,'本科生公寓',.491,.095,ink)
    text(a,u+.265,.958,d+.07,'UNDERGRADUATE RESIDENCE',1.268,.047,ink,True)

def junction(s):
    # 4038. The road approaches from the north. Face the sign to the
    # junction rather than edge-on along the kerb.
    a=Plane(s,41,-140,-.19,-1)
    for q in (-1,1):
        a(q*.67,1.13,0,.074,2.26,.09,'453225')
        a(q*.566,1.442,.058,.008,1.487,.013,'eff1ed')
        a(0,1.442+q*.744,.058,1.14,.008,.013,'eff1ed')
    a(0,1.442,0,1.257,1.636,.088,'132e51')
    logo(a,0,2.077,.054,.135,True)
    text(a,0,1.965,.056,'DUKE KUNSHAN UNIVERSITY',.704,.036)
    for name,cn,y,w in [('ACADEMIC BUILDING','学术楼',1.791,.952),
                        ('SERVICE BUILDING','服务楼',1.345,.879),
                        ('RESIDENCE HALL','学生公寓',1.128,.803)]:
        text(a,0,y,.059,name,w,.063)
        text(a,0,y-.1,.059,cn,.078*len(cn),.07)
    arrow(a,0,1.529,.058)
    arrow(a,0,.869,.058,True)
    from survey_parts52 import hedge
    hedge(s,(40.157,-140.125),(42.52,-140.125),.756,.429,4038)
    box(s,'b9b7ae',39.887,.068,-139.862,.156,.151,2.364)
    box(s,'ccc6bc',41.153,.063,-140.658,2.68,.136,.154)
