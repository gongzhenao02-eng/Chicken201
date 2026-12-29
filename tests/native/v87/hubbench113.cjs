// CHROME=/path/to/chromium node tests/native/v87/hubbench113.cjs old/hub new/hub
const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  for(const dir of process.argv.slice(2)){
   const p=await b.newPage({offline:true,viewport:{width:1200,height:850},locale:'en'});
   await p.goto(pathToFileURL(path.resolve(dir,'index.html')).href+'#clubs');
   await p.waitForSelector('.cl-card');
   const result=await p.evaluate(()=>{
    function loop(el,terms){
      function run(){
        const t=performance.now();
        for(const word of terms){
          el.value=word;
          el.dispatchEvent(new Event('input',{bubbles:true}));
        }
        return performance.now()-t;
      }
      run();run();
      const times=Array.from({length:11},run).sort((a,b)=>a-b);
      return {count:terms.length,median_ms:times[5],fastest_ms:times[0],slowest_ms:times[10]};
    }
    const club=loop(document.querySelector('.cl-search input'),['v','vo','vol','voll','volle','volley','volleyb','volleyba','volleybal','volleyball','','a','art','ar','a','']);
    document.querySelector('#find').click();
    const search=loop(document.querySelector('#search input'),['l','li','lib','lib1','lib11','lib112','lib1124','','a','ar','art','ar','a']);
    return {club,search,links:document.querySelectorAll('.h-results a').length};
   });
   console.log(dir,JSON.stringify(result));await p.close();
  }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
