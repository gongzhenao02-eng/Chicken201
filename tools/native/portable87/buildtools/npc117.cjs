// Keep Studio's own HTML, rendering and route validation on file://. Resolve
// its imports relative to native/ so it shares the portable asset queue.
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
module.exports=async function studio(base,out,portable){
 const folder=path.join(out,'npc-director');
 fs.mkdirSync(folder,{recursive:true});
 const vendor=path.resolve(base,'../vendor');
 await esbuild.build({
  entryPoints:[path.join(base,'npc-director/src/demo.mjs')],outfile:path.join(folder,'editor.js'),
  format:'iife',target:'es2021',platform:'browser',bundle:true,minifyWhitespace:true,
  charset:'utf8',legalComments:'inline',plugins:[portable],
  alias:{'three/addons/loaders/GLTFLoader.js':path.join(vendor,'GLTFLoader.js'),three:path.join(vendor,'three.module.js')}
 });
 const html=fs.readFileSync(path.join(base,'npc-director/editor.html'),'utf8')
  .replace('<head>','<head><base href="../">')
  .replace('href="./style.css"','href="npc-director/style.css"')
  .replace('src="../design/bridge112.js"','src="design/bridge112.js"')
  .replace(/<script type="importmap">.*?<\/script>/,'')
  .replace('<script type="module" src="./src/demo.mjs"></script>',
    '<script src="files.js"></script><script src="loader.js"></script><script src="npc-director/editor.js"></script>');
 if(!html.includes('src="npc-director/editor.js"')||!html.includes('href="npc-director/style.css"')||
    !html.includes('src="design/bridge112.js"')||!html.includes('<base href="../">'))throw Error('Review portable NPC Studio entry');
 fs.writeFileSync(path.join(folder,'editor.html'),html);
 fs.copyFileSync(path.join(base,'npc-director/style.css'),path.join(folder,'style.css'));
};
