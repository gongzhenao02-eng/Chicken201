// Run after building the campus. The optional argument is an unpacked V87 Web directory.
// Browser test exercises real controls and locale data. Suppress the 3D canvas only.
const {chromium}=require('playwright');
const {stripTypeScriptTypes:strip}=require('node:module');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function exercise(browser,folder,baseline){
  const root=path.resolve(folder);
  const p=await browser.newPage({serviceWorkers:'block'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',async route=>{
    const u=new URL(route.request().url());
    const file=path.resolve(root,'.'+u.pathname);
    if(u.origin!=='http://localhost'||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
    if(u.pathname==='/native/main.mjs'){
      const source=baseline?fs.readFileSync(file,'utf8'):strip(fs.readFileSync('dku-online/src/native87/main.ts','utf8'));
      const point="  const id=L.target(location.search,data.targets,data.aliases);";
      assert(source.includes(point));
      return route.fulfill({contentType:'text/javascript',body:source.replace(point,
        "  window.testDirectory={show,back,data,targets,snapshot,body,find,title};return;")});
    }
    if(!baseline&&u.pathname==='/native/design/finder.js')return route.fulfill({path:'dku-online/design/finder.js'});
    return route.fulfill({path:file});
  });
  await p.goto('http://localhost/native/index.html');
  await p.locator('button[data-lang]').first().click({timeout:6000});
  await p.waitForFunction(()=>window.testDirectory,null,{timeout:11000}).catch(e=>{throw Error(errors.join('; ')||e.message);});
  const results=await p.evaluate(async baseline=>{
    const {show,back,data,targets,body,find}=window.testDirectory;
    const check=(condition,label)=>{if(!condition)throw Error(label)};
    const rows=()=>Array.from(body.querySelectorAll('button.row'),el=>el.dataset.semantic);
    const input=()=>body.querySelector('.finder');
    const search=q=>{const box=input();box.value=q;box.dispatchEvent(new Event('input'));};
    const open=()=>{show('resources',true);void body.offsetHeight;};
    const median=fn=>{
      const samples=[];
      for(let i=0;i<12;i++){
        const t=performance.now();fn();
        if(i>2)samples.push(performance.now()-t);
      }
      return samples.sort((a,b)=>a-b)[4];
    };
    const all=targets.filter(t=>!t.retired&&t.duty!=='ambient'&&['RESOURCE','PLACE'].includes(t.kind));
    show('resources');
    const openMs=median(open);
    const initial=rows();
    const firstCount=!baseline&&all.length>128?48:all.length;
    check(initial.join()===all.slice(0,firstCount).map(t=>t.id).join(),'current order');
    const queries=['library','图书馆','LIB1124','LIB2008','candvas','academic','摄影社','dkuhub','club','ab','office','meeting','calender','sports','教务'];
    const index=data.finder.concat(data.footways);
    const matches=queries.map(q=>find(index,q));
    const large=Array.from({length:16},()=>index).flat();
    const searchMs=median(()=>{for(const q of queries)find(large,q)});
    search('library');check(rows().length===2,'two best matches');
    body.lastElementChild.click();
    const count=find(index,'library').length;
    check(rows().length===(!baseline&&count>128?48:count),'expanded results');
    search('LIB1124');
    check(!!body.querySelector('[data-semantic="study:lib-1124"]'),'room shortcut');
    search('');
    if(!baseline){
      const box=input();
      box.dispatchEvent(new CompositionEvent('compositionstart'));
      search('图书');
      check(rows().length===initial.length,'ignore partial composition');
      box.dispatchEvent(new CompositionEvent('compositionend'));
      await new Promise(r=>requestAnimationFrame(r));
      check(rows().length===2,'committed composition');
      search('');
    }
    // A stress fixture only. Do not add these repeated entries to the public catalog.
    const extra=Array.from({length:2000},(_,n)=>all[n%all.length]);
    targets.push(...extra);
    const largeOpenMs=median(open);
    const initialWindow=rows().length;
    if(!baseline){
      check(initialWindow===48,'bounded initial page');
      body.lastElementChild.click();check(rows().length===96,'second page');
      show('resource:library');back();check(rows().length===96,'return to previous page');
      const pages=Math.ceil((all.length+extra.length)/48);
      for(let i=0;i<pages&&rows().length<all.length+extra.length;i++)body.lastElementChild.click();
      check(rows().join()===all.concat(extra).map(t=>t.id).join(),'all batches accessible');
      search('library');check(rows().length===2,'clear old results');
    }
    return {initial,matches,openMs,largeOpenMs,searchMs,queries:queries.length,searchEntries:large.length,initialWindow};
  },baseline);
  assert.deepEqual(errors,[]);
  await p.close();
  const {initial,matches,...metrics}=results;
  console.log(baseline?'V87':'current',initial.length,JSON.stringify(metrics));
  return {initial,matches};
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true});
  try{
    const baseline=process.argv[2]?await exercise(browser,process.argv[2],true):null;
    const current=await exercise(browser,'dku-online',false);
    if(baseline)assert.deepEqual(current,baseline);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
