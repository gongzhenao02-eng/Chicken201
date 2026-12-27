// Local two-window projection. Never opens a socket or captures a desktop.
const name='orientation121-local-stage';
export function project121({canvas,s,say,allowed}){
 let port=null,requested=0,last=0,capture,busy=false,close;
 function off(){
  port?.close();port=null;requested=0;close?.remove();capture=null;busy=false;
  window.removeEventListener('pagehide',off);
 }
 function on(){
  if(port)return;
  try{port=new BroadcastChannel(name);}catch{return;}
  port.onmessage=e=>{if(e.data==='watch')requested=performance.now()+3100;};
  window.addEventListener('pagehide',off);
  close=document.createElement('button');close.className='w-hud121';close.style.cssText='top:6px;padding:5px 12px;font-size:12px';
  close.textContent=say('本机放映中  /  停止 ×','Local projection   /   Stop ×');close.onclick=off;
  document.body.append(close);
 }
 function draw(visible,now){
  if(!port)return;
  if(!allowed()||s.scene!=='campus'){off();return;}
  if(!visible||busy||requested<now||now-last<480)return;
  last=now;
  if(!capture){capture=document.createElement('canvas');capture.width=768;capture.height=432;}
  const from=port;
  try{
   const ctx=capture.getContext('2d',{alpha:false}),f=Math.max(768/canvas.width,432/canvas.height);
   ctx.drawImage(canvas,(768-f*canvas.width)/2,(432-f*canvas.height)/2,canvas.width*f,canvas.height*f);
   busy=true;
   capture.toBlob(blob=>{
    if(from!==port)return;
    busy=false;if(blob&&blob.size<500000)from.postMessage(blob);
   },'image/jpeg',.76);
  }catch{off();}
 }
 return {on,off,draw,running:()=>!!port};
}
export function listen121(frame,reset){
 let port,until=0;
 try{port=new BroadcastChannel(name);}catch{return ()=>{};}
 function tick(){
  if(!document.hidden)port.postMessage('watch');
  if(until&&performance.now()>until){until=0;reset();}
 }
 port.onmessage=e=>{
  const b=e.data;
  if(document.hidden||!(b instanceof Blob)||b.type!=='image/jpeg'||b.size>500000)return;
  until=performance.now()+3400;frame(b);
 };
 tick();const timer=setInterval(tick,1200);
 return ()=>{clearInterval(timer);port.close();};
}
