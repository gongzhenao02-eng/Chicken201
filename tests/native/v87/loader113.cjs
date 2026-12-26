// CHROME=/path/to/chromium node tests/native/v87/loader113.cjs /path/to/extracted/portable f2f6853
// Alternating file: pages use the same local scripts, packaged data and browser.
// The checksum pass runs after the timing window. No network or WebGL work.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const ref=process.argv[3]||'f2f6853';
assert.match(ref,/^[0-9a-f]{7,40}$/);
const dir=path.resolve(process.argv[2],'native');
const base=pathToFileURL(dir+path.sep).href;
const script='tools/native/portable87/portable/native/loader.js';
const before=execFileSync('git',['show',ref+':'+script],{encoding:'utf8'}),after=fs.readFileSync(script,'utf8');
const paths=['../assets/dku-campus-geometry.glb','pack/people05.bin','pack/loop83.bin','pack/magnolia.png'];
const median=xs=>{const sorted=[...xs].sort((a,b)=>a-b),n=xs.length;return +((sorted[n>>1]+sorted[(n-1)>>1])/2).toFixed(2);};
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'loader113-'));
 try{
  for(const name of ['page','csp']){
   const csp=name==='csp'?'<meta http-equiv="Content-Security-Policy" content="worker-src \'none\'">':'';
   fs.writeFileSync(path.join(tmp,name+'.html'),'<!doctype html>'+csp+'<base href="'+base+'"><script src="files.js"></script>');
  }
  async function run(mode,code,files){
   const p=await b.newPage(),errors=[];
   p.on('pageerror',err=>errors.push(String(err)));
   try{
    await p.goto(pathToFileURL(path.join(tmp,mode==='csp'?'csp.html':'page.html')).href);
    await p.evaluate(mode=>{
     window.stats={posted:0,transferred:0,closed:0,mainZips:0,scripts:0};
     const timer=setTimeout;
     if(mode==='silent'||mode==='idle')window.setTimeout=(fn,t,...args)=>timer(fn,t===30000?100:t===8000?35:t,...args);
     const append=document.head.append.bind(document.head);
     document.head.append=(el,...rest)=>{if(el.src?.includes('/data/'))stats.scripts++;return append(el,...rest);};
     const unzip=DecompressionStream;
     window.DecompressionStream=class extends unzip{constructor(type){super(type);stats.mainZips++;}};
     const native=Worker;
     if(mode==='none')window.Worker=undefined;
     else if(mode==='throw')window.Worker=class{constructor(){throw Error('Worker refused');}};
     else if(mode==='silent')window.Worker=class{postMessage(){stats.posted++;}terminate(){stats.closed++;}};
     else window.Worker=class extends native{
      constructor(url){super(url);this.addEventListener('message',e=>{if(e.data?.bytes instanceof Uint8Array)stats.transferred+=e.data.bytes.length;});}
      postMessage(...args){stats.posted++;super.postMessage(...args);}
      terminate(){stats.closed++;super.terminate();}
     };
    },mode);
    await p.addScriptTag({content:code});
    const result=await p.evaluate(async({mode,files})=>{
     const frames=[];let id;
     function raf(t){frames.push(t);id=requestAnimationFrame(raf);}
     const sleep=t=>new Promise(resolve=>setTimeout(resolve,t));
     await new Promise(resolve=>requestAnimationFrame(t=>{raf(t);resolve();}));
     const start=performance.now();
     const buffers=await Promise.all(files.map(async f=>(await DKU82.asset(f)).arrayBuffer()));
     const end=performance.now();
     await new Promise(resolve=>requestAnimationFrame(resolve));cancelAnimationFrame(id);
     const gaps=frames.slice(1).map((v,i)=>v-frames[i]);
     if(mode==='idle')await sleep(120);
     const hashes=[];
     for(const buf of buffers){
      const digest=await crypto.subtle.digest('SHA-256',buf);
      hashes.push([...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join(''));
     }
     return {hashes,elapsed:Math.round(end-start),maxGap:Math.round(Math.max(...gaps)),frames:frames.length,
      bytes:buffers.reduce((n,b)=>n+b.byteLength,0),...stats};
    },{mode,files});
    assert.deepEqual(errors,[]);
    return result;
   }finally{await p.close();}
  }
  const data=[[],[]];
  let hashes;
  for(const i of [0,1,1,0,0,1,1,0]){
   const result=await run('normal',i?after:before,paths);
   if(!hashes)hashes=result.hashes;
   assert.deepEqual(result.hashes,hashes);delete result.hashes;
   if(i)assert(result.transferred>=1e8);
   data[i].push(result);console.log(i?'current':'prior',JSON.stringify(result));
  }
  for(const field of ['maxGap','elapsed','frames','mainZips','transferred'])
   console.log(field,'median [prior, current]',data.map(list=>median(list.map(v=>v[field]))));
  for(const mode of ['none','throw','silent','csp','idle']){
   const result=await run(mode,after,[paths[3],paths[3]]);
   assert.deepEqual(result.hashes,[hashes[3],hashes[3]]);
   assert.equal(result.scripts,1);
   if(mode==='idle'){assert.equal(result.closed,1);assert(result.transferred>0);}
   else{assert.equal(result.mainZips,1);assert.equal(result.transferred,0);}
   console.log('PASS',mode,'one script for two simultaneous readers, SHA-256 matches');
  }
 }finally{await b.close();fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1;});
