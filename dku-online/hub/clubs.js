(() => {
  'use strict';
  // The TSV owns the list, official names, summaries and map destinations.
  // These short Chinese titles and interests are for browsing and searching.
  const themes = {
    sports: '体育运动', arts: '艺术创作', music: '音乐演出', life: '兴趣生活',
    service: '公益互助', nature: '自然生态', science: '学术研究', tech: '科技创新', business: '商业职业'
  };
  const places = {
    'CCTE entrance': 'CCTE 入口', 'Conference Center': '会议中心', 'Academic Building': '学术楼',
    'Community Center W': '社区中心西楼', 'Tennis Courts': '网球场', 'Water Pavilion': '湖心亭',
    'Soccer Field': '足球场', Library: '图书馆', 'Sports Complex': '体育馆',
    'Innovation Building': '创新楼', 'Duke Kunshan Observatory': '昆杜天文台'
  };
  // Source recorded for the club entries in native/pack/campus.json.
  const directory = 'https://docs.qq.com/sheet/DTGtNaE9VYWVabGpH?tab=BB08J2';
  const interests = {
    heart: ['临床心理社', '临床心理 艺术疗愈 社区陪伴'],
    consulting: ['咨询社', '商业战略 案例练习 职业发展'],
    'curtain-call': ['谢幕戏剧社', '剧本读演 形体剧场 舞台表演'],
    kunqu: ['昆曲社', '昆曲 唱腔 观演'],
    youngsters: ['青年公益社', '教育公益 校园公益'],
    reach: ['REACH 公益社', '无障碍 手语 可持续生活'],
    glorys: ['全球健康研究协会', '公共卫生 健康数据 流行病学'],
    cooking: ['烹饪社', '世界美食 甜点 饮品'],
    tennis: ['网球社', '网球 观赛'],
    wildlife: ['野生动物观察社', '观鸟 夜间观察 公民科学'],
    'a-cappella': ['阿卡贝拉社', '无伴奏合唱 和声 社区演出'],
    running: ['跑步社', '跑步 短跑 徒步'],
    'board-game': ['桌游社', '桌游 璀璨宝石 Splendor'],
    acg: ['动漫游戏社', '动画 漫画 游戏 放映'],
    'original-music': ['原创音乐社', '音乐创作 表演'],
    fencing: ['击剑社', '击剑 基础训练 比赛'],
    football: ['足球社', '足球 校内联赛 观赛'],
    'street-dance': ['街舞社', 'Hip-hop Jazz K-pop'],
    'computer-science': ['计算机科学社', '编程 HackDKU 项目实践'],
    ios: ['iOS 社', '软硬件 游戏 人工智能'],
    piano: ['钢琴社', '钢琴 沙龙 演出'],
    bakery: ['烘焙社', '烘焙 纸杯蛋糕 姜饼'],
    'hand-x-hand': ['手工社', '手工 创作 社团联动'],
    'muddy-water': ['咖啡与农业社', '咖啡 可持续农业'],
    swimming: ['游泳社', '游泳 训练'],
    astronomy: ['天文社', '观星 望远镜 天文学'],
    'digital-illustration': ['数字绘画社', '插画 数字绘画'],
    'pop-music': ['流行音乐社', '流行音乐'],
    'animal-protection': ['动物保护协会', '动物保护'],
    'fantasy-athletics': ['梦幻体育社群', '体育'],
    ballet: ['芭蕾舞社', '芭蕾 古典舞 当代编舞'],
    skating: ['滑行运动社', '滑行运动'],
    'peer-for-you': ['同伴支持社', '倾听 同伴支持 校园生活'],
    'folk-music': ['中国民乐社', '中国民乐'],
    ai: ['人工智能社', '人工智能 AI'],
    'acoustic-guitar': ['原声吉他社', '原声吉他'],
    kendo: ['剑道社', '剑道'],
    finance: ['金融社', '金融 行业交流 职业发展'],
    volleyball: ['排球社', '排球 练习'],
    stock: ['金融市场研究小组', '金融市场 行业研究'],
    jazz: ['爵士乐社', '爵士乐 现场演出 乐队'],
    taichi: ['太极社', '太极'],
    'table-tennis': ['乒乓球社', '乒乓球 主题球赛 积分赛'],
    'physics-journal': ['物理论文读书会', '物理 论文研读 学术讨论'],
    badminton: ['羽毛球社', '羽毛球'],
    'medic-mindset': ['医学探索社', '医学英语 志愿服务 临床观摩']
  };
  // Keep card introductions short. Profiles always show the full source text.
  const intros = {
    heart: '学习临床心理学，参与艺术疗愈，也曾与当地社区合作，为孤独症儿童提供陪伴。',
    'curtain-call': '从剧本读演到形体剧场，一起探索舞台表演。曾演出《阮玲玉》等剧目。',
    reach: '体验手语与盲文，参与校园捐赠、旧物循环和社区课堂。',
    glorys: '从流行病学和健康数据分析入门，逐步参与全球健康研究项目。',
    'board-game': '和同伴围坐一桌，体验《璀璨宝石》（Splendor）等桌游。',
    football: '约球、校内联赛、友谊赛，也欢迎观赛助威或参与宣传设计。',
    'muddy-water': '从一杯咖啡出发，探索咖啡种植与可持续农业。',
    'pop-music': '喜欢流行音乐的同学可以在社团资料表中了解活动和加入方式。',
    'animal-protection': '关注动物保护的同学可以在社团资料表中找到联络方式。',
    'fantasy-athletics': '社团尚未提供文字简介，可前往资料表查看社团记录。',
    skating: '关注滑行运动，活动时间和场地以社团信息为准。',
    'peer-for-you': '受过 CAWS 培训的同伴倾听学业、生活与想家等烦恼，帮助同学了解支持资源。',
    'folk-music': '面向中国民乐爱好者，可前往社团资料表了解加入方式。',
    ai: '面向对人工智能感兴趣的同学，详情可查阅社团记录。',
    'acoustic-guitar': '原声吉他爱好者可在资料表中查看社团宣传图。',
    kendo: '面向剑道爱好者，训练安排和加入方式可查阅社团资料表。',
    jazz: '每周 Music Night 和主题演出，可以来听爵士、加入乐队或带上自己的作品登台。',
    taichi: '太极爱好者可通过社团资料表中的活动照片了解社团。',
    'table-tennis': '每周练习、主题球赛和每月积分赛，欢迎不同水平的同学上场。',
    badminton: '面向羽毛球爱好者，详情可查阅社团记录。',
    'medic-mindset': '通过医学英语、志愿服务和临床观摩，了解医学和健康领域的职业方向。'
  };
  const paths = {
    save: 'M5 4q0-1 1-1h12q1 0 1 1v17l-7-4.6L5 21Z',
    search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2.2 5.3L21 21',
    pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14.4 10a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0Z',
    next: 'm9 5 7 7-7 7', previous: 'm15 5-7 7 7 7', arrow: 'M3 12h17m-7-7 7 7-7 7',
    back: 'M21 12H4m7-7-7 7 7 7', exit: 'M5 19 19 5M6 5h13v13',
    sparkle: 'M10 3Q9 12 2 13q7 1 8 9 1-8 8-9-7-1-8-10ZM19 2v6m-3-3h6',
    sports: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3v18M6 5q8 7 0 14M18 5q-8 7 0 14',
    arts: 'M14 20A9 9 0 1 1 21 11q0 3-4 3h-2q-3 0-1 3t0 3ZM7.5 9h.6M12 6.5h.6M16.5 9h.6M7.5 14h.6',
    music: 'M9 17V6l11-2v11M9 10l11-2M9 17a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0ZM20 15a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0Z',
    life: 'M3 11h18a9 9 0 0 1-18 0ZM9 20h6M7 7V5m5 2V3m5 4V5',
    service: 'M20 5.5c-2-2-6-2-8 1C10 3.5 6 3.5 4 5.5 0 10 4 15 12 21c8-6 12-11 8-15.5Z',
    nature: 'M5 19C-1 6 13 7 20 3c0 11-1 18-13 15M3 21l12-10',
    science: 'M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15q3-2 5 0t5 0',
    tech: 'm7 6-5 6 5 6m10-12 5 6-5 6m-4-15-3 18',
    business: 'M3 7h18v13H3ZM9 7V4h6v3M3 12q9 4 18 0m-9 0v3',
    youngsters: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    reach: 'M14 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM3 8q9 3 18 0m-9 2v5m-5 6 5-6 5 6',
    'peer-for-you': 'M4 4h16q2 0 2 2v10q0 2-2 2H9l-6 4V6q0-2 1-2ZM8 9h9m-9 4h6',
    glorys: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3q-8 9 0 18 8-9 0-18Z',
    'medic-mindset': 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
    'animal-protection': 'M4 17c0-3 5-8 8-8s8 5 8 8-3 4-5 3-4-1-6 0-5 0-5-3ZM4 9v2m5-7v2m6-2v2m5 3v2',
    finance: 'M3 20h18M5 17V7m5 10V4m5 13V8m5 9v-5',
    stock: 'M3 4v16h18M6 14l5-5 4 3 6-7m-5 0h5v5',
    ai: 'M6 6h12v12H6ZM10 10h4v4h-4ZM9 3v3m6-3v3m-6 12v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3',
    ios: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM11 18h2',
    bakery: 'M5 13h14l-2 8H7ZM6 13a4 4 0 0 1 2-7 4 4 0 0 1 8 0 4 4 0 0 1 2 7M10 16v2m4-2v2',
    piano: 'M3 5h18v14H3ZM9 5v14m6-14v14M8 5v7h2V5m4 0v7h2V5',
    'original-music': 'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
    'pop-music': 'M3 14v-2a9 9 0 1 1 18 0v2M7 12H3v7h4Zm10 0h4v7h-4Z',
    acg: 'M6 7h12q2 0 3 5l1 5q-1 5-5 0l-2-2H9l-2 2q-4 5-5 0l1-5q1-5 3-5ZM6 11h4m-2-2v4m7-2h.3m2-1h.3',
    'hand-x-hand': 'M3 4l17 15M3 20 20 5M8 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm0 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    'street-dance': 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z',
    kunqu: 'M3 9q9-11 18 0L12 21ZM8 5l4 16 4-16M6 13q6-7 12 0',
    running: 'M3 20V9l5-4 5 7 7 2q2 1 2 6ZM3 17h19M8 10l2-2m0 5 2-2',
    football: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 8l4 3-2 4h-4l-2-4ZM12 8V3m4 8 4-2m-6 6 3 4m-7-4-3 4m1-8L4 9',
    'table-tennis': 'M19 4c-6-6-16 3-13 9l-4 6 3 3 6-5c6 3 14-7 8-13ZM6 10l8 8m8-1a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    volleyball: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 12q-3-4-2-9m2 9q6-1 8-4m-8 4q-2 4-7 5M6 6q0 5 3 9M4 14q2-1 3-3m9 9q-2-4-6-5m9 1q-2-4-4-5',
    taichi: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 3a4.5 4.5 0 0 1 0 9 4.5 4.5 0 0 0 0 9M12 7h.01m0 10h.01',
    skating: 'M4 3h8v5q0 3 6 4 4 0 4 4H4ZM8 16v4m9-4v4M3 20h15q3 0 4-2M8 7h4m-4 3h5',
    badminton: 'M3 16 12 3l4 1 4 4 1 4-13 9a4.5 4.5 0 0 1-5-5Zm0 0 5 5M5 18 16 4M7 19 20 8',
    ballet: 'M15 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM3 4q6 6 10 5 6-2 8-6m-8 6-2 4-6 2 12 2-6-4m0 3-4 5m6-5 5 4',
    'acoustic-guitar': 'M15 9q-6-4-7 2-6 1-5 6 1 5 6 4 4-1 4-5 6-1 2-7Zm0 0 5-5m-1-1 2 2M11 14a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
    fencing: 'M6 4q6-4 12 0l1 9-7 8-7-8ZM6 9h12m-12 4h12M9 6v9m6-9v9',
    kendo: 'M3 7h18L12 3ZM5 7l1 9 6 5 6-5 1-9M8 11h8m-8 3h8m-4-7v11',
    astronomy: 'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM5 13Q-5 24 12 15T19 10M19 2v3m-1.5-1.5h3',
    'curtain-call': 'M3 4q8 4 18 0v7c0 5-5 10-9 10s-9-5-9-10ZM7 10l2 1m6 0 2-1m-8 5q3 3 6 0',
    'board-game': 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM7 7h.5m9 0h.5M7 17h.5m9 0h.5m-5-5h.5',
    tennis: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12q10 0 9-9m0 18q0-9 9-9',
    swimming: 'M2 14q3-3 5 0t5 0 5 0 5 0M2 19q3-3 5 0t5 0 5 0 5 0M6 13l6-5-4-4-4 2M20 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
    jazz: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-6 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM6 12q0-5 5-6m7 6q0 5-5 6',
    'a-cappella': 'M9 6a3 3 0 1 1 6 0v5a3 3 0 1 1-6 0ZM5 10a7 7 0 0 0 14 0m-7 7v4m-3 0h6',
    'muddy-water': 'M3 9h14v6a7 6 0 1 1-14 0Zm14 1h2a3 3 0 0 1 0 6h-2M7 3v2m5-2v2',
    'digital-illustration': 'm4 15 12-12q2-2 5 3L9 19l-6 2ZM13 7l4 4M4 15l5 4'
  };
  const icon = (key, size = 19) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`;

  // Three original, static editorial covers. The text and controls stay in the DOM.
  const covers = {
    wildlife: `
      <circle cx="375" cy="100" r="86" fill="#f8cc6b"/>
      <path fill="#a4d9c9" d="M27 174q110-89 270-38t306-39v150H26Z"/>
      <path fill="#55b3ab" d="M125 178q70-63 183-5 140-85 304-56v127H125Z"/>
      <path fill="#2e8e8d" d="M80 195q95-12 191-36t238 7l100-30v107H80Z"/>
      <path fill="#90d8cb" d="M0 181h600v62H0Z"/>
      <g stroke="#e3f4e5" stroke-width="2" fill="none">
        <path d="M50 189h139m23 0h151m27 0h96m-342 11h85m14 0h89m-154 13h168m18 0h83m-120 10h123"/>
        <path d="M49 111h119m-88-6h57M442 68h120m-76-6h55"/>
      </g>
      <g fill="none" stroke="#145367" stroke-width="2.8" stroke-linecap="round">
        <path d="M136 68q11-3 19 8 2-11 15-14m12-17q9-2 15 6 3-8 13-10m-21 46q7-1 12 6 1-8 11-11"/>
        <path d="M333 155l-9 30 3 23m20-48-3 24 8 15"/>
      </g>
      <path fill="#fffef0" d="M304 126c-35-33-6-52-12-71-3-11-20-13-30-7 8-24 40-22 51-5 14 23-15 54 17 60 46 8 77 23 104 44l-57 6c-13 36-74 27-73-27Z"/>
      <path fill="#f69841" d="m264 40-59 16 62-6 10-5Z"/>
      <path fill="#123855" d="M267 38q21-25 57 1l34 8-50-1q-15-12-41-8Z"/>
      <circle cx="279" cy="42" r="3.5" fill="#17374c"/>
      <path fill="#0f4a63" d="M321 106q22-28 83 12l47 39-49-5q-51 11-81-46Z"/>
      <path fill="#399199" d="M321 106q30-36 107 33l-39-10 16 13q-54-3-84-36Z"/>
      <path fill="#70c7b1" d="M321 106q22-23 73 9l-26-2 13 9Z"/>
      <path fill="#126765" d="M600 60q-72 48-65 134-7-65-73-89 1 57 53 102-38-23-83-2l84 38h84Z"/>
      <path fill="#073f51" d="M600 139q-49 23-56 91-25-59-68-68 5 40 41 67-42-20-113 11h196ZM0 240v-83q36 14 51 64-5-35 25-82 12 54-3 72 33-34 82-29-22 34-62 48 61-17 116 10Z"/>
      <path fill="none" stroke="#6bafa0" stroke-width="2" d="M473 119 546 232m-7-13 50-133M27 188l36 50m-5-1 69-43"/>`,
    astronomy: `
      <path d="M96 40q245 0 429 153T68 184" fill="none" stroke="#93bbed" stroke-width="1.2"/>
      <g fill="#c6dafa"><path d="m146 93 3 9 9 3-9 3-3 9-3-9-9-3 9-3ZM389 58l4 11 11 4-11 4-4 11-4-11-11-4 11-4ZM517 34l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>
      <circle cx="330" cy="123" r="3"/><circle cx="201" cy="70" r="3"/><circle cx="358" cy="22" r="3"/><circle cx="569" cy="96" r="3"/><circle cx="251" cy="134" r="2"/></g>
      <circle cx="264" cy="64" r="40" fill="#fed17e"/><path d="M225 61q48 9 64-28 36 35-8 68-45 13-56-40Z" fill="#ed9363"/>
      <ellipse cx="264" cy="64" rx="75" ry="13" fill="none" stroke="#ffdca0" stroke-width="5" transform="rotate(-20 264 64)"/>
      <path fill="#4f6dd4" d="m0 215 123-61 99 26 97-45 137 55 144-82v132H0Z"/>
      <path fill="#163056" d="M0 204q81-60 246 9l354-62v89H0Z"/>
      <path fill="#9fbefb" d="M335 213v-44a78 78 0 0 1 156 0v44Z"/>
      <path fill="#e3ebf9" d="M335 171q5-80 83-80-46 16-46 80ZM335 180h75v34h-75Z"/>
      <path fill="#32569d" d="M416 91q44 21 45 78h-33q0-49-12-78ZM327 169h172v11H327Z"/>
      <path fill="#071b3d" d="M0 239q119-40 212-22t216-14q119-25 172-6v45H0Z"/>`,
    jazz: `
      <circle cx="393" cy="127" r="160" fill="#ec8255"/>
      <path d="m63 239 74-157 85 158m-30 0 43-81 40 81Z" fill="#df6a4d"/>
      <circle cx="365" cy="134" r="119" fill="#182945"/>
      <g stroke="#39516f" fill="none" stroke-width="1.5">
        <circle cx="365" cy="134" r="106"/><circle cx="365" cy="134" r="98"/>
        <circle cx="365" cy="134" r="90"/><circle cx="365" cy="134" r="82"/>
        <circle cx="365" cy="134" r="74"/><circle cx="365" cy="134" r="66"/>
      </g>
      <path fill="#7eaaba" opacity=".45" d="M365 134 249 110q9-46 57-79Zm0 0 116 24q-9 46-57 79Z"/>
      <circle cx="365" cy="134" r="50" fill="#ffe6ac"/><circle cx="365" cy="134" r="27" fill="#f59051"/><circle cx="365" cy="134" r="8" fill="#182945"/>
      <path d="M571 39v49l-93 68" stroke="#ffebb8" fill="none" stroke-width="10"/><path d="m489 146-33 25" stroke="#0c5862" stroke-width="19"/>
      <circle cx="571" cy="39" r="24" fill="#0c5862"/><circle cx="571" cy="39" r="10" fill="#ffebb8"/>
      <path d="m167 16 7 28 28 7-28 7-7 28-7-28-28-7 28-7Zm364 143 6 23 23 6-23 6-6 23-6-23-23-6 23-6Z" fill="#fff7d8"/>`
  };

  const Hub = window.Hub, esc = Hub.esc;
  const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[\s·-]+/g, '');
  const clubData = row => {
    const [title, keywords] = interests[row.id] || [row.label, ''];
    const place = places[row.location] || row.location;
    const theme = row.theme.toLowerCase();
    const group = themes[theme] || theme;
    const intro = intros[row.id] || row.summary;
    const search = normalize([row.name, row.label, row.location, place, theme, group, row.summary, intro, title, keywords].join(' '));
    return { ...row, title, theme, group, place, search, keywords, intro };
  };
  Hub.data.clubDirectory = Hub.data.clubs.map(clubData);
  const storage = new Map();
  function savedClubs(clubs) {
    const key = 'dku.hub.savedClubs.v1.' + (Hub.me?.id || 'guest');
    let ids;
    try { ids = JSON.parse(localStorage.getItem(key) || '[]'); } catch {}
    const saved = new Set(clubs.filter(c => Array.isArray(ids) && ids.includes(c.id)).map(c => c.id));
    return {
      ids: storage.get(key) || saved,
      toggle(id) {
        const list = this.ids;
        if (list.has(id)) list.delete(id);
        else list.add(id);
        const message = list.has(id) ? '已收藏' : '已取消收藏';
        try {
          localStorage.setItem(key, JSON.stringify([...list]));
          storage.delete(key);
          Hub.toast(message);
        } catch {
          storage.set(key, list);
          Hub.toast(message + '，仅本次浏览有效');
        }
      }
    };
  }

  const stamp = c => Object.hasOwn(paths, c.id) ? c.id : (Object.hasOwn(paths, c.theme) ? c.theme : 'sparkle');
  const scene = c => `<svg class="cl-scene" viewBox="0 0 600 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      ${covers[c.id] || `<g stroke="currentColor" stroke-width="1.2" opacity=".4" fill="none">
          <ellipse cx="344" cy="122" rx="256" ry="82" transform="rotate(-15 344 122)"/>
          <circle cx="344" cy="122" r="140"/><circle cx="344" cy="122" r="108"/></g>
        <circle cx="344" cy="122" r="89" fill="currentColor"/>
        <path transform="translate(300 78) scale(3.66)" d="${paths[stamp(c)]}" stroke="white" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
        <path fill="currentColor" d="m150 54 5 20 19 5-19 5-5 20-5-20-19-5 19-5Zm379 92 8 31 31 8-31 8-8 31-8-31-31-8 31-8Z"/>
        <circle cx="160" cy="224" r="12" fill="currentColor"/><circle cx="535" cy="23" r="9" fill="currentColor"/>`}
    </svg>`;
  function cover(c, action, isDetail = false) {
    const titleTag = isDetail ? 'h1' : 'h2';
    return `<div class="cl-cover cl-${esc(c.theme)} cl-cover-${esc(c.id)}">
        ${scene(c)}
        <div class="cl-copy">
          <div class="cl-kicker">${isDetail ? icon(stamp(c)) : icon('sparkle', 17)}${isDetail ? esc(c.group) : '社团特写'}</div>
          <${titleTag}>${esc(c.title)}</${titleTag}>
          <span lang="en">${esc(c.name)}</span>
          ${isDetail ? '' : `<p>${esc(c.intro)}</p>`}
          ${action}
        </div>
      </div>`;
  }
  const saveButton = (c, saved, full = false) => `<button type="button" data-save="${esc(c.id)}"
    class="cl-save ${full ? 'cl-action' : ''}" aria-pressed="${saved.has(c.id)}" aria-label="收藏${esc(c.title)}">
      ${icon('save')}${full ? '<span>收藏社团</span>' : ''}
    </button>`;
  function card(c, saved) {
    return `<article class="cl-card cl-${esc(c.theme)}">
        <div class="cl-row">
          <span class="cl-emblem">${icon(stamp(c), 26)}</span>
          <h3><button type="button" data-club="${esc(c.id)}">${esc(c.title)}</button>
            <small lang="en">${esc(c.label)}</small></h3>
          ${saveButton(c, saved)}
        </div>
        <p>${esc(c.intro)}</p>
        <div class="cl-meta"><span>${esc(c.group)}</span>${icon('pin', 15)} ${esc(c.place)}
          <i>${icon('arrow', 17)}</i>
        </div>
      </article>`;
  }

  Hub.pages.clubs = (root, params) => {
    const clubs = Hub.data.clubDirectory;
    const byId = new Map(clubs.map(c => [c.id, c]));
    const saved = savedClubs(clubs);
    const page = document.createElement('div');
    page.className = 'cl-page';
    root.replaceChildren(page);
    const find = selector => page.querySelector(selector);
    const detail = byId.get((params.get('id') || '').replace(/^club:/, ''));
    let theme = Object.hasOwn(themes, params.get('theme')) ? params.get('theme') : '';
    let favorites = params.get('saved') === '1';
    let query = params.get('q') || '';
    const filters = () => ({
      ...(query ? {q: query} : {}), ...(theme ? {theme} : {}), ...(favorites ? {saved: '1'} : {})
    });

    page.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const data = button.dataset;
      if (data.club) {
        // Keep both Back actions on the same filtered list without adding a history entry per keystroke.
        if (!detail) {
          const current = filters();
          const listUrl = Object.keys(current).length ? Hub.link('clubs', current) : Hub.link('clubs');
          if (location.hash !== listUrl) {
            try { history.replaceState(history.state, '', listUrl); } catch { /* Limited local previews. */ }
          }
        }
        Hub.go('clubs', {...filters(), id: data.club});
      }
      if ('back' in data) Hub.go('clubs', filters());
      if ('forum' in data) Hub.go('forums', {q: '社团'});
      if (data.save) {
        saved.toggle(data.save);
        const active = saved.ids.has(data.save);
        button.setAttribute('aria-pressed', String(active));
        if (button.querySelector('span')) button.querySelector('span').textContent = active ? '已收藏' : '收藏社团';
        if (!detail) {
          find('.cl-saved span').textContent = saved.ids.size;
          if (favorites) refresh();
        }
      }
      if ('saved' in data) {
        favorites = !favorites;
        refresh();
      }
      if ('theme' in data) {
        theme = data.theme;
        refresh();
      }
      if ('reset' in data) {
        theme = query = '';
        favorites = false;
        find('input').value = '';
        refresh();
        find('input').focus();
      }
    });

    if (detail) {
      const c = detail;
      const photo = { Library: 'library', 'Sports Complex': 'sports', 'Community Center W': 'community', 'Water Pavilion': 'water' }[c.location] || 'campus';
      const related = clubs.filter(item => item.id !== c.id && item.theme === c.theme).slice(0, 3);
      page.innerHTML = `
        <button type="button" class="cl-back" data-back>${icon('back', 17)} 返回社团广场</button>
        ${cover(c, saveButton(c, saved.ids, true), true)}
        <div class="cl-detail">
          <article class="cl-info">
            <h2>社团简介</h2>
            <p>${esc(c.summary)}</p>
            <div class="cl-topics">${c.keywords.split(' ').filter(Boolean).map(tag => `<span>${esc(tag)}</span>`).join('')}</div>
            <div class="cl-organization"></div>
            <div class="cl-links">
              <button type="button" data-forum>社团交流 ${icon('arrow', 16)}</button>
              <a href="${directory}" target="_blank" rel="noopener noreferrer">社团资料原表 ${icon('exit', 16)}</a>
            </div>
          </article>
          <aside class="cl-location">
            <img alt="" src="${esc(Hub.asset(photo))}">
            <div><span>${icon('pin', 16)} 虚拟校园</span>
              <h2>${esc(c.place)}</h2>
              <p>${esc(c.location)}</p>
              <a class="cl-action" href="${esc(Hub.link('game', 'club:' + c.id))}">前往社团展位 ${icon('arrow', 17)}</a>
            </div>
          </aside>
        </div>
        ${related.length ? `<h2 class="cl-related">更多${esc(c.group)}社团</h2><div class="cl-grid">${related.map(item => card(item, saved.ids)).join('')}</div>` : ''}`;
      if (saved.ids.has(c.id)) find('.cl-save span').textContent = '已收藏';
      if (Hub.me) showOrganization(c.id, find('.cl-organization'));
      return;
    }

    const picks = Object.keys(covers).map(id => byId.get(id)).filter(Boolean);
    let current = 0;
    page.innerHTML = `
      <header class="cl-header">
        <div><h1>社团广场</h1><p>探索 ${clubs.length} 个学生社团，找到兴趣相投的伙伴。</p></div>
        <button type="button" class="cl-saved" data-saved>${icon('save', 17)} 我的收藏 <span>${saved.ids.size}</span></button>
      </header>
      <section class="cl-feature" aria-label="社团特写">
        <div class="cl-slide" aria-live="polite"></div>
        <div class="cl-controls">
          <span></span>
          <button type="button" data-step="-1" aria-label="上一个社团特写">${icon('previous', 16)}</button>
          <button type="button" data-step="1" aria-label="下一个社团特写">${icon('next', 16)}</button>
        </div>
      </section>
      <section class="cl-directory" aria-label="社团目录">
        <div class="cl-tools">
          <h2>社团目录 <span role="status"></span></h2>
          <label class="cl-search">${icon('search', 18)}
            <input type="search" maxlength="100" placeholder="搜索社团、兴趣或地点" aria-label="搜索社团、兴趣或地点">
          </label>
        </div>
        <div class="cl-filters" aria-label="社团分类">
          ${Object.entries({'': '全部', ...themes}).map(([key, label]) => `<button type="button" data-theme="${key}">${label}</button>`).join('')}
        </div>
        <div class="cl-grid"></div>
      </section>`;
    function showPick(step) {
      current = (current + step + picks.length) % picks.length;
      const c = picks[current];
      find('.cl-slide').innerHTML = cover(c, `<button type="button" data-club="${esc(c.id)}" class="cl-action">查看社团 ${icon('arrow', 17)}</button>`);
      find('.cl-controls span').textContent = (current + 1) + ' / ' + picks.length;
    }
    if (picks.length) {
      showPick(0);
      page.querySelectorAll('[data-step]').forEach(button => {
        button.addEventListener('click', () => showPick(Number(button.dataset.step)));
      });
    }
    const input = find('input');
    input.value = query;
    input.addEventListener('input', () => {
      query = input.value;
      refresh();
    });
    function refresh() {
      const terms = query.trim().split(/\s+/).map(normalize);
      const results = clubs.filter(c => (!theme || c.theme === theme) && (!favorites || saved.ids.has(c.id)) &&
        terms.every(term => c.search.includes(term)));
      find('.cl-feature').hidden = !picks.length || favorites || !!query.trim() || !!theme;
      find('.cl-saved').setAttribute('aria-pressed', String(favorites));
      page.querySelectorAll('[data-theme]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.theme === theme)));
      find('[role="status"]').textContent = results.length + ' 个社团';
      find('.cl-grid').innerHTML = results.length ? results.map(c => card(c, saved.ids)).join('') :
        `<div class="cl-empty">${favorites && !saved.ids.size ? '还没有收藏的社团，点击社团卡片上的书签即可收藏。' : '没有匹配的社团，试试其他关键词或分类。'}
          <button type="button" data-reset>查看全部社团</button></div>`;
    }
    refresh();
  };

  // Organization metadata is optional. Unlinked and offline entries use the campus catalog.
  async function showOrganization(id, container) {
    try {
      const { clubs } = await Hub.api('organizations');
      const org = clubs.find(item => item.club === 'club:' + id);
      if (!container.isConnected || !org) return;
      if (org.closed) {
        container.textContent = '社团线上服务已关闭';
        return;
      }
      const about = org.about_zh || org.about_en;
      if (about) container.innerHTML = `<h3>社团近况</h3><p>${esc(about)}</p>`;
      if (/^[1-9]\d*$/.test(org.channel_id)) {
        container.insertAdjacentHTML('beforeend', `<a href="/#channel/${org.channel_id}">进入社团频道 ${icon('arrow', 16)}</a>`);
      }
    } catch {
      // Retain the offline profile if the optional server is unreachable.
    }
  }
})();
