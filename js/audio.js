// 8-bit 小音效（代码合成，不需要音频文件）
const SFX = (() => {
  let ac = null, noiseBuf = null, muted = localStorage.getItem('yw_muted') === '1';

  function unlock() {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(freq, dur, type = 'square', vol = 0.06, slide = 0, delay = 0) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol = 0.08, delay = 0) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay, s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = noiseBuf; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + dur + 0.02);
  }
  const seq = (notes, step, type = 'square', vol = 0.05) => notes.forEach((f, i) => f && tone(f, step * 1.6, type, vol, 0, i * step));

  return {
    unlock,
    isMuted: () => muted,
    toggle() { muted = !muted; localStorage.setItem('yw_muted', muted ? '1' : '0'); return muted; },
    right()  { seq([784, 1047], 0.07, 'square', 0.05); },
    wrong()  { tone(220, 0.12, 'square', 0.06, -60); tone(160, 0.18, 'square', 0.06, -40, 0.1); },
    hit()    { noise(0.12, 0.08); tone(300, 0.12, 'square', 0.05, -200); },
    coin()   { seq([1319, 1760], 0.05, 'square', 0.04); },
    boom()   { noise(0.4, 0.12); tone(120, 0.35, 'sawtooth', 0.06, -60); },
    tap()    { tone(600, 0.03, 'triangle', 0.04); },
    step()   { tone(220, 0.05, 'triangle', 0.05, 60); },
    push()   { tone(110, 0.1, 'square', 0.05, -20); noise(0.06, 0.03); },
    bump()   { tone(90, 0.07, 'square', 0.05); },
    select() { tone(660, 0.06, 'triangle', 0.06, 300); },
    smash()  { noise(0.3, 0.13); tone(110, 0.22, 'square', 0.07, -50); },
    fire()   { noise(0.3, 0.06); tone(180, 0.28, 'sawtooth', 0.04, 300); },
    puff()   { noise(0.12, 0.04); },
    jump()   { tone(300, 0.18, 'square', 0.05, 500); },
    pull()   { tone(160, 0.12, 'triangle', 0.07, -40); },
    slide()  { tone(900, 0.2, 'sine', 0.04, -500); },
    sink()   { noise(0.25, 0.06); tone(300, 0.25, 'sine', 0.05, -200); },
    key()    { seq([988, 1319], 0.07, 'square', 0.05); },
    unlockD(){ seq([523, 784], 0.07, 'square', 0.05); },
    plate()  { tone(440, 0.06, 'square', 0.04); },
    gate()   { tone(200, 0.15, 'sawtooth', 0.04, 120); },
    light()  { seq([523, 659, 784], 0.06, 'triangle', 0.06); },
    secret() { seq([659, 784, 988, 1175, 988, 1175, 1568], 0.08, 'square', 0.045); },
    slimeDie(){ tone(700, 0.15, 'square', 0.04, -550); noise(0.15, 0.05); },
    hint()   { seq([784, 988], 0.08, 'triangle', 0.06); },
    undo()   { tone(500, 0.06, 'triangle', 0.05, -200); },
    win()    { seq([523, 659, 784, 1047, 0, 784, 1047, 1319], 0.1, 'square', 0.05); seq([262, 330, 392, 523, 0, 392, 523, 659], 0.1, 'triangle', 0.05); },
    star(i)  { tone(880 + i * 220, 0.15, 'square', 0.05); },
  };
})();

// 朗读（手机自带的中文语音）
const TTS = (() => {
  let voice = null;
  function pickVoice() {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    voice = vs.find(v => /zh[-_]CN/i.test(v.lang) && /Tingting|婷婷|Xiaoxiao|晓晓/i.test(v.name)) || vs.find(v => /zh[-_]CN/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null;
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  let unlocked = false;
  // iPhone 要求第一次朗读必须在手指点按时触发，这里先用静音“唤醒”一次
  function unlock() {
    if (unlocked || !window.speechSynthesis) return;
    unlocked = true;
    const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u);
  }
  document.addEventListener('pointerdown', unlock, { once: true });
  return {
    unlock,
    ok: () => !!window.speechSynthesis,
    say(text, rate = 0.8) {
      if (!window.speechSynthesis || !text) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[【】]/g, ''));
      u.lang = 'zh-CN'; u.rate = rate; if (voice) u.voice = voice;
      speechSynthesis.speak(u);
    },
  };
})();
