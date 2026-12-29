// Start with eventflow114.py <server-jar> tests/native/v87/community116.cjs.
// Set DKU_PACKAGED=1 to use the actual served Web files in a complete JAR.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {randomUUID}=require('node:crypto');
const {chromium}=require('playwright');
const base=process.argv[2],root=path.resolve(__dirname,'../../../dku-online');
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
const admin=JSON.parse(fs.readFileSync(0,'utf8')),errors=[];
async function actor(browser,name){
 const ctx=await browser.newContext({viewport:{width:1190,height:850}});
 const api=ctx.request;
 let csrf=(await (await api.get(base+'/api/me')).json()).csrf;
 async function post(url,data,status=200){
  const r=await api.post(base+'/api/'+url,{data,headers:{'X-CSRF-TOKEN':csrf}});
  assert.equal(r.status(),status,url+' '+r.status());
  return r.headers()['content-type']?.includes('json')?r.json():null;
 }
 if(name){
  const u=name==='dev'?admin:{username:'co-'+randomUUID().slice(0,8),password:randomUUID()};
  if(name!=='dev')await post('register',{...u,nickname:name});
  const login=await api.post(base+'/login',{form:u,headers:{'X-CSRF-TOKEN':csrf}});
  assert.equal(login.status(),204);
 }
 const me=await (await api.get(base+'/api/me')).json();
 csrf=me.csrf;
 const get=(path,headers={})=>api.get(base+'/api/exchange?account='+me.id+path,{headers});
 async function page(hash,lang='en'){
  const p=await ctx.newPage();
  p.setDefaultTimeout(14500);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  if(!process.env.DKU_PACKAGED)await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!==base)return r.abort();
   if(!/^\/(hub|design|assets|native\/gallery)\//.test(u.pathname))return r.continue();
   const file=path.resolve(root,'.'+u.pathname);
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort();
   return r.fulfill({path:file});
  });
  await p.goto(base+'/hub/index.html?lang='+lang+'#commons'+hash);
  await p.waitForSelector(hash.includes('id=')?'.ex-thread':hash.includes('compose=')?'.ex-form':'.ex-list > *');
  return p;
 }
 return {ctx,post,get,api,page,csrf,id:me.id};
}
async function flow(browser){
 const [admin,author,peer,guest]=await Promise.all(['dev','Quinn','Emery',null].map(x=>actor(browser,x)));
 async function channel(visible){
  const c=await admin.post('channels',{name:visible?'Campus questions':'Study partners',owner:admin.id,public:visible});
  for(const person of [author,peer])await admin.post('channels/'+c.id+'/manage',{action:'invite',account:person.id});
  const rid=c.rooms.find(x=>x.kind==='TOPIC').id;
  const send=(a,data)=>a.post('rooms/'+rid+'/entries',{account:a.id,expectedPublic:visible,channelPublic:visible,clientId:randomUUID(),...data});
  const question=(title,topic='STUDY')=>send(author,{title,topic,question:true,body:'Exchange question • '+title});
  const reply=(id,text)=>send(peer,{parent:id,body:text});
  return {c,rid,question,reply};
 }
 const open=await channel(true),privateRoom=await channel(false);
 const q=await open.question('Library discussion'),secret=await privateRoom.question('Private essay');
 const thread='&id='+q.id;
 const r1=await open.reply(q.id,'First reply');
 const initial=await author.get(thread);
 assert.equal(initial.status(),200);
 const known={'If-None-Match':initial.headers().etag,'X-DKU-Replies':r1.id+'.0'};
 const cache=await author.get(thread,known);
 assert.equal(cache.status(),304);
 assert.equal((await cache.body()).length,0);
 assert.match(cache.headers()['cache-control'],/no-store/);
 const board=await guest.get('&q=library');
 assert.equal(board.status(),200);
 assert.deepEqual((await board.json()).posts.map(p=>p.id),[q.id]);
 assert.equal((await guest.get('&id='+secret.id)).status(),404);
 assert.equal((await guest.api.get(base+'/api/exchange?account='+author.id)).status(),409);
 const r2=await open.reply(q.id,'Second reply');
 const delta=await author.get(thread,known);
 assert.equal(delta.status(),200);
 const rows=(await delta.json()).replies;
 assert.equal(rows[0].body,undefined);
 assert.equal(rows[1].body,'Second reply');
 await peer.post('entries/'+r1.id+'/action',{action:'edit',body:'First reply edited'});
 assert.equal((await (await author.get(thread,known)).json()).replies[0].body,'First reply edited');
 console.log('PASS real API, conditional 304, incremental text after append and edit, private room and account rejection.');
 const capture=async(p,file,width)=>{
  await p.setViewportSize({width,height:860});
  await p.evaluate(()=>document.fonts.ready);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),file+' overflow');
  if(process.env.DKU_SCREENSHOTS)await p.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,file+'.png')});
 };
 const p=await author.page('?id='+q.id),input=p.locator('.ex-answer textarea');
 const draft='Draft in progress • 讨论校园里的植物',key='dku.reply116.'+author.id+'.'+q.id;
 await input.fill(draft);
 assert.equal(await p.evaluate(k=>JSON.parse(sessionStorage.getItem(k)).body,key),draft);
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
 await p.reload();await input.waitFor();assert.equal(await input.inputValue(),draft);
 const reads=[],meChecks=[];
 p.on('request',r=>{
  const path=new URL(r.url()).pathname;
  if(path==='/api/exchange')reads.push(r.headers());
  if(path==='/api/me')meChecks.push(path);
 });
 await input.focus();
 const field=await input.elementHandle();
 const third=await open.reply(q.id,'Third answer');
 await p.locator('[data-reply="'+third.id+'"]').waitFor();
 assert.ok(await field.evaluate(el=>document.activeElement===el));
 assert.equal(await input.inputValue(),draft);
 assert.equal(reads.length,1);assert.equal(meChecks.length,0);
 assert.ok(reads[0]['if-none-match']);assert.ok(reads[0]['x-dku-replies'].includes(r2.id+'.0'));
 await capture(p,'community-live-en-1190',1190);
 const response=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/exchange'&&r.status()===304);
 await p.click('[data-ex=check]');await response;
 await p.context().setOffline(true);
 await p.waitForSelector('.ex-live .bad');
 const start=reads.length;
 await p.waitForTimeout(4300);assert.equal(reads.length,start);
 const catchup=await open.reply(q.id,'When you get back online');
 await p.context().setOffline(false);
 await p.locator('[data-reply="'+catchup.id+'"]').waitFor();
 assert.equal(start+1,reads.length);
 const hide=h=>p.evaluate(hidden=>{
  if(hidden)Object.defineProperty(document,'hidden',{value:true,configurable:true});
  else delete document.hidden;
  document.dispatchEvent(new Event('visibilitychange'));
 },h);
 await hide(true);await p.waitForTimeout(4300);assert.equal(start+1,reads.length);
 const wake=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/exchange');await hide(false);await wake;
 assert.equal(start+2,reads.length);
 assert.equal(await input.inputValue(),draft);
 await p.click('.ex-answer [type=submit]');
 assert.match(await p.locator('.ex-replies .focus').innerText(),/Draft in progress/);
 assert.equal(await p.evaluate(k=>sessionStorage.getItem(k),key),null);
 await p.close();
 console.log('PASS live reply delta preserves focus and session draft across reload, no duplicate auth requests, offline and hidden pause (zero checks for 4.3 s each), exactly one on resume, draft cleared on success.');
 const boardPage=await guest.page('?topic=ITEMS','zh');
 const lost=await open.question('图书馆遗失书包','LOST'),found=await open.question('拾到一串钥匙','FOUND');
 await open.reply(lost.id,'Please check the front desk.');
 await boardPage.waitForSelector('[data-row="'+lost.id+'"] .ex-jump');
 await boardPage.waitForSelector('[data-row="'+found.id+'"]');
 assert.equal(await boardPage.locator('.ex-post').count(),2);
 for(const w of [320,375])await capture(boardPage,'community-live-zh-'+w,w);
 await boardPage.click('[data-row="'+lost.id+'"] .ex-jump');
 await boardPage.waitForSelector('.ex-replies .focus');await boardPage.close();
 const writer=await author.page('?compose=1','zh');
 await writer.fill('[name=headline]','校园合作');
 await writer.fill('[name=body]',draft);
 await writer.selectOption('[name=room]',String(privateRoom.rid));
 await writer.click('.ex-form [type=submit]');
 await writer.waitForSelector('.ex-auth[open]');
 const privateP=await author.page('?id='+secret.id);
 const stale=(await author.get('&id='+secret.id)).headers().etag;
 await author.post('channels/'+privateRoom.c.id+'/leave',{});
 assert.equal((await author.get('&id='+secret.id,{'If-None-Match':stale})).status(),404);
 await privateP.waitForSelector('.ex-page [role=alert]');
 assert.doesNotMatch(await privateP.locator('body').innerText(),/Private essay/);await privateP.close();
 console.log('PASS Chinese live lost and found with latest-reply jump at 320/375 px, membership removal invalidates private thread even with unchanged validator.');
 await writer.waitForSelector('.ex-auth[open]',{state:'hidden'});
 assert.equal(await writer.inputValue('[name=body]'),draft);
 assert.equal(await writer.inputValue('[name=room]'),'');
 assert.doesNotMatch(await writer.locator('.ex-page').textContent(),/Study partners/);
 await writer.close();
 console.log('PASS revoked destination closes preview and unselects permission scope without losing editor text.');
 let last;
 for(let i=1;i<=104;i++)last=await open.reply(q.id,'Answer '+i+' • '+'dormitory '.repeat(45));
 await author.post('entries/'+q.id+'/action',{action:'accept',answer:last.id});
 const a=await author.page('?id='+q.id,'en');
 assert.equal(await a.locator('[data-reply]').count(),50);
 await a.click('.ex-paging a[href*="after="]');
 await a.waitForSelector('.ex-paging a[href*="before="]');
 assert.equal(await a.locator('[data-reply]').count(),50);
 await a.click('.ex-shortcuts a[href*="reply='+last.id+'"]');
 await a.waitForSelector('.ex-replies .focus .ex-done');
 assert.equal(await a.locator('.ex-replies .focus').getAttribute('data-reply'),String(last.id));
 await capture(a,'community-answer-en-320',320);await a.close();
 const batch=await author.get(thread+'&tail=1'),full=(await batch.body()).length;
 const hints={'If-None-Match':batch.headers().etag,'X-DKU-Replies':(await batch.json()).replies.map(r=>r.id+'.'+r.edit_count).join(',')};
 const t0=Date.now();
 const quiet=await Promise.all(Array.from({length:16},()=>author.get(thread+'&tail=1',hints)));
 const ms=Date.now()-t0;
 for(const resp of quiet){assert.equal(resp.status(),304);assert.equal((await resp.body()).length,0);}
 await open.reply(q.id,'After the long thread');
 const thin=await author.get(thread+'&tail=1',hints);
 const reduced=(await thin.body()).length;
 assert.equal((await thin.json()).replies.filter(r=>r.body).length,1);assert.ok(reduced<full*.6);
 console.log('PASS 109 replies, next page, deep link accepted #109, 16 parallel validators in '+ms+'ms with zero payload, 50-row slice '+full+' bytes vs '+reduced+' bytes after one new reply.');
 const blocked=await author.api.put(base+'/api/blocks/'+peer.id,{headers:{'X-CSRF-TOKEN':author.csrf},data:{blocked:true}});
 assert.ok(blocked.ok());
 const filtered=await (await author.get(thread+'&reply='+last.id,hints)).json();
 assert.ok(!filtered.thread.accepted_id);assert.ok(filtered.thread.has_accepted);
 assert.ok(filtered.replies.every(r=>r.author_id!==peer.id));
 for(let i=0;i<42;i++)await open.question('Open question '+i);
 const longBoard=await guest.page('','en');
 assert.equal(await longBoard.locator('.ex-post').count(),40);
 const first=await longBoard.locator('.ex-post').evaluateAll(nodes=>nodes.map(n=>n.dataset.row));
 await longBoard.click('.ex-more a[href*="before="]');
 await longBoard.getByText('Newest posts',{exact:true}).waitFor();
 const next=await longBoard.locator('.ex-post').evaluateAll(nodes=>nodes.map(n=>n.dataset.row));
 assert.ok(next.length>=4&&next.every(id=>!first.includes(id)));
 let offRoute=0;
 await longBoard.click('.ex-hero a[href="#forums"]');
 await longBoard.waitForSelector('.ex-list',{state:'detached'});
 longBoard.on('request',r=>{if(new URL(r.url()).pathname==='/api/exchange')offRoute++;});
 await longBoard.waitForTimeout(6200);assert.equal(offRoute,0);await longBoard.close();
 console.log('PASS blocked replies and hidden accepted answer are excluded, 40-post board keyset without overlap, zero old view checks after navigation.');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{await flow(browser);assert.deepEqual(errors,[]);}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
