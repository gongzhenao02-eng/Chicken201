extends RefCounted
# One private record per owner. The F star is derived from the painter's
# answer, never from a stamp in another chapter.
const Room=preload("res://dorm_space101.gd")
const SUFFIX=["i-east-1biof3v","i-west-1bk3dx4","ii-east-16t0bhr","ii-west-16s5jzg",
    "iii-east-1ft7vte","iii-west-1fsd4b3","iv-east-1jg9ohs","iv-west-1jfewzh"]
# Keep the V101 east/west doors for old markers and saves. The additional
# entrances are the actual north and south door IDs from the campus survey.
const FRONTS=["i-south-1h6ymxn","i-north-1h6ylej","ii-south-1h9g13j","ii-north-1h9fzkf",
    "iii-south-1h74dte","iii-north-1h74caa","iv-south-1ib6674","iv-north-1ib64o0"]
const PREFIX="door:undergraduate-student-residence-courtyard-"
const TITLE=[["银杏邮局","Autumn Post"],["深海水族馆","Below the Lake"],["时光电影院","Screen Nine"],
    ["颠倒钟楼","Eleven Seconds"],["午夜食堂","11:59 Café"],["世界艺术长廊","Art Gallery"],
    ["霓虹游戏厅","Neon Arcade"],["云端车站","Homebound"]]
const NAMES=[["老邵","Shao"],["阿潜","Qian"],["孟姐","Meng"],["陆师傅","Lu"],["梅姨","Mei"],["画家","Painter"],["小唐","Tang"],["小纪","Ji"]]
const OBJECT=[["退件灯箱","Light box"],["观景窗铜闸","Brass valve"],["金座代用票","Gold seat ticket"],["微缩钟楼","Clock model"],
    ["双人托盘","Serving tray"],[],["G-00 控制台","G-00 controls"],["车厢 01 的半张票","Half ticket"]]
const TASK=[
    ["把带七枚退件戳的纸移到灯下。叶片中线在第 7 格。","Slide the returned envelope over the light. The leaf vein crosses slot 7."],
    ["扶手亮过两次，第三次亮得久。按照它的节奏回应。","The rail flashed twice, then lingered on the third flash. Repeat its rhythm."],
    ["把胶片转回第十七格。雨伞抬起的那一刻，看看画面右侧。","Turn the reel to frame 17. Watch the right edge as the umbrella tilts."],
    ["秒针快了十一秒。把四秒还给木板，再把七秒还给栏杆。","The clock gained eleven seconds. Give four back to the planks, then seven to the railing."],
    ["小桌塞不下电脑。哪一处垫高了碗，右侧的鼠标垫就能空出来？","The laptop needs room. Where can a bowl sit above the mouse mat?"],
    [],
    ["第一次回球完全自动。挡雨率 100%，参与次数 0。把右边的摇杆还给玩家。","Automatic play kept the umbrella perfectly dry. Player inputs, zero. Return control to the right stick."],
    ["翻开 01 车窗下的桌板。纸杯留下的水圈里能看见什么？","Open the tray table in coach 01. What is inside the ring left by the paper cup?"]]
const FOUND=[
    ["两半银杏叶合上了。纸背有一句压痕，「下回给你也做一个。」","Two halves of the leaf line up. On the back, an impression reads, “I’ll make one for you too.”"],
    ["水静下来。第三块木板上是一双鞋，旁边还有一道折返的波纹。","The water clears. Two shoes pause on the third plank, a ripple doubles back."],
    ["画面右缘伸出一枚箭头，戳了戳书包上的反光条。原来那个人回头是有原因的。","A cursor taps the reflective strip on a backpack. Now we know why the walker turned."],
    ["桥上的人停下四秒，回头又走了七秒。白光终于追上了他。","Four seconds to stop. Seven to retrace his steps. The light finally caught up."],
    ["桌边有两道肘印。餐巾纸上有人写，「我就说了一句手酸，他把我的活儿给改没了。」","Two worn spots on the table. A note reads, “I only said my hand hurt. He coded my whole job away.”"],
    [],
    ["你让伞往旁边偏了一点。桥上的人第一次回了头。","You move the umbrella to one side. For the first time the walker turns."],
    ["靠窗座里夹着半张票，背面写着「有人坐，请勿收走」。","A torn ticket reads, “This seat is taken. Please leave the ticket here.”"]]
const PROMPT=[
    ["这封信退了七次。你替我补一个地址吧。","Seven returns. Where would you send it?"],
    ["玻璃那头在等你回话。","Someone beyond the glass is waiting."],
    ["我们差点把男二号裁掉。你想怎么放这七秒？","We nearly cropped out the second lead. How do we show those seven seconds?"],
    ["我把他停下来的时间都删了。十一秒，你想放回哪儿？","I cut every pause. Where would you put those eleven seconds?"],
    ["两碗面，一只荷包蛋。你看怎么分？","Two bowls and one egg. How do you share it?"],
    [],
    ["手酸可以歇会儿。那我回来按哪个键？","Rest your hands. But what do you press when you come back?"],
    ["有人买了一张半的票。那半张，留个什么座？","A ticket and a half. Where should the other passenger sit?"]]
const OPTIONS=[
    [["相片背面","Back of the photo"],["下一张空椅子","Next empty chair"]],
    [["原样回敲","Repeat the pattern"],["再多敲一下","Add a fourth beat"]],
    [["保留宽画面","Show the wide frame"],["先窄后宽","Reveal the edge later"]],
    [["第三块木板","Third plank"],["桥的尽头","End of the bridge"]],
    [["给右边那碗","Right-hand bowl"],["另拿一只小碟","A separate plate"]],[],
    [["按住才跟随","Hold to follow"],["碰一下就接管","Tap to take over"]],
    [["靠窗","Window"],["过道","Aisle"]]]
const SEALS=[["银杏叶","Ginkgo"],["鲸鱼","Whale"],["胶片","Film"],["怀表","Watch"],["汤碗","Bowl"],["星星","Star"],["手柄","Gamepad"],["车票","Ticket"]]
const ENDINGS=[["按下十秒自拍","Set the self-timer"],["沿灯走回去","Follow the lights"],["把伞靠在餐车边","Stop for noodles"]]
const LAST=[
    ["摄影师跑进最后一秒。相纸上，桥的两头都有人。","The photographer slips into the last second. Both ends of the bridge are occupied."],
    ["没有人再按快捷键。两个人轮流把伞往对方那里推。","No shortcuts this time. They take turns pushing the umbrella toward each other."],
    ["两碗面都还热着。右边那张椅子终于被往外拉开。","Both bowls are still warm. Someone pulls out the chair on the right."]]
var g
var h
var current=-1
var pending=-1
var decisions={}
var clues={}
var endings=0
var dial
var stage=0
var doors={}
var fronts={}
var relay=preload("res://relay105.gd").new()

func install(hall):
    h=hall
    g=h.game
    relay.install(self)
    for i in 8:
        for id in [front(i),key(i)]:
            doors[id]=i
            var primary=id==front(i)
            if primary:fronts[id]=true
            if id==h.DOOR:continue # The west gallery portal has its own frame.
            var d=g.s.doors[id]
            var p=g.s.world(d.trigger.x,d.trigger.y,"campus")
            p.y=g.world.actor.ground(p.x,p.z)+(3.74 if primary else 3.55)
            var marker=Label3D.new()
            marker.text="15"+char(65+i)+("   ·   LOBBY" if primary else "")
            marker.font=preload("res://journal.tres").default_font
            marker.font_size=54
            marker.pixel_size=.008
            marker.modulate=Color("ffe1a0")
            marker.outline_size=6
            marker.visibility_range_end=65.
            g.world.stage.add_child(marker)
            marker.position=p+Vector3(d.dx*.62,0,d.dy*.62)
            marker.rotation.y=atan2(d.dx,d.dy)

func key(i):
    return PREFIX+SUFFIX[i]

func front(i):
    return PREFIX+FRONTS[i]

func matches(i,id):
    return doors.get(id,-1)==i

func title(i):
    return "15"+char(65+i)+"   ·   "+g.local(TITLE[i])

func restore(r):
    pending=-1
    current=-1
    decisions={}
    clues={}
    endings=0
    relay.restore()
    if not r is Dictionary:return
    var answers=r.get("answers",{})
    var items=r.get("items",{})
    for i in 8:
        if i==5:continue
        var k=str(i)
        if items is Dictionary and items.get(k)==true:clues[k]=true
        if answers is Dictionary and typeof(answers.get(k)) in [TYPE_INT,TYPE_FLOAT] and (answers[k]==0 or answers[k]==1):
            decisions[k]=int(answers[k])
            clues[k]=true
        if r.get("inside")==k and matches(i,g.s.last) and g.s.scene==g.s.doors[g.s.last].scene:pending=i
    if count()==8 and typeof(r.get("endings")) in [TYPE_INT,TYPE_FLOAT]:
        endings=clampi(int(r.endings),0,7)

func record():
    return {"floorplan":102,"answers":decisions,"items":clues,"inside":str(current),"endings":endings}

func count():
    return decisions.size()+int(h.choice>=0)

func arrive(id):
    if current>=0 or h.room or g.pond.room!="" or g.s.scene=="campus":return
    if not doors.has(id) or g.s.last!=id or g.s.scene!=g.s.doors[id].scene:return
    pending=doors[id]
    h.queued="dorm"

func list_rooms():
    relay.list_task()
    g.line(h.tr2("往右一点   ·   八栋宿舍","A Little to the Right   ·   Lobbies")+"   %d / 8"%count(),21)
    for i in 8:
        var label=("✓  " if (h.choice>=0 if i==5 else decisions.has(str(i))) else "")+title(i)
        if g.s.scene=="campus" and not g.pond.room:
            g.button(label+"   ·   "+h.tr2("步行到正门","Walk to front door"),g.passage.walk.bind(front(i)))
        elif matches(i,g.s.last) and g.s.scene==g.s.doors[g.s.last].scene and not g.pond.room:
            g.button(label+"   ·   "+h.tr2("回到主题厅","Visit lobby"),reopen)
        else:g.line(label,16)
    if count()==8:g.line(h.tr2("八枚章已集齐。回 H 栋找小纪。","All eight seals collected. Return to Ji in H."))

func reopen():
    g.resume()
    arrive(g.s.last)

func build():
    var id=pending
    pending=-1
    if id<0 or id==5 or not matches(id,g.s.last) or g.s.scene!=g.s.doors[g.s.last].scene:return null
    current=id
    var n=Room.new()
    h.add_child(n)
    n.build(g,id,decisions.has(str(id)),g.local(OBJECT[id]))
    n.badge.text=g.local(NAMES[id])
    return n

const DIRECTIONS=[
    ["右前方的退件柜台有灯箱。绕过银杏树，老邵在左后方信件柜台前。","Use the light box at Returns on the right. Go around the tree to Shao by Letters on the far left."],
    ["沿圆池前沿找铜闸，再向右绕到鲸鱼侧面的阿潜身边。","Find the valve at the near rim of the tank. Circle right to Qian beside the whale."],
    ["找左边金色座椅上的票。沿后排过道向右走进放映间找孟姐。","Find the gold seat on the left. Take the rear aisle to Meng in the projection booth on the right."],
    ["入口右侧栏杆边有微缩钟楼。从机械井任意一侧上楼，在高台上找陆师傅。","Check the miniature by the right rail. Take either staircase around the shaft to Lu upstairs."],
    ["沿厨房向右拐，找到两碗面的小桌，再回到转角柜台找梅姨。","Turn right at the kitchen for the table with two bowls. Visit Mei at the counter on the corner."],
    [],
    ["左侧六角灯下是 G-00。穿过街机群，到最里面的右侧机区找小唐。","Find G-00 under the hexagon lights on the left. Cross the cabinets to Tang in the far right bay."],
    ["沿站台向左，到车厢窗下的桌板看票。沿列车向右走，到候车室找小纪。","Go left along the train to the tray table. Walk right to Ji in the waiting lounge."]]

func guide():
    return g.local(DIRECTIONS[current])

func frame(dt):
    var n=h.room
    n.frame(dt,g.j.quiet,h.pos)
    if h.state:return
    h.nearest=""
    var prompt=""
    if h.pos.y> -1.72 and absf(h.pos.x)<1.8:
        h.nearest="exit"
        prompt=h.tr2("回到校园","Return to campus")
    elif h.pos.distance_to(n.anchor)<2.19:
        h.nearest="clue"
        prompt=g.local(OBJECT[current])
    elif h.pos.distance_to(n.clerk)<2.32:
        h.nearest="host"
        prompt=g.local(NAMES[current])+("   ◆" if relay.active_at(current) else "")
    h.pointer.visible=h.nearest!=""
    if h.pointer.visible:h.pointer.text=g.climate.p.bind+"   ·   "+prompt

func explain():
    var pane=h.popup("map",804,494)
    h.label(pane,title(current)+"     %d / 8"%count(),23)
    var diagram=preload("res://dorm_map102.gd").new()
    diagram.custom_minimum_size=Vector2(0,242)
    diagram.room=h.room
    diagram.here=h.pos
    diagram.facing=h.orbit.yaw
    pane.add_child(diagram)
    var row=HBoxContainer.new()
    pane.add_child(row)
    for item in [[h.tr2("你","You"),"76ffff"],[("✓  " if clues.has(str(current)) else "")+g.local(OBJECT[current]),"ffbe55"],[("✓  " if decisions.has(str(current)) else "")+g.local(NAMES[current]),"eb9ae9"],[h.tr2("出口","Exit"),"ffecca"]]:
        var l=h.label(row,item[0],16)
        l.modulate=Color(item[1])
    h.label(pane,guide())
    var bar=HBoxContainer.new()
    pane.add_child(bar)
    h.button(bar,h.tr2("继续探索","Continue"),h.close)
    relay.map_link(bar)
    h.button(bar,h.tr2("进入原宿舍","Original residence"),h.leave.bind(true,true))
    h.button(bar,h.tr2("回到校园","Return to campus"),h.leave)


func inspect():
    if h.nearest=="exit":
        h.leave()
        return
    if h.nearest=="host":
        speak()
        return
    if h.nearest!="clue":return
    if clues.has(str(current)):
        reveal()
        return
    stage=0
    var pane=h.popup("clue",746,306,true)
    h.label(pane,g.local(OBJECT[current]),22)
    h.label(pane,g.local(TASK[current]))
    dial=h.label(pane,"",20)
    var row=HBoxContainer.new()
    pane.add_child(row)
    match current:
        0,2:
            var n=HSlider.new()
            n.min_value=1
            n.max_value=12 if current==0 else 24
            n.step=1
            n.value=1
            n.custom_minimum_size=Vector2(460,38)
            n.size_flags_horizontal=Control.SIZE_EXPAND_FILL
            row.add_child(n)
            n.value_changed.connect(func(value):dial.text="%02d / %02d"%[int(value),n.max_value])
            dial.text="01 / %02d"%n.max_value
            h.button(row,h.tr2("确认","Confirm"),func():attempt(int(n.value)))
        1:
            h.button(row,h.tr2("短","Short"),attempt.bind(0))
            h.button(row,h.tr2("长","Long"),attempt.bind(1))
        3:
            h.button(row,"+ 4 s",attempt.bind(4))
            h.button(row,"+ 7 s",attempt.bind(7))
        4:
            h.button(row,h.tr2("教材上","On the books"),attempt.bind(1))
            h.button(row,h.tr2("电脑上","On the laptop"),attempt.bind(0))
        6:
            h.button(row,h.tr2("自动跟随","Keep automatic"),attempt.bind(0))
            h.button(row,h.tr2("手动移伞","Move umbrella"),attempt.bind(1))
        7:
            h.button(row,h.tr2("小箭头","A cursor"),attempt.bind(1))
            h.button(row,h.tr2("邮票","A stamp"),attempt.bind(0))
    h.button(pane,h.tr2("先离开","Leave"),h.close)

func attempt(value):
    if h.state!="clue" or h.nearest!="clue":return
    var pattern=[[7],[0,0,1],[17],[4,7],[1],[],[1],[1]][current]
    if value!=pattern[stage]:
        stage=0
        dial.text=h.tr2("还差一点，再试一次。","Try again.")
        return
    stage+=1
    if stage<pattern.size():
        dial.text="%d / %d"%[stage,pattern.size()]
        return
    clues[str(current)]=true
    g.save()
    reveal()

func reveal():
    var pane=h.popup("found",742,216,true)
    h.label(pane,g.local(FOUND[current]),20)
    h.button(pane,h.tr2("查看地图，前往","View map to ")+g.local(NAMES[current]),explain)
    h.button(pane,h.tr2("继续探索","Continue"),h.close)

func speak():
    var k=str(current)
    var pane=h.popup("host",844,366,true)
    h.label(pane,g.local(NAMES[current]),22)
    if not clues.has(k):
        h.label(pane,h.tr2("按 M 查看位置，请先调查","Press M for the map. First examine ")+g.local(OBJECT[current]))
    elif decisions.has(k):
        h.label(pane,"✓  "+g.local(SEALS[current])+"     ·     "+g.local(OPTIONS[current][decisions[k]]))
        h.label(pane,g.local(FOUND[current]))
        if current==7 and count()==8:h.button(pane,h.tr2("第零站台","Platform Zero"),finale)
    else:
        h.label(pane,g.local(PROMPT[current]),20)
        var row=HBoxContainer.new()
        pane.add_child(row)
        for i in 2:h.button(row,str(i+1)+"   "+g.local(OPTIONS[current][i]),pick.bind(i))
    relay.invite(pane,current)
    h.button(pane,h.tr2("暂别","Leave"),h.close)

func pick(i):
    if h.state!="host" or h.nearest!="host" or not clues.has(str(current)) or decisions.has(str(current)) or i not in [0,1]:return
    decisions[str(current)]=i
    h.room.finish_task(true)
    g.save()
    h.close()
    h.tell(g.local(SEALS[current])+h.tr2("章已收好"," seal collected")+"    %d / 8"%count())
    if current==7 and count()==8:finale()

func finale():
    if current!=7 or count()!=8:return
    h.toast.hide()
    var pane=h.popup("finale",750,354)
    h.label(pane,h.tr2("第零站台   ·   往右一点","Platform Zero   ·   A Little to the Right"),24)
    h.label(pane,h.tr2("车窗映出西溪木桥。照片里只有一个人，伞却伸向空处。小满说，「往右一点，我又没拍进去。」这次，你把方向交还给了她。","Creek Walk appears in the train window. A lone figure holds an umbrella over empty air. “A little to the right,” says Man. “You missed me again.” This time you hand back the controls."))
    for i in 3:h.button(pane,("✓   " if endings&(1<<i) else "")+g.local(ENDINGS[i]),choose_end.bind(i))
    h.button(pane,h.tr2("留在车站","Stay here"),h.close)

func choose_end(i):
    if h.state!="finale" or count()!=8 or i not in [0,1,2]:return
    endings|=1<<i
    g.save()
    var pane=h.popup("credits",714,230)
    h.label(pane,g.local(ENDINGS[i]),23)
    h.label(pane,g.local(LAST[i]))
    h.button(pane,h.tr2("回到站台","Return"),h.close)
