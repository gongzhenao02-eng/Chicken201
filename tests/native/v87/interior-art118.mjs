// Node 24. Use shipped stand maps, original exits, actual seat/NPC targets
// and the Three version delivered with the game. No browser or GL context.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../../../dku-online/vendor/three.module.js';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {publicInterior,publicBoom,doorWall} from '../../../dku-online/src/native87/hallways107.mjs';
import {interiorArt118} from '../../../dku-online/src/native87/interior-art118.mjs';
const three=new URL('../../../dku-online/vendor/three.module.js',import.meta.url);
const hook=registerHooks({resolve(name,ctx,next){return next(name==='three'?three.href:name,ctx);}});
const {drawRoom118}=await import('../../../dku-online/src/native87/room118.mjs');
hook.deregister();
const read=name=>readFileSync(new URL('../../../dku-online/native/pack/'+name,import.meta.url));
const data=JSON.parse(read('campus.json')),k=data.meterScale,campus=read('campus.stand');
const text=[];
let sheets=0;
globalThis.document={createElement(tag){
  assert.equal(tag,'canvas');sheets++;
  const ctx={fillRect(){},fillText(s){text.push(s);}};
  return {getContext:()=>ctx};
}};
const scenes=['library','innovation-building','community-center-w','community-center-e',
  'visitor-center','administration-building','conference-center'];
const deskViews=JSON.parse(readFileSync(new URL('desk-views118.json',import.meta.url)));
const exhibits=JSON.parse(readFileSync(new URL('interior-art118-views.json',import.meta.url)));
const halls=Object.keys(data.scenes).filter(id=>!['academic-building','campus','sports-complex'].includes(id));
assert.equal(halls.length,22);
assert.equal(new Set(deskViews.map(v=>v.name)).size,32);
assert.equal(new Set(exhibits.map(v=>v.name)).size,15);
assert(exhibits.every(v=>halls.includes(v.scene)&&v.grid));
const cube=new T.BoxGeometry();
const unit=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5));
const box=new T.Box3(),matrix=new T.Matrix4();
const camera=new T.PerspectiveCamera(66,1.65,.04,550);
const frustum=new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix);
let reading=0,solids=0,exits=0,poses=0,interactions=0,views=0,angles=0;
// The sports hall has a separate runtime. Its former single-floor layout
// serves as a control for the untouched material and sign paths here.
for(const id of [...halls,'sports-complex']){
  const mask=read(id+'.stand'),{w,h,doors}=data.scenes[id];
  const s=new Motion(data,{campus,[id]:mask});
  const locale={lang:'zh'};
  s.scene=id;
  const indoor=Object.values(data.targets).filter(t=>t.scene===id);
  const original={targets:JSON.stringify(indoor),layout:JSON.stringify(data.scenes[id]),mask:Buffer.from(mask)};
  function samples(){
    // Exercise both normal walking and grazing wall angles around each target.
    const output=[];
    for(const t of indoor){
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12,sin=Math.sin(a),cos=Math.cos(a);
        s.x=t.x+sin*k*2.14;s.y=t.y+cos*k*2.14;
        if(!s.clear(s.x,s.y))continue;
        const eye={x:s.x/k,y:1.42,z:s.y/k};
        output.push(s.nearest(),publicBoom(s,eye,sin,cos,.271,4.8));
      }
    }
    return output;
  }
  const initial=samples();
  const before=sheets;
  text.length=0;
  const mesh=publicInterior(T,cube,s,id,locale);
  assert.equal(mesh.geometry,cube);
  assert.equal(mesh.children.length,0);
  assert(mesh.isInstancedMesh&&mesh.count<4200,id+' room batch budget');
  // Exercise the real visibility cache. Include both matrix copies, the
  // staging buffers, pack furniture and per-mesh overhead from view.furnish.
  const beforeDraw=mesh.userData.roomBytes;
  drawRoom118(mesh,camera,frustum,()=>{});
  let cached=mesh.userData.roomBytes+mesh.instanceMatrix.array.byteLength*2+4096;
  for(const [key,list] of Object.entries(data.scenes[id].boxes)){
    if(!['ebdabc','226864','cf995f','fae4b4','173e4a','4ae4c0'].includes(key))cached+=list.length*128+4096;
  }
  assert(cached<6*1024*1024,id+' full room cache');
  assert.equal(sheets,before+1,'one sign atlas per room');
  const u=mesh.material.uniforms;
  assert.equal(u.contact.value.image.width,w);
  assert.equal(u.contact.value.image.height,h);
  const hist={},finishes=new Map();
  let tilted=0,legs=0;
  const blockers=[],alcoves=[];
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);
    assert(matrix.determinant()>0,id+' invalid instance '+i);
    const role=mesh.instanceColor.array[i*3];
    hist[role]=(hist[role]||0)+1;
    if(role===6||role===24)assert(mesh.instanceColor.array[i*3+1]<u.labelCount.value,id+' missing sign');
    box.copy(unit).applyMatrix4(matrix);
    // Locate the actual 3.204 m task light, the width of the soffit.
    if(role===11&&Math.abs(matrix.elements[13]-3.045)<1e-4&&
      Math.abs(Math.max(box.max.x-box.min.x,box.max.z-box.min.z)-3.204)<1e-4)
      alcoves.push([matrix.elements[12],matrix.elements[14]]);
    if(box.max.y>1.27&&box.min.y<1.82)blockers.push(box.clone());
    if(role<9)continue;
    // A new solid below the original 2.68m door lintel must fit entirely
    // outside every playable cell. Only shared boundaries have a tolerance.
    const {min,max}=box;
    const color=mesh.instanceColor.array[i*3+2];
    finishes.set(color,(finishes.get(color)||0)+1);
    if(role===12&&mesh.instanceColor.array[i*3+1]===-1){
      assert(Math.abs(matrix.elements[1])>.001,'tilted spine has no roll');
      tilted++;
    }
    if(id==='community-center-w'&&role===9&&color===0x263340&&Math.abs(max.y-min.y-.428)<.001){
      assert(min.y<=.04&&max.y>=.429,'chair leg must join floor and seat');
      legs++;
    }
    if(min.y>2.68)continue;
    solids++;
    for(let x=Math.round(min.x*k+.0001);x<=Math.round(max.x*k-.0001);x++){
      for(let z=Math.round(min.z*k+.0001);z<=Math.round(max.z*k-.0001);z++){
        const n=x+z*w;
        if(x<0||z<0||x>=w||z>=h)continue;
        assert.equal(mask[n>>3]&(1<<(n&7)),0,id+' solid '+i+' in walk cell '+x+','+z);
      }
    }
  }
  if(alcoves.length){
    const count={
      'employee-center-courtyard-i':5,'employee-center-courtyard-ii':3,
      'faculty-residence-quad-north':2,'faculty-residence-quad-west':9,'residence-hall':4,
      'undergraduate-student-residence-courtyard-i':6,'undergraduate-student-residence-courtyard-ii':6,
      'undergraduate-student-residence-courtyard-iii':4,'undergraduate-student-residence-courtyard-iv':6
    }[id];
    assert.equal(alcoves.length,count,id+' fitted reading bays');
    assert(u.venue.value===8&&hist[12]>=count*4,id+' cabinet contents');
    for(const {x,z,dx,dz,half} of mesh.userData.vista122.panes){
      let nearest=Infinity;
      for(const [a,b] of alcoves){
        const normal=(x-a)*dx+(z-b)*dz,side=(x-a)*dz-(z-b)*dx;
        assert(Math.abs(normal)>.56||Math.abs(side)>half+1.8,id+' obstructed door or sidelight');
        nearest=Math.min(nearest,Math.hypot(normal,side));
      }
      assert(nearest<27,id+' bay beyond public approach');
    }
    reading+=count;
  }
  if(scenes.includes(id)){
    assert.equal(u.venue.value,scenes.indexOf(id)+1);
    assert.equal(mesh.material.defines.CAMPUS_ART118,1);
    assert(hist[11]>30&&hist[13]>5,id+' lit fixtures and garden windows');
    if(id==='library')assert(hist[12]>=80&&tilted>100&&hist[25]>32,'stacks, individual books, journals');
    if(id==='innovation-building')assert(hist[15]>20&&hist[23]>12&&hist[24]>=6,'studio displays, prints and labels');
    if(id==='community-center-w')assert(hist[14]>=5&&legs===60&&hist[18]>0,'dining counters and supported chairs');
    if(id==='community-center-e')assert(hist[16]>=3,'event curtains');
    if(id==='visitor-center')assert(finishes.has(0x92e5d4)&&hist[17]>=6,'library on campus relief, visitor exhibits');
    if(id==='administration-building')assert(finishes.get(0xe37339)>16&&hist[23]>8,'meeting chairs, desk screens');
    if(id==='conference-center')assert(finishes.get(0x1f5193)>20&&finishes.get(0xccf1ff)===4&&hist[22]>3,'blue chairs, projection lenses and charts');
    const [zh,en]=data.words['target.place:'+id+'.title'];
    assert(text.includes(zh),id+' missing Chinese sign');
    const version=u.signs.value.version;
    mesh.userData.sync();assert.equal(u.signs.value.version,version);
    locale.lang='en';mesh.userData.sync();assert(text.includes(en),id+' missing English sign');
    assert.equal(u.signs.value.version,version+1);
  }else if(halls.includes(id)){
    assert.equal(u.venue.value,8,id+' V117 lobby with upgraded help or reading desk');
    assert.equal(mesh.material.defines.CAMPUS_ART118,1);
    assert(hist[9]>10&&hist[11]>0,id+' consoles and task lighting');
    if(id==='whu-duke-research-institute')assert(hist[13]>10&&hist[22]>20,'research windows and diagrams');
    else assert.equal(hist[13],undefined,id+' no new courtyard windows');
    if(id==='water-pavilion')assert(hist[20]>=6,'waterside glazing');
    if(data.scenes[id].rooms.some(r=>r.name==='洗衣区'))assert(hist[21]>=8,'laundry drum windows');
    if(data.scenes[id].rooms.some(r=>r.name==='宿舍打印区'))assert(hist[23]>=2,'print consoles');
  }else{
    assert.equal(u.venue,undefined);
    assert.equal(mesh.material.defines.CAMPUS_ART118,undefined);
    assert(Object.keys(hist).every(r=>Number(r)<9));
  }
  assert.deepEqual(samples(),initial,id+' camera or action changed');
  poses+=initial.length/2;
  interactions+=initial.filter(x=>typeof x==='string'&&x).length;
  assert.equal(JSON.stringify(indoor),original.targets);
  assert.equal(JSON.stringify(data.scenes[id]),original.layout);
  assert.deepEqual(mask,original.mask);
  if(halls.includes(id)){
    for(const {eye,to,name} of exhibits.filter(v=>v.scene===id)){
      assert(s.clear(eye[0],eye[2]),name+' unreachable exhibit camera');
      assert(Math.hypot(to[0]-eye[0],to[2]-eye[2])>1,name+' invalid camera aim');
    }
    const targets=new Set(indoor.filter(t=>t.kind==='NPC'));
    for(const shot of deskViews.filter(v=>v.scene===id)){
      const {eye,to}=shot;
      assert(shot.grid&&s.clear(eye[0],eye[2]),shot.name+' inaccessible viewpoint');
      const target=[...targets].find(t=>Math.hypot(to[0]-t.x,to[2]-t.y)<.001);
      assert(target&&data.cast.people[target.id],shot.name+' missing actor');
      targets.delete(target);
      const origin=new T.Vector3(eye[0]/k,eye[1],eye[2]/k);
      for(const y of [1.35,to[1],1.65,1.72]){
        const toActor=new T.Vector3(target.x/k,y,target.y/k).sub(origin),distance=toActor.length();
        const ray=new T.Ray(origin,toActor.normalize()),hit=new T.Vector3();
        for(const b of blockers){
          assert(!ray.intersectBox(b.clone().expandByScalar(.058),hit)||origin.distanceTo(hit)>distance,shot.name+' blocked actor');
        }
      }
      for(let i=0;i<48;i++){
        const a=i*Math.PI/24,x=target.x/k+Math.sin(a)*2.3,z=target.y/k+Math.cos(a)*2.3;
        if(!s.clear(x*k,z*k))continue;
        const start=new T.Vector3(x,1.62,z);
        const end=new T.Vector3(target.x/k,1.49,target.y/k);
        const ray=new T.Ray(start,end.clone().sub(start).normalize()),hit=new T.Vector3();
        for(const b of blockers){
          assert(!ray.intersectBox(b,hit)||start.distanceTo(hit)>start.distanceTo(end),shot.name+' blocked approach '+i);
        }
        angles++;
      }
      views++;
    }
    assert.equal(targets.size,0,id+' missing NPC camera');
  }
  if(id==='duke-kunshan-observatory'||id==='residence-hall'){
    const obs=id==='duke-kunshan-observatory';
    const {lining}=interiorArt118(s,id,()=>{},[]);
    assert(lining&&lining!==mask,id+' dedicated visual mask');
    let lowered=0;
    for(let n=0;n<w*h;n++){
      const bit=1<<(n&7);
      if(!((mask[n>>3]^lining[n>>3])&bit))continue;
      const dx=n%w-(obs?31:199),dz=Math.floor(n/w)-(obs?3:13);
      assert(dx>=0&&dx<8&&dz>=0&&dz<8&&!(mask[n>>3]&bit),id+' unexpected lining change');
      lowered++;
    }
    assert.equal(lowered,obs?63:64);
    // A changed perimeter must fail closed for future stand revisions.
    const copy=Buffer.from(mask),edge=obs?2*w+32:21*w+204;
    copy[edge>>3]^=1<<(edge&7);
    assert.equal(interiorArt118({...s,data,doors:s.doors,grids:{[id]:copy}},id,()=>{},[])?.lining,undefined);
  }
  let active=0;
  for(const key of doors){
    const d=s.doors[key];
    if(!d?.active)continue;
    const wall=doorWall(mask,w,h,d);
    assert(wall,key+' exit wall');
    s.scene=id;s.x=wall.x-d.dx*.23;s.y=wall.z-d.dy*.23;
    assert.equal(s.doorHint()?.id,key);
    assert.equal(s.useDoor(),key);
    assert.equal(s.scene,'campus');
    exits++;active++;
  }
  assert.equal(hist[8],active,id+' missing exit glazing');
  let disposed=0;
  for(const texture of [u.contact.value,u.signs.value])texture.addEventListener('dispose',()=>disposed++);
  mesh.material.dispose();mesh.dispose();
  assert.equal(disposed,2,id+' texture release');
  assert.equal(mesh.userData.roomBytes,beforeDraw,id+' visibility buffers released');
  console.log(id,mesh.count,'instances',cached,'cached bytes');
}
assert.equal(reading,45);
cube.dispose();
assert(solids>8000&&poses>400&&interactions>100);
assert.equal(views,32);
console.log('PASS',solids,'ground-level parts,',poses,'camera/target poses,',interactions,'interaction hits,',exits,'active exits,',sheets,'sign sheets,',views,'NPC views,',angles,'approaches');
