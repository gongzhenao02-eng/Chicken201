'use strict';
// Correlate actual WebGL buffer and texture allocations with scene owners.
// Use disposable sessions only. No GL flush/readback or game logic substitution.
const {allocate,boot,observeGame,write,delay,snapshot,diagnostics}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function install(){
  const {world,r}=inspect104,gl=r.getContext(),data={buffers:[],textures:[],marks:[],samples:[]};
  const owners=new WeakMap(),refs=[];
  for(const k of ['bufferData','texImage2D','texSubImage2D','texSubImage3D']){
    const f=gl[k];
    gl[k]=function(...args){
      const t=performance.now(),out=f.apply(this,args),ms=performance.now()-t;
      if(k==='bufferData'){
        const arr=args[1];
        if(arr?.byteLength>0){
          const item={t,ms,size:arr.byteLength,kind:arr.constructor.name,index:args[0]===gl.ELEMENT_ARRAY_BUFFER};
          refs.push([arr,item]);data.buffers.push(item);
        }
      }else{
        const src=args.at(-1),w=src?.width??args[4],h=src?.height??args[5];
        data.textures.push({t,ms,k,w,h,kind:src?.constructor?.name,depth:k==='texSubImage3D'?args[7]:1});
      }
      return out;
    };
  }
  function capture(label){
    const t=performance.now();
    let count=0,regions=0,bytes=0;
    for(const root of world.children){
      root.traverse(o=>{
        if(!o.geometry)return;
        const g=o.geometry;
        count++;
        if(g.userData?.waiting86)regions++;
        function field(attr,key){
          if(!attr)return;
          const a=(attr.data||attr).array;
          if(!a||owners.has(a))return;
          bytes+=a.byteLength;
          owners.set(a,{id:g.id,who:(o.name||g.name||o.parent?.name||'').slice(0,85),root:root.name||root.id,
            owner:o.id,mat:(Array.isArray(o.material)?o.material[0]:o.material)?.name,
            kind:o.material?.uniforms?.profile26?.value?.x,field:key,
            name:g.name,count:o.count,center:g.boundingSphere?.center?.toArray(),radius:g.boundingSphere?.radius,
            instance:o.isInstancedMesh,region:g.userData?.clipBounds88!==undefined});
        }
        field(o.instanceMatrix,'transforms');field(o.instanceColor,'tints');field(g.index,'index');
        for(const k in g.attributes)field(g.attributes[k],k);
      });
    }
    for(let i=refs.length-1;i>=0;i--){
      const [arr,item]=refs[i],meta=owners.get(arr);
      if(meta){item.attr=meta;refs.splice(i,1);}
    }
    if(label==='before'){
      const positions=game104.s.data.iris.campus;
      data.candidates=[];
      for(const root of world.children)root.traverse(o=>{
        const g=o.geometry;
        if(!g||!g.boundingSphere||g.userData.waiting86||g._listeners?.dispose?.length)return;
        const points=positions[o.name]||positions[o.name.replace(/^far/,'')];
        const center=g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
        const attrs=new Set(Object.values(g.attributes).map(a=>(a.data||a).array));
        const bytes=[...attrs].reduce((s,a)=>s+a.byteLength,0);
        const item={id:g.id,owner:o.id,role:o.material?.name,root:root.name,name:o.name,center:center.toArray(),
          radius:g.boundingSphere.radius,place:points?.length===1?points[0]:null,count:points?.length,bytes};
        if(bytes>=16384)data.candidates.push(item);
      });
    }
    const memory=Object.assign({},r.info.memory);
    data.samples.push({label,t,count,regions,bytes,ms:performance.now()-t,memory});
  }
  window.transfer105={capture,mark(key){data.marks.push({key,t:performance.now()})},data};
  capture('initial');
}
async function main(){
  const [site,folder,route='teleport',wait='13500']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const s=await allocate(site),{p,info}=s,d=drive(p);
  try{
    const start=await boot(s);
    await observeGame(p);await hook(p);await p.evaluate(install);
    const mark=key=>p.evaluate(k=>transfer105.mark(k),key);
    const capture=label=>p.evaluate(k=>transfer105.capture(k),label);
    await mark('spawn');
    if(route==='moving'){
      await d.move(3800);await d.move(4000,'KeyW',true,3);await d.turn(3200,2);
    }else await delay(+wait);
    await capture('before');
    const visits=route==='ring'?await p.evaluate(()=>game104.s.data.loop83.sites.map(q=>q.id)):['pitch-ramp','brook-walk','plaza','library','waterfront','bridge','academic','north-stop','forest','dense','gate','pitch-ramp','brook-walk'];
    for(const spot of visits){
      await mark(spot);await d.jump(spot);await d.raf(4);
      await mark('yaw/'+spot);await d.turn(1250);
      await mark('scan/'+spot);await capture(spot);
      await delay(200);
    }
    await mark('end');
    const transfers=await p.evaluate(()=>transfer105.data);
    const raw=await snapshot(p);
    write(path.join(folder,'transfer.json.gz'),{info,start,route,wait,transfers,...raw});
    const sum=(items,key)=>items.reduce((a,v)=>a+v[key],0);
    const {buffers,marks,textures}=transfers;
    for(let i=0;i<marks.length-1;i++){
      const {key,t}=marks[i],end=marks[i+1].t;
      const inside=item=>item.t>=t&&item.t<end;
      const rows=buffers.filter(inside),images=textures.filter(inside);
      if(key.startsWith('scan/'))continue;
      console.log(key,rows.length,Math.round(sum(rows,'size')/1024),'KiB',sum(rows,'ms').toFixed(1),'ms',
        images.length,'images',sum(images,'ms').toFixed(1),'ms');
    }
    console.log('identified',sum(buffers.filter(r=>r.attr),'size')/sum(buffers,'size'));
    assert(!info.errors.length&&!info.crashes.length&&!raw.raw.overwritten);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await s.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
