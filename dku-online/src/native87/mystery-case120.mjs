// This is a fictional photography collective. No real students, staff,
// documents or exhibition records are represented. Named sites are POIs.
export const title120=['底片上的第七人','The Seventh Figure'];
export const intro120=[
 ['明晚，七人剧团“折光”的入围照片将在会议中心揭幕。合影奖要求全员入镜。照片里恰好站着七个人。你值最后一班布展，接到一通电话。','Tomorrow a finalist in the group portrait prize goes on display at the Conference Center. Every member must appear. The theatre company Refraction has seven members. You count seven figures. On the last shift before opening, your phone rings.'],
 ['“我叫芦灯。拍这张照片时，我一只手一直摇着相机的柄。你能帮我问问，他们为什么说，最右边的人是我？”','“I’m Reed. I spent the entire exposure turning the crank behind the camera. Could you ask them why they’re calling the person on the far right me?”']
];
// Each answer indexes the visible cards, not any user-entered string.
export const acts120=[
 {
  site:['academic-annex119',0,4,'AB'],name:['七个人，六张票','Seven figures, six tickets'],
  voice:['纸舟 · 策展人','Skiff · Curator'],
  lead:['版画长廊里，纸舟把一张展签压在玻璃上。“末场后的全员合影。最右边是芦灯。”相框背后却只夹着六张演员票。照片里有件衣服曾被道具针挑破，补得很特别。','Skiff presses a label against the glass. “The whole company after the last show. Reed on the far right.” Only six cast tickets sit behind the frame. A prop pin once tore a sleeve. Look for the distinctive repair.'],
  task:['找出补丁相同的两个人。','Select the two matching repairs.'],
  kind:'pair',answer:'06',
  cards:[
   ['靛蓝袖 · 金线三针','Indigo · 3 gold stitches'],['栗色袖 · 银扣','Rust · silver stud'],
   ['蓝袖 · 金线两针','Blue · 2 gold stitches'],['青袖 · 银扣','Teal · silver stud'],
   ['栗色袖 · 金线三针','Rust · 3 gold stitches'],['青袖 · 黑扣','Teal · black stud'],
   ['靛蓝袖 · 金线三针','Indigo · 3 gold stitches']
  ],
  hint:['同时比对袖色、线色和针数，别只看外套。','Match the cuff, thread and stitch count, regardless of the coat.'],
  clue:['双重袖口','Twin cuffs'],
  finding:['第 1 位与第 7 位的靛蓝袖口上，各有三针歪斜的金线。第 7 位搭着白披肩，袖子却露了出来。','Figures 1 and 7 have the same crooked repair in three gold stitches. A cuff peeks out from under the last figure’s white shawl.'],
  lines:[
   [['“先说末场。你为什么这么在意七个人都在？”','“Tell me about closing night. Why did you need all seven?”'],['“演了四年，散场了才发现，所有照片都缺一个人。”纸舟把冲印袋的编号 R17 写给你。','“Four years together. Only after the last show did I realise someone was missing in every photo.” Skiff writes down the print order, R17.']],
   [['“有人把同一个人贴了两次？”','“Did someone paste in a second copy?”'],['“你去查 R17 整卷。有人说我们连告别都靠剪贴，我听够了。”他把相框扣回墙上。','“Look at the entire roll, R17. I’m tired of hearing we even faked our farewell.” He snaps the frame shut.']]
  ],
  next:['冲印袋上写着“IB 1031，保留未裁纸边”。','The order reads “IB 1031. Leave the margins intact.”']
 },{
  site:['innovation-building',0,6,'IB'],name:['三十秒的快门','A thirty-second exposure'],
  voice:['栗壳 · 冲印师','Burr · Printmaker'],
  lead:['栗壳递给你三段校样。“一条细缝从舞台左边扫到右边。相纸上的每一列，都是不同的时刻。”三段边缘都有套准符号，母卷从实心圆开始，在方框处结束。','Burr hands you three proofs. “A slit swept the stage from left to right. Each column records a different instant.” Match the marks on the edges. The roll begins at the solid circle and ends at the square.'],
  task:['按扫描方向依次拼好三段。','Assemble the three strips in scan order.'],
  kind:'order',answer:'201',
  cards:[['△　中间四人　◇','△　Centre four　◇'],['◇　白披肩　□','◇　White shawl　□'],['●　左袖与鼓手　△','●　Cuff and drummer　△']],
  hint:['下一段的左边必须与上一段的右边相同。','Each left edge must match the preceding right edge.'],
  clue:['R17 原卷','Roll R17'],
  finding:['同一连续底片，左袖在第 04 秒入镜，白披肩在第 26 秒。两次曝光相隔 22 秒。片边有“芦灯 · 手摇扫描”的刻字。','One continuous negative. The left cuff appears at second 04 and the white shawl at 26, a gap of 22 seconds. “Reed · Hand scan” is etched in the margin.'],
  lines:[
   [['“能把带刻字的纸边借给我吗？”','“May I borrow the marked margin?”'],['“原卷不外借。这是拓印，带去图书馆，凭它能找到 R17 的授权单。”','“The roll stays here. Take this rubbing to the library. They can pull the release for R17.”']],
   [['“如果有人沿幕后跑过去呢？”','“What if someone ran behind the set?”'],['“会留下两个她。也会留下一个空位。”栗壳拿起铅笔，“我能替你画扫描示意图，先去图书馆看授权。”','“You’d get two of her, and one empty place.” Burr picks up a pencil. “I can draw the scan. Check the library release first.”']]
  ],
  next:['图书馆 3012 阅览室留有剧团寄存的副本。','The company deposited copies in reading room 3012.']
 },{
  site:['library',2,4,'LIB'],name:['撤回了什么','What was withdrawn?'],
  voice:['棉线 · 剧团档案员','Thread · Company archivist'],
  lead:['棉线备好了剧团同意你查阅的四张复写联。“她说过要撤回。纸舟把这句话记了很久。”蓝印表示生效，同一事项以后一张为准。','Thread sets out the four slips the company cleared for your review. “She did ask to withdraw something. Skiff never forgot that.” Blue stamps take effect. A later slip replaces an earlier one on the same subject.'],
  task:['选出 R17 目前有效的一张署名联和一张展出联。','Choose one current credit slip and one display slip for R17.'],
  kind:'pair',answer:'13',
  cards:[
   ['R17 · 署名　03 日蓝印 · 本名','R17 · Credit　03 BLUE · Legal name'],
   ['R17 · 展出　07 日蓝印 · 须说明走位','R17 · Display　07 BLUE · Explain blocking'],
   ['R71 · 展出　09 日蓝印 · 全部撤回','R71 · Display　09 BLUE · Withdraw all'],
   ['R17 · 署名　06 日蓝印 · 仅用芦灯','R17 · Credit　06 BLUE · Reed only']
  ],
  hint:['留意 R17 和 R71 的差别。两张署名联中只有较晚的一张有效。','Check the order of the digits. Keep the later credit slip.'],
  clue:['两张蓝印','Two blue stamps'],
  finding:['芦灯撤回本名，保留“装置与摄影 · 芦灯”的署名。全幅可展，须解释演员走位，不允许将任何演员指认为芦灯。','Reed withdrew her legal name and kept “Device and photography by Reed.” Display requires a note on the blocking. No actor may be identified as Reed.'],
  lines:[
   [['“给我笔名就好。她想怎么被观众记住？”','“The alias is enough. How did she want to be remembered?”'],['“她想让孩子试着摇一次柄，再走到画面另一头。”棉线说，芦灯仍在等人问她。','“She wanted a child to try the crank, then run to the far side.” Thread says Reed is still waiting for someone to ask.']],
   [['“展签上为什么写着自动摄影？”','“Why does the label say automatic camera?”'],['“我寄的是手摇。纸舟回信说，评奖那栏装不下这些字。我当时居然信了。”','“I sent ‘hand scan’. Skiff wrote back that the awards form was too short. I actually believed him.”']]
  ],
  next:['展出联背面还有一句“向灰鹭借东楼排练室走位表”。','On the back, “Ask Heron for the east rehearsal room cue sheet.”']
 },{
  site:['community-center-e',1,2,'CCTE'],name:['离开灯光的人','Out of the light'],
  voice:['灰鹭 · 演员','Heron · Performer'],
  lead:['“第 04 秒，台左。我得先放下鼓槌，穿过黑幕后面，到台右才能披上披肩。”灰鹭给你四张走位卡。“别走亮着的台口。扫描中途要是碰上我，就会多出半张脸。”','“Second 04, stage left. I put down the mallet first. My shawl was waiting at stage right.” Heron lays out four cues. “Stay behind the curtain. Cross the lit apron and the scan catches half my face.”'],
  task:['排出三步，让她正好在第 26 秒重新入镜。','Queue three moves to reappear at second 26.'],
  kind:'order',answer:'203',clock:[13,8,5,4],
  cards:[['穿过黑幕后方　13 秒','Cross backstage · 13 s'],['从台口穿过　8 秒','Cross the lit apron · 8 s'],['放下鼓槌　5 秒','Set down mallet · 5 s'],['披上白披肩　4 秒','Put on shawl · 4 s']],
  hint:['从第 04 秒开始算，允许的 22 秒刚好够经过暗处。','Start at 04. The 22 seconds are just enough for the dark route.'],
  clue:['灰鹭的走位','Heron’s route'],
  finding:['灰鹭脱下披肩，露出三针金线。“第一和第七都是我。芦灯请我跑这一趟，是要让时间在一张照片里露个面。”','Heron lifts her shawl. Three gold stitches. “I’m both first and seventh. Reed sent me running because she wanted time itself in the picture.”'],
  lines:[
   [['“评委问起来，你愿意出面吗？”','“Would you tell the judges?”'],['“愿意。但他们得先知道，是谁把实验写成了合影。我把正确展签寄给纸舟了。”','“Yes, once they know who turned the experiment into a portrait. I mailed Skiff the right label.”']],
   [['“你当时跑过去，看见了什么？”','“What did you see as you ran?”'],['“她一边摇一边笑。我们俩都以为做砸了。”灰鹭提议再跑一次。她让你去西楼查寄件存根。','“She laughed as she cranked. We both thought we’d ruined it.” Heron offers to run again. A mailing receipt is in the west building.']]
  ],
  next:['去西楼 W1031。楼层导航能带你跨过三楼连桥。','Go to W1031. Indoor navigation can take you across the third-floor bridge.']
 },{
  site:['community-center-w',0,9,'CCTW'],name:['快了两分钟','Two minutes fast'],
  voice:['栗壳 · 寄件见证人','Burr · Dispatch witness'],
  lead:['栗壳在邮件中心等你，手里是剧团自留的交接联。“纸舟说他先送印，后拿到更正。可我们那晚用两只钟。”邮台钟比礼堂钟快两分钟，礼堂钟走时准确。','Burr waits at the mail centre with the company’s copies. “Skiff says he went to print before the correction reached him. We used two clocks.” The mailroom clock ran two minutes ahead. The auditorium clock was accurate.'],
  task:['依实际时间，从早到晚摆好三张回执。','Sort the receipts from earliest to latest in real time.'],
  kind:'order',answer:'120',
  cards:[['礼堂 19:32 · 新展签送印','Hall 19:32 · New label sent to print'],['邮台 19:31 · 纸舟签收 R17 更正','Mail 19:31 · Skiff signs for R17 correction'],['礼堂 19:30 · 评奖类别锁定','Hall 19:30 · Prize category locked']],
  hint:['邮台上每个时刻都要减去两分钟。','Subtract two minutes from each mailroom time.'],
  clue:['签收联','Signed receipt'],
  finding:['19:29 纸舟收到更正，19:30 合影类别锁定，19:32 新签送印。更正封套上有他用蓝笔写的“知道了，六个人”。','Skiff received the correction at 19:29, before the category locked at 19:30 and printing at 19:32. He wrote “Understood, six people” on the envelope.'],
  lines:[
   [['“他还有一分钟撤回。那一分钟里发生了什么？”','“He had one minute to withdraw. What happened in it?”'],['“他问我，要是撤了，谁来付巡演的车费？我说可以再凑。”栗壳捏平了手里的车票。','“He asked who would pay for the tour bus if we withdrew. I said we could pass the hat.” Burr smooths a ticket.']],
   [['“我先核对送印人。签收不能证明是他改的。”','“I need the print order. A receipt doesn’t prove he made the change.”'],['“好。礼堂前排座位下有一张压感副联。我不想再替谁作证了，但纸不会说谎。”','“Good. There’s a pressure copy under the front row. I’m tired of speaking for other people. Let the paper do it.”']]
  ],
  next:['找到礼堂前排的压感副联，和纸舟核对送印签字。','Find the pressure copy in the front row and check the signature with Skiff.']
 },{
  site:['conference-center',0,6,'CC'],name:['错位的副联','The misregistered copy'],
  voice:['纸舟 · 策展人','Skiff · Curator'],
  lead:['空礼堂里，纸舟一个人坐在第一排。座椅下面粘着两片透明的送印副联，蓝字和橙字只剩一半。沿刻度移动上片，让两个定位孔的圆心重合。','Skiff sits alone in the front row. Two transparent print slips are taped under the seat. Each bears half a line. Slide the upper sheet until both blue and amber registration holes coincide.'],
  task:['对齐两组定位孔，读出改签人。','Align both pairs of holes to read the revision.'],
  kind:'align',answer:'4',cards:[],
  hint:['橙孔在 1 和 5，蓝孔在 5 和 9。每档向右平移一格。','Amber holes start at 1 and 5. Blue holes sit at 5 and 9. Each step shifts both amber holes one place right.'],
  clue:['送印副联','Print carbon'],
  finding:['“删走位说明，改为全员合影。摄影改自动。送印人，纸舟。”副联角上还贴着七张长途车票的订金单。','“Remove blocking note. All members present. Automatic camera. Submitted by Skiff.” A deposit receipt for seven bus tickets clings to the corner.'],
  lines:[
   [['“你把她从署名里拿走，又塞进画面里。”','“You took her out of the credits and put her in the picture.”'],['“我以为撤了本名就无所谓了。奖金够买七张车票。她说不肯上车，我才明白我替她答应了什么。”','“I thought the alias didn’t matter. The prize covered seven fares. When she refused to get on the bus I realised what I’d agreed to for her.”']],
   [['“你可以自己告诉他们。要不要一起把展签写完？”','“You could tell them yourself. Shall we finish the label together?”'],['“我没把握让他们原谅我。”他把笔递给你，又收回去。“等等，改错那一行，我自己签。”','“I don’t know if they’ll forgive me.” He offers you the pen, then takes it back. “Wait. I should sign the correction.”']]
  ],
  next:['把物证两两交叉核对，再决定如何开幕。','Cross-check the evidence, then decide what to open.']
 }
];

export const arguments120=[
 {question:['照片最左与最右究竟是谁？','Who appears at both ends of the photograph?'],
  pair:'03',answer:1,
  options:[['芦灯离开相机临时补位','Reed left the camera to fill the gap'],['灰鹭沿幕后折返，两次入镜','Heron crossed backstage and appeared twice'],['冲印时重复了同一块底片','One piece of film was printed twice']],
  help:['找一件能认人的衣物，再配上演员自己的走位。','Match a distinctive item of clothing to a performer’s movements.'],
  result:['三针金线对上了灰鹭的自述。22 秒的幕后路线让她在一次扫描中出现了两次。','The three stitches match Heron’s account. The 22-second crossing put her in the same scan twice.']},
 {question:['芦灯到底撤回了什么？','What did Reed actually withdraw?'],
  pair:'12',answer:2,
  options:[['整幅作品的展出许可','Permission to display the entire work'],['署名及对装置的所有贡献','All credit for the device'],['仅撤本名，仍以芦灯署名','Her legal name only. She still signed as Reed.']],
  help:['要把作品上的刻字和同一编号的有效授权对应起来。','Connect the inscription on the work to the valid release bearing its number.'],
  result:['两份 R17 记录都把芦灯放在相机后面。用她的笔名，可以让贡献被看见，也守住她的隐私。','Both R17 records put Reed behind the camera. The alias gives her credit and protects her privacy.']},
 {question:['错误展签是来不及更正，还是明知有误仍送印？','Was the correction too late, or was the false label knowingly printed?'],
  pair:'45',answer:0,
  options:[['纸舟知情，仍亲自送印了改签','Skiff knew and submitted the revision himself'],['两只钟不同步，签收其实更晚','The clocks disagree. Receipt was later.'],['栗壳擅自换掉了展签','Burr switched the labels alone']],
  help:['找出谁先看了更正，谁随后签字送印。','Find who acknowledged the correction and who then signed the print order.'],
  result:['签收在先，送印在后，相隔三分钟。改签人和签收人是同一个人。','Three minutes passed between receipt and printing. Both signatures were Skiff’s.']}
];
export const endings120=[
 {
  label:['换签并撤奖','Correct the label and withdraw'],
  title:['留在画外的人','Outside the frame'],
  note:['挂原幅，补走位和笔名，撤回合影奖参评。','Show the original with the blocking and alias. Withdraw from the prize.'],
  story:['纸舟把改签说明钉在自己的名字下面。撤奖之后，巡演缩成一次步行能到的演出。开场前，一个孩子在第一和第七个人之间来回比画，忽然指着自己身后问：“那第七个人，站在我这里？”电话里，芦灯说：“对。”','Skiff pins a correction under his own name. Without the prize the tour becomes one show within walking distance. A child traces the space between the first and seventh figures and points behind them. “Was the seventh person standing where I am?” Reed answers over the phone. “Yes.”']
 },{
  label:['暂缓开幕','Postpone the opening'],
  title:['七封回信','Seven replies'],
  note:['撤回参评，先让七个人各自确认说明。','Withdraw and ask all seven members to review the account first.'],
  story:['那晚礼堂里只摆着空框和一张延期公告。第六天，七份回信终于齐了。芦灯那封有两行字：“装置的摇柄是灰鹭替我磨圆的。这一笔也写上吧。”一张展签后来排了整整一面墙。','Only the empty frame and a postponement notice remain that night. On day six the seventh reply arrives. Reed has added two lines. “Heron sanded the crank smooth for me. Could you put that in too?” The eventual label fills a wall.']
 },{
  label:['请剧团现场重演','Invite a live reconstruction'],
  title:['第八双手','An eighth pair of hands'],
  note:['撤回参评，征得同意，公开重演扫描和走位。','Withdraw and stage a live demonstration with the company’s consent.'],
  story:['七个人都答应了。纸舟念完更正，芦灯把摇柄交给你。灰鹭冲过黑幕时，你第一次看见她在幕后的样子。她屏住呼吸，把披肩塞给等在另一头的芦灯。新照片里仍有七个人。这一次，背面的摄影署名多了你。','All seven agree. Skiff reads the correction and Reed hands you the crank. As Heron runs behind the curtain you see what the audience never could. Holding her breath, she passes the shawl to Reed at the other end. There are still seven people in the new picture. This time the credit on the back includes you.']
 }
];
export const prefix120='mystery120/1/';
export const fresh120=()=>({phase:'intro',replies:'',proof:0,parts:'',opinion:'',end:0,seen:0});
const phases=['intro','travel','search','talk','match','decision','ended'];
export const live120=v=>v.replies[2]==='0'&&v.replies[3]==='1'&&v.replies[5]==='1';
export const puzzle120=v=>v.phase==='match'?arguments120[v.proof]:acts120[v.replies.length];
export function pickSpec120(v){
 if(v.phase==='match')return {kind:'pair',size:6,count:2};
 const puzzle=puzzle120(v);
 return {kind:puzzle.kind,size:puzzle.cards.length,count:puzzle.answer.length};
}
export function pack120(v){
 return prefix120+[phases.indexOf(v.phase),v.replies,v.proof,v.parts,v.opinion,v.end,v.seen].join('/');
}
export function unpack120(raw){
 const m=/^mystery120\/1\/([0-6])\/([01]{0,6})\/([0-3])\/([0-6]{0,3})\/([0-2]?)\/([0-3])\/([0-7])$/.exec(raw);
 if(!m)return fresh120();
 const v={phase:phases[+m[1]],replies:m[2],proof:+m[3],parts:m[4],opinion:m[5],end:+m[6],seen:+m[7]};
 const {phase,replies,parts,proof,end,seen}=v;
 if((+m[1]>=4)!==(replies.length===6)||phase==='intro'&&replies.length||
   (proof===3)!==(+m[1]>4)||+m[1]<4&&proof||v.opinion&&phase!=='match'||
   (phase==='ended')!==!!end||end&&!(seen&(1<<(end-1)))||end===3&&!live120(v))return fresh120();
 if(parts){
  if(phase!=='search'&&phase!=='match')return fresh120();
  const {kind,size,count}=pickSpec120(v);
  if(parts.length>count||kind!=='align'&&(new Set(parts).size!==parts.length||[...parts].some(i=>+i>=size)))return fresh120();
 }
 return v;
}
// Returning the old object means the action was invalid. Written progress
// and the number of acquired cards come exclusively from successful steps.
export function advance120(v,action,value,here=false){
 const {phase,parts,replies,seen}=v;
 const edit=patch=>({...v,...patch});
 const investigation=phase==='search',matching=phase==='match';
 if(action==='begin'&&phase==='intro')return edit({phase:'travel'});
 if(action==='inspect'&&phase==='travel'&&here)return edit({phase:'search'});
 if(action==='reply'&&phase==='talk'&&(value===0||value===1))
  return edit({replies:replies+value,phase:replies.length===5?'match':'travel'});
 if(action==='decide'&&phase==='decision'&&Number.isInteger(value)&&endings120[value]&&(value!==2||live120(v)))
  return edit({phase:'ended',end:value+1,seen:seen|1<<value});
 if(action==='reconsider'&&phase==='ended')return edit({phase:'decision',end:0});
 if(action==='rewind'&&Number.isInteger(value)&&value>=0&&value<replies.length)
  return {...fresh120(),phase:'travel',replies:replies.slice(0,value),seen};
 if(!matching&&!investigation||investigation&&!here)return v;
 if(action==='clear')return edit({parts:'',opinion:''});
 if(action==='opinion'&&matching&&Number.isInteger(value)&&value>=0&&value<=2)
  return edit({opinion:String(value)});
 if(action==='pick'&&Number.isInteger(value)&&value>=0){
  const {kind,size,count}=pickSpec120(v);
  if(kind==='align')return value<=6?edit({parts:String(value)}):v;
  if(value>=size)return v;
  if(parts.includes(value))return edit({parts:parts.replace(String(value),'')});
  return parts.length<count?edit({parts:parts+value}):v;
 }
 if(action==='verify'){
  const p=puzzle120(v);
  if(matching){
   if([...parts].sort().join('')!==p.pair||v.opinion!==String(p.answer))return v;
   return edit({parts:'',opinion:'',proof:v.proof+1,phase:v.proof===2?'decision':'match'});
  }
  if((p.kind==='pair'?[...parts].sort().join(''):parts)!==p.answer)return v;
  return edit({parts:'',phase:'talk'});
 }
 return v;
}

export function near120(s,g,index){
 const site=acts120[index]?.site;
 if(!site||!g||s.scene!==site[0]||g.b.id!==site[0]||g.level!==site[1])return false;
 const point=g.poi[site[2]],k=g.k;
 if(!point||Math.hypot(s.x/k-point[0],s.y/k-point[1])>2.35)return false;
 // A desk, a wall or a door jamb between the player and a point matters.
 for(let i=0;i<=10;i++){
  const t=i/10;
  if(!g.test(s.x*(1-t)+point[0]*k*t,s.y*(1-t)+point[1]*k*t))return false;
 }
 return true;
}
