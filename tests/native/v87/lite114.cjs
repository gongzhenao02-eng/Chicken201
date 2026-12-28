const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try {
  const base=pathToFileURL(path.resolve(process.argv[2]||'extracted')).href+'/';
  const missing=new Set(),errors=[],external=new Set(),heavy=new Set();
  for(const lang of ['en','zh']){
   const p=await b.newPage({offline:true,viewport:{width:1280,height:850},locale:'de-DE'});
   p.setDefaultTimeout(4500);
   p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')missing.add(r.url()+' '+r.failure()?.errorText);});
   p.on('request',r=>{if(/^https?:/.test(r.url()))external.add(r.url());
     if(/\.(?:glb|gltf|wasm|bin)\b|community\/(?:campusMesh|facultySeed|boot)\.js|native\/(?:loader|campus)\.js/.test(r.url()))heavy.add(r.url());});
   p.on('pageerror',e=>errors.push([p.url(),e.message]));
   const goto=async s=>p.goto(base+s);
   const check=async selector=>p.waitForSelector(selector);
   await goto('index.html');
   if(lang==='en'){
    for(const [width,height] of [[320,630],[390,844],[760,960],[1280,850],[1400,720]]){
     await p.setViewportSize({width,height});
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    await p.setViewportSize({width:1280,height:850});
   }
   await p.click('.links a[href*="lang='+lang+'"]');
   await check('.td-feature');
   assert.equal(await p.evaluate(()=>Hub.light114),true);
   assert.equal(await p.evaluate(()=>Hub.en),lang==='en');
   assert.equal(await p.evaluate(()=>Hub.link('game','place:library')),'#atlas?to=place%3Alibrary');
   const nav=await p.locator('.h-nav a').evaluateAll(xs=>xs.map(x=>x.hash));
   console.log(lang,'routes',nav.join(' '));
   let boards=[];
   for(const hash of nav){
    await p.locator('.h-nav a[href="'+hash+'"]').first().click();
    await p.waitForFunction(()=>document.querySelector('#page').innerText.length>60);
    await p.waitForTimeout(100);
    const links=await p.locator('#page a').evaluateAll(xs=>xs.map(x=>x.getAttribute('href')).filter(Boolean));
    const invalid=links.filter(x=>x.includes('native/index.html'));
    assert.equal(invalid.length,0,'Unexpected 3D link in '+hash);
    const labels=await p.locator('#page').innerText();
    assert.ok(!/Unable to open this page|页面未能加载/.test(labels),hash);
    if(hash==='#forums')boards=await p.locator('[data-board]').evaluateAll(xs=>xs.map(x=>x.href));
   }
   assert.equal(boards.length,7);
   for(const url of boards)assert.doesNotMatch(url,/social\.html|rooms\.html|tab=space/);
   assert.equal(boards.filter(x=>new URL(x).searchParams.get('app')==='projects').length,1);
   await p.click('#campus');
   await check('#at-b');
   assert.ok(await p.evaluate(()=>document.querySelector('#at-plate img').naturalWidth>0));
   await goto('native/index.html?lang='+lang+'&target=place%3Aadministration-building');
   await check('#at-b');
   assert.equal(await p.inputValue('#at-b'),'place:administration-building');
   console.log(lang,'map and compatibility redirect correct');
   await goto('index.html');
   await p.click('.quiz a[href*="lang='+lang+'"]');
   await check('#choices button');
   await p.locator('#choices button').filter({hasText:lang==='zh'?'南门初见':'South Gate'}).click();
   await check('#actions a');
   assert.ok(!(await p.innerText('#actions')).includes('3D'));
   await p.click('#actions a');
   await check('#at-b');
   console.log(lang,'quiz → map:',await p.inputValue('#at-b'));
   for(const url of boards){
    assert.ok(url.startsWith(base));
    await p.goto(url);await p.waitForTimeout(115);
    if(new URL(url).searchParams.get('app')==='projects'){
      await check('html[data-projects-only] #prProject');
      await p.click('[data-action=pr-new-task]');
      await p.fill('#prNewTask [name=title]','Field visit '+lang);
      await p.click('#prNewTask button[type=submit]');
      await p.reload();
      await p.getByText('Field visit '+lang,{exact:true}).first().waitFor();
      await p.click('[data-action=pr-view][data-id=files]');
      await p.locator('#prUpload').waitFor({state:'attached'});
      assert.equal(await p.locator('a[href*="native/index.html"]:visible').count(),0);
      await p.click('.campus-return');
      await check('[data-board=projects]');
      assert.equal(new URL(p.url()).hash,'#forums');
    }
   }
   await goto('DKU-Resources-91.html');
   await p.waitForTimeout(150);
   console.log(lang,'all seven boards, local Projects and return link + older directory reached. Failed files so far',missing.size,'errors',errors.length);
   await p.close();
  }
  console.log({missing:[...missing].slice(0,8),errors:errors.slice(0,5),external:[...external].slice(0,7)});
  assert.deepEqual([...heavy],[]);
  assert.equal(errors.length+missing.size+external.size,0);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;})
