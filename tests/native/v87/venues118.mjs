// V118 protects the original V117.6 instance prefix. V119 moves the arena
// and its overlook, then adds the service spine and café after that prefix.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const web=new URL('../../../dku-online/',import.meta.url);
const base=process.argv[2];
if(base)assert.match(base,/^[0-9a-f]{7,40}$/);
const src=id=>new URL('src/native87/'+id+'.mjs',web);
const hooks=registerHooks({
 resolve(id,context,next){
   if(id==='three')return next(new URL('vendor/three.module.js',web).href,context);
   if(id==='./public-assets.mjs')return next(new URL('native/public-assets.mjs',web).href,context);
   // Historical meshes must also load their historical nets, seats, floor
   // paint and station positions, not the current floor's dependencies.
   if(context.parentURL?.endsWith('?baseline')&&/^\.\/[a-z]+111\.mjs$/.test(id))
    return next(id+'?baseline',context);
   return next(id,context);
 },
 load(url,context,next){
   if(!url.endsWith('?baseline'))return next(url,context);
   const path='dku-online/'+url.slice(web.href.length,-9);
   return {format:'module',source:execFileSync('git',['show',base+':'+path],{encoding:'utf8'}),shortCircuit:true};
 }
});
const T=await import('three'),{fieldHouse}=await import(src('arena111'));
const prior=base&&(await import(src('arena111').href+'?baseline')).fieldHouse;
const {cornice118}=await import(src('salon118'));
const {sections,clearHall,galleryScene}=await import(src('gallery94'));
const {westPoint}=await import(src('annex108'));
const {hall94}=await import(src('hall94'));
const {sports,installCourt,stations,ninth}=await import(src('playbook111'));
const {gymBounds,studioRows}=await import(src('gym111'));
const {publicBoom}=await import(src('hallways107'));
const {Motion}=await import(new URL('native/motion.mjs',web));
hooks.deregister();
const read=id=>readFileSync(new URL('native/pack/'+id,web));
const data=JSON.parse(read('campus.json'));
const ctx=new Proxy({},{get(){return ()=>ctx;}});
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {getContext:()=>ctx};}};
const reduced={matches:false};globalThis.matchMedia=()=>reduced;
const s=new Motion(data,{[sports]:read('sports-complex.stand')});
s.scene=sports;
const court=installCourt(s),k=data.meterScale;
const previous=prior&&new Motion(data,{[sports]:read('sports-complex.stand')});
if(previous){
 previous.scene=sports;
 previous.field111={level:1,raw:previous.grids[sports]};
}
const j={lang:'en',progress:[],quiet:false};
const cube=new T.BoxGeometry();
const baseline=JSON.parse(readFileSync(new URL('venues118.json',import.meta.url)));
const updated=JSON.parse(readFileSync(new URL('venues119.json',import.meta.url)));
assert.equal(updated.version,119);
function measure(mesh,reference){
 const nodes=[mesh,...mesh.children];
 if(reference)assert.equal(reference.length,nodes.length);
 return nodes.map((m,i)=>{
   const count=reference?.[i].count??m.count;
   assert(m.count>=count);
   const hash=createHash('sha256');
   for(const a of [m.instanceMatrix,m.instanceColor]){
     const end=count*a.itemSize;
     hash.update(a.array.subarray(0,end));
     assert(a.array.every(Number.isFinite));
   }
   return {count,hash:hash.digest('hex')};
 });
}
const v=(...args)=>new T.Vector3(...args);
const unit=new T.Box3(v(-.5,-.5,-.5),v(.5,.5,.5)),matrix=new T.Matrix4(),hit=v();
function sightline(parts,eye,target,label){
 const ray=new T.Ray(eye,target.clone().sub(eye).normalize());
 const limit=eye.distanceTo(target);
 for(const box of parts)if(ray.intersectBox(box,hit)&&hit.distanceTo(eye)<limit)
   assert.fail(label+' blocked by new geometry at '+hit.toArray().join(','));
}
function checkCourt(mesh,first,level){
 const parts=[];
 for(let i=first;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);
   const b=unit.clone().applyMatrix4(matrix);
   parts.push(b);
   // Motion.clear rounds to the nearest cell. A mesh can cover its edge
   // without covering the centre. Check the full cell and a 6 cm margin
   // all the way up to the third-person camera's 5.12 m ceiling.
   if(b.min.y>5.18||b.max.y<0)continue;
   for(let x=Math.ceil((b.min.x-.06)*k-.5);x<=(b.max.x+.06)*k+.5;x++)
     for(let z=Math.ceil((b.min.z-.06)*k-.5);z<=(b.max.z+.06)*k+.5;z++)
       assert(!s.clear(x,z),level+'F instance '+i+' enters walk cell '+x+','+z);
 }
 // Raised views under the spectator gallery, track lights and duct.
 for(const [x,z,yaw,tilt] of level===1?[[48.6,12.15,Math.PI,.54],[75.4,12.15,Math.PI,.54]]:
     level===3?[[94,43,Math.PI/2,.61],[64,8,Math.PI,.77]]:[]){
   const aim=v(x,1.42,z),a=tilt+.063,sin=Math.sin(yaw),cos=Math.cos(yaw);
   const reach=publicBoom(s,aim,sin,cos,a,4.8);
   assert(reach>1.08);
   const eye=v(sin*Math.cos(a),Math.sin(a),cos*Math.cos(a)).multiplyScalar(reach).add(aim);
   sightline(parts,eye,aim,'camera '+x+','+z);
 }
 for(const p of stations.filter(o=>(o.level||1)===level)){
   const [x,z]=p.at,eye=v(p.spot[0],1.62,p.spot[1]);
   for(const h of [.6,1.55,2.27])sightline(parts,eye,v(x,h,z),p.id);
 }
 if(level===1){
   const eye=v(ninth.spot[0],1.62,ninth.spot[1]);
   for(const dz of [-.87,0,.87])sightline(parts,eye,v(183.3,1.41,35.35+dz),'brass inlay');
   for(const key of data.scenes[sports].doors){
     const {inside,dx,dy}=s.doors[key],x=inside.x/k,z=inside.y/k;
     sightline(parts,v(x-2*dx,1.62,z-2*dy),v(x+dx,1.38,z+dy),key);
   }
 }
}
function checkStudios(mesh){
 const drums=mesh.children.find(o=>o.geometry.type==='CylinderGeometry');
 const bounds=gymBounds(3),centres=new Map();
 for(let i=0;i<drums.count;i++){
   drums.getMatrixAt(i,matrix);
   const {x,y,z}=v().setFromMatrixPosition(matrix);
   const radius=v().setFromMatrixColumn(matrix,0).length();
   if(radius<.2)continue; // pedal guard
   const kind=Math.floor(drums.instanceColor.getX(i)/2)===13?'rower':'spin';
   const footprint=bounds.find(([a,b,c,d])=>x>a&&x<b&&z-radius>c&&z+radius<d);
   assert(footprint&&y-radius>.038&&!centres.has(footprint));
   centres.set(footprint,kind);
 }
 for(const {kind,x,rows,columns,pitch,width,depth} of studioRows){
   for(const z of rows)for(let i=0;i<columns;i++){
     const u=x+i*pitch;
     const rect=bounds.find(([a,b,c,d])=>a===u-width/2&&b===u+width/2&&c===z-depth/2&&d===z+depth/2);
     assert.equal(centres.get(rect),kind);
     assert(!s.clear(u*k,z*k),'walkable equipment');
     assert(s.clear((u+pitch/2)*k,z*k),'blocked aisle');
   }
   const count=[...centres.values()].filter(v=>v===kind).length;
   assert.equal(count,rows.length*columns);
   console.log(kind,count,'flywheels and matching footprints');
 }
}
let before=0,after=0;
for(let level=1;level<=5;level++){
 court.select(level);
 const fixture=baseline[level-1];
 if(prior){
   previous.field111.level=level;
   const ref=prior(T,cube,previous,j);
   assert.deepEqual(measure(ref),fixture);
   ref.material.dispose();ref.dispose();
 }
 const mesh=fieldHouse(T,cube,s,j);
 // Only the aligned court and the matching upper-tier opening moved. Other
 // floors still have to pass the V118 prefix check, as well as the new full
 // mesh reference, which also covers the trim and all V119 additions.
 if(level!==1&&level!==3)assert.deepEqual(measure(mesh,fixture),fixture);
 assert.deepEqual(measure(mesh),updated.floors[level-1]);
 if(level===3)checkStudios(mesh);
 checkCourt(mesh,fixture[0].count,level);
 before+=fixture.reduce((v,m)=>v+m.count,0);
 after+=[mesh,...mesh.children].reduce((v,m)=>v+m.count,0);
 const clock=()=>{mesh.userData.sync();return mesh.material.uniforms.clock111.value;};
 assert(clock()>0);
 j.quiet=true;assert.equal(clock(),0);
 j.quiet=false;reduced.matches=true;assert.equal(clock(),0);
 reduced.matches=false;assert(clock()>0);
 mesh.material.dispose();mesh.dispose();
}
assert(after>before);
const trim=[];
cornice118((hex,x,y,z,w,h,d)=>{
 assert([hex,x,y,z,w,h,d].every(Number.isFinite)&&w>0&&h>0&&d>0);
 const [a,b,half]=sections.find(([a,b])=>a<=z&&z<=b);
 assert(y-h/2>2.3||Math.abs(x)-w/2>half-.26||z-d/2>83.80);
 trim.push(new T.Box3().setFromCenterAndSize(v(x,y,-z),v(w,h,d)));
},sections);
console.log('PASS V119 fixtures',after,'in five floors with',after-before,'extra instances since V117.6, reduced motion,',trim.length,'gallery pieces.');

// Mount the real gallery and follow its public texture queue. Stub only
// decoding and canvas painting. Test the visible meshes and original picker.
async function checkGallery(){
 const world=new T.Scene(),catalogue=JSON.parse(readFileSync(new URL('native/gallery94/catalog.json',web)));
 let pos=[0,3.35];
 s.scene=galleryScene;s.prefs={quality:'mobile'};
 s.gallery={catalogue,active:()=>true,position:()=>pos,stellaLit:false,assetError:()=>assert.fail('gallery asset')};
 const hall=hall94(world,s,j);
 const load=T.TextureLoader.prototype.loadAsync;
 T.TextureLoader.prototype.loadAsync=async name=>{
   assert(readFileSync(new URL('native/'+name,web)).length);
   const tex=new T.Texture();tex.name=name;return tex;
 };
 async function visit(x,z){
   assert(clearHall(x,z));pos=[x,z];
   for(let i=0;i<5;i++){hall.update();await new Promise(resolve=>setImmediate(resolve));}
   world.updateMatrixWorld(true);
   return v(x,1.62,-z);
 }
 let picks=0;
 function pick(eye,target,id){
   sightline(trim,eye,target,id);
   const ray=new T.Raycaster(eye,target.clone().sub(eye).normalize());
   const value=hall.pick(ray)?.gallery;
   assert.equal(value?.id??value,id);picks++;
 }
 try{
   for(const row of catalogue){
     const [u,t]=row.side==='W'?westPoint(row.id):[0,0];
     const eye=row.side==='W'?await visit(u,t+(t<67.5?1.72:-1.72)):
       row.id==='END'?await visit(0,82):await visit(row.side==='L'?-2:2,row.s);
     let sheet;
     world.traverseVisible(o=>{
       const name=o.material?.map?.name;
       if(name==='gallery94/'+row.file||name==='gallery94/'+row.small)sheet=o;
     });
     assert(sheet,'missing '+row.id);
     for(let i=-3;i<=3;i++)for(let n=-3;n<=3;n++)
       pick(eye,sheet.localToWorld(v(i*.15,n*.15,0)),row.id);
   }
   pick(await visit(3.52,80.25),v(3.65,1.21,-81.8),'talk');
   pick(await visit(-8.08,68.15),v(-9,1.25,-66.1),'stella');
   for(const lit of [false,true]){
     s.gallery.stellaLit=s.starry93=lit;
     pick(await visit(-55,67.5),v(-57.8,1.24,-67.5),'empty');
   }
   // Include the full extent of titles, signs, artwork and window, even
   // when their text or frame centre is still visible under the cornice.
   world.traverse(o=>{
     if(o.geometry?.type!=='PlaneGeometry')return;
     const bounds=new T.Box3().setFromObject(o);
     assert(!trim.some(b=>b.intersectsBox(bounds)),'covered gallery plane '+o.position.toArray());
   });
 }finally{
   T.TextureLoader.prototype.loadAsync=load;hall.dispose();
 }
 assert.equal(world.children.length,0);
 console.log('PASS clear walk cells, raised cameras, doors, brass seam, gallery plaques and',picks,'artwork and character picks.');
}
await checkGallery();
