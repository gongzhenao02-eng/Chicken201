// Welcome / contact sheets. Only fixed story data and a three-stop frame
// index go into the SVGs. The player's name, save data and clock stay outside.
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const ink='#0a1829', night='#10253a', teal='#64cabb', ice='#b7f5ec', sun='#ffcf73', cream='#ffefbb';
const ref=id=>'url(#'+id+')';
const grad=(id,...colors)=>`<linearGradient id="${id}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
const shade=(id,color)=>`<radialGradient id="${id}"><stop stop-color="${color}" stop-opacity=".78"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
const defs=`<defs>${grad('sky','0e1a38','245070','599493','eab073')+grad('water','2c6578','17364d','0a1c35')+
 grad('stone','508385','244954','13293a')+grad('light','ffefba','e0a058','874549')+
 grad('glass','246478','123449','205954')+grad('metal','fff2ac','c08a50','fce7a1','985641')+
 grad('velvet','d45b55','96354b','472640')+grad('card','fcecc9','e4b880')+
 shade('amber','#ffbc5f')+shade('shine','#73ffe4')+shade('shade','#060e23')}
<radialGradient id="v" r=".74"><stop offset=".42" stop-color="#051429" stop-opacity="0"/><stop offset="1" stop-color="#020923" stop-opacity=".7"/></radialGradient>
</defs>`;
const style=(fill,stroke,width,alpha)=>`fill="${fill}"${stroke?` stroke="${stroke}" stroke-width="${width}"`:''}${alpha===1?'':` opacity="${alpha}"`}`;
const box=(x,y,w,h,c,r=0,stroke='',b=1,a=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${style(c,stroke,b,a)}/>`;
const dot=(x,y,r,c,h=r,a=1,stroke='',b=1)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" ${style(c,stroke,b,a)}/>`;
const path=(d,c='none',stroke='',b=1,a=1)=>`<path d="${d}" ${style(c,stroke,b,a)}/>`;
const line=(d,c,b=1,a=1)=>path(d,'none',c,b,a);
const move=(x,y,s,body,deg=0,sy=s)=>`<g transform="translate(${x} ${y}) rotate(${deg}) scale(${s} ${sy})">${body}</g>`;
const fade=(a,body)=>`<g opacity="${a}">${body}</g>`;
const label=(x,y,txt,n=16,color=cream)=>`<text x="${x}" y="${y}" font-family="monospace" font-size="${n}" font-weight="bold" fill="${color}" text-anchor="middle">${txt}</text>`;
const rings=(x,y,r,c,n=2)=>repeat(n,i=>dot(x,y,r-i*9,'none',(r-i*9)*.22,.5+i*.13,c,1.45));
const glow=(x,y,r,blue=false)=>dot(x,y,r,ref(blue?'shine':'amber'));
const glint=(x,y,s=1,c=cream)=>move(x,y,s,path('M0-10L1-2 8 0 1 1 0 10-1 1-8 0-1-2Z',c));
const sky=box(0,0,760,180,ref('sky'))+repeat(43,i=>dot(12+i*139%746,8+i*i*17%90,i%8?.82:1.46,cream))+
 glow(553,56,63)+dot(553,56,21,cream)+path('M461 71h188l-67 4H453ZM29 52H165L83 56H23ZM112 83h253l-141 4H86Z',cream,'',1,.2);
const water=box(0,0,760,280,ref('water'))+repeat(65,i=>line(`M${i*229%758} ${153+i*107%124}h${i*57%37+3}`,i%5?'#9fe0d7':sun,i%4?1:2,.26));
const ground=box(0,148,760,132,ref('stone'))+repeat(13,i=>line(`M380 114L${(i-6)*149+380} 286`,ice,.85,.21))+
 line('M0 154H760M0 163H760M0 177H760M0 194H760M0 217H760M0 254H760',ice,1,.25);
const facades=repeat(10,i=>{
 const h=46+i*29%42;
 return move(76*i,150,1,box(0,-h,76,h,'#173948')+box(0,-h,77,3,'#549693')+
 repeat(10,j=>box(5+j%5*14,-h+10+Math.floor(j/5)*16,10,10,(i*9+j*3)%7<2?'#eebc76':'#407687')));
});
const pavilion=move(380,144,1,box(-152,-57,304,55,ref('light'))+box(-150,-43,300,42,ref('glass'))+
 repeat(22,i=>box(-148+i*14,-49,1.4,49,'#ecbb7d'))+repeat(4,i=>move((i-2)*100,-11,1,
 path('M0-80Q50-38 100-80V-62Q54-31 54 11H46Q46-31 0-62Z','#c07847',sun,1.4)+
 line('M0-80Q50-38 100-80',cream,3.5)+glow(50,-58,43)+glint(49,-58,.85)))+
 line('M-198 0H198M-143-20H143',sun,3)+box(-178,3,356,5,ink));
const tower=repeat(2,i=>move(380,153,i?1:-1,
 path('M2-144Q6-151 9-144Q15-39 28-1L19-2Q13-20 1-21Z',ref('metal'),'#ffeeb8',1.3)+
 repeat(6,j=>line(`M${2+j}-143Q${4+j*1.8}-54 ${2+j*5} ${-23+4*j}`,j%2?ink:cream,.65,.45)),0,1));
function tree(x,y,s,flip=1){
 return move(x,y,s*flip,path('M-4 1L-1-58 -18-98 0-79 9-115 7-78 27-96 6-58 4 0Z',ink)+
 repeat(14,i=>dot(i*69%80-38,-88-i*37%47,15+i%5,[night,'#184554','#236264','#327d72'][i%4]))+
 repeat(27,i=>path(`M${i*129%89-43} ${-90-i*73%48}l4-3 3 1-4 3Z`,i%2?teal:sun,'',1,.55)),0,s);
}
const lamp=(x,y,s)=>move(x,y,s,dot(0,0,19,ink,3,.65)+path('M-5 0L-2-116H2L5 0Z',ink)+
 path('M-2-110L-12-118H12L2-110Z',cream)+glow(0,-117,47)+box(-13,-121,26,4,night,1));
const avenue=sky+facades+ground+tower+
 path('M280 150H0V270ZM480 150H760V270Z','#174742')+
 repeat(2,i=>repeat(4,j=>tree(i?-(254-j*79)+760:254-j*79,158+j*16,.37+j*.37,i?-1:1)))+
 lamp(91,211,1.4)+lamp(664,211,1.4)+lamp(219,171,.68)+lamp(537,171,.68);
const umbrella=path('M-75 0Q-61-42 0-43Q58-44 75 0Q50-10 25 0Q0-11-25 0Q-50-10-75 0Z','#ed962e',sun,1.6)+
 path('M-25 0Q-28-24 0-43Q27-29 25 0Q0-11-25 0Z','#ffdc69')+line('M0-47V-43M0-5V52q0 14-11 9',cream,2.8);
const skin='#efb884';
const coats=['#338b86','#cb6255','#e3933d','#788abb'];
// A figure is anchored at the feet. Profiles look right unless mirrored.
function person(x,y,s,coat=0,dir=1,pose='still',lean=0){
 const c=coats[coat%coats.length];
 const arm={
  wave:'M10-80L26-67 33-96',hold:'M10-80L22-66 42-69',bow:'M9-80L16-54 9-39',
  reach:'M10-80L19-56 32-44',still:'M10-80L17-61 16-44',walk:'M9-80L19-59 27-45'
 }[pose];
 const [hx,hy]={wave:[34,-101],hold:[47,-69],bow:[8,-33],reach:[35,-40],still:[16,-39],walk:[30,-41]}[pose];
 const step=pose==='walk'?12:0;
 return move(x,y,s*dir,dot(0,0,30,ink,5,.59)+
 line(`M-8-41L${-10-step}-5M7-42L${9+step}-5`,ink,11)+
 line(`M${-13-step}-4h10M${8+step}-4h11`,cream,5)+
 move(0,-44,1,line('M-11-36L-21-14 -12-2',c,10)+
 path('M-19 6L-16-34Q0-54 14-34L17 6Z',c,'#102338',1.2)+
 path('M-19 6L-15-34 -3-40 -4 6Z',ink,'',1,.19)+
 line('M-17 1H14M0-38L3 2',cream,1,.6)+
 path('M-5-47H6V-34H-5Z',skin)+
 dot(1,-57,13,skin,14)+
 path(coat%2?'M-13-37Q-20-64-8-70Q9-79 16-60L7-64 2-58 -4-60 -3-40Z':'M-12-46Q-21-68-7-71Q13-77 16-62L5-65 1-58 -5-59 -5-48Z',ink)+
 dot(11,-57,1.4,night)+dot(-3,-53,3.6,skin)+
 line('M-10-41L1-31 11-41',cream,3)+
 (coat===1?path('M-8-42L-25-53Q-38-66-44-58Q-29-43-8-39Z','#ed7765'):'')+
 move(0,44,1,line(arm,c,10)+dot(hx,hy,4.8,skin,6)+(pose==='wave'?line('M21-108l-4-5M29-113l-1-6M43-110l4-5',cream,2):'')),lean),0,s);
}
function suitcase(x,y,s){
 return move(x,y,s,line('M-11-46V-77H11V-48',ice,3)+box(-13,-81,26,5,ink,2)+
 box(-26,-57,52,54,'#285f9a',6,'#84c1df',2)+repeat(6,i=>box(i*8-21,-51,2,43,'#16385c',1))+
 line('M-24-37l9-4m-7 6l4-1M6-12l10-3',cream,1.4)+dot(-19,-2,4,ink)+dot(19,-2,4,ink)+
 path('M4-39Q5-51 12-43Q14-39 18-34Q20-24 9-25Q-5-24 4-39Z','#aad35f',cream,1.7)+
 path('M8-46Q8-53 17-50L13-47 14-45Q11-44 8-46Z',teal,cream)+
 path('M16-53L25-43 25-50 21-55Z','#16385c')+line('M14-52L22-43M21-20l4 4',ice,2));
}


function south(f){
 return avenue+
 person(208,241,1.37,1,1,f?'wave':'still')+
 person(577,245,1.32,0,-1,f?'wave':'still')+
 person(343,224,1.22,3,1,['still','wave','reach'][f],f===2?12:0)+
 suitcase(412-f*13,266-f*6,.99)+path('M0 267H760V280H0Z',ink)+
 repeat(11,i=>box(13+i*70,271,42,3,'#f8c77a'));
}
function north(f){
 const x=[221,385,536][f],size=[1.6,1.22,.97][f],y=[258,229,202][f];
 return sky+facades+ground+box(0,145,760,43,'#833f4a')+
 line('M0 151H760M0 160H760M0 171H760M0 186H760','#f1aa83',1.5)+
 tree(134,150,.84)+tree(630,150,.65)+lamp(523,153,1.09)+
 person(x,y,size,1,1,'walk')+suitcase(x+33*size,y+8,size*.66)+
 box(0,0,760,29,ink)+repeat(2,i=>move(i*760,0,i?-1:1,
 box(0,0,94,280,night)+box(82,10,20,262,'#446474')+
 line('M98 20V270',sun,2)+lamp(0,251,1.66)+box(0,226,151,18,ink)+box(0,242,152,3,cream),0,1))+
 label(380,21,'N  /  08:12',15)+repeat(8,i=>box(132+i*70,257,33,4,sun))+
 (f===2?move(206,162,1.18,dot(0,0,75,ink,75,1,sun,2)+suitcase(0,59,1.62)+
 line('M68-32H159L287 0',sun,1.4)):'');
}
function plaza(f){
 return sky+facades+ground+tower+
 lamp(98,162,1.15)+lamp(664,162,1.15)+
 repeat(2,j=>move(j*760,0,j?-1:1,repeat(5,i=>move(i*61,143,1,
 path('M0 7Q32-9 64 10V24Q43 11 0 20Z',ref('stone'),ice)))+
 person(326-f*21,185,.59,0)+person(308-f*33,216,.8,1)+person(282-f*51,250,1.06,3),0,1))+
 line('M285 249H475L431 180H329Z',cream,2,f===2?.86:.24)+
 (f===2?repeat(2,j=>move(j*760,0,j?-1:1,dot(313,234,4,ice,8,.45)+dot(324,231,4,ice,7,.5),0,1)):'');
}
function hall(f){
 const angle=12+Math.min(1,f)*34;
 return sky+facades+ground+box(0,0,760,27,night)+
 repeat(2,j=>move(j*760,0,j?-1:1,box(0,23,274,181,ref('glass'))+
 repeat(5,i=>box(7+53*i,27,46,104,ref('light'),1,night,1,.72))+
 repeat(3,i=>person(48+i*80,168,1+(i%2)*.12,i,f!==2&&i!==1?-1:1))+
 box(0,138,273,64,'#244052')+repeat(6,i=>box(i*54,18,6,188,ink))+
 line('M0 49H272M0 132H274',ink,6)+path('M0 27H35L151 206H64ZM62 27H124L239 206H160Z',ice,'',1,.09),0,1))+
 box(276,19,211,8,'#2c4e62')+
 move(282,27,Math.cos(angle*Math.PI/180),box(0,0,199,176,ref('glass'),1,ice,3,.82)+
 line('M15 20L97 148M51 20L132 148',ice,16,.16)+line('M182 60V121',sun,8),0,1)+
 person(479,227,1.21,2,-1,'hold')+line('M0 209H760',cream,1.5,.4)+
 (f===2?glow(480,49,82)+glint(480,49,3):'')+
 repeat(4,i=>box(352+17*i,244,9,4,i<=f*1.5?sun:night,1));
}
function photoDesk(f){
 const paper=path('M-66 3L61-32 13 27-9 8-32 21-28 8Z',cream,sun)+
 path('M-32 21L-24 6 61-32-10 9Z','#ac8462')+line('M-23 6L-6 8',night,1.5);
 const frame=`<clipPath id="crop">${box(1,1,212,130,'white')}</clipPath>
 <g id="empty" clip-path="url(#crop)">${move(-58,1,.435,sky+facades+ground+tree(220,168,.7)+lamp(511,180,.8),0,.49)}</g>`;
 return box(0,0,760,280,ref('water'))+dot(380,139,430,ref('shine'),255,.4)+
 `<defs>${frame}</defs>`+
 repeat(3,i=>move(32+i*242,50,1,box(-8,-9,228,166,'#031320',3)+
 (i<=f?'<use href="#empty"/>'+move(116,96,.47,i<2?paper+(i===0?line('M-24-12L-13 5',ice,10):''):box(-45,-20,90,40,cream)+line('M0-20V20',night,2),-8):box(1,1,212,130,ref('stone')))+
 label(27,148,'I'.repeat(i+1),13)+repeat(12,j=>box(60+j*12,140,6,8,'#657c86',1))+
 (i<=f?line('M80 66h52M106 38V94M57 29h-7v10M158 29h7v10M57 103h-7v-10M158 103h7v-10',cream,1,.8):''),i-1))+
 move(137,213,1.35,paper,7)+repeat(22,i=>box(234+i*22,233,i%5?1:2,i%5?6:14,sun));
}
function library(f){
 return water+sky+box(0,133,760,67,ref('water'))+move(0,-16,1,facades)+
 box(221,52,131,81,night,0,'#9c5f55',5)+
 repeat(3,i=>box(230+i*40,59,34,68,i===1&&f<2?cream:'#703f48',0,'#c75c4a',2))+
 (f<2?glow(288,90,f?109:67)+glint(288,90,f?2.1:1.3):'')+
 repeat(9,i=>line(`M${266+i*17%23} ${136+i*5}h${13+i*25%23}`,f<2?cream:'#c5645d',2))+
 repeat(4,i=>box(30+232*i,0,14,189,ink))+box(0,0,760,19,night)+box(0,164,760,14,ink)+
 box(0,182,760,98,ref('stone'))+path('M44 205H533L607 235H0Z','#945f49',sun)+
 box(0,236,606,17,ink)+line('M447 208L516 121 463 72',ink,9)+
 (f<2?path('M423 82L209 226H549L474 93Z',cream,'',1,.24)+glow(400,145,149):'')+
 box(410,201,67,9,ink,4)+path('M464 61L479 105 391 80Q408 34 464 61Z',ref('glass'),teal,2)+
 line('M393 82L473 106',f===2?night:cream,6)+
 move(269,217,.8,path('M-109-23L-9-29 1-22 95-34 133 1 12 10 0 5-120 17Z',ref('card'))+line('M0 5L-9-28',ink))+
 move(407+(f===2?164:0),264,1.25,line('M-43 53V-45M43 53V-45',ink,9)+box(-58,-65,116,52,ref('velvet'),13,sun,1.6)+line('M-43-55H43',sun,2)+box(-14,-44,28,16,'#fff',2))+
 repeat(2,i=>box(203+i*34,145,23,3,i<=f?cream:ink,2));
}
const curtains=repeat(2,i=>move(i*760,0,i?-1:1,repeat(5,j=>move(j*35,0,1-j*.14,
 path('M-70 280V-1H79Q71 81 17 158L62 280Z',ref('velvet'),'#512844',2.5)+
 line('M55 0Q43 108 8 153L23 280','#ef6762',4,.4),0,1)),0,1));
function stage(f){
 return box(0,0,760,280,ref('sky'))+move(0,-3,1,ground)+
 repeat(3,i=>path(`M${205+i*170} 0h24l116 220H${137+i*141}Z`,sun,'',1,.13))+
 repeat(9,i=>{const h=57+35*i%92;return move(172+i*49,158,.92,box(0,-h,48,h,'#af7e55',0,'#ffc074',1)+path(`M37 0V-${h}l10 3v${h-6}Z`,'#69413b')+
 repeat(4,j=>box(6+j%2*16,7-h+Math.floor(j/2)*18,11,11,j%2?night:cream)))})+
 curtains+person(236,201,1.13,3,1,'bow',f*25)+person(512,201,1.13,0,-1,'bow',f*25)+
 repeat(3,i=>line(`M${210+144*i} 207h52`,cream,4))+
 line('M0 216H760',sun,4)+box(0,219,760,61,ink)+
 repeat(2,i=>move(760*i,0,i?-1:1,repeat(6,j=>box(-21+j*53,232,48,59,'#653449',13,'#ad5e55')+
 box(14+j*54,261,51,49,'#46273b',12)),0,1))+
 path('M355 224H405L430 280H330Z',ref('velvet'));
}
function theatre(f){
 return box(0,0,760,280,ink)+box(151,0,458,106,ref('sky'))+
 glow(380,77,190)+box(110,95,540,13,'#485263')+line('M110 102H650',cream,1.6)+curtains+
 repeat(5,i=>{const open=i===2;return move(380,109+i*37,.66+i*.13,
 repeat(12,j=>move((j-5.5)*65,0,1,
 box(-30,0,60,49,open&&f?ref('velvet'):'#401f34',11,open&&f===2?sun:'#9e5051',1.6)+
 line('M-20 12H20',open?sun:night,3)+
 (open&&f===2?label(0,31,'09',16):''))));})+
 line('M379 127L358 173M379 127V173M379 127L402 173',ink,5)+box(351,107,55,26,ink,3,sun,1)+
 (f===2?line('M15 193H745',sun,2,.75):'');
}
function court(f){
 const ball=move([182,314,380][f],[118,185,141][f],1,dot(0,0,24,'#f5853f',24,1,ink,2)+
 line('M0-24V24M-24 0h48M-18-14Q-6 0-18 14M18-14Q6 0 18 14',ink,2.7)+dot(-6,-10,7,cream,4,.45),-33+f*75);
 return box(0,0,760,280,ref('glass'))+repeat(13,i=>box(i*61-10,23,56,72,ref('sky'),0,ice,1,.79)+box(i*61-10,100,56,52,'#1f425a'))+
 repeat(6,i=>box(13+i*135,4,62,6,cream,3)+glow(42+i*135,8,73))+
 box(0,146,760,134,ref('light'))+path('M0 155H760V230H0Z','#247677')+line('M0 157H760M0 227H760M380 149V280',cream,2.3)+
 dot(380,200,69,'none',24,.86,cream,2)+line('M630 43V158M563 67H629',ink,10)+
 box(509,29,103,69,'#95d6cc',3,cream,3,.72)+box(545,62,33,25,'none',1,cream,2)+
 path('M535 91L550 126H572L586 91Z','none',cream,2.5)+line('M534 91H588','#ea4b30',5)+
 person(118,215,1.41,0,1,'hold')+dot(180+f*101,211,28,ink,6,.5)+
 box(306,202,16,32,'#96dfeb',5,ice)+box(309,197,10,9,night,2)+box(306,215,16,8,cream)+
 (f?line(f===1?'M181 118Q239 115 290 172':'M181 118Q246 102 314 185Q343 124 393 139',cream,2,.8):'')+
 ball+line('M325 244H435',cream,6);
}
function lake(f){
 const x=[335,135,335][f];
 return water+sky+move(0,-19,1,facades)+box(0,139,760,141,ref('water'))+
 fade(.33,move(0,249,1,pavilion,0,-.72))+
 repeat(77,i=>line(`M${i*301%740} ${150+i*37%130}h${i*17%41+6}`,i%7?ice:sun,i%6?1:2,.25))+
 tree(49,140,1.24)+tree(676,141,.83)+pavilion+
 [229,329,429,529].map(x=>dot(x,161,13,ref('amber'),61,.56)).join('')+
 line('M99 188h97l-8-4m-53 27h88l-8-4m392 43h98l-8-4',ice,1.6,.82)+
 move(317+f*100,193,1.15,path('M0 0Q11-16 32-12Q25 6 0 0Z',sun)+line('M-9 3L19-6',cream))+
 repeat(f+1,i=>rings(x+(f===2?-1:1)*i*49,223-i*2,35-i*4,ice))+
 glow(x,221,44,true)+dot(x,221,6,'#fff')+glint(x,221,1.96,'#fff');
}
function crossing(f){
 return water+sky+move(0,-48,1,facades)+move(0,-51,1,pavilion)+
 box(0,109,760,4,night)+line('M0 111H760',sun,2)+repeat(26,i=>box(8+i*30,111,5,84,ink))+
 box(0,191,760,89,'#844c3f')+repeat(10,i=>line(`M${70+i*67} 190L${6+i*81} 280`,ink,2))+
 repeat(3,i=>box(266+i*81,259,60,6,i===2?sun:'#dd9471',2))+
 person(337-f*39,228,1.18,0,1,'hold')+person(421+f*38,228,1.12,1,-1)+
 move(392-f*40,94,1.43,umbrella)+
 repeat(2,i=>move(i*760,0,i?-1:1,repeat(3,j=>dot(309+j*16,238+12*j,6,ink,9,.59)),0,1))+
 path('M339 191L405 278H412L343 191Z',ink,'',1,.76)+
 repeat(67,i=>line(`M${i*267%783} ${i*53%272}l-5 11`,ice,1.2,.37))+
 (f?rings(380,218,21,cream):'');
}


const table=box(0,0,760,280,ref('glass'))+repeat(6,i=>box(i*140-18,6,121,123,ref('light'),2,sun,1,.57))+
 repeat(8,i=>line(`M${i*112} 0V135`,night,7))+box(0,138,760,142,'#79433a')+
 repeat(4,i=>line(`M0 ${156+i*35}h760`,'#452435',2))+dot(376,156,434,ref('amber'),177,.58);
function noodles(x,y,s,egg=false,small=false){
 return move(x,y,s,dot(0,6,87,ink,11,.47)+
 path('M-116-28H105L141 12H-142Z','#25263d',sun,1.6)+
 path('M-75-63Q-66-19-37-3Q-12 7 37-3Q66-19 75-63Z',ref('stone'),cream,2.2)+
 path('M-72-53Q0-21 72-53L67-40Q0-10-67-40Z',cream)+
 dot(0,-61,75,egg?'#af8037':'#b5472d',23,1,cream,3)+
 repeat(7,i=>line(`M${-54+i*6} ${-60+i*2}q14-16 25 0t24 0t22 0`,'#ffcc74',2.5))+
 (egg?dot(-15,-62,30,cream,14)+dot(-12,-65,13,'#ef9733',9):repeat(small?13:3,i=>
 dot(-49+i*127%94,-63+(i*73%17-8),small?5:15,'#ed5b3d',small?3.8:10,1,'#ffa666',.85)))+
 line('M35-47L110-124M38-45L124-110',ink,4)+
 repeat(3,i=>line(`M${i*26-33}-88q18-12 3-24t-2-25`,cream,2.1,.66-i*.12)));
}
function canteen(f){
 return table+glow(407,146,191)+
 dot(372,182,54,'none',24,1,cream,2.6)+
 (f===0?noodles(194,208,1.3):'')+
 noodles([480,396,601][f],209,1.29,false,true)+
 move(113,214,1.15,box(0,0,85,52,cream)+label(43,24,'071',17,ink)+line('M9 33H76M9 39H57',ink,2),-9);
}
function supper(f){
 const cat=path('M-51 6Q-24-7-48-29Q-80-42-69-58Q-53-80-33-54', 'none','#e9803f',13)+
 path('M-34 0Q-50-36-34-54L-35-84-12-68H15L38-86 35-48Q51-31 21-7L31 4H-43Z','#ee9346',sun,1.5)+
 path('M-26-22Q-20-38 0-32Q24-43 27-28Q19-10 4-8Z',cream)+
 line('M-15-65L-11-55M-4-66L-1-56M12-66L9-56','#9f4735',5)+
 dot(-16,-43,4.5,ink)+dot(15,-43,4.5,ink)+dot(1,-31,4,ink,2.5)+
 line('M-10-26L-47-35M-10-22L-48-20M11-26L46-35M10-23L47-20',cream,1);
 return table+lamp(163,130,1)+glow(587,55,150)+
 move(555+f*14,128,1,cat,f*4-8)+box(0,129,760,21,night)+
 repeat(2,i=>box(108+489*i,126,35,29,ref('light'),5,cream))+
 noodles(326,235,1.43,true)+move(589,211,1.04,box(-60,-31,120,62,night,6,sun,2)+label(0,8,['23:20','23:30','23:40'][f],29,sun))+
 (f===2?line('M508 222h-30l8-6m-8 6l8 6',cream,2):'');
}
function ginkgo(x,y,s,r=0){
 return move(x,y,s,path('M0 0Q-36-15-39-43L-26-49-20-45-11-52-2-30 8-52 21-47 25-50 42-39Q33-10 0 0Z',sun)+
 line('M0 0L-25-42M0 0L20-44M0 0L4-43M0 0Q-1 15 13 23','#be733f',1.5),r);
}
function post(f){
 return box(0,0,760,280,ref('glass'))+repeat(10,i=>repeat(6,j=>move(85*i-23,53*j-26,1,
 box(0,0,83,52,'#18494b',3,teal,1)+box(27,13,29,5,sun)+dot(41,36,4,ref('metal')))))+
 dot(380,162,450,ref('shade'),240)+glow(473,87,190)+
 repeat(3,i=>move(145+i*190,151+(i%2)*14,1,
 box(-112,-74,232,149,ink,4)+box(-116,-75,231,145,ref('card'),4,cream,2)+
 (i===0?line('M-116-75L0 16 115-75M-116 70L-30-6M115 70L29-6','#9e6843',1.5):
 line('M-82 14H80M-82 40H80','#965b3c',1,.62)+
 line('M-72 5q8-16 11-6t15-1q15 4 21 0t19 0q9 0 14-3','#593835',2.6))+
 (i<=f?move(57,-35,.88,dot(0,0,36,'none',36,1,'#9e3a37',3)+
 dot(0,0,30,'none',30,1,'#9e3a37',1)+ginkgo(0,2,.44)+label(0,15,'12.07',11,'#9e3a37')+
 repeat(3,j=>line(`M-104 ${-7+6*j}q13-6 26 0t26 0t20 0`,'#9e3a37',2)),11):''),-11+i*10))+
 ginkgo(644,214,.92,52)+ginkgo(168,71,.66,-46)+ginkgo(462,244,.5,11);
}
const fish=path('M-25 0L-43-12Q-39-4-43 12Z','#d77b37',sun,1)+
 path('M-19-4Q-26-14-7-15L10-8M-15 4Q-1 20 2 7','#e78d46',sun,1.5)+
 path('M-26 0Q-3-23 22 0Q6 18-26 0Z',ref('light'),cream)+dot(13,-2,2.6,ink)+line('M2-7Q-5 0 2 7','#994537',1.6);
function tank(f){
 const x=[302,302,474][f],y=[179,77,179][f];
 return box(0,0,760,280,ref('water'))+glow(x,y,154,true)+
 repeat(5,i=>path(`M${i*178+50} 0h${45+i*11}l-169 280h-166Z`,ice,'',1,.067))+
 repeat(6,i=>line(`M0 ${i*5+3}q173 19 344 0t416 0`,ice,1.4,.37))+
 repeat(49,i=>dot(10+i*193%735,19+i*31%221,2+i%5,'none',2+i%5,.28,ice,1.4))+
 repeat(17,i=>move(i*47,280,.8+i%4*.26,path('M-15 0Q-27-19-9-33L5-60Q7-34-1-20Q24-49 25-43L14 0Z','#124457',teal,.65)))+
 repeat(14,i=>{
 const rad=(i*.45+.9*f),dx=147*Math.cos(rad),dy=58*Math.sin(rad);
 return move(x+dx,y+dy,i%4*.12+.81,fish,Math.atan2(-dy,-dx)*180/Math.PI);
 })+
 line(['M474 179H302','M474 179H302V77','M474 179H302V77L474 179'][f],ice,1.6,.71)+
 dot(x,y,16,'none',16,.79,ice,1.6)+glint(x,y,1.24,'white')+
 path('M37 0L0 62V130L82 0ZM108 0L0 173V184L123 0ZM730 0L589 280H627L764 0Z',ice,'',1,.079);
}
function reel(f){
 const seats=repeat(2,i=>repeat(10,j=>box(141+j*49-i*18,185+50*i,45,62,ref('velvet'),10,'#df9166')));
 const spectator=path('M-61 72L-54 38Q-48 12-16 10H18Q47 12 51 39L60 72Z',ref('glass'),ice,1.5)+
 path('M-24-1Q-32-24-27-42Q-22-65 3-61Q28-58 29-39Q32-25 22-2L19-8L7 1-11-4-19 3Z',ink,sun,2)+
 line('M-22-33Q-18-51-1-53M10-49Q19-41 19-22',teal,2,.44)+
 repeat(3,i=>move(0,i*9-6,1,path('M-27-3Q0 4 27-3L30 7Q0 15-30 7Z','#da3545','#ffbc89',1.7),i*6-5))+
 path('M22 24Q49 18 62 46L38 37 53 82 33 88Q38 62 21 27Z','#ff394d',sun,1.6)+
 line('M33 76L51 71M33 82L52 77',cream,3)+move(25,21,1,box(-10,-10,20,20,'#ee3441',5,sun),27);
 const hall=(inside,x)=>box(0,0,760,280,ink)+box(99,21,562,158,teal,3,cream,2)+
 move(102,24,.732,inside,0,.54)+curtains+seats+move(x,209,1,spectator);
 return hall(hall(hall(box(0,0,760,280,ref('water'))+glow(380,100,197),380),380),[257,298,380][f])+
 line('M108 11H652',sun,2);
}
function clock(x,angle,seconds,lit){
 return move(x,139,1,dot(0,8,115,ink)+dot(0,0,113,ref('metal'))+dot(0,0,105,night)+
 dot(0,0,80,ref('glass'),80,1,teal,1)+
 repeat(60,i=>move(0,0,1,line('M0-101V'+(i%5?'-95':'-88'),i%5?ice:sun,i%5?1.1:2.9),i*6))+
 move(0,0,1,line('M0 9V-78',lit?cream:ice,3),angle)+
 move(0,0,1,line('M0 2V-49',lit?sun:teal,6),lit?0:270+angle/12)+
 dot(0,0,7,sun)+box(-43,34,86,30,ink,3,lit?sun:teal)+label(0,56,seconds,19,lit?cream:ice));
}
function clocks(f){
 return sky+move(0,92,1,facades)+move(762,123,-1,facades)+
 repeat(9,i=>dot(380,140,266+i*12,'none',30+i*15,.31,sun))+
 clock(229,f===2?180:0,f===2?'21:30':'21:00',false)+clock(531,f===1?12:0,f===1?'00:02':'00:00',true)+
 (f===1?line('M375 131V147M385 131V147',cream,3):dot(380,139,4,sun));
}
function exhibit(f){
 const artwork=sky+facades+ground+tower+
 line('M32 254V83H192V254M32 100H192',ink,12)+
 line('M210 203Q380 139 550 203M210 176Q380 112 550 176',sun,8)+
 repeat(11,i=>line(`M${210+i*34} ${145+((i-5)**2)*1.28}v30`,sun,3))+
 person(112,247,1.15,0)+person(337,167,.7,1)+person(614,243,1.1,2,-1)+
 box(495,195,134,13,ref('metal'))+line('M507 209V258M615 209V258',ink,9)+
 path('M519 192L558 183 588 193Z',cream);
 return box(0,0,760,280,ref('water'))+
 repeat(3,i=>move(111+i*269,0,1,path('M-10 0L-140 210H140L10 0Z',sun,'',1,.1)+box(-13,0,26,7,sun)+glow(0,0,90)))+
 repeat(2,i=>box(i*674-30,49,143,131,ref('glass'),0,sun,3))+
 box(138,16,484,213,ref('metal'),2,cream,1.8)+box(149,27,462,192,ink,2)+
 move(154,32,.594,artwork,0,.65)+
 box(346,236,68,27,ink,2,sun)+label(380,255,'36',17)+
 (f?[[228,117],[359,95],[511,117]].map(([x,y])=>
 line(`M${x} ${y}L${f===2?380:x+(380-x)*.68} ${f===2?10:y+(10-y)*.68}`,cream,1.7,.92)
 ).join(''):'')+(f===2?glow(380,10,31)+glint(380,10,1.5):'');
}
function arcade(f){
 return box(0,0,760,280,ref('water'))+
 repeat(2,i=>move(i*760,0,i?-1:1,
 path('M0 0H172L134 72V202L168 280H0Z','#422858','#ff83a6',3)+
 path('M0 73H108V191H0Z',ink,'#cd769e',2)+glow(87,61,62)+line('M0 235H120',teal,5),0,1))+
 box(164,-10,432,309,'#26364d',25,'#308790',7)+box(183,27,394,211,ink,17,teal,3)+
 box(308,4,144,33,night,5,teal,2)+label(380,28,'G – 00',21)+
 repeat(8,i=>line(`M207 ${70+i*19}H553`,teal,.7,.2))+
 label(270,67,'P1  01',18,cream)+label(477,67,'X  /  Y',18,teal)+line('M380 52V211',teal,1,.8)+
 repeat(12,i=>box(227+i%4*27,77+Math.floor(i/4)*14,24,11,[teal,sun,'#dd6874'][i%3],2))+
 move([268,315,253][f],199,1,box(-22,0,44,7,teal,2)+line('M-11 0H11',cream,2))+
 dot([268,315,253][f],[185,122,157][f],6,sun)+
 (f?dot(476,143,35,'none',35,1,ice,2.4):'')+
 (f===2?line('M476 108L536 173',ice,2.4)+repeat(8,i=>move(476,108,1,line('M0-7V-15',sun,2),i*45)):'')+
 move([476,476,536][f],[108,108,173][f],1,path('M0 0V25L6 17 12 26 16 24 10 14H20Z',cream))+
 box(176,252,408,27,ink,5)+repeat(16,i=>box(194+24*i,260,13,10,i<8||f?teal:'#45384f',2));
}
function timetable(f){
 const ticket=move(556,200,1,
 path('M-116-44H76V29L62 35 47 26 23 35 9 30-11 36-38 30-57 37-85 26-107 37-125 28V-32Q-125-44-116-44Z',ref('card'),cream,2)+
 label(-41,7,'1  /  2',27,night)+line('M-109-22H52M-109 20H52',night,1.7),-16);
 return sky+facades+ground+repeat(4,i=>line(`M${i*243+19} 0V235`,ink,15))+
 path('M0 0V47L760 29V0Z',night)+line('M0 49L760 31',sun,3)+
 box(116,28,524,202,night,7,sun,2)+
 repeat(4,i=>move(139,43+i*43,1,box(0,0,473,37,ink,4,i===3?sun:'#436c76',1.5)+
 label(34,25,'0'+(i+1),21,i===3?sun:teal)+
 repeat(9,j=>box(78+j*43,4,39,29,'#1e3945',3))+
 label(166,26,['00:00','00:06','00:12',['     ','--:--','  ?  '][f]][i],23)+
 label(363,25,['←','→','||',[' ','…','?'][f]][i],22,i===3?sun:teal)+line('M79 18H461',night,1.3,.74)))+
 (f===2?ticket:'')+line('M0 264H760',sun,4);
}
const plates={gate:south,ab:hall,ib:photoDesk,lib:library,east:stage,west:canteen,cc:theatre,gym:court,
 lake,bridge:crossing,tower:plaza,north,A:post,B:tank,C:reel,D:clocks,E:supper,F:exhibit,G:arcade,H:timetable};
export function photo121(id,frame=2){
 if(!Object.hasOwn(plates,id))return '';
 const art=plates[id](frame===0?0:frame===1?1:2);
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="280" viewBox="0 0 760 280" stroke-linecap="round" stroke-linejoin="round">${defs}${art}${box(0,0,760,280,ref('v'))}</svg>`);
}


// Controls never require fine pointer accuracy. A marked detail can also be
// reached via a labelled button or the keyboard, even on a narrow phone.
const focus={
 ab:[[419,103,'推开玻璃门','Open the door'],[465,42,'用表盘反光','Reflect light off the watch']],
 lib:[[286,83,'等第二次闪光','Wait for the second flash'],[512,210,'拉开椅子，关灯','Pull out the chair and switch off']],
 west:[[194,162,'端走小俊的面','Take Jun’s bowl'],[430,144,'把托盘推向右边','Slide the tray to the right']],
 cc:[[382,162,'查看三脚架后方','Look behind the tripod'],[382,198,'翻看椅背','Inspect the seat backs']],
 A:[[393,150,'查看第二封信','Check the second envelope'],[588,154,'核对最后一枚邮戳','Inspect the last postmark']],
 B:[[302,179,'跟着白点往左','Follow the dot left'],[306,77,'寻找上方的转角','Find the upper turn']],
 C:[[258,191,'跟着围巾找到银幕','Find the scarf on screen'],[385,130,'把两重影像对齐','Align both images']],
 F:[[359,95,'沿目光连线','Trace the sightlines'],[380,48,'延伸到画框外','Extend beyond the frame']],
 G:[[476,108,'检查二号输入','Inspect the second input'],[476,108,'接上最后一段','Trace the final segment']],
 H:[[262,190,'翻动第四行','Turn the fourth row'],[466,192,'抽出半张票','Lift the half ticket']]
};
const captions={
 gate:['南门 · 箱轮声里的三格画面','South Gate · A suitcase on the bricks'],
 ab:['学术楼 · 门后的视线','Academic Building · The gaze behind the door'],
 ib:['创新楼 · 三张没有日期的照片','Innovation Building · Three undated exposures'],
 lib:['图书馆 · 红窗与白椅背','Library · A red window and an empty chair'],
 east:['社区东楼 · 向内转身的演员','East Community Center · A bow toward the aisle'],
 west:['社区西楼 · 托盘下的圆圈','West Community Center · A circle under the tray'],
 cc:['会议中心 · 散场后的座位','Conference Center · After the show'],
 gym:['综合体育馆 · 篮球的落点','Sports Complex · The pass'],
 lake:['湖心亭 · 水彩纸上的白点','Lake Pavilion · A dot on watercolor paper'],
 bridge:['西溪木桥 · 黄伞与雨痕','Xixi Bridge · Rain beneath the yellow umbrella'],
 tower:['地标塔 · 方框与脚印','Landmark Tower · Footprints at the border'],
 north:['北门 · 蓝箱上的贴纸','North Gate · A label on the suitcase'],
 A:['银杏邮局 · 收件人一栏','Amberleaf Post · The addressee'],
 B:['深海水族馆 · 鱼群的转向','Tideglass Aquarium · The shoal turns'],
 C:['时光电影院 · 红围巾的影像','Afterimage Cinema · A red scarf on screen'],
 D:['颠倒钟楼 · 两只表的时间','Meridian Tower · Two clocks'],
 E:['午夜食堂 · 递给谁的面','Last Light Kitchen · One more bowl'],
 F:['世界艺术长廊 · 第三十六幅画','Nocturne Gallery · Picture 36'],
 G:['霓虹游戏厅 · 二号接线','Neon Switch Arcade · Input two'],
 H:['云端车站 · 最下面一排','Cloudline Station · The last row']
};
const css=`
.w121film{display:block;margin:14px 0 18px;background:#0b1b2c;border:1px solid #3b626b;border-radius:10px;overflow:hidden;color:#ffe6af;font:14px/1.55 system-ui,sans-serif}
.w121film .exposure{position:relative;display:block;overflow:hidden;aspect-ratio:760/280}
.w121film .exposure img{display:block;width:100%;height:auto;margin:0;max-height:none;aspect-ratio:760/280}
.w121film .controls{display:flex;align-items:center;gap:8px;margin:0;padding:8px 11px}
.w121film .caption{padding:9px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.w121film .caption span:last-child{color:#8fdfd3;font:600 12px/1.45 monospace;white-space:nowrap}
.w121film .controls input{display:block;min-width:20px;flex:1 1 80px;max-width:none;height:40px;padding:0;margin:0;border:none;background:transparent;cursor:pointer;accent-color:#ffd47f;touch-action:pan-y}
.w121film .controls button{display:block;width:auto;flex:none;min-height:42px;padding:6px 13px;border-radius:6px;border:1px solid #619299;color:#d8f9f5;background:#103341;margin:0;cursor:pointer;font:600 14px/1.4 system-ui}
.w121film .controls button:last-child{min-width:0;flex:1 1 auto;max-width:100%;background:#f7d184;color:#112d37;border-color:#ffeac1}
.w121film .controls button:disabled{opacity:.5;cursor:default}
.w121film .exposure button{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;margin:0;width:48px;height:48px;min-height:0;min-width:0;padding:0;border:0;background:none;cursor:pointer;border-radius:50%}
.w121film .exposure button[hidden]{display:none}
.w121film .exposure button:after{content:"";box-sizing:border-box;border-radius:50%;height:36px;width:36px;border:2px dashed #ffe89b;box-shadow:0 0 0 2px #061422bb,0 0 18px #f6ba3b99,inset 0 0 0 1px #061422aa}
.w121film .exposure button:hover:after{border-style:solid}
.w121film .controls button:focus-visible,.w121film .exposure button:focus-visible,.w121film .controls input:focus-visible{outline:3px solid #fff;outline-offset:1px}
`;
export function plate121(parent,{id,say,revealed,done}){
 if(!Object.hasOwn(plates,id))throw new RangeError('Unknown exposure');
 const lang=pair=>say(...pair),steps=focus[id];
 const make=(p,t,c='',txt='')=>{
  const el=document.createElement(t);
  if(c)el.className=c;
  if(txt)el.textContent=txt;
  if(t==='button')el.type='button';
  p.append(el);return el;
 };
 const root=make(parent,'div','w121film');
 make(root,'style','',css);
 const header=make(root,'div','caption');
 const title=lang(captions[id]);
 make(header,'span','',title);
 const status=make(header,'span');
 status.setAttribute('aria-live','polite');
 const pane=make(root,'div','exposure');
 const image=make(pane,'img');
 image.alt=title;image.draggable=false;
 const ring=steps?make(pane,'button'):null;
 const row=make(root,'div','controls');
 const prev=make(row,'button','',say('上格','Back'));
 const slider=steps?null:make(row,'input');
 const next=make(row,'button');
 let frame=0,exposed=!!revealed,disposed=false;
 const sheet=[];
 function paint(i){
  if(disposed)return;
  frame=i;
  image.src=sheet[i]??=photo121(id,i);
  status.textContent=(i===2?'✓ ':'')+'0'+(i+1)+' / 03';
  prev.disabled=i===0;
  const text=i===2?say('从头看','Replay'):steps?say(steps[i][2],steps[i][3]):say('下一格','Next');
  next.textContent=text;
  if(slider)slider.value=String(i);
  if(ring){
   if(i<2){
    ring.style.left=(100*steps[i][0]/760)+'%';
    ring.style.top=(100*steps[i][1]/280)+'%';
    ring.setAttribute('aria-label',text);
   }
   ring.hidden=i===2;
  }
  if(i===2&&!exposed){
   exposed=true;
   done();
  }
 }
 const advance=()=>paint((frame+1)%3);
 prev.onclick=()=>paint(Math.max(0,frame-1));
 next.onclick=advance;
 if(ring)ring.onclick=advance;
 if(slider){
  slider.type='range';slider.min='0';slider.max='2';slider.step='1';
  slider.setAttribute('aria-label',say('拖动查看三格记录','Scrub three exposures'));
  slider.oninput=()=>paint(Number(slider.value));
  image.style.cursor='pointer';
  image.onclick=advance;
 }
 paint(exposed?2:0);
 return ()=>{
  disposed=true;
  prev.onclick=next.onclick=image.onclick=null;
  if(ring)ring.onclick=null;
  if(slider)slider.oninput=null;
  root.remove();
 };
}
