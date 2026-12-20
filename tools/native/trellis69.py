"""4145–4151. Both runs use the same column line and opening above
the transverse service lane. X increases along the walk, Z to the seats.
"""
from math import sin,cos,pi
from survey_parts52 import box,Plane,IVORY,ALU
from detail67 import paving

Z=-58.826
PITCH=4.39
RUNS=((-313.10,3),(-286.76,2))
DECK=.211
LEFT=-1.644
RIGHT=1.644


def posts(s):
    # Primary steel and corner end posts. No second row behind the mesh.
    for start,n in RUNS:
        width=PITCH*n
        mid=start+.5*width
        for q in (-1,1):
            z=Z+q*RIGHT
            for i in range(n+1):
                x=start+i*PITCH
                box(s,'dedfd8',x,1.915,z,.155,3.436,.148)
                box(s,'898f8e',x,.189,z,.221,.341,.227)
                box(s,'858784',x,3.491,z,.173,.056,.164)
            box(s,'dfe0dc',mid,3.624,z,width+.206,.149,.132)
        for i in range(n+1):
            x=start+PITCH*i
            box(s,IVORY,x,3.694,Z,.129,.156,3.399)
            box(s,'a0a29d',x,3.613,Z,.123,.014,3.299)
    # The opening above the roller door route is entirely free of columns.
    x0=RUNS[0][0]+RUNS[0][1]*PITCH
    x1=RUNS[1][0]
    for q in (-1,1):
        box(s,'cacdc5',(x0+x1)/2,3.624,Z+q*RIGHT,x1-x0-.201,.15,.132)


def wire(s):
    # Thin, tensioned wires; never a solid sheet with an alpha texture.
    for start,n in RUNS:
        width=PITCH*n
        for i in range(1,9):
            box(s,'777f7e',start+width/2,3.685,Z+LEFT+i*3.288/9,width,.006,.006)
        for i in range(n*9):
            box(s,'747d7b',start+(i+.5)*PITCH/9,3.691,Z,.006,.006,3.287)
        for i in range(n):
            # Seen edge-on as a group of three slim blades before the span.
            for u in (.329,.673,1.017):
                x=start+PITCH*i+u
                box(s,'d9d9d3',x,3.725,Z,.072,.104,3.406)
                box(s,'9b9f9b',x,3.669,Z,.069,.013,3.271)


def floor(s):
    for start,n in RUNS:
        w=PITCH*n
        mid=start+w/2
        a=Plane(s,mid,Z,0,1)
        a(0,.081,0,w,.187,3.163,'908d84')
        paving(a,0,0,w,3.115,DECK,.915,.777,True,'a6a6a1')
        # Five transverse joints per pair of slabs, offset every other row.
        for side in (-1,1):
            a(0,.134,side*1.622,w+.081,.233,.138,'aca99e')
        # Flush ramp across the service opening, returning to the same
        # datum as the road. No raised stone block in front of the shutter.
        for q in (-1,1):
            if start==RUNS[0][0] and q==-1:continue
            for j in range(9):
                x=(w/2+(j+.5)*.24)*q
                h=DECK-(DECK-.029)*(j+.5)/9
                a(x,h/2,0,.241,h,3.125,'a7a49c')
    # Two full-width exterior risers, the lower one entirely in front
    # of the first post. The upper slab is the finished walk datum.
    x=RUNS[0][0]
    for i in range(2):
        h=(i+1)*DECK/2
        for j in range(4):
            z=Z+(j-1.5)*.786
            box(s,'a8a69e',x-.624+.416*i,h/2,z,.414,h,.781)
            box(s,'bbb9b0',x-.801+.416*i,h-.009,z,.054,.018,.779)


def heights(grid):
    for start,n in RUNS:
        end=start+n*PITCH
        for i in range(int((start-2.55)*4),int((end+2.55)*4)+1):
            d=max(start-i*.25,i*.25-end,0.)
            if start==RUNS[0][0] and i*.25<start:
                if d>.832:continue
                y=DECK if d<.416 else DECK/2
            else:
                if d>2.16:continue
                y=DECK-(DECK-.029)*d/2.16
            for j in range(-242,-228):
                if abs(j*.25-Z)<1.564:grid[i*8192+j]=round(y*1000)
