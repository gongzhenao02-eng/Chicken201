"""The far side of the green, across from the Sports Complex.

3655–66 and the roof image give two parallel footways, a run of independent
wooden boxes and a raised verge on the *building* side of the grey walk.
"""
from math import pi,sin,cos,hypot
from random import Random
from survey_parts52 import box,Plane,tile,tone,hedge
from trackgarden69 import SHRUB,LIMES,sprig
from study69 import add_tree

from exterior87.flight import SCULPT_X, SCULPT_Z, SCULPT_ANGLE as ANGLE

# From west to east. One tree before the return onto the service court.
TREE_LINE=((280.097,19.287),(286.544,19.358),(293.221,19.426),(300.783,19.451),
           (307.206,19.218),(314.421,19.443),(322.876,19.104),(329.213,19.355),
           (335.974,19.028),(342.962,18.793),(351.255,19.103),(358.117,19.459))
BEDS=((275.246,317.883),(322.293,362.632))
LIP=15.982
FRAME=(SCULPT_X,SCULPT_Z)
BOX_X=386.246
BOXES=(-.014,3.336,6.592,9.937,16.712,20.031,23.339)
POSTS=(12.313,14.662)


def surfaces(lawn,street,uv):
    def rect(a,b,c,d,green):
        lawn.rectangle([uv(a,b),uv(c,d)],255 if green else 0)
        street.rectangle([uv(a,b),uv(c,d)],0)
    for a,b in BEDS:rect(a,LIP,b,24.313,True)
    rect(317.883,LIP,322.293,24.317,False)
    rect(362.633,LIP,386.871,25.496,False)
    rect(363.335,33.822,375.315,39.678,True)


def blocks(mask,x,z):
    for a,b in BEDS:
        mask[(x>a-.03)&(x<b+.03)&(z>LIP-.019)&(z<24.41)]=0
    mask[(x>317.995)&(x<322.178)&(z>15.373)&(z<24.692)]=1
    mask[(x>363.331)&(x<375.327)&(z>33.783)&(z<39.722)]=0
    dx,dz=x-FRAME[0],z-FRAME[1]
    mask[(abs(dx*cos(ANGLE)-dz*sin(ANGLE))<.455)&(abs(dx*sin(ANGLE)+dz*cos(ANGLE))<1.981)]=0
    for v in BOXES:mask[(abs(x-BOX_X)<.445)&(abs(z-v)<.898)]=0
    for v in POSTS:mask[(abs(x-BOX_X)<.206)&(abs(z-v)<.206)]=0


def planting(flat):
    from clearance67 import discard_sites
    # No tall coincident evergreen crowns screening the blank stone ends.
    discard_sites(flat,lambda x,z:(355.172<x<360.5 and 25.4<z<37.411) or
                  (363.2<x<375.7 and 33.268<z<39.9) or
                  (394.046<x<396.5 and -7.<z<31.782))
    for j,(x,z) in enumerate(TREE_LINE):
        k=(.922,1.183,1.091,1.259,.975,1.249,1.132,1.093,1.227,.946,1.211,1.082)[j]
        add_tree(flat,4,x,z,k,2.399*j,'fwLime' if j%3 else 'fw50Wash')
    for i,(x,z) in enumerate(((366.871,36.556),(372.014,36.767))):
        add_tree(flat,4,x,z,.968+.111*i,1.043+2.399*i,'fwLime')


def roadside(S,put):
    # 3656. A pair of short metal stops occupies the gap in the line.
    s=S()
    for i,z in enumerate(BOXES):
        a=Plane(s,BOX_X,z,-1,0)
        for d in (-.194,.194):
            for u in (-.433,.433):a(u,.118,d,.117,.214,.109,'473329')
            a(0.,.102,d,1.026,.104,.069,'4e382c')
            a(0.,.411,d,1.096,.43,.061,'654939')
        a(0.,.271,.0,1.014,.034,.434,'422f25')
        a(0.,.636,.0,1.068,.042,.479,'3f3423')
        for side in (-1,1):
            a(side*.502,.377,0.,.077,.596,.469,'574636')
            for j in range(11):
                u=(j-5)*.098
                c=('73543d','674733','795e47','674f3f')[(i+3*j)%4]
                a(u,.461,.231*side,.09,.414,.037,c)
                for h in (.326,.601):a(u,h,.251*side,.009,.011,.004,'412f24')
        rng=Random(3656+i)
        for j in range(11):
            sprig(s,rng,BOX_X+.132*cos(j*1.41),.61,z+(j-5)*.089,.126,.079,SHRUB,True,
                  'b34b51' if (j+i)%3==1 else None)
    for z in POSTS:
        s.disk('a8aba7',BOX_X,.287,z,.078,.571,n=12)
        s.disk('878680',BOX_X,.049,z,.128,.082,n=12)
        s.disk('d8b774',BOX_X,.479,z,.08,.051,n=12)
    put('fw69CourtRoadside',s,BOX_X,10.83,28)
    # Across the carriageway there is a hedge, not another avenue.
    for low in (True,False):
        s=S()
        hedge(s,(395.286,-7.623),(395.286,31.441),1.538,1.283,3656,SHRUB,low)
        put(('far' if low else '')+'fw69CourtRoadHedge',s,395.286,10.882,51)


def sculpture(S,put):
    # 3655, 3663. Open black frame in the turf. The pale profiles are
    # solid and stand along the top beam, leaving the opening clear.
    # F1178, F1189, F1203, F1216, F1227. The frame is not square to
    # the path. Its narrow base visibly retreats towards the sports hall.
    a=Plane(S(),*FRAME,cos(ANGLE),-sin(ANGLE))
    a(0.,.101,0.,3.679,.21,.639,'1c1e1f')
    for sign in (-1,1):
        a(sign*1.523,2.306,.0,.179,4.222,.286,'17191b')
        a(sign*1.523,2.306,.144,.12,4.22,.011,'282c2c')
        a(sign*1.523,.473,-.113,.14,.621,.095,'252729')
    a(0.,4.473,.0,3.226,.177,.293,'191c1e')
    a(0.,4.567,.0,3.194,.023,.306,'515450')
    # Retain the six distinct abstract white profiles including the
    # short second one. Gentle weight shifts carry through the ankles.
    for i,(u,h) in enumerate(zip((-1.346,-.747,-.399,.214,.689,1.298),
                                 (1.719,1.31,1.754,1.518,1.69,1.459))):
        lean=(-.082,-.032,.053,-.026,.038,.077)[i]
        y=4.573
        def cast(col,offset,rings):
            shape=[]
            for t,b,r in rings:
                delta=offset(t) if callable(offset) else offset
                x,v,z=a.p(u+delta+lean*t,y+h*t,.019+.024*sin(t*6.1+i))
                shape.append((v,b,r,x,z))
            a.s.skin('a',col,shape,9)
        for q in (-1,1):
            cast('f5f4ef',q*.052,[(0.,.053,.066),(.047,.037,.042),(.154,.046,.057),
                 (.263,.042,.053),(.389,.059,.068),(.479,.06,.069)])
            # A continuous taper, with the upper part merging into the
            # shoulder. No small features beyond the resolved silhouette.
            cast('f7f6ed',lambda t:q*(.132-.29*(t-.578)**2),
                 [(.426,.006,.009),(.454,.024,.029),(.513,.023,.025),
                  (.567,.034,.039),(.623,.028,.033),(.717,.041,.046),
                  (.754,.038,.041),(.78,.011,.012)])
        cast('f7f7ed',0.,[(.382,.055,.053),(.461,.116,.081),(.524,.106,.092),
             (.665,.119,.092),(.748,.13,.092),(.784,.119,.089),(.822,.049,.049),
             (.851,.053,.052),(.863,.076,.071),(.924,.091,.091),(.979,.064,.07),(1.,.008,.008)])
    put('fw69CourtFrame',a.s,*FRAME,28)


def verge(S,put):
    for low in (False,True):
        prefix='far' if low else ''
        for j,(a,b) in enumerate((*BEDS,(363.335,375.315))):
            s=S()
            z=LIP if j<2 else 33.822
            # Low edging and bedding are on the building side only.
            if not low:
                for v in range(round(b-a)):
                    width=(b-a)/round(b-a)
                    box(s,'747369',a+(v+.5)*width,.105,z+.086,width-.012,.201,.168)
            else:
                box(s,'747369',(a+b)*.5,.105,z+.086,b-a,.201,.168)
            hedge(s,(a+.441,z+.927),(b-.421,z+.927),1.172,.446,3363+j,LIMES,low)
            hedge(s,(a+.591,z+4.449),(b-.593,z+4.449),1.477,.715,373+j,SHRUB,low)
            rng=Random(3663+j)
            for v in range(round((b-a)/3.89)):
                x=a+2.026+v*3.876
                if x>b-.781:continue
                t=z+4.698
                h=rng.uniform(.823,1.563)
                sprig(s,rng,x,.076,t,h,.627,SHRUB,low)
                sprig(s,rng,x+.591,.059,t-.183,h*.747,.468,LIMES,low)
            put(prefix+'fw69CourtVerge'+str(j),s,(a+b)/2,z+2.738,51)
    # The red vertical return in the recess to the left of 3664.
    s=S()
    box(s,'99322a',374.103,1.573,44.388,.221,3.146,.398)
    box(s,'a43329',352.259,1.576,69.402,.287,3.144,.467)
    put('fw69CourtReturns',s,361.,55.,28)


def install(S,put,flat):
    planting(flat)
    verge(S,put)
    sculpture(S,put)
    roadside(S,put)
