// The desktop game and Studio must agree on which dorm doors lead to
// shared rooms. Studio has no gallery, residence UI, renderer or user save.
export const privatePortal=id=>/^door:undergraduate-student-residence-courtyard-(?:i|ii|iii|iv)-(?:west|east)-/.test(id);

export async function studioMasks(scenes,read,joined){
 let total=0;
 const parts=Object.entries(scenes).map(([id,{w,h,sha256}])=>{
  const begin=total;
  total+=Math.ceil(w*h/8);
  return {id,begin,end:total,sha256};
 });
 return Object.fromEntries(await Promise.all(parts.map(async ({id,begin,end,sha256})=>{
  async function valid(bytes){
   if(bytes.byteLength!==end-begin)return false;
   if(!globalThis.crypto?.subtle)return true;
   const digest=await crypto.subtle.digest('SHA-256',bytes);
   return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')===sha256;
  }
  if(joined?.byteLength===total){
   const view=new Uint8Array(joined,begin,end-begin);
   if(await valid(view))return [id,view];
  }
  // Legacy servers lack the compact file. Mixed revisions repair only the
  // affected room, without accepting a mask from an unrelated map.
  const bytes=await (await read(id+'.stand')).arrayBuffer();
  if(!await valid(bytes))throw Error('Invalid walk mask for '+id);
  return [id,new Uint8Array(bytes)];
 })));
}

// Recreate the Web walk mask without creating a renderer or touching player saves.
export async function studioRoutes(defaults,cast){
 const read=async name=>{
  const response=await fetch(new URL('../../pack/'+name,import.meta.url));
  if(!response.ok)throw Error('Missing '+name);
  return response;
 };
 const [{Motion},{router},{terrain},{createWorldDirector},data,landmarks,joined,{installCourt}]=await Promise.all([
  import('../../motion.mjs'),import('../../route.mjs'),import('../../site.mjs'),import('../world-runtime.mjs'),
  read('campus.json').then(r=>r.json()),read('landmarks.bin'),
  read('arrival116.bin').then(r=>r.arrayBuffer()).catch(()=>null),
  import('../../playbook111.mjs')
 ]);
 const [grids,raw]=await Promise.all([
  studioMasks(data.scenes,read,joined),
  new Response(landmarks.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 ]);
 const motion=new Motion(data,grids);
 installCourt(motion);
 const length=new DataView(raw).getUint32(12,true);
 const extras=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,length))).scenes[0].extras;
 const site=terrain(motion,extras);
 motion.terrain=site;motion.grids.campus=site.bits;
 const director=createWorldDirector({motion,defaults,cast});
 director.setPlanner(router(data,site.graph,privatePortal).guides);
 return director.validateNpc;
}
