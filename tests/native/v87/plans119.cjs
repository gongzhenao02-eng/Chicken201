// End-to-end test, using the real dialog, interaction and journal.
// TABLET_URL=http://127.0.0.1:8198/native/ node tests/native/v87/plans119.cjs
const { chromium }=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
const page=await b.newPage({viewport:{width:960,height:670},serviceWorkers:'block',locale:'zh-CN',reducedMotion:'reduce'});
const err=[];
await page.addInitScript(()=>{
 sessionStorage.setItem('dku.stream115','1');if(!localStorage.getItem('dku.native.v2.guest'))localStorage.setItem('dku.native.v2.guest',JSON.stringify({version:2,owner:'guest',scene:'library',x:23,y:87,last:'door:library-east-1ujcrvu',avatar:'01-qinghe',lang:'zh',sky:0,zoom:1,view:4,quiet:false,music:false,marker:'',progress:[],saved:[],seen:[],plans:[],stamps:[]}));
 localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'low',mode:'neutral',resolution:'auto'}));
});
page.on('pageerror',e=>{console.error(e.stack?.slice(0,400));err.push(e.message)});
page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')){console.error(m.text().slice(0,400));err.push(m.text())}});
page.setDefaultTimeout(50000);
const key=async k=>{await page.locator('#world').focus();await page.keyboard.press(k)};
const plan=page.locator('#plans119'),sel=plan.locator('select'),btn=id=>plan.locator('[data-plan="'+id+'"]');
const journal=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')));
const shot=async name=>{
 if(!process.env.SHOT119)return;
 fs.mkdirSync(process.env.SHOT119,{recursive:true});
 await page.screenshot({path:require('path').join(process.env.SHOT119,'live-'+name+'.jpg'),quality:91,timeout:25000});
};
async function show(k='m'){await key(k);await sel.waitFor();console.log(k,await sel.inputValue());}
const check=async(scene,n)=>{
 await plan.waitFor({state:'hidden'});await page.waitForTimeout(380);
 const v=await journal();console.log(v.scene,v.progress.filter(x=>x.startsWith('floor119/')),v.x,v.y);
 assert.equal(v.scene,scene);
 if(n)assert(v.progress.includes('floor119/'+scene+'/'+n));
}
const go=async(id,n=1)=>{
 await sel.selectOption(id);await btn('level-'+n).click();await btn('arrive').click();await check(id,n);
};
try{
 const entry=async()=>{
 const welcome=page.locator('.welcome112 [data-lang=zh]'),away=page.locator('#tablet.raised .put-away');
 await welcome.or(away).first().waitFor({timeout:100000});if(await welcome.isVisible())await welcome.click();await away.click();
 await page.waitForTimeout(500);await page.locator("#campusEntry").waitFor({state:"hidden",timeout:115000});
 };
 await page.goto((process.env.TABLET_URL||'http://127.0.0.1:8198/native/')+(process.env.RAW119?'?modules=raw':''),{waitUntil:'domcontentloaded',timeout:120000});await entry();console.log('entry');
 await show('Shift+m');assert.equal(await sel.locator('option').count(),14);
 const query=plan.locator('input[type=search]');
 // A 15B pickup opens a campus card. Keep unrelated room numbers indoors.
 for(const q of ['15B 1003','Media Arts Equipment Cage','媒体艺术设备室']){
   await query.fill(q);
   assert.equal(await plan.locator('.pl-results button').count(),1);
   assert.match(await btn('hit-0').innerText(),/15B 1003.*媒体艺术设备室门外/);
 }
 await query.fill('LIB1003');assert.match(await btn('hit-0').innerText(),/LIB.*1003.*阅享空间/);
 await query.fill('IB1042');assert.match(await btn('hit-0').innerText(),/IB.*1042.*媒体艺术机房/);
 await query.fill('zzz999999');assert.equal(await btn('hit-0').count(),0);
 await query.fill('ＩＢ－１０４６');await query.press('Enter');
 assert.equal(await sel.inputValue(),'innovation-building');
 assert.match(await btn('target').innerText(),/1046/);
 assert.equal((await journal()).scene,'library');
 await btn('target').click();await check('innovation-building',1);
 await show();
 await query.fill('Blue Room');
 assert.match(await btn('hit-0').innerText(),/2202/);
 await query.press('ArrowDown');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
 assert.match(await btn('target').innerText(),/2204/);
 await btn('larger').click();assert.equal(await btn('reset').innerText(),'165%');
 await shot('zoom');await btn('reset').click();assert.equal(await btn('reset').innerText(),'100%');
 await shot('preview');
 await btn('target').click();await check('academic-annex119',2);
 await show();await query.fill('蓝厅');await query.press('Escape');assert.equal(await query.inputValue(),'');
 await query.fill('2206');await query.press('Enter');assert.match(await btn('target').innerText(),/2206/);
 await shot('route');
 await go('library');await shot('lib');await show();await shot('map');
 // From the LIB east entrance, follow a cross-floor route into 2101A.
 await query.fill('Game Studio');
 assert.match(await btn('hit-0').innerText(),/LIB\s+2F.*2101A.*游戏创研坊/);
 await query.press('Enter');await shot('2101A-map');await btn('guide').click();
 await page.waitForFunction(()=>{
   const v=JSON.parse(localStorage.getItem('dku.native.v2.guest')),k=2.0902826968889388;
   return v.progress.includes('floor119/library/2')&&Math.hypot(v.x/k-66.225,v.y/k-39.33)<.05;
 },null,{timeout:125000});
 await check('library',2);await shot('2101A');await show();
 await query.fill('LIB 2F 打印');
 const hits=await plan.locator('.pl-results button').allInnerTexts();
 assert.equal(hits.length,2);assert.match(hits.join(' '),/2022/);assert.match(hits.join(' '),/2120/);
 await shot('printers');await query.fill('LIB2120');await query.press('Enter');
 assert.match(await btn('target').innerText(),/2120.*推定/);
 await shot('2120-map');
 await btn('level-3').click();await btn('arrive').click();await check('library',3);await shot('lib3');
 await show();await go('community-center-e',3);await show();await btn('mode').click();await btn('bridge').click();await check('community-center-e',3);
 await key('q');await page.waitForTimeout(1100);await check('community-center-w',3);
 await show();await query.fill('连廊东厅');await query.press('Enter');
 assert.match(await plan.getByRole('status').innerText(),/连桥/);
 await shot('bridge');await btn('guide').click();
 await page.waitForFunction(()=>{const j=JSON.parse(localStorage.getItem('dku.native.v2.guest'));
  return j.scene==='community-center-e'&&Math.abs(j.x/2.0902826968889388-9.2)<.05;
 },null,{timeout:125000});
 await check('community-center-e',3);
 await show();await go('duke-kunshan-observatory');
 const sky=page.locator('#planHUD119 [data-plan=observe]');await sky.click();
 await page.waitForTimeout(950);assert.equal(await sky.getAttribute('aria-pressed'),'true');await shot('sky');
 await sky.click();await show();await go('innovation-building',2);await shot('IB');
 const prev=await journal();
 await page.reload({waitUntil:'domcontentloaded'});await entry();await check('innovation-building',2);const next=await journal();assert.equal(prev.x,next.x);assert.equal(prev.y,next.y);console.log('restored');
 await show();await go('graduate-student-center');await show();await go('academic-annex119',2);await shot('AB');await show();await btn('exit').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest'))?.scene==='academic-building');await check('academic-building');await shot('atrium');
 await show('Shift+m');await go('administration-building',4);await show();await btn('exit').click();await check('campus');
 assert.deepEqual(err,[]);console.log('PASS floor maps, bridge, save, reload, AB wing, exits');
} catch(e){console.error(e.stack);console.error((await page.locator('body').innerText().catch(()=>'' )).slice(0,600));await shot('error').catch(()=>{});process.exitCode=1}finally{await b.close()}
})();
