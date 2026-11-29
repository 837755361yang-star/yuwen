// 怪兽和小装扮（像素画，按色相变色）
const MONSTER_ROWS = [
  '......BBBBBBBB......',
  '....BBBBBBBBBBBB....',
  '...BBLLBBBBBBBBBB...',
  '..BBLLBBBBBBBBBBBB..',
  '..BBKKKBBBBBBKKKBB..',
  '.BBBWWWBBBBBBWWWBBB.',
  '.BBBWKKBBBBBBKKWBBB.',
  '.BBBWWWBBBBBBWWWBBB.',
  'BBBBBBBBBBBBBBBBBBBB',
  'BBBBBDDDDDDDDDDBBBBB',
  'BBBBBDWDWDWDWDWBBBBB',
  'BBBBBBBBBBBBBBBBBBBB',
  '.BBBBBBBBBBBBBBBBBB.',
  '..DDDDDDDDDDDDDDDD..'];
const EXTRAS = {
  horns: [[3, 0], [4, 0], [3, 1], [15, 0], [16, 0], [16, 1]],
  antenna: [[9, -3], [10, -3], [9, -2], [9, -1], [10, -1]],
  crown: [[5, -3], [9, -3], [14, -3], [5, -2], [6, -2], [8, -2], [9, -2], [10, -2], [13, -2], [14, -2], [5, -1], [6, -1], [7, -1], [8, -1], [9, -1], [10, -1], [11, -1], [12, -1], [13, -1], [14, -1]],
};

function makeMonster(hue, extra) {
  const c = mkCanvas(22, 20), x = c.getContext('2d');
  const pal = { B: `hsl(${hue},62%,56%)`, L: `hsl(${hue},80%,80%)`, D: `hsl(${hue},55%,30%)`, W: '#ffffff', K: '#2a1a30' };
  MONSTER_ROWS.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i + 1, j + 5, 1, 1); } }));
  if (extra && EXTRAS[extra]) {
    x.fillStyle = extra === 'crown' ? '#ffd23a' : extra === 'horns' ? '#f4efe0' : `hsl(${hue},62%,40%)`;
    for (const [i, j] of EXTRAS[extra]) x.fillRect(i + 1, j + 5, 1, 1);
    if (extra === 'antenna') { x.fillStyle = '#ff5a7a'; x.fillRect(10, 1, 2, 2); }
    if (extra === 'crown') { x.fillStyle = '#ff5a7a'; x.fillRect(10, 3, 1, 1); }
  }
  return addOutline(c, '#2a1a30');
}

// 小装扮：画在 16x16 角色头顶
const ACCESSORIES = [
  { id: 'bow', name: '粉色蝴蝶结', price: 30, rows: ['P..P', 'PPPP', 'P..P'], pal: { P: '#ff7aa8' }, x: 10, y: 0 },
  { id: 'flower', name: '小红花', price: 40, rows: ['.R.', 'RYR', '.R.'], pal: { R: '#ff4a5a', Y: '#ffd23a' }, x: 11, y: 0 },
  { id: 'cap', name: '红色小帽', price: 60, rows: ['..RRRRRR..', '.RRRRRRRR.', 'RRRRRRRRRR'], pal: { R: '#e8404a' }, x: 3, y: -1 },
  { id: 'glasses', name: '酷酷墨镜', price: 80, rows: ['KKKK.KKKK', 'KKKKKKKKK', '.KK...KK.'], pal: { K: '#1a1a24' }, x: 3, y: 6 },
  { id: 'crown', name: '金色王冠', price: 120, rows: ['Y..Y..Y', 'YY.Y.YY', 'YYYYYYY'], pal: { Y: '#ffd23a' }, x: 4, y: -2 },
  { id: 'star', name: '星星发夹', price: 50, rows: ['.Y.', 'YYY', '.Y.'], pal: { Y: '#fff06a' }, x: 2, y: 1 },
];
const ACC_SPR = {};
function buildAccessories() {
  for (const a of ACCESSORIES) ACC_SPR[a.id] = fromRows(a.rows, a.pal, '#2a1a30');
}

// 画一个带装扮的角色到画布上（x,y 为左上角，s 为放大倍数）
function drawHero(ctx, hi, x, y, s, acc, flip) {
  const img = flip ? SPR.heroes[hi].right : SPR.heroes[hi].down;
  ctx.drawImage(img, x, y, 16 * s, 16 * s);
  const a = acc && ACCESSORIES.find(q => q.id === acc);
  if (a) ctx.drawImage(ACC_SPR[a.id], x + (flip ? 16 - a.x - ACC_SPR[a.id].width : a.x) * s, y + a.y * s, ACC_SPR[a.id].width * s, ACC_SPR[a.id].height * s);
}
