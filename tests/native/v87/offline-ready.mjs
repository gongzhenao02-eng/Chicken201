// Run after the Web build. Simulate the browser's registration slots, including
// a late reply from the old revision and a failed first install with no active SW.
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {setImmediate as flush} from 'node:timers/promises';
import {mock} from 'node:test';

const source=new URL('../../../dku-online/native/public-assets.mjs',import.meta.url);
const scope=new URL('./',source).href;
const service={};
globalThis.window={};
globalThis.document={documentElement:{hasAttribute:()=>false}};
globalThis.location=new URL('https://campus.invalid/native/');
Object.defineProperty(globalThis,'navigator',{value:{serviceWorker:service,onLine:true}});
const {prepareOffline}=await import(source);
let checks=[];
function worker(state,reply=port=>port.postMessage(true)){
  const w=Object.assign(new EventTarget(),{state,scriptURL:scope+'sw.js'});
  w.postMessage=(msg,[port])=>{
    assert.equal(msg,'check');
    checks.push(w);
    reply(port);
    port.close();
  };
  return w;
}
function setup(active,installing=null,waiting=null){
  checks=[];
  const reg=Object.assign(new EventTarget(),{scope,active,installing,waiting,update:async()=>reg});
  Object.assign(service,{controller:active,register:async()=>reg,getRegistration:async()=>reg,
    ready:active?Promise.resolve(reg):new Promise(()=>{})});
  return reg;
}
function announce(reg,next){
  reg.installing=next;
  reg.dispatchEvent(new Event('updatefound'));
}
function fail(reg,next){
  next.state='redundant';
  next.dispatchEvent(new Event('statechange'));
  reg.installing=null;
}
function detached(reg,next){
  assert.equal(getEventListeners(reg,'updatefound').length,0);
  assert.equal(getEventListeners(next,'statechange').length,0);
}

const old=worker('activated');
// A same-scope registration can outlive its failed replacement. Neither
// update() nor a change of script through register() should fall back to A.
for(const method of ['update','register']){
  const prior=worker('activated'),reg=setup(prior),next=worker('installing');
  const replace=async()=>{announce(reg,next);fail(reg,next);return reg;};
  if(method==='update')reg.update=replace;
  else{prior.scriptURL=scope+'previous.js';service.register=replace;}
  const result={reportedReady:await prepareOffline(),checksOnOld:checks.filter(w=>w===prior).length,oldStillActive:reg.active===prior};
  console.log('Failed candidate before '+method+' returned',JSON.stringify(result));
  assert.deepEqual(result,{reportedReady:false,checksOnOld:0,oldStillActive:true});
  detached(reg,next);
}
{
  // The old check can already be in flight when another tab starts an update.
  const next=worker('installing');
  const reg=setup(worker('activated',port=>{
    if(navigator.onLine){announce(reg,next);fail(reg,next);}
    port.postMessage(true);
  }));
  assert.equal(await prepareOffline(),false,'candidate failed during the old check');
  assert.equal(checks.length,1);
  assert.equal(checks[0],reg.active);
  detached(reg,next);
  navigator.onLine=false;
  assert.equal(await prepareOffline(),true,'a failed probe does not block later offline use');
  assert.equal(checks[1],reg.active);
  navigator.onLine=true;
}
for(const success of [false,true]){
  // Loopback waits for activation. The worker can fail or take over after
  // update() has already returned, while production keeps the old tab alive.
  location.hostname='localhost';
  const reg=setup(old),next=worker('installing');
  reg.update=async()=>{announce(reg,next);return reg;};
  const pending=prepareOffline();
  await flush();
  assert.equal(getEventListeners(next,'statechange').length,1);
  if(success){
    reg.installing=null;reg.active=next;
    next.state='activated';next.dispatchEvent(new Event('statechange'));
  }else fail(reg,next);
  assert.equal(await pending,success);
  assert.equal(checks.length,success?1:0);
  if(success)assert.equal(checks[0],next);
  detached(reg,next);
  location.hostname='campus.invalid';
}
{
  const reg=setup(old),next=worker('installing');
  reg.update=async()=>{
    announce(reg,next);
    reg.installing=null;reg.active=next;next.state='activated';
    return reg;
  };
  assert.equal(await prepareOffline(),true,'new activation before update returns');
  assert.equal(checks[0],next);
  detached(reg,next);
}
for(const state of ['installing','installed']){
  const next=worker(state);
  const reg=setup(old,state==='installing'?next:null,state==='installed'?next:null);
  assert.equal(await prepareOffline(),false,'old active, newer worker '+state);
  assert.equal(checks.length,0);
  detached(reg,next);
}
for(const slot of ['installing','waiting','active']){
  // The registration changes after the request, before the old 'true' arrives.
  const reg=setup(worker('activated',port=>{
    reg[slot]=worker(({installing:'installing',waiting:'installed',active:'activated'})[slot]);
    port.postMessage(true);
  }));
  assert.equal(await prepareOffline(),false,'late reply, changed '+slot);
  assert.equal(checks.length,1,'the check must actually be in flight');
}
setup(worker('activated',port=>port.postMessage(false)));
assert.equal(await prepareOffline(),false,'incomplete active cache');
const latest=worker('activated');
const stable=setup(latest);
assert.equal(await prepareOffline(),true);
assert.equal(checks.length,1);
assert.equal(checks[0],latest);
detached(stable,latest);
const reload=setup(old);
service.controller=null;
reload.update=async()=>{reload.installing=worker('installing');return reload;};
assert.equal(await prepareOffline(),false,'hard reload with a registered but uncontrolled page');
assert.equal(checks.length,0);
const unreachable=setup(old);
unreachable.update=async()=>{throw Error('unavailable');};
assert.equal(await prepareOffline(),false,'failed online refresh must not confirm the old worker');
assert.equal(checks.length,0);
location.hostname='127.0.0.1';
assert.equal(await prepareOffline(),true,'stopped local launcher with no replacement');
location.hostname='campus.invalid';
navigator.onLine=false;
assert.equal(await prepareOffline(),true,'a verified cache remains usable on an offline revisit');
navigator.onLine=true;

mock.timers.enable({apis:['setTimeout']});
try{
  for(const situation of ['failed','install','register','lookup','update','reply']){
    const initial=worker('installing');
    const hang=()=>new Promise(()=>{});
    const reg=setup(situation==='reply'?worker('activated',()=>{}):['lookup','update'].includes(situation)?old:null,
      situation==='failed'||situation==='install'?initial:null);
    if(situation==='register')service.register=hang;
    if(situation==='lookup')service.getRegistration=hang;
    if(situation==='update')reg.update=hang;
    const pending=prepareOffline();
    await flush();
    if(situation==='reply')assert.equal(checks.length,1);
    if(situation==='failed'){
      reg.installing=null;
      initial.state='redundant';
      initial.dispatchEvent(new Event('statechange'));
    }else mock.timers.tick(600000);
    assert.equal(await Promise.race([pending,flush().then(()=>'pending')]),false,situation);
    detached(reg,initial);
    if(reg.active)detached(reg,reg.active);
  }
}finally{mock.timers.reset();}
// An uncontrolled reload can still be staging art. Another tab may start
// and lose a replacement during either the staging write or its cleanup.
for(const phase of ['write','cleanup']){
  const reg=setup(old),next=worker('installing');
  service.controller=null;
  const gate=Promise.withResolvers(),cleaning=Promise.withResolvers();
  globalThis.caches=window.caches={
    open:async()=>({put:()=>phase==='write'?gate.promise:Promise.resolve()}),
    delete(){cleaning.resolve();return phase==='cleanup'?gate.promise:Promise.resolve(true);},
  };
  globalThis.fetch=async()=>({ok:true,url:scope+'starry93.webp',clone:()=>({})});
  const client=await import(source.href+'?stage='+phase);
  await client.art('starry93.webp');
  const pending=client.prepareOffline();
  if(phase==='cleanup')await cleaning.promise;
  else await flush();
  assert.equal(getEventListeners(reg,'updatefound').length,1);
  announce(reg,next);fail(reg,next);
  gate.resolve(true);
  assert.equal(await pending,false,'replacement failed during staging '+phase);
  assert.equal(checks.length,phase==='cleanup'?1:0);
  if(phase==='cleanup')assert.equal(checks[0],old);
  detached(reg,next);
}
console.log('PASS offline readiness, competing revisions, failed installation, deadlines and late replies');
