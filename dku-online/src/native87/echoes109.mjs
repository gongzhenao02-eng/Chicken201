import {identities} from './names110.mjs';
// A page is a [zh, en] pair. Indices in replies and callbacks preserve the
// player's first answer even when a later visit uses a different language.
export const echoes109={
 E:{
  title:['底噪',identities.E.tale],name:[identities.E.guest+' · 岑雨',identities.E.guest],role:['校台录音员','Campus radio recordist'],
  intro:[
   ['你往这边挪一下。再挪一点。好，现在把凳子拉出来。','Could you move this way a bit? A little more. Good. Now pull out that stool.'],
   ['奇怪。你拉出来是两声，他拉出来是三声。','Funny. Yours makes two sounds. His always made three.'],
   ['我是岑雨，校台那个老把采访录得太小声的人。今晚我来补一段底噪。','I’m Piper Lane, the one at campus radio whose interviews always come out too quiet. I need a little room tone tonight.'],
   ['剪采访的时候，要是两句话接得太紧，就从现场借几秒钟的安静，垫在中间。','When two lines of an interview run together, you slip a few seconds of quiet from the room in between.'],
   ['我在这儿录了一个月，一秒安静也没借到。倒是有人每天听，听得比我们台长还仔细。','I spent a month here without getting a second of quiet. But I did get a daily listener. More attentive than our station manager.'],
   ['他刚给我寄回一盒磁带，问我，能不能听出他坐在哪边。你吃夜宵的时候，习惯听什么？','He just sent me a cassette. Asked if I could tell which side of the table he was on. What do you listen to over a late dinner?']
  ],
  choices:[['听后厨报菜名','The orders being called'],['戴耳机听自己的','Whatever’s in my headphones'],['等对面的人开口','I wait for the other person to speak']],
  replies:[
   [
    ['那你应该认识梅姨的嗓子。再大的雨，她一喊，门外的人都会把伞往上抬一下。','Then you know June’s voice. In the heaviest rain, when she calls out, every umbrella by the door tips up.'],
    ['有天她喊了四遍番茄面，没人来拿。第五遍她换了个叫法。','One night she called out an order of tomato noodles four times. No takers. On the fifth try she changed tack.'],
    ['“耳机漏音的那位！”整排的人都回头了。那条我没舍得剪。','“You with the loud headphones!” The whole row turned around. I kept that take.']
   ],[
    ['我也戴。头一周我把耳机压得特别紧，听了半天，汤要凉了才发现没插线。','Me too. My first week I had them clamped so tight that my soup went cold before I noticed they were unplugged.'],
    ['我刚来，谁都不认识。戴着它，就显得我一个人吃饭是因为有事忙。','I was new. I didn’t know a soul. With those on, I looked like I was eating alone because I had work to do.'],
    ['结果真有活找上门。校台的人来借转接头，顺手把我也借走了。','Then someone from campus radio came to borrow an adapter. They took me along with it.']
   ],[
    ['那你比我沉得住气。我碰上冷场，连配料表都能念一遍。','You’ve got more nerve than I do. Give me a long enough silence and I’ll start reading the ingredients aloud.'],
    ['上次采访梅姨，她想了半天。我差点就要从食用盐念起了。','The last time I interviewed June she took ages to think. I was about to start with the salt.'],
    ['幸亏没抢话。她说，她小时候最讨厌的就是面。','Good thing I held off. She said that as a kid she couldn’t stand noodles.']
   ]
  ],
  after:[
   ['那位听众是我爸。他在货场值夜班，正好也在这个点儿吃饭。','My listener is my dad. He works nights at a freight yard. We eat at about the same time.'],
   ['以前视频一接通，他就把手机靠在醋瓶上。我这边热气一冒，他那边全是雾。','On video calls he used to prop his phone against the vinegar bottle. One puff of steam from my bowl and his screen would fog over.'],
   ['后来信号差，我干脆把没用上的录音发过去。没几天他就挑起毛病来了。','When the signal got bad I started sending him my outtakes. A few days in, he had notes.'],
   ['“礼拜二那顿，少了把凳子。”我还以为他嫌我没跟同学一起吃。','“Tuesday’s supper was a stool short.” I thought he wanted me to make more friends.'],
   ['昨天我拆开他寄来的信封。除了磁带，还有一张我上小学时用的左右声道测试图。','Yesterday I opened his envelope. Along with the tape was a stereo test chart I’d used in primary school.'],
   ['纸被他裁成三截，夹在我借给梅姨做菜单的本子里。她当点菜单撕下去用了。','He’d cut it into three strips and tucked them into a pad I lent June for her menus. She tore them out for order slips.'],
   ['第一张压在两碗面底下。沿着纸上的声音找下去，最后帮我看看窗边那台电脑。','The first slip is under a pair of bowls. Follow the sounds on the paper. You’ll end up at the laptop by the window.']
  ],
  order:['left','back','right'],
  clues:[
   ['看长柜台的双碗托盘，找一张露出 L 字的纸。','On the long counter, look for the corner marked L on the noodle tray.'],
   ['去右手转角的出餐口，找夹在单据里的另一半波形。','Look through the order slips at the serving hatch around the right corner for the other half of the waveform.'],
   ['绕过左边餐桌，到旧电脑与橘猫旁，看看声道图的中缝。','Go past the tables on the left to the laptop and cat. Check the seam in the stereo chart.']
  ],
  discoveries:[
   ['托盘底下那截纸上，L 声道画着两道尖峰。旁边的铅笔字写着“她把凳子拉出来”。纸边印着出餐口的单号。','Two spikes in the L channel under the tray. A pencil note reads “She pulls out her stool.” A serving hatch order number runs along the edge.'],
   ['出餐口的夹子里，R 声道有三道尖峰，正好填上左边的空白。背面是梅姨写的“窗边那桌”。','The R strip in the hatch clip has three spikes that fit the gap on the left. June has written “Window table” on the back.'],
   ['橘猫翻了个身。爪子下那条窄纸把两幅波形接到一起。电脑上的录音里，两声木凳响过，接着是三声金属椅。','The cat rolls over. A strip under its paw joins the two channels. In the laptop recording, two wooden scrapes give way to three metallic ones.']
  ],
  reward:['橘色母带',identities.E.prize],
  reveal:[
   ['右边那把椅子来自货场。一个轮子不转，拖起来总比食堂的木凳多一声。','The chair on the right came from the freight yard. A stuck wheel gives it one more scrape than a kitchen stool.'],
   ['标着 23:59 的橘色磁带上，父女俩隔着两个城市，同桌吃完了整顿饭。最后一声呼噜来自桌下。','On the orange cassette marked 23:59, a father and daughter two cities apart share a whole dinner. A purr closes the recording from under the table.']
  ],
  ending:[
   ['右边？难怪他嫌我少了把凳子。我把开头剪干净，他连该什么时候坐下都不知道了。','On the right? Of course he missed that stool. I’d trimmed the beginning so neatly he couldn’t tell when to sit down.'],
   ['我问他怎么学会剪录音的。他说，是照着校台去年那期教程，一点点试的。','I asked how he learned to edit. He said he’d followed a tutorial the station put out last year, bit by bit.'],
   ['那期是我讲的。录完我嫌自己声音太小，发给谁都不好意思。','That was my episode. I was so embarrassed by how quiet I sounded that I never sent it to anyone.'],
   ['今晚我给他录一顿完整的。你也找把凳子吧。这回让他数数，来了几个人。','Tonight he’s getting the full meal. Pull up a stool. Let’s see if he can count how many of us are here.']
  ],
  callbacks:[
   ['你爱听报菜名，我就把梅姨喊番茄面那条留在片头。爸也点过这碗。','You like the orders, so I’ll open with June calling for those tomato noodles. Dad used to order them too.'],
   ['借你一副监听耳机。听右边，他连开醋瓶的盖子都收进去了。','Try my headphones. In the right ear you can even hear him unscrew the vinegar bottle.'],
   ['按你说的，我等了一会儿。三声过后，他问了句，“今天也加蛋吗？”','I took your advice and waited. After the third scrape he asks, “Extra egg again today?”']
  ]
 },
 G:{
  title:['先别擦掉',identities.G.tale],name:[identities.G.guest+' · 邵棋',identities.G.guest],role:['街机社美术','Arcade club artist'],
  intro:[
   ['麻烦扶一下这块灯片。别碰蓝色那面，颜料还黏。','Hold this panel for me? Mind the blue side. The paint’s still tacky.'],
   ['我叫邵棋。游戏厅里那些歪七扭八的数字，都是我照着一块白板描的。','I’m Kit Vega. Every crooked digit in this arcade was traced from the same whiteboard.'],
   ['社团招新的时候我们没带够插线板，最后两台街机开不了。有人在黑屏上靠了块白板。','At the club fair we ran out of power strips. The last two machines were dead. Someone propped a whiteboard against the screens.'],
   ['板上写了四个数。谁能用它们算出二十四，谁就出下一题。','Four numbers on the board. Whoever made twenty-four out of them got to set the next puzzle.'],
   ['我去借电，回来发现这边排的队最长。队尾那个人还搬了把椅子。','I went off to borrow a cable. When I got back, the longest queue was here. The last person had brought a chair.'],
   ['轮到你的时候，板上全是前面那个人没做完的算式。你会怎么办？','Say it’s your turn. The board is covered in somebody else’s unfinished work. What do you do?']
  ],
  choices:[['擦出一小块空地','Clear a little space'],['接着最后一行算','Continue the last line'],['问那个人卡在哪儿','Ask where they got stuck']],
  replies:[
   [
    ['那晚第一个人也这么干。拿袖口擦出一块巴掌大的地方，认真地画了个框。','That’s what the first person did. Wiped a palm-sized patch with a cuff and drew a careful box around it.'],
    ['我以为框里要写答案，挤到前面一看，里面就俩字，“草稿”。','I squeezed to the front to see the answer. The box said “Scratch work.”'],
    ['后来那块地方越擦越大，最后只剩“稿”字还在角落里。','That patch kept growing. By the end, all you could read in the corner was “work.”']
   ],[
    ['那你跟我们那位队尾很像。她坐在椅子上，一直在空中比画。','You’d get along with the one at the back. She sat there drawing little shapes in the air.'],
    ['她每次写完一行，只肯把笔递给站得最远的人。','Every time she finished a line, she’d hand the marker to whoever was standing farthest away.'],
    ['“前排都看过我怎么卡住了，换个角度试试。”她是这么解释的。','“Everyone up front already knows how to get stuck my way,” she said. “Let’s try another angle.”']
   ],[
    ['我问过。那人说自己已经算出来了，卡在怎么用左手写。','I asked. They’d solved it already. The difficulty was writing it down left-handed.'],
    ['右手呢？右手在替后面的人举手机。个子矮的都靠那块屏幕看题。','The right hand? Holding up a phone. Half the crowd needed that screen to see over everyone else.'],
    ['所以我后来画的那个 7 有点往回倒。原稿就是那样。','That’s why my seven leans the wrong way. It was like that in the original.']
   ]
  ],
  after:[
   ['散场的时候，小唐让我给这块白板拍张照，以后可以做成街机。','At closing time Dex asked me to photograph the board. We could build a cabinet around it someday.'],
   ['我拍得很认真。关了顶灯，开了侧灯，还把所有划掉的步骤都擦了。','I took it seriously. Overheads off, side lamps on. Wiped off every crossed-out step.'],
   ['照片特别清楚。四个数，一个等号，一个 24。','A beautifully clear photograph. Four numbers, an equals sign, a twenty-four.'],
   ['第二天那位搬椅子的同学来要照片。她看完问我，“我坐那儿两个小时，去哪儿了？”','The student with the chair came for the photo next day. She looked at it and said, “Where did my two hours go?”'],
   ['我这才想起来，她用蓝笔在每条死路下面都留了一小横。别人看到就知道，这条走过了。','Then I remembered. She’d drawn a little blue line under each dead end so the next person would know it had been tried.'],
   ['好在那天观赛屏开着，录到了擦板之前的几秒。你去后头找找，画面里应该还有排球机。','Luckily the scoreboard caught a few seconds before I wiped it. Check the back of the hall. The volleyball cabinet should be in the shot.'],
   ['顺着那几行字找到蓝色的 G-00。替我把两道题都走一遍。算到一半有分数也留着，别急着擦。','Follow the writing to the blue G-00. Try both puzzles for me. If you get a fraction partway through, leave it up there.']
  ],
  order:['back','left','right'],
  clues:[
   ['去大厅深处的观赛屏，找右下角白板的反光。','Find the reflection of a whiteboard in the bottom right of the scoreboard at the back of the hall.'],
   ['回到入口左前方，检查粉色排球机的记分框。','Check the score frame of the pink volleyball cabinet to the left of the entrance.'],
   ['到入口右前方的蓝色 G-00，调出二号机的 24 点。','Open the player two arithmetic puzzles on the blue G-00 to the right of the entrance.']
  ],
  discoveries:[
   ['观赛屏里，白板被人群挡住了。粉色机壳却映出第一题，7、3、3、7。有人用笔敲了敲排球机的边框。','The crowd blocks the board on the scoreboard replay. The pink cabinet reflects the first puzzle, 7, 3, 3, 7. Someone taps its frame with a marker.'],
   ['排球机边框嵌着一张旧草稿。第二题是 1、4、5、6。纸背画着两条短横和一支指向蓝色机组的箭头。','An old worksheet in the volleyball cabinet frame has the second puzzle, 1, 4, 5, 6. Two short strokes and an arrow on the back point to the blue cabinets.'],
   ['G-00 的二号机灯片背后写着规则。每题四个数各用一次，用加减乘除算出 24，中途可以有分数。','The back of the G-00 player two panel gives the rules. Use each of the four numbers once to make 24 with addition, subtraction, multiplication or division. Fractions are fine along the way.']
  ],
  reward:['二号机灯片',identities.G.prize],
  reveal:[
   ['两道题都亮了。霓虹色的 24 下面透出一排排细横，几乎铺满灯片。','Both puzzles light up. Beneath the neon 24, rows of tiny dashes cover almost the entire panel.'],
   ['从侧面看，细横拼出一把折叠椅。椅背搭着一块板擦，椅子朝着排队的人。','From the side, the marks form a folding chair with an eraser balanced on the back. It faces the queue.']
  ],
  ending:[
   ['你看见椅子了？她后来把椅子送给了社团。我拆开椅面，里面还夹着那天的草稿。','You saw the chair? She donated it to the club. When I took the seat apart I found the worksheets from that night.'],
   ['我把她的短横一笔一笔描到灯片背面。画到最后，手都开始抖了。','I traced her little marks onto the back of the panel, one by one. My hand was shaking by the end.'],
   ['她来看样片，一下就认出来了。说我多描了三条，那是她试笔的时候画的。','She spotted them right away when she saw the proof. Apparently I’d traced three too many. She was testing the marker.'],
   ['那三条我也留了。下周招新，我打算少带一根插线板。','I kept those three too. Next week’s the club fair. I think I’ll leave a power strip at home.']
  ],
  callbacks:[
   ['照你的办法，右下角空出了一小块。笔就搁在旁边，留给下一个人。','I did what you suggested and cleared a space at the lower right. There’s a pen there for the next person.'],
   ['你说要接着算。刚才真有人蹲在灯片下面，试着把她最后那行补完。','You wanted to pick up where she left off. Someone just crouched under the panel to finish her last line.'],
   ['你问她卡在哪儿。我帮你问了。她说后一个小时都在想，怎么让队尾也看得见。','I asked her your question. She spent the second hour figuring out how to let the people in the back see.']
  ]
 },
 H:{
  title:['反方向的站名',identities.H.tale],name:[identities.H.guest+' · 梁禾',identities.H.guest],role:['地图社校对','Map club proofreader'],
  intro:[
   ['借你的眼睛用一下。从这儿看过去，那块牌子上画的是月亮，还是一只缺了口的橘子？','I need a second pair of eyes. From here, does that sign look like a moon or an orange with a bite out of it?'],
   ['我是梁禾，地图社的。校对完今年这版新生地图，就可以交印了。只剩一个地方。','I’m Wren Ellis, from the map club. One more name to check and this year’s map for new students can go to print.'],
   ['我们向毕业生征集了些老地名。有人提到，坐车来学校，快到的时候会经过一个叫落日湾的站。','We asked graduates for old place names. Someone remembered passing a stop called Sunset Bay just before arriving on campus.'],
   ['回信的人很多。都说有一站，可都坚称那站叫月牙湾。','A lot of people wrote back. They all remembered the stop. They all insisted it was called Crescent Bay.'],
   ['两边都寄了照片来。远处同一座桥，近处同一棵歪脖子树，连树上挂着的风筝都没换。','Both sides sent photos. Same bridge in the distance, same crooked tree up close. Even the kite caught in the branches is the same.'],
   ['版面还剩四个字的位置。要是今晚就得交稿，你打算怎么标？','I’ve got room for four characters. If your deadline was tonight, what would you put there?']
  ],
  choices:[['用最早的名字','Use the earliest name'],['两个都标，字小一点','Fit both in smaller type'],['画那棵挂风筝的树','Draw the tree with the kite']],
  replies:[
   [
    ['我拿到最早的一张，是我妈从相册里拆下来的。背后印着洗照片那天的日期。','The oldest photo I have came out of my mum’s album. The date it was printed is stamped on the back.'],
    ['我拿它排了半天时间线，她打电话来说，那卷胶片在抽屉里搁了快五年。','I’d spent half a day building a timeline when she called to say the film had spent nearly five years in a drawer.'],
    ['她还记得风筝是绿色的。照片是黑白的，这件事先信她。','She also remembers the kite was green. The print’s in black and white, so I’ll take her word for it.']
   ],[
    ['我试过了。缩到第三次，小纪伸手把地图拿远了一点。','I tried. The third time I shrank the lettering, Silas held the map out at arm’s length.'],
    ['他问我，新生拖着两个箱子，在雨里，哪儿来第三只手掏眼镜？','He asked where a new student with two suitcases in the rain was supposed to find a third hand for glasses.'],
    ['我说可以把图例挪一挪。他立刻把值班桌腾给我了。','I suggested moving the legend. He cleared his desk for me on the spot.']
   ],[
    ['风筝那根线最难画。细了，印不出来。粗了，像新开了一条支线。','The string is tricky. Too thin and it disappears in print. Too thick and it looks like a new branch line.'],
    ['上回我在湖边画了一条虚线，表示天鹅平常游到哪儿。','I once drew a dotted line around the lake to show how far the swans usually swim.'],
    ['结果有人来问，那趟船最晚几点。','Someone came by to ask what time the last ferry left.']
   ]
  ],
  after:[
   ['有个细节一直没写进校对单。写落日湾的人，讲的都是第一次来。','There’s one detail I left off the proof sheet. Everyone who wrote Sunset Bay was describing their first trip here.'],
   ['写月牙湾的人，说的全是回去那天。','Everyone who wrote Crescent Bay was on the way back.'],
   ['我妈两次都坐过。头一次送我来，后来有一回，我陪她坐到换车的地方。','Mum’s done both. First she brought me here. Later I rode with her as far as the transfer.'],
   ['我记得那天她举着手机冲窗外拍了好久。我问有什么好拍的，她说拍个路标，下次自己能来。','I remember her holding her phone up to the window for ages. She wanted a landmark so she could find her way here on her own.'],
   ['上个月她果然自己来了。车到站才给我打电话。我穿着拖鞋，一路跑到月台。','Last month she turned up on her own. She called when the train pulled in. I ran all the way to the platform in slippers.'],
   ['她坐的是一号车靠窗那个位子。说我如果想把地图画对，就坐到她那儿去看看。','She had the window seat in car one. She said if I wanted to get the map right, I should try her seat.'],
   ['你先去车窗边找那张照片。再到坡上的售票机，最后看月台尽头那块翻页牌。','Look for her photo by the window. Then try the ticket machine on the ramp, and finally the departure board at the end of the platform.']
  ],
  order:['right','left','back'],
  clues:[
   ['进入月台右侧的 01 车厢，检查一号车窗座的窗框。','Enter car 01 on the right of the platform. Check the frame by the window seat.'],
   ['回到进站坡道，查看上坡时左手边那台售票机的返程示意图。','Go back to the ramp. Check the return diagram on the ticket machine on the left as you climb.'],
   ['沿月台走到最左端，看看翻页牌上的旧站牌样片。','Walk to the far left end of the platform and examine the old sign sample on the departure board.']
  ],
  discoveries:[
   ['窗框缝里卡着一张照片。落日下的站牌右下角凹进去一小块。车窗倒影里，梁禾在低头替母亲查返程票。','A photo is wedged in the frame. The sunset sign has a dent at the lower right. In the glass, Wren is looking up a return ticket for her mother.'],
   ['售票机的返程图把同一段弯道从另一侧画了出来。月牙下方也有一道凹痕，这次在左边。图注标着“样片存于翻页牌”。','The return diagram shows the bend from the other side. Under the crescent is a dent, this time on the left. The caption points to a sample on the departure board.'],
   ['翻页牌末端夹着一块搪瓷小样。拨动转轴，右下角的凹痕转到了左下角。落日的背面，正好是一弯月亮。','An enamel sample hangs from the end of the board. Turn the spindle and the dent moves from right to left. On the back of the sunset is a crescent moon.']
  ],
  reward:['双面站牌',identities.H.prize],
  reveal:[
   ['小样背后的工单上只写着“湾口，双面，各画一个记号，方便孩子认方向”。','The work order reads “Bay stop. Mark both sides so children can tell which way they’re going.”'],
   ['落日和月牙各有一支箭头。小小一块站牌，坐在往返的列车上，读到的恰好是两个名字。','Each symbol has its own arrow. Read from trains going opposite ways, one little sign has two names.']
  ],
  ending:[
   ['怪不得她说让我坐过去。我在站台上绕着牌子走，当然觉得两边都看得见。','No wonder she wanted me to sit there. Walking around the sign on the platform, I could see both sides.'],
   ['我刚给她打了个电话，问那张照片还要不要。她说当然要，别把车窗那一半裁掉。','I just called to ask if she wanted her photo back. Of course she did. And would I please leave the window in the picture?'],
   ['我放大看了半天。那张照片里，我低着头，很像她以前替我查车次的样子。','I zoomed in. The way I’m bending over the timetable, I look just like she did when she used to check the trains for me.'],
   ['下次换我去找她。我也试试，到站了再打电话。','My turn to visit her next time. I might try calling when I’m already there.']
  ],
  callbacks:[
   ['你说用最早的名字。工单上那个“湾口”正好够短，旁边还能放下两个方向标。','You wanted the earliest name. “Bay” on the work order leaves just enough room for both symbols.'],
   ['两个都标上了。把图例挪到纸背，字还比原来大了一号。','I got both names in. With the legend on the back I could even go up a size.'],
   ['树画好了。我把风筝的线收短了一点，省得小纪又得解释这条线开到哪儿。','The tree’s in. I shortened the string so Silas won’t have to explain where that line goes.']
  ]
 }
};
