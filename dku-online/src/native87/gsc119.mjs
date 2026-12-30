// Group 14, local origin at (-35.768 E, 85.212 N). Project the two active
// campus sills into this plane. The west portal is inset from the roof edge.
// Only model the publicly facing portion of the ground floor.
const hall = {
  name: ['住宿生活办公室与公共接待区', 'Residence Life & reception'],
  certainty: 'inferred', h: 4.1,
  outline: [[0, 0, 10.86, 6.8], [0, 13.6, 10.86, 20],
    [10.86, 0, 52.6, 20], [52.6, 0, 57.3, 13.7], [57.3, 0, 61.5, 6.5]],
  entries: [[30.59, 18.6], [12.25, 10.22]], // South then west.
  voids: [], cores: [],
  walls: [
    [10.86, 0, 10.86, 6.8, 'solid'], [10.86, 13.6, 10.86, 20, 'solid'],
    [42.2, 0, 42.2, 20, 'solid'],
    [24, 0, 24, 8.4, 'solid'], [37, 0, 37, 8.4, 'solid'],
    [10.86, 8.4, 16, 8.4, 'glass'], [19.2, 8.4, 24, 8.4, 'glass'],
    [24, 8.4, 28.8, 8.4, 'glass'], [32.4, 8.4, 37, 8.4, 'glass'],
    [37, 8.4, 39.2, 8.4, 'glass'],
    [27.1, 16, 27.1, 20, 'glass'], [34.1, 16, 34.1, 20, 'glass'],
    [27.1, 16, 28.9, 16, 'glass'], [32.3, 16, 34.1, 16, 'glass']
  ],
  props: [
    ['counter', 30.6, 4.65, 7.4, 1.13], ['cabinet', 30, .78, 7.6, .82],
    ['plant', 25.25, 7, .93, .93], ['plant', 35.55, 7.18, .93, .93],
    ['desk', 39.65, 3.35, 2.68, 1.26], ['cabinet', 39.8, .74, 3.6, .79],
    ['screen', 17.2, .64, 5.6, .3], ['table', 17.2, 4.18, 6.8, 2.6],
    ['exhibit', 22.8, 4.3, 4, .82, 90], ['art', 25, 9, 3.7, .26],
    ['sofa', 15.6, 18.95, 5.9, 1.08, 180], ['table', 15.6, 17.4, 3.5, .87],
    ['lounge', 12.25, 16.68, 1.36, 1.5, -90], ['plant', 11.85, 14.4, .8, .8],
    ['bench', 22.1, 18.9, 4.7, .8, 180], ['column', 24.2, 13.9, .57, .57],
    ['column', 36.2, 13.9, .57, .57], ['sofa', 41.25, 15.1, 5.3, 1.05, 90],
    ['table', 39.7, 15, 2.8, .87, 90], ['plant', 40.9, 18.85, .95, .95]
  ],
  headerPositions:[[30.6,6.42,0,3.25]],
  poi: [[30.6, 6.42, '1110 住宿生活办公室', '1110 Residence Life'],
    [39.55, 5.55, '房间分配与研究生支持', 'Room assignments & graduate support'],
    [17.7, 6.8, '公共活动区', 'Shared activity space'],
    [21.6, 15.6, '公共客厅', 'Common lounge']],
  anchors: {'npc:indoor_Graduate_Student_Center_860_0': [19.25, 16.6]},
  blocks: [], extra: []
};
// Opaque masses indicate the extent of the shell only. No residential
// circulation, private rooms, stairs or upper levels are represented.
for (const rect of [hall.outline[0], hall.outline[1], [42.2, 0, 52.6, 20],
  hall.outline[3], hall.outline[4]]) {
  const [x, y, u, v] = rect;
  hall.blocks.push(rect);
  hall.extra.push([(x + u) / 2, (y + v) / 2, hall.h / 2, u - x, v - y, hall.h, 0xd5d9d2]);
}
for (const x of [14, 20.3, 26.6, 32.9, 39.2]) {
  hall.extra.push([x, 11.6, 3.78, 5.3, .14, .08, 0xffedcc]);
}
hall.extra.push([30.6, 4.65, 2.83, 7.45, .89, .29, 0x175884],
  [30.6, 4.98, 2.66, 6.84, .1, .06, 0xffe6ad]);

export const gsc119 = {
  id: 'graduate-student-center', code: 'GSC', name: ['研究生中心', 'Graduate Student Center'],
  floors: [hall]
};
