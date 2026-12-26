extends RefCounted
# The relay has its own journal entry. It never supplies a painter answer,
# a room seal, or an ending for Platform Zero.
const SOURCE="res://pack/relay105.json"
const PREFIX="relay105/"
var d:
    get:return h.dorm
var h
var g
var story={}
var step=0
var ending=0
var speaker=-1
var page=""
var read_only=false
var save_failed=false
var missed=0

func install(dorm):
    h=dorm.h
    g=dorm.g
    if not FileAccess.file_exists(SOURCE):return
    var data=JSON.parse_string(FileAccess.get_file_as_string(SOURCE))
    if data is Dictionary and data.get("chapters",[]).size()==8 and data.get("endings",[]).size()==2:
        story=data

func restore():
    step=0
    ending=0
    speaker=-1
    page=""
    save_failed=false
    for token in g.j.progress:
        if not token.begins_with(PREFIX):continue
        var tail=token.trim_prefix(PREFIX)
        if tail.length()!=3 or tail[1]!="/" or tail[0] not in "012345678" or tail[2] not in "012":continue
        if tail[0]!="8" and tail[2]!="0":continue
        step=int(tail[0])
        ending=int(tail[2])
        return

func record(next,choice):
    if g.store.owner!=h.old_owner:return false
    var rows=g.j.progress.filter(func(k):return not k.begins_with(PREFIX))
    if rows.size()>=500:
        h.label(h.panel.get_child(0),h.tr2("日志已满，请先清理其他记录。","The journal is full. Make room before continuing."))
        return false
    rows.append(PREFIX+"%d/%d"%[next,choice])
    g.j.progress=rows
    step=next
    ending=choice
    save_failed=not g.save()
    return true

func active_at(i):
    return not story.is_empty() and not ending and destination()==i

func destination():
    return mini(step,7)

func heading():
    return g.local(story.title)+"     %d / 8"%step

func objective():
    if ending:return "✓   "+g.local(story.endings[ending-1].title)+"   ·   "+g.local(story.endings[ending-1].souvenir)
    if step==8:return h.tr2("回 H 栋找小纪，决定这场放映的开场。","Meet Ji in H to decide how to open the screening.")
    return g.local(story.chapters[step].task)

func items():
    var inventory=PackedStringArray()
    for i in step:
        inventory.append(char(65+i)+"  "+g.local(story.chapters[i].item))
    return "    /    ".join(inventory)

func walk_title():
    return h.tr2("步行到 15","Walk to 15")+char(65+destination())+h.tr2(" 正门"," front door")

func list_task():
    if not story:return
    g.line(heading(),21)
    g.meter(step,8)
    if step==0:g.line(g.local(story.intro))
    g.line(objective(),18)
    if step:g.line(items(),16)
    if not g.pond.room and not ending:
        if g.s.scene=="campus":g.button(walk_title(),walk)
        elif d.matches(destination(),g.s.last):
            g.button(h.tr2("进入主题厅","Visit lobby"),d.reopen)

func here():
    return d.current if d.current>=0 else 5

func walk():
    if not story or g.pond.room or ending or h.old_owner!=g.store.owner:return
    if h.room:h.leave()
    if g.s.scene=="campus":g.passage.walk(d.front(destination()))

func map_link(bar):
    if story:h.button(bar,h.tr2("联动任务","Relay")+"  %d/8"%step,journal)

func journal():
    if not h.room or not story:return
    var pane=panel("journal",536 if step else 354)
    h.label(pane,g.local(story.intro),18)
    h.label(pane,objective(),20).modulate=Color("ffe2a4")
    if not ending and destination()==here():
        h.label(pane,d.guide() if here()!=5 else h.tr2("终厅右侧靠近画家，交谈时点选联动任务。","Speak to the painter on the right in the final hall and choose the relay."))
    if step:
        var grid=GridContainer.new()
        grid.columns=2
        pane.add_child(grid)
        for i in step:
            var btn=h.button(grid,char(65+i)+"   ·   "+g.local(story.chapters[i].item),evidence.bind(i))
            btn.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
    var bar=row(pane)
    if ending:h.button(bar,h.tr2("回看放映","Review film"),screening)
    h.button(bar,h.tr2("返回地图","Floor plan"),h.floorplan)
    if not ending and destination()!=here():h.button(bar,walk_title(),walk)
    h.button(bar,h.tr2("继续探索","Continue"),h.close)

func evidence(i):
    if not h.room or h.state!="relay" or i<0 or i>=step:return
    var c=story.chapters[i]
    var pane=panel("evidence",454)
    h.label(pane,char(65+i)+"   ·   "+g.local(c.name)+"    /    "+g.local(c.item),19).modulate=Color("98d9e9")
    for line in c.lines:h.label(pane,g.local(line),18)
    h.label(pane,"✓   "+g.local(c.options[int(c.correct)]),17).modulate=Color("ffdc97")
    h.label(pane,g.local(c.reply),18)
    h.button(pane,h.tr2("返回请柬","Invitation"),journal)

func screening():
    if not h.room or h.state!="relay" or not ending:return
    var film=story.endings[ending-1]
    var pane=panel("screening",430)
    h.label(pane,g.local(film.title),21)
    for line in film.lines:h.label(pane,g.local(line),19)
    h.label(pane,g.local(film.souvenir),17).modulate=Color("ffdc97")
    h.button(pane,h.tr2("返回请柬","Invitation"),journal)

func invite(pane,i):
    if not story:return
    var prefix=h.tr2("联动任务","Relay") if active_at(i) else h.tr2("放映后","After the show") if ending else h.tr2("问起短片","Ask about the film")
    if g.climate.p.bind!="R":prefix+="   ·   R"
    if active_at(i):prefix="◆  "+prefix
    h.button(pane,prefix+"     "+heading(),open_story.bind(i))

func near(i):
    if not h.room or not g.active or g.pond.room or h.old_owner!=g.store.owner or i!=here():return false
    if i==5:return h.nearest=="painter" and h.pos.distance_to(h.PAINTER_POS)<=h.PAINTER_REACH
    return h.nearest=="host" and h.pos.distance_to(h.room.clerk)<2.32

func open_story(i):
    if not story or h.state not in ["host","talk"] or not near(i):return
    speaker=i
    missed=0
    read_only=i<step
    if i>step:show_page("early")
    elif i==7 and step==8 and not ending:show_page("final")
    elif read_only:show_page("again")
    else:show_page("first")

func row(pane):
    var bar=HBoxContainer.new()
    bar.add_theme_constant_override("separation",10)
    pane.add_child(bar)
    return bar

func panel(mode,height):
    page=mode
    var pane=h.popup("relay",876,height)
    h.toast.hide()
    h.veil.hide()
    h.label(pane,heading(),21).modulate=Color("f2c980")
    return pane

func retry():
    if not near(speaker) or h.state!="relay":return
    save_failed=not g.save()
    show_page(page)

func show_page(mode):
    if not near(speaker):return
    var chapter=story.chapters[speaker]
    var pane=panel(mode,518 if mode in ["question","wrong","final"] else 396)
    h.label(pane,"15"+char(65+speaker)+"     ·     "+g.local(chapter.name),18).modulate=Color("98d9e9")
    if mode=="first":
        var origin=h.tr2("带来    ·    ","Brought along    ·    ")+g.local(story.chapters[speaker-1].item) if speaker else g.local(story.intro)
        h.label(pane,origin,17).modulate=Color("ffdc97")
    var text=""
    match mode:
        "early":text=g.local(chapter.early)
        "again":text=g.local(chapter.after[ending-1]) if ending else g.local(chapter.reply)
        "first","second":text=g.local(chapter.lines[0 if mode=="first" else 1])
        "question","wrong":text=g.local(chapter.question)
        "reward":text=g.local(chapter.reply)
        "final":text=g.local(story.endingQuestion)
        "credits","last":text=g.local(story.endings[ending-1].lines[0 if mode=="credits" else 1])
    var body=h.label(pane,text,22 if g.climate.p.large else 19)
    body.add_theme_constant_override("line_spacing",5)
    body.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
    body.size_flags_vertical=Control.SIZE_EXPAND_FILL
    if mode in ["question","wrong"]:
        if mode=="wrong":h.label(pane,g.local(chapter.hint),17).modulate=Color("ffdc97")
        for i in 3:
            var btn=h.button(pane,str(i+1)+"     "+g.local(chapter.options[i]),answer.bind(i))
            btn.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
            btn.disabled=missed & (1<<i) != 0
    if mode=="final":
        h.label(pane,h.tr2("决定会保存在当前档案里，八个人都会记得。","This decision stays in your profile. All eight residents will remember.")).modulate=Color("ffdc97")
        for i in 2:
            var btn=h.button(pane,str(i+1)+"     "+g.local(story.endings[i].choice),choose.bind(i+1))
            btn.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
    if mode in ["reward","again"]:
        h.label(pane,"✓   "+g.local(chapter.item),18).modulate=Color("ffdc97")
    if mode in ["reward","early","again","last"]:
        h.label(pane,objective(),17).modulate=Color("98d9e9")
    if mode=="last":
        h.label(pane,h.tr2("再去见见八位老朋友，听听他们散场后的故事。","Visit the eight residents again to hear what stayed with them."))
    if save_failed:h.button(pane,h.tr2("保存失败，点击重试","Save failed · Retry"),retry)
    var bar=row(pane)
    if mode in ["second","question","wrong","last"]:
        h.button(bar,h.tr2("← 上一句","← Back"),previous)
    if mode in ["first","second","credits"] or mode=="reward" and step==8:
        h.button(bar,h.tr2("继续  ·  空格","Next  ·  Space"),advance)
    if mode=="again":
        h.button(bar,h.tr2("重听证词","Replay"),show_page.bind("first"))
        if ending:h.button(bar,h.tr2("重看结尾","View ending"),show_page.bind("credits"))
    if mode in ["reward","early","again"] and not ending and destination()!=speaker:
        h.button(bar,walk_title(),walk)
    h.button(bar,h.tr2("暂别  ·  Esc","Leave  ·  Esc"),h.close)

func answer(i):
    if h.state!="relay" or page not in ["question","wrong"] or not near(speaker):return
    if i not in [0,1,2] or speaker!=step or read_only or ending:return
    if i!=story.chapters[speaker].correct:
        missed|=1<<i
        show_page("wrong")
    elif record(step+1,0):show_page("reward")

func choose(i):
    if h.state!="relay" or page!="final" or not near(7) or speaker!=7:return
    if step!=8 or ending or i not in [1,2]:return
    if record(8,i):show_page("credits")

func advance():
    match page:
        "first":show_page("second")
        "second":show_page("again" if read_only else "question")
        "reward":
            if step==8 and not ending:show_page("final")
        "credits":show_page("last")

func previous():
    match page:
        "second":show_page("first")
        "question","wrong":show_page("second")
        "last":show_page("credits")

func key(k):
    if k==KEY_ESCAPE:h.close()
    elif page in ["evidence","screening"] and k in [KEY_LEFT,KEY_BACKSPACE,KEY_PAGEUP]:journal()
    elif k in [KEY_LEFT,KEY_BACKSPACE,KEY_PAGEUP]:previous()
    elif k in [KEY_SPACE,KEY_ENTER,KEY_KP_ENTER,KEY_RIGHT,KEY_PAGEDOWN,OS.find_keycode_from_string(g.climate.p.bind)]:advance()
    elif k in [KEY_1,KEY_2,KEY_3]:
        if page=="final":choose(k-KEY_1+1)
        else:answer(k-KEY_1)
