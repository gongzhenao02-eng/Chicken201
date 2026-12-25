const esbuild=require("esbuild"),path=require('node:path'),fs=require('node:fs');
const base=path.resolve('../native'),out=path.resolve('portable/native');
const portable={name:'portable', setup(build) {
 build.onLoad({filter:/\.mjs$/},a=>{
  const name=path.relative(base,a.path);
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
    change("window.open(journal?'/#'+journal:'../'+data.links[id],'_blank','noopener,noreferrer');","if(id==='world')show('map');else window.open('community.html#'+id,'_blank','noopener,noreferrer');");
    change("if(Object.hasOwn(data.services,k)){save();window.open(feed?'/#'+k:data.services[k],'_blank','noopener,noreferrer');return;}","if(Object.hasOwn(data.services,k)){save(); if(k==='notices'){show('news');}else if(k==='events'){show('today');}else toast(say('在线服务未连接','Online service unavailable'));return;}");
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
 const result=fs.readFileSync(path.join(base,html),'utf8')
  .replace(/<script type="importmap">.*?<\/script>/,'')
  .replace('<script type="module" src="'+name+'"></script>','<script src="files.js"></script><script src="loader.js"></script><script src="'+file+'"></script>')
  .replace('href="./" target','href="./index.html" target');
 fs.writeFileSync(path.join(out,html),result);
}
(async()=>{
 await make('campus.js','main.mjs');await make('lab/studio.js','lab/workbench.mjs');
 let html=fs.readFileSync(path.join(base,'community.html'),'utf8')
 .replace("const url=new URL('./',location.href);","const url=new URL('./index.html',location.href);")
 .replace('screen="home", filter=',"screen=({profile:'profile',channels:'messages',forum:'home',space:'home'})[location.hash.slice(1)]||'home', filter=")
 .replace('<button type="button" id="originalCommunity">原社区</button>','')
 .replace("note.querySelector('button').onclick=originalCommunity;",'')
 .replace(/function originalCommunity\(\)\{[\s\S]*?\n\}/,'');
 fs.writeFileSync(path.join(out,'community.html'),html);
})().catch(e=>{console.error(String(e));process.exitCode=1;});
