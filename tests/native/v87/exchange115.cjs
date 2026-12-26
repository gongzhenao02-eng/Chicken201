// Run through eventflow114.py with an empty temporary H2 store, or pass
// the path to a standalone hub directory to run just the file:// cases.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{randomUUID}=require('node:crypto');
const {chromium}=require('playwright');
const base=process.argv[2],server=/^http:\/\/127\.0\.0\.1:\d+$/.test(base);
const root=server?path.resolve(__dirname,'../../../dku-online'):path.resolve(base,'..');
const file=pathToFileURL(path.join(root,'hub/index.html')).href;
const staticURL=base+'/hub/index.html',errors=[];
const title='图书馆 · 周三线性代数复习 | Linear algebra study group';
const body='从特征向量到矩阵对角化，欢迎带一道题来讨论。\nBring a question on eigenvectors or diagonalization.';
const reply='我会带几道关于重根的例题。 I can bring some examples with repeated roots.';
const privacy='仅限工作组 · Committee draft';
const width=async(p,w)=>{
 await p.setViewportSize({width:w,height:880});
 await p.evaluate(()=>document.fonts.ready);
 const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 assert(overflow<=1,p.url().split('#').at(-1)+' '+w+'px overflow '+overflow);
};
async function screen(p,key,lang){
 if(!process.env.DKU_SCREENSHOTS)return;
 await p.evaluate(()=>scrollTo(0,0));
 await p.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,'exchange-'+key+'-'+lang+'.png'),fullPage:true});
}
async function watch(p,lang){
 p.setDefaultTimeout(5500);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('dialog',d=>d.accept());
 await p.addInitScript(lang=>localStorage.setItem('wj.lang',lang),lang);
}
async function offline(browser,lang){
 const p=await browser.newPage();
 await watch(p,lang);
 const external=[];
 p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(new URL(r.url()).pathname);});
 await p.goto(file+'?lang='+lang+'#commons');
 await p.waitForSelector('.ex-samples a');
 assert.equal(await p.locator('.ex-samples a').count(),6);
 assert.equal(await p.locator('#ex-account').count(),0);
 assert.equal(await p.locator('.ex-hero h1').innerText(),lang==='zh'?'校园互助':'Campus exchange');
 await p.waitForFunction(()=>document.querySelector('.ex-hero img').naturalWidth>0);
 for(const w of [320,375,540,680,910,1075,1076,1100,1170,1171,1340])await width(p,w);
 await screen(p,'templates',lang);
 await p.click('.ex-samples [href*="topic=STUDY"]');
 await p.selectOption('.ex-form [name=place]','place:library');
 await p.fill('.ex-form [name=headline]',title);
 await p.fill('.ex-form [name=body]',body);
 assert.equal(await p.locator('.ex-form [type=submit], [data-ex=send], [name=room]').count(),0);
 await p.click('[data-ex=draft]');
 await p.click('.ex-back');
 await p.click('[href*="compose=draft"]');
 await p.waitForSelector('.ex-form');
 for(const [name,val] of Object.entries({headline:title,body,topic:'STUDY',place:'place:library'}))
   assert.equal(await p.inputValue('.ex-form [name='+name+']'),val);
 await width(p,320);
 await width(p,375);
 await screen(p,'draft',lang);
 await p.click('[data-ex=erase]');
 assert.equal(await p.evaluate(()=>localStorage.getItem('dku.exchange115.guest')),null);
 assert.deepEqual(external,[]);
 await p.close();
 console.log('PASS '+lang+' standalone, six templates, local draft restoration and deletion, no publish or external requests, widths 320–1340.');
}
async function actor(browser,name){
 const ctx=await browser.newContext({viewport:{width:1340,height:880}});
 const req=ctx.request;
 async function api(url,method='GET',data,status=200){
  const headers=method==='GET'?{}:{'X-CSRF-TOKEN':(await (await req.get(base+'/api/me')).json()).csrf};
  const r=await req.fetch(base+url,{method,headers,...(url==='/login'?{form:data}:{data})});
  assert.equal(r.status(),status,method+' '+url+' returned '+r.status());
  return r.headers()['content-type']?.includes('json')?r.json():null;
 }
 if(name){
  const u=name==='dev'?JSON.parse(fs.readFileSync(0,'utf8')):{username:'ex-'+randomUUID().slice(0,8),password:randomUUID()};
  if(name!=='dev')await api('/api/register','POST',{...u,nickname:name});
  await api('/login','POST',u,204);
 }
 async function page(lang){
  const p=await ctx.newPage();
  await watch(p,lang);
  await p.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.origin!==base)return route.abort();
   if(process.env.DKU_PACKAGED==='1'||!/^\/(hub|design|assets|native\/gallery)\//.test(u.pathname))return route.continue();
   const file=path.resolve(root,'.'+u.pathname);
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
   return route.fulfill({path:file});
  });
  await p.goto(staticURL+'?lang='+lang+'#commons');
  await p.waitForSelector('.ex-list > *');
  await p.waitForFunction(()=>document.querySelector('.ex-hero img').naturalWidth>0);
  return p;
 }
 return {api,page,id:(await api('/api/me')).id};
}
async function setup(p,username,password,register){
 await p.click('#ex-account');
 if(register){
  await p.click('[data-ex=toggle]');
  await p.fill('.ex-auth [name=nickname]','Kai');
 }
 await p.fill('.ex-auth [name=username]',username);
 await p.fill('.ex-auth [name=password]',password);
 await Promise.all([p.waitForEvent('domcontentloaded'),p.click('.ex-auth [type=submit]')]);
 await p.waitForFunction(()=>window.Hub?.me?.id>0);
}
async function post(p,rid,name,publicPost){
 await p.click('.ex-hero-actions [href*="compose=1"]');
 await p.selectOption('.ex-form [name=room]',String(rid));
 await p.selectOption('.ex-form [name=topic]','STUDY');
 await p.selectOption('.ex-form [name=place]','place:library');
 await p.fill('.ex-form [name=headline]',name);
 await p.fill('.ex-form [name=body]',body);
 await p.click('.ex-form [type=submit]');
 assert.match(await p.innerText('.ex-auth[open] b'),publicPost?/Public|公开/:/Channel members|仅频道成员/);
 await p.click('[data-ex=cancel]');
 await p.click('.ex-form [type=submit]');
 const [r]=await Promise.all([p.waitForResponse(r=>r.url().endsWith('/rooms/'+rid+'/entries')),p.click('[data-ex=send]')]);
 assert.equal(r.status(),200);
 await p.waitForSelector('.ex-thread');
 assert.equal(await p.innerText('.ex-thread h1'),name);
 const {id}=await r.json();
 assert.equal(Number(new URLSearchParams(p.url().split('#commons?')[1]).get('id')),id);
 return {id,data:r.request().postDataJSON()};
}
async function online(browser){
 const [dev,owner,respondent,guest]=await Promise.all(['dev',null,'Lin',null].map(n=>actor(browser,n)));
 const channel=async(name,visible)=>{
  const c=await dev.api('/api/channels','POST',{name,owner:dev.id,public:visible});
  return {id:c.id,rid:c.rooms.find(x=>x.kind==='TOPIC').id};
 };
 const pub=await channel('Campus exchange · 校园互助',true);
 const priv=await channel('Study circle · 研习社',false);
 const p=await owner.page('en'),user='study-'+randomUUID().slice(0,8),password=randomUUID();
 await setup(p,user,password,true);
 const id=(await owner.api('/api/me')).id;
 assert(id>0);
 await p.click('.ex-channel [data-ex=join]');
 await p.waitForSelector('.ex-channel small');
 await dev.api('/api/channels/'+priv.id+'/manage','POST',{action:'invite',account:id});
 assert((await owner.api('/api/channels/'+pub.id)).joined);
 console.log('PASS guest registered via UI with a separate account, signed in and joined the public channel.');
 const q=await post(p,pub.rid,title,true);
 const thread='/api/entries/'+q.id,send='/api/rooms/'+pub.rid+'/entries';
 assert.equal((await owner.api(send,'POST',q.data)).id,q.id);
 await owner.api(send,'POST',{...q.data,clientId:randomUUID(),account:respondent.id},409);
 await owner.api(send,'POST',{...q.data,clientId:randomUUID(),expectedPublic:false},409);
 await owner.api(send,'POST',{...q.data,clientId:randomUUID(),topic:'UNKNOWN'},400);
 const row=await guest.api(thread);
 assert.equal(row.topic_tag,'STUDY');assert.equal(row.place_id,'place:library');
 await p.click('.ex-back');
 await p.waitForSelector('.ex-list .ex-post');
 const secret=await post(p,priv.rid,privacy,false);
 for(const other of [guest,respondent]){
  await other.api('/api/entries/'+secret.id,'GET',undefined,404);
  assert(!(await other.api('/api/rooms')).some(x=>x.id===priv.rid));
  assert.deepEqual((await other.api('/api/discussions?questionsOnly=1&filter=open&topic=STUDY&place=place%3Alibrary&q=group')).map(x=>x.id),[q.id]);
  assert.deepEqual(await other.api('/api/discussions?questionsOnly=1&filter=open&q=Committee'),[]);
 }
 const g=await guest.page('zh');
 assert.equal(await g.locator('.ex-post').count(),1);
 await g.goto(staticURL+'?lang=zh#commons?id='+secret.id);
 await g.waitForSelector('.ex-page [role=alert]');
 assert(!(await g.innerText('body')).includes(privacy));
 console.log('PASS public and private post previews, replay-safe creation, stale identity/audience and invalid topic rejected, private topics absent from guest/non-member search and detail.');
 const b=await respondent.page('zh');
 await b.click('.ex-picks [data-topic=STUDY]');
 await b.waitForSelector('[data-topic=STUDY][aria-pressed=true]');
 await b.selectOption('.ex-tools [name=place]','place:library');
 await b.waitForURL(/place=place%3Alibrary/);
 await b.waitForSelector('.ex-tools [name=place] option[value="place:library"][selected]',{state:'attached'});
 await b.fill('.ex-tools [name=q]','复习');
 await b.click('.ex-tools [type=submit]');
 await b.waitForURL(/q=%/);
 // Wait for the new route's form before checking its results. The hash may
 // change one task before the old route's DOM is detached.
 await b.waitForSelector('.ex-tools [name=q][value="复习"]');
 await b.waitForSelector('.ex-post');
 assert.equal(await b.locator('.ex-post').count(),1);
 assert.match(await b.getAttribute('.ex-post .ex-loc','href'),/#atlas\?to=place%3Alibrary/);
 await b.click('.ex-open');
 await b.click('.ex-thread [data-ex=join]');
 await b.fill('.ex-answer textarea',reply);
 await b.click('[data-ex=save]');
 await b.waitForFunction(()=>document.querySelector('[data-ex=save]')?.textContent.includes('取消收藏'));
 assert.equal(await b.inputValue('.ex-answer textarea'),reply);
 await b.click('.ex-answer [type=submit]');
 await b.waitForSelector('.ex-replies .focus');
 const answer=(await owner.api(thread)).replies[0];
 assert.equal(answer.body,reply);
 assert((await owner.api('/api/discussions?filter=replies')).some(x=>x.id===answer.id));
 assert.deepEqual((await respondent.api('/api/discussions?filter=saved&questionsOnly=1')).map(x=>x.id),[q.id]);
 await respondent.api(thread+'/action','POST',{action:'resolve',value:true},403);
 await respondent.api(thread+'/action','POST',{action:'accept',answer:answer.id},403);
 console.log('PASS filtered search and map link, member join from thread, unsent reply kept across save, real reply sent and located in author inbox; non-author cannot resolve or accept.');
 await p.goto(staticURL+'?lang=en#commons?id='+q.id);
 await p.click('[data-ex=accept]');
 await p.waitForSelector('.ex-replies .ex-done');
 assert.equal((await owner.api(thread)).accepted_id,answer.id);
 await owner.api(thread+'/action','POST',{action:'resolve',value:true},409);
 for(const [page,lang] of [[p,'en'],[b,'zh']]){
  if(page===b)await page.reload();
  await page.waitForSelector('.ex-replies .ex-done');
  for(const w of [320,375,540,680,910,1075,1076,1100,1170,1171,1340]){
   await width(page,w);
   if(w===375||w===1340)await screen(page,'answer-'+w,lang);
  }
  await page.click('.ex-back');
  await page.click('[data-tab=solved]');
  await page.waitForSelector('.ex-post .ex-done');
  assert.equal(await page.locator('.ex-post').count(),1);
  for(const w of [320,375,540,680,910,1075,1076,1100,1170,1171,1340]){
   await width(page,w);
   if(w===375||w===1340)await screen(page,'board-'+w,lang);
  }
 }
 await p.click('.ex-open');
 await p.click('[data-ex=accept]');
 await p.waitForSelector('[data-ex=resolve]');
 await p.click('[data-ex=resolve]');
 await p.waitForSelector('.ex-thread .ex-done');
 assert.equal((await owner.api(thread)).resolved,true);
 await p.click('[data-ex=resolve]');
 await p.waitForSelector('.ex-thread .ex-done',{state:'detached'});
 await p.waitForSelector('[data-ex=resolve]');
 assert.equal((await owner.api(thread)).resolved,false);
 await p.click('[data-ex=withdraw]');
 await p.waitForSelector('.ex-post');
 await guest.api(thread,'GET',undefined,410);
 console.log('PASS bilingual board and accepted answer, widths 320–1340, undo, manual resolution/reopen, withdrawal.');
 const connected=await owner.page('zh');
 await connected.waitForSelector('.ex-post');
 assert((await connected.innerText('body')).includes(privacy));
 await p.click('#ex-account');
 await Promise.all([p.waitForEvent('domcontentloaded'),p.click('.ex-auth [type=submit]')]);
 await p.waitForSelector('.ex-list > *');
 assert.equal((await owner.api('/api/me')).id,0);
 assert(!(await p.innerText('body')).includes(privacy));
 await connected.waitForFunction(()=>window.Hub?.me?.id===0);
 await connected.waitForSelector('.ex-list > *');
 assert(!(await connected.innerText('body')).includes(privacy));
 await setup(p,user,password,false);
 await p.waitForSelector('.ex-post');
 assert.equal((await owner.api('/api/me')).id,id);
 assert((await p.innerText('body')).includes(privacy));
 await connected.waitForSelector('.ex-post');
 assert((await connected.innerText('body')).includes(privacy));
 await owner.api('/api/channels/'+priv.id+'/leave','POST');
 await owner.api('/api/entries/'+secret.id,'GET',undefined,404);
 await p.reload();
 await p.waitForSelector('.ex-list > *');
 assert(!(await p.innerText('body')).includes(privacy));
 console.log('PASS sign-out clears members-only UI across tabs, sign-in restores authorized feed, channel departure removes access.');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  if(server)await online(browser);
  if(!server||process.env.DKU_PACKAGED!=='1')for(const lang of ['zh','en'])await offline(browser,lang);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
