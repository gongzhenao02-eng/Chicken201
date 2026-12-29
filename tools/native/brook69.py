"""IMG 5127 at 20–55, 61–94 and 101s, 5128 looking towards the arch.
T and U are local along and across the channel. Group boundaries follow
the canopy mass on the ground reference. Distances are approximate.
"""
from math import sin,cos,hypot,pi
from random import Random
from creek45 import local,world,ANGLE,path,bank,PATHS
from survey_parts52 import hedge,quad
from study69 import add_tree

DARK=('203324','364829','465438','233729','344833','48582c')
GREEN=('60652a','8f983e','a3a84a','696a29','848038','a69b42')
RUST=('553b2a','704630','874a39','4d3324','81492f','955848')


def planting(flat):
    # From the turn at 48 s the road, foot of the wooden stair and
    # centre of the arch must remain open. Existing survey roots stay.
    for key in ('v38Ground','v38Hedge'):
        def outside_beds(p):
            u,v=local(p[0],p[2])
            if abs(v)<2.51:return True
            return not (6.04<u<14.134 and -20.<v<41. or -10.85<u< -6. and -30.<v<30.)
        flat[key][:]=[p for p in flat[key] if outside_beds(p)]
    trees=[(p[0],p[2]) for name,rows in flat.items() if name.startswith('canopy') for p in rows]
    def crown(u,v,k,f=0):
        x,z=map(lambda a:round(a,3),world(u,v))
        if any(hypot(x-a,z-b)<2.421 for a,b in trees):return
        side,a,b=PATHS[int(u>0)]
        assert not (14.07<u<20.08 or (a-1.67<v<b+1.67 and abs(path(v,side)-u)<1.88)),(u,v)
        trees.append((x,z))
        add_tree(flat,f,x,z,k,v*.416+u,'fw50Wash')
    # White stems, a taller rear belt and overhanging streamside
    # branches. Keep the far end of the bridge visible between groups.
    for u,v,k in ((-8.87,-43.5,1.55),(-10.16,-36.47,1.84),(-9.37,-30.8,1.63),
                  (-10.47,-24.73,1.48),(-8.72,-16.78,1.74),(-10.06,-9.46,1.55),
                  (-13.78,-1.46,1.883),(-14.18,6.73,1.83),(-14.39,13.23,1.89),
                  (-13.74,19.4,1.51),(-12.61,27.49,1.783),(-12.408,39.26,1.82),
                  (-8.367,45.18,1.573),(-13.46,53.31,1.59),(-13.34,61.47,1.947),
                  (9.51,-43.82,1.877),(13.37,-36.5,1.536),(11.33,-28.13,1.83),
                  (12.76,-19.73,1.713),(12.14,-12.49,1.78),(11.77,-3.93,1.523),
                  (12.18,5.11,1.529),(11.42,9.93,1.816),(9.528,22.69,1.727),
                  (10.88,34.22,1.567),(10.225,42.64,1.83),(13.,48.61,1.719),
                  (12.587,54.92,1.66),(9.736,61.12,1.784)):
        crown(u,v,k)
    for u,v,k in ((-10.56,3.912,1.721),(-9.014,16.96,1.78),(-9.24,25.692,1.643),
                  (-9.174,-12.53,1.68),(9.651,5.393,1.617),(9.279,17.813,1.543),
                  (9.563,38.177,1.617),(8.951,-10.664,1.637)):
        crown(u,v,k,1)
    # Local outcrops only. No grey bead necklace or blades growing from
    # the water. The dry toe is on the opposite side of the side deck.
    def keep(p):
        u,v=local(p[0],p[2])
        return not (-42.<v<51. and abs(u)<8.9)
    flat['fw45Rock'][:]=list(filter(keep,flat['fw45Rock']))
    for u,v,k,yaw in ((-4.684,-3.941,.973,-.46),(-4.322,-5.158,.811,.624),
                       (4.696,3.175,1.171,-.29),(4.669,4.039,.809,.718),
                       (4.16,-14.155,.823,.481),(-4.209,24.845,.736,-.132),
                       (5.971,42.248,.94,.419)):
        x,z=world(u,v)
        flat['fw45Rock'].append([round(x,3),0,round(z,3),k,round(yaw+ANGLE,3)])


def verges(S,put):
    # Photo 161. Both rows return along the short access from the
    # asphalt. The paler right-hand border is interrupted at this point.
    for sign in (-1,1):
        s=S()
        for i,(a,b,p) in enumerate(((1.45,7.42,GREEN),(7.42,9.28,RUST),(9.28,21.04,GREEN),
                                    (21.04,24.8,DARK),(24.8,35.272,GREEN),(35.272,47.18,GREEN))):
            hedge(s,world(13.423,a*sign),world(13.423,b*sign),1.104,.589+.031*sin(i),51271+i,p)
        put('fw69BrookRow'+str(sign),s,*world(13.423,sign*23.98),51)
    for side,a,b in PATHS:
        s=S()
        # On the west bank the hedge disappears at the short unrailed
        # stretch shown in the first part of the return walk.
        for i,(v,w) in enumerate(((-19.97,-14.19),(-14.19,-8.393),(-8.393,-4.41),(-4.41,-1.34),
                                  (1.34,4.21),(4.21,8.23),(8.23,13.832),(13.832,19.811),
                                  (19.811,25.387),(25.387,30.76),(30.76,34.387))):
            if v<a+4. or w>b-4.:continue
            u0=path(v,side)+side*2.653
            u1=path(w,side)+side*2.653
            colour=DARK if side<0 else RUST if i in (2,8) else GREEN
            hedge(s,world(u0,v),world(u1,w),1.211,.713 if side<0 else .604,5128+i,colour)
        put('fw69BrookBed'+str(side),s,*world(7.77*side,5.),51)
        # Straw-coloured lanceolate leaves under the lowest longitudinal
        # timber. A few tawny blades reach just over the rail, outside it.
        for low,prefix in ((False,''),(True,'far')):
            s=S()
            for i in range(126):
                v=a+6.21+i*.443
                if v>b-6.87 or abs(v)<2.13 or 26<i<29 or 67<i<71:continue
                rng=Random(5127+i*397+side)
                u=path(v,side)+side*(1.58+.092*sin(2.49*v))
                x,z=world(u,v)
                for j in range(6 if low else 21):
                    t=2.4*j+.21*v
                    col=rng.choice(('a99e4c','a59c5a','c1b56e','bdad6e','788442') if side>0
                                   else ('566732','6a7d3d','5a6033','58723c','898136'))
                    d=rng.uniform(.137,.381)
                    h=rng.uniform(.223,.647)
                    w=.027 if low else rng.uniform(.009,.024)
                    pos=(x,.012,z)
                    s.leaf(col,pos,t,d,h,w,.012)
            put(prefix+'fw69BrookTips'+str(side),s,*world(6.27*side,3.),51)


def floaters(S,put):
    # Floating clusters in deep shade in 5127. The height of the creek
    # surface is fixed. Each island fades into single small, pale leaves.
    for low,prefix in ((False,''),(True,'far')):
        s=S()
        for j,(v,side) in enumerate(((-27.,-1),(-16.2,1),(-6.52,-1),(3.328,-1),
                                     (8.45,-1),(14.28,1),(20.08,-1),(31.2,-1))):
            rng=Random(5128+317*j)
            for i in range(52 if low else 165):
                offset=1.233+abs(rng.gauss(0,.711))+.088*sin(i*1.623)
                a=v+rng.gauss(0,1.18)
                u=bank(a,side)-side*offset
                if abs(a)<1.79 or abs(u-path(a,side))<1.16 or 2.27<u<6.86 and 4.78<a<9.37:continue
                x,z=world(u,a)
                r=rng.uniform(.018,.069)
                u0=rng.uniform(.0,6.283)
                c=rng.choice(('757643','5e673a','88914d','9d9a5e','8d7649','737337'))
                quad(s,c,[(x+r*cos(t),.037+.001*(i%3),z+r*.717*sin(t))
                          for t in (u0,u0+1.264,u0+3.082,u0+4.887)],.86,True)
        put(prefix+'fw69Drift',s,*world(0.,4.),51)


def install(S,put,flat):
    planting(flat)
    verges(S,put)
    floaters(S,put)
