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
        for side in (-1,1):
            a(u+side*.59,1.24,-.126,.043,2.48,.063,'5f6869')
        a(u,1.47,0,1.521,2.166,.057,'e0ded1')
        a(u,1.47,.032,1.46,2.103,.015,base)
        a.words(u,2.298,.048,'INTRAMURAL',.146,ink)
        a.words(u,1.909,.048,'TRACK',.274)
        a.words(u,1.58,.048,'MEET',.274)
        for j in range(4):
            h=.84+j*.091
            a.q(ink,(u-.725,h,.05),(u+.725,h+.257,.05),
                (u+.725,h+.292,.05),(u-.725,h+.035,.05))
        a.words(u,.643,.048,event,.186,ink)
    return s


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
        for y in (.17,5,9.94):
            posts.disk('468565',u,y,z,.112,.081,n=8)
    for y in (.17,5.,9.94):
        posts.reed('25573f',(x-20,y,z),(x+20,y,z),.021,5)
    quad(net,'246747',[(x-20,.17,z),(x+20,.17,z),(x+20,9.94,z),(x-20,9.94,z)])
    put('fw60Posts'+end,posts,x,z)
    put('fw60Net'+end,net,x,z)


def jumps(s):
    # Southern crescent. Keep the runway inside the track and leave a
    # separate padded landing area behind the adjustable high-jump bar.
    from random import Random
    rand=Random(60)
    z=-78.4
    tile(s,'a75040',310,.018,z,37,1.56)
    for side in (-1,1):
        tile(s,'eeeadd',310,.023,z+side*.654,37,.053)
        tile(s,'c8bdb2',333,.021,z+side*1.68,9.16,.185)
        tile(s,'665e54',333,.026,z+side*1.58,9,.039)
        for i in range(9):
            tile(s,'fffee8',328.75+i,.031,z+side*1.68,.034,.169)
    for x in (328.5,337.5):
        tile(s,'d9d3c4',x,.022,z,.154,3.54)
    tile(s,'f9f4e1',326.51,.029,z,.212,1.31)
    tile(s,'ce692e',326.69,.028,z,.103,1.31)
    tile(s,'dabe8c',333,.018,z,9,3.18)
    for j in range(123):
        tile(s,rand.choice(('d2b684','e3c99c','c8ad80')),rand.uniform(328.9,337.1),
             .021,z+rand.uniform(-1.51,1.51),rand.uniform(.083,.53),rand.uniform(.017,.077))
    x,z=317,-71
    tile(s,'984639',x,.016,z,13,5.91)
    for i in range(-1,2):
        box(s,'244e83',x+1.72*i,.358,z+1,1.715,.673,3.2)
        box(s,'407fc0',x+1.72*i,.719,z+1,1.715,.072,3.2)
        box(s,'c6d3d6',x+1.72*i,.443,z-.611,.28,.062,.019)
    for side in (-1,1):
        u=x+side*2.12
        box(s,'4f5a60',u,.084,z-1,.43,.128,.87)
        box(s,'ebeee9',u,1.26,z-1,.07,2.43,.07)
        box(s,'bd4938',u,1.51,z-1,.103,.116,.146)
    s.reed('ffcc37',(x-2.19,1.596,z-1),(x+2.19,1.596,z-1),.031,8)


def install(S,put):
    goal_screen(S,put,'North',-194.5)
    goal_screen(S,put,'South',-82.5)
    s=S()
    jumps(s)
    put('fw60Jump',s,317,-76,28)
