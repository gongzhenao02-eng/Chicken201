// CHROME=/path/to/chromium node tests/native/v87/trailreload113.cjs /path/to/extracted/hub
const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  for(const lang of ['zh','en']){
   const p=await b.newPage({offline:true,locale:lang});
   await p.addInitScript(l=>localStorage.setItem('wj.lang',l),lang);
   await p.goto(pathToFileURL(path.resolve(process.argv[2],'index.html')).href+'#trails?id=mine');
   const s='.tr-choose[data-stop="0"]';
   for(let k=0;k<16;k++){
    const selected=k%2?'piano':'volleyball';
    await p.selectOption(s,selected);
    await p.selectOption('.tr-choose[data-stop="1"]',selected);
    const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('dku.hub.trails.v1.guest.mine')).picks[0]);
    assert.equal(before,selected);
    // Confirm the new file: renderer picks up the just-written snapshot.
    await p.reload();
    assert.equal(await p.inputValue(s),selected);
    await p.locator('.tr-links [href="#clubs?id='+selected+'"]').first().waitFor();
   }
   console.log('PASS',lang,'16 consecutive club exchanges, duplicate selections, stored values, immediate reloads and destination links.');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
