// CHROME=/path/to/chromium node tests/native/v87/maskcanvas106.cjs 0bc8075
// All scripts and geometry come from the local repository. Compare both
// Canvas2D output and the CPU cost of issuing commands, not full-scene FPS.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const {stripTypeScriptTypes}=require('node:module');
const {gunzipSync}=require('node:zlib');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const ref=process.argv[2]||'0bc8075';
assert.match(ref,/^[0-9a-f]{7,40}$/);
const before=execFileSync('git',['show',ref+':dku-online/src/native87/main.ts'],{encoding:'utf8'});
const start=before.indexOf('const walkBases94='),stop=before.indexOf('async function start()',start);
assert(start>=0&&stop>start);
const old=stripTypeScriptTypes(before.slice(start,stop))+'\nexport {paintWalkMask};';
const next=readFileSync('dku-online/src/native87/walkmask106.mjs');
const read=name=>readFileSync('dku-online/native/pack/'+name);
(async()=>{
 const {Motion}=await import('../../../dku-online/native/motion.mjs');
 const {terrain}=await import('../../../dku-online/native/site.mjs');
 const data=JSON.parse(read('campus.json'));
 const {w,h}=data.scenes.campus;
 const t=new Motion(data,Object.fromEntries(Object.keys(data.scenes).map(k=>[k,read(k+'.stand')])));
 const mesh=gunzipSync(read('landmarks.bin'));
 const sites=JSON.parse(mesh.toString('utf8',20,20+mesh.readUInt32LE(12))).scenes[0].extras;
 const final=terrain(t,sites).bits;
 assert.equal(final.length,Math.ceil(w*h/8));
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  const p=await b.newPage();
  await p.route('**/*',r=>{
   const name=new URL(r.request().url()).pathname;
   if(name==='/')return r.fulfill({contentType:'text/html',body:'<title>Mask regression</title>'});
   if(name==='/grid')return r.fulfill({contentType:'application/octet-stream',body:Buffer.from(final)});
   if(name==='/old.mjs'||name==='/next.mjs')return r.fulfill({contentType:'application/javascript',body:name==='/old.mjs'?old:next});
   return r.abort();
  });
  await p.goto('http://localhost/');
  const report=await p.evaluate(async({w,h})=>{
   const grid=new Uint8Array(await (await fetch('/grid')).arrayBuffer());
   const idle=new Map(),slices=[],prepared=[];
   let sequence=0;
   window.requestIdleCallback=fn=>{idle.set(++sequence,fn);return sequence;};
   window.cancelIdleCallback=id=>idle.delete(id);
   const check=(value,why)=>{if(!value)throw Error(why);};
   function advance(budget){
    check(idle.size,'expected idle task');
    const [id,work]=idle.entries().next().value;
    idle.delete(id);
    const begin=performance.now();
    work({timeRemaining:()=>budget,didTimeout:false});
    slices.push(performance.now()-begin);
   }
   function drain(){
    let i=0;while(idle.size){check(++i<3000,'runaway idle queue');advance(10);}
   }
   const {paintWalkMask:base}=await import('/old.mjs');
   const {paintWalkMask:paint,warmWalkMask:warm}=await import('/next.mjs');
   let comparisons=0,pixels=0;
   function match(bits,x=w,y=h){
    const a=base(bits,x,y),b=paint(bits,x,y);
    const rgba=c=>new Uint32Array(c.getContext('2d').getImageData(0,0,x,y).data.buffer);
    check(b.width===x&&b.height===y,'map dimensions');
    const u=rgba(a),v=rgba(b);
    for(let n=0;n<u.length;n++)if(u[n]!==v[n])throw Error('pixel '+n+' differs at '+x+'×'+y);
    comparisons++;pixels+=u.length;
    return b;
   }
   // Construction, first, middle and final bytes and single-bit changes.
   const bits=grid.slice();match(bits);match(bits);
   for(const i of [0,1,Math.floor(bits.length/2),bits.length-1]){
    bits[i]^=1;match(bits);bits[i]^=255;match(bits);
   }
   // Odd widths straddle both scanline boundaries and the last packed byte.
   for(const [x,y] of [[1,1],[3,7],[13,17],[37,5],[513,249],[2191,77]]){
    const size=Math.ceil(x*y/8),offset=new Uint8Array(size+3).subarray(1,1+size);
    offset.set(grid.subarray(0,size));match(offset,x,y);
    for(const k of new Set([0,x>>3,Math.floor(size/2),size-1])){
     offset[k]^=255;match(offset,x,y);
    }
   }
   const same=grid.subarray(0,33).slice();
   match(same,12,22);match(same,11,24);
   const mid=grid.slice();warm(mid,w,h);advance(0);if(idle.size)advance(10);
   mid[0]^=59;mid[mid.length-1]^=17;
   match(mid);drain();match(mid);
   const replaced=grid.slice(),updated=grid.slice();updated[82]^=255;
   warm(replaced,w,h);advance(10);
   warm(updated,w,h);updated[0]^=137;updated[updated.length-3]^=7;
   drain();match(updated);match(replaced);
   const changes=grid.slice();warm(changes,w,h);advance(10);
   changes[0]^=17;changes[changes.length-1]^=63;drain();match(changes);
   const untouched=grid.slice();let count=slices.length;
   warm(untouched,w,h);advance(0);drain();count=slices.length-count;
   match(untouched);warm(untouched,w,h);drain();match(untouched);
   const original=window.requestIdleCallback;
   window.requestIdleCallback=undefined;
   const fallback=grid.slice();warm(fallback,w,h);match(fallback);
   window.requestIdleCallback=original;
   const cold=[[],[]],hot=[[],[]],patch=[[],[]];
   for(let round=0;round<13;round++)for(const i of round%2?[0,1]:[1,0]){
    const draw=[base,paint][i],input=grid.slice();
    const t=performance.now(),canvas=draw(input,w,h),first=performance.now();
    for(let n=0;n<24;n++)draw(input,w,h);
    const cached=performance.now();
    input[(round*109147)%input.length]^=255;
    const result=draw(input,w,h),finished=performance.now();
    if(round>=2){cold[i].push(first-t);hot[i].push((cached-first)/24);patch[i].push(finished-cached);}
    // Release backing stores between samples, outside all measured regions.
    canvas.width=result.width=1;
   }
   // Cost of the first synchronous paint when warmed through idle tasks.
   const initialized=[];
   for(let round=0;round<11;round++){
    const input=grid.slice(),offset=slices.length;
    warm(input,w,h);advance(0);drain();initialized.push(slices[offset+1]);
    const begin=performance.now(),result=paint(input,w,h);prepared.push(performance.now()-begin);
    result.width=1;
   }
   const percentile=(values,f)=>+values.slice().sort((a,b)=>a-b)[Math.floor(values.length*f)].toFixed(4);
   const median=pair=>pair.map(ns=>percentile(ns,.5));
   return {comparisons,pixels,count,prepared:percentile(prepared,.5),p50:percentile(slices,.5),p95:percentile(slices,.95),initial:percentile(initialized,.5),callbacks:slices.length,maxSlice:+Math.max(...slices).toFixed(3),cold:median(cold),hot:median(hot),patch:median(patch)};
  },{w,h});
  console.log('PASS Chromium Canvas2D vs '+ref+':',w+'×'+h,'final walk grid,',report.comparisons,'bit-identical RGBA comparisons,',report.pixels,'pixels. Includes odd widths, offset buffers, tail bits, resize, mid-idle open, grid replacement and mutation.');
  console.log('Fake requestIdleCallback, zero then 10 ms available:',report.count,'callbacks for one untouched grid;',report.callbacks,'total callbacks. Elapsed p50 / p95 / max',report.p50,report.p95,report.maxSlice,'ms. Median first allocating slice',report.initial,'ms.');
  console.log('V106 median first synchronous paint after idle preparation over 11 rounds:',report.prepared,'ms.');
  console.log('CPU medians in ms [baseline, V106], 11 rounds after 2 warmups, no readback in timed sections: cold',report.cold,'unchanged',report.hot,'single-byte patch',report.patch);
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack?.slice(0,572));process.exitCode=1;});
