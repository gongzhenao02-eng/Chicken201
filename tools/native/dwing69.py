"""D residence, opposite approaches to the striped court (3797–3824).

The north street stays at four upper levels. At the two tips only two
levels continue over the colonnade. The open bays and structure are
registered to the wing setbacks in colleges69, not to the courtyard path.
"""
from survey_parts52 import Plane,box,joints,curtain
from colleges69 import roof,pier,return_wall
from trackside69 import elevation,cap,STEP
from panels52 import glass

LOW=STEP
# Exterior edge at the end of the high volume, survey footprint of its
# projection and start of the low end. Roll back the plant and its screen
# as one to keep a flat cap and avoid any isolated upper slats.
TIPS=((159.818,169.79,-203.717,-196.005),(237.761,249.197,-196.273,-188.835))
PIERS=((159.295,-207.317),(163.713,-204.812),(168.858,-204.812),
       (160.71,-197.148),(165.112,-197.148),(168.858,-197.148),
       (173.278,-210.366),(179.452,-210.366),(185.956,-210.366),
       (175.563,-216.652),(182.907,-216.652),
       (236.385,-206.587),(236.385,-201.842),(238.784,-197.231),
       (238.784,-190.004),(243.183,-190.004),(248.061,-190.004),
       (248.061,-197.231),(243.183,-197.231))

# Clear widths stop at piers and at the returns, not at the former
# curtain. A 1.5 m clear passage continues round the side of no. 40.
WALK=((159.,161.432,-214.798,-213.407),(159.,161.403,-209.68,-203.731),
      (159.119,171.77,-204.423,-203.611),(160.08,169.603,-203.72,-196.175),
      (169.385,171.887,-204.401,-202.943),(172.286,186.749,-209.456,-208.868),
      (174.274,183.674,-225.039,-222.571),
      (174.865,183.674,-222.696,-208.797),(235.754,239.129,-207.375,-197.894),
      (235.73,250.152,-197.969,-196.48),(238.003,248.911,-196.739,-188.934))


def step_roof(x,z,screen):
    # Apply the same continuous map to the slab, its vertical return,
    # courses and seams. Positive residual depth preserves the winding
    # on short jogs instead of collapsing faces to zero area.
    for j,(_,_,start,end) in enumerate(TIPS):
        cut=(x<172.157 if j==0 else x>235.33)
        lo=start-.647-(.907 if screen else 0.)
        hi=start+.081-(.911 if screen else 0.)
        mask=cut&(z>lo)
        z[mask]=lo+(z[mask]-lo)*(hi-lo)/(end+.197-lo)


def west_door(a):
    # No extra crimson gateway in 3801–05. Retain the live west trigger
    # in the recessed front of the dark core and turn the two reveals
    # into the panelled wall beside it.
    joints(a,0,.026,-.291,3.672,4.179,2.629,'494a49',7,4)
    for q in (-1,1):
        b=Plane(a.s,*a.p(q*1.836,0,-1.614)[::2],0,q)
        joints(b,0,.033,.036,2.64,4.152,.12,'3e3e3d',7,3)
    glass(a,'pair',2.211,.079,2.627,3.129,-.212)
    for q in (-1,1):
        a(q*1.147,1.611,-.134,.091,3.182,.355,'989b97')
    a(0,3.169,-.128,2.385,.098,.355,'b2b5af')
    a(0,.036,.446,2.496,.069,1.442,'77776e')
    a(0,.079,.276,1.972,.017,.894,'434546')


def blocks(mask,x,z):
    for l,r,b,f in WALK:
        mask[(x>l)&(x<r)&(z>b)&(z<f)]=1
    mask[(x>158.64)&(x<161.872)&(abs(z+211.573)<1.973)]=0
    mask[(x>157.39)&(x<159.052)&(z>-214.39)&(z<-207.803)]=1
    for u,v in PIERS:
        mask[(x-u)**2+(z-v)**2<.525**2]=0


def heights(grid):
    for l,r,b,f in WALK:
        for i in range(round(l*4),round(4*r)+1):
            for j in range(round(b*4),round(4*f)+1):
                if j*.25< -222.5 and i*.25<174.481:continue
                grid[i*8192+j]=32


def ends(s,flat):
    for index,(l,r,b,f) in enumerate(TIPS):
        w=r-l
        d=f-b
        cap(s,l,r,b-.249,f,LOW)
        elevation(s,flat,l,f,0,1,w,[((j+.5)*w/3,'Cast') for j in range(3)],LOW)
        # 3805 and 3823. Narrow tips terminate in a full stone return,
        # with two lights around the opposite face.
        pair=[(d*.27,'Cast'),(d*.719,'Cast')]
        elevation(s,flat,l,b,-1,0,d,(),LOW)
        # F1294, 1344, 1383, 1410. At the tennis end the two rows face
        # into the garden. Its track-facing cheek is a continuous return.
        elevation(s,flat,r,f,1,0,d,pair if index==0 else (),LOW)
        # Stone on the tall wall continues down to the lower roof.
        back=Plane(s,(l+r)*.5,b+.126,0,1)
        joints(back,0,LOW-.201,0,w,23.066-LOW+.201,.518,'d6d5cd',13,10)
        back(0,23.08,-.186,w+.076,.068,.521,'b5b5af')
        back(0,LOW+.024,.055,w,.149,.114,'a8aaa5')
    # 3809/10. Only the narrow glazed slot separates the two banks.
    a=Plane(s,188.4325,-209.229,0,1)
    for q in (-1,1):
        joints(a,q*1.293,4.289,.154,1.037,18.744,.282,'d7d6d0',20,1)
        a(q*.799,13.31,.042,.115,18.247,.276,'b7b8b4')
    curtain(a,0,.066,1.474,1,(.116,3.864,6.112,9.147,12.203,15.66,18.745,21.863))
    joints(a,0,21.853,.133,1.509,1.189,.318,'babcb8',2,2)


def build(S,put,flat):
    s=S()
    ends(s,flat)
    put('fw69DReturns',s,203.,-201.,38)
    s=S()
    for area in ((158.578,161.716,-214.362,-203.71),(161.718,172.192,-209.241,-204.006),
                 (159.822,169.796,-204.,-196.01),(174.567,183.997,-222.419,-209.225)):
        roof(s,*area)
    # The narrow granite strip links the last riser to the transverse
    # walk without passing through the old, solid west facade.
    for j in range(10):
        box(s,'99958c',174.943+.921*j,.014,-223.779,.918,.034,2.631)
    # Close the ends of the stepped roof where the wall recedes.
    # Set the narrow utility leaves against the rear of the open bay.
    return_wall(s,166.916,-209.225,0,1,10.466,((.967,1.683,2),))
    return_wall(s,161.728,-211.789,-1,0,5.212)
    return_wall(s,172.123,-206.576,1,0,5.237,((.085,1.349,1),))
    return_wall(s,173.412,-209.362,0,1,2.582)
    return_wall(s,174.632,-215.773,1,0,13.12)
    return_wall(s,183.982,-215.773,-1,0,13.12)
    return_wall(s,185.508,-209.356,0,1,3.142)
    for x,z in PIERS:
        if x<195: pier(s,x,z)
    put('fw69DPorticoW',s,172,-209,38)
    s=S()
    roof(s,235.547,239.466,-207.681,-198.266)
    roof(s,235.547,250.372,-198.269,-196.273)
    roof(s,237.756,249.221,-196.27,-188.831)
    return_wall(s,237.399,-207.791,0,1,4.017)
    return_wall(s,239.401,-203.094,-1,0,9.427)
    return_wall(s,244.882,-198.338,0,1,11.09)
    for x,z in PIERS:
        if x>195:pier(s,x,z)
    # 3821. The stone core ends in a shuttered service pair.
    return_wall(s,232.978,-207.396,0,1,5.02,((-1.038,1.021,1),(.934,1.243,2)))
    put('fw69DPorticoE',s,242.,-198.,38)
