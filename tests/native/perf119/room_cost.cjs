'use strict';
// Diagnostic only. Explicit readback drains GL, so these are not gameplay FPS.
// Keep the real room builders, pixel sizes, mipmaps, colour space and meshes.
const {allocate,write}=require('./session.cjs');
const fs=require('node:fs'),path=require('node:path');
async function run(){
  const [site,folder,labels='AHBCDEG',rounds='3',modes='default,cpu,text,big,opaque']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const s=await allocate(site),{p,url}=s;
  try{
    await p.route(url+'room-probe',route=>route.fulfill({status:200,contentType:'text/html',body:
      '<!doctype html><script type="importmap">{"imports":{"three":"/vendor/three.module.js"}}</script>'}));
    await p.goto(url+'room-probe');
    const result=await p.evaluate(async({labels,rounds,modes})=>{
      const T=await import('three'),{rooms101}=await import('./rooms101.mjs');
      const r=new T.WebGLRenderer({antialias:true}),gl=r.getContext();
      const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
      const read=new Uint8Array(4);
      function drain(){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,read)}
      const get=HTMLCanvasElement.prototype.getContext;
      const rows=[],t=()=>performance.now();
      for(let k=0;k<+rounds;k++)for(const letter of labels){
        const order=modes.split(',');
        order.push(...order.splice(0,(k+labels.indexOf(letter))%order.length));
        for(const mode of order){
          await new Promise(requestAnimationFrame);
          const world=new T.Scene(),state={dorm:{},prefs:{quality:'dynamic'}};
          const room=rooms101(world,state,{lang:'zh'},r);
          HTMLCanvasElement.prototype.getContext=function(kind,opt){
            if(kind==='2d'&&this.width===1024){
              if(mode==='cpu'||mode==='text'&&this.height<500||mode==='big'&&this.height>=500)
                opt={...opt,willReadFrequently:true};
              if(mode==='opaque'&&this.height<500)opt={...opt,alpha:false};
            }
            return get.call(this,kind,opt);
          };
          drain();
          const start=t();
          room.update(letter,.016);
          const build=t()-start,maps=new Set();
          world.traverse(o=>{if(o.material?.map)maps.add(o.material.map)});
          const list=[];
          for(const map of maps){
            const a=t();r.initTexture(map);
            list.push({width:map.image.width,height:map.image.height,ms:t()-a});
          }
          const submitted=t();
          drain();
          const end=t(),textures=r.info.memory.textures;
          room.dispose();
          rows.push({k,letter,mode,build,total:end-start,submitted:submitted-start,drain:end-submitted,list,
            textures,after:r.info.memory.textures,lost:gl.isContextLost(),error:gl.getError()});
        }
      }
      HTMLCanvasElement.prototype.getContext=get;
      r.dispose();
      return {rows,gpu};
    },{labels,rounds,modes});
    write(path.join(folder,'room_cost.json'),result);
    if(result.rows.some(x=>x.lost||x.error||x.after))throw Error('Room leak or GL error');
    for(const mode of modes.split(',')){
      const rows=result.rows.filter(o=>o.mode===mode);
      const med=k=>rows.map(x=>x[k]).sort((a,b)=>a-b)[rows.length>>1].toFixed(2);
      console.log(result.gpu.slice(0,23),mode,rows.length,'build submit total',med('build'),med('submitted'),med('total'));
    }
  }finally{await s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
