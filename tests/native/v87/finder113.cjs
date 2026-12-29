// CHROME=/path/to/chromium node tests/native/v87/finder113.cjs [extracted portable] [screenshots directory]
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const base=path.resolve(process.argv[2]||'portable');
const out=process.argv[3];
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'../../../dku-online/native/pack/campus.json')));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']});
 try{
 const errors=[],requests=[];
 const page=await browser.newPage({offline:true,locale:'zh-CN',viewport:{width:1220,height:820}});
 page.setDefaultTimeout(10000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('requestfailed',r=>errors.push(r.url()));
 page.on('request',r=>requests.push(r.url()));
 const shot=async name=>{
   await page.locator('#frame').evaluate(n=>n.decode());
   if(out)await page.screenshot({path:path.join(out,name+'.jpg'),quality:86,fullPage:true});
 };
 await page.goto(pathToFileURL(path.join(base,'index.html')).href);
 const entry=page.locator('a.finder113');await entry.waitFor();
 await entry.click();await page.locator('#choices button').first().waitFor();
 assert.match(page.url(),/finder113\.html/);
 assert.equal(await page.title(),'看图猜校园 · DKU Online');
 await shot('finder-cn');assert.equal(await page.locator('#bonus').isVisible(),false);assert.ok(!requests.some(r=>/court[0-3]\.webp/.test(r)));
 for(const w of [320,375,490,726,820,1080,1280]){
   await page.setViewportSize({width:w,height:830});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Layout at '+w);
 }
 await page.setViewportSize({width:375,height:800});
 await page.keyboard.press('h');await page.click('#lang');
 assert.ok(await page.locator('#hint').isDisabled());await shot('finder-mobile');
 await page.reload();assert.ok(await page.locator('#hint').isDisabled());
 await page.click('#lang');await page.setViewportSize({width:1280,height:860});
 const ids=new Set(),links=new Set();
 for(let i=0;i<20;i++){
   if(i===5)await page.click('#lang');
   const id=await page.locator('#frame').evaluate(async img=>{await img.decode();return parseInt(img.getAttribute('src').split('/')[1]);});
   const scene=data.lookouts[id-1],name=scene.title[i<5?0:1];
   ids.add(id);
   const choices=await page.locator('#choices button').allTextContents();
   const answer=choices.findIndex(q=>q.endsWith(name));
   assert.ok(answer>=0);assert.equal(new Set(choices.map(q=>q.slice(2))).size,3);
   if(!i){await page.keyboard.press(String((answer+1)%3+1));assert.equal(await page.locator('#choices .no').count(),1);}
   await page.keyboard.press(String(answer+1));
   assert.equal(await page.locator('#caption').innerText(),name);
   const link=new URL(await page.locator('#actions a').getAttribute('href'),page.url());
   const target=link.searchParams.get('target');assert.ok(data.targets[target]);links.add(target);
   assert.equal(target,data.targets[scene.to]?scene.to:scene.place);
   if(i===9){await page.waitForTimeout(620);await shot('finder-en');}
   if(i%5===4)assert.match(await page.locator('#result h2').textContent(),new RegExp((i===4?4:5)+' / 5'));
   if(i<19)await page.keyboard.press('Enter');
 }
 assert.equal(ids.size,20);assert.equal(links.size,20);
 await page.reload();assert.match(await page.locator('#total').textContent(),/20 \/ 20.*19/);
 assert.ok(await page.locator('#bonus').isVisible());
 for(let i=0;i<4;i++){
   await page.selectOption('#beforeSelect',String(i));
   assert.notEqual(await page.inputValue('#afterSelect'),String(i));
   await page.locator('#before').evaluate(e=>e.decode());
 }
 await page.locator('#split').focus();await page.keyboard.press('ArrowRight');
 assert.equal(await page.inputValue('#split'),'51');
 await page.click('#lang');assert.equal(await page.locator('#bonusTitle').innerText(),'同一座水庭，四个季节');
 await page.setViewportSize({width:320,height:720});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.setViewportSize({width:1180,height:880});
 if(out)await page.locator('#bonus').screenshot({path:path.join(out,'seasons.png')});
 console.log('PASS gated season comparison, four views, keyboard slider and narrow layout.');
 await page.click('#result button');assert.match(await page.locator('#total').textContent(),/20 \/ 20.*19/);
 assert.ok(!requests.some(r=>/\.glb|\/data\/.*\.js|\.bin|^https?:/.test(r)),requests.filter(r=>r.includes('/data/')).slice(0,2).join(' '));
 assert.equal(await page.evaluate(()=>document.querySelectorAll('canvas').length),0);
 console.log('PASS welcome, no WebGL assets, 20 pictures, 20 unique validated destinations, scoring, hints, bilingual replay, keyboard, reload and mobile.');
 const p=await browser.newPage({offline:true});
 await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
 await p.goto(pathToFileURL(path.join(base,'native/finder113.html')).href+'?lang=en');
 assert.match(await p.locator('#save').textContent(),/unavailable/);
 await p.click('#hint');assert.ok(await p.locator('#hint').isDisabled());
 assert.deepEqual(errors,[]);
 console.log('PASS blocked storage without loss of gameplay. No page or file errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
