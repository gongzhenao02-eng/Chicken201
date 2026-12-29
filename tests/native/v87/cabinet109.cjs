// Smoke the real cabinet control tree against the bundled module on small screens.
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  const code=readFileSync('dku-online/native/twentyfour109.mjs').toString('base64');
  for(const [lang,width,height] of [['en',320,640],['zh',390,790],['en',686,350]]){
   const p=await browser.newPage({offline:true,viewport:{width,height},hasTouch:true});
   await p.setContent('<style>body{margin:0;width:94vw}</style><div id="case"></div>');
   const stats=await p.evaluate(async({lang,code})=>{
    const {mount24,challenges,solve,deal,combine}=await import('data:text/javascript;base64,'+code);
    const root=document.getElementById('case'),panel=document.createElement('div');root.attachShadow({mode:'open'}).append(panel);
    let mask=0,wins=0,exits=0,hints=0;
    const open=()=>mount24(panel,{lang,mask,onSolve:n=>{mask|=1<<n;wins++;return true;},onWin:()=>{throw Error('story skipped');},onExit:()=>exits++});
    let controller=open();
    const tap=id=>{
     const b=panel.querySelector('[data-t24="'+id+'"]');
     if(!b||b.disabled)throw Error('inactive '+id);
     b.click();if(root.scrollWidth>root.clientWidth+1)throw Error('horizontal overflow '+id);
    };
    tap('pick');tap('level23');tap('pick');tap('level0');
    tap('tile0');tap('op0');tap('tile1');tap('undo');tap('reset');
    for(const [i,nums] of challenges.entries()){
     if(+panel.querySelector('.cab24').dataset.stage!==i+1)throw Error('resume '+i);
     let h=deal(nums);
     while(h.length>1){
      const [a,o,b]=solve(h)[0];
      tap('hint');hints++;
      const selection=panel.querySelector('.num[aria-pressed=true]');
      if(selection.dataset.t24!=='tile'+a||panel.querySelector('.ops [aria-pressed=true]').innerText!==o)throw Error('wrong hint');
      tap('tile'+b);
      h=combine(h,a,o,b);
     }
     if(!panel.querySelector('.won'))throw Error('missed win');
     if(i===0){tap('exit');controller.dispose();controller=open();}
     else tap('next');
    }
    const done=panel.querySelectorAll('.grid button.done').length;
    controller.dispose();return {done,mask,wins,hints,exits};
   },{lang,code});
   assert.deepEqual(stats,{done:24,mask:0xffffff,wins:24,hints:72,exits:1});
   console.log('PASS 24/24 cabinet, 72 live hints, reset, undo and resume',lang,width,height);
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
