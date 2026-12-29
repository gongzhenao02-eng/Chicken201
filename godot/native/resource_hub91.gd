extends RefCounted

# Hub pages use the campus history stack. The catalog, detail view, official
# links, bookmarks and saved searches remain owned by the existing game.
var game

func _init(app):
    game=app

func _items(ids):
    var result=[]
    for id in ids:
        var t=game.data.targets.get(id)
        if t and not t.get("retired",false) and t.kind in ["RESOURCE","PLACE"] and id not in result:
            result.append(id)
    return result

func _entry(page):
    var parts=page.split(":",true,2)
    if parts.size()==3 and parts[1] in ["groups","trails"]:
        for entry in game.data.hub91.get(parts[1],[]):
            if entry.id==parts[2]:return entry
    return {}

func heading(page):
    match page:
        "hub91:trails":return game.local(["按任务查找","Find by task"])
        "hub91:groups":return game.local(["按类别浏览","Categories"])
        "hub91:saved":return game.local(["收藏的资源与地点","Saved resources and places"])
    if page.begins_with("hub91:related:"):
        return game.title(page.trim_prefix("hub91:related:"))+" · "+game.text("resources")
    return _entry(page).get(game.j.lang,game.text("resources"))

func _link(label,page):
    var b=game.button(label,game.show_page.bind(page))
    b.set_meta("action",page)
    return b

func _row(pages):
    var row=HBoxContainer.new()
    row.add_theme_constant_override("separation",8)
    game.list.add_child(row)
    for page in pages:
        var b=_link(pages[page],page)
        b.size_flags_horizontal=Control.SIZE_EXPAND_FILL
        b.reparent(row,false)

func header():
    _row({"hub91:trails":game.local(["办事指南","By task"]),
          "hub91:groups":game.local(["资源分类","Categories"]),
          "hub91:saved":game.local(["我的收藏","Saved"])+"  "+str(_items(game.j.saved).size())})
    _row({"study":game.text("study"),"clubs":game.text("clubs")})

func _related(t):
    var ids=[]
    # Match whole identifiers. NPC and place lists are pipe-separated in
    # campus-resources.tsv, while guide.anchor is a canonical target ID.
    var legacy_place=t.id.trim_prefix("place:").replace("-"," ")
    var npcs=[t.id.trim_prefix("npc:")]
    if t.get("legacy",""):npcs.append(t.legacy.trim_prefix("npc:"))
    for item in game.data.targets.values():
        if item.kind!="RESOURCE" or item.get("retired",false):continue
        var rec=item.get("resource",{})
        if t.kind=="PLACE":
            var places=rec.get("places","")
            if item.get("guide",{}).get("anchor",item.get("anchor",""))==t.id or t.title in places.split("|",false) or legacy_place in places.to_lower().split("|",false):
                ids.append(item.id)
        elif t.kind=="NPC":
            var names=rec.get("npcs","").split("|",false)
            for key in npcs:
                if key in names:
                    ids.append(item.id)
                    break
    return ids

func related_button(t):
    if not game.data.has("hub91"):return
    var count=_related(t).size()
    if count:
        _link(game.local(["相关资源","Related resources"])+"  "+str(count),"hub91:related:"+t.id)

func render(page):
    if page in ["hub91:trails","hub91:groups"]:
        var rows=game.data.hub91.get(page.get_slice(":",1),[])
        for row in rows:
            var count=_items(row.items).size()
            if count:_link(row[game.j.lang]+"   ·   "+str(count),page+":"+row.id)
        return
    var ids=[]
    if page=="hub91:saved":
        ids=_items(game.j.saved)
        if ids.is_empty():
            game.line(game.local(["打开资源或地点详情，点收藏后就能在这里找到它。","Save a resource or place from its detail page to find it here."]))
            return
    elif page.begins_with("hub91:related:"):
        ids=_related(game.data.targets[page.trim_prefix("hub91:related:")])
    else:
        var row=_entry(page)
        var note=row.get("cn" if game.j.lang=="zh" else "us","")
        if note:game.line(note)
        ids=_items(row.get("items",[]))
    if ids.is_empty():game.line(game.text("empty"))
    var ordered=page.begins_with("hub91:trails:")
    for i in ids.size():
        var prefix="%02d    "%(i+1) if ordered else ""
        _link(prefix+game.title(ids[i]),ids[i])
