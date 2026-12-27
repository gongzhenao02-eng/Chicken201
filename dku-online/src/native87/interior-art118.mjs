import {displayBays118,displayShader118} from './interior-bays118.mjs';
// Public rooms, built once per layout by publicInterior(). Every part uses
// the shell's box instance buffer, including the tilted acoustic fins. The
// stand bitmap and publicBoom stay authoritative for movement and views.
const venues={
  'library':[1,0x117577,0xeeb33b,'图书馆','Library','LIB'],
  'innovation-building':[2,0x164665,0x27caba,'创新楼','Innovation Building','IB'],
  'community-center-w':[3,0xbb562a,0xfaa439,'社区中心西楼','Community Center West','CCTW'],
  'community-center-e':[4,0x633751,0xec995e,'社区中心东楼','Community Center East','CCTE'],
  'visitor-center':[5,0x145566,0xf6a540,'访客中心','Visitor Center','VCT'],
  'administration-building':[6,0x52685e,0xf78a43,'行政楼','Administration Building','ADM'],
  'conference-center':[7,0x223657,0xc09453,'会议中心','Conference Center','CC']
};
const solid=9,grain=10,light=11,books=12,glass=13,tile=14,panel=15,curtain=16,poster=17,carpet=18;
const chalk=0xf6f3e9,white=0xfffdf8,oak=0xcf9c67,walnut=0x855431,graphite=0x263340;
const warm=0xffefd2,silver=0xb8c2c6;

// The other public lobbies retain their V117 floor, walls, lamps and signs.
// These colours identify the individual reading and service points only.
const deskColors={
  'duke-kunshan-observatory':0x223861,
  'employee-center-courtyard-i':0x455f4c,'employee-center-courtyard-ii':0x474f62,
  'faculty-residence-quad-north':0x48635c,'faculty-residence-quad-west':0x875b39,
  'graduate-student-center':0x234e61,'residence-hall':0x743a39,
  'service-building-i':0x2b5d66,'service-building-ii':0x405369,
  'undergraduate-student-residence-courtyard-i':0x8d503d,
  'undergraduate-student-residence-courtyard-ii':0x416562,
  'undergraduate-student-residence-courtyard-iii':0x385675,
  'undergraduate-student-residence-courtyard-iv':0x734654,
  'water-pavilion':0x356256,'whu-duke-research-institute':0x153d54
};

// Two marked areas touch a structural wall. Verify the exact 8x8/8x7
// footprint plus its complete one-cell perimeter before lowering any part.
// Each 10-bit number is a row of blocked cells, from west to east.
const attached={
  'duke-kunshan-observatory':{x:34,z:6,l:31,a:3,rows:[1023,1023,511,511,510,510,510,510,508,0]},
  'residence-hall':{x:202,z:16,l:199,a:13,rows:[0,510,510,510,510,510,510,510,510,31]}
};

// The visitor display shows the actual building polygons from the campus
// pack. Slice them into narrow horizontal strips, then join identical runs
// before emitting geometry. In this dataset each ring is a separate solid.
function campusModel(plans){
  const model=[];
  for(const {group,rings,height} of plans){
    for(const poly of rings){
      const north=poly.map(p=>p[1]),low=Math.min(...north),high=Math.max(...north);
      const rows=Math.max(1,Math.ceil((high-low)/7.5)),pitch=(high-low)/rows;
      let previous=[];
      for(let i=0;i<rows;i++){
        const y=low+(i+.5)*pitch,hits=[];
        let from=poly[poly.length-1];
        for(const to of poly){
          if((from[1]>y)!==(to[1]>y))hits.push(from[0]+(to[0]-from[0])*(y-from[1])/(to[1]-from[1]));
          from=to;
        }
        hits.sort((a,b)=>a-b);
        const next=[];
        for(let j=1;j<hits.length;j+=2){
          const l=hits[j-1],r=hits[j];
          if(r-l<.1)continue;
          const last=previous.find(v=>v.l===l&&v.r===r);
          if(last){last.top=low+(i+1)*pitch;next.push(last);}
          else{
            const span={l,r,base:low+i*pitch,top:low+(i+1)*pitch,height,group};
            model.push(span);next.push(span);
          }
        }
        previous=next;
      }
    }
  }
  return model;
}

// An authored position and a compact closed island are required, except
// for the two measured wall attachments. Leave unmarked islands alone.
function furnishings(id,data,mask,w,h){
  const cells=new Uint8Array(w*h),groups=[];
  const blocked=i=>!(mask[i>>3]&(1<<(i&7)));
  let lining;
  for(const t of Object.values(data.targets||{})){
    if(t.scene!==id||t.kind!=='NPC'&&t.kind!=='SEAT')continue;
    const first=Math.round(t.y)*w+Math.round(t.x);
    if(!blocked(first)||cells[first])continue;
    const patch=attached[id];
    if(patch&&Math.round(t.x)===patch.x&&Math.round(t.y)===patch.z){
      const {l,a,rows}=patch;
      const matches=rows.every((want,j)=>{
        let row=0;
        for(let x=l-1;x<=l+8;x++)row=row*2+Number(blocked((a-1+j)*w+x));
        return row===want;
      });
      if(!matches)continue;
      // The regular wall mesher closes all newly revealed back and side
      // edges. Only the geometric lining sees this short-lived mask.
      lining=new Uint8Array(mask);
      for(let row=a;row<a+8;row++)for(let x=l;x<l+8;x++){
        const i=row*w+x;
        if(!blocked(i))continue;
        cells[i]=2;
        lining[i>>3]|=1<<(i&7);
      }
      groups.push({l,r:l+7,a,b:a+7,target:t});
      continue;
    }
    const queue=[first];
    cells[first]=1;
    let l=w,r=0,a=h,b=0,touchesEdge=false;
    for(let j=0;j<queue.length&&queue.length<=256;j++){
      const i=queue[j],x=i%w,z=Math.floor(i/w);
      l=Math.min(l,x);r=Math.max(r,x);a=Math.min(a,z);b=Math.max(b,z);
      if(x===0||x===w-1||z===0||z===h-1){touchesEdge=true;break;}
      for(const n of [i-1,i+1,i-w,i+w]){
        if(!cells[n]&&blocked(n)){cells[n]=1;queue.push(n);}
      }
    }
    if(touchesEdge||queue.length>256)continue;
    if(t.kind==='SEAT'&&(id!=='community-center-w'||r-l<16))continue;
    for(const n of queue)cells[n]=2;
    groups.push({l,r,a,b,dining:t.kind==='SEAT',target:t});
  }
  return {cells,groups,lining};
}

export function interiorArt118(s,id,add,labels){
  if(!Object.hasOwn(venues,id)&&!Object.hasOwn(deskColors,id))return null;
  const [venue,accent,highlight,cn,en,abbr]=venues[id]||[8,deskColors[id]];
  const {data}=s,{meterScale:k}=data,{w,h,doors}=data.scenes[id],mask=s.grids[id];
  const {cells,groups,lining}=furnishings(id,data,mask,w,h);
  if(venue===8&&!groups.length)return null;
  const exits=doors.map(key=>s.doors[key]).filter(d=>d?.active);
  let model;
  const box=(role,color,x,y,z,u,v,t,yaw=0,tilt=0,option=0)=>
    add(role,x,y,z,u,v,t,option,color,yaw,tilt);
  const displays=displayBays118({id,data,box,labels,open});
  function open(x,z){
    const i=Math.round(x*k),j=Math.round(z*k),n=j*w+i;
    return i>=0&&j>=0&&i<w&&j<h&&!!(mask[n>>3]&(1<<(n&7)));
  }

  // Build into the blocked side of the wall, not on the walkable side.
  // Stop short of the centre of a partition even for opposing recesses.
  function depthOf({axis,at,mid,length,normal}){
    let limit=5;
    const start=mid-(length-1)/2;
    for(let t=0;t<length;t++){
      for(let i=1;i<limit;i++){
        const across=at+normal*(i+.5),along=start+t;
        const x=axis?across:along,z=axis?along:across;
        if(x<0||x>=w||z<0||z>=h)break;
        const n=x+z*w;
        if(mask[n>>3]&(1<<(n&7))){limit=i;break;}
      }
    }
    return Math.min(.98,limit*.45/k);
  }

  function visitorDisplay(put,kind,width,back,east,index){
    put(solid,chalk,0,2.385,back,width,4.62,.068);
    put(grain,walnut,0,.51,.364,width,.842,.576);
    put(solid,white,0,.964,.36,width,.092,.673);
    if(kind==='relief'){
      // Here the atlas is mounted vertically, east to the viewer's right.
      // The relief depth follows each building's height, slightly exaggerated.
      const ratio=Math.min((width-.58)/780,.0069);
      const span=ratio*775,rise=ratio*429;
      put(grain,oak,0,2.605,.536,span+.177,rise+.174,.159);
      put(solid,accent,0,2.605,.447,span,rise,.047);
      model??=campusModel(data.plans);
      for(const {l,r,top,base,height,group} of model){
        const u=((r+l)*.5-12)*ratio*east,v=2.605+((top+base)*.5-25)*ratio;
        const depth=height*ratio*1.41;
        const color=group==='08'?highlight:group==='11'?0x92e5d4:chalk;
        put(solid,color,u,v,.426-depth*.5,(r-l)*ratio,(top-base)*ratio,depth);
      }
      put(light,warm,0,2.77+rise*.5,.224,span-.21,.067,.113);
    }else{
      // Small exhibition folios beside a row of folded visitor leaflets.
      const card=Math.min(1.92,width*.286);
      for(let i=-1;i<=1;i++){
        const a=i*card*1.1;
        put(poster,highlight,a,2.753,.39,card,1.964,.091,(index+4+i)%3);
        put(solid,accent,a,1.639,.392,card*.761,.064,.076);
        for(let j=0;j<3;j++){
          const u=a+(j-1)*.333;
          put(solid,[white,highlight,accent][(j+index)%3],u,1.106,.319,.252,.196,.149);
          put(solid,chalk,u,1.142,.235,.213,.026,.022);
        }
      }
    }
  }

  function office(put,width,back,meeting){
    put(glass,white,0,2.39,back,width,4.588,.059);
    put(solid,silver,0,3.684,back-.098,width,.09,.123);
    const count=Math.max(2,Math.round(width/2.2)),unit=width/count;
    for(let i=0;i<count;i++){
      const u=(i+.5)*unit-width*.5;
      put(solid,chalk,u-unit*.5+.041,2.391,back-.116,.079,4.55,.135);
      // White shared desks, lockable pedestal, task chair and one screen.
      const a=u+.211,orange=meeting||i===0;
      if(!meeting){
        put(solid,chalk,u,1.023,.804,unit-.053,.672,.064);
        put(solid,oak,u,.77,.579,unit-.053,.054,.52);
        put(solid,white,u-unit*.33,.412,.558,.482,.676,.494);
        put(solid,graphite,u-unit*.33,.603,.309,.168,.039,.025);
        put(solid,silver,u+unit*.44,.408,.554,.078,.693,.461);
        put(solid,graphite,a,.969,.651,.081,.36,.075);
        displays.office(put,a,u,unit,i);
        put(solid,silver,a,.811,.423,.467,.025,.162);
      }else{
        put(solid,white,u,.726,.634,unit*.78,.059,.421);
        put(solid,silver,u,.393,.624,.122,.64,.122);
        put(solid,silver,u,.098,.624,.436,.066,.362);
        put(solid,white,u-.235,.823,.552,.133,.138,.136);
        put(solid,0x256369,u+.23,.774,.541,.367,.036,.229);
      }
      const color=orange?0xe37339:0x34444f;
      put(solid,graphite,a,.119,.232,.552,.057,.06);
      put(solid,graphite,a,.119,.232,.06,.057,.432);
      put(solid,silver,a,.309,.232,.083,.368,.084);
      put(solid,color,a,.512,.242,.53,.087,.407);
      put(solid,color,a,.746,.079,.535,.413,.074);
      if(orange)for(const side of [-1,1])
        put(solid,color,a+side*.262,.643,.183,.068,.236,.267,0,side*.194);
    }
    const span=width*.89;
    for(const side of [-1,1])put(solid,silver,side*span*.424,3.984,.312,.022,1.367,.021);
    put(solid,white,0,3.31,.312,span,.118,.149);
    put(light,white,0,3.239,.312,span-.05,.034,.138);
  }

  function conference(put,width,back,tea,index){
    put(grain,tea?walnut:0xd9a963,0,2.387,back,width,4.608,.063);
    put(grain,oak,0,.57,.729,width,.991,.218);
    put(solid,chalk,0,.872,.549,width,.052,.591);
    if(tea){
      put(grain,walnut,0,.46,.487,width,.774,.521);
      for(let i=-1;i<=1;i++){
        const a=i*width*.298;
        put(solid,graphite,a,.934,.403,.835,.067,.384);
        put(solid,silver,a,1.293,.524,.517,.651,.321);
        put(solid,graphite,a,1.612,.524,.552,.056,.352);
        put(solid,graphite,a,1.226,.307,.116,.12,.198);
        put(solid,white,a,1.064,.268,.141,.184,.152);
        for(let j=0;j<4;j++)put(solid,j===3?white:oak,a+.548,.958+j*.069,.398,.267,.128,.226);
      }
      put(grain,oak,0,3.969,.39,width,1.391,.701);
      put(light,warm,0,3.252,.337,width-.22,.058,.521);
      put(poster,highlight,0,2.483,.617,width*.58,1.213,.063,0);
    }else{
      // Raked conference-room desks, simplified into the original flat plan.
      const count=Math.round(width/1.23),pitch=width/count;
      for(let i=0;i<count;i++){
        const a=(i+.5)*pitch-width*.5;
        put(solid,graphite,a,.358,.247,.069,.515,.069);
        put(solid,graphite,a,.109,.247,.48,.076,.423);
        put(solid,0x1f5193,a,.542,.244,.572,.093,.395);
        put(solid,graphite,a,.817,.071,.556,.494,.074);
        put(solid,chalk,a+.236,.981,.452,.311,.16,.053);
        put(solid,accent,a+.141,.973,.418,.093,.12,.027);
      }
      put(solid,graphite,0,2.835,.634,width*.821,2.15,.132);
      displays.presentation(put,width,index);
      for(const side of [-1,1])put(light,warm,side*width*.45,2.771,.524,.078,1.754,.124);
    }
  }

  // A bay is expressed in local coordinates. u runs along the opening,
  // v runs into the reveal, so the same joinery works on all four sides.
  function bay(axis,normal,edge,centre,span,depth,kind,index){
    const X=axis?edge:centre,Z=axis?centre:edge;
    const put=(r,color,u,y,v,width,height,gauge,option=0,angle=0)=>
      box(r,color,X+(axis?normal*v:u),y,Z+(axis?u:normal*v),
        axis?gauge:width,height,axis?width:gauge,angle*(axis?-normal:normal),0,option);
    const glazed=kind==='window',shelves=kind==='books';
    const oakScreen=kind==='lattice',counter=kind==='dining';
    const frame=shelves||oakScreen?walnut:glazed?silver:counter?oak:accent;
    const width=span-.15,back=depth-.075;
    // Continuous lining including the exposed sill and soffit.
    put(solid,0x41444b,0,.035,depth/2,span,.115,depth);
    for(const sign of [-1,1]){
      put(solid,frame,sign*(span/2-.037),2.78,depth/2,.072,5.56,depth);
      put(solid,chalk,sign*(span/2-.067),2.56,.042,.06,5.06,.076);
    }
    put(solid,chalk,0,5.11,depth/2,span,.87,depth);
    put(light,counter?warm:0xfffcf1,0,4.655,.055,width,.034,.068);
    if(displays.build({kind,put,axis,normal,edge,centre,width,back,index}))return;
    if(glazed){
      // The garden view is parallax-shifted in the material. Mullions,
      // spandrels and the reveal are physical and catch light independently.
      put(glass,white,0,2.4,back,width,4.63,.055);
      const count=Math.max(2,Math.round(width/1.48));
      for(let i=1;i<count;i++)put(solid,silver,width*(i/count-.5),2.39,back-.092,.061,4.58,.13);
      for(const y of [.17,3.83])put(solid,silver,0,y,back-.096,width,.067,.142);
      put(solid,chalk,-width*.5+.11,2.37,.139,.25,4.67,.25);
    }else if(kind==='relief'||kind==='brochures'){
      visitorDisplay(put,kind,width,back,axis?normal:-normal,index);
    }else if(kind==='office'||kind==='meeting'){
      office(put,width,back,kind==='meeting');
    }else if(kind==='seminar'||kind==='coffee'){
      conference(put,width,back,kind==='coffee',Math.floor(centre/7.9));
    }else if(shelves){
      // Boards stand proud of the spines. Vary book heights in groups, with
      // the narrow bindings and call-number bands resolved in the shader.
      put(grain,0x563728,0,2.385,back,width,4.6,.065);
      const count=Math.max(2,Math.round(width/1.4)),step=width/count;
      const series=Math.floor(centre*13+edge*41);
      for(let i=1;i<count;i++)put(grain,oak,width*(i/count-.5),1.87,.234,.06,3.62,.434);
      for(let n=0;n<8;n++){
        const y=.19+n*.457;
        put(grain,oak,0,y,.223,width,.054,.43);
        // Keep full rows in one instance, except two shelves at eye level
        // where a pair of leaning paperbacks breaks the profile in 3D.
        const height=.373+.013*((n*5+index)%3),bottom=y+.027;
        const run=(lo,hi)=>put(books,white,(hi+lo)/2,bottom+height*.5,.25,hi-lo,height,.292,n+series%67*8);
        const end=width*.5-.032;
        if(n!==1+series%2&&n!==4+series%3)run(-end,end);
        else{
          const slot=((n*3+series)%count+.5)*step-width*.5;
          run(-end,slot-.177);run(slot+.147,end);
          for(const [u,tall,lean,cover,front] of [
            [slot-.08,.296,.257,0x256e79,.195],[slot+.066,.327,.024,0xc65a3c,.166]
          ]){
            const base=bottom+(tall*Math.cos(lean)+.078*Math.sin(lean))*.5;
            box(books,cover,X+(axis?normal*front:u),base,Z+(axis?u:normal*front),
              .078,tall,.269,axis?-Math.PI/2:0,lean,-1);
          }
        }
      }
      put(grain,oak,0,3.87,.225,width,.155,.425);
      put(light,warm,0,3.775,.045,width-.14,.026,.043);
      put(grain,walnut,0,4.31,.167,width,.72,.28);
    }else if(counter){
      put(tile,highlight,0,2.39,back,width,4.61,.065,index);
      put(solid,white,0,.475,.34,width,.82,.556);
      put(solid,0xdcd7c9,0,.916,.36,width,.085,.692);
      put(grain,0xc7814e,0,3.93,.369,width,1.43,.723);
      put(light,warm,0,3.18,.335,width-.18,.041,.5);
      for(const side of [-1,1]){
        const a=side*.686;
        put(solid,graphite,a,2.989,.112,.037,.55,.043);
        put(panel,0xf7e3b5,a,2.534,.093,1.304,.758,.073,3);
        for(let i=0;i<5;i++)put(solid,i===4?white:0x853623,a*1.72,.984+i*.043,.352,.43,.035,.334);
      }
    }else if(oakScreen){
      put(glass,white,0,2.39,back,width,4.6,.049);
      const bays=Math.ceil(width/.19);
      for(let n=0;n<bays;n++)
        put(grain,walnut,width*((n+.5)/bays-.5),2.37,.102,.047,4.55,.117);
      for(const y of [.23,.32,2.98,3.09,4.37,4.46])put(grain,walnut,0,y,.169,width,.046,.047);
    }else{
      const stage=kind==='stage';
      put(stage?curtain:solid,stage?accent:0xe0e2e1,0,2.39,back,width,4.61,.06);
      put(stage?grain:solid,stage?walnut:chalk,0,.46,.375,width,.76,.644);
      put(solid,stage?oak:graphite,0,.87,.384,width,.082,.723);
      put(light,stage?warm:0xcdecff,0,.785,.03,width-.09,.036,.046);
      if(stage){
        // Small stage with a dark overhead bar and four spot heads.
        put(poster,highlight,0,2.43,.439,width*.62,2.19,.069,4+index%3);
        put(solid,graphite,0,4.091,.279,width-.15,.117,.134);
        for(const sign of [-1,1]){
          for(let i=0;i<4;i++)put(grain,oak,sign*(width*.388+.091*i),2.42,.388,.045,2.98,.233);
          for(const f of [.13,.319]){
            const a=sign*f*width;
            put(solid,0x202333,a,3.909,.272,.217,.323,.252);
            put(light,f>.2?warm:0xedcca4,a,3.796,.141,.151,.093,.035);
          }
        }
      }else{
        put(panel,0x66dace,0,2.932,back-.049,width-.45,1.225,.033,2);
        // Green-fronted desktop fabrication cabinets and adjacent screens.
        for(const side of [-1,1]){
          const a=side*width*.297;
          put(solid,graphite,a,1.432,.432,.866,1.04,.617);
          put(panel,0x37e594,a,1.405,.12,.763,.777,.029,1);
          put(light,0xcaedfb,a+.227,1.871,.109,.258,.069,.027);
        }
        put(solid,silver,0,1.142,.392,.098,.479,.114);
        put(panel,accent,0,1.522,.313,.974,.551,.063,2);
        put(solid,white,0,.932,.143,.65,.037,.208);
      }
    }
    if(kind==='window'&&venue===1&&depth>.63){
      // Reading ledge with a recessed service strip, book and task lights.
      const span=width-.29;
      const setback=(Math.floor(centre*1.83)%5===2||Math.abs(centre-72)<3.1)&&depth>.89 ? .118 : 0;
      if(setback)displays.reading(put,span);
      put(solid,0xeacdac,.105,.764,.332+setback,span,.083,.632);
      put(solid,graphite,.105,.809,.275+setback,span,.009,.067);
      for(const side of [-1,1]){
        const a=.105+side*span*.411;
        put(solid,graphite,a,.406,.34,.102,.713,.49);
        put(solid,white,a,1.165,.312,.042,.712,.043);
        const n=Math.floor(centre+side*1.86)%3;
        if(n===0){
          put(solid,graphite,a*.59,.825,.239+setback,.471,.028,.332);
          put(panel,accent,a*.59,.969,.397+setback,.473,.283,.021,2);
        }else if(n===1){
          put(solid,accent,a*.59,.823,.219+setback,.433,.026,.331);
          for(const page of [-1,1])put(solid,white,a*.59+page*.102,.846,.221+setback,.192,.034,.303);
          put(solid,0x9e6c4c,a*.59,.864,.175+setback,.009,.008,.22);
        }else {
          put(solid,walnut,a*.59,.849,.234+setback,.117,.083,.122);
          put(solid,white,a*.59,.941,.234+setback,.152,.147,.157);
          put(solid,0x704c39,a*.59,1.015,.234+setback,.116,.014,.121);
        }
      }
      put(solid,white,.105,1.551,.312,span*.856,.102,.082);
      put(light,warm,.105,1.487,.308,span*.851,.022,.075);
    }
  }

  function wall(section){
    const {axis,at,mid,length,normal}=section;
    const a=mid-(length-1)/2,b=at+normal*.5;
    if(cells[axis?a*w+b:b*w+a]===2)return true;
    if(venue===8&&!displays.hasRooms)return false;
    const len=length/k;
    if(len<5.12)return false;
    const depth=depthOf(section);
    if(depth<.59)return false;
    const edge=at/k,spanStart=(mid-length/2)/k;
    const edgeMax=(axis?w:h)/k;
    const outside=normal<0?edge<8.5:edge>edgeMax-9;
    const count=Math.max(1,Math.round(len/(venue===7?9.3:6.45))),span=len/count;
    const openings=exits.filter(d=>(axis?d.dx:d.dy)===normal&&
      Math.abs((axis?d.inside.x:d.inside.y)/k-edge)<4.5);
    const selected=[];
    for(let i=0;i<count;i++){
      const centre=spanStart+(i+.5)*span;
      const atDoor=openings.some(d=>Math.abs((axis?d.inside.y:d.inside.x)/k-centre)<(span+d.width/k)/2+.17);
      const rhythm=Math.floor(centre/6.2)+Math.floor(edge/2.);
      let kind=outside&&venue!==8?'window':null;
      if(venue===1){
        if(!outside&&axis&&edge<17&&centre>26)kind='lattice';
        else if(!outside&&(!axis||rhythm%2===0))kind='books';
      }else if(venue===2){
        if(outside?i%5===2:rhythm%3===1)kind='lab';
      }else if(venue===3){
        if(!axis&&normal<0&&i%3!==0||!outside&&rhythm%3===0)kind='dining';
      }else if(venue===4){
        if(!outside&&rhythm%3===1||!axis&&normal<0&&i%3===0)kind='stage';
      }else if(venue===5){
        if(axis&&normal>0&&edge>50&&edge<53&&centre<28)kind='relief';
        else if(!outside||!axis&&i%4===1)kind='brochures';
      }else if(venue===6&&depth>.89){
        if(axis&&edge>39&&edge<45||!outside&&rhythm%2===1)kind='office';
        else if(outside&&rhythm%5===2)kind='meeting';
      }else if(venue===7&&depth>.89){
        const tea=!axis&&edge>158&&edge<164&&centre>141&&centre<166;
        const seminar=!axis&&((edge>60&&edge<65&&centre>83&&centre<109)||
          (edge>27&&edge<33&&centre>58&&centre<82));
        if(tea)kind='coffee';
        else if(seminar)kind='seminar';
        else if(!outside&&len>23)kind='window';
      }
      selected.push(atDoor?null:displays.choose({kind,axis,normal,edge,centre,span,depth,outside,rhythm,index:i}));
    }
    if(venue===8&&!selected.some(Boolean))return false;
    for(let i=0;i<count;i++){
      const centre=spanStart+(i+.5)*span,kind=selected[i];
      if(!kind){
        const distance=edge+.115*normal;
        add(1,axis?distance:centre,2.78,axis?centre:distance,axis?.15:span+.073,5.56,axis?span+.073:.15);
        if(venue===8){
          for(const [role,rise,height,gauge] of [[3,.87,.065,.092],[4,4.225,.045,.079]]){
            const at=distance-(role===3?.064:.068)*normal;
            add(role,axis?at:centre,rise,axis?centre:at,axis?gauge:span-.104,height,axis?span-.104:gauge);
          }
        }
      }else bay(axis,normal,edge,centre,span,depth,kind,i);
    }
    return true;
  }

  function dining(x,z,span){
    // Each table ends before the two original seat boxes. The outer seats
    // have no new game actions and sit entirely inside the occupied island.
    const width=span-2.68;
    box(solid,chalk,x,.774,z,width,.082,1.18);
    for(const sign of [-1,1]){
      box(solid,silver,x+sign*width*.37,.39,z,.126,.72,.126);
      box(solid,white,x+sign*width*.37,.072,z,.47,.074,.72);
      for(let i=0;i<5;i++){
        const a=x+(i-2)*width*.183,b=z+sign*1.116;
        const color=i%3===1?white:0xf17a2b;
        box(solid,color,a,.478,b,.502,.099,.484);
        box(solid,color,a,.738,b+sign*.21,.512,.503,.071);
        for(const leg of [-1,1])box(solid,graphite,a+leg*.186,.247,b,.042,.428,.267);
      }
    }
    for(let i=0;i<3;i++){
      const a=x+(i-1)*width*.354;
      box(grain,oak,a,.878,z,.206,.132,.155);
      box(solid,chalk,a,.959,z,.163,.041,.119);
      const side=i===1?1:-1;
      box(solid,0xb64b28,a,.834,z+.327*side,.546,.034,.311);
      box(solid,white,a-.079,.858,z+.327*side,.257,.029,.227);
      box(solid,i===1?0xe88f31:0x77a462,a-.079,.884,z+.324*side,.186,.031,.154);
      box(solid,white,a+.135,.922,z+.333*side,.107,.143,.113);
    }
  }

  function desk(x,z,sign){
    // Preserve the centre of each post for its NPC. Panels face both
    // approaches, with screens facing into the staffed side of the desk.
    const facing=venue===3?0xd95319:accent;
    for(const side of [-1,1]){
      box(solid,0x37424b,x,.131,z+side*1.037,2.39,.14,.398);
      box(venue===3?tile:grain,venue===1?oak:facing,x,.58,z+side*1.037,2.54,.773,.455);
      box(solid,chalk,x,1.009,z+side*1.037,2.646,.093,.582);
      box(light,warm,x,.905,z+side*1.277,2.482,.021,.025);
      box(solid,silver,x+.676*side,1.128,z+side*1.015,.079,.159,.092);
      box(panel,highlight,x+.676*side,1.268,z+side*1.015,.607,.311,.066,0,0,2);
      // Return slots, a card reader and stacked volumes.
      box(solid,graphite,x-.66*side,.676,z+side*1.276,.628,.078,.029);
      for(let i=0;i<3;i++)
        box(solid,[graphite,chalk,highlight][i],x-.79*side+.014*i,1.076+i*.036,z+side*1.044,.289,.035,.224);
      box(solid,chalk,x+side*1.235,.552,z,.133,.826,1.711);
    }
    // A light canopy has a timber perimeter and a lit underside.
    box(solid,white,x,3.647,z,3.75,.13,3.72);
    for(const side of [-1,1]){
      box(grain,walnut,x+side*1.836,3.711,z,.112,.286,3.73);
      box(grain,walnut,x,3.711,z+side*1.826,3.73,.286,.108);
      box(light,warm,x,3.565,z+side*1.428,3.26,.035,.108);
      for(const end of [-1,1])box(solid,silver,x+side*1.598,4.609,z+end*1.584,.04,1.876,.04);
    }
    // Use the localised sign atlas and its existing near-camera guard.
    for(const side of [-1,1]){
      const along=venue===1||venue===7;
      add(6,x+(along?side*1.78:0),3.303,z+(along?0:side*1.78),
        along?.111:3.484,.557,along?3.484:.111,sign);
      // Short slatted cheeks leave the entrance sign clear in oblique views.
      for(let i=-5;i<=5;i++)box(grain,i%4===0?oak:walnut,
        x+(along?i*.251:side*1.778),3.416,z+(along?side*1.778:i*.251),
        along?.126:.071,.336,along?.071:.126);
    }
  }

  function localDesk(x,z,t){
    // Ring the original NPC's idle space with a pair of small consoles.
    // No new actors or actions. Existing pennants and pots stay outside.
    const observatory=id==='duke-kunshan-observatory',lake=id==='water-pavilion';
    const research=id==='whu-duke-research-institute',support=id.startsWith('service-building');
    const home=(id==='residence-hall'||id.startsWith('undergraduate-'))&&t.id.endsWith('_0');
    const study=!home&&!observatory&&!lake&&!research&&!support;
    const top=(study||lake) ? .79 : .971;
    const wood=observatory||lake?walnut:oak;
    for(const side of [-1,1]){
      const a=x+side*.754,b=z+side*1.093;
      if(study||lake){
        // Open oak feet and a painted stretcher for the reading tables.
        for(const leg of [-1,1])box(grain,wood,x+leg*.975,top*.5,b,.13,top,.392);
        box(solid,accent,x,top-.178,b-side*.15,2.204,.255,.089);
      }else{
        box(solid,graphite,x,.133,b,2.248,.216,.424);
        box(solid,accent,x,.562,b,2.411,.753,.471);
        for(const end of [-1,1])box(grain,wood,x+end*1.187,.564,b,.087,.758,.544);
        box(light,warm,x,.873,b+side*.243,2.272,.024,.023);
      }
      box(grain,wood,x,top,b,2.526,.088,.593);
      const base=top+.044;
      if(lake){
        // A sketchbook, a lean tabletop easel, and two brush jars.
        box(solid,chalk,x,base+.023,b,.634,.046,.428);
        for(const sign of [-1,1])box(grain,walnut,a+sign*.175,base+.321,b,.037,.643,.065);
        box(poster,accent,a,base+.385,b+side*.042,.746,.519,.054,0,0,0);
        box(solid,accent,x-side*.73,base+.096,b,.188,.191,.172);
        for(let i=0;i<4;i++)box(grain,oak,x-side*.73+i*.029,base+.206,b,.018,.346,.018,0,(i-1.5)*.144);
      }else if(observatory){
        // Brass tabletop telescope and an atlas at the observation desk.
        box(solid,graphite,a,base+.027,b,.379,.054,.284);
        box(solid,silver,a,base+.19,b,.054,.331,.056);
        box(solid,0xd39d55,a,base+.363,b,.65,.143,.144,0,.395);
        box(solid,accent,a+.278,base+.478,b,.119,.18,.184,0,.395);
        box(solid,accent,x-side*.479,base+.042,b,.538,.085,.34);
        box(solid,warm,x-side*.479,base+.084,b,.224,.017,.12);
      }else if(support||home){
        // The welcome desk stores envelopes. Facilities has a matching
        // bank of metal drawers and a small inventory rack.
        for(let i=0;i<3;i++){
          const u=x+(i-1)*.681,d=b+side*.244;
          box(solid,support?silver:oak,u,.507,d,.637,.481,.035);
          box(solid,graphite,u,.631,d+side*.026,.267,.044,.035);
          box(solid,white,u,.476,d+side*.026,.173,.081,.032);
        }
        for(let i=0;i<3;i++){
          box(solid,i===2?accent:graphite,a,base+.044+i*.086,b,.484,.085,.326);
          box(solid,warm,a,base+.061+i*.086,b+side*.159,.383,.035,.024);
        }
        box(solid,graphite,x-side*.73,base+.081,b,.078,.162,.132);
        box(panel,accent,x-side*.73,base+.264,b,.487,.275,.061,0,0,2);
      }else{
        // A task lamp, a journal and reference volumes; only the project
        // assistant and graduate student have a second display.
        box(solid,accent,a,base+.036,b,.247,.071,.224);
        const height=1.352;
        box(solid,graphite,a,(height+base)*.5,b,.045,height-base,.045);
        box(solid,accent,a-side*.123,height,b,.438,.081,.173);
        box(light,warm,a-side*.123,height-.049,b,.405,.026,.145);
        if(research||t.idle==='study'){
          box(solid,graphite,x-side*.623,base+.041,b,.61,.082,.37);
          box(panel,accent,x-side*.623,base+.254,b,.608,.371,.05,0,0,2);
        }else{
          for(let i=0;i<3;i++)box(solid,[accent,chalk,0xb5623f][i],
            x-side*.628,base+.033+i*.064,b,.418,.065,.286,(i-1)*.136);
        }
        box(solid,chalk,x,base+.028,b,.542,.053,.387);
        box(solid,accent,x,base+.058,b,.013,.016,.322);
      }
    }
    // Two suspension rods carry the long downlight and its fascia.
    const height=observatory?3.26:3.516;
    for(const side of [-1,1]){
      box(solid,silver,x+side*1.002,(5.55+height)*.5,z,.026,5.55-height,.026);
      box(grain,wood,x+side*1.203,height,z,.073,.254,.697);
    }
    box(solid,accent,x,height,z,2.404,.233,.618);
    box(light,observatory?0xc8dafa:warm,x,height-.126,z,2.266,.038,.46);
  }

  function island({l,r,a,b,dining:table,target},sign){
    // Cover the missing floor only under that island, row by row. Do not
    // bridge diagonals or cut across doorways, even at irregular corners.
    const x=(r+l)/2/k,z=(a+b)/2/k;
    for(let row=a;row<=b;row++){
      for(let i=l;i<=r;){
        if(cells[row*w+i]!==2){i++;continue;}
        const start=i;
        while(i<=r&&cells[row*w+i]===2)i++;
        box(table?carpet:solid,table?0xb6a590:0x53616a,(i-1+start)/2/k,.011,row/k,(i-start)/k,.058,1/k,0,0,z);
      }
    }
    if(table)dining(x,z,(r-l+1)/k);
    else if(venue===8)localDesk(x,z,target);
    else desk(x,z,sign);
  }

  // Suspended above the main circulation axes. The seated reading lamps,
  // atrium installation and service canopy all have different scales.
  function mobile(x,z){
    if(venue===1){
      // Paired paper leaves, on slender bronze hangers above the promenade.
      for(let j=0;j<23;j++){
        const a=x+(j-11)*.566,angle=.39*Math.sin(j*.283);
        const centre=4.13+.3*Math.cos(j*.42);
        for(const sign of [-1,1]){
          const pivot=z+sign*1.04;
          box(solid,j%5===1?highlight:j%5===3?accent:chalk,a,centre,pivot,.441,.137,2.02,angle,sign*.21);
          box(light,warm,a,centre-.085,pivot,.321,.028,1.973,angle,sign*.21);
          box(solid,0x504841,a,centre+(5.48-centre)/2,pivot,.018,5.48-centre,.018);
        }
      }
    }else if(venue===2||venue===4){
      // Ring segments are tangent to each ellipse, with no dynamic meshes.
      for(let j=0;j<3;j++){
        const radius=1.527+j*1.165,steps=20+j*8;
        for(let i=0;i<steps;i++){
          const t=i/steps*Math.PI*2,sn=Math.sin(t),cs=Math.cos(t);
          const a=x+radius*sn,b=z+radius*cs;
          const y=3.86+.31*j+.216*Math.sin(t*2+j),span=2*radius*Math.tan(Math.PI/steps);
          box(solid,j===1?accent:graphite,a,y,b,span+.017,.156,.19,t);
          box(light,j===1?highlight:white,a,y-.086,b,span+.018,.026,.153,t);
          if(i%4===0)box(solid,silver,a,(y+5.5)*.5,b,.018,5.5-y,.018);
        }
      }
    }else{
      for(let j=-6;j<=6;j++){
        const a=x+j*1.294;
        box(solid,white,a,4.527,z,.18,.14,5.212);
        box(light,white,a,4.45,z,.126,.031,5.12);
        for(const side of [-1,1])box(solid,silver,a,5.018,z+side*2.012,.025,1.034,.025);
      }
    }
  }
  function exhibition(x,z,alongX,choice){
    // A double-sided exhibition banner. Rail and end caps touch the soffit,
    // and the bottom is above all playable eyes and sign clearances.
    const put=(r,color,a,y,b,w,h,d,variant=0)=>box(r,color,
      x+(alongX?b:a),y,z+(alongX?a:b),alongX?d:w,h,alongX?w:d,0,0,variant);
    put(poster,highlight,0,3.617,0,2.227,1.59,.102,choice);
    for(const side of [-1,1]){
      put(solid,graphite,0,3.617+side*.806,0,2.31,.056,.144);
      put(solid,silver,side*.889,4.936,0,.03,1.1,.035);
    }
    put(light,warm,0,2.774,0,2.263,.031,.077);
  }

  function visitorWalk(){
    // The entrance steelwork is echoed in five shallow arch ribs, suspended
    // above the north-south route. No additional columns in the walk grid.
    const x=29.84;
    for(let j=0;j<5;j++){
      const z=8.21+j*4.56;
      for(let i=0;i<18;i++){
        const t=Math.PI*(i+.5)/18,cs=Math.cos(t),sn=Math.sin(t);
        const a=x+5.164*cs,y=2.978+1.896*sn,angle=Math.atan2(-1.896*cs,5.164*sn);
        const length=2*Math.sin(Math.PI/36)*Math.hypot(5.164*sn,1.896*cs);
        box(solid,0x425058,a,y,z,length+.063,.193,.305,0,angle);
        box(light,warm,a,y-.026,z+.151,length+.037,.083,.03,0,angle);
      }
      for(const side of [-1,1]){
        box(solid,graphite,x+side*5.14,4.233,z,.078,2.571,.213);
        if(j%2===0)exhibition(x+side*6.654,z,false,j/2);
      }
    }
    for(let i=-8;i<=8;i++){
      const a=x+i*.681;
      box(solid,i%4===0?silver:chalk,a,5.038,17.33,.118,.172,21.11);
    }
  }

  function projectors(){
    for(const [x,z,sign] of [[91.36,68.84,-1],[99.7,69.47,-1],[64.43,24.92,1],[75.7,24.92,1]]){
      box(solid,graphite,x,4.886,z,.082,1.338,.084);
      box(solid,silver,x,4.215,z,.461,.043,.431);
      box(solid,0x21272a,x,4.029,z,.827,.346,.664);
      box(solid,graphite,x+.153,4.038,z+sign*.364,.225,.211,.14);
      box(light,0xccf1ff,x+.153,4.038,z+sign*.44,.151,.143,.029);
      for(const side of [-1,1]){
        box(grain,oak,x+side*1.995,4.931,z,.476,.329,7.51);
        box(light,white,x+side*1.995,4.757,z,.121,.038,7.323);
      }
    }
    for(const x of [16,28,40,52])for(const side of [-1,1]){
      exhibition(x,24.1+side*4.672,true,((x-16)/12+(side>0?1:0))%3);
      box(grain,oak,x,4.679,24.1+side*3.1,10.78,.222,.346);
      box(light,warm,x,4.55,24.1+side*3.1,10.62,.042,.167);
    }
  }

  function promenade(){
    if(venue===1){
      for(const a of [42,79,104])for(const side of [-1,1])
        exhibition(a,25.5+side*4.086,true,(a+(side>0?1:2))%3);
      for(const side of [-1,1]){
        box(grain,walnut,61.5,4.845,25.5+side*3.41,94,.316,.17);
        box(light,warm,61.5,4.672,25.5+side*3.41,93.97,.041,.121);
      }
    }else if(venue===2){
      // Show the entrance route inside the long north-south arrival court.
      for(const side of [-1,1]){
        const x=115.2+side*5.56;
        for(let i=0;i<5;i++){
          const z=50.5-i*8.3;
          exhibition(x,z,false,(i+(side>0?0:1))%3+1);
          for(let j=-2;j<=2;j++)box(solid,j===0?accent:0xa7c4cc,
            x+j*.264,4.84,z,.097,.347,7.29);
          box(light,0xeaeeff,x-side*.881,4.698,z,.139,.073,7.56);
        }
      }
    }else if(venue===3){
      // Warm oak rafts centre each dining group without filling the aisles.
      for(const x of [48.8,60.3,71.8]){
        for(let i=-5;i<=5;i++)box(grain,i%2?oak:0xbd7843,x,4.63,17.117+i*.374,8.978,.331,.133);
        for(const side of [-1,1])box(light,warm,x,4.438,17.117+side*1.498,8.978,.051,.094);
      }
    }else if(venue===4){
      for(let i=0;i<4;i++)for(const side of [-1,1])
        exhibition(56+side*6.67,37-i*7.71,false,4+(i+(side>0?0:1))%3);
    }else if(venue===5)visitorWalk();
    else if(venue===6){
      for(let i=0;i<5;i++){
        const z=13.5+i*12;
        for(const offset of [-1,1]){
          const x=26.81+offset*4.32;
          box(solid,white,x,4.29,z,.14,.129,11.682);
          box(light,white,x,4.214,z,.122,.036,11.668);
          for(const end of [-1,1])box(solid,silver,x,4.935,z+end*4.66,.026,1.218,.026);
          if(i%2===0)exhibition(x+offset*1.65,z,false,i/2);
        }
      }
    }else projectors();
  }
  function finish(){
    const sign=labels.length;
    if(venue!==8&&groups.some(g=>!g.dining))labels.push([cn,abbr,en]);
    for(const g of groups)island(g,sign);
    displays.finish();
    if(venue===8)return;
    promenade();
    // Map metres, not campus coordinates. Use the existing approach axes.
    const places=venue===1?[[93,25.5],[61,25.5],[30,25.5]]:
      venue===2?[[115.2,42],[138,22],[24,36]]:
      venue===3?[[34,26],[69,26]]:venue===4?[[56,30],[41,15]]:[];
    for(const [x,z] of places)if(open(x,z))mobile(x,z);
  }
  return {wall,finish,venue,lining};
}

// Keep the original shell program for other buildings. All featured venues
// share the following program, independent of quality, language or season.
export const art118Shader=`
uniform float venue;
flat varying vec3 finish118;
${displayShader118}
vec3 floor118(vec2 q,float bath,float shade,float grit,vec2 reflected,float amount){
 float dark=max(night,stars);
 vec2 grid=q*vec2(1.,1.23);
 float tint=hash(floor(grid));
 vec3 stone=mix(vec3(.843,.836,.799),vec3(.928,.926,.917),tint*.57);
 if(venue==2.)stone=mix(stone,vec3(.565,.611,.675),.32);
 stone-=.086*max(line(grid.x,1.,.0021),line(grid.y,1.,.0026));
 float mat=0.;
 if(venue==1.){
   // A glazed reading hall with carpet islands and perimeter circulation.
   vec2 cell=q*.824+vec2(.87,.3);
   float row=hash(floor(cell));
   vec2 u=fract(cell);
   float diag=abs(u.y-mix(u.x,1.-u.x,step(.5,row)));
   float split=smoothstep(.476,.513,diag);
   vec3 yarn=mix(vec3(.222,.572,.673),vec3(.617,.723,.748),row);
   yarn=mix(yarn,vec3(.24,.38,.482),split*.59);
   if(row>.95)yarn=mix(yarn,vec3(.7,.755,.39),.68*split);
   float lane=abs(q.y-25.56);
   mat=smoothstep(2.52,2.562,lane)*(1.-smoothstep(97.2,97.27,q.x));
   mat*=1.-smoothstep(4.96,5.03,abs(mod(q.x-1.3,13.6)-6.8));
   stone=mix(stone,yarn,mat*.88);
   // Recessed brass strips and pools of light below the folding leaves.
   float strip=smoothstep(2.465,2.49,lane)*(1.-smoothstep(2.792,2.824,lane));
   stone=mix(stone,vec3(.145,.327,.336),strip*.85);
   stone=mix(stone,vec3(.92,.657,.342),line(lane-2.526,28.,.023));
   float well=abs(mod(q.x-1.,31.)-15.5);
   float sun=smoothstep(5.,8.5,well)*(1.-smoothstep(1.7,3.7,lane));
   stone+=vec3(.122,.093,.053)*sun;
   stone-=vec3(.074,.064,.044)*smoothstep(2.84,3.47,lane)*(1.-smoothstep(4.,5.8,lane));
 }else if(venue==2.){
   vec2 hub=q-vec2(115.2,42.);
   float aisle=abs(hub.x);
   float radius=length(hub);
   float strip=smoothstep(2.6,2.642,aisle)*(1.-smoothstep(3.55,3.597,aisle));
   float rim=line(aisle-2.72,40.,.043);
   stone=mix(stone,vec3(.142,.296,.36),.84*strip);
   stone=mix(stone,vec3(.163,.682,.711),rim);
   float landing=1.-smoothstep(5.49,5.54,radius);
   float face=atan(hub.y,hub.x);
   float dial=abs(fract(face*7.63944)-.5);
   float spokes=step(dial,.055)*smoothstep(3.84,3.95,radius)*(1.-smoothstep(4.51,4.54,radius));
   float rings=max(line(radius-4.84,9.,.053),line(radius-3.21,9.,.039));
   vec3 inset=mix(vec3(.153,.244,.297),vec3(.248,.455,.51),.5+.5*cos(radius*1.913+face*3.));
   vec2 motif=abs(hub);
   float leaf=abs(length(motif-vec2(1.18,.21))-1.001);
   inset=mix(inset,vec3(.713,.861,.827),max(spokes,max(rings,1.-smoothstep(.03,.062,leaf))));
   stone=mix(stone,inset,landing*.887);
   float carpet=smoothstep(5.7,6.777,aisle)*(1.-smoothstep(17.16,17.244,aisle));
   stone=mix(stone,mix(vec3(.248,.277,.323),vec3(.298,.442,.537),tint),carpet*.6);
   float exhibit=abs(q.y-34.63);
   float path=smoothstep(21.,31.,abs(hub.x))*(1.-smoothstep(83.,91.,abs(hub.x)));
   float border=smoothstep(4.03,4.06,exhibit)*(1.-smoothstep(4.95,4.98,exhibit));
   float seam=line(exhibit-3.847,80.,.043);
   float tick=step(.083,fract(q.x*1.322))*.46+.346;
   stone=mix(stone,vec3(.088,.265,.357),path*border*tick);
   stone=mix(stone,vec3(.117,.639,.644),seam*path);
   stone+=vec3(.057,.057,.039)*path*(1.-smoothstep(1.7,5.21,exhibit));
 }else if(venue==3.){
   float aisle=abs(q.y-17.2);
   mat=smoothstep(40.75,40.82,q.x)*(1.-smoothstep(79.6,79.67,q.x))*(1.-smoothstep(3.6,3.68,aisle));
   stone=mix(stone,vec3(.674,.625,.571),.88*mat);
 }else if(venue==4.){
   float disk=length(q-vec2(56.,30.));
   stone=mix(stone,vec3(.384,.233,.272),.28*(1.-smoothstep(4.8,4.86,disk)));
   float edge=1.-smoothstep(5.19,5.283,disk);
   float radial=atan(q.y-30.,q.x-56.);
   float pleat=.5+.5*sin(radial*24.);
   stone=mix(stone,mix(vec3(.408,.173,.248),vec3(.698,.293,.242),pleat),edge*.787);
   stone=mix(stone,vec3(.95,.68,.35),max(line(disk-4.85,32.,.037),line(disk-4.61,32.,.036)));
   float stripe=abs(q.x-56.);
   stone=mix(stone,vec3(.476,.302,.268),.48*line(stripe-3.41,26.,.119));
 }else if(venue==5.){
   float path=abs(q.x-29.84);
   float bank=smoothstep(3.98,4.02,path)*(1.-smoothstep(4.74,4.78,path));
   stone=mix(stone,vec3(.123,.362,.397)+tint*.045,bank);
   stone=mix(stone,vec3(.828,.635,.333),line(path-4.22,74.,.034));
   vec2 hub=q-vec2(29.84,17.33);
   float r=length(hub),marks=abs(fract(atan(hub.y,hub.x)*5.092958)-.5);
   float compass=smoothstep(2.21,2.24,r)*(1.-smoothstep(2.77,2.8,r));
   float spoke=step(marks,.062);
   stone=mix(stone,mix(vec3(.103,.335,.389),vec3(.83,.647,.324),spoke),.89*compass);
   float tip=abs(hub.x)+.29*abs(hub.y);
   stone=mix(stone,hub.x<0.?vec3(.229,.428,.437):vec3(.883,.62,.273),1.-smoothstep(.54,.555,tip));
   float sun=abs(mod(q.x+.39*q.y,.681)-.341);
   stone-=vec3(.079,.074,.067)*(1.-smoothstep(4.15,5.17,path))*(1.-smoothstep(.031,.109,sun));
 }else if(venue==6.){
   vec2 tile=q*vec2(1.47,.796);
   float nap=hash(floor(tile));
   vec3 yarn=mix(vec3(.481,.483,.47),vec3(.671,.692,.703),.72*nap);
   float stripe=hash(floor(tile*vec2(3.,1.)));
   if(stripe>.824)yarn=mix(yarn,mix(vec3(.324,.396,.203),vec3(.647,.679,.292),nap),.81);
   yarn+=sin(391.*q.y)*.014;
   float aisle=abs(q.x-26.81);
   mat=smoothstep(2.754,2.789,aisle);
   stone=mix(stone,yarn,mat);
   stone=mix(stone,vec3(.273,.342,.295),line(aisle-2.617,60.,.069));
 }else if(venue==7.){
   vec2 landing=abs(q-vec2(95.489,65.714));
   vec2 group=abs(q-vec2(69.45,27.67));
   float zone=min(max(landing.x*.541,landing.y),max(group.x*.541,group.y));
   mat=1.-smoothstep(7.21,7.246,zone);
   stone=mix(stone,mix(vec3(.215,.257,.312),vec3(.36,.412,.483),tint*.68),mat);
   stone=mix(stone,vec3(.966,.713,.408),line(zone-6.85,181.,.043));
   float aisle=min(abs(q.y-24.1),abs(q.y-164.76));
   float runner=smoothstep(2.32,2.351,aisle)*(1.-smoothstep(3.48,3.513,aisle));
   stone=mix(stone,vec3(.176,.254,.318),runner*.89);
   stone=mix(stone,vec3(.892,.678,.375),line(aisle-2.641,181.,.043));
   vec2 gallery=vec2(q.x-96.26-(q.y-79.18)*.0905,q.y-109.21);
   float lane=abs(gallery.x);
   float lengthwise=1.-smoothstep(37.18,41.19,abs(gallery.y));
   float band=smoothstep(3.03,3.078,lane)*(1.-smoothstep(4.124,4.187,lane));
   float rim=max(line(lane-3.241,156.,.084),line(lane-3.901,156.,.039));
   vec3 inlay=mix(vec3(.162,.235,.293),vec3(.37,.276,.165),tint*.48);
   stone=mix(stone,mix(inlay,vec3(.894,.699,.452),rim),band*lengthwise);
   mat=max(mat,smoothstep(4.53,4.59,lane)*(1.-smoothstep(10.97,11.02,lane))*lengthwise);
   stone=mix(stone,vec3(.388,.417,.451)+.096*tint,mat*lengthwise*.831);
 }
 float facing=venue==1.?49.52-q.y:q.y-1.2;
 float sun=1.-smoothstep(1.,16.,abs(facing));
 float strip=abs(mod(q.x+.62*q.y,1.56)-.78);
 float beam=smoothstep(.034,.18,strip)*sun*(1.-dark);
 vec2 luminous=abs(mod(reflected+vec2(4.,3.),vec2(8.,6.))-vec2(4.,3.));
 float softness=min(1.,fwidth(luminous.y)*1.6);
 float reflection=(1.-smoothstep(1.48,2.33,luminous.x))*(1.-smoothstep(.077,.32+softness,luminous.y));
 float gleam=(1.-.88*mat)*amount*(.114*lightAt(reflected)+.032*bath+.14*reflection);
 vec3 c=stone*(.43+.371*shade+.187*bath)+grit*.029;
 c+=vec3(1.,.935,.81)*(.242*beam+.056*bath+gleam);
 c*=mix(vec3(.881,.912,.98),vec3(1.,.99,.977),smoothstep(.09,.96,bath+beam));
 // Soft footprints of the pendant groups and the player's contact shadow.
 vec2 under=q-player;c*=1.-.44*exp(-dot(under,under)*6.5);
 return c;
}

vec3 garden118(float u,float height,vec3 direction){
 // Shallow parallax separates the near hedge, garden and quadrangle. The
 // interior map has no outdoor geometry at its local coordinates.
 float nightfall=max(night,stars);
 float x=u+direction.x*8.,y=height+direction.y*8.;
 float distant=u+direction.x*16.;
 float horizon=height+direction.y*16.;
 float roof=4.9+2.84*hash(vec2(floor(distant/26.),27.));
 vec3 sky=mix(vec3(.681,.813,.925),vec3(.965,.978,.985),1.-smoothstep(2.,12.,horizon));
 sky=mix(sky,vec3(.065,.132,.263),nightfall);
 vec2 block=vec2(distant/2.84,horizon/3.91);
 float win=hash(floor(block));
 vec3 glazing=mix(vec3(.398,.574,.643),vec3(.716,.842,.902),win);
 glazing=mix(glazing,mix(vec3(.093,.178,.267),vec3(.964,.773,.462),step(.787,win)),nightfall);
 float rail=max(line(block.x,1.,.023),line(block.y,1.,.068));
 vec3 horizonWall=mix(glazing,mix(vec3(.894,.889,.86),vec3(.192,.24,.29),nightfall),rail);
 sky=mix(horizonWall,sky,smoothstep(roof-.13,roof+.21,horizon));
 float turf=1.-smoothstep(-.18,.39,y);
 sky=mix(sky,vec3(.596,.712,.447)*(1.-nightfall*.763),turf);
 vec2 canopy=vec2(x,y*.83);
 float tree=floor((x+2.)/4.6);
 float seed=hash(vec2(tree,17.));
 float centre=mod(x+2.,4.6)-1.76-seed;
 float branch=abs(centre+.16*sin(y*.826));
 vec2 leaf=floor(canopy*9.);
 float spot=.49*hash(floor(canopy*3.))+.338*hash(leaf)+.172*hash(floor(canopy*24.));
 float farView=1.-smoothstep(.028,.183,max(fwidth(x),fwidth(y)));
 spot=mix(.49,spot,farView);
 float crown=length(vec2(centre*.83,y*.78-2.75-seed));
 float hedge=1.-smoothstep(.47,.63,height+direction.y*1.7-spot*.41);
 float treeTop=1.-smoothstep(1.02+seed*.43,1.69+seed*.35,crown+spot*.56);
 vec3 green=mix(vec3(.202,.397,.254),vec3(.73,.828,.376),spot);
 float trunk=(1.-smoothstep(.03,.091,branch))*(1.-smoothstep(3.,4.2,y));
 sky=mix(sky,vec3(.29,.235,.182)*(1.-nightfall*.79),trunk);
 sky=mix(sky,green*(1.-nightfall*.759),max(hedge,treeTop*.703));
 return sky;
}

vec3 art118(float y,float bath,float d){
 bool side=box.x<box.z;
 float u=side?local.z:local.x,span=max(box.x,box.z);
 float along=side?P.z:P.x;
 float front=side?N.x:N.z;
 vec3 V=normalize(cameraPosition-P);
 vec3 c=finish118;
 float objectLight=.8+.1*bath+.08*N.y-.054*N.x+.032*N.z;
 objectLight*=.76+.24*smoothstep(.04,.52,y);
 float rim=pow(1.-abs(dot(V,N)),3.);
 if(role>=19.)return display118(c,objectLight,u,along,front,span,rim);
 if(role==10.){
   float grain=21.*along+.847*sin(3.2*along+y*2.1);
   c*=.956+.058*sin(grain)+.042*sin(3.*grain);
   c-=line(along,.286,.003)*.079;
 }else if(role==11.){
   return c*1.045;
 }else if(role==12.){
   // A few loose copies are separate, tilted volumes. Larger instances
   // resolve adjacent editions in groups of four to eight variable widths.
   bool loose=label<0.;
   if(loose&&abs(local.z)<.499)return vec3(.732,.638,.469)*objectLight;
   if(!loose&&abs(front)<.5)return vec3(.272,.181,.142)*objectLight;
   float v=(local.y+.5)*box.y;
   float row=(u+.5)*span/.518+label*.711;
   float set=hash(vec2(floor(row),label));
   float rate=4.+floor(set*5.);
   float index=loose?local.x+.5:fract(row)*rate;
   float key=hash(vec2(floor(index),set*73.));
   float edition=set>.72?set:key;
   float top=loose?box.y:.232+edition*.134;
   float edge=abs(fract(index)-.5);
   if(!loose){
     vec3 blue=mix(vec3(.068,.224,.307),vec3(.216,.621,.622),edition*2.);
     vec3 red=mix(vec3(.554,.172,.123),vec3(.999,.61,.233),edition*2.-1.);
     c=edition<.5?blue:red;
     c=mix(c,vec3(.913,.802,.618),step(.67,fract(edition*9.))*.88);
     c*=.86+.21*key;
   }
   // A spine title, brass rules on matched sets, lower catalogue stickers.
   float band=step(.68,set)*max(line(v-top+.024,.48,.008),line(v-.116,.48,.004));
   float title=step(edge,.281)*step(abs(v-top*.695),.038)*line(v,.019,.004);
   c=mix(c,vec3(1.,.801,.419),max(.81*band,.74*title));
   float mark=abs(v-.054-.015*key);
   float sticker=step(mark,.028)*step(.205,key)*step(edge,.413);
   c=mix(c,vec3(.96,.936,.861)-.25*line(mark,.013,.002),.88*sticker);
   c*=1.-.45*smoothstep(.21,.51,edge);
   c*=.63+.37*smoothstep(.0,.046,v);
   vec3 cover=mix(vec3(.188,.289,.323),vec3(.641,.442,.285),set);
   c=mix(c,cover,.86*smoothstep(.79,1.93,fwidth(row)*rate));
   if(!loose)c=mix(c,vec3(.176,.104,.055),smoothstep(top-.006,top+.006,v));
 }else if(role==13.&&abs(front)>.5){
   vec3 ray=vec3(side?-V.z:-V.x,-V.y,abs(dot(V,N)));
   ray.xy/=max(.32,ray.z);
   vec3 view=garden118(along,y,ray);
   float streak=.058*sin(3.3*ray.x+2.5*ray.y);
   return mix(view,vec3(.619,.768,.848),.094+.226*rim)+streak;
 }else if(role==14.){
   vec2 q=vec2(along/.135+label,y/.44);
   float seed=hash(floor(q));
   c=mix(vec3(.807,.247,.103),vec3(1.,.707,.182),seed);
   c=mix(c,vec3(.93,.818,.619),.57*max(line(q.x,1.,.019),line(q.y,1.,.009)));
   c+=.12*rim;
 }else if(role==15.){
   vec2 st=vec2(u*sign(front)+.5,local.y+.5);
   if(abs(front)<.5||min(min(st.x,1.-st.x),min(st.y,1.-st.y))<.045)return vec3(.073,.093,.128);
   if(label==1.){
     float beam=1.-smoothstep(.021,.057,abs(st.y-.72));
     float model=step(abs(st.x-.54),.123+.035*sin(27.*st.y))*step(st.y,.558)*step(.168,st.y);
     return mix(c*(.153+beam*.633+.18*st.y),vec3(.782,.941,.85),.83*model);
   }
   if(label==3.){
     float plate=length((st-vec2(.703,.54))*vec2(1.7,1.));
     vec3 paint=mix(vec3(1.,.917,.773),vec3(.96,.529,.101),step(plate,.23));
     paint=mix(paint,vec3(.585,.15,.037),step(plate,.167));
     float menu=step(st.x,.433)*step(.114,st.x)*step(.25,st.y)*step(st.y,.791)*line(st.y,.112,.011);
     return mix(paint,vec3(.482,.23,.174),menu);
   }
   vec2 chart=st*vec2(15.,7.);
   float signal=.51+.19*sin(st.x*9.1)+.092*sin(st.x*27.);
   float linework=max(line(chart.x,1.,.019),line(chart.y,1.,.019));
   float arc=1.-smoothstep(.013,.024,abs(st.y-signal));
   return mix(vec3(.042,.126,.174)+linework*.074,vec3(.37,.933,.902),arc)+rim*.134;
 }else if(role==16.){
   c*=.784+.189*sin(along*18.)+.082*cos(along*36.);
 }else if(role==17.){
   // Original screen prints: hills at dusk, silk ribbons and wireframe orbits.
   if(abs(front)<.5)return vec3(.137,.211,.245);
   vec2 st=vec2(u*sign(front),local.y);
   vec2 m=st*vec2(span/box.y,1.);
   float edge=max(abs(st.x),abs(st.y));
   if(edge>.479)return vec3(.105,.165,.201);
   float palette=mod(label,3.);
   vec3 base=label>=4.?vec3(.305,.095,.171):vec3(.042,.226,.292);
   vec3 paper=vec3(.952,.846,.661);
   float hairline=1.-smoothstep(.004,.013,abs(edge-.444));
   if(palette==0.){
     float hill=.103*sin(m.x*5.+.21)+.044*cos(m.x*13.);
     float disc=length(m-vec2(.207,.093));
     c=mix(paper,vec3(.877,.372,.207),1.-smoothstep(.169,.18,disc));
     c=mix(c,base+.24,1.-smoothstep(hill-.016,hill+.005,m.y));
     c=mix(c,base,1.-smoothstep(-.142-.125*hill,-.131-.125*hill,m.y));
     c+=.074*line(m.y,.045,.003)*step(m.y,-.148);
   }else if(palette==1.){
     float ribbon=.135*sin(3.8*m.x+3.6*m.y);
     float wave=m.y+ribbon+.075*cos(8.*m.x);
     c=mix(base,vec3(.813,.315,.161),.48+.42*m.x);
     if(abs(wave)<.213)c=mix(c,paper,.22+.62*line(wave,.029,.005));
   }else{
     float r=length(m*vec2(.59,1.26));
     c=mix(base,c,.5*(1.-smoothstep(.146,.392,r)));
     c=mix(c,paper,.86*line(r,.088,.004));
     c+=vec3(.65,.336,.076)*(1.-smoothstep(.062,.081,length(m-vec2(.218,.12))));
   }
   return mix(c,paper,hairline*.86);
 }else if(role==18.){
   // The floor cap is generated one strip per occupied map row. Their
   // continuous contact shadows line up with the two rows of chair feet.
   float across=local.x*box.x,aisle=abs(P.z-label);
   float dx=abs(mod(across+.674,1.348)-.674)-.186;
   vec2 pad=vec2(dx,aisle-1.116);
   float legs=exp(-dot(pad,pad)*17.)*(1.-smoothstep(3.,3.45,abs(across)));
   c*=.69+.31*smoothstep(.11,1.27,aisle)-.53*legs;
   c+=.025*(hash(floor(P.xz*162.))-.5);
 }
 return c*objectLight+.039*rim;
}
`;
