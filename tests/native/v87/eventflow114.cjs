// Run via eventflow114.py, which provisions a temporary loopback Spring/H2 instance.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {randomUUID}=require('node:crypto');
(async()=>{
 const admin=JSON.parse(fs.readFileSync(0,'utf8'));
 const base=process.argv[2];
 assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(base));
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 const root=path.resolve(__dirname,'../../../dku-online'),addr=base+'/hub/index.html#events',errors=[];
 async function actor(name){
  const ctx=await browser.newContext({viewport:{width:1210,height:880}});
  const req=ctx.request;
  async function api(route,method='GET',data,status=200){
   const headers=method==='GET'?{}:{'X-CSRF-TOKEN':(await (await req.get(base+'/api/me')).json()).csrf};
   const r=await req.fetch(base+route,{method,headers,...(route==='/login'?{form:data}:{data})});
   assert.equal(r.status(),status,method+' '+route+' '+(await r.text()).slice(0,100));
   return r.headers()['content-type']?.includes('json')?r.json():null;
  }
  if(name){
   const u=name==='dev'?admin:{username:'ev-'+randomUUID().slice(0,8),password:randomUUID()};
   if(name!=='dev')await api('/api/register','POST',{...u,nickname:'QA '+name});
   await api('/login','POST',u,204);
  }
  return {api,ctx,id:(await api('/api/me')).id};
 }
 async function page(actor,language='en'){
  const p=await actor.ctx.newPage();
  p.setDefaultTimeout(5500);
  p.on('pageerror',e=>errors.push(e.message));
  if(!process.env.DKU_PACKAGED)await p.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.origin!==base)return route.abort();
   if(!/^\/(hub|design|assets)\//.test(u.pathname))return route.continue();
   const file=path.resolve(root,'.'+u.pathname);
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
   return route.fulfill({path:file});
  });
  await p.addInitScript(lang=>localStorage.setItem('wj.lang',lang),language);
  await p.goto(addr);await p.locator('.ev-list').waitFor();
  return p;
 }
 async function screen(p,name){
  if(process.env.DKU_SCREENSHOTS)await p.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,'eventflow-'+name+'.png'),fullPage:true});
 }
 try{
  const [dev,host,student,other,guest]=await Promise.all(['dev','host','student','other',null].map(actor));
  const c=await dev.api('/api/channels','POST',{name:'QA '+randomUUID().slice(0,8),owner:host.id,public:true});
  await host.api('/api/channels/'+c.id+'/manage','POST',{action:'invite',account:student.id});
  const date=new Date(Date.now()+32*3600000).toISOString().slice(0,10);
  const time=h=>date+'T'+h+':00:00+08:00';
  const body={title:'[TEST] Open Studio',starts_at:time(16),ends_at:time(17),place:'CCTE',gate:'East gate',organizer:'Test host',participation:'See host',channel_id:c.id,members_only:false,mode_name:'LIMITED',capacity:3,waitlist:true,intro_zh:'请带上速写本',intro_en:'Bring a sketchbook'};
  const ev=await host.api('/api/events','POST',body),url='/api/events/'+ev.id;
  const priv=await host.api('/api/events','POST',{...body,title:'[TEST] Member critique',members_only:true});
  for(const a of [guest,other,student]){
   const feed=await a.api('/api/events');
   assert(feed.some(x=>x.id===ev.id));
   assert.equal(feed.some(x=>x.id===priv.id),a===student);
   await a.api('/api/events/'+priv.id,'GET',undefined,a===student?200:404);
  }
  console.log('PASS organizer published public and members-only activities, guest and nonmember excluded from member list and direct detail.');
  const key='e:'+ev.id,item='button.ev-item[data-id="'+key+'"]';
  const g=await page(guest);
  assert(!await g.getByText(priv.title).count());
  await g.locator(item).click();
  assert((await g.locator('.ev-detail').innerText()).includes('CCTE · East gate'));
  assert((await g.locator('.ev-seat').innerText()).includes('Guest mode'));
  assert.equal(await g.locator('[data-ev=seatJoin]').count(),0);
  if(await g.evaluate(()=>!!Hub.account115)){
   await g.locator('[data-ev=seatLogin]').click();
   await g.locator('.ex-auth [name=username]').waitFor();
   await g.keyboard.press('Escape');
   assert.equal((await guest.api('/api/me')).id,0);
  }
  await g.locator('[data-ev=copy]').click();
  await g.locator('.ev-form button[type=submit]').click();
  await g.locator('[data-ev=edit]').waitFor();
  assert((await g.evaluate(()=>localStorage.getItem('dku.agenda15.guest'))).includes(body.title));
  console.log('PASS guest copied public event into device schedule.');
  const p=await page(student);
  await p.locator('button.ev-item[data-id="e:'+priv.id+'"]').waitFor();
  await screen(p,'members');
  await p.locator(item).click();
  await p.locator('[data-ev=bookmark]').click();
  await p.locator('[data-ev=bookmark]').filter({hasText:'Remove from saved'}).waitFor();
  await p.locator('[data-ev=alarm]').click();
  await p.locator('[data-ev=cancelAlarm]').waitFor();
  assert.equal((await student.api(url)).seat,'NONE');
  console.log('PASS student saved the actual event and set a reminder without registering.');
  await p.locator('a[href="/#event/'+ev.id+'"]').click();
  await p.locator('.change15 button.primary').first().waitFor();
  assert((await p.locator('body').innerText()).includes(body.title));
  await screen(p,'registration');
  const [response]=await Promise.all([p.waitForResponse(r=>r.url()===base+url+'/enrol'),p.locator('.change15 button.primary').first().click()]);
  assert.equal(response.status(),200);
  assert.equal((await student.api(url)).seat,'IN');
  console.log('PASS deep link resolved to real /#event/ page and registration confirmed.');
  const rescheduled={...body,revision:ev.revision,starts_at:time(17),ends_at:time(18),gate:'West gate',reason:'[TEST] Moved one hour'};
  const changed=await host.api(url,'PUT',rescheduled);
  await host.api(url,'PUT',rescheduled,409);
  await p.goto(addr+'?view=mine');
  await p.locator(item).waitFor();
  const summary=await p.evaluate(()=>Hub.agendaSummary114());
  const plan=summary.items.find(x=>x.id===key);
  assert.equal(Date.parse(plan.start),Date.parse(time(17)));
  assert.equal(Date.parse(plan.remind),Date.parse(time(17))-15*60000);
  assert(!summary.upcoming.some(x=>x.id==='e:'+priv.id));
  await p.locator(item).click();
  await p.locator('[data-ev=cancelAlarm]').waitFor();
  const location=await p.locator('.ev-detail').innerText();
  assert(location.includes('CCTE · West gate')&&!location.includes('East gate'));
  assert(plan.needsConfirmation&&plan.seat==='IN');
  const act=(p,name)=>p.locator('[data-ev=seat'+name+']').click();
  const state=(p,s)=>p.locator('.ev-seat[data-seat="'+s+'"]').waitFor();
  await screen(p,'revised');
  await act(p,'Confirm');
  await p.locator('.ev-seat.ev-green').waitFor();
  assert(!(await p.evaluate(()=>Hub.agendaSummary114())).items.find(x=>x.id===key).needsConfirmation);
  console.log('PASS updated registration confirmed from hub without context switch.');
  console.log('PASS activity detail includes venue and updated entrance, schedule reflects new start and reminder time, stale resubmission rejected.');
  await host.api(url,'PUT',{...rescheduled,revision:changed.revision,cancelled:true,reason:'[TEST] Cancelled'});
  assert((await student.api(url)).cancelled);
  const after=await p.evaluate(()=>Hub.agendaSummary114());
  assert(!after.offline&&!after.items.some(x=>x.id===key));
  await act(p,'Refresh');await p.getByText('Event cancelled',{exact:true}).waitFor();
  assert.equal(await p.locator('[data-ev=seatLeave],[data-ev=seatJoin]').count(),0);
  const memberEvent='/api/events/'+priv.id;
  await student.api(memberEvent+'/save','PUT',{saved:true});
  assert((await p.evaluate(()=>Hub.agendaSummary114())).items.some(x=>x.id==='e:'+priv.id));
  // The next fixtures exercise only the hub and use real API responses.
  const singleBody={...body,title:'[TEST] Campus ceramics',capacity:1};
  const single=await host.api('/api/events','POST',singleBody);
  const eventUrl=addr+'?id='+single.id;
  const seatPath='/api/events/'+single.id;
  const z=await page(other,'zh');
  await p.goto(eventUrl);await z.goto(eventUrl);
  await state(p,'NONE');await state(z,'NONE');
  await act(p,'Join');await act(p,'Back');
  assert.equal((await student.api(seatPath)).seat,'NONE');
  await act(p,'Join');await act(p,'Submit');await state(p,'IN');
  await screen(p,'hub-confirmed');
  // Chinese client still has an earlier availability snapshot. It must
  // explicitly agree to a waitlist instead of silently joining one.
  await act(z,'Join');await act(z,'Submit');
  await z.locator('.ev-seat .ev-warn').waitFor();
  assert.equal((await other.api(seatPath)).seat,'NONE');
  const viewport=async(width,height)=>{
   await z.setViewportSize({width,height});
   assert(await z.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
  };
  await viewport(320,760);await act(z,'Join');await viewport(320,760);
  await screen(z,'zh-confirm-waitlist');
  await act(z,'Submit');await state(z,'WAIT');
  assert.equal((await other.api(seatPath)).seat,'WAIT');
  await viewport(390,844);await screen(z,'zh-waitlisted');
  await act(z,'Leave');await act(z,'Submit');await state(z,'LEFT');
  await act(z,'Join');await act(z,'Submit');await state(z,'WAIT');
  await z.locator('[data-ev=back]').click();
  await z.locator('select[name=kind]').selectOption('waitlist');
  const listed=z.locator('.ev-item[data-id="e:'+single.id+'"]');
  assert.equal(await z.locator('button.ev-item').count(),1);
  await listed.click();await state(z,'WAIT');
  await act(z,'Leave');
  await act(p,'Leave');await act(p,'Submit');await state(p,'LEFT');
  assert.equal((await other.api(seatPath)).seat,'IN');
  await act(z,'Submit');await state(z,'IN');
  assert.equal((await other.api(seatPath)).seat,'IN');
  assert((await z.locator('.ev-seat .ev-warn').innerText()).includes('已更新'));
  await screen(z,'zh-promoted');
  console.log('PASS hub registration, confirmation back, waiting, withdrawal, filter, promotion and stale withdrawal protection in English and Chinese, including 320px.');
  const revised={...singleBody,revision:single.revision,starts_at:time(18),ends_at:time(19),gate:'Gate C',reason:'[TEST] Room change'};
  const revision=await host.api(seatPath,'PUT',revised);
  await act(z,'Refresh');
  await z.locator('[data-ev=seatConfirm]').waitFor();
  await z.locator('[data-ev=back]').click();
  await z.locator('select[name=kind]').selectOption('review');
  assert.equal(await z.locator('button.ev-item').count(),1);
  await listed.click();
  await act(z,'Confirm');await z.locator('.ev-seat.ev-green').waitFor();
  await act(z,'Leave');await act(z,'Submit');await state(z,'LEFT');
  // Correct the event on the server between preflight and commit. The server
  // must reject the stale revision and the hub must fetch the correction.
  await p.goto(addr+'?view=campus&kind=limited');
  await p.locator('button.ev-item[data-id="e:'+single.id+'"]').click();
  await state(p,'LEFT');
  await act(p,'Join');
  await p.route(base+seatPath+'/enrol',async route=>{
   await host.api(seatPath,'PUT',{...revised,revision:revision.revision,gate:'Gate D',reason:'[TEST] Entrance change'});
   await route.fallback();
  },{times:1});
  const [race]=await Promise.all([p.waitForResponse(r=>r.url()===base+seatPath+'/enrol'),act(p,'Submit')]);
  assert.equal(race.status(),409);
  await p.locator('.ev-seat .ev-warn').waitFor();
  assert((await p.locator('.ev-detail').innerText()).includes('Gate D'));
  assert.equal((await student.api(seatPath)).seat,'LEFT');
  console.log('PASS organiser correction between preflight and write returns 409, refreshes entrance, leaves no registration.');
  const noQueue=await host.api('/api/events','POST',{...singleBody,title:'[TEST] Limited',waitlist:false});
  await student.api('/api/events/'+noQueue.id+'/enrol','POST',{action:'join',revision:noQueue.revision,clientId:randomUUID()});
  const closed=await host.api('/api/events','POST',{...body,title:'[TEST] Closed',deadline:new Date(Date.now()-60000).toISOString()});
  const walk=await host.api('/api/events','POST',{...body,title:'[TEST] Walk in',mode_name:'DROPIN'});
  const external=await host.api('/api/events','POST',{...body,title:'[TEST] External',mode_name:'EXTERNAL',signup_url:'https://example.org/test'});
  for(const [fixture,label] of [[noQueue,'名额已满'],[closed,'报名已截止'],[walk,'直接参加'],[external,'外部平台']]){
   await z.goto(addr+'?id='+fixture.id);
   await z.locator('.ev-seat').filter({hasText:label}).waitFor();
   assert.equal(await z.locator('[data-ev=seatJoin]').count(),0);
  }
  assert.equal(await z.locator('a[href="https://example.org/test"][rel~="noreferrer"]').count(),1);
  console.log('PASS full without queue, expired deadline, drop-in, external link and review filter.');
  await z.goto(eventUrl);await state(z,'LEFT');
  await act(z,'Join');await other.ctx.clearCookies();await act(z,'Submit');
  await z.locator('[data-ev=refresh]').waitFor();
  assert.equal(await z.locator('.ev-seat').count(),0);
  assert.equal(await z.evaluate(()=>localStorage.getItem('dku.agenda15.guest')),null);
  console.log('PASS expired account blocks enrolment without falling back to guest.');
  await host.api('/api/channels/'+c.id+'/manage','POST',{action:'remove',account:student.id,reason:'[TEST] membership end'});
  await student.api(memberEvent,'GET',undefined,404);
  const afterRemoval=await p.evaluate(()=>Hub.agendaSummary114());
  assert(!afterRemoval.offline&&!afterRemoval.items.some(x=>x.id==='e:'+priv.id));
  await act(p,'Join');
  const [denied]=await Promise.all([p.waitForResponse(r=>r.url()===base+seatPath+'/enrol'),act(p,'Submit')]);
  assert.equal(denied.status(),403);
  await p.locator('.ev-seat .ev-warn').filter({hasText:'cannot register'}).waitFor();
  assert.equal((await student.api(seatPath)).seat,'LEFT');
  console.log('PASS enrolment denied for removed channel member, no fabricated success.');
  console.log('PASS loss of membership hides the previously saved private event from both agenda and direct links.');
  assert.deepEqual(errors,[]);
  console.log('PASS cancelled event removed from upcoming schedule, no JS errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
