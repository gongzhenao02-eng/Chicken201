// Start the stock loopback host or reuse it. Always keep the same origin as
// the user's journal and offline cache. Refuse unrelated listeners.
const path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const {execFile}=require('node:child_process');
const root=__dirname,flags=new Set(process.argv.slice(2));
const port=Number(process.env.DKU_PORT||4173);
const host='127.0.0.1';
const url='http://'+host+':'+port+'/native/'+(flags.has('--safe')?'?safe=1':'');
function probe(){
  const expected=fs.readFileSync(path.join(root,'native','sw.js'));
  return new Promise(resolve=>{
    const req=http.get({host,port,path:'/native/sw.js',agent:false,timeout:2500},res=>{
      if(res.statusCode!==200||+res.headers['content-length']!==expected.length){res.resume();return resolve('occupied');}
      let received=0;
      res.on('data',chunk=>{
        if(!chunk.equals(expected.subarray(received,received+chunk.length))){resolve('occupied');res.destroy();}
        received+=chunk.length;
      });
      res.on('end',()=>resolve(received===expected.length?'ours':'occupied'));
      res.on('error',()=>resolve('occupied'));
    });
    req.on('timeout',()=>{resolve('occupied');req.destroy()});
    req.on('error',err=>resolve(err.code==='ECONNREFUSED'?'free':'occupied'));
  });
}
async function main(){
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid DKU_PORT');
  const current=await probe();
  if(current==='occupied')throw Error('Port '+port+' belongs to a different service. The active server was left untouched.');
  if(current==='free'){
    if(flags.has('--check'))throw Error('DKU campus is offline.');
    process.env.DKU_PORT=String(port);
    require(path.join(root,'Start-DKU.cjs'));
    if(await probe()!=='ours')throw Error('Campus did not start. Check the address printed above.');
    console.log('Keep this window open while playing. Ctrl+C stops the campus.');
  }else console.log('Reusing the local DKU campus.');
  console.log(url);
  if(!flags.has('--no-open')&&!flags.has('--check')&&process.platform==='win32'){
    execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true},e=>{
      if(e)console.warn('Open the address above in your browser.');
    });
  }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
