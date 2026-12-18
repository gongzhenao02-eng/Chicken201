extends RefCounted
# The GLB converter preserves top-level node order. If an imported version
# does not, leave the original campus intact instead of hiding any building.
var clusters=[]
func setup(stage,data,asset,finishes):
    var near=stage.get_children()
    var meta=data.lod36
    if near.size()!=int(meta.count):
        push_warning("Retaining original campus, node count %d"%near.size())
        return
    var raw=asset.call("horizon36.bin").decompress(int(meta.raw),FileAccess.COMPRESSION_GZIP)
    var doc=GLTFDocument.new()
    var state=GLTFState.new()
    if raw.size()!=int(meta.raw) or doc.append_from_buffer(raw,"",state)!=OK:return
    var layer=doc.generate_scene(state)
    if not layer:return
    var shader=finishes.material(22,null,null,[22,0.,0.,0.,1.,1.,1.])
    for row in meta.groups:
        var far=layer.get_node_or_null(NodePath(row[0]))
        if not far:
            layer.free()
            clusters.clear()
            return
        var nodes=[]
        for idx in row[2]:
            var child=near[int(idx)]
            if not child is MeshInstance3D or child.get_meta("Campus group",row[1])!=row[1]:
                layer.free()
                clusters.clear()
                push_warning("Retaining original campus, unexpected group")
                return
            nodes.append(child)
        far.material_override=shader
        far.visible=false
        clusters.append([far,nodes,Vector3(row[3],row[4],row[5]),float(row[6])])
    stage.add_child(layer)
    print("V36 districts ",clusters.size())

func adjust(eye:Vector3,range_m:float):
    for row in clusters:
        var far=row[0]
        var limit:float=range_m+row[3]+(-9. if far.visible else 9.)
        var on=range_m>0. and eye.distance_squared_to(row[2])>limit*limit
        if far.visible==on:continue
        far.visible=on
        for child in row[1]:child.visible=not on
