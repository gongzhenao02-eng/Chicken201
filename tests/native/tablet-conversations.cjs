// Run after tools/native/build.py. No server or live account required.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.env.COMMUNITY_ROOT||'dku-online/native');
const origin='http://localhost';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:690},locale:'en-US',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e);console.error(e)});
  page.setDefaultTimeout(8000);
  await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin)return route.abort();
    if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<style>body{margin:0}iframe{border:none;width:100%;height:100%}iframe[inert]{display:none}</style>'});
    if(!u.pathname.startsWith('/native/'))return route.abort();
    return route.fulfill({path:path.join(root,u.pathname.slice(8))});
  });
  await page.goto(origin);
  await page.evaluate(()=>{
    localStorage.setItem('dku-social-v3',JSON.stringify({
      msgs:{makers:[['me','Prior project note']],photo:[['me','Current club message']]},
      unread:{makers:true,photo:false},pinned:{makers:true},
      workspaces:{mapping:{assign:{},tasks:[],rooms:['feedback'],posts:{general:[{by:'Alex Lin',text:'Already here',time:'10:10'}]},files:[]}}
    }));
    localStorage.setItem('quad-channels-v1',JSON.stringify({log:{
      'dm-alex':[{id:'1',student:'alex',body:'From Alex'},{student:'me',body:'Reply <example>',reply:'1'}],
      'campus-map':[{student:'me',body:'Map survey'}],
      'orbit-photo':[{student:'me',body:'Legacy club message'}],
      showcase:[{student:'me',body:'Launch review'}]
    },unreadDM:{alex:1}}));
    localStorage.setItem('dku-runway-v1',JSON.stringify({messages:{alex:['Earlier direct message'],gym:['Rally schedule']}}));
    window.requests=[];
    addEventListener('message',e=>{if(e.data?.type==='dku:navigate')requests.push(e.data)});
  });
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dku-social-v3')));
  const show=async (screen,context)=>page.evaluate(async ({screen,context})=>{
   for(const frame of document.querySelectorAll('iframe')){
     frame.inert=true;frame.contentWindow.dispatchEvent(new Event('tablet-pause'));
   }
   let f=document.getElementById(screen);
   if(!f){
     f=document.createElement('iframe');f.id=screen;f.src='/native/community.html?app='+screen;
     const loaded=new Promise(resolve=>f.onload=resolve);
     document.body.append(f);await loaded;
   }
   f.inert=false;f.contentWindow.dispatchEvent(new Event('tablet-resume'));
   if(context)f.contentWindow.postMessage({type:'dku:context',context},location.origin);
  },{screen,context});
  const active=page.frameLocator('iframe:not([inert])');
  const action=(name,id)=>active.locator('[data-action="'+name+'"]'+(id?'[data-id="'+id+'"]':''));
  async function follow(screen,expected){
    await page.waitForFunction(()=>requests.length>0);
    const msg=await page.evaluate(()=>requests.shift());
    assert.equal(msg.screen,screen);
    assert.deepEqual(msg.context,expected);
    await show(msg.screen,msg.context);
  }
  await show('messages');
  await action('thread','quad:dm-alex').click();
  const history=active.locator('.dm-body');
  assert((await history.innerText()).includes('Earlier direct message'));
  assert((await history.innerText()).includes('Reply <example>'));
  assert.equal(await active.locator('.dm-reply-quote').textContent(),'From Alex');
  assert.equal((await state()).unread['quad:dm-alex'],false);
  const compose=active.locator('#chatForm input');
  await compose.fill('Later direct message');
  await compose.press('Enter');
  await action('thread','photo').click();
  assert.match(await history.innerText(),/Legacy club message[\s\S]*Current club message/);
  assert.equal(await action('thread','quad:orbit-photo').count(),0);
  await compose.fill('Unsent club draft');
  await action('dm-filter','Projects').click();
  await action('thread','project:mapping:general').click();
  await follow('projects',{project:'mapping',room:'general'});
  const room=active.locator('.prk-chat');
  await room.getByText('Map survey').waitFor();
  assert.match(await room.innerText(),/Prior project note[\s\S]*Already here/);
  assert.equal((await state()).unread['project:mapping:general'],false);
  assert.equal((await state()).msgs.makers,undefined);
  assert.equal(await action('pr-pin').getAttribute('aria-pressed'),'true');
  await action('pr-pin').click();
  assert.equal((await state()).pinned['project:mapping:general'],false);
  const post=active.locator('#prChat input');
  await post.fill('Unsent map draft');
  await action('pr-view','room:feedback').click();
  await post.fill('Review pins');
  await post.press('Enter');
  await action('pr-inbox').click();
  await follow('messages',{filter:'Projects'});
  const preview=action('thread','project:mapping:feedback');
  await preview.getByText('You: Review pins').waitFor();
  assert.equal(await compose.inputValue(),'Unsent club draft');
  await preview.click();
  await follow('projects',{project:'mapping',room:'feedback'});
  await room.getByText('Review pins').waitFor();
  await action('pr-view','room:general').click();
  assert.equal(await post.inputValue(),'Unsent map draft');
  await show('messages',{chatId:'quad:rally'});
  await active.locator('.dm-head').getByText('Campus Table Tennis').waitFor();
  await show('messages',{chatId:'makers'});
  await follow('projects',{project:'mapping',room:'general'});
  await show('messages',{filter:'Projects'});
  await action('thread','project:rocket:general').click();
  await follow('projects',{project:'rocket',room:'general'});
  await room.getByText('Launch review').waitFor();
  await page.locator('iframe').evaluateAll(frames=>frames.forEach(f=>f.remove()));
  await show('messages');
  await action('thread','quad:dm-alex').click();
  assert.match(await history.innerText(),/Later direct message/);
  assert.equal((await state()).workspaces.mapping.posts.general.filter(p=>p.text==='Map survey').length,1);
  assert.equal((await state()).msgs['quad:dm-alex'].length,4);
  assert.equal((await state()).msgs['quad:events'][0][1],'Friday Rally Club · Rally schedule');
  assert.equal(await action('live-channels').isVisible(),false);
  await compose.fill('Keep this draft');
  await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem('dku-social-v3'));
    state.msgs['quad:dm-alex'].push(['them','Second tab update']);
    localStorage.setItem('dku-social-v3',JSON.stringify(state));
  });
  await history.getByText('Second tab update').waitFor();
  assert.equal(await compose.inputValue(),'Keep this draft');
  await page.locator('iframe:not([inert])').evaluate(f=>{f.dataset.live='true';f.contentWindow.dispatchEvent(new Event('tablet-resume'))});
  await action('live-channels').click();
  await page.waitForFunction(()=>requests.some(m=>m.screen==='journal'&&m.context.path==='channels'));
  assert.deepEqual(errors,[]);
  console.log('PASS local migration, Direct and Clubs history, project handoff, drafts, unread, live link and reload');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
