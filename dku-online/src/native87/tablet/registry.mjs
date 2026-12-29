// A tab is a community screen, a local document or a panel of the running world.
const screen = (name, screen) => ({name, screen});
const panel = (name, panel) => ({name, panel});
const documentTab = (name, url) => ({name, url});
export const AppRegistry = [
  {id:'map', name:'Campus Map', dock:1, tabs:[
    screen('Campus','home'), panel('Directions','map'),panel('Campus tours','boot'), documentTab('Atlas','../world.html'),documentTab('Wayfinding','../hub/index.html#atlas'),documentTab('Trails','../hub/index.html#trails')]},
  {id:'explore', name:'Explore', receive:'New post', dock:2, tabs:[
    screen('Explore','search'), documentTab('Forums','../hub/index.html#forums'),documentTab('Posts','../social.html?tab=posts'),documentTab('Campus exchange','../hub/index.html#commons'),panel('Night forum','welcome121')]},
  {id:'messages', name:'Messages', receive:'Message', dock:3, tabs:[
    screen('Inbox','messages'), documentTab('Channels','../rooms.html'),documentTab('Campus inbox','../hub/index.html#inbox')]},
  {id:'calendar', name:'Calendar', receive:'New plan', dock:4, tabs:[screen('Calendar','calendar'),documentTab('My schedule','../hub/index.html#events')]},
  {id:'events', name:'Events', receive:'New event', tabs:[
    screen('Discover','events'), panel('Campus events','events'),documentTab('Meet up','../hub/index.html#meetup')]},
  {id:'projects', name:'Projects', receive:'New task', tabs:[screen('Projects','projects')]},
  {id:'professors', name:'Professors', tabs:[screen('Leaderboard','professors')]},
  {id:'services', name:'Services', tabs:[panel('Directory','resources'),documentTab('Hub','../hub/index.html#home'),documentTab('Rooms','../hub/index.html#rooms'),panel('Study','study'),panel('Group study','group'),documentTab('Student resources','../hub/index.html#resources')]},
  {id:'market', name:'Market', tabs:[documentTab('Market','../forum/index.html')]},
  {id:'clubs', name:'Clubs', tabs:[
    documentTab('Clubs','../hub/index.html#clubs'),panel('Community','community'),panel('Groups','clubs'),panel('Multiplayer','pond')
  ]},
  {id:'journal', name:'Journal', tabs:[
    panel('Journal','journal'),panel('Today','today'),documentTab('Notices','../hub/index.html#notices'),panel('Letters','news'),panel('Tasks','tasks'),panel('Walks','moments'),
    {name:'Live campus',url:'../index.html?app=journal#today',live:true}
  ]},
  {id:'guides', name:'Guides', tabs:[panel('Campus NPCs','npc-settings')]},
  {id:'profile', name:'Profile', tabs:[
    screen('Profile','profile'),panel('Account','mine'),panel('Character','choose'),documentTab('Activities','../profile.html')
  ]},
  {id:'studio', name:'Studio', dock:5, tabs:[panel('Studio','studio')]},
  {id:'music', name:'Music', tabs:[panel('Courtyard Echoes','soundtrack')]},
  {id:'settings', name:'Settings', preferences:true, dock:6, dockOnly:true, tabs:[
    {...panel('General','settings'),icon:'settings',keywords:'设置 分辨率 语言 音乐 镜头 动作 显示 角色 资料 resolution language music camera motion display avatar profile'},
    {...panel('Environment','climate'),icon:'map',keywords:'光影 季节 声音 天气 画质 lighting season audio sound weather graphics'},
    {...panel('Help','help'),icon:'guides',keywords:'操作 键盘 指南 controls keyboard instructions'},
    {...panel('Overview','boot'),icon:'journal',keywords:'校园 开始 campus start'}
  ]}
];

export const settings = {
  width:'95vw', height:'95dvh',
  // Bezel is the entire distance from the aluminum edge to the active display.
  bezel:'clamp(14px, 2.85vmin, 40px)', radius:'clamp(28px, 5.45vmin, 78px)',
  rim:'clamp(2px, .34vmin, 5px)', relief:'clamp(1.5px, .28vmin, 4px)',
  offsetX:'0px', offsetY:'0px', rotation:'0deg', tilt:'0deg',
  duration:'360ms', expand:'165ms', dim:'.22', blur:'2px', coveredFps:5
};

// Use translation only for authored controls. App and tab identifiers remain stable.
// No observers on the world panel, typed text or embedded documents.
const labels={
 'Campus Map':'校园地图',Campus:'校园',Directions:'导航',Atlas:'全景图',Wayfinding:'路线图',Trails:'路线册',
 Explore:'发现','Night forum':'迎新夜谈',Forums:'论坛导航',Posts:'帖子','Campus exchange':'校园互助',Messages:'消息',Inbox:'收件箱',
 Channels:'频道','Campus inbox':'校园收件箱',Calendar:'日历','My schedule':'我的日程',Events:'活动',Discover:'活动广场',
 'Campus events':'校园活动','Meet up':'碰个面',Projects:'项目',Professors:'教师',Leaderboard:'教师名录',
 Services:'校园服务',Directory:'目录',Hub:'今日校园',Rooms:'教室预约',Study:'学习','Group study':'小组自习',
 'Student resources':'办事指南',Market:'校园集市',Clubs:'社团',Community:'社区',Groups:'小组',Multiplayer:'多人漫游',
 Journal:'校园日志',Today:'今日',Notices:'公告',Letters:'来信',Tasks:'任务',Walks:'漫步','Live campus':'在线校园',
 Guides:'向导','Campus NPCs':'校园向导',Profile:'个人资料',Account:'账号',Character:'角色',Activities:'个人活动',
 Music:'音乐','Courtyard Echoes':'水庭回声',Studio:'摄影室',Settings:'设置',General:'通用',Environment:'环境',Help:'帮助',Overview:'概览',
 'New post':'发帖',Message:'发消息','New plan':'新建计划','New event':'创建活动','New task':'新建任务',
 Applications:'应用',Dock:'程序坞','Network online':'已联网',Offline:'离线','Kunshan time':'昆山时间',
 'Put away tablet (Esc)':'收起平板（Esc）','Open tablet (Esc)':'打开平板（Esc）',Home:'主屏幕','Home (Esc)':'主屏幕（Esc）',
 'Switch application':'切换应用','Switch app':'切换应用','Share with another app':'分享到其他应用',
 'Campus tours':'校园探索','Settings sidebar':'设置侧栏','Search settings and apps':'搜索设置和应用',Apps:'应用','No matches':'没有匹配项',
 'App settings':'应用设置','Text to share':'分享内容','Copy text':'复制文字',
 'Review your draft in the destination app.':'请在目标应用中确认草稿。','Return home':'返回主屏幕',
 'Copied. Paste in any app.':'已复制，可粘贴到其他应用。','Use your copy shortcut to copy the selected text.':'请用复制快捷键复制所选文字。',
 'Local demo':'本机示例','‹ Settings':'‹ 设置',Open:'打开','Home Screen':'主屏幕','Show in Dock':'显示在程序坞',
 'Always available in the Dock.':'此应用固定在程序坞。','Remove another app to make room in the Dock.':'请先从程序坞移除另一个应用。','Open directly':'直接打开'
};
const english=new Map(Object.entries(labels).map(([key,value])=>[value,key]));
export const chinese=()=>/^zh/i.test(document.documentElement.lang);
export function label(key){return chinese()?labels[key]||key:english.get(key)||key;}
export function localize(root){
 if(!root||root.matches('svg,textarea,.os-content'))return;
 for(const attr of ['title','aria-label','placeholder']){
   const key=root.getAttribute(attr);
   if(key&&label(key)!==key)root.setAttribute(attr,label(key));
 }
 for(const child of root.childNodes){
   if(child.nodeType===1)localize(child);
   if(child.nodeType===3){
     const key=child.data.trim();
     if(key&&label(key)!==key)child.data=child.data.replace(key,label(key));
   }
 }
}
