// CHROME=/path/to/chromium node tests/native/v87/agenda116.cjs /path/to/current/hub [/path/to/V115/hub]
// Independent, fully offline browser contexts. No server, cookies or personal files.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const current=process.argv[2]||path.join(__dirname,'../../../dku-online/hub');
const old=process.argv[3],shots=process.env.DKU_SCREENSHOTS;
const day=new Date(Date.now()+32*3600000).toISOString().slice(0,10);
const plan=(title,extra={})=>({title,start:day+'T16:00',end:day+'T17:00',place:'LIB 1124',...extra});
const fixture=(index)=>({id:'legacy-'+index,title:'Study session '+index,note:'📍 LIB',revision:1,
  starts_at:day+'T04:00:00.000Z',ends_at:day+'T05:00:00.000Z'});
const rawKey='dku.agenda15.guest',mirrorKey='dku.planner116.verified';
const entry=(folder,lang='en',page='events')=>pathToFileURL(path.resolve(folder,'index.html')).href+'?lang='+lang+'#'+page;
const errors=[];
async function context(browser){
  const c=await browser.newContext({offline:true,viewport:{width:1240,height:850},timezoneId:'America/New_York'});
  c.on('page',p=>{
    p.setDefaultTimeout(10000);
    p.on('dialog',d=>d.accept());
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network request');});
  });
  return c;
}
async function open(ctx,folder=current,lang='en'){
  const p=await ctx.newPage();
  await p.goto(entry(folder,lang));await p.waitForSelector('.ev-list');return p;
}
const add=(p,input)=>p.evaluate(o=>Hub.addPlan114(o),input);
const read=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'[]'),rawKey);
const count=(p,n)=>p.waitForFunction(n=>Number(document.querySelector('.ev-count b')?.textContent)===n,n);
const click=(p,what)=>p.locator('[data-ev="'+what+'"]').first().click();
const safe=(p,what)=>p.locator('[data-safe="'+what+'"]');
async function concurrent(browser,folder,strict,fallback=false){
  const ctx=await context(browser);
  try{
    if(fallback)await ctx.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
    const pages=await Promise.all(Array.from({length:4},()=>open(ctx,folder)));
    const rounds=fallback?1:4,success=[];
    for(let i=0;i<rounds;i++){
      const result=await Promise.all(pages.map((p,r)=>p.evaluate(async items=>Promise.all(items.map(o=>Hub.addPlan114(o).then(v=>v.id))),
        Array.from({length:20},(_,j)=>plan('Team '+[i,r,j].join(' '))))));
      success.push(...result.flat());
    }
    if(strict)await Promise.all(pages.map(p=>count(p,success.length)));
    else await pages[0].waitForTimeout(300); // give the legacy tabs time to converge too
    const totals=await Promise.all(pages.map(async p=>(await read(p)).length));
    const total=pages.length*20*rounds;
    console.log(JSON.stringify({test:'4 guest tabs',version:strict?'V116':'V115',lock:fallback?'IndexedDB':'default',
      requests:total,reportedSuccess:success.length,stored:totals}));
    if(strict){
      assert.equal(new Set(success).size,total);
      for(const p of pages){
        const ids=(await read(p)).map(x=>'p:'+x.id);
        assert.deepEqual(ids.sort(),success.slice().sort());
        assert.equal(await p.locator('.ev-item').count(),Math.min(40,total));
      }
      await pages[0].reload();await count(pages[0],total);
    }
  }finally{await ctx.close();}
}
async function reloads(browser){
  const rounds=Number(process.env.DKU_RELOADS||2);
  for(let i=0;i<rounds;i++){
    const ctx=await context(browser);
    try{
      const p=await open(ctx,current,i%2?'en':'zh');
      await add(p,plan('Volleyball'));await add(p,plan('Study'));
      await p.reload();await p.waitForSelector('.ev-list');
      assert.equal((await read(p)).length,2);
      assert.equal(await p.locator('.ev-meta b').count(),2);
    }finally{await ctx.close();}
  }
  console.log('PASS',rounds,'immediate file reloads in fresh contexts, alternating zh and en.');
}
async function benchmark(browser,folder,strict){
  const ctx=await context(browser);
  try{
    const p=await open(ctx,folder);
    await p.evaluate(({key,rows})=>localStorage.setItem(key,JSON.stringify(rows)),{key:rawKey,rows:Array.from({length:500},(_,i)=>fixture(i))});
    await p.reload();await count(p,500);
    const sample=await p.evaluate(()=>{
      const box=document.querySelector('.ev-query input'),timing=[];
      for(let i=0;i<14;i++){
        box.value=i%2?'Study':'S';
        const t=performance.now();
        box.dispatchEvent(new Event('input'));
        void document.body.offsetHeight;
        if(i>=2)timing.push(performance.now()-t);
      }
      timing.sort((a,b)=>a-b);
      return {initialRows:document.querySelectorAll('.ev-item').length,domNodes:document.querySelectorAll('*').length,
        medianMs:+((timing[5]+timing[6])/2).toFixed(2),samples:timing.map(x=>+x.toFixed(1))};
    });
    console.log(JSON.stringify({test:'500 plans, search + forced layout',version:strict?'V116':'V115',...sample}));
    if(!strict)return;
    assert.equal(sample.initialRows,40);
    assert.equal(await p.locator('.ev-meta b').count(),40);
    assert((await p.locator('.ev-count span').innerText()).includes('500'));
    await click(p,'expand');assert.equal(await p.locator('.ev-item').count(),80);
    await p.fill('.ev-query input','Study session 499');assert.equal(await p.locator('.ev-item').count(),1);
    await p.click('.ev-item');await p.waitForSelector('.ev-detail h1');
    assert.equal(await p.locator('.ev-detail h1').textContent(),'Study session 499');
    await click(p,'back');await p.waitForSelector('.ev-list');
    const pending=p.waitForEvent('download');await click(p,'exportWeek');
    const ics=fs.readFileSync(await (await pending).path(),'utf8');
    assert.equal(ics.match(/BEGIN:VEVENT/g)?.length,500);
    console.log('PASS all 500 plans searchable, conflicts across hidden rows, expand, detail, full-week iCalendar export.');
  }finally{await ctx.close();}
}
async function staleEdit(browser){
  const ctx=await context(browser);
  try{
    const [a,b]=await Promise.all([open(ctx),open(ctx)]);
    await add(a,plan('Lab report'));await Promise.all([count(a,1),count(b,1)]);
    for(const page of [a,b]){
      await page.click('.ev-item');await click(page,'edit');await page.waitForSelector('.ev-form');
    }
    await b.fill('.ev-form [name=title]','Unsaved text');
    await a.fill('.ev-form [name=title]','Latest revision');await a.click('.ev-form [type=submit]');
    await a.waitForSelector('[data-ev=edit]');await b.waitForSelector('.ev-status:not(:empty)');
    assert.equal(await b.inputValue('.ev-form [name=title]'),'Unsaved text');
    await b.click('.ev-form [type=submit]');
    await b.waitForFunction(()=>document.querySelector('.ev-status')?.innerText.includes('Refresh before editing'));
    assert.equal((await read(a))[0].title,'Latest revision');
    assert.equal(await b.inputValue('.ev-form [name=title]'),'Unsaved text');
    await b.goto(entry(current));await b.waitForSelector('.ev-item');
    await b.fill('.ev-query input','Latest');await add(a,plan('New club fair'));
    await count(b,2);
    assert.equal(await b.inputValue('.ev-query input'),'Latest');
    assert.equal(await b.locator('.ev-item').count(),1);
    console.log('PASS stale edit rejected, draft kept, untouched list and total update across tabs without clearing filters.');
  }finally{await ctx.close();}
}
async function failures(browser){
  const ctx=await context(browser);
  try{
    const p=await open(ctx);
    await add(p,plan('Original'));
    await p.evaluate(({k,b})=>{
      const set=Storage.prototype.setItem,get=Storage.prototype.getItem;
      Storage.prototype.setItem=function(key,value){
        if(this===localStorage){
          if(key===k&&window.mode==='silent')return;
          if(key===k&&window.mode==='quota'||key===b&&window.mode==='mirror')throw new DOMException('full','QuotaExceededError');
        }
        return set.call(this,key,value);
      };
      Storage.prototype.getItem=function(key){
        if(this===localStorage&&key===k&&window.mode==='denied')throw new DOMException('blocked','SecurityError');
        if(this===localStorage&&key===k&&window.mode==='nullOnce'){window.mode='';return null;}
        if(this===localStorage&&key===k&&window.mode==='emptyOnce'){window.mode='';return '[]';}
        return get.call(this,key);
      };
    },{k:rawKey,b:mirrorKey});
    for(const mode of ['quota','silent','denied']){
      await p.evaluate(m=>window.mode=m,mode);
      await assert.rejects(()=>add(p,plan('Rejected '+mode)));
      await p.evaluate(()=>window.mode='');
      assert.deepEqual((await read(p)).map(x=>x.title),['Original']);
    }
    for(const mode of ['nullOnce','emptyOnce']){
      await p.evaluate(m=>window.mode=m,mode);
      assert.equal((await p.evaluate(()=>Hub.agendaSummary114())).items.length,1);
    }
    await p.evaluate(()=>window.mode='mirror');await add(p,plan('No spare space'));
    assert.equal((await read(p)).length,2);
    await p.evaluate(()=>window.mode='');
    await add(p,plan('With space'));
    assert(await p.evaluate(([k,b])=>localStorage.getItem(k)===localStorage.getItem(b),[rawKey,mirrorKey]));
    await p.evaluate(()=>{Hub.me={id:120};});
    await assert.rejects(()=>add(p,plan('Signed-in user')));
    assert.equal((await p.evaluate(()=>Hub.agendaSummary114())).items.length,0);
    assert.equal((await read(p)).length,3);
    console.log('PASS quota, silent no-op and denied writes never report success. Null/empty read retry, mirror degradation and session guard passed.');
  }finally{await ctx.close();}
  const disabled=await context(browser);
  try{
    await disabled.addInitScript(()=>{
      Object.defineProperty(navigator,'locks',{value:undefined});
      Object.defineProperty(window,'indexedDB',{value:undefined});
    });
    const p=await open(disabled);
    await assert.rejects(()=>add(p,plan('No coordination')),/Cannot coordinate changes/);
    assert.equal((await read(p)).length,0);
    console.log('PASS no locking facilities, no unsafe or falsely acknowledged write.');
  }finally{await disabled.close();}
}
async function backups(browser,lang){
  const ctx=await context(browser);
  try{
    const p=await open(ctx,current,lang);
    const second=new Date(Date.now()+DAY*10).toISOString().slice(0,10);
    const shot=async name=>{
      if(shots)await p.locator('#toast:empty').waitFor({state:'attached'});
      for(const width of [320,375,750,1240]){
        await p.setViewportSize({width,height:850});
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' at '+width);
        if(shots&&[375,1240].includes(width))await p.screenshot({path:path.join(shots,'agenda-'+name+'-'+width+'-'+lang+'.png'),fullPage:true});
      }
    };
    const a=lang==='zh'?'小组讨论':'Seminar discussion';
    const b=lang==='zh'?'排练日':'Rehearsal day';
    await add(p,plan(a,{note:'First line\nSecond line'}));
    await add(p,plan(b,{start:second+'T00:00',end:new Date(Date.now()+DAY*11).toISOString().slice(0,10)+'T00:00',allDay:true}));
    await count(p,1);await p.click('.ev-item');await click(p,'alarm');
    await p.waitForSelector('[data-ev=cancelAlarm]');await click(p,'back');await click(p,'backup');
    const pending=p.waitForEvent('download');await safe(p,'download').click();
    const saved=fs.readFileSync(await (await pending).path(),'utf8'),snapshot=JSON.parse(saved);
    assert.equal(snapshot.items.length,2);assert(snapshot.items.some(x=>x.remind));assert(snapshot.items.some(x=>x.allDay));
    assert.equal(snapshot.items.find(x=>x.title===a).note,'First line\nSecond line');
    assert(!saved.includes('clientId')&&!saved.includes('account'));
    const upload=async val=>safe(p,'file').setInputFiles({name:'plans.json',mimeType:'application/json',buffer:Buffer.from(val)});
    await upload(JSON.stringify({...snapshot,items:[...snapshot.items,{title:'partial'}]}));
    await p.waitForSelector('.ev-status:not(:empty)');
    assert.equal(await safe(p,'restore').count(),0);
    assert.equal((await read(p)).length,2);
    await p.evaluate(k=>localStorage.setItem(k,'{broken'),rawKey);
    await p.reload();await safe(p,'recover').waitFor();await shot('recover');
    await assert.rejects(()=>add(p,plan('May not overwrite damaged data')));
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),rawKey),'{broken');
    const issue=await p.evaluate(()=>Hub.agendaSummary114());assert(issue.localIssue);
    await safe(p,'recover').click();await p.waitForSelector('.ev-list');assert.equal((await read(p)).length,2);
    await p.evaluate(k=>localStorage.setItem(k,'[]'),rawKey);
    await p.reload();await safe(p,'recover').waitFor();
    await p.evaluate(([k,m])=>localStorage.setItem(k,localStorage.getItem(m)),[rawKey,mirrorKey]);
    await safe(p,'recover').click();await p.waitForSelector('.ev-status:not(:empty)');
    assert.equal((await read(p)).length,2);
    const fresh=await context(browser);
    try{
      const other=await open(fresh,current,lang);
      await add(other,plan(a,{note:'Different note'}));await count(other,1);
      await click(other,'backup');await safe(other,'file').waitFor();
      const data={...snapshot,items:[...snapshot.items,{...snapshot.items[0],title:'<b>Studio review</b>',gate:'https://example.invalid'}]};
      await safe(other,'file').setInputFiles({name:'plans.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
      await safe(other,'restore').waitFor();
      assert.equal(await other.locator('.ev-preview li b').count(),0);
      await safe(other,'restore').click();await other.waitForSelector('.ev-list');
      const records=await read(other);
      assert.equal(records.length,3);
      assert(records.find(x=>x.title===a).note.includes('Different note'));
      assert(records.find(x=>x.title===b).all_day);
      const text=records.find(x=>x.title==='<b>Studio review</b>');
      assert.equal(text.remind_at,snapshot.items[0].remind);assert(!text.gate);
    }finally{await fresh.close();}
    await p.evaluate(()=>localStorage.clear());
    await p.reload();await safe(p,'empty').waitFor();
    await safe(p,'empty').click();await p.waitForSelector('.ev-list');await click(p,'backup');
    await upload(saved);await safe(p,'restore').waitFor();await shot('backup');
    await safe(p,'restore').click();await p.waitForSelector('.ev-list');await count(p,1);
    assert.equal((await read(p)).length,2);
    await click(p,'backup');await upload(saved);await p.waitForSelector('.ev-preview h2');
    assert.equal(await safe(p,'restore').count(),0);
    console.log('PASS',lang,'offline JSON, 320-1240px, backup, protected corrupt data, mirror recovery, guarded stale restore, duplicate-safe merge, all-day and alarms.');
  }finally{await ctx.close();}
}
const DAY=86400000;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
   if(old){await concurrent(browser,old,false);await benchmark(browser,old,false);}
   await concurrent(browser,current,true);
   await concurrent(browser,current,true,true);
   await benchmark(browser,current,true);
   await reloads(browser);
   await staleEdit(browser);
   await failures(browser);
   for(const lang of ['zh','en'])await backups(browser,lang);
   assert.deepEqual(errors,[]);console.log('PASS no page errors or external requests.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
