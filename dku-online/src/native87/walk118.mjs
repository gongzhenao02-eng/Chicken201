// The stops are ordinary entrances and existing activities. No forced time
// change, scene script, puzzle state or new field in a player's save.
export const invitations=Object.freeze([
 ['visitor-center','访客中心','Visitor Center','在沙盘上认出校园的轮廓。','Trace the campus outline on the relief map.'],
 ['academic-building','学术楼','Academic Building','抬头看天窗，在楼层图找两面新画墙。','Look up at the skylight. Find two art walls on the floor map.'],
 ['innovation-building','创新楼','Innovation Building','去工作台看看还没装订的样张。','Look for loose proofs by the workbench.'],
 ['library','图书馆','Library','从书架间走到窗前，挑一个靠光的位置。','Follow the stacks to a seat in the light.'],
 ['community-center-w','社区中心西楼','Community Center West','绕过长桌，看看窗影落在哪里。','Walk around the long tables into the window light.'],
 ['community-center-e','社区中心东楼','Community Center East','走到帷幕前，抬头看看舞台灯。','Look up at the stage lights by the curtain.'],
 ['conference-center','会议中心','Conference Center','沿会场走廊，留意下一扇门里的光。','Follow the light from one meeting room to the next.'],
 ['sports-complex','综合体育馆','Sports Complex','从主场上环廊，再去找泳池尽头的蓝色波纹。','Climb to the track, then find the blue waves beyond the pool.'],
 ['water-pavilion','湖心亭','Water Pavilion','站在拱间看水面。','Look across the water between the arches.'],
 ['residence-15a-102','A 栋 · 邮局','A · Amberleaf Post','回头看看出口两边的信箱。','Turn around for the mailboxes by the door.','A'],
 ['residence-15b-102','B 栋 · 水族馆','B · Tideglass Aquarium','跟着鱼群投下的光走。','Follow the ripples under the shoal.','B'],
 ['gallery-15f','F 栋 · 画廊','F · Nocturne Gallery','一条走廊，两次天黑。别错过西翼的红门。','Walk into dusk. Watch for the red doors to the west wing.','F']
].map(Object.freeze));

// Gate all transitions behind exactly the same solo restrictions as a direct
// visit. The AB loader and private rooms continue to own their own arrivals.
export function visit118(row,host){
 const {s,j}=host;
 if(!invitations.includes(row)||!host.allowed())return 'busy';
 const [scene,,,,,letter]=row;
 if(s.scene===scene){host.stop();return 'here';}
 const inAB=!!s.ab?.active();
 if(scene==='academic-building'){
   if(!s.ab)return 'closed';
   host.ab();return 'ab';
 }
 if(letter||scene==='sports-complex'){
   if(inAB)return 'leave';
   if(letter)host.residence(letter);else host.sports();
   return 'private';
 }
 const d=s.data.scenes[scene]?.doors.map(id=>s.doors[id]).find(d=>d?.active&&d.scene===scene&&s.clear(d.inside.x,d.inside.y,scene));
 if(!d)return 'closed';
 s.travel.reset();
 s.dorm?.guide('');
 Object.assign(s,{scene,x:d.inside.x,y:d.inside.y,last:d.id,lock:d.id,portal:false,
   returnVia:null,seatTarget:null,pair29:false,demo:'',loopJump:true,facing:[-d.dx,-d.dy]});
 if(j.marker===d.id)j.marker='';
 host.arrive(d.id,inAB);
 host.stop();
 return 'public';
}

export function itinerary118(root,s,say,travel){
 const details=document.createElement('details');
 const summary=document.createElement('summary');
 const title=document.createElement('span'),index=document.createElement('span');
 title.textContent=say('室内漫游','Indoor walks');
 const current=invitations.findIndex(r=>r[0]===s.scene);
 const number=i=>String(i+1).padStart(2,'0');
 index.textContent=current>=0?number(current)+' / 12':say('12 站','12 stops');
 summary.append(title,index);
 const tip=document.createElement('p');
 tip.setAttribute('role','status');
 const prompt=say('选一站直接前往。漫游中按 Shift + B 回到这里。','Choose a stop to visit. Press Shift + B to return here.');
 tip.textContent=prompt;
 const grid=document.createElement('div');grid.className='destinations';
 const buttons=[];
 for(const [i,row] of invitations.entries()){
   const b=document.createElement('button'),num=document.createElement('span');
   b.type='button';b.dataset.visit=row[0];num.textContent=number(i);
   const place=document.createElement('span'),note=document.createElement('small');
   place.textContent=say(row[1],row[2]);note.textContent=say(row[3],row[4]);place.append(note);
   if(i===current){
     b.setAttribute('aria-current','location');
     b.title=say('回到当前位置','Resume here');
     num.textContent='●';
   }
   b.append(num,place);
   b.onclick=()=>{
     const result=travel(row);
     const msg=result==='busy'?say('请先结束当前活动。','Finish your current activity first.'):
       result==='leave'?say('请先走出学术楼，或前往另一座公共建筑。','Leave the Academic Building or visit a public hall first.'):
       result==='closed'?say('入口暂不可用，请换一站。','This entrance is unavailable. Choose another stop.'):prompt;
     tip.textContent=msg;
     if(msg!==prompt)tip.scrollIntoView({block:'nearest'});
   };
   buttons.push(b);grid.append(b);
 }
 details.append(summary,tip,grid);root.append(details);
 details.ontoggle=()=>{
   if(details.open&&!root.getRootNode().host?.hasAttribute('data-album118'))summary.scrollIntoView({block:'start'});
 };
 return {open(){
   details.open=true;
   requestAnimationFrame(()=>{
     if(!details.isConnected)return;
     const next=buttons[(current+1)%buttons.length];
     next.focus({preventScroll:true});
     next.scrollIntoView({block:current<0?'nearest':'center'});
   });
 }};
}
export const trailSkin118=`
 details{border-top:1px solid #fff3;background:#0002;font-size:.9rem}
 summary{display:flex;gap:14px;align-items:center;padding:13px 18px;cursor:pointer;list-style:none;scroll-margin-top:12px}
 summary::-webkit-details-marker{display:none}
 summary span+span{margin-inline-start:auto;color:var(--sun);font-size:.81rem;font-variant-numeric:tabular-nums}
 summary::after{content:"";width:7px;height:7px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);margin-top:-4px}
 details[open] summary::after{transform:rotate(225deg);margin-top:3px}
 summary:hover{background:#fff1}
 details p{margin:0 17px 10px;color:var(--sun);font-size:.78rem;line-height:1.55}
 .destinations{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;padding:0 6px 7px}
 .destinations button{position:relative;width:auto;height:auto;min-height:72px;grid-template-columns:auto minmax(0,1fr);gap:11px;text-align:start;border-radius:9px;padding:11px;align-items:baseline;justify-items:start;overflow-wrap:anywhere}
 .destinations button[aria-current]{background:#fff1}
 .destinations button[aria-current] span:first-child{color:var(--sun)}
 .destinations button span:first-child{font:italic 17px Georgia,serif;color:var(--sun)}
 .destinations button span+span{font-weight:600}
 .destinations small{display:block;margin-top:3px;line-height:1.44;font-size:.76rem;font-weight:400;color:#ffffffc9}
 @container(min-width:760px){
   :host([data-album118]) .destinations button{min-height:61px;padding:7px 10px;gap:9px}
   :host([data-album118]) .destinations small{line-height:1.33}
 }
 @container(max-width:494px){.destinations{grid-template-columns:minmax(0,1fr)}.destinations button{min-height:62px}}
`;
