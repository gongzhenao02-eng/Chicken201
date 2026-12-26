// Controls and diagnostics stay local to the avatar lab. Materials, movements
// and mood names are registered from the actual installed wardrobe at boot.
(()=>{
 const L=window.DKU112;
 const labels={
  '人物调试台 · DKU Online':'Character Lab · DKU Online','人物调试台':'Character Lab','学生':'Student','预设':'Presets','应用到校园':'Use on campus','准备模型':'Preparing model','对比':'Compare','原版':'Original','当前':'Current',
  '正':'Front','侧':'Side','背':'Back','透视':'Perspective','正在装配人物':'Assembling character','动作':'Motion','外观':'Look','材质':'Surface','调试':'Inspect','恢复默认':'Reset','本机草稿':'Local draft','进入校园 ↗':'Campus ↗',
  '人物预设':'Character presets','保存身形、穿搭、材质和动作参数。调试视角和播放进度只保留在本机。':'Save proportions, outfits, materials and motion settings. Camera and playback positions stay on this device.',
  '保存预设':'Save preset','导入 JSON':'Import JSON','导出 JSON':'Export JSON','取消当前学生的校园覆盖':'Remove this student’s campus override',
  '撤销  Ctrl Z':'Undo  Ctrl Z','撤销':'Undo','重做  Ctrl Y':'Redo  Ctrl Y','重做':'Redo','人物预览':'Character preview',
  '三维人物，可拖动旋转，滚轮缩放，右键平移':'Drag to rotate, scroll to zoom or right-drag to pan','导出当前画面':'Export current frame','截图':'Screenshot','全屏预览':'Full screen preview','全屏':'Full screen','正面':'Front','侧面':'Side','背面':'Back',
  '面部近景':'Face close-up','面部':'Face','复位视角':'Reset camera','地面参考线':'Floor guides','参考线':'Guides','显示骨骼':'Show skeleton','动作时间轴':'Motion timeline','回到第一帧':'First frame','上一帧':'Previous frame','暂停':'Pause','播放或暂停  空格':'Play or pause  Space','下一帧':'Next frame','循环':'Loop','播放速度':'Playback speed','时间轴':'Timeline','参数类别':'Parameter groups','关闭':'Close','预设名称':'Preset name',
  '本机存储不可用，请导出 JSON':'Local storage is unavailable. Export your preset as JSON.',
  '自然待机':'Idle','步行':'Walk','跑步':'Run','冲刺':'Sprint','起跳与腾空':'Jump','落地缓冲':'Land','跨阶':'Step up','斜坡':'Slope','起步':'Start walking','收步':'Stop','减速':'Slow down','斜向行走':'Diagonal walk','后退':'Back up','开门':'Open door','坐下':'Sit down','坐姿':'Seated','起身':'Stand up','阅读':'Read','看手机':'Check phone','倾听':'Listen','挥手':'Wave','指引':'Point','合影':'Pose for photo','逗猫':'Play with cat','遇阻':'Blocked','滑板加速':'Push off','滑行':'Glide','提问':'Ask','结束交谈':'End conversation','整理肩带':'Adjust strap','翻页':'Turn page','扶眼镜':'Adjust glasses','持相机':'Hold camera','抱书':'Carry book','伸懒腰':'Stretch','整理衣服':'Adjust clothes','靠墙':'Lean on wall','倚栏':'Lean on rail','翻越':'Vault','击掌 · 右':'High five · Right','击掌 · 左':'High five · Left','双人合影':'Pair photo','致意':'Greet','腾空':'Airborne','下落':'Fall','左转':'Turn left','右转':'Turn right','无':'None',
  '预设格式不匹配，请使用调试台导出的 JSON':'Use a JSON file exported from the Character Lab.','参数超出范围 ·':'Out of range ·','动作预设格式无效':'Invalid motion preset','已自动保存':'Autosaved','仅本次有效':'This session only','还没有保存的预设。':'No saved presets yet.','载入':'Load','删除':'Delete','人物预设应小于 64 KB':'Character presets must be under 64 KB.','已导入 ·':'Imported ·','JSON 格式无效':'Invalid JSON','已应用到':'Applied to ','。切回校园或刷新生效':'. Return to campus or refresh to see your changes.','写入失败，请检查浏览器存储':'Save failed. Check browser storage.','已恢复校园的原有换装设置':'Restored the previous campus outfit.','无法修改当前浏览器的存储':'Browser storage is read-only.',
  '原色':'Original','头发与表情':'Hair & expression','表情':'Expression','校园穿搭':'Outfit','体型比例':'Proportions','身高':'Height','头部':'Head','肩宽':'Shoulder width','腿长':'Leg length','体型':'Build','双眼':'Eyes','鼻梁起伏':'Nose bridge','嘴部宽度':'Mouth width','体型、鼻梁和唇形在当前模型上实时调整。交谈动作可在「动作」中调节开口幅度。':'Body and face changes appear immediately. Adjust mouth movement for speech under Motion.',
  '步态与过渡':'Gait & transitions','混合时长':'Blend time','步幅':'Stride','跑步步幅':'Run stride','摆臂幅度':'Arm swing','躯干前倾':'Forward lean','脚部 IK':'Foot IK','支撑脚锁定':'Plant feet','模拟前进':'Simulate travel','手部 IK':'Hand IK',
  '校园位移由移动控制器负责，动作无根位移。模拟前进时地面按照实际步幅向后移动，关闭后原地检查姿势。':'Campus movement uses a controller. Simulate travel moves the floor with each stride. Turn it off to inspect poses in place.',
  '上身叠加':'Upper body','动作层':'Motion layer','叠加权重':'Layer weight','呼吸与细节':'Breathing & details','呼吸幅度':'Breath depth','呼吸频率':'Breath rate','头部跟随':'Head tracking','发梢与配饰':'Hair & accessories','交谈开口幅度':'Mouth movement','自然眨眼':'Blink naturally',
  '预览环境':'Preview scene','背景':'Background','雾绿':'Sage','米白':'Ivory','湖蓝':'Lake blue','深灰':'Charcoal','灯光':'Lighting','日光':'Daylight','阴天':'Overcast','斜阳':'Sunset','夜间':'Night',
  '布料与五金':'Fabric & metal','针织上装':'Knit top','下装主色':'Bottoms','粗糙度':'Roughness','金属高光':'Metal highlights','织物纹理':'Fabric grain','轮廓明暗':'Edge contrast','接触阴影':'Contact shadow',
  '配色作用于带对应标记的衣料。织纹使用模型坐标生成，在远处淡出。金属高光只作用于五金，轮廓控制边缘明暗。':'Color affects tagged fabrics. Woven detail fades with distance. Metal highlights affect fittings and edge contrast sets the outline brightness.',
  '辅助显示':'Overlays','25 cm 网格':'25 cm grid','骨骼':'Skeleton','传送触发半径':'Entry radius','支撑脚标记':'Foot contacts',
  '校园通行使用位置网格，教学楼使用分层导航。圆柱仅标示入口检测的半径参数。绿圈为支撑脚，橙圈为摆动脚。':'The cylinder marks the entry radius. Campus navigation uses a grid and the Academic Building has separate floors. Green marks a planted foot, orange a swinging foot.',
  '动作与接地':'Motion & contact','当前状态':'State','过渡权重':'Transition','上身权重':'Upper body','模拟速度':'Speed','播放进度':'Progress','左脚 · 高度 / 滑动':'Left · Height / slip','右脚 · 高度 / 滑动':'Right · Height / slip','骨盆补偿':'Pelvis offset','手腕目标超出臂长':'Excess wrist reach',
  '高度相对地面，滑动为相邻更新间的支撑点位移。暂停、拖动及原地检查时不累计滑动。':'Height is relative to the floor. Slip measures a planted foot between updates. Pausing, scrubbing or inspecting in place does not add slip.',
  '预览性能':'Preview performance','预览帧率':'Frame rate','绘制调用':'Draw calls','场景三角面':'Scene triangles','角色三角面':'Avatar triangles','角色骨骼':'Avatar bones','服装材质':'Outfit materials','角色贴图':'Avatar textures','阴影缓冲估算':'Shadow memory',
  '场景计数包含灯光阴影和并排对照。角色使用顶点色，无外部贴图。校园性能以主场景实测为准。':'Scene counts include shadows and side-by-side previews. Characters use vertex colors. Measure campus performance in the main scene.',
  '播放':'Play','DKU Online · 原有动作':'DKU Online · Original motion','单段':'Once','原地':'In place','浏览器当前不允许全屏':'Full screen is unavailable in this browser.','正交':'Orthographic','帧':'frames','当前无法生成截图':'Unable to capture the current frame.','扩展衣柜读取失败，暂时使用基础服装。重新加载后可重试。':'The extended wardrobe is unavailable. Basic outfits remain available. Reload to try again.','加载失败 ·':'Loading failed ·','精调资源读取失败，请检查本机资源清单。':'Could not load character assets. Check the local asset manifest.',
  '青禾':'Qinghe','墨宁':'Moning','榛书':'Zhenshu','星苒':'Xingran','林越':'Linyue','闻澈':'Wenche','初代访客':'Original visitor'
 };
 L.register(labels);
 let pairs=[];
 L.labLabels=extra=>{pairs=extra.concat(Object.entries(labels)).sort((a,b)=>b[0].length-a[0].length);L.register(extra);};
 L.rule(value=>{
  if(!/[\u3400-\u9fff]/.test(value))return value;
  let s=value;
  for(const [a,b] of pairs.length?pairs:Object.entries(labels))if(s.includes(a))s=s.split(a).join(b);
  return s;
 });
})();
