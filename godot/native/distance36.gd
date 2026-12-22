extends RefCounted
# District rows contain glTF node IDs. A removed root (for example the
# residence entrance at 593) shifts all subsequent scene child positions.
# Keep the original campus if the imported asset cannot be mapped exactly.
var clusters=[]
func setup(stage,data,asset,finishes,source:GLTFState):
    var used={}
    var roots=source.get_root_nodes()
    var scene_nodes=stage.get_children()
    var imported=source.get_nodes()
    var meta=data.lod36
    if scene_nodes.size()!=int(meta.count) or roots.size()!=scene_nodes.size():
        push_warning("Retaining original campus, node count %d"%stage.get_child_count())
        return
    # Godot need not keep a MeshInstance3D in get_scene_node() after
    # conversion. Match the ordered root list and verify its imported names.
    var near={}
    var specs=source.json.nodes
    for i in roots.size():
        var id=int(roots[i])
        if id<0 or id>=imported.size() or near.has(id):
            push_warning("Retaining original campus, invalid glTF root")
            return
        near[id]=scene_nodes[i]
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
            var id=int(idx)
            var child=near.get(id)
            if (not child is MeshInstance3D or used.has(child)
                    or str(child.name)!=imported[id].resource_name
                    or specs[id].get("extras",{}).get("Campus group","")!=row[1]):
                layer.free()
                clusters.clear()
                push_warning("Retaining original campus, unexpected node %d for %s"%[idx,row[1]])
                return
            used[child]=true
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
