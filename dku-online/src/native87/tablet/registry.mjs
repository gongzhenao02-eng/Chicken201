// A tab is a community screen, a local document or a panel of the running world.
const screen = (name, screen) => ({name, screen});
const panel = (name, panel) => ({name, panel});
const documentTab = (name, url) => ({name, url});
export const AppRegistry = [
  {id:'map', name:'Campus Map', dock:1, tabs:[
    screen('Campus','home'), panel('Directions','map'), documentTab('Atlas','../world.html')
  ]},
  {id:'explore', name:'Explore', receive:'New post', dock:2, tabs:[
    screen('Explore','search'), documentTab('Forums','../hub/index.html#forums'),documentTab('Posts','../social.html?tab=posts')
  ]},
  {id:'messages', name:'Messages', receive:'Message', dock:3, tabs:[
    screen('Inbox','messages'), documentTab('Channels','../rooms.html')
  ]},
  {id:'calendar', name:'Calendar', receive:'New plan', dock:4, tabs:[screen('Calendar','calendar')]},
  {id:'events', name:'Events', receive:'New event', tabs:[
    screen('Discover','events'), panel('Campus events','events')
  ]},
  {id:'projects', name:'Projects', receive:'New task', tabs:[screen('Projects','projects')]},
  {id:'professors', name:'Professors', tabs:[screen('Leaderboard','professors')]},
  {id:'services', name:'Services', tabs:[panel('Directory','resources'),documentTab('Hub','../hub/index.html#home'),documentTab('Rooms','../hub/index.html#rooms'),panel('Study','study'),panel('Group study','group')]},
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
  {id:'settings', name:'Settings', preferences:true, dock:6, dockOnly:true, tabs:[
    {...panel('General','settings'),icon:'settings',keywords:'resolution language music camera motion display avatar profile'},
    {...panel('Environment','climate'),icon:'map',keywords:'lighting season audio sound weather graphics'},
    {...panel('Help','help'),icon:'guides',keywords:'controls keyboard instructions'},
    {...panel('Overview','boot'),icon:'journal',keywords:'campus start'}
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
