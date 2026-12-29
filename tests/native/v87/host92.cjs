// Exercise browser cancellation while the Web launcher waits on a file.
// Drive the real request handler with deterministic asynchronous boundaries,
// without binding a port or opening the player's campus directory.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {Readable, Writable} = require('node:stream');
const {finished} = require('node:stream/promises');
const file = path.resolve(process.argv[2] || 'tools/native/Start-DKU.cjs');
const root = path.dirname(file);
const asset = 'native/index.html';
const content = Buffer.from('<html>Ready</html>');
const meta = {size:content.length,ino:1,mtimeMs:101,ctimeMs:110,isFile:()=>true};
let handle, resolveFile, statFile, reads=0;
const api = {
  ...fs,
  realpathSync:dir=>dir,
  readFileSync:name=>{
    assert.equal(name, path.join(root,'campus-files.json'));
    return JSON.stringify([asset]);
  },
  realpath(name,cb) {
    assert.equal(name,path.join(root,asset));
    resolveFile = ()=>cb(null,name);
  },
  stat(name,cb) {
    assert.equal(name,path.join(root,asset));
    statFile = ()=>cb(null,meta);
  },
  createReadStream() {
    reads++;
    return Readable.from([content]);
  }
};
vm.runInNewContext(fs.readFileSync(file,'utf8'), {
  __dirname:root,process:{env:{DKU_PORT:'4173'}},console,
  require(name) {
    if (name==='node:http') return {createServer(fn) {
      handle=fn;
      return {once(){return this},listen(){}};
    }};
    return name==='node:fs'?api:require(name);
  }
}, {filename:file});
function get(method='GET',headers={}) {
  resolveFile=statFile=undefined;
  const res=new Writable({write(bytes,enc,done){res.parts.push(bytes);done()}});
  res.parts=[];
  res.writeHead=(status,fields)=>{
    assert(!res.destroyed,'Response already closed');
    res.status=status;res.fields=fields;
  };
  handle({url:'/'+asset,method,headers:{host:'127.0.0.1:4173',...headers}},res);
  return res;
}
async function test() {
  for(const phase of ['lookup','stat']) {
    const cancelled=get();
    if(phase==='stat')resolveFile();
    cancelled.destroy();
    if(phase==='lookup')resolveFile();
    if(statFile)statFile();
    assert.equal(reads,0);
  }
  const res=get();
  resolveFile();statFile();
  await finished(res);
  assert.equal(reads,1);
  assert.equal(res.status,200);
  assert.equal(res.fields['Content-Length'],content.length);
  assert(Buffer.concat(res.parts).equals(content));
  const tag=res.fields.ETag;
  assert(tag);
  for(const [verb,headers,code] of [['HEAD',{},200],['GET',{'if-none-match':tag},304]]) {
    const other=get(verb,headers);
    resolveFile();statFile();
    await finished(other);
    assert.equal(other.status,code);
    assert.equal(other.parts.length,0);
    assert.equal(reads,1);
  }
  console.log('Launcher survived two cancelled loads, next GET, HEAD and conditional refresh passed');
}
test().catch(e=>{console.error(e);process.exitCode=1});
