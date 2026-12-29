// Standalone keepsakes for E, G and H.
// Static artwork is generated only when a card is opened. No fonts, filters,
// external assets or save data are used to construct the image.
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const grad=(id,colors,attrs='x2="0" y2="1"')=>
  '<linearGradient id="'+id+'" '+attrs+'>'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>';
const star='<path d="M0-6Q0 0 5 0Q0 0 0 6Q0 0-5 0Q0 0 0-6" fill="#fff4d1"/>';
const stars=repeat(49,i=>'<g opacity="'+(.3+i%6/10)+'" transform="translate('+(i*137%598+1)+' '+(i*i*23%181+3)+') scale('+(i%5===0?.9:.36)+')">'+star+'</g>');
const screw='<circle r="4" fill="#302127"/><circle r="3" fill="#ffd09b"/><path d="M-1.4 0h2.8M0-1.4v2.8" stroke="#63302a" stroke-width="1.2"/>';

function cassette(){
 const reel='<circle r="27" fill="#49252c" stroke="#fcbe77" stroke-width="2"/><circle r="22" fill="#fae6c4"/><circle r="15" fill="#35232d"/>'+
  repeat(6,n=>'<path d="M-2.5-16h5v6h-5z" transform="rotate('+n*60+')" fill="#fae6c4"/>');
 // At the right the loose end of the tape curls into the sleeping cat.
 return `<defs>
 ${grad('wood',['331e2c','7d3a2f','361b29'])}
 ${grad('shell',['ffe290','ff9e45','f4642c','b02e26'],'x2=".22" y2="1"')}
 ${grad('paper',['fff3cf','f5c992'])}
 </defs>
 <rect width="600" height="240" fill="url(#wood)"/>
 <g fill="none" stroke="#ffb466" opacity=".2">
 ${repeat(14,n=>'<path d="M-8 '+(n*21-18)+'q85-16 143-1t197 3t283-7"/>')}
 <circle cx="293" cy="120" r="174"/><circle cx="293" cy="120" r="164"/></g>
 <g fill="#ffb978" opacity=".7">${repeat(34,n=>'<rect x="'+(13+4*n)+'" y="'+(105-(n*37)%39)+'" width="2" height="'+(6+2*(n*37%39))+'" rx="1"/>')}</g>
 <g stroke-linejoin="round" stroke-linecap="round" fill="none">
 <path d="M192 171C56 177 62 228 142 219S374 202 465 201C578 199 591 131 546 113Q526 103 505 119L490 101L483 127Q443 157 479 175Q511 188 535 162C493 172 509 134 533 137C567 142 543 195 495 189" stroke="#231722" stroke-width="8"/>
 <path d="M192 169C56 175 62 226 142 217S374 200 465 199C578 197 591 129 546 111Q526 101 505 117L490 99L483 125Q443 155 479 173Q511 186 535 160C493 170 509 132 533 135C567 140 543 193 495 187" stroke="#f9af64" stroke-width="1.7"/>
 <path d="M481 146q4 5 8 0m8 0q4 5 8 0m-12 6h2m28-32 5 6m9-7 4 5" stroke="#ffc27b" stroke-width="2.6"/></g>
 <g transform="translate(279 121) rotate(-6)">
 <rect x="-154" y="-90" width="308" height="188" rx="13" fill="#251825"/>
 <rect x="-154" y="-95" width="308" height="187" rx="13" fill="url(#shell)" stroke="#ffe197" stroke-width="2"/>
 <rect x="-146" y="-88" width="292" height="171" rx="9" fill="none" stroke="#a73225" stroke-opacity=".6"/>
 <rect x="-132" y="-78" width="264" height="126" rx="8" fill="url(#paper)"/>
 <path d="M-132-41h264v71h-264z" fill="#ea622b"/>
 <path d="M-132-31h264v51h-264z" fill="#812d2f"/>
 <path d="M-132-24h264v37h-264z" fill="#3a232e"/>
 <rect x="-99" y="-38" width="198" height="65" rx="31" fill="#1c1724" stroke="#ffab5d" stroke-width="2"/>
 <path d="M-31-21h62v31h-62z" fill="#864a45"/>
 <path d="M-31-21h23q4 14 0 31h-23zm62 0h-7q-4 13 0 31h7z" fill="#2a1923"/>
 ${repeat(11,n=>'<path d="M'+(n*5-25)+'-9v'+(n%5?5:10)+'" stroke="#ffcda0"/>')}
 <g transform="translate(-66 -6)">${reel}</g><g transform="translate(66 -6) rotate(18)">${reel}</g>
 <g fill="none" stroke="#44222a" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6" transform="translate(-36 -69) skewX(-13)">
 <path d="M0 5Q1-2 7 0T4 10L0 15h11M16 2Q26-2 25 4Q25 7 19 7Q25 6 25 11Q25 16 16 15M32 4v1m0 6v1M50 0h-10v7q10-4 10 3t-11 4M65 5a5 5 0 1 0-10 0a5 5 0 0 0 10 0q0 9-7 11"/>
 <path d="M-82 11h67m97 0h74" stroke-width="1"/></g>
 <path d="M-83 92l11-36H72L83 92z" fill="#ff7c38" stroke="#ffc470"/>
 <g fill="#3b1b24"><circle cx="-56" cy="76" r="6"/><circle cx="56" cy="76" r="6"/><path d="M-36 69h10v10h-10zm62 0h10v10h-10z"/></g>
 ${[[-143,-83],[143,-83],[-143,80],[143,80],[0,70]].map(([x,y])=>'<g transform="translate('+x+' '+y+')">'+screw+'</g>').join('')}
 </g>
 <g transform="translate(105 43)">${star}</g><g transform="translate(468 55) scale(1.4)">${star}</g>`;
}

function marquee(){
 const hand='M238 92Q246 60 280 67C315 75 299 103 278 118L227 159L300 154M360 62L312 127L383 121M365 92L354 169';
 const chair='M69 125l48-2 10 24H79zm10 22-8 44m56-44 19 44M104 148l-15-58m26 58 17-53M90 90l41 5 6 19-42-4z';
 const glow=(d,c)=>[18,9,4,1.5].map((w,i)=>'<path d="'+d+'" stroke="'+(i===3?'#fff8fb':c)+'" stroke-width="'+w+'" opacity="'+[.13,.3,1,1][i]+'"/>').join('');
 return `<defs>
 ${grad('sky',['161431','3c2360','16142e'])}
 ${grad('acrylic',['182457','301954','0d1531'],'x2="1" y2=".5"')}
 ${grad('rim',['8cfcff','bda1ff','ff5db7'],'x2="1" y2="0"')}
 </defs>
 <rect width="600" height="240" fill="url(#sky)"/>${stars}
 <g stroke="#835dcd" stroke-width="1" opacity=".45">
 ${repeat(21,i=>'<path d="M300 97L'+(i*75-450)+' 247"/>')}
 ${repeat(7,i=>'<path d="M0 '+(132+3*i*i)+'h600"/>')}</g>
 <g fill="none" stroke-linecap="round" stroke-linejoin="round">
 <path d="M53 76l74-48h351l69 50v94l-53 43H110l-57-43z" fill="#140e30" stroke="#090e20" stroke-width="9"/>
 <path d="M53 67l74-48h351l69 50v94l-53 43H110l-57-43z" fill="url(#acrylic)" stroke="url(#rim)" stroke-width="3"/>
 <path d="M62 72l68-45h344l64 47v85l-46 38H114l-52-38z" stroke="url(#rim)" opacity=".8"/>
 <path d="M126 45H475M126 179H475" stroke="#7d5fd7" stroke-dasharray="2 7" stroke-width="3"/>
 <g transform="translate(45 -8) rotate(-9 98 130)" stroke="#75e4f7" stroke-width="3" stroke-dasharray="6 6">
 <path d="${chair}"/><path d="M92 96l38 3m-35 4 35 4M78 132h39m-38 6h42"/></g>
 <g stroke-width="3" stroke-dasharray="7 8" stroke="#a985ff" opacity=".8">
 ${repeat(8,i=>'<path d="M413 '+(78+i*9)+'h'+(i%2?78:61)+'"/>')}
 </g>
 <g transform="translate(3 0)">${glow(hand,'#48e8ff')}</g>
 <g transform="translate(-3 3)">${glow(hand,'#ff45b2')}</g>
 <path d="M202 63l-5-14M189 74l-12-3M393 149l13 9m-5-26 14-1" stroke="#e8dcff" stroke-width="3"/>
 <g transform="translate(453 157) rotate(-17)">
 <rect x="-35" y="-10" width="70" height="28" rx="4" fill="#7771c7" stroke="#f5abed" stroke-width="1.5"/>
 <rect x="-35" y="-16" width="70" height="22" rx="4" fill="#202048" stroke="#88efff" stroke-width="1.5"/>
 <path d="M-24-5h48" stroke="#ed75c0" stroke-width="3"/></g>
 <path d="M144 21h92L123 201h-13l-38-31zM252 20h23L158 205h-21z" fill="#b5e9ff" opacity=".06"/>
 ${[0,1].map(i=>'<g transform="translate('+(i?599:0)+' 0) scale('+(i?-1:1)+' 1)" stroke="'+(i?'#ff75c3':'#6bedff')+'" stroke-width="4"><path d="M38 85l-22 26 22 26M59 85l-22 26 22 26M80 85l-22 26 22 26"/></g>').join('')}
 </g>`;
}

function sign(){
 return `<defs>
 ${grad('dusk',['913f35','e88843','ffc575'])}
 ${grad('night',['101930','203e59','347078'])}
 ${grad('lake',['356975','102a39'])}
 ${grad('metal',['f4da95','69a191','16514e','f2c78b'])}
 ${grad('face',['14544e','103736','0d3036'])}
 </defs>
 <rect width="300" height="188" fill="url(#dusk)"/><rect x="300" width="300" height="188" fill="url(#night)"/>${stars}
 <path d="M0 149l47-36 20 9 61-48 140 30 175-26 56 42 39-16 62 31v51H0z" fill="#255057"/>
 <path d="M0 172l43-21 31 4 35-15 406 7 37 11 48-26v66H0z" fill="#183743"/>
 <rect y="179" width="600" height="61" fill="url(#lake)"/>
 <g stroke-width="1.5" opacity=".67">
 ${repeat(45,i=>'<path stroke="'+(i%2?'#7ca9ad':'#ffc679')+'" d="M'+(i*139%600)+' '+(182+i*i%58)+'h'+(8+i*7%44)+'"/>')}
 </g>
 <g stroke="#091e2a" stroke-width="3">
 <path d="M289-1h22v250h-22z" fill="url(#metal)"/><path d="M279 26h42v14h-42zM279 196h42v14h-42z" fill="#d2a964"/></g>
 <rect x="88" y="39" width="424" height="164" rx="23" fill="#0b212b"/>
 <rect x="88" y="32" width="424" height="164" rx="23" fill="url(#face)" stroke="url(#metal)" stroke-width="5"/>
 <rect x="98" y="42" width="404" height="144" rx="15" fill="none" stroke="#ffe7ad" stroke-width="2"/>
 <path d="M300 46v136" stroke="#e7d398" stroke-dasharray="3 5"/>
 <path d="M126 52h58l-74 125q-5-3-5-13v-76zM193 52h13l-75 125h-14z" fill="#f7f7c8" opacity=".055"/>
 <g fill="#ffbc62" stroke="#ffbc62" stroke-width="3" stroke-linecap="round">
 <path d="M161 110a36 36 0 0 1 72 0z"/>
 ${repeat(7,i=>'<path d="M197 66v-8" transform="rotate('+(i*22-66)+' 197 110)"/>')}
 <path d="M146 116h102m-82 7h62m-45 7h28"/></g>
 <path d="M420 60a35 35 0 1 0 19 58a38 38 0 0 1-19-58z" fill="#ffedc5"/>
 <g transform="translate(442 81) scale(1.25)">${star}</g><g transform="translate(459 97) scale(.64)">${star}</g><g transform="translate(357 75)">${star}</g>
 <g stroke="#ffe9b3" stroke-linecap="round" stroke-linejoin="round" stroke-width="6" fill="none"><path d="M248 153H145l13-12m-13 12 13 12M352 153h103l-13-12m13 12-13 12"/></g>
 <path d="M478 195q8-11 18-8l8 5-14 5z" fill="#1c3837" stroke="#a77852"/>
 ${[[112,57],[488,57],[112,171],[488,171]].map(([x,y])=>'<g transform="translate('+x+' '+y+')">'+screw+'</g>').join('')}`;
}

const pictures={E:cassette,G:marquee,H:sign};
const cache=new Map();
export function token109(a){
 if(!Object.hasOwn(pictures,a))return '';
 if(!cache.has(a)){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 240" width="600" height="240">'+pictures[a]()+'</svg>';
  cache.set(a,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));
 }
 return cache.get(a);
}
