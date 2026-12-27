'use strict';
// Disposable attribution test only. "blank", "nomip" and "raw" deliberately
// change the image. Never use them for an acceptance score or a screenshot.
// Use R10 or the original build, prior to the optional room cache.
const {allocate,boot,observeGame,write,delay,snapshot,diagnostics}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function main(){
  const [site,folder,hall='A',count='2']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site),{p,info}=session,d=drive(p);
  try{
    const start=await boot(session);
    await observeGame(p);await hook(p);await delay(2500);
    if(process.env.TEXTURE_PATHS){
      await p.evaluate(require('./canvas_paths.cjs').install);
      const test=await p.evaluate(()=>textureChecks104);
      console.log('levels',JSON.stringify(test));write(path.join(folder,'pixels.json'),test);
    }
    await p.evaluate(async()=>{
      const T=await import('three');
      const {r,world}=inspect104,gl=r.getContext(),ctx=HTMLCanvasElement.prototype.getContext;
      const original=world.onBeforeRender,offs=new WeakMap();
      const stats=window.room104={rows:[],current:null};
      HTMLCanvasElement.prototype.getContext=function(key,options){
        const row=stats.current;
        if(key!=='2d'||this.width!==1024||!row||!game104.s.dorm.active())return ctx.apply(this,arguments);
        row.canvases.push([this.width,this.height]);
        const off=row.mode.includes('off'),flip=off||['flip','tight','read-invert','read-typed-invert'].includes(row.mode);
        const attr={...options};
        if(['opaque','tight','off-opaque'].includes(row.mode))attr.alpha=false;
        if(row.mode.startsWith('read'))attr.willReadFrequently=true;
        if(row.mode==='read-solid')attr.alpha=false;
        const target=off?new OffscreenCanvas(this.width,this.height):this;
        if(off)offs.set(this,target);
        const c=off?target.getContext(key,attr):ctx.call(this,key,attr);
        if(flip){c.translate(0,this.height);c.scale(1,-1)}
        return c;
      };
      for(const name of ['texSubImage2D','texImage2D','texStorage2D','generateMipmap']){
        const f=gl[name];
        gl[name]=function(...args){
          const row=stats.current;if(!row)return f.apply(this,args);
          const t=performance.now(),v=f.apply(this,args);
          row.gl.push([name,t,performance.now()-t,args.at(-1)?.constructor?.name]);
          return v;
        };
      }
      world.onBeforeRender=function(renderer,...other){
        const row=stats.current;
        if(row&&!row.pre&&game104.s.dorm.active()&&!r.getRenderTarget()){
          row.pre=performance.now();
          const maps=new Set();
          for(const o of world.children){
            if(!o.name.startsWith('Residence '))continue;
            o.traverse(n=>{if(n.material?.map?.isCanvasTexture)maps.add(n.material.map)});
          }
          row.maps=maps.size;
          for(const m of maps){
            if(row.mode==='pbo')texturePath104(m,row.mode);
            if(row.mode.startsWith('read-')||row.mode==='pixels'){
              const c=m.image,bytes=c.getContext('2d').getImageData(0,0,c.width,c.height);
              // The test runs on the build prior to the room cache. These
              // conversions never change a map retained by another caller.
              if(row.mode.includes('typed')){
                m.isDataTexture=true;
                m.image={data:new Uint8Array(bytes.data.buffer),width:c.width,height:c.height};
              }else m.image=bytes;
              if(row.mode.includes('invert'))m.flipY=false;
            }
            if(row.mode==='blank'){
              const c=document.createElement('canvas');c.width=c.height=4;m.image=c;
            }
            if(row.mode==='nomip'){m.generateMipmaps=false;m.minFilter=T.LinearFilter}
            if(row.mode==='raw')m.colorSpace=T.NoColorSpace;
            if(row.mode==='tight'||row.mode==='premult')m.premultiplyAlpha=true;
            if(row.mode==='tight'||row.mode==='flip')m.flipY=false;
            const off=offs.get(m.image);
            if(off){
              const bitmap=off.transferToImageBitmap();m.flipY=false;m.image=bitmap;
              m.addEventListener('dispose',()=>bitmap.close());
            }
          }
          row.init=performance.now()-row.pre;
        }
        return original.call(this,renderer,...other);
      };
    });
    const trials=process.env.CANVAS_MODES?.split(',')||(process.env.TEXTURE_PATHS?
      ['default','pbo','read','read-data','read-typed','read-typed-invert','read-invert','read-solid','pixels']:['default','blank','nomip','premult','raw','opaque','read','flip','tight','off','off-opaque']);
    for(let i=0;i<+count;i++){
      for(const mode of i%2?[...trials].reverse():trials){
        await p.evaluate(mode=>{
          const row=room104.current={mode,begin:performance.now(),canvases:[],gl:[]};
          room104.rows.push(row);
        },mode);
        await d.dorm(hall);await delay(330);
        const result=await p.evaluate(()=>{const a=room104.current;room104.current=null;return a});
        assert(result.maps>=1,JSON.stringify(result).slice(0,230));
        console.log(mode,result.maps,'JS uploads',result.gl.reduce((a,e)=>a+e[2],0).toFixed(2));
        await d.outside(hall);await delay(360);
      }
    }
    const rows=await p.evaluate(()=>room104.rows);
    const data=await snapshot(p);
    const e=data.raw.events.find(e=>e.kind==='segment'),origin=data.log.markers.find(m=>m.selected).t-e.atMs;
    const f=data.raw.fields;
    for(const q of rows){
      const near=data.raw.rows.filter(r=>r[0]+origin>=q.pre-60&&r[0]+origin<=q.pre+260);
      const peaks=keys=>keys.map(k=>Math.max(0,...near.map(r=>r[f.indexOf(k)]||0)));
      q.peak=peaks(['frameCpuMs','gpuMs','uploadMs','callbackMs','textureUploads']);
      console.log(q.mode,...q.peak.map(v=>v.toFixed(1)));
    }
    write(path.join(folder,'canvas.json.gz'),{info,start,rows,...data});
    assert(!info.crashes.length&&!info.errors.length);
    assert(!info.warnings.some(v=>v.includes('INVALID_OPERATION')),'Unexpected GL diagnostic');
  }catch(e){await diagnostics(p,path.join(folder,'failed'));throw e}finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
