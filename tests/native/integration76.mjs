// Run against the generated site after tools/native/build.py. No external requests.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const here=new URL('../../dku-online/native/',import.meta.url);
const bytes=name=>readFileSync(new URL(name,here));
const text=name=>bytes(name).toString('utf8');
const read=name=>JSON.parse(text(name));
const data=read('pack/campus.json'),page=text('community/app.js');
const {files}=read('../../build/native/static.json');
const source=text('../../frontend-preview/community-app112.js');
const config=page.match(/const originalPages=(\{[^\n]+\});/);
assert(config);
const injected=JSON.parse(config[1]);
const shell=text('../../frontend-preview/index.html').replaceAll('../dku-online/design/','./design/');
const scriptLink='<script src="./community-app112.js"></script>';
assert(shell.includes(scriptLink));
assert.equal(text('community.html'),shell.replace(scriptLink,'<script src="./community/boot.js"></script>'));
const restored=page.replace(/^const CAMPUS_IMAGES = (.+);$/m,(_,raw)=>{
  const images=JSON.parse(raw);
  for(const [key,path] of Object.entries(images)){
    assert.equal(files[path],createHash('sha256').update(bytes(path)).digest('hex'));
    images[key]='data:image/jpeg;base64,'+bytes(path).toString('base64');
  }
  return 'const CAMPUS_IMAGES = '+JSON.stringify(images)+';';
}).replace(/^const (campusMesh|facultySeed)=window\.\1;$/gm,(_,key)=>
  text('community/'+key+'.js').replace('window.','const '));
assert.equal(restored,source.replace('const originalPages=null;',config[0]));
for(const path of ['boot','app','schedule','campusMesh','facultySeed'].map(n=>'community/'+n+'.js')){
  assert.equal(files[path],createHash('sha256').update(bytes(path)).digest('hex'));
}
assert.deepEqual(injected,data.links);
for(const [name,path] of Object.entries(injected)){
  assert.match(path,/^[\w-]+\.html(?:\?[\w=-]+)?$/);
  assert(existsSync(new URL('../'+path.split('?')[0],here)),name);
}
assert.equal(Object.keys(injected).length,5);
assert.equal(data.doors.length??Object.keys(data.doors).length,72);
// The shared map has 78 walking stops in addition to its bilingual catalog.
// V91 also publishes loop destinations, some of which reuse existing IDs.
const shared=read('../../shared/language/targets.json');
const targetIds=new Set([...Object.keys(shared),...data.footways.map(row=>row[0])]);
assert.equal(targetIds.size,462);
for(const site of data.loop83?.sites??[])targetIds.add('place:'+site.id);
assert.deepEqual(new Set(Object.keys(data.targets)),targetIds);
if(data.loop83)assert.equal(targetIds.size,476);
const directory=read('../../server/src/main/resources/static/journal/services.json');
const grouped=data.hub91.groups.flatMap(group=>group.items);
assert.equal(data.hub91.groups.length,9);
assert.equal(data.hub91.trails.length,14);
assert.equal(grouped.length,157);
assert.equal(new Set(grouped).size,grouped.length);
for(const key of grouped){
  assert.equal(data.targets[key].kind,'RESOURCE',key);
  assert.equal(directory[key].url,data.targets[key].resource.url,key);
}
for(const trail of data.hub91.trails){
  assert(trail.items.length);
  for(const key of trail.items)assert(grouped.includes(key),key);
}
assert.equal(Object.keys(data.scenes).length,25);
assert.equal(read('pack/npc-defaults.json').npcs.length,26);
assert.equal(read('../../asset-packs/43 character and animation pack/cast.json').length,43);
for(const path of ['community.html','design/bridge112.js','design/community112.js','ab/academic.glb','ab/guide.mjs','ab/plan.mjs','ab/places.mjs',
                   'ab/building.mjs','ab/paths.mjs','ab/appearance.mjs','ab/floor.mjs','ab/guide.css',
                   'ab/grounds.jpg','ab/welcome.jpg','ab/LICENSE-flag-icons.txt','lab/index.html',
                   'lab/workbench.mjs','pack/student.bin','pack/student-motion.json','student.mjs','design/language.js']){
  assert.equal(createHash('sha256').update(bytes(path)).digest('hex'),files[path],path);
}
// Exercise the packaged URL builders and the real locale resolver at a non-root base.
const base='https://local.invalid/sample/native/';
const ctx=vm.createContext({URL,URLSearchParams,location:new URL('community.html?cast=classic&safe=1&target=stale&room=private',base)});
vm.runInContext(text('design/language.js'),ctx);
const start=page.indexOf('const campusTargets='),end=page.indexOf('if(integrated)document.',start);
assert(start>0&&end>start);
vm.runInContext(page.slice(start,end)+'\nglobalThis.map=campusTargets',ctx);
const expected={gate:'place:south-gate',academic:'place:academic-building',tower:'point:tower',
   innovation:'place:innovation-building',library:'place:library',water:'place:water-pavilion',
   sports:'place:sports-complex',residence:'place:residence-hall'};
assert.deepEqual({...ctx.map},expected);
for(const [id,key] of Object.entries(expected)){
  const url=new URL(ctx.campusLink(id));
  assert.equal(url.origin+url.pathname,base);
  assert.equal(ctx.CampusLocale.target(url.search,data.targets,data.aliases),key);
  assert.deepEqual(Object.fromEntries(url.searchParams),{safe:'1',cast:'classic',target:key});
}
assert.equal(ctx.campusLink('unknown'),base+'?safe=1&cast=classic');
assert.equal(ctx.campusLink('',true),base+'?safe=1&cast=classic&ab=visit');
ctx.location=new URL('community.html',base);
assert.equal(ctx.campusLink(),base);
assert.equal(ctx.campusLink('',true),base+'?ab=visit');
assert(page.includes('const offline=integrated||')&&page.includes('if(offline||!facReady)'));
assert(!page.includes('dku.native.v2.'));
assert.equal(text('main.mjs').match(/preview\.dataset\.semantic='preview'/g)?.length,2);
console.log('PASS 2 preview entries, 8 campus targets, AB, 5 original routes, cache hashes, data separation and legacy query flags');

// The LOD table addresses glTF IDs. One retired root creates a hole in
// the imported child order. Verify both builds and every affected address.
function gltf(path){
  const data=bytes(path);
  assert.equal(data.readUInt32LE(0),0x46546c67);
  return JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
}
// The default desktop candidate keeps the original IB roof. Only the
// flight build publishes the regional stream and replaces the four parts.
const flight=Object.hasOwn(files,'pack/iris86.json');
assert.notEqual(flight,Object.hasOwn(files,'pack/iris.bin'));
const replacements=flight?[161,162,163,164]:[];
for(const path of ['../assets/dku-campus-geometry.glb','../../build/native/app/campus.bin']){
  const asset=gltf(path),nodes=asset.nodes,roots=asset.scenes[asset.scene??0].nodes;
  const empty=nodes.filter(n=>n.mesh===undefined&&!n.children?.length);
  assert.equal(nodes.filter(n=>n.mesh!==undefined).length,2850-replacements.length);
  assert.equal(empty.length,54+replacements.length);
  // The surveyed IB plant enclosure replaces these four original roof
  // pieces. Their IDs must stay vacant so the distant groups keep their IDs.
  assert.deepEqual(empty.filter(n=>n.extras['Campus group']==='03 Innovation Building')
    .map(n=>nodes.indexOf(n)),replacements);
  const retired=Object.groupBy(empty,n=>n.extras['Campus group']);
  assert.deepEqual(Object.fromEntries(Object.entries(retired).map(([key,a])=>[key,a.length])),
    {'12 Sports Complex':29,'13 Community Center':17,'Southwest basketball court':5,
     '08 Visitor Center':2,'15B Undergraduate Residence':1,...(flight?{'03 Innovation Building':4}:{})});
  assert.equal(roots.length,data.lod36.count);
  assert.equal(roots.includes(593),false);
  assert.equal(roots[593],594);
  assert.equal(data.lod36.groups.length,28);
  const assigned=new Set(),replaced=[];
  const ibRoof=['IB | Roof service | blade assembly | louver blades',
    'IB | Roof service | blade assembly | louver mullions',
    'IB | Roof service | pale edge','FD2 | 03 | Folded rooftop laps'];
  for(const [,group,ids] of data.lod36.groups){
    for(const id of ids){
      assert(roots.includes(id)&&!assigned.has(id),group+' '+id);
      if(nodes[id].mesh===undefined){
        assert.equal(group,'03 Innovation Building');
        assert.equal(nodes[id].name,ibRoof[id-161]);
        replaced.push(id);
      }
      assert.equal(nodes[id].extras['Campus group'],group);
      assigned.add(id);
    }
  }
  assert.deepEqual(replaced,replacements);
  assert.equal(assigned.size,688);
}
console.log('PASS Web and Godot geometry,',54+replacements.length,'retired meshes, sparse node IDs, 688 unique root IDs in 28 distant groups');
