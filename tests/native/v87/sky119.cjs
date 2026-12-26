// Serve the built Web tree at TABLET_URL. Compare full RGBA in the same GL
// context. Readback forces completion for this microbenchmark only.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright');
const source=['procedural56','horizon'].map(n=>fs.readFileSync('shared/campus/'+n+'.glsl','utf8')).join('\n');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.route('**/sky119-test',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>GPU check</title>'}));
    await page.goto(new URL('/sky119-test',process.env.TABLET_URL).href);
    const result=await page.evaluate(async src=>{
      const T=await import('/vendor/three.module.js');
      const r=new T.WebGLRenderer(),w=448,h=272;
      const u={};
      for(const name of ['sun28','cloud28','era28','walk28','eye28','cap28','rim28','angles'])u[name]={value:new T.Vector4()};
      const guards=['edge>0.||night>0.||veil92>0.','edge>0.&&night<1.','depth*edge>0.'];
      let original=src;
      for(const condition of guards){
        if(!src.includes('if('+condition+')'))throw Error(condition);
        original=original.replace('if('+condition+')','if(true)');
      }
      const target=new T.WebGLRenderTarget(w,h,{depthBuffer:false});
      r.setRenderTarget(target);
      const mesh=new T.Mesh(new T.PlaneGeometry(2,2));
      mesh.frustumCulled=false;
      const cam=new T.OrthographicCamera();
      const shaders=[original,src].map(body=>new T.ShaderMaterial({
        toneMapped:false,depthWrite:false,depthTest:false,uniforms:u,
        vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(v,0.,1.);}',
        fragmentShader:`varying vec2 v;uniform vec4 sun28,cloud28,era28,walk28,eye28,cap28,rim28,angles;
          ${body}
          void main(){
            vec3 ray=vec3(v.x*1.24+angles.x,v.y*.65+angles.y,angles.z);
            gl_FragColor=vec4(daylight(ray,vec3(.22,.55,.85),vec3(.8,.7,.55),sun28.xyz),1.);
          }`
      }));
      const pixels=[new Uint8Array(w*h*4),new Uint8Array(w*h*4)],times=[[],[]];
      function draw(k){
        mesh.material=shaders[k];
        const t=performance.now();
        r.render(mesh,cam);
        r.readRenderTargetPixels(target,0,0,w,h,pixels[k]);
        return performance.now()-t;
      }
      let changed=0,max=0;
      const cases=[
        [0,.1,1,5,0,0,.12],[-.65,.22,.45,48,0,1,.27],[.2,.39,-1,210,.8,.2,.52],
        [.2,.58,1,400,1,0,.11],[1,.7,-.5,2650,0,0,.08],[0,-.1,1,24917,0,1,1],
        [-.8,.2,.4,141,1,0,.78],[0,.4,1,44,0,0,0]
      ];
      for(const [x,y,z,t,night,dusk,cloud] of cases){
        u.sun28.value.set(dusk?-.92:.24,dusk?.21:.89,.35,.27);
        u.cap28.value.w=night;u.rim28.value.w=dusk;
        u.cloud28.value.set(cloud,.01,.5,cloud*.29);
        u.era28.value.set(t,3,0,0);
        u.angles.value.set(x,y,z,0);
        draw(0);draw(1);
        for(let i=0;i<pixels[0].length;i++)if(pixels[0][i]!==pixels[1][i]){
          changed++;max=Math.max(max,Math.abs(pixels[0][i]-pixels[1][i]));
        }
      }
      for(let i=0;i<10;i++){
        u.era28.value.x+=.2;
        for(const k of [0,1,1,0])times[k].push(draw(k));
      }
      const ms=times.map(a=>+a.sort((x,y)=>x-y)[a.length>>1].toFixed(2));
      const gpuError=r.getContext().getError();
      r.setRenderTarget(null);target.dispose();
      for(const m of shaders)m.dispose();
      mesh.geometry.dispose();r.dispose();
      return {cases:cases.length,channels:pixels[0].length*cases.length,changed,max,ms,gpuError};
    },source);
    console.log(result);
    assert.deepEqual(errors,[]);
    assert.equal(result.gpuError,0);
    assert.equal(result.max,0);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
