// Local, read-only host for the unpacked Web edition. No npm packages or JVM.
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const requested=process.env.DKU_PORT;
const port=requested===undefined?4173:Number(requested);
if(!Number.isInteger(port)||port<1024||port>65535){
  console.error('DKU_PORT must be an integer from 1024 to 65535');
  process.exit(2);
}
const root=fs.realpathSync(__dirname);
const files=new Set(JSON.parse(fs.readFileSync(path.join(root,'campus-files.json'),'utf8')));
const {pipeline}=require('node:stream');
// File identity is only a conditional HTTP validator for this loopback server.
// The offline installer independently checks every resource against SHA-256.
function validator(stat){
  return 'W/"dku85-'+[stat.ino,stat.size,stat.mtimeMs,stat.ctimeMs]
    .map(n=>n.toString(36)).join('-')+'"';
}
function matches(value,tag){
  return value&&value.split(',').some(s=>s.trim()==='*'||s.trim().replace(/^W\//,'')===tag.slice(2));
}
// A single audio byte range. Ignore malformed or multipart fields. Invalid
// positions in a syntactically valid request get a 416 with the real size.
function audioSpan(field,size){
  if(!field)return null;
  const m=/^bytes=(\d*)-(\d*)$/i.exec(field.trim());
  if(!m||!(m[1]||m[2]))return null;
  const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
  const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
  return start>end||start>=size?{bad:true}:{start,end};
}
const mime={js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',json:'application/json',
  svg:'image/svg+xml',wav:'audio/wav',mp3:'audio/mpeg',glb:'model/gltf-binary',png:'image/png',jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2',otf:'font/otf',txt:'text/plain'};
http.createServer((req,res)=>{
  function fail(code){res.writeHead(code);res.end();}
  if(!['GET','HEAD'].includes(req.method))return fail(405);
  if(req.headers.host!=='127.0.0.1:'+port)return fail(400);
  let name;
  try{
    name=decodeURIComponent(req.url.split('?')[0]).slice(1);
  }catch{return fail(400);}
  if(name===''){res.writeHead(302,{Location:'/native/'});res.end();return;}
  if(name.endsWith('/'))name+='index.html';
  // Static editions have no live event service. The client can stop polling.
  if(name==='api/hosts'){
    res.writeHead(204,{'Cache-Control':'no-store','X-DKU-Local':'1'});
    res.end();return;
  }
  if(!files.has(name))return fail(404);
  const file=path.resolve(root,name);
  // A reload or tab close can cancel a request during either lookup.
  // Starting a pipeline on a destroyed response can throw synchronously.
  const cancelled=()=>res.destroyed||res.writableEnded||res.socket?.destroyed;
  fs.realpath(file,(err,real)=>{
    if(cancelled())return;
    if(err||real!==file||!file.startsWith(root+path.sep))return fail(404);
    fs.stat(real,(err,stat)=>{
      if(cancelled())return;
      if(err||!stat.isFile())return fail(404);
      const etag=validator(stat);
      const headers={ETag:etag,'Cache-Control':'private, no-cache','X-Content-Type-Options':'nosniff'};
      if(matches(req.headers['if-none-match'],etag)){
        res.writeHead(304,headers);
        return res.end();
      }
      // Loopback only. Avoid compressing 174 MiB of geometry in the same
      // CPU budget as the game's shader compilation and model decoding.
      const audio=/\.(mp3|wav)$/i.test(name);
      if(audio)headers['Accept-Ranges']='bytes';
      // A weak validator cannot authorize an If-Range response.
      const span=audio&&req.method==='GET'&&!req.headers['if-range']&&audioSpan(req.headers.range,stat.size);
      if(span?.bad){
        res.writeHead(416,{...headers,'Content-Range':'bytes */'+stat.size,'Content-Length':0});
        return res.end();
      }
      if(span)headers['Content-Range']='bytes '+span.start+'-'+span.end+'/'+stat.size;
      res.writeHead(span?206:200,{...headers,'Content-Type':mime[path.extname(name).slice(1)]||'application/octet-stream',
        'Content-Length':span?span.end-span.start+1:stat.size});
      if(req.method==='HEAD')return res.end();
      const options={highWaterMark:stat.size>=1048576?262144:65536};
      const input=fs.createReadStream(real,span?{...options,...span}:options);
      pipeline(input,res,err=>{if(err)res.destroy();});
    });
  });
}).once('error',err=>{console.error(err.message);process.exitCode=1;})
.listen(port,'127.0.0.1',()=>console.log('DKU Online  ·  http://127.0.0.1:'+port+'/native/  ·  Ctrl+C'));
