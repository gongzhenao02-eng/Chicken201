// Keep the daily hub and photo quiz independent from WebGL. The Web module
// graph and the portable bundle share this single, language-aware entry point.
(()=>{
  'use strict';
  const portable=document.currentScript.hasAttribute('data-portable');
  const split116=false;
  const fast=!portable&&split116&&new URLSearchParams(location.search).get('modules')!=='raw';
  window.CampusLocale.ready.then(lang=>{
    const status=document.getElementById('head');
    status.textContent=lang==='zh'?'正在准备校园…':'Preparing campus…';
    // Scope the decision to this visit. An explicit choice overrides a device
    // hint. The portable build reads the same models locally without a network.
    if(!portable){
      let lean=!!navigator.connection?.saveData;
      try{
        const value=sessionStorage.getItem('dku.stream115');
        if(value!==null)lean=value==='1';
      }catch{}
      const choice=document.documentElement.dataset.streamChoice115;
      const stream=choice===undefined?lean:choice==='1';
      document.documentElement.toggleAttribute('data-stream115',!!stream);
      // These fetches are guaranteed only after the user enters the campus.
      // Let module discovery and the campus index overlap, using fetch's CORS mode.
      const add=(href,rel)=>{
        const link=document.createElement('link');
        link.rel=rel;link.href=href;link.crossOrigin='anonymous';
        if(rel==='preload')link.as='fetch';
        document.head.append(link);
      };
      add('pack/campus.json','preload');
      if(!stream&&new URLSearchParams(location.search).get('album')!=='1'){
        add(fast?'lens116.mjs':'view.mjs','modulepreload');
        add('../vendor/three.module.js','modulepreload');
      }
    }
    const engine=document.createElement('script');
    if(!portable)engine.type='module';
    engine.src=portable?'campus.js':fast?'run116.mjs':'main.mjs';
    engine.onerror=()=>{
      status.textContent=lang==='zh'?'校园文件载入失败。':'Could not load the campus files.';
      const retry=document.createElement('button');
      retry.type='button';retry.textContent=lang==='zh'?'重新加载':'Reload';retry.onclick=()=>{
        if(!fast)return location.reload();
        const url=new URL(location.href);
        url.searchParams.set('modules','raw');
        location.replace(url.href);
      };
      const desk=document.createElement('a');desk.textContent=lang==='zh'?'今日校园':'Campus today';
      desk.href='../hub/index.html?lang='+(lang==='zh'?'zh':'en')+'#home';
      desk.style.color='inherit';status.style.pointerEvents='auto';status.append(' ',retry,' · ',desk);
    };
    document.body.append(engine);
  });
})();
