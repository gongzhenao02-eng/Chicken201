"""Common numerical section for the landmark and its separate seam trim."""
CENTER=(166.1108,0,144.992)
PITCH=.825
NX,NZ=15,14
RISE=.156
FLOOR=.035
DECK=FLOOR+5*RISE
HEIGHT=28.24-DECK
W,D=4.66*PITCH,3.15*PITCH
A,B=2.56,1.585
CROWN=3.425

def smooth(x):
    t=min(1.,max(0.,x))
    return t*t*(3.-2.*t)


def dims(h):
    t=max(0.,min(h/HEIGHT,1.))
    # Tangents in F236, F353, F418 and F1431. Width and depth
    # contract at different rates. Preserve the surveyed foot, arch
    # and full height. Both shoulders continue past the flutes.
    arc=4.*t*(1.-t)
    return (.787+(W-.787)*((1-t)**1.275*.90+.10*(1-t))+.237*arc,
            .637+(D-.637)*((1-t)**2.667*.84+.16*(1-t))-.075*arc,
            .078+.021*(1-t)**1.75-.045*smooth((h-4.3)/7.92))


def recess(h):
    # The paired sheets turn inward toward the deep central reveal.
    # F444–467 register the slit nearly vertically, while F493–522
    # expose the other shoulder. No change below the vault spring.
    y=DECK+h
    depth=min(.844,.749+.253*(14.42-y)/6.)
    return smooth((y-3.94)/5.)*(1.-.741*smooth((y-15.86)/10.2))*depth


def height(low,high,t):
    belt=15.36-DECK
    if t<=.52:return low+(belt-low)*t/.52
    return belt+(high-belt)*(t-.52)/.48


# Resolve the change of curvature immediately above the
# vault before sampling the long, straighter upper sheets.
ROWS=(0,.018,.05,.08,.105,.133,.16,.184,.214,.247,.28,.327,.388,.443,.498,
   .51,.52,.524,.562,.625,.733,.827,.904,.961,1)


def south_edge(sign):
    """Ordered centres, including exactly the two existing shoulder courses."""
    for t in ROWS:
        h=height(3.063,HEIGHT-.085,t)
        _,d,slot=dims(h)
        yield (CENTER[0]+sign*(slot+.008),DECK+h,CENTER[2]+d*(1.-recess(h))+.006)
