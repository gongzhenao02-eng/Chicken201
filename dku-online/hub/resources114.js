// Offline directory. Hub.data.resources supplies destinations, contacts, source
// dates, aliases and original Chinese descriptions. This compact text projection
// matches shared/language/targets.json and is checked by resources114.cjs.
// No network request is made to build this directory.
window.Hub.initialize.resources114 = () => {
  'use strict';
  const H=window.Hub;
  const {en,t,link,icon,esc}=H;
  const words={
    'dkuhub':["DKUHub · 选课与学籍", "DKUHub", "Open DKUHub for course registration and your academic record. Sign in on the university site."],
    'canvas':["Canvas · 课程与作业", "Canvas", "Open your course sites, assignments and course announcements in Canvas."],
    'calendar':["学年校历", "Academic Calendar", "Check the dates for terms, breaks and academic deadlines."],
    'registrar':["学籍与申请表格", "Registrar", "Find registration information, forms and academic records services."],
    'advising':["学业咨询", "Academic Advising", "Find academic advising support and prepare questions for your adviser."],
    'tutoring':["ARC · 同伴辅导与学习支持", "ARC peer tutoring", "Find peer tutoring and academic support through ARC."],
    'wls-writing':["WLS · 写作辅导", "WLS writing support", "Find WLS writing support and appointment information."],
    'wls-language':["WLS · 语言与交流支持", "WLS language support", "Find WLS support for language practice and communication."],
    'library':["图书与电子资源", "Library", "Search the library catalogue, databases and electronic collections."],
    'study-spaces':["自习空间", "Library Study Spaces", "Compare quiet reading areas and group study rooms."],
    'game-studio':["游戏与交互创作", "Game Studio", "Explore game design and interactive media at the Game Studio."],
    'innovation-hub':["创客与原型制作", "Innovation Hub", "Explore making, prototyping and available equipment at the Innovation Hub."],
    'it-help':["技术支持", "IT Service Desk", "Contact the IT Service Desk for help with accounts, devices or campus systems."],
    'it-start':["IT · 新生设置指南", "IT setup for new students", "Use the new student guide to set up your university technology."],
    'eprint':["ePrint · 校园打印", "ePrint", "Open the campus printing guide for setup and print services."],
    'mercury':["Mercury · 住宿申请与管理", "Mercury", "Open Mercury for housing applications and residence management."],
    'housing-help':["宿舍设施与报修", "Housing", "Find housing support for residence facilities and maintenance requests."],
    'campus-card':["DKUID · 校园卡遗失与补办", "Lost or replacement DKUID", "Find instructions for reporting a lost campus card and requesting a replacement."],
    'career':["生涯与实习", "Career Services", "Explore career advising, internships and career development resources."],
    'study-away':["交流与 Study Away", "Global Education", "Read about global education and study away opportunities."],
    'clubs':["学生社团与组织", "Clubs", "Explore student organizations and their areas of interest."],
    'engagement':["校园参与", "Campus Engagement", "Explore ways to get involved in campus life."],
    'clinic':["校园健康服务", "Campus Clinic", "Check the campus clinic page for service and contact information."],
    'caws':["CAWS · 心理与身心支持", "CAWS", "Find counseling and wellness services and ways to contact the team."],
    'saso':["SASO · 无障碍与学习支持", "SASO", "Find accessibility services and academic accommodations support."],
    'sports':["体育设施与运动", "Athletics", "Find athletics facilities, programs and recreation information."],
    'sports-hours':["场馆开放安排", "Sports Hours", "Check current venue hours and availability."],
    'transport':["到校交通", "Maps & Directions", "Plan your route to campus with the university directions guide."],
    'directory':["学生服务导航", "Campus Directory", "Find the office or student service that handles your question."],
    'bulletin':["本科手册", "Undergraduate Bulletin", "Consult the undergraduate bulletin for degree requirements, courses and program rules."],
    'majors':["本科专业与方向", "Majors", "Compare undergraduate majors and academic pathways."],
    'academic-policies':["学业政策", "Academic Policies", "Look up current academic requirements and policies in the university guide."],
    'first-year':["新生学业指南", "First-year Students", "Find the academic guide for incoming first-year students."],
    'signature-work':["标志性成果项目", "Signature Work", "Read the Signature Work guide for project planning and requirements."],
    'student-research':["本科生研究", "Undergraduate Research", "Explore opportunities to take part in undergraduate research."],
    'floor-plan':["图书馆楼层图", "Library Floor Plan", "Check floors, room locations and services on the library floor plan."],
    'library-hours':["图书馆开放时间", "Library Hours", "Check current opening hours before going to the library."],
    'library-borrow':["借阅规则", "Borrowing", "Check borrowing, renewal and return information."],
    'library-equipment':["设备借用", "Equipment Lending", "Check the library equipment lending service for availability and instructions."],
    'library-request':["文献传递", "Document Delivery", "Find out how to request materials through document delivery."],
    'library-study':["学习空间与预约", "Library Spaces", "Compare library study spaces and check booking options."],
    'network-vpn':["校园网络远程连接", "DKU VPN", "Check university instructions for remote access to campus network resources."],
    'room-booking':["校园空间预约", "Campus Room Booking", "Check room availability and booking instructions on the official site."],
    'career-coaching':["一对一生涯服务", "Career Coaching", "Find individual career coaching and appointment information."],
    'international-help':["国际学生支持", "International Student Services", "Find support and contact information for international students."],
    'dining':["校园餐饮", "Campus Dining", "Check the dining service page for venues, menus and service updates."],
    'mail-center':["邮件与包裹", "Campus Mail Center", "Find instructions for receiving mail and collecting packages."],
    'visit-campus':["参观预约", "Campus Visits", "Check visit options and booking information."],
    'visitor-access':["访客入校指引", "Visitor Access", "Read the campus visitor access guide before your visit."],
    'official-campus-map':["校园地图与公交", "Campus Map", "Use the official map for campus locations and transport connections."],
    'photo-gallery':["学校实景图库", "Photo Gallery", "Browse photographs of university buildings and outdoor spaces."],
    'observatory':["昆杜天文台", "Observatory", "Explore the observatory and check its program information."],
    'sport-clubs':["体育社团", "Sport Clubs", "Explore student sport clubs and ways to participate."],
    'support-contacts':["校园安全与求助", "Campus Support", "Find university support contacts and campus assistance resources."],
    'residence-guide':["住区服务", "Residence Life", "Find residence life resources and housing contacts."],
    'conference-center':["会议与住宿", "Conference Center", "Find conference facilities, accommodation and reception information."],
    'dku-terms':["DKU 术语与缩写", "DKU glossary", "Look up unfamiliar abbreviations and academic terms in the campus glossary."],
    'advising-faq':["导师面谈准备", "Advising FAQ", "Prepare a shortlist of majors and courses with the advising team's FAQ."],
    'arc-coaching':["ARC 一对一学习规划", "ARC academic coaching", "Review the individual coaching process for study habits and time management."],
    'arc-workshops':["ARC 学习工作坊", "ARC workshops", "Browse learning workshops by skill and check which sessions are offered this term."],
    'peer-tutor-role':["申请担任同伴导师", "Become a peer tutor", "Check the peer tutor role description and where ARC announces recruitment sessions."],
    'academic-access':["无障碍学习支持", "Academic accommodations", "Review academic accommodations and find the Student Accommodation Services Office."],
    'integrity-guide':["学术诚信指引", "Academic integrity", "Check undergraduate integrity expectations when preparing group work or writing assignments."],
    'faculty-directory':["查找教师与导师", "Faculty directory", "Search by name or academic title and browse potential mentors' profiles."],
    'faculty-lunch':["FLUNCH 师生午餐", "FLUNCH with a professor", "Agree on a lunch time and place with your professor, then check the campus coupon process."],
    'summer-research':["SRS 暑期科研", "Summer Research Scholars", "Check eligibility, materials and the current cycle for faculty-supervised summer projects."],
    'independent-study':["独立学习与独立研究", "Independent study", "Compare the two independent study options and discuss a topic and application with a faculty supervisor."],
    'sw-grant':["SWRG 毕业研究经费", "Signature Work research grants", "Review eligible expenses and application materials for approved Signature Work projects."],
    'sw-milestones':["SW 任务时间线", "Signature Work milestones", "Check when the proposal, portfolio and final product are due by year of study."],
    'sw-calendar':["SW 分届日历", "Signature Work calendar", "Select the relevant graduating class for dated project and presentation milestones."],
    'sw-thematic':["SW 主题课程", "SW thematic courses", "Check how thematic courses should relate to your project before confirming choices with your mentor."],
    'sw-rcr':["RCR 科研规范培训", "Research conduct training", "Review responsible conduct of research training and the requirements for your project."],
    'sw-archive':["SW 历届项目档案", "Signature Work archive", "Explore past projects through the university archive for topic and presentation ideas."],
    'sw-ai-policy':["SW 生成式 AI 使用规范", "SW generative AI policy", "Check permitted uses and disclosure requirements before using generative tools in Signature Work."],
    'sw-templates':["SW 论文与作品模板", "Signature Work templates", "Choose a template by discipline and retain the required introductory page."],
    'duke-study-away':["Duke 访学项目", "Study away at Duke", "Compare the Durham and Marine Lab options when planning a Duke semester."],
    'duke-credit':["Duke 课程转学分", "Duke credit transfer", "Review how Duke and Marine Lab courses transfer back to DKU."],
    'host-credit':["其他院校转学分", "Host credit transfer", "Check course approval and transfer steps for approved programs outside Duke."],
    'go-programs':["GO 全球访学项目", "Global Opportunities", "Browse approved Global Opportunities programs by destination and academic fit."],
    'whu-exchange':["武汉大学交换项目", "Wuhan University exchange", "Check the Wuhan University exchange program details and application overview."],
    'career-library':["简历与求职信工具箱", "Résumé and cover letter resources", "Follow the Career Services link to Canvas for résumé templates, cover letter guides and recordings."],
    'career-workshops':["求职与面试工作坊", "Career workshops", "Explore workshops on bilingual résumés, mock interviews and career exploration."],
    'alumni-network':["校友与职业交流", "Alumni networking", "Learn how to connect with DKU and Duke alumni to explore career paths."],
    'grad-application':["研究生申请与宣讲", "Graduate applications", "Find graduate program information sessions and prepare questions for admissions teams."],
    'internship-jobs':["实习与全职岗位", "Internships and jobs", "Find where Career Services shares internship opportunities, jobs and employer events."],
    'student-worker':["校内学生岗位", "Student Worker Program", "Explore campus administration and research support roles through the Student Worker Program."],
    'book-renew':["图书预约与续借", "Hold, recall and renew", "Check how to renew a loan, place a hold or recall a checked-out item."],
    'book-locator':["馆藏与书架位置", "Find a book on the shelf", "Match a catalog location code to the right floor or room before heading to the shelves."],
    'poster-print':["学术海报打印", "Poster printing", "Check file requirements, sizes, prices and printing days before submitting a poster request."],
    'library-devices':["馆内电脑与显示器", "Library workstations", "Find a public computer, monitor or printer and check the software and sign-in requirements."],
    'library-suggest':["馆藏荐购", "Suggest a purchase", "Check the request criteria and suggest a book or film for the library to purchase."],
    'ask-librarian':["咨询图书馆员", "Ask a librarian", "Find the right contact for textbooks, purchases or general questions and check chat availability."],
    'course-reserves':["课程教材短借", "Course reserves", "Check where to find printed course reserves and when a short-term loan must be returned."],
    'textbook-forms':["教材政策与表单", "Textbooks and forms", "Look up electronic textbook access, fee policies and request forms."],
    'reading-list':["Canvas 课程阅读清单", "Leganto reading lists", "Find required and recommended readings in a Canvas course that uses Leganto."],
    'course-guides':["分课程文献指南", "Course research guides", "Browse sample guides for EAP101, public policy and other courses to start a literature search."],
    'dku-databases':["校订数据库与电子期刊", "DKU research databases", "Check access terms for ScienceDirect, Wind, CnOpenData and language corpora available through DKU."],
    'citation-tools':["Zotero 与 EndNote 引文管理", "Zotero and EndNote", "Compare the tools and follow setup guidance to organize papers, PDFs and bibliographies."],
    'data-consult':["数据分析与可视化咨询", "Data and visualization help", "Check how librarians can help you find data, choose analysis tools or build a visualization."],
    'dataset-search':["数据集检索工具", "Dataset finder", "Use the library dashboard to narrow your search for datasets and microdata."],
    'library-workshops':["检索与数据工作坊回放", "Library workshop archive", "Browse past sessions on databases, citations and visualization and check for available recordings."],
    'wls-materials':["WLS 写作与语言讲义", "WLS writing handouts", "Find handouts on lab reports, Word formatting and application essays. The full collection requires sign-in."],
    'netid-setup':["NetID 初次激活", "Activate a NetID", "Review the checklist and follow the university activation guide after receiving your NetID email."],
    'duo-mfa':["Duo 与多因素验证", "Duo and MFA", "Review the supported verification methods and find setup instructions for your device."],
    'student-email':["学生邮箱设置", "Student email setup", "Look up your university email address format and learn how to access Microsoft 365 mail on your devices."],
    'campus-wifi':["校园无线网络", "Campus Wi-Fi", "Choose the guide for DKU, guest Wi-Fi or eduroam based on which network you need."],
    'student-software':["学校授权软件", "Licensed software", "Check license eligibility and university download instructions for software such as MATLAB."],
    'zoom-setup':["Zoom 课程与会议", "Zoom setup", "Find setup steps for online classes or learn how to switch an existing Zoom account to Duke."],
    'room-eligibility':["教室与研讨室预约权限", "Room booking eligibility", "Look up a room by building and number to check student eligibility and the correct reservation method."],
    'it-status':["系统故障与维护公告", "IT service status", "Check the IT page for incidents, scheduled maintenance and service notification subscriptions."],
    'inhub-tools':["创客设备目录", "Innovation Hub equipment", "Filter makerspace equipment by keyword, category or access level before planning a project."],
    'inhub-booking':["创客预约与 3D 打印", "Maker bookings and 3D printing", "Choose on-site equipment, checkout or workspace booking, or start a 3D printing request."],
    'dii-incubator':["Dii 创业孵化", "Dii student incubator", "Explore the incubator and its support for student teams developing ideas into projects."],
    'co-innovate':["校企与社区合作项目", "Co-Innovate projects", "Explore interdisciplinary projects built around challenges from companies and community partners."],
    'media-catalog':["媒体艺术器材目录", "Media arts gear catalog", "Search for cameras, lights and tracking gear by type or model and check training requirements."],
    'media-loans':["摄影器材借用流程", "Media equipment checkout", "Follow the checkout chart for your major and prior borrowing history to review approval and pickup steps."],
    'digital-kunshan':["昆山数字人文项目案例", "Kunshan digital humanities", "Read a past exhibition report in Chinese to see how DKU students documented Kunshan through photography and digital work."],
    'residence-halls':["宿舍楼与公共空间", "Residence halls", "Compare rooms, study areas, shared kitchens and lounges across residence halls."],
    'room-assignment':["选房与宿舍分配", "Room assignments", "Check how to submit housing preferences in Mercury and how rooms are assigned."],
    'living-communities':["主题住宿社区", "Living Learning Communities", "Explore themed residential communities and see what participation involves."],
    'residence-roles':["宿舍助理岗位", "Residence Life roles", "Compare resident assistant, learning community and office roles."],
    'sports-loans':["借球拍和自行车", "Sports gear and bikes", "Find the equipment list, front desk return rules and bicycle reservation instructions."],
    'athletics-calendar':["体育活动日历", "Athletics calendar", "Switch between month, week and day views to check event times and venues."],
    'fitness-programs':["团课、游泳与攀岩", "Classes, swimming and climbing", "Explore group fitness, spinning, swimming lessons and climbing wall programs."],
    'athletics-rules':["体育馆使用规则", "Sports Complex rules", "Check facility rules and equipment return requirements before visiting."],
    'sports-entry':["体育馆入场资格", "Sports Complex membership", "Check membership categories and entry conditions for the Sports Complex."],
    'pe-courses':["体育选课与体测", "Physical education", "Look up PE course codes, credits and fitness assessment information."],
    'dku-moves':["DKU Moves 运动挑战", "DKU Moves", "Explore how DKU Moves and Trailblazer team challenges work."],
    'sports-work':["体育馆学生岗位", "Athletics student jobs", "Compare campus sports jobs in facility services, event operations and media."],
    'engagement-jobs':["学生活动助理岗位", "Campus Engagement jobs", "Find assistant roles in programming, club support and first-year activities."],
    'first-year-life':["新生课外体验", "First-Year Experience", "Discover first-year programs for meeting peers and finding campus support."],
    'campus-traditions':["校园节日与传统", "Campus traditions", "Discover campus traditions such as the Mid-Autumn Festival celebration."],
    'campus-board':["校园活动委员会", "Campus Activities Board", "Meet the student team behind campus-wide programs and learn what CAB does."],
    'campus-arts':["艺术节与文化活动", "Arts and culture", "Explore the Arts and Music Festival, exhibitions and workshops."],
    'volunteer-service':["志愿服务与支教", "Volunteer programs", "Explore teaching and community projects organized by the DKU Volunteer Association."],
    'social-practice':["社会实践与校外考察", "Social practice", "Browse social practice projects and examples of off-campus field trips."],
    'saso-process':["无障碍支持办理流程", "Accessibility application steps", "Review SASO application steps, documentation and follow-up procedures."],
    'saso-request':["无障碍支持申请入口", "Request accommodations", "Review the requirements and open the accommodation request form from SASO."],
    'saso-tools':["无障碍文档转换与手册", "Accessible documents", "Find the accessible document converter and student accessibility handbook."],
    'arrival-month':["国际生到校首月", "First month at DKU", "Find official guidance on arrival, check-in, orientation and academic planning."],
    'culture-expo':["世界文化博览会", "World Culture Expo", "Explore Global Culture Month and World Culture Expo through International Student Services."],
    'dku-web-index':["学校网站 A–Z 索引", "DKU web index", "Browse academic divisions, offices, research centers and campus systems by initial."],
    'dku-contacts':["校方总机与部门邮箱", "University contacts", "Find the main phone number, mailing address and program office emails."],
    'kunshan-transit':["昆山周边与出行", "Getting around Kunshan", "Review connections to Kunshan South Railway Station, Shanghai and Suzhou."],
    'gsi-campus':["暑校餐饮与到校路线", "Summer campus guide", "Find the CCTW cafeteria, housing information and airport routes in the summer program guide."],
    'events-calendar':["精选活动日历", "Featured events", "Filter the university’s featured events by date, audience, location or keyword."],
    'campus-news':["昆杜新闻", "DKU News", "Read campus updates, student stories and research news."],
    'css-office':["中国学生服务", "Chinese Student Services", "Explore the office’s services and contact options."],
    'case-management':["学生个案支持", "Case management", "Find out how to contact the office and request support."],
    'global-health':["全球健康研究中心", "Global Health Research Center", "Explore research areas, projects and teams."],
    'environment-center':["环境研究中心", "Environmental Research Center", "Explore research in environmental policy and interdisciplinary collaboration."],
    'dirc':["数字创新研究中心", "Digital Innovation Research Center", "Explore digital research teams, projects and events."],
    'humanities-center':["人文研究中心", "Humanities Research Center", "Explore humanities projects, reading groups and events."],
    'cscc':["当代中国研究中心", "Center for the Study of Contemporary China", "Browse research projects, scholars and events on contemporary China."],
    'zuchongzhi':["祖冲之数学与计算科学中心", "Zu Chongzhi Center", "Explore mathematics and computational sciences research and seminars."],
    'whu-duke':["武大杜克研究院", "WHU-Duke Research Institute", "Learn about the joint institute and its research areas."],
    'advisor-dropin':["学业咨询开放时段", "Advising drop-in hours", "Check when drop-in advising is available and how to join."],
  };
  const places={
    'academic-building':["学术楼", "Academic Building"],
    'administration-building':["行政楼", "Administration Building"],
    'community-center-e':["社区中心东楼", "Community Center East"],
    'community-center-w':["社区中心西楼", "Community Center West"],
    'conference-center':["会议中心", "Conference Center"],
    'duke-kunshan-observatory':["昆山杜克天文台", "Duke Kunshan Observatory"],
    'duke-kunshan-square':["昆杜广场", "Duke Kunshan Square"],
    'employee-center-courtyard':["员工中心庭院", "Employee Center Courtyard"],
    'faculty-residence-quad':["教师公寓", "Faculty Residence Quad"],
    'food-pickup-locker':["外卖取餐柜", "Food Pickup Locker"],
    'graduate-student-center':["研究生中心", "Graduate Student Center"],
    'innovation-building':["创新楼", "Innovation Building"],
    'library':["图书馆", "Library"],
    'north-gate':["北门", "North Gate"],
    'outdoor-basketball-court':["室外篮球场", "Outdoor Basketball Court"],
    'residence-hall':["学生公寓", "Residence Hall"],
    'service-building':["服务楼", "Service Building"],
    'soccer-field':["足球场", "Soccer Field"],
    'south-gate':["南门", "South Gate"],
    'sports-complex':["综合体育馆", "Sports Complex"],
    'tennis-courts':["网球场", "Tennis Courts"],
    'undergraduate-student-residence-courtyard':["本科生宿舍", "Undergraduate Student Residence Courtyard"],
    'visitor-center':["访客中心", "Visitor Center"],
    'water-pavilion':["湖心亭", "Water Pavilion"],
    'west-gate':["西门", "West Gate"],
    'whu-duke-research-institute':["武大–杜克研究院", "WHU-DUKE Research Institute"],
  };

  const categories=[
    ['academic','学习与教务','Academics','school'],
    ['library','图书馆与创作','Library & making','book'],
    ['systems','IT与校园系统','IT & accounts','cube'],
    ['housing','住宿与生活','Housing','grid'],
    ['career','生涯与活动','Careers & activities','calendar'],
    ['sports','健康与运动','Wellness & sports','users'],
    ['travel','出行与访客','Travel & visitors','map-pin'],
    ['campus','餐饮与校园服务','Dining & services','clock'],
    ['research','科研与项目','Research','file'],
    ['support','学生支持','Student support','chat']
  ].map(([id,zh,english,glyph])=>({id,title:t(zh,english),zh,english,glyph}));
  // Student-authored suggestions, not university procedures. Checklists store
  // stable resource IDs only, never academic records or input from school sites.
  const guide=(id,zh,english,steps)=>({id,title:t(zh,english),keywords:zh+' '+english,
    steps:steps.map(([ref,cn,us])=>({ref,prompt:t(cn,us),keywords:cn+' '+us}))});
  const guides=[
    guide('enroll','准备下学期选课','Plan course registration',[
      ['calendar','在校历上标出选课、增退课和开学日期。','Mark registration, add/drop and term dates on your calendar.'],
      ['bulletin','选择自己入学年份对应的手册，核对课程描述和先修要求。','Use the bulletin for your entering class to check course descriptions and prerequisites.'],
      ['majors','把备选课对照专业要求，列出还缺的课程。','Compare your shortlist with major requirements and identify gaps.'],
      ['advising-faq','列出两套备选课表，把时间冲突和学分问题带去咨询。','Prepare two possible schedules. Ask an advisor about conflicts or credits.'],
      ['dkuhub','登录 DKUHub，核对最终课表和每门课的注册状态。','Sign in to DKUHub and check each course’s registration status.']
    ]),
    guide('arrival','第一次到校','Arrive on campus',[
      ['arrival-month','核对报到安排和第一个月的待办事项。','Check arrival instructions and first-month tasks.'],
      ['official-campus-map','在校方地图上找到计划进入的校门和集合点。','Locate your entrance and meeting point on the university map.'],
      ['room-assignment','查看住宿分配和偏好设置的说明。','Check the room assignment process and housing preferences.'],
      ['dining','查找第一餐的去处和支付方式。','Find a place for your first meal and review payment options.'],
      ['first-year-life','挑一项想参加的新生项目，核对最新安排。','Pick a first-year activity and confirm its current schedule.']
    ]),
    guide('connect','配置校园账号与设备','Set up campus IT',[
      ['it-start','打开新生指南，确认手头设备需要完成哪些设置。','Use the new student guide to identify setup tasks for your devices.'],
      ['netid-setup','按学校的激活通知和指南完成 NetID 设置。','Follow the university’s activation notice and NetID guide.'],
      ['duo-mfa','核对学校提供的验证方式和设备要求。','Review the university’s verification options and device requirements.'],
      ['student-email','在校方页面查看邮箱设置，确认能正常收发邮件。','Review the email setup guide and check that you can send and receive mail.'],
      ['campus-wifi','根据使用场景核对网络连接说明。','Find the campus Wi-Fi instructions for your situation.']
    ]),
    guide('research','把问题变成研究项目','Start a research project',[
      ['student-research','对比学校支持的项目，记录下一轮申请信息。','Compare student research opportunities and note the next application cycle.'],
      ['faculty-directory','查找研究主题相关的教师，准备一个具体问题。','Identify faculty working on your topic and prepare a specific question.'],
      ['dataset-search','搜集一个候选数据集，核对授权和变量说明。','Identify a possible dataset and review its license and variables.'],
      ['data-consult','整理找数据和分析时遇到的难点，查看咨询渠道。','List your data questions and look up consultation options.'],
      ['citation-tools','选择引用工具，试着保存并导出第一条文献。','Choose a citation manager and try exporting your first reference.']
    ]),
    guide('writing','完成一篇课程论文','Write a course paper',[
      ['integrity-guide','先读课程和学校的引用与合作要求。','Review course and university expectations for citation and collaboration.'],
      ['course-guides','从课程指南选出合适的检索词和资料库。','Use a course guide to choose keywords and databases.'],
      ['dku-databases','保存相关文献，并记下它和论点的关系。','Save relevant sources and note how each relates to your claim.'],
      ['wls-writing','挑一个希望读者反馈的问题，查看写作辅导入口。','Pick one question for a reader and check writing support options.'],
      ['canvas','在 Canvas 复核要求、截止时间和提交状态。','Confirm instructions, deadline and submission status in Canvas.']
    ]),
    guide('internship','准备第一份实习申请','Apply for an internship',[
      ['internship-jobs','找一个感兴趣的岗位，标出材料清单和截止时间。','Choose a role and note its deadline and application materials.'],
      ['career-library','查找简历模板，写出一个项目中自己的具体贡献。','Find a résumé template and describe your contribution to one project.'],
      ['career-workshops','查看简历修改或模拟面试的近期场次。','Look for résumé workshops or mock interviews.'],
      ['career-coaching','带着岗位说明和简历初稿查看咨询预约选项。','Prepare the job posting and résumé draft before checking coaching appointments.']
    ]),
    guide('room','安排一次小组自习','Organize a study group',[
      ['library-hours','先核对当天开馆安排，留意假期调整。','Check library hours and holiday changes for your date.'],
      ['study-spaces','按人数和讨论需求比较合适的空间。','Compare spaces for your group size and discussion needs.'],
      ['room-eligibility','按房间号查可用对象和办理渠道。','Look up the room number to verify who may request it.'],
      ['room-booking','按校方指引发出申请，等确认后再通知组员。','Follow the booking instructions and wait for confirmation before inviting the group.']
    ]),
    guide('signature','规划 Signature Work','Plan Signature Work',[
      ['sw-archive','挑两个往届项目，比较选题范围和最终形式。','Compare the scope and format of two past projects.'],
      ['sw-milestones','核对本年级对应的阶段成果。','Identify the deliverables for your year.'],
      ['sw-calendar','把适用于自己届别的日期记入计划。','Record the dates for your graduating class.'],
      ['sw-ai-policy','在使用生成式工具之前核对允许范围和披露要求。','Check permitted uses and disclosure requirements for generative tools.'],
      ['sw-templates','确认学科模板和首页要求，保留一份工作副本。','Check required front matter and save a working copy of your discipline’s template.']
    ]),
    guide('club','找到适合自己的社团','Find a student club',[
      ['clubs','选出三个感兴趣的社团，记下想了解的问题。','Shortlist three clubs and jot down what you want to ask.'],
      ['engagement','看看还有哪些主题活动可参加。','Explore additional ways to meet people with similar interests.'],
      ['events-calendar','查找最近的一场活动，向主办方核实时间和地点。','Find an upcoming event and confirm its time and place with the organizer.']
    ]),
    guide('making','准备一次原型制作','Build a first prototype',[
      ['innovation-hub','把想法缩小到一个可以演示的功能。','Choose one feature you can demonstrate.'],
      ['inhub-tools','核对所需设备、培训与使用权限。','Check equipment, training and access requirements.'],
      ['inhub-booking','区分预约、借用和打印申请，选择合适的入口。','Check whether you need a workspace booking, a loan or a print request.'],
      ['co-innovate','查找与项目主题相近的合作案例。','Find a collaboration related to your project.']
    ]),
    guide('away','比较交流项目','Compare study-away options',[
      ['study-away','按自己的学年和目标学期核对项目说明。','Check the current guidance for your year and intended term.'],
      ['duke-study-away','整理感兴趣的 Duke 课程及先修要求。','List Duke courses and their prerequisites.'],
      ['duke-credit','核对 Duke 课程如何计入 DKU 学分。','Check how Duke courses count toward DKU credit.'],
      ['go-programs','找一个其他院校项目作比较。','Choose a second program at another host university.'],
      ['host-credit','对照不同项目的学分认定流程，带着课程清单咨询。','Compare credit approval processes and discuss your shortlist with an advisor.']
    ]),
    guide('court','约同学去运动','Plan a sports session',[
      ['sport-clubs','挑一个想尝试的项目，找参与方式。','Choose a sport and check how to get involved.'],
      ['sports-hours','核实场馆最新开放时段。','Confirm the facility’s current opening hours.'],
      ['sports-loans','确认器材能否借用以及归还要求。','Look up equipment availability and return rules.'],
      ['athletics-calendar','检查场地安排，再和同学确定时间。','Review scheduled activities before settling on a time.']
    ])
  ];
  const shortcuts={
    rooms:['study-spaces','room-booking','room-eligibility','library-study','library-hours'],
    clubs:['clubs','sport-clubs','engagement','first-year-life','campus-board'],
    trails:['clubs','official-campus-map','photo-gallery','sport-clubs','campus-arts','game-studio','wls-writing'],
    forums:['tutoring','study-spaces','game-studio','sports','career','clubs'],
    notices:['events-calendar','campus-news','engagement','campus-board']
  };
  const normalize=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[\s.:·‐–—\-_/\\&’'，、]+/g,'');
  const synonyms={
    dkuhub:'选课 退课 抢课 加课 shopping cart add drop classes enrolment enrollment register transcript',
    registrar:'成绩单 转学分 学籍证明 退课 cr nc transcript registration withdraw add drop grades',
    'network-vpn':'远程 连接校网 校外 安装 vpn remote connect',
    'it-help':'IT support tech support trouble ticket service desk 技术支持 电脑坏了 报障',
    'duo-mfa':'duo 2fa verification 双重验证 二次验证 手机验证',
    'campus-wifi':'网络 wifi eduroam 无线网 校园网',
    mercury:'宿舍 选房 宿舍申请 housing room selection dormitory accommodation',
    'campus-card':'一卡通 校园卡 补卡 student id lost card',
    'career-library':'résumé cv 个人简历 求职信 cover letter',
    'athletics-calendar':'排球 羽毛球 篮球 volleyball badminton basketball',
    'study-spaces':'图书馆 自习座位 library study rooms',
    'wls-writing':'改作文 英语写作 论文修改 essay feedback',
    eprint:'打印机 打印 校园打印 printer printing'
  };
  // Only expose hostnames represented by the source catalog. Never navigate
  // to an arbitrary URL from a search parameter or from a local storage value.
  function safeUrl(value){
    if(typeof value!=='string'||!/^\s*https:\/\//i.test(value)||/[\u0000-\u001f\\]/.test(value))return null;
    try{
      const u=new URL(value);
      if(u.username||u.password||u.port||u.protocol!=='https:')return null;
      if(!/(^|\.)dukekunshan\.edu\.cn$/.test(u.hostname)&&!['canvas.duke.edu','sites.duke.edu','dkuhub.dku.edu.cn'].includes(u.hostname))return null;
      return u;
    }catch{return null;}
  }
  const placeId=name=>name.toLowerCase().replace(/\s+/g,'-');
  let cache;
  function directory(){
    if(cache)return cache;
    const items=H.data.resources.map(row=>{
      const {id,reviewed,url,source,email}=row;
      const [zh,english,description]=words[id]||[row.title,row.title,''];
      const title=t(zh,english),summary=t(row.summary,description);
      const category=categories.find(c=>c.zh===row.category)||categories.at(-1);
      const locationKeys=(row.places||'').split('|').map(placeId).filter(id=>Object.hasOwn(places,id));
      const site=safeUrl(url),origin=safeUrl(source);
      const names=[id,zh,english,row.title,row.alias].map(normalize);
      const related=guides.filter(g=>g.steps.some(s=>s.ref===id));
      const key=normalize([names.join(' '),row.keywords,row.summary,description,synonyms[id],
        category.zh,category.english,site?.hostname,email,...locationKeys.flatMap(id=>places[id])].join(' '));
      return {id,title,summary,category,site,origin,reviewed,locationKeys,related,names,key,
        email:/^[\w.+-]+@dukekunshan\.edu\.cn$/i.test(email)?email:''};
    });
    cache={items,byId:new Map(items.map(item=>[item.id,item]))};
    return cache;
  }


  // Account switching or a language change does not relabel or mix stored ids.
  // A privacy-mode fallback lives for this page only and is signalled in the UI.
  const scope=()=>'dku.hub.resources.v1.'+(H.me?.id??'guest');
  const transient=new Map();
  const path=params=>params&&Object.keys(params).length?link('resources',params):'#resources';
  const cleanList=(value,valid)=>[...new Set(Array.isArray(value)?value.filter(id=>valid.has(id)):[])];
  const mineTitle=t('我的办事清单','My checklist');
  const allIds=new Set(H.data.resources.map(r=>r.id));
  const customId='mine';
  function read(){
    let raw;
    const key=scope();
    try{raw=transient.get(key)||JSON.parse(localStorage.getItem(key));}catch{/* Empty or unavailable. */}
    const state={saved:cleanList(raw?.saved,allIds),recent:cleanList(raw?.recent,allIds).slice(0,12),
      mine:cleanList(raw?.mine,allIds),tracking:raw?.tracking!==false,done:{}};
    for(const g of guides){
      state.done[g.id]=cleanList(raw?.done?.[g.id],new Set(g.steps.map(s=>s.ref)));
    }
    state.done.mine=cleanList(raw?.done?.mine,new Set(state.mine));
    state.active=guides.some(g=>g.id===raw?.active)||raw?.active===customId?raw.active:'';
    return state;
  }
  const noStorage=t('浏览器未能保存更改，离开前请下载清单。','Changes are temporary. Download your checklist before leaving.');
  function write(state){
    const key=scope();
    try{
      localStorage.setItem(key,JSON.stringify(state));transient.delete(key);return true;
    }catch{
      const first=!transient.has(key);
      transient.set(key,state);
      if(first)H.toast(noStorage);
      return false;
    }
  }
  function record(state,id){
    if(state.tracking&&state.recent[0]!==id){
      state.recent=[id,...state.recent.filter(v=>v!==id)].slice(0,12);
      write(state);
    }
  }
  const listFor=state=>[{
    id:customId,title:mineTitle,steps:state.mine.map(ref=>({ref,prompt:directory().byId.get(ref).summary}))
  },...guides];
  const getPlan=(state,id)=>id===customId?listFor(state)[0]:guides.find(g=>g.id===id);
  H.resourceSummary114=()=>{
    const s=read(),plan=getPlan(s,s.active);
    const recent=s.recent.map(id=>({title:t(words[id][0],words[id][1]),href:path({id})}));
    return {saved:s.saved.length,recent,active:plan?.steps.length?{
      title:plan.title,href:path({plan:plan.id}),done:s.done[plan.id].length,total:plan.steps.length
    }:null};
  };
  const action=(id,el)=>`<button type="button" class="rs-btn" data-rs="${id}">${el}</button>`;
  const control=(row,kind,on)=>{
    const saving=kind==='save';
    const label=saving?t('收藏','Save'):t('加入我的清单','Add to my checklist');
    const caption=saving?(on?t('已收藏','Saved'):label):(on?t('已加入清单','On my checklist'):label);
    const glyph=saving?'bookmark':on?'check':'plus';
    return `<button type="button" class="rs-toggle rs-${kind}" data-rs="${kind}" data-ref="${row.id}" aria-pressed="${on}"
      aria-label="${esc(label+' · '+row.title)}" title="${esc(caption)}">${icon(glyph,19)}<span>${caption}</span></button>`;
  };
  const controls=(state,row)=>control(row,'save',state.saved.includes(row.id))+control(row,'add',state.mine.includes(row.id));
  const outbound=(url,label,extra='')=>url?
    `<a href="${esc(url.href)}" class="rs-out ${extra}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"
     aria-label="${esc(label+' · '+url.hostname+t('，在新标签页打开',', opens a new tab'))}">${esc(label)} ${icon('external',16)}</a>`:'';
  const progress=(state,guide)=>state.done[guide.id].length+' / '+guide.steps.length;
  const crumb=(href,label)=>`<a class="rs-back" href="${esc(href)}">${icon('arrowLeft',17)} ${esc(label)}</a>`;
  const meta=row=>`<span class="rs-category">${icon(row.category.glyph,16)} ${esc(row.category.title)}</span>`;
  const privateCopy=t('清单和收藏保存在当前浏览器。勾选步骤不会提交申请。','Checklists and saved items stay in this browser. Checking a step sends no request.');
  const notice=()=>`<p class="rs-limit" role="status" ${transient.has(scope())?'':'hidden'}>${noStorage}</p>`;
  const guideLinks=(state,current,plans=listFor(state))=>`<nav class="rs-guides" aria-label="${t('办事清单','Task checklists')}">
    <h2>${t('办事清单','Step-by-step guides')}</h2>
    ${plans.map(g=>`<a data-guide="${g.id}" href="${path({plan:g.id})}" ${current===g.id?'aria-current="page"':''}>
        <span>${esc(g.title)}</span><small>${progress(state,g)}</small>${icon('chevron-right',15)}</a>`).join('')}
    </nav>`;
  const progressNote=(state,p)=>p?`<p class="rs-count">${progress(state,p)} ${t('步已完成','steps complete')}</p>`:'';
  function categoryLinks(row){
    const destinations=Object.keys(shortcuts).filter(k=>shortcuts[k].includes(row.id)).map(k=>{
      const href=k==='trails'&&row.id==='clubs'?pathForClubs():link(k);
      return `<a href="${href}">${esc(H.labels[k])} ${icon('arrowRight',16)}</a>`;
    });
    return destinations.length?`<div class="rs-here"><b>${t('在 DKU Online 中','In DKU Online')}</b>${destinations.join('')}</div>`:'';
  }
  function pathForClubs(){return link('trails',{id:'mine'});}

  function detail(root,state,row,back){
    record(state,row.id);
    const same=row.site?.href===row.origin?.href;
    const trail=row.locationKeys.map(id=>{
      const label=places[id][en?1:0];
      return `<a href="${esc(link('game','place:'+id))}" rel="noopener noreferrer" target="_blank">${icon('map-pin',16)} ${esc(label)} ${icon('external',15)}</a>`;
    });
    const sec=`<aside>${row.related.length?guideLinks(state,'',row.related):''}
      ${trail.length?`<section class="rs-places"><h2>${t('相关虚拟地点',window.Hub.light114?'Map locations':'Related 3D locations')}</h2>
        <p>${t('到游戏里认路。实际办事地点请以校方说明为准。','Explore the game map. Check the university site for actual office locations.')}</p>
        ${trail.join('')}</section>`:''}</aside>`;
    const ref=row.origin?esc(row.origin.hostname):t('暂无可用来源','No source available');
    root.innerHTML=`<div class="rs-top">${crumb(back,t('返回上页','Back'))}<a href="${path({plan:customId})}">${mineTitle} ${icon('arrowRight',16)}</a></div>${notice()}
      <div class="rs-split">
        <article class="rs-detail" data-resource="${row.id}">
          ${meta(row)}<h1>${esc(row.title)}</h1>
          <p class="rs-copy">${esc(row.summary)}</p>
          <div class="rs-controls">${controls(state,row)}</div>
          <section class="rs-destination">
            <h2>${t('校方入口','University website')}</h2>
            ${row.site?`<p>${esc(row.site.hostname)}</p>${outbound(row.site,t('打开校方页面','Open university page'),'rs-primary')}`:
            `<p role="alert">${t('此网址无法确认，已停用。','This link could not be verified and was disabled.')}</p>`}
            ${row.email?`<a class="rs-contact" href="mailto:${esc(row.email)}">${icon('send',16)} ${esc(row.email)}</a>`:''}
          </section>
          ${categoryLinks(row)}
          <section class="rs-source"><h2>${t('资料来源','Source details')}</h2>
            <dl><dt>${t('来源网页','Source page')}</dt><dd>${same||!row.origin?ref:outbound(row.origin,row.origin.hostname)}</dd>
            <dt>${t('目录核对日期','Catalog review')}</dt><dd>${esc(row.reviewed)}</dd></dl>
            <p>${t('本页摘要来自项目内置目录。校方网页在新标签页打开，需联网。开放时段、条件及申请结果以校方最新信息为准。','This summary comes from the packaged directory. External pages open in a new tab and require internet access. Check the university site for current hours, eligibility and decisions.')}</p>
          </section>
        </article>${sec}
      </div>`;
  }

  function exportPlan(state,plan){
    const lines=['DKU Online · '+plan.title,privateCopy,''];
    for(const [i,step] of plan.steps.entries()){
      const row=directory().byId.get(step.ref);
      lines.push((state.done[plan.id].includes(row.id)?'[x] ':'[ ] ')+(i+1)+'. '+row.title,step.prompt,
        row.site?.href||'',t('目录核对日期 ','Catalog review ')+row.reviewed,'');
    }
    const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;a.download='DKU-'+plan.id+'-'+t('zh','en')+'.txt';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  function checklist(root,state,plan){
    const isMine=plan.id===customId,checks=state.done[plan.id],start=plan.steps.find(step=>!checks.includes(step.ref));
    if(state.active!==plan.id&&plan.steps.length){state.active=plan.id;write(state);}
    function stepHtml(step,i){
      const row=directory().byId.get(step.ref);
      const checked=checks.includes(row.id);
      return `<li class="rs-step" data-stop="${row.id}">
        <label><input type="checkbox" value="${row.id}" ${checked?'checked':''}><strong>${i+1}. ${esc(row.title)}</strong></label>
        <div><p>${esc(step.prompt)}</p><div class="rs-inline">
        <a href="${esc(path({plan:plan.id,id:row.id}))}">${t('办事详情','Details')} ${icon('arrowRight',14)}</a>
        ${outbound(row.site,t('校方网页','University site'))}</div>
        ${isMine?`<div class="rs-order">
         <button data-rs="up" ${i===0?'disabled':''}>${t('上移','Move up')}</button>
         <button data-rs="down" ${i===plan.steps.length-1?'disabled':''}>${t('下移','Move down')}</button>
         <button data-rs="remove">${t('移除','Remove')}</button></div>`:''}</div>
        </li>`;
    }
    root.innerHTML=`<div class="rs-top">${crumb('#resources',t('全部资源','All resources'))}
        ${!isMine?`<a href="${path({plan:customId})}">${mineTitle} ${icon('arrowRight',16)}</a>`:''}</div>${notice()}
      <div class="rs-split">
        <section class="rs-plan">
          <span class="rs-category">${icon('file',17)} ${t('学生自用清单','Student checklist')}</span>
          <h1>${esc(plan.title)}</h1>
          <p class="rs-note">${privateCopy}</p>
          ${plan.steps.length?`<div class="rs-plan-bar" aria-live="polite">
              ${progressNote(state,plan)}<progress max="${plan.steps.length}" value="${checks.length}" aria-label="${t('完成进度','Progress')}"></progress></div>
            <div class="rs-toolbar">
              ${isMine?`<a class="rs-btn" href="#resources">${icon('plus',15)} ${t('添加事项','Add items')}</a>`:action('copy',icon('plus',15)+t('添加到我的清单','Add to my checklist'))}
              ${action('export',icon('download',15)+t('下载','Download'))}
              ${action('reset',t('重置进度','Reset checks'))}
            </div>
            <p class="rs-next" role="status">${start?t('下一步','Up next')+' · '+esc(directory().byId.get(start.ref).title):t('已完成全部步骤。','All steps complete.')}</p>
            <ol>${plan.steps.map(stepHtml).join('')}</ol>`:
            `<div class="rs-empty"><h2>${t('先选一件要办的事','Choose your first task')}</h2>
               <p>${t('在资源旁点加号，或把一份现成的清单添加进来。之后可以调整顺序。','Use the plus button beside any resource or add a whole guide. You can rearrange the steps here.')}</p>
               <a class="rs-primary" href="#resources">${t('挑选资源','Browse resources')} ${icon('arrowRight',16)}</a></div>`}
        </section><aside>${guideLinks(state,plan.id)}</aside></div>`;
    const reset=root.querySelector('[data-rs="reset"]');
    if(reset)reset.disabled=!checks.length;
    root.onchange=e=>{
      if(!e.target.matches('.rs-step input'))return;
      const id=e.target.value;
      state.done[plan.id]=e.target.checked?[...checks,id]:checks.filter(k=>k!==id);
      state.active=plan.id;
      write(state);checklist(root,state,plan);
      root.querySelector('input[value="'+id+'"]').focus({preventScroll:true});
    };
    root.onclick=e=>{
      const step=e.target.closest('[data-stop]');
      if(step&&e.target.closest('.rs-out'))record(state,step.dataset.stop);
      const button=e.target.closest('[data-rs]');
      if(!button)return;
      const act=button.dataset.rs;
      if(act==='export'){exportPlan(state,plan);return;}
      if(act==='copy'){
        state.mine=[...new Set([...state.mine,...plan.steps.map(s=>s.ref)])];
        state.active=customId;
        write(state);H.go('resources',{plan:customId});return;
      }
      let focus='[data-rs="export"]';
      if(act==='reset'){
        if(!confirm(t('只清除当前清单的勾选记录？','Clear checks in this list only?')))return;
        state.done[plan.id]=[];
      }else if(isMine&&step){
        const id=step.dataset.stop,i=state.mine.indexOf(id);
        if(act==='remove'){
          state.mine.splice(i,1);state.done.mine=checks.filter(k=>k!==id);
          focus='.rs-step input';
        }else{
          const n=i+(act==='up'?-1:1);
          if(n<0||n>=state.mine.length)return;
          [state.mine[n],state.mine[i]]=[state.mine[i],state.mine[n]];
          focus='.rs-step input[value="'+id+'"]';
        }
      }
      write(state);checklist(root,state,getPlan(state,plan.id));root.querySelector(focus)?.focus({preventScroll:true});
    };
  }


  const toggleMember=(list,id)=>list.includes(id)?list.filter(k=>k!==id):[...list,id];
  const tabName={
    all:t('全部资源','All resources'),saved:t('收藏','Saved'),recent:t('最近浏览','Recent')
  };
  const pageSize=12;
  function parseFilters(params){
    const cat=params.get('cat'),view=params.get('view');
    return {q:(params.get('q')||'').slice(0,96),cat:categories.some(c=>c.id===cat)?cat:'',
      view:Object.hasOwn(tabName,view)?view:'all',page:Math.max(1,parseInt(params.get('page'),10)||1)};
  }
  const toParams=f=>({...f.q.trim()?{q:f.q.trim()}:{},...f.cat?{cat:f.cat}:{},
    ...f.view!=='all'?{view:f.view}:{},...f.page>1?{page:f.page}:{}});
  function lookup(state,f){
    const {items,byId}=directory();
    const list=f.view==='saved'?state.saved.map(id=>byId.get(id)).reverse():
      f.view==='recent'?state.recent.map(id=>byId.get(id)):items;
    const tokens=f.q.trim().split(/\s+/).map(normalize).filter(Boolean);
    const query=tokens.join('');
    const groups=[[],[],[],[]];
    for(const row of list){
      if(f.cat&&row.category.id!==f.cat)continue;
      if(!query){groups[0].push(row);continue;}
      if(!tokens.every(token=>row.key.includes(token)))continue;
      const rank=row.names.some(name=>name===query)?0:
        row.names.some(name=>name.startsWith(query))?1:
        row.names.some(name=>name.includes(query))?2:3;
      groups[rank].push(row);
    }
    return groups.flat();
  }
  function entry(row,state,params){
    return `<li class="rs-entry" data-resource="${row.id}"><a class="rs-open" href="${esc(path({...params,id:row.id}))}">
        ${meta(row)}
        <h3>${esc(row.title)}</h3><p>${esc(row.summary)}</p>
        <small>${esc(row.site?.hostname||t('网址已停用','Link disabled'))} ${icon('arrowRight',14)}</small>
      </a><div class="rs-controls">${controls(state,row)}</div></li>`;
  }
  function catalog(root,state,params,missing){
    const filter=parseFilters(params);
    const anchors=[
      ['Canvas','Canvas'],['选课','Registration'],['打印','Printing'],['场馆','Sports'],['实习','Internship']
    ];
    root.innerHTML=`${notice()}${missing?`<p class="rs-limit" role="status">${t('找不到这个入口，可以在目录里重新搜索。','This item is unavailable. Try searching the directory.')}</p>`:''}
    <section class="rs-hero">
      <img src="${esc(H.asset('10'))}" alt="" decoding="async" width="1280" height="800">
      <div><h1>${t('学生办事指南','Student resources')}</h1>
        <p>${t('从选课到实习，查找校方入口，整理自己的办事清单。','Find university services and build a checklist, from registration to your first internship.')}</p>
        <form role="search">
          ${icon('search',21)}
          <input id="rs-search" type="search" maxlength="96" autocomplete="off"
            placeholder="${t('搜事项或缩写，如 WLS','Search in either language')}"
            aria-label="${t('搜索校内资源','Search student resources')}" aria-controls="rs-list">
          <button type="submit">${t('搜索','Search')}</button>
        </form>
        <div class="rs-suggest">${anchors.map(pair=>`<button data-query="${esc(t(...pair))}">${t(...pair)}</button>`).join('')}</div>
      </div>
    </section>
    <div class="rs-split">
      <section class="rs-catalog">
        <div class="rs-tabs">${Object.entries(tabName).map(([id,title])=>`<button type="button" data-view="${id}">${title} <small></small></button>`).join('')}
        <a class="rs-mobile" href="${path({plan:state.active||customId})}">${icon('file',16)} ${t('清单','Lists')}</a></div>
        <div class="rs-filters">
          <span role="status" class="rs-results"></span>
          <select aria-label="${t('资源类别','Resource category')}"><option value="">${t('所有类别','All categories')}</option>
          ${categories.map(c=>`<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select>
        </div>
        <div class="rs-history" hidden><label><input type="checkbox" ${state.tracking?'checked':''}> ${t('记录最近查看的 12 项','Remember my last 12 visits')}</label>
         ${action('clear',t('清空历史','Clear history'))}</div>
        <div class="rs-similar"></div>
        <ul id="rs-list" class="rs-list"></ul>
        <div class="rs-empty" hidden><h2></h2><p></p>
          ${action('show-all',t('回到所有资源','Show all resources'))}</div>
        <div class="rs-paging"></div>
      </section>
      <aside><div class="rs-side">${guideLinks(state,'')}
        <p class="rs-note">${privateCopy}</p>
      </div></aside>
    </div>`;
    const $=s=>root.querySelector(s),search=$('#rs-search'),category=$('select');
    search.value=filter.q;category.value=filter.cat;
    const forms=guides.map(g=>({g,key:normalize(g.keywords+' '+g.steps.map(s=>s.keywords).join(' '))}));
    const searchGuide=()=>{
      const tokens=filter.q.trim().split(/\s+/).map(normalize).filter(Boolean);
      const picks=tokens.length&&filter.view==='all'&&!filter.cat?
        forms.filter(({key})=>tokens.every(k=>key.includes(k))).slice(0,2):[];
      $('.rs-similar').innerHTML=picks.map(({g})=>`<a href="${path({plan:g.id})}">${icon('file',16)} ${t('清单','Guide')} · ${esc(g.title)} ${icon('arrowRight',16)}</a>`).join('');
    };
    const rows=new Map();
    let previous='';
    const draw=(force=false)=>{
      const found=lookup(state,filter),total=found.length,pages=Math.ceil(total/pageSize);
      filter.page=Math.min(filter.page,Math.max(1,pages));
      const params=toParams(filter),hash=path(params);
      if(previous===hash&&!force)return;
      previous=hash;
      if(hash!==location.hash){
        try{history.replaceState(history.state,'',hash);}catch{/* Restricted local previews. */}
      }
      for(const b of root.querySelectorAll('[data-view]')){
        const id=b.dataset.view;
        b.setAttribute('aria-pressed',String(filter.view===id));
        b.querySelector('small').textContent=id==='all'?directory().items.length:state[id].length;
      }
      $('.rs-history').hidden=filter.view!=='recent';
      $('[data-rs="clear"]').disabled=!state.recent.length;
      searchGuide();
      const start=(filter.page-1)*pageSize,visible=found.slice(start,start+pageSize);
      $('.rs-results').textContent=total?(start+1)+'–'+(start+visible.length)+t(' 项，共 ',' of ')+total+t(' 项',''):t('0 项','0 results');
      const items=[];
      for(const row of visible){
        if(!rows.has(row.id)){
          const tmp=document.createElement('template');
          tmp.innerHTML=entry(row,state,params);
          rows.set(row.id,tmp.content.firstElementChild);
        }
        const node=rows.get(row.id);
        node.querySelector('a').href=path({...params,id:row.id});
        items.push(node);
      }
      $('#rs-list').replaceChildren(...items);
      $('#rs-list').hidden=!total;
      $('.rs-empty').hidden=!!total;
      if(!total){
        const noHistory=filter.view==='recent'&&!state.recent.length,noSaved=filter.view==='saved'&&!state.saved.length;
        $('.rs-empty h2').textContent=noSaved?t('还没有收藏','No saved items yet'):
          noHistory?t('暂无浏览记录','No recent visits'):t('没有匹配的资源','No matching resources');
        $('.rs-empty p').textContent=noSaved?t('在资源旁点击书签，下次可以从这里找到它。','Use the bookmark beside a resource to find it here later.'):
          noHistory?t('开启记录后，查看资源详情即可留存入口。','Turn on history and open a resource to see it here.'):
          t('换个关键词，或清除类别筛选。','Try a different keyword or remove the category filter.');
      }
      $('.rs-paging').innerHTML=pages<2?'':`<button data-page="-1" ${filter.page<=1?'disabled':''}>${icon('chevron-left',16)} ${t('上一页','Previous')}</button>
        <span>${filter.page} / ${pages}</span><button data-page="1" ${filter.page>=pages?'disabled':''}>${t('下一页','Next')} ${icon('chevron-right',16)}</button>`;
    };
    const update=()=>{filter.q=search.value;filter.page=1;draw();};
    search.oninput=e=>{if(!e.isComposing)update();};
    search.oncompositionend=update;
    search.onkeydown=e=>{
      if(e.key==='ArrowDown'&&!e.isComposing){e.preventDefault();$('.rs-entry a')?.focus();}
    };
    $('form').onsubmit=e=>{
      e.preventDefault();update();
      const first=$('.rs-entry a')||$('.rs-similar a');
      if(first)first.focus();else $('.rs-empty button')?.focus();
    };
    $('.rs-list').onkeydown=e=>{
      if(!['ArrowDown','ArrowUp'].includes(e.key)||!e.target.matches('a'))return;
      e.preventDefault();
      const row=e.target.closest('li');
      const peer=e.key==='ArrowDown'?row.nextElementSibling:row.previousElementSibling;
      (peer?.querySelector('a')||(e.key==='ArrowUp'?search:e.target)).focus();
    };
    category.onchange=()=>{filter.cat=category.value;filter.page=1;draw();};
    $('.rs-history input').onchange=e=>{
      state.tracking=e.target.checked;
      if(!state.tracking)state.recent=[];
      write(state);draw(true);
    };
    root.onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      const {query,view,page,rs}=b.dataset;
      if(query||rs==='show-all'){
        filter.view='all';search.value=query||'';category.value=filter.cat='';update();search.focus();
      }else if(view){
        filter.view=view;filter.page=1;draw();
      }else if(page){
        filter.page+=Number(page);draw();$('.rs-catalog').scrollIntoView({block:'start'});
        $('.rs-entry a')?.focus({preventScroll:true});
      }else if(rs==='clear'){
        state.recent=[];write(state);draw(true);
      }else if(b.dataset.ref){
        const active=handleControl(root,state,b);
        if(filter.view==='saved'&&rs==='save'){
          draw(true);$('.rs-entry .rs-save')?.focus({preventScroll:true});
        }else if(active){
          $('[data-view="saved"] small').textContent=state.saved.length;
          $('[data-guide="mine"] small').textContent=progress(state,getPlan(state,customId));
          $('.rs-mobile').href=path({plan:state.active||customId});
        }
      }
      $('.rs-limit').hidden=!transient.has(scope());
    };
    draw();
  }
  function handleControl(root,state,button){
    const row=directory().byId.get(button.dataset.ref),kind=button.dataset.rs;
    const isSave=kind==='save';
    const list=isSave?'saved':'mine';
    state[list]=toggleMember(state[list],row.id);
    const active=state[list].includes(row.id);
    if(!isSave){
      state.active=customId;
      if(!active)state.done.mine=state.done.mine.filter(id=>id!==row.id);
    }
    if(write(state))H.toast(isSave?
      active?t('已收藏','Saved'):t('已取消收藏','Removed from saved items'):
      active?t('已加入我的清单','Added to my checklist'):t('已从我的清单移除','Removed from my checklist'));
    root.querySelector('.rs-limit').hidden=!transient.has(scope());
    const host=button.parentElement;
    button.outerHTML=control(row,kind,active);
    host.querySelector('[data-rs="'+kind+'"]').focus({preventScroll:true});
    return true;
  }
  H.pages.resources=(root,params)=>{
    root.className='rs-shell';
    const state=read(),item=directory().byId.get(params.get('id')),plan=getPlan(state,params.get('plan'));
    if(item){
      detail(root,state,item,path(plan?{plan:plan.id}:toParams(parseFilters(params))));
      root.onclick=e=>{
        const b=e.target.closest('button[data-ref]');
        if(b)handleControl(root,state,b);
      };
      return;
    }
    if(plan){checklist(root,state,plan);return;}
    catalog(root,state,params,!!(params.has('id')||params.has('plan')));
  };
};
