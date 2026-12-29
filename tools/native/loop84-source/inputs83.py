import numpy as np, json,sys
from pathlib import Path
from glb82 import read
s=json.load(open("original/campus.json"))
def vals(j,d,i):
 a=j['accessors'][i];b=j['bufferViews'][a['bufferView']]
 k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
 typ={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]
 return np.frombuffer(d,dtype=typ,offset=b.get('byteOffset',0)+a.get('byteOffset',0),count=a['count']*k).reshape(-1,k)
def loadiris():
 global j,d
 j,d=read('../native/pack/iris.bin',True)
def mesh(i):
 m=j['meshes'][j['nodes'][i]['mesh']]['primitives'][0]; name=j['nodes'][i]['name']
 x,y,z,r,theta=s['iris']['campus'][name][0][:5]
 a=m['attributes']
 return vals(j,d,a['POSITION'])*r+[x,y,z],vals(j,d,a['COLOR_0']),vals(j,d,m['indices']).reshape(-1,3)
a=s["anchor"];k=s["meterScale"];u,v=a[0]-k*a[2],a[1]-k*a[3]
def world(x,y):return [(x-u)/k,(y-v)/k]
def pixel(x,z):return [x*k+u,z*k+v]
if __name__=='__main__':
 loadiris()
 aaa=[mesh(i) for i in range(457,471)]
 np.savez('oldroad.npz',p=np.concatenate([x[0] for x in aaa]),c=np.concatenate([x[1] for x in aaa]))

