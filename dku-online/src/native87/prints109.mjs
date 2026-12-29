// Four keepsakes on a 600 × 240 plate. All paths are local. Nothing in the
// journal is interpolated into an image. Compose and encode only on first view.
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const group=(transform,body)=>'<g transform="'+transform+'">'+body+'</g>';
const ring=(n,body)=>repeat(n,i=>group('rotate('+360*i/n+')',body));
const gradient=(name,colors,radial=false)=>{
 const kind=radial?'radialGradient':'linearGradient';
 return '<'+kind+' id="'+name+'" '+(radial?'':'x1="0" y1="0" x2="0" y2="1"')+'>'+
 colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="#'+c+'"/>').join('')+'</'+kind+'>';
};
function field(center,edge,ink){
 return gradient('ground',[center,edge],true)+'<rect width="600" height="240" fill="url(#ground)"/>'+
  '<g fill="none" stroke="#'+ink+'" opacity=".19"><rect x="9" y="9" width="582" height="222" rx="7"/><path d="M18 26V18H26M574 18H582V26M18 214V222H26M574 222H582V214"/></g>';
}
function postage(){
 const leaf='<path d="M0 0Q-32-10-42-38L-31-43L-30-50L-16-55L-11-51L-6-56L0-30L6-56L16-50L21-53L32-45L41-35Q31-9 0 0Q4 16 22 29M0 0Q-11-34-31-43M0 0Q18-37 32-45M0 0Q7-23 16-50M0 0Q-1-23-16-55"/>';
 const branch='<path d="M0 0Q-13-12-13-23L-6-24L-5-28L2-28L4-20L10-30L14-28L20-29L25-22Q17-3 0 0"/>';
 const stamp=color=>'<path d="M152 31h296v178h-296Z" fill="'+color+'" stroke="'+color+'" stroke-width="8" stroke-dasharray="6 4" stroke-dashoffset="2"/>';
 const foliage=[[205,106],[197,86],[210,72],[221,84],[235,80],[238,57],[258,62],[270,73],[290,80],[288,93],[269,99],[247,95],[230,104],[255,111],[275,66],[225,67],[187,98]];
 const shadowLeaves=repeat(32,i=>'<ellipse cx="'+(183+((i*43+i*i*3)%215))+'" cy="'+(156+((i*17+i*i*11)%31))+'" rx="3.5" ry="1.4" transform="rotate('+(-30+i%5*13)+' '+(183+((i*43+i*i*3)%215))+' '+(156+((i*17+i*i*11)%31))+')"/>');
 return field('97503a','271722','fede88')+
  '<g stroke="#ecac4b" fill="#ecac4b" fill-opacity=".12" opacity=".55">'+
  group('translate(77 134) rotate(-38) scale(1.3)',leaf)+group('translate(124 198) rotate(22) scale(.7)',leaf)+group('translate(528 151) rotate(48) scale(1.1)',leaf)+group('translate(500 57) rotate(-16) scale(.6)',leaf)+'</g>'+
  gradient('air',['3b6575','c5cbaf','ffe9ae'])+gradient('leaf',['fff296','ed9c22','b04823'])+
  '<g transform="rotate(-4 300 120)"><g transform="translate(3 7)" opacity=".35">'+stamp('#180f18')+'</g>'+stamp('#fdecc4')+
  '<rect x="162" y="40" width="276" height="160" stroke="#ad7336" fill="none"/><rect x="167" y="45" width="266" height="150" fill="url(#air)"/>'+
  '<clipPath id="plate"><rect x="167" y="45" width="266" height="150"/></clipPath><g clip-path="url(#plate)">'+
  '<circle cx="323" cy="92" r="29" fill="#ffedb3"/><path d="M312 84h49l-15 3h-27zm-12 13h25l-40 3zM373 69h55l-36 3z" fill="#fff3d7"/>'+
  '<path d="M167 119L193 96L225 131L269 123L281 110L297 116L341 102L360 110L389 88L440 114V169H167Z" fill="#698686"/>'+
  '<path d="M167 131Q268 118 437 133V162H167Z" fill="#a4c0b5"/><path d="M322 130h45m-57 3h32m-37 3h47m-21 4h26m-6 4h-33" stroke="#fce0a1" stroke-width="2"/>'+
  '<path d="M166 127Q221 124 300 145T441 140V197H166Z" fill="#dfa039"/>'+
  '<path d="M224 143Q277 132 305 158Q348 153 365 162Q409 159 446 178V192Q367 176 332 173L295 163Z" fill="#714137"/>'+
  '<path d="M230 144Q236 107 214 85L236 102Q247 90 243 64L249 83L277 76L250 92L243 105L274 91L244 114L242 143L261 149L219 143Z" fill="#472e31"/>'+
  '<path d="M237 139L240 109L229 97M243 107L255 98" stroke="#efb046" fill="none"/>'+
  '<g fill="url(#leaf)">'+foliage.map(([x,y],i)=>group('translate('+x+' '+y+') rotate('+(i*37%98-50)+') scale('+(1+i%3*.25)+')',branch)).join('')+'</g>'+
  '<g fill="#ffe882" opacity=".8">'+shadowLeaves+group('translate(22 -57) scale(.84)',shadowLeaves)+'</g>'+
  '<g transform="translate(300 137) rotate(5)"><path d="M6 22v15m63-15v15M5 26h65M7 3v23m60-23v23" stroke="#222e40" stroke-width="4" fill="none"/><path d="M0 0H74V6H0ZM0 8H74V14H0ZM0 18H74L79 23H-5Z" fill="#194866" stroke="#81bbbf"/></g></g>'+
  '<g transform="translate(402 83) rotate(12)" fill="none" stroke="#762f23" opacity=".87"><circle r="34" stroke-width="2.4"/><circle r="29" stroke-dasharray="2 2"/><path d="M-26-10h52M-26 10h52M-2-23l2 3 4 1-3 2 1 4-4-2-3 2 1-4-3-2 4-1Z"/>'+
  '<text y="5" text-anchor="middle" font-size="15" font-weight="bold" font-family="monospace" stroke="none" fill="#762f23">15:00</text></g></g>'+
  '<g stroke="#eaba61" fill="none" opacity=".55">'+repeat(3,i=>'<path d="M444 '+(55+i*5)+'q23 8 45 0t41 0t35 0"/>')+'</g>';
}
function specimen(){
 const fin='<path d="M0 0Q-19-19-49-24L-42-16L-47-11Q-37 1-50 27Q-22 22 0 0Z" fill="url(#fish)" stroke="#fcc970"/><path d="M-4 0L-36-15M-4 0L-34 0M-4 0L-40 17" fill="none" stroke="#d67836"/>';
 const body='<path d="M-45-9Q-43-32-72-36Q-8-46 21-24L49-12M-26 21L-48 36Q-17 40 3 25" fill="#da7844" stroke="#efb863"/>'+
  group('translate(-80 0)',fin)+
  '<path d="M-86 0Q-64-2-46-17C-3-52 64-34 83-2L76 0L81 3Q22 56-45 18Q-72 1-86 0Z" fill="url(#fish)" stroke="#ffe596"/>'+
  '<path d="M44-24Q20-7 42 19" fill="none" stroke="#b45131" stroke-width="2"/>'+
  '<path d="M19 3Q-7 5-20 26Q1 24 19 3Z" stroke="#e48440" fill="#ffdd88"/>'+
  '<circle cx="60" cy="-8" r="6" fill="#173c47" stroke="#fff4bc" stroke-width="2"/><circle cx="62" cy="-10" r="1.8" fill="white"/>'+
  '<g fill="none" stroke="#fff0b5" opacity=".6">'+repeat(4,i=>group('translate('+(-19+i*8)+' -15)','<path d="M0 0q-8 4 0 8q-8 4 0 8"/>'))+'</g>';
 const dots='<g fill="#282e42"><circle cx="28" cy="-8" r="3.4"/><circle cx="18" cy="-10" r="3.2"/><circle cx="8" cy="-11" r="3.2"/></g>';
 const moon='<path fill="#243247" d="M23-22A12 12 0 1 0 27-3A11 11 0 0 1 23-22"/>';
 return field('236f78','051b33','64ecde')+
  gradient('fish',['f08235','ffb440','ffe490','feeeba'])+
  '<g stroke="#60d4ce" fill="none">'+repeat(6,i=>'<path opacity=".24" d="M0 '+(38+i*10)+'Q132 '+(64+i*7)+' 220 '+(30+i*6)+'T600 '+(62+i*4)+'"/>')+
  repeat(28,i=>'<circle opacity="'+(.2+(i%4)*.15)+'" cx="'+(32+i*161%543)+'" cy="'+(24+i*73%193)+'" r="'+(2+i*11%7)+'"/>')+'</g>'+
  '<g transform="rotate(-4 300 120)"><path d="M130 37H436L478 79V161L436 203H130Z" fill="#0a3548" opacity=".72"/>'+
  '<path d="M126 31H432L474 73V155L432 197H126Z" fill="#83f9df" fill-opacity=".14" stroke="#a3f7ec" stroke-width="2"/>'+
  '<path d="M132 37H429L468 76V152L429 191H132Z" stroke="#86e7d4" fill="none" opacity=".62"/>'+
  '<path d="M155 32H233L149 197H126V92ZM289 32H310L226 197H205Z" fill="#e0fff5" opacity=".08"/>'+
  '<circle cx="442" cy="114" r="13" stroke="#edc167" stroke-width="4" fill="#153442"/>'+
  '<path d="M442 114q57-70 100-35t-23 41q-11 0-77-6" fill="none" stroke="#ce8742" stroke-width="5"/>'+
  '<path d="M442 114q57-70 100-35t-23 41q-11 0-77-6" fill="none" stroke="#ffe197" stroke-width="2"/>'+
  group('translate(255 78) scale(-.96 .91)',body+dots)+group('translate(323 152) scale(.98 .94)',body+moon)+
  '<path d="M145 151v24h24M358 52h46" fill="none" stroke="#bbfff6" stroke-width="1.5"/>'+
  '<g fill="#c8fff2">'+repeat(5,i=>'<circle cx="'+(386+i*5)+'" cy="64" r="1"/>')+'</g></g>';
}
function cinema(){
 const seat=tilted=>'<path d="M-23 29L-23 43M23 29V43" stroke="#e98860" stroke-width="7"/>'+
 '<path d="M-30-19Q-30-33-20-33H20Q30-33 30-19V27H-30Z" stroke="#ffca81" fill="url(#velvet)" stroke-width="2"/>'+
 '<path d="M-17-20H17M-17-12H17" opacity=".5" stroke="#fcb66b"/>'+
 '<path d="M-37 31V4H-29V31ZM37 31V4H29V31Z" fill="#a33e4b" stroke="#ffc568"/>'+
 '<path d="M-37 4H-28M37 4H28" stroke="#ffde89" stroke-width="5" stroke-linecap="round"/>'+
 (tilted?'<rect x="-25" y="-15" width="50" height="40" rx="5" fill="url(#velvet)" stroke="#ffc766" stroke-width="2"/><path d="M-23-43q24-16 48 0M-16-39q16-9 32 0" stroke="#fecc7c" stroke-width="2" fill="none"/>':
 '<path d="M-28 20L-23 11H23L28 20V28H-28Z" fill="url(#velvet)" stroke="#f9b460" stroke-width="2"/>');
 const holes=repeat(30,i=>'<rect x="'+(58+i*16.3)+'" y="0" width="9" height="7" rx="1.4"/>');
 const wave=repeat(50,i=>{
   const x=i-25,h=1+Math.round((.65+.35*Math.sin(i*4))*(Math.exp(-((x+13)**2)/16)*32+Math.exp(-((x+3)**2)/14)*30+Math.exp(-((x-8)**2)/26)*42+Math.exp(-((x-18)**2)/3)*12));
   return '<path d="M'+(x*2.5)+' -'+h+'v'+h*2+'"/>';
 });
 return field('a73e49','280f27','ffaf79')+gradient('velvet',['f67758','be3448','722038'])+
 '<path d="M0 0L541 240H184L0 35ZM600 14L283 240H81L600 0Z" fill="#ffe2a7" opacity=".1"/>'+
 '<g transform="rotate(-5 300 120)"><rect x="47" y="40" width="506" height="170" fill="#240e24" opacity=".5"/>'+
 '<rect x="47" y="34" width="506" height="170" fill="url(#velvet)" stroke="#f98d61" stroke-width="1.4" rx="3"/>'+
 '<g fill="#ffccb4">'+group('translate(0 40)',holes)+group('translate(0 190)',holes)+'</g>'+
 repeat(3,i=>'<rect x="'+(57+i*165)+'" y="53" width="156" height="131" rx="4" stroke="#ffae69" stroke-width="2" fill="#2a182b"/>')+
 repeat(2,i=>group('translate('+(135+i*165)+' 124)','<path d="M-72-67L-42 45H42L72-67Z" fill="#e59161" opacity=".11"/><ellipse cx="0" cy="42" rx="54" ry="5" fill="#f3684c" opacity=".4"/>'+seat(i)))+
 group('translate(465 121)','<circle r="51" fill="none" stroke="#f6bc79" opacity=".35" stroke-dasharray="2 4"/><g stroke="#ffcd66" stroke-width="1.65" stroke-linecap="round">'+wave+'</g><path d="M46-4q13-7 18-1" fill="none" stroke="#ffe998"/>')+'</g>';
}
function dusk(){
 const skyline='<path d="M-87 0H-79V-18H-74V-22H-64V-16H-58V-34H-47V-38H-42V-34H-37V-13H-29V-20H-17V-26H-11V-42L-6-49L-2-42V-25H9V-13H15V-34H32V-24H40V-13H44V-21L53-28L62-21V-11H70V-21H75V-10H86V0Z"/>';
 const lights=repeat(10,i=>'<path d="M'+(-55+i*12)+' -9h4"/>');
 const dial='<circle r="109" stroke="#f6cf7d" stroke-width="2" fill="url(#metal)"/><circle r="104" stroke="#f6cf7d" stroke-width="1" fill="#291f32"/>'+
 '<g stroke="#f6d691">'+ring(60,'<path d="M0 -97V-101"/>')+ring(12,'<path d="M0 -93V-101" stroke-width="2.6"/>')+'</g>'+
 '<circle r="91" fill="url(#night)" stroke="#e9b868" stroke-width="3"/>'+
 '<path d="M-89 0A89 89 0 0 1 89 0Z" fill="url(#dusk)"/>'+
 '<circle cx="31" cy="-42" r="20" fill="#fff4bc"/><path d="M26-47h48M13-36h28M-54-54h47" stroke="#ffe9c0" stroke-width="2"/>'+
 '<g fill="#6a3240">'+skyline+'</g><g stroke="#fba055" stroke-width="3">'+lights+'</g>'+
 '<g transform="rotate(180)"><path d="M35-64A17 17 0 1 0 50-42A16 16 0 0 1 35-64" fill="#fbd589"/>'+
 '<g fill="#fff2ad">'+repeat(30,i=>'<circle cx="'+(-52+i*31%97)+'" cy="'+(-23-i*7%46)+'" r="'+(i%4===2?1.3:.7)+'"/>')+'</g>'+
 '<g fill="#0c1935" transform="scale(1 .76)">'+skyline+'</g><g stroke="#fecd66" stroke-width="2">'+lights+'</g></g>'+
 '<path d="M-89 0H89" stroke="#f6d594" stroke-width="2"/>'+
 '<g transform="rotate(56)"><path d="M0 -85L-7-59L-2-63V63L-7 59L0 85L7 59L2 63V-63L7-59Z" stroke="#ffdd9c" stroke-width="1.45" fill="#ed3435"/></g>'+
 '<circle r="7" fill="#f3b660" stroke="#502c36" stroke-width="2"/><circle r="3" fill="#f9eeb3"/>';
 return field('493555','0c142b','ffd696')+gradient('metal',['fff2b1','c47140','ebaf51','7d4634'])+
 gradient('dusk',['b84541','ff944b','ffe089'])+gradient('night',['193266','375898','141535'])+
 '<g stroke="#df9a63" fill="none" opacity=".4">'+repeat(5,i=>'<ellipse cx="300" cy="120" rx="'+(180+i*21)+'" ry="'+(32+i*12)+'" transform="rotate(-9 300 120)"/>')+
 '<path d="M46 120H554M62 114v12M538 114v12"/></g><g fill="#ffdf96">'+
 repeat(28,i=>'<circle cx="'+(32+i*79%529)+'" cy="'+(26+i*107%182)+'" r="'+(i%4===0?1.7:.9)+'"/>')+
 group('translate(107 102)',ring(4,'<path d="M0-17L3 1H-3Z"/>'))+group('translate(498 163) scale(.8)',ring(4,'<path d="M0-17L3 1H-3Z"/>'))+'</g>'+
 group('translate(300 120)',dial);
}
const paints={A:postage,B:specimen,C:cinema,D:dusk};
const cache=new Map();
export function print109(a){
 if(!Object.hasOwn(paints,a))return '';
 if(!cache.has(a)){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="600" height="240" viewBox="0 0 600 240">'+paints[a]()+'</svg>';
  cache.set(a,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));
 }
 return cache.get(a);
}
