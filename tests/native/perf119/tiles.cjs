'use strict';
// Numerical shader regression on a synthetic grid. These are not in-game FPS.
// Equal metre coordinates, material profiles and actual V119 field maps on
// both programs, including landings too small to dominate a normal screenshot.
const {chromium}=require('playwright'),{registerHooks}=require('node:module');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict');

async function source(folder,mode){
  if(folder.endsWith('.glsl'))return {shader:fs.readFileSync(folder,'utf8')};
  const url=file=>pathToFileURL(path.resolve(folder,file)).href;
  const loader=registerHooks({resolve(id,ctx,next){return next(id==='three'?url('vendor/three.module.js'):id,ctx)}});
  try{
    const app=await import(url('native/surface.mjs'));
    const {boundary}=await import(url('native/waterways.mjs'));
    const programs=[];
    const end=app.primeArrival({compileAsync:async o=>o?.traverse(node=>{
      if(node.material)for(const m of [node.material].flat())programs.push(m.fragmentShader);
    })},null,null,null);
    await end();
    assert.equal(programs.length,1);
    const header='#version 300 es\n#define SHADER_TYPE RawShaderMaterial\n#define SHADER_NAME \n';
    const {entryFamilies}=await import(url('native/compile86.mjs'));
    const families=mode==='split'&&entryFamilies?.(programs[0]);
    if(families)return {
      shaders:families.programs.map(s=>header+s),
      select:sites.map(([k])=>families.programs.indexOf(families.select(k))),
      boundary:Array.from(boundary)
    };
    return {shader:header+programs[0],boundary:Array.from(boundary)};
  }finally{loader.deregister()}
}

// [material, east, south, elevation, width, depth, label, optional tilt]
const sites=[
  [1,-120,99,.009,34,11,'central plaza'],[1,-148.3,76.86,.012,7,7,'utility lid'],
  [1,-148.3,109.38,.002,11,4,'header'],[3,-148.3,52,.082,9,9,'pale inlays'],
  [1,-237,114,.008,4,11,'grove'],[28,-237,115,.082,3,12,'raised grove'],
  [1,-322.14,-146,.005,10,3,'bike racks'],[23,156,-111,.065,8,5,'path'],
  [24,-215,-25.4,.511,16,2,'bridge slope',1],[42,-219,-23.4,.20,16,3,'bridge apron',1],
  [24,-211.45,-30,.334,3,9,'bridge spine',2],[31,-211.45,-41.65,.115,3,3,'apron'],
  [31,-211.45,-74,.113,4,14,'north crossing'],[28,-211,-51,.317,13,13,'north courses'],
  [24,-211,-51,.448,13,13,'upper slab'],[60,-148.4,101,.004,8,17,'IB deck'],
  [60,-148.4,101,-.51,8,17,'pebble bed'],[61,-292,77,.3,13,5,'seat'],
  [24,-111.2,49.1,.52,4,3,'AB steps'],[24,-111.2,25.38455,.52,4,7,'AB west'],
  [62,-149.55,162,0,14,9,'south course'],[1,-100,153,.01,31,8,'west lane'],
  [62,-105,110,.012,20,8,'colonnade'],[62,-73.1,81,.032,8,7,'east lane'],
  [26,-149.547,152,.6725,11,6,'stairs'],[26,-311,72,.14,14,16,'boardwalk'],
  [54,-104,114,.077,20,4,'gallery'],[28,-144,151,.555,5,4,'west curb'],
  [1,316,-138,.004,67,78,'stadium'],[11,-148.3,76.86,.07,7,7,'wet stone'],
  [9,-38,85,2.1,10,14,'glass'],[5,127,56,3.3,15,22,'walls'],
  [22,115,75,1.15,40,44,'district'],[21,-148,108,-.65,14,8,'water'],
  [36,150,175,.01,13,19,'leaves'],[35,-163,104,.28,16,12,'lawn']
];

async function check({sources,width,images,shore,sites,select}){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=width;
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:true});
  const debug=gl.getExtension('WEBGL_debug_renderer_info'),ext=gl.getExtension('KHR_parallel_shader_compile');
  const gpu=gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL||gl.RENDERER);
  const vertex=['#version 300 es','precision highp float;',
    'out vec3 swatch36,coord26,face26,sight26,relative36;',
    'out vec2 base26,detail26;out float depthJade;',
    'uniform vec3 cameraPosition;uniform vec4 rect104,level104;',
    'void main(){',
    ' vec2 q=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);',
    ' vec2 p=rect104.xy+rect104.zw*(q-.5);',
    ' float h=level104.x;',
    ' if(level104.y==1.)h=.042+.492*(p.x+226.9)/12.2+level104.z;',
    ' if(level104.y==2.)h=.066+.468*(p.y+40.25)/13.768+level104.z;',
    ' coord26=vec3(p.x,h,p.y);relative36=coord26-cameraPosition;face26=vec3(0.,1.,0.);',
    ' vec3 color=level104.w>0.?vec3(.46,.31,.204):vec3(.52,.55,.53);',
    ' swatch36=color;sight26=vec3(0.,0.,-1.);base26=vec2(4.,1.);detail26=p*.76;',
    ' depthJade=9.+q.y*2.;gl_Position=vec4(q*2.-1.,0.,1.);','}'].join('\n');
  for(const [unit,image] of images.entries()){
    const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(image),c=>c.charCodeAt(0))],{type:'image/png'}),
      {premultiplyAlpha:'none',colorSpaceConversion:'none'});
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
    gl.generateMipmap(gl.TEXTURE_2D);bitmap.close();
  }
  const results=[];
  for(const shader of sources){
    const t=performance.now(),program=gl.createProgram(),shaders=[];
    for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,shader]]){
      const ref=gl.createShader(type);
      gl.shaderSource(ref,code);gl.compileShader(ref);gl.attachShader(program,ref);
      shaders.push(ref);
    }
    gl.linkProgram(program);gl.flush();
    while(ext&&!gl.getProgramParameter(program,ext.COMPLETION_STATUS_KHR)){
      if(performance.now()-t>125000)throw Error('shader link timeout');
      await new Promise(done=>setTimeout(done,15));
    }
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))
      throw Error([gl.getProgramInfoLog(program),...shaders.map(s=>gl.getShaderInfoLog(s))].join('|'));
    results.push({program,link:performance.now()-t});
  }
  gl.viewport(0,0,width,width);gl.disable(gl.DITHER);
  const rows=[];
  for(const [index,[k,x,z,y,w,h,label,tilt=0]] of sites.entries()){
    for(const rain of [0,1]){
      const frames=[];
      for(const {program} of [results[0],results[1+(select?.[index]??0)]]){
        gl.useProgram(program);
        const u=name=>gl.getUniformLocation(program,name);
        gl.uniform1i(u('site57'),0);gl.uniform1i(u('relief57'),1);
        gl.uniform4fv(u('shore26[0]'),new Float32Array(shore));gl.uniform4i(u('probeCounts28'),13,16,5,6);
        gl.uniform4f(u('rect104'),x,z,w,h);gl.uniform4f(u('level104'),y,tilt,k===24?.015:0,rain);
        gl.uniform3f(u('cameraPosition'),x-2,y+6,z+3);gl.uniform4f(u('eye28'),x-2,y+6,z+3,0);
        gl.uniform4f(u('sun28'),.18,.82,.54,1);gl.uniform4f(u('cap28'),.32,.59,.86,1);
        gl.uniform4f(u('rim28'),.78,.89,.9,1);gl.uniform4f(u('campus_light26'),1,.98,.94,0);
        gl.uniform4f(u('cloud28'),rain*.8,.65,rain,.6);gl.uniform4f(u('era28'),1,0,0,0);
        gl.uniform4f(u('profile26'),k,0,0,0);gl.uniform3f(u('pigment26'),.704,.69,.625);
        gl.uniform1i(u('octaves56'),4);gl.uniform1i(u('entryLanes'),1);
        gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);
        const pixels=new Uint8Array(width*width*4);
        gl.readPixels(0,0,width,width,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        const error=gl.getError();
        if(error!==gl.NO_ERROR||gl.isContextLost())throw Error('GL error '+error);
        frames.push(pixels);
      }
      const [a,b]=frames;
      let sum=0,peak=0,nonzero=0,alpha=0,gt1=0,gt12=0,maxAt=0;
      for(let i=0;i<a.length;i+=4){
        let d=0;
        for(let c=0;c<3;c++){const v=Math.abs(a[i+c]-b[i+c]);sum+=v;d=Math.max(v,d)}
        if(a[i+3])nonzero++;if(a[i+3]!==b[i+3])alpha++;
        if(d>1)gt1++;if(d>12)gt12++;if(d>peak){peak=d;maxAt=i/4}
      }
      rows.push({label,rain,k,mean:sum/(width*width*3),peak,nonzero,alpha,gt1,gt12,
        maxAt:[maxAt%width,Math.floor(maxAt/width)]});
    }
  }
  return {gpu,width,links:results.map(r=>r.link),pixels:rows.length*width*width,rows};
}

async function main(){
  const [folder,candidate,file,mode]=process.argv.slice(2);
  const base=await source(folder),test=await source(candidate,mode);
  if(mode==='split')assert(new Set(test.select).size===test.shaders.length&&test.shaders.length>1);
  const images=['site57','relief57'].map(k=>fs.readFileSync(path.join(folder,'native','pack',k+'.png'),'base64'));
  const browser=await chromium.launch({headless:false,executablePath:process.env.CHROME,args:['--window-size=920,720','--mute-audio']});
  try{
    const p=await browser.newPage();
    const out=await p.evaluate(check,{sources:[base.shader,...(test.shaders||[test.shader])],select:test.select,width:384,images,shore:base.boundary,sites});
    fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(out,null,2));
    console.log(out.gpu,out.width,out.pixels,'link ms',out.links.map(Math.round));
    for(const r of out.rows)if(r.peak>1||r.alpha)console.log(r.label,r.rain,r.peak,r.alpha,r.gt12,r.mean.toFixed(5));
    assert(!/SwiftShader|llvmpipe|software|basic render/i.test(out.gpu));
    assert(out.rows.reduce((n,q)=>n+q.nonzero,0)>out.pixels*.5);
    assert(out.rows.every(r=>r.alpha===0&&r.mean<.25&&r.gt12<widthLimit(out.width)));
  }finally{await browser.close()}
}
function widthLimit(w){return Math.ceil(.001*w*w)}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={source};
