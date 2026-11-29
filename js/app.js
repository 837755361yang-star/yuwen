// 主程序：地图、存档、错题复习、家长页、装扮
const HERO_NAMES = ['拉布布', '小恐龙', '菜馍馍', '肉馍馍'];
const DAY = 86400000;

// ---------- 存档 ----------
const Save = {
  d: Object.assign({ stars: {}, coins: 0, hero: 0, acc: null, own: [], wrong: {}, stat: {}, finals: {}, unlockAll: false }, JSON.parse(localStorage.getItem('yw2a') || '{}')),
  save() { localStorage.setItem('yw2a', JSON.stringify(this.d)); },
  record(q, ok, firstTime, mode) {
    const d = this.d;
    if (firstTime && q.unit) { const s = d.stat[q.unit] = d.stat[q.unit] || { r: 0, t: 0 }; s.t++; if (ok) s.r++; }
    const w = d.wrong[q.rid];
    if (!ok && firstTime) d.wrong[q.rid] = { lv: 0, due: Date.now() + (mode === 'review' ? DAY : 0), n: (w ? w.n : 0) + 1, u: q.unit };
    else if (ok && firstTime && w && mode === 'review') { w.lv++; if (w.lv >= 3) delete d.wrong[q.rid]; else w.due = Date.now() + [1, 3, 7][w.lv] * DAY; }
    if (ok && firstTime) d.coins++;
    this.save();
  },
};
const due = () => Object.entries(Save.d.wrong).filter(([, w]) => w.due <= Date.now()).map(([r]) => r);

// ---------- 小工具 ----------
function show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hide', s.id !== id); $('#fb') && $('#fb').remove(); }
let toastT = null;
function toast(m, sec = 2) { const t = $('#toast'); t.textContent = m; t.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => t.style.opacity = 0, sec * 1000); }
function modal(html, binds = {}) {
  $('#modalCard').innerHTML = html; $('#modal').classList.remove('hide');
  for (const id in binds) { const b = document.getElementById(id); if (b) b.onclick = () => { SFX.tap(); binds[id](); }; }
}
const closeModal = () => $('#modal').classList.add('hide');
function heroCanvas(i, size = 16, acc = Save.d.acc) { const c = mkCanvas(size * 2, size * 2), x = c.getContext('2d'); x.imageSmoothingEnabled = false; drawHero(x, i, 0, 4, 2, acc); return c; }
function confetti() {
  const c = $('#confetti'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const cols = ['#ffd23a', '#e8505b', '#4a8ae0', '#6cd070', '#c080ff'];
  const ps = Array.from({ length: 80 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.4, vx: (Math.random() - 0.5) * 80, vy: 140 + Math.random() * 160, r: Math.random() * 6, c: cols[rand(5)] }));
  let t0 = performance.now();
  (function tick(t) {
    const dt = (t - t0) / 1000; t0 = t; x.clearRect(0, 0, c.width, c.height); let alive = false;
    for (const p of ps) { p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 6; if (p.y < c.height + 20) alive = true; x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillRect(-4, -3, 8, 6); x.restore(); }
    if (alive) requestAnimationFrame(tick); else x.clearRect(0, 0, c.width, c.height);
  })(t0);
}

// ---------- 首页地图 ----------
const stageKey = (u, i) => `u${u}s${i}`;
const unlocked = (u, i) => Save.d.unlockAll || i === 0 || (Save.d.stars[stageKey(u, i - 1)] || 0) > 0;
const finalsOpen = () => Save.d.unlockAll || UNITS.every(u => Save.d.stars[stageKey(u.id, 5)] > 0);

function renderHome() {
  const d = Save.d;
  const total = Object.values(d.stars).reduce((a, b) => a + b, 0), cleared = Object.keys(d.stars).length;
  $('#stStar').textContent = `⭐ ${total}`; $('#stCoin').textContent = `🪙 ${d.coins}`; $('#stDone').textContent = `已闯 ${cleared}/48 关`;
  const n = due().length; $('#dueBadge').textContent = n; $('#dueBadge').classList.toggle('hide', !n);
  const hb = $('#heroBar'); hb.innerHTML = '';
  hb.appendChild(heroCanvas(d.hero));
  hb.appendChild(el('div', '', `出战伙伴：<b>${HERO_NAMES[d.hero]}</b><br><span style="color:#888;font-size:12px">点这里换伙伴</span>`));
  hb.onclick = pickHero;
  const box = $('#units'); box.innerHTML = '';
  for (const u of UNITS) {
    const card = el('div', 'unit'); card.style.background = `linear-gradient(160deg, ${u.color}, ${u.color}cc)`; card.style.setProperty('--c', u.color);
    const got = STAGES.reduce((a, s, i) => a + (d.stars[stageKey(u.id, i)] || 0), 0);
    card.innerHTML = `<h2>第${'一二三四五六七八'[u.id - 1]}单元 · ${u.title}</h2><div class="ls">${Object.values(u.lessons).filter(t => !t.startsWith('语文园地')).join(' · ')}</div><div class="prog">⭐ ${got}/18</div>`;
    const path = el('div', 'path');
    STAGES.forEach((s, i) => {
      const st = d.stars[stageKey(u.id, i)] || 0, open = unlocked(u.id, i);
      const nd = el('button', 'node' + (st ? ' done' : '') + (open ? '' : ' lock') + (open && !st ? ' next' : '') + (s.id === 'boss' ? ' boss' : ''));
      const dot = el('div', 'dot', s.id === 'boss' ? '' : (open ? s.icon : '🔒'));
      if (s.id === 'boss') dot.appendChild(makeMonster(u.boss.hue, 'crown'));
      nd.appendChild(dot);
      nd.appendChild(el('div', '', s.name));
      nd.appendChild(el('div', 'st', st ? '★'.repeat(st) + '☆'.repeat(3 - st) : ''));
      nd.style.order = i < 3 ? i : 8 - i; // 蛇形路线
      nd.onclick = () => { SFX.unlock(); open ? startStage(u, i) : toast('先通过前一关，才能打开这一关哦'); };
      path.appendChild(nd);
    });
    card.appendChild(path); box.appendChild(card);
  }
  const fc = el('div', 'unit castle');
  fc.innerHTML = `<h2>🏰 期末城堡</h2><div class="ls">打败 8 个单元的守关怪兽后开放 · 模拟期末考试（满分 100）</div>`;
  const fp = el('div', 'path');
  [1, 2, 3].forEach(k => {
    const best = d.finals[k], open = finalsOpen();
    const nd = el('button', 'node' + (best === 100 ? ' done' : '') + (open ? (best == null ? ' next' : '') : ' lock'));
    nd.appendChild(el('div', 'dot', open ? '卷' + '一二三'[k - 1] : '🔒'));
    nd.appendChild(el('div', '', `期末卷${'一二三'[k - 1]}`));
    nd.appendChild(el('div', 'st', best != null ? `最高 ${best} 分` : ''));
    nd.onclick = () => { SFX.unlock(); open ? startExam(k) : toast('先打败 8 个单元的守关怪兽，城堡大门才会打开！'); };
    fp.appendChild(nd);
  });
  fc.appendChild(fp); box.appendChild(fc);
}

function pickHero() {
  const cards = HERO_NAMES.map((n, i) => `<button data-h="${i}" class="${i === Save.d.hero ? 'on' : ''}"></button>`).join('');
  modal(`<h2>选择出战伙伴</h2><div class="pick4">${cards}</div><button class="bigbtn" id="mOk">就选它！</button>`, { mOk: () => { closeModal(); renderHome(); } });
  document.querySelectorAll('.pick4 button').forEach(b => {
    const i = +b.dataset.h; b.appendChild(heroCanvas(i)); b.appendChild(document.createTextNode(HERO_NAMES[i]));
    b.onclick = () => { Save.d.hero = i; Save.save(); SFX.select(); document.querySelectorAll('.pick4 button').forEach(x => x.classList.toggle('on', x === b)); };
  });
}

// ---------- 开始闯关 ----------
function startStage(u, i) {
  const st = STAGES[i];
  const qs = stageRecipes(u, st.id).map(build);
  startSession({
    mode: 'stage', title: `${u.title} · ${st.name}`, color: u.color, questions: qs,
    monster: st.id === 'boss' ? { hue: u.boss.hue, extra: 'crown', boss: true, name: u.boss.name } : { hue: (u.boss.hue + 40 * i) % 360, extra: ['', 'horns', 'antenna'][i % 3], name: st.name + '小怪' },
    onFinish: r => {
      const key = stageKey(u.id, i), old = Save.d.stars[key] || 0;
      Save.d.stars[key] = Math.max(old, r.stars);
      const bonus = st.id === 'boss' ? 20 : 5; Save.d.coins += bonus; Save.save();
      confetti(); SFX.win();
      const stars = [0, 1, 2].map(k => `<span class="${k < r.stars ? 'on' : ''}">★</span>`).join('');
      const nextOk = i < 5;
      modal(`<h2>${st.id === 'boss' ? '🎉 打败了' + u.boss.name + '！' : '🎉 过关啦！'}</h2><div class="stars">${stars}</div>
        <p>第一次就答对 <b>${r.right}</b> / ${r.total} 题</p><p>获得金币 🪙 ${r.coins + bonus}</p>
        ${r.stars < 3 ? '<p style="color:#888;font-size:14px">答错的题已经放进错题本，过几天会再考你哦</p>' : ''}
        ${nextOk ? '<button class="bigbtn" id="mNext">下一关 ▶</button>' : ''}<button class="bigbtn alt" id="mAgain">再玩一次</button><button class="bigbtn alt" id="mHome">回地图</button>`,
        { mNext: () => { closeModal(); startStage(u, i + 1); }, mAgain: () => { closeModal(); startStage(u, i); }, mHome: goHome });
    },
  });
}

function startExam(k) {
  const secs = examSections();
  const qs = secs.flatMap(s => s.rs.map(r => Object.assign(build(r), { section: s.title, points: s.score })));
  startSession({
    mode: 'exam', title: `期末城堡 · 期末卷${'一二三'[k - 1]}`, color: '#5a3a90', questions: qs,
    monster: { hue: 300, extra: 'crown', boss: true, name: '粗心大魔王' },
    onFinish: r => {
      const best = Save.d.finals[k]; Save.d.finals[k] = Math.max(best || 0, r.score);
      Save.d.coins += Math.round(r.score / 5); Save.save();
      if (r.score === 100) confetti(); SFX.win();
      const xh = XIEHUA[rand(XIEHUA.length)];
      modal(`<h2>${r.score === 100 ? '💯 满分！太厉害了！' : '考完啦！'}</h2><div style="font-size:56px;font-weight:bold;color:${r.score >= 90 ? '#2a9a50' : '#e8505b'}">${r.score} 分</div>
        <p>${r.score === 100 ? '期末考试也一定能考满分！' : '错的题已经放进错题本，复习好了再来挑战满分！'}</p>
        <div style="text-align:left;background:#fff8e0;border-radius:14px;padding:10px;margin-top:8px"><b>✏️ 写话练习（在本子上写）：${xh.title}</b><br>${xh.tips.map(t => '· ' + t).join('<br>')}<br><span style="color:#888">好词：${xh.words.join('、')}</span></div>
        <button class="bigbtn" id="mHome">回地图</button>`, { mHome: goHome });
    },
  });
}

function startReview() {
  const list = due().slice(0, 10);
  if (!list.length) { toast('今天没有要复习的错题，去闯关吧！'); return; }
  const qs = list.map(r => build(JSON.parse(r)));
  startSession({
    mode: 'review', title: '今日复习 · 错题再练', color: '#e8708a', questions: qs, monster: { hue: 340, extra: 'horns', name: '错题小怪' },
    onFinish: r => { confetti(); SFX.win(); modal(`<h2>复习完成！</h2><p>这次答对 ${r.right} / ${r.total} 题</p><p style="color:#888;font-size:14px">连续答对 3 次的题会从错题本里消失</p><button class="bigbtn" id="mHome">回地图</button>`, { mHome: goHome }); },
  });
}

function goHome() { closeModal(); show('home'); renderHome(); }

// ---------- 错题本 ----------
function qSummary(q) {
  const t = { pick: q.big || q.mark?.[0] || '', write: '写字：' + q.char, fill: q.pinyin ? q.pinyin : '' }[q.type] || '';
  return `<b>${esc(q.prompt)}</b> ${esc(t)}<br><span style="color:#2a9a50">✔ ${answerText(q)}</span>`;
}
function openWrong() {
  const ent = Object.entries(Save.d.wrong);
  const box = $('#wrongList'); box.innerHTML = '';
  const top = el('div', 'box', `<h3>一共 ${ent.length} 道错题，今天该复习 ${due().length} 道</h3><p style="color:#888;font-size:14px;margin:0">每道错题会在 1 天、3 天、7 天后再出现，连续答对 3 次就会消失。</p>`);
  const b = el('button', 'bigbtn', '🔁 开始复习'); b.onclick = () => { if (!due().length && ent.length) { for (const [, w] of ent) w.due = 0; Save.save(); } startReview(); };
  if (ent.length) top.appendChild(b);
  box.appendChild(top);
  for (const u of [...UNITS, { id: 0, title: '期末卷 / 全书' }]) {
    const mine = ent.filter(([, w]) => (w.u || 0) === u.id);
    if (!mine.length) continue;
    const sec = el('div', 'box', `<h3>${u.id ? `第${u.id}单元 · ${u.title}` : u.title}</h3>`);
    for (const [r, w] of mine) { try { sec.appendChild(el('div', 'row', `<div>${qSummary(build(JSON.parse(r)))}<br><span style="color:#aaa;font-size:12px">错过 ${w.n} 次</span></div>`)); } catch (e) { } }
    box.appendChild(sec);
  }
  show('pageWrong');
}

// ---------- 家长页 ----------
function openParent() {
  let timer = null;
  modal(`<h2>家长入口</h2><p>请家长<b>按住下面的按钮 2 秒</b>进入</p><button class="bigbtn" id="hold">按住我</button><button class="bigbtn alt" id="mCancel">取消</button>`, { mCancel: closeModal });
  const h = $('#hold');
  h.onpointerdown = () => { h.textContent = '继续按住…'; timer = setTimeout(() => { closeModal(); renderParent(); }, 2000); };
  h.onpointerup = h.onpointerleave = () => { clearTimeout(timer); h.textContent = '按住我'; };
}
function renderParent() {
  const d = Save.d, body = $('#parentBody'); body.innerHTML = '';
  const total = Object.values(d.stars).reduce((a, b) => a + b, 0);
  body.appendChild(el('div', 'box', `<h3>总体情况</h3>已闯关 ${Object.keys(d.stars).length}/48 · 星星 ${total}/144 · 错题本 ${Object.keys(d.wrong).length} 道<br>期末卷最高分：${[1, 2, 3].map(k => d.finals[k] != null ? d.finals[k] + '分' : '未考').join(' / ')}`));
  const acc = el('div', 'box', '<h3>各单元正确率（第一次作答）</h3>');
  for (const u of UNITS) {
    const s = d.stat[u.id] || { r: 0, t: 0 }, p = s.t ? Math.round(s.r / s.t * 100) : 0;
    acc.appendChild(el('div', 'row', `<span style="width:96px">${u.id}.${u.title}</span><div class="bar"><i style="width:${p}%;background:${p >= 90 ? '#5ccf7a' : p >= 70 ? '#f0b428' : '#ff6b6b'}"></i></div><span style="width:72px;text-align:right">${s.t ? p + '%' : '未开始'}</span>`));
  }
  body.appendChild(acc);
  const weak = Object.entries(d.wrong).sort((a, b) => b[1].n - a[1].n).slice(0, 20);
  const wk = el('div', 'box', '<h3>最容易错的题（前 20）</h3>');
  if (!weak.length) wk.appendChild(el('div', '', '暂时没有错题 👍'));
  for (const [r] of weak) { try { const q = build(JSON.parse(r)); wk.appendChild(el('span', 'chip', esc(q.char || q.big || (q.mark && q.mark[0]) || (q.text || '').replace(/[【】]/g, '').slice(0, 8) || q.prompt.slice(0, 10)))); } catch (e) { } }
  body.appendChild(wk);
  const dt = el('div', 'box', '<h3>听写单（家长念，孩子在本子上写）</h3><p style="color:#888;font-size:14px;margin:0 0 8px">选一个单元，可以自己念，也可以点“手机念”，每个词念两遍。</p>');
  const sel = el('div', 'tools'); sel.style.padding = '0';
  const list = el('div', 'dict');
  UNITS.forEach(u => { const b = el('button', 'tool', `第${u.id}单元`); b.onclick = () => { list.innerHTML = u.ciyu.map(([w]) => `<span>${w}</span>`).join(''); list.dataset.u = u.id; }; sel.appendChild(b); });
  const read = el('button', 'bigbtn', '🔊 手机念（每词两遍）');
  read.onclick = () => {
    const u = unitOf(+list.dataset.u); if (!u) return toast('先选一个单元');
    const words = u.ciyu.map(x => x[0]); let k = 0;
    (function next() { if (k >= words.length || $('#pageParent').classList.contains('hide')) return; const w = words[k++]; TTS.say(w + '。' + w, 0.7); setTimeout(next, 4500); })();
  };
  dt.appendChild(sel); dt.appendChild(list); dt.appendChild(read); body.appendChild(dt);
  const ops = el('div', 'box', '<h3>设置</h3>');
  const ua = el('button', 'bigbtn alt', Save.d.unlockAll ? '✔ 已解锁全部关卡' : '🔓 解锁全部关卡（含期末城堡）');
  ua.onclick = () => { Save.d.unlockAll = !Save.d.unlockAll; Save.save(); renderParent(); };
  const snd = el('button', 'bigbtn alt', SFX.isMuted() ? '🔇 音效：关' : '🔊 音效：开');
  snd.onclick = () => { SFX.toggle(); renderParent(); };
  const rs = el('button', 'bigbtn alt', '🗑 清空所有记录');
  rs.onclick = () => { if (confirm('确定清空所有闯关记录、金币和错题吗？')) { localStorage.removeItem('yw2a'); location.reload(); } };
  ops.appendChild(ua); ops.appendChild(snd); ops.appendChild(rs); body.appendChild(ops);
  show('pageParent');
}

// ---------- 装扮店 ----------
function openShop() {
  const d = Save.d, body = $('#shopBody'); body.innerHTML = '';
  body.appendChild(el('div', 'box', `<h3>我的金币：🪙 ${d.coins}</h3><span style="color:#888;font-size:14px">答对题、过关都能得金币。买了装扮，出战伙伴就会戴上！</span>`));
  const grid = el('div', 'shop'); const bx = el('div', 'box'); bx.appendChild(grid); body.appendChild(bx);
  const off = el('div', 'it'); off.appendChild(heroCanvas(d.hero, 16, null)); off.appendChild(el('div', '', '不戴装扮'));
  const ob = el('button', d.acc ? '' : 'own', d.acc ? '换上' : '正在用'); ob.onclick = () => { d.acc = null; Save.save(); openShop(); }; off.appendChild(ob); grid.appendChild(off);
  for (const a of ACCESSORIES) {
    const it = el('div', 'it'); it.appendChild(heroCanvas(d.hero, 16, a.id));
    it.appendChild(el('div', '', `${a.name}<br>🪙 ${a.price}`));
    const own = d.own.includes(a.id);
    const b = el('button', own ? 'own' : '', own ? (d.acc === a.id ? '正在用' : '戴上') : '购买');
    b.onclick = () => {
      if (!own) { if (d.coins < a.price) return toast('金币不够，再去闯几关吧！'); d.coins -= a.price; d.own.push(a.id); SFX.coin(); }
      d.acc = a.id; Save.save(); openShop();
    };
    it.appendChild(b); grid.appendChild(it);
  }
  show('pageShop');
}

// ---------- 启动 ----------
function init() {
  buildHeroes(); buildAccessories();
  $('#btnReview').onclick = () => { SFX.unlock(); startReview(); };
  $('#btnWrong').onclick = () => { SFX.unlock(); openWrong(); };
  $('#btnShop').onclick = () => { SFX.unlock(); openShop(); };
  $('#btnParent').onclick = () => { SFX.unlock(); openParent(); };
  document.querySelectorAll('[data-back]').forEach(b => b.onclick = goHome);
  $('#bExit').onclick = () => modal('<h2>要离开这一关吗？</h2><p>这一关的进度不会保存哦</p><button class="bigbtn" id="mStay">继续闯关</button><button class="bigbtn alt" id="mLeave">回地图</button>', { mStay: closeModal, mLeave: goHome });
  renderHome();
  show('home');
}
init();
