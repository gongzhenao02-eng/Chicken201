"""Common radial profile for the observatory and the verge planting."""
CENTER=(-237.,0.,170.8)
RIDGE=1.568
TOE=.303
LANE=1.015
CREST=2.91
BANK=10.95

def lawn_height(r):
    # Curvature fitted to the height bands of the grass in the walkaround.
    t=max(0,min((r-CREST)/(BANK-CREST),1))
    return RIDGE-(RIDGE-TOE)*(.44*t+.56*t*t)
