// CHROME=/path/to/chromium node tests/native/v87/indoor113.cjs f2f6853
// Real Canvas2D, WebGL2 and Three. Loads both revisions from the local checkout.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {readFileSync}=require('node:fs'),{execFileSync}=require('node:child_process');
const ref=process.argv[2]||'f2f6853';assert.match(ref,/^[a-f0-9]{7,40}$/);
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const p=await browser.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,500));});
  await p.route('**/*',route=>{
   const path=new URL(route.request().url()).pathname;
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<title>Fieldhouse</title>'});
   if(!/^\/(old|now|vendor)\/[a-z0-9.\-]+$/i.test(path))return route.abort();
   const [_,folder,name]=path.split('/');
   const file='dku-online/'+(folder==='vendor'?'vendor/':'src/native87/')+name;
   const body=folder==='old'?execFileSync('git',['show',ref+':'+file]):readFileSync(file);
   return route.fulfill({body,contentType:'application/javascript'});
  });
  await p.goto('http://localhost/');
  const {scenes,doors,meterScale}=require('../../../dku-online/native/pack/campus.json');
  const result=await p.evaluate(async({data,raw})=>{
   const T=await import('/vendor/three.module.js');
   const a=await import('/old/arena111.mjs'),b=await import('/now/arena111.mjs');
   const s={data,field111:{raw:new Uint8Array(raw)},doors:Object.fromEntries(data.doors.map(d=>[d.id,d]))};
   const j={progress:['field111/510/200/175/7/0'],lang:'zh'};
   const cube=new T.BoxGeometry(),renderer=new T.WebGLRenderer({antialias:false});
   renderer.setSize(384,216);
   const camera=new T.PerspectiveCamera(58,384/216,.08,350),scene=new T.Scene();
   const gl=renderer.getContext();
   const points=[[67,4,40,70,0,26],[80,2,25,80,2,13],[43,3,41,43,-1,25],[157,3.5,36,156,0,26],[180,2,35,189,1,35]];
   const totals={pixels:0,changed:0,clipped:0,maxError:0,texelError:0,renders:[]};
   function rgba(c){return c.getContext('2d').getImageData(0,0,c.width,c.height).data;}
   function textures(left,right,key){
    const l=left.material.uniforms[key].value,r=right.material.uniforms[key].value;
    const [ox,oy]=r.userData.rect||[0,0];
    const {width,height}=l.image,pixels=rgba(l.image),after=rgba(r.image);
    const W=r.image.width,H=r.image.height;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
     const i=4*(x+y*width),k=4*((y-oy)*W+x-ox);
     if(y<oy||x<ox||x>=ox+W||y>=oy+H){
      if(pixels[i+3])totals.clipped++;continue;
     }
     for(let h=0;h<4;h++){
      const d=Math.abs(pixels[i+h]-after[k+h]);
      if(d){totals.changed++;totals.texelError+=d;totals.maxError=Math.max(d,totals.maxError);}
     }
    }
    totals.pixels+=width*height;
   }
   function frame(m){
    scene.add(m);renderer.render(scene,camera);
    const bytes=new Uint8Array(384*216*4);
    gl.readPixels(0,0,384,216,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    scene.remove(m);
    if(new Set(bytes).size<10)throw Error('Flat WebGL output');
    return bytes;
   }
   for(let level=1;level<=5;level++){
    s.field111.level=level;
    const left=a.fieldHouse(T,cube,s,j),right=b.fieldHouse(T,cube,s,j);
    for(const key of ['paint','panels','shade'])textures(left,right,key);
    j.lang='en';left.userData.sync();right.userData.sync();textures(left,right,'panels');
    for(const m of [left,right])m.material.uniforms.clock111.value=1;
    const [x,y,z,u,v,w]=points[level-1];camera.position.set(x,y,z);camera.lookAt(u,v,w);
    const first=frame(left),second=frame(right);
    let err=0,worst=0;
    for(let i=0;i<first.length;i++){const d=Math.abs(first[i]-second[i]);err+=d;worst=Math.max(worst,d);}
    totals.renders.push({level,meanAbsoluteError:+(err/first.length).toFixed(5),worst});
    for(const m of [left,right]){
     m.material.dispose();m.dispose();
     for(const key of ['paint','panels','shade'])m.material.uniforms[key].value.image.width=0;
    }
    j.lang='zh';
   }
   cube.dispose();renderer.dispose();return totals;
  },{data:{scenes:{'sports-complex':scenes['sports-complex']},doors,meterScale},raw:[...readFileSync('dku-online/native/pack/sports-complex.stand')]});
  console.log(JSON.stringify(result));assert.deepEqual(errors,[]);
  assert.equal(result.clipped,0);
  assert(result.texelError/(4*result.pixels)<.001);
  assert(result.renders.every(s=>s.meanAbsoluteError<.8));
  console.log('PASS five levels, Chinese/English physical signs, transparent margins and WebGL views.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1;});
