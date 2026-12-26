window.Hub.initialize.clubs = () => {
  'use strict';
  const {en,t} = window.Hub;
  // The TSV owns the list, official names, summaries and map destinations.
  // These short Chinese titles and interests are for browsing and searching.
  const themes = {
    sports: t('体育运动','Sports'), arts: t('艺术创作','Arts'), music: t('音乐演出','Music'), life: t('兴趣生活','Hobbies'),
    service: t('公益互助','Service'), nature: t('自然生态','Nature'), science: t('学术研究','Research'), tech: t('科技创新','Technology'), business: t('商业职业','Business')
  };
  const places = {
    'CCTE entrance': t('CCTE 入口','CCTE entrance'), 'Conference Center': t('会议中心','Conference Center'), 'Academic Building': t('学术楼','Academic Building'),
    'Community Center W': t('社区中心西楼','Community Center West'), 'Tennis Courts': t('网球场','Tennis courts'), 'Water Pavilion': t('湖心亭','Water Pavilion'),
    'Soccer Field': t('足球场','Soccer field'), Library: t('图书馆','Library'), 'Sports Complex': t('体育馆','Sports Complex'),
    'Innovation Building': t('创新楼','Innovation Building'), 'Duke Kunshan Observatory': t('昆杜天文台','DKU Observatory')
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
  const english = {
    "heart": {
      "name": "HEART · DKU Clinical Psychology Club",
      "title": "Clinical Psychology",
      "keywords": "psychology art therapy volunteering",
      "summary": "Study clinical psychology and try art therapy. HEART has partnered with local groups to spend time with autistic children. The club was student-run at the time of the original listing."
    },
    "consulting": {
      "name": "DKU Consulting Club",
      "title": "Consulting Club",
      "keywords": "strategy case studies business careers",
      "summary": "Practice consulting cases, hear from people in the industry and explore careers in business and strategy."
    },
    "curtain-call": {
      "name": "DKU Curtain Call Drama Club",
      "title": "Curtain Call",
      "keywords": "theater drama acting script readings physical theatre",
      "summary": "Try acting and physical theatre workshops. This student troupe has staged Ruan Lingyu and the original play Will You Be 51 Forever? It also collaborated with Re:Form on an immersive script reading."
    },
    "kunqu": {
      "name": "DKU Kunqu Club",
      "title": "Kunqu Opera",
      "keywords": "Chinese theatre singing opera",
      "summary": "Meet other fans of Kunqu singing and stagecraft, and go to performances together."
    },
    "youngsters": {
      "name": "DKU Youngsters",
      "title": "Youngsters",
      "keywords": "education service volunteering",
      "summary": "Join student-led education projects and explore ways to work with other schools and community organizations."
    },
    "reach": {
      "name": "DKU REACH Club",
      "title": "REACH",
      "keywords": "accessibility sign language sustainability",
      "summary": "Try sign language or braille. Join a donation drive, help reuse items or run a class at a nearby school."
    },
    "glorys": {
      "name": "Duke China-US Global Health Research Association (GLORYS)",
      "title": "Global Health Research",
      "keywords": "public health epidemiology health data",
      "summary": "Learn how to study disease patterns and analyze health data before joining a global health research project."
    },
    "cooking": {
      "name": "DKU Cooking Club",
      "title": "Cooking Club",
      "keywords": "food desserts drinks",
      "summary": "Make dishes, desserts and drinks from around the world and learn about the cultures behind them."
    },
    "tennis": {
      "name": "DKU Tennis Club",
      "title": "Tennis Club",
      "keywords": "tennis practice matches",
      "summary": "All levels are welcome. Come for a practice session or watch and discuss a match together."
    },
    "wildlife": {
      "name": "Wildlife Observers Society",
      "title": "Wildlife Observers",
      "keywords": "birdwatching night walks citizen science",
      "summary": "Document Kunshan’s biodiversity on bird walks, nighttime surveys and citizen science projects."
    },
    "a-cappella": {
      "name": "DKU A Cappella Club",
      "title": "A Cappella",
      "keywords": "choir harmonies singing",
      "summary": "Rehearse weekly, arrange harmonies and sing on campus or in the community. Beginners are welcome."
    },
    "running": {
      "name": "DKU Running Club",
      "title": "Running Club",
      "keywords": "running sprint hiking",
      "summary": "Meet runners at every pace for group runs, sprints and hikes."
    },
    "board-game": {
      "name": "DKU Board Game Club",
      "title": "Board Games",
      "keywords": "tabletop games Splendor",
      "summary": "Pull up a chair and try a board game such as Splendor with other students."
    },
    "acg": {
      "name": "DKU ACG Club",
      "title": "Anime, Comics & Games",
      "keywords": "anime manga games screenings",
      "summary": "Join screenings, discussions and events about animation, comics and gaming culture."
    },
    "original-music": {
      "name": "DKU Original Music Club",
      "title": "Original Music",
      "keywords": "songwriting performance composition",
      "summary": "Share ways of writing music, exchange ideas and perform your own work."
    },
    "fencing": {
      "name": "DKU Fencing Club",
      "title": "Fencing Club",
      "keywords": "fencing training competition",
      "summary": "Learn the basics, train with others and compete. New and experienced fencers can both take part."
    },
    "football": {
      "name": "DKU Football Club",
      "title": "Football Club",
      "keywords": "soccer football league games",
      "summary": "Play in weekly pickup games, campus leagues or friendlies. You can also cheer on the team or help design publicity."
    },
    "street-dance": {
      "name": "DKU Street Dance Club",
      "title": "Street Dance",
      "keywords": "hip-hop jazz k-pop",
      "summary": "Train, take workshops and perform in styles including hip-hop, jazz and K-pop."
    },
    "computer-science": {
      "name": "DKU Computer Science Club",
      "title": "Computer Science",
      "keywords": "programming coding HackDKU projects",
      "summary": "Build projects, join HackDKU or attend workshops and talks. All majors and experience levels are welcome."
    },
    "ios": {
      "name": "DKU iOS Club",
      "title": "iOS Club",
      "keywords": "software hardware games AI",
      "summary": "Discuss software, hardware, games and artificial intelligence at events such as Cyber Zone."
    },
    "piano": {
      "name": "DKU Piano Society",
      "title": "Piano Society",
      "keywords": "piano recitals performance",
      "summary": "Play at a recital, learn from other pianists or attend a piano salon. All levels are welcome."
    },
    "bakery": {
      "name": "DKU Bakery Club",
      "title": "Baking Club",
      "keywords": "baking cupcakes gingerbread",
      "summary": "Share recipes and make treats such as cupcakes and gingerbread in group baking workshops."
    },
    "hand-x-hand": {
      "name": "DKU Hand × Hand Crafting Club",
      "title": "Hand × Hand",
      "keywords": "crafts creative collaboration",
      "summary": "Make crafts with other students and work on creative projects with other clubs."
    },
    "muddy-water": {
      "name": "Muddy Water",
      "title": "Coffee & Agriculture",
      "keywords": "coffee farming sustainability",
      "summary": "Explore how coffee grows and what sustainable farming looks like, starting with a cup of coffee."
    },
    "swimming": {
      "name": "DKU Swimming Club",
      "title": "Swimming Club",
      "keywords": "swimming training",
      "summary": "Join swim training and group activities for swimmers of all levels."
    },
    "astronomy": {
      "name": "DKU Astronomy Club",
      "title": "Astronomy Club",
      "keywords": "stargazing telescopes astronomy",
      "summary": "Stargaze with others, learn to use a telescope and talk about astronomy. Beginners are welcome."
    },
    "digital-illustration": {
      "name": "DKU Digital Illustration Club",
      "title": "Digital Illustration",
      "keywords": "digital art drawing illustration",
      "summary": "Make digital art together, exchange drawing tips and share your work."
    },
    "pop-music": {
      "name": "DKU Pop Music Club",
      "title": "Pop Music",
      "keywords": "pop music",
      "summary": "Meet other pop music fans. See the club directory for activities and how to join."
    },
    "animal-protection": {
      "name": "DKU Animal Protection Academy",
      "title": "Animal Protection",
      "keywords": "animal welfare",
      "summary": "Interested in animal welfare? The club directory has contact details and information from the group."
    },
    "fantasy-athletics": {
      "name": "DKU Fantasy Athletic Community",
      "title": "Fantasy Athletics",
      "keywords": "sports",
      "summary": "The club has not provided a description. See its entry in the directory."
    },
    "ballet": {
      "name": "DKU Ballet Club",
      "title": "Ballet Club",
      "keywords": "classical dance contemporary choreography",
      "summary": "Explore classical and contemporary choreography and rehearse competition excerpts. No dance experience is required."
    },
    "skating": {
      "name": "DKU Skating Club",
      "title": "Skating Club",
      "keywords": "skating",
      "summary": "Meet other skaters and check the club directory for venues and session times."
    },
    "peer-for-you": {
      "name": "DKU-Peer For You Club",
      "title": "Peer for You",
      "keywords": "listening peer support campus life",
      "summary": "Peers trained by CAWS listen to concerns about classes, campus life and homesickness, and can help you find further support."
    },
    "folk-music": {
      "name": "DKU Chinese Folk Music Club",
      "title": "Chinese Folk Music",
      "keywords": "traditional Chinese instruments",
      "summary": "Interested in traditional Chinese music? Check the club directory for activities and ways to join."
    },
    "ai": {
      "name": "DKU AI Club",
      "title": "Artificial Intelligence",
      "keywords": "machine learning AI",
      "summary": "The club welcomes students interested in AI. Check the club directory for more information."
    },
    "acoustic-guitar": {
      "name": "DKU Acoustic Guitar Club",
      "title": "Acoustic Guitar",
      "keywords": "guitar",
      "summary": "Find the club poster in the directory and check for practice, performance and recruitment details."
    },
    "kendo": {
      "name": "Kendo Club",
      "title": "Kendo Club",
      "keywords": "kendo",
      "summary": "Explore kendo with fellow students. The club directory has details about training and membership."
    },
    "finance": {
      "name": "DKU Finance Club",
      "title": "Finance Club",
      "keywords": "finance industry careers",
      "summary": "Explore careers in finance through workshops, talks and conversations with people in the industry."
    },
    "volleyball": {
      "name": "DKU Volleyball Club",
      "title": "Volleyball Club",
      "keywords": "volleyball practice",
      "summary": "Learn new skills, practice and play together. All experience levels are welcome."
    },
    "stock": {
      "name": "DKU Stock Group",
      "title": "Financial Markets",
      "keywords": "markets industry research",
      "summary": "Students lead discussions about industries, companies and financial markets."
    },
    "jazz": {
      "name": "DKU Jazz Club",
      "title": "Jazz Club",
      "keywords": "jazz live music band",
      "summary": "Come to the weekly Music Night or a themed concert. Listen, join a band or bring your own piece to perform."
    },
    "taichi": {
      "name": "DKU Taichi Club",
      "title": "Tai Chi",
      "keywords": "tai chi taiji",
      "summary": "See the club’s photos in the directory and ask the group about its current practice schedule."
    },
    "table-tennis": {
      "name": "DKU Table Tennis Club",
      "title": "Table Tennis",
      "keywords": "ping pong tournaments",
      "summary": "Join weekly practice, themed matches and monthly ranking tournaments. All levels are welcome. Some members may also train with the university team."
    },
    "physics-journal": {
      "name": "Physics Journal Club",
      "title": "Physics Journal Club",
      "keywords": "physics research papers discussion",
      "summary": "Read and discuss research papers with students interested in different branches of physics."
    },
    "badminton": {
      "name": "DKU Badminton Club",
      "title": "Badminton Club",
      "keywords": "badminton",
      "summary": "Meet other badminton players. Find further details in the club directory."
    },
    "medic-mindset": {
      "name": "DKU Medic Mindset",
      "title": "Medic Mindset",
      "keywords": "medical English volunteering clinical observation",
      "summary": "Explore health careers through medical English, volunteering and clinical observation with local hospitals and medical staff."
    }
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
    const copy = english[row.id];
    const [nameZh, keywordsZh] = interests[row.id] || [row.label, ''];
    const title = en && copy ? copy.title : nameZh;
    const keywords = en && copy ? copy.keywords : keywordsZh;
    const place = places[row.location] || row.location;
    const theme = row.theme.toLowerCase();
    const group = themes[theme] || theme;
    const intro = en && copy ? copy.summary : intros[row.id] || row.summary;
    const name = en && copy ? copy.name : row.name;
    const search = normalize([row.name, row.label, row.location, place, theme, group, row.summary, intro, nameZh, keywordsZh, copy?.title, copy?.keywords, copy?.summary].join(' '));
    const summary = en && copy ? copy.summary : row.summary;
    return { ...row, name, title, theme, group, place, search, keywords, intro, summary };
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
        const message = list.has(id) ? t('已收藏','Saved') : t('已取消收藏','Removed from saved clubs');
        try {
          localStorage.setItem(key, JSON.stringify([...list]));
          storage.delete(key);
          Hub.toast(message);
        } catch {
          storage.set(key, list);
          Hub.toast(message + t('，仅本次浏览有效',' for this session only'));
        }
      }
    };
  }


  // A comparison and a follow-up log belong to one local profile. They are
  // separate from the original bookmarks and are never posted to a club.
  const profileKey = () => 'dku.hub.clubPlans.v1.' + (Hub.me?.id ?? 'guest');
  const temporary = new Map();
  const phases = {
    interested:t('想了解','Interested'), contacted:t('已联系','Contacted'),
    follow:t('待跟进','Follow up'), joined:t('已加入','Joined'), paused:t('暂缓','On hold')
  };
  const dateNow = () => new Date(Date.now()+28800000).toISOString().slice(0,10);
  const validDay = value => typeof value==='string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
  const due = note => !!note?.date && note.date<=dateNow() && !['joined','paused'].includes(note.status);
  const personal = t('仅保存在当前浏览器，不会向社团发送消息或报名。','Saved in this browser only. No message or application is sent.');
  const unavailable = t('浏览器存储不可用。新改动仅在本页有效，刷新前请另存笔记。','Storage unavailable. Copy your notes before reloading. Changes are temporary.');
  function plans(){
    const key=profileKey();
    let stored,limited=temporary.has(key);
    try{stored=temporary.get(key)||JSON.parse(localStorage.getItem(key)||'{}');}catch{limited=true;}
    const valid=new Set(Hub.data.clubDirectory.map(c=>c.id));
    const compare=Array.isArray(stored?.compare)?[...new Set(stored.compare.filter(id=>valid.has(id)))].slice(0,3):[];
    const notes={};
    for(const id of valid){
      const item=stored?.notes?.[id];
      if(item&&Object.hasOwn(phases,item.status)){
        notes[id]={status:item.status,text:typeof item.text==='string'?item.text.slice(0,600):'',date:validDay(item.date)?item.date:''};
      }
    }
    return {key,notes,compare,limited};
  }
  function persist(plan){
    if(profileKey()!==plan.key)return false;
    const content={compare:plan.compare,notes:plan.notes};
    try{
      localStorage.setItem(plan.key,JSON.stringify(content));
      temporary.delete(plan.key);
      plan.limited=false;
    }catch{
      temporary.set(plan.key,content);
      plan.limited=true;
      Hub.toast(unavailable);
    }
    return !plan.limited;
  }
  Hub.clubSummary115=()=>{
    const plan=plans(),list=Object.values(plan.notes);
    return {compared:plan.compare.length,tracked:list.length,due:list.filter(due).length};
  };

  // Editorial tags refer only to activities described in the bundled profiles.
  // Each matching interest contributes one point. No profile data is inferred.
  const facets = {
    stage:[t('音乐与舞台','Music & stage'),'curtain-call kunqu a-cappella original-music street-dance piano ballet folk-music jazz pop-music acoustic-guitar'],
    create:[t('动手创作','Make something'),'curtain-call cooking bakery hand-x-hand digital-illustration original-music piano street-dance ballet computer-science ios'],
    team:[t('团队合作','Work in a team'),'football volleyball consulting curtain-call a-cappella jazz computer-science ios'],
    move:[t('体育与运动','Sports & movement'),'tennis running fencing football street-dance swimming ballet skating kendo volleyball taichi table-tennis badminton fantasy-athletics'],
    outdoors:[t('户外探索','Explore outdoors'),'running wildlife astronomy football tennis'],
    service:[t('志愿服务','Volunteer'),'heart youngsters reach animal-protection peer-for-you medic-mindset'],
    science:[t('科学与研究','Study science'),'heart glorys astronomy wildlife ai physics-journal medic-mindset'],
    tech:[t('技术与编程','Build with tech'),'computer-science ios ai'],
    career:[t('职业探索','Explore careers'),'consulting finance stock medic-mindset'],
    nature:[t('自然与环保','Nature & sustainability'),'reach wildlife muddy-water animal-protection'],
    games:[t('游戏与动漫','Games & animation'),'board-game acg ios'],
    food:[t('烹饪与饮食','Food & baking'),'cooking bakery muddy-water']
  };
  const tags=new Map(Hub.data.clubDirectory.map(c=>[c.id,Object.keys(facets).filter(key=>facets[key][1].split(' ').includes(c.id))]));
  const questions={
    sports:t('第一次参加需要准备什么装备，有适合新手的练习吗？','What should I bring, and can beginners join a practice?'),
    arts:t('可以先旁听一次吗？参与创作需要准备作品吗？','Could I observe a session first? Do I need to prepare a sample of my work?'),
    music:t('新人需要试音吗？通常如何安排练习时间？','Is there an audition? How are rehearsals usually scheduled?'),
    life:t('第一次体验需要带材料吗？有费用吗？','Do I need to bring supplies or pay for a first session?'),
    service:t('开始前有培训吗？需要持续参与多久？','Is there training before I start? What time commitment is expected?'),
    nature:t('最近有哪些适合第一次参加的活动？需要做什么准备？','Is there an activity for newcomers? What would I need to prepare?'),
    science:t('需要哪些背景知识？新人可以从什么问题或材料开始？','What background would help? Is there a topic or reading for newcomers?'),
    tech:t('没有项目经验也能参加吗？建议先学哪项工具？','Can I join without project experience? Which tool should I learn first?'),
    business:t('新人可以先参加哪类活动？需要提前准备材料吗？','Which activity is a good first step? Should I prepare anything in advance?')
  };
  const titleFor={compare:t('社团对比','Compare clubs'),discover:t('按兴趣找社团','Explore interests'),follow:t('我的跟进','My follow-ups')};
  const noteLine=note=>note?`<div class="cl-note-line"><span>${phases[note.status]}</span>
    ${note.date?`<time class="${due(note)?'cl-due':''}" datetime="${note.date}">${due(note)?t('待办','Due'):t('下次','Next')} ${note.date}</time>`:''}
    ${note.text?`<p>${esc(note.text)}</p>`:''}</div>`:'';
  const controls=(c,plan)=>{
    const chosen=plan.compare.includes(c.id),item=plan.notes[c.id];
    return `<div class="cl-personal" data-for="${c.id}">
      <button type="button" data-compare="${c.id}" aria-pressed="${chosen}" aria-label="${titleFor.compare} · ${esc(c.title)}">${Hub.icon(chosen?'check':'plus',16)} ${chosen?t('已选对比','Selected'):t('对比','Compare')}</button>
      <button type="button" data-edit="${c.id}" aria-label="${t('编辑跟进','Edit follow-up')} · ${esc(c.title)}">
        ${Hub.icon('file',15)} ${item?phases[item.status]:t('记笔记','Notes')}${due(item)?'<i></i>':''}
      </button></div>`;
  };
  function editor(page,c,plan,save){
    const item=plan.notes[c.id];
    const dialog=document.createElement('dialog');
    dialog.className='cl-editor';
    dialog.setAttribute('aria-labelledby','cl-editor-title');
    const draft=t('你好，我对'+c.title+'很感兴趣。请问目前如何加入？','Hello! I’m interested in '+c.title+'. How can I join? ')+questions[c.theme];
    dialog.innerHTML=`<form>
      <div class="cl-bar"><h2 id="cl-editor-title">${esc(c.title)}</h2><button type="button" data-close aria-label="${t('关闭','Close')}">${Hub.icon('x')}</button></div>
      <p class="cl-scope">${plan.limited?unavailable:personal}</p>
      <div class="cl-fields">
        <label>${t('联系进展','Contact status')}<select name="status">${Object.entries(phases).map(([value,text])=>
          `<option value="${value}" ${item?.status===value?'selected':''}>${text}</option>`).join('')}</select></label>
        <label>${t('下次跟进（可选）','Follow-up (optional)')}<input type="date" name="date" value="${item?.date||''}"></label>
      </div>
      <label>${t('个人笔记','Personal notes')}<textarea name="note" rows="4" maxlength="600" placeholder="${t('想尝试的活动、对方的回复、下一步…','What to try, what you heard back, your next step…')}">${esc(item?.text||'')}</textarea></label>
      <details><summary>${t('联系社团时可以这样问','A message you can use')}</summary>
        <p class="cl-draft">${esc(draft)}</p>
        <div class="cl-bar"><button type="button" data-copy>${t('复制这段话','Copy message')}</button>
        <a href="${directory}" target="_blank" rel="noopener noreferrer">${t('核对社团原表','Check directory')} ${icon('exit',14)}</a></div>
      </details>
      <div class="cl-submit">${item?`<button type="button" data-delete>${t('删除记录','Delete entry')}</button>`:''}
        <button class="cl-action" type="submit">${t('保存跟进','Save follow-up')}</button></div>
    </form>`;
    page.append(dialog);
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.querySelector('[data-copy]').onclick=async e=>{
      try{await navigator.clipboard.writeText(draft);e.target.textContent=t('已复制','Copied');}
      catch{
        const range=document.createRange();
        range.selectNodeContents(dialog.querySelector('.cl-draft'));
        const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
        e.target.textContent=t('请手动复制','Copy selected text');
      }
    };
    const form=dialog.querySelector('form');
    form.onsubmit=e=>{
      e.preventDefault();
      const record={status:form.elements.status.value,date:form.elements.date.value,text:form.elements.note.value.trim()};
      dialog.close();
      save(record);
    };
    if(item)dialog.querySelector('[data-delete]').onclick=()=>{
      if(!confirm(t('删除这个社团的笔记和进展？收藏将保留。','Delete this note and status? Your bookmark will stay.')))return;
      dialog.close();
      save(null);
    };
    dialog.showModal();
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
          <div class="cl-kicker">${isDetail ? icon(stamp(c)) : icon('sparkle', 17)}${isDetail ? esc(c.group) : t('社团特写','Club spotlight')}</div>
          <${titleTag}>${esc(c.title)}</${titleTag}>
          <span lang="en">${esc(c.name)}</span>
          ${isDetail ? '' : `<p>${esc(c.intro)}</p>`}
          ${action}
        </div>
      </div>`;
  }
  const saveButton = (c, saved, full = false) => `<button type="button" data-save="${esc(c.id)}"
    class="cl-save ${full ? 'cl-action' : ''}" aria-pressed="${saved.has(c.id)}" aria-label="${t('收藏','Save ')}${esc(c.title)}">
      ${icon('save')}${full ? (saved.has(c.id)?t('<span>已收藏</span>','<span>Saved</span>'):t('<span>收藏社团</span>','<span>Save club</span>')) : ''}
    </button>`;
  function card(c, saved, plan, matches = []) {
    return `<article class="cl-card cl-${esc(c.theme)}">
        <div class="cl-row">
          <span class="cl-emblem">${icon(stamp(c), 26)}</span>
          <h3><button type="button" data-club="${esc(c.id)}">${esc(c.title)}</button>
            <small lang="en">${esc(en ? c.name : c.label)}</small></h3>
          ${saveButton(c, saved)}
        </div>
        <p>${esc(c.intro)}</p>
        ${matches.length?'<div class="cl-reasons">'+matches.map(key=>'<span>'+facets[key][0]+'</span>').join('')+'</div>':''}
        <div class="cl-meta"><span>${esc(c.group)}</span>${icon('pin', 15)} ${esc(c.place)}
          <i>${icon('arrow', 17)}</i>
        </div>
        ${controls(c,plan)}
      </article>`;
  }

  Hub.savedClubs114=()=>{
    const list=savedClubs(Hub.data.clubDirectory);
    return Hub.data.clubDirectory.filter(c=>list.ids.has(c.id));
  };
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

    const plan=plans();
    const view=Object.hasOwn(titleFor,params.get('view'))?params.get('view'):'';
    const selected=new Set((params.get('interests')||'').split(',').filter(key=>Object.hasOwn(facets,key)));
    let logFilter=['due','saved',...Object.keys(phases)].includes(params.get('stage'))?params.get('stage'):'';
    const filters = () => ({
      ...(query ? {q: query} : {}), ...(theme ? {theme} : {}), ...(favorites ? {saved: '1'} : {}),
      ...(view ? {view} : {}), ...(view==='discover'&&selected.size?{interests:[...selected].join(',')}:{}),
      ...(view==='follow'&&logFilter?{stage:logFilter}:{})
    });

    const localScope=()=>plan.limited?unavailable:personal;
    const menu=()=>`<nav class="cl-menu" aria-label="${t('社团工具','Club tools')}">
      ${Object.keys(titleFor).map((key,i)=>`<button type="button" data-view="${key}" ${view===key&&!detail?'aria-current="page"':''}>
        ${Hub.icon(['star','grid','file'][i],17)} ${titleFor[key]}
        ${key==='discover'?'':`<small data-size="${key}"></small>`}</button>`).join('')}</nav>
        <p class="cl-warning" role="alert" hidden>${unavailable}</p>`;
    const back=()=>`<button type="button" class="cl-back" data-back>${icon('back',17)}
      ${detail&&view?titleFor[view]:t('返回社团广场','Back to clubs')}</button>`;
    const mapLink=c=>`<a href="${esc(Hub.link('game','club:'+c.id))}">${icon('pin',16)} ${esc(c.place)} ${icon('arrow',14)}</a>`;
    function sync(){
      const warning=find('.cl-warning');
      if(warning)warning.hidden=!plan.limited;
      const count=find('[data-size="compare"]');
      if(count)count.textContent=plan.compare.length+'/3';
      const tracked=find('[data-size="follow"]');
      if(tracked)tracked.textContent=Object.keys(plan.notes).length;
      const dock=find('.cl-tray');
      if(!dock)return;
      dock.hidden=!plan.compare.length;
      dock.innerHTML=plan.compare.length?`<div class="cl-selected">${plan.compare.map(id=>
        `<button type="button" data-drop="${id}" aria-label="${t('移除','Remove')} ${esc(byId.get(id).title)}"><span>${esc(byId.get(id).title)}</span> ${Hub.icon('x',14)}</button>`).join('')}</div>
        <button class="cl-open" type="button" data-view="compare">${t('查看对比','Compare')} · ${plan.compare.length}/3 ${icon('arrow',16)}</button>`:'';
    }
    function remember(){
      if(detail)return;
      const params=filters(),url=Object.keys(params).length?Hub.link('clubs',params):Hub.link('clubs');
      if(location.hash!==url){
        try{history.replaceState(history.state,'',url);}catch{/* Restricted local preview. */}
      }
    }
    const positions=()=>plan.compare.map(id=>byId.get(id));
    function comparison(){
      const picks=positions();
      const addable=clubs.filter(c=>!plan.compare.includes(c.id)).sort((a,b)=>a.title.localeCompare(b.title,en?'en':'zh-CN'));
      const pick=`<label class="cl-pick">${t('添加到对比','Add to comparison')}
        <select data-add ${picks.length>=3?'disabled':''}>
          <option value="">${picks.length>=3?t('已选满三个社团','Three clubs selected'):t('选择一个社团…','Choose a club…')}</option>
          ${addable.map(c=>`<option value="${c.id}">${saved.ids.has(c.id)?'★ ':''}${esc(c.title)}</option>`).join('')}
        </select></label>`;
      return `<div class="cl-options">${pick}
        <span>${t('★ 为已收藏社团。对比和笔记保存在本机。','★ marks saved clubs. Comparisons and notes stay on this device.')}</span>
        ${picks.length?`<button type="button" data-clear>${t('清空对比','Clear comparison')}</button>`:''}</div>
        ${!picks.length?`<div class="cl-empty">${t('选两个或三个社团，看看活动内容和虚拟展位有何不同。','Pick two or three clubs to compare their activities and virtual booths.')}
          <button type="button" data-view="discover">${titleFor.discover}</button></div>`:`
        <section class="cl-matrix cl-count-${picks.length}">
          ${picks.map(c=>`<article class="cl-col cl-${c.theme}" data-column="${c.id}">
            <div class="cl-cell-head"><span class="cl-emblem">${icon(stamp(c),25)}</span>
              <button type="button" data-drop="${c.id}" aria-label="${t('从对比移除','Remove from comparison')} ${esc(c.title)}">${Hub.icon('x',17)}</button>
              <h2><button type="button" data-club="${c.id}">${esc(c.title)} ${icon('arrow',16)}</button></h2>
              <p>${esc(c.name)}</p></div>
            <div><b>${esc(c.group)}</b><p>${esc(c.summary)}</p></div>
            <div><b>${t('虚拟展位','Virtual booth')}</b>${mapLink(c)}</div>
            <div><b>${t('可以先问','What to ask')}</b><p>${questions[c.theme]}</p></div>
            <div class="cl-memo">${noteLine(plan.notes[c.id])}
              <div class="cl-bar">${saveButton(c,saved.ids,true)}
              <button type="button" data-edit="${c.id}">${Hub.icon('file',15)} ${t('跟进','My notes')}</button></div>
            </div>
          </article>`).join('')}</section>`}
          <p class="cl-footnote">${t('展位仅供虚拟校园探索。活动地点、时间和入社条件请向社团确认。','Booths are virtual. Confirm meeting details and membership requirements with the club.')}
          <a href="${directory}" target="_blank" rel="noopener noreferrer">${t('查看资料原表','Original directory')} ${icon('exit',14)}</a></p>`;
    }
    function discoveries(){
      const results=clubs.map(c=>({c,match:tags.get(c.id).filter(k=>selected.has(k))}))
        .filter(row=>!selected.size||row.match.length)
        .sort((a,b)=>b.match.length-a.match.length);
      return `<div class="cl-choose">
        <p>${t('选一项或多项兴趣。根据社团原表整理的标签，匹配项多的排在前面。','Pick one or more interests. Clubs with more matching tags appear first. Tags are based on the directory.')}</p>
        <div class="cl-filters">${Object.entries(facets).map(([key,[label]])=>`<button data-facet="${key}" aria-pressed="${selected.has(key)}">${label}</button>`).join('')}</div>
        <div class="cl-bar"><h2 role="status">${results.length} ${t('个社团',results.length===1?'club':'clubs')}</h2>
        ${selected.size?`<button type="button" data-all>${t('清除兴趣筛选','Clear interests')}</button>`:''}</div></div>
        <div class="cl-tray" hidden></div>
        <div class="cl-grid">${results.map(({c,match})=>card(c,saved.ids,plan,match)).join('')}</div>`;
    }
    function journal(){
      const pool=clubs.filter(c=>plan.notes[c.id]||saved.ids.has(c.id));
      const rank=c=>{const n=plan.notes[c.id];return n?.date&&!['paused','joined'].includes(n.status)?n.date:'9999';};
      const results=pool.filter(c=>!logFilter||(logFilter==='due'?due(plan.notes[c.id]):
        logFilter==='saved'?saved.ids.has(c.id):plan.notes[c.id]?.status===logFilter)).sort((a,b)=>rank(a).localeCompare(rank(b)));
      const filters={'':t('全部','All'),due:t('到期','Due'),...phases,saved:t('收藏','Saved')};
      return `<p class="cl-scope">${localScope()} ${t('已收藏和有记录的社团都会列出，按下次跟进日期排序。','Saved clubs and clubs with notes appear here in follow-up date order.')}</p>
        <div class="cl-filters">${Object.entries(filters).map(([id,label])=>`<button data-phase="${id}" aria-pressed="${logFilter===id}">${label}${id==='due'?' · '+pool.filter(c=>due(plan.notes[c.id])).length:''}</button>`).join('')}</div>
        <div class="cl-tray" hidden></div>
        <div class="cl-log">${results.map(c=>`<article data-entry="${c.id}" class="cl-${c.theme}">
          <div class="cl-row"><span class="cl-emblem">${icon(stamp(c),23)}</span>
          <div><h2><button data-club="${c.id}">${esc(c.title)} ${icon('arrow',15)}</button></h2><small>${esc(c.group)}</small></div>
          ${saveButton(c,saved.ids)}</div>
          <div>${noteLine(plan.notes[c.id])||`<p class="cl-scope">${t('尚无跟进记录。','No follow-up recorded.')}</p>`}</div>
          ${controls(c,plan)}</article>`).join('')||
          `<div class="cl-empty">${pool.length?t('没有符合条件的记录。','No clubs match this filter.'):t('收藏社团或添加一条笔记，从这里继续。','Save a club or add notes to track your next steps here.')}
          ${pool.length?`<button data-phase="">${t('显示全部','Show all')}</button>`:`<button data-view="discover">${titleFor.discover}</button>`}</div>`}</div>`;
    }
    function paintExtras(focus){
      find('.cl-content').innerHTML=view==='compare'?comparison():view==='discover'?discoveries():journal();
      sync();
      if(focus)find(focus)?.focus({preventScroll:true});
    }
    function update(id,focus){
      if(view&&!detail&&view!=='discover'){paintExtras(focus);return;}
      const el=find('.cl-personal[data-for="'+id+'"]') || (!view&&!detail&&cards.get(id)?.querySelector('.cl-personal'));
      if(el)el.outerHTML=controls(byId.get(id),plan);
      if(detail?.id===id)find('.cl-profile-note').innerHTML=noteLine(plan.notes[id]);
      sync();
      if(focus)find(focus)?.focus({preventScroll:true});
    }
    function compare(id,focus){
      const pos=plan.compare.indexOf(id);
      if(pos<0&&plan.compare.length>=3){
        Hub.toast(t('最多对比三个社团，请先移除一个。','Remove a club before adding a fourth.'));
        return;
      }
      if(pos<0)plan.compare.push(id);else plan.compare.splice(pos,1);
      persist(plan);
      update(id,focus);
    }
    page.addEventListener('change',e=>{
      if(e.target.matches('[data-add]')&&byId.has(e.target.value)){
        if(profileKey()!==plan.key){Hub.go('clubs');return;}
        compare(e.target.value,'[data-add]:enabled, [data-clear]');
      }
    });
    page.addEventListener('click', event => {
      const button=event.target.closest('button');
      if(!button||button.closest('dialog'))return;
      if(profileKey()!==plan.key){Hub.go('clubs');return;}
      const data=button.dataset;
      if (data.view) {
        remember();
        Hub.go('clubs',{view:data.view});
      }
      if(data.club){
        remember();
        Hub.go('clubs',{...filters(),id:data.club});
      }
      if('back' in data)Hub.go('clubs',detail?filters():undefined);
      if(data.compare)compare(data.compare,'[data-compare="'+data.compare+'"]');
      if(data.drop)compare(data.drop,view==='compare'&&!detail?'[data-add]':null);
      if('clear' in data){
        plan.compare=[];persist(plan);paintExtras('[data-add]');
      }
      if(data.edit)editor(page,byId.get(data.edit),plan,value=>{
        if(profileKey()!==plan.key){Hub.go('clubs');return;}
        if(value)plan.notes[data.edit]=value;else delete plan.notes[data.edit];
        if(persist(plan))Hub.toast(value?t('已保存跟进','Follow-up saved'):t('已删除记录','Entry deleted'));
        update(data.edit,'[data-edit="'+data.edit+'"]');
      });
      if(data.facet||'all' in data){
        if(!data.facet)selected.clear();
        else if(selected.has(data.facet))selected.delete(data.facet);
        else selected.add(data.facet);
        remember();paintExtras(data.facet?'[data-facet="'+data.facet+'"]':'[data-facet]');
      }
      if('phase' in data){
        logFilter=data.phase;
        remember();paintExtras('[data-phase="'+data.phase+'"]');
      }
      if ('forum' in data) Hub.go('forums', {q: t('社团','Clubs')});
      if (data.save) {
        saved.toggle(data.save);
        const active = saved.ids.has(data.save);
        button.setAttribute('aria-pressed', String(active));
        if (button.querySelector('span')) button.querySelector('span').textContent = active ? t('已收藏','Saved') : t('收藏社团','Save club');
        if(!detail&&view==='follow'){paintExtras('[data-save="'+data.save+'"]');return;}
        if(!detail&&view==='compare'){paintExtras('[data-save="'+data.save+'"]');return;}
        if (!detail&&!view) {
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
        ${back()}
        ${cover(c, saveButton(c, saved.ids, true), true)}
        <section class="cl-profile-tools"><div>${controls(c,plan)}
          <button type="button" data-view="compare">${titleFor.compare} <small data-size="compare"></small> ${icon('arrow',15)}</button>
          <button type="button" data-view="follow">${titleFor.follow} ${icon('arrow',15)}</button></div>
          <div class="cl-profile-note">${noteLine(plan.notes[c.id])}</div>
          <p role="alert" class="cl-warning" hidden>${unavailable}</p></section>
        <div class="cl-detail">
          <article class="cl-info">
            <h2>${t('社团简介','About the club')}</h2>
            <p>${esc(c.summary)}</p>
            <div class="cl-topics">${c.keywords.split(' ').filter(Boolean).map(tag => `<span>${esc(tag)}</span>`).join('')}</div>
            <div class="cl-organization"></div>
            <div class="cl-links">
              <button type="button" data-forum>${t('社团交流 ','Club discussions ')}${icon('arrow', 16)}</button>
              <a href="${directory}" target="_blank" rel="noopener noreferrer">${t('社团资料原表 ','Original club directory ')}${icon('exit', 16)}</a>
            </div>
          </article>
          <aside class="cl-location">
            <img alt="" src="${esc(Hub.asset(photo))}">
            <div><span>${icon('pin', 16)}${t(' 虚拟校园',' Virtual campus')}</span>
              <h2>${esc(c.place)}</h2>
              ${en ? '' : '<p>' + esc(c.location) + '</p>'}
              <a class="cl-action" href="${esc(Hub.link('game', 'club:' + c.id))}">${Hub.light114?t('在地图上查看 ','View on map '):t('前往社团展位 ','Visit the club booth ')}${icon('arrow', 17)}</a>
            </div>
          </aside>
        </div>
        ${related.length ? `<h2 class="cl-related">${en ? 'More in '+esc(c.group) : '更多'+esc(c.group)+'社团'}</h2><div class="cl-grid">${related.map(item => card(item, saved.ids,plan)).join('')}</div>` : ''}`;
      sync();
      if (Hub.me) showOrganization(c.id, find('.cl-organization'));
      return;
    }

    if(view){
      page.innerHTML=`${back()}<header class="cl-header"><h1>${titleFor[view]}</h1></header>${menu()}<section class="cl-content"></section>`;
      paintExtras();
      return;
    }
    const picks = Object.keys(covers).map(id => byId.get(id)).filter(Boolean);
    let current = 0;
    page.innerHTML = `
      <header class="cl-header">
        <div><h1>${t('社团广场','Clubs')}</h1><p>${t('探索 ','Explore ')}${clubs.length}${t(' 个学生社团，找到兴趣相投的伙伴。',' student clubs and meet people who share your interests.')}</p></div>
        <button type="button" class="cl-saved" data-saved>${icon('save', 17)}${t(' 我的收藏 ',' Saved clubs ')}<span>${saved.ids.size}</span></button>
      </header>
      ${menu()}
      <section class="cl-feature" aria-label="${t('社团特写','Club spotlight')}">
        <div class="cl-slide" aria-live="polite"></div>
        <div class="cl-controls">
          <span></span>
          <button type="button" data-step="-1" aria-label="${t('上一个社团特写','Previous spotlight')}">${icon('previous', 16)}</button>
          <button type="button" data-step="1" aria-label="${t('下一个社团特写','Next spotlight')}">${icon('next', 16)}</button>
        </div>
      </section>
      <section class="cl-directory" aria-label="${t('社团目录','Club directory')}">
        <div class="cl-tools">
          <h2>${t('社团目录 ','Club directory ')}<span role="status"></span></h2>
          <label class="cl-search">${icon('search', 18)}
            <input type="search" maxlength="100" placeholder="${t('搜索社团、兴趣或地点','Find a club, interest or place')}" aria-label="${t('搜索社团、兴趣或地点','Find a club, interest or place')}">
          </label>
        </div>
        <div class="cl-filters" aria-label="${t('社团分类','Club categories')}">
          ${Object.entries({'': t('全部','All'), ...themes}).map(([key, label]) => `<button type="button" data-theme="${key}">${label}</button>`).join('')}
        </div>
        <div class="cl-tray" hidden></div>
        <div class="cl-grid"></div>
      </section>`;
    sync();
    function showPick(step) {
      current = (current + step + picks.length) % picks.length;
      const c = picks[current];
      find('.cl-slide').innerHTML = cover(c, `<button type="button" data-club="${esc(c.id)}" class="cl-action">${t('查看社团 ','View club ')}${icon('arrow', 17)}</button>`);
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
    function applySearch() {
      if(query===input.value)return;
      query=input.value;
      refresh();
    }
    input.addEventListener('input', e=>{if(!e.isComposing)applySearch();});
    input.addEventListener('compositionend', applySearch);
    // Keep each card's SVG and controls for the lifetime of this directory.
    // The grid contains only current hits and a filtered entry builds only those cards.
    const cards=new Map(),grid=find('.cl-grid');
    let previous;
    function showMatches(results) {
      if(previous?.length===results.length&&results.every((c,i)=>previous[i]===c))return;
      const fragment=document.createDocumentFragment();
      for(const c of results){
        if(!cards.has(c.id)){
          const template=document.createElement('template');
          template.innerHTML=card(c,saved.ids,plan);
          cards.set(c.id,template.content.firstElementChild);
        }
        fragment.append(cards.get(c.id));
      }
      grid.replaceChildren(fragment);
      previous=results;
    }
    function refresh() {
      const terms = query.trim().split(/\s+/).map(normalize);
      const results = clubs.filter(c => (!theme || c.theme === theme) && (!favorites || saved.ids.has(c.id)) &&
        terms.every(term => c.search.includes(term)));
      find('.cl-feature').hidden = !picks.length || favorites || !!query.trim() || !!theme;
      find('.cl-saved').setAttribute('aria-pressed', String(favorites));
      page.querySelectorAll('[data-theme]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.theme === theme)));
      find('[role="status"]').textContent = results.length + t(' 个社团',results.length===1?' club':' clubs');
      if(results.length){showMatches(results);return;}
      previous=null;
      grid.innerHTML = `<div class="cl-empty">${favorites && !saved.ids.size ? t('还没有收藏的社团，点击社团卡片上的书签即可收藏。','No saved clubs yet. Use the bookmark on a club card to save it.') : t('没有匹配的社团，试试其他关键词或分类。','No matching clubs. Try another keyword or category.')}
          <button type="button" data-reset>${t('查看全部社团','Show all clubs')}</button></div>`;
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
        container.textContent = t('社团线上服务已关闭','Online club services are closed.');
        return;
      }
      const about = en ? org.about_en || org.about_zh : org.about_zh || org.about_en;
      if (about) container.innerHTML = `<h3>${t('社团近况','Club updates')}</h3><p>${esc(about)}</p>`;
      if (/^[1-9]\d*$/.test(org.channel_id)) {
        container.insertAdjacentHTML('beforeend', `<a href="/#channel/${org.channel_id}">${t('进入社团频道 ','Open club channel ')}${icon('arrow', 16)}</a>`);
      }
    } catch {
      // Retain the offline profile if the optional server is unreachable.
    }
  }
};
