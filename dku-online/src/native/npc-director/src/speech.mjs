let pending=null;
export function stopSpeech(){pending?.(false);globalThis.speechSynthesis?.cancel()}
export function speakLine(text,locale='en',hooks={}){
 const synth=globalThis.speechSynthesis;if(!synth||!globalThis.SpeechSynthesisUtterance)return Promise.resolve(false);
 stopSpeech();
 const lang=locale==='zh'?'zh-CN':'en-US';
 const voices=synth.getVoices();
 if(voices.length&&!voices.some(v=>v.localService&&v.lang.toLowerCase().startsWith(lang.slice(0,2))))return Promise.resolve(false);
 const v=voices.find(v=>v.localService&&v.lang===lang)||voices.find(v=>v.localService&&v.lang.toLowerCase().startsWith(lang.slice(0,2)));
 if(!v)return Promise.resolve(false);
 return new Promise(resolve=>{
  const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.voice=v;u.rate=.96;
  const finish=(ok)=>{if(pending!==finish)return;pending=null;resolve(ok);};
  pending=finish;u.onstart=()=>{if(pending===finish)hooks.onStart?.()};
  u.onboundary=(e)=>{if(pending===finish)hooks.onBoundary?.(e)};
  u.onend=()=>finish(true);u.onerror=()=>finish(false);
  try{synth.speak(u)}catch{finish(false)}
 });
}
