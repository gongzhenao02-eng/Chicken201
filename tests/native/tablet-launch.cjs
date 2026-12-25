// Measure app readiness independently of campus streaming and host GPU speed.
const {chromium}=require('playwright');
const url=process.env.TABLET_URL||'http://127.0.0.1:8105/native/';
const runs=5;
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const results={};
    for(let run=0;run<runs;run++){
      const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1280,height:800}});
      await page.route('**/native/launch-test',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><body style="margin:0"></body></html>'}));
      await page.goto(url+'launch-test');
      for(const app of ['search','projects','messages','events','profile','professors']){
        const ms=await page.evaluate(app=>new Promise((resolve,reject)=>{
          const frame=document.createElement('iframe');
          frame.width=1220;frame.height=740;
          const begin=performance.now();
          frame.src='community.html?app='+app;
          frame.onload=()=>{
            const wait=()=>{
              if(performance.now()-begin>12000)return reject(new Error(app+' failed to render'));
              if(!frame.contentDocument?.querySelector('#main>*'))return requestAnimationFrame(wait);
              frame.contentDocument.body.getBoundingClientRect();
              requestAnimationFrame(()=>{resolve(performance.now()-begin);frame.remove()});
            };
            wait();
          };
          document.body.append(frame);
        }),app);
        (results[app]??=[]).push(Math.round(ms));
      }
      await page.close();
    }
    for(const [app,times] of Object.entries(results))console.log(app,times.toSorted((a,b)=>a-b)[2],times);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
