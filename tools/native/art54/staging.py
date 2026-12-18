"""Exhibition furniture. All layouts share the same 4.94 x 1.54 clearance."""
from math import pi, cos, sin
from .shop import AL, BRASS, ASH, INK, MILK, COL, LEAF

# A theme accent, rather than a random tint for every stand.
HUES=dict(zip('AIRLCHDPVWBG','tobmrnvbyght',strict=True))

def breaks(group, row):
    """Number of showcases per tier. Zero denotes a continuous bench."""
    style=group['style']
    if style in '岛阶藤场':return (3,4)[row]
    if style=='台' and group['key'][0] in 'DIAPH':return (2,3)[row]
    return 0

def plinth(o,g,j,row,tier,n,far):
    style=g['style']
    col=COL[HUES[g['key'][0]]]
    groups=breaks(g,j)
    span=len(row)
    for segment in range(groups):
        sub=row[round(segment*span/groups):round((segment+1)*span/groups)]
        if not sub:continue
        left=sub[0][1][0]-sub[0][2][0]/2-.038
        right=sub[-1][1][0]+sub[-1][2][0]/2+.038
        x=(left+right)/2
        z=(-.376,.399)[j]
        w=right-left
        d=.704
        a,b=divmod(int(g['key'][1:])+segment*2+j,4)
        y=tier+(0,.087,.162,.061)[b]
        for i,p,size,yaw in sub:p[1]=y
        if style in '岛藤':
            stone=style=='岛'
            c=('aaaea6','aca29a','bcb19f','969e98')[b] if stone else ('82603e','a57847','945f45','765634')[b]
            o.loft(c,[(0,w-.084,d-.082,x,z),(.052,w-.036,d-.041,x,z),
                      (y-.061,w-.039,d-.032,x,z),(y-.026,w-.074,d-.075,x,z)],8,.29 if stone else .53)
            if not far and not stone:
                for k in range(4):
                    o.loft(ASH,[(y*(k+1)*.176,w-.022,d-.02,x,z),
                                (y*(k+1)*.176+.018,w-.022,d-.02,x,z)],8,.47)
            o.loft('ddd8c9' if stone else 'd6bb8c',[(y-.04,w,d,x,z),(y,w,d,x,z)],8,.31)
        elif style=='场':
            o.box('505d68',x,y-.044,z,w,.088,d)
            for sign in (-1,1):
                u=x+sign*(w*.5-.095)
                for q in (-1,1):
                    o.bar(AL,(u,.021,z+q*.27),(u,y-.059,z-q*.217),.022)
                if not far:o.box(INK,u,.024,z,.089,.048,.636)
            o.box(col,x,y-.056,z+.352,w-.04,.041,.024)
        elif style=='阶':
            # Inset toe kick and book-matched cap over a masonry body.
            o.box(INK,x,.037,z,w-.103,.074,d-.078)
            o.box('949386',x,y*.5,z,w-.041,y-.086,d-.013)
            o.box('d6bea0',x,y-.038,z,w,.076,d)
            if not far:
                for i in range(1,int(y/.175)):
                    o.box('737974',x,.175*i,z+d*.5-.005,w-.041,.009,.013)
        else:
            o.box(INK,x,.056,z,w-.15,.091,d-.16)
            o.box(col,x,y*.5,z,w-.19,y-.113,d-.207)
            o.box('cec4a8',x,y-.046,z,w,.092,d)
            if not far:
                o.box(AL,x,y-.119,z,w-.145,.056,d-.146)
                for s in (-1,1):
                    o.box('816044',x+s*(w*.5-.104),y*.5,z+.236,.065,y-.104,.051)

def shelter(o,g,y,z,w,far):
    # Open timber gable, textile scallops, gallery arch or double clerestory.
    style=g['style']
    key=g['key']
    hue=COL[HUES[key[0]]]
    n=int(key[1:])
    if style not in '架窗坊车柜' and not (n in (2,7) and style=='台'):return
    if style=='柜' and n%2:return
    if style in '架窗坊车':
        h=y+.946 if style!='车' else 2.094
    else:
        h=2.114
        for side in (-1,1):
            o.box('493937',side*2.395,h*.5,z-.31,.093,h,.121)
        o.box('654f43',0,h,z-.31,w,.091,.109)
    if style in '车柜':
        if style=='柜':
            for i in range(13):
                x=(i-6)*w/13
                o.bar(hue if i%2==0 else MILK,(x,h+.119,z-.35),(x,h+.014,z+.574),.033)
                o.box(hue if i%2==0 else MILK,x,h+.063,z+.117,w/13,.045,.946)
                o.face(hue if i%2==0 else MILK,x,h-.064,z+.584,w/13,.274,.045,8)
        else:
            for i in range(13):
                x=(i-6)*w/13
                o.face(hue if i%2==0 else MILK,x,h-.14,z+1.125,w/13,.191,.05,8)
    elif style=='窗' or style=='台':
        for f in (-1,1):
            o.bar(hue,(f*2.401,h+.034,z-.31),(f*1.916,h+.31,z-.31),.047)
        o.box(hue,0,h+.311,z-.31,3.87,.077,.088)
        for k in range(11):
            x=(k-5)*.362
            o.box('cc9a4d',x,h+.163,z-.31,.021,.26,.043)
    elif style=='坊' or n%2:
        for k in (-1,1):
            o.bar('4d4542',(k*2.44,h+.08,z-.24),(0,h+.61,z-.24),.054)
            o.bar('bb9058',(k*2.414,h+.033,z-.064),(0,h+.563,z-.064),.032)
            for s in (-1,1):
                x=1.89*s
                o.bar('614736',(x,h+.06,z+k*.133),(x,h+.2,z+k*.133),.051)
        o.box(hue,0,h+.59,z-.141,.153,.146,.756)
    else:
        for i in range(8):
            a=i*pi/8;b=(i+1)*pi/8
            o.bar(hue,(2.36*cos(a),h+.041+.49*sin(a),z-.114),
                       (2.36*cos(b),h+.041+.49*sin(b),z-.114),.046)
    if far:return
    if style in '架窗坊车':
        for k in (-1,1):
            o.bar(BRASS,(k*2.407,h-.375,z-.29),(k*2.033,h-.065,z-.261),.031)
