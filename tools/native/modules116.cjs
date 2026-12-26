// Bundle the static graph; esbuild keeps lazy imports lazy. The original graph
// remains available as a recovery path and for the single-file portable build.
const fs=require('node:fs'),path=require('node:path');
let esbuild;
try{esbuild=require('esbuild')}catch(e){if(e.code==='MODULE_NOT_FOUND')process.exit(42);throw e}
const base=path.resolve(process.argv[2]);
async function pack(){
 const arrival=require("./menu116.cjs")(base);
 const {outputFiles}=await esbuild.build({
  absWorkingDir:base,entryPoints:{run116:'main.mjs',lens116:'view.mjs'},
  format:'esm',bundle:true,splitting:true,platform:'browser',target:'es2022',
  minifyWhitespace:true,minifyIdentifiers:true,minifySyntax:false,
  legalComments:'inline',charset:'utf8',external:['three'],chunkNames:'part116-[hash]',
  outExtension:{'.js':'.mjs'},outdir:base,write:false,
  plugins:[arrival.plugin,{name:'retain-module-relative-assets',setup(build){
   build.onLoad({filter:/\.m?js$/},args=>{
    if(path.dirname(args.path)===base)return;
    const source=fs.readFileSync(args.path,'utf8');
    if(!source.includes('import.meta.url'))return;
    const rel=path.relative(base,args.path).split(path.sep).join('/');
    return {contents:source.replaceAll('import.meta.url','new URL('+JSON.stringify(rel)+',import.meta.url).href'),loader:'js',resolveDir:path.dirname(args.path)};
   });
  }}]
 });
 for(const file of outputFiles)fs.writeFileSync(file.path,file.contents);
 process.stdout.write(JSON.stringify([arrival.file,...outputFiles.map(file=>path.basename(file.path))]));
}
pack().catch(e=>{console.error(e);process.exitCode=1});
