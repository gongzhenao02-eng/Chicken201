// Run with desk114.py JAR wire115.cjs. Use BASELINE=1 with the unmodified V114 JAR.
const http=require('node:http'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2], before=!!process.env.BASELINE;
function request(route,headers={},method='GET'){
 return new Promise((resolve,reject)=>{
  http.request(base+route,{headers,method},res=>{
   let chunks=[];
   res.on('data',c=>chunks.push(c));res.on('error',reject);
   res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}));
  }).on('error',reject).end();
 });
}
(async()=>{
 const key='/hub/hub.js', gzip={'Accept-Encoding':'br, gzip, deflate'};
 let total=0,wire=0;
 for(const name of ['campus.json','people05.bin','loop83.bin','atelier29.bin','student-wardrobe.bin','panes46.bin']){
  const url='/native/pack/'+name, raw=await request(url), response=await request(url,gzip);
  assert.equal(raw.status,200);assert.equal(response.status,200);
  assert.deepEqual(raw.body,response.headers['content-encoding']==='gzip'?zlib.gunzipSync(response.body):response.body);
  total+=raw.body.length;wire+=response.body.length;
  console.log(name,raw.body.length,response.body.length);
  if(!before){
   assert.equal(response.headers['content-encoding'],'gzip');
   assert.match(response.headers.vary,/Accept-Encoding/i);
   assert.match(response.headers['cache-control'],/no-cache/);
   assert.notEqual(raw.headers.etag,response.headers.etag);
   const valid=await request(url,{...gzip,'If-None-Match':response.headers.etag});
   assert.equal(valid.status,304);assert.equal(valid.body.length,0);
   assert.equal(valid.headers.etag,response.headers.etag);assert.match(valid.headers.vary,/Accept-Encoding/i);
  }
 }
 console.log('six static objects, raw and actual bytes with gzip accepted',total,wire);
 if(!before){
  const js=await request(key,gzip), etag=js.headers.etag;
  assert.match(js.headers['content-type'],/javascript/);
  const miss=await request(key,{...gzip,'If-None-Match':'"previous"'});
  assert.equal(miss.status,200);assert.deepEqual(js.body,miss.body);
  const denied=await request(key,{'Accept-Encoding':'gzip;q=0, *;q=1'});
  assert.equal(denied.headers['content-encoding'],undefined);
  assert.equal((await request(key,{'If-None-Match':denied.headers.etag})).status,304);
  assert.equal((await request(key,{...gzip,'If-None-Match':denied.headers.etag})).status,200);
  const head=await request(key,gzip,'HEAD');
  assert.equal(head.headers.etag,etag);assert.equal(+head.headers['content-length'],js.body.length);
  const partial=await request(key,{...gzip,Range:'bytes=4-87'});
  assert.equal(partial.status,206);assert.deepEqual(partial.body,denied.body.subarray(4,88));
  for(const path of ['/api/me','/api/student/brief','/api/rooms']){
   let user=await request(path,gzip);assert.equal(user.status,200,path);assert.match(user.headers['cache-control'],/no-store/);
   assert.equal(user.headers.etag,undefined);assert.equal(user.headers['content-encoding'],undefined);
  }
  assert.equal((await request('/native/pack/iris86-00.gz.bin',gzip,'HEAD')).headers['content-encoding'],undefined);
  console.log('PASS 200/304 validators, byte equality, HEAD, 206, gzip opt-out, no double compression or user data caching.');
 }
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  for(const lang of ['zh','en']){
   const p=await browser.newPage({viewport:{width:390,height:844}});let errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),new URL(r.url()).pathname]);});
   let sampler=async()=>{
    await p.waitForSelector('#td-links a');await p.waitForSelector('.td-slot');
    await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(600);
    return await p.evaluate(()=>{
     let objects=performance.getEntriesByType('resource').filter(r=>r.name.startsWith(location.origin+'/')&&!r.name.includes('/api/'));
     let js=objects.filter(r=>/\.(js|css)(\?|$)/.test(r.name));
     let sum=(o,key)=>o.reduce((n,r)=>n+r[key],0);
     return {staticCount:objects.length,staticEncoded:sum(objects,'encodedBodySize'),jsCss:js.length,jsCssDecoded:sum(js,'decodedBodySize'),jsCssEncoded:sum(js,'encodedBodySize'),jsCssTransferred:sum(js,'transferSize'),overflows:document.documentElement.scrollWidth>innerWidth};
    });
   };
   await p.goto(base+'/hub/?lang='+lang+'#home');let cold=await sampler();
   await p.reload();let warm=await sampler();
   console.log(lang,{cold,warm});assert.deepEqual(errors,[]);assert(!cold.overflows);
   if(!before)assert(warm.jsCssTransferred<cold.jsCssTransferred*0.3);
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
