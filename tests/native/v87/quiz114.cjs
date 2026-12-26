const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  const base=path.resolve(process.argv[2]||'extracted','native');
  const scenes=JSON.parse('['+fs.readFileSync(path.join(base,'finder113.js'),'utf8').split('const scenes=[')[1].split('];')[0].trim().replace(/,$/,'')+']');
  const p=await b.newPage({offline:true});
  p.setDefaultTimeout(3000);
  await p.goto(pathToFileURL(path.join(base,'finder113.html')).href+'?lang=en');
  const links=new Set();
  for(let i=0;i<20;i++){
   const id=Number((await p.locator('#frame').getAttribute('src')).slice(8,10));
   const [[zh,title],notes,key]=scenes[id];
   await p.locator('#choices button').filter({hasText:title}).first().click();
   const href=await p.locator('#actions a').getAttribute('href');
   assert.equal(href,'../hub/index.html?lang=en#atlas?to='+encodeURIComponent(key));
   links.add(key);
   if(i<19)await p.locator('#actions .next').click();
  }
  await p.waitForSelector('#bonus');
  assert.equal(links.size,20);
  for(const key of links){
   await p.goto(pathToFileURL(path.resolve(base,'../hub/index.html')).href+'?lang=en#atlas?to='+encodeURIComponent(key));
   await p.waitForFunction(id=>document.querySelector('#at-b')?.value===id,idOrAlias(key));
  }
  function idOrAlias(key){
   const script=fs.readFileSync(path.join(base,'../hub/map-data114.js'),'utf8');
   const data=JSON.parse(script.split('=',2)[1].trim().replace(/;$/,''));
   return data.pts.some(row=>row[0]===key)?key:(data.aliases[key]||key);
  }
  console.log('All 20 questions, gallery unlock, all original target identifiers retained in map links');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
