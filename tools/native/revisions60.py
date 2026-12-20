"""Field and north court revisions in metres. East +X, south +Z."""
from survey_parts52 import box, quad, tile


def meet(S):
    """Temporary intramural posters at the north (spectator-left) end."""
    from campus55.form import Design
    s=S()
    a=Design(s,(0,0,-1,0),'Meet','Track','3588',None)
    for i,(base,ink,event) in enumerate([
            ('163560','fac94c','100 M'),('097779','f3edcf','4 X 100'),('c0422e','fff3cb','800 M')]):
        u=(i-1)*1.63
        # Fixed to the wall between dugouts when the meet is set up.
        a(u,1.47,0,1.521,2.166,.057,'e0ded1')
        a(u,1.47,.032,1.46,2.103,.015,base)
        a.words(u,2.298,.048,'INTRAMURAL',.146,ink)
        a.words(u,1.909,.048,'TRACK',.274)
        a.words(u,1.58,.048,'MEET',.274)
        for j in range(4):
            h=.84+j*.091
            def p(t):return (u-.719+1.438*t,h+.271*t*t,.05)
            for k in range(12):a.line(ink,p(k/12),p((k+1)/12),.012,4)
        a.words(u,.643,.048,event,.186,ink)
    # The print fits between the ground joint and the handrail plinth.
    v,c,idx=s.shade()
    out=S()
    out.facet(v*[1.,.77,1.],c,idx)
    return out


def goal_screen(S,put,end,z):
    """A net behind each goal, clear of the penalty area and both bends."""
    posts=S()
    net=S()
    x=315.915
    for i in range(-4,5):
        u=x+5*i
        posts.disk('9ca7a0',u,.075,z,.206,.15,n=8)
        posts.disk('196044',u,5,z,.099,10,.069,n=9)
        posts.disk('327b55',u,10,z,.087,.075,n=8)
        posts.disk('1d3863',u,1.005,z,.128,1.993,n=8)
        if i<4:
            for j in (1,2):
                posts.disk('16583f',u+5*j/3,3.65,z,.043,7.28,n=6)
                posts.disk('1d3863',u+5*j/3,1.005,z,.074,1.993,n=7)
            for j in range(6):
                def node(t):return (u+5*t,9.94-1.12*t*(1-t),z)
                a,b=node(j/6),node((j+1)/6)
                posts.reed('1c5838',a,b,.022,5)
                quad(net,'226746',[(a[0],.184,z),(b[0],.184,z),b,a])
        for y in (.17,7.26,9.94):
            posts.disk('468565',u,y,z,.112,.081,n=8)
    for y in (.17,7.26):
        posts.reed('25573f',(x-20,y,z),(x+20,y,z),.021,5)
    box(posts,'1a3655',x,.102,z,40,.201,.125)
    if end=='South':
        box(posts,'187249',x-20,2.637,z,.58,.739,.28)
        for q in (-1,1):
            box(posts,'e3e6d8',x-20,2.404,z+.147*q,.414,.051,.018)
            posts.reed('eee9cf',(x-20,2.65,z+.15*q),(x-20,2.841,z+.15*q),.068,7)
            posts.reed('f1efdf',(x-20,2.855,z+.15*q),(x-20,2.876,z+.15*q),.049,9)
            for sign in (-1,1):
                for y in (2.54,2.724):
                    posts.reed('f0f3dd',(x-20,2.655+.54*(y-2.54),z+.15*q),
                               (x-20+sign*.109,y,z+.15*q),.019,5)
    put('fw60Posts'+end,posts,x,z)
    put('fw60Net'+end,net,x,z)


def jumps(s):
    # Optional sand and runway, 0205–13. The visible western rim is
    # clear of the first lane and the runway terminates behind the net.
    from math import sin
    from random import Random
    rand=Random(60)
    z=-79.91
    lo,hi,end=290.43,299.328,342.251
    x=(hi+lo)/2
    tile(s,'ad5747',(end+hi)*.5,.018,z,end-hi,1.396)
    for side in (-1,1):
        tile(s,'efeade',(end+hi)*.5,.024,z+side*.628,end-hi,.052)
        box(s,'c8bdb2',x,.035,z+side*1.674,hi-lo+.145,.07,.172)
        box(s,'786c5e',x,.031,z+side*1.591,hi-lo,.056,.034)
        for i in range(9):
            tile(s,'f1ecdf',lo+.421+i,.072,z+side*1.68,.033,.148)
    for a in (lo,hi):
        box(s,'d9d3c4',a,.035,z,.145,.07,3.358)
    tile(s,'f9f4e1',hi+1.914,.029,z,.203,1.31)
    tile(s,'ce692e',hi+1.756,.029,z,.096,1.31)
    for j in range(15):
        for k in range(44):
            def at(a,b):return (lo+.06+(hi-lo-.12)*b/44,
                                .018+.006*sin(b*1.476+a*.614),z-1.59+3.18*a/15)
            quad(s,rand.choice(('ccbb97','d6c29a','cdbb98')),[at(j,k),at(j+1,k),at(j+1,k+1),at(j,k+1)])
    for j in range(230):
        tile(s,rand.choice(('d2b684','e3c99c','c8ad80')),rand.uniform(lo+.28,hi-.28),
             .024,z+rand.uniform(-1.51,1.51),rand.uniform(.067,.271),rand.uniform(.013,.059))


def install(S,put):
    goal_screen(S,put,'North',-194.5)
    goal_screen(S,put,'South',-82.5)
    s=S()
    jumps(s)
    put('fw60Jump',s,316.34,-79.91,42)
