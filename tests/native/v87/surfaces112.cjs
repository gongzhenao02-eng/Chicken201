const {chromium}=require("playwright");
const path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
const dest=process.argv[2]||'portable', web=dest.startsWith('http'),base=web?dest:pathToFileURL(path.resolve(dest)+'/').href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 const errors=[];
 try {
 const p=await b.newPage({viewport:{width:1180,height:760},offline:!web,locale:'zh-CN'});
 p.on('pageerror',e=>errors.push(e.stack.slice(0,210)));
 p.on('console',m=>{if(m.type()==='error'&&!/status of (401|403)/.test(m.text()))errors.push(m.text().slice(0,185))});
 p.setDefaultTimeout(23000);
 const audit=async id=>{
  await p.waitForTimeout(180);
  const {t,cn,lang}=await p.evaluate(()=>{
   const t=document.body.innerText.trim(),all=[document.title,...t.split('\n'),...[...document.querySelectorAll('option,[aria-label],[title],[placeholder]')].filter(el=>!el.closest('[data-locale112],.wj-gate,[data-user-text]')).map(n=>n.tagName==='OPTION'?n.textContent:n.title||n.placeholder||n.getAttribute('aria-label')).filter(Boolean)];
   return {t:t.slice(0,60).replaceAll('\n',' '),lang:document.documentElement.lang,cn:[...new Set(all.filter(s=>/\p{Script=Han}/u.test(s)&&!['中文','简体中文'].includes(s.trim())))]}
  });
  console.log(id,lang,t,'Han',cn.length,JSON.stringify(cn.slice(0,11)).slice(0,240));
  if(lang!=='en')errors.push(id+' lang '+lang);
  if(cn.length)errors.push(id+' '+JSON.stringify(cn.slice(0,8)).slice(0,190));
 };
 if(web){
  await p.goto(base); await p.locator('dialog.welcome112[open]').waitFor();
  await p.locator('button[data-lang=en]').click();await audit('journal');
  await p.reload();await p.locator('dialog.welcome112[open] button[data-lang=en][aria-pressed=true]').click();
 }else{
  await p.goto(base+'hub/index.html?lang=en#home');
 }
 await p.goto(base+'native/lab/index.html');await p.locator('#loading').waitFor({state:'hidden'});
 for(const key of ['style','motion','surface','debug']){
   await p.locator('[data-tab='+key+']').click();await audit('lab '+key);
 }
 await p.locator('#save').click();await audit('lab presets');await p.locator('#close').click();
 await p.setViewportSize({width:375,height:735});
 const sw=p.locator('[data-locale112]');await sw.click();assert.match(await p.locator('.brand').innerText(),/人物调试台/);
 await sw.click();assert.match(await p.locator('.brand').innerText(),/Character Lab/);
 await p.setViewportSize({width:1200,height:770});
 for(const name of ['hub/index.html#home','native/community.html','DKU-Resources-91.html','social.html','rooms.html','forum/index.html',...(web?['meet/index.html','profile.html','native/npc-director/editor.html','world.html']:[])]){
   await p.goto(base+name);await p.waitForTimeout(300);await audit(name);
 }
 await p.goto(base+'hub/index.html#rooms');
 await Promise.all([p.waitForEvent('load'),sw.click()]);
 await p.waitForSelector('html[lang^=zh]');assert.equal(await p.evaluate(()=>localStorage.getItem('wj.lang')),'zh');
 await p.goto(base+'native/community.html');await p.waitForSelector('html[lang^=zh]');
 await sw.click();await p.waitForSelector('html[lang=en]');
 assert.equal(await p.evaluate(()=>localStorage.getItem('wj.lang')),'en');
 console.log('PASS cross-page preference and mobile lab switch');
 } finally {await b.close();console.log('Errors',JSON.stringify(errors).slice(0,1600));assert.deepEqual(errors,[])}
})().catch(e=>{console.error(e.message.slice(0,560));process.exitCode=1})
