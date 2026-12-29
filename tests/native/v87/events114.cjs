// CHROME=/path/to/chrome node tests/native/v87/events114.cjs [hub-directory]
// Or run via desk114.py to verify server plans with an isolated in-memory H2.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{randomUUID}=require('node:crypto');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 const base=process.argv[2],server=/^http:\/\/127\.0\.0\.1:\d+$/.test(base);
 const hub=server?path.resolve(__dirname,'../../../dku-online/hub'):path.resolve(base||'dku-online/hub');
 const root=server?base+'/hub/index.html':pathToFileURL(path.join(hub,'index.html')).href;
 try{
  for(const lang of server?['en']:['en','zh']){
   const p=await browser.newPage({viewport:{width:1220,height:840},timezoneId:'America/New_York',offline:!server});
   p.setDefaultTimeout(6500);
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error('JS',e.message);});
   p.on('console',m=>{if(m.type()==='error')console.log('browser',m.text().slice(0,160));});
   p.on('dialog',d=>d.accept());
   const screen=async name=>{
    if(process.env.DKU_SCREENSHOTS)await p.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,'events-'+name+'-'+lang+'.png'),fullPage:true});
   };
   const day=i=>new Date(Date.now()+8*3600000+i*86400000).toISOString().slice(0,10);
   const d=day(1);
   const ctl=k=>p.locator('[data-ev="'+k+'"]').first(),click=k=>ctl(k).click();
   const list=()=>p.locator('.ev-list').waitFor();
   const change=(key,value)=>p.locator('.ev-form [name="'+key+'"]').fill(value);
   const save=()=>p.locator('.ev-form button[type=submit]').click();
   const read=()=>p.evaluate(()=>Hub.agendaSummary114());
   const layout=async(width,height=790)=>{
    await p.setViewportSize({width,height});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
   };
   await p.addInitScript(l=>localStorage.setItem('wj.lang',l),lang);
   if(server){
    // Only run test account setup via a loopback H2 fixture. Route the page
    // assets locally so this also runs with the backend-only test jar.
    await p.route(base+'/**',route=>{
      const key=new URL(route.request().url()).pathname;
      if(!/^\/(hub|design|assets)\//.test(key))return route.continue();
      const file=path.resolve(hub,'..','.'+key);
      if(!file.startsWith(path.dirname(hub)+path.sep)||!fs.existsSync(file))return route.abort();
      return route.fulfill({path:file});
    });
    const user={username:'events-'+randomUUID().slice(0,8),password:randomUUID()};
    const headers=async()=>({'X-CSRF-TOKEN':(await (await p.request.get(base+'/api/me')).json()).csrf});
    assert.equal((await p.request.post(base+'/api/register',{data:{...user,nickname:'Events test'},headers:await headers()})).status(),200);
    assert.equal((await p.request.post(base+'/login',{form:user,headers:await headers()})).status(),204);
   }
   try{
    await p.goto(root+'#events');await list();await click('add');
    const title=lang==='en'?'Volleyball practice':'排球练习';
    await change('title',title);await change('place','Court A');
    await change('start',d+'T16:00');await change('end',d+'T17:15');await save();
    await ctl('edit').waitFor();assert((await p.locator('.ev-detail').innerText()).includes('Court A'));
    await click('alarm');
    await p.waitForSelector('[data-ev=cancelAlarm]');
    const before=await read();
    assert.equal(before.offline,!server);
    const first=before.items.find(x=>x.title===title);
    assert(first&&first.start===d+'T08:00:00.000Z'&&first.remind===d+'T07:45:00.000Z');
    await click('edit');await change('note','A, B; C');await change('end',d+'T17:30');await save();
    await ctl('remove').waitFor();
    assert.equal((await read()).items.find(x=>x.title===title).end,d+'T09:30:00.000Z');
    await click('back');await list();
    const ref=await p.evaluate(({d,lang})=>Hub.addPlan114({title:lang==='zh'?'同伴互评':'Peer feedback',start:d+'T17:00',end:d+'T17:50',place:'AB 205'}),{d,lang});
    assert(ref.href.includes('events?'));
    await p.reload();await list();
    assert.equal(await p.locator('.ev-meta b').count(),2);
    await layout(1250);await screen('desktop');
    for(const w of [320,390,768]){await layout(w);if(w===390)await screen('mobile');}
    await p.locator('.ev-query input').fill(title);
    assert.equal(await p.locator('.ev-item').count(),1);
    await click('detail');await ctl('edit').waitFor();
    const downloading=p.waitForEvent('download');
    await click('export');const ics=fs.readFileSync(await (await downloading).path(),'utf8');
    assert(ics.includes('BEGIN:VALARM')&&ics.includes('A\\, B\\; C')&&ics.includes('LOCATION:Court A'));
    await click('cancelAlarm');await ctl('cancelAlarm').waitFor({state:'hidden'});
    await ctl('edit').waitFor();await click('remove');await list();
    assert(!(await read()).items.some(x=>x.title===title));
    await click('import');
    const raw=ics.replace('BEGIN:VALARM','RRULE:FREQ=WEEKLY;COUNT=4\r\nBEGIN:VALARM')
      .replace('END:VCALENDAR','BEGIN:VEVENT\r\nDTSTART;TZID=America/New_York:20300101T000000\r\nSUMMARY:skip\r\nEND:VEVENT\r\nEND:VCALENDAR');
    await p.locator('input[type=file]').setInputFiles({name:'week.ics',mimeType:'text/calendar',buffer:Buffer.from(raw)});
    await ctl('confirmImport').waitFor();assert.equal(await p.locator('.ev-checklist label').count(),4);
    await click('confirmImport');await list();
    assert((await read()).items.find(x=>x.title===title));
    await click('next');await list();await p.locator('.ev-item').filter({hasText:title}).waitFor();
    await click('add');await change('title','Study');await p.locator('[name=allday]').check();
    await change('start',d);await change('end',d);await save();
    await ctl('edit').waitFor();
    assert.equal((await read()).items.find(x=>x.title==='Study').start,day(0)+'T16:00:00.000Z');
    if(server){
      assert.equal(await p.evaluate(()=>localStorage.getItem('dku.agenda15.guest')),null);
      // H2 is deliberately empty of official events. Supply one synthetic
      // public activity at the browser boundary, never publishing it.
      const fixture={id:901,revision:2,title:'Demo open studio',place:'Demo room',intro_en:'Bring a sketchbook',organizer:'Test group',
        starts_at:d+'T18:00:00+08:00',ends_at:d+'T19:00:00+08:00',saved:false};
      let writes=0;
      await p.route(url=>url.origin===base&&url.pathname.startsWith('/api/events'),route=>{
       const req=route.request();
       const uri=new URL(req.url());
       if(uri.pathname==='/api/events')return route.fulfill({json:[fixture]});
       if(uri.pathname==='/api/events/901')return route.fulfill({json:fixture});
       if(uri.pathname==='/api/events/901/save'&&req.method()==='PUT'){
        assert(req.headers()['x-csrf-token']);fixture.saved=req.postDataJSON().saved;
        writes++;return route.fulfill({status:204});
       }
       return route.abort();
      });
      await p.goto(root+'#events?q=studio');
      await list();await click('detail');await ctl('bookmark').waitFor();
      assert((await p.locator('.ev-detail').innerText()).includes('Bring a sketchbook'));
      assert.equal(await p.locator('a[href="/#event/901"]').count(),1);
      await click('bookmark');
      await p.locator('[data-ev="bookmark"]').filter({hasText:'Remove from saved'}).waitFor();
      assert((await read()).items.some(x=>x.id==='e:901'));await click('bookmark');
      await p.locator('[data-ev="bookmark"]').filter({hasText:'Save to schedule'}).waitFor();
      assert.equal(writes,2);assert(!(await read()).items.some(x=>x.id==='e:901'));
      console.log('PASS mocked activity listing, deep link, details, register link and bookmark contract');
      await p.context().clearCookies();
      const expired=await read();
      assert.equal(expired.items.length,0);assert(expired.offline);
      assert(await p.evaluate(async d=>{
       try{await Hub.addPlan114({title:'No',start:d+'T16:00',end:d+'T17:00'});return false;}catch{return !localStorage.getItem('dku.agenda15.guest');}
      },d));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',server?'server':'offline',lang,'private plan lifecycle, agenda, conflicting times, reminders, ICS import/export, all-day, 320px, cross-zone display');
   }catch(e){
    console.error((await p.locator('#page').innerText()).slice(0,740));await screen('error');throw e;
   }finally{await p.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
