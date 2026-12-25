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
    from exterior87.flight import SCREEN_X, SCREEN_HALF, SCREEN_TOP
    x=SCREEN_X
    step=SCREEN_HALF/5.
    top=SCREEN_TOP
    def wire(a,b,y,col):
        posts.reed(col,(a,y,z),(b,y,z),.018,5)
    for i in range(-5,6):
        u=x+step*i
        posts.disk('838883',u,.066,z,.149,.133,n=8)
        posts.disk('25393d',u,top*.5,z,.075,top,.055,n=9)
        posts.disk('3e5050',u,top,z,.073,.066,n=8)
        posts.disk('1b3156',u,.533,z,.093,1.055,n=8)
        if i<5:
            posts.disk('293831',u+step/2,2.687,z,.043,5.366,n=6)
            posts.disk('1b3156',u+step/2,.533,z,.057,1.055,n=7)
            def node(t):
                return (u+step*t,top-.038-1.428*t*(1-t),z)
            for j in range(7):
                a,b=node(j/7),node((j+1)/7)
                posts.reed('363c30',a,b,.017,5)
                quad(net,'293b34',[(a[0],.145,z),(b[0],.145,z),b,a])
        for y in (.17,2.68,5.36,top-.038):
            posts.disk('3a4946',u,y,z,.085,.049,n=8)
    for y in (.17,2.68,5.36):
        wire(x-SCREEN_HALF,x+SCREEN_HALF,y,'334039')
    box(posts,'1f3450',x,.068,z,2*SCREEN_HALF,.135,.084)
    if end=='South':
        box(posts,'187249',x-SCREEN_HALF,2.637,z,.58,.739,.28)
        for q in (-1,1):
            box(posts,'e3e6d8',x-SCREEN_HALF,2.404,z+.147*q,.414,.051,.018)
            posts.reed('eee9cf',(x-SCREEN_HALF,2.65,z+.15*q),(x-SCREEN_HALF,2.841,z+.15*q),.068,7)
            posts.reed('f1efdf',(x-SCREEN_HALF,2.855,z+.15*q),(x-SCREEN_HALF,2.876,z+.15*q),.049,9)
            for sign in (-1,1):
                for y in (2.54,2.724):
                    posts.reed('f0f3dd',(x-SCREEN_HALF,2.655+.54*(y-2.54),z+.15*q),
                               (x-SCREEN_HALF+sign*.109,y,z+.15*q),.019,5)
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
    from exterior87.flight import SCREEN_Z
    for end,z in zip(('North','South'),SCREEN_Z):goal_screen(S,put,end,z)
    s=S()
    jumps(s)
    put('fw60Jump',s,316.34,-79.91,42)
