"""F004/35/58, F060/93/125, F353/383, F986/1016/1046 and F1354/1383/1410.

The utility halls occupy the existing campus footprint. The NW red walls,
white colonnades and stepped roof bands are angular estimates beyond the
playable boundary. No attributed addresses, room layouts, doors or signs.
"""
from math import pi, hypot
from random import Random


def roofs(doc):
    # Predominantly dark flat surfaces within a pale metal perimeter,
    # identifiable by the two south corners in each oblique view.
    # Retain the authored folded laps, risers, equipment and vents.
    for i,material in ((560,185),(561,121),(562,121),(563,121),(564,121),
                       (809,185),(810,185),(811,121)):
        n=doc['nodes'][i]
        assert n['name'].startswith(('Equipment hall','North yard plant module',
                  'Service building','North utility hall','Roof enclosure 758-251'))
        part=doc['meshes'][n['mesh']]['primitives'][1]
        assert part['material']==1
        assert doc['materials'][material]['name'].startswith(('VC roof zinc','LIB | roof membrane'))
        part['material']=material


def service():
    from mesh83 import Frame
    # Service I. Match the repeated alternating light and shadow to
    # the existing paired louvres. Keep the 3.50 m door lane and leave
    # every other service leaf and the entire north approach uncovered.
    a=Frame((-145.176,-166.742),(87.842,-1.578),layer='L')
    run=hypot(87.842,1.578)
    metal='c5c8c4'
    cap='dad8ce'
    for x in [.42]+[4.25+12.527*j for j in range(7)]+[run-.316]:
        if abs(x-45.5)<2.23:
            continue
        a.box(x,.114,.156,.385,5.542,.323,'a6a99f',metal)
        a.box(x,.151,.323,.268,5.474,.063,'d7d8cc',cap)
        a.box(x+.226,.138,.112,.084,5.491,.19,'595f5a',layer='M')
    a.box(run*.5,5.544,.122,run+.32,.39,.482,'bbbdb2',cap)
    a.box(run*.5,5.508,.348,run+.29,.053,.078,'535754',layer='M')
    # F093 and F125. A continuous pale cap follows the upper raised
    # strip. Roof colours and returns distinguish its end from hall II.
    f=Frame((0.,0.),layer='L')
    def edge(x,z,w,d,y):
        for sign in (-1,1):
            f.box(x,y-.213,z+sign*d/2,w+.456,.438,.493,metal,cap)
            f.box(x+sign*w/2,y-.213,z,.493,.438,d-.442,metal,cap)
            f.box(x,y+.215,z+sign*d/2,w+.488,.049,.551,'939895','e5e4dc',layer='M')
            f.box(x+sign*w/2,y+.215,z,.551,.049,d-.531,'939895','e5e4dc',layer='M')
        # Inset shadow beneath the lip on the two long edges.
        for sign in (-1,1):
            f.rect(x,z+sign*(d*.5-.484),w-.515,.635,y+.051,'535855')
    edge(-103.096,-181.207,81.004,21.566,8.403)
    edge(6.049,-181.207,24.722,9.994,6.204)
    for j in range(3):
        x=-113.695+j*3.682
        z=-196.724-.396*j
        f.box(x,7.213,z,3.061,.087,3.798,'858c89','777c78')
        for t in (-1,1):
            f.box(x+t*1.438,7.206,z,.147,.169,3.71,metal,cap,layer='M')
    # Hall II has a low flat roof and a set-back taller northern arm.
    # Keep the floor plan, gate positions, access ramps and paths intact.
    for x,z,u,v,y in ((-41.55,-163.586,26.826,-163.586,4.502),
                      (-41.55,-163.586,-40.499,-171.477,4.502),
                      (26.826,-163.586,25.249,-200.406,4.502),
                      (-27.878,-186.73,6.312,-186.73,7.402),
                      (-27.878,-186.73,-27.878,-204.614,7.402),
                      (-27.878,-204.614,4.734,-208.296,7.402)):
        r=Frame((x,z),(u-x,v-z),layer='L')
        width=hypot(u-x,v-z)
        r.box(width*.5,y-.181,0,width+.162,.321,.316,'a6aca8',metal)
        r.box(width*.5,y+.135,0,width+.251,.054,.382,'c9cac1',cap,layer='M')


def district(s,sector):
    from mesh83 import Frame,face
    # All centres are reconstructed independently from the southern and
    # western views. +X follows the oblique northern edge in the game.
    # The front face runs east. The side return runs north.
    pale='d6d2c5'
    coping='e1e1d8'
    concrete='bbb9ac'
    brick='944336'
    shade='433d39'
    glass='364342'
    def plane(f,start,end,lo,hi,z,col):
        face([f.p(start,lo,z),f.p(end,lo,z),f.p(end,hi,z),f.p(start,hi,z)],col,f.layer)
    def frame(x,z,w,d,h,colour):
        f=Frame((x,z),(1.,-.156),sector(x,z))
        # The roof edge makes a narrow dark return onto the field.
        f.rect(w/2+.39,-d/2+.35,w+4.31,d+4.72,.046,'343729')
        f.box(w/2,-1.86,-d/2,w,h+1.49,d,colour,'8e8982')
        f.box(w/2,h-.86,-d/2,w+.54,.86,d+.52,pale,'7e7c76')
        for sign in (-1,1):
            f.rect(w/2,-d/2+sign*d/2,w+.59,.72,h+.05,coping)
            f.rect(w/2+sign*w/2,-d/2,.71,d+.61,h+.047,coping)
        return f
    def colonnade(f,w,h,n,light=False):
        # Shadow bands and piers are broad enough to read at 300-600 m.
        # Do not turn specular highlights into individual window lights.
        plane(f,0,w,.2,h-1.21,.286,glass if light else shade)
        if light:
            plane(f,1.,w-1.,3.,h*.63,.353,'505e5d')
        for j in range(n):
            a=.98+(w-1.96)*j/n
            b=a+(w-1.96)/n
            plane(f,a,b,1.87,h-1.65,.442,('3c4647','3d3630','515248','4a3e36')[j%4])
            plane(f,a,b,h*.472,h*.518,.518,'5b5347')
            if j%3==1:
                plane(f,a,b,h*.213,h*.596,.537,'783f35')
        for j in range(n+1):
            u=.928+j*(w-1.856)/n
            if j>0 and j<n:
                f.box(u,.113,.773,1.697,h-1.263,1.812,concrete,pale)
                plane(f,u-.713,u+.713,.113,h-.87,1.703,pale)
            else:
                f.box(u,-1.,.55,2.047,h+.482,1.463,pale)
        f.box(w/2,h-1.717,.659,w+.28,1.726,2.117,pale,coping)
        f.box(w/2,h-1.863,.586,w-.183,.144,1.981,'5e5b50')
    def band(f,w,h,rows,cols):
        for j in range(rows):
            start=1.37+j*(h-1.41)/rows
            plane(f,1.,w-1.,start,start+.546*(h-1.93)/rows,.337,'615855')
        for j in range(cols+1):
            k=1.+(w-2.)*j/cols
            plane(f,k-.665,k+.665,.5,h-.795,.49,pale)
    def return_east(f,w):
        return f.sub(w,0,-pi/2)
    # White fork and red end behind the academic building. F986-F1046
    # separate this pair from the nearer Graduate Student Center.
    f=frame(-350.7,-230.88,55.,23.2,19.26,brick)
    east=return_east(f,55.)
    plane(east,0.,23.2,16.984,19.245,.412,coping)
    plane(f,0.,55.,17.605,19.232,.439,coping)
    plane(f,.17,54.,.32,7.2,.405,shade)
    f=frame(-269.4,-232.,67.7,40.87,18.019,'725349')
    colonnade(f,67.7,18.019,9)
    colonnade(return_east(f,67.7),40.87,18.019,5,True)
    # F004 resolves another lower white roof behind the long colonnade.
    f=frame(-248.75,-291.96,61.,19.5,14.4,concrete)
    band(f,61.,14.4,3,10)
    # Deep red, taller, flat-roofed volume between the two pale groups.
    # The shaded strip turns the corner in F060/93. Keep the north wall plain.
    f=frame(-213.13,-349.52,50.41,35.,17.86,brick)
    plane(f,10.5,47.99,2.21,9.88,.62,'443e38')
    plane(f,12.43,47.83,8.34,10.52,.76,'60645b')
    for u in (2.,5.,9.066):
        f.box(u,.189,.425,.757,16.785,.957,'b8644d')
    r=return_east(f,50.41)
    plane(r,.15,34.91,1.,8.1,.535,'5d4140')
    # F060-F125 show the near square with a low inner roof. Only the
    # outer dark strips and exposed red returns are discernible.
    f=frame(-136.77,-278.71,54.94,48.4,12.09,'81483f')
    colonnade(f,54.94,12.09,6,True)
    e=return_east(f,54.94)
    plane(e,.335,48.2,10.45,12.08,.629,pale)
    plane(e,21.,25.9,2.,10.45,.569,'434748')
    for u in (1.,20.04,26.92,47.41):
        e.box(u,-.99,.459,1.81,12.343,.719,concrete,pale)
    plane(f.sub(0,-48.4,pi/2),2.,45.,6.31,10.79,.39,'3c4042')
    f.rect(27.47,-24.2,37.6,31.5,12.217,'584841')
    for i in (-1,1):
        f.box(27.47,12.069,-24.2+i*16.19,39.,.91,.896,'bdb8ab',coping)
        f.box(27.47+i*19.,12.069,-24.2,.95,.91,31.66,'a39e91',pale)
    # The rear light bars and stepped red returns on the field edge.
    # Their depth is approximate. No facilities or paths beyond the site.
    f=frame(-154.9,-348.1,62.4,17.6,14.03,pale)
    band(f,62.4,14.03,3,13)
    band(return_east(f,62.4),17.6,14.03,3,3)
    for k in range(3):
        f=frame(-121.11-3.193*k,-380.7-31.34*k,40.6,16.7,12.36+.53*k,'99544a')
        band(f,40.6,12.36+.53*k,3,7)
        e=return_east(f,40.6)
        plane(e,0.,2.48,.4,12.+.49*k,.411,pale)
        plane(e,14.2,16.7,.4,12.+.49*k,.41,concrete)
        plane(e,2.5,14.19,8.,9.4,.428,'673834')
    for x,z,w,d,h in ((-205.84,-397.7,72.,17.11,19.24),(-199.1,-461.11,107.,18.434,17.64),
                      (-128.27,-490.61,42.12,19.27,17.37)):
        f=frame(x,z,w,d,h,pale)
        band(f,w,h,4,round(w/5.1))
        band(return_east(f,w),d,h,4,4)

    # Field margins seen end-on in F1383 and in profile in F093.
    # Vary the crown heights and setback along a continuous low hedge.
    # Only the upper contour and its dark shoulder resolve at this range.
    rng=Random(9353)
    from math import sin
    def belt(x,z,u,v,h,depth,step):
        dx,dz=u-x,v-z
        length=hypot(dx,dz)
        f=Frame((x,z),(dx,dz),sector((x+u)/2,(z+v)/2))
        n=max(3,round(length/step))
        colours=('33432e','434b2e','394328','293d2f','343d23','3d442e')
        for j in range(n+1):
            along=length*j/n
            centre=.119*depth*(sin(.71*j)+rng.uniform(-.67,.7))
            y=h*(1.+.085*sin(.173*j)+.142*sin(.63*j)+rng.uniform(-.117,.139))
            cut=depth*(.183+rng.random()*.189)
            line=[f.p(along,-1.84,centre+.48*depth),
                  f.p(along,y*.692,centre+cut),
                  f.p(along,y,centre),
                  f.p(along,y*.632,centre-cut),
                  f.p(along,-1.84,centre-.41*depth)]
            if j:
                c=colours[int(2.57+1.8*sin(.367*j)+rng.uniform(-.68,.69))]
                for t in range(4):
                    face([prev[t],line[t],line[t+1],prev[t+1]],
                         c if t in (1,2) else '263527',f.layer)
            prev=line
    for a in [(-346.,-210.,-190.,-236.1,7.23,13.,3.63),
              (-191.,-237.3,-64.,-257.6,6.625,12.06,3.7),
              (-74.37,-269.,-76.,-342.,8.05,8.4,3.48),
              (-76.,-342.,-77.89,-508.,5.59,8.29,3.98),
              (-344.,-315.,-155.,-328.,6.52,11.71,4.2),
              (-40.,-244.,270.,-276.,4.213,12.12,4.68),
              (-33.,-521.,283.,-570.,5.957,15.17,7.31),
              (-337.,-554.,164.,-605.,9.296,22.1,8.3),
              (161.,-604.,636.,-598.,10.063,20.36,7.56),
              (627.,-596.,613.,-291.,8.6,22.71,8.12)]:
        belt(*a)

    # Move existing crowns off the visible roofs onto the front and
    # rear margins. These are visual surround plants only.
    for key in ('canopy0','canopy1','canopy4','canopy5'):
        for item in s['iris']['campus'].get(key,()):
            x,y,z=item[:3]
            if y>-.2 or not (-358.<x< -71. and -388.<z<-210.):continue
            edge=-253.-.156*x if x< -155. else -275.-.156*x
            if z<edge and z>edge-120.:
                item[2]=round(edge+3.67+1.92*(item[3]-1.),3)
