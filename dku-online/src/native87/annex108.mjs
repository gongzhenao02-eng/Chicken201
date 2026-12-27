import {identities} from './names110.mjs';

const F=identities.F;
// Coordinates in metres in the F hall (world z is reversed). The short
// passage replaces one panel between the two surviving red columns.
export const inAnnex=(x,z)=>x<=-6||(x<=-2.1&&z>=65.6&&z<=69.4);
const stella=[-9,66.1],canvas=[-57.8,67.5];
export function westPoint(id){
  if(id==='stella')return stella;
  if(id==='empty')return canvas;
  const n=Number(id.slice(1))-1;
  return [-(14+Math.floor(n/2)*5.6),n%2?72.32:62.68];
}
export function annexClear(x,z,pad=.26,y=0){
  if(!Number.isFinite(x+z+y+pad)||x> -2.1||x< -57.78+pad||z<62.69+pad||z>72.31-pad)return false;
  const passage=Math.abs(z-67.5)<=1.9-pad-.045;
  if(x> -6.16-pad&&!passage){
    // Preserve the outermost sliver of walking space beside the old jamb.
    if(x< -2.50+pad)return false;
  }
  if(y>5.36-pad||(x> -6.16-pad&&y>3.33-pad))return false;
  if(y<1.92+pad&&(x-stella[0])**2+(z-stella[1])**2<(.405+pad)**2)return false;
  // Keep the camera out of the hanging light shades at steep elevations.
  if(y>3.24-pad&&Math.abs(z-67.5)<.42+pad){
    const i=Math.round((-x-11.2)/5.6);
    if(i>=0&&i<=8&&Math.abs(x+11.2+i*5.6)<.42+pad)return false;
  }
  return true;
}

const brass=0xdab777,dark=0x162833,walnut=0x62412d,blue=0x244455,
      linen=0xe6d6bc,amber=0xffda86,light=0xfff5c4;
const texture=(T,c)=>{
  const tex=new T.CanvasTexture(c);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex;
};

// The west room has one shaded batch for all static stone, metalwork and
// furniture. Light pools line up with the painting centres and pendant rail.
export function westMaterial(T){
  return new T.ShaderMaterial({
    uniforms:{walker:{value:new T.Vector2()},lit:{value:0}},
    vertexShader:`
      varying vec3 base,P,N;
      void main(){
        base=instanceColor;
        vec4 p=instanceMatrix*vec4(position,1.);
        P=p.xyz;
        N=normalize(mat3(instanceMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 base,P,N;
      uniform vec2 walker;
      uniform float lit;
      float nearLine(float d,float w){
        return 1.-smoothstep(w,w+max(.001,fwidth(d)),d);
      }
      void main(){
        float u=-P.x,v=-P.z-67.5,r=abs(v),y=P.y;
        float lamp=abs(mod(u+2.8,5.6)-2.8),bay=2.8-lamp;
        float wash=exp(-.54*bay*bay-.184*(y-2.65)*(y-2.65));
        vec3 gold=vec3(1.,.765,.44);
        vec3 diffuse=vec3(.43,.51,.68)+gold*(.25+.93*wash);
        diffuse*=.86+.14*dot(N,normalize(vec3(.25,.75,-.45)));
        diffuse+=vec3(.13,.23,.45)*lit*exp(-.045*(u-58.)*(u-58.));
        float recess=smoothstep(4.55,5.,r);
        vec3 c=base*diffuse;
        if(u<10.1&&r<2.2&&y<2.1){
          // Fill and rim on the curator silhouette.
          c=base*(vec3(.72,.725,.78)+gold*(.53+.25*dot(N,normalize(vec3(.53,.84,-.25)))));
          c+=vec3(.064,.063,.079)*pow(1.-clamp(dot(normalize(cameraPosition-P),N),0.,1.),3.);
        }
        if(y<.025&&N.y>.7){
          vec2 plank=vec2(u+.921*floor(v/.285),v)/vec2(2.43,.285);
          vec2 seam=abs(fract(plank+.5)-.5);
          float edge=max(nearLine(seam.x,.001),nearLine(seam.y,.006));
          float grain=sin(v*71.+sin(v*12.+u*2.));
          vec3 floorInk=base*(.82+.053*grain-.24*edge);
          float runner=1.-smoothstep(1.16,1.17,r);
          float fine=nearLine(abs(r-1.075),.008)+nearLine(abs(r-1.121),.016);
          float diamond=abs(lamp+abs(r-.986)-.071);
          vec3 carpet=mix(vec3(.027,.067,.082),vec3(.51,.305,.106),clamp(.66*fine+nearLine(diamond,.009),0.,1.));
          floorInk=mix(floorInk,carpet,runner);
          float pool=exp(-.47*lamp*lamp-.47*r*r);
          vec3 R=reflect(normalize(P-cameraPosition),vec3(0.,1.,0.));
          vec2 shine=vec2(u,v)-3.79*R.xz/max(.09,R.y);
          float dx=abs(mod(shine.x+2.8,5.6)-2.8);
          float spec=exp(-2.2*dx*dx-.95*shine.y*shine.y);
          c=floorInk*(vec3(.61,.7,.8)+gold*(2.*pool+1.44*wash*recess));
          c+=gold*(.052*pool+.086*spec)*(1.-.53*runner);
          vec2 person=vec2(P.x,-P.z)-walker,curator=vec2(u-9.,v+1.4);
          c*=1.-.68*exp(-6.*dot(person,person));
          c*=1.-.71*exp(-5.*dot(curator,curator));
          c*=1.-.49*smoothstep(4.34,5.,r);
        }else{
          c*=.57+.43*smoothstep(.0,.6,y);
          if(y>3.32&&base.r>.94&&base.g>.6)c=base*1.3;
          if(y>5.41)c+=gold*.066*exp(-.6*lamp*lamp-.25*r*r);
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
}

// The number and placement of all light fittings derive from the same
// 5.6 metre bay rhythm as the two hanging rails.
export function westRoom({box,orb,image,label,person=build=>build()}){
  box(0x976c51,-32.08,-.055,67.5,51.84,.11,10);
  box(dark,-32.08,5.88,67.5,51.84,.16,10);
  for(const sign of [-1,1]){
    const z=67.5+sign*5;
    box(linen,-32.08,2.9,z+sign*.08,51.84,5.8,.16);
    box(blue,-32.08,.26,z-sign*.05,51.84,.52,.10);
    box(brass,-32.08,.53,z-sign*.062,51.84,.034,.125);
    box(blue,-32.08,4.79,z-sign*.044,51.84,2.02,.09);
    box(brass,-32.08,3.81,z-sign*.063,51.84,.046,.13);
    box(walnut,-32.08,4.98,z-sign*.074,51.84,.19,.148);
    box(dark,-32.08,5.39,z-sign*.925,51.84,.064,.092);
    // The terminal hall and west wing share the first 2.5 m of this wall.
    box(blue,-6.08,2.9,67.5+sign*3.45,.16,5.8,3.1);
    box(walnut,-6.21,1.72,67.5+sign*1.997,.10,3.44,.16);
    box(brass,-6.27,1.72,67.5+sign*1.925,.04,3.44,.032);
  }
  box(blue,-6.08,4.65,67.5,.16,2.3,3.8);
  box(walnut,-6.21,3.49,67.5,.10,.13,4.14);
  label(['主廊   /   MAIN GALLERY','MAIN GALLERY'],-6.18,3.99,67.5,2.91,.67,-Math.PI/2,
    ['终厅 · 守夜的画家 · '+F.keeper,'Final hall · '+F.keeper+' · The Night Painter']);
  for(let i=0;i<=8;i++){
    const x=-(11.2+5.6*i);
    box(walnut,x,5.62,67.5,.18,.34,10);
    box(brass,x,5.445,67.5,.087,.026,9.94);
    for(const sign of [-1,1]){
      const z=67.5+sign*4.915;
      box(oakTone(i),x,2.74,z,.21,5.48,.147);
      box(brass,x,2.57,z-sign*.08,.044,5.14,.027);
      // Stepped gallery brackets over the cornice.
      for(let j=0;j<4;j++)
        box(j===1?brass:walnut,x,5.38-j*.147,z-sign*(.84-j*.23),.202,.16,1.63-j*.435);
    }
    box(dark,x,4.955,67.5,.041,1.09,.041);
    box(brass,x,4.416,67.5,.38,.117,.38);
    box(amber,x,3.97,67.5,.639,.81,.639);
    for(const d of [-1,1]){
      box(walnut,x,3.97+d*.411,67.5,.714,.066,.714);
      box(brass,x,3.97+d*.367,67.5,.657,.026,.657);
      box(light,x+d*.32,3.97,67.5,.007,.653,.486);
      box(light,x,3.97,67.5+d*.32,.486,.653,.007);
      for(const r of [-1,1])box(walnut,x+d*.311,3.97,67.5+r*.311,.035,.838,.035);
    }
    orb(brass,x,3.456,67.5,.17,.16,.17);
    box(0xb34631,x,3.313,67.5,.038,.18,.038);
  }
  // Frame XVII. Bronze corners and a dark central reveal, with no glass
  // in front of it, so that ray picks agree with the surface seen on screen.
  box(blue,-58.08,2.9,67.5,.16,5.8,10);
  for(let i=-6;i<=6;i++)box(dark,-57.972,2.85,67.5+i*.754,.044,5.7,.138);
  const h=3.06,w=h*16/9;
  for(const [color,depth,trim] of [[dark,.068,.72],[walnut,.098,.615],[brass,.127,.51],
    [dark,.151,.435],[brass,.168,.306],[walnut,.181,.21],[brass,.192,.066]]){
    box(color,-58+depth,2.28,67.5,.013,h+trim,w+trim);
  }
  for(const sign of [-1,1]){
    for(const side of [-1,1]){
      const y=2.28+sign*(h/2+.19),z=67.5+side*(w/2+.19);
      box(brass,-57.814,y,z,.026,.18,.18,0,0,Math.PI/4);
      orb(light,-57.797,y,z,.027,.074,.074);
    }
    box(brass,-57.911,2.25,67.5+sign*4.117,.059,3.97,.134);
    box(light,-57.867,2.25,67.5+sign*4.117,.043,3.81,.08);
  }
  box(dark,-57.8,2.28,67.5,.003,h,w);
  label(['对岸',F.prize],-57.92,1.24,70.9,.91,.32,Math.PI/2,'XVII   /   '+F.guest);
  person(()=>curator(box,orb));
  label(F.guest,-9,2.145,66.095,1.065,.295,Math.PI);
  const picture=image(null,-57.794,2.28,67.5,w,h,Math.PI/2);
  picture.visible=false;
  return picture;
}
function oakTone(i){return i%2?0x62412d:0x60402d;}

// The curator holds her sketchbook open with her left thumb. All of these
// parts share the room's two instance buffers, even the pencil and glasses.
function curator(box,orb){
  const angle=-.215,c=Math.cos(angle),s=Math.sin(angle);
  const part=(fn,color,x,y,z,w,h,d,rz=0,rx=0)=>
    fn(color,-9+x*c-z*s,y,66.1+x*s+z*c,w,h,d,angle,rz,rx);
  const oval=(...p)=>part(orb,...p),block=(...p)=>part(box,...p);
  const hair=0x2c2027,skin=0xf1b184,coat=0x9a3241,cuff=0x742735,
    trouser=0x263543,paper=0xffedbf;
  for(const d of [-1,1]){
    const x=d*.109,step=d*.04;
    block(trouser,x,.452,step,.156,.728,.175,d*.04);
    block(0x3a4d59,x,.169,step,.164,.042,.18,d*.04);
    oval(0x6b432b,x,.093,step+.042,.178,.168,.326);
    block(0x322635,x,.035,step+.044,.173,.066,.29);
    for(let i=0;i<3;i++)block(paper,x,.153-i*.014,step+.104+i*.021,.097,.012,.016);
  }
  oval(coat,0,1.013,0,.469,.859,.337);
  block(cuff,0,.832,0,.456,.331,.316);
  block(0xf6e6c5,0,1.218,.147,.176,.341,.078);
  for(const d of [-1,1]){
    oval(coat,d*.139,1.041,.125,.211,.672,.147,d*.117);
    block(brass,d*.135,.764,.21,.133,.02,.013,d*.08);
    oval(coat,d*.254,1.187,.038,.172,.406,.19,d*.178);
    oval(coat,d*.248,1.015,.161,.167,.172,.356,d*.13,d*.045);
    oval(cuff,d*.222,1.02,.298,.156,.174,.078);
    oval(skin,d*.208,1.015,.357,.11,.128,.108);
  }
  for(let i=0;i<3;i++)oval(brass,.019,.786+i*.082,.216,.028,.028,.017);
  oval(skin,0,1.428,.015,.161,.204,.159);
  oval(0xf2af60,0,1.386,.043,.444,.128,.346);
  block(0xe09239,.073,1.259,.194,.095,.25,.042,.141);
  for(const x of [-.033,.017])block(paper,.065+x,1.16,.219,.025,.041,.014,.141);
  oval(hair,0,1.612,-.051,.419,.467,.411);
  oval(hair,.013,1.514,-.154,.446,.504,.232);
  oval(skin,0,1.591,.031,.332,.394,.319);
  oval(hair,-.073,1.745,.123,.262,.134,.144,.406);
  oval(hair,.088,1.737,.123,.213,.137,.137,-.626);
  for(const d of [-1,1]){
    oval(hair,d*.173,1.59,.011,.084,.354,.199,-d*.137);
    oval(brass,d*.17,1.494,.078,.027,.058,.027);
    oval(paper,d*.17,1.466,.078,.031,.038,.031);
    oval(0x281829,d*.063,1.606,.18,.027,.046,.015);
    oval(0xfff8ea,d*.063-.006,1.614,.188,.01,.012,.005);
    oval(0x7a4631,d*.065,1.669,.17,.064,.012,.017,-d*.083);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      block(0x634336,d*.067+.052*Math.cos(a),1.603+.047*Math.sin(a),.193,.008,.029,.006,a);
    }
    oval(0xdf8f6d,d*.086,1.548,.157,.045,.023,.019);
    oval(0x9f4937,d*.013,1.507,.167,.034,.012,.009,d*.244);
  }
  block(0x714830,0,1.604,.193,.036,.008,.006);
  oval(skin,0,1.567,.186,.026,.04,.025);
  for(const d of [-1,1]){
    block(blue,d*.096,1.048,.359,.191,.228,.037,d*.054,.399);
    block(paper,d*.096,1.044,.348,.185,.22,.025,d*.054,.399);
    block(brass,d*.097,1.068,.393,.115,.014,.01,d*.056,.399);
  }
  block(brass,0,1.055,.376,.017,.231,.012,0,.399);
  block(0xedbb45,-.203,1.117,.36,.016,.261,.016,.27);
  block(hair,-.24,1.249,.36,.016,.038,.016,.27);
}

export function westArt(row,{box,image,label}){
  const [x,z]=westPoint(row.id),d=z<67.5?1:-1;
  const w=Math.min(3.33,2.135*row.w/row.h),h=w*row.h/row.w;
  const angle=d===1?Math.PI:0;
  for(const [color,thickness,extent] of [[dark,.024,.339],[walnut,.072,.285],
    [brass,.114,.203],[dark,.141,.151],[linen,.157,.108],[brass,.17,.032]]){
    box(color,x,1.86,z+d*(thickness-.18),w+extent,h+extent,.016);
  }
  box(dark,x,5.246,67.5-d*4.075,.292,.255,.236);
  box(light,x,5.105,67.5-d*4.075,.241,.043,.181);
  const plaque=label([row.zh,row.en],x-d*(w/2+.742),1.36,z-d*.113,.951,.303,angle,
    row.id+'   '+row.artist+'   '+row.year);
  const pic=image(null,x,1.86,z,w,h,angle);
  return {pic,plaque};
}

// The Far Shore is drawn once, only when Stella's story lights the frame.
// The adjacent windows and their separate reflections are the story motif.
export function lakeMap(T){
  const sheet=document.createElement('canvas');
  sheet.width=1280;sheet.height=720;
  const c=sheet.getContext('2d');
  let seed=108;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const swatch=colors=>colors[Math.floor(random()*colors.length)];
  const grad=(y,h,colors)=>{
    const g=c.createLinearGradient(0,y,0,h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  };
  function block(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function line(color,x,y,X,Y,w=2){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function shape(color,...points){
    c.fillStyle=color;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  }
  function disc(color,x,y,r){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  }
  function halo(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'#ffd97700');disc(g,x,y,r);
  }
  const blues=['#366fba','#68adc4','#26629f','#487ca8','#75b1ae','#94bdc6'];
  const glint=['#ffed99','#fdb44f','#f4c05a','#fffbc9'];
  c.lineCap='round';
  block(grad(0,429,['#101f4e','#214488','#226896','#83b5ac','#f8cc7d']),0,0,1280,440);
  c.globalAlpha=.33;
  for(let i=0;i<2600;i++){
    const x=random()*1280,y=random()*365,a=Math.sin(.013*x+.007*y)*.54+.16*Math.cos(x*.041);
    line(swatch(blues),x,y,x+4+17*random(),y+a*15,1+random()*4.6);
  }
  // Long wind trails curl above the footbridge.
  for(let k=0;k<4;k++)for(let i=0;i<380;i++){
    const a=random()*8.71,r=9+15*a+random()*22;
    const x=399+k*16+r*Math.cos(a)*2.12,y=158+k*7+r*Math.sin(a)*.66;
    line(swatch(blues),x,y,x+r*Math.sin(a)*.155,y-r*Math.cos(a)*.065,1+random()*5.5);
  }
  c.globalAlpha=.94;
  for(let i=0;i<148;i++)disc(swatch(blues),random()*1280,random()*289,.7+random()*1.6);
  for(const [x,y,r] of [[81,74,9],[194,202,10],[264,77,12],[444,164,9],[585,46,6],
      [619,238,7],[720,113,10],[851,51,7],[1042,116,28],[1191,58,8]]){
    halo(x,y,r*4.1,'#ffda6cee');
    for(let i=0;i<84;i++){
      const a=random()*Math.PI*2,span=r*(.83+random()*1.56),w=r*(.14+.3*random());
      const dx=Math.cos(a),dy=Math.sin(a);
      const X=x+span*dx,Y=y+span*dy;
      c.globalAlpha=.32+random()*.53;
      line(swatch(i%3?blues:glint),X,Y,X-w*dy,Y+w*dx,1.6+random()*2.7);
    }
    c.globalAlpha=1;disc('#ffcf51',x,y,r);disc('#fff5b2',x-1.1,y-1,r*.728);
    if(r>20)disc('#eeaf42',x+8,y-6,r*.706);
  }
  // A stepped white stone gallery and a shaded glass link to the lakeside.
  block('#143657',0,371,1280,61);
  for(let i=0;i<100;i++)disc(swatch(['#184061','#204770','#266177']),random()*1280,373-random()*12,8+random()*35);
  shape('#19304e',214,329,423,288,766,314,766,416,214,416);
  for(let i=0;i<20;i++){
    const x=232+26*i;
    for(let j=0;j<3;j++)block(swatch(['#376487','#204566','#4b8293']),x,331+j*23,20,18);
  }
  line('#bccfc2',214,329,423,288,6);line('#638698',423,288,766,314,6);
  for(let i=0;i<2;i++)line('#668797',228,354+i*25,768,354+i*25,3.6);
  block('#112d47',713,255,482,153);
  shape('#204064',713,255,822,204,822,399,713,411);
  shape('#112e4c',816,206,1177,245,1177,399,816,399);
  for(let row=0;row<4;row++){
    for(let i=0;i<7;i++){
      const x=833+i*48,y=228+row*43+i*(4.1-row);
      block(swatch(['#295382','#417091','#3f6780','#233e61']),x,y,36,31);
      block('#224567',x+2,y+3,32,2);
      line('#193553',x+18,y,x+18,y+28,2.1);
      line('#91a8ad',x+40,y-7,x+40,y+34,5);
    }
    line('#8eacae',820,221+row*43,1177,250+row*39,5.3);
    line('#60869b',709,264+row*37,818,221+row*43,4.2);
  }
  line('#c7d5c8',707,255,819,209,11);line('#b8cbc7',819,209,1184,243,12);
  block('#182e45',703,390,499,24);
  for(let i=0;i<9;i++)line('#9aada7',719+i*11,259-i*4.4,719+i*11,395,3.3);
  for(const x of [929,977]){
    const y=x===929?277:281;
    halo(x+18,y+15,68,'#ffcf4266');block('#ffac36',x,y,36,32);block('#fff4a1',x+2,y+2,32,26);
    line('#c87d2c',x+18,y,x+18,y+30,2.2);
  }
  function tree(x,y,h){
    const q=h/156;
    line('#132839',x,y,x-q*3,y-h,7*q);
    for(let i=0;i<85;i++){
      const u=random(),dx=(random()-.5)*q*95*Math.sin(Math.PI*u)*(.44+.81*u);
      const X=x+dx,Y=y-h+u*h*.91;
      disc(swatch(['#102844','#132b44','#173850','#124546']),X,Y,q*(4+random()*9));
      line(swatch(['#265057','#29576a','#122d40']),X,Y,X+q*5,Y-q*9,2.4*q);
    }
  }
  for(const [x,h] of [[32,245],[99,182],[175,117],[206,145],[272,132],[667,136],[722,110],
      [771,89],[1123,126],[1184,197],[1239,235],[1272,126]])tree(x,416,h);
  // Flip the painted bank, then break up the reflection with horizontal dabs.
  block('#102944',0,414,1280,6);
  const water=420;
  c.save();c.translate(0,water*2);c.scale(1,-1);c.drawImage(sheet,0,0);c.restore();
  block(grad(water,720,['#1559898a','#18588ad3','#133260ed']),0,water,1280,300);
  c.globalAlpha=.52;
  for(let i=0;i<1970;i++){
    const x=random()*1280,y=421+random()*299;
    line(swatch(blues),x,y,x+random()*21+4,y+random()*2-1,random()*3.3+.6);
  }
  c.globalAlpha=1;
  for(const x of [947,995]){
    halo(x,528,93,'#fdd45141');
    for(let i=0;i<143;i++){
      const v=random(),y=432+v*261,X=x+(random()-.5)*(10+v*21)+5*Math.sin(y*.19);
      const w=3+random()*16;c.globalAlpha=(.99-.59*v)*(.74+random()*.26);
      line(swatch(glint),X-w*.52,y,X+w*.52,y,1+random()*3);
    }
  }
  c.globalAlpha=1;
  // Slightly arched footbridge. The inner rail disappears into the bank.
  for(let i=0;i<7;i++){
    const x=i*104+44,y=466-Math.sin(x/765*Math.PI)*52;
    line('#0d2941',x,y,x,y+85,13);
    line('#4d6877',x+4,y,x+4,y+79,4);
  }
  function arch(d,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(-20,469+d);
    c.bezierCurveTo(173,379+d,527,395+d,757,450+d);c.stroke();
  }
  arch(57,'#144175',7);arch(8,'#0e223e',13);arch(0,'#61949f',6);
  for(let i=0;i<=37;i++){
    const t=i/37,k=1-t,x=-20*k**3+519*k*k*t+1581*k*t*t+757*t**3;
    const y=469*k**3+1137*k*k*t+1185*k*t*t+450*t**3;
    line('#213d51',x,y,x,y-33,3);
  }
  arch(-15,'#243c51',3);arch(-33,'#10243a',4);arch(-35,'#9fa99b',1.65);
  // Dark foreground water grasses keep the reflections the brightest cue.
  for(const sign of [-1,1])for(let i=0;i<240;i++){
    const a=random(),x=sign===1?1280-a*193:a*305;
    const y=697+random()*61-47*(1-a);
    line(swatch(['#10223d','#081e31','#143853']),x,y,x+(random()-.5)*43,y-random()*104*(1-a),1+random()*6);
  }
  return texture(T,sheet);
}
