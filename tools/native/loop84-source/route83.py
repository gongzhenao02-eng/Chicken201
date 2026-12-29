from inputs83 import *
from scipy.spatial import cKDTree
from scipy.interpolate import CubicSpline
def old():
 a=np.load("oldroad.npz")
 p=a['p'].reshape(-1,4,3)
 q=p[np.all(np.isclose(p[:,:,1],.061),1)&(a['c'][::4,0]<30)].reshape(-1,14,4,3)
 r=(q[:,0,0,:]+q[:,-1,1,:])[:,[0,2]]/2
 end=(q[:,0,3,:]+q[:,-1,2,:])[:,[0,2]]/2
 if __name__=='__main__':
  error=np.linalg.norm(end-np.roll(r,-1,axis=0),axis=1)
  print('errors',[(i,r[i].round(2).tolist(),round(float(error[i]),2)) for i in np.where(error>.02)[0].tolist()][:15],len(error[error>.02]))
 return r
road=old();seg=np.linalg.norm(np.diff(road,axis=0,append=road[:1]),axis=1);cum=np.r_[0,np.cumsum(seg)];L=cum[-1]
curve=CubicSpline(cum,np.vstack((road,road[:1])),bc_type='periodic')
def uv(t,d=0):
 t=np.asarray(t)%L;h=curve(t,1);h=h/np.linalg.norm(h,axis=-1,keepdims=True);v=h[...,::-1]*[-1,1]
 return curve(t)+v*np.asarray(d)[...,None],h,v
def at(t,d=0):return uv(t,d)[0]
ss=np.arange(0,L,.20);coords=at(ss);tree=cKDTree(coords)
def station(x,z):
 dist,i=tree.query([x,z]);t=ss[i];c,h,v=uv(t)
 return np.array([t,np.dot([x,z]-c,v)])
def stand(file="../native/pack/campus.stand"):
 h,w=[s['scenes']['campus'][k] for k in ('h','w')]
 return np.unpackbits(np.fromfile(file,dtype=np.uint8),bitorder='little')[:h*w].reshape(h,w)
if __name__=="__main__":
 print('route',L,len(road),min(seg),max(seg))
 print('coords',' '.join('%d:%d,%d'%(t,*at(t)) for t in range(0,int(L),60)))
 gr=stand()
 for d in [0,-1.4,1.4,-2,2,-4.75,4.75]:
  xx,yy=np.rint(pixel(*at(ss,d).T)).astype(int);miss=gr[yy,xx]==0
  starts=ss[miss&~np.roll(miss,1)]
  print(d,miss.sum()*.2,len(starts),starts[:12])
 for p in [(368,-256),(166,230),(-375,6),(132,-221)]:print(p,station(*p))
 print('peaks',[(round(float(cum[i])),round(float(seg[i]),1)) for i in np.where(seg>1.45)[0][:15]])
