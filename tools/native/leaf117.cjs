// Bake the team's deterministic 12-layer brush once per Web release.
// node tools/native/leaf117.cjs dku-online/native/pack/leaf-mask117.bin
const {writeFileSync}=require('node:fs');
const {gzipSync}=require('node:zlib');
const {createHash}=require('node:crypto');
async function bake(output){
  if(!output)throw Error('Expected an output path for the leaf masks');
  const {paintLeaves117,pixelHash}=await import('../../dku-online/src/native87/leaf117.mjs');
  const pixels=await paintLeaves117();
  const hash=createHash('sha256').update(pixels).digest('hex');
  if(hash!==pixelHash)throw Error('Leaf design changed. Verify pixels before updating the reference hash: '+hash);
  const wire=gzipSync(pixels,{level:9});
  writeFileSync(output,wire);
  console.log('Leaf masks',pixels.length,'->',wire.length,'bytes',hash);
}
bake(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1;});
