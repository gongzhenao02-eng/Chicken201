'use strict';
// Lab only. Read the uploaded, unmapped GL level back and compare every byte
// (including transparent colour channels) before considering an upload path.
const {allocate,write}=require('./session.cjs');
const fs=require('node:fs'),path=require('node:path');
async function run(){
  const [site,folder,trial='compare']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site);
  const {p,url}=session;
  try{
    await p.route(url+'upload-lab',route=>route.fulfill({status:200,contentType:'text/html',body:
      '<!doctype html><script type="importmap">{"imports":{"three":"/vendor/three.module.js"}}</script>'}));
    await p.goto(url+'upload-lab');
    p.on('console',msg=>{if(['log','error'].includes(msg.type()))console.log(msg.text().slice(0,170))});
    const result=await p.evaluate(async trial=>{
      const stage=trial==='production'?(await import('./warm105.mjs')).stageMap:null;
      const T=await import('three'),r=new T.WebGLRenderer(),gl=r.getContext();
      const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
      const source=await (await fetch('ab/academic.glb')).arrayBuffer();
      const n=new DataView(source).getUint32(12,true);
      const info=JSON.parse(new TextDecoder().decode(new Uint8Array(source,20,n)));
      const blobs=info.images.map(({mimeType,bufferView})=>{
        const {byteLength,byteOffset=0}=info.bufferViews[bufferView];
        return new Blob([new Uint8Array(source,28+n+byteOffset,byteLength)],{type:mimeType});
      });
      blobs.push(await (await fetch('ab/grounds.jpg')).blob());
      const roster=await (await fetch('npc-director/assets/models/cozy-knitwear.glb')).arrayBuffer();
      const size=new DataView(roster).getUint32(12,true);
      const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(roster,20,size)));
      const {mimeType,bufferView}=meta.images[0],{byteLength,byteOffset=0}=meta.bufferViews[bufferView];
      blobs.push(new Blob([new Uint8Array(roster,28+size+byteOffset,byteLength)],{type:mimeType}));
      const opts={premultiplyAlpha:'none',colorSpaceConversion:'none'};
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const ts=()=>performance.now();
      async function read(tex,level=0){
        const target=gl.createFramebuffer(),{width,height}=tex.image;
        const data=new Uint8Array(4*(width>>level)*(height>>level));
        gl.bindFramebuffer(gl.FRAMEBUFFER,target);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,r.properties.get(tex).__webglTexture,level);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('read not supported');
        gl.readPixels(0,0,width>>level,height>>level,gl.RGBA,gl.UNSIGNED_BYTE,data);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(target);
        const status=gl.getError();if(status)throw Error('gl error '+status);
        return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
      }
      const rows=[];
      for(const [idx,blob] of blobs.entries()){
        const image=await createImageBitmap(blob,opts),{width,height}=image;
        for(const kind of stage?['original','production']:['original','stripe','clip','canvas']){
          const tex=new T.Texture(image);
          tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;
          const start=ts(),times=[];
          const tile=Math.max(128,Math.floor(1024*1024/width));
          const observe=(name,t)=>times.push([name,ts()-t]);
          let t=ts();
          if(kind==='original'){
            r.initTexture(tex);observe('init',t);
          }else if(kind==='production'){
            const get=gl.getParameter;
            let sync=0;
            gl.getParameter=function(k){
              if([gl.UNPACK_ROW_LENGTH,gl.UNPACK_IMAGE_HEIGHT,gl.UNPACK_SKIP_PIXELS,gl.UNPACK_SKIP_ROWS,gl.UNPACK_SKIP_IMAGES].includes(k))sync++;
              return get.apply(this,arguments);
            };
            try{
              await stage(r,tex,async()=>{observe('stage',t);await frame();t=ts()},()=>true);
              observe('stage',t);
            }finally{gl.getParameter=get}
            if(/Windows/i.test(navigator.userAgent)&&sync)throw Error('Synchronous unpack readbacks '+sync);
            for(const k of [gl.UNPACK_ROW_LENGTH,gl.UNPACK_IMAGE_HEIGHT,gl.UNPACK_SKIP_PIXELS,gl.UNPACK_SKIP_ROWS,gl.UNPACK_SKIP_IMAGES])
              if(gl.getParameter(k)!==0)throw Error('Pixel-store leak '+k);
          }else{
            tex.source.dataReady=false;
            r.initTexture(tex);tex.source.dataReady=true;observe('alloc',t);
            const src=new T.Texture(),pos=new T.Vector2();
            let canvas,ctx;
            if(kind==='canvas'){
              canvas=new OffscreenCanvas(width,tile);
              ctx=canvas.getContext('2d',{willReadFrequently:true});
            }
            for(let i=0;i<height;i+=tile){
              const h=Math.min(tile,height-i);
              await frame();t=ts();
              tex.generateMipmaps=i+h===height;
              pos.set(0,i);
              let box=null;
              if(kind==='stripe'){
                src.image=await createImageBitmap(image,0,i,width,h,opts);
                observe('crop',t);t=ts();
              }else if(kind==='clip'){
                src.image=image;
                box=new T.Box2(new T.Vector2(0,i),new T.Vector2(width,i+h));
              }else{
                ctx.drawImage(image,0,i,width,h,0,0,width,h);
                const a=ctx.getImageData(0,0,width,h);
                src.image=a;observe('canvas',t);t=ts();
              }
              r.copyTextureToTexture(src,tex,box,pos);observe('copy',t);
              if(kind==='stripe')src.image.close();
            }
            src.dispose();
          }
          const wall=ts()-start;
          const hash=await read(tex),mip=await read(tex,2);
          const reference=rows.find(a=>a.idx===idx);
          const matches=!reference||reference.hash===hash&&reference.mip===mip;
          rows.push({idx,width,height,kind,wall,times,hash,mip,matches});
          console.log([width,kind,'wall',Math.round(wall),'peak',Math.max(...times.map(a=>a[1])).toFixed(2),'same',matches].join(' '));
          tex.dispose();await frame();
        }
        image.close();
      }
      r.dispose();
      return {gpu,rows};
    },trial);
    write(path.join(folder,'upload.json'),result);
    if(trial==='production'&&result.rows.some(q=>!q.matches))throw Error('Upload mismatch');
  }finally{await session.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
