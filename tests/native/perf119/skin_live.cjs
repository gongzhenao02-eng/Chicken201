'use strict';
// Measure the cost of converting only the geometry that actually gets used.
// Intercept the one-time installation, never patch playback or the glTF data.
const {allocate,boot,observeGame,write,delay,diagnostics}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');

function record(){
  if(window!==window.top)return;
  document.addEventListener('DOMContentLoaded',async()=>{
    const T=await import('three');
    const prototype=T.BufferGeometry.prototype,original=prototype.setAttribute;
    const log=window.skinProbe105={initial:0,changes:[],failures:0,instances:0,peakExtra:0,liveExtra:0};
    prototype.setAttribute=function(name,attr){
      if(name==='skinIndex'){
        const old=this.attributes[name];
        if(!old)log.initial++;
        else if(attr.array instanceof Float32Array&&!(old.array instanceof Float32Array)){
          const delta=attr.array.byteLength-(old.isInterleavedBufferAttribute?0:old.array.byteLength);
          const t=performance.now();
          log.liveExtra+=delta;log.peakExtra=Math.max(log.peakExtra,log.liveExtra);
          log.changes.push({id:this.id,t,n:attr.count,delta,type:old.array.constructor.name,
            interleaved:!!old.isInterleavedBufferAttribute,label:this.name});
          const release=()=>{
            log.liveExtra-=delta;
            this.removeEventListener('dispose',release);
          };
          this.addEventListener('dispose',release);
          for(let i=0;i<attr.count;i++)for(let j=0;j<4;j++){
            log.instances++;
            if(old.getComponent(i,j)!==attr.getComponent(i,j))log.failures++;
          }
        }
      }
      return original.call(this,name,attr);
    };
  },{once:true});
}
async function main(){
  const [site,out]=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const s=await allocate(site),{p,info}=s,d=drive(p);
  try{
    await p.addInitScript(record);
    const start=await boot(s,{query:''});
    await observeGame(p);
    const counts=[];
    for(const key of ['spawn','plaza','bridge','library','academic','north-stop','pitch-ramp','gate','plaza']){
      if(key!=='spawn')await d.jump(key);
      await delay(key==='spawn'?3000:1350);
      await d.turn(800);
      counts.push(await p.evaluate(k=>({k,t:performance.now(),extra:skinProbe105.liveExtra,count:skinProbe105.changes.length}),key));
    }
    const data=await p.evaluate(()=>skinProbe105);
    write(path.join(out,'skins.json.gz'),{info,start,data,counts});
    console.log('converted',data.changes.length,'of',data.initial,'extra bytes up to',data.peakExtra,'compared',data.instances,'mismatches',data.failures);
    assert(data.changes.length>0&&data.instances>10000&&!data.failures&&!info.errors.length&&!info.crashes.length);
    assert.equal(new Set(data.changes.map(q=>q.id)).size,data.changes.length);
  }catch(e){await diagnostics(p,path.join(out,'failure'));throw e}
  finally{await s.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
