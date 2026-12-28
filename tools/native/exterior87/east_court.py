"""The track-side court of residences 15B and 15C.

本科生宿舍 00:38.86 / 00:41.99 shows a stagger between two separate
low study rooms. IMG_3867 identifies C by its sign. The silver entrance,
plant labels and the walk out to the track are already surveyed. Keep
them and the two playable doors at their original coordinates.
"""
from math import pi
import numpy as np

B_EDGE,C_EDGE=-136.233,-153.744
B_LINER,C_LINER=-131.08,-158.20
B_EXTENT=(208.66,220.437)
C_EXTENT=(235.975,246.782)
B_FRONT,C_FRONT=-145.996,-144.65
B_WALL,C_WALL=-134.43,-154.69
B_X,C_X=210.392058824,205.495823529
# IMG_3862. The pickup point uses the existing door 39 assembly. Its survey
# mesh is named for the courtyard, whereas the directory calls it 15B 1003.
MEDIA_DEPTH=.883
MEDIA_CENTER=C_X+1.264
MEDIA_SPAN=7.326
B_STAIR=(220.437,228.414)
C_LINK=(220.942,225.938)
# The long back walls have different jambs on the other elevations.
# Do not cut through either of the splayed red upper bays on V supports.
B_OPEN=((183.495,194.08,-121.441),(229.177,236.39,-121.609))
C_OPEN=((186.628,196.52,-168.793),)
B_COLS=(170.18,177.01,184.25,191.49,198.73,205.97,229.32,235.91,242.09,247.71)
C_COLS=(173.82,180.31,187.17,194.02,200.27,212.36,219.51,235.19)
COLUMNS=tuple((x,B_EDGE+.346) for x in B_COLS)+tuple((x,C_EDGE-.35) for x in C_COLS)+\
    tuple((x,B_LINER-.388) for x in (170.18,177.01,184.25,191.49,205.97,229.32,235.91,247.71))+\
    tuple((x,C_LINER+.39) for x in (173.82,180.31,187.17,194.02,200.27,219.51))+\
    tuple((x,back+delta) for slots,xs,delta in ((B_OPEN,B_COLS,-.34),(C_OPEN,C_COLS,.34))
          for a,b,back in slots for x in xs if a+.38<x<b-.38)
BEDS=((171.2,-153.6,188.8,-148.8),(196.4,-153.6,202.,-148.8),
      (172.,-143.6,189.6,-136.4),(195.2,-143.6,207.2,-136.4),
      (210.8,-153.6,225.2,-149.6),(220.8,-140.8,231.6,-136.4),
      (234.4,-140.8,247.2,-136.4))
HEDGES=((173.6,184.88,-152.59),(196.93,199.39,-152.56),
        (172.75,186.24,-137.38),(196.18,205.49,-137.38),
        (212.13,218.72,-152.62),(221.36,228.61,-137.35),(236.32,245.93,-137.35),
        (232.56,234.84,-152.504))
# The return between the two staggered walks in dcourt69.SPINE_PADS.
TREE_STRIP=(150.,-136.4,153.2,-122.4)
TREE_WELL=(142.8,-139.6,144.8,-137.6)
WEST_LAWN=(156.,-144.,168.,-140.)
WALK_TREES=((151.78,-135.49),(151.932,-127.639),(151.432,-123.912),(143.69,-138.55))


def upper_cut(i,material,p,idx,x,z):
    """Cut the tall glazed bays along their existing panel joints."""
    from .residence_court import recess
    b=i<650
    a0,a1=B_STAIR if b else C_LINK
    face=-136.015 if b else -156.05
    edges=(B_EDGE,face) if b else (C_EDGE,-152.539,face)
    if i in (597,669) and 'cement' in material:
        for edge in edges:
            recess(p,idx,edge,(-1 if b else 1)*(3.91 if edge==face else 1.19))
    cut=(x>a0)&(x<a1)&(abs(z-face)<.283)&(i in (604,605,606,676,677,678))
    if i in (606,678) and 'glazing' in material:
        for edge in edges:
            cut|=abs(z-edge+(.061 if b else -.061))<.004
    return cut


def media_front(z,triangles):
    """Recess the signed doorway as one piece and replace only opaque panes."""
    near=z> -158.
    assert near.any() and not near.all()
    assert (near[triangles].any(1)==near[triangles].all(1)).all()
    # The instance origin is rounded to a millimetre. Register to the back
    # of the red jamb in fronts51.low_hall before matching the thin panels.
    datum=z[near].min()-.69+1.627/2
    assert abs(datum-C_EDGE)<.001
    depth=z[triangles]-datum
    keep=np.ones(len(triangles),dtype=bool)
    # Backing, door backing, leaves with transoms, and four fixed lights.
    # The threshold, contrast strips, handles and lettering stay intact.
    for lo,hi,count in ((.088,.274,1),(.7555,.8285,1),(.862,.904,4),(.8345,.9215,4)):
        panel=((abs(depth-lo)<.0001)|(abs(depth-hi)<.0001)).all(1)
        assert panel.sum()==12*count
        keep[panel]=False
    z[near]+=C_EDGE-datum-MEDIA_DEPTH
    return triangles[keep]


def register(rules):
    table=rules['iris']['campus']
    def remove(key,condition):
        table[key][:]=[row for row in table[key] if not condition(row[0],row[2])]
    # The old service lane is a planted verge beside the D walk. The
    # remaining painted lines and chevrons otherwise float above grass.
    remove('fwHatch',lambda x,z:(x,z)==(148.,-175.))
    remove('fwLine',lambda x,z:(x==144. and z in (-200.,-204.,-208.)) or
           (x in (162.,166.) and z==-122.))
    # Lay the surviving drain against the west edge of the walk. Use
    # its nine original pieces and finish flush at both landings.
    slots=[row for row in table['fw43Slot'] if row[0]==145.1 and -212.<row[2]<-189.6]
    for i,row in enumerate(sorted(slots,key=lambda p:-p[2])):
        step=(213.-189.64)/len(slots)
        scale=step/2.401
        row[0]=round(146.145-.099*scale,5)
        row[2]=round(-189.64-(i+.5)*step,5)
        row[3]=round(scale,6)
    for k in ('fwRed7x108x38b1t1','fwRed7x98x38b1t1','fwRedEntryDrain',
              'fwRedApron','fwRedEntryCanopy'):
        remove(k,lambda x,z:204.<x<247. and -152.<z< -144.)
    # The central walk widens only at the landings. Stop the old repeating
    # paving and its inlaid covers at the garden, including obsolete roots.
    for k in ('fwPath360','fwBorder0','fwGrate','fwWell'):
        remove(k,lambda x,z:169.6<x<244. and -151.<z< -142.)
    for k in ('fwFineReveal8x11','fwFineReveal9x11','fwFineReveal10x11','fwFineReveal13x11'):
        remove(k,lambda x,z:169.8<x<248.13 and
               any(abs(z-v)<.004 for v in (-136.294,-136.075,-153.683,-152.479,-155.989)))
    remove('fwFineReveal8x11',lambda x,z:abs(x-169.715)<.005 and -136.25<z< -128.92)
    remove('fwFineReveal7x11',lambda x,z:abs(x-173.221)<.005 and -160.01<z< -153.74)
    # Leave the nearby cycle shelter and the existing C sign assembly alone.
    # The duplicated advertising panel sat between the two study windows.
    for k in ('posters','bed1','bench'):
        remove(k,lambda x,z:194.<x<218. and -150.<z< -145.)
    for k in ('fwFineTree','fwLime','canopy0','canopy2','canopy4','petals','fw50Wash'):
        remove(k,lambda x,z:169.<x<246. and -154.<z< -136. and
               x in (190.091,201.021,177.495,184.998,213.92,225.832))
    for k in ('fw43Root0','fw43Root1','grass','v38Ground','v41Meadow57Sward',
              'v41Meadow57Sorrel','v41Meadow57Liriope'):
        remove(k,lambda x,z:169.8<x<246.9 and -154.<z< -136. and
               (k.startswith('fw43') or not any(a+.4<x<b-.4 and c+.4<z<d-.4 for a,c,b,d in BEDS)))
    # courts67.media carries its own contrast band. The old extra strip
    # would project beyond the short left sidelight into the open arcade.
    remove('fw81033',lambda x,z:abs(x-C_X)<.005)
    for row in table['fw82035']:
        if 201.<row[0]<210.:row[2]=C_EDGE+1.287-MEDIA_DEPTH


def ground_masks(grass,road):
    from PIL import Image
    turf,tar=np.array(grass),np.array(road)
    def rect(a,c,b,d,fill=0):
        i,j=np.rint(1024+np.array((a,b))*2.5).astype(int)
        k,l=np.rint(768+np.array((c,d))*2.5).astype(int)
        turf[k:l,i:j]=fill
        tar[k:l,i:j]=0
    rect(169.6,C_LINER,246.8,B_LINER)
    rect(246.8,-140.8,248.4,B_LINER)
    for slots,liner in ((B_OPEN,B_LINER),(C_OPEN,C_LINER)):
        for lo,hi,back in slots:rect(lo,min(back,liner)-.5,hi,max(back,liner)+.5)
    rect(229.6,-122.,234.4,-117.6)
    rect(187.2,-171.2,196.,-168.4)
    for bed in BEDS:rect(*bed,255)
    # Keep the three retained trees together on soil.
    # Trim old asphalt and islands from the stone return on either side.
    rect(146.,-140.,157.6,-120.4)
    # The pale diagonal runs from (139,-142) to (156,-146).
    # Tuck the ground mask just inside its bevels, with no thin strips
    # of turf between the paving and the crosswise walk.
    rect(135.2,-143.6,146.,-137.6)
    rect(140.,-137.6,146.,-128.4,255)
    i,j=np.rint(1024+np.array((140.,152.))*2.5).astype(int)
    k,l=np.rint(768+np.array((-148.,-140.))*2.5).astype(int)
    x=(np.arange(i,j)[None,:]+.5-1024)*.4
    z=(np.arange(k,l)[:,None]+.5-768)*.4
    centre=-142.-(x-139.)*4./17.
    turf[k:l,i:j]=255*((z<centre-1.64)|((x>=146.)&(z>centre+1.64)))
    tar[k:l,i:j]=0
    # The original rounded vehicle apron bit into both sides of the
    # east-west path. Finish the two grass edges parallel to its joints.
    rect(155.6,-144.,169.6,-120.4)
    rect(*WEST_LAWN,255)
    rect(157.6,-136.4,168.,-120.4,255)
    rect(*TREE_STRIP,255)
    rect(*TREE_WELL,255)
    return Image.fromarray(turf),Image.fromarray(tar)


def collision(grid,anchor,scale):
    u,v,e,s=anchor
    i0,i1=np.rint(u+(np.array((142.,250.))-e)*scale).astype(int)
    j0,j1=np.rint(v+(np.array((-171.,-120.))-s)*scale).astype(int)
    x=e+(np.arange(i0,i1)[None,:]-u)/scale
    z=s+(np.arange(j0,j1)[:,None]-v)/scale
    a=grid[j0:j1,i0:i1]
    def rect(left,north,right,south,value=0):
        a[(x>left)&(x<right)&(z>north)&(z<south)]=value
    rect(169.45,-153.917,246.78,B_LINER-.32,1)
    rect(246.78,-140.805,248.32,B_LINER-.32,1)
    rect(173.06,C_LINER+.32,235.49,-153.60,1)
    for slots,liner in ((B_OPEN,B_LINER),(C_OPEN,C_LINER)):
        for lo,hi,back in slots:rect(lo+.3,min(liner,back)-1.,hi-.3,max(liner,back)+1.,1)
    # Clear the old outer plinth right to the paving, leaving the
    # separate hedge at x=235 and the two bollards beside the first cut.
    rect(229.65,-121.68,234.23,-118.31,1)
    rect(187.08,-170.9,196.06,-168.12,1)
    # Atrium on B, two independent glazed entrances and the C link.
    rect(220.19,-136.55,228.7,B_LINER+.3)
    rect(202.73,C_LINER-.2,211.78,C_EDGE+.31)
    rect(220.66,C_LINER-.2,225.94,-155.67)
    rect(225.66,C_LINER-.2,236.14,C_EDGE+.55)
    for (lo,hi),side,front,liner in ((B_EXTENT,-1,B_FRONT,B_LINER),(C_EXTENT,1,C_FRONT,C_LINER)):
        stop=np.where((x>lo+.81)&(x<hi-.81),front-side*.82,front)
        a[(x>lo-.25)&(x<hi+.25)&(side*(z-liner)>-.15)&(side*(z-stop)<.27)]=0
    for px,pz in COLUMNS:
        a[(x-px)**2+(z-pz)**2<.588**2]=0
    # Preserve a clear path around each tree in both map stages.
    for px,pz in WALK_TREES:
        a[(x-px)**2+(z-pz)**2<.47**2]=0
    # Tree trunks, wayfinding and the retained planter pockets of IMG_3867.
    for px,pz,rx,rz in ((171.692,-150.292,.48,.48),(195.48,-150.91,.48,.48),
                        (175.656,-142.97,.48,.48),(239.412,-139.397,.48,.48),
                        (247.476,-139.311,.48,.48),(200.,-151.2,.57,.37),
                        (226.77,-151.83,1.33,1.39),(233.68,-151.82,1.49,1.49),
                        (231.56,-149.82,.65,.58)):
        rect(px-rx,pz-rz,px+rx,pz+rz)


def tall_glass(f,bounds,front,side,stair):
    """IMG_3865–66 and 3869. Vertical glass at the break between wings."""
    from residence_court import glass,stairs,SEAL,ALLOY
    left,right=bounds
    w=right-left
    g=f.sub((left+right)/2,front,pi if side<0 else 0)
    n=6 if stair else 4
    # A tall, narrow stair bay has four storeys of glazing, quite separate
    # from the flat red reading room. The inner landings remain visible.
    g.box(0,.029,-3.622,w,18.991,.211,'67737b')
    for sign in (-1,1):
        g.box(sign*(w/2-.058),.013,-1.715,.116,19.004,3.502,'778084')
    for j in range(n+1):
        x=(j/n-.5)*(w-.13)
        g.box(x,.014,0,.091,19.018,.142,SEAL)
        g.box(x,.062,.077,.055,18.968,.035,ALLOY,layer='M')
    glass(g,-w/2+.068,w/2-.068,.104,18.923,.013,'bcdde3','Atrium')
    for k,(bottom,top) in enumerate(((.066,4.31),(4.31,9.26),(9.26,14.21),(14.21,19.04))):
        g.box(0,bottom-.065,-1.818,w-.17,.142,3.599,'747f81','abb4b4',base=True)
        g.box(0,bottom-.044,.033,w,.118,.14,'8d969c')
        g.box(0,top-.912,.027,w,.048,.102,'8a979a',layer='M')
        if stair:
            stairs(g,0,-.916,1,1.301,ceiling=top-.066,floor=bottom+.078)
        else:
            g.box(0,bottom+.008,-1.973,w-.16,.963,.178,'919d9e')
            g.box(0,bottom+1.01,-1.973,w-.2,.046,.24,'c8cdca')
        g.box(0,top-.249,-1.974,2.596,.078,.166,'e0e3d3',base=True,layer='M')
    g.box(0,18.974,-1.817,w,.176,3.716,'bac2c1','cbd0c9',base=True)


def c_lobbies(f):
    """Keep the existing landing and the two door assemblies distinct."""
    from residence_court import glass
    for left,right,x in ((203.024,211.477,C_X),(225.938,235.975,229.78)):
        w=right-left
        mid=(left+right)*.5
        detailed=x==229.78
        g=f.sub(0,C_EDGE)
        # Light returns behind the retained silver door leaves. Keep the
        # door mat, planting labels and sign from the original 3867 pass.
        g.box(mid,.001,-2.18,w,.059,4.49,'949a93','aaaba1')
        g.box(mid,4.106,-2.185,w,.14,4.464,'686d72',base=True)
        g.box(mid,.036,-4.365,w,4.19,.134,'737f82')
        for a in (left,right):
            g.box(a,.006,-2.191,.147,4.265,4.371,'606b6f')
        if detailed:
            glass(g,225.503,234.058,.112,4.172,.205)
            # A short return to the round post behind the trimmed hedge.
            g.box(235.,.015,.069,1.972,4.236,.144,'515e61')
            g.box(229.78,3.521,.086,8.61,.622,.091,'493638')
        else:
            # The original surround still owns the joinery, downlights,
            # decals and room number. A second curtain would cover them.
            lo,hi=MEDIA_CENTER-MEDIA_SPAN/2,MEDIA_CENTER+MEDIA_SPAN/2
            glass(g,lo,hi,.103,3.535,0.)
            g.box((hi+right)/2,.015,-.048,right-hi,4.114,.142,'626e72')
            g.box(MEDIA_CENTER,4.033,-.038,MEDIA_SPAN+.53,.104,.152,'494e53')
        for k in (-1,1):
            g.box(x+.546*k,.077,-4.223,1.063,2.815,.17,'405358')
            g.box(x+.116*k,1.16,-4.094,.036,.349,.066,'babbab')
        g.box(x,3.851,-2.657,2.042,.071,.188,'ebead6',layer='M')
        g.diffuser(x,3.849,-2.657,2.,.163)
        g.box(right-1.286,.097,-2.745,2.117,.362,.727,'697575','899796')
        g.box(right-1.286,.372,-3.064,2.117,.528,.117,'6a7c7d')


def build():
    from mesh83 import Frame
    from residence_court import (arcade,columns,pavilion,garden_edge,shrubs,
                                 upper,lounge,RED,FOLD,JOINT)
    f=Frame((0,0),layer='L')
    garden_edge(f,*TREE_STRIP)
    garden_edge(f,*TREE_WELL)
    garden_edge(f,*WEST_LAWN)
    columns(f,COLUMNS)
    for a,b in ((169.776,B_EXTENT[0]),(B_STAIR[1],248.13)):
        arcade(f,a,b,B_EDGE,B_LINER,B_OPEN,COLUMNS)
    for a,b in ((173.282,203.024),(211.477,C_LINK[0])):
        arcade(f,a,b,C_EDGE,C_LINER,C_OPEN,COLUMNS)
    for (a,b),wall,liner in ((B_EXTENT,B_WALL,B_LINER),(C_EXTENT,C_WALL,C_LINER)):
        f.box((a+b)/2,.006,(liner+wall)/2,b-a,4.28,abs(liner-wall),'556065')
    pavilion(f,B_EXTENT,B_FRONT,B_WALL,B_EDGE,-1,B_X)
    # IMG_3874 and 3875 show a pair of central leaves. They belong to
    # the study, not an additional game portal or the stair across the way.
    pavilion(f,C_EXTENT,C_FRONT,C_WALL,-152.539,1,sum(C_EXTENT)/2)
    c_lobbies(f)
    tall_glass(f,B_STAIR,-136.162,-1,True)
    tall_glass(f,C_LINK,-155.894,1,False)
    upper(f,B_EDGE,-1,((177.013,220.437,12,2.16),(236.387,240.19,1,2.29)))
    upper(f,-136.015,-1,((228.414,236.387,2,2.42),))
    upper(f,C_EDGE,1,((173.282,200.707,8,2.03),(203.024,220.942,5,2.14),
                      (225.938,235.975,3,1.97)))
    upper(f,-152.539,1,((235.975,246.782,3,2.15),))
    # 00:38.86: the western tips are different. B wraps the corner,
    # whereas the red frame of C looks west only. The ground stays open.
    lounge(f,173.414,B_EDGE,-1,7.276)
    # Stop before the next west-facing limestone sill at z=-129.077.
    lounge(f.sub(169.776,-132.924,pi/2),0,0,1,6.618)
    f.box(168.949,4.294,-137.06,1.664,14.539,1.667,RED,FOLD,base=True)
    for j in range(1,13):
        f.box(168.949,4.30+14.53*j/13,-137.06,1.673,.016,1.673,JOINT,layer='M')
    lounge(f.sub(173.282,-156.88,pi/2),0,0,1,6.272)
    lounge(f,244.316,B_EDGE,-1,7.626)
    for bed in BEDS:garden_edge(f,*bed)
    shrubs(f,HEDGES)
