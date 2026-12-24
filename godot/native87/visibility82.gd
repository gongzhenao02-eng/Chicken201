extends RefCounted

# Immutable after the landmark replacements have filtered the stock props.
# Cache class, material and distance rules once, outside the moving camera loop.
class Model:
    var kind:String
    var bound:Vector2
    var tree:bool
    var shore:bool
    var small:bool
    var survey:bool
    var fine:bool
    var detail:bool
    var width:float
    var alt:String
    var alternate:bool
    var sky:String
    var distant:String
    var limits:Vector3
    var winter:bool
    var screen:bool
    var skirt:bool
    var bare:bool
    var depth_only:bool
    var trim:bool
    var single:bool
    var ground:bool

    func _init(key:String,extent:Vector2,groups:Dictionary,widths:Dictionary):
        kind=key
        bound=extent
        tree=key.begins_with("canopy")
        shore=key.begins_with("waterRose") or key=="shoreIris"
        small=key.begins_with("v41Meadow57") or key in ["grass","butterfly","petals","ginkgo","v41GrassEdge"]
        survey=key.begins_with("fw")
        fine=key.begins_with("fwFine")
        detail=key.begins_with("fw81") or key.begins_with("fw82")
        width=widths.get(key,0.)
        # Ordinary survey pieces have no contact shadow, occlusion or radial
        # level rule. Crown-linked trunks and contact details take the full path.
        depth_only=survey and not detail and width==0. and key not in ["fwFineTree","fw50Wash","fwLime"]
        alt=key.replace("canopy","distant") if tree else "far"+key
        alternate=groups.has(alt)
        sky=key.replace("canopy","horizon") if tree else ""
        distant=key.replace("canopy","ridge") if tree else ""
        trim=depth_only and fine and not alternate
        single=not (alternate or tree or small or shore or fine or detail or key=="lantern")
        ground=key=="v38Ground"
        screen=key.begins_with("v41Screen")
        skirt=key=="v41Skirt"
        bare=tree and key!="canopy0" and key!="canopy5"
        winter=key=="fw64Shelf" or key=="fw69Shoal"
        # Metres along the view for low, dynamic and high quality.
        if key=="fwSedge":limits=Vector3(11,23,23)
        elif key.begins_with("fw42"):limits=Vector3(15,23,33)
        elif key.begins_with("fw43"):limits=Vector3(13,20,28)
        elif key.begins_with("fw44") or key.begins_with("fw45"):limits=Vector3(21,34,48)
        elif key.begins_with("fw55Club"):limits=Vector3(16,26,36)
        else:limits=Vector3(36,62,110)

class Sector:
    var center:Vector3
    var radius:float
    var extent:AABB
    var indices:=PackedInt32Array()

    func add(p:Vector3,r:float,i:int):
        extent=AABB(p,Vector3.ZERO) if indices.is_empty() else extent.expand(p)
        radius=maxf(radius,r)
        indices.append(i)

var sectors:Array[Sector]=[]
var patches:Array=[]
var models:Array[Model]=[]
var selected:=PackedInt32Array()

func _init(room:Dictionary,bounds:Dictionary,groups:Dictionary,widths:Dictionary):
    var grid={}
    for key in room:
        var model=Model.new(key,bounds[key],groups,widths)
        for tile in room[key]:
            if tile.items.is_empty():continue
            var p:Vector3=tile.center
            # Keep large, non-local spans out of the small vegetation cells.
            var cell=Vector3i(floori(p.x/48.),floori(p.z/48.),1 if tile.radius>32. else 0)
            if not grid.has(cell):
                grid[cell]=Sector.new()
                sectors.append(grid[cell])
            grid[cell].add(p,tile.radius,patches.size())
            patches.append(tile)
            models.append(model)
    for sector in sectors:
        sector.center=sector.extent.get_center()
        sector.radius+=sector.extent.size.length()*.5+.01

# The support sphere includes the largest child padding. A rejected sector
# cannot intersect even the widest child frustum. Sort accepted indices to
# keep the authored order of transparent batches and shared contact shadows.
func select(aim:Vector3,sn:float,cs:float,a:float,b:float,reach:float,rx:float,ry:float):
    selected.clear()
    for sector in sectors:
        var off=sector.center-aim
        var along=off.x*sn+off.z*cs
        var depth=reach-off.y*a-along*b
        var r=sector.radius
        if reach and (depth< -r or depth>210.+r):continue
        var span=(depth+r)/reach if reach else 1.
        if absf(off.x*cs-off.z*sn)>rx*span+r or absf(off.y*b-along*a)>ry*span+r:continue
        selected.append_array(sector.indices)
    selected.sort()

