// A 25 m short-course basin. The reserved opening in the shared floor runs
// from (151.5, 16.6) to (176.5, 36.6). Long axis X, starts on the west.
const cx=164,cz=26.6,hx=12.5,hz=10,sides=[-1,1];
const blue=0x154395,navy=0x092349,aqua=0x088687,gold=0xffc23e,red=0xe34235,
  steel=0x96afbb,chrome=0xc8d8df,white=0xf8fcf6,tile=0xd1e1e2,grout=0x93b7be;
const ladders=[154,174],flags=[cx-hx+5,cx+hx-5];
const lane=i=>cz-hz+(i+.5)*2.5;
const edge=(s,offset)=>cz+s*(hz+offset);
const blocks=Array.from({length:8},(_,i)=>lane(i));
const rect=(x,z,w,d)=>[x-w/2,x+w/2,z-d/2,z+d/2];
export const poolBounds=[
  rect(cx,cz,25,20),
  ...blocks.map(z=>rect(151.04,z,.97,.86)),
  ...sides.flatMap(s=>[
    ...ladders.map(x=>rect(x,edge(s,.34),.75,.74)),
    ...flags.map(x=>rect(x,edge(s,.62),.34,.34))
  ]),
  rect(cx,edge(-1,1.10),1.88,1.84)
];

function shell({box}){
  // One contiguous surface for the shader, with darker lane markings
  // projected immediately below the ropes. No translucent water overdraw.
  box(cx,-.115,cz,25,.18,20,0x159eca);
  for(const z of blocks){
    box(cx,-.029,z,21,.016,.22,0x09587d);
    for(const s of sides){
      box(cx+10.5*s,-.029,z,.22,.016,1.04,0x09587d);
      // Yellow timing pads above the water and a high-contrast midline.
      const x=cx+s*12.459;
      box(x,.097,z,.079,.275,2.27,navy);
      box(x-s*.021,.11,z,.07,.219,2.2,gold);
      box(x-s*.059,.11,z,.011,.224,.111,navy);
      box(x-s*.059,.136,z,.012,.064,.55,navy);
    }
  }
  for(const s of sides){
    const x=cx+s*hx,z=edge(s,0);
    // Two bands of coping, a recessed drain and a wide grouted tile apron.
    box(cx,.006,z+s*1.5,31,.012,3,grout);
    box(x+s*1.5,.006,cz,3,.012,20,grout);
    for(let i=0;i<6;i++){
      const tone=i===0?white:i===1?0xbad2d8:i===5?0xc5d9df:tile;
      const d=i*.5+.25;
      box(cx,.015,z+s*d,31,.008,.488,tone);
      box(x+s*d,.015,cz,.488,.008,20,tone);
    }
    for(let i=-30;i<=30;i++)box(cx+i*.5,.019,z+s*1.5,.009,.003,3,grout);
    for(let i=-20;i<=20;i++)box(x+s*1.5,.019,cz+i*.5,3,.003,.009,grout);
    box(cx,.028,z+s*.063,25.25,.055,.125,white);
    box(x+s*.063,.028,cz,.125,.055,20,white);
    for(const d of [.258,.305,.352]){
      box(cx,.023,z+s*d,25+2*d,.01,.023,steel);
      box(x+s*d,.023,cz,.023,.01,20+2*d,steel);
    }
    box(cx,.023,z+s*2.51,30,.01,.055,aqua);
    box(x+s*2.51,.023,cz,.055,.01,25.08,aqua);
  }
}

function laneLines({box}){
  for(let i=1;i<8;i++){
    const z=cz-hz+i*2.5,tone=i===1||i===7?aqua:i===2||i===6?blue:gold;
    box(cx,.018,z,25,.048,.057,navy);
    for(let j=0;j<100;j++){
      const end=j<20||j>=80;
      const paint=j===49||j===50?navy:end?red:j%4===0?white:tone;
      box(cx-hx+.125+j*.25,.022,z,.21,.122,.134,paint);
    }
  }
}

// Each pair of rails curves into the pool. The entry anchors and the
// collision boxes share the same centres on the two long sides.
function ladder({box,beam},x,s){
  const z=d=>edge(s,d);
  for(const k of sides){
    const p=x+k*.27;
    box(p,.046,z(.576),.135,.064,.135,steel);
    box(p,.298,z(.576),.052,.50,.052,chrome);
    let prev=[p,.548,z(.576)];
    for(let i=1;i<=8;i++){
      const theta=Math.PI*i/8;
      const next=[p,.548+.36*Math.sin(theta),z(.196+.38*Math.cos(theta))];
      beam(...prev,...next,.052,chrome);prev=next;
    }
    box(p,.18,z(-.184),.052,.736,.052,chrome);
  }
  box(x,.074,z(-.184),.57,.039,.132,steel);
  box(x,.095,z(-.184),.51,.012,.096,navy);
}

const digits=['','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg'];
const strokes={a:[0,.12],b:[.072,.06],c:[.072,-.06],d:[0,-.12],e:[-.072,-.06],f:[-.072,.06],g:[0,0]};
function platform({box,beam},z,no){
  const x=151.04;
  box(x,.056,z,.835,.084,.816,steel);
  box(x,.32,z,.505,.48,.607,blue);
  box(x,.57,z,.75,.083,.735,white);
  box(x,.622,z,.802,.043,.764,aqua);
  box(x,.648,z,.82,.015,.035,white);
  box(x-.322,.709,z,.103,.16,.708,navy);
  for(let i=0;i<4;i++)
    box(x-.225-i*.027,.642+i*.036,z,.032,.055,.693,blue);
  for(const s of sides){
    for(const d of [-.351,.351])box(x+d,.111,z+s*.34,.046,.031,.046,chrome);
    // White numerals face the deck, plus a pair visible from the sides.
    for(const stroke of digits[no]){
      const [a,b]=strokes[stroke],w=a===0?.167:.037,h=a===0?.031:.128;
      box(x+s*a,.327+b,z+s*.305,w,h,.009,white);
      if(s===1)box(x-.254,.327+b,z+a,.009,h,w,white);
    }
    beam(x+.321,.562,z+s*.285,x+.465,.278,z+s*.285,.033,chrome);
  }
  box(x+.465,.278,z,.031,.039,.609,chrome);
}

function pennants({box,beam},x){
  for(const s of sides){
    const z=edge(s,.62);
    box(x,.048,z,.32,.076,.32,navy);
    box(x,1.39,z,.061,2.68,.061,chrome);
    box(x,2.723,z,.091,.079,.091,gold);
  }
  const sag=d=>2.501+.202*(d/10.62)**2;
  for(let j=0;j<8;j++){
    const a=-10.62+j*2.655,b=a+2.655;
    beam(x,sag(a),cz+a,x,sag(b),cz+b,.02,steel);
  }
  for(let j=-15;j<=15;j++){
    const d=j*.655,tone=[blue,white,aqua,gold][(j+16)%4];
    for(let i=0;i<4;i++)box(x,sag(d)-.047-i*.09,cz+d,.021,.093,.48-i*.125,tone);
  }
}

function chair({box,beam}){
  const x=cx,z=edge(-1,1.10);
  // Tall rescue chair. Its steps face the pool, leaving both side paths open.
  for(const s of sides){
    const p=x+s*.444;
    for(const t of sides){
      box(p,.055,z+t*.718,.12,.065,.138,navy);
      beam(p,.072,z+t*.718,p,1.617,z+t*.267,.067,chrome);
    }
    box(p,1.411,z-.245,.061,1.49,.068,steel);
    box(p,1.803,z+.222,.061,.5,.065,steel);
    box(p,2.04,z,.067,.066,.606,navy);
    box(p,.402,z,.075,.048,1.204,steel);
  }
  for(let i=0;i<5;i++){
    const y=.226+i*.275;
    box(x,y,z+.74-y*.291,.832,.062,.173,white);
    box(x,y+.034,z+.789-y*.291,.791,.009,.044,navy);
  }
  box(x,1.588,z,.962,.122,.673,white);
  box(x,1.676,z,.867,.075,.602,red);
  box(x,1.944,z-.282,.827,.47,.076,red);
  box(x,.389,z-.619,.856,.045,.075,steel);
  // Rescue tube and ring hang on opposite sides of the frame.
  box(x-.533,1.08,z,.137,1.095,.213,red);
  for(const d of [-.33,.33])box(x-.534,1.08+d,z,.141,.072,.217,white);
  box(x+.49,1.49,z,.13,.038,.029,navy);
  const point=i=>[x+.56,1.142+.346*Math.cos(i*Math.PI/12),z+.346*Math.sin(i*Math.PI/12)];
  for(let i=0;i<24;i++)beam(...point(i),...point(i+1),.107,i%6<2?white:red);
}

export function buildPool(kit){
  shell(kit);laneLines(kit);
  for(const x of ladders)for(const s of sides)ladder(kit,x,s);
  for(const [i,z] of blocks.entries())platform(kit,z,i+1);
  for(const x of flags)pennants(kit,x);
  chair(kit);
}
