// Run each build sequentially, in a clean offline browser. Compare submitted
// frames, not the menu's animation callbacks. This is not a hardware FPS test.
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const [root,output,quality='dynamic',count='20']=process.argv.slice(2);
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']});
 try{
 const errors=[];
 const p=await browser.newPage({viewport:{width:960,height:600},offline:true,locale:'en-US'});
 p.on('requestfailed',req=>console.log('failed',req.url().slice(0,200),req.failure()));
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,175))});
 p.setDefaultTimeout(120000);
 await p.addInitScript(q=>{
   localStorage.setItem('dku.pond21.prefs',JSON.stringify({quality:q,mute:true,mode:'neutral',season:'spring',weather:'clear'}));
   window.observed=[];
   new PerformanceObserver(list=>{for(const e of list.getEntries())observed.push([e.startTime,e.duration])}).observe({type:'longtask',buffered:true});
 },quality);
 const t=Date.now();
 await p.goto(pathToFileURL(path.resolve(root,'native/index.html')).href+'?lang=en&profile=1');
 const go=p.locator('dialog[open] [data-semantic=start]').first();
 await go.waitFor();const menuMs=Date.now()-t;console.log('menu',menuMs);
 await go.click();
 await p.waitForFunction(()=>window.DKUProfile94?.snapshot().rows.some(row=>(row[8]&65)===65),null,{polling:350});
 const entryMs=Date.now()-t;console.log('entry',entryMs);
 const phase=async(id,n)=>{
   await p.evaluate(async([id,n])=>{DKUProfile94.segment(id);await new Promise(done=>{const frame=()=>--n>0?requestAnimationFrame(frame):done();requestAnimationFrame(frame)})},[id,n]);
   console.log(id,Date.now()-t);
 };
 await phase('south',+count);
 await p.keyboard.down('w');await phase('walk',+count);await p.keyboard.up('w');
 await phase('warm',+count);
 const trace=await p.evaluate(()=>({...DKUProfile94.snapshot(),longTasks:observed}));
 if(errors.length)console.log(errors.slice(-5));
 if(output)fs.writeFileSync(output,JSON.stringify({menuMs,entryMs,errors,...trace}));
 const {rows,segments,fields}=trace,at=k=>fields.indexOf(k);
 console.log(trace.drawingBuffer,errors.length,'errors');
 for(const id of ['south','walk','warm']){
   const frames=rows.filter(row=>segments[row[at('segment')]]===id&&row[at('flags')]&1);
   const stats={};
   for(const k of ['submitIntervalMs','frameCpuMs','calls','triangles','bufferDataBytes','bufferSubDataBytes','stateMs','visibilityMs','castMs','mainMs','hudMs','npcMs']){
    const a=frames.map(row=>row[at(k)]).sort((a,b)=>a-b);
    stats[k]=[.5,.95].map(v=>+Number(a[Math.ceil(a.length*v)-1]).toFixed(2));
   }
   console.log(id,frames.length,JSON.stringify(stats));
 }
 if(errors.length||!rows.some(row=>segments[row[at('segment')]]==='walk'&&(row[8]&65)===65&&row[at('steps')]>0))throw Error('No clean moving frame');
 }finally{await browser.close()}
})().catch(err=>{console.error(err.stack);process.exit(1)});
