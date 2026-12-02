/* 灵异档案 · 游戏引擎
   每个故事 push 进 window.CASES（见 story-*.js、archive.js），引擎只认节点类型：
   chapter / text / post / album / explore / choice / scare / seance / deduction / ending
   触怒等级 st.anger 贯穿全程，到 S.anger.max 跳 S.failNode（调查失败，从本章开头重来：每个 chapter 节点存档） */
(function () {
  'use strict';
  const SC = window.SCENES;
  const CASES = (window.CASES || []).slice().sort((a, b) => a.no.localeCompare(b.no));
  let S = null; // 当前打开的档案

  /* 进度存在本机浏览器里（换设备/清缓存会丢，属正常） */
  const PKEY = 'haunt-archive:progress:v1';
  const loadProg = () => { try { return JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { return {}; } };
  let prog = loadProg();
  function save() {
    if (S && st) (prog[S.id] = prog[S.id] || {}).st = st;
    try { localStorage.setItem(PKEY, JSON.stringify(prog)); } catch (e) { /* 隐私模式等：不保存也能玩 */ }
  }
  const RANK = { true: 3, part: 2, lie: 1 };
  /* 触怒等级：贯穿整个调查。到 max 即调查失败，须整个案子重来 */
  const angerMax = () => (S && S.anger && S.anger.max) || 3;
  const angerLabel = (n) => ((S && S.anger && S.anger.labels) || ['平静', '不安', '躁动', '暴怒'])[n] || '';
  /* 事件编号：[贵]H05000001 = [省简称] + 市区代号 + 两位诡异等级 + 六位流水号 */
  const caseCode = (c) => c.sealed
    ? `[■]■■■${String(+c.no).padStart(6, '0')}`
    : `[${c.prov}]${c.city}${String(c.weird).padStart(2, '0')}${String(+c.no).padStart(6, '0')}`;
  const $ = (s, r = document) => r.querySelector(s);
  const stage = $('#stage'), overlay = $('#overlay'), fx = $('#fx');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ABORT = Symbol('abort');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const idx = (id) => S.nodes.findIndex((n) => n.id === id);

  let st, runId = 0, tapResolver = null, typing = false, fast = false;
  const fresh = () => ({ started: false, done: false, i: 0, clues: [], seen: {}, asked: [], anger: 0, answers: null, score: 0 });

  /* ---------------- 声音（WebAudio 现合成，无音频文件） ---------------- */
  const Snd = (() => {
    let ctx = null, on = false, master, droneG, hb = null;
    const noise = (sec) => {
      const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return b;
    };
    const env = (node, t, a, peak, dur) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      node.connect(g); g.connect(master);
    };
    function ensure() {
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      droneG = ctx.createGain(); droneG.gain.value = 0;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
      lp.connect(droneG); droneG.connect(master);
      [43.6, 44.2, 65.4].forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = i === 2 ? 'sine' : 'sawtooth'; o.frequency.value = f;
        const g = ctx.createGain(); g.gain.value = i === 2 ? 0.25 : 0.16;
        o.connect(g); g.connect(lp); o.start();
      });
      const ns = ctx.createBufferSource(); ns.buffer = noise(4); ns.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.8;
      const ng = ctx.createGain(); ng.gain.value = 0.06;
      ns.connect(bp); bp.connect(ng); ng.connect(droneG); ns.start();
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lg = ctx.createGain(); lg.gain.value = 300; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    }
    const api = {
      get on() { return on; },
      enable() { ensure(); if (!ctx) return; ctx.resume(); on = true; droneG.gain.setTargetAtTime(0.55, ctx.currentTime, 1.5); },
      disable() { if (!ctx) return; on = false; droneG.gain.setTargetAtTime(0, ctx.currentTime, 0.3); api.heart(false); },
      stab() {
        if (!on) return;
        const t = ctx.currentTime;
        [233, 247, 349, 370].forEach((f) => {
          const o = ctx.createOscillator(); o.type = 'sawtooth';
          o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.68, t + 1.3);
          env(o, t, 0.01, 0.11, 1.5); o.start(t); o.stop(t + 1.6);
        });
        const n = ctx.createBufferSource(); n.buffer = noise(1); env(n, t, 0.005, 0.32, 0.7); n.start(t);
      },
      thump(t) {
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(72, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.16);
        env(o, t, 0.01, 0.7, 0.26); o.start(t); o.stop(t + 0.3);
      },
      heart(go) {
        if (hb) { clearInterval(hb); hb = null; }
        if (!go || !on) return;
        const beat = () => { const t = ctx.currentTime; api.thump(t); api.thump(t + 0.28); };
        beat(); hb = setInterval(beat, 1150);
      },
      paper() {
        if (!on) return;
        const t = ctx.currentTime, n = ctx.createBufferSource(); n.buffer = noise(0.3);
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
        n.connect(hp); env(hp, t, 0.01, 0.14, 0.25); n.start(t);
      },
      low() {
        if (!on) return;
        const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 55;
        env(o, t, 0.4, 0.45, 3); o.start(t); o.stop(t + 3.1);
      },
      whisper() {
        if (!on) return;
        const t = ctx.currentTime, n = ctx.createBufferSource(); n.buffer = noise(1.6);
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 3;
        n.connect(bp); env(bp, t, 0.25, 0.22, 1.5); n.start(t);
      },
    };
    return api;
  })();

  /* 胶片噪点：开局生成一次静态贴图，CSS 只做平移，避免每帧重绘 */
  try {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const cx = cv.getContext('2d'), img = cx.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    document.documentElement.style.setProperty('--grain', `url(${cv.toDataURL()})`);
  } catch (e) { /* 没有噪点也能玩 */ }

  /* ---------------- 通用小工具 ---------------- */
  const guard = (id) => { if (id !== runId) throw ABORT; };
  const sceneHTML = (scene, v) => (scene && scene.img ? `<img src="${scene.img}" alt="">` : SC.render(scene, v));

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2600);
  }
  /* 每个案子可自定义：灵体称呼、问灵用的计数物（蜡烛/香）、问灵场景、封面图、默认惊吓图 */
  const G = () => (S && S.ghost) || '她';
  const ME = () => (S && S.me) || '你'; // 叙述人称：001 用“你”，002 起用当事人“我”
  const UNIT = () => (S && S.meter) || '蜡烛';
  const OUT = () => (S && S.meterOut) || '一根蜡烛灭了。';
  const SEANCE_SCENE = () => (S && S.seanceScene) || 'altar';
  const SCARE_IMG = () => ({ scene: (S && S.scareScene) || 'girlface' });
  function updateFile() {
    $('#fileCount').textContent = st ? st.clues.length : 0;
    const a = $('#anger'), lv = st ? st.anger || 0 : 0;
    a.hidden = !S || !lv;
    a.textContent = G() + ' · ' + angerLabel(lv);
    a.dataset.lv = lv;
  }
  function addClue(cid) {
    if (!cid || st.clues.includes(cid)) return;
    st.clues.push(cid); updateFile(); save();
    const c = S.clues[cid];
    toast((c.kind === 'fragment' ? '记下' + G() + '的话：' : '收入档案：') + c.title);
  }
  /* 触怒她：熄一根蜡烛、惊吓；到顶返回 true，调用方跳去失败节点 */
  async function angerUp(a = {}) {
    st.anger = (st.anger || 0) + 1; save(); updateFile();
    const dead = st.anger >= angerMax();
    const lines = dead ? (a.deadLines || (S.anger && S.anger.deadLines) || a.lines) : a.lines;
    await scare({ lines: lines || [G() + '生气了。'], img: dead ? a.img || SCARE_IMG() : a.img, sfx: 'stab' });
    if (!dead) toast(G() + '的情绪：' + angerLabel(st.anger) + '　再触怒 ' + (angerMax() - st.anger) + ' 次，调查即告失败');
    return dead;
  }
  function waitTap(id) {
    const h = $('#hint'); if (h) h.classList.add('on');
    return new Promise((r) => (tapResolver = r)).then(() => { if (h) h.classList.remove('on'); guard(id); });
  }
  function onTap(e) {
    if (e && e.target.closest('button, .hot, input, label, a')) return;
    if (typing) { fast = true; return; }
    if (tapResolver) { const r = tapResolver; tapResolver = null; r(); }
  }
  stage.addEventListener('click', onTap);
  document.addEventListener('keydown', (e) => {
    if (!overlay.hidden || !fx.hidden) return;
    if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button, input, label')) { e.preventDefault(); onTap(null); }
  });
  const clickOnce = (el, id) => new Promise((r) => (el.onclick = () => r())).then(() => guard(id));

  async function typeLine(box, L, id) {
    if (typeof L === 'string') L = { t: L };
    if (L.scene !== undefined) setFrame(L.scene, L.v);
    if (L.sfx && Snd[L.sfx]) Snd[L.sfx]();
    if (L.clear) box.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'ln ' + (L.cls || '');
    if (L.who) { const w = document.createElement('span'); w.className = 'who'; w.textContent = L.who; p.appendChild(w); }
    const t = document.createElement('span'); p.appendChild(t); box.appendChild(p);
    typing = true; fast = false;
    const chars = [...L.t];
    for (let k = 0; k < chars.length; k++) {
      if (fast) { t.textContent = L.t; break; }
      t.textContent += chars[k];
      if (k % 6 === 0) box.scrollTop = box.scrollHeight;
      await wait('，。？！…—：'.includes(chars[k]) ? 150 : L.slow ? 95 : 38);
      if (id !== runId) { typing = false; throw ABORT; }
    }
    typing = false; fast = false;
    box.scrollTop = box.scrollHeight;
  }

  function layout(scene, v, extra = '') {
    stage.innerHTML =
      (scene ? `<div class="frame in" id="frame" data-scene="${typeof scene === 'string' ? scene : 'img'}">${sceneHTML(scene, v)}</div>` : '') +
      `<div class="panel ${scene ? '' : 'solo'}"><div class="lines" id="lines" aria-live="polite"></div>${extra}<div class="hint" id="hint">轻触继续</div></div>`;
  }
  function setFrame(scene, v) {
    let f = $('#frame');
    if (!f) return;
    f.innerHTML = sceneHTML(scene, v);
    f.dataset.scene = typeof scene === 'string' ? scene : 'img';
    f.classList.remove('in'); void f.offsetWidth; f.classList.add('in');
  }

  /* ---------------- 弹层：查看资料 / 照片 / 档案 ---------------- */
  function openViewer(inner, cls = '') {
    return new Promise((res) => {
      overlay.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true">${inner}<button class="act close" id="vclose">放下</button></div>`;
      overlay.hidden = false;
      const b = $('#vclose'); b.focus({ preventScroll: true });
      $('.sheet', overlay).scrollTop = 0;
      const esc = (e) => { if (e.key === 'Escape') done(); };
      const done = () => { overlay.hidden = true; overlay.innerHTML = ''; document.removeEventListener('keydown', esc); res(); };
      b.onclick = done;
      overlay.onclick = (e) => { if (e.target === overlay) done(); };
      document.addEventListener('keydown', esc);
    });
  }
  /* 圆形公章：外圈文字 + 五角星，半透明压在落款上 */
  const sealSVG = (text) => {
    const uid = 'sp' + Math.random().toString(36).slice(2, 8);
    return `<svg class="seal" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="${uid}" d="M60 60 m-41 0 a41 41 0 1 1 82 0"/></defs>
      <circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" stroke-width="4"/>
      <text font-size="13" font-weight="700" fill="currentColor" letter-spacing="1"><textPath href="#${uid}" startOffset="50%" text-anchor="middle">${text}</textPath></text>
      <polygon fill="currentColor" points="60,40 65.9,56.2 83,56.2 69.2,66.4 74.4,82.8 60,73 45.6,82.8 50.8,66.4 37,56.2 54.1,56.2"/></svg>`;
  };
  /* 红头文件：发文机关 / 红线 / 份号 文号 / 密级 缓急 / 标题 / 主送 / 正文 / 落款盖章 / 页脚红线 */
  const officialHTML = (c) => {
    const o = c.official;
    return `<article class="doc doc-red"><div class="doc-src">${c.source}</div>
      <div class="red-paper">
        <div class="red-org">${o.org}</div><div class="red-rule"></div>
        <div class="red-meta"><span>${o.serial || ''}</span><span>${o.no || ''}</span></div>
        ${o.secret ? `<div class="red-mark">${o.secret}</div>` : ''}${o.urgency ? `<div class="red-mark">${o.urgency}</div>` : ''}
        <h3 class="red-title">${o.title}</h3>
        ${o.to ? `<p class="red-to">${o.to}</p>` : ''}
        <div class="red-body">${c.body}</div>
        <div class="red-sign"><div>${o.sign}</div><div>${o.date}</div>${o.seal ? sealSVG(o.seal) : ''}</div>
        <div class="red-foot"><span>— ${o.page || '1'} —</span></div>
      </div>
      ${c.after ? `<div class="doc-body red-after">${c.after}</div>` : ''}</article>`;
  };
  const clueHTML = (c) => c.official ? officialHTML(c) :
    `<article class="doc doc-${c.kind}"><div class="doc-src">${c.source}</div><h3>${c.title}</h3><div class="doc-body">${c.body}</div></article>`;
  const photoHTML = (p) => `<figure class="photo"><div class="photo-img">${sceneHTML(p.scene, p.v)}</div><figcaption>${p.caption}</figcaption></figure>`;

  async function openFiles() {
    for (;;) {
      const pick = await new Promise((res) => {
        const docs = st.clues.filter((c) => S.clues[c].kind !== 'fragment');
        const frags = st.clues.filter((c) => S.clues[c].kind === 'fragment');
        const list = (arr) => arr.map((c) => `<li><button class="file-item" data-c="${c}"><b>${S.clues[c].title}</b><small>${S.clues[c].source}</small></button></li>`).join('');
        overlay.innerHTML = `<div class="sheet files" role="dialog" aria-modal="true"><h3>调查档案</h3>
          ${st.clues.length ? '' : '<p class="empty">还没有收集到任何东西。</p>'}
          ${docs.length ? `<h4>资料 · ${docs.length}</h4><ul>${list(docs)}</ul>` : ''}
          ${frags.length ? `<h4>${G()}说过的话 · ${frags.length}</h4><ul>${list(frags)}</ul>` : ''}
          <button class="act close" id="vclose">合上</button></div>`;
        overlay.hidden = false;
        overlay.querySelectorAll('.file-item').forEach((b) => (b.onclick = () => res(b.dataset.c)));
        $('#vclose').onclick = () => res(null);
        overlay.onclick = (e) => { if (e.target === overlay) res(null); };
      });
      if (!pick) { overlay.hidden = true; overlay.innerHTML = ''; return; }
      await openViewer(clueHTML(S.clues[pick]), 'doc');
    }
  }

  /* ---------------- 惊吓层 ---------------- */
  async function scare(sc = {}) {
    fx.hidden = false;
    fx.innerHTML = (sc.img ? `<div class="fx-img">${sceneHTML(sc.img.scene, sc.img.v)}</div>` : '') + '<div class="fx-lines"></div>';
    fx.className = 'fx on';
    (Snd[sc.sfx || 'stab'] || Snd.stab)();
    if (!reduce) { document.body.classList.add('shake'); setTimeout(() => document.body.classList.remove('shake'), 520); }
    if (sc.img) { await wait(sc.imgMs || 900); fx.querySelector('.fx-img').classList.add('gone'); await wait(300); }
    const box = fx.querySelector('.fx-lines');
    for (const t of sc.lines || []) {
      const p = document.createElement('p'); p.textContent = t; box.appendChild(p);
      await wait(1150);
    }
    const h = document.createElement('div'); h.className = 'hint on'; h.textContent = '轻触继续'; box.appendChild(h);
    await new Promise((r) => {
      const k = (e) => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); fin(); } };
      const fin = () => { document.removeEventListener('keydown', k); fx.onclick = null; r(); };
      fx.onclick = fin; document.addEventListener('keydown', k);
    });
    fx.className = 'fx'; fx.hidden = true; fx.innerHTML = '';
  }

  /* ---------------- 节点类型 ---------------- */
  const R = {};

  R.chapter = async (n, id) => {
    stage.innerHTML = `<div class="chap" role="heading" aria-level="2"><div class="kicker">${n.kicker}</div><h2>${n.title}</h2><div class="hint on" id="hint">轻触继续</div></div>`;
    Snd.low();
    await waitTap(id);
  };

  R.text = async (n, id) => {
    layout(n.scene, n.v);
    const box = $('#lines');
    for (const L of n.lines) {
      /* { doc: 'clueId' }：直接摊开一份资料并收入档案 */
      if (L && L.doc) { Snd.paper(); await openViewer(clueHTML(S.clues[L.doc]), 'doc'); guard(id); addClue(L.doc); continue; }
      await typeLine(box, L, id); await waitTap(id);
    }
  };

  R.post = async (n, id) => {
    stage.innerHTML = `<div class="post-wrap" id="pw"><article class="post">
      <div class="forum">${n.forum}</div><h3>${n.title}</h3>
      <div class="meta"><span class="uname">${n.author}</span><span class="time">楼主 · ${n.time}</span></div>
      <div class="body">${n.body.map((p) => `<p>${p}</p>`).join('')}</div>
      <div class="replies" id="replies"></div></article>
      <button class="act" id="go" hidden>放下手机</button></div>`;
    const box = $('#replies'), pw = $('#pw');
    for (const r of n.replies) {
      await wait(r.delay || 1400); guard(id);
      const d = document.createElement('div');
      d.className = 'reply ' + (r.cls || '');
      d.innerHTML = `<div class="meta"><span class="uname">${r.name}</span><span class="time">${r.time}</span></div><p>${r.text}</p>`;
      box.appendChild(d);
      if (r.sfx && Snd[r.sfx]) Snd[r.sfx]();
      if (r.cls === 'ghost') pw.scrollTop = pw.scrollHeight;
    }
    const b = $('#go'); b.hidden = false;
    await clickOnce(b, id);
  };

  R.album = (n, id) =>
    new Promise((res, rej) => {
      const key = (k) => n.id + ':' + k;
      stage.innerHTML = `<div class="explore"><p class="prompt">${n.prompt}</p>
        <div class="grid">${n.photos.map((p, k) => `<button class="thumb ${st.seen[key(k)] ? 'seen' : ''}" data-k="${k}" aria-label="第 ${k + 1} 张照片">${sceneHTML(p.scene, p.v)}</button>`).join('')}</div>
        <p class="sys">点开每一张照片。</p><button class="act" id="go" hidden>${n.done || '继续'}</button></div>`;
      const go = $('#go');
      const check = () => { if (n.photos.every((_, k) => st.seen[key(k)])) go.hidden = false; };
      stage.querySelectorAll('.thumb').forEach((b) => (b.onclick = async () => {
        const k = +b.dataset.k, p = n.photos[k], first = !st.seen[key(k)];
        await openViewer(photoHTML(p), 'photo-sheet');
        if (id !== runId) return;
        st.seen[key(k)] = 1; b.classList.add('seen');
        if (first && p.scare) await scare(p.scare);
        check();
      }));
      check();
      go.onclick = () => (id === runId ? res() : rej(ABORT));
    });

  R.explore = async (n, id) => {
    const key = (k) => n.id + ':' + k;
    stage.innerHTML = `<div class="frame in" id="frame">${sceneHTML(n.scene, n.v)}${n.hots
      .map((h, k) => `<button class="hot ${st.seen[key(k)] ? 'seen' : ''}" data-k="${k}" style="left:${h.x}%;top:${h.y}%"><span class="ring" aria-hidden="true"></span><span class="lbl">${h.label}</span></button>`)
      .join('')}</div><div class="panel"><div class="lines" id="lines"></div><button class="act" id="go" hidden>${n.done || '继续'}</button></div>`;
    const go = $('#go');
    const check = () => { if (n.hots.every((_, k) => st.seen[key(k)])) go.hidden = false; };
    stage.querySelectorAll('.hot').forEach((b) => (b.onclick = async () => {
      const k = +b.dataset.k, h = n.hots[k], first = !st.seen[key(k)];
      Snd.paper();
      await openViewer(clueHTML(S.clues[h.clue]), 'doc');
      if (id !== runId) return;
      st.seen[key(k)] = 1; b.classList.add('seen'); addClue(h.clue);
      if (first && h.scare) await scare(h.scare);
      check();
    }));
    const box = $('#lines');
    await typeLine(box, n.prompt, id);
    await typeLine(box, { t: '点开画面里的东西看看。', cls: 'sys' }, id);
    check();
    await clickOnce(go, id);
  };

  R.scare = async (n, id) => { await scare(n); guard(id); };

  R.seance = async (n, id) => {
    stage.innerHTML = `<div class="frame in" id="frame"></div><div class="panel seance">
      <div class="candles" id="cdl" aria-label="剩余${UNIT()}"></div><div class="lines" id="lines" aria-live="polite"></div>
      <div class="qs" id="qs"></div><div class="hint" id="hint">轻触继续</div></div>`;
    const draw = () => {
      const lit = Math.max(0, angerMax() - st.anger);
      setFrame(SEANCE_SCENE(), { lit });
      $('#cdl').innerHTML = `<span>${UNIT()}</span>${'<i class="c on"></i>'.repeat(lit)}${'<i class="c"></i>'.repeat(angerMax() - lit)}`;
    };
    draw(); Snd.heart(true);
    const box = $('#lines');
    const okLeft = () => n.questions.some((q, k) => q.ok && !st.asked.includes(k));
    if (st.anger && n.angerNote) { await typeLine(box, { t: n.angerNote.replace('{n}', ['', '一', '两', '三'][st.anger] || st.anger), cls: 'sys' }, id); await waitTap(id); box.innerHTML = ''; }
    await typeLine(box, { t: n.prompt, cls: 'sys' }, id);
    while (okLeft()) {
      if (st.asked.length) box.innerHTML = `<p class="ln sys">${G()}还在。${ME()}还可以问。</p>`;
      const k = await new Promise((res) => {
        const qs = $('#qs');
        qs.innerHTML = n.questions.map((q, k) => (st.asked.includes(k) ? '' : `<button class="q" data-k="${k}">${q.q}</button>`)).join('');
        qs.querySelectorAll('.q').forEach((b) => (b.onclick = () => res(+b.dataset.k)));
      });
      guard(id);
      $('#qs').innerHTML = '';
      st.asked.push(k);
      const q = n.questions[k];
      box.innerHTML = '';
      await typeLine(box, { t: q.q, who: ME() + '问', cls: 'ask' }, id);
      await wait(600); guard(id);
      Snd.whisper();
      for (const L of q.reply) { await typeLine(box, L, id); await waitTap(id); }
      if (q.fragment) addClue(q.fragment);
      if (!q.ok) {
        const dead = await angerUp({ lines: q.scareLines || [OUT()], img: q.img });
        guard(id); draw();
        if (dead) { Snd.heart(false); return { goto: S.failNode }; }
      }
    }
    $('#qs').innerHTML = '';
    box.innerHTML = '';
    for (const L of n.finale) { await typeLine(box, L, id); await waitTap(id); }
    st.seanceDone = true; Snd.heart(false);
    setFrame(SEANCE_SCENE(), { lit: 0 });
    if (n.finaleFragment) addClue(n.finaleFragment);
    await scare(n.finaleScare);
    guard(id);
  };

  R.deduction = async (n, id) => {
    const a = st.answers || { q1: [], q2: null, q3: null, q4: null };
    stage.innerHTML = `<form class="dedu" id="dform"><p class="prompt">${n.prompt}</p>
      <fieldset><legend>${n.q1.title}</legend><p class="sub">${n.q1.sub}</p>
      ${n.q1.items.map((it, k) => `<label class="opt" for="q1_${k}"><input type="checkbox" id="q1_${k}" name="q1" value="${k}" ${a.q1.includes(k) ? 'checked' : ''}><span><b>${it.t}</b><small>${it.src}</small></span></label>`).join('')}
      </fieldset>
      ${n.qs.map((q, j) => `<fieldset><legend>${q.title}</legend>${q.opts.map((o, k) => `<label class="opt" for="q${j + 2}_${k}"><input type="radio" id="q${j + 2}_${k}" name="q${j + 2}" value="${k}" ${a['q' + (j + 2)] === k ? 'checked' : ''}><span>${o}</span></label>`).join('')}</fieldset>`).join('')}
      <button class="act" type="button" id="files2">翻看档案</button>
      <button class="act strong" id="go" type="submit" disabled>结案</button></form>`;
    const f = $('#dform');
    const radio = (name) => { const el = f.querySelector(`input[name=${name}]:checked`); return el ? +el.value : null; };
    const read = () => ({ q1: [...f.querySelectorAll('input[name=q1]:checked')].map((i) => +i.value), q2: radio('q2'), q3: radio('q3'), q4: radio('q4') });
    f.onchange = () => { const r = read(); st.answers = r; $('#go').disabled = !(r.q1.length && r.q2 != null && r.q3 != null && r.q4 != null); };
    f.onchange();
    $('#files2').onclick = openFiles;
    await new Promise((res) => (f.onsubmit = (e) => { e.preventDefault(); res(); }));
    guard(id);
    const r = read();
    const lies = n.q1.lies;
    const q1ok = r.q1.length === lies.length && lies.every((x) => r.q1.includes(x));
    const score = (q1ok ? 1 : 0) + (r.q2 === n.qs[0].ans ? 1 : 0) + (r.q3 === n.qs[1].ans ? 1 : 0) + (r.q4 === n.qs[2].ans ? 1 : 0);
    st.score = score;
    const end = r.q2 === n.qs[0].trap || score <= 1 ? n.endings.lie : score === 4 ? n.endings.true : n.endings.part;
    return { goto: end };
  };

  /* 选择：选项可带 anger（触怒）和 clue */
  R.choice = async (n, id) => {
    layout(n.scene, n.v);
    const box = $('#lines');
    for (const L of n.lines || []) { await typeLine(box, L, id); await waitTap(id); }
    box.innerHTML = '';
    await typeLine(box, { t: n.prompt, cls: 'sys' }, id);
    const panel = box.parentElement;
    const qs = document.createElement('div'); qs.className = 'qs'; panel.insertBefore(qs, $('#hint'));
    const k = await new Promise((res) => {
      qs.innerHTML = n.options.map((o, k) => `<button class="q" data-k="${k}">${o.t}</button>`).join('');
      qs.querySelectorAll('.q').forEach((b) => (b.onclick = () => res(+b.dataset.k)));
    });
    guard(id); qs.remove();
    const o = n.options[k];
    box.innerHTML = '';
    for (const L of o.lines || []) { await typeLine(box, L, id); await waitTap(id); }
    if (o.clue) addClue(o.clue);
    if (o.anger && (await angerUp(o.anger))) return { goto: S.failNode };
    guard(id);
  };

  R.ending = async (n, id) => {
    layout(n.scene, n.v);
    const box = $('#lines');
    for (const L of n.lines) { await typeLine(box, L, id); await waitTap(id); }
    if (n.report) { await openViewer(clueHTML(S.clues[n.report]), 'doc'); guard(id); addClue(n.report); }
    const note = (n.note || '').replace('{score}', st.score);
    stage.innerHTML = `<div class="chap end end-${n.kind}"><div class="kicker">${n.kicker}</div><h2>${n.title}</h2>
      <p class="endnote">${note}</p><div class="end-acts">
      ${n.kind === 'part' || n.kind === 'lie' ? '<button class="act strong" id="redo">重新推理</button>' : ''}
      ${n.kind === 'fail' && st.cp ? `<button class="act strong" id="retry">${retryLabel()}</button>` : ''}
      <button class="act" id="files3">翻看档案</button><button class="act" id="home3">返回档案库</button><button class="act" id="restart">从头再来</button></div></div>`;
    Snd.heart(false);
    st.done = true;
    if (n.kind === 'fail') st.failed = true;
    const p = (prog[S.id] = prog[S.id] || {});
    if (n.kind === 'fail') p.failed = (p.failed || 0) + 1;
    else if (!p.best || RANK[n.kind] > RANK[p.best]) p.best = n.kind;
    save();
    $('#files3').onclick = openFiles;
    $('#home3').onclick = hub;
    $('#restart').onclick = () => { st = fresh(); updateFile(); save(); cover(); };
    if ($('#retry')) $('#retry').onclick = retryChapter;
    const redo = $('#redo');
    if (redo) redo.onclick = () => run(idx(S.deductionNode));
    return { stop: true };
  };

  /* ---------------- 流程 ---------------- */
  async function run(i) {
    const id = ++runId;
    tapResolver = null; typing = false; fast = false;
    Snd.heart((st.anger || 0) >= angerMax() - 1);
    st.i = i; save();
    const n = S.nodes[i];
    if (!n) return;
    if (n.type === 'chapter') { // 章节存档点：调查失败时回到这里
      const { cp, ...rest } = st;
      st.cp = { i, title: n.title, kicker: n.kicker, snap: JSON.parse(JSON.stringify(rest)) };
      save();
    }
    stage.scrollTop = 0;
    try {
      const out = await R[n.type](n, id);
      guard(id);
      if (out && out.stop) return;
      if (out && out.goto) return run(idx(out.goto));
      if (n.next) return run(idx(n.next));
      run(i + 1);
    } catch (e) {
      if (e !== ABORT) console.error(e);
    }
  }

  function cover() {
    runId++;
    const resumable = st && st.started && !st.done && st.i > 0;
    const retryable = st && st.done && st.failed && st.cp;
    stage.innerHTML = `<div class="cover">
      <div class="cover-art">${SC.render(S.coverScene || 'girlface')}</div>
      <div class="kicker case-code">事件编号 ${caseCode(S)}</div><h1>${S.title}</h1>
      <p class="tag">${S.tagline}</p>
      <div class="cover-acts">
        ${resumable ? '<button class="act strong" id="resume">继续调查</button>' : ''}
        ${retryable ? `<button class="act strong" id="retry0">${retryLabel()}</button>` : ''}
        <button class="act ${resumable || retryable ? '' : 'strong'}" id="startS">${resumable || retryable ? '从头调查（有声）' : '开始调查（有声）'}</button>
        <button class="act" id="startM">静音开始</button>
        <button class="act ghost" id="back">← 返回档案库</button></div>
      <p class="warn">${S.warning}</p></div>`;
    stage.scrollTop = 0; // 从档案库进来时，别沿用列表的滚动位置
    const start = (sound) => {
      if (sound) Snd.enable();
      syncSound();
      st = fresh(); st.started = true; updateFile(); save();
      run(0);
    };
    $('#startS').onclick = () => start(true);
    $('#startM').onclick = () => start(false);
    $('#back').onclick = hub;
    if (resumable) $('#resume').onclick = () => run(st.i);
    if (retryable) $('#retry0').onclick = retryChapter;
  }

  /* 调查失败后：恢复到本章开头的存档 */
  function retryChapter() {
    const cp = st.cp;
    st = Object.assign(JSON.parse(JSON.stringify(cp.snap)), { cp, started: true, done: false });
    updateFile(); save();
    run(cp.i);
  }
  const retryLabel = () => `从${st.cp.kicker}「${st.cp.title}」重新调查`;

  /* ---------------- 档案库总览 ---------------- */
  function caseStatus(c) {
    if (c.sealed) return ['sealed', '封存中'];
    const p = prog[c.id];
    if (p && p.best === 'true') return ['closed', '已结案'];
    if (p && p.best) return ['doubt', '存疑结案'];
    if (p && p.st && p.st.started && !p.st.done) return ['open', '调查中'];
    if (p && p.failed) return ['failed', '调查失败'];
    return ['new', '待调查'];
  }
  const stars = (n) => n ? `<i class="on">${'★'.repeat(n)}</i><i>${'★'.repeat(5 - n)}</i>` : '<i>？？？</i>';
  function dossier(c) {
    const [k, label] = caseStatus(c);
    const prog1 = !c.sealed && prog[c.id] && prog[c.id].st && prog[c.id].st.started && !prog[c.id].st.done
      ? ` · 进度 ${Math.round((prog[c.id].st.i / c.nodes.length) * 100)}%` : '';
    return `<li><button class="dossier st-${k}" type="button" data-id="${c.id}" ${c.sealed ? 'aria-disabled="true"' : ''}>
      <span class="d-level">${c.level}</span>
      <span class="d-top"><span class="d-no">${caseCode(c)}</span><span class="d-status">${label}</span></span>
      <span class="d-title">${c.sealed ? '<s>■■■■</s>' : c.title}</span>
      <span class="d-meta">${c.sealed ? '地点 ████ · 年份 ████' : `${c.place} · ${c.year}`}</span>
      <span class="d-sum">${c.sealed ? '本档案尚处封存期，暂不予调阅。' : c.summary}</span>
      <span class="d-foot"><span class="d-weird">诡异等级 ${stars(c.sealed ? 0 : c.weird)}</span>
        <span class="d-time">${c.sealed ? '' : `约 ${c.minutes} 分钟${prog1}`}</span></span>
    </button></li>`;
  }
  function hub() {
    runId++; S = null; st = null;
    tapResolver = null; typing = false; Snd.heart(false);
    overlay.hidden = true; overlay.innerHTML = '';
    document.body.dataset.view = 'hub';
    $('#caseName').textContent = '档案库';
    prog = loadProg();
    const open = CASES.filter((c) => !c.sealed);
    const closed = open.filter((c) => caseStatus(c)[0] === 'closed').length;
    stage.innerHTML = `<div class="hub">
      <header class="hub-head"><div class="hub-en">ANOMALOUS INCIDENT DOSSIERS</div>
        <h1>诡异事件调查档案</h1>
        <p>本库收录经初步核查、现有手段无法解释的非正常事件调查档案。各档案均以当事人视角记录，据其本人陈述、遗留资料及相关笔录整理，所述内容未经证实。涉密部分已作删节处理。调阅人员须遵守保密规定，不得摘抄、外传。</p>
        <p class="hub-rule">编号 <b>[贵]H05000001</b> ＝ 省·市区代号·诡异等级·流水号</p>
        <div class="hub-stats"><span>收录 <b>${CASES.length}</b></span><span>可调阅 <b>${open.length}</b></span><span>已结案 <b>${closed}</b></span><span>封存 <b>${CASES.length - open.length}</b></span></div>
      </header>
      <ol class="dossiers">${CASES.map(dossier).join('')}</ol>
      <p class="hub-foot">调阅记录仅保存于本终端</p></div>`;
    stage.scrollTop = 0;
    stage.scrollTop = 0;
    stage.querySelectorAll('.dossier').forEach((b) => (b.onclick = () => {
      const c = CASES.find((x) => x.id === b.dataset.id);
      if (c.sealed) { toast(caseCode(c) + ' 尚处封存期，暂不予调阅。'); return; }
      openCase(c.id);
    }));
  }
  function openCase(id) {
    S = CASES.find((c) => c.id === id);
    prog = loadProg();
    st = (prog[id] && prog[id].st) || fresh();
    document.body.dataset.view = 'case';
    $('#caseName').textContent = S.title;
    updateFile();
    cover();
  }

  function syncSound() {
    const b = $('#btnSound');
    b.setAttribute('aria-pressed', Snd.on ? 'true' : 'false');
    b.textContent = Snd.on ? '声音 开' : '声音 关';
  }
  $('#btnSound').onclick = () => { Snd.on ? Snd.disable() : Snd.enable(); syncSound(); };
  $('#btnFile').onclick = () => { if (S) openFiles(); };
  $('#btnHome').onclick = hub;

  /* 发布后页面热更新时保留进度 */
  const hot = window.claude && window.claude.hot;
  try { hot && hot.snapshot && hot.snapshot(() => ({ caseId: S && S.id, st })); } catch (e) { /* ignore */ }
  function boot(data) {
    syncSound();
    // 开发用：?case=档案id&node=节点id 直接跳到该节点（并给齐全部档案），方便写新故事时调试
    let q = null;
    try { q = new URLSearchParams(location.search); } catch (e) { /* ignore */ }
    const jump = q && q.get('node');
    if (jump) {
      const c = CASES.find((x) => !x.sealed && (!q.get('case') || x.id === q.get('case')));
      if (c) {
        openCase(c.id);
        if (idx(jump) >= 0) { st = fresh(); st.started = true; st.clues = Object.keys(S.clues); updateFile(); return run(idx(jump)); }
      }
    }
    if (data && data.caseId && data.st && CASES.some((c) => c.id === data.caseId)) {
      openCase(data.caseId); st = data.st; updateFile();
      return st.started && !st.done ? run(st.i) : cover();
    }
    hub();
  }
  if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
})();
