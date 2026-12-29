// The original room figures carry clues. Keep a hand-sized version of each
// clue with the skinned actor. Work in the same +Z, 1.72 m space as the rigs.
import * as T from 'three';

function arm(scene,root,side,wrist,grip){
 const find=part=>scene.getObjectByName(side+'_'+part);
 const shoulder=find('Upperarm'),elbow=find('Forearm'),hand=find('Hand'),finger=find('Index1');
 if(!shoulder||!elbow||!hand||!finger)return null;
 const saved=[shoulder,elbow,hand].map(b=>[b,b.quaternion.clone()]);
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),dir=a.clone(),pole=a.clone(),e=a.clone();
 const start=a.clone(),from=a.clone(),to=a.clone(),q=new T.Quaternion(),frame=q.clone();
 const target=new T.Vector3(...wrist),palm=new T.Vector3(...grip);
 // Each getWorld* normally rebuilds the chain up to the scene root.
 // The shipped rigs have a direct arm chain. Refresh the full chain once,
 // then only the three matrices downstream of each changed joint. Imported
 // skeletons with twist bones keep Three's general parent traversal.
 const direct=elbow.parent===shoulder&&hand.parent===elbow&&finger.parent===hand;
 const scale=new T.Vector3();
 const position=(bone,out)=>direct?out.setFromMatrixPosition(bone.matrixWorld):bone.getWorldPosition(out);
 const sign=side==='L'?1:-1;
 let applied=false;
 function rotate(parent,child,point){
   if(direct){
     if(parent!==shoulder){
       // The preceding rotation invalidated exactly this part of the chain.
       parent.parent.updateWorldMatrix(false,false);
       parent.updateWorldMatrix(false,false);
       child.updateWorldMatrix(false,false);
     }
     parent.parent.matrixWorld.decompose(to,frame,scale);
   }else parent.parent.getWorldQuaternion(frame);
   frame.invert();
   position(parent,start);
   position(child,from).sub(start).normalize();
   to.copy(point).sub(start).normalize();
   q.setFromUnitVectors(from,to);
   q.premultiply(frame).multiply(frame.invert());
   parent.quaternion.premultiply(q).normalize();
 }
 return {
  restore(){if(applied)for(const [bone,rest] of saved)bone.quaternion.copy(rest);applied=false;},
  pose(){
   for(const [bone,rest] of saved)rest.copy(bone.quaternion);
   applied=true;
   // Use the actual lengths of this rig so short sleeves and long arms
   // meet the same object. Clamp unreachable goals without stretching.
   if(direct)hand.updateWorldMatrix(true,false);
   position(shoulder,a);position(elbow,b);position(hand,c);
   const l=a.distanceTo(b),r=b.distanceTo(c);
   if(l<.001||r<.001)return;
   root.localToWorld(b.copy(target));dir.subVectors(b,a);
   const d=T.MathUtils.clamp(dir.length(),Math.abs(l-r)+.001,l+r-.001);
   dir.normalize();b.copy(a).addScaledVector(dir,d);
   pole.set(sign*.68,-1,-.63).transformDirection(root.matrixWorld);
   pole.addScaledVector(dir,-pole.dot(dir)).normalize();
   const reach=(d*d+l*l-r*r)/(2*d);
   e.copy(a).addScaledVector(dir,reach).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-reach*reach)));
   rotate(shoulder,elbow,e);rotate(elbow,hand,b);
   rotate(hand,finger,root.localToWorld(c.copy(palm)));
  }
 };
}

// One vertex-colour draw for the entire prop, including all fine details.
function kit(){
 const position=[],normal=[],color=[],ix=[],pigment=new T.Color();
 function add(g,t,x,y,z,rx=0,ry=0,rz=0){
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
  const base=position.length/3;
  position.push(...g.attributes.position.array);normal.push(...g.attributes.normal.array);
  pigment.setHex(t);
  for(let i=0;i<g.attributes.position.count;i++)color.push(pigment.r,pigment.g,pigment.b);
  if(g.index)for(const i of g.index.array)ix.push(base+i);
  else for(let i=0;i<g.attributes.position.count;i++)ix.push(base+i);
  g.dispose();
 }
 const box=(t,x,y,z,w,h,d,angle=0)=>add(new T.BoxGeometry(w,h,d),t,x,y,z,0,0,angle);
 const oval=(t,x,y,z,a,b=a,c=a)=>add(new T.SphereGeometry(1,18,12).scale(a,b,c),t,x,y,z);
 const ring=(t,x,y,z,r,tube=.004,k=1,rx=0,ry=0)=>add(new T.TorusGeometry(r,tube,6,36).scale(1,k,1),t,x,y,z,rx,ry);
 const disc=(t,x,y,z,r,h)=>add(new T.CylinderGeometry(r,r,h,40),t,x,y,z,Math.PI/2);
 function apron(kitchen){
  // Curved bib, waist and hem follow the two costumes' different silhouettes.
  const g=new T.BufferGeometry(),vertices=[],indices=[];
  const rows=kitchen?[[.56,.222,.248,.046],[.79,.206,.219,.06],[.96,.194,.216,.066],[1.16,.13,.165,.047],[1.28,.109,.129,.024]]:
   [[.57,.189,.136,.045],[.8,.195,.132,.06],[.99,.182,.134,.066],[1.16,.122,.1,.043],[1.283,.101,.091,.026]];
  for(const [row,[y,w,depth,curve]] of rows.entries()){
   for(let i=0;i<=16;i++){
    const u=i/8-1,n=vertices.length/3;
    vertices.push(u*w,y,depth-curve*u*u+.003*Math.cos(12*u));
    if(row&&i)indices.push(n-18,n-17,n,n-18,n,n-1);
   }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();
  const fabric=kitchen?0xf6dcb9:0x24465c,leather=kitchen?0x913e2a:0xaa683b;
  add(g,fabric,0,0,0);
  for(const p of [-1,1]){
   const strap=new T.BoxGeometry(.021,.144,.011);strap.rotateX(kitchen?-.18:-.25);
   add(strap,leather,.095*p,1.341,kitchen?.107:.062,0,0,-p*.17);
   oval(0xffbc65,p*.084,1.261,kitchen?.127:.084,.008);
  }
  const pocket=kitchen?.222:.14;
  box(kitchen?0xd8a277:0x35566b,0,.819,pocket,.219,.148,.012);
  box(leather,0,.891,pocket+.006,.223,.011,.008);
  if(!kitchen){
   for(const [i,t] of [0xffbe59,0xeeebce,0x25a1ce,0xc64222,0xf9da8c,0xef8958].entries()){
    oval(t,.073*Math.sin(i*4.64),.858-.014*i,pocket+.008,.016-i*.001,.009,.002);
   }
  }
 }
 function finish(){
  if(!position.length)return;
  const g=new T.BufferGeometry();
  for(const [name,data] of Object.entries({position,normal,color}))g.setAttribute(name,new T.Float32BufferAttribute(data,3));
  g.setIndex(ix);
  return new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));
 }
 return {add,box,oval,ring,disc,apron,finish};
}

// Fit the role's headwear in the neutral pose, then let the head bone carry
// it through the idle and greeting clips. Measurements are in fitted metres.
function uniform(id,guard){
 const diver=id==='hall:B:talk',cook=id==='hall:E:talk',rail=id==='hall:H:talk';
 const post=id==='hall:A:talk',arcade=id==='hall:G:talk';
 if(!guard&&!diver&&!cook&&!rail&&!post&&!arcade)return;
 const {add,oval,ring,box,disc,finish}=kit();
 const gold=0xf3bc66,navy=0x142d49,bronze=0x9f592d;
 if(diver){
  // A brass shell with an open faceplate keeps the eyes and hair visible.
  const theta=Math.asin(.8),y=1.546;
  const shell=new T.SphereGeometry(1,36,22,0,2*Math.PI,theta,Math.PI-theta);
  const lining=shell.clone(),indices=lining.index.array;
  for(let i=0;i<indices.length;i+=3)[indices[i],indices[i+1]]=[indices[i+1],indices[i]];
  lining.computeVertexNormals();
  add(lining.scale(.178,.209,.195),0x163044,0,y,0,Math.PI/2);
  add(shell.scale(.181,.212,.198),bronze,0,y,0,Math.PI/2);
  for(const [t,z,r] of [[navy,.128,.148],[gold,.135,.142],[bronze,.147,.137]]){
   ring(t,0,y,z,r,.011,1.09);
  }
  for(let i=0;i<12;i++){
   const angle=i*Math.PI/6;
   disc(gold,.14*Math.sin(angle),y+.152*Math.cos(angle),.159,.006,.009);
  }
  for(const sign of [-1,1]){
   oval(navy,sign*.172,y,.002,.029,.067,.064);
   oval(gold,sign*.193,y,.002,.012,.048,.044);
   ring(gold,sign*.203,y,.002,.035,.005,1,0,Math.PI/2);
  }
  ring(gold,0,1.405,0,.133,.014,1.05,Math.PI/2);
 }else if(cook){
  add(new T.CylinderGeometry(.126,.107,.072,32).scale(1,1,1.1),0xffefd7,0,1.68,.024);
  for(let i=-2;i<=2;i++)oval(0xfff7e7,i*.049,1.757-i*i*.007,.023,.063,.067,.132-.009*i*i);
  ring(0xc08552,0,1.655,.024,.113,.005,1.1,Math.PI/2);
 }else{
  const color=post?0x24483b:arcade?0x322441:navy;
  const trim=arcade?0x60ebf0:gold;
  const z=rail?.044:post?-.017:0,y=rail?1.628:1.639;
  const w=arcade||id==='npc:south-guard'?.123:rail?.113:.11;
  add(new T.CylinderGeometry(w*1.12,w,.083,36).scale(1,1,1.19),color,0,y+.036,z);
  oval(color,0,y+.078,z,w*1.117,.03,w*1.32);
  oval(0x0c1e2d,0,y+.002,z+.114,w*.93,.011,.081);
  ring(trim,0,y+.014,z,w*1.03,.004,1.19,Math.PI/2);
  disc(trim,0,y+.046,z+w*1.295,.022,.006);
  disc(color,0,y+.046,z+w*1.295+.005,.016,.006);
  box(trim,0,y+.046,z+w*1.295+.01,.019,.019,.004,Math.PI/4);
 }
 return finish();
}

export function roleItems120(rec,scene,root,contact){
 const id=rec.n.id,hall=id.startsWith('hall:'),court=id.startsWith('court:');
 const guard=['npc:south-guard','npc:security_1','npc:security_west'].includes(id);
 if(!hall&&!court&&!rec.prop&&!guard)return;
 const {add,box,oval,ring,disc,apron,finish}=kit(),arms=[];
 const gold=0xf1b75a,paper=0xffedd2,ink=0x172e47,blue=0x127d8b,red=0xc64533;
 function hold(side,wrist,grip){
  const solver=arm(scene,root,side,wrist,grip);
  if(solver)arms.push(solver);
 }
 function both(w=.157,y=1.06,z=.276){
  for(const sign of [-1,1])hold(sign>0?'L':'R',[sign*(w+.025),y-.046,z-.060],[sign*(w-.035),y-.022,z+.012]);
 }
 function letter(){
  box(paper,0,1.06,.276,.31,.187,.014);
  for(const p of [-1,1])box(0xb68756,.072*p,1.109,.286,.169,.004,.003,.51*p);
  disc(red,0,1.065,.288,.021,.006);ring(gold,0,1.065,.292,.014,.002);
  box(0x406c69,-.123,1.124,.286,.036,.042,.003);
  box(gold,-.123,1.124,.289,.022,.024,.004);both(.144);
 }
 function book(){
  for(const p of [-1,1]){
   box(0xf9e4bc,p*.076,1.075,.268,.147,.203,.027);
   box(0x285264,p*.079,1.072,.286,.156,.213,.009);
   box(gold,p*.079,1.166,.292,.142,.004,.004);
   box(gold,p*.079,.98,.292,.142,.004,.004);
  }
  box(0x923a33,0,1.072,.289,.018,.22,.012);
  for(let i=0;i<3;i++)box(gold,.076,1.117-i*.016,.294,[.087,.064,.044][i],.005,.004);
  both(.14);
 }
 function timepiece(reel){
  disc(ink,0,1.066,.26,.132,.049);ring(gold,0,1.066,.288,.126,.005);
  if(reel){
   for(let i=0;i<6;i++)disc(0x8497a6,.08*Math.sin(i*Math.PI/3),1.066+.08*Math.cos(i*Math.PI/3),.287,.031,.004);
  }else{
   for(let i=0;i<12;i++)box(paper,.104*Math.sin(i*Math.PI/6),1.066+.104*Math.cos(i*Math.PI/6),.288,.006,.017,.004,-i*Math.PI/6);
   box(red,-.024,1.086,.29,.006,.065,.005,.88);box(paper,.026,1.108,.29,.004,.099,.005,-.55);
  }
  disc(gold,0,1.066,.292,.015,.006);both(.135);
 }
 if(id==='hall:F:talk'){
  apron(false);
  // Painter's palette, brass ferrule and a loaded brush.
  oval(0xc78546,.177,1.073,.302,.177,.021,.113);
  for(const [i,t] of [red,0x2854d6,0xffcc21,0x2a916a,paper,0x934c8e].entries()){
   oval(t,.15+.12*Math.cos(i*.76),1.095,.304+.071*Math.sin(i*.76),.019,.009,.016);
  }
  box(0x743c26,-.235,1.148,.307,.011,.291,.012,-.23);
  box(gold,-.2,1.291,.307,.015,.047,.015,-.23);
  oval(0x2166eb,-.191,1.32,.307,.009,.019,.009);
  hold('L',[.241,.998,.223],[.186,1.063,.31]);
  hold('R',[-.265,1.031,.222],[-.251,1.068,.308]);
 }else if(id==='court:volley'||id==='court:hoops'){
  const hoop=id==='court:hoops',r=hoop?.119:.106,t=hoop?0x382622:0x1559bc;
  oval(hoop?0xdf6c22:0xffdf63,0,1.07,.295,r);
  ring(t,0,1.07,.295,r,.003,1,0,1.35);
  ring(t,0,1.07,.295,r,.003,1,1.28,0);
  for(const side of [-1,1]){
   ring(t,side*r*.76,1.07,.295,r*.65,.003,1,0,Math.PI/2);
   if(!hoop)ring(paper,0,1.07+side*.043,.295,.097,.004,1,Math.PI/2,0);
  }
  both(r,1.06,.294);
 }else if(id==='court:flight'){
  box(ink,.255,1.085,.276,.023,.176,.024);
  box(0x7796b9,.255,1.252,.276,.008,.204,.009);
  ring(red,.255,1.484,.276,.098,.007,1.34);
  for(let i=-6;i<=6;i++){
   const u=i/7,w=.194*Math.sqrt(1-u*u);
   box(paper,.255+.097*u,1.484,.276,.0018,w*1.34,.002);
   box(paper,.255,1.484+.13*u,.276,w,.0018,.002);
  }
  hold('L',[.241,1.004,.206],[.255,1.066,.278]);
 }else if(guard){
  box(ink,0,1.045,.26,.235,.153,.02);
  box(gold,0,1.085,.272,.182,.009,.005);
  for(let i=0;i<3;i++)box(paper,-.025,1.051-i*.018,.273,.13-i*.016,.005,.005);
  disc(gold,.075,1.029,.276,.021,.004);both(.112,1.045,.26);
 }else if(id==='hall:A:guest'||id==='hall:A:talk')letter();
 else if(id==='hall:D:guest'||id==='hall:D:talk'||id==='hall:C:guest')timepiece(id[5]==='C');
 else if(id==='hall:B:guest'||id==='hall:E:guest'||id==='hall:G:guest'||id==='hall:H:guest'){
  const a=id[5];
  box(a==='H'?paper:a==='E'?0xdb5d28:ink,0,1.06,.276,.323,.187,.022);
  if(a==='B'){
   oval(0x76f4de,-.016,1.06,.294,.083,.036,.012);oval(gold,.075,1.06,.292,.023,.031,.008);
   disc(ink,-.069,1.067,.307,.006,.002);
  }else if(a==='E'){
   for(const p of [-1,1]){disc(ink,.071*p,1.067,.29,.031,.008);ring(paper,.071*p,1.067,.296,.029);}
  }else if(a==='G'){
   for(let i=0;i<4;i++)box(i%2?0xf768b5:0x5ed6e2,-.096+.064*i,1.06,.293,.045,.089,.006,-.16);
  }else{
   box(blue,-.06,1.06,.291,.122,.011,.004,.61);box(blue,.054,1.08,.291,.13,.011,.004,-.19);disc(red,.115,1.068,.295,.017,.006);
  }
  both(.15);
 }else if(id==='hall:E:talk'){
  apron(true);
  oval(0x146060,0,1.055,.324,.131,.063,.131);
  oval(0xffeac4,0,1.084,.324,.126,.035,.126);ring(gold,0,1.065,.324,.131,.004,1,Math.PI/2);
  both(.128,1.05,.32);
 }else if(id==='hall:B:talk'){
  for(const p of [-1,1]){
   add(new T.CylinderGeometry(.072,.072,.394,16),ink,p*.089,1.119,-.176);
   oval(gold,p*.089,1.314,-.176,.07,.043,.07);
  }
  box(gold,.226,1.108,.282,.023,.268,.022);
  ring(0xb46e38,.226,1.281,.282,.054,.009);
  hold('L',[.236,1.016,.211],[.224,1.07,.285]);
 }else if(id==='hall:G:talk'){
  box(ink,-.193,1.153,.284,.031,.204,.03);
  oval(0x58d6e2,-.193,1.277,.284,.038,.05,.038);
  ring(gold,-.193,1.238,.284,.023,.004,1,Math.PI/2);
  hold('R',[-.207,1.076,.212],[-.193,1.125,.293]);
 }else if(id==='hall:H:talk'){
  box(paper,0,1.06,.276,.225,.13,.01);
  box(blue,0,1.102,.283,.225,.026,.006);
  for(let i=0;i<12;i++)box(ink,-.09+.009*i,1.042,.283,i%3?.003:.006,.039,.004);
  disc(red,.074,1.04,.283,.024,.006);both(.105);
 }else if(rec.prop==='phone'){
  box(ink,.145,1.12,.27,.071,.141,.016);disc(gold,.129,1.168,.282,.01,.006);
  hold('L',[.182,1.032,.213],[.146,1.085,.273]);
 }else book();
 const props=finish(),items=[props];root.add(props);
 const head=scene.getObjectByName('Head');
 const hat=head&&uniform(id,guard);
 if(hat){root.add(hat);head.attach(hat);items.push(hat);}
 if(court||hall&&id[5]==='F'){
  const foot=new T.Mesh(new T.PlaneGeometry(.86,.52),contact(.33));
  foot.position.y=.022;foot.rotation.x=-Math.PI/2;
  root.add(foot);items.push(foot);
 }
 return {
  restore(){for(const a of arms)a.restore();},
  update(){for(const a of arms)a.pose();},
  dispose(){for(const m of items){m.removeFromParent();m.geometry.dispose();m.material.dispose();}}
 };
}
