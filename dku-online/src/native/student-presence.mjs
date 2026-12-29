import {profile} from './student-profile.mjs';
// Optional capability of a Pond v1 room. Old servers get exactly their old
// input packet. No raw skeleton, local storage, filenames or editor history.
export const feature='student-v1';
const events=['','wave','point','salute','nod','shake','clap','talk','celebrate','dance','fold','think','look','call','drink','eat','photo','phone','dribble','shoot','kick','pickup'];
const shape=['height','legs','build','shoulders','head','eyes','nose','mouth','topColor','pantsColor'];
export function remember(s,o,look,mood){
  if(!s.shareStudent||s.fitting29||s.closeup||s.demo)return;
  const prev=s.studentLook;
  if(prev?.look===look&&prev.cfg===o.profile&&prev.mood===mood&&prev.id===o.id)return;
  s.studentLook={id:o.id,look,cfg:o.profile,mood,packet:[o.id,[...look],mood,shape.map(k=>o.profile[k])]};
}
export function presence(s,frame){
  if(!s.shareStudent)return;
  const next=s.studentLook;
  const action=events.indexOf(s.studentEvent);
  if(next&&next!==s.sentStudent){frame.appearance=next.packet;s.sentStudent=next;}
  if(action>0)frame.motion=[action,frame.seq];
  s.studentEvent='';
}
export function readPresence(s,p,prev,same){
  if(!s.shareStudent)return {};
  const data=s.data.cast.atelier,raw=p.appearance;
  let costume=prev?.costume,action=same?prev?.action:null;
  if(Array.isArray(raw)&&raw.length===4){
    const [id,look,mood,values]=raw;
    if(typeof id==='string'&&Object.hasOwn(s.data.avatars,id)&&Array.isArray(look)&&look.length===data.fields.length&&
       look.every((x,i)=>Number.isInteger(x)&&x>=0&&x<data.fields[i].names.length)&&Number.isInteger(mood)&&
       !!data.moods[mood]&&Array.isArray(values)&&values.length===shape.length){
      costume={id,look,mood,cfg:profile(Object.fromEntries(shape.map((k,i)=>[k,values[i]])))};
    }
  }
  if(Array.isArray(p.motion)){
    const [code,seq]=p.motion;
    if(Number.isSafeInteger(seq)&&seq>0&&(!action||seq>action.seq)&&Number.isInteger(code)&&events[code])
      action={seq,name:events[code],age:0};
  }
  return {costume,action};
}
