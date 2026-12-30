// Community Center. Metres, +x east, +y south. See docs/community119.md for
// the published plans, their registration and the limits of the reconstruction.
const east = 'community-center-e', west = 'community-center-w';
const white = 0xf6f2e9, blue = 0x174d9c, timber = 0xbd895b, ink = 0x283543;

function level(name, certainty, outline, cores) {
  return {
    name, certainty, h: 4.3, outline, cores, voids: [], walls: [], props: [],
    entries: [], poi: [], extra: [], anchors: {}, customProps: []
  };
}

// Detailed furniture keeps the same rectangle for the atlas and collisions.
// Positions inside a fixture are relative to its centre, +v towards the user.
function detail(f, index) {
  const [, x, y, , , turn = 0] = f.props[index];
  f.customProps.push(index);
  return local(f, x, y, turn * Math.PI / 180);
}

// Keep the site plan, obstacles and original navigation indices independent
// from the set dressing. New room-number stops always follow existing ones.
function fit(f, kind, x, y) {
  const i = f.props.findIndex(p=>p[0]===kind && p[1]===x && p[2]===y);
  if (i<0 || f.customProps.includes(i)) throw Error('Missing fixture: '+[kind,x,y]);
  return detail(f,i);
}
function numberedRooms(f, upper) {
  // Both rooms are documented. Their order within each pair is inferred.
  f.omitSigns = f.poi.flatMap((p,i)=>p[2]==='教室' ? [i] : []);
  for (const [i,x] of (upper ? [59,69] : [57.25,68.42]).entries()) {
    const id = (upper?'E301':'E101')+(i+1);
    f.poi.push([x,upper?5.67:4.63,id+' 教室',id+' Classroom']);
  }
}
function local(f, x, y, angle = 0) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (u, v, z, w, d, h, color, role = 0, turn = 0) =>
    f.extra.push([x + c*u - s*v, y + s*u + c*v, z, w, d, h, color, angle + turn, role]);
}
const bronze = 0x855a39, iron = 0x252b2c, chrome = 0xaebabc, amber = 0xffdfaa;

// Keep suspended work lights connected to the soffit. The narrow diffuser
// uses the emissive material, not the housing or the suspension wires.
function pendant(f, x, y, width, drop, color, angle = 0) {
  const put = local(f, x, y, angle), z = f.h - drop;
  put(0, 0, z, width, .15, .106, 0xc5c9c5);
  put(0, 0, z - .072, width - .05, .123, .042, color, 4);
  for (const side of [-1, 1]) put(side * width * .39, 0, (f.h + z) / 2, .023, .023, drop, chrome);
}

// Openings are real gaps in the wall, including those behind glazed fronts.
function across(f, y, ranges, material = 'solid') {
  for (const [a, b] of ranges) f.walls.push([a, y, b, y, material]);
}
function along(f, x, ranges, material = 'solid') {
  for (const [a, b] of ranges) f.walls.push([x, a, x, b, material]);
}
function columns(f, y, xs) {
  for (const x of xs) f.props.push(['column', x, y, .55, .55]);
}
function barLights(f, y, xs, width = 4) {
  for (const x of xs) pendant(f, x, y, width, .45, 0xfff6da);
}

// The wide blue stair sits in the open western hall, apart from the end cores.
const westStairEnd=26.8;
// Short returns at the top of the rails leave a walkable landing to the south.
function westHall(f, store, upper) {
  along(f, 9.7, [[0, 6.2], [9, 11.6]]);
  across(f, 11.6, [[0, 1.6], [4.6, 9.7]]);
  across(f, 4.2, [[0, 2.2], [5, 9.7]]);
  along(f, 7.3, [[0, 2.1]]);
  f.props.push(['cabinet', 1.7, .8, 2.6, .65], ['plant', 8.8, 10.5, .8, .8]);
  if (store) {
    along(f, 13, [[11.6, 14.2], [17.8, 20.5]], 'glass');
    across(f, 11.6, [[9.7, 13]], 'glass');
  }
  if (upper) {
    // The same shaft now cuts the upper slab and the ceiling below.
    f.legacyWell=[22,5.5,westStairEnd,8.7];
  } else {
    across(f, 5.5, [[22, westStairEnd]]);
    f.props.push(['art', 24.4, 6, 4.4, .42]);
  }
  for (const x of [22, westStairEnd]) {
    f.props.push(['partition', x, 10.6, .28, 3.7]);
    f.extra.push([x, 10.6, .7, .31, 3.7, 1.4, blue]);
  }
  columns(f, 2.7, [21.2, 27.8]);
  columns(f, 12.2, [21.2, 27.8]);
  f.props.push(['plant', 20.5, 4.3, .8, .8], ['bench', 17, 6.6, 4.6, 1]);
  barLights(f, 10, [14, 18], 3.2);
}

function retail(f, gift) {
  // Wayfinding points stay inside the shop. The header spans the actual
  // 3.6 m opening, set out from the glass on the lobby side.
  f.portal={poi:f.poi.length+(gift?0:1),x:13.34,y:16,width:3.24,angle:Math.PI/2,gift};
  const first=f.props.length;
  f.props.push(['shelf', .8, 18.9, 6, .8, -90], ['shelf', 7.7, 12.3, 7, .8],
    ['counter', 11, 19.5, 3.7, .92, 90], ['cabinet', 4.2, 20.1, 2.2, 1.2],
    ['plant', 12, 13.1, .8, .8]);
  for (const x of [4.2, 7.7]) f.props.push([gift ? 'exhibit' : 'shelf', x, 16.1, 3.8, .96, 90]);
  if (!gift) f.props.push(['shelf', 10.3, 25, 4, .7], ['cabinet', 5, 22.7, 4, .75]);
  shopDisplay(f,first,gift);
  // Keep the food-court signs parallel to their service counters.
  f.headerPositions=f.poi.map(([x,y])=>[x,y,0,3.06]);
  if(!gift)f.headerPositions.push([16.6,8.17,0,2.91],null,[11.16,5.42,Math.PI/2,2.02]);
  barLights(f, 17.4, [3.2, 8.8]);
}

// A continuous public aisle between the serving line and the south windows.
// Keep the counters distinct from the offset service rooms behind them.
function kitchen(f, stations, floor) {
  along(f, 30, [[1.6, 7.4], [10.4, 11.5]]);
  across(f, 7.2, [[30, 34.5], [37.2, 45.3], [48, 54], [56.8, 62]]);
  along(f, 42, [[1.6, 7.2]]);
  along(f, 51.6, [[0, 7.2]]);
  along(f, 62, [[0, 11.5]]);
  across(f, 11.5, [[30, 30.65], [60.55, 62]]);
  f.props.push(['cabinet', 35.6, 2.4, 9, .85], ['counter', 36.5, 4.9, 4.7, 1.1],
    ['cabinet', 46.8, 1, 7.7, .92], ['counter', 46.5, 4.6, 4.8, 1],
    ['shelf', 60.9, 3.5, 5.4, .9, 90], ['counter', 56.6, 3.5, 4, 1.16]);
  for (const [i, [zh, en]] of stations.entries()) {
    const x = 34.2 + i * 7.6;
    f.props.push(['counter', x, 11, 6.9, 1.15]);
    servingPass(f, i, floor);
    if (zh) f.poi.push([x, 13, zh, en]);
  }
  // The eastern secondary stair is on the kitchen side of the perimeter.
  along(f, 62, [[11.5, 12]]);
  along(f, 71.8, [[1, 8.5], [11.5, 12]]);
  across(f, 12, [[62, 65], [69.8, 71.8]]);
  across(f, 4.7, [[62, 64.6], [67.6, 71.8]]);
  f.props.push(['cabinet', 68.5, 2, 4, .8], ['plant', 63.2, 10.7, .86, .86]);
  barLights(f, 14, [32, 39, 46, 53, 60], 5.2);
}

// A dark serving wall contrasts with a white-lit aisle. Section through each
// window, from bottom to top: toe kick, cabinet, tray well, guard, menu, hood.
function servingPass(f, i, floor) {
  const put = detail(f, f.props.length - 1);
  const colors = [0x769150, 0xbc6938, 0xe6c46c, 0x976145];
  put(0, 0, .063, 6.5, .87, .126, iron);
  put(0, 0, .51, 6.77, .95, .79, 0x343736);
  for (let j = -3; j <= 3; j++) put(.951*j, .486, .51, .919, .049, .72, 0x454849);
  put(0, 0, .924, 6.9, 1.15, .078, 0xd4d4cb, 5);
  put(0, .511, .853, 6.7, .04, .061, 0xfcd094, 4);
  hotCase(put,floor,i);
  put(-2.94, 0, 1.017, .57, .39, .12, 0x5c685d);
  put(-2.94, 0, 1.086, .59, .41, .02, white);
  put(2.79, 0, 1.107, .068, .09, .3, iron);
  put(2.79, 0, 1.34, .45, .074, .27, iron);
  put(2.79, .04, 1.34, .395, .012, .213, 0x507985, 4);
  for (const x of [-2.4, 0, 2.13]) put(x, .26, 1.254, .039, .039, .59, chrome, 5);
  put(-.125, .26, 1.35, 4.54, .023, .028, 0x99bcc2, 5);
  put(-.125, .14, 1.551, 4.65, .38, .047, chrome, 5);
  put(-.125, .14, 1.518, 4.58, .046, .024, amber, 4);
  put(0, -.074, (f.h+2.26)/2, 6.85, .97, f.h-2.26, iron);
  put(0, .431, 2.82, 6.86, .07, 1.14, 0x4a4543);
  put(0, .15, 2.236, 6.8, .61, .065, bronze, 3);
  put(0, .18, 2.194, 6.72, .058, .026, amber, 4);
  for (const j of [-1,0,1]) {
    const x=j*2.19;
    put(x, .485, 2.82, 2.035, .063, .882, 0x232d30);
    put(x-.761, .529, 2.82, .386, .026, .70, colors[(i+j+4)%4]);
    for (let k=0; k<3; ++k) put(x+.16, .527, 3.04-k*.18, [1.09,.84,.66][k],
      .025, k ? .035 : .056, k ? 0xb8b9ab : white, 4);
  }
}

function refectoryTable(f, index, i) {
  const put = detail(f, index), w = f.props[index][3];
  put(0, 0, .748, w, 1, .072, white);
  put(0, 0, .68, w-.23, .74, .07, 0xb6b9b5);
  for (const x of [-w*.35, w*.35]) {
    put(x, 0, .33, .092, .19, .66, chrome, 5);
    put(x, 0, .03, .098, .82, .06, 0x959f9e);
  }
  const tray = i%2 ? -.78 : .71;
  put(tray, -.132, .799, .61, .43, .033, 0x6d7770);
  put(tray-.093, -.132, .844, .29, .29, .069, 0xf6eee2);
  put(tray+.17, -.1, .879, .119, .119, .14, i%2 ? 0x834f40 : 0x63868f);
  put(0, .03, .854, .18, .14, .14, 0xd2ba94, 3);
  put(0, .03, .95, .106, .019, .074, white);
}
function diningSeat(f, index, green, color) {
  const put = detail(f, index);
  if (green) {
    // Upholstered banquettes in the open third-floor dining room.
    put(0, 0, .057, 3.08, .41, .114, 0x454c42);
    put(0, 0, .256, 3.24, .49, .3, 0x54674d);
    put(0, -.185, .66, 3.24, .135, .56, 0x748d63);
    for (let j = -1; j<=1; j++) put(j*1.08, .065, .438, 1.06, .38, .089, 0x7c966d);
  } else {
    for (let j = -1; j<=1; j++) {
      const x = j*1.04;
      for (const d of [-.204,.204]) put(x+d, 0, .209, .04, .38, .418, chrome, 5);
      put(x, 0, .442, .55, .47, .066, color);
      put(x, -.206, .642, .55, .062, .4, color);
    }
  }
}

function diningRow(f, y, xs, green = false) {
  for (const [i, x] of xs.entries()) {
    f.props.push(['table', x, y, 3.5, 1.03], ['bench', x, y - 1.05, 3.25, .52],
      ['bench', x, y + 1.05, 3.25, .52, 180]);
    refectoryTable(f, f.props.length - 3, i);
    diningSeat(f, f.props.length - 2, green, 0xd37c43);
    diningSeat(f, f.props.length - 1, false, green ? 0xe6e7db : 0xd37c43);
  }
  for (const x of xs) pendant(f, x, y, 3.5, .79, 0xfff8e6);
}

function makeWest(n, name, stations) {
  const shape = n === 1
    ? [[0, 0, 13, 23.5], [7.8, 23.5, 13, 25.7], [13, 1.6, 36, 20.5],
       [36, 0, 67, 20.5], [67, 1, 76, 20.5], [76, 1, 78, 8.8]]
    : [[0, 0, 13, 23.5], [13, 1, 20, 20.8], [20, 0, 28.6, 23.4],
       [28.6, 0, 36, 20.8], [36, 0, 67, 20.8], [67, 1, 78, 20.8],
       [7.8, 23.5, 13, 26.2], [20, 23.4, 28.6, 26.2], [40.5, 20.8, 78, 23.1]];
  const f = level(name, n === 2 ? 'inferred' : 'plan', shape,
    [[7.7, 9, 'lift'], [4.3, 8.2, 'stair'], [24.4, 12.3, 'stair'], [67.4, 9.8, 'stair']]);
  westHall(f, n !== 3, n !== 1);
  kitchen(f, stations,n);
  return f;
}

function westGround() {
  const f = makeWest(1, ['商店、餐厅与邮件中心', 'Retail, dining & mail'], [
    ['轻食', 'Light meals'], ['面档', 'Noodles'], ['烘焙坊', 'Rolling Pin'], ['取餐台', 'Pick-up']
  ]);
  retail(f, false);
  // These retain the south, north, west portal order of the campus scene.
  f.entries.push([16.5, 19.2], [16.5, 3], [1.4, 13.6]);
  f.poi.push([17, 10, '西楼大厅', 'West lobby'], [9.7, 16, '全家便利店', 'Family Mart'],
    [12.45, 5.35, '自助取款机', 'ATM'],
    [23.6, 3.2, '社区咖啡', 'Community Café'], [29, 15.1, '一层餐厅', 'Dining hall'],
    [68.4, 17.8, 'W1031 邮件中心', 'W1031 Mail Center']);
  f.props.push(['cafe', 25.6, 4.6, 6.1, .96, 180], ['cabinet', 10.4, 4.1, 1.65, .9, -90],
    ['plant', 14, 18.7, .84, .84], ['plant', 74.8, 19.3, .94, .94]);
  f.poi.push([73.13,8.5,'智能快递柜','Parcel lockers'],
    [55.38,14.68,'Pangleshu 餐档','Pangleshu']);
  // The espresso counter has a full-depth timber soffit. Fix a face to
  // each side rather than crossing it with a hanging directory.
  const cafe=f.props.find(p=>p[0]==='cafe'),i=f.poi.findIndex(p=>p[2]==='社区咖啡');
  // The back of the soffit opens onto the passage only beyond the stair
  // wall. Center the shorter return plaque on the exposed wood, leaving
  // 80 mm of trim at each end. Keep the full front header on the shop axis.
  const end=cafe[1]+cafe[3]/2,caption=f.poi[i].slice(2);
  f.signs=[[cafe[1],cafe[2]-.371,3.04,3.31,caption,0],
    [(westStairEnd+end)/2,cafe[2]+.371,2.88,end-westStairEnd-.16,caption,0]];
  f.omitSigns=[i,f.poi.length-1]; // Shared window already carries the pick-up sign.
  espresso(f, f.props.length-4);
  // The mail counter returns around the southeast of the service core.
  along(f, 64, [[12, 16]]);
  across(f, 16, [[64, 66.2], [69.1, 76]], 'glass');
  f.props.push(['cabinet', 75.2, 8.3, 9.3, 1, 90], ['counter', 71.4, 14.7, 4.6, .95]);
  parcelCounter(f);
  f.extra.push([10.89, 4.1, 1.15, .09, 1.58, 1.74, blue],
    [10.96, 4.1, 1.38, .08, .88, .57, ink], [11, 4.1, .95, .21, .72, .08, white],
    [74.72, 8.29, 1.025, .106, 9.15, 1.9, 0x39484c]);
  for (let j = 0; j < 12; j++) for (let i = 0; i < 4; i++) {
    f.extra.push([74.62, 4.11 + .76 * j, .34 + .46 * i, .12, .72, .43,
      j % 3 ? 0xc4d4d8 : 0x4b726e], [74.543, 4.4 + .76*j, .34+.46*i, .041, .056, .137, iron]);
  }
  diningRow(f, 18.55, [24.6, 30.2, 52.4, 58]);
  columns(f, 19.9, [12, 21, 35, 49, 63, 73]);
  f.anchors = {
    'npc:cctw-services': [71.4, 13.35],
    'npc:indoor_Community_Center_W_1008_0': [42, 9.3],
    'facility:cctw': [12, 4.1]
  };
  // Interactive chairs are separate from the static furniture.
  for (const [i, x] of [37.8, 42, 46.2].entries()) {
    f.props.push(['table', x, 18.45, 2.8, 1]);
    refectoryTable(f, f.props.length - 1, i);
    pendant(f, x, 18.45, 2.68, .79, 0xfff8e6);
    f.anchors['seat:cctw-' + (i * 2 + 1)] = [x - .68, 17.28];
    f.anchors['seat:cctw-' + (i * 2 + 2)] = [x + .68, 17.28];
  }
  return f;
}

function westSecond() {
  const f = makeWest(2, ['风味餐厅与纪念品店', 'Food stations & gift shop'], [
    ['西式餐点', 'Western'], ['铁板烧', 'Teppanyaki'], ['清真餐点', 'Halal'], ['沙拉台', 'Salad bar']
  ]);
  retail(f, true);
  f.poi.push([9.6, 16.5, '纪念品店', 'Gift shop'], [18, 13.8, '二层餐厅', 'Dining hall'],
    [70, 16, '东侧用餐区', 'East dining area']);
  f.props.push(['cabinet', 10.5, 25.5, 4, .66], ['exhibit', 5, 22.1, 5, 1.1],
    ['cafe', 14, 8.6, 2, 1], ['plant', 20.8, 21.8, .86, .86],
    ['sofa', 24.2, 25.1, 5.4, 1.06, 180], ['table', 24.2, 23.7, 3.2, .85],
    ['counter', 74.9, 7.1, 8.3, 1, 90], ['plant', 76.6, 14, .9, .9]);
  f.poi.push([73.15,6.74,'Harbour Deli 熟食档','Harbour Deli']);
  deliCounter(f);
  diningRow(f, 18, [17.4, 23, 28.6, 34.2, 39.8]);
  diningRow(f, 19.5, [45.4, 51, 56.6, 62.2, 67.8, 73.4]);
  columns(f, 20, [21, 30, 39, 43, 58.9, 64.8, 76.4]);
  return f;
}

function westThird() {
  const f = makeWest(3, ['开放餐厅与空中连廊', 'Open dining & skybridge'], [
    ['自选称重', 'Weigh & Pay'], [], ['现炒档', 'Wok'], ['快闪档口', 'Pop-up']
  ]);
  f.outline.push([78, 10.3, 84.25, 20.8]);
  f.bridge = [82.8, 15.5, east];
  f.poi.push([17.5, 14.3, 'W3001 开放餐厅', 'W3001 Open dining'],
    [8.2, 20, '临窗用餐区', 'Window seating'], [75.3, 15.4, '连廊西厅', 'Bridge lounge']);
  f.poi.push([41.8,13,'称重结算台','Weigh-and-Pay checkout']);
  f.headerPositions=f.poi.map(([x,y])=>y===13?[x,y,0,3.06]:null);
  diningRow(f, 16.8, [4.8, 11.4, 18, 24.6, 31.2, 37.8, 44.4, 51, 57.6, 64.2], true);
  diningRow(f, 21.15, [4.4, 23.9, 68, 74]);
  columns(f, 20, [12, 21, 30, 39, 48, 57, 62]);
  f.props.push(['table', 10.3, 23.9, 2.2, 1.3], ['sofa', 10.3, 25.5, 4.2, .87, 180],
    ['plant', 27.4, 24.3, .9, .9], ['cafe', 14.7, 3.2, 2.2, .91],
    ['cafe', 18.7, 3.2, 2.2, .91], ['table', 75, 4, 2.6, 1.2],
    ['table', 75, 8, 2.6, 1.2], ['plant', 77, 2.6, .83, .83]);
  bridgeLounge(f, false);
  // The terrace is walkable on one plane. Flush pavers trace the five bands
  // at the southern edge without placing raised geometry in the walking path.
  f.outdoor = [[40.5, 20.8, 55.7, 23.1]];
  across(f, 20.8, [[40.5, 46.5], [49.5, 55.7]], 'glass');
  for (let i = 0; i < 5; ++i) f.extra.push([48, 21.1 + .4 * i, .009,
    14.5, .387, .02, i%2 ? 0xb4b3ac : 0xc3bfb6]);
  return f;
}

// Both halves use the same bay spacing, grey-blue carpet and window rails.
// A clear central strip reaches the transition point without moving any POI.
function bridgeLounge(f, isEast) {
  const first = f.props.length;
  if (isEast) f.props.push(['sofa', 5.9, 31.2, 5.9, 1, 180],
    ['table', 6, 29.65, 3.4, .88], ['bench', 3, 23.5, 3.46, .95]);
  else f.props.push(['sofa', 77.7, 11.55, 4.2, 1.1],
    ['table', 77.7, 13.15, 2.8, .8], ['bench', 80.7, 19.6, 3.4, .88, 180]);
  const center = isEast ? 27.25 : 15.55, start = isEast ? 0 : 84.25;
  const put = local(f, start, center, isEast ? 0 : Math.PI);
  put(5.43, 0, .01, 10.84, 10.32, .022, 0x778b94);
  for (let j = 0; j < 8; ++j) {
    const x = .7+j*1.34;
    put(x, 0, .024, .028, 10.32, .011, 0x667e89);
    for (let i = 0; i < 6; ++i) {
      const y = (i-2.5)*1.52;
      put(x, y, .024, .89, .13, .01, (j+i)%3 ? 0x889aa0 : 0x657b86, 0, (j+i)%2 ? .37 : -.37);
    }
  }
  for (const sign of [-1,1]) {
    // Restrict frames to the enclosed bridge. Beyond the ends, the shared
    // lounge opens directly to dining and the theatre foyer respectively.
    put(3, sign*5.107, 3.97, 6, .195, .66, 0xe6e4da);
    put(3, sign*5.08, 2.71, 6, .086, .084, chrome, 5);
    for (const x of [.155,2.998,5.845]) put(x, sign*5.11, 1.98, .124, .127, 3.96, chrome, 5);
    for (let j=0; j<6; ++j) put(3, sign*(4.8-j*.18), 4.105, 6, .091, .39, 0xcab7a0, 3);
  }
  for(const x of [2.76,7.82]) {
    const mid = start + (isEast ? x : -x);
    for (const sign of [-1,1]) pendant(f, mid, center+sign*2.57, 3.57, .59, 0xfff8e6);
  }
  // The 2025 market photograph shows individually coloured lounge seats on
  // swivel pedestals. Keep their envelopes within the old sofa/bench banks.
  for (const id of [first,first+2]) {
    const chair = detail(f, id), w = f.props[id][3], count = w>5 ? 4 : w>4 ? 3 : 2;
    for (let i=0; i<count; i++) {
      const u = w*((i+.5)/count-.5), color = i%2 ? 0x96bb4f : 0x297494;
      chair(u, 0, .053, .61, .51, .057, chrome, 5);
      chair(u, 0, .232, .088, .088, .356, chrome, 5);
      chair(u, 0, .435, .836, .74, .166, color);
      chair(u, -.307, .726, .836, .145, .573, color);
      for (const side of [-1,1]) chair(u+side*.37, .061, .61, .103, .586, .208, color);
    }
  }
  const table = detail(f, first+1);
  for (const x of [-.711,.711]) {
    table(x, 0, .054, .55, .52, .067, chrome, 5);
    table(x, 0, .292, .067, .067, .456, chrome, 5);
    table(x, 0, .527, 1.115, .766, .053, white);
    table(x, 0, .58, .314, .225, .056, 0xb7664d, 0, x*.36);
  }
}

// The east wing has two gathering areas. One spans the north and south
// vestibules and the other runs along the glazed south wall under the theatre.
function makeEast(n, name) {
  const shape = n === 1
    ? [[6, 3, 10, 20.5], [10, 3, 49, 31.8], [49, 3, 69, 34.5], [69, 3, 74, 36.8]]
    : [[6, 1, 12.2, 23.5], [12.2, 1, 36.4, 32.5], [36.4, 4, 74, 32.5],
       [6, 23.5, 12.2, 32.5], [16, 32.5, 31.5, 35.4], [16, 35.4, 22, 38.2]];
  const f = level(name, n === 1 || n === 3 ? 'plan' : 'inferred', shape,
    [[49.7, 21.2, 'lift'], [54.1, 21.2, 'stair'], [69.8, 21.2, 'stair'], [7.65, 19.5, 'stair']]);
  // Central elevators and enclosed stairs on either side of the service spine.
  across(f, 13, [[48, 59.6], [62.2, 65], [67.5, 74]]);
  along(f, 48, [[13, 17], [20.5, 23.5]]);
  along(f, 56, [[13, 18], [20.3, 23.5]]);
  along(f, 64, [[13, 17.5], [19.9, 23.5]]);
  across(f, 23.5, [[48, 48.5], [51, 52.5], [55.8, 58.7], [61.4, 68], [71.5, 74]]);
  f.props.push(['cabinet', 52.2, 14, 5.7, .75], ['cabinet', 57, 16.1, 4.9, .85, -90],
    ['cabinet', 63.2, 15.4, 3.1, .78, 90], ['plant', 65.1, 22.3, .98, .98],
    ['cabinet', 72.9, 16.2, 4.8, .8, 90]);
  // West end stair and the open strip that leads from the foyer to the bridge.
  across(f, 13, [[6, 7], [9.4, n === 1 ? 10.3 : 12.2]]);
  if (n !== 4) columns(f, 23, [12.7, 36, 45]);
  f.props.push(['plant', 46.8, 14.5, .94, .94]);
  barLights(f, 11.7, [49, 56, 63, 70], 5.2);
  barLights(f, 25, [50, 57, 64, 71], 5.2);
  return f;
}

function northClasses(f, upstairs) {
  const a = upstairs ? 54 : 51.7, b = (a + 74) / 2;
  along(f, a, [[upstairs ? 4 : 3, 10]], 'glass');
  along(f, b, [[upstairs ? 4 : 3, 10]]);
  across(f, 10, [[a, a + 1], [a + 3.5, b + .9], [b + 3.4, 74]], 'glass');
  for (const start of [a, b]) {
    const x = start + (74 - b) / 2, y = upstairs ? 4.5 : 3.55;
    f.props.push(['screen', x, y, 5.6, .32], ['desk', x + 2.96, y + .9, 1.58, .85],
      ['study', x + .67, y + 2.37, 4.3, .92, 180], ['study', x + .67, y + 4.25, 4.3, .92, 180]);
    f.poi.push([start + 1.7, 7.9, '教室', 'Classroom']);
  }
}

function performanceCafe(f) {
  along(f, 10.3, [[3, 17.45]]);
  along(f, 26.4, [[3, 23.5]]);
  across(f, 23.5, [[10.3, 17.4], [20.3, 26.4]], 'glass');
  across(f, 16.2, [[23.1, 26.4]]);
  along(f, 23.1, [[16.2, 18.6], [21.3, 23.5]]);
  f.props.push(['stage', 24, 10.2, 8.4, 3.6, 90], ['screen', 26.05, 10.2, 6.7, .26, 90],
    ['cafe', 20.75, 19, 6, 1.12, 90], ['cabinet', 24.76, 17, 2.2, .84],
    ['cabinet', 24.76, 22.7, 2.2, .8], ['plant', 12.4, 4.2, .92, .92],
    ['sofa', 11.4, 12.2, 5.8, 1, -90], ['bench', 12.8, 22.23, 3.7, .8, 180]);
  for (const [x, y] of [[15, 7.3], [18.65, 6.3], [15.6, 12.8], [19.3, 11.2], [14, 17.6], [17.2, 19.7]]) {
    f.props.push(['table', x, y, 1.48, 1.08], ['seat', x - 1.2, y, .57, .58, -90]);
    cafeTable(f);
  }
  f.poi.push([18.55, 16, '表演咖啡厅', 'Performance Café'], [21, 9.5, '小舞台', 'Café stage']);
  const stage = f.props.findIndex(p=>p[0] === 'stage');
  cafeStage(f, stage);
  espresso(f, stage+2);
}

// The performance café has a black lighting grid, a floor-level projection
// screen and square acoustic panels. Keep every stage prop on the platform.
function cafeStage(f, index) {
  const put = detail(f, index), back = detail(f, index+1);
  put(0, 0, .181, 8.398, 3.59, .362, 0x2e2522, 3);
  put(0, 0, .389, 8.4, 3.6, .057, 0x453a35, 3);
  put(0, 1.796, .282, 8.29, .023, .038, amber, 4);
  back(0, -.097, 2.15, 8.36, .087, 4.3, iron);
  for (let i=-4; i<=4; i++) for (let j=0;j<4;j++) {
    if (Math.abs(i)<3 && j<3) continue;
    back(i*.921, -.034, .526+j*1.06, .891, .059, 1.037, 0x704e36, 3);
  }
  back(0, .007, 1.822, 5.09, .145, 2.924, 0x151718);
  back(0, .085, 1.822, 4.94, .024, 2.773, 0x37667b, 8);
  // Solid ceiling, two parallel lighting bars and alternating spot housings.
  put(0, .29, 4.124, 8.51, 4.28, .352, 0x212323);
  for (let j=0; j<9; j++) put((j-4)*.932, .29, 3.85, .08, 4.16, .201, iron);
  for (const v of [-.48,1.64]) {
    put(0, v, 3.71, 8.33, .094, .113, chrome, 5);
    for (let j=0;j<5;j++) {
      const x = (j-2)*1.572;
      put(x, v, 3.53, .097, .091, .29, iron);
      put(x, v, 3.341, .287, .307, .248, 0x181a1d);
      put(x, v, 3.199, .216, .229, .046, j%2 ? 0xc7d8f3 : amber, 4);
    }
  }
  // Digital piano, small bench, stage monitor and microphone stand.
  put(-2.8, -.38, 1.123, 1.54, .631, .23, iron);
  for (const x of [-3.42,-2.18]) put(x, -.38, .722, .106, .577, .616, iron);
  put(-2.8, -.007, 1.123, 1.402, .202, .068, white);
  for (let j=0; j<25; j++) put(-3.463+.055*j, -.042, 1.182, .025, .123, .05, iron);
  put(-2.8, .675, .846, .714, .354, .104, iron);
  for(const x of [-3.076,-2.524]) put(x, .675, .611, .068, .28, .409, iron);
  put(2.98, 1.105, .592, .82, .513, .358, iron, 0, .12);
  put(.36, .826, .441, .397, .397, .051, iron);
  put(.36, .826, 1.188, .036, .036, 1.46, iron);
  put(.36, .826, 1.92, .064, .22, .064, 0x5a6264);
  for(let i=0;i<22;i++) put((i-10.5)*.424, 3.13, 4.124, .176, 1.396, .352, bronze, 3);
}
function cafeTable(f) {
  const put = detail(f, f.props.length-2);
  put(0, 0, .026, .65, .53, .053, iron);
  put(0, 0, .377, .089, .089, .738, iron);
  put(0, 0, .751, 1.462, 1.06, .077, timber, 3);
  put(-.31, .23, .804, .232, .232, .032, white);
  put(-.31, .23, .874, .128, .128, .124, white);
  put(-.31, .23, .941, .095, .095, .012, 0x673b27);
  put(.21, -.19, .813, .31, .235, .048, 0x536a67, 0, .28);
  put(0, 0, 3.793, .023, .023, 1.014, iron);
  put(0, 0, 3.273, .33, .33, .132, bronze, 3);
  put(0, 0, 3.169, .583, .583, .14, 0xb38352, 3, Math.PI/4);
  put(0, 0, 3.083, .543, .543, .045, amber, 4, Math.PI/4);
}
function espresso(f, index) {
  const put = detail(f, index), width=f.props[index][3];
  put(0, 0, .475, width-.095, .86, .95, 0x675347, 3);
  for(let i=0;i<25;i++) put((i-12)*.233, .432, .487, .085, .056, .904, timber, 3);
  put(0, 0, .982, width, .95, .085, 0xe2ddcc);
  put(-1.535, 0, 1.287, 1.292, .602, .532, 0x3f4746);
  put(-1.535, .304, 1.29, 1.168, .042, .396, chrome, 5);
  for (let i=0;i<6;i++) {
    put(-2+i*.176, .057, 1.611, .119, .13, .121, white);
    put(1.35+i*.193, .02, 1.171, .145, .145, .312, i%2 ? white : 0xb88d5b);
  }
  put(.39, 0, 1.174, .123, .136, .332, iron);
  put(.39, 0, 1.368, .51, .087, .312, iron);
  put(.39, .047, 1.368, .453, .017, .24, 0x368391, 4);
  put(0, 0, (f.h+2.52)/2, width, .65, f.h-2.52, 0x514039, 3);
  put(0, 0, 2.491, width-.083, .088, .071, amber, 4);
}

function eastGround() {
  const f = makeEast(1, ['表演咖啡厅与学生服务', 'Performance Café & student services']);
  performanceCafe(f);
  northClasses(f, false);
  f.entries.push([40.4, 30.5], [39.7, 4.4]);
  // Double vestibules on the north/south axis, with a continuous route west.
  for (const [a, b] of [[3, 7], [27.8, 31.8]]) {
    for (const x of [36.6, 44.6]) along(f, x, [[a, b]], 'glass');
    across(f, a === 3 ? b : a, [[36.6, 38.8], [42.4, 44.6]], 'glass');
  }
  // Alumni outreach and its return of smaller offices.
  along(f, 36.6, [[3, 8.7], [12, 23.5]], 'glass');
  across(f, 23.5, [[26.4, 29.5], [32, 36.6]], 'glass');
  along(f, 31, [[3, 6.8], [9.3, 14], [16.6, 20.1]]);
  across(f, 10.4, [[26.4, 31]]);
  across(f, 17.7, [[26.4, 31]]);
  f.props.push(['desk', 28.8, 4.1, 2.5, 1.2], ['table', 28.1, 13.1, 2.16, 1.34],
    ['cabinet', 28.7, 18.5, 3.6, .76], ['counter', 33.1, 12.7, 6.95, 1.08, -90],
    ['exhibit', 33.65, 5.2, 3.68, 1], ['sofa', 34, 22, 3.6, 1.1, 180]);
  f.headerPositions=[];
  f.headerPositions[f.poi.length]=[34.3,11.2,Math.PI/2,2.92];
  f.poi.push([34.3, 11.2, '校友联络处', 'Alumni outreach']);
  // Open seating and art in the long hall. Retain the old activity NPCs.
  f.props.push(['art', 14.6, 24, 5.5, .38], ['art', 23.6, 24, 4, .38],
    ['art', 28, 24, 2.36, .38], ['counter', 45.8, 18.7, 5.75, 1.17, 90],
    ['plant', 47.1, 29.7, .84, .84], ['bench', 49.8, 5.4, 3.3, .96, 90]);
  for (const x of [14, 22.9, 31.8]) f.props.push(
    ['sofa', x, 30.6, 4.8, 1.08, 180], ['table', x, 29.1, 2.36, .85],
    ['lounge', x - 2.5, 28.8, 1.33, 1.27, -90]);
  columns(f, 30.95, [18.5, 27.3, 35.65, 45.5]);
  barLights(f, 26.1, [14, 21, 28, 35], 5.5);
  f.anchors = {
    'npc:ccte-reception': [47, 18.8],
    'npc:indoor_Community_Center_E_1170_1': [21.8, 25.5]
  };
  f.headerPositions[f.poi.length]=[44.1,18.7,Math.PI/2,2.91];
  f.poi.push([44.1, 18.7, '一站式服务', 'One-stop services'], [18.7, 28.4, '南侧休息区', 'South lounge'],
    [26, 25.5, '展廊', 'Gallery'], [53.8, 28.4, 'E1019 职业发展中心', 'E1019 Career Services']);
  // Offices wrap an open desk area at the southeast corner.
  across(f, 26, [[49, 52], [55, 64.5], [67.5, 74]], 'glass');
  along(f, 49, [[26, 31.8]]);
  for (const x of [53, 57, 61, 65, 69]) {
    along(f, x, [[30, 34.5]]);
    across(f, 30, [[x - 4, x - 2.4]], 'glass');
    f.props.push(['desk', x - 2.16, 33.15, 2.45, 1.07, 180]);
  }
  f.props.push(['printer', 62.8, 27, 1.13, .93], ['table', 71.45, 33, 3.7, 1.6, 90],
    ['cabinet', 71.5, 36.1, 3.5, .65], ['desk', 57.7, 27.14, 2.9, 1.03]);
  f.poi.push([62.8, 28.4, 'E1019D 打印点', 'E1019D ePrint'],
    [70.7, 28.5, '办公用品领取', 'Office supplies']);
  numberedRooms(f,false);
  serviceCounter(f,45.8,18.7,0x1c5678);
  serviceCounter(f,33.1,12.7,0x7e5e40);
  return f;
}

// E2120 and E3110 are two levels of the same theatre. The north stage and
// six lower rows can also be seen from the rear doors through the cut slab.
const theatreHeight = 4.3;
function theatre(f, balcony) {
  f.blocks = [];
  along(f, 12.2, balcony ? [[1, 24]] : [[1, 10], [12.8, 24]]);
  along(f, 36.4, balcony ? [[1, 24]] : [[1, 10], [12.8, 24]]);
  across(f, 24, balcony ? [[12.2, 16.7], [19.4, 29.1], [31.8, 36.4]] : [[12.2, 36.4]]);
  if (balcony) {
    f.voids.push([13.1, 1.45, 35.5, 18.6]);
    f.poi.push([24.25, 22.9, 'E3110 剧场 · 后排', 'E3110 Theatre · rear seating']);
    (f.headerPositions??=[])[f.poi.length-1]=[24.25,22.9,0,2.43];
  } else {
    f.h = theatreHeight;
    f.poi.push([24.25, 11.1, 'E2120 剧场 · 舞台前区', 'E2120 Theatre · stalls']);
    f.blocks.push([14, 2.2, 34.6, 10]);
    // Solid underside of the upper seats. The cross aisle runs behind row 6.
    f.blocks.push([12.2, 20.6, 36.4, 24]);
    f.extra.push([24.3, 22.3, f.h / 2, 24.18, 3.4, f.h, ink]);
    for (let i = 0; i < 22; i++) f.extra.push([13 + i * 1.08, 20.57, 2.1, .46, .12, 4.2, timber]);
  }
  const z = balcony ? -theatreHeight : 0, roof = z + theatreHeight*2;
  const put = local(f, 24.3, 0);
  // The foyer and curtain wall remain bright. Give the auditorium a separate
  // black inner lining from the lower-level stage to the acoustic ceiling.
  put(0, 1.64, z+theatreHeight*1.5, 22.18, .32, theatreHeight, 0x191b21);
  put(0, balcony ? 1.64 : 1.175, z+theatreHeight*.5, 22.18, .21, theatreHeight, 0x191b21);
  put(0, 6.1, z+.341, 20.6, 7.8, .682, 0x312827, 3);
  put(0, 6.1, z+.71, 20.6, 7.8, .063, 0xba8a5c, 3);
  put(0, 9.99, z+.586, 20.56, .054, .033, amber, 4);
  put(0, 2.34, z+3.52, 18.74, .8, 5.64, 0x19191f);
  put(0, 2.78, z+3.52, 11.06, .126, 4.5, 0x363235);
  put(0, 2.85, z+3.52, 10.8, .046, 4.25, 0x225377, 9);
  for (const side of [-1,1]) {
    const edge = side*11.04;
    // On the lower level the side portals remain open to both cross aisles.
    if (!balcony) put(edge, 10.02, z+theatreHeight*1.5, .102, 16.8, theatreHeight, 0x543f36, 3);
    else put(edge, 10.02, z+theatreHeight*.5, .102, 16.8, theatreHeight, 0x543f36, 3);
    const wallX = side*11.91;
    for (const [a,b] of (balcony ? [[1.28,23.84]] : [[1.28,9.94],[12.86,20.6]])) {
      const n = Math.ceil((b-a)/.87);
      put(wallX, (a+b)/2, 2.14, .145, b-a, 4.28, 0x583e2b, 3);
      for (let i=0;i<n;i++) {
        const y=a+(b-a)*(i+.5)/n;
        put(wallX-side*.083, y, 2.2, .055, (b-a)/n-.032, 4.15, i%2 ? 0xb27d4e : 0xbb885d, 3);
      }
      put(wallX-side*.118, (a+b)/2, .236, .034, b-a, .052, amber, 4);
    }
    // Black side drapes with stepped folds frame the screen and lectern.
    for (let i=0; i<14; i++) put(side*(9.41+.14*(i%2)), 2.83+i*.448,
      z+3.78, 1.28, .457, 6.1, i%2 ? 0x2c282e : 0x1f1f27);
    put(side*9.36, 5.76, z+7.46, 1.18, 6.53, 1.28, iron);
    // Low monitor speaker on the front edge of the platform.
    put(side*6.68, 9.32, z+.946, 1.04, .57, .42, iron, 0, -.13*side);
  }
  put(-5.25, 8.55, z+.79, 1.17, .67, .10, iron);
  put(-5.25, 8.55, z+1.32, .96, .48, 1.04, bronze, 3);
  put(-5.25, 8.55, z+1.88, 1.16, .62, .1, timber, 3);
  put(-5.25, 8.806, z+1.392, .75, .035, .44, blue);
  put(-5.52, 8.5, z+2.134, .032, .032, .42, iron);
  put(-5.52, 8.47, z+2.34, .059, .17, .059, iron);
  theatreSeats(f, balcony, z);
  canopy(f, roof);
  if (balcony) {
    // Projection-booth glazing above the rear aisle, clear of the two doors.
    put(0, 23.854, 2.23, 9.02, .128, 3.9, 0x232529);
    for (let j=-2;j<=2;j++) put(j*1.735, 23.768, 2.4, 1.63, .06, 1.19, 0x4a5a66, 5);
    put(0, 23.745, 1.66, 9.06, .18, .105, timber, 3);
  }
}

function theatreSeats(f, balcony, z) {
  // Ten rows of thirty-two with two coarse collision banks. A continuous
  // charcoal riser supports each row, including the lower tier seen from 3F.
  const fabric = [0x73777b,0xb39d85,0x6c7482,0x435780,0x918d89,0x6d6b68,0x465779];
  for (const x of [18.55, 30.05]) {
    f.blocks.push([x-4.38, balcony ? 19.05 : 12.44, x+4.38, balcony ? 22.35 : 18.02]);
    const put = local(f, x, 0);
    for (let i=0; i<(balcony ? 10 : 6); i++) {
      const low = i<6, base = low ? z : 0, step = low ? i*.36 : (i-6)*.14;
      const y = low ? 12.87+.94*i : 19.45+.83*(i-6);
      const high = step+.354;
      put(0, y, base+high/2, 8.76, .807, high, 0x383339, 3);
      for (const side of [-1,1]) put(side*4.38, y, base+high-.114, .027, .36, .048, amber, 4);
      for (let j=0; j<16; j++) {
        const u = (j-7.5)*.545, tone = fabric[(j*11+i*17+(x<20?2:0))%fabric.length];
        put(u, y-.024, base+high+.066, .493, .494, .136, tone);
        put(u, y+.254, base+high+.362, .493, .176, .726, tone);
      }
    }
  }
}

function canopy(f, roof) {
  // Low-relief coffers with alternating diagonal ribs, two light tracks and
  // a central black service slot. Re-use both elevations of the same shell.
  const put = local(f, 24.3, 0);
  put(0, 10.01, roof-.204, 22.12, 16.87, .397, 0x63452c, 3);
  for (const side of [-1,1]) {
    for (let row=0;row<7;row++) for (let col=0;col<4;col++) {
      const x = side*(2.04+2.52*col), y = 2.86+row*2.39;
      const odd = (row+col)%2;
      put(x, y, roof-.474, 2.48, 2.35, .16, odd ? 0xc08954 : 0xb07a45, 3);
      put(x, y, roof-.6, 3.37, .084, .112, 0xe3b273, 3, side*(odd ? .75 : -.75));
      put(x, y+1.15, roof-.57, 2.34, .069, .053, amber, 4);
    }
  }
  put(0, 10.01, roof-.536, 1.46, 16.87, .28, 0x191a1e);
  for (let i=0;i<9;i++) for (const side of [-1,1]) {
    const x=side*.316, y=2.66+i*1.84;
    put(x, y, roof-.837, .326, .362, .34, iron);
    put(x, y, roof-1.025, .214, .214, .042, i%3 ? amber : 0xfffaf0, 4);
  }
}

function foyer(f) {
  f.props.push(['plant', 11.1, 22, .92, .92], ['art', 21.9, 24.3, 3.8, .33],
    ['art', 26.7, 24.3, 3.8, .33], ['sofa', 38.6, 30.9, 4.9, 1.16, 180],
    ['table', 38.6, 29.15, 3.2, .88], ['bench', 46.8, 29.35, 3.7, .91, 90]);
  barLights(f, 26.2, [15, 22, 29, 36, 43], 5);
  // Projecting south bays in the foyer visible in the architect's third floor.
  along(f, 22, [[31, 35.4]]);
  along(f, 27, [[31, 35.4]]);
  across(f, 31, [[16, 18], [20.4, 23.45], [25.8, 28.1], [30.27, 31.5]], 'glass');
  f.props.push(['table', 19.1, 34.6, 3.46, 1.64, 90],
    ['desk', 24.4, 34.5, 3.14, .96, 180], ['desk', 29.2, 34.5, 3.14, .96, 180]);
}

function eastSecond() {
  const f = makeEast(2, ['剧场前区与艺术空间', 'Theatre stalls & arts spaces']);
  theatre(f, false);
  foyer(f);
  // Room sequence and practice-room allocation are interpretive on this level.
  f.props.push(['screen', 9.2, 1.75, 4.3, .4], ['cabinet', 6.7, 4.7, 2.36, .75, -90],
    ['table', 9.5, 5.8, 2.1, .91], ['sofa', 9.35, 8.23, 3.08, 1.09, 180]);
  f.poi.push([9.4, 4.1, '游戏休息室', 'Games lounge']);
  across(f, 10, [[42, 45.5], [48, 56.5], [59, 69.8], [72, 74]], 'glass');
  for (const x of [42, 51, 61]) along(f, x, [[4, 10]]);
  f.props.push(['screen', 46.6, 4.56, 5, .36], ['desk', 46.6, 6.3, 4, 1],
    ['cabinet', 52.4, 6.8, 3.5, 1, -90], ['table', 56.6, 6.7, 3.72, 1.4],
    ['counter', 65, 7.1, 5.15, 1.41], ['screen', 65, 4.55, 4.5, .37],
    ['art', 72, 4.7, 2.48, .55], ['lounge', 70.58, 6.82, 1.53, 1.48]);
  f.poi.push([46.6, 8.45, '排练室', 'Rehearsal room'], [68.8, 8.3, '录音室', 'Recording studio']);
  across(f, 26, [[51, 53], [55, 60.4], [62.6, 68], [70.5, 74]]);
  for (const x of [51, 58.6, 66.2]) {
    along(f, x, [[26, 32.5]]);
    f.props.push(['cabinet', x + 1.1, 30.3, 3, .77, -90], ['desk', x + 3.75, 30.7, 3.48, 1.1, 180],
      ['seat', x + 3.75, 29.4, .82, .7], ['art', x + 6.9, 28.3, 3.1, .39, 90]);
  }
  f.poi.push([62.9, 27.6, '练习室', 'Practice rooms'], [41.2, 17.1, '剧场侧厅', 'Theatre foyer']);
  f.props.push(['exhibit', 44.98, 16.8, 5, 1.1, 90], ['bench', 38.3, 19, 4.1, 1, -90],
    ['art', 37, 7, 3.65, .33, -90], ['sofa', 10, 31, 5, .94, 180],
    ['table', 10.4, 29.2, 2.8, .88], ['plant', 7.3, 25.8, .8, .8]);
  musicRooms(f);
  gamesRoom(f);
  return f;
}

function eastThird() {
  const f = makeEast(3, ['剧场后排、连廊与社团', 'Theatre balcony, bridge & clubs']);
  theatre(f, true);
  foyer(f);
  northClasses(f, true);
  f.outline.push([0, 22, 6, 32.5]);
  f.bridge = [1.45, 27.3, west];
  f.poi.push([9.2, 27.2, '连廊东厅', 'Bridge lounge'], [19.1, 32.1, '小会议室', 'Meeting room']);
  bridgeLounge(f, true);
  f.props.push(['plant', 11.65, 31, .85, .85],
    ['table', 51.3, 7.8, 2.9, 1.7], ['plant', 47.4, 5.6, .93, .93]);
  // Open stair well alongside the eastern wall of the theatre.
  f.voids.push([37.4, 9, 43.9, 21.85]);
  f.extra.push([43.84, 15.4, .62, .12, 12.8, 1.24, blue]);
  for (let i = 0; i < 21; i++) {
    const dz = theatreHeight / 21, y = 9.46 + .58 * i;
    const h = (i+1)*dz;
    f.extra.push([42, y, -theatreHeight + h/2, 2.9, .58, h, white],
      [40.52, y, -theatreHeight + h+.41, .143, .58, 1.14, blue]);
  }
  // Four studios along the southeast glass line, each with its own entrance.
  for (const [i, x] of [48, 54.5, 61, 67.5].entries()) {
    along(f, x, [[26, 32.5]]);
    across(f, 26, [[x, x + 2.1], [x + 4.5, x + 6.5]], 'glass');
    f.props.push([i % 2 ? 'study' : 'table', x + 3.2, 30.35, 3.2, 1.3, 180],
      [i % 2 ? 'shelf' : 'cabinet', x + .8, 29.7, 3.62, .81, -90]);
    if (i % 2 === 0) f.poi.push([x + 3.4, 27.9, '社团活动室', 'Student association rooms']);
  }
  numberedRooms(f,true);
  return f;
}

// Only the public fronts of the fourth-floor services are shown. The listed
// room numbers do not give enough information to reconstruct private suites.
function eastFourth() {
  const f = makeEast(4, ['学生事务、校医务室与心理咨询', 'Student services, clinic & wellness']);
  // Leave the high roof of the auditorium outside the walkable footprint.
  f.outline[1] = [12.2, 24, 36.4, 32.5];
  f.blocks = [];
  function officeFront(x1, x2, y1, y2, doorY, doors) {
    f.blocks.push([x1, y1, x2, y2]);
    f.extra.push([(x1 + x2) / 2, (y1 + y2) / 2, f.h / 2, x2 - x1, y2 - y1, f.h, 0xdfded3]);
    for (const x of doors) f.extra.push([x, doorY, 1.12, 1.42, .09, 2.24, timber],
      [x, doorY, 1.49, .82, .12, .57, ink]);
  }
  officeFront(50, 74, 4, 9.6, 9.6, [52.4, 58, 64.2, 70.7]);
  officeFront(53, 74, 28, 32.5, 28, [55.5, 61.5, 67.2, 71.4]);
  officeFront(6, 12.2, 1, 8.8, 8.8, [8.5]);
  across(f, 12.8, [[36.4, 39.5], [42.5, 48]], 'glass');
  across(f, 24, [[36.4, 39], [42, 45.9]], 'glass');
  along(f, 45.9, [[17, 24]], 'glass');
  f.props.push(['counter', 40.7, 6.2, 6.7, 1.16], ['bench', 48.4, 7.75, 4, .86, 90],
    ['plant', 37.3, 11.3, .82, .82], ['plant', 47.3, 23, .83, .83],
    ['counter', 38.4, 18.4, 5.4, 1.08, -90], ['sofa', 44.8, 19.7, 4.12, 1.1, 90],
    ['printer', 44.9, 14.3, 1.2, .95], ['cabinet', 37.1, 21.9, 1.1, 1.23],
    ['counter', 48, 29.8, 6.5, 1.1, 180], ['plant', 52.2, 30.45, .88, .88]);
  f.poi.push([40.6, 8.35, 'E4110 学生体验办公室', 'E4110 Student Experience'],
    [53.2, 11.2, 'E4100 中国学生服务', 'E4100 Chinese Student Services'],
    [61.3, 11.2, 'E4112 / 4113 全球教育', 'E4112 / 4113 Global Education'],
    [40.55, 18.4, 'E4111 / 4121 国际学生服务', 'E4111 / 4121 International Student Services'],
    [44.6, 15.65, 'E4132 打印点', 'E4132 ePrint'],
    [63.8, 26.5, 'E4126 个案管理', 'E4126 Case Management']);
  f.headerPositions=[];
  f.headerPositions[2]=[61.3,11.2,0,2.97];
  f.headerPositions[f.poi.length-1]=[63.8,26.5,0,2.82];
  across(f, 30.6, [[16, 21.8], [25, 31.5]], 'glass');
  along(f, 31.5, [[24, 25.5], [29, 32.5]], 'glass');
  f.props.push(['counter', 22.8, 32.75, 7.5, 1.14, 180], ['cabinet', 19.2, 37.3, 4.63, .93],
    ['plant', 30.25, 34, .94, .94], ['sofa', 29.9, 28, 3.1, 1, 90],
    ['bench', 18.2, 25.15, 5.9, .93], ['art', 24, 24.5, 5, .47],
    ['bench', 12.6, 31.45, 4.4, .78, 180], ['counter', 11.2, 19.4, 5, .9, 90],
    ['sofa', 7.1, 26.8, 4.23, 1.08, -90], ['plant', 11.2, 23.5, .92, .92]);
  f.poi.push([23.6, 28.9, 'E4200 校医务室接待', 'E4200 Campus Clinic reception'],
    [9.2, 21.8, 'E4300 心理咨询与健康服务', 'E4300 Counseling & Wellness']);
  barLights(f, 27.1, [11, 18, 25, 32, 39, 46], 4.85);
  f.poi.push([70.7,11.22,'E4115 学生行为事务','E4115 Student Conduct']);
  serviceCounter(f,40.7,6.2,0x24546c);
  serviceCounter(f,38.4,18.4,0x3c6e68);
  serviceCounter(f,48,29.8,0x24546c);
  serviceCounter(f,22.8,32.75,0x41786c);
  serviceCounter(f,11.2,19.4,0x646c91);
  return f;
}

export const community119 = [
  {
    id: east, code: 'CCTE', name: ['社区中心东楼', 'Community Center East'],
    floors: [eastGround(), eastSecond(), eastThird(), eastFourth()]
  },
  {
    id: west, code: 'CCTW', name: ['社区中心西楼', 'Community Center West'],
    floors: [westGround(), westSecond(), westThird()]
  }
];

// Add stands to freestanding screens and art. The stepped plinth underneath
// upholstered seats is set back from the face to produce a small shadow line.
for (const {floors} of community119) for (const f of floors) {
  for (const [i,[kind,x,y,w,d,deg=0]] of f.props.entries()) {
    if (f.customProps.includes(i)) continue;
    const put = local(f, x, y, deg*Math.PI/180);
    if (kind === 'screen' || kind === 'art' || kind === 'exhibit') {
      const bottom = kind === 'exhibit' ? .82 : 0;
      const height = (kind === 'exhibit' ? 1.6 : 1.85)-bottom;
      for(const side of [-1,1]) put(side*w*.32, -.056, bottom+height/2, .064, .064, height, iron);
      if(!bottom) put(0, 0, .047, w*.82, d*.93, .094, iron);
    } else if (kind === 'bench' || kind === 'sofa' || kind === 'lounge') {
      put(0, 0, .048, w*.87, d*.83, .096, 0x44413d);
    }
  }
}

// Fronts of student service offices. Each desk has a lower writing surface,
// recessed plinth, literature racks and a screen facing the staff member.
function serviceCounter(f,x,y,color) {
  const put=fit(f,'counter',x,y);
  const width=f.props[f.customProps.at(-1)][3];
  const split=width*.26;
  put(0,0,.058,width-.22,.69,.116,iron);
  put(0,0,.421,width-.08,.82,.63,color);
  put(0,0,.748,width,.89,.061,white);
  put(-width*.13,0,.857,width-split,.81,.177,timber,3);
  put(-width*.13,0,.971,width-split,.874,.065,white);
  for(let i=-2;i<=2;i++) put(i*width*.185,.415,.438,width*.177,.027,.475,color);
  put(0,.419,.663,width-.11,.056,.047,0xfce2b8,4);
  put(-.56,-.024,1.171,.083,.09,.35,iron);
  put(-.56,-.024,1.384,.775,.081,.451,iron);
  put(-.56,-.071,1.384,.728,.018,.396,blue,9);
  put(width*.343,-.021,.802,.48,.338,.044,0x91a4b7);
  put(width*.343,-.021,.832,.401,.28,.017,white);
  put(width*.343,-.021,.848,.036,.23,.018,ink,0,.178);
  for(let i=0;i<3;i++){
    const u=-width*.45+i*.289;
    put(u,.081,1.168,.263,.118,.348,[white,0xc79d6a,0x739ba8][i]);
    put(u,.143,1.258,.193,.014,.027,color);
  }
  put(-width*.45+.289,.169,1.059,.936,.041,.132,chrome,5);
  put(-width*.45+.289,.08,1.023,.936,.211,.04,chrome,5);
  put(0,0,3.41,width-.075,.442,.181,color);
  put(0,0,3.299,width-.132,.329,.052,0xffefd3,4);
  for(const sign of [-1,1]) put(sign*width*.44,0,3.854,.031,.031,.892,chrome,5);
}

// Black upright keyboard in the existing desk footprint. Key arrangement
// describes the furniture only. The music stand has no printed score.
function keyboard(put, caseColor, width) {
  put(0,-.162,.499,1.634,.453,.998,caseColor);
  put(0,-.182,1.014,1.686,.5,.07,caseColor);
  put(0,.195,.738,1.641,.314,.085,caseColor);
  put(0,.201,.799,1.353,.254,.048,white);
  for(let i=0;i<36;i++) {
    const octave=Math.floor(i/5);
    put(-.643+(octave*7+[0,1,3,4,5][i%5])*.026,.148,.844,.015,.156,.044,iron);
  }
  for(const sign of [-1,1]) {
    put(sign*.769,.19,.36,.097,.144,.72,caseColor);
    put(sign*.769,.182,.805,.098,.356,.075,caseColor);
    put(sign*.063,.119,.071,.038,.16,.049,0xc6a65b,5);
    const u=sign*(width*.5-.403);
    put(u,0,.39,.728,.759,.78,caseColor);
    put(u,0,.8,.765,.782,.045,timber,3);
    put(u,-.064,.968,.217,.266,.296,ink);
    put(u,.069,.965,.156,.027,.165,0x42444c);
  }
  put(0,0,1.197,.85,.043,.415,caseColor);
  put(0,.03,1.22,.69,.025,.309,0xe9e1cc);
  put(0,.066,1.04,.88,.102,.044,bronze);
  put(0,.049,1.218,.013,.012,.309,0xb5ab9b);
}

function studioDisplay(put,width) {
  // A pair of channel displays with abstract level meters.
  put(0,0,.061,width-.19,.291,.122,iron);
  for(const side of [-1,1])put(side*width*.34,0,.73,.054,.087,1.4,iron);
  put(0,0,1.972,width,.14,1.812,0x212830);
  for (let i=0;i<24;i++) {
    const u=width*((i+.5)/24-.5),h=.232+.689*(.5+.5*Math.sin(i*.63+Math.cos(i*1.16)));
    put(u,.081,1.463+h/2,width*.03,.032,h,i%7===0 ? 0xdea561 : 0x50a6a5,4);
  }
  put(0,.08,1.377,width*.96,.027,.026,chrome);
  put(0,.08,2.644,width*.96,.027,.051,0x6990af,4);
}
function recordingConsole(f) {
  const put=fit(f,'counter',65,7.1);
  put(0,0,.058,4.62,1.055,.116,iron);
  put(0,0,.448,4.932,1.272,.672,0x343642);
  put(0,0,.797,5.143,1.389,.093,bronze,3);
  put(0,.109,.853,3.396,.937,.049,0x262c40);
  for(let i=0;i<16;i++) {
    const u=(i-7.5)*.206;
    put(u,.274,.886,.037,.464,.024,0x626874);
    put(u,.274+.154*Math.sin(i*3.4),.917,.123,.079,.052,white);
    put(u,-.042,.918,.118,.091,.086,[blue,ink,0xa35e43,ink][i%4]);
    put(u,-.22,.895,.092,.117,.043,i%5 ? 0x409b78 : 0xd9944f,4);
  }
  for(const side of [-1,1]){
    put(side*2.105,-.13,1.222,.514,.527,.769,iron);
    put(side*2.105,.145,1.109,.31,.045,.323,0x535b61,0,.09);
    put(side*2.105,.148,1.447,.143,.04,.13,0xd5b77e);
    put(side*.628,-.522,1.067,.071,.097,.46,iron);
    put(side*.628,-.522,1.447,1.212,.082,.728,iron);
    put(side*.628,-.478,1.447,1.151,.019,.662,blue,9);
  }
  studioDisplay(fit(f,'screen',65,4.55),4.47);
}

function musicRooms(f) {
  keyboard(fit(f,'desk',46.6,6.3),0x22242a,4);
  recordingConsole(f);
  // Distinct resonator baffles, felt panels and carpet islands. Avoid glazing
  // and preserve both end entries to the rehearsal and recording spaces.
  const put=local(f,0,0);
  for(const [x,w] of [[46.5,8.6],[56,9.6],[67.5,12.56]]) {
    put(x,7,.009,w,5.77,.022,0x655d5d,10);
    for(let i=0;i<5;i++) put(x,5.4+.735*i,4.102,w-.64,.367,.396,i%2?0x564f4c:0x887862);
    pendant(f,x,7.96,w*.58,.588,0xffedcc);
  }
  for(const x of [42.15,50.85,61.15])for(let j=0;j<5;j++){
    put(x,4.7+1.149*j,1.968,.145,.997,2.642,j%2?0x605855:0x56606e);
  }
  for (const [i,x] of [51,58.6,66.2].entries()) {
    keyboard(fit(f,'desk',x+3.75,30.7),[0x343534,0x252428,0x663c29][i],3.48);
    const stool=fit(f,'seat',x+3.75,29.4);
    for (const u of [-.31,.31])stool(u,0,.222,.074,.447,.444,0x242229);
    stool(0,0,.469,.81,.524,.11,0x44383a);
    put(x+3.8,29.24,.009,7.169,6.21,.021,[0x665d57,0x565f6d,0x635969][i],10);
    for(let j=0;j<6;j++) put(x+.157,26.6+j*1.025,1.96,.175,.789,2.55,j%2?0x6a6158:0x887962);
    for(let j=0;j<3;j++) put(x+3.8,27.46+j*1.76,4.126,5.948,.825,.354,0xb8aa97);
    pendant(f,x+3.74,30.28,3.28,.605,amber);
  }
}

function gamesRoom(f) {
  const tv=fit(f,'screen',9.2,1.75);
  tv(0,0,.669,4.29,.395,1.338,0x222a38);
  tv(0,0,1.88,4.26,.206,2.583,iron);
  tv(0,.106,1.88,4.065,.024,2.391,0x203a66,4);
  // A two-colour miniature cityscape, independent of any commercial title.
  for(let i=0;i<23;i++){
    const x=(i-11)*.171,h=.248+.735*(.5+.5*Math.sin(i*.813+Math.cos(i*2)));
    tv(x,.124,.748+h/2,.155,.018,h,i%4 ? 0x4594ae : 0x8bafe1,4);
  }
  tv(-.78,.126,2.36,.485,.028,.485,0xffb78e,4,Math.PI/4);
  tv(0,.124,.724,4.009,.028,.077,0x86b8dd,4);
  const put=fit(f,'table',9.5,5.8);
  put(0,0,.253,1.855,.724,.506,0x30363e);
  put(0,0,.535,2.062,.903,.066,timber,3);
  for (const s of [-1,1]){
    put(.584*s,0,.621,.364,.17,.115,iron);
    for (const t of [-1,1]){
      const x=.584*s+.139*t;
      put(x,.09,.617,.099,.19,.098,iron,0,-t*.25);
      put(x,.028,.692,.054,.054,.05,t>0?0xc36458:chrome);
    }
  }
  const room=local(f,9.2,6.3);
  room(0,0,.008,5.56,9.91,.02,0x455669,10);
  for (const s of [-1,1]) {
    room(2.68*s,0,4.14,.156,9.53,.32,ink);
    room(2.68*s,0,3.962,.108,9.43,.046,s>0?0x84b8dc:0xe69872,4);
  }
}

// The western retail corner shares its footprint across two floors. Grocery
// shelves, school bags and small ceramics use separate display systems.
function shopDisplay(f,first,gift) {
  const palette = gift ? [0x305584,0xf1e7ce,0x315575,0x8294a4] :
    [0xb9cf89,0xd37f53,0x5286a1,0xe6c871,0x774e41];
  const rack=(id,island)=>{
    const put=detail(f,id), [, , ,w,d]=f.props[id];
    const rows=island ? 3 : 4, max=rows*.458+.208;
    put(0,0,.09,w,d,.18,iron);
    put(0,island ? 0 : -d*.45,max*.5,w,.071,max,gift ? 0x173859 : 0xdce1d4);
    for(const side of [-1,1]) put(side*(w/2-.044),0,max*.5,.084,d,max,timber,3);
    put(0,0,max,w,d,.092,gift ? 0x1b4574 : 0x2f8b80);
    put(0,d*.47,max-.05,w-.08,.05,.026,0xfff9da,4);
    for(let j=0;j<rows;j++){
      const z=.18+j*.458;
      put(0,0,z,w,d,.052,white);
      for(const side of island?[-1,1]:[1]){
        put(0,side*d*.5,z+.009,w-.08,.033,.061,0x48545c,5);
        put(0,side*(d*.5+.019),z+.012,w-.11,.009,.03,0xf4e9ca);
        put(0,side*d*.412,z-.029,w-.1,.046,.015,0xfff6e4,4);
      }
      const count=Math.floor(w/(gift ? .584 : .493)),stride=(w-.154)/count;
      for(let k=0;k<count;k++){
        const color=palette[(j*7+k*3)%palette.length], u=(k+.5-count*.5)*stride;
        if(gift && j%2) {
          put(u,.056,z+.167,.311,.17,.298,color);
          for(const sign of [-1,1]) put(u+sign*.075,.056,z+.372,.019,.03,.129,bronze);
          put(u,.056,z+.427,.16,.03,.02,bronze);
          put(u,.143,z+.17,.134,.014,.077,k%2 ? white : blue);
        } else if(gift) {
          put(u,.067,z+.135,.192,.193,.221,color);
          put(u+.124,.067,z+.147,.072,.049,.111,color);
        } else {
          // Parcel seams and print live on a single shelf batch, with actual
          // bottle necks, cardboard folds and cap silhouettes in front.
          const v=island?0:.104,bottle=(k+2*j)%4===0;
          const h=bottle?.207:.193+((k+j)%3)*.057;
          put(u,v,z+.026+h/2,stride*.961,d*.64,h,color,14);
          if(bottle){
            for(const side of island?[-1,1]:[1])for(let b=-1;b<=1;b++){
              put(u+b*stride*.32,v+side*d*.25,z+h+.054,.082,.09,.069,color);
              put(u+b*stride*.32,v+side*d*.25,z+h+.097,.067,.079,.027,j%2?white:ink);
            }
          }else if((j+k)%2)put(u,v,z+h+.036,stride*.912,d*.51,.019,white);
          put(u-stride*.32,d*.5+.024,z,.119,.009,.053,k%3?white:0xf4b536);
        }
      }
    }
  };
  rack(first,false);
  rack(first+1,false);
  rack(first+5,true);
  rack(first+6,true);
  if(!gift)rack(first+7,false);
  else {
    // Flat-folded campus textiles, stacking by colour on a low island.
    const put=detail(f,first+3);
    put(0,0,.328,2.11,1.098,.656,0x214e71);
    put(0,0,.688,2.191,1.196,.078,timber,3);
    for(let i=-1;i<=1;i++)for(let j=0;j<4;j++)
      put(i*.635,0,.768+.079*j,.53,.66,.082,palette[(i+j+4)%4]);
  }
  const counter=detail(f,first+2);
  counter(0,0,.459,3.639,.81,.918,gift?0x264c6d:0x458a78);
  counter(0,0,.946,3.699,.912,.074,white);
  counter(0,0,.067,3.654,.836,.119,iron,5);
  counter(0,0,.889,3.664,.838,.028,0xf4c686,5);
  for(let k=0;k<24;k++)counter(-1.713+.149*k,-.412,.507,.047,.026,.704,0xb2b48d,3);
  counter(.328,0,1.114,.097,.093,.292,iron);
  counter(.32,.223,1.004,.53,.153,.026,iron);
  counter(-.217,-.334,1.054,.175,.129,.161,ink);
  counter(-.217,-.403,1.068,.139,.018,.091,white,9);
  counter(1.231,.026,1.006,.82,.55,.059,0x375265);
  for(let i=-2;i<=2;i++)counter(1.228+.152*i,.046,1.113,.139,.241,.159,palette[i+2]||white,14);
  counter(.328,0,1.336,.662,.075,.359,iron);
  counter(.328,.041,1.336,.61,.018,.306,blue,9);
  counter(-.817,0,1.016,.82,.583,.072,chrome,5);
  counter(-.817,0,1.064,.329,.17,.068,iron);
}

function parcelCounter(f){
  const put=fit(f,'counter',71.4,14.7);
  put(0,0,.453,4.519,.88,.906,0x34776a);
  put(0,0,.94,4.597,.947,.075,timber,3);
  put(0,.441,.59,4.47,.036,.083,0xcddbcf);
  put(.73,0,1.168,.068,.064,.402,iron);
  put(.73,0,1.433,.775,.107,.449,iron);
  put(.73,-.056,1.433,.729,.018,.404,blue,9);
  put(1.586,.047,1.023,.688,.491,.095,chrome,5);
  for(const [i,x] of [-1.81,-1.16,-.51].entries()){
    const h=[.311,.534,.238][i];
    put(x,0,.978+h/2,.572,.495,h,0xb58a58);
    put(x,0,.982+h,.096,.496,.018,0xd7b17c);
    put(x,.251,.986+h*.5,.284,.012,.128,white);
  }
  pendant(f,71.4,14.7,4.51,.86,0xfff3db);
}

function deliCounter(f) {
  const put=fit(f,'counter',74.9,7.1);
  put(0,0,.47,8.22,.92,.94,0x624b3d,3);
  put(0,0,.966,8.292,.996,.066,white);
  for(const s of [-1,1])put(3.988*s,0,1.33,.087,.844,.712,chrome,5);
  put(0,0,1.681,8.089,.861,.11,iron);
  put(0,0,1.604,7.994,.074,.051,amber,4);
  for (let i=0;i<11;i++) {
    const u=(i-5)*.696;
    put(u,0,1.023,.659,.63,.055,chrome,5);
    for(let j=-1;j<=1;j++)put(u,.162*j,1.104,.496,.139,.131,i%2?0xc89557:0xa67043);
  }
}

function hotCase(put,floor,i) {
  const food=[0x769150,0xbc6938,0xe6c46c,0x976145];
  if (floor===2 && i===1) {
    put(-.12,0,.998,4.441,.673,.074,iron);
    for(let n=-10;n<=10;n++)put(n*.199-.121,0,1.042,.043,.597,.022,chrome,5);
  } else if(floor===3 && i===1) {
    for(let j=-1;j<=1;j++) {
      const x=j*1.366;
      put(x,0,1.016,.91,.624,.114,0x546872);
      put(x,0,1.102,.813,.568,.064,chrome,5);
      put(x,-.262,1.251,.088,.055,.377,iron);
      put(x,-.262,1.374,.503,.044,.17,iron);
      put(x,-.237,1.374,.438,.016,.103,0x79cbb0,4);
    }
  } else if(floor===1 && i===2) {
    for(let j=-2;j<=2;j++) {
      put(j*.844-.12,0,.988,.82,.62,.057,bronze);
      for(const side of [-1,1])put(j*.844-.12,side*.145,1.083,.559,.201,.145,
        j%2?0xc98842:0x945531,0,.087*side);
    }
  } else {
    const pot=(floor===1 && i===1)||(floor===3 && i===2);
    for (let j=0;j<6;j++) {
      const x=-1.99+j*.73;
      put(x,-.04,.984,.69,.52,.048,chrome,5);
      if(pot){
        put(x,-.04,1.092,.398,.39,.201,iron,0,Math.PI/4);
        put(x,-.04,1.193,.342,.341,.023,food[(i+j)%4],0,Math.PI/4);
      } else {
        put(x,-.04,1.017,.625,.456,.035,food[(i+j)%4]);
        for(let k=-1;k<=1;k++)put(x+.172*k,-.04,1.067,.127,.286,.068,
          (i+j+k)%2?food[(i+j)%4]:0xe4b978,0,.155*k);
      }
    }
  }
}
