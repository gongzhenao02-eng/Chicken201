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
    const {lines:values,wet,dry}=await page.evaluate(code=>{
      const canvas=document.createElement('canvas');
      canvas.width=3;canvas.height=299;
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
        float x=42.6047+1.18845*floor(gl_FragCoord.x);
        float row=floor(gl_FragCoord.y);
        float d=.02*mod(row,149.)-.057;
        float y=row<149.?70.93+d:-41.282-d;
        vec2 point=vec2(315.894,-138.43)+vec2(x+.007116*y,y-.007116*x);
        if(row>297.){
          // Test both sides of the damp patch on the north rubber crescent.
          float u=.72+8.*floor(gl_FragCoord.x);
          point=vec2(315.894,-138.43)+vec2(u-.007116*72.918,-72.918-.007116*u);
        }
        outputColour=vec4(stadium31(vec3(0.),point,.004,vec3(0.),vec3(0.)),1.);
      }`);
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.drawArrays(gl.TRIANGLES,0,3);
      const p=new Uint8Array(3*298*4);
      const patch=()=>{
        const row=new Uint8Array(12);
        gl.readPixels(0,298,3,1,gl.RGBA,gl.UNSIGNED_BYTE,row);
        return [row[0],row[4],row[8]];
      };
      const dry=patch();
      gl.readPixels(0,0,3,298,gl.RGBA,gl.UNSIGNED_BYTE,p);
      gl.uniform4f(gl.getUniformLocation(program,'cloud28'),.4,.35,.9,.3);
      gl.uniform4f(gl.getUniformLocation(program,'cap28'),.59,.76,.95,0);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return {dry,wet:patch(),lines:Array.from(p.filter((_,i)=>i%4===1))};
    },['uniform vec4 cloud28,cap28;',body('float traceJade'),'float hash56(vec2 p){return .5;}','float noise56(vec2 p){return .5;}',body('vec3 stadium31')].join('\n'));
    assert(dry[0]>wet[0]+24,'damp patch missing from north bend');
    assert.deepEqual(dry.slice(1),wet.slice(1),'wet patch spread across the curve');
    for(let i=0;i<values.length;i++){
      const row=Math.floor(i/3)%149;
      if(row<3)assert(values[i]>168,'lost finish mark '+i);
      // At the north tangent lane six continues into a bend.
      if(row>8 && (i<447||i%3!==0))assert(values[i]<153,'paint in runout '+i);
    }
    console.log('PASS A11, north tangent and south start, 700 runout samples outside the curve');
  }finally{await browser.close()}
})();
