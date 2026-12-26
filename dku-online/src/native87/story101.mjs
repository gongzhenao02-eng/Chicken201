import {identities} from './names110.mjs';
// Stories share their choices, unlocks and endings with the journal. Only
// physical-room steps and the ordinary train line need a separate entry.
const letters='ABCDEFGH';
const steps=/^rooms101\/([0-3]{5}0[0-3]{2})\/([0-5])$/;
const spots={
 A:[['退件台','Returns'],['灯箱','Light box'],['银杏邮槽','Ginkgo chute'],[identities.A.keeper+' · 老邵',identities.A.keeper]],
 B:[['搪瓷杯','Enamel mug'],['铜闸','Brass valves'],['倒影亭','Pavilion reflection'],[identities.B.keeper+' · 阿潜',identities.B.keeper]],
 C:[['第九排座椅','Row nine'],['放映机','Projector'],['七秒银幕','Seven seconds'],[identities.C.keeper+' · 孟姐',identities.C.keeper]],
 D:[['黄铜手柄','Brass lever'],['微缩钟楼','Clock model'],['十一秒钟面','Clock face'],[identities.D.keeper+' · 陆师傅',identities.D.keeper]],
 E:[['双碗托盘','Noodle tray'],['旧电脑与橘猫','Laptop and cat'],['出餐口','Serving hatch'],[identities.E.keeper+' · 梅姨',identities.E.keeper]],
 G:[['排球机','Volleyball cabinet'],['G-00','G-00'],['观赛屏','Scoreboard'],[identities.G.keeper+' · 小唐',identities.G.keeper]],
 H:[['售票机','Ticket machine'],['一号车窗座','Car 01 · Window'],['翻页牌','Departure board'],[identities.H.keeper+' · 小纪',identities.H.keeper]]
};
const lines=[
 ['春','Spring','雨落在樱树上。隔着一层玻璃，很难分清哪一滴在往上走。','Rain falls through the cherry tree. One drop appears to climb up the window.','#81707f','#edc9bd'],
 ['夏','Summer','球场的灯刚亮。最后一排看台上还摊着两件没收的球衣。','The court lights come on. Two jerseys lie across the back row.','#27605c','#a3debb'],
 ['秋','Autumn','树叶落在站名上。风掀起一角，露出右边那个字。','A leaf lifts from the station sign, revealing the last letter.','#986643','#ecd893'],
 ['冬','Winter','雾里有两串路灯。去年拍的那张校园照，也在同一个位置失焦。','Twin rows of lights blur at exactly the spot they did in last winter’s photograph.','#456074','#e5ebee'],
 ['星空','Night','车顶透进一线月光。墙上的时刻表仍是普通夜班。','A band of moonlight crosses the roof. This is the regular night service.','#182643','#8181b4'],
 ['毕业','Graduation','站台挤满了行李。有个人把一袋书递回窗外，说下学期再来拿。','A student passes a bag of books back through the window. “I’ll get them next term.”','#50435d','#efb283']
];
// Introductory conversation, the first clue, the final object and a revisit.
const text={
 A:[
  ['“这封信寄给右边那位。我往右走了一圈，又绕回这张桌子。”','“It’s addressed to the one on the right. I went right until I came back to my desk.”'],
  ['你问寄信人坐在哪儿。老邵用笔朝左边的空椅子点了点。','You ask where the sender sat. Felix points his pen at the empty chair on the left.'],
  ['七枚退件戳叠在同一格。第七枚歪了一点，背面粘着半片银杏叶。','Seven postmarks overlap. The last one sits at an angle. Half a leaf sticks to the back.'],
  ['取下退件','Take the returned envelope'],
  ['灯光从空白纸页里透出一句方字，旁边有人用圆笔把“一个”划了两道线。','A line of square handwriting shows through. A different hand has underlined “one” twice.'],
  ['“后来我发现，两个人写的‘我到了’，横线都往上翘。”','“When they write ‘I’m here’, the last stroke tilts up. Both of them.”']
 ],
 B:[
  ['玻璃那边，阿潜举起一块“请勿敲击”的牌子。','Through the glass Nico holds up a sign. “Please do not tap.”'],
  ['扳手碰了扶手两短一长。他把牌子转过来，背面写着“我在上班”。','He taps the rail twice briefly, then once longer. The other side of his sign reads “I’m on duty.”'],
  ['第三次反光掠过杯底，水里多出了一段桥。三股水流正好挡住桥面。','On the third flash a bridge appears beneath the mug. Three currents obscure the planks.'],
  ['记下反光的位置','Mark the reflection'],
  ['鞋跟停在第三块木板上。倒影里，鞋旁边的圆圈独自往前挪了一步。','A heel rests on plank three. A ring beside it moves one step ahead, on its own.'],
  ['玻璃上多了一条用手指画的小鱼。你退后一步，才看见阿潜的签名。','A fish has been drawn in the condensation. Only from a step back can you read Nico’s signature.']
 ],
 C:[
  ['“学院展映只给了七秒。评委说右边留得太多。”','“We had seven seconds for the screening. The jury said there was too much space on the right.”'],
  ['孟姐把裁切尺搁在放映机上。“剪掉那一截，伞下面的人就说不通了。”','Vera puts the framing ruler down. “After the crop you couldn’t explain the person under the umbrella.”'],
  ['第九排过道边，座垫下面贴着一张代用票。背面铅笔写着“放映窗，17”。','A ticket is taped under the aisle seat in row nine. A pencil note reads “Projection booth, 17.”'],
  ['揭下代用票','Peel off the ticket'],
  ['书包还在往前晃，伞却已经折返。画面右边的小箭头戳了两下反光条。','The bag swings forward as the umbrella doubles back. A pointer nudges the reflective strip twice.'],
  ['这次放映单上的剪辑署名留了两行。第二行写的是“负责在画面外等”。','Two credits now appear under editing. The second reads “Waited just outside the frame.”']
 ],
 D:[
  ['“我把他每次停下来的时间都剪掉了。快了十一秒。”','“I cut out every moment he stood still. Eleven seconds faster.”'],
  ['你指向桥下的那条路。陆师傅说，修完才发现，那个人每次都在同一个地方回头。','You point to the lower path. Arthur says it took finishing the repair to notice where the walker always turned back.'],
  ['铜柄连着一座桌面模型。转过四分之一圈，原来立在墙上的刻度就能读了。','A lever turns the tabletop model. A quarter turn brings the wall markings into view.'],
  ['转动模型 90°','Turn the model 90°'],
  ['一张旧工单夹在表圈下面。“等一下，我卡桥缝里了。”“我鞋带也正好松了。”','An old slip under the dial reads “Wait, I’m stuck.” Underneath, “Good timing. My lace came undone.”'],
  ['他把走快的那只表留着，正好能提醒他在学生下课前煮好茶。','He keeps the fast watch. It tells him when to put the kettle on before class ends.']
 ],
 E:[
  ['“这两个人天天抢这张桌子。吵得最凶那天，谁也没动对方的蛋。”','“Those two always wanted this table. The day of the big argument neither touched the other’s egg.”'],
  ['你问她怎么知道是吵架。梅姨把筷子放下。“平常，端上来就没了。”','You ask how she knew. June sets down the chopsticks. “Usually the eggs were gone before I let go.”'],
  ['两碗清汤面，葱另放。桌面只留了两圈杯印，旁边叠着三本教材。','Two bowls, scallions on the side. There are two cup rings on the table and a stack of textbooks.'],
  ['端起两碗面','Pick up both bowls'],
  ['油印朝窗一照，隐约读得出两个名字。左边是阿屿，右边是小满。','Light through the grease stain reveals two names. Theo on the left, Molly on the right.'],
  ['“靠窗那里，给人坐的。猫已经有自己的椅子了。”','“The window seat is for people. That cat already has a chair.”']
 ],
 G:[
  ['“这台机器能自己打出满分了。来玩的人倒是越来越少。”','“The machine can get a perfect score by itself now. Fewer people come to play.”'],
  ['小唐抬起防尘板。左手负责走，右手负责伞。右边摇杆上的封条还没撕。','Dex lifts the panel. The left hand walks, the right carries the umbrella. The seal on the right stick is intact.'],
  ['排球落下之前，隔壁的黑屏里先闪过一颗白点。回一次球，小唐就能找到断线。','A dot flashes in the dark cabinet just before the ball lands. Return it so Dex can trace the cable.'],
  ['向右垫回去','Volley to the right'],
  ['背板下面两张便签贴反了。“手酸就歇会儿。”“那我回来按哪个键？”','Two notes on the back are reversed. “Rest your hand a bit.” “Which key do I use when I come back?”'],
  ['观赛屏的第二栏改成了“各自跑偏的距离”。没人给这一栏设上限。','The second column now measures how far each person wandered off. There is no maximum.']
 ],
 H:[
  ['“他问我能不能买半张票。我说，有人坐就得留一个位子。”','“He asked for half a ticket. I said every passenger gets a seat.”'],
  ['小纪翻到售票簿最后一页。“他说，放得下一只手就行。还问能不能靠窗。”','Silas turns to the last page. “Room for one hand would do, he said. Could it be by the window?”'],
  ['六条常规线路，任选一条看窗景。票面时间只在故事里使用。','Choose any of six routes for a window view. The timetable belongs to the story.'],
  ['取票，前往 01 车厢','Take a ticket for car 01'],
  ['半张票写着“有人坐，请勿收走”。车票背面盖着两行字，第二行只剩“我在”。','“Seat taken. Please leave this here.” All that remains of the second line on the back is “I’m here.”'],
  ['小纪用指甲拨动最下面那根轴。六条线的下面还藏着一行。','Silas turns the bottom spindle. A seventh line hides beneath the other six.']
 ]
};
// Each direction is relative to the entrance, independent of the player's yaw.
const waypoints={
 A:['银杏树左侧的收件翼','in the wing left of the ginkgo','银杏树右侧的侧厅','in the wing right of the ginkgo'],
 B:['入口右前方的池边','by the tank ahead on the right','珊瑚水柱背后','behind the coral column'],
 C:['最后一排靠中间过道的左座','on the left aisle seat in the back row','后排右边的放映间','in the projection room to the right of the back row'],
 D:['楼下左侧的梯脚','at the foot of the left stair','右梯上方的平台','on the landing above the right stair'],
 E:['厨房面向入口的长柜台','on the long kitchen counter facing the entrance','绕过左边餐桌后的窗边角落','in the window nook beyond the tables on the left'],
 G:['入口左前方的粉色机组','at the pink cabinets ahead on the left','入口右前方的蓝色机组','at the blue cabinets ahead on the right'],
 H:['上坡途中左手边','on the left as you climb the ramp','月台右边敞开的 01 号车厢里','inside the open car 01 on the right of the platform']
};
const pointIndex={left:0,right:1,back:2,talk:3,npc:3};
const stamps=()=>Array(8).fill('0');
function parse(j){
 const hit=j.progress.find(v=>steps.test(v))?.match(steps);
 return {stages:hit?hit[1].split(''):stamps(),line:Number(hit?.[2]||0)};
}
export function roomStory101({j,say,save,toast,show,stop,read}){
 let request,cached;
 function label(letter,point='npc'){
  const names=spots[letter]?.[pointIndex[point]];
  return names?say(...names):'';
 }
 function status(letter){
  // The in-world HUD reads this on every frame. Game-owned records append
  // or update in place. The restored journal replaces the entire array.
  const rows=j.progress;
  if(cached&&rows===cached.rows&&rows.length===cached.length&&
     cached.keys.every(([index,value])=>rows[index]===value))return cached.status[letter];
  const st=read(j),progress=parse(j),keys=[],status={};
  for(let n=0;n<rows.length;n++){
   if(/^(rooms101|platform94|gallery94\/[012])\//.test(rows[n]))keys.push([n,rows[n]]);
  }
  for(let i=0;i<8;i++){
   const stage=Number(progress.stages[i]),done=st.slots[i]!=='-';
   status[letters[i]]=Object.freeze({done,count:st.count,visited:stage>0,solved:stage>=3,clue:stage>=2,choice:done?Number(st.slots[i]):null,endings:st.endings,stage,line:progress.line});
  }
  cached={rows,length:rows.length,keys,status};
  return status[letter];
 }
 function advance(letter,n,line){
  const progress=parse(j),i=letters.indexOf(letter);
  progress.stages[i]=String(Math.max(n,Number(progress.stages[i])));
  const value='rooms101/'+progress.stages.join('')+'/'+(line??progress.line);
  const existing=j.progress.findIndex(v=>steps.test(v));
  if(existing>=0){
   if(j.progress[existing]===value)return true;
   j.progress[existing]=value;
  }else{
   // Keep room for a single journal stamp entry on a nearly full save.
   if(j.progress.length>=500||j.progress.length===499&&!j.progress.some(v=>/^platform94\//.test(v))){
    toast(say('手记已满，暂时无法记录。','Journal full. There is no room for a new entry.'));return false;
   }
   j.progress.push(value);
  }
  save();return true;
 }
 function open(letter,point='npc'){
  if(!Object.hasOwn(spots,letter)||!Object.hasOwn(pointIndex,point))return false;
  request={letter,point,owner:j.progress};show('platform94');return true;
 }
 function take(){
  const here=request;request=null;
  return here&&here.owner===j.progress?here:null;
 }
 return {open,take,status,label,advance};
}

const roomCSS=`
#platform94 .r101{--ink:#163c44;--paper:#fdf8ea;margin-top:12px}
#platform94 .r101 section{background:var(--paper);border:1px solid #d9ccaa;border-radius:10px;padding:10px;margin:9px 0}
#platform94 .r101 img{width:100%;height:auto;max-height:200px;display:block;object-fit:contain;border-radius:7px}
#platform94 .r101 .stripes{display:flex;gap:5px;margin:10px 0 5px}
#platform94 .r101 .stripes i{height:3px;flex:1;background:#e1d3b4;border-radius:2px}
#platform94 .r101 .stripes i.on{background:#277062}
#platform94 .r101 .pair{flex-wrap:wrap}
#platform94 .r101 button{max-width:100%;overflow-wrap:anywhere;letter-spacing:normal}
#platform94 .r101 .pair button{min-width:min(110px,100%);flex:1 1 26%;padding:9px 7px;margin:3px 0}
#platform94 .r101 button[aria-pressed=true]{background:#174853;color:#fff}
#platform94 .r101 .caption{font-size:14px;color:#183a46;line-height:1.55;margin:7px 0}
#platform94 .r101 .ticket{padding:9px 0}
#platform94 .r101 .callout{font:600 16px/1.65 Georgia,serif;border-inline-start:2px solid #a87639;padding-inline-start:12px}
#platform94 .r101 small{letter-spacing:.03em}
`;
// The illustrations are composed only from per-puzzle numeric values.
// No journals or user-entered text are interpolated in the SVG.
const card=(body,bg='#143a43')=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
 '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 174"><rect width="480" height="174" rx="10" fill="'+bg+'"/>'+body+'</svg>');
function post(v){
 const half='<path d="M0 112Q-6 104-25 101Q-67 90-77 46L-65 32L-60 36L-52 23L-43 26L-30 18L-15 19L-5 31L0 36Z" fill="#e5a53c"/><path d="M0 145Q0 68-57 42M0 112Q-5 91-59 70M0 112Q-3 68-30 24" stroke="#9d6328" fill="none" stroke-width="2"/>';
 return card('<rect x="55" y="11" width="370" height="150" fill="#f5dc97" opacity=".18"/><path d="M240 6v162M38 87h404" stroke="#f4ebca" opacity=".6" stroke-dasharray="2 5"/><g transform="translate(240 2)">'+half+'</g><g transform="translate('+(240+(v-4)*21)+' 2) scale(-1,1)">'+half+'</g>'+Array.from({length:7},(_,i)=>'<circle cx="'+(64+i*16)+'" cy="141" r="11" stroke="#f6ce90" fill="none"/>').join(''));
}
function valves(state){
 return card('<path d="M0 117Q48 66 96 117Q168 36 240 117Q312 36 384 117Q432 66 480 117" fill="none" stroke="#9acccc" stroke-width="3"/><path d="M0 117h480M0 130h480" stroke="#c0dddb" opacity=".7"/>'+
 state.map((v,i)=>'<g transform="translate('+(96+i*144)+' 50)"><circle r="31" fill="#15475c" stroke="#dba965" stroke-width="3"/><path d="M0-25V25M-25 0H25" stroke="#dba965" stroke-width="4" transform="rotate('+(30*v)+')"/><circle r="6" fill="#ffe7ac"/><path stroke="'+(v?'#8bddec':'#6ed7ba')+'" stroke-width="'+(v?7:3)+'" fill="none" d="'+(v?'M0 31q-15 13 0 28t0 34':'M-9 27l-28 20h-29')+'"/></g>').join('')+
 (state.every(v=>v===0)?'<ellipse cx="239" cy="147" rx="25" ry="5" fill="none" stroke="#cfeeed"/><ellipse cx="239" cy="147" rx="37" ry="10" fill="none" stroke="#cfeeed"/>':''),'#103042');
}
function clock(v){
 return card([v,11-v].map((n,i)=>'<g transform="translate('+(128+224*i)+' 87)"><circle r="67" stroke="#e8c98a" fill="#322f37"/>'+
 Array.from({length:12},(_,k)=>'<path d="M0 -48V-58" stroke="'+(k===(i?7:4)?'#f4bc4e':'#bcaf8e')+'" stroke-width="'+(k===(i?7:4)?7:2)+'" transform="rotate('+(30*k)+')"/>').join('')+
 '<path d="M0 13V-46" transform="rotate('+(n*30)+')" stroke="#fff2ca" stroke-width="4"/><circle r="6" fill="#dfad52"/></g>').join(''), '#282735');
}
function table(placed){
 const dish=(x,y)=>'<g transform="translate('+x+' '+y+')"><circle r="32" fill="#f7e6c6"/><circle r="27" fill="#ca7233"/><path d="M-16-7q7 11 14 0t14 0q11 8 0 14t-14 0t-14 0" fill="none" stroke="#ffdfa1" stroke-width="4"/><path d="M6-19l4 6M-15 13l8-1M12 6l7 6" stroke="#456445" stroke-width="5"/></g>';
 return card('<rect x="26" y="13" width="428" height="148" rx="9" fill="#a86240"/><rect x="154" y="23" width="147" height="105" rx="4" fill="#d1c4a4"/><rect x="163" y="33" width="129" height="60" fill="#19323d"/><path d="M166 106H290M166 115H290" stroke="#657273" stroke-width="5"/><rect x="322" y="37" width="86" height="98" fill="#56413d"/><path d="M320 38L328 52L341 42L329 43" fill="#f6e9c9"/><rect x="54" y="38" width="83" height="98" fill="#1e5d60"/><path d="M56 126H134M58 115H132" stroke="#e4d6b7" stroke-width="4"/><g stroke="#ebc599" stroke-width="2" fill="none"><circle cx="151" cy="113" r="33"/><circle cx="365" cy="93" r="33"/></g>'+(placed[0]?dish(151,113):'')+(placed[1]?dish(placed[2]?95:365,placed[2]?84:93):''),'#623a2c');
}
function lineWindow(line,stage){
 const [, , , ,a,b]=lines[line];
 return card('<rect x="44" y="10" width="392" height="123" rx="23" fill="'+b+'"/><path fill="'+a+'" d="M44 92Q108 78 163 105Q206 72 267 95T436 64V115Q436 133 415 133H64Q44 133 44 114Z"/><circle cx="352" cy="41" r="17" fill="#fff3b9"/><path d="M66 97V69H112V97M118 97V74H166V97M188 105V77L232 51L276 77V105M282 83V69H329V77" fill="#244854"/><path d="M109 133H371" stroke="#cfdfd7" stroke-width="4"/>'+
 (stage>0?'<path d="M137 117H343L378 161H102Z" fill="#deb677"/><path d="M251 149l49-18l3 7l-41 19" fill="#fbf0c6"/>':'')+
 (stage>1?'<ellipse cx="236" cy="137" rx="25" ry="8" fill="none" stroke="#a26d48" stroke-width="3"/><path d="M167 102h36l-5 37h-26" fill="#f4eede"/>':''),'#1c3441');
}
export function renderRoom101({letter,point,room,relay,secrets,say,pick,action,el,page,root,photo,stop,slider,chapter,choose,home,train}){
 const i=letters.indexOf(letter),index=pointIndex[point],st=room.status(letter),data=text[letter];
 const name=k=>room.label(letter,k),here=spots[letter],location=pick(here[index]);
 const recipient=pick(here[3]),heading=pick(chapter[0]);
 const number=st.solved?3:st.clue?2:1;
 const kicker=letter+'   /   '+heading+'   ·   '+(st.done?say('已盖章','STAMPED'):'0'+number+' / 03');
 page(kicker,location);
 el(root,'style',roomCSS);
 const section=el(root,'div','','r101');
 const ticks=el(section,'div','','stripes');
 for(let n=0;n<3;n++)el(ticks,'i','',n<number?'on':'');
 const note=(t,cls='caption',parent=section)=>el(parent,'p',t,cls);
 const button=(id,t,f,soft=false,parent=section)=>action(parent,id,t,f,soft);
 const row=()=>el(section,'div','','pair');
 const hint=(t)=>note(t,'ticket');
 function panel(){
  const frame=el(section,'section'),img=el(frame,'img'),caption=note('','caption',frame);
  img.alt=location;caption.setAttribute('aria-live','polite');
  return (url,t,crop=false)=>{img.src=url;img.style.clipPath=crop?'inset(0 41% 0 0)':'none';caption.textContent=t;};
 }
 const locate=second=>{
  const i=second?2:0,loc=waypoints[letter],object=name(second?'right':'left');
  return say((second?'去':'先去')+loc[i]+'找「'+object+'」。','Find '+object+' '+loc[i+1]+'.');
 };
 const next=()=>say('下一步　','Next   ')+(st.solved?recipient:st.clue?name('right'):name('left'));
 const conclude=()=>{
  note(pick(data[4]),'callout');
  if(!st.done||st.solved)hint(say('到「'+name('back')+'」或找'+recipient+'，留下你的选择。','Make your choice at '+name('back')+' or speak to '+recipient+'.'));
 };
 function finish(){
  if(!room.advance(letter,3))return;
  section.replaceChildren();
  conclude();button('resume',say('收起，回到室内','Return to the room'),stop);
 }
 if(!st.visited)room.advance(letter,1);
 secrets?.offer(section,letter,point);
 if(index>=2){
  if(index===3){
   if(relay)button('relay105',relay.label(letter),()=>relay.talk(letter));
   note(pick(data[0]),'callout');note(pick(data[1]));
  }
  else note(pick(data[st.solved||st.done?4:0]),'callout');
  if(st.done){
   note(pick(data[5]));
   hint('✓ '+pick(chapter[0],4)+say('章　',' stamp   ')+pick(chapter[1][3],2*st.choice));
  }
  if(letter==='H'&&st.count===8){
   button('depart',say('00:00　登上第零站台','00:00   Board at Platform Zero'),train);
  }
  if(st.solved){
   if(st.done){
    const replay=button('another',say('再听另一个回答','Hear the other answer'),()=>{replay.remove();choose(section);},true);
   }else choose(section);
  }else{
   hint(next());
   note(locate(st.clue));
  }
  if(st.count===8&&letter!=='H')button('index',say('翻开手记 · 去 H 栋','Open journal · H'),home,true);
 }else if(index===0){
  note(pick(data[2]));
  let route=st.line;
  if(letter==='H'){
   const draw=panel(),matrix=row(),buttons=[];
   function pickLine(n){
    route=n;
    draw(lineWindow(n,0),pick(lines[n],2));
    buttons.forEach((a,k)=>a.setAttribute('aria-pressed',String(k===n)));
   }
   lines.forEach((l,n)=>buttons.push(button('route'+n,pick(l),()=>pickLine(n),true,matrix)));
   pickLine(route);
  }
  if(letter==='D')panel()(clock(0),say('模型上有两道彼此独立的表圈。','Two separate dials on one model.'));
  if(letter==='B')panel()(valves([2,1,2]),say('扶手反光　短 · 短 · 长','Reflected light   short · short · long'));
  if(letter==='E')panel()(table([false,false]),say('23:59　清汤面 × 2','23:59   Noodles × 2'));
  const collect=()=>{
   if(!room.advance(letter,2,letter==='H'?route:undefined))return;
   section.replaceChildren();
   if(letter==='G')note(say('白点落在二号手柄下。小唐接回球，合上电闸。','The dot drops beneath player two’s control. Dex returns the ball and restores power.'));
   if(letter==='D')note(say('第三格刻着四道短痕，栏杆旁边还有七道。','Four marks at plank three. Seven more by the rail.'));
   if(letter==='H')note('01   /   '+pick(lines[route]));
   if(letter==='C')note(say('票上还有一行小字，“先别裁掉右边”。','On the back in small print, “Keep the right edge.”'));
   hint(say('线索已记录。','Clue saved. ')+locate(true));
   button('resume',say('收起，回到室内','Return to the room'),stop);
  };
  button('collect',pick(data[3]),collect);
  if(letter==='G')button('demo',say('看示范回球','Watch the return'),collect,true);
 }else if(!st.clue){
  note(pick(data[2]));hint(locate(false));
 }else if(st.solved){
  conclude();
  button('again',say('重新操作','Replay the puzzle'),()=>puzzle(),true);
 }else puzzle();
 button('resume',say('收起，回到室内','Return to the room'),stop,true);
 function puzzle(){
  if(st.solved)section.replaceChildren();
  if(letter==='A'||letter==='C'||letter==='D'){
   const a=letter==='A',c=letter==='C',goal=c?17:4;
   let pos=c?12:0,wide=false;
   const draw=panel();
   let toggle;
   const update=val=>{
    pos=val;
    const tip=pos===goal?say('　✓ 对齐了','   ✓ Aligned'):pos<goal?say('　往右 →','   Right →'):say('　← 往左','   ← Left');
    if(a)draw(post(pos),say('移动右半张纸，沿中缝对齐叶脉。','Align the two halves of the leaf along the crease.')+tip);
    if(c){
     draw(photo(7,1,(pos-17)*4,pos===17?5:6,true),say('第 '+pos+' 格','Frame '+pos)+(wide?tip:say('　画面右侧被遮住了。','   The right edge is cropped.')),!wide);
    }
    if(!a&&!c)draw(clock(pos),say('第三块木板 '+pos+' 秒，栏杆旁 '+(11-pos)+' 秒。铜槽上分别有四道和七道短痕。','Plank three   '+pos+' s. Rail   '+(11-pos)+' s. The notches mark four and seven seconds.'));
   };
   if(c)toggle=button('wide',say('拉开右侧遮幅','Widen the frame'),()=>{
    wide=!wide;toggle.textContent=wide?say('收窄画幅','Crop the frame'):say('拉开右侧遮幅','Widen the frame');update(pos);
   },true);
   section.append(slider('align',location,c?12:0,c?21:a?8:11,pos,update));update(pos);
   const warning=note('');warning.setAttribute('aria-live','polite');
   button('check',a?say('合上两半银杏叶','Join the leaf'):c?say('保留这一格','Keep this frame'):say('校准表圈','Set the dials'),()=>{
    if(c&&!wide)warning.textContent=say('先拉开右侧遮幅。','Open the right edge first.');
    else if(pos===goal)finish();
    else warning.textContent=c?say('看代用票上的编号。','Check the number on your ticket.'):say('两边还没有对好。','The two sides still need aligning.');
   });
  }else if(letter==='B'){
   const draw=panel(),r=row(),levels=[2,1,2],buttons=[];
   const update=()=>{
    const names=[say('左闸','Left'),say('中闸','Center'),say('右闸','Right')];
    draw(valves(levels),levels.some(Boolean)?say('将三道闸门逐级关至 0，让水流绕开桥板。','Turn each valve down to 0 so the water runs around the planks.'):
     say('水面静下来了。再看第三块木板。','The surface settles. Look at plank three again.'));
    buttons.forEach((b,i)=>b.textContent=names[i]+'  '+levels[i]);
   };
   levels.forEach((v,k)=>buttons.push(button('gate'+k,'',()=>{levels[k]=(levels[k]+2)%3;update();},true,r)));
   update();
   const warning=note('');warning.setAttribute('aria-live','polite');
   button('check',say('观察倒影','Inspect the reflection'),()=>levels.some(Boolean)?warning.textContent=say('还有水流扫过桥面。','A current still crosses the bridge.'):finish());
  }else if(letter==='E'){
   const draw=panel(),placed=[false,false,false];
   const update=()=>draw(table(placed),placed[2]?say('鼠标垫右边有一道浅浅的肘印。','A shallow elbow mark dents the mouse mat.'):placed[0]&&placed[1]?say('右手无处可放。教材叠得恰好和杯印一样宽。','No room for a mouse. The textbooks are just the width of the cup ring.'):say('两只碗，各放进一道杯印。','Place a bowl in each ring.'));
   const r=row();
   [say('放左边的碗','Left bowl'),say('放右边的碗','Right bowl')].forEach((title,k)=>{
    const b=button('bowl'+k,title,()=>{
     placed[k]=true;b.disabled=true;b.textContent='✓ '+title;update();
     if(placed[0]&&placed[1])button('books',say('把右碗挪到教材上','Move the right bowl onto the books'),()=>{placed[2]=true;finish();});
    },true,r);
   });
   update();
  }else if(letter==='G'){
   const draw=panel();
   draw(photo(8,1,0,4),say('G-00　自动跟随已启用','G-00   Auto-follow enabled'));
   const a=button('auto',say('向前走完一局','Walk across once'),()=>{
    a.remove();draw(photo(8,1,38,4),say('挡雨率 100%　　二号玩家参与 0 次','Dry 100%   /   Player two inputs 0'));
    const sw=button('switch',say('抬起自动跟随拨片','Lift the auto-follow switch'),()=>{
     sw.remove();let v=4;
     const pair=row();
     const step=d=>{
      v=Math.min(6,Math.max(1,v+d));
      if(v===5)return finish();
      draw(photo(8,1,0,v,true),say('往右一点，让右手也能撑伞。','Move a little to the right.'));
     };
     button('left',say('← 往左','← Left'),()=>step(-1),true,pair);
     button('right',say('往右 →','Right →'),()=>step(1),false,pair);step(0);
    });
   });
  }else if(letter==='H'){
   const draw=panel();draw(lineWindow(st.line,0),pick(lines[st.line],2));
   const tray=button('tray',say('放平靠窗桌板','Lower the tray'),()=>{
    tray.remove();draw(lineWindow(st.line,1),say('桌板上有一道水痕。','A water mark crosses the tray.'));
    const cup=button('cup',say('把纸杯放在水痕旁边','Set down the paper cup'),()=>{
     cup.remove();draw(lineWindow(st.line,2),pick(data[4]));
     if(room.advance(letter,3))hint(say('去翻页牌或找小纪，替半张票选一个座位。','Choose a seat for the half ticket at the board or with Silas.'));
    });
   });
  }
  if(st.solved)button('resume',say('收起，回到室内','Return to the room'),stop,true);
 }
}
