// 四小只像素形象（复用《四小只大冒险》）
const TS = 16;
const SPR = {};

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function addOutline(c, color) {
  const x = c.getContext('2d'), w = c.width, h = c.height;
  const d = x.getImageData(0, 0, w, h).data;
  const solid = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 0;
  x.fillStyle = color;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
    if (!solid(i, j) && (solid(i - 1, j) || solid(i + 1, j) || solid(i, j - 1) || solid(i, j + 1))) x.fillRect(i, j, 1, 1);
  return c;
}

function fromRows(rows, pal, outline = '#2a1a30') {
  const c = mkCanvas(rows[0].length, rows.length), x = c.getContext('2d');
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); } }));
  return outline ? addOutline(c, outline) : c;
}
function mirror(c) { const m = mkCanvas(c.width, c.height), x = m.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return m; }
function tint(c, col) { const m = mkCanvas(c.width, c.height), x = m.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return m; }
// 把某几行里的字符替换掉（用来生成背面）
function swapRows(rows, from, to, chars, into) {
  return rows.map((r, j) => j >= from && j <= to ? [...r].map(ch => chars.includes(ch) ? into : ch).join('') : r);
}

// ---------- 四个主角 ----------
const LABUBU = [
  '.pp..........pp.',
  '.pyp........pyp.',
  '.pyp........pyp.',
  '..pUUUUUUUUUUp..',
  '.UUUUUUUUUUUUUU.',
  'UUUccccccccccUUU',
  'UUcWVVccccWVVcUU',
  'UUcVVVcyycVVVcUU',
  'UUrccccccccccrUU',
  'UUUcwkwkwkwkcUUU',
  '.UUUccccccccUUU.',
  '.cGGGGGGGGGGGGc.',
  '.cGGgGGGGGGgGGc.',
  '..GGGGGGGGGGGG..',
  '..UUUU....UUUU..',
  '..yyyy....yyyy..'];
const LABUBU_PAL = { U: '#6b3fb0', p: '#f5cbbb', y: '#f2cc30', c: '#f7d9c4', W: '#ffffff', V: '#4a1d7a', r: '#f4a0a0', w: '#ffffff', k: '#6a2a3a', G: '#e3b23c', g: '#fff2a8' };

const DINO = [
  '.....Y.YY.Y.....',
  '.....YYYYYY.....',
  '...GGGGGGGGGG...',
  '..GGGGGGGGGGGG..',
  '.GGkkGGGGGGkkGG.',
  '.GGkWGGGGGGkWGG.',
  '.GGGGGGGGGGGGGG.',
  'GGpGGGGGGGGGGpGG',
  'GGGGGGGGGGGGGGGG',
  'GYYGYYGYYGYYGYYG',
  '.GGGGGGGGGGGGGG.',
  '..GGeeeeeeeeGG..',
  'GGGGeeeeeeeeGGGG',
  '...GeeeeeeeeG...',
  '...GG......GG...',
  '...YY......YY...'];
const DINO_PAL = { G: '#8fb08a', Y: '#f0b428', k: '#3a2418', W: '#ffffff', p: '#f0a8c0', e: '#efe2c4' };

const BUN = [
  '................',
  '..L.LL.LL.LL.L..',
  '.LLLLLLLLLLLLLL.',
  'LLLccccccccccLLL',
  '.LccoccccccoccL.',
  '.cccccccccccccc.',
  'cocckcccccckccoc',
  'cocccccmmcccccoc',
  'ccoccccccccccocc',
  '.ccoooccccooocc.',
  '..cccccccccccc..',
  'bb.cccccccccc.bb',
  '.b..cccccccc..b.',
  '....bb....bb....',
  '....bb....bb....',
  '................'];
const BUN_PAL = { c: '#f7ead8', o: '#f2b27a', k: '#1f2d5a', m: '#6a2a2a', b: '#a8703a' };

function heroSet(rows, pal, backFrom, backTo, faceChars, backChar) {
  const front = fromRows(rows, pal);
  const back = fromRows(swapRows(rows, backFrom, backTo, faceChars, backChar), pal);
  // 走路动画：身体上下弹一下
  return { down: front, up: back, left: front, right: mirror(front) };
}

function buildHeroes() {
  const meat = BUN.map((r, j) => j <= 3 ? [...r].map((ch, i) => ch === 'L' ? ((i + j) % 3 === 0 ? 'N' : 'M') : ch).join('') : r);
  const lettuce = BUN.map((r, j) => j <= 3 ? [...r].map((ch, i) => ch === 'L' && (i + j) % 4 === 0 ? 'l' : ch).join('') : r);
  SPR.heroes = [
    heroSet(LABUBU, LABUBU_PAL, 5, 10, 'cWVyrwk', 'U'),
    heroSet(DINO, DINO_PAL, 4, 9, 'kWpY', 'G'),
    heroSet(lettuce, Object.assign({ L: '#8ee03c', l: '#5fb82a' }, BUN_PAL), 4, 9, 'kmo', 'c'),
    heroSet(meat, Object.assign({ M: '#9a5a2a', N: '#c08040' }, BUN_PAL), 4, 9, 'kmo', 'c'),
  ];
  // 恐龙背面保留头顶的小皇冠
  SPR.heroes[1].up = fromRows(swapRows(swapRows(DINO, 4, 9, 'kWp', 'G'), 9, 9, 'Y', 'G'), DINO_PAL);
}

