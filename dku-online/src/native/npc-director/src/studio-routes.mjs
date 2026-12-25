// Recreate the Web walk mask without creating a renderer or touching player saves.
export async function studioRoutes(defaults,cast){
 const read=async name=>{
  const response=await fetch(new URL('../../pack/'+name,import.meta.url));
  if(!response.ok)throw Error('Missing '+name);
  return response;
 };
 const [{Motion},{router},{terrain},{createWorldDirector},data,landmarks]=await Promise.all([
  import('../../motion.mjs'),import('../../route.mjs'),import('../../site.mjs'),import('../world-runtime.mjs'),
  read('campus.json').then(r=>r.json()),read('landmarks.bin')
 ]);
 const grids=await Promise.all(Object.keys(data.scenes).map(async scene=>
  [scene,new Uint8Array(await (await read(scene+'.stand')).arrayBuffer())]));
 const motion=new Motion(data,Object.fromEntries(grids));
 const raw=await new Response(landmarks.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const length=new DataView(raw).getUint32(12,true);
 const extras=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,length))).scenes[0].extras;
 const site=terrain(motion,extras);
 motion.terrain=site;motion.grids.campus=site.bits;
 const director=createWorldDirector({motion,defaults,cast});
 director.setPlanner(router(data,site.graph));
 return director.validateNpc;
}
