"""Walk-up details for the two sides of the quadrangle, in campus metres.

072 (community east), 074 (south face of bridge) and 034 (administration)
fix the visible intersections. The depths are perspective estimates. Door
53, door 57, both basins and the accessible lanes remain on the map axes.
"""
from survey_parts52 import Plane, quad, curtain, joints

SILVER='cbcfcf'
LIME='e1dfd6'
LINER='c3bfb4'
SEAL='2d3338'


def lined_ceiling(a,l,r,y,back,lip,n,rows,paint):
    """Panel undersides, in the host batch. Flush joints need no hidden boxes."""
    w=(r-l)/n
    d=(lip-back)/rows
    for j in range(rows):
        v=back+d*j
        for i in range(n):
            u=l+w*i
            # Indirect light grows towards the open edge.
            quad(a.s,paint,[a.p(u+x,y,v+z) for x,z in
                 ((.008,.008),(w-.008,.008),(w-.008,d-.008),(.008,d-.008))],
                 (.62+.28*(j+.5)/rows)*(.986+.007*((i+j*2)%4)))


def front_lite(a):
    # 072: four tall lights and three narrow profiles sit inside a second
    # pale reveal. The old blades stood 0.65 m in front of the glass.
    for q in (-1,1):
        a(3.132*q,7.283,.543,.588,7.476,.617,LINER)
        a(2.871*q,7.29,.865,.096,7.454,.057,LIME)
        a(2.823*q,7.28,.731,.046,7.404,.278,SEAL)
        for j in range(1,10):
            a(3.147*q,3.53+j*.75,.859,.501,.013,.013,'837e76')
    a(0,11.067,.555,6.847,.248,.648,'b5aea1')
    a(0,10.95,.768,5.734,.038,.247,SEAL)
    # Shadow gaps and a fine metal drip in place of the heavy projecting sill.
    a(0,3.528,.611,5.733,.116,.632,'c7c8c1')
    a(0,3.461,.876,5.692,.021,.114,'383e41')
    curtain(a,0,.477,5.68,4,[3.587,10.939],SILVER)
    for i in (-1,0,1):
        a(i*1.42,7.263,.632,.066,7.352,.168,'768083')
        a(i*1.42,7.263,.732,.048,7.352,.035,'e2e5e3')
    for q in (-1,1):
        a(3.512*q,5.674,3.084,.075,11.25,.201,'edece5')
    a(0,11.294,3.064,7.063,.093,.238,LIME)


def east_return(s):
    """Wrap the recessed south frame onto the east side, stopping before 55."""
    # The stone plinth and four long louvres end at different depths.
    # u grows north here. The existing east entry is at z=-23.855.
    a=Plane(s,201.458,0,1,0)
    a(9.201,6.846,.274,2.854,12.949,.548,'d2cdc2')
    a(9.201,6.827,.565,2.854,12.964,.046,LIME)
    for j in range(1,17):
        a(9.201,.38+j*.754,.596,2.85,.014,.017,'938e82')
    for u in (8.713,9.638):
        a(u,6.825,.595,.014,12.913,.013,'aaa59b')
    # A line of deep stone fins on the return. No fin is supported by a pane.
    start,end=10.623,20.35
    run=end-start
    a((start+end)/2,.287,.287,run,.527,.657,'c9c6bc')
    a((start+end)/2,13.43,.286,run,.663,.676,LIME)
    a((start+end)/2,13.057,.341,run,.064,.518,SEAL)
    curtain(a,(start+end)/2,.157,run,7,[.556,3.97,5.801,10.821,13.03],'73797b')
    for j in range(8):
        u=start+j*run/7
        a(u,6.8,.293,.232,12.567,.633,'b3aea6')
        a(u,6.8,.616,.249,12.587,.06,LIME)
        for i in range(1,12):
            y=.507+i*1.048
            quad(s,'8d8c86',[a.p(u+x,y+dy,.648) for x,dy in
                 ((-.12,0),(.12,0),(.12,.013),(-.12,.013))])
    # End of the fold: underside, fascia and darker shadow seam behind it.
    a(15.214,15.168,.512,12.773,.448,1.125,'d7d6cc')
    a(15.214,14.933,.518,12.761,.031,1.102,'848481')
    a(15.214,15.173,1.084,12.795,.29,.048,LIME)
    a(15.306,23.34,.593,13.638,.495,1.318,'d9d8d3')
    a(15.306,23.061,.564,13.609,.055,1.301,'95928a')
    for j in range(4):
        y=16.38+j*1.053
        a(10.83325,y,.469,3.7185,.077,.808,'3c474c')
        a(10.835,y+.008,.892,3.715,.043,.038,'737d7f')
    for i in range(6):
        a(13.08+1.58*i,19.217,.47,.187,7.612,1.004,'bfbcb3')


def link_details(s):
    # Close the perimeter where the bridge skin meets the lined
    # ceiling in campus55.passage.west. Keep both end faces open.
    a=Plane(s,0,0,0,1)
    for z in (-14.181,-25.263):
        a(124.66,10.487,z,10.522,.495,.088,'9ca5a7')
        a(124.66,10.253,z,10.514,.067,.126,SILVER)
        for i in range(11):
            a(119.404+1.0512*i,12.769,z,.047,4.889,.24,'bfc6c8')
    # Slim return and rail where the projecting west wing meets the
    # round support. There is a second dark transom above the low door.
    b=Plane(s,119.38,0,1,0)
    b(11.449,4.199,.209,3.536,.384,.559,'d9d8cf')
    b(11.449,3.981,.172,3.519,.041,.533,'868887')
    b(13.106,7.264,.281,.205,6.151,.363,'b9bcb9')
    for y in (4.477,8.211):
        b(14.705,y,.344,3.118,.086,.161,'545d60')
    pool_fold(s)


def pool_fold(s):
    """074, approximate the visible open metal outline, not a solid panel."""
    # A loose high loop, two offset runs, and a low bent toe. Widths and
    # the unseen rear brace are estimates. Both feet reach below the water.
    x,y,z=127.332,.265,-17.779
    paths=[
      [(0,-.05,.03),(.08,.33,.06),(.27,.68,.01),(.08,.87,0),(-.29,1.02,0),
       (-.44,1.36,.08),(-.09,1.87,.01),(.302,2.047,-.066),(.476,1.983,-.074),
       (.545,1.778,-.06),(.449,1.372,.024),(.361,.879,.037),(.635,.624,.043),
       (.89,.128,-.025),(.82,-.045,-.026)],
      [(-.29,1.02,0),(-.06,1.417,-.134),(.473,1.823,-.056),(.28,2.099,.013),
       (-.111,1.953,.107),(-.376,1.651,.215),(-.417,1.285,.161),(-.249,.749,.229),
       (-.103,.397,.069),(0,-.05,.03)],
      [(.08,.33,.06),(-.149,.611,-.144),(.134,1.137,-.171),(.5,1.216,.062),
       (.315,.715,.173),(.666,.719,.22),(.907,.417,.194),(.82,-.045,-.026)],
      [(.08,.87,0),(.544,.56,-.176),(.734,.246,-.091),(.89,.128,-.025)],
      [(.27,.68,.01),(.48,.818,-.22),(.631,.553,-.342),(.767,.209,-.253),(.82,-.045,-.026)]]
    for idx,path in enumerate(paths):
        pts=[(x+u,y+h,z+d) for u,h,d in path]
        for i,(p,q) in enumerate(zip(pts,pts[1:])):
            s.reed(('c1c5c4','eef0e8','8a9190','a3abaa')[(i+idx)%4],p,q,
                   .03 if idx==0 else .017,6)
        for p in pts[1:-1]:
            if idx==0:
                s.blob('b9bcb9',p,(.035,.035,.035),5,3)
    for x0 in (x,x+.82):
        s.disk('646a69',x0,y+.012,z,.123,.074,n=12)


def head(a,l,r,y,d,t,back=-.05):
    """A continuous jointed stone head with a folded metal underside."""
    u=(l+r)/2
    a(u,y,(d+back)*.5,r-l,t,d-back,'d1cfc5')
    a(u,y,d+.012,r-l,t-.041,.035,'eae7dd')
    n=max(1,round((r-l)/1.521))
    for j in range(1,n):
        a(l+(r-l)*j/n,y,d+.035,.016,t-.02,.012,'867f72')
    a(u,y-t*.5-.013,(d+back)/2,r-l,.026,d-back,'7a7a76')
    a(u,y-t*.5-.005,d-.025,r-l,.061,.062,'c4c1b7')


def west_screen(a):
    """034. The retained banks at y=11.42, 6.72 and 17.2 have different depths."""
    from detail79 import frontage
    frontage(a)
    # Match the existing 25 upper fins and the outer jamb of the left bank.
    # A single uninterrupted step, with no horizontal bars in front of the ribs.
    head(a,-27.022,11.516,24.249,1.834,.714)
    head(a,-8.857,11.516,11.287,1.824,.384)
    head(a,2.976,19.58,6.846,1.694,.314)
    for u,y,h,w,d in [(-8.624,5.747,10.814,.46,1.769),(11.26,17.83,12.87,.508,1.844),
                      (3.192,3.609,6.736,.456,1.716)]:
        joints(a,u,y-h*.5,d,w,h,.132,LIME,round(h/.86),1)
    # The shadow gap wraps from the north bank down to the glazed entry,
    # then along the top of the low wing. Bay edges follow the real cuts.
    for l,r,h in [(-8.336,-3.51,.312),(-3.51,3.501,9.235),(3.501,11.541,7.022)]:
        n=round((r-l)/1.495)
        curtain(a,(l+r)*.5,.308,r-l,n,[h,10.162,11.062] if h<9 else [h,11.062],'919c9e')
    # A genuinely recessed, double-height opening. Profile is behind
    # the canopy. Its sill remains clear to the two pairs of door leaves.
    for q in (-1,1):
        a(q*3.298,4.682,-1.156,.163,8.824,2.531,'41484c')
        a(q*3.412,4.709,.158,.111,8.988,.351,'879195')
        a(q*3.337,4.709,.336,.046,8.988,.061,SILVER)
    a(0,9.154,-1.096,6.922,.188,2.836,'333a3d')
    a(0,9.159,.336,6.935,.085,.054,'bac2c2')
    lined_ceiling(a,-3.204,3.204,9.018,-2.293,.257,5,2,'736d66')
    # Dark surround just inside the glass. Keep the original door bank,
    # pulls, projecting canopy and the step landing from the campus GLB.
    a(0,3.731,-2.104,6.37,.289,.324,'293035')
    a(0,8.86,-2.104,6.37,.227,.324,'394042')
    for i in range(-2,3):
        a(i*1.263,6.31,-2.194,.066,4.911,.12,'323c42')
    # The penthouse is set back from the stone front and visually separate.
    a(-10.11,25.167,-4.838,10.915,1.456,.57,'b9b8b0')
    for j in range(6):
        a(-9.68,24.975+j*.112,-4.51,5.616,.077,.115,'444a4c')


def south_return(a):
    # The blue upper volume extends forward of the dark slot between banks.
    # Reach past the old silver corners on both faces to close the reveal.
    a(11.726,15.434,.204,.332,16.631,.252,'252e33')
    a(15.381,15.43,.119,7.01,16.562,.198,'1f2d33')
    curtain(a,15.361,.248,6.798,4,[7.06,11.12,15.31,19.566,23.71],'4f6069')
    a(15.313,23.988,.251,7.37,.492,.719,'414a4e')
    # The stepping stone cheek stops at the head of the seven-bay screen.
    # Its shaded face is visible along the approach, facing the door.
    joints(a,19.191,6.984,2.061,.776,10.417,2.17,'d6d3c8',12,1)
    for i in range(1,12):
        a(18.797,6.984+10.417*i/12,.969,.016,.014,2.131,'928f86')
    a(18.791,12.147,1.992,.036,10.409,.139,LIME)
    head(a,18.788,31.345,17.341,2.091,.393)
    # Widen the solid end return instead of adding another row of fins.
    joints(a,30.236,.29,2.111,2.336,17.259,2.16,'d5d2c7',20,2)
    a(29.049,8.876,1.097,.047,17.173,2.087,'938f87')
    # Wrapped glass corner above the southern fins with a narrow silver top edge.
    l,r=18.842,31.334
    curtain(a,(l+r)/2,1.794,r-l,8,[17.548,20.447,24.119],'a3adae')
    a((l+r)/2,24.221,.954,r-l,.196,2.094,'b9bcbb')
    for u in (l,r):
        a(u,20.829,.96,.096,6.582,1.991,'59686c')
        a(u,20.826,1.929,.094,6.589,.048,SILVER)
    for y in (17.613,20.438,24.09):
        a(l-.051,y,.929,.037,.053,1.871,'8f9a9e')
