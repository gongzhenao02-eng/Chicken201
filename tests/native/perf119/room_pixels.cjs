'use strict';
// Compare level-zero GPU texels, after Chrome/Edge rasterize every room image.
// One copy of a room at a time; no readback on the production path.
const {allocate,write}=require('./session.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function test(){
  const [site,out,baseline=site]=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const s=await allocate(site),{p,url}=s;
  try{
    await p.route(url+'texels',q=>q.fulfill({status:200,contentType:'text/html',body:
      '<!doctype html><script type="importmap">{"imports":{"three":"/vendor/three.module.js"}}</script>'}));
    await p.route(url+'room-original.mjs',q=>q.fulfill({status:200,contentType:'text/javascript',
      body:fs.readFileSync(path.join(baseline,'native/rooms101.mjs'))}));
    await p.goto(url+'texels');
    const result=await p.evaluate(async()=>{
      const T=await import('three'),{rooms101}=await import('./rooms101.mjs');
      const {rooms101:before}=await import('./room-original.mjs');
      const r=new T.WebGLRenderer({antialias:true}),gl=r.getContext();
      const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
      const fb=gl.createFramebuffer(),rows=[];
      const create=HTMLCanvasElement.prototype.getContext;
      let peak=null;
      function texels(map){
        const {width:w,height:h}=map.image;
        r.initTexture(map);
        const tex=r.properties.get(map).__webglTexture;
        const previous=gl.getParameter(gl.FRAMEBUFFER_BINDING);
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete frame');
        const a=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);
        gl.bindFramebuffer(gl.FRAMEBUFFER,previous);
        if(gl.getError())throw Error('Readback failed');
        return a;
      }
      for(const lang of ['zh','en'])for(const letter of 'ABCDEGH'){
        function png(img){
          if(img.toDataURL)return img.toDataURL();
          const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
          c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img.data),c.width,c.height),0,0);
          return c.toDataURL();
        }
        function build(force){
          const world=new T.Scene(),state={dorm:{},prefs:{quality:'dynamic'}};
          const room=(force?before:rooms101)(world,state,{lang},r);
          if(force)HTMLCanvasElement.prototype.getContext=function(type,options){
            return create.call(this,type,type==='2d'?undefined:options);
          };
          try{room.update(letter,.016)}finally{HTMLCanvasElement.prototype.getContext=create}
          const maps=new Set();
          world.traverse(o=>{if(o.material?.map)maps.add(o.material.map)});
          return {maps:[...maps],room};
        }
        const a=build(true),b=build(false);
        if(a.maps.length!==b.maps.length)throw Error('Room layout changed');
        for(const [i,map] of a.maps.entries()){
          const x=texels(map),y=texels(b.maps[i]);
          if(x.length!==y.length)throw Error('Map size changed');
          let peakDiff=0,delta=0,changed=0,strong=0;
          for(let j=0;j<x.length;j+=4){
            let m=0;
            for(let c=0;c<4;c++){
              const d=Math.abs(x[j+c]-y[j+c]);m=Math.max(m,d);delta+=d;
            }
            peakDiff=Math.max(peakDiff,m);if(m)changed++;if(m>12)strong++;
          }
          const item={lang,letter,i,height:map.image.height,pixels:x.length/4,peakDiff,changed,strong,delta};
          rows.push(item);
          if(!peak||peak.item.delta<delta)peak={item,a:png(map.image),b:png(b.maps[i].image)};
        }
        a.room.dispose();b.room.dispose();
        if(r.info.memory.textures!==0)throw Error('Texture count after teardown');
        await new Promise(requestAnimationFrame);
      }
      gl.deleteFramebuffer(fb);r.dispose();return {gpu,rows,peak};
    });
    const {gpu,rows,peak}=result;
    for(const id of ['a','b'])fs.writeFileSync(path.join(out,id+'.png'),Buffer.from(peak[id].split(',')[1],'base64'));
    write(path.join(out,'pixels.json'),{gpu,rows,worst:peak.item});
    const sum=k=>rows.reduce((n,v)=>n+v[k],0);
    console.log(gpu,'maps',rows.length,'pixels',sum('pixels'),'changed',sum('changed'),'above12',sum('strong'),
      'MAE',sum('delta')/(sum('pixels')*4),'worst',JSON.stringify(peak.item));
    assert(rows.length>30&&sum('pixels')>0);
  }finally{await s.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
