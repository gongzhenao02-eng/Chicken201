'use strict';
// Diagnostic only. Rotate several opaque coverage sets in forward/reverse order.
// Use in the paired overdraw harness on a package with depth105. No measurement
// from this synthetic case belongs in the normal-play frame-rate table.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');

function instrument(site){
  const source=fs.readFileSync(path.join(site,'native/depth105.mjs'),'utf8');
  const a=source.indexOf('      if(p.x===1)items.push(item);');
  const b=source.indexOf('      for(const item of items){',a);
  assert(a>0&&b>a,'Review the reference algorithm before repeating the exploratory sweep.');
  return source.slice(0,a)+String.raw`
      const k=p.x,o=item.object,g=item.geometry,mode=marker.testId||1;
      const wall=(k===24||k===38||k===59)&&large(cam,o,g);
      if(wall)walls++;
      const base=k===1||wall;
      let take=base;
      // No change to geometry, uniforms, fragment clipping or colour order.
      if(mode===3)take||=k===0||k===2||k===35||k===16;
      if(mode===4)take||=(k===9||k===11||k===5||k===4||k===44||k===28||k===0||k===35||k===2)&&large(cam,o,g);
      if(mode===5)take||=large(cam,o,g);
      if(mode===6)take||=!o.isInstancedMesh||o.count===1;
      if(mode===7)take=wall;
      if(mode===8)take=k===1||k===0||k===11||k===2||k===35;
      if(mode===9)take=true;
      if(mode===10)take||=k===11||k===0;
      if(mode===11)take||=k===11;
      if(mode===12)take||=k===0;
      // The first discovery pass deliberately included all categories.
      // Never use that superset in play (perforated or masked fragments).
      if(mode>=13&&k!==18&&k!==29&&k!==22){
        const gateway=k===2||k===35||k===16;
        const skin=k===9||k===44||k===5||k===28||k===55||k===4;
        const facade=k===24||k===38||k===59;
        const single=!o.isInstancedMesh||o.count===1;
        const ground=k===0||k===11;
        take||=gateway;
        if(mode===14)take||=skin&&large(cam,o,g);
        if(mode===15)take||=(skin||facade)&&single;
        if(mode>=16){
          const b=single?g.boundingSphere:o.boundingSphere;
          let prominent=false;
          if(b&&b.radius>0){
            center.copy(b.center);
            const first=single&&o.isInstancedMesh?o.userData.slots?.[0]:null;
            if(first)center.applyMatrix4(first);
            center.applyMatrix4(o.matrixWorld);
            const t=mode===16?.16:mode===17?.08:mode===18?.04:mode===19?.16:
                    mode===25?.32:mode===26?.5:mode===27?.7:mode===28?1:mode===29?1.5:
                    mode===30?.25:mode===31?.5:mode===32?.32:mode===33?.16:.08;
            prominent=center.distanceToSquared(cam.position)*t*t<b.radius*b.radius;
          }
          if(mode<=18)take||=prominent&&!ground&&single;
          if(mode===19||mode===20)take||=prominent&&!ground;
          if(mode===21)take||=prominent||!ground&&skin&&single;
          if(mode===22)take||=single&&!ground;
          if(mode===23)take||=!ground;
          if(mode===24)take||=prominent&&!ground||k===9;
          if(mode>=25&&mode<=29)take||=prominent&&!ground;
          if(mode===30||mode===31)take||=prominent&&!ground&&(single||skin);
          if(mode===32||mode===33)take||=prominent&&!ground&&(facade||skin||k===3||k===23);
        }
      }
      if(take)items.push(item);
    }
    if(marker.testId>1||walls>=3||renderer.domElement.width*renderer.domElement.height>=3200000){
`+source.slice(b);
}
module.exports={instrument};
