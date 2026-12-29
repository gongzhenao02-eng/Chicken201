// CHROME=/path/to/chromium SHOTS=/optional/directory node tests/native/v87/meetup114.cjs [path/to/hub]
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../../../dku-online/hub'));
const base=pathToFileURL(path.join(root,'index.html')).href;
const fixed=new Date('2026-12-28T08:05:00+08:00');
async function run(browser,lang){
  // A different browser time zone verifies that the displayed times stay on campus time.
  const p=await browser.newPage({offline:true,timezoneId:'America/Los_Angeles',viewport:{width:1220,height:1020}});
  p.setDefaultTimeout(4500);
  const errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.method()+' '+r.url());});
  p.on('dialog',d=>d.accept());
  await p.clock.setFixedTime(fixed);
  await p.goto(base+'?lang='+lang+'#rooms');
  await p.waitForSelector('.rm-start');
  await p.evaluate(async()=>{
    localStorage.setItem('dku.hub.roomPlans.v1',JSON.stringify([{room:'lib-1124',day:'2026-12-28',start:630,end:660,people:1}]));
    await Hub.addPlan114({title:'Private event title',place:'Private place',start:'2026-12-28T09:15:00+08:00',end:'2026-12-28T09:45:00+08:00'});
    window.writes=[];
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async x=>window.writes.push(x)}});
    location.hash='meetup';
  });
  const go=s=>p.click(s);
  const day=i=>go('[data-day="'+i+'"]');
  const select=i=>go('[data-slot="'+i+'"]');
  const preset=h=>go('[data-hour="'+h+'"]');
  const length=n=>go('[data-minutes="'+n+'"]');
  const code=()=>p.inputValue('.mt-code input');
  const clear=()=>go('[data-do=clear]');
  const merge=async codes=>{await p.fill('#mt-paste',codes);await go('.mt-submit');};
  const count=()=>p.locator('[data-remove]').count();
  const shown=()=>p.locator('.mt-matches article').count();
  const plans=()=>p.evaluate(async()=>(await Hub.agendaSummary114()).items);
  const fit=async width=>{
    await p.setViewportSize({width,height:1020});
    const [overflow,languageLeak,tooWide]=await p.evaluate(()=>[
      document.documentElement.scrollWidth-innerWidth,
      document.querySelector('.mt-hub').innerText.match(/[\p{Script=Han}]+/u)?.[0],
      [...document.querySelectorAll('.mt-hub button')].filter(b=>b.offsetWidth>0&&b.clientWidth+1<b.scrollWidth).map(b=>b.textContent)]);
    assert.ok(overflow<=1,'width '+width+' overflow '+overflow);
    if(lang==='en')assert.ok(!languageLeak,languageLeak);
    assert.deepEqual(tooWide,[]);
    if(process.env.SHOTS&&[375,1220].includes(width)){
      await p.screenshot({path:path.join(process.env.SHOTS,'meetup-'+lang+'-'+width+'.png'),fullPage:true});
    }
  };
  await p.waitForSelector('.mt-grid [data-slot="20"]:enabled');
  assert.equal(await p.locator('[data-day]').count(),7);
  assert.equal(await p.locator('[data-slot]').count(),48);
  assert.equal(await p.locator('[data-day="6"] b').textContent(),'3');
  for(const i of [16,18,19,21])assert.equal(await p.isDisabled('[data-slot="'+i+'"]'),true);
  await go('.mt-filter input');
  await select(18);
  assert.match(await code(),/^FT1\.20261228\.[A-Za-z0-9_-]{1,56}\.[A-Z0-9]{2}$/);
  assert.equal(await p.isDisabled('[data-slot="16"]'),true);
  await go('.mt-filter input');
  assert.equal(await code(),'');
  await clear();
  await day(1);
  await preset(9);
  const morning=await code();
  await preset(14);
  const both=await code();
  await clear();
  await preset(14);
  const afternoon=await code();
  await clear();
  for(const i of [18,19,20,21])await select(i);
  const mine=await code();
  assert.ok(mine.length<30);
  assert.deepEqual(await p.evaluate(()=>window.writes),[]);
  await merge(morning+'\n'+both+'\n'+morning);
  assert.equal(await count(),2);
  assert.equal(await code(),mine);
  for(const [n,k] of [[30,4],[60,3],[90,2],[120,1]]){
    await length(n);assert.equal(await shown(),k);
  }
  await length(60);
  for(const width of [320,375,768,810,1024,1220])await fit(width);
  await go('[data-do=copy]');
  assert.deepEqual(await p.evaluate(()=>window.writes),[mine]);
  assert.equal((await plans()).length,1);
  assert.deepEqual(requests,[]);
  console.log(lang,'layout, timezone, year boundary, optional real busy filter, privacy, copy and participant intersections passed');
  await merge(afternoon);
  assert.equal(await shown(),0);
  await go('[data-remove="2"]');
  assert.equal(await shown(),3);
  await merge('not-a-code <script>');
  assert.equal(await count(),2);
  assert.equal(await p.locator('.mt-alert script').count(),0);
  await merge(afternoon.slice(0,-1)+'!');
  assert.equal(await count(),2);
  await go('[data-do=reset]');
  await day(0);
  await merge(morning);
  await go('.mt-peek');
  assert.equal(await p.getAttribute('[data-day="1"]','aria-pressed'),'true');
  assert.equal(await code(),'');
  await go('[data-do=reset]');
  await day(0);await select(20);
  const old=await code();
  await p.clock.setFixedTime(new Date('2026-12-28T10:15:00+08:00'));
  await merge(old);assert.equal(await count(),0);
  assert.match(await p.innerText('.mt-alert'),/expired|过期/);
  await go('[data-do=reset]');
  await day(1);await preset(9);await merge(both);
  assert.equal(await shown(),4);
  await go('[data-page="1"]');assert.equal(await shown(),1);
  await go('[data-page="-1"]');
  const link=p.locator('.mt-matches article a').first();
  assert.equal(await link.getAttribute('href'),'#rooms?id=lib-1124&day=2026-12-29&start=09%3A00&minutes=60');
  await link.click();
  await p.waitForSelector('.rm-start');
  assert.equal(await p.inputValue('.rm-start'),'09:00');
  assert.equal(await p.inputValue('.rm-end'),'10:00');
  await p.goBack();
  await p.waitForSelector('.mt-matches [data-save]');
  assert.equal(await count(),1);
  await p.locator('.mt-matches [data-save]').first().click();
  await p.waitForSelector('.mt-saved a');
  const saved=await plans();
  assert.equal(saved.length,1);
  assert.equal(saved[0].start,'2026-12-29T01:00:00.000Z');
  assert.equal(saved[0].end,'2026-12-29T02:00:00.000Z');
  assert.equal(await p.isDisabled('[data-slot="18"]'),true);
  await go('[data-do=reset]');
  await go('[data-do=full]');await select(47);await day(2);await select(0);
  assert.equal(await shown(),0);
  await length(30);
  assert.equal(await shown(),2);
  assert.equal(await p.locator('.mt-matches a[href^="#rooms"]').count(),1);
  await p.reload();await p.waitForSelector('.mt-grid');
  assert.equal(await code(),'');
  assert.equal(await count(),0);
  await p.evaluate(()=>{
    window.writes=[];
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async x=>{window.writes.push(x);throw Error('clipboard disabled');}}});
  });
  await day(3);
  await preset(14);
  await go('[data-do=copy]');
  assert.equal(await p.evaluate(()=>document.activeElement.selectionEnd-document.activeElement.selectionStart),(await code()).length);
  await merge(afternoon);
  await p.evaluate(()=>{Hub.me={id:'new-profile'};});
  await go('[data-do=copy]');
  await p.waitForSelector('.mt-grid [data-slot="22"]:enabled');
  assert.equal(await code(),'');
  assert.equal(await count(),0);
  assert.equal(await p.evaluate(()=>window.writes.length),1);
  assert.deepEqual(errors,[]);
  assert.deepEqual(requests,[]);
  console.log(lang,'duplicate, invalid, past and no overlap states, room handoff, explicit agenda write, midnight, reload, clipboard fallback and profile change passed');
  await p.close();
  return mine;
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
  try{assert.equal(await run(browser,'zh'),await run(browser,'en'));}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
