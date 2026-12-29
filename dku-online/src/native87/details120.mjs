// Additional fittings stay on the existing walls, desks and platforms or
// above head height. Use the floor's single instance buffer and light field.
// Coordinates are in metres in each plan. See docs/fieldwork120.md.
const tin=0x738995,ink=0x152637,ivory=0xe9e9df,light=0xffefcb,oak=0xb78652;
const books=[0xaf4b3c,0xd49654,0x175967,0x2d4358];
const half=Math.PI/2;

function innovation({level},box){
 // Use the two former generic lounge footprints. The chairs face the coffee
 // tables. Carry simplified backs through to the view down from both bridges.
 const floor=-[0,4.95,9.95][level];
 for(const [i,y] of [20.65,26].entries()){
  const x=56.45;
  for(const dir of [-1,1]){
   const v=y+dir*.528;
   const r=dir*(i?.12:.18),c=Math.cos(r),s=Math.sin(r);
   const place=(a,b,z,w,d,h,col,tilt=0)=>box(x+a*c-b*s,v+a*s+b*c,z+floor,w,d,h,col,r,0,tilt);
   if(!level){
    place(0,0,.265,.052,.052,.42,tin);
    for(const q of [-1,1]){
     place(0,q*.285,.076,.59,.042,.044,tin);
     place(q*.259,0,.071,.043,.566,.048,tin);
    }
   }
   const shell=dir===(i?-1:1)?0xe2af10:0xffce21;
   place(0,0,.445,.69,.657,.139,ivory);
   place(-.042,0,.521,.537,.563,.066,shell);
   place(.286,0,.745,.127,.649,.675,ivory,-.24);
   place(.207,0,.751,.067,.584,.58,shell,-.24);
   for(const q of [-1,1])place(.053,.291*q,.588,.497,.078,.18,ivory,.35);
  }
  // A left-behind open notebook next to the tiled edge of the rug.
  if(!level){
   const u=53.8-i*.1,t=[21,25.6][i];
   for(const d of [-1,1])box(u+d*.108,t,.825,.217,.31,.034,ivory,0,0,d*.11);
   box(u+.36,t-.04,.878,.101,.101,.167,books[2]);box(u+.36,t-.04,.97,.113,.114,.021,ivory);
  }
 }
}
function library({level},box){
 if(level)return;
 // A returned edge and labels on the maple seating. Books and bookmarks
 // share the tread depth, keeping the stair and circulation aisles free.
 for(const [i,j] of [[0,0],[1,2],[2,1],[2,3]]){
  const x=36.66+1.39*j,y=26.05+i*.79,z=.39+i*.365;
  for(let n=0;n<=i;n++){
   const rot=(n%2?.13:-.12);
   box(x,y,z+.09+.05*n,.39,.268,.049,books[(n+i+j)%4],rot);
   box(x,y,z+.09+.05*n,.381,.272,.029,ivory,rot);
  }
  box(x-.076,y-.15,z+.086,.028,.088,.013,0xb3412d,.09);
 }
 for(let j=0;j<12;j++)box(36.25+j*.47,25.64,.163,.441,.045,.133,j%2?0x986039:0xb98757,0,3);
 // Thin horizontal ribs under the glazed ceiling, clear of the return stair.
 for(let j=0;j<=8;j++){
  const y=17.68+1.56*j;
  box(22.05,y,9.89,17.2,.074,.19,0x8ea0a6,0,5);
 }
 for(const x of [15,18.5,22,25.5,29])box(x,24.13,9.829,.165,12.48,.23,ivory);
}
function academic({level,f},box){
 if(level!==1)return;
 for(const [x,y,,en] of f.poi){
  if(!en.includes('Blue Room'))continue;
  // Cable wells and the low goosenecks on the conference table.
  for(const d of [-1,1])for(const side of [-1,1]){
   const u=x+side*1.59,v=9.78+d*.205;
   box(u,v,.841,.199,.178,.047,ink);
   box(u+.068,v,.868,.024,.071,.008,0x79d8ab,0,4);
   box(u,v,.941,.018,.02,.18,tin);
   box(u,v+.091*d,1.078,.215,.016,.018,ink,d*half,0,.49);
   box(u,v+.19*d,1.126,.089,.035,.038,ink,half);
  }
  for(const [n,d] of [[-1.96,-1],[.61,1],[1.94,1]]){
   const v=9.78+.415*d;
   box(x+n,v,.826,.363,.264,.025,ivory,.08*d);
   box(x+n+.105,v,.851,.021,.216,.019,0x225183,.19*d);
  }
  for(let k=0;k<5;k++){
   box(x+4.004,8+k*.27,1.08+.145*k,.018,.25,.014,0x234f7c,0,0,0,.49);
   box(x-4.004,11.17+k*.224,.913,.032,.106,.035,books[k%4]);
  }
  box(x,6.71,3.34,1.32,.137,.15,ink);
  for(let k=0;k<7;k++)box(x-.53+k*.177,6.786,3.34,.126,.017,.08,tin);
 }
}
function east({level},box){
 if(level===0){
  // Acoustic diffuser behind the small stage, just outside the projection.
  for(const sign of [-1,1])for(let n=0;n<7;n++){
   const y=10.2+sign*(2.76+.19*n);
   box(25.82,y,1.88,.156+.046*(n%3),.144,2.79,n%2?0x895438:oak,0,3);
  }
  return;
 }
 if(level>2)return;
 // The same two curved speaker arrays are seen from stalls and balcony.
 const base=level===2?-4.3:0;
 for(const side of [-1,1]){
  const x=24.3+side*7.54;
  for(const dir of [-1,1])box(x+.38*dir,6.69,base+7.41,.026,.03,2.36,tin);
  for(let j=0;j<6;j++){
   const y=6.69-.013*j*j,z=base+6.33-.38*j,angle=-.073*j;
   box(x,y,z,1.07,.576,.352,0x13171e,0,0,0,angle);
   box(x,y+.287*Math.cos(angle),z-.287*Math.sin(angle),.977,.026,.297,0x32343a,0,0,0,angle);
  }
  for(let j=0;j<4;j++){
   const u=24.3+side*(3.33+.89*j);
   box(u,8.09,base+.805,.617,.63,.13,0x272835);
   box(u,8.09,base+1.05,.039,.04,.52,tin);
   box(u,8.09,base+1.356,.62,.078,.401,0x2b2c32,0,0,0,-.31);
   box(u,8.028,base+1.374,.478,.011,.35,ivory,0,0,0,-.31);
  }
 }
}
function west({level,f},box){
 // Faceted white wall and deep blue returns at the central stair.
 const cobalt=0x143888;
 for(let j=0;j<6;j++){
  const x=22.39+j*.802;
  for(let k=0;k<4;k++){
   const a=(j+k)%2?1:-1;
   box(x,5.38,.56+1.03*k,.799,.107,1.008,a===1?0xebebe9:0xd6dae1,.094*a,0,0,.12*a);
  }
 }
 for(const x of [22,26.8]){
  box(x,10.6,1.44,.335,3.7,.076,cobalt);
  box(x,10.6,1.491,.267,3.65,.024,0xa9c0d3,0,5);
 }
 // Trays, water glasses and cutlery occupy alternating existing tables.
 let i=0;
 for(const [type,x,y,w,d] of f.props){
  if(type!=='table'||w<2.2||y<14||y>22||i++%2)continue;
  const u=x-.207*w;
  box(u,y,.841,.528,.314,.032,0x697e83);
  box(u-.058,y,.866,.253,.245,.034,ivory);
  box(u-.058,y,.888,.193,.186,.023,0xc78644);
  box(u+.189,y,.863,.015,.248,.013,tin);
  box(u+.412,y,.918,.102,.096,.182,0x86adbc);
 }
}
function conference({level,f},box){
 if(level)return;
 // Narrow slotted timber baffles between the existing pendant bays.
 for(let row=0;row<3;row++){
  const y=117+6*row;
  for(const dir of [-1,1]){
   box(104.5,y+dir*1.49,4.63,40.12,.295,.345,0xad744b,0,3);
   box(104.5,y+dir*1.36,4.44,39.81,.054,.043,light,0,4);
  }
 }
 for(const [type,x,y] of f.props){
  if(type!=='table'||y<115||x<85)continue;
  box(x,y,.946,.117,.115,.235,0x467467);
  for(let n=-1;n<2;n++){
   box(x+.043*n,y,1.15,.018,.019,.269,0x4d7846,0,0,-n*.48);
   box(x+.097*n,y,1.259-.039*n*n,.096,.114,.09,n?0xebc580:ivory,.56*n);
  }
  for(const d of [-1,1])box(x+.28*d,y,.894,.12,.142,.129,ivory,.08*d);
 }
}
const accents={AB:academic,IB:innovation,LIB:library,CCTE:east,CCTW:west,CC:conference};
export function details120(g,box){accents[g.b.code]?.(g,box);}
