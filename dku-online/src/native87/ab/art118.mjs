// AB is already a complete light-mapped building. Keep its navigation,
// baked textures and pick meshes untouched. One opaque batch adds the
// recessed lights and two exhibitions against the existing wall planes.
import * as T from 'three';

// The centre floor and the gallery slab have shared, smoothed box normals
// (vertical component 0.576). Only upward faces should sample the mirror.
export const stoneFace118=`
 vec3 abPlane118=normalize(cross(dFdx(abP),dFdy(abP)));
 float abPolish118=smoothstep(.64,.93,abN.y);
`;
export const slab118=`
 vec2 abPanel118=abP.xz/vec2(.625,.625);
 float abGrid118=max(abSeam(abPanel118.x,.0042),abSeam(abPanel118.y,.0042));
 float abJoin118=abSeam((abP.x+abP.z)/1.25,.0025);
 if(abPlane118.y<-.94)outgoingLight*=1.-.18*abGrid118;
 else if(abs(abPlane118.y)<.05)outgoingLight*=1.-.115*abJoin118;
`;
// The roof backing is also used for dark vent blades around the building.
// Only its downward face at 15.2 m receives the frosted light wells.
export const ceiling118=`
 if(abP.y>15.18&&normal.y<-.85){
  float roofX118=abs(abP.x);
  float mullion118=abs(fract((roofX118-.38)/1.82+.5)-.5)*1.82;
  float edge118=smoothstep(.11,.34,mullion118);
  float join118=abSeam((abP.z-.48)/3.42,.0028);
  float haze118=.5+.5*cos(abP.z*.34-abP.x*.16);
  vec3 sky118=mix(vec3(.79,.864,.915),vec3(.96,.98,1.),haze118);
  sky118=mix(sky118,vec3(.037,.053,.085),abNight);
  vec3 side118=mix(vec3(.544,.548,.531),vec3(.17,.152,.126),abNight);
  outgoingLight=(roofX118<8.?sky118*(.77+.23*edge118):side118)*(1.-.25*join118);
 }
`;
export const carpet118=`
 // Preserve the authored contact bake while lifting the graphite pile
 // towards the neutral grey of the daylit seating island.
 vec3 fibre118=sqrt(max(vec3(0.),outgoingLight));
 outgoingLight=(outgoingLight*1.12+fibre118*vec3(.572,.562,.528))*
  (.98+.165*abGrain(abP.xz,189.)+.07*abGrain(abP.xz,56.));
`;
export const oak118=`
 // Project the horizontal reveals onto the slat fronts. Their unprojected
 // y derivative is zero, which would keep flickering at subpixel scales.
 float lift118=(abP.z+6.9488)*(abP.y-cameraPosition.y)/max(.008,cameraPosition.z-abP.z);
 float row118=(abP.y+lift118-.053)/.0806;
 float span118=max(.0001,fwidth(row118));
 float fine118=1.-smoothstep(.16,.52,span118);
 // Integrate the 18 mm gaps over the projected pixel, converging to their
 // 22.4% share of the 183 courses when an entire slat fits within a pixel.
 vec2 ends118=row118+vec2(-.5,.5)*span118;
 vec2 cover118=.224*floor(ends118)+clamp(fract(ends118)-.388,0.,.224);
 float gap118=mix((cover118.y-cover118.x)/span118,.224,smoothstep(.56,1.,span118));
 float top118=smoothstep(.21,.40,fract(row118+.5)-.5)*fine118;
 float age118=abHash(vec2(floor(row118+.5),.7))-.5;
 float grain118=sin(9.*abP.x+row118*8.+sin(abP.x*2.7+row118));
 if(abP.z< -6.93&&abP.z> -7.03&&abs(abP.x)<8.106){
  float front118=smoothstep(.6,.96,normal.z)*step(-6.96,abP.z);
  vec3 wood118=outgoingLight*vec3(1.12,1.255,1.37)+vec3(.052,.041,.026);
  wood118*=1.+(.072*age118+.022*grain118)*fine118;
  wood118+=vec3(.085,.066,.036)*top118;
  vec3 lit118=mix(outgoingLight,wood118,front118);
  // At a distance the real 18 mm reveals occupy only a fraction of
  // a pixel. Reduce their contrast to avoid travelling dark bands.
  vec3 average118=vec3(.363,.20,.092)*(1.-.37*gap118+.072*age118);
  lit118=mix(average118,lit118,fine118);
  float beam118=abs(fract((abs(abP.x+.065*(15.2-abP.y))-.38)/1.82+.5)-.5);
  float spill118=smoothstep(7.18,14.32,abP.y)*(.59+.41*smoothstep(.06,.35,beam118));
  outgoingLight=lit118+vec3(.215,.241,.234)*spill118*(1.-abNight);
 }
`;
// Three storey markers have both faces exposed to the walkway. The GLB
// used identical horizontal UVs on the two sides of these 10x10 atlas tiles.
export const signBack118=`
 vec3 signP118=(modelMatrix*vec4(transformed,1.)).xyz;
 if(abs(signP118.x)<.25&&abs(signP118.z-7.011)<.004&&normal.z>.9){
  vMapUv.x=.1*(2.*floor(vMapUv.x*10.)+1.)-vMapUv.x;
 }
`;
export const upholstery118=`
 if(abs(abP.x)<7.4&&abs(abP.z)<5.&&abP.y<1.26){
  // A soft skylight on curved fabric, with the existing baked creases intact.
  float loft118=clamp(.48+.49*normal.y+.17*normal.z,.0,1.);
  outgoingLight+=diffuseColor.rgb*vec3(.25,.26,.30)*loft118;
 }
`;
const layout=[[.17,.705,.51,.645],[.705,.705,.635,.495],[0,.25,.36,.44],[.375,.33,.465,.36],[.375,0,.465,.315],[.855,.08,.485,.61]];
const studyShadows=layout.map(([u,v,w,h])=>
 `  dist118=min(dist118,length(max(abs(p118-vec2(${(u+w/2).toFixed(4)},${(v+h/2).toFixed(4)}))-vec2(${(w/2).toFixed(4)},${(h/2).toFixed(4)}),vec2(0.))));`
).join('\n');
// Both the original triptych and the new upstairs canvases sit about 5 cm
// off the plaster. Use their real extents for soft, short contact shadows.
export const galleryWall118=`
 if(abs(abP.z-11.321)<.006&&abP.x>13.25&&abP.x<21.){
  bool upper118=abP.y>5.;
  bool pair118=abP.x<15.98;
  float pitch118=upper118?1.03:1.588;
  float start118=upper118?(pair118?14.42:16.86):15.196;
  float col118=clamp(floor((abP.x-start118)/pitch118+.5),0.,upper118?(pair118?1.:3.):2.);
  vec2 delta118=abP.xy-vec2(start118+pitch118*col118,upper118?6.615:1.918)+vec2(.015,.038);
  vec2 half118=upper118?vec2(.50,.60):vec2(.773,1.041);
  float dist118=length(max(abs(delta118)-half118,vec2(0.)));
  outgoingLight*=.69+.31*smoothstep(.0,.086,dist118);
 }
 if(abs(abP.x+8.17)<.004&&abP.z> -23.76&&abP.z< -20.49&&abP.y>.94&&abP.y<2.7){
  vec2 p118=abP.zy+vec2(23.623,-1.15);
  if(p118.x>1.49)p118=vec2(2.98-p118.x,p118.y-.06);
  float dist118=1.;
${studyShadows}
  outgoingLight*=.68+.32*smoothstep(0.,.048,dist118);
 }
`;

const width=1024,height=768;
const pigment=['#12293b','#eb5927','#e8ad28','#ede1c2','#098eaa','#123b62'];
const tau=2*Math.PI;
function randomSeries(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function stroke(c,colour,weight,points){
 c.strokeStyle=colour;c.lineWidth=weight;c.beginPath();
 c.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.stroke();
}
function disk(c,x,y,r,paint){
 c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=paint;c.fill();
}
function flecks(c,r,w,h,count,height,light,dark){
 for(const colour of [light,dark]){
  c.fillStyle=colour;c.beginPath();
  for(let j=0;j<count;j++)c.rect(r()*w,r()*h,.6+r()*1.7,1+r()**5*height);
  c.fill();
 }
}
// Six original screen-print compositions. A broken arc carries between
// panels, changing from a bridge in ochre to an evening sun in vermilion.
function arcs(c,i){
 const r=randomSeries(371+23*i);
 const [ink,red,gold,paper,lake,indigo]=pigment;
 const dark=i>=4,base=dark?red:gold;
 c.fillStyle=base;c.fillRect(0,0,256,312);
 function roll(x,y,w,h,color){
  c.fillStyle=color;c.fillRect(x,y,w,h);
  for(let j=0;j<34;j++){
   c.globalAlpha=.3+.66*r();
   c.fillRect(x+r()*w,y-12*r(),1+r()*6,h+22*r());
  }
  c.globalAlpha=1;
 }
 c.save();c.translate(126,158);c.rotate([-.16,.09,-.05,.16,-.09,.09][i]);
 c.translate(-126,-158);
 roll([-15,154,-9,29,164,51][i],-23,62,185,dark?ink:red);
 roll([192,-8,110,171,-25,213][i],153,89,183,dark?paper:indigo);
 roll([39,118,184,51,176,88][i],235,58,92,dark?gold:lake);
 disk(c,[81,149,113,182,83,162][i],[118,180,93,119,145,118][i],64,dark?gold:paper);
 const cx=[157,28,148,28,156,30][i],cy=[210,193,199,182,180,161][i];
 c.lineWidth=27;c.strokeStyle=ink;c.beginPath();c.arc(cx,cy,106,Math.PI*.87,Math.PI*2.09);c.stroke();
 stroke(c,ink,16,[cx-101,cy-8,cx-101,355]);
 stroke(c,ink,13,[cx+105,cy-6,cx+105,235,cx+122,246,cx+125,335]);
 for(let j=0;j<8;j++){
  const y=cy+14+j*9;
  stroke(c,j===3?ink:paper,1.5+r()*3,[cx-78-r()*32,y,cx+30+r()*52,y-1-r()*3]);
 }
 disk(c,cx-11,cy-19,21,dark?lake:red);
 disk(c,cx-15,cy-22,9,ink);
 c.restore();
 // Uneven pressure and pinholes in each colour layer.
 flecks(c,r,256,312,205,23,'#fff6d72b','#270f141c');
}

function tower(c,cx,base,floors,scale){
 c.save();c.translate(cx,base);c.scale(scale,scale);
 for(let j=0;j<floors;j++){
  const w=16-j*1.65,y=-j*11;
  c.fillStyle='#c2beae';c.fillRect(-w*.64,y-10,w*1.28,10);
  c.fillStyle='#555549';c.fillRect(0,y-10,w*.64,10);
  for(let x=-w*.5;x<w*.5;x+=5)c.fillRect(x,y-8,2,6);
  stroke(c,'#383832',2,[-w-3,y-13,-w,y-10,0,y-11,w,y-10,w+3,y-13]);
  stroke(c,'#4e4f46',3,[-w+1,y-11,0,y-16,w-1,y-11]);
 }
 stroke(c,'#31322b',1,[0,-floors*11,0,-floors*11-12]);
 c.restore();
}
// Small, hand-composed water-town studies in a warm monochrome palette.
// Roofs, stone arches, boats, reeds and reflections are all vector strokes.
function etching(c,i){
 const r=randomSeries(1703+i*938),ink='#333630',light='#e1dece';
 const arch=i%3===0,boat=i%3===1,moon=i===4||i===9;
 const sky=c.createLinearGradient(0,0,0,128);
 sky.addColorStop(0,'#abaeaa');sky.addColorStop(.46,light);
 sky.addColorStop(.60,'#999b92');sky.addColorStop(1,'#d1cdbd');
 c.fillStyle=sky;c.fillRect(0,0,128,128);
 if(i%2)c.transform(-1,0,0,1,128,0);
 disk(c,32+r()*57,18+r()*17,8,'#eee9d7');
 for(let j=0;j<6;j++){
  const x=r()*138,y=48+r()*8;
  disk(c,x,y,6+r()*11,'#84867c');
 }
 if(i%3===2||i===7)tower(c,38+r()*40,67,5,.78+.20*r());
 for(let x=-5;x<132;){
  const w=10+r()*26,y=41+r()*21;
  c.fillStyle=r()>.5?'#dad5c4':'#aaa99f';c.fillRect(x,y,w,78-y);
  c.fillStyle='#676960';c.fillRect(x+.72*w,y,.28*w,78-y);
  for(let j=x+3;j<x+w-1;j+=5)c.fillRect(j,y+5,2.8,6+r()*6);
  stroke(c,ink,2,[x-2,y-2,x+3,y,x+w-2,y,x+w+2,y-3]);
  stroke(c,'#50534d',3.4,[x,y,x+4,y-5,x+w-5,y-5,x+w,y]);
  x+=w;
 }
 stroke(c,ink,3,[0,77,44,75,72,76,128,74]);
 if(arch){
  c.beginPath();c.ellipse(63,84,47,24,0,Math.PI,2*Math.PI);
  c.lineWidth=9;c.strokeStyle='#777367';c.stroke();
  for(let j=0;j<14;j++){
   const a=Math.PI+j*Math.PI/13;
   stroke(c,ink,.92,[63+44*Math.cos(a),84+20*Math.sin(a),63+52*Math.cos(a),84+33*Math.sin(a)]);
  }
  c.beginPath();c.ellipse(63,84,52,30,0,Math.PI,2*Math.PI);c.stroke();
  if(i===3||i===6)tower(c,63,53,i===3?1:2,1.25);
 }else{
  const x=boat?44:82,y=boat?95:89;
  stroke(c,ink,4,[x-28,y-4,x-23,y,x+19,y,x+24,y-4]);
  c.fillStyle='#5d594e';c.fillRect(x-16,y-8,17,6);
  stroke(c,ink,1.4,[x-18,y-8,x+3,y-8,x+7,y-2]);
  stroke(c,ink,1.3,[x+14,y,x+12,y-45,x+11,y+2]);
  if(boat)stroke(c,ink,1.1,[x+12,y-44,x-9,y-11,x+13,y-13]);
 }
 for(let j=0;j<68;j++){
  c.fillStyle=r()>.5?'#eeead883':'#44453d80';
  c.fillRect(r()*128,77+r()*52,1+r()*18,.3+r()*.9);
 }
 // The narrow bank carries the near tree. Reverse it between plates.
 const trunk=arch?10:116;
 stroke(c,'#565347',12,[trunk+(arch?-20:20),111,trunk+3,107,trunk+(arch?11:-11),107]);
 stroke(c,ink,3,[trunk+7,107,trunk-1,65,trunk+5,41,trunk-3,12]);
 for(let j=0;j<8;j++){
  const x=trunk+r()*53-27,y=12+r()*33;
  stroke(c,ink,.9,[trunk+2,y+15,x,y]);
  c.fillStyle='#393d35af';c.beginPath();
  for(let k=0;k<11;k++){
   const u=x+r()*13-6,v=y+r()*12-6,s=1+r()*3.2;
   c.moveTo(u+s,v);c.arc(u,v,s,0,tau);
  }
  c.fill();
 }
 for(let j=0;j<14;j++){
  const x=r()*40-4;
  stroke(c,'#33382ecc',.4+r(),[x,128,x+12*r(),106+r()*16]);
 }
 if(moon){
  // Looking through the round opening of a courtyard wall.
  c.beginPath();c.arc(64,67,68,0,tau);c.lineWidth=39;
  c.strokeStyle='#69685f';c.stroke();
  c.beginPath();c.arc(64,67,48,0,tau);c.lineWidth=4;c.strokeStyle=ink;c.stroke();
  for(let x=8;x<127;x+=14)stroke(c,'#a19f8d',.8,[x,0,x-1,11]);
 }
 flecks(c,r,128,128,96,2.5,'#fffbe442','#191e1d38');
}

function portfolio(c){
 const prints=[],studies=[],labels=[];
 function tile(x,y,w,h,paint){
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
  paint();c.restore();
  // Retain an overscan border for oblique, mipmapped views.
  return [x+4,y+4,x+w-4,y+h-4];
 }
 for(let i=0;i<6;i++)prints.push(tile(i%3*256,Math.floor(i/3)*312,256,312,()=>arcs(c,i)));
 for(let i=0;i<12;i++)studies.push(tile(768+i%2*128,Math.floor(i/2)*128,128,128,()=>etching(c,i)));
 const titles=['Canal studies','Crosscurrents','Triptych'];
 for(const [i,title] of titles.entries()){
  labels.push(tile(i*192,624,192,144,()=>{
   c.fillStyle=i===2?'#bc9a60':'#efeee7';c.fillRect(0,0,192,144);
   c.fillStyle='#253039';c.fillRect(19,24,36,3);
   c.font='bold 18px sans-serif';c.fillText(title,18,65,158);
   c.font='12px sans-serif';
   c.fillText(['INK ON PAPER','ACRYLIC ON LINEN','THREE PANELS'][i],19,92,156);
   c.fillText(['I – XII','I – VI','I – III'][i],19,116);
  }));
 }
 const led=tile(576,624,128,144,()=>{
  const g=c.createLinearGradient(0,0,0,144);
  for(const [p,colour] of [[0,'#976849'],[.14,'#f5b971'],[.3,'#fff3cd'],[.6,'#fffae4'],[.88,'#ffc892'],[1,'#a66b3e']])g.addColorStop(p,colour);
  c.fillStyle=g;c.fillRect(0,0,128,144);
 });
 c.fillStyle='#fff';c.fillRect(704,624,64,144);
 return {prints,studies,labels,led,white:[736,696,736,696]};
}

// Surveyed cut-outs between the existing slats, in local metres. Only
// illuminate the long reveals. Avoid the third-floor doorway and its trim.
const slots=[
 [4,5.644,7.621],[6,-3.156,-1.818],[9,-4.144,-2.181],[10,-3.197,-1.936],
 [12,7.056,7.769],[14,4.319,5.656],[15,1.103,3.004],[16,-5.379,-4.333],
 [20,6.556,7.951],[21,-5.213,-3.903],[22,3.797,5.729],[25,5.502,7.458],
 [26,2.881,4.702],[27,-5.877,-4.045],[28,-4.335,-3.371],[32,-2.54,-.654],
 [33,-5.697,-4.878],[34,1.148,2.714],[36,-7.018,-4.996],[36,4.796,6.62],
 [38,-2.089,-.327],[41,5.026,6.825],[42,-3.256,-1.428],[43,-.734,1.101],
 [46,-.814,.093],[47,1.273,2.371],[48,4.116,5.172],[51,-5.183,-4.03],
 [56,-4.025,-2.15],[56,2.787,3.993],[57,-6.071,-4.585],[61,1.438,2.555],
 [63,-3.223,-1.53],[67,-4.387,-3.218],[68,1.564,3.146],[69,-2.503,-1.215],
 [72,4.336,5.927],[76,4.707,6.665],[78,-2.073,-.255],[79,-5.187,-3.797],
 [81,-3.064,-1.189],[85,-3.837,-2.191],[87,5.077,6.369],[90,4.029,6.083],
 [91,-.311,1.446],[94,5.757,7.519],[97,5.314,7.014],[99,-.413,.853],
 [103,.409,2.334],[104,-4.875,-3.123],[104,3.552,5.321],[108,6.724,7.982],
 [113,-1.534,.3],[114,-5.27,-3.995],[115,.725,2.282],[116,-3.882,-2.311],
 [118,2.529,4.412],[121,1.059,2.719],[124,-3.135,-2.044],[127,.17,2.241],
 [129,5.935,7.786],[132,5.784,7.552]
];
function relief(atlas){
 const position=[],uv=[],colour=[],index=[],finish=[],tint=new T.Color();
 function quad(a,b,c,d,rgb,rect=atlas.white,surface=0){
  const first=finish.length;
  position.push(...a,...b,...c,...d);
  tint.setHex(rgb);
  for(let i=0;i<4;i++){colour.push(tint.r,tint.g,tint.b);finish.push(surface);}
  const l=rect[0]/width,t=1-rect[1]/height,r=rect[2]/width,bottom=1-rect[3]/height;
  uv.push(l,bottom,r,bottom,r,t,l,t);
  index.push(first,first+1,first+2,first+2,first+3,first);
 }
 // Units are metres in the GLB scene. Right, up, outward form the local
 // wall basis. Four returns close each relief directly against the plaster.
 function wall(x,y,z,dx,dz){
  const point=(u,v,d)=>[x+dx*u-dz*d,y+v,z+dz*u+dx*d];
  const rim=(u,v,w,h,d)=>[point(u,v,d),point(u+w,v,d),point(u+w,v+h,d),point(u,v+h,d)];
  function edge(outside,inside,inks){
   for(let i=0;i<4;i++){
    const j=(i+1)%4;
    quad(outside[i],outside[j],inside[j],inside[i],inks[i]);
   }
  }
  const edgeInk=[0x18191b,0x303338,0x484849,0x242426];
  function frame(u,v,w,h,image){
   const outer=rim(u,v,w,h,.039);
   const inset=rim(u+.018,v+.018,w-.036,h-.036,.036);
   const mat=rim(u+w*.154,v+h*.16,w*.692,h*.68,.036);
   const paper=rim(u+w*.154+.004,v+h*.16+.004,w*.692-.008,h*.68-.008,.034);
   edge(rim(u,v,w,h,0),outer,edgeInk);
   edge(outer,inset,[0x15171b,0x26282b,0x26282a,0x15171b]);
   edge(inset,mat,[0xe1dfd4,0xe7e5de,0xe9e8e0,0xe3e1d9]);
   edge(mat,paper,edgeInk);
   quad(...paper,0xffffff,image,1);
  }
  function canvas(u,v,w,h,image,depth=.047){
   const face=rim(u,v,w,h,depth);
   edge(rim(u,v,w,h,0),face,[0x594739,0x937259,0xc5a786,0x856045]);
   quad(...face,0xffffff,image,2);
  }
  return {frame,canvas};
 }
 const west=wall(-8.17,1.175,-23.61,0,1);
 for(const [i,[u,v,w,h]] of layout.entries()){
  west.frame(u,v,w,h,atlas.studies[i]);
  west.frame(2.98-u-w,v+.06,w,h,atlas.studies[i+6]);
 }
 west.canvas(.06,.042,.234,.168,atlas.labels[0],.008);
 const east=wall(20.45,6.015,11.321,-1,0);
 for(let i=0;i<6;i++)east.canvas(i*1.03+(i>=4?.38:0),0,1,1.2,atlas.prints[i]);
 east.canvas(-.32,.03,.255,.183,atlas.labels[1],.008);
 wall(19.53,1.379,11.321,-1,0).canvas(0,0,.263,.19,atlas.labels[2],.008);
 for(const [row,l,r] of slots){
  const y=.053+row*.0806,z=-6.955;
  quad([l+.023,y-.029,z],[r-.023,y-.029,z],[r-.023,y+.029,z],[l+.023,y+.029,z],0xffffff,atlas.led,3);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(position,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
 g.setAttribute('surface118',new T.Uint8BufferAttribute(finish,1));
 g.setIndex(index);g.computeBoundingBox();g.computeBoundingSphere();
 return g;
}
const sheen=`
 if(abFinish118<2.5){
  vec3 view118=normalize(cameraPosition-abWorld118);
  if(abFinish118>.5&&abFinish118<1.5){
   // Small streaks from gallery strip lights in the framed glazing.
   float graze118=1.-clamp(abs(view118.x),0.,1.);
   float glint118=1.-smoothstep(.015,.09,abs(view118.y+.08*view118.z-.175));
   outgoingLight+=vec3(.086,.092,.101)*(graze118*graze118+.46*glint118);
  }
  outgoingLight*=mix(vec3(.92,.921,.927),vec3(.65,.602,.54),abNight);
 }else{
  // A distant 58 mm diffuser can occupy less than a pixel. Keep its
  // warm core independent of mip bleed from adjacent atlas entries.
  outgoingLight=max(outgoingLight,vec3(1.,.895,.661));
 }
`;
// Optional looks, outside the numbered floor tours. Local look coordinates
// and yaw use the same convention as the original 75 stops in places.mjs.
function exhibitViews(){
 return [
  {id:'canal-studies',k:0,x:-11.88,y:22.95,yaw:Math.atan2(-3.71,-.81),pitch:-.055,zh:'水乡小品',en:'Canal studies'},
  {id:'crosscurrents',k:1,x:17.21,y:-7.85,yaw:Math.PI,pitch:-.009,zh:'桥影组画',en:'Crosscurrents'}
 ];
}
export function installArt118(root,night,ab){
 // Skip empty loaders and non-AB scenes. The original GLB remains usable
 // without a Canvas2D context, including CPU-only navigation tools.
 if(!globalThis.document)return;
 let backing=false,wall=false;
 root.traverse(o=>{
  if(o.isMesh&&o.material.name==='Backing')backing=true;
  if(o.isMesh&&o.material.name==='Lit.Wall')wall=true;
 });
 if(!backing||!wall)return;
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)return;
 const geometry=relief(portfolio(ctx));
 const map=new T.CanvasTexture(canvas);
 map.name='AB · Crosscurrents and Canal studies';
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const material=new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false});
 material.name='AB · Gallery and recessed lighting';
 material.customProgramCacheKey=()=>'ab-art118';
 material.onBeforeCompile=p=>{
  p.uniforms.abNight=night;
  const vary='varying float abFinish118; varying vec3 abWorld118;\n';
  p.vertexShader=vary+'attribute float surface118;\n'+p.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n abWorld118=(modelMatrix*vec4(transformed,1.)).xyz;abFinish118=surface118;');
  p.fragmentShader=vary+'uniform float abNight;\n'+p.fragmentShader.replace('#include <opaque_fragment>',sheen+'\n#include <opaque_fragment>');
 };
 const mesh=new T.Mesh(geometry,material);
 mesh.name='AB · Gallery and recessed lighting';
 mesh.matrixAutoUpdate=false;root.add(mesh);
 const views=exhibitViews();
 if(ab)ab.exhibitViews=views;
 let released=false;
 return ()=>{
  if(released)return;
  if(ab?.exhibitViews===views)delete ab.exhibitViews;
  released=true;mesh.removeFromParent();geometry.dispose();material.dispose();map.dispose();
  canvas.width=canvas.height=1;
 };
}
