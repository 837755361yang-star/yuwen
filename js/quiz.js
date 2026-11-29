// 答题对战：上方是小伙伴打怪兽的动画，下方是题目
const $ = s => document.querySelector(s);
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

// ---------- 对战动画 ----------
const Arena = (() => {
  const cv = $('#arena'), cx = cv.getContext('2d');
  let W = 300, H = 160, dpr = 1, t = 0, last = 0, running = false;
  let o = {}, hp = 1, maxHp = 1, fx = [], shake = 0, dash = 0, monHit = 0, lunge = 0, dead = 0, mon = null;
  const PROJ = [['#ffd23a', '#fff6a0'], ['#ff6a1a', '#ffd040'], ['#7ad83c', '#d8ffb0'], ['#b8743a', '#f0c890']];
  function resize() { const r = cv.getBoundingClientRect(); dpr = window.devicePixelRatio || 1; W = r.width || 300; H = r.height || 160; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  function setup(opt) { o = opt; mon = makeMonster(opt.hue, opt.extra); maxHp = hp = opt.hp; fx = []; dead = 0; resize(); if (!running) { running = true; requestAnimationFrame(loop); } }
  const heroPos = () => ({ x: W * 0.2, y: H * 0.82 });
  const monPos = () => ({ x: W * 0.74, y: H * 0.82 });
  function attack(dmg, combo) {
    dash = 1;
    const hp0 = heroPos(), mp = monPos();
    fx.push({ k: 'proj', t: 0, life: 0.35, x0: hp0.x + 30, y0: hp0.y - 40, x1: mp.x, y1: mp.y - 40, c: PROJ[o.hero] });
    setTimeout(() => {
      hp = Math.max(0, hp - dmg); monHit = 1; SFX.hit();
      fx.push({ k: 'txt', t: 0, life: 0.9, x: mp.x, y: mp.y - 80, s: '-' + dmg, c: '#fff' });
      for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28; fx.push({ k: 'p', t: 0, life: 0.5, x: mp.x, y: mp.y - 40, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120 - 60, c: PROJ[o.hero][i % 2] }); }
      if (hp <= 0) { dead = 0.001; SFX.boom(); }
    }, 330);
    if (combo >= 3) fx.push({ k: 'txt', t: 0, life: 1.2, x: W / 2, y: H * 0.25, s: `连对 ${combo} 题！`, c: '#ffe066', big: 1 });
  }
  function hurt() { lunge = 1; setTimeout(() => { shake = 0.3; fx.push({ k: 'txt', t: 0, life: 0.9, x: heroPos().x, y: heroPos().y - 80, s: '再想想！', c: '#ffd0d0' }); }, 250); }
  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts; t += dt;
    if (!$('#battle').classList.contains('hide')) draw(dt);
    requestAnimationFrame(loop);
  }
  function draw(dt) {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.imageSmoothingEnabled = false;
    cx.clearRect(0, 0, W, H);
    const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff22'); g.addColorStop(1, '#00000030');
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.fillStyle = '#ffffff30'; cx.beginPath(); cx.ellipse(W / 2, H * 0.86, W * 0.46, H * 0.08, 0, 0, 6.29); cx.fill();
    if (shake > 0) { shake -= dt; cx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6); }
    const s = Math.max(2, Math.floor(H * 0.42 / 16));
    // 小伙伴
    dash = Math.max(0, dash - dt * 2.6); lunge = Math.max(0, lunge - dt * 2.6); monHit = Math.max(0, monHit - dt * 3);
    const hp0 = heroPos(), bob = Math.sin(t * 4) * 2;
    const hx = hp0.x + Math.sin(dash * Math.PI) * W * 0.12;
    cx.fillStyle = '#00000030'; cx.beginPath(); cx.ellipse(hx, hp0.y, 8 * s / 2, 2 * s / 2, 0, 0, 6.29); cx.fill();
    drawHero(cx, o.hero, Math.round(hx - 8 * s), Math.round(hp0.y - 16 * s + bob), s, o.acc, true);
    // 怪兽
    const mp = monPos(), ms = Math.max(2, Math.round(s * (o.boss ? 1.35 : 1.05)));
    const mx = mp.x - Math.sin(lunge * Math.PI) * W * 0.12 + (monHit > 0 ? Math.sin(t * 80) * 3 : 0);
    let sc = 1, alpha = 1;
    if (dead) { dead += dt; sc = Math.max(0, 1 - dead * 1.5); alpha = sc; }
    if (sc > 0) {
      cx.globalAlpha = alpha;
      cx.fillStyle = '#00000030'; cx.beginPath(); cx.ellipse(mx, mp.y, 10 * ms / 2 * sc, 2 * ms / 2, 0, 0, 6.29); cx.fill();
      const w = 22 * ms * sc, h = 20 * ms * sc;
      cx.drawImage(monHit > 0.5 ? tint(mon, '#ffffff') : mon, Math.round(mx - w / 2), Math.round(mp.y - h + Math.sin(t * 3) * 2), w, h);
      cx.globalAlpha = 1;
    }
    // 血条
    const bw = Math.min(150, W * 0.42), bx = mp.x - bw / 2, by = 8;
    cx.fillStyle = '#00000055'; cx.fillRect(bx - 2, by + 14, bw + 4, 12);
    cx.fillStyle = hp / maxHp > 0.3 ? '#5ccf7a' : '#ff6b6b'; cx.fillRect(bx, by + 16, bw * hp / maxHp, 8);
    cx.fillStyle = '#fff'; cx.font = 'bold 13px "PingFang SC",sans-serif'; cx.textAlign = 'center'; cx.fillText(o.name || '', mp.x, by + 10);
    // 特效
    for (const f of fx) {
      f.t += dt; const k = f.t / f.life; if (k >= 1) continue;
      if (f.k === 'proj') {
        const x = f.x0 + (f.x1 - f.x0) * k, y = f.y0 + (f.y1 - f.y0) * k - Math.sin(k * Math.PI) * 30;
        cx.fillStyle = f.c[0]; cx.beginPath(); cx.arc(x, y, 9, 0, 6.29); cx.fill();
        cx.fillStyle = f.c[1]; cx.beginPath(); cx.arc(x - 2, y - 2, 4, 0, 6.29); cx.fill();
      } else if (f.k === 'p') {
        f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt;
        cx.globalAlpha = 1 - k; cx.fillStyle = f.c; cx.fillRect(f.x - 3, f.y - 3, 6, 6); cx.globalAlpha = 1;
      } else if (f.k === 'txt') {
        cx.globalAlpha = Math.min(1, (1 - k) * 2); cx.font = `bold ${f.big ? 22 : 18}px "PingFang SC",sans-serif`; cx.textAlign = 'center';
        cx.strokeStyle = '#2a1a30'; cx.lineWidth = 4; cx.strokeText(f.s, f.x, f.y - k * 24); cx.fillStyle = f.c; cx.fillText(f.s, f.x, f.y - k * 24); cx.globalAlpha = 1;
      }
    }
    fx = fx.filter(f => f.t < f.life);
  }
  window.addEventListener('resize', resize);
  return { setup, attack, hurt, resize };
})();

// ---------- 答题流程 ----------
let S = null; // 当前这一局

function startSession(opt) {
  S = Object.assign({ queue: opt.questions.slice(), first: {}, combo: 0, score: 0, coins: 0, n: 0 }, opt);
  document.documentElement.style.setProperty('--c', opt.color);
  $('#bTitle').textContent = opt.title;
  show('battle');
  Arena.setup({ hero: Save.d.hero, acc: Save.d.acc, hue: opt.monster.hue, extra: opt.monster.extra, boss: opt.monster.boss, name: opt.monster.name, hp: opt.mode === 'exam' ? 100 : opt.questions.length });
  nextQ();
}

function nextQ() {
  $('#fb') && $('#fb').remove();
  if (!S.queue.length) return endSession();
  S.cur = S.queue.shift();
  S.n++;
  const done = Object.keys(S.first).length;
  $('#bNum').textContent = S.mode === 'exam' ? `${S.score} 分` : `${Math.min(done + 1, S.questions.length)}/${S.questions.length}`;
  renderQ(S.cur);
}

function answered(ok, detail) {
  const q = S.cur, firstTime = !(q.rid in S.first);
  if (firstTime) S.first[q.rid] = ok;
  Save.record(q, ok, firstTime, S.mode);
  if (ok) {
    if (firstTime) { S.combo++; S.coins++; if (S.mode === 'exam') S.score += q.points; }
    Arena.attack(S.mode === 'exam' ? (firstTime ? q.points : 0) : 1, S.combo);
    SFX.right();
  } else {
    S.combo = 0; Arena.hurt(); SFX.wrong();
    if (S.mode !== 'exam') S.queue.push(q);
  }
  if (S.mode === 'exam') $('#bNum').textContent = `${S.score} 分`;
  feedback(ok, q, detail);
}

function endSession() {
  const vals = Object.values(S.first), right = vals.filter(Boolean).length;
  const acc = vals.length ? right / vals.length : 1;
  const stars = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1;
  setTimeout(() => S.onFinish({ stars, acc, right, total: vals.length, score: S.score, coins: S.coins }), 700);
}

// ---------- 反馈 ----------
function answerText(q) {
  switch (q.type) {
    case 'pick': return q.options[0];
    case 'judge': return q.answer ? '✔ 对' : '✘ 错';
    case 'fill': return q.text.replace(/【(.+?)】/g, '<b style="color:#2a9a50">$1</b>').replace(/\n/g, '<br>');
    case 'order': return q.items.map((s, i) => `${i + 1}. ${esc(s)}`).join('<br>');
    case 'match': return q.pairs.map(p => `${esc(p[0])} — ${esc(p[1])}`).join('<br>');
    case 'classify': return Object.entries(q.groups).map(([k, v]) => `<b>${esc(k)}</b>：${v.join('、')}`).join('<br>');
    case 'write': return `<span style="font-size:40px;font-family:KaiTi,STKaiti,serif">${q.char}</span>　${q.py}`;
  }
}
function feedback(ok, q, detail) {
  const fb = el('div', ok ? 'ok' : 'no'); fb.id = 'fb';
  const praise = ['答对啦！', '真棒！', '太厉害了！', '完全正确！', '你真行！'][rand(5)];
  fb.innerHTML = ok
    ? `<h3>✨ ${praise}</h3>${q.ex ? `<div class="ans">${esc(q.ex)}</div>` : ''}`
    : `<h3>😮 再想想！</h3><div class="ans">正确答案：<br>${answerText(q)}${q.ex ? `<br><span style="color:#666">${esc(q.ex)}</span>` : ''}</div>`;
  const b = el('button', 'go', ok ? '继续 ▶' : '我记住了 ▶');
  b.onclick = () => { SFX.tap(); nextQ(); };
  fb.appendChild(b);
  document.body.appendChild(fb);
  if (q.say && q.sayAfter) TTS.say(q.say);
  if (ok && !q.ex) setTimeout(() => { if (fb.isConnected) nextQ(); }, 900);
}

// ---------- 出题界面 ----------
function renderQ(q) {
  const P = $('#qpanel'); P.innerHTML = ''; P.scrollTop = 0;
  if (S.mode === 'exam' && q.section) P.appendChild(el('div', '', `<div style="color:#8f72e8;font-weight:bold;margin-bottom:6px">${q.section}（每题 ${q.points} 分）</div>`));
  if (q.passage) P.appendChild(el('div', 'passage', `<b>${esc(q.passageTitle)}</b>${esc(q.passage)}`));
  const pr = el('div', 'prompt');
  const sb = el('button', 'say', '🔊');
  sb.onclick = () => TTS.say(q.listen || q.sayText || (q.type === 'write' ? (q.word || q.char) : q.say && !q.sayAfter ? q.say : q.prompt));
  pr.appendChild(sb); pr.appendChild(el('div', '', esc(q.prompt))); P.appendChild(pr);
  if (q.listen) { const big = el('button', 'say big', '🔊'); big.onclick = () => TTS.say(q.listen); P.appendChild(big); setTimeout(() => TTS.say(q.listen), 350); }
  ({ pick: rPick, judge: rJudge, fill: rFill, order: rOrder, match: rMatch, classify: rClassify, write: rWrite })[q.type](q, P);
}

function goBtn(P, label, fn) { const b = el('button', 'go', label); b.disabled = true; b.onclick = () => { b.remove(); fn(); }; P.appendChild(b); return b; }

function rPick(q, P) {
  if (q.big) P.appendChild(el('div', 'bigchar', esc(q.big)));
  if (q.mark) P.appendChild(el('div', 'bigchar', [...q.mark[0]].map(c => c === q.mark[1] ? `<span class="mk">${c}</span>` : c).join('')));
  const opts = shuffle(q.options);
  const isPy = opts.every(s => /^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+$/.test(s));
  const isCn1 = opts.every(s => s.length === 1 && /[一-鿿]/.test(s));
  const short = opts.every(s => s.length <= 5);
  const box = el('div', 'opts' + (short ? ' g2' : ''));
  let done = false;
  for (const s of opts) {
    const b = el('button', 'opt' + (isPy ? ' py' : isCn1 ? ' cn' : ''), esc(s));
    b.onclick = () => {
      if (done) return; done = true;
      const ok = s === q.options[0];
      b.classList.add(ok ? 'right' : 'wrong');
      if (!ok) [...box.children].find(x => x.textContent === q.options[0]).classList.add('right');
      answered(ok);
    };
    box.appendChild(b);
  }
  P.appendChild(box);
}

function rJudge(q, P) {
  P.appendChild(el('div', 'passage', esc(q.prompt)));
  P.querySelector('.prompt div').textContent = '这句话说得对吗？';
  const box = el('div', 'judge'); let done = false;
  for (const [v, s] of [[true, '✔'], [false, '✘']]) {
    const b = el('button', 'opt', s);
    b.onclick = () => { if (done) return; done = true; const ok = v === q.answer; b.classList.add(ok ? 'right' : 'wrong'); answered(ok); };
    box.appendChild(b);
  }
  P.appendChild(box);
}

function rFill(q, P) {
  if (q.pinyin && !q.hidePinyin) P.appendChild(el('div', 'pyline', esc(q.pinyin)));
  const parts = q.text.split(/(【.+?】)/).filter(Boolean);
  const ans = parts.filter(s => s.startsWith('【')).map(s => s.slice(1, -1));
  const tx = el('div', 'ftext');
  const blanks = [];
  for (const s of parts) {
    if (s.startsWith('【')) { const b = el('span', 'blank', '　'); b.dataset.i = blanks.length; blanks.push(b); tx.appendChild(b); }
    else tx.appendChild(document.createTextNode(s));
  }
  P.appendChild(tx);
  const fillv = new Array(ans.length).fill(null);
  const tilesBox = el('div', 'tiles');
  const tiles = shuffle([...ans, ...q.extra]).map(s => { const t = el('button', 'tile', esc(s)); t.dataset.v = s; tilesBox.appendChild(t); return t; });
  P.appendChild(tilesBox);
  const go = goBtn(P, '确定', check);
  const cur = () => fillv.indexOf(null);
  function paint() {
    blanks.forEach((b, i) => { b.textContent = fillv[i] ? fillv[i].dataset.v : '　'; b.classList.toggle('cur', i === cur()); });
    go.disabled = cur() !== -1;
  }
  tiles.forEach(t => t.onclick = () => { if (t.classList.contains('used') || cur() < 0) return; SFX.tap(); fillv[cur()] = t; t.classList.add('used'); paint(); });
  blanks.forEach((b, i) => b.onclick = () => { if (!fillv[i] || go.isConnected === false) return; fillv[i].classList.remove('used'); fillv[i] = null; paint(); });
  paint();
  function check() {
    let ok = true;
    blanks.forEach((b, i) => { const good = fillv[i].dataset.v === ans[i]; b.classList.add(good ? 'ok' : 'no'); if (!good) ok = false; });
    tiles.forEach(t => t.onclick = null); blanks.forEach(b => b.onclick = null);
    answered(ok);
  }
}

function rOrder(q, P) {
  const seq = el('div', 'oseq'), pool = el('div', 'opool');
  P.appendChild(el('div', '', '<div style="color:#888;font-size:14px;margin-bottom:6px">按顺序点一点（点错了可以点上面的取消）</div>'));
  P.appendChild(seq); P.appendChild(pool);
  const chosen = [];
  const items = shuffle(q.items.map((s, i) => ({ s, i })));
  const go = goBtn(P, '确定', () => { const ok = chosen.every((it, k) => it.s === q.items[k]); seq.querySelectorAll('.mi').forEach((m, k) => m.style.background = chosen[k].s === q.items[k] ? '#c8f0d4' : '#ffd6d6'); answered(ok); });
  function paint() {
    seq.innerHTML = ''; pool.innerHTML = '';
    chosen.forEach((it, k) => { const m = el('button', 'mi', `<span class="no">${k + 1}</span><span>${esc(it.s)}</span>`); m.onclick = () => { if (!go.isConnected) return; chosen.splice(k, 1); paint(); }; seq.appendChild(m); });
    items.filter(it => !chosen.includes(it)).forEach(it => { const m = el('button', 'mi', esc(it.s)); m.onclick = () => { SFX.tap(); chosen.push(it); paint(); }; pool.appendChild(m); });
    go.disabled = chosen.length !== items.length;
  }
  paint();
}

const PAIR_COLORS = ['#5ccf7a', '#4aa3ff', '#f0a030', '#c070e0', '#ff7aa8'];
function rMatch(q, P) {
  P.appendChild(el('div', '', '<div style="color:#888;font-size:14px;margin-bottom:6px">先点左边，再点右边，把一对连起来</div>'));
  const box = el('div', 'mcols'), L = el('div', 'col'), R = el('div', 'col');
  box.appendChild(L); box.appendChild(R); P.appendChild(box);
  let sel = null, mistakes = 0, matched = 0;
  const mk = (side, s, i) => { const b = el('button', 'mi', esc(s)); b.dataset.i = i; b.dataset.side = side; b.onclick = () => tap(b); return b; };
  shuffle(q.pairs.map((p, i) => [p[0], i])).forEach(([s, i]) => L.appendChild(mk('L', s, i)));
  shuffle(q.pairs.map((p, i) => [p[1], i])).forEach(([s, i]) => R.appendChild(mk('R', s, i)));
  function tap(b) {
    if (b.classList.contains('done')) return;
    SFX.tap();
    if (!sel || sel.dataset.side === b.dataset.side) { if (sel) sel.classList.remove('sel'); sel = b; b.classList.add('sel'); return; }
    if (sel.dataset.i === b.dataset.i) {
      const c = PAIR_COLORS[matched % PAIR_COLORS.length];
      for (const x of [sel, b]) { x.classList.remove('sel'); x.classList.add('done'); x.style.background = c; x.style.boxShadow = 'none'; }
      matched++; sel = null;
      if (matched === q.pairs.length) answered(mistakes === 0);
    } else {
      mistakes++; SFX.bump(); b.style.animation = 'shake .3s'; setTimeout(() => b.style.animation = '', 300);
      sel.classList.remove('sel'); sel = null;
    }
  }
}

function rClassify(q, P) {
  const items = shuffle(Object.entries(q.groups).flatMap(([g, arr]) => arr.map(s => ({ s, g }))));
  const groups = Object.keys(q.groups);
  const card = el('div', 'cls-item'), btns = el('div', 'cls-btns'), doneBox = el('div', 'cls-done');
  P.appendChild(card); P.appendChild(btns); P.appendChild(doneBox);
  let k = 0, mistakes = 0;
  groups.forEach(g => { const b = el('button', 'opt', esc(g)); b.style.textAlign = 'center'; b.onclick = () => pick(g, b); btns.appendChild(b); });
  function show() { card.textContent = items[k].s; }
  function pick(g, b) {
    if (k >= items.length) return;
    const it = items[k], ok = it.g === g;
    if (!ok) { mistakes++; SFX.bump(); b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 400); }
    else SFX.tap();
    doneBox.appendChild(el('span', '', `${esc(it.s)} → ${esc(it.g)}${ok ? ' ✔' : ' ✘'}`));
    k++;
    if (k < items.length) show(); else { card.textContent = '分完啦！'; answered(mistakes === 0); }
  }
  show();
}

function rWrite(q, P) {
  P.appendChild(el('div', 'pyline', esc(q.py)));
  if (q.word) P.appendChild(el('div', '', `<div style="text-align:center;font-size:20px;color:#666;margin-bottom:6px">提示词：${esc(q.word.replace(q.char, '（ ）'))}</div>`));
  const size = Math.min(260, P.clientWidth - 40);
  const wb = el('div', 'wbox'); wb.style.width = wb.style.height = size + 'px';
  wb.innerHTML = `<svg class="grid" width="${size}" height="${size}"><line x1="0" y1="0" x2="${size}" y2="${size}" stroke="#f3b0b0" stroke-dasharray="6 6"/><line x1="${size}" y1="0" x2="0" y2="${size}" stroke="#f3b0b0" stroke-dasharray="6 6"/><line x1="${size / 2}" y1="0" x2="${size / 2}" y2="${size}" stroke="#f3b0b0" stroke-dasharray="6 6"/><line x1="0" y1="${size / 2}" x2="${size}" y2="${size / 2}" stroke="#f3b0b0" stroke-dasharray="6 6"/></svg>`;
  const host = el('div'); wb.appendChild(host); P.appendChild(wb);
  const tools = el('div', 'wtools');
  const hintB = el('button', '', '💡 看字形'), redo = el('button', '', '↺ 重写');
  tools.appendChild(hintB); tools.appendChild(redo); P.appendChild(tools);
  let usedHint = false, finished = false;
  const writer = HanziWriter.create(host, q.char, {
    width: size, height: size, padding: 12, showCharacter: false, showOutline: false, strokeColor: '#2a2440',
    drawingWidth: 22, showHintAfterMisses: 2, highlightOnComplete: true, charDataLoader: (c, done) => done(HZDATA[c]),
  });
  function quiz() {
    writer.quiz({
      onCorrectStroke: () => SFX.tap(),
      onMistake: () => SFX.bump(),
      onComplete: (sum) => { if (finished) return; finished = true; setTimeout(() => answered(!usedHint && sum.totalMistakes <= 2), 400); },
    });
  }
  hintB.onclick = () => { usedHint = true; writer.showOutline(); };
  redo.onclick = () => { if (finished) return; writer.hideOutline(); quiz(); };
  quiz();
}
