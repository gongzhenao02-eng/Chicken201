"""Bake four seamless material channels. No photographic data is included.
Run with Blender's Python or an ordinary Python with numpy.
"""
from geometry import ASSETS
import zlib
import numpy as np
N=384
gen=np.random.default_rng(20261219)
U,V=np.meshgrid(np.arange(N,dtype=float),np.arange(N,dtype=float))
def norm(v):return (v-v.mean())/v.std()
def noise(freq):
    # Periodic low-pass random field controlled in cycles per full texture.
    a=gen.standard_normal((N,N))
    fx,fy=np.meshgrid(np.fft.rfftfreq(N)*N,np.fft.fftfreq(N)*N)
    return norm(np.fft.irfft2(np.fft.rfft2(a)*np.exp(-(fx**2+fy**2)/freq**2)))
def simplex(x):return np.clip(x,0.,1.)
def cells(hz,scatter,wrap):
    x=(U+wrap*noise(hz*.86))*hz/N
    y=(V+wrap*noise(hz*.93))*hz/N
    grid=gen.uniform(.045,.955,(hz,hz,2))
    value=gen.standard_normal((hz,hz))
    first,second,code=np.full_like(x,8),np.full_like(x,9),np.zeros_like(x)
    for a in (-1,0,1):
        for b in (-1,0,1):
            i=np.floor(x).astype(int)+a;j=np.floor(y).astype(int)+b
            r=grid[j%hz,i%hz]
            d=np.sqrt((x-i-r[:,:,0])**2+(y-j-r[:,:,1])**2)
            closest=d<first
            second=np.where(closest,first,np.minimum(second,d))
            first=np.where(closest,d,first)
            code=np.where(closest,value[j%hz,i%hz],code)
    rounded=1-simplex((first-.29)*2.65)
    flat=simplex((second-first-.028)*8.4)
    return norm((flat*rounded)*(code*scatter+.73)+.12*noise(180))
def fibres():
    # Tiny tapering blades with a different lean in each local patch.
    a0=noise(3.7)*1.26+noise(12)*.67
    n=42000
    x=gen.random(n)*N
    y=gen.random(n)*N
    a=a0[y.astype(int),x.astype(int)]+gen.standard_normal(n)*.92
    curve=gen.normal(0,.38,n)
    length=gen.uniform(1.4,9.4,n)
    light=gen.uniform(.57,1.36,n)
    turf=np.zeros((N,N))
    for t in np.linspace(0.,1.,11):
        X=x+t*length*np.cos(a+t*curve)
        Y=y+t*length*np.sin(a+t*curve)
        contrast=light*(.39+.61*t)
        for u in (0,1):
            for v in (0,1):
                weight=(1.-abs((X%1)-u))*(1.-abs((Y%1)-v))
                np.maximum.at(turf,((Y.astype(int)+v)%N,(X.astype(int)+u)%N),contrast*weight)
    return norm(turf)
def channel(v):return np.clip(128+49*norm(v),0,255).round().astype(np.uint8)
tuft=fibres()*.67+noise(36)*.18+noise(97)*.2+noise(11)*.19
broad=sum(noise(i)*a for i,a in [(3,.61),(8,.44),(18,.42),(38,.31),(104,.28)])
granite=norm(.46*cells(102,.96,.41)+.28*noise(146)+.30*gen.standard_normal((N,N)))
# Charcoal flecks interspersed with white mica.
granite=granite-.65*simplex((-granite-.78)*1.7)-.52*simplex(-noise(60)-1.38)
aggregate=.86*cells(42,.64,.45)+.21*noise(132)+.15*noise(22)
data=np.stack([channel(v) for v in (tuft,broad,granite,aggregate)],axis=2)
blob=zlib.compress(data.tobytes(),9)
(ASSETS/'mineral.bin').write_bytes(blob)
print('Albedo and roughness fields',data.shape,len(blob),'bytes')
