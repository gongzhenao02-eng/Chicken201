"""West-facing returns visible across the lake in F60–125, F266–320.

Local façade axes follow the retained surveyed plinths and door banks.
Only the upper returns change. The narrow grille count is interpolated.
"""
from survey_parts52 import Plane, curtain, joints

IVORY='d8d7cd'
CAP='e3e1d8'
STONE='c8c7c0'
ALLOY='909694'
RUBBER='35393a'


def sill(a,l,r,y,depth=.41):
    a((l+r)/2,y,depth/2,r-l,.136,depth,'afb1ab')
    a((l+r)/2,y-.101,depth-.062,r-l,.066,.076,'464c4d')


def lecture(a):
    # F93. The pale frame encloses two tiers of deep continuous glazing.
    # Alternate the opaque apron and inset lights within each horizontal
    # ribbon. These are part of the upper wing, not extra entrance doors.
    l,r=-21.88,21.88
    a(0,10.516,.042,43.76,11.406,.191,'353b3f')
    for u in (l+.368,r-.368):
        joints(a,u,4.792,.681,.736,11.528,.693,IVORY,12)
    for y in (4.971,16.024):
        joints(a,0,y-.244,.692,42.288,.501,.706,CAP,1,27)
    a(0,16.293,.351,43.81,.131,.834,'b9bcb8')
    for j in range(2):
        lo=5.286+j*5.255
        curtain(a,0,.214,42.304,25,[lo,lo+1.369,lo+3.515,lo+5.198],'777f82')
        for i in range(25):
            u=(i-12)*42.304/25
            # Keep the opaque spandrel within its dark anodised surround.
            h=1.423 if (i+j*4)%14 not in (9,10,11,12) else .451
            a(u,lo+5.162-h*.5,.287,1.606,h,.042,'788788' if i%4 else '747e7e')
            a(u,lo+.198,.291,1.606,.313,.047,'3a484f')
            if (i+2*j)%7 in (0,1,3):
                a(u,lo+1.608,.308,1.579,.386,.039,'333d41')
        sill(a,-21.102,21.102,lo+.024,.466)
    a(0,10.476,.375,42.361,.252,.553,'545a5c')
    a(0,15.683,.376,42.391,.21,.544,RUBBER)


def step(s):
    # At the end of the west gallery the old window kit continued past
    # the roof and stood eight metres out on the terrace. Return the low
    # part to the podium; do not close the open terrace with another storey.
    low=Plane(s,-270.708,-6.25,-1,1/6)
    curtain(low,87.014,.475,8.296,5,[.136,3.912,4.615],'788082')
    low(87.014,4.652,.395,8.414,.312,1.191,STONE)
    low(87.014,.204,.38,8.288,.408,.629,STONE)
    a=Plane(s,-257.512,75.784,0,1)
    # F320, short projecting arm. West corner and first two rows of the
    # return are not the same glazing. Keep the narrow vertical recess.
    a(12.58,10.573,-.24,25.152,11.553,.606,RUBBER)
    curtain(a,12.575,.159,25.15,16,[12.348,14.473,15.736],ALLOY)
    for l,r in ((0.,6.086),(7.828,13.495),(14.937,25.11)):
        joints(a,(l+r)/2,4.855,.421,r-l,7.405,.493,IVORY,8,max(2,round((r-l)/1.562)))
    curtain(a,6.957,.139,1.741,1,[4.91,7.733,8.239,10.78,11.132,12.385])
    curtain(a,18.995,.513,12.09,8,[4.869,8.429,8.957,12.359,15.726],'555d5e')
    for i in range(13):
        a(14.044+.35*i,10.42,.716,.095,10.874,.36,'8d989c')
    for j in range(22):
        a(16.147,5.285+.464*j,.892,4.353,.034,.049,'bcc1bd')
    # Tie the projecting side wall back to the skewed corner.
    b=Plane(s,-257.599,74.66,-1,.16666667)
    b(.759,10.628,.19,1.78,11.526,.437,'505556')
    a(12.519,16.149,-.037,25.435,.752,1.843,IVORY)
    sill(a,-.203,25.246,16.506,1.026)
    b=Plane(s,-232.483,79.571,-1,.07142)
    curtain(b,0,.552,7.451,5,[4.849,8.386,12.226,15.812],'525959')
    joints(b,1.396,5.,.828,1.751,7.254,.4,STONE,9,2)
    b(0,16.101,.024,7.776,.814,1.857,CAP)


def gallery(s):
    # F266–320. Long, nearly horizontal dark lights within continuous
    # pale bands. Ends sit above the original podium and its south entry.
    a=Plane(s,-211.007,82.319,.0125,1.)
    a(0,10.635,.374,42.27,11.691,.838,RUBBER)
    for lo,hi in ((5.364,8.29),(9.82,11.819),(13.284,15.705)):
        curtain(a,0,.873,41.986,26,[lo,hi],'737e83')
    for lo,hi in ((4.833,5.455),(8.263,9.861),(11.791,13.353),(15.706,16.486)):
        joints(a,0,lo,1.23,42.376,hi-lo,1.061,IVORY,max(1,round((hi-lo)/.611)),27)
        a(0,lo+.012,1.012,42.381,.095,.316,'8f9691')
    for sign in (-1.,1.):
        joints(a,sign*20.756,4.801,1.241,.888,8.436,1.269,CAP,10)
        a(sign*20.755,14.536,1.064,.751,2.523,.253,'5b666a')
    sill(a,-21.33,21.33,16.504,1.31)
