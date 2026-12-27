// Run with the same packaged host, one foreground browser and a fresh guest per trial.
// The tests never connect to a user's existing profile or to a real NPC service.
'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {fork}=require('node:child_process'),{chromium}=require('playwright');
const {once}=require('node:events');
const assert=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

function init(prefs){
  if(window!==window.top||location.protocol!=='http:')return;
  localStorage.setItem('wj.lang','zh');
  localStorage.setItem('dku.pond21.prefs',JSON.stringify(prefs));
  performance.setResourceTimingBufferSize(3500);
  const log=window.bench104={events:[],long:[],ui:[],markers:[],memory:[],checks:[],visibility:[]};
  // Read adapter identity on a newly created empty context. Asking WebGL
  // for it at the first playable frame can wait for all uploads and insert
  // a >200 ms stall of the test's own making. Keep the query cost in boot.
  const canvas=HTMLCanvasElement.prototype,getContext=canvas.getContext;
  canvas.getContext=function detectRenderer(type){
    const gl=getContext.apply(this,arguments);
    if(type==='webgl2'&&gl&&this.id==='world'&&!log.adapter){
      const t=performance.now(),dbg=gl.getExtension('WEBGL_debug_renderer_info');
      const renderer=gl.getParameter(dbg?dbg.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
      log.adapter={t,renderer,ms:performance.now()-t};
      if(canvas.getContext===detectRenderer)canvas.getContext=getContext;
    }
    return gl;
  };
  const stamp=(kind,...args)=>log.events.push([kind,performance.now(),...args]);
  const visibility=()=>log.visibility.push([performance.now(),document.visibilityState,document.hasFocus()]);
  for(const k of ['blur','focus'])window.addEventListener(k,visibility);
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('webglcontextlost',()=>stamp('lost'),true);
  window.addEventListener('webglcontextrestored',()=>stamp('restored'),true);
  window.addEventListener('DOMContentLoaded',()=>{stamp('dom');visibility()});
  if(PerformanceObserver.supportedEntryTypes.includes('longtask'))
    new PerformanceObserver(list=>{for(const e of list.getEntries())log.long.push([e.startTime,e.duration]);}).observe({type:'longtask'});
  for(const type of ['keydown','click'])window.addEventListener(type,e=>{
    const b=e.target.closest?.('button');
    const key=e.code||b?.dataset.dest||b?.dataset.semantic||b?.dataset.loop||b?.dataset.dorm||b?.dataset.resolution||b?.id||type;
    const row={key,start:performance.now(),event:e.timeStamp};
    log.ui.push(row);
    // End of the handler task and a double-rAF proxy, not scanout or photon latency.
    setTimeout(()=>row.task=performance.now()-row.start,0);
    requestAnimationFrame(()=>{row.raf=performance.now()-row.start;requestAnimationFrame(()=>row.two=performance.now()-row.start);});
  },true);
  window.mark104=(name,segment='warm')=>{
    const t=performance.now();
    const ok=window.DKUProfile94?.segment(segment);
    if(window.DKUProfile94&&!ok)throw Error('Invalid segment '+segment);
    log.markers.push({name,t,segment,selected:!!ok});
  };
  window.observe104=label=>{
    const m=performance.memory;
    const w=document.querySelector('#world');
    log.memory.push({label,t:performance.now(),heap:m?.usedJSHeapSize,total:m?.totalJSHeapSize,
      dom:document.getElementsByTagName('*').length,buffer:[w.width,w.height],focus:document.hasFocus(),hidden:document.hidden,
      sw:!!navigator.serviceWorker.controller});
  };
}

async function host(folder,port){
  const child=fork(path.join(folder,'Start-DKU.cjs'),[],{
    silent:true,windowsHide:true,env:{...process.env,DKU_PORT:String(port)}});
  child.stderr.on('data',b=>process.stderr.write(b));
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Cannot start host on '+port)})]);
  return child;
}
function checkLandmarks(folder){
  const root=path.resolve(folder,'native');
  const digest=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'pack/landmarks.bin'))).digest('hex');
  assert(fs.readFileSync(path.join(root,'landmarks.mjs'),'utf8').includes("const digest='"+digest+"'"),
    'Invalid or missing landmark build stamp for '+folder);
  return digest;
}
async function allocate(folder,options={}){
  const landmarks=checkLandmarks(folder);
  const port=Number(process.env.DKU_BENCH_PORT||4184);
  const server=await host(folder,port);
  const url='http://127.0.0.1:'+port+'/native/';
  const executablePath=process.env.CHROME;
  let browser;
  try{
    const headless=process.env.HEADLESS==='1';
    const args=['--mute-audio','--enable-precise-memory-info','--window-size=1510,960','--window-position=20,20'];
    // DXGI adapter selection applies only to this temporary browser. Fail
    // closed if an OS/Chromium update silently switches back to another GPU.
    const luid=process.env.DKU_GPU_LUID,expected=process.env.DKU_GPU_NAME;
    if(luid){
      assert(process.platform==='win32'&&/^-?\d+,\d+$/.test(luid)&&expected,'Set a known DXGI LUID and renderer name');
      args.push('--use-angle=d3d11','--use-adapter-luid='+luid);
    }
    browser=await chromium.launch({headless,executablePath,args,timeout:60000});
    const ctx=await browser.newContext({locale:'zh-CN',viewport:options.viewport||{width:1440,height:810},deviceScaleFactor:1,
      reducedMotion:'no-preference',...(options.context||{})});
    const p=await ctx.newPage();
    p.setDefaultTimeout(90000);
    const dev=await ctx.newCDPSession(p);
    await dev.send('Performance.enable');
    const top=await browser.newBrowserCDPSession();
    const processes=(await top.send('SystemInfo.getProcessInfo')).processInfo.map(o=>({type:o.type,id:o.id}));
    const info={url,landmarks,folder:path.basename(folder),browser:browser.version(),executablePath,headless,args,processes,
      time:new Date().toISOString(),errors:[],httpErrors:[],warnings:[],failed:[],crashes:[],sw:[]};
    if(luid){
      const {gpu}=await top.send('SystemInfo.getInfo');
      info.gpu={renderer:gpu.auxAttributes.glRenderer,devices:gpu.devices,
        webgl:gpu.featureStatus.webgl,webgl2:gpu.featureStatus.webgl2};
      console.log('Adapter request',luid,'Chrome renderer',info.gpu.renderer);
      assert(String(info.gpu.renderer).toLowerCase().includes(expected.toLowerCase()),'Wrong graphics adapter');
    }
    ctx.on('serviceworker',w=>info.sw.push(w.url()));
    p.on('crash',()=>info.crashes.push(new Date().toISOString()));
    p.on('pageerror',e=>{info.errors.push(e.stack?.slice(0,1000)||e.message);console.error('page error',info.errors.at(-1))});
    p.on('console',m=>{
      if(m.type()==='error'&&m.text().includes('404')&&m.location().url.endsWith('/api/me'))info.warnings.push('Static host 404 /api/me');
      else if(m.type()==='error'){info.errors.push(m.text().slice(0,500));console.error('console',m.location().url.slice(0,160),info.errors.at(-1))}
      else if(m.type()==='warning'){
        if(/Retaining original landmarks|Could not install landmarks|Unexpected landmark revision|Keeping first-frame outdoor materials|Retrying with the general exterior materials/.test(m.text())){
          info.errors.push(m.text().slice(0,500));
          console.error('Rejected fallback',info.errors.at(-1));
        }
        if(info.warnings.length<80)info.warnings.push(m.text().slice(0,350));
      }
    });
    p.on('response',r=>{if(r.status()>=400)info.httpErrors.push([r.status(),new URL(r.url()).pathname])});
    p.on('requestfailed',r=>info.failed.push([new URL(r.url()).pathname,r.failure()?.errorText]));
    await p.bringToFront();
    const prefs={mode:'neutral',season:'autumn',weather:'clear',quality:'dynamic',crowds:true,resolution:'1080',...options.prefs};
    await p.addInitScript(init,prefs);
    info.prefs=prefs;
    info.thirdPerson=options.thirdPerson??(process.env.DKU_THIRD_PERSON==='1');
    if(info.thirdPerson)await p.addInitScript(()=>{
      if(window===window.top&&location.protocol==='http:')localStorage.setItem('dku.eye-level','off');
    });
    const stopHost=async()=>{
      if(server.exitCode!==null||server.signalCode||server.killed)return;
      const exit=once(server,'exit');
      if(server.kill())await exit;
    };
    const close=async()=>{try{await browser.close()}finally{await stopHost()}};
    return {browser,ctx,p,dev,top,url,info,close,stopHost};
  }catch(e){await browser?.close().catch(()=>{});server.kill();throw e;}
}
async function boot(session,options={}){
  const {p,url,info}=session;
  const started=Date.now();
  if(!options.reloaded)await p.goto(url+(options.query??'?profile=1'),{waitUntil:'domcontentloaded'});
  await p.locator('#tablet.raised .put-away,button[data-lang=zh]').first().waitFor({state:'attached'});
  if(await p.locator('button[data-lang=zh]:visible').count())await p.locator('button[data-lang=zh]:visible').first().click();
  await p.locator('#tablet.raised .put-away').waitFor({state:'attached'});
  await p.evaluate(()=>observe104('launcher'));
  if(options.dwell){
    // An independent first-menu diagnostic. Let the launch panel paint as
    // it would while reading the controls. Never use this for cold timing.
    await delay(options.dwell);
    await p.evaluate(()=>mark104('boot','cold'));
    await p.locator('#tablet.raised .put-away').click();
    await p.mouse.move(9,9);
  }else await p.evaluate(()=>{mark104('boot','cold');document.querySelector('#tablet.raised .put-away').click()});
  await p.waitForFunction(()=>document.querySelector('#world').width>310&&!document.querySelector('dialog[open],#tablet.raised')||
    document.querySelector('#campusEntry.failed'),null,{timeout:360000});
  const boot=await p.evaluate(()=>{
    if(document.querySelector('#campusEntry.failed'))throw Error(document.querySelector('#enterStatus').textContent);
    const entry=[...document.scripts].map(s=>s.src?.split('/').at(-1)).find(s=>s==='run116.mjs'||s==='main.mjs');
    const ready=performance.now(),w=document.querySelector('#world'),gl=w.getContext('webgl2');
    const {renderer,ms:identityMs}=bench104.adapter||{};
    if(!renderer)throw Error('WebGL adapter identification missing');
    observe104('ready');
    // Canvas attribute mutations are rare. Observe actual drawing dimensions
    // at switches without reading GL state or querying layout on every frame.
    const sizes=bench104.sizes=[];
    function resized(){
      if(sizes.at(-1)?.[1]!==w.width||sizes.at(-1)?.[2]!==w.height)
        sizes.push([performance.now(),w.width,w.height]);
    }
    resized();
    new MutationObserver(resized).observe(w,{attributeFilter:['width','height']});
    return {ready,originMs:performance.timeOrigin,entry,renderer,identityMs,viewport:[innerWidth,innerHeight,devicePixelRatio],size:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),parallel:!!gl.getExtension('KHR_parallel_shader_compile'),
      hidden:document.hidden,focus:document.hasFocus(),sw:!!navigator.serviceWorker?.controller,
      revision:document.querySelector('#world').id};
  });
  console.log('ready',Math.round(boot.ready),'ms',boot.entry,boot.size.join('x'),boot.renderer,boot.hidden?'HIDDEN':'',boot.focus?'focused':'unfocused');
  if(!process.env.ALLOW_SOFTWARE)assert(!/swiftshader|software|llvmpipe|basic render/i.test(boot.renderer),boot.renderer);
  if(process.env.DKU_GPU_NAME)assert(boot.renderer.toLowerCase().includes(process.env.DKU_GPU_NAME.toLowerCase()),boot.renderer);
  assert(!boot.hidden);
  assert(!info.errors.some(s=>/landmark|outdoor materials/i.test(s)),info.errors.join('\n'));
  if(!options.permitSizeChange&&info.prefs.resolution!=='auto')assert.equal(Math.min(...boot.size),Number(info.prefs.resolution));
  return {...boot,wall:Date.now()-started};
}

// The HTTP release uses esbuild. Importing the raw Motion and Orbit modules
// would create *different* classes. Read the running callback's closure via CDP
// once after boot, before the first segment. This also works on ?modules=raw.
// No bundle rewriting, navigation interception or persistent frame wrapper.
async function observeGame(p){
  const dev=await p.context().newCDPSession(p);
  const objectGroup='route119';
  try{
    const result=await dev.send('Runtime.evaluate',{
      awaitPromise:true,objectGroup,
      expression:'('+function(){
        return new Promise((resolve,reject)=>{
          const raf=window.requestAnimationFrame,seen=new Set();
          function clear(){
            clearTimeout(timeout);
            if(window.requestAnimationFrame===tap)window.requestAnimationFrame=raf;
          }
          const timeout=setTimeout(()=>{clear();reject(Error('No running campus callback '+location.pathname+' '+!!window.bench104+' '+Array.from(seen).join(';').slice(0,850)))},6000);
          function tap(callback){
            seen.add(String(callback).length+':'+String(callback).slice(0,90));
            if(typeof callback==='function'&&Function.prototype.toString.call(callback).includes('.openNow')&&
               Function.prototype.toString.call(callback).includes('.skip(')){
              clear();resolve(callback);
            }
            return raf.apply(this,arguments);
          }
          window.requestAnimationFrame=tap;
        });
      }+')()'
    });
    if(result.exceptionDetails)throw Error(result.result.description);
    const id=result.result.objectId;
    const properties=objectId=>dev.send('Runtime.getProperties',{objectId,ownProperties:true,generatePreview:false});
    const scopes=(await properties(id)).internalProperties.find(item=>item.name==='[[Scopes]]');
    const bindings=[];
    for(const {value} of (await properties(scopes.value.objectId)).result){
      if(!value?.objectId||!/^(?:Closure|Block)/.test(value.description))continue;
      for(const entry of (await properties(value.objectId)).result){
        const v=entry.value;
        if(v?.objectId&&v.type==='object'&&!v.subtype)bindings.push({objectId:v.objectId});
      }
    }
    const find=function(...items){
      const s=items.find(v=>typeof v.world==='function'&&v.travel&&v.prefs&&v.data);
      const orbit=items.find(v=>typeof v.orbit?.intent==='function')?.orbit;
      if(!s||!orbit)throw Error('Review campus bindings '+[!!s,!!orbit]);
      window.game104={s,orbit};
    };
    const state=await dev.send('Runtime.callFunctionOn',{objectId:id,arguments:bindings,
      functionDeclaration:find.toString(),objectGroup,returnByValue:true});
    if(state.exceptionDetails)throw Error(state.result.description);
  }finally{
    await dev.send('Runtime.releaseObjectGroup',{objectGroup}).catch(()=>{});
    await dev.detach();
  }
  await p.evaluate(()=>{
    const {s,orbit}=game104;
    window.check104=label=>{
      const pos=s.world(s.x,s.y),a=s.ab?.active();
      const sample={t:performance.now(),label,scene:s.scene,pos,xy:[s.x,s.y],yaw:orbit.yaw,
        pace:s.stroll,valid:s.clear(s.x,s.y),floor:a?s.ab.here()?.k:null,mode:s.prefs.mode,weather:s.prefs.weather,
        season:s.prefs.season,resolution:s.prefs.resolution,quality:s.prefs.quality,stars:!!s.starry93,
        paused:!!document.querySelector('dialog[open],#tablet.raised'),height:s.travel.height,vertical:s.travel.vertical};
      bench104.checks.push(sample);return sample;
    };
    check104('first');
  });
}
async function metrics(session){
  const {dev}=session;
  const {metrics}=await dev.send('Performance.getMetrics');
  return {...Object.fromEntries(metrics.map(v=>[v.name,v.value])),...await dev.send('Memory.getDOMCounters')};
}
async function snapshot(p,profile=true){
  await p.evaluate(enabled=>{
    observe104('end');
    const raw=enabled?window.DKUProfile94?.snapshot():null;
    const requests=performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin)).map(e=>
      [new URL(e.name).pathname,e.startTime,e.duration,e.transferSize,e.decodedBodySize,e.workerStart]);
    const exports={log:window.bench104,requests,raw};
    window.out104=JSON.stringify(exports);
  },profile);
  const size=await p.evaluate(()=>out104.length);
  let json='';
  for(let i=0;i<size;i+=2e6)json+=await p.evaluate(i=>out104.slice(i,i+2e6),i);
  await p.evaluate(()=>delete window.out104);
  return JSON.parse(json);
}
function write(file,value){
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const s=JSON.stringify(value);
  fs.writeFileSync(file,file.endsWith('.gz')?zlib.gzipSync(s,{level:3}):s);
}
async function diagnostics(p,file){
  await p.screenshot({path:file+'.jpg',timeout:8000}).catch(()=>{});
  console.error('DOM',await p.evaluate(()=>document.body.innerText.slice(0,820)).catch(()=>'-'));
}
module.exports={checkLandmarks,allocate,boot,observeGame,snapshot,metrics,write,diagnostics,delay};
