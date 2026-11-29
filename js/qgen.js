// 出题引擎：把字表、题库变成一道道题；组装每关的题目和期末模拟卷
const rand = n => Math.floor(Math.random() * n);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (a, n) => shuffle(a).slice(0, n);
const PUNCT = '，。、！？；：“”‘’（）…— ';

// ---------- 拼音工具 ----------
const TONES = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' };
function splitTone(py) {
  for (const v in TONES) { const k = [...TONES[v]].findIndex(m => py.includes(m)); if (k >= 0) return [py.replace(TONES[v][k], v), k + 1]; }
  return [py, 0];
}
function addTone(base, t) {
  if (!t) return base;
  let i = base.indexOf('a'); if (i < 0) i = base.indexOf('e'); if (i < 0) i = base.indexOf('o');
  if (i < 0) for (let k = base.length - 1; k >= 0; k--) if ('iuü'.includes(base[k])) { i = k; break; }
  if (i < 0) return base;
  return base.slice(0, i) + TONES[base[i]][t - 1] + base.slice(i + 1);
}

// ---------- 整理字表 ----------
const CHAR_PY = {};      // 字 → 读音（课本识字表/写字表里的读音）
const HOMO = {};         // 不带调的音节 → 同音字
const BASES = new Set();
for (const tb of ['shizi', 'xiezi']) for (const k in TABLES[tb]) for (const [c, p] of TABLES[tb][k]) {
  if (!CHAR_PY[c]) CHAR_PY[c] = p;
  const b = splitTone(p)[0]; BASES.add(b);
  (HOMO[b] = HOMO[b] || []).includes(c) || HOMO[b].push(c);
}
const DUO_CHARS = new Set(DUOYIN.map(d => d[0]));
const ALL_WORDS = [];
for (const k in TABLES.ciyu) for (const [w, p] of TABLES.ciyu[k]) ALL_WORDS.push([w, p, k]);
const BOOK_CHARS = Object.keys(CHAR_PY);
const POLY = new Set(TABLES.poly || []);            // 有不止一个读音的字
const hasTone = p => splitTone(p)[1] > 0;
// 找一个能确定读音的词（词语表里，这个字的读音和课本标注一致）
function ctxWord(c) {
  for (const [w, p] of ALL_WORDS) {
    if (!w.includes(c)) continue;
    const syl = p.split(' ');
    if (syl.length === w.length && syl[[...w].indexOf(c)] === CHAR_PY[c]) return w;
  }
  return null;
}
const pyOk = c => (!POLY.has(c) && hasTone(CHAR_PY[c])) || !!ctxWord(c);   // 能出“读音”题
const listenOk = c => !POLY.has(c) && hasTone(CHAR_PY[c]) && !DUO_CHARS.has(c); // 能出“听音选字”题
const dtOk = w => ![...w].some(ch => DUO_CHARS.has(ch));                    // 能出听写题

for (const u of UNITS) {
  u.shizi = u.keys.flatMap(k => TABLES.shizi[k] || []);
  u.xiezi = u.keys.flatMap(k => TABLES.xiezi[k] || []);
  u.ciyu = u.keys.flatMap(k => TABLES.ciyu[k] || []);
  u.chars = new Set([...u.shizi, ...u.xiezi].map(x => x[0]));
}
const unitOf = id => UNITS.find(u => u.id === id);

// ---------- 各种题目生成 ----------
const SWAPS = [['zh', 'z'], ['ch', 'c'], ['sh', 's']];
function pyOptions(py) {
  const [base, t] = splitTone(py);
  const out = new Set();
  const tones = shuffle([1, 2, 3, 4].filter(k => k !== t));
  out.add(addTone(base, tones[0]));
  const cands = [];
  for (const [a, b] of SWAPS) {
    if (base.startsWith(a)) cands.push(b + base.slice(a.length));
    else if (base.startsWith(b)) cands.push(a + base.slice(b.length));
  }
  if (base.startsWith('n')) cands.push('l' + base.slice(1)); else if (base.startsWith('l')) cands.push('n' + base.slice(1));
  if (/(ang|eng|ing)$/.test(base)) cands.push(base.slice(0, -1)); else if (/(an|en|in)$/.test(base)) cands.push(base + 'g');
  for (const c of shuffle(cands)) if (BASES.has(c) && out.size < 3) out.add(addTone(c, t || tones[1]));
  for (const k of tones.slice(1)) if (out.size < 3) out.add(addTone(base, k));
  out.delete(py);
  return [py, ...[...out].slice(0, 3)];
}

function wordWith(c, u) {
  const inUnit = u ? u.ciyu.find(([w]) => w.includes(c)) : null;
  if (inUnit) return inUnit[0];
  const any = ALL_WORDS.find(([w]) => w.includes(c));
  return any ? any[0] : '';
}

function distractChars(word, n, u) {
  const out = [];
  for (const c of shuffle([...word])) {
    const b = CHAR_PY[c] ? splitTone(CHAR_PY[c])[0] : null;
    const homos = b ? (HOMO[b] || []).filter(h => !word.includes(h) && !out.includes(h)) : [];
    if (homos.length && out.length < n) out.push(homos[rand(homos.length)]);
  }
  const pool = shuffle(u ? [...u.chars] : BOOK_CHARS).filter(h => !word.includes(h));
  while (out.length < n && pool.length) { const h = pool.pop(); if (!out.includes(h)) out.push(h); }
  return out;
}

const GEN = {
  // 看字选读音
  py: ({ c }) => {
    const p = CHAR_PY[c], w = (POLY.has(c) || !hasTone(p)) ? ctxWord(c) : null;
    if (w) return { type: 'pick', prompt: '加点字怎么读？', mark: [w, c], options: pyOptions(p), sayText: '选出加点字的正确读音', ex: `“${w}”中的“${c}”读 ${p}。` };
    return { type: 'pick', big: c, prompt: '这个字怎么读？', options: pyOptions(p), say: c, sayAfter: true, ex: `“${c}”读 ${p}。` };
  },
  // 听音选字
  ls: ({ c, u }) => {
    const unit = unitOf(u), b = splitTone(CHAR_PY[c])[0];
    const pool = shuffle([...(unit ? unit.chars : BOOK_CHARS)]).filter(h => h !== c && CHAR_PY[h] && splitTone(CHAR_PY[h])[0] !== b && !DUO_CHARS.has(h));
    return { type: 'pick', prompt: '听一听，是哪个字？', listen: c, options: [c, ...pool.slice(0, 3)], ex: `是“${c}”，读 ${CHAR_PY[c]}。` };
  },
  // 多音字
  dy: ({ i }) => {
    const [c, p, w, alt] = DUOYIN[i];
    const opts = [p, alt];
    const [b, t] = splitTone(p); for (const k of shuffle([1, 2, 3, 4])) if (opts.length < 3 && !opts.includes(addTone(b, k))) opts.push(addTone(b, k));
    const inBook = Object.values(TABLES.shizi).some(arr => arr.some(x => x[0] === c && x[1] === p && x[2]));
    return { type: 'pick', prompt: `“${w}”中“${c}”的读音是：`, mark: [w, c], options: opts, sayText: '选出加点字的正确读音', ex: `“${w}”的“${c}”读 ${p}。${inBook ? '（课本书后识字表里就是这样标注的）' : ''}` };
  },
  // 写字（田字格里按笔顺写）
  w: ({ c, u }) => ({ type: 'write', char: c, py: CHAR_PY[c], word: wordWith(c, unitOf(u)), prompt: '看拼音，在田字格里写一写' }),
  // 看拼音拼词语
  sp: ({ w, u }) => {
    const p = (ALL_WORDS.find(x => x[0] === w) || [w, ''])[1];
    return { type: 'fill', prompt: '看拼音，写词语', pinyin: p, text: [...w].map(c => '【' + c + '】').join(''), extra: distractChars(w, Math.min(4, w.length + 1), unitOf(u)), say: w, ex: `${p}　${w}` };
  },
  // 听写
  dt: ({ w, u }) => ({ ...GEN.sp({ w, u }), prompt: '听写：点小喇叭听词语，再拼出来', pinyin: '', listen: w, hidePinyin: true }),
  // 辨别易错字
  cf: ({ i }) => ({ type: 'pick', prompt: '哪个词语写对了？', options: [CONFUSE[i][0], CONFUSE[i][1]], ex: `正确的写法是“${CONFUSE[i][0]}”。` }),
  // 近义词/反义词/量词连线
  pr: ({ u, kind }) => {
    const unit = unitOf(u), list = shuffle(unit[kind]), pairs = [];
    for (const p of list) if (pairs.length < 4 && !pairs.some(q => q[0] === p[0] || q[1] === p[1])) pairs.push(p);
    const name = { jin: '找朋友：意思相近的词连一连', fan: '找对手：意思相反的词连一连', liang: '连一连，组成正确的短语' }[kind];
    return { type: 'match', prompt: name, pairs };
  },
  // 古诗/儿歌填空
  pf: ({ u, p, line }) => {
    const poem = unitOf(u).poems[p], L = poem.lines;
    const idx = [...L[line]].map((ch, i) => PUNCT.includes(ch) ? -1 : i).filter(i => i >= 0);
    const picks = sample(idx, Math.min(L[line].length > 6 ? 3 : 2, idx.length)).sort((a, b) => a - b);
    const ans = picks.map(i => L[line][i]);
    const lines = L.map((s, k) => k === line ? [...s].map((ch, i) => picks.includes(i) ? '【' + ch + '】' : ch).join('') : s);
    const others = shuffle(UNITS.flatMap(x => x.poems.flatMap(q => [...q.lines.join('')]))).filter(ch => !PUNCT.includes(ch) && !ans.includes(ch));
    const lo = Math.max(0, Math.min(line - 1, L.length - 4));
    return { type: 'fill', prompt: `《${poem.title}》填一填`, text: lines.slice(lo, lo + 4).join('\n'), extra: [...new Set(others)].slice(0, 2) };
  },
  pn: ({ u, p, line }) => {
    const poem = unitOf(u).poems[p], all = UNITS.flatMap(x => x.poems.flatMap(q => q.lines));
    const wrong = shuffle(all.filter(s => s !== poem.lines[line + 1] && s !== poem.lines[line])).slice(0, 3);
    return { type: 'pick', prompt: `《${poem.title}》：“${poem.lines[line]}”的下一句是：`, options: [poem.lines[line + 1], ...wrong] };
  },
  po: ({ u, p }) => {
    const poem = unitOf(u).poems[p], st = rand(Math.max(1, poem.lines.length - 3));
    return { type: 'order', prompt: `《${poem.title}》：把诗句排好顺序`, items: poem.lines.slice(st, st + 4) };
  },
  sy: ({ u }) => {
    const unit = unitOf(u);
    return { type: 'match', prompt: '日积月累：连上下句', pairs: sample(unit.sayings, Math.min(3, unit.sayings.length)) };
  },
  a: ({ u, l, i }) => fromAuthored(unitOf(u).q[l][i]),
  s: ({ i }) => fromAuthored(SENTENCES[i]),
  rd: ({ i, j }) => ({ ...fromAuthored(READINGS[i].q[j]), passage: READINGS[i].text, passageTitle: READINGS[i].title }),
};

function fromAuthored(a) {
  const [t] = a;
  if (t === 'p') return { type: 'pick', prompt: a[1], options: a[2], ex: a[3] };
  if (t === 'j') return { type: 'judge', prompt: a[1], answer: a[2], ex: a[3] };
  if (t === 'o') return { type: 'order', prompt: a[1], items: a[2], ex: a[3] };
  if (t === 'm') return { type: 'match', prompt: a[1], pairs: a[2], ex: a[3] };
  if (t === 'f') return { type: 'fill', prompt: a[3] || '选一选，填一填', text: a[1], extra: a[2] };
  if (t === 'c') return { type: 'classify', prompt: a[1], groups: a[2] };
}

function build(r) {
  const q = GEN[r.k](r);
  q.rid = JSON.stringify(r);
  q.unit = r.u || 0;
  return q;
}

// ---------- 每一关的题目 ----------
const authoredIn = (u, test) => Object.keys(u.q).filter(test).flatMap(l => u.q[l].map((_, i) => ({ k: 'a', u: u.id, l, i })));
function poemRecipes(u) {
  const out = [];
  u.poems.forEach((poem, p) => {
    for (let line = 0; line < poem.lines.length; line++) out.push({ k: 'pf', u: u.id, p, line });
    for (let line = 0; line < poem.lines.length - 1; line++) out.push({ k: 'pn', u: u.id, p, line });
    out.push({ k: 'po', u: u.id, p });
  });
  if (u.sayings && u.sayings.length >= 2) out.push({ k: 'sy', u: u.id }, { k: 'sy', u: u.id });
  return out;
}
function unitDuoyin(u) {
  return DUOYIN.map((d, i) => i).filter(i => u.chars.has(DUOYIN[i][0]) || u.ciyu.some(([w]) => w === DUOYIN[i][2]));
}
function unitConfuse(u) {
  const mine = CONFUSE.map((c, i) => i).filter(i => [...CONFUSE[i][0]].some(ch => u.chars.has(ch)));
  return mine.length >= 3 ? mine : CONFUSE.map((c, i) => i);
}

const STAGES = [
  { id: 'zi', name: '认字关', icon: '认', desc: '认读生字、多音字' },
  { id: 'xie', name: '写字关', icon: '写', desc: '按笔顺写字、辨字' },
  { id: 'ci', name: '词语关', icon: '词', desc: '看拼音写词、听写' },
  { id: 'ke', name: '课文关', icon: '课', desc: '课文内容大闯关' },
  { id: 'ji', name: '积累关', icon: '诗', desc: '古诗、日积月累、园地' },
  { id: 'boss', name: '单元大考', icon: '王', desc: '打败守关怪兽！' },
];

function stageRecipes(u, sid) {
  const uid = u.id;
  const ziPool = u.shizi.filter(x => !x[2] && pyOk(x[0])).map(x => x[0]);
  const listenable = ziPool.filter(listenOk);
  const R = {
    zi: () => [...sample(ziPool, 6).map(c => ({ k: 'py', c, u: uid })), ...sample(listenable, 2).map(c => ({ k: 'ls', c, u: uid })), ...sample(unitDuoyin(u), 2).map(i => ({ k: 'dy', i, u: uid }))],
    xie: () => [...sample(u.xiezi, 5).map(x => ({ k: 'w', c: x[0], u: uid })), ...sample(unitConfuse(u), 3).map(i => ({ k: 'cf', i, u: uid }))],
    ci: () => {
      const ws = sample(u.ciyu, 5).map(x => x[0]);
      const dts = sample(u.ciyu.map(x => x[0]).filter(w => !ws.includes(w) && dtOk(w)), 2);
      return [...ws.map(w => ({ k: 'sp', w, u: uid })), ...dts.map(w => ({ k: 'dt', w, u: uid })), { k: 'pr', u: uid, kind: sample(['jin', 'fan', 'liang'], 1)[0] }];
    },
    ke: () => sample(authoredIn(u, l => l[0] !== 'Y'), 8),
    ji: () => [...sample(poemRecipes(u), u.poems.length ? 4 : 2), ...sample(authoredIn(u, l => l[0] === 'Y'), 5)],
    boss: () => shuffle([
      ...sample(ziPool, 2).map(c => ({ k: 'py', c, u: uid })), ...sample(unitDuoyin(u), 1).map(i => ({ k: 'dy', i, u: uid })),
      ...sample(u.ciyu, 2).map(x => ({ k: 'sp', w: x[0], u: uid })), ...sample(u.xiezi, 1).map(x => ({ k: 'w', c: x[0], u: uid })),
      ...sample(unitConfuse(u), 1).map(i => ({ k: 'cf', i, u: uid })), { k: 'pr', u: uid, kind: sample(['jin', 'fan', 'liang'], 1)[0] },
      ...sample(authoredIn(u, l => l[0] !== 'Y'), 3), ...sample([...poemRecipes(u), ...authoredIn(u, l => l[0] === 'Y')], 2),
    ]),
  };
  return R[sid]();
}

// ---------- 期末模拟卷（满分 100）----------
function examSections() {
  const allA = UNITS.flatMap(u => authoredIn(u, l => l[0] !== 'Y'));
  const kewen = allA.filter(r => ['p', 'j'].includes(unitOf(r.u).q[r.l][r.i][0]));
  const recite = [
    ...UNITS.flatMap(u => poemRecipes(u).filter(r => r.k === 'pf')),
    ...UNITS.flatMap(u => authoredIn(u, l => /^(S\d|R9|Y)/.test(l)).filter(r => unitOf(r.u).q[r.l][r.i][0] === 'f')),
  ];
  const rd = sample(READINGS.map((r, i) => i), 2);
  const rdQs = rd.flatMap(i => READINGS[i].q.map((q, j) => ({ k: 'rd', i, j }))).slice(0, 5);
  const uPick = () => sample(UNITS, 1)[0].id;
  return [
    { title: '一、看拼音，写词语', score: 2, rs: sample(ALL_WORDS, 5).map(([w, , k]) => ({ k: 'sp', w, u: (UNITS.find(u => u.keys.includes(k)) || {}).id })) },
    { title: '二、选择正确的读音', score: 2, rs: [...sample(DUOYIN.map((d, i) => i), 3).map(i => ({ k: 'dy', i })), ...sample(BOOK_CHARS.filter(c => pyOk(c) && !DUO_CHARS.has(c)), 2).map(c => ({ k: 'py', c }))] },
    { title: '三、火眼金睛辨字词', score: 2, rs: sample(CONFUSE.map((c, i) => i), 5).map(i => ({ k: 'cf', i })) },
    { title: '四、词语连一连', score: 5, rs: [{ k: 'pr', u: uPick(), kind: 'jin' }, { k: 'pr', u: uPick(), kind: 'fan' }] },
    { title: '五、按课文内容填空', score: 4, rs: sample(recite, 5) },
    { title: '六、课文知识大闯关', score: 2, rs: sample(kewen, 5) },
    { title: '七、句子练习', score: 2, rs: sample(SENTENCES.map((s, i) => ({ k: 's', i })), 5) },
    { title: '八、阅读短文，回答问题', score: 4, rs: rdQs },
  ];
}
