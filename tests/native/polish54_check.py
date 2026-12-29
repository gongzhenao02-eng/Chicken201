"""V54. Audit compiled solids and the shared walk mask for the open studios."""
from portal51_check import data, registry, mesh, verts, layout, root
from pathlib import Path
from collections import Counter
import numpy as np
import sys
import hashlib
import json

sys.path[:0]=['tools/cast','tools/doors']
from bloom import Sculpture
import return54
# Removing the two display stands joins the four short stretches of
# the IB north colonnade. Both remaining runs must meet at the bend.
segments=data['survey37']['segments']
# The northwest courtyard no longer has a gap from x=72 to x=76.
# Check both edges of each opening in the paired gym plazas.
# The two offset paths meet at right angles. Do not reintroduce
# the old diagonal across the bed, or a gap through the stripe court.
assert len(segments)==243
assert [s[1:5] for s in segments if s[0]=='res-north' and s[1]>=148]==[
    [148.,-187.773,198.,-187.773],[198.,-187.773,198.,-181.863],
    [198.,-181.863,267.62,-181.863]]
assert all(s[1]==s[3] or s[2]==s[4] for s in segments if s[0]=='res-central')
assert [s[1:5] for s in segments if s[0]=='east-avenue']==[
    [128,15,202,15],[202,15,261,15],[261,15,274.8,15],
    [318,15,322,15],[362.8,15,383,15]]
assert ['res-north',62.4,-179.,97.,-179.,3.4] in segments
assert [s[1:5] for s in segments if s[0]=='ib-colonnade' and s[1]<-100]==[
    [-193.,113.9,-151.,113.9],[-151.,113.9,-139.6,113.9]]
u,v,a,b=data['anchor']
k=data['meterScale']
scene=data['scenes']['campus']
body=(root/'public/campus.stand').read_bytes()
assert hashlib.sha256(body).hexdigest()==scene['sha256']
bits=np.unpackbits(np.frombuffer(body,dtype=np.uint8),bitorder='little')
def walk(x,z):
    return bits[np.rint((x-a)*k+u).astype(int)+scene['w']*np.rint((z-b)*k+v).astype(int)]

def check(name,s,x,z,slot):
    points,c,f=s.shade()
    assert 0<len(points)<65536 and f.min()>=0 and f.max()<len(points)
    assert np.isfinite(points).all() and np.isfinite(c).all()
    assert data['relief36'][name]==slot
    expected=verts(name)+[x,0,z] if name.startswith('far') else mesh(name)
    assert np.allclose(points,expected,atol=.0021,rtol=0),name

return54.build(Sculpture,check)
end=mesh('fw54Endwall')
assert np.ptp(end[:,2])>15.44 and end[:,1].max()>5.35
# The existing south wing begins at z=-55.22. Preserve that return as well.
assert not walk(-76.25,np.linspace(-68.5,-55.2,77)).any()
assert walk(-72.99,np.linspace(-68.5,-55.35,77)).all()
assert not walk(-72.99,-55.1)
assert {q for q in layout if q.startswith("fw54")}=={"fw54Sedge","fw54Endwall"}
assert not any(q.startswith('farfw54') for q in data['relief36'])
print("PASS V54 AB return preserved, all dispersed exhibits and their proxies retired")
