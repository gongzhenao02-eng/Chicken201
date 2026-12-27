// Follow installed loopback URLs in a single, disposable browser context.
// No init preferences, test flags, API writes or speed overrides.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {observeGame,delay}=require('./session.cjs');

async function enter(p,port){
  const url='http://127.0.0.1:'+port+'/native/';
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.locator('#tablet.raised .put-away,button[data-lang=zh]').first().waitFor({state:'attached'});
  const language=p.locator('button[data-lang=zh]:visible').first();
  if(await language.count())await language.click();
  await p.locator('#tablet.raised .put-away').click();
  await p.waitForFunction(()=>document.querySelector('#world').width>310&&
    !document.querySelector('dialog[open],#tablet.raised')||document.querySelector('#campusEntry.failed'));
  const ready=await p.evaluate(()=>{
    if(document.querySelector('#campusEntry.failed'))throw Error(document.querySelector('#enterStatus').textContent);
    window.bench104={checks:[]};
    const gl=document.querySelector('#world').getContext('webgl2');
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
      size:[gl.drawingBufferWidth,gl.drawingBufferHeight],port:location.port,hidden:document.hidden,
      focus:document.hasFocus(),sw:navigator.serviceWorker?.controller?.scriptURL,
      route:[...document.scripts].map(s=>s.src).find(x=>x.endsWith('run116.mjs'))};
  });
  assert(ready.route&&ready.gpu&&!/swiftshader|software|llvmpipe|basic render/i.test(ready.gpu),JSON.stringify(ready));
  assert(!ready.hidden&&ready.focus&&ready.port===port,JSON.stringify(ready));
  await observeGame(p);
  const played=await p.evaluate(()=>check104('playing'));
  assert(!played.paused&&played.valid&&played.scene==='campus');
  console.log(JSON.stringify({ready,played}));
  return played;
}

async function main(){
  const ports=process.argv.slice(2);
  assert(ports.length===2&&ports.every(v=>/^\d+$/.test(v))&&ports[0]!==ports[1]);
  const browser=await chromium.launch({headless:false,executablePath:process.env.CHROME,
    args:['--mute-audio','--window-size=1510,960','--window-position=20,20']});
  try{
    const ctx=await browser.newContext({locale:'zh-CN',viewport:{width:1440,height:810}});
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{
      if(m.type()==='error'&&!m.location().url.endsWith('/api/me')||
        /Retaining original landmarks|Could not install landmarks|Unexpected landmark revision|Keeping first-frame outdoor materials|Retrying with the general exterior materials/.test(m.text()))errors.push(m.text().slice(0,200));
    });
    p.setDefaultTimeout(120000);
    await p.bringToFront();
    const changed=[],starts=[];
    const distance=(a,b)=>Math.hypot(a.pos[0]-b.pos[0],a.pos[1]-b.pos[1]);
    for(const [i,port] of ports.entries()){
      const start=await enter(p,port);
      starts.push(start);
      const key=i?'KeyD':'KeyW';
      await p.keyboard.down(key);
      await delay(i?980:700);
      await p.keyboard.up(key);
      await delay(620);
      const state=await p.evaluate(()=>check104('moved'));
      changed.push(state);
      console.log(JSON.stringify({port,key,state,meters:distance(start,state)}));
      assert(state.valid&&distance(start,state)>.55,'Physical key did not move the guest');
    }
    assert(distance(starts[0],starts[1])<.001,'Second origin inherited guest progress');
    assert(distance(changed[0],changed[1])>.5,'Two test positions overlap');
    for(const [i,port] of ports.entries()){
      const played=await enter(p,port);
      assert(distance(changed[i],played)<.03,'A guest did not return to its own save');
    }
    assert.deepEqual(errors,[]);
    console.log('Release smoke OK',browser.version(),ports.join('/'),'two walks, two independent restores');
  }finally{await browser.close()}
}
if(require.main===module)main().catch(err=>{console.error(err);process.exitCode=1});
