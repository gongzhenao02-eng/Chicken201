// Display dictionaries only. Persisted identifiers, messages, posts and filter values stay unchanged.
(()=>{
 'use strict';
 const api=window.DKU112;
 const dict=lines=>Object.fromEntries(lines.trim().split('\n').map(row=>row.split('|')));
 const page=location.pathname.split('/').pop();
 if(/\/forum\/(index\.html)?$/.test(location.pathname)){
  const market=dict(`
DKU 校园集市|DKU Market
返回 DKU 首页|Back to DKU Online
DKU 校园集市首页|DKU Market home
商品视图|Listing views
逛集市|Browse
我的发布|My listings
发布帖子|List an item
昆山杜克大学|Duke Kunshan University
校园二手集市|Campus resale
淘一件校园好物，也让闲置找到下一位同学。|Find what you need and pass along what you no longer use.
发布闲置|List an item
浏览商品|Browse items
搜索商品|Search items
搜索商品名称或关键词|Search by name or keyword
商品分类|Categories
只看在售|Available only
原型演示 · 商品保存在当前浏览器，不会发布到网络|Local demo · Listings stay in this browser and are not published online.
关闭|Close
商品名称|Item name
例如：九成新台灯|For example, a desk lamp in great condition
价格（元）|Price (CNY)
填 0 表示免费|Enter 0 for a free item
成色|Condition
请选择|Select
全新|New
九成新|Like new
八成新|Good
有使用痕迹|Signs of wear
分类（选填）|Category (optional)
校内取货地点（选填）|Campus pickup location (optional)
例如：图书馆门口|For example, the library entrance
商品描述|Description
说说商品的使用情况|Describe the item and its condition
联系方式类型|Contact method
微信|WeChat
邮箱|Email
联系方式|Contact details
请输入微信号|Enter a WeChat ID
请输入邮箱地址|Enter an email address
商品图片（选填）|Photo (optional)
商品图片预览|Photo preview
移除图片|Remove photo
取消|Cancel
发布商品|Save listing
全部|All
书籍|Books
电子产品|Electronics
生活用品|Home
服饰|Clothing
其他|Other
微积分教材|Calculus textbook
图书馆门口|Library entrance
演示帖子：教材含少量铅笔笔记。|Sample listing. A few notes in pencil.
宿舍阅读台灯|Reading lamp
学生宿舍|Residence halls
演示帖子：三档亮度，含电源。|Sample listing. Three brightness levels and a power adapter.
无线键盘|Wireless keyboard
社区中心|Community Center
演示帖子：正常使用，外壳有轻微划痕。|Sample listing. Works well, with a few small scratches on the case.
校园活动帆布袋|Campus tote bag
学术楼|Academic Building
演示帖子：免费自取。|Sample listing. Free for pickup.
免费|Free
在售|Available
已售|Sold
示例|Sample
没有符合条件的发布|No matching listings
没有找到商品|No items found
试试清除筛选，或发布你的第一件闲置。|Clear the filters or list your first item.
换个关键词或清除筛选。|Try another keyword or clear the filters.
发布第一件商品|List your first item
清除筛选|Clear filters
校内面交|Campus pickup
编辑商品|Edit item
保存修改|Save changes
示例帖子，不提供真实联系方式。|This sample listing has no real contact details.
编辑|Edit
重新上架|Relist
标记已售|Mark sold
已更新状态|Status updated
无法保存|Could not save
删除|Delete
删除此发布？|Delete this listing?
已删除|Deleted
请选择分类|Select a category
请选择 10 MB 以下的 JPG、PNG 或 WebP 图片。|Choose a JPG, PNG or WebP photo up to 10 MB.
无法读取这张图片。|Could not open this photo.
请填写商品名称、描述和联系方式。|Enter an item name, a description and contact details.
请输入有效的邮箱地址。|Enter a valid email address.
浏览器无法保存，可能是本地空间不足。可尝试缩小图片。|Not enough browser storage. Try a smaller image.
修改已保存|Changes saved
已保存到此浏览器|Saved in this browser`);
  window.DKUMarket112=value=>api.lang==='en'?(market[value]??value):value;
  api.register(market);
  api.rule(text=>text.replace(/^(\d+) 件商品$/,(s,num)=>num+' item'+(num==='1'?'':'s')));
  return;
 }
 if(/\/meet\/(index\.html)?$/.test(location.pathname)){
  api.register({'在 AB 见 · DKU Online':'Meet in AB · DKU Online','在 AB 见 · Meet in AB…':'Meet in AB…'});
  api.register({'在 AB 见 · Meet in AB…':'在 AB 见…'},'zh');return;
 }
 if(!['rooms.html','social.html','profile.html'].includes(page))return;
 const zh=dict(`
The Quad|校园广场
THE QUAD|校园广场
THE QUAD / DKU ONLINE|校园广场 / DKU ONLINE
MAKERS / DKU ONLINE|创客 / DKU ONLINE
LEARNING / DKU ONLINE|学习 / DKU ONLINE
PLAY / DKU ONLINE|运动 / DKU ONLINE
INBOX / DKU ONLINE|收件箱 / DKU ONLINE
SPACE / DKU ONLINE|星图 / DKU ONLINE
Skip to conversation|跳至对话
Skip to people|跳至好友
← Campus Home|← 校园首页
Social views|社区视图
Chats|聊天
People|好友
← People|← 好友
Group and room directory|群组与聊天室目录
Groups|群组
Chat rooms|聊天室
Rooms|房间
Quick group switch|快速切换群组
Conversation history|聊天记录
Close room directory|关闭聊天室目录
Close|关闭
DKU Student|昆杜学生
Quad Host|广场向导
Community guide|社区向导
Sample community guide.|示例社区向导。
HOST|向导
Local demo|本地演示
Local preview|本地预览
My profile|个人资料
Game dev|游戏开发
Table tennis|乒乓球
Study groups|互助学习
Photography|摄影
Design|设计
Music|音乐
Robotics|机器人
Film club|电影社
Sketching|速写
Piano|钢琴
Volunteering|志愿服务
Running|跑步
Debate|辩论
Campus tours|校园导览
Astronomy|天文
Creative writing|创意写作
Basketball|篮球
Data Science|数据科学
Botany|植物学
Prototyping in Godot|正在用 Godot 做原型
Trading playtests and building small co-op games.|开发小型合作游戏，欢迎交换试玩意见。
At the Library|在图书馆
Quiet study sprints, then good coffee.|安静学一阵，再去喝杯好咖啡。
Up for a rally|想找人打球
Always up for casual doubles and a study sprint.|喜欢轻松的双打，也愿意一起专心学习。
Sketching by the water|在水边写生
Usually drawing outside between classes.|课间经常在室外画画。
Offline|离线
Looking for a jam group and curious about sound design.|想找人一起即兴演奏，对声音设计很感兴趣。
Around campus|在校园里
Away|暂时离开
Moon Pearl|月光珍珠
Lagoon|潟湖
Coral|珊瑚
Violet Opal|紫色欧泊
Prototype playtest|游戏原型试玩
Library Game Studio|图书馆游戏工作室
Sat · 3:00 pm|周六 15:00
Bring a rough build, or come try one.|带上开发中的作品，或来体验别人的游戏。
Friday Rally Club|周五乒乓球练习
Sports Complex · 4F|综合体育馆四楼
Fri · 6:30 pm|周五 18:30
Casual doubles. No partner needed.|休闲双打，单人也能参加。
Sketch by the water|水边写生
Water Pavilion|湖心亭
Sun · 4:00 pm|周日 16:00
Bring a notebook or camera.|带上笔记本或相机。
Calculus sprint|微积分自习
Community Center|社区中心
Thu · 7:00 pm|周四 19:00
45 minutes of focus, then a coffee break.|专注学习 45 分钟，再去喝杯咖啡。
DKU Campus|昆杜校园
Campus|校园
general|综合讨论
Campus-wide hangout|全校同学都可以来聊聊
announcements|公告
Updates from around campus|校园最新消息
introductions|自我介绍
Say hello to your classmates|和同学们打个招呼
Get involved|参与活动
clubs-and-events|社团与活动
Meetups, clubs, and campus activities|聚会、社团与校园活动
study-buddies|自习搭档
Find someone to study with|找人一起学习
campus-map|校园地图
Build the campus map together|一起完善校园地图
Voice rooms|语音房
The Commons|共享客厅
Casual campus voice room|校园闲聊语音房
Game Studio|游戏工作室
Studio|工作室
showcase|作品展示
Share what you’re making|分享你正在制作的作品
playtesting|游戏试玩
Trade feedback on early builds|交流早期版本的试玩感受
find-teammates|招募队友
Meet your next collaborator|找到下一位合作者
Playtest Room|试玩室
Talk through a build|聊聊正在开发的版本
Study Hall|自习室
Study rooms|学习空间
study-lounge|自习交流
Find a study buddy or ask a question|找学习搭档或请教问题
math-help|数学答疑
Calculus, statistics, and everything in between|微积分、统计和其他数学问题
Quiet Study|安静自习
Co-study without distractions|互不打扰，一起学习
Sports & Outdoors|运动与户外
Sports|运动
rally-club|乒乓球社
Find a table tennis partner|找个乒乓球搭档
outdoors|户外
Get outside after class|下课后去户外走走
The Sideline|场边休息区
Hang out before a game|赛前聊一聊
Direct Messages|私信
Direct message|私信
Direct messages|私信
Private circle chat|私密小组聊天
Club chat|社团群聊
Project chat|项目群聊
Chat|聊天
Search for a friend first.|请先搜索一位好友。
Storage unavailable. Changes last until this page closes.|浏览器存储不可用，关闭页面后更改将丢失。
Earlier|较早
✓ Going|✓ 已报名
RSVP|报名
Shortcuts|快捷入口
Inbox|收件箱
Close rooms|关闭聊天室
New|新
Unread messages|未读消息
Text rooms|文字频道
Activities & study|活动与学习
Find people|查找好友
Voice preview|语音预览
Leave voice preview|退出语音预览
Show all friends|查看所有好友
Show unread messages|查看未读消息
Online sample|在线示例
Away sample|离开示例
No sample people match.|没有符合条件的示例好友。
Search friends|搜索好友
Search people|搜索同学
Find a friend|找一位好友
Cancel search|取消搜索
Simulate DM|模拟收到私信
Friends in the ocean|好友气泡海
Pinned messages|置顶消息
Search conversations|搜索对话
Cancel reply|取消回复
Message|发消息
Send message|发送消息
Sample chat · Messages stay on this device|示例聊天 · 消息仅保留在当前设备
Local prototype · Messages are not sent to other students|本地演示 · 消息不会发送给其他同学
Muted in preview|预览中已静音
Unmuted in preview|预览中已取消静音
Sample participant|示例成员
Join voice preview|进入语音预览
Unmute preview|取消预览静音
Mute preview|预览静音
DKU Online · Student commons|DKU Online · 学生广场
Welcome to The Quad|欢迎来到校园广场
Hang out, find your people, and see what’s happening across campus.|和同学聊聊天，结识新朋友，发现校园新鲜事。
Private-message preview · Nothing leaves this device.|私信预览 · 内容仅保存在当前设备
Today · Sample conversation|今天 · 示例对话
Conversation|对话
Messages|消息
Bubble style|气泡样式
Remove from close friends|移出亲密好友
Add to close friends|添加为亲密好友
Four close-friend spots are filled. Remove one to make room.|亲密好友已满 4 人，请先移除一位。
Jump|跳转
DM|私信
No matching messages.|没有找到匹配的消息。
Search sample and local messages across your channels and DMs.|在频道和私信中搜索示例消息与本机消息。
No pinned messages in this conversation.|这段对话还没有置顶消息。
Try calculus or playtest|试试搜索微积分或试玩
Search messages|搜索消息
Add a reaction|添加表情回应
Joined a simulated room. No microphone access.|已加入模拟语音房，未开启麦克风。
Left voice preview|已退出语音预览
Added to My plans|已加入我的计划
Removed from My plans|已从我的计划移除
RSVP changed for this session only|报名状态仅在本次会话内更新
Enter a display name.|请输入显示名称。
DKU World|昆杜世界
DKU World ↗|昆杜世界 ↗
Social|社区
Campus Atlas|校园图集
Rocket Builder|火箭工坊
Sound Archive|声音档案
Announcements|公告
Campus commons|校园广场
Clubs & events|社团与活动
Rally Club|乒乓球社
Photo Society|摄影社
Film Club|电影社
Table Seven|七号桌
Night Walkers|夜行小组
Sketch Circle|速写小组
Coffee Break|咖啡小憩
Clubs|社团
Circles|圈子
Find chats|查找群聊
Clubs orbit|社团轨道
Circles orbit|圈子轨道
Previous clubs|上一组社团
Next clubs|下一组社团
Previous circles|上一组圈子
Next circles|下一组圈子
Open one of your clubs|打开已加入的社团
Open one of your circles|打开已加入的圈子
DKU Official|昆杜官方
Friends|好友
Official channels and chat discovery|官方频道与群聊探索
Official channels|官方频道
Discover clubs|发现社团
Your circle invitations|圈子邀请
Projects|项目
Friends bubble ocean|好友气泡海
One more minute by the water|再在水边待一分钟
The last light caught the pavilion in the water just as we were packing up.|我们正收拾东西准备离开，最后一抹余晖照亮了水中的亭影。
One lap before dinner?|晚饭前跑一圈吗？
Meet at the bend by the track. Any pace works.|在跑道弯道处集合，配速不限。
My favourite patch of light in the library|图书馆里我最喜欢的一片光
Look up from the reading tables and the whole atrium changes.|从阅览桌前抬起头，整个中庭就变了模样。
A dome hiding in the autumn leaves|藏在秋叶里的穹顶
We took the long way past the observatory during our photo walk.|这次摄影散步特意绕了远路，从天文台前经过。
Anyone riding after class?|下课一起骑车吗？
We’ll meet outside the sports complex and take the quieter route back.|我们在体育馆外集合，沿安静的小路骑回来。
First stop on our campus photo walk|校园摄影散步的第一站
The South Gate sculpture makes an easy meeting point. Bring a phone or a camera.|南门雕塑很适合集合，记得带上手机或相机。
Welcome to The Quad! Pick a channel, introduce yourself, or find something to do after class.|欢迎来到校园广场！选个频道介绍自己，或找找课后活动吧。
Anyone around the Library later? I’m doing a calculus sprint before dinner.|待会儿有人去图书馆吗？我打算晚饭前复习一下微积分。
I’ll be there around 5. Also looking for a doubles partner for Friday. 🏓|我五点左右到。顺便找个周五打双打的搭档。🏓
If you’re working on a game, bring a rough build to the studio this weekend. We can trade playtests.|如果你在做游戏，这周末带个早期版本来工作室吧。我们可以互相试玩。
I’ll bring a camera. See you there!|我会带相机，到时见！
This is the campus noticeboard. For event sign-ups, visit #clubs-and-events.|这里是校园公告栏。报名活动请前往 #社团与活动。
Hey! I’m Lin. I usually sketch at the Water Pavilion after class.|大家好，我是 Lin。下课后我常去湖心亭画速写。
I’m collecting building reference photos for the campus map. Which spots should we add first?|我在为校园地图收集建筑参考照片。大家想先加哪些地点？
Looking for a calculus study buddy. I’ll bring a few practice questions.|想找个搭档一起学微积分，我会带几道练习题。
I’m testing a modular rocket builder. If you get stuck when attaching a part, tell me exactly where.|我正在测试一款模块化火箭搭建游戏。安装零件时如果卡住了，告诉我具体是哪里。
Happy to try it and send notes on what’s confusing from a first-time player’s view.|我愿意试玩，可以从新玩家的视角整理一下哪些地方看不懂。
Saturday is open for early builds. Join below if you want a spot.|周六开放早期版本试玩。想参加的话就在下面报名吧。
Anybody need a UI illustrator for a weekend prototype?|周末做原型有需要界面插画师的吗？
Sign up for a quick study sprint at the Community Center.|来报名参加社区中心的短时自习吧。
Anyone want to compare notes on the Fundamental Theorem of Calculus?|有没有人想对一下微积分基本定理的笔记？
Two tables on Friday. Come solo and we’ll match partners.|周五有两张球台，一个人来也可以，我们帮忙配对。
I’m heading to the Water Pavilion on Sunday if anyone wants to join.|周日我要去湖心亭，有人一起吗？
I’ve got a new Rocket Builder build ready. Want to try it?|火箭工坊的新版本做好了，想试试吗？
I’ll be in the Game Studio this afternoon if you want to trade playtests.|今天下午我在游戏工作室，想交换试玩可以来找我。
I found a good practice problem for the calculus sprint. Want me to send it?|我找到一道适合微积分自习的好题，要发给你吗？
I grabbed a table by the Library entrance.|我在图书馆门口占到了一张桌子。
We have one open spot for Friday doubles. Want in?|周五双打还差一人，来吗？
I can bring an extra paddle if you need one.|需要的话我可以多带一副球拍。
I took a few reference shots for the campus map today.|今天我拍了几张校园地图的参考照片。
Want to sketch by the Water Pavilion this weekend?|周末想去湖心亭写生吗？
I made a short sound loop for the prototype. Want to hear it?|我给游戏原型做了一段循环音效，想听听吗？
Do you know anyone who wants to join a campus jam?|你认识想参加校园即兴演奏的同学吗？
Hi! Want to catch up after class?|你好！下课后一起聊聊吗？
I’d love to tell you about what I’m working on.|我很想和你聊聊最近在做的东西。
Hey! What are you building?|嗨！你最近在做什么项目？
Hey! What are you studying right now?|嗨！你现在在学什么？
Hi! Up for a table tennis rally?|嗨！想打会儿乒乓球吗？
Want to sketch at the pavilion?|想去亭子里写生吗？
Hey! Want to chat about music?|嗨！想聊聊音乐吗？
Hey! Nice to see you on The Quad.|你好，很高兴在校园广场见到你。
`);
 for(const [time,place] of [['Sat · 3:00 pm','Library Game Studio'],['Fri · 6:30 pm','Sports Complex · 4F'],['Sun · 4:00 pm','Water Pavilion'],['Thu · 7:00 pm','Community Center']]){
  zh[time+' · '+place]=zh[time]+' · '+zh[place];
 }
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const term=s=>has(zh,s)?zh[s]:s;
 for(const item of ['Robotics','Film club','Sketching','Piano','Volunteering','Running','Debate','Campus tours','Astronomy','Creative writing','Basketball','Data Science','Botany']){
  zh['Interested in '+item.toLowerCase()+' and meeting other students.']='喜欢'+term(item)+'，希望认识更多同学。';
 }
 function localization(s){
  if(has(zh,s))return zh[s];
  const parts=s.split(' · ');
  if(parts.length>1)return parts.map(localization).join(' · ');
  return s.replace(/Quad Host/g,'广场向导').replace(/^(\d+) unread rooms?$/,'$1 个房间有新消息')
   .replace(/^(\d+) unread messages?$/,'$1 条未读消息')
   .replace(/^(Online sample|Away sample), (\d+) unread messages?$/,(m,status,n)=>term(status)+'，'+n+' 条未读消息')
   .replace(/^(\d+) text$/,'$1 个文字频道').replace(/^(\d+) voice$/,'$1 个语音房')
   .replace(/^(\d+) conversations$/,'$1 段对话').replace(/^(\d+) match(es)?$/,'$1 个匹配结果')
   .replace(/^(\d+) friends?$/,'$1 位好友').replace(/^(\d+)\/4 spots$/,'已用 $1/4 个名额')
   .replace(/^Demo message from (.*)$/,'来自 $1 的示例消息')
   .replace(/^Reply(ing)? to (.*)$/,'回复 $2')
   .replace(/^React (.+)$/,'回应 $1')
   .replace(/^Add reaction to (.*)$/,'回应 $1 的消息')
   .replace(/^Message (.*)$/,(m,name)=>'发消息给 '+localization(name))
   .replace(/^#\s*(.+)$/,(m,name)=>'#'+term(name))
   .replace(/^(.+)\. This is a simulated voice room\. No microphone access or audio calls\.$/,(m,v)=>term(v)+'。这是模拟语音房，不会启用麦克风或发起通话。')
   .replace(/^(.+) chat$/,(m,v)=>term(v)+'群聊')
   .replace(/^(打开|加入|退出|离开|Open|Leave|Join) (.+)$/,(m,a,n)=>({Open:'打开',Join:'加入',Leave:'退出'}[a]||a)+' '+term(n));
 }
 window.DKUSocial112=localization;
 api.register(zh,'zh');api.rule(localization,'zh');
 // A locale switch may happen while a post or backup status is still visible.
 if(page==='social.html'){
  const addStatuses=()=>{
   const en={},cn={};
   for(const key of ['post.added','post.saving','post.failed','backup.done','backup.empty','backup.failed','backup.large','orbit.local','photo.type','photo.open','photo.save']){
    const pair=window.CampusWords?.[key];
    if(pair?.[0]&&pair[1]){en[pair[0]]=pair[1];cn[pair[1]]=pair[0];}
   }
   api.register(en);api.register(cn,'zh');
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',addStatuses,{once:true});
  else addStatuses();
 }
})();
