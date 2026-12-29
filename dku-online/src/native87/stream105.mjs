import * as T from 'three';

// One camera path into a region can reveal tens of MB in a single frame.
// Use spare frames after actual region publication, once per visit to the app.
// Ranking uses the map's authored views, independently of the selected route.
// No disk or network requests: only already-decoded, static vertex data.
const cap=48*1024*1024,step=384*1024;
function* candidates(root,loop,shore,batches,positions){
  const todo=[root];
  if(loop)todo.push(loop);
  for(const [node] of shore||[])todo.push(node);
  while(todo.length){
    const o=todo.pop();
    for(const child of o.children)todo.push(child);
    yield o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh?{o}:null;
  }
  for(const name in batches){
    const list=positions[name]||positions[name.replace(/^far/,'')];
    yield list?.length===1?{o:batches[name],pose:list[0]}:null;
  }
}
function priority(x,z,r,views){
  let near=Infinity,close=0,best=0;
  for(const {u,v,s,c} of views){
    const dx=x-u,dz=z-v,d=Math.sqrt(dx*dx+dz*dz);
    near=Math.min(near,d-r);
    if(d<r+84)close++;
    if(d<r+168){
      const ahead=-s*dx-c*dz;
      if(ahead>-r&&Math.abs(dx*c-dz*s)<.95*ahead+1.42*r)
        best=Math.max(best,Math.min(1,r/Math.max(.1,d)));
    }
  }
  return close+2*best-.009*near;
}
// In r180 WebGLGeometries subscribes to disposal when it first sees a
// geometry. A false positive here can only skip an optional preload.
const used=g=>!!g._listeners?.dispose?.length;
export function prepareBuffers(world,model,loop,shore,batches,data){
  if(T.REVISION!=='180'||!data.loop83?.sites?.length)return null;
  const views=data.loop83.sites.map(({p,yaw})=>({u:p[0],v:p[1],s:Math.sin(yaw),c:Math.cos(yaw)}));
  const items=candidates(model,loop,shore,batches,data.iris.campus);
  const pending=[],seen=new Set(),attributes=new Set(),center=new T.Vector3();
  function consider({o,pose}){
    const g=o.geometry,b=g?.boundingSphere;
    if(!b||seen.has(g)||g.userData.waiting86||used(g))return;
    seen.add(g);
    let bytes=0;
    attributes.clear();
    for(const key in g.attributes){
      const a=g.attributes[key],source=a.data||a;
      if(source.usage!==T.StaticDrawUsage||!source.array)return;
      if(attributes.has(source))continue;
      attributes.add(source);bytes+=source.array.byteLength;
    }
    if(bytes<16384||bytes>2*1024*1024)return;
    let {x,z}=center.copy(b.center).applyMatrix4(o.matrixWorld),r=b.radius;
    if(pose){
      const [u,,v,k,yaw]=pose,c=Math.cos(yaw),s=Math.sin(yaw);
      const dx=k*(x*c+z*s);z=v+k*(z*c-x*s);x=u+dx;r*=k;
    }
    pending.push({g,bytes,score:priority(x,z,r,views)});
  }
  // r180 projectObject calls WebGLObjects.update before testing material
  // visibility. Borrow the same BufferGeometry for that call only. Three
  // owns the buffers and handles future changes, loss and disposal normally.
  // No new program, draw, index upload or instance buffer is requested.
  const group=new T.Group(),material=new T.MeshBasicMaterial();
  group.visible=material.visible=false;
  group.matrixAutoUpdate=group.matrixWorldAutoUpdate=false;
  world.add(group);
  let scanning=true,remaining=cap;
  function begin(){
    if(scanning){
      const end=performance.now()+.45;
      for(let n=0;n<128;n++){
        const item=items.next();
        if(item.done){
          pending.sort((a,b)=>a.score-b.score);
          seen.clear();attributes.clear();scanning=false;break;
        }
        if(item.value)consider(item.value);
        if((n&7)===7&&performance.now()>=end)break;
      }
      return true;
    }
    let bytes=0,count=0;
    while(pending.length&&count<4){
      const {g,bytes:size}=pending[pending.length-1];
      if(size>remaining||used(g)){pending.pop();continue;}
      if(count&&bytes+size>step)break;
      let proxy=group.children[count++];
      if(!proxy){
        proxy=new T.Mesh(g,material);
        proxy.frustumCulled=proxy.matrixAutoUpdate=proxy.matrixWorldAutoUpdate=false;
        group.add(proxy);
      }
      proxy.geometry=g;proxy.visible=true;
      bytes+=size;remaining-=size;pending.pop();
    }
    for(let i=count;i<group.children.length;i++)group.children[i].visible=false;
    return group.visible=count>0;
  }
  function end(){group.visible=false;}
  function dispose(){group.removeFromParent();group.clear();material.dispose();}
  return {begin,end,dispose};
}
