// Reuse the exact launcher and service worker code without opening a port.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=name=>fs.readFileSync(path.resolve(__dirname,'../../../tools/native',name),'utf8');
const worker=source('worker87.js'),launcher=source('Start-DKU.cjs');
const parse=src=>src.slice(src.indexOf('function audioSpan'),src.indexOf('\n}',src.indexOf('function audioSpan'))+2);
assert.equal(parse(worker),parse(launcher));
const fragment=worker.slice(worker.indexOf('function audioSpan'),worker.indexOf("self.addEventListener('fetch'"));
const inputs=Uint8Array.from({length:64},(_,i)=>i*3);
const response=()=>new Response(inputs,{headers:{'content-type':'audio/mpeg','Content-Encoding':'identity','Content-Length':'64','ETag':'test'}});
let network=()=>{throw Error('forced offline')},cached=response;
const ctx={Headers,Response,Request,Blob,caches:{match:async()=>cached()},fetch:(...x)=>network(...x),localPreview:false,name:'test'};
vm.runInNewContext(fragment,ctx);
const url='http://127.0.0.1/native/score118/day.mp3';
const req=(range,headers={})=>new Request(url,{headers:{...headers,range}});
const cases=[
 ['bytes=0-0',206,0,0],['bytes=2-',206,2,63],['bytes=1-3',206,1,3],['bytes=-5',206,59,63],
 ['Bytes=-66',206,0,63],['bytes=55-800',206,55,63],['bytes=63-',206,63,63],
 ['bytes=0001-0001',206,1,1],['bytes=7-6',416],['bytes=64-',416],['bytes=-0',416],
 ['bytes=99999999999999999999999-',416],['bytes=1-2,4-5',200],['bytes=-',200],['bytes=a-b',200],['items=2-',200]
];
(async()=>{
 for(const localPreview of [true,false]){
  ctx.localPreview=localPreview;
  for(const [field,status,first=0,last=63] of cases){
   const received=await ctx.serveAudio(req(field),url);
   assert.equal(received.status,status,field);
   const data=status===416?[]:inputs.slice(first,last+1);
   assert.deepEqual([...new Uint8Array(await received.arrayBuffer())],[...data]);
   assert.equal(received.headers.get('accept-ranges'),'bytes');
   assert.equal(received.headers.get('content-encoding'),null);
   assert.equal(received.headers.get('content-type'),'audio/mpeg');
   assert.equal(received.headers.get('content-length'),String(data.length));
   assert.equal(received.headers.get('content-range'),status===416?'bytes */64':status===206?'bytes '+first+'-'+last+'/64':null);
  }
 }
 assert(ctx.audioSpan('bytes=0-',0).bad);
 assert(ctx.audioSpan('bytes=-1',0).bad);
 ctx.localPreview=true;
 const own=new Response(inputs.slice(4,7),{status:206});
 network=()=>own;
 assert.equal(await ctx.serveAudio(req('bytes=4-6'),url),own);
 network=response;
 assert.equal((await ctx.serveAudio(req('bytes=4-6'),url)).status,206);
 assert.equal((await ctx.serveAudio(req('bytes=4-6',{'If-Range':'some-other-etag'}),url)).status,200);
 const notFound=new Response(null,{status:404});network=()=>notFound;
 assert.equal(await ctx.serveAudio(req('bytes=4-6'),url),notFound);
 ctx.localPreview=false;cached=()=>null;
 assert.equal(await ctx.serveAudio(req('bytes=4-6'),url),notFound);
 console.log('PASS launcher/SW audio byte-range parity, 32 cached range cases, 200/206/404, offline, validators and network fallback.');
})().catch(e=>{console.error(e);process.exitCode=1;});
