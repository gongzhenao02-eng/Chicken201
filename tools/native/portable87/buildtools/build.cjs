const esbuild=require("esbuild"),path=require('node:path'),fs=require('node:fs');
const base=path.resolve('../native'),out=path.resolve('portable/native');
const portable={name:'portable', setup(build) {
 build.onLoad({filter:/\.mjs$/},a=>{
  const name=path.relative(base,a.path).split(path.sep).join('/');
  let src=fs.readFileSync(a.path,'utf8');
  const change=(from,to)=>{if(!src.includes(from))throw Error(name+' not found '+from);src=src.replace(from,to)};
  if(name==='public-assets.mjs'){
    src="export const art=(p)=>window.DKU82.asset(p);\nexport const prepareOffline=async()=>false;\n"+
      src.slice(src.indexOf('export async function mapTexture'),src.indexOf('// serviceWorker.ready')).replace('if(!web)return loader.loadAsync(path);','');
  } else if(name==='regions86.mjs'){
    // file: origins cannot import sibling modules. A classic Blob worker
    // also works offline where even Blob module loading may be disabled.
    const codec=fs.readFileSync(path.join(base,'region-codec88.mjs'),'utf8');
    const worker=esbuild.transformSync(codec,{format:'iife',target:'es2021',minifyWhitespace:true}).code;
    change('const bundledRegionCodec=null;',()=>'const bundledRegionCodec='+JSON.stringify(worker)+';');
  } else if(name==='ab/appearance.mjs'){
    src="import {mapTexture as portableMap} from '../public-assets.mjs';\n"+src;
    change("new T.TextureLoader().loadAsync(new URL('grounds.jpg',import.meta.url).href)","portableMap(new T.TextureLoader(),'ab/grounds.jpg')");
  } else if(name==='main.mjs'){
    change('请确认本地启动器仍在运行，然后重试。','请完整解压整个文件夹，用新版 Chrome 或 Edge 打开 index.html。');
    change('Check the local launcher and retry.','Extract the entire folder and open index.html in a recent Chrome or Edge browser.');
    change("if(navigator.onLine===false){feed=null;hosts();return;}","if(true){feed=null;hosts();return;}");
    change("controls.append(online);","if(feed)controls.append(online);");
    change("if(Object.hasOwn(data.services,k)){save();if(feed)tablet.journal(k);else window.open(data.services[k],'_blank','noopener,noreferrer');return;}","if(Object.hasOwn(data.services,k)){save(); if(k==='notices'){show('news');}else if(k==='events'){show('today');}else toast(say('在线服务未连接','Online service unavailable'));return;}");
  } else if(name==='tablet/os.mjs'){
    // Local files have opaque origins. Keep the trusted community frame inside
    // the parent document so its map and pause/resume handlers stay accessible.
    const html=fs.readFileSync(path.join(base,'community.html'),'utf8');
    change("frame.src=tab.url || './community.html?app='+encodeURIComponent(tab.screen);",
      ()=>"if(tab.screen){frame.dataset.screen=tab.screen;frame.srcdoc="+JSON.stringify(html)+";}else frame.src=tab.url;");
    src=src.replaceAll('current.contentWindow?.dispatchEvent','current.contentDocument?.defaultView?.dispatchEvent')
      .replaceAll('frame.contentWindow?.dispatchEvent','frame.contentDocument?.defaultView?.dispatchEvent');
    change("target.contentWindow.location.pathname.endsWith('/community.html')&&target.contentDocument?.querySelector('#main>*')","target.contentDocument?.querySelector('#main>*')");
    change("target.contentWindow.postMessage({type:'dku:context',context},location.origin)","target.contentDocument?.defaultView.dispatchEvent(new MessageEvent('message',{source:window,origin:location.origin,data:{type:'dku:context',context}}))");
    change("if(frame.contentWindow.location.pathname.endsWith('/index.html'))visit();", "if(!frame.contentDocument){frame.src=route.tab.url.split('#')[0]+'#'+path;return;}if(frame.contentWindow.location.pathname.endsWith('/index.html'))visit();")
  }
  src=src.replaceAll('import.meta.url','new URL('+JSON.stringify(name)+',document.baseURI).href');
  return {contents:src,loader:'js',resolveDir:path.dirname(a.path)};
 });
}};
async function make(file,name){
 const input=path.join(base,name);
 await esbuild.build({entryPoints:[input],bundle:true,write:true,format:'iife',platform:'browser',target:'es2021',outfile:path.join(out,file),charset:'utf8',
 alias:{'three':path.resolve('../vendor/three.module.js')},plugins:[portable],legalComments:'inline',minifyWhitespace:true,logLevel:'warning'});
 const html=name==='main.mjs'?'index.html':'lab/index.html';
 if(name==='main.mjs')fs.copyFileSync(path.join(base,'start114.js'),path.join(out,'start114.js'));
 const result=fs.readFileSync(path.join(base,html),'utf8')
  .replace(/<script type="importmap">.*?<\/script>/,'')
  .replace('<script src="start114.js"></script>','<script src="files.js"></script><script src="loader.js"></script><script src="start114.js" data-portable></script>')
  .replace('<script type="module" src="'+name+'"></script>','<script src="files.js"></script><script src="loader.js"></script><script src="'+file+'"></script>')
  .replace('href="./" target','href="./index.html" target');
 fs.writeFileSync(path.join(out,html),result);
}
(async()=>{
 await require('./npc117.cjs')(base,out,portable);
 await make('campus.js','main.mjs');await make('lab/studio.js','lab/workbench.mjs');
 fs.copyFileSync(path.join(base,'community.html'),path.join(out,'community.html'));
 const app=path.join(out,'community/app.js'),boot=path.join(out,'community/boot.js');
 const screen="window.frameElement?.dataset.screen || new URLSearchParams(location.search).get('app')";
 fs.writeFileSync(boot,fs.readFileSync(boot,'utf8').replace("new URLSearchParams(location.search).get('app')",screen));
 let html=fs.readFileSync(app,'utf8')
 .replace("new URLSearchParams(location.search).get('app')",screen)
 .replace("location.pathname.endsWith('/native/community.html')","(location.pathname.endsWith('/native/community.html')||location.href==='about:srcdoc')")
 .replace("parent.postMessage({type:'dku:navigate',screen,context},location.origin)","parent.dispatchEvent(new MessageEvent('message',{source:window,origin:parent.location.origin,data:{type:'dku:navigate',screen,context}}))")
 .replace("const url=new URL('./',location.href);","const url=new URL('./index.html',document.baseURI);")
 .replace('screen="home", filter=',"screen=({profile:'profile',channels:'messages',forum:'search'})[location.hash.slice(1)]||'home', filter=")
 .replace('<button type="button" id="originalCommunity">原社区</button>','')
 .replace("note.querySelector('button').onclick=originalCommunity;",'')
 .replace(/function originalCommunity\(\)\{[\s\S]*?\n\}/,'');
 fs.writeFileSync(app,html);
})().catch(e=>{console.error(String(e));process.exitCode=1;});
