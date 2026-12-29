import {identities} from './names110.mjs';
// Each sequence follows the station IDs in plans102, not the player's facing.
// One reply is read in full. Its matching callback comes after ending[0].
export const letters109={
 A:{
  title:['下午三点收',identities.A.tale],
  name:[identities.A.guest+' · 程禾',identities.A.guest],role:['版画社 · 刻印员','Print Club · Printmaker'],
  intro:[
   ['小心袖口。我今天刻的章有点大，印完得晾一会儿。你手里那张边上少颗齿，归你了。','Watch your cuff. I cut a rather big stamp today. Takes a while to dry. That print you’re holding is missing a tooth along the edge. Keep it.'],
   ['蓝色那一笔是把长椅。湖边换新椅子以前，那儿的油漆能把白裤子染成天蓝色。亲身经历。','That blue stroke is a bench. Before they replaced the ones by the lake, you could sit down in white trousers and get up in sky blue. I speak from experience.'],
   ['我爸来送我报到，非要在那把椅子上合照。他穿的也是白裤子。我俩走回宿舍，一路没敢分开走。','Dad insisted on a photo there the day I moved in. He was wearing white trousers too. We walked back to the dorm shoulder to shoulder. Safety in numbers.'],
   ['今年版画社要印一套校园邮票，我就交了这张。上周才想起来，得给他寄一版。','The print club is doing a set of campus stamps this year. I submitted this one. Only last week did it occur to me to send Dad a sheet.'],
   ['他回了一张手绘地图，圈着那把椅子，说他也给我寄了东西。地址写得挺怪，「湖边蓝长椅，下午三点收」。','Back came a hand-drawn map with the bench circled. He’d sent me something too. Odd address, though. “Blue bench by the lake. Delivery at three.”'],
   ['我赶过去，椅子已经换成灰的了。三点整，旁边只有一只晒背的鸭子。要是你，会问谁？','When I got there the bench was grey. Three on the dot, and my only company was a duck sunning itself. Who would you ask?']
  ],
  choices:[['先问收件的老邵。','Ask Felix at the counter.'],['打给你爸。','Call your dad.'],['鸭子一直在场。','The duck was there all along.']],
  replies:[
   [
    ['老邵听完，把挂在门背后的帆布包翻了个底朝天。里面有三张糖纸，一副老花镜。','Felix turned the canvas bag behind the door inside out. Three sweet wrappers and a pair of reading glasses.'],
    ['他戴上眼镜看了地图，说这笔迹他熟。每年开学都有人拿这种图来问路。','He put the glasses on and said he knew that handwriting. People turn up with maps like that every autumn.'],
    ['我爸是新生家长群里那个爱画地图的热心人。这事儿还是老邵告诉我的。','Turns out Dad draws directions for new families in the parents’ group chat. I had to hear it from Felix.']
   ],[
    ['接倒是接得快。我还没张嘴，他先问我裤子什么颜色。','He picked up straight away. Before I could say a thing he asked what colour trousers I had on.'],
    ['我说黑的。他说那你放心坐，东西来了你就知道。接着他那头响起了切菜声。','Black, I said. “Then sit down. You’ll know when it comes.” I could hear him chopping vegetables.'],
    ['他切完了整整一棵白菜，我还在这头坐着。没谁想起来要挂。','He got through an entire cabbage while I sat there. Neither of us thought to hang up.']
   ],[
    ['我蹲下来跟它商量了一下。它把头扭过去，拿嘴理了半天翅膀。','I crouched down to consult the duck. It turned away and gave one wing a very thorough preening.'],
    ['等我坐下，它也挪过来，肚皮贴着地，刚好压住我鞋尖。','When I sat down it came over and settled on the very tip of my shoe.'],
    ['我手机里现在有四十多张同一只鸭子的侧脸。每一张的背景都比前一张暗一点。','I have forty pictures of the same duck in profile on my phone now. The background gets a little darker with every shot.']
   ]
  ],
  after:[
   ['等到三点一刻，倒真有个人来找我。是个新生，举着我爸画的地图，问我哪儿能寄明信片。','At a quarter past, someone did come looking for me. A first-year with one of Dad’s maps wanted to know where to post a card.'],
   ['我把人领到这儿。两张地图往柜台上一搁，才发现我那张多了一层薄纸。','I brought her here. We put the maps side by side on the counter. Mine had an extra sheet of tissue over it.'],
   ['薄纸上有一块淡淡的灰，像铅笔蹭脏了。老邵说，做版画的人怎么连套色都忘了。','There was a smudge on it, like a pencil rubbing. Felix asked how a printmaker could forget about lining up the layers.'],
   ['我借了他的工具，试着刻了第二块版。才上完墨，就被叫去帮忙给新生指路。','I borrowed his tools and cut a second block. The ink was barely on before I got called away to give directions.'],
   ['试印的纸还夹在退件台的木板底下。先把它揭下来，捏白边，别碰灰的地方。','The proof is still under the board at Returns. Lift it by the white edges. Keep clear of the grey.'],
   ['去对面灯箱，把它叠在那张蓝椅子上。两个角各有一道小十字，对齐就好。','Take it across to the light box and lay it over the blue bench. Match up the little crosses at the corners.'],
   ['最后到树下的银杏邮槽看看。我爸寄来的最后一张纸刚到，替我先拆吧。','Then look in the ginkgo chute under the tree. The last sheet from Dad just came in. Go ahead and open it for me.']
  ],
  order:['left','right','back'],
  clues:[
   ['银杏树左侧的退件台，掀开木板，捏住试印纸的白边。','At Returns, left of the ginkgo, lift the board and take the proof by its white edge.'],
   ['去银杏树右侧的灯箱，找蓝长椅两角的小十字。','At the light box right of the tree, look for the crosses on the bench print.'],
   ['回到树朝向入口的一面，看看银杏邮槽里最后那张纸。','On the side of the tree facing the entrance, check the ginkgo chute for the last sheet.']
  ],
  discoveries:[
   ['灰墨还湿着。翻过薄纸，从背面看，一排细小的扇形正好连成一整片。','The grey ink is still wet. From the back of the tissue a row of tiny fans joins up into a single shape.'],
   ['十字重合。长椅左端坐着两个白裤子的人，一片树影刚好落到他们膝上。','The crosses meet. Two figures in white trousers sit at one end of the bench. A shadow just reaches their knees.'],
   ['信封里掉出一张旧照片，背面写着「报到那天，三点。树还小，只够遮住咱俩的腿。」','An old photograph slips out. On the back, “Move-in day, three o’clock. The tree was so young it could only shade our legs.”']
  ],
  reward:['树荫邮票',identities.A.prize],
  reveal:[
   ['新寄来的照片里，整张灰椅子都在树荫里。椅背上搭着一条很眼熟的白毛巾。','In the new photo the entire grey bench sits in shade. A very familiar white towel hangs over the back.'],
   ['照片底下压着一枚套好色的邮票。三点的圆戳斜斜盖过树冠，树影一直伸到齿孔外。','Under it lies a finished stamp. A three o’clock postmark tilts across the crown. The shadow spills over the perforations.']
  ],
  ending:[
   ['那条毛巾！我爸每回骑车都拿它擦汗。原来他上个周末骑到这儿来了。','That towel! Dad takes it on every bike ride. So he cycled all the way here last weekend.'],
   ['我问他，骑这么远怎么不来找我。他说来过了，版画教室门口写着「湿墨，请勿入内」。','I asked why he hadn’t come to see me after riding all that way. He had. There was a sign on the studio door. “Wet ink. Keep out.”'],
   ['那张纸是我大一贴的，早就该撕了。我去拿把刮刀。','I put that up in my first year. Been meaning to take it down. Let me get a scraper.'],
   ['等墨干了，我打算在门上印个新地址。「星期六，湖边长椅，三点见。」','When the ink dries, I’ll print a new address for the door. “Saturday. Bench by the lake. See you at three.”']
  ],
  callbacks:[
   ['找老邵真找对了。他刚把眼镜摘下来，问我下周六要不要借他的双人自行车。','Good call asking Felix. He’s just taken off his glasses and offered me his tandem for next Saturday.'],
   ['这回我先打过去了。他一接，听见我这头也在切菜，问我是不是学会做饭了。我在刻木头。','I called him this time. He heard chopping at my end and asked if I’d learnt to cook. I was cutting a woodblock.'],
   ['还得谢谢那只鸭子。我把照片连着翻了一遍，正好看完一整片树荫爬上椅背。','We owe that duck. Flicking through the photos, I could watch the shade climb all the way up the bench.']
  ]
 },
 B:{
  title:['一条鱼的两份档案',identities.B.tale],
  name:[identities.B.guest+' · 池安',identities.B.guest],role:['水族馆 · 观察员','Aquarium · Student Observer'],
  intro:[
   ['能借我一双没看过这张表的眼睛吗？我盯了两个小时，现在连气泡都觉得眼熟。','Could I borrow a fresh pair of eyes? Two hours with this chart and even the bubbles look familiar.'],
   ['水族馆要给小鱼做一本图鉴。分到我和搭档手上的，是绕着水柱游的那群金色的。','We’re making a field guide to the aquarium. My partner and I got the little gold fish that circle the column.'],
   ['我认出一条，鳃后面排着三颗黑点。我叫它省略号。我搭档还没原谅我，她嫌这名字太长。','I know one by the three dots behind its gills. I call it Ellipsis. My partner still hasn’t forgiven me. Too many syllables.'],
   ['她认出一条，身上有弯月牙。取名叫月。一个字，确实短。','She found one with a crescent on its side. She calls it Moon. One syllable. Point taken.'],
   ['交稿前我们换班。我守了一整晚，只看见月。她在我平常坐的地方，一眼就找到了省略号。','We swapped shifts before the deadline. All evening I saw only Moon. From my usual spot she picked out Ellipsis straight away.'],
   ['现在图鉴只剩一个空位。你是编辑的话，这一页怎么排？','There’s one space left in the guide. If you were our editor, what would you put there?']
  ],
  choices:[['把两张照片并排放。','Run both photos side by side.'],['先留白，再看一晚。','Leave it blank for another night.'],['给它们画一张路线图。','Map their routes.']],
  replies:[
   [
    ['我们试排过。两张照片在中缝碰鼻子，挺讨人喜欢。','We tried a layout like that. Their noses met in the gutter. Quite charming.'],
    ['缩成书的大小，黑点就只剩一粒灰。我们借了放大镜来校样。','At book size the dots shrank to a fleck of dust. We borrowed a loupe to check the proofs.'],
    ['镜头滑过两条尾巴的时候，我搭档忽然按住了我的手。她说，往回一点。','As I slid it past the tails, my partner put her hand on mine. “Back up a little.”']
   ],[
    ['印刷那边要是肯再等一晚，我愿意替他们装订整批书。','If the printers give us another night, I’ll bind every last copy myself.'],
    ['昨晚我们真熬到闭馆。一关顶灯，玻璃一下子清楚了，连尾鳍上的细线都看得见。','We stayed until closing yesterday. As soon as the overhead lights went off, the glass cleared. I could see every fine line in a tail fin.'],
    ['我搭档看了半天，拿笔在空白页的右下角画了两道一模一样的折线。','My partner watched for a while, then drew two identical zigzags in the bottom corner of the blank page.']
   ],[
    ['你跟我搭档想一块儿去了。她把水柱画成一个圆，让我每看见一次就画个箭头。','My partner had the same idea. She drew a circle for the column and had me add an arrow at each sighting.'],
    ['画到后来我的箭头像一把梳子，全朝一个方向。她那把梳子正好反着。','By the end my arrows looked like the teeth of a comb, all pointing one way. Hers pointed the other way.'],
    ['就有那么一次，两个箭头尖碰在了一起。我们同时低头记时间，谁都没看清它怎么转的弯。','Just once, the arrowheads touched. We both looked down to note the time. Neither of us saw the turn.']
   ]
  ],
  after:[
   ['我后来学会盯尾巴。省略号尾鳍的上沿少了一个小三角，游得慢的时候才看得清。','I learnt to watch the tails. There’s a tiny triangle missing from the top edge of Ellipsis’s tail. You only see it when the fish slows down.'],
   ['月也有。水草挡着，我们一直没拍到清楚的侧面。','Moon has one too. The weeds kept getting in the way of a clean side view.'],
   ['你想的那个答案，我也想过。可图鉴下周就要送进教室了，总得有个人亲眼看见它转身。','I have the same hunch you do. But the guide goes into classrooms next week. Somebody needs to see that turn.'],
   ['阿潜把我们两台相机的连拍洗了出来，照拍摄位置摆回了原处。最后还多了一张。','Nico printed the bursts from both our cameras and took the pictures back to where we shot them. There was one extra.'],
   ['先绕到珊瑚水柱背后，铜闸边有一条窄窄的相纸。看看水面哪儿起了褶。','Go behind the coral column first. Look for a narrow strip of prints at the brass valves. See where the water creases.'],
   ['顺着褶子去倒影亭。那里的玻璃把水下也照了进去，别光看亭顶。','Follow that crease to the pavilion reflection. The glass caught what happened below the surface too. Look below the roof.'],
   ['最后去入口右手边，找我的搪瓷杯。阿潜说多的那张就压在杯底。我有点不敢自己翻。','Then find my enamel mug to the right of the entrance. Nico put the extra shot under it. I’m a little afraid to turn it over.']
  ],
  order:['right','back','left'],
  clues:[
   ['绕过珊瑚水柱，在铜闸边找连拍的窄相纸。','Go behind the coral column and check the brass valves for a strip of prints.'],
   ['去水池另一侧的倒影亭，沿着亭顶的倒影往下找。','At the pavilion reflection across the pool, look below the reflected roof.'],
   ['入口右前方的池边，抬一抬那只搪瓷杯。','Lift the enamel mug by the pool just to the right as you come in.']
  ],
  discoveries:[
   ['第一格，三颗黑点。第二格，鱼尾摆向镜头，缺口尖朝上。第三格只剩一道朝亭子散开的水纹。','Three dots in frame one. A tail swings towards the lens in frame two, notch uppermost. In the third, a ripple fans out towards the pavilion.'],
   ['涟漪越过倒影里的屋檐。玻璃同时映出鱼的另一侧。那弯月牙就在三颗黑点的背面。','The ripple crosses the reflected eaves. The glass catches the far side of the fish. The crescent sits directly opposite the three dots.'],
   ['杯底的广角照片拍到了它转弯的瞬间。水里一条鱼，玻璃上两张脸。两位观察员的鼻尖都快贴上去了。','The wide shot under the mug caught the turn. One fish in the water, two faces in the glass. Both observers have their noses pressed to the pane.']
  ],
  reward:['双面鱼签',identities.B.prize],
  reveal:[
   ['照片夹层里有张透明书签。正面的小鱼往左游，鳃后有三颗黑点。','A clear bookmark slips out of the photo sleeve. On the front a little fish swims left, three dots behind its gills.'],
   ['把书签翻过来，月牙朝右游去。尾鳍上的小缺口刚好让一线水光穿过去。','Turn it over and the crescent swims right. A sliver of light passes through the tiny notch in the tail.']
  ],
  ending:[
   ['一条。好。请等我把这两张档案纸从订书机底下抢回来。','One. Right. Give me a moment to rescue those files from the stapler.'],
   ['我搭档看到最后那张，第一句话是，「咱俩平时看鱼都这个表情？」','My partner’s first words when she saw that last photo were, “Is that what we look like when we watch fish?”'],
   ['我说可以裁掉。她想了想，说留着吧，下届来报名的人也好知道这份差事要干什么。','I offered to crop it. She thought for a moment. “Leave it. Next year’s volunteers ought to know what the job involves.”'],
   ['至于名字，我们谈妥了。书上印「月……」。她念头一个字，我负责停顿。','We agreed on a name. The book will say “Moon…” She reads the word. I do the pause.']
  ],
  callbacks:[
   ['就用你说的并排版。书脊两边各放一面，翻快一点，它会在你手里掉头。','We’ll use your spread, one flank on each side of the spine. Flick the pages and it turns in your hands.'],
   ['你留的空白页派上用场了。明晚带新同学来看鱼，先让他们画，翻过来再看答案。','We can use your blank page. Tomorrow night the new observers can sketch what they see, then turn the page for the answer.'],
   ['照你说的画了路线图。两排箭头接起来，印在封底，刚好绕着出版信息游了一圈。','I finished your route map. The two sets of arrows join up and swim a lap around the publisher’s details on the back cover.']
  ]
 },
 C:{
  title:['请保留笑声',identities.C.tale],
  name:[identities.C.guest+' · 闻遥',identities.C.guest],role:['放映组 · 字幕校对','Film Society · Caption Editor'],
  intro:[
   ['麻烦你坐稳一点。这排椅子有自己的演出时间，待会儿你就知道了。','Sit tight for a moment. These seats have a show of their own. You’ll see.'],
   ['我给学生短片做无障碍字幕。今天在校对一条七秒钟的片头，已经是第三个晚上了。','I caption student films. I’m on my third evening checking a seven-second opener.'],
   ['画面里有把空椅子。椅垫啪地弹起来，黑场。声音里有人笑得喘不上气。','There’s an empty chair. The seat springs up with a bang. Cut to black. On the soundtrack someone’s laughing so hard they can barely breathe.'],
   ['第一稿我写「观众笑」。导演退回来，圈了前两个字。现场只有她和一个录音的。','I wrote “Audience laughs.” The director sent it back with “audience” circled. Only she and a sound recordist were there.'],
   ['我改成「导演笑」。这回她直接打过来，说她那天紧张得胃疼，从头到尾没笑过。','I changed it to “Director laughs.” She rang to say her stomach was in knots that day. She never even cracked a smile.'],
   ['那个录音的就是我。我记得自己一直咬着笔帽，手里还有张牙印照片为证。你会先改哪儿？','I was the sound recordist. I had a pen cap between my teeth the whole time. I’ve got a photo of the bite marks. Where would you start?']
  ],
  choices:[['先写「有人笑」。','Try “Someone laughs.”'],['把画面关掉听一遍。','Listen with the screen off.'],['找找镜头外的人。','Check outside the frame.']],
  replies:[
   [
    ['我也挺喜欢「有人」这两个字。念出来，空椅子旁边就像站了个人。','I like “someone.” Say it out loud and there’s a figure standing by that empty chair.'],
    ['可试映的时候，有个同学问我，那个人后面还出场吗？她看完正片一直在等。','At the preview a student asked when that person would turn up again. She’d spent the whole feature waiting.'],
    ['那一刻我才明白，字幕里随手添个人，观众真会给他留个位子。','That’s when I learnt how easily you can give someone a part in a film. Just put them in a caption.']
   ],[
    ['闭上眼睛，笑声里有一口气，吸到一半突然卡住。第二口也是。','Eyes shut, you hear a breath catching halfway through the laugh. Then the next breath catches too.'],
    ['我放慢了听，每次卡住之前都有一小声金属碰撞。','I slowed it down. Just before each catch there’s a little metallic click.'],
    ['当时我还在想，谁会戴着一大串钥匙来看片头拍摄呢？','I spent a while wondering who would bring a whole ring of keys to a shoot like that.']
   ],[
    ['我查过门口登记簿。拍摄那半小时只有两个人签了到，散场倒有三行字。','I checked the sign-in book. Two names came in for that half-hour shoot. Three lines in the sign-out column.'],
    ['第三行是孟姐写的，「九排左一，今天又响了」。','Vera wrote the third line. “Row nine, first seat on the left. There it goes again.”'],
    ['我们这儿有个规矩，座椅如果抢戏，跟演员一样也得登记。','House rule. If a chair steals a scene, it goes on the cast list.']
   ]
  ],
  after:[
   ['前天孟姐把维修记录给我看了。拍片那星期，第九排有把椅子的弹簧换过两次。','Vera showed me the maintenance log. A seat in row nine had its spring replaced twice the week we filmed.'],
   ['第一次换完，放映员写「已解决」。隔天他在后面补了一句，「现在会笑了」。','After the first repair the projectionist wrote “Fixed.” Next day he added, “Now it laughs.”'],
   ['我想起一件事。那天我们的麦克风贴在椅背上，专门收椅垫弹起来的声音。','I remembered something. That day we taped the mic to the seat back to get the sound of the cushion snapping up.'],
   ['可最后剪进去的那声笑，在椅子弹起来之前就开始了。我还以为是自己没对准。','But in the final cut the laugh starts before the seat moves. I’d assumed I got the sync wrong.'],
   ['你先去前面，贴近七秒银幕。看左下角，那里有一小块椅背的反光，坐在后面看不见。','Go up to the seven-second screen first. Down in the left corner there’s a glint off a seat back. You can’t see it from here.'],
   ['再回来找第九排过道边的左座，慢慢抬坐垫。留神它响了几次。','Then come back to the left aisle seat in row nine. Raise the cushion slowly. Count the sounds it makes.'],
   ['最后去后排右边的放映间。我把原声和剪过的版本都留在放映机旁边了。替我听听差在哪儿。','Finish in the booth at the back on the right. I left the raw track and the cut by the projector. Tell me where they differ.']
  ],
  order:['back','left','right'],
  clues:[
   ['走到阶梯下的七秒银幕，瞧左下角那一点反光。','Walk down to the seven-second screen. Look for a glint in the lower left.'],
   ['回到第九排，轻抬中间过道左手边的座垫。','Return to row nine. Ease up the seat just left of the centre aisle.'],
   ['走进后排右侧的放映间，对比放映机旁的两条声轨。','In the booth to the right of the back row, compare the two tracks beside the projector.']
  ],
  discoveries:[
   ['反光里先动了一把椅子。半秒后，画面中央那把才跟着弹起来。镜头里一共有两把。','A seat moves in the reflection. Half a second later the one in the centre snaps up. There are two chairs in the shot.'],
   ['弹簧先轻轻挤出两声短笑，紧接着拖出长长的一声。松手，隔壁椅垫被震得弹了一下。','The spring gives two brief chuckles, then a long wheeze. You let go. The jolt sends the next seat bouncing up.'],
   ['椅背的麦只收到短短长，接着一声啪。成片还混进了机内录音的最后半秒。那半秒里，笔帽掉在地上，有人没忍住，跟着笑了。','The seat mic caught three laughs and a bang. The cut adds half a second from the camera mic. A pen cap hits the floor. Someone breaks into a real laugh.']
  ],
  reward:['笑声底片',identities.C.prize],
  reveal:[
   ['放映机旁的纸套印着三格画面，空座、弹起的椅垫、一道金色波形。波形的末尾有个很轻的小岔。','The sleeve by the projector holds three frames. An empty seat, a cushion springing up, a gold waveform with a tiny fork at the tip.'],
   ['导演在第三格旁写了一句「闻遥，这半秒请保留。你把笔帽吐出来，终于跟它笑得不一样了。」','The director left a note at frame three. “Cleo, please keep that last half second. Once you spat the cap out I could finally tell your laugh from the chair’s.”']
  ],
  ending:[
   ['……我把那张牙印照片放大了。笔帽在地上。难怪照片是从上往下拍的。','…I just zoomed in on my photo of the bite marks. The cap’s on the floor. That explains the overhead angle.'],
   ['头一句我改成了「座椅弹簧发出笑声」。最后半秒，留给「录音师也笑了」。','The first caption now reads “A seat spring laughs.” The last half second goes to “The sound recordist joins in.”'],
   ['孟姐说第九排下周要检修。我约了校台的岑雨，赶在那之前把所有座椅都录一遍。','Vera says row nine is due for a service next week. Piper from campus radio and I are going to record every chair before they start.'],
   ['你要是来，帮我坐一坐隔壁那把。这回笔帽归你保管。','If you come, take the seat next to mine. You’re in charge of the pen cap this time.']
  ],
  callbacks:[
   ['你给那个「有人」留的位子，看来得我自己坐了。','Looks like I’ll have to take the seat you saved for “someone.”'],
   ['照你说的，关了画面一听，我的笑声结尾会打一个小小的嗝。这个弹簧学不来。','I tried your trick with the screen off. My laugh ends in a tiny hiccup. The spring can’t do that.'],
   ['你说找镜头外的人，我把现场名单又读了一遍。每次都习惯从自己的名字下面开始看。','You sent me back to the crew list. Turns out I always start reading one line below my own name.']
  ]
 },
 D:{
  title:['借一个黄昏',identities.D.tale],
  name:[identities.D.guest+' · 郁青',identities.D.guest],role:['天文社 · 日落记录员','Astronomy Club · Sunset Recorder'],
  intro:[
   ['你过来得正好，替我挡一挡头顶那盏灯。对，就站那儿。看见表盘底下那座倒过来的城了吧？','Perfect timing. Could you block that lamp for me? Right there. See the upside-down city at the bottom of the dial?'],
   ['上面是昆山，下面是我姐姐住的地方。那根高得有点离谱的尖塔，其实是她窗台上的一支铅笔。','Kunshan on top. My sister’s city below. That ridiculously tall spire is a pencil on her windowsill.'],
   ['去年秋天我们比过一次，看谁能把落日画得更快。我画完发过去，她回了张黑纸，说来迟了。','Last autumn we had a race to see who could draw a sunset fastest. I sent mine. She sent back a black page. “Too late.”'],
   ['从那以后，每到傍晚我就画一张，她也画一张。两座城隔得太远，我这里天黑，她那边才刚起床。','Since then we’ve each done a sketch every evening. Our cities are so far apart that she’s just getting up as it gets dark here.'],
   ['上个月她开始上夜班。每天拉上窗帘睡到出门，寄来的三十张全是黑的。','Last month she started working nights. She sleeps behind heavy curtains until it’s time to leave. Thirty black pages in a row.'],
   ['她昨天问我，能不能借她一个黄昏。只借十分钟。你觉得寄点什么好？','Yesterday she asked to borrow a dusk. Just ten minutes of one. What would you send?']
  ],
  choices:[['画一张她窗外的昆山。','Draw Kunshan outside her window.'],['留一段天黑时的声音。','Record the sound of nightfall.'],['陪她等一次日出。','Stay up for her sunrise.']],
  replies:[
   [
    ['她那扇窗我能默画。右下角的玻璃裂了一小道，她用金色胶带贴成一颗彗星。','I could draw that window from memory. There’s a crack in the lower right pane. She patched it with gold tape in the shape of a comet.'],
    ['我把湖和桥塞进去试过。桥刚好架在两条窗棂之间，好像迈上窗台就能走回学校。','I tried fitting the lake and bridge in. The bridge spans two glazing bars exactly. You could step onto the sill and walk straight back to campus.'],
    ['画到那支铅笔的时候，我才想起，她已经很久没换过笔尖的方向了。','When I got to the pencil I realised how long it had been since the tip pointed the other way.']
   ],[
    ['上周我带录音笔去了一趟湖边。录了十分钟，有九分钟是自行车刹车响。','I took a recorder to the lake last week. Nine minutes of squeaky bike brakes out of ten.'],
    ['还剩一分钟，风把收音口吹得呼呼响。她听完立刻问我，你怎么跑到海边去了？','In the last minute wind rushed across the mic. She listened and asked what on earth I was doing at the seaside.'],
    ['我没舍得纠正她。我们小时候说好了一起去看海，这事拖了快十年了。','I let her have that one. We promised each other a trip to the sea as kids. It’s nearly ten years overdue.']
   ],[
    ['试过一回。她下班往家走，我正从食堂出来。我们把手机架在路边，等她那边天亮。','We tried it once. She was walking home from work. I’d just left the dining hall. We propped our phones up outside and waited for her sunrise.'],
    ['天亮以前，先有个路人凑近问，她是不是把手机丢了。接着我这边也有人来问。','Before dawn a passer-by leaned in and asked if she’d lost her phone. Then someone on my side asked exactly the same thing.'],
    ['两张陌生的脸占满了屏幕。我跟她隔着半个地球，笑得同时蹲到了地上。','Two strangers’ faces filled our screens. Half a world apart, we both doubled over laughing at the same instant.']
   ]
  ],
  after:[
   ['最后我来找陆师傅，想给她做一只随身带的钟。按一下，窗外就能落一次日。','I came to Arthur to make her a pocket clock. Press once and the sun sets outside her window.'],
   ['他问我有多少张画。我说六十张，能用的只有一半。','He asked how many drawings I had. Sixty, I said. Only half of them any use.'],
   ['他把姐姐那叠黑纸拿到灯下，一张一张，足足看了一刻钟。然后把我那叠也要走了。','He spent a quarter of an hour holding her black pages to the light, one by one. Then he asked for mine too.'],
   ['他昨晚装好了试样。交给我三把钥匙……你看，全是画在纸上的。','He finished the prototype last night and left me three keys. Look at them. All drawn on paper.'],
   ['第一把画着半圈刻度。就在这层的十一秒钟面，顺着最短的那根针找。','The first is half a ring of tick marks. Follow the shortest hand on the eleven-second dial here on this floor.'],
   ['第二把是一支铅笔。去右梯顶上的微缩钟楼，看看那支笔在谁家的窗台。','The second is a pencil. Check the model at the top of the right stair. Whose windowsill is it on?'],
   ['最后一把画的是我的左手。下到左梯脚，握住黄铜手柄。我留在上面，咱俩一人看一面。','The last key is my left hand. Go down to the brass lever at the foot of the left stair. I’ll stay up here. We can each watch one side.']
  ],
  order:['back','right','left'],
  clues:[
   ['在上层的十一秒钟面，沿最短的针找到半圈细刻度。','Follow the shortest hand on the upper-level clock face to a half-ring of fine ticks.'],
   ['到右梯上方的平台，在微缩钟楼的窗台边找那支铅笔。','On the landing above the right stairs, look for a pencil on the model’s windowsill.'],
   ['下楼，去左梯脚握住黄铜手柄，让楼上的人也能看见。','Go down to the brass lever at the foot of the left stair so the observer above can see too.']
  ],
  discoveries:[
   ['半圈三十道刻度，每道都夹着一页黑纸。斜光下，纸面有硬笔压过的痕迹，一条屋脊每天多长出一点。','Thirty ticks, each holding a black sheet. In raking light you see lines pressed into the paper. A roofline grows a little longer every day.'],
   ['铅笔横在两扇小窗之间。笔尖朝着里面。沿它望去，三十道压痕连成了昆山的天际线。','A pencil bridges two tiny windows. Its tip points inwards. Sight along it and thirty indentations line up into the skyline of Kunshan.'],
   ['手柄一沉。两摞纸在黄铜圈里交错滑动。楼下的昆山落了日，楼上的窗户一扇扇亮起来。','The lever gives. Two stacks of paper slide past one another in a brass ring. The sun sets on Kunshan below. Windows come on one by one above.']
  ],
  reward:['双城暮盘',identities.D.prize],
  reveal:[
   ['一只小圆盘从手柄下滑出来。两座城头顶相接，红色双头指针把两边的窗台连在一起。','A little dial slides out under the lever. Two cities meet overhead. A red double-ended hand links their windowsills.'],
   ['最后一张黑纸背面，有人用铅笔压了一行小字。「你寄来的黄昏，我每天都在窗上描一遍。」','On the last black sheet a pencil has pressed a line into the back. “Every day I trace the dusk you send me against my window.”']
  ],
  ending:[
   ['我站在上面，全看见了。她把我们家过去住的那栋楼也画进去了，阳台还挂着我那件校服。','I saw it all from up here. She even drew our old building. My school uniform’s still drying on the balcony.'],
   ['陆师傅做了两只暮盘。你拿好楼下那只，楼上这只，我今晚就寄走。','Arthur made two dials. Keep the one from downstairs. I’ll send her mine tonight.'],
   ['信封上我准备写「借期十分钟」。她肯定会问，从什么时候开始算？','I’ll put “Ten-minute loan” on the envelope. She’s bound to ask when the ten minutes start.'],
   ['从她下班回家，拉开窗帘，把那支铅笔拿起来的时候。','When she gets home from work, draws back the curtain and picks up that pencil.']
  ],
  callbacks:[
   ['你说画一张她窗外的昆山。倒是我晚了一步。还好那颗金胶带贴的彗星，她忘了画，我补上了。','You suggested putting Kunshan outside her window. She beat me to it. She did leave out the gold-tape comet, so I added that.'],
   ['你说送她一段声音。我把那一分钟的风声又录了一遍，这次在末尾加了句「明年夏天，去看真的海吧」。','You suggested sending her a sound. I recorded the minute of wind again and added a line. “Next summer, let’s see the sea for real.”'],
   ['照你说的，明天再陪她等日出。这次我们把手机拿在手上，让路过的人放心。','I’ll take your advice and wait for her sunrise again tomorrow. We’ll hold on to our phones this time, for the sake of the passers-by.']
  ]
 }
};
