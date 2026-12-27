'use strict';
// Diagnostic replacement only. Compare the same main list under several depth
// programs. Mode 4 intentionally ignores cutouts as an unreachable cost floor.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function instrument(site){
  const source=fs.readFileSync(path.join(site,'native/depth105.mjs'),'utf8');
  assert(source.includes('const empty=')&&source.includes('let broad=false'));
  const insert=String.raw`
  const variant=code=>new T.RawShaderMaterial({
    side:T.DoubleSide,toneMapped:false,glslVersion:T.GLSL3,colorWrite:false,vertexShader,fragmentShader:code,
    uniforms:material.uniforms,
  });
  const flat=variant('precision highp float;out vec4 surfaceColor;void main(){surfaceColor=vec4(0.);}');
  const a=fragmentShader.indexOf('    if(coord26.y>-.166'),b=fragmentShader.indexOf('    if(cameraPosition.y<.607',a);
  if(a<0||b<a)throw Error('Unexpected bank clip');
  const simple=variant(fragmentShader.slice(0,a)+fragmentShader.slice(b));
  const model=new T.Matrix4(),instance=new T.Matrix4(),safeBox=new T.Box3();
  let total=0,plain=0;
  function fast(cam,{object:o,geometry:g},p){
    if(p.x===1||p.x===0||p.x===11||p.x===24&&p.w===2||cam.position.y<.61)return false;
    const {x,z,w}=eye.value;
    if(w<=0||p.x===60)return true;
    if(!g.boundingBox||o.isInstancedMesh&&o.count!==1)return false;
    model.copy(o.matrixWorld);
    if(o.isInstancedMesh){o.getMatrixAt(0,instance);model.multiply(instance)}
    if(model.elements[4]||model.elements[6])return false;
    safeBox.copy(g.boundingBox).applyMatrix4(model);
    const {min,max}=safeBox;
    if(max.y<.1&&p.x!==23&&p.x!==24)return true;
    const c=cam.matrixWorldInverse.elements;
    const rx=c[0],rz=c[8];
    const ux=(max.x+min.x)*.5-x,uz=(max.z+min.z)*.5-z;
    const dx=(max.x-min.x)*.5,dz=(max.z-min.z)*.5;
    return -ux*rz+uz*rx+Math.abs(rz)*dx+Math.abs(rx)*dz<-.6||
      Math.abs(ux*rx+uz*rz)-Math.abs(rx)*dx-Math.abs(rz)*dz>w*1.03+.2;
  }
`;
  return source.replace('  const empty=',insert+'\n  const empty=')
    .replace('let broad=false','let broad=true')
    .replace('  marker.userData.sample=dt=>{','  marker.userData.sample=dt=>{return;')
    .replace('        material.uniformsNeedUpdate=true;\n        renderer.renderBufferDirect(cam,world,item.geometry,material,',String.raw`        const mode=marker.testId||1,p=profile.value;
        let program=material;
        if((mode===2||mode===3)&&p.x!==1&&p.x!==0&&p.x!==11)program=simple;
        if(mode===4||(mode===3||mode===5)&&fast(cam,item,p))program=flat;
        if(mode===3){
          if(program===flat)plain++;
          window.plainDepth105=[plain,++total];
        }
        program.uniformsNeedUpdate=true;
        renderer.renderBufferDirect(cam,world,item.geometry,program,`);
}
module.exports={instrument};
