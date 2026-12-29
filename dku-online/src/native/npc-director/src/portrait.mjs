import ids from './portrait-ids.mjs';
const sheet=new URL('../portraits.webp',import.meta.url);
export function portrait(cast){
 const face=document.createElement('span'),index=ids.indexOf(cast);
 face.className='guide-portrait';
 face.setAttribute('aria-hidden','true');
 if(index>=0){
  face.style.backgroundImage='url("'+sheet.href+'")';
  face.style.backgroundPosition=(index%8/7*100)+'% '+(Math.floor(index/8)/5*100)+'%';
  face.style.backgroundSize='800% 600%';
 }
 return face;
}
