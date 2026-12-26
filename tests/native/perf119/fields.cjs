'use strict';
// Verify real DataArrayTextures, not the existence of a worker or the name of a
// request. The app reads its shipped files. Node independently inflates them.
// Also runs with module-worker creation denied and after a simulated worker loss.
const {allocate,boot,write,diagnostics,delay,observeGame}=require('./session.cjs');
const {hook}=require('./scene.cjs');
const {createHash}=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {gunzipSync}=require('node:zlib');

function count(mode){
  if(window!==window.top)return;
  const Native=window.Worker;
  const log=window.fields105={events:[],callbacks:[]};
  const record=(type,...rest)=>log.events.push([type,performance.now(),...rest]);
  window.Worker=class Worker extends Native{
    constructor(url,options){
      if(options?.name!=='Campus lighting'){
        super(url,options);return;
      }
      record('start');
      if(mode==='blocked')throw new DOMException('Test blocked worker','SecurityError');
      super(url,options);
      this.dkuLighting=true;
      this.addEventListener('message',e=>record('return',e.data.result?.buffer.byteLength,e.data.error));
    }
    postMessage(data,transfers){
      if(!this.dkuLighting)return super.postMessage(data,transfers);
      const n=data.wire.byteLength;
      super.postMessage(data,transfers);
      record('transfer',n,data.wire.byteLength);
      if(mode==='lost')this.dispatchEvent(new ErrorEvent('error',{message:'Test worker failed'}));
    }
    terminate(){
      if(this.dkuLighting)record('stop');
      super.terminate();
    }
  };
  const tick=()=>{log.callbacks.push(performance.now());if(log.callbacks.length<5000)requestAnimationFrame(tick)};
  requestAnimationFrame(tick);
}

async function test(site,out,mode){
  const session=await allocate(site),{p,info}=session;
  const data=JSON.parse(fs.readFileSync(path.join(site,'native/pack/campus.json')));
  try{
    await p.addInitScript(count,mode);
    const launch=await boot(session,{query:''});
    await observeGame(p);await hook(p);
    await p.waitForFunction(()=>{
      const {r,world}=inspect104;
      return r.renderLists.get(world,0).opaque.some(item=>{
        const u=item.material.uniforms;
        return u?.casters92?.value?.image?.width===game104.s.data.flightSurvey.sunField.width&&u.casters92.value.image.depth===1&&u?.surrounding92?.value?.image?.depth===18;
      });
    },null,{timeout:30000,polling:20});
    await delay(150);
    const result=await p.evaluate(async()=>{
      const {r,world}=inspect104;
      const {events,callbacks}=fields105;
      const u=r.renderLists.get(world,0).opaque.find(o=>o.material.uniforms?.casters92).material.uniforms;
      const fields={};
      for(const [name,id] of [['sunField','casters92'],['surround','surrounding92']]){
        const tex=u[id].value,img=tex.image;
        const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',img.data));
        fields[name]={bytes:img.data.byteLength,dimensions:[img.width,img.height,img.depth],mips:tex.generateMipmaps,
          hash:Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')};
      }
      return {fields,events,callbacks,long:bench104.long};
    });
    // V119 retains the entire CPU bake and exposes only the selected
    // direction to the GPU. Exercise every option through the real menu.
    const {climate}=require('./drive.cjs').drive(p);
    result.directions={};
    for(const sky of data.flightSurvey.sunField.modes){
      await climate(sky,'clear','summer');await delay(80);
      result.directions[sky]=await p.evaluate(async()=>{
        const {r,world}=inspect104;
        const u=r.renderLists.get(world,0).opaque.find(o=>o.material.uniforms?.casters92).material.uniforms;
        const image=u.casters92.value.image;
        const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',image.data));
        return {hash:Array.from(hash,b=>b.toString(16).padStart(2,'0')).join(''),depth:image.depth};
      });
    }
    write(path.join(out,mode+'.json.gz'),{info,launch,result});
    for(const [k,q] of Object.entries(result.fields)){
      const spec=data.flightSurvey[k];
      const bytes=gunzipSync(fs.readFileSync(path.join(site,'native/pack',spec.file)));
      if(k==='sunField'){
        const size=spec.width*spec.height;
        assert.deepEqual(q.dimensions,[spec.width,spec.height,1]);
        assert.equal(q.bytes,size);
        assert.equal(q.mips,false);
        assert.equal(bytes.length,size*spec.modes.length);
        for(const [i,sky] of spec.modes.entries()){
          const hash=createHash('sha256').update(bytes.subarray(size*i,size*(i+1))).digest('hex');
          assert.deepEqual(result.directions[sky],{hash,depth:1},sky);
        }
        continue;
      }
      assert.deepEqual(q.dimensions,[spec.width,spec.height,spec.points.length]);
      assert.equal(q.bytes,bytes.byteLength);
      assert.equal(q.mips,k==='surround');
      assert.equal(q.hash,createHash('sha256').update(bytes).digest('hex'));
    }
    if(mode!=='original'){
      const events=k=>result.events.filter(r=>r[0]===k);
      assert.equal(events('start').length,1);
      assert.equal(events('stop').length,mode==='blocked'?0:1);
      assert.equal(events('transfer').length,mode==='blocked'?0:mode==='lost'?1:2);
      for(const row of events('transfer'))assert(row[2]>0&&!row[3]);
      assert.equal(events('return').length,mode==='normal'?2:0);
    }
    console.log(mode,'exact daylight + panorama bytes',result.events.map(q=>q[0]+':'+Math.round(q[1]-launch.ready)).join(' '));
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(out,'failure-'+mode));throw e}
  finally{await session.close()}
}
(async()=>{
  const [site,out,which='normal,blocked,lost']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  for(const mode of which.split(','))await test(site,out,mode);
})().catch(e=>{console.error(e);process.exitCode=1});
