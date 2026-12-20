// Shared schema. These settings change the rendered student only. Network
// speed, collision radius, stairs, timers and camera input remain server-owned.
// The standalone CPU tools load the classic cast without a browser location.
export function studentEnabled(){
  return !!globalThis.location&&new URLSearchParams(globalThis.location.search).get('cast')!=='classic';
}
export const defaults=Object.freeze({
  height:1,head:1,shoulders:1,legs:1,build:1,eyes:1,nose:1,mouth:1,voice:.82,
  roughness:.66,metal:.56,fiber:.62,edge:.3,shadow:.82,topColor:'',pantsColor:'',
  stride:1,runStride:1,blend:.2,arm:1,lean:0,breath:1,frequency:1,follow:.72,
  footIK:true,lock:true,handIK:true,upper:1,secondary:.86,blink:true
});
export const limits={
  height:[.92,1.09],head:[.91,1.1],shoulders:[.93,1.09],legs:[.96,1.045],
  build:[.92,1.09],eyes:[.88,1.12],nose:[.64,1.38],mouth:[.78,1.2],voice:[0,1.25],roughness:[.25,1],metal:[0,1],fiber:[0,1],
  edge:[0,1],shadow:[0,1],stride:[.85,1.13],runStride:[.88,1.12],blend:[.06,.45],
  arm:[.4,1.38],lean:[-4,9],breath:[0,2],frequency:[.6,1.6],follow:[0,1],
  upper:[0,1],secondary:[0,1.35]
};
export function profile(input={}){
  const cfg={...defaults};
  for(const k of Object.keys(cfg)){
    const x=input?.[k];
    if(x===undefined)continue;
    if(k in limits&&Number.isFinite(x))cfg[k]=Math.min(limits[k][1],Math.max(limits[k][0],x));
    if(typeof cfg[k]==='boolean'&&typeof x==='boolean')cfg[k]=x;
    if(typeof cfg[k]==='string'&&/^#[a-fA-F0-9]{6}$/.test(x))cfg[k]=x;
  }
  return cfg;
}
const key=id=>'dku.student.1.'+id;
export function applied(id){
  try{return JSON.parse(localStorage.getItem(key(id)))||{};}catch{return {};}
}
export function publish(id,value){
  if(value)localStorage.setItem(key(id),JSON.stringify(value));
  else localStorage.removeItem(key(id));
}
export function extendStyles(atelier){
  const {fields}=atelier;
  if(fields[3].names.length===10)fields[3].names.push(
    ['梧桐短袖','Plane tree tee'],['雾蓝衬衫','Mist Oxford shirt'],['深湖连帽衫','Lagoon hoodie']);
  if(fields[4].names.length===7)fields[4].names.push(
    ['藏青短裤','Navy shorts'],['湖蓝短裤','Teal shorts']);
}
export const trouserPalette=['','#643850','#50364b','#cbb496','#303640','#404044','#223d5f','#374e5e','#476d78'];
export const trainerPalette=['','#8c5569','','#9478ad','#387669','',''];
