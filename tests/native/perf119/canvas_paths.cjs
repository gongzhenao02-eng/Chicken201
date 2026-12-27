'use strict';
// Optional transfer paths for the disposable room experiment. All use an
// ordinary SRGB8_ALPHA8 destination and leave the room's canvas available.
// Keep this separate from the game. An unsupported path fails the probe.
async function install(){
  const T=await import('three');
  const {r}=inspect104,gl=r.getContext();
  const buffer=gl.createBuffer(),fb=gl.createFramebuffer();
  let maxSize=0;
  function throughBuffer(source,target,w,h){
    const n=w*h*4;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,source,0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);
    if(n>maxSize){maxSize=n;gl.bufferData(gl.PIXEL_PACK_BUFFER,n,gl.STREAM_COPY)}
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,buffer);
    gl.bindTexture(gl.TEXTURE_2D,target);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,0);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D,null);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  }
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,10);
  const target=new T.WebGLRenderTarget(4,4,{colorSpace:T.SRGBColorSpace,depthBuffer:false});
  const blit=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,toneMapped:false,
    uniforms:{bitmap:{value:null}},
    vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'precision highp float;out vec4 result;uniform highp sampler2D bitmap;void main(){vec4 col=texelFetch(bitmap,ivec2(gl_FragCoord.xy),0);vec3 s=col.rgb;result=vec4(mix(s/12.92,pow((s+.055)/1.055,vec3(2.4)),step(vec3(.04045),s)),col.a);}'});
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),blit);
  plane.frustumCulled=false;scene.add(plane);
  function throughShader(temp,map,w,h){
    const restore=r.getRenderTarget();
    blit.uniforms.bitmap.value=temp;
    if(w>target.width||h>target.height)target.setSize(Math.max(w,target.width),Math.max(h,target.height));
    target.viewport.set(0,0,w,h);
    try{r.setRenderTarget(target);r.render(scene,cam)}finally{r.setRenderTarget(restore);blit.uniforms.bitmap.value=null}
    r.copyTextureToTexture(target.texture,map,new T.Box2(new T.Vector2(),new T.Vector2(w,h)));
  }
  function init(map,mode){
    const {width:w,height:h}=map.image;
    const temp=new T.CanvasTexture(map.image);temp.generateMipmaps=false;temp.minFilter=T.LinearFilter;
    r.initTexture(temp);
    map.source.dataReady=false;
    try{r.initTexture(map)}finally{map.source.dataReady=true}
    try{
      if(mode==='pbo')throughBuffer(r.properties.get(temp).__webglTexture,r.properties.get(map).__webglTexture,w,h);
      else throughShader(temp,map,w,h);
    }finally{temp.dispose()}
  }
  function pixels(t,level){
    const w=Math.max(1,t.image.width>>level),h=Math.max(1,t.image.height>>level);
    const bytes=new Uint8Array(w*h*4);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,r.properties.get(t).__webglTexture,level);
    if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('incomplete texture');
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,level);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);return bytes;
  }
  const compare=window.textureChecks104=[];
  const c=document.createElement('canvas');
  c.width=1024;c.height=245;
  const ctx=c.getContext('2d');
  for(let i=0;i<256;i++){
    ctx.fillStyle='rgb('+i+','+(255-i)+','+(i>>1)+')';ctx.fillRect(i*4,0,4,c.height);
    ctx.fillStyle='white';ctx.fillRect(i*4,48,1,i%64);
  }
  ctx.fillStyle='#10fb9890';ctx.font='60px system-ui';ctx.fillText('银杏邮局 / 桥梁 A720',76,192);
  const make=()=>{const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m};
  const reference=make();r.initTexture(reference);
  for(const mode of ['pbo','resolve']){
    const t=make();init(t,mode);
    for(const mip of [0,1,4,8]){
      const a=pixels(reference,mip),b=pixels(t,mip);
      let diff=0,worst=0;
      for(let i=0;i<a.length;i++){
        const d=Math.abs(a[i]-b[i]);if(d){diff++;worst=Math.max(worst,d)}
      }
      compare.push({mode,mip,diff,worst,error:gl.getError()});
    }
    t.dispose();
  }
  reference.dispose();
  window.texturePath104=init;
}
module.exports={install};
