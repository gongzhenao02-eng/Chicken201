// The F gallery is a separate interior, including its own map and exit UI.
'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {allocate,boot,observeGame,metrics,snapshot,diagnostics,write,delay}=require('./session.cjs');
const {hook}=require('./scene.cjs'),{drive}=require('./drive.cjs');

// Capture both in-render and between-frame uploads in separate diagnostics.
function transfers(){
  const gl=inspect104.r.getContext(),entries=window.mapUploads=[];
  performance.setResourceTimingBufferSize(4000);
  let last=performance.now(),frame=0;
  requestAnimationFrame(function boundary(){
    frame++;last=performance.now();requestAnimationFrame(boundary);
  });
  for(const key of ['texStorage2D','texImage2D','texSubImage2D','generateMipmap']){
    const original=gl[key];
    gl[key]=function(...args){
      const image=args.at(-1),w=image?.width||0,h=image?.height||0;
      const at=performance.now();
      const result=original.apply(this,args);
      entries.push({at,key,ms:performance.now()-at,frame,last,w,h,kind:image?.constructor.name,
        rows:key==='texSubImage2D'&&args.length>=9?args[5]:null});
      return result;
    };
  }
}
async function visit(session,extra,probe){
  const {p,info}=session,d=drive(p);
  const start=await boot(session);await observeGame(p);await hook(p);
  const reads=[],metrics0=await metrics(session);
  if(probe)await p.evaluate(transfers);
  async function read(label){
    const row=await p.evaluate(({label,extra})=>{
      const {world,r}=inspect104,{s}=game104;
      const result={t:performance.now(),label,scene:s.scene,memory:{...r.info.memory},
        programs:r.info.programs.length,draw:{...r.info.render},position:s.gallery.active()?s.gallery.position():null};
      if(extra){
        const grouped={},textures=new Set();
        world.traverse(o=>{
          const texture=o.material?.map;
          if(!texture?.image||textures.has(texture))return;
          textures.add(texture);
          const {width,height}=texture.image;
          const key=(texture.isCanvasTexture?'canvas':'image')+' '+width+'x'+height;
          const v=grouped[key]??={resident:0,count:0};
          if(r.properties.has(texture)&&r.properties.get(texture).__webglTexture)v.resident++;
          v.count++;
        });
        result.grouped=grouped;
      }
      return result;
    },{label,extra});
    console.log(label,row.scene,row.memory.textures,row.memory.geometries,row.programs,row.position);
    reads.push(row);
  }
  await d.jump('gate');await delay(3500);await read('gate');
  for(let visit=1;visit<=3;visit++){
    await d.dorm('F');
    await d.sample('gallery-'+visit,'indoor',()=>d.turn(2750));
    await read('enter-'+visit);
    if(visit===1){
      await d.sample('gallery-forward','indoor',()=>d.move(6200,'KeyW',true));
      await d.sample('gallery-turn','indoor',()=>d.turn(3200,2));
      await read('walk');
    }
    await d.outside('F');await d.jump('gate');await delay(900);await read('gate-'+visit);
  }
  await d.mark('end');
  const data={info,start,reads,metrics0,metrics1:await metrics(session),...await snapshot(p)};
  if(probe)data.transfer=await p.evaluate(()=>({
    entries:window.mapUploads,files:performance.getEntriesByType('resource')
      .filter(r=>r.name.includes('/gallery94/')).map(r=>[r.name.split('/').at(-1),r.startTime,r.responseEnd])
  }));
  assert(!data.raw.overwritten&&!info.errors.length&&!info.crashes.length);
  return data;
}

async function main(){
  const [site,folder,skip='1',rounds='1',mode='normal']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  for(let i=0;i<Number(rounds);i++){
    const dest=path.join(folder,'gallery-'+(Number(skip)+i));
    assert(!fs.existsSync(dest+'.json.gz'));
    const session=await allocate(site);
    try{write(dest+'.json.gz',await visit(session,mode==='textures',mode==='probe'))}
    catch(e){await diagnostics(session.p,dest+'-failed');throw e}
    finally{await session.close()}
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
