// Optional rendered check. Requires Playwright and a WebGL2-capable browser.
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const src=readFileSync('shared/campus/surface.glsl','utf8');
function body(name){
  const start=src.indexOf(name+'(');
  assert(start>=0,name);
  return src.slice(start,src.indexOf('\n}',start)+2);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage();
    const values=await page.evaluate(code=>{
      const canvas=document.createElement('canvas');
      canvas.width=3;canvas.height=298;
      const gl=canvas.getContext('webgl2',{antialias:false});
      const program=gl.createProgram();
      function shader(stage,source){
        const s=gl.createShader(stage);
        gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+source);
        gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
        gl.attachShader(program,s);
      }
      shader(gl.VERTEX_SHADER,`void main(){
        vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
        gl_Position=vec4(p,0.,1.);
      }`);
      shader(gl.FRAGMENT_SHADER,code+`
      out vec4 outputColour;
      void main(){
        float x=41.69+1.19*floor(gl_FragCoord.x);
        float row=floor(gl_FragCoord.y);
        float y=(row<149.?1.:-1.)*(49.94+.02*mod(row,149.));
        vec2 point=vec2(317.09,-140.)+vec2(x-.017*y,y+.017*x);
        outputColour=vec4(stadium31(vec3(0.),point,.004,vec3(0.),vec3(0.)),1.);
      }`);
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.drawArrays(gl.TRIANGLES,0,3);
      const p=new Uint8Array(3*298*4);
      gl.readPixels(0,0,3,298,gl.RGBA,gl.UNSIGNED_BYTE,p);
      return Array.from(p.filter((_,i)=>i%4===1));
    },[body('float traceJade'),'float hash56(vec2 p){return .5;}','float noise56(vec2 p){return .5;}',body('vec3 stadium31')].join('\n'));
    for(let i=0;i<values.length;i++){
      const row=Math.floor(i/3)%149;
      if(row<3)assert(values[i]>168,'lost finish mark '+i);
      if(row>8)assert(values[i]<153,'paint in runout '+i);
    }
    console.log('PASS A11, last two lanes and inside boundary at both ends, 840 runout samples');
  }finally{await browser.close()}
})();
