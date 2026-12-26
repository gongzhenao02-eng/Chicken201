// Run on an extracted V114-Portable folder or run via desk114.py with a packaged jar.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const base=process.argv[2];
const server=/^http:\/\/127\.0\.0\.1:\d+$/.test(base);
const root=server?base+'/':pathToFileURL(path.resolve(base,'index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--mute-audio']});
 try{
  for(const lang of ['zh','en']){
   const p=await browser.newPage({viewport:{width:1366,height:860},locale:'zh-CN',offline:!server});
   p.setDefaultTimeout(12000);
   const requests=[],errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>requests.push(new URL(r.url()).pathname.split('/').at(-1)));
   p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname);});
   const shot=async name=>{if(process.env.DKU_SCREENSHOTS)await p.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,name+'-'+lang+'.jpg'),quality:87});};
   const nav=h=>p.evaluate(h=>{location.hash=h;},h);
   await p.goto(root);
   const action=p.locator('.desk114 a[lang^='+lang+']');
   await action.waitFor();await shot('launch');
   for(const [width,height] of [[320,570],[800,382],[390,844]]){
    await p.setViewportSize({width,height});
    assert(await action.evaluate(a=>a.getBoundingClientRect().left>=0&&a.getBoundingClientRect().right<=innerWidth));
    if(width===390)await shot('launch-phone');
   }
   await action.click();await p.waitForSelector('#td-links a');await p.waitForSelector('.td-slot');
   assert.equal(await p.evaluate(()=>Hub.en),lang==='en');
   assert(!requests.includes('map-data114.js'));
   const zero3D=()=>assert(!requests.some(f=>/^(main\.mjs|run116\.mjs|campus\.js|three.*\.js|.*\.glb|.*\.bin)$/.test(f)),requests.join(','));
   zero3D();
   await p.locator('.td-slot').click();await p.waitForSelector('.rm-start');
   assert.equal(await p.locator('.rm-assist114').isVisible(),false);
   await p.locator('a.rm-guide[href^="#atlas"]').click();await p.waitForSelector('#at-b');
   assert.equal(await p.inputValue('#at-b'),'place:library');
   await p.setViewportSize({width:1260,height:910});await p.waitForSelector('.at-pins button');
   const label=await p.locator('.at-pins button').first().getAttribute('data-target');
   await p.locator('.at-pins button').first().click();assert.equal(await p.inputValue('#at-b'),label);
   const counts=await p.evaluate(()=>{
    const {pts,paths,fronts,aliases}=DKUAtlas114;
    let routes=0;
    for(const a of pts)for(const b of pts){
     if(a[6]>=b[6])continue;
     const line=paths[a[6]+'-'+b[6]];
     if(!line||!line[0]||line[1]!==a[3]||line[2]!==a[4]||line.at(-2)!==b[3]||line.at(-1)!==b[4])throw Error('Mismatched route');
     routes++;
    }
    if(pts.some(p=>!p[1]||!p[2]||/[\u4e00-\u9fff]/.test(p[2])))throw Error('Missing bilingual label');
    if(Hub.location114('LIB 1124')!=='#atlas?to=place%3Alibrary'||Hub.location114('Libraryville')||Hub.location114('AB1234')!=='#atlas?to=place%3Aacademic-building')throw Error('Event place recognition');
    return {places:pts.length,routes,fronts,replaced:Object.entries(aliases).filter(([k])=>k.startsWith('door:'))};
   });
   assert.equal(counts.places,158);assert.equal(counts.replaced.length,6);
   for(const letter of 'ABCDEFGH'){
    await p.locator('[data-hall='+letter+']').click();
    assert.equal(await p.inputValue('#at-b'),counts.fronts[letter]);
   }
   for(const [retired,live] of counts.replaced){
    await nav('atlas?to='+encodeURIComponent(retired));
    await p.waitForFunction(id=>document.querySelector('#at-b')?.value===id,live);
   }
   await nav('atlas?to=15F');await p.waitForFunction(id=>document.querySelector('#at-b')?.value===id,counts.fronts.F);
   await shot('hall-f');await p.locator('#find').click();await p.locator('.h-query input').fill('15G');
   await p.locator('.h-results a[href^="#atlas"]').filter({hasText:'15G'}).first().click();
   await p.waitForFunction(id=>document.querySelector('#at-b')?.value===id,counts.fronts.G);
   assert((await p.locator('#at-b option:checked').innerText()).includes('15G'));
   zero3D();assert.deepEqual(errors,[]);
   console.log('PASS',lang,server?'server':'portable','daily entry, map requested only on demand, no WebGL bundle, free hour → room → map, all 8 lobbies, 6 retired doors, label search and route endpoints.');
   await p.close();
  }
  if(server){
   const p=await browser.newPage({viewport:{width:1200,height:820}});
   p.setDefaultTimeout(30000);
   const loaded=[];p.on('request',r=>loaded.push(new URL(r.url()).pathname));
   await p.goto(base+'/native/index.html');await p.locator('.desk114').waitFor();
   assert(!loaded.some(f=>['/native/main.mjs','/native/run116.mjs'].includes(f)));
   await p.locator('.options112 [data-lang=en]').click();
   await p.locator('[data-semantic=start]').waitFor();
   assert(loaded.some(f=>['/native/main.mjs','/native/run116.mjs'].includes(f)));
   console.log('PASS real server 3D gate deferral, module loads after choice, boot menu reached.');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
