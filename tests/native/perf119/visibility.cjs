'use strict';
// Independent conservative opportunity analysis, run outside the timed trials.
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path');
async function inspect(p){
  return p.evaluate(async()=>{
    const T=await import('three');
    const {world,r}=inspect104;
    return new Promise((resolve,reject)=>{
      const saved=world.onAfterRender;
      const h=setTimeout(()=>{world.onAfterRender=saved;reject(Error('no visible frame'))},2000);
      world.onAfterRender=function(renderer,scene,cam,...rest){
        saved.call(this,renderer,scene,cam,...rest);
        if(r.getRenderTarget())return;
        clearTimeout(h);world.onAfterRender=saved;
        const list=r.renderLists.get(world,0),items=[];
        const view=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
        const lens=new T.Frustum().setFromProjectionMatrix(view),affine=new T.Matrix4(),box=new T.Box3(),v=new T.Vector3();
        const tile=new T.Box3(),mat=new T.Matrix4(),frustum=new T.Frustum();
        const opaque=list.opaque;
        for(const {object:o,geometry:g,material:m,group} of opaque){
          const p=g.attributes.position,index=g.index;
          if(!p||!index||o.isSkinnedMesh||m.transparent||!m.depthWrite||!m.depthTest||o.layers.mask!==1||group)continue;
          const name=o.name||o.parent.name||o.type;
          const {start,count}=g.drawRange,end=Math.min(start+count,index.count),instances=o.count??1;
          if(end<=start)continue;
          const step=288;
          if(!g.boundingBox)g.computeBoundingBox();
          let hit=0,head=0,middle=0,whole=0,tail=0,source=0;
          // Includes some animated geometry. This is a diagnostic upper bound,
          // never a visibility predicate for wind or other vertex displacement.
          for(let i=0;i<instances;i++){
            if(o.isInstancedMesh){o.getMatrixAt(i,affine);affine.premultiply(o.matrixWorld)}
            else affine.copy(o.matrixWorld);
            const n=end-start;
            source+=n;
            box.copy(g.boundingBox).applyMatrix4(affine).expandByScalar(.12);
            if(!lens.intersectsBox(box)){whole+=n;continue}
            if(n<step*2){hit+=n;continue}
            frustum.setFromProjectionMatrix(mat.multiplyMatrices(view,affine));
            let first=0,last=0,total=0;
            const padding=.12/Math.max(.0001,affine.getMaxScaleOnAxis());
            for(let k=start;k<end;k+=step){
              const stop=Math.min(end,k+step);
              tile.makeEmpty();
              for(let j=k;j<stop;j++)tile.expandByPoint(v.fromBufferAttribute(p,index.array[j]));
              if(!frustum.intersectsBox(tile.expandByScalar(padding)))continue;
              if(!total)first=k;
              total+=stop-k;last=stop;
            }
            if(total){
              head+=first-start;
              tail+=end-last;
              hit+=total;middle+=last-first-total;
            }else whole+=n;
          }
          items.push({name,profile:m.uniforms?.profile26?.value?.x,material:m.name||m.type,id:m.id,
            indexed:numeric(index.count),instances,interleaved:p.isInterleavedBufferAttribute,instanced:o.isInstancedMesh,
            source:source/3,whole:whole/3,edges:(head+tail)/3,middle:middle/3,remaining:hit/3});
        }
        function numeric(n){return n/3}
        const sums={};
        for(const k of ['source','whole','edges','middle','remaining'])sums[k]=items.reduce((total,a)=>total+a[k],0);
        const zones=world.children.filter(q=>q.name==='Scene'||q.name==='CampusLoop84'||q.name.startsWith('AB ·')||q.name==='Local campus guides');
        const matrices=[];
        for(const z of zones){
          const objects=[];z.traverse(q=>objects.push(q));
          const reference=objects.map(o=>o.matrixWorld.clone());
          const stock=T.Object3D.prototype.updateMatrixWorld;
          const repeat=f=>{
            const t=performance.now();
            for(let j=0;j<75;j++)f.call(z,true);
            return (performance.now()-t)/75;
          };
          const native=[],actual=[];
          for(let round=0;round<9;round++){
            if(round%2){actual.push(repeat(z.updateMatrixWorld));native.push(repeat(stock))}
            else {native.push(repeat(stock));actual.push(repeat(z.updateMatrixWorld))}
          }
          const wrong=objects.filter((q,i)=>!q.matrixWorld.equals(reference[i])).map(q=>q.name||q.type);
          matrices.push({name:z.name,count:objects.length,native,actual,wrong});
        }
        resolve({info:{...r.info.render},sums,items,matrices});
      };
    });
  });
}
async function main(){
  const [site,folder]=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site),{p}=session,d=drive(p);
  try{
    await boot(session);await observeGame(p);await hook(p);await delay(3000);
    for(const spot of ['spawn','plaza','library','academic','waterfront','dense','bridge','brook-walk','pitch-ramp','north-stop','ab']){
      if(spot==='ab')await d.visitAB();
      else if(spot!=='spawn')await d.jump(spot);
      await delay(450);
      const a=await inspect(p);write(path.join(folder,spot+'.json'),a);
      const total=a.items.map(i=>[i.name,i.whole+i.edges+i.middle]).sort((a,b)=>b[1]-a[1]);
      console.log(spot,a.info.calls,Math.round(a.info.triangles),...Object.values(a.sums).map(Math.round),total.slice(0,4).map(([n,i])=>n+' '+Math.round(i)).join(' '));
      for(const m of a.matrices)if(m.wrong.length&&m.name!=='Local campus guides')throw Error('changed static matrices '+JSON.stringify(m.wrong.slice(0,4)));
    }
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
