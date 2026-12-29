"""Employee courtyards. Long white surrounds and short, zinc-clad ends.

F004–059 sees the south fronts of both courtyards. F325–383 separates
the return walls from the roof plants. F562 and F599–622 confirm 07B
from the west. The existing north fronts facing the stadium are tied to
the same material slots. All ground-floor entries keep their coordinates.
"""
from hall69 import Wall
import numpy as np

# Plane, start and end along it, split between the two principal openings.
# B and F have stair returns in the stepped footprint at their south ends.
BANDS={
    '07A':(('s',163.793,292.662,363.481,327.914),),
    '07B':(('w',270.096,115.008,143.965,129.384),('s',120.113,287.698,320.303,0.)),
    '07C':(('s',117.909,327.972,357.156,0.),),
    '07D':(('s',83.258,329.783,360.854,0.),),
    '07E':(('s',82.212,291.023,320.641,0.),),
    '07F':(('w',266.952,35.019,62.974,48.923),)
}
ENDS={
    '07A':('w',291.673,148.819,163.811),
    '07B':('s',145.364,270.116,287.716),
    '07C':('w',326.913,102.137,117.887),
    '07D':('w',328.494,69.638,83.237),
    '07E':('w',289.517,67.335,82.196),
    '07F':('s',64.313,267.042,283.345)
}


def station(g,orientation,plane):
    return Wall(g,plane,0,-1,0) if orientation=='w' else Wall(g,0,plane,0,1)


def bays(g,axis,p,a,b,split):
    from employee69 import PALE,ASH,DARK,VISION,COOL
    w=station(g,axis,p)
    lo,hi=4.304,16.348
    openings=[(a,b)] if not split else [(a,split),(split,b)]
    # The new elevation is above the original threshold band. A deep
    # soffit and roof closing piece return into the folded footprint.
    depth=5.631 if axis=='w' else 2.316
    w.block(a,b,3.616,lo,-depth,.667,PALE)
    w.block(a,b,hi,17.583,-depth,.667,PALE)
    w.block(a,b,17.583,17.663,-depth,.733,ASH)
    w.block(a,b,3.59,3.617,-depth+.061,.598,DARK)
    w.block(a,b,lo,hi,-.441,-.192,DARK)
    if split:w.block(split-.266,split+.266,lo,hi,-.186,.677,PALE)
    for edge in (a,b):
        w.block(edge-.047,edge+.047,3.611,17.619,-depth,.396,DARK)
    for start,stop in openings:
        left=start+.801
        right=stop-.801
        if stop-start>25.:
            left+=.263
            right-=.263
        w.block(start,left,lo,hi,-.42,.667,PALE)
        w.block(right,stop,lo,hi,-.42,.667,PALE)
        w.block(left-.02,right+.02,lo,lo+.096,-.09,.621,DARK)
        w.block(left-.02,right+.02,hi-.112,hi,-.09,.621,DARK)
        # The two horizontal divisions continue behind the deep jambs.
        for i in (1,2):
            y=lo+i*(hi-lo)/3.
            w.block(left,right,y-.198,y+.093,-.132,.128,DARK)
            w.block(left,right,y-.078,y+.113,.109,.344,PALE)
        n=round((right-left)/3.282)
        for j in range(n):
            u=left+(right-left)*j/n
            end=left+(right-left)*(j+1)/n
            narrow=u+(end-u)*(.341 if j%2 else .659)
            # Broad, white verticals alternating with recessed zinc.
            # The shutter rhythm is read best in the east of F325.
            if j:
                w.block(u-.139,u+.131,lo,hi,-.133,.295,ASH)
                w.block(u-.086,u+.086,lo,hi,.27,.452,PALE)
            w.block(narrow-.042,narrow+.042,lo,hi,-.069,.104,ASH)
            for k in range(3):
                y=lo+(hi-lo)*k/3.
                c=COOL if (j*5+k*3)%11 in (0,4,5) else VISION
                w.panel(u,narrow,y,y+(hi-lo)/3.,.052,c)
                w.panel(narrow,end,y,y+(hi-lo)/3.,.049,VISION)
                w.block(u,end,y+.038,y+.116,.054,.084,DARK)
        w.block(left,left+.113,lo,hi,.043,.627,ASH)
        w.block(right-.11,right,lo,hi,.043,.627,ASH)


def cheek(g,axis,p,a,b):
    from employee69 import PALE,ASH,DARK
    w=station(g,axis,p)
    mid=.5*(a+b)
    left=mid-(b-a)*.117
    right=mid+(b-a)*.117
    # Narrow stair core between two zinc faces. Keep the bottom return
    # inside the footprint rather than creating a new obstacle at grade.
    w.block(a,b,3.58,17.561,-2.148,-.113,DARK)
    for u,v in ((a,left),(right,b)):
        n=round((v-u)/1.63)
        w.block(u,v,3.58,17.584,-.361,.098,DARK)
        for j in range(n):
            start=u+j*(v-u)/n
            stop=start+(v-u)/n
            w.panel(start+.011,stop-.012,3.596,17.565,.113,ASH)
    w.block(left,right,3.576,17.59,-.227,.336,PALE)
    for u in (left,right):w.block(u-.036,u+.036,3.572,17.578,.024,.286,DARK)
    w.block(a,b,3.534,3.59,-2.144,.257,DARK)
    w.block(a,b,17.587,17.662,-2.144,.274,ASH)


def draw(shells):
    east_return(shells["07F"])
    for tag,bands in BANDS.items():
        for band in bands:bays(shells[tag],*band)
        cheek(shells[tag],*ENDS[tag])


def covered(tag,x,y,z):
    # Preserve everything below the new soffit and all unobserved
    # courtyard-facing returns. The original limestone core closes
    # the floor and roof. Omit only the covered upper window assemblies.
    test=np.zeros(len(x),dtype=bool)
    for axis,p,a,b,*_ in (*BANDS[tag],ENDS[tag]):
        u,d=(z,x-p) if axis=='w' else (x,p-z)
        test|=(u>a+.026)&(u<b-.026)&(d>-.173)&(d<(4.953 if axis=='w' else 1.818))
    extra=np.zeros(len(x),dtype=bool)
    if tag=='07F':
        extra=(x>353.312)&(z>=32.314)&(z<38.539)&(y<17.556)
    return extra|(test&(y>3.86)&(y<17.532))


def east_return(g):
    # F1178/89, F1203/16/27. The zinc wall continues behind the
    # wide stair pier on 07F. Its last panels have no residential
    # openings. The paler strip is the edge of the recessed back wall.
    from employee69 import cassette,DARK,PALE,ASH
    w=Wall(g,353.984,28.974,1,0)
    cassette(w,-9.649,-3.376,.016,17.59,.105,4)
    w.block(-9.644,-9.425,.023,17.6,-.417,.143,PALE)
    w.block(-3.58,-3.304,.013,17.587,-.534,1.094,ASH)
    w.block(-3.285,-3.059,.013,17.585,.036,.282,DARK)
    w.block(-9.639,-3.307,.01,.243,-.513,.167,DARK)


def roof_datums(doc,binary,put):
    # Five views constrain the frame around the three lights on 07F
    # independently of its higher setback. Its original roof is one
    # connected polygon and stays level throughout. All six equipment
    # screens retain their original plan. The visitor-centre view
    # shows the higher rectangular silhouette above the west roof of B.
    ranges=[(16,35),(35,55),(55,73),(73,92),(92,110),(110,130)]
    for index,(lo,hi) in enumerate(ranges):
        assert doc['nodes'][lo]['name'].startswith('Apartment ranges')
        for i in range(lo,hi):
            n=doc['nodes'][i]
            name=n['name']
            assert name.startswith(('Apartment ranges','Setback rooftop','OC | 07','FD2 | 07'))
            assert 'rotation' not in n
            scale=np.array(n.get('scale',[1.]*3))
            origin=np.array(n.get('translation',[0.]*3))
            for part in doc['meshes'][n['mesh']]['primitives']:
                attr=part['attributes']
                a=doc['accessors'][attr['POSITION']]
                b=doc['bufferViews'][a['bufferView']]
                assert a['componentType']==5126 and b.get('byteStride',12)==12
                offset=b.get('byteOffset',0)+a.get('byteOffset',0)
                p=np.frombuffer(binary,'<f4',3*a['count'],offset).reshape(-1,3).copy()
                x,y,z=(p*scale+origin).T
                service=np.clip((y-17.698)/1.407,0.,1.)
                if not np.any(service) and index!=5:continue
                if index==5:
                    # Preserve the door, transom, entrance lighting and
                    # its original plinth. Keep the roof/coping continuous.
                    offset=-2.398*np.clip((y-3.667)/13.933,0.,1.)
                    offset+=service*.867
                else:
                    offset=service*(1.228 if index==1 else .794)
                p[:,1]+=offset/scale[1]
                if index==5 and name.startswith(('Setback rooftop','OC | 07F | Service',
                                              'OC | 07F | Utility','FD2 | 07F | Folded')):
                    # Roof group sits inboard of the dark eastern return.
                    p[:,0]-=2.261*np.clip((x-330.4)/20.,0.,1.)/scale[0]
                if np.any(offset) or index==5:
                    attr['POSITION']=put(p,'VEC3',True)
