// Exercise the exact cast loader and its local ground() function without
// starting WebGL or decoding the character library.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {approachLevel} from '../../../dku-online/src/native87/approaches.mjs';
const root=new URL('../../../dku-online/',import.meta.url);
const source=readFileSync(new URL('src/native87/cast.ts',root),'utf8');
const start=source.indexOf('function heightIndex118('),end=source.indexOf('export async function company(',start);
// The renderer also initializes vehicles between the height index and ground().
const declaration='const heights=heightIndex118(spec.ground);';
const begin=source.indexOf(declaration,end),groundStart=source.indexOf('function ground(',begin);
const stop=source.indexOf('function spawn(',groundStart);
assert.ok(start>0&&end>start&&begin>end&&groundStart>begin&&stop>groundStart);
const helper=source.slice(start,end);
const build=new Function(helper+'return heightIndex118;')();
const production=new Function('s','spec','approachLevel',helper+declaration+source.slice(groundStart,stop)+'return ground;');
const data=JSON.parse(readFileSync(new URL('native/pack/campus.json',root)));
const runs=data.cast.ground;

// Original V117 (06ab6de) expansion and exact interpolation order.
function expand(rows){
  const heights=new Map();
  for(const [base,len,y] of rows)for(let i=0;i<len;i++)heights.set(base+i,y*.001);
  return heights;
}
function baseline(s,heights){
  return function ground(x,z){
    if(s.dorm?.active())return s.dorm.elevation(x,-z);
    if(s.scene!=='campus')return 0;
    const surveyed=approachLevel(x,z)??s.terrain?.ground(x,z);
    if(surveyed!==undefined)return surveyed;
    const roadRow=s.data.loop83.height[Math.round(z*2)];
    if(roadRow){
      const q=Math.round(x*2);
      for(const [start,end,millimetres] of roadRow){
        if(q>=start&&q<=end)return millimetres*.001;
      }
    }
    const a=Math.floor(4*x),b=Math.floor(4*z),f=4*x-a,g=4*z-b,i=a*8192+b;
    const row=n=>(heights.get(n)??.004)*(1-f)+(heights.get(n+8192)??.004)*f;
    return row(i)*(1-g)+row(i+1)*g;
  };
}
const odd=[NaN,-Infinity,Infinity,Number.MIN_SAFE_INTEGER,Number.MAX_SAFE_INTEGER,-0,0,null,undefined,'.5',.5,1n];
for(const rows of [
  [],[[0,1,0]],[[1,1,-0]],[[0,2,2],[1,3,3]],[[120,1,40000],[-1,1,-1]],
  [[2,1,3],[0,1,4]],[[.5,3,4]],[[1,1.1,0]],[[0,1,.5]],[[0,2,NaN]],
  [[0,0,0]],[[0,1,32768]],[[1,1,-32769]],[[2147483647,3,5]],[[-2147483649,1,1]],
  [[1,1,1],[33554433,1,2]],[[-2048,1024,-32768],[0,4096,32767],[8789,1,121]],
  [[-2147483648,2,11],[-2147481600,4,13]],[[2147481600,2047,51]],
  [[NaN,2,80]],[[0,1,1],['2',2,3]],[[0,1,1],[9,2,3],[20,-5,5]]
]){
  const table=build(rows),ref=expand(rows);
  for(const k of [...odd,...ref.keys()])assert.equal(table.get(k),ref.get(k));
  for(const [start,n] of rows)for(let i=-2;i<n+2;i++)assert.equal(table.get(start+i),ref.get(start+i));
}
const table=build(runs),ref=expand(runs);
assert.ok(!(table instanceof Map),'the actual campus pack must use the compact representation');
const first=runs[0][0],endKey=runs.at(-1)[0]+runs.at(-1)[1];
let cells=0,poses=0;
function compare(key){assert.equal(table.get(key),ref.get(key));cells++;}
for(const key of odd)compare(key);
if(process.env.EXHAUSTIVE){
  for(let key=first-1;key<=endKey;key++)compare(key);
}else{
  for(const key of ref.keys())compare(key);
  for(const [a,n] of runs)for(const k of [a-1,a+n,a-8192,a+8192])compare(k);
  for(let key=first;key<=endKey;key+=1024){compare(key-1);compare(key);compare(key+1);}
}
const s={scene:'campus',data};
const before=baseline(s,ref),after=production(s,data.cast,approachLevel);
function check(x,z){assert.equal(after(x,z),before(x,z));poses++;}
for(const key of ref.keys()){
  const a=Math.floor((key+4096)/8192),b=key-a*8192;
  check(a*.25,b*.25);
  check((a+.61731)*.25,(b+.99821)*.25);
  check((a-.125)*.25,(b-.5)*.25);
}
for(const x of [NaN,Infinity,-Infinity,0,-0,1e30,3.7,-5.91])for(const z of [NaN,Infinity,0,-0,5,-2])check(x,z);
for(const [row,road] of Object.entries(data.loop83.height))
  for(const [a,b] of road){check(a*.5,row*.5);check(b*.5,row*.5);}
s.terrain={ground:(x,z)=>x*z};
check(-148.8,170);check(0,0);check(35,37);
s.scene='library';check(1.7,-3.2);
s.dorm={active:()=>true,elevation:(x,y)=>x+y*4};check(9.18,1.3);

let bytes=0;
const arrays=['Int32Array','Uint32Array','Int16Array'];
const observed=new Function(...arrays,helper+'return heightIndex118;')(...arrays.map(name=>
  class extends globalThis[name]{constructor(length){super(length);bytes+=this.byteLength;}}
));
observed(runs);
assert.ok(bytes>0&&bytes<512*1024);
console.log('PASS exact V117 ground lookup, interpolation, overrides and compatibility',{cells,poses,runs:runs.length,bytes});

if(process.env.BENCHMARK){
  const keys=new Int32Array(340000);
  for(let i=0;i<keys.length/4;i++){
    const [a,n]=runs[(i*3029)%runs.length],k=a+i%n;
    keys.set([k,k+1,k+8192,k+8193],4*i);
  }
  const makeProbe=()=>new Function('table','keys',
    'let sum=0;for(let i=0;i<keys.length;i++)sum+=table.get(keys[i])??.004;return sum;');
  const profiles=[expand,build].map(fn=>({fn,probe:makeProbe(),init:[],lookups:[]}));
  const expected=profiles[0].probe(ref,keys);
  for(let i=0;i<11;i++)for(const profile of i%2?profiles.slice().reverse():profiles){
    globalThis.gc?.();
    const {fn,probe}=profile,t=performance.now(),index=fn(runs),built=performance.now();
    const total=probe(index,keys),done=performance.now();
    assert.equal(total,expected);
    if(i>=4){profile.init.push(built-t);profile.lookups.push(done-built);}
  }
  const med=a=>+a.sort((a,b)=>a-b)[Math.floor(a.length/2)].toFixed(3);
  for(const {fn,init,lookups} of profiles)console.log(fn.name,{buildMs:med(init),lookup340000ms:med(lookups)});
}
