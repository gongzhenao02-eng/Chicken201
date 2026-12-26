// CHROME=/path/to/chromium node lazy115.cjs path/to/hub [V114/path/to/hub]
// Local fixture, no external servers. Counts uncompressed response bodies
// rather than using request count as a proxy for response time or wire bytes.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=path.resolve(process.argv[2]||path.join(__dirname,'../../../dku-online/hub'));
const old=process.argv[3]&&path.resolve(process.argv[3]);
const origin='http://127.0.0.1:40059',url=origin+'/hub/index.html?lang=en#';
async function fixture(browser,folder,intercept,viewport={width:390,height:844}){
  const page=await browser.newPage({viewport});
  const errors=[],loads=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(6000);
  await page.route('**/*',async route=>{
    const target=new URL(route.request().url());
    assert.equal(target.origin,origin);
    if(target.pathname==='/api/me')return route.fulfill({json:{}});
    const file=path.resolve(folder,'..','.'+target.pathname);
    assert(file.startsWith(path.dirname(folder)+path.sep));
    const name=path.basename(file);
    const entry={name,pathname:target.pathname,bytes:fs.statSync(file).size};
    loads.push(entry);
    if(await intercept?.(name,route))return;
    return route.fulfill({path:file});
  });
  const nav=key=>page.evaluate(dest=>{location.hash=dest;},key);
  return {page,loads,nav,errors};
}
const sizes=loads=>{
  const total=type=>loads.filter(r=>type.test(r.name)).reduce((sum,r)=>sum+r.bytes,0);
  return {files:loads.length,bytes:total(/./),js:total(/\.js$/),css:total(/\.css$/),pictures:total(/\.(webp|jpg)$/)};
};
async function cold(browser,folder,fresh,view,viewport){
  const {page,loads,errors}=await fixture(browser,folder,null,viewport);
  try{
    await page.goto(url+view);
    await page.waitForSelector(view==='home'?'.td-slot':'.mt-head');
    await page.waitForFunction(()=>Array.from(document.images).filter(img=>img.src).every(img=>img.complete));
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    const result=sizes(loads);
    if(fresh){
      const names=loads.map(r=>r.name);
      assert(!names.some(x=>/^(catalog|map-data114|places114|atlas114|resources114|forums|clubs\.css)/.test(x)),names.join());
      assert.equal(new Set(names).size,names.length,names.join());
      if(view==='home'){
        assert(names.includes('01.webp'));
        assert(!names.includes('meetup114.js'));
        assert(!names.includes('14.webp'),names.join());
        await page.locator('.h-club').scrollIntoViewIfNeeded();
        await page.waitForFunction(()=>[...document.querySelectorAll('.h-club img')].filter(img=>img.naturalWidth>0).length===3);
        const strip=loads.filter(x=>/\/(05|06|14)\.webp$/.test(x.pathname));
        assert.deepEqual(strip.map(x=>x.pathname).sort(),['05','06','14'].map(id=>'/hub/thumbs115/'+id+'.webp'));
        result.additionalBytesAfterScroll=strip.reduce((total,r)=>total+r.bytes,0);
        assert(result.additionalBytesAfterScroll<32000);

      }else assert(!names.includes('clubs-data115.js'));
    }
    assert.deepEqual(errors,[]);
    return result;
  }finally{await page.close();}
}
async function race(browser){
  let release,attempt=0,css=0,query=0;
  const held=new Promise(resolve=>{release=resolve;});
  const {page,loads,nav,errors}=await fixture(browser,source,async(name,r)=>{
    if(name==='catalog.js')await held;
    if((name==='meetup114.css'&&!css++) || (name==='atlas114.js'&&!attempt++) || (name==='forums.js'&&!query++)){
      await r.abort();return true;
    }
  });
  try{
    await page.goto(url+'home');await page.waitForSelector('.td-slot');
    const fetching=page.waitForRequest('**/catalog.js');
    await nav('resources');await fetching;
    await nav('clubs');await page.waitForSelector('.cl-card');
    const done=page.waitForResponse('**/catalog.js');
    release();await done;
    await page.waitForFunction(()=>window.Hub.resourceSummary114);
    assert.equal(await page.locator('.cl-card').count(),46);
    assert.equal(await page.locator('.rs-entry').count(),0);
    assert.equal(loads.filter(x=>x.name==='catalog.js').length,1);
    for(const [hash,ok] of [['meetup','.mt-head'],['atlas?to=place:library','#at-line polyline']]){
      await nav(hash);
      await page.click('#page [data-retry]');await page.waitForSelector(ok);
      assert.equal(await page.locator('#page [data-retry]').count(),0);
    }
    assert.equal(attempt,2);
    assert.equal(css,2);
    await nav('resources?id=library');await page.waitForSelector('.rs-shell');
    await nav('home');await page.waitForSelector('.td-slot');
    await page.reload();await page.waitForSelector('.td-slot');
    await page.waitForSelector('#td-links a[href*="id=library"]');
    await page.locator('#find').click();await page.fill('.h-query input','volleyball');
    await page.click('#search [data-retry]');
    await page.waitForSelector('#search a[href="#clubs?id=volleyball"]');
    assert.equal(await page.inputValue('.h-query input'),'volleyball');
    assert.equal(query,2);
    assert.equal(await page.evaluate(()=>Hub.data.resources.length),157);
    assert.equal(loads.filter(r=>r.name==='catalog.js').length,2);
    assert.deepEqual(errors,[]);
    console.log('PASS delayed route discarded, script and CSS failure retry, history after reload, full search, account-independent routes.');
  }finally{release();await page.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
  try{
    for(const viewport of [{width:390,height:844},{width:1366,height:768}]){
      for(const view of ['home','meetup']){
        const before=old?await cold(browser,old,false,view,viewport):null;
        const after=await cold(browser,source,true,view,viewport);
        if(before)assert(after.bytes<before.bytes*.65&&after.js<before.js*.75);
        console.log(JSON.stringify({viewport,view,before,after}));
      }
    }
    await race(browser);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
