// Exercise worker lifecycle against an in-memory Cache API, independent of a browser.
import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='dku-online/native/',scope='https://local.invalid/demo/native/';
const registry=new Map(),events={};
const self={registration:{scope},clients:{claim:async()=>{}},location:new URL(scope),addEventListener:(k,f)=>events[k]=f};
const caches={open:async name=>{
  if(!registry.has(name)){
    const map=new Map();
    // Cache reads return fresh bodies, even after a hash check consumes one.
    registry.set(name,{keys:async()=>[...map.keys()].map(url=>({url})),
      put:async(k,v)=>{
        if(outOfSpace)throw new DOMException('Cache full','QuotaExceededError');
        map.set(k,await v.arrayBuffer());
      },
      match:async k=>map.has(k)?new Response(map.get(k)):undefined,
      delete:async k=>map.delete(k)});
  }
  return registry.get(name);
},keys:async()=>[...registry.keys()],delete:async k=>registry.delete(k),
match:async(k,{cacheName})=>registry.get(cacheName)?.match(k)};
let corrupt=false,outOfSpace=false;
const network=[];
const fetch=async url=>{
  network.push(url);
  const name=decodeURIComponent(new URL(url).pathname.slice('/demo/'.length));
  return new Response(corrupt&&name.endsWith('.glb')?'bad':fs.readFileSync('dku-online/'+name));
};
const code=fs.readFileSync(root+'sw.js','utf8');
const run=src=>vm.runInNewContext(src,{self,caches,URL,crypto,fetch});
function dispatch(k,data={}){
  if(k==='fetch')data={...data,request:{headers:new Headers(),...data.request}};
  let p;events[k]({...data,waitUntil:v=>p=v,respondWith:v=>p=v});return p;
}
run(code);
const stageName='dku-entry:'+scope;
const stage=await caches.open(stageName);
const shared=new URL('../assets/dku-campus-geometry.glb',scope).href;
const stale=new URL('pack/horizon36.bin',scope).href;
await stage.put(shared,new Response(fs.readFileSync('dku-online/assets/dku-campus-geometry.glb')));
await stage.put(stale,new Response('stale'));
await dispatch('install');await dispatch('activate');
assert(!registry.has(stageName));
assert(!network.includes(shared));
assert.equal(network.filter(url=>url===stale).length,1);
const [valid]=registry.keys();
assert((await registry.get(valid).keys()).length>50);
assert(await dispatch('fetch',{request:{method:'GET',mode:'navigate',url:scope+'?target=point:lake'}}));
for(const page of ['community.html?safe=1','lab/','?ab=visit&at=3030']){
  const response=await dispatch('fetch',{request:{method:'GET',mode:'navigate',url:scope+page}});
  const name=page.startsWith('?')?'index.html':page==='lab/'?'lab/index.html':'community.html';
  assert(response&&await response.text()===fs.readFileSync(root+name,'utf8'),page);
}
for(const path of ['../rooms.html','../social.html?tab=posts','/api/professors','/api/reviews']){
  assert.equal(dispatch('fetch',{request:{method:'GET',mode:'navigate',url:new URL(path,scope).href}}),undefined);
}
assert.equal(dispatch('fetch',{request:{method:'GET',url:new URL('/campus/notices',scope).href}}),undefined);
// A browser may have room for A but not the second copy during B's install.
outOfSpace=true;
run(code.replace('const revision="','const revision="quota-'));
await assert.rejects(dispatch('install'),{name:'QuotaExceededError'});
assert.deepEqual([...registry.keys()],[valid]);
assert(await registry.get(valid).match(shared));
outOfSpace=false;
// V91 reuses verified assets across revisions. Change the expected model
// digest so this update must fetch a replacement, then supply a bad response.
const previous=JSON.parse(fs.readFileSync('build/native/static.json')).files['../assets/dku-campus-geometry.glb'];
assert(code.includes(previous));
corrupt=true;run(code.replace('const revision="','const revision="next').replace(previous,'0'.repeat(64)));
await assert.rejects(dispatch('install'));
assert(network.includes(shared));
assert.deepEqual([...registry.keys()],[valid]);
console.log('Offline manifest, subpath navigation, API exclusion, quota and corrupt update rollback OK (worker simulation)');
