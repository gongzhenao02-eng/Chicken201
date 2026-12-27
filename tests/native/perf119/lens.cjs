'use strict';
// Same-build differential test for first-person visibility. It holds animation
// phase, forces a fresh planar pass, toggles only the old eye input and reads
// the real canvas. Never use this tab for timings (synchronous readPixels).
const {allocate,boot,observeGame,diagnostics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook,calibrated}=require('./scene.cjs'),{guest}=require('./visual.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

function instrument(view){
  const replace=(from,to)=>{
    assert(view.includes(from)&&view.indexOf(from)===view.lastIndexOf(from),'Review '+from);
    view=view.replace(from,to);
  };
  replace('eye?cam.projectionMatrix.elements:null','eye&&!window.oldEye105?cam.projectionMatrix.elements:null');
  replace('if(then47>=0&&clock-then47<step','if(!window.forceMirror105&&then47>=0&&clock-then47<step');
  return view;
}
function install(){
  const {r,world}=inspect104,gl=r.getContext(),render=r.render;
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  const raw=[0,1].map(()=>new Uint8Array(w*h*4)),px=raw.map(a=>new Uint32Array(a.buffer));
  let next=null,layer=0;
  window.forceMirror105=true;
  r.render=function(scene,cam){
    const out=render.apply(this,arguments);
    if(scene!==world)return out;
    if(r.getRenderTarget()){layer=cam.layers.mask;return out}
    if(next){
      const {slot,done}=next;
      next=null;
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,raw[slot]);
      done({layer,at:performance.now(),matrix:cam.matrixWorld.elements.slice(),
        projection:cam.projectionMatrix.elements.slice(),tri:r.info.render.triangles,calls:r.info.render.calls});
    }
    layer=0;return out;
  };
  function compare(){
    let n=0,peak=0,sum=0,gt12=0,gt40=0,left=w,right=0,top=h,bottom=0;
    for(let i=0;i<px[0].length;i++)if(px[0][i]!==px[1][i]){
      n++;
      let d=0;
      for(let j=4*i;j<4*i+4;j++)d=Math.max(d,Math.abs(raw[0][j]-raw[1][j]));
      peak=Math.max(peak,d);sum+=d;
      if(d>40)gt40++;
      if(d>12){
        gt12++;
        const x=i%w,y=h-1-Math.floor(i/w);
        left=Math.min(left,x);right=Math.max(right,x);
        top=Math.min(top,y);bottom=Math.max(bottom,y);
      }
    }
    return {n,peak,gt12,gt40,sum,box:gt12?[left,top,right,bottom]:null};
  }
  function image(bytes){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const g=canvas.getContext('2d');
    const a=g.createImageData(w,h);
    for(let i=0;i<h;i++)a.data.set(bytes.subarray(4*i*w,4*(i+1)*w),4*(h-i-1)*w);
    g.putImageData(a,0,0);return canvas.toDataURL('image/png').split(',')[1];
  }
  window.lens105=async(count,phase)=>{
    const {orbit,s}=game104;
    if(!s.eyeCamera)throw Error('Expected actual first-person camera');
    const yaw=orbit.yaw,records=[];
    let worst=0,images;
    const take=slot=>new Promise(done=>{window.oldEye105=slot===0;next={slot,done}});
    for(let i=0;i<count;i++){
      orbit.goal=orbit.yaw=yaw+(i+phase)*Math.PI*2/count;
      orbit.pitch=orbit.tilt=[0,.182,-.14,.51,0,0,-.21,.275][i%8];
      await new Promise(requestAnimationFrame);
      const old=await take(0),current=await take(1);
      const delta=compare();
      let control;
      if(delta.gt12>worst){
        worst=delta.gt12;
        images={i,files:raw.map(image)};
      }
      if(delta.gt12){
        await take(0);
        control=compare();
      }
      records.push({i,old,current,delta,control});
    }
    window.oldEye105=false;
    orbit.goal=orbit.yaw=yaw;orbit.pitch=orbit.tilt=0;
    return {records,images};
  };
}
async function main(){
  const [site,folder,count='24',phase='0',resolution='1080',quality='dynamic']=process.argv.slice(2);
  const script=instrument(fs.readFileSync(path.join(site,'native/view.mjs'),'utf8'));
  fs.mkdirSync(folder,{recursive:true});
  const {spawn}=JSON.parse(fs.readFileSync(path.join(site,'native/pack/campus.json')));
  const session=await allocate(site,{context:{serviceWorkers:'block'},prefs:{resolution,quality}});
  const {p,info,url}=session,d=drive(p),scenes={};
  try{
    await p.route(url+'view.mjs',route=>route.fulfill({body:script,contentType:'text/javascript'}));
    await p.addInitScript(guest,{spawn,exact:true});
    const start=await boot(session,{query:'?modules=raw'});
    await observeGame(p);await hook(p);
    let full;
    if(!['low','mobile'].includes(quality))full=await calibrated(p);
    else await delay(20000);
    await p.evaluate(install);
    const sites={gate:null,plaza:null,library:null,waterfront:null,bridge:null,academic:null,dense:null,
      'north-stop':null,'food-pickup-locker':null,forest:null,'brook-walk':null,'sw-turn':null,'pitch-ramp':null,
      pond:null,visitor:[225,145,0],canal:[166,242.45,0],basin:[143,-1,0],fountain:[371,6,0],
      night:[-113,22,0],rain:[-170,-24,0]};
    for(const [spot,fixture] of Object.entries(sites)){
      if(spot==='night')await d.climate('night','clear','winter');
      if(spot==='rain')await d.climate('noon','downpour','spring');
      await d.jump(spot,fixture);await delay(410);
      const {records,images}=await p.evaluate(v=>lens105(...v),[+count,+phase]);
      if(images)for(const [i,bytes] of images.files.entries())
        fs.writeFileSync(path.join(folder,spot+'-'+images.i+'-'+(i?'new':'prior')+'.png'),Buffer.from(bytes,'base64'));
      scenes[spot]=records;
      write(path.join(folder,'lens.json.gz'),{info,full,start,sites,scenes,count,phase});
      console.log(spot,'peak',Math.max(...records.map(v=>v.delta.peak)),
        'pixels >12',records.reduce((a,r)=>a+r.delta.gt12,0),'worst',images?.i,
        'layers',[...new Set(records.map(r=>r.current.layer))].join(','));
      for(const r of records){
        assert.deepEqual(r.old.matrix,r.current.matrix,spot);
        assert.deepEqual(r.old.projection,r.current.projection,spot);
        assert.equal(r.old.layer,r.current.layer,spot);
      }
    }
    assert(!info.errors.length&&!info.crashes.length);
    const differences=Object.values(scenes).flat().filter(r=>r.delta.gt12);
    assert(!differences.length,'Review '+differences.length+' camera differences');
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
