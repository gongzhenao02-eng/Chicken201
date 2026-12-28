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
  const reg={scope,active,installing,waiting,update:async()=>reg};
  Object.assign(service,{controller:active,register:async()=>reg,getRegistration:async()=>reg,
    ready:active?Promise.resolve(reg):new Promise(()=>{})});
  return reg;
}

const old=worker('activated');
for(const state of ['installing','installed']){
  const next=worker(state);
  setup(old,state==='installing'?next:null,state==='installed'?next:null);
  assert.equal(await prepareOffline(),false,'old active, newer worker '+state);
  assert.equal(checks.length,0);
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
setup(latest);
assert.equal(await prepareOffline(),true);
assert.equal(checks.length,1);
assert.equal(checks[0],latest);
const reload=setup(old);
service.controller=null;
reload.update=async()=>{reload.installing=worker('installing');return reload;};
assert.equal(await prepareOffline(),false,'hard reload with a registered but uncontrolled page');
assert.equal(checks.length,0);
const unreachable=setup(old);
unreachable.update=async()=>{throw Error('unavailable');};
assert.equal(await prepareOffline(),false,'failed online refresh must not confirm the old worker');
assert.equal(checks.length,0);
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
    assert.equal(getEventListeners(initial,'statechange').length,0);
  }
}finally{mock.timers.reset();}
console.log('PASS offline readiness, competing revisions, failed installation, deadlines and late replies');
