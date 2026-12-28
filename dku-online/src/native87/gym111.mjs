// Indoor equipment is expressed directly in metres. Furniture and its ground
// footprint come from the same placement pass. Thin floors and mats are walkable.
const ink=0x182635,black=0x101925,slate=0x354a58,steel=0x899da7,silver=0xc5d3d6,
  white=0xf5f1df,teal=0x168782,blue=0x145085,navy=0x12355f,red=0xd74b3d,
  amber=0xf3b44c,dusk=0x875348,oak=0xc58e55,maple=0xdcb983,light=0xfff6d2;
const side=[-1,1];
const yellow=0xffc409,rubber=0x17181e,carbon=0x303138,alloy=0x505159;

// Athletics publishes a combined 30, without a breakdown. Preserve the
// legacy grids until a full inventory is available. Treadmills are separate.
// https://athletics.dukekunshan.edu.cn/sport-complex/facilities/
export const studioRows=[
  {kind:'rower',x:135,rows:[17.3],columns:10,pitch:2,width:.76,depth:2.56},
  {kind:'spin',x:161,rows:[11.65,15.65,19.65],columns:10,pitch:2,width:.75,depth:1.57}
];

// Squash and studios on 2F. Fitness on 3F. Table tennis on 4F. The two metres
// either side of the central cross aisle remain continuous on both floors.
function place(level,kit){
  const bounds=[];
  function fixture(fn,x,z,width,depth,...args){
    bounds.push([x-width/2,x+width/2,z-depth/2,z+depth/2]);
    if(kit)fn(kit,x,z,...args);
  }
  function wall(x,z,w,d,h,color){
    fixture(({box})=>box(x,h/2,z,w,h,d,color),x,z,w,d);
  }
  if(level===4){
    for(const z of [16,33]){
      for(let i=0;i<5;i++)fixture(table,31+i*8,z,1.86,2.74,i+(z===16?0:5));
      for(let i=0;i<=5;i++)fixture(screen,27+i*8,z,.42,5.8);
    }
  }
  if(level===2){
    for(let i=0;i<2;i++)squash(kit,wall,77.25+i*6.5,9.5,i===0);
    for(const [x,z,w,d] of [[117,15.6,44,14],[106,35.4,16,12],[132,35.4,26,12]])
      if(kit)studio(kit,x,z,w,d,x===106);
    // Mirror walls with a double barre along the north wall of the dance studio.
    fixture(mirror,117,8.9,44,.72,44,true);
    fixture(mirror,132,29.65,26,.21,26,false);
    fixture(dojo,106,29.65,16,.23);
    for(const s of side){
      fixture(storage,117+s*21.6,15.5,.65,5.2,s);
      fixture(storage,132+s*12.6,35.55,.65,5.2,s);
    }
    if(kit)for(let i=0;i<10;i++)for(let j=0;j<3;j++)
      mat(kit,121.65+i*2.3,32.1+j*3.4,i+j,true);
  }
  if(level===3){
    if(kit){
      tiles(kit,144,15.2,23,13);
      tiles(kit,170,15.3,23,14);
      tiles(kit,144,34.8,23,14);
      tiles(kit,170,34.8,23,14);
    }
    for(let i=0;i<10;i++)fixture(treadmill,135+i*2,11.6,.92,2.04,i);
    for(const {kind,x,rows,columns,pitch,width,depth} of studioRows)
      for(const z of rows)for(let i=0;i<columns;i++)
        fixture(kind==='spin'?spin:rower,x+i*pitch,z,width,depth);
    fixture(mirror,144,28.2,22,.21,22,false);
    fixture(mirror,170,28.2,22,.21,22,false);
    for(let i=0;i<4;i++){
      const x=135+i*6;
      fixture(cage,x,31.1,2.34,2.14,i);
      fixture(weights,x,35.55,3.55,.74);
      fixture(bench,x,38.1,.67,1.64);
    }
    for(let i=0;i<2;i++)fixture(medicine,165+i*10,30,5,.79);
    if(kit)for(let j=0;j<2;j++)for(let i=0;i<8;i++)
      mat(kit,161.25+i*2.5,33.8+j*4.5,i+j,false);
  }
  return bounds;
}
export function buildGym(kit,level){place(level,kit);}
export function gymBounds(level){return place(level,null);}

function screen({box,beam},x,z){
  box(x,.425,z,.035,.72,5.8,navy);
  for(const y of [.08,.79])box(x,y,z,.055,.045,5.8,steel);
  for(const i of [-1,0,1]){
    const a=z+i*2.87;
    box(x,.42,a,.05,.8,.05,steel);
    box(x,.034,a,.42,.048,.064,ink);
  }
  for(let i=-1;i<=1;i++)
    beam(x,.27,z+i*.26-.14,x,.57,z+i*.26+.14,.047,i===0?amber:white);
}
function table({box,beam,net,ball},x,z,index){
  // 2.74 × 1.525 playing surface and a 15.25 cm net, two folding halves.
  box(x,.738,z,1.525,.044,2.74,index%2?0x125889:0x137372);
  box(x,.683,z,1.505,.072,2.72,ink);
  box(x,.762,z,.007,.003,2.74,white);
  for(const s of side){
    box(x+s*.751,.762,z,.022,.003,2.74,white);
    box(x,.762,z+s*1.36,1.52,.003,.02,white);
    box(x+s*.84,.8,z,.035,.236,.032,navy);
    box(x+s*.79,.676,z,.17,.018,.06,black);
    box(x+s*.764,.676,z+s*.67,.015,.016,.54,amber);
    const a=x+s*.576;
    for(const k of side){
      const b=z+k*1.08;
      box(a,.38,b,.048,.59,.048,navy);
      box(a,.055,b,.083,.1,.085,black);
      box(a,.167,z+k*.683,.045,.048,.81,steel);
      beam(a,.18,b,a,.631,z+k*.28,.031,silver);
    }
    box(x,.183,z+s*1.08,1.19,.055,.048,navy);
  }
  net(x,.836,z,1.68,.1525,0,.017,ink);
  box(x,.914,z,1.7,.014,.018,white);
  for(const s of side){
    const a=x+s*.403,b=z+s*(1.025-(index%3)*.06);
    box(a,.774,b+s*.1,.032,.021,.15,maple);
    box(a,.785,b+s*.127,.01,.003,.085,dusk);
    for(let i=-3;i<=3;i++){
      const w=.155*Math.sqrt(1-(i/3.7)**2);
      box(a,.78,b+i*.024,w,.024,.025,s===1?red:ink);
    }
  }
  ball(x+.12,.782,z+.81,.02,index%2?white:amber);
}
function squash(kit,wall,x,z,first){
  const length=9.75,back=z+length;
  // Common party wall, red out lines, lower tin and a rear entrance.
  wall(x,z-.05,6.5,.1,4.79,white);
  for(const s of side){
    if(first||s>0)wall(x+3.25*s,z+length/2,.1,length,4.79,white);
    wall(x+s*2.03,back,2.34,.083,2.27,0xb6d4d7);
  }
  if(!kit)return;
  const {box,beam,ball}=kit;
  box(x,.023,z+length/2,6.4,.046,length,maple);
  box(x,.275,z+.014,6.39,.45,.026,0xc2c6ba);
  for(const y of [.5,1.81,4.59])box(x,y,z+.027,6.4,.05,.013,red);
  box(x,.055,back-4.26,6.38,.012,.05,red);
  box(x,.055,back-2.13,.05,.012,4.26,red);
  for(const s of side){
    const a=x+s*3.183;
    beam(a,4.59,z,a,2.15,back,.044,red);
    box(x+s*1.6,.055,back-3.46,.05,.012,1.6,red);
    box(x+s*2.4,.055,back-2.66,1.6,.012,.05,red);
    box(x+s*2.03,2.15,back,2.34,.054,.098,red);
    box(x+s*.86,1.39,back,.056,2.78,.096,steel);
  }
  box(x,2.74,back,1.77,.09,.096,steel);
  ball(x-2.62,.074,z+1.36,.025,black);
}
function studio({box},x,z,w,d,tatami){
  if(tatami){
    box(x,.033,z,w,.066,d,0x205378);
    for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
      const a=x+i*2,b=z+j*2;
      const border=Math.abs(i)===3||Math.abs(j)===2;
      for(const s of side)box(a+s*.5,.074,b,.99,.026,1.99,border?0xd56245:(i+j)%2?0x70c7bb:0x87d1c4);
    }
    return;
  }
  box(x,.024,z,w,.048,d,0xc79162);
  const tones=[0xd9af79,0xd3a56c,0xdbad74,0xe4b981,0xd8ad76];
  for(let i=0;i<d*3;i++)box(x,.049,z-d/2+(i+.5)/3,w,.014,.326,tones[i%5]);
}
function mirror({box,beam},x,z,w,barre){
  // Cool silvered panes and narrow reflected ceiling strips. Avoid another
  // scene render on the fitness floor and on mobile.
  const a=z-(barre?.25:0),count=Math.round(w/2),stride=w/count;
  box(x,1.67,a,w,3.34,.11,slate);
  for(let i=0;i<count;i++){
    const u=x-w/2+(i+.5)*stride;
    box(u,1.61,a+.06,stride-.036,2.86,.043,i%2?0xa9cad0:0xa2c4cc);
    box(u,2.78,a+.085,stride-.047,.05,.013,0xe1ebe6,0,.15);
    box(u,.44,a+.085,stride-.047,.32,.012,0x82a9b3);
    if(i%4===0)beam(u-.72,1.95,a+.09,u-.14,2.99,a+.09,.025,0xd4e5e1);
    if(barre&&i%2===0){
      box(u,.88,a+.21,.056,.085,.3,steel);
      box(u,1.02,a+.37,.045,.33,.044,ink);
    }
  }
  box(x,3.29,a+.082,w,.055,.042,light,0,.6);
  box(x,.14,a+.061,w,.25,.048,oak);
  if(barre)for(const y of [.86,1.16])box(x,y,a+.38,w,.054,.052,oak);
}
function dojo({box},x,z){
  box(x,1.66,z,16,3.32,.16,dusk);
  for(let i=-19;i<=19;i++)box(x+.4*i,1.66,z+.088,.376,3.22,.045,oak);
  box(x,1.92,z+.115,2.9,2.27,.06,ink);
  box(x,1.92,z+.148,2.76,2.13,.03,white);
  for(let i=-2;i<=2;i++)box(x+i*.42,1.92,z+.169,.215,1.62-.34*Math.abs(i),.022,i===0?red:navy);
}
function storage({box},x,z,sign){
  box(x+.27*sign,.73,z,.1,1.42,5.2,oak);
  for(let i=-5;i<=5;i++)box(x,.72,z+i*.51,.61,1.44,.035,oak);
  for(const y of [.035,.75,1.42])box(x,y,z,.64,.07,5.2,maple);
  for(let i=-5;i<5;i++)if(i%3!==0)box(x,.24,z+(i+.5)*.51,.52,.35,.42,i%2?slate:teal);
}
function mat({box},x,z,k,yoga){
  const y=yoga?.069:.054;
  box(x,y,z,.73,.029,1.93,[0x24557c,0x127e85,0x973d51,0x43578a][k%4]);
  box(x,y+.016,z-.83,.66,.005,.025,white);
  box(x+.485,y+.045,z-.71,.16,.105,.226,yoga?oak:teal);
  box(x+.485,y+.15,z-.71,.16,.105,.226,yoga?maple:slate);
}
function tiles({box},x,z,w,d){
  box(x,.019,z,w,.038,d,slate);
  for(let i=0;i<w;i++)box(x+i-(w-1)/2,.04,z,.009,.005,d,ink);
  for(let i=0;i<d;i++)box(x,.04,z+i-(d-1)/2,w,.005,.009,ink);
  for(const s of side)box(x+s*(w/2-.08),.046,z,.06,.008,d,teal);
}

function consolePanel({box},x,y,z,width){
  box(x,y,z,width,.25,.09,ink);
  box(x,y+.015,z+.047,width*.78,.155,.008,0x11405a);
  box(x-.07*width,y+.052,z+.054,width*.43,.02,.008,0x7afae9,0,.5);
  for(const s of side)box(x+s*width*.22,y-.096,z+.052,.032,.018,.009,s===1?red:teal);
}
function treadmill(kit,x,z,i){
  const {box,beam}=kit;
  box(x,.129,z,.9,.146,2.03,black);
  box(x,.199,z+.085,.665,.021,1.82,0x283949);
  box(x,.242,z-.878,.905,.119,.275,slate);
  for(const s of side){
    const a=x+.406*s;
    box(a,.232,z,.084,.089,1.99,steel);
    beam(a,.265,z-.81,a,1.29,z-.572,.068,ink);
    beam(a,1.17,z-.621,a,1.08,z+.037,.065,slate);
    box(a,1.081,z+.031,.084,.096,.056,teal);
    box(x+s*.298,.216,z+.091,.013,.007,1.73,steel);
  }
  box(x,1.251,z-.552,.89,.137,.192,slate);
  box(x,1.349,z-.563,.14,.19,.055,black);
  box(x,1.284,z-.45,.095,.047,.037,red);
  consolePanel(kit,x,1.476,z-.56,.485);
  if(i%3===0)box(x+.255,1.409,z-.53,.086,.175,.086,amber);
}

// A rectangular section in the side elevation. Unlike a square beam,
// the pressed frame can be broad in profile and narrow between the pedals.
function strut({slab},x,y,z,Y,Z,width,depth,tone){
  slab(x,(y+Y)/2,(z+Z)/2,width,Math.hypot(Y-y,Z-z),depth,tone,Math.atan2(Z-z,Y-y));
}
function rower(kit,x,z){
  const {box,beam,drum}=kit;
  box(x,.309,z+.26,.112,.114,2,carbon);
  box(x,.368,z+.55,.086,.008,1.41,steel);
  for(const s of side){
    box(x,.077,z+s*1.08,.739,.078,.112,rubber);
    const a=x+.155*s;
    strut(kit,a,.144,z+.012,.447,z-.21,.165,.075,rubber);
    box(a,.314,z-.062,.176,.041,.089,alloy);
    box(x+s*.277,.067,z-1.14,.074,.058,.061,carbon);
  }
  strut(kit,x,.105,z+1.08,.308,z+.99,.109,.085,carbon);
  strut(kit,x,.096,z-1.08,.476,z-.56,.143,.153,carbon);
  strut(kit,x,.313,z-.12,.568,z-.777,.158,.177,carbon);
  box(x,.416,z+.605,.35,.094,.274,rubber);
  box(x,.469,z+.605,.335,.032,.247,alloy);
  // End caps and yellow ring are shaded on the closed cylinder.
  drum(x,.567,z-.775,.252,.34,rubber,true);
  strut(kit,x,.691,z-.662,.976,z-.305,.069,.06,alloy);
  beam(x,.597,z-.69,x,.874,z-.286,.027,rubber);
  box(x,.874,z-.286,.514,.048,.054,rubber);
  consolePanel(kit,x,1.059,z-.305,.246);
}
function spin(kit,x,z){
  const {box,beam,drum,detail}=kit;
  for(const s of side){
    box(x,.079,z+s*.546,.682,.082,.093,rubber);
    // Two fork blades straddle the flywheel, outside its guard.
    strut(kit,x+s*.086,.105,z-.546,.786,z-.367,.048,.087,yellow);
    const a=x+s*.129;
    beam(a,.369,z+.178,a,.369+s*.154,z+.157,.031,alloy);
    box(a+s*.068,.369+s*.154,z+.157,.145,.041,.095,rubber);
    detail(a+s*.077,.404+s*.154,z+.157,.089,.031,.022,steel);
    const grip=x+s*.242;
    beam(grip,1.074,z-.345,grip,1.121,z-.604,.046,rubber);
    beam(grip,1.121,z-.604,grip-s*.035,1.168,z-.659,.046,rubber);
  }
  drum(x,.387,z-.373,.268,.105,rubber);
  drum(x,.369,z+.178,.135,.175,carbon);
  box(x,.369,z+.178,.277,.056,.056,alloy);
  box(x,.376,z-.101,.119,.233,.571,carbon);
  strut(kit,x,.38,z+.178,.806,z-.364,.107,.164,yellow);
  strut(kit,x,.742,z-.386,.892,z-.341,.161,.144,yellow);
  strut(kit,x,.094,z+.546,.815,z+.285,.122,.142,carbon);
  strut(kit,x,.124,z+.517,.367,z+.178,.111,.114,carbon);
  strut(kit,x,.789,z+.292,.991,z+.349,.058,.073,alloy);
  box(x,.993,z+.32,.098,.055,.264,carbon);
  box(x,1.035,z+.359,.219,.063,.192,rubber);
  box(x,1.029,z+.223,.093,.049,.115,rubber);
  strut(kit,x,.877,z-.343,1.076,z-.302,.094,.103,carbon);
  box(x,1.073,z-.34,.523,.054,.092,rubber);
  beam(x,1.079,z-.34,x,1.121,z-.504,.042,carbon);
  box(x,1.167,z-.516,.128,.134,.038,rubber);
  detail(x,1.17,z-.495,.105,.101,.007,0x526675);
  for(const [y,d] of [[.796,-.205],[.782,.232]]){
    detail(x,y,z+d,.043,.112,.045,steel);
    detail(x,y+.063,z+d,.076,.046,.072,rubber);
  }
}
function cage({box,beam},x,z,k){
  const tone=k%2?red:blue;
  for(const i of side){
    const a=x+i*.711;
    box(a,.095,z,.105,.102,2.121,ink);
    for(const s of side){
      const b=z+s*.887;
      box(a,1.275,b,.08,2.32,.083,slate);
      beam(a,.12,b-s*.432,a,.494,b,.056,steel);
    }
    box(a,2.388,z,.066,.095,1.83,slate);
    box(a,.948,z+.02,.076,.084,1.72,amber);
    box(a,1.511,z+.791,.119,.07,.21,silver);
    for(let i=0;i<8;i++)box(a,1.11+i*.103,z+.93,.034,.037,.009,black);
    for(let j=0;j<2;j++){
      const u=x+i*(.906+.082*j);
      // Polygonal bumpers with a coloured steel centre bush.
      for(let n=0;n<7;n++){
        const y=(n-3)*.062;
        box(u,1.574+y,z+.734,.074,.063,2*Math.sqrt(.225**2-y*y),j?tone:black);
      }
    }
    box(x+i*1.04,1.574,z+.734,.048,.103,.11,steel);
  }
  box(x,2.388,z-.888,1.47,.086,.102,slate);
  box(x,2.344,z+.815,1.48,.042,.042,ink);
  box(x,1.574,z+.734,2.25,.046,.046,silver);
}
function weights({box,beam},x,z){
  for(const s of side){
    const a=x+s*1.64;
    box(a,.075,z,.081,.076,.73,ink);
    beam(a,.075,z+.238,a,1.03,z-.179,.062,steel);
  }
  for(let j=0;j<2;j++){
    const b=z+.18-.363*j,y=.46+.517*j;
    box(x,y,b,3.51,.075,.245,slate);
    for(let i=0;i<7;i++){
      const u=x+(i-3)*.479,r=.142+i*.01;
      box(u,y+.127,b,.364,.038,.043,silver);
      for(const s of side)box(u+s*.129,y+.127,b,.108,r,r,black);
      box(u,y-.01,b+.126,.1,.025,.013,j?teal:amber);
    }
  }
}
function bench({box,beam},x,z){
  for(const s of side){
    const b=z+s*.71;
    box(x,.089,b,.65,.093,.101,black);
    beam(x,.118,b,x,.428,z+s*.4,.083,steel);
  }
  box(x,.443,z,.11,.093,1.44,slate);
  box(x,.531,z-.274,.364,.117,1.034,navy);
  box(x,.531,z+.519,.364,.117,.502,black);
  box(x,.529,z-.726,.372,.124,.055,teal);
}
function medicine({ball,box},x,z){
  for(const s of side){
    const a=x+s*2.448;
    box(a,.623,z,.094,1.171,.083,steel);
    box(a,.091,z,.096,.092,.778,slate);
    for(const y of [.236,.987])box(x,y,z+s*.222,4.89,.056,.056,slate);
  }
  for(let i=-3;i<=3;i++){
    ball(x+i*.677,.448,z,.306,i%2?teal:blue);
    ball(x+i*.677,1.206,z,.306,i%2?navy:0x529e9e);
  }
}
