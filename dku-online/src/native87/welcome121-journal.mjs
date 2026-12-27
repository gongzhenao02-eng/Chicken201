export const prefix121='welcome121/1/';
export const all121=0xfffff,public121=4095;
export function empty121(){return {sites:0,faces:0,sorted:0,shots:0,signal:0,logs:0,end:0,again:0};}
export const count121=value=>value.toString(2).replaceAll('0','').length;
export function stage121(v){
 if((v.faces&3)!==3)return 0;
 if((v.sites&public121)!==public121)return 1;
 if(!v.sorted)return 2;
 if(v.sites!==all121)return 3;
 if(v.shots!==127)return 4;
 if(!v.signal)return 5;
 if(!v.end)return 6;
 return 7;
}
export function pack121(v){return prefix121+Object.keys(empty121()).map(k=>v[k].toString(36)).join('.');}
export function read121(rows){
 const token=rows.find(x=>typeof x==='string'&&x.startsWith(prefix121));
 if(!token)return empty121();
 const parts=token.slice(prefix121.length).split('.');
 const v=empty121(),keys=Object.keys(v);
 if(parts.length!==keys.length)return v;
 const bounds=[all121,7,1,127,2,8,3,all121];
 for(let i=0;i<parts.length;i++){
  const n=parseInt(parts[i],36);
  if(!Number.isSafeInteger(n)||n<0||n>bounds[i]||n.toString(36)!==parts[i])return empty121();
  v[keys[i]]=n;
 }
 if((v.sorted&&(v.sites&public121)!==public121)||(v.shots&&(!v.sorted||v.sites!==all121))||
    (v.signal&&v.shots!==127)||(v.logs&&!v.signal)||(v.end&&v.logs!==8)||(v.again&&!v.end))return empty121();
 return v;
}
export function persist121(rows,next,save){
 const i=rows.findIndex(x=>x.startsWith(prefix121)),old=rows[i],token=pack121(next);
 if(old===token)return true;
 if(i<0&&rows.length>=(rows.some(x=>x.startsWith('floor119/'))?500:499))return false;
 if(i<0)rows.push(token);else rows[i]=token;
 try{if(save()!==false)return true;}catch{}
 const at=rows.indexOf(token);
 if(at>=0){if(i<0)rows.splice(at,1);else rows[at]=old;}
 return false;
}
export const logs121=[
 ['01','它们第一次出现时通常会快速左右移动，似乎正在确认自己能够控制什么。','When they first appear they usually move quickly from side to side, as if testing what they can control.'],
 ['04','水面比较容易吸引它们的注意。可以让阿潜多放几条颜色鲜艳的鱼。','Water tends to draw their attention. Ask Qian to add a few more brightly colored fish.'],
 ['11','如果站在镜头中央，它们有时会将白点停留在我们的脸上。','Stand in the center of the shot and they sometimes rest the white dot on our faces.'],
 ['23','挥手是目前最有效的交流方式。','So far, waving works best.'],
 ['37','有一个连续来了六天，每次都在湖边停留很久。今天它终于进来了。','One came six days running and stayed by the lake a long time each day. Today it finally came in.'],
 ['38','它已经可以正常行走了。没有表现出明显的异常。','It can walk normally now. No obvious abnormalities.'],
 ['56','进入校园之后，它们普遍会忘记自己曾经是一枚白点。','Once on campus, they generally forget that they used to be a white dot.'],
 ['57','目前还不确定是真的忘记了，还是它们不愿意承认。','We still cannot tell whether they really forget, or whether they would rather not admit it.']
];
export const oldest121=[
 ['它们似乎很喜欢观察建筑。','They seem to enjoy looking at buildings.'],
 ['我们可以先把它们熟悉的地方做出来。','We could start with places they know.'],
 ['教学楼、图书馆、食堂、宿舍。','Classrooms, the library, the dining hall, the dorms.'],
 ['尽可能做得一模一样。','Make them as close to identical as we can.'],
 ['如果它们觉得这里就是自己的学校，应该会更愿意留下来。','If they feel this is their own school, they might be more willing to stay.']
];
export const sequence121=[
 ['gate','接过行李','Take the suitcase','拉杆上夹着南门发的校园地图。','A map from the gate is clipped to the handle.'],
 ['tower','在广场退开一步','Step aside on the plaza','地图上第一次盖章。章油蹭上了下一张的玻璃门。','The first stamp on the map leaves ink on a glass door in the next shot.'],
 ['ab','替人扶门','Hold the door','门上有塔形印记。门后递出一本待还的书。','A tower-shaped mark on the glass. A book to return passes through the door.'],
 ['lib','拉出椅子','Pull out a chair','书放在桌角，借书条背面写着今天的菜单。','The book lies on the desk. Today’s menu is on the back of the slip.'],
 ['west','把餐盘挪向一侧','Shift the tray','餐盘压着借书条。窗外刚下雨，有人拆开一把黄伞。','The slip is under a tray. Outside, the first rain. A yellow umbrella opens.'],
 ['bridge','把伞往右偏','Tilt the umbrella right','伞已经湿透，右半边一直悬在水面上。','The umbrella is soaked. The right half still shelters only water.']
];
