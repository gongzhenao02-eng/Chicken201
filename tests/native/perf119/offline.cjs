'use strict';
// New browser profile on the isolated test origin only. "trace" creates a
// dedicated lab copy; its worker logs timing and byte counts, never bodies.
// "release" times the untouched package and checks its own offline manifest.
const {allocate,boot,observeGame,snapshot,diagnostics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

function workerProbe(){
  const rows=[],now=()=>performance.timeOrigin+performance.now();
  const events=[['executed',now()]];
  function time(obj,key,label,describe){
    const original=obj[key];
    obj[key]=async function(...args){
      const start=now();
      const result=await original.apply(this,args);
      const end=now();
      rows.push([label,start,end-start,...describe(this,args,result)]);
      return result;
    };
  }
  const locationOf=v=>typeof v==='string'?v:v?.url||'';
  time(self,'fetch','fetch',(s,a,r)=>[locationOf(a[0]),Number(r.headers.get('content-length')),r.status]);
  time(Cache.prototype,'match','match',(s,a,r)=>[locationOf(a[0]),!!r]);
  time(Cache.prototype,'put','put',(s,a)=>[locationOf(a[0])]);
  time(Cache.prototype,'delete','delete',(s,a)=>[locationOf(a[0])]);
  time(Response.prototype,'arrayBuffer','read',(r,a,b)=>[r.url,b.byteLength]);
  time(SubtleCrypto.prototype,'digest','digest',(s,a)=>['',a[1]?.byteLength]);
  for(const type of ['install','activate'])self.addEventListener(type,()=>events.push([type,now()]));
  self.addEventListener('message',e=>{
    if(e.data==='offlineProbe')e.ports[0].postMessage({rows,events});
  });
}
function cloneForTrace(site,folder){
  // Leave the copy alongside the measurements. Never follow symlinks or
  // overwrite an existing destination. Only the copy of sw.js is instrumented.
  const target=path.join(folder,'probe');
  assert(!fs.existsSync(target)&&!path.resolve(folder).startsWith(path.resolve(site)+path.sep));
  fs.cpSync(site,target,{recursive:true,force:false,errorOnExist:true});
  const f=path.join(target,'native','sw.js'),source=fs.readFileSync(f,'utf8');
  fs.writeFileSync(f,'('+workerProbe.toString()+')();\n'+source);
  return target;
}
function install(){
  if(window!==top||location.protocol!=='http:')return;
  const log=window.offlineRecord={timeOrigin:performance.timeOrigin,events:[]};
  const note=key=>log.events.push([key,performance.now()]);
  const worker=navigator.serviceWorker,register=worker.register;
  worker.register=async function(...args){
    note('register');
    const reg=await register.apply(this,args);note('registered');
    function track(w){
      if(!w)return;
      note(w.state);
      w.addEventListener('statechange',()=>note(w.state));
    }
    if(reg.installing)track(reg.installing);
    else reg.addEventListener('updatefound',()=>track(reg.installing));
    return reg;
  };
  worker.addEventListener('controllerchange',()=>note('controller'));
  const post=ServiceWorker.prototype.postMessage;
  ServiceWorker.prototype.postMessage=function(message,...rest){
    if(message==='check'){
      note('check');
      const array=Array.isArray(rest[0])?rest[0]:rest[0]?.transfer;
      if(array?.length){
        // Do not touch the transfer port. The test sends a separate check.
        log.hasCheck=true;
      }
    }
    return post.call(this,message,...rest);
  };
}
async function results(instrumented){
  const sw=navigator.serviceWorker.controller;
  async function ask(name){
    const channel=new MessageChannel();
    return await new Promise((resolve,reject)=>{
      const id=setTimeout(()=>reject(Error(name+' timeout')),10000);
      channel.port1.onmessage=e=>{clearTimeout(id);channel.port1.close();resolve(e.data)};
      sw.postMessage(name,[channel.port2]);
    });
  }
  const probed=instrumented?await ask('offlineProbe'):null;
  const original=offlineRecord.hasCheck;
  const valid=await ask('check'),storage=await navigator.storage.estimate(),names=await caches.keys();
  const verified=names.filter(k=>k.startsWith('dku-native:'));
  const ids=verified.length===1?await (await caches.open(verified[0])).keys():[];
  return {...offlineRecord,original,valid,storage,names,probed,
    members:ids.map(r=>new URL(r.url).pathname)};
}
async function main(){
  const [site,out,mode='release',duration='14']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const folder=mode==='trace'?cloneForTrace(site,out):site;
  const session=await allocate(folder),{p,info}=session,d=drive(p);
  try{
    await p.addInitScript(install);
    const start=await boot(session);
    await observeGame(p);
    await d.sample('walk','walk',()=>d.move(3800));
    await d.sample('run-jump','run',()=>d.move(4000,'KeyW',true,3));
    for(let i=0;i<Number(duration);i++)await d.sample('spin-'+i,'south',()=>d.turn(3200,2));
    await d.mark('tail/offline');
    await p.waitForFunction(()=>offlineRecord.hasCheck&&!!navigator.serviceWorker.controller,null,{timeout:150000,polling:500});
    await delay(180);
    const data=await p.evaluate(results,mode==='trace');
    await d.mark('end');
    const events=data.events.map(([e,t])=>[e,Math.round(t)]);
    console.log('worker',events,'storage',data.storage.usage,'membership',data.members.length);
    const sw=fs.readFileSync(path.join(site,'native','sw.js'),'utf8');
    const revision=sw.match(/revision="(\w+)"/)[1];
    const manifest=JSON.parse(sw.split('\n')[0].trim().split(' files=')[1].slice(0,-1));
    const files=Object.keys(manifest).map(k=>new URL(k,session.url).pathname);
    const result=await snapshot(p);
    write(path.join(out,'raw.json.gz'),{info,start,mode,revision,cache:data,...result});
    assert(data.original&&data.valid&&data.names.some(k=>k.endsWith(revision)));
    assert(!data.names.some(k=>k.startsWith('dku-entry:')));
    assert.deepEqual(data.members.sort(),files.sort());
    assert(!info.errors.length&&!info.crashes.length&&!result.raw.overwritten);
    assert(!result.log.visibility.some(([t,v,f])=>t>=start.ready&&(!f||v!=='visible')));
  }catch(e){await diagnostics(p,path.join(out,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
