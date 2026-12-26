// CHROME=/path/to/chrome node tests/native/v87/pause117.cjs
// The real exchange UI in a retained iframe and a standalone page. Fake time
// and a local exchange fixture keep this test independent of the 3D app/server.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');

async function mount(frame,thread){
  await frame.evaluate(()=>{
    window.Hub={
      initialize:{},pages:{},me:{id:42},topics115:[['TEAM','Teams']],mapDirectory114:[],
      t:(zh,en)=>en,en:true,icon:()=>'',esc:String,link:name=>'#'+name,asset:()=>'data:,',
      onLeave116:fn=>window.leave=fn
    };
    window.reads=[];
    window.fetch=async(url,options)=>{
      reads.push({url,options});
      if(window.hold){
        window.hold=false;
        return new Promise((resolve,reject)=>{window.rejectOld=reject;});
      }
      const data={account:42,rooms:[],posts:[],replies:[],
        room:{id:21,channel_name:'Team',joined:true,muted:!!window.muted},
        thread:{id:7,title:'Lab',topic_tag:'TEAM',body:'Join us'}};
      return {ok:true,status:200,headers:new Headers({ETag:'"sample"'}),json:async()=>data};
    };
  });
  await frame.addScriptTag({path:path.resolve(__dirname,'../../../dku-online/hub/exchange115.js')});
  await frame.evaluate(thread=>{
    Hub.initialize.exchange115();
    return Hub.pages.commons(document.querySelector('main'),new URLSearchParams(thread?'id=7':''));
  },thread);
}
async function run(browser){
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',
    body:'<!doctype html><main></main>'+(r.request().url().endsWith('/tablet')?'<iframe inert src="/hub#commons?id=7"></iframe>':'')}));
  await page.clock.install();
  await page.goto('https://pause.test/tablet');
  const frame=page.frames()[1];
  const switchApp=visible=>frame.evaluate(visible=>{
    frameElement.inert=!visible;
    frameElement.style.visibility=visible?'visible':'hidden';
    dispatchEvent(new Event(visible?'tablet-resume':'tablet-pause'));
  },visible);
  const hidden=(doc,value)=>doc.evaluate(value=>{
    Object.defineProperty(document,'hidden',{value,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
  },value);
  const count=async(doc,n,ms=0)=>{
    if(ms)await page.clock.runFor(ms);
    assert.equal(await doc.evaluate(()=>reads.length),n);
  };
  await mount(frame,true);
  await count(frame,0,9000);
  await switchApp(true);
  await switchApp(true);
  await count(frame,1,200);
  const draft='保留此草稿 / draft';
  await frame.evaluate(value=>{
    window.field=document.querySelector('.ex-answer textarea');
    field.value=value;field.dispatchEvent(new Event('input'));
  },draft);
  await switchApp(false);
  await frame.evaluate(()=>dispatchEvent(new Event('online')));
  await count(frame,1,12000);
  await hidden(frame,true);
  await switchApp(true);
  await count(frame,1,5000);
  await hidden(frame,false);
  await switchApp(true);
  await count(frame,2,200);
  assert.equal(await frame.evaluate(()=>reads[1].options.headers['If-None-Match']),'"sample"');
  console.log('PASS hidden first load, zero inactive tablet polls, overlapping hidden page, one conditional read on return.');

  await frame.evaluate(()=>{window.hold=true;});
  await count(frame,3,4000);
  await switchApp(false);
  assert.equal(await frame.evaluate(()=>reads[2].options.signal.aborted),true);
  await switchApp(true);
  await count(frame,4);
  await frame.evaluate(()=>rejectOld(Object.assign(Error('Late rejection'),{status:403})));
  await count(frame,4,200);
  assert.equal(await frame.evaluate(()=>field.isConnected&&field.value),draft);
  assert.equal(await frame.evaluate(()=>document.querySelector('.ex-live .bad, [role=alert]')),null);
  await switchApp(false);
  await frame.evaluate(()=>{window.muted=true;});
  await switchApp(true);
  await count(frame,5);
  assert.equal(await frame.evaluate(()=>field.isConnected),false);
  assert.equal(await frame.evaluate(()=>JSON.parse(sessionStorage.getItem('dku.reply116.42.7')).body),draft);
  await frame.evaluate(()=>{window.muted=false;});
  await count(frame,6,4100);
  assert.equal(await frame.evaluate(()=>document.querySelector('.ex-answer textarea').value),draft);
  await frame.evaluate(()=>leave());
  await switchApp(false);await switchApp(true);
  await count(frame,6,9000);
  console.log('PASS delayed rejection ignored, editor retained, permission change closes editor, restored draft, disposed route stays stopped.');

  await page.goto('https://pause.test/hub#commons');
  await mount(page,false);
  await count(page,2,6100);
  await hidden(page,true);
  await count(page,2,12500);
  await hidden(page,false);
  await count(page,3,200);
  await page.evaluate(()=>dispatchEvent(new Event('offline')));
  await count(page,3,6500);
  await page.evaluate(()=>dispatchEvent(new Event('online')));
  await count(page,4,200);
  assert.deepEqual(errors,[]);
  console.log('PASS standalone 6 s board polls, hidden/offline pause and single resume.');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
