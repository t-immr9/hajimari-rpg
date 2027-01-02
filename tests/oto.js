/* ============================================================
 * 曲と 楽器の 検査
 *   node tests/oto.js          … 全部
 *   node tests/oto.js hj-kazu  … 1つの 大地だけ
 *   node tests/oto.js hakaru   … 曲ごとの 大きさの 表だけ 出す(コースの oto の vol を 決める とき)
 * 1. 1曲の 中で lead・chord・bass・drum(あれば)の 長さの 合計が 同じ。つなぐ 所の しるし。オープニングの 絵と 曲の 長さ。(ブラウザなし)
 * 2. 6つの 場面(町・草原・ダンジョン・戦い・ボス・オープニング)で、その 大地の 曲が、その 組の 楽器で、正しい 時に 鳴る。戦いと ボスは 5周。つなぎ目が ずれない、部品が たまらない。オフで すぐ 止まる。
 *    音の 時計は、本物の エンジンを OfflineAudioContext で 動かして 進める(パソコンが 混み合って いても 結果が 変わらない)。
 *    1度に 鳴る 音の もとの 数が、前の 太鼓の ときより ふえない。
 * 3. 大きさ: 4つの 大地が 同じ くらい、アレンジする 前の 曲より 大きくない、割れない、戦いと ボスの 曲の 上でも 正解と まちがいの 効果音が 聞こえる。太鼓が、小さい スピーカーでも うもれない。
 *    音の もと: 1回だけ 作って 使い回す 太鼓・ふちなど・シンバルが、部品を 重ねる 手本(先生の 資料)と 同じ 音。大地ごとに 5MB より 小さい。少しずつ 作れる。
 * 4. 本物の 音の 時計で: 曲が 変わると 前の 音が 残らない・前の 記録の オンと オフが そのまま 使える・oto の ない コースは もとの 音・音の 部品が 使えない 機械でも 遊べる(太鼓だけ 作れない ときは、太鼓だけ 鳴らない)。
 * Chrome(または Edge)を 画面なしで 動かす。見つからないときは「とばす」。MATHRPG_OTO=0 で とばせる(tests/check.js から)
 * ============================================================ */
'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), ARG = process.argv[2], HAKARU_ONLY = ARG === 'hakaru', ONLY = HAKARU_ONLY ? undefined : ARG; process.argv.length = 2; if (ONLY) process.argv.push(ONLY);
const M = require('../engine.js'), { inChrome, findChrome } = require('./movie.js'), LOAD = require('./load.js'), IDS = (ONLY ? [ONLY] : LOAD.files()).filter(function (id) { return M.courses[id].oto; });
const J = JSON.stringify, BASE = pathToFileURL(path.join(__dirname, '..', 'index.html')).href, SONGS = ['town', 'field', 'dungeon', 'battle', 'boss', 'movie']; let checks = 0, fails = 0;
const ok = function (c, t) { checks++; if (!c) { fails++; console.log('  ✗ ' + t); } return !!c; };

/* 楽器の 見分け方(先生が えらんだ 手本の 数。エンジンの 表は 見ない)。lead: [波の 形, 高さの 倍率]。hajiku: はじく 音の もとの 名前 [伴奏, 低い 音](なければ 弓の 弦。高さは、もとの 中の 音を 測って たしかめる)。K・M・S: 太鼓の もとの 名前(音が 手本と 同じかは tehonJob)。zure: 和音の ずれ秒 */
const SIGN = {
  umibe: { lead: ['sine', 5.3], hajiku: ['koguitar', 'koguitarLow'], zure: 0.013, K: 'taikoKazu', M: 'kaigara' },
  matsuri: { lead: ['fue', 1], hajiku: ['shamisen', 'shamisenLow'], zure: 0.011, K: 'taikoShiki', M: 'fuchi', S: 'cymbalShiki' },
  yuugure: { lead: ['custom', 1, -2.1], hajiku: ['kiguitar', 'kiguitarLow'], zure: 0.014, K: 'taikoKawa', M: 'mokugi' },
  hoshizora: { lead: ['sine', 2.76], hajiku: null, zure: 0, K: 'taikoOka', M: 'suzu', S: 'cymbalOka' }
};
/* アレンジする 前の 曲の 大きさ(LUFS。2026-12-29 に 同じ 測り方で 測った)。これより 大きくしない */
const MAE = {
  'hj-kazu': { town: -23.7, field: -23.5, dungeon: -24.1, battle: -23.7, boss: -23.5, movie: -23.6 }, 'hj-shiki': { town: -23.7, field: -24.5, dungeon: -25.7, battle: -24.1, boss: -23.7, movie: -23.6 },
  'hj-kawa': { town: -23.7, field: -23.7, dungeon: -24.5, battle: -23.5, boss: -23.7, movie: -24.2 }, 'hj-oka': { town: -23.5, field: -24.1, dungeon: -23.9, battle: -23.5, boss: -23.6, movie: -23.4 }
};
/* 前の 太鼓の ときに、1度に 鳴って いた 音の もとの 数(0.25秒 先の 予約を ふくむ。2027-01-02 に 同じ 測り方で 数えた)。これより ふやさない */
const MAE_KAZU = {
  'hj-kazu': { town: 18, field: 27, dungeon: 18, battle: 36, boss: 29, movie: 21 }, 'hj-shiki': { town: 13, field: 20, dungeon: 10, battle: 29, boss: 27, movie: 14 },
  'hj-kawa': { town: 14, field: 23, dungeon: 10, battle: 30, boss: 25, movie: 11 }, 'hj-oka': { town: 31, field: 41, dungeon: 23, battle: 63, boss: 51, movie: 33 }
};
/* その 大地の 6曲で 使う、使い回す 音の もとの 名前(楽譜から 数える) */
const MOTOS = function (id) { const C = M.courses[id], S = SIGN[C.oto.kumi], o = new Set(), put = function (s, f) { notes(s).l.forEach(function (e) { e.n.forEach(function (x) { o.add(f(x)); }); }); }; SONGS.forEach(function (s) { const m = C.music[s]; if (S.hajiku) { put(m.chord, function (x) { return S.hajiku[0] + HZ(x).toFixed(2); }); put(m.bass, function (x) { return S.hajiku[1] + HZ(x).toFixed(2); }); } put(m.drum, function (x) { return S[x]; }); }); return Array.from(o).sort(); };
const HZ = function (n) { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return 440 * Math.pow(2, ({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + (m[3] - 4) * 12) / 12); };
const notes = function (s) { let at = 0; const l = []; (s ? s.split(' ') : []).forEach(function (x) { const p = x.split(':'); if (p[0] !== '-') l.push({ n: p[0].split('+'), at: at, len: +p[1] }); at += +p[1]; }); return { l: l, total: at }; };
const place = function (id, s) { const C = M.courses[id], d = Object.keys(C.dungeons)[0]; return { town: 'x', field: 'world', dungeon: 'dun:' + d + ':0', battle: 'battle:' + C.dungeons[d].floors[0].enemies[0], boss: 'battle:' + C.dungeons[d].boss, movie: 'movie' }[s]; };

/* その 曲を 正しい 楽器で 鳴らした とき、どの 音が いつ 出る はずか。src: 鳴った もとの ならび。はじめの 低い 音で 時を そろえ、until 秒まで くらべる。ちがいを 返す */
const compare = function (id, song, src, until) {
  const C = M.courses[id], m = C.music[song], S = SIGN[C.oto.kumi], step = 30 / m.tempo, total = notes(m.lead).total, bad = []; let n = 0;
  const near = function (a, b) { return Math.abs(a - b) <= b * 1e-5 + 0.001; };
  const got = { lead: src.filter(function (o) { return S.lead[0] === 'fue' ? o.type === 'custom' : o.type === S.lead[0] && (S.lead[0] === 'custom' ? true : notes(m.lead).l.some(function (e) { return near(o.v, HZ(e.n[0]) * S.lead[1]); })); }).map(function (o) { return { f: S.lead[0] === 'fue' ? o.to : o.v, t: o.t, from: o.first }; }) };
  if (S.lead[0] === 'custom') got.lead = got.lead.filter(function (o, i) { return i % 2 === 0; });      // 1つの 音に 2つの 波。はじめの ほう
  const moto = function (n) { return src.filter(function (o) { return o.type === 'moto' && o.name === n; }); }, mine = (S.hajiku || []).concat([S.K, S.M, S.S]); src.forEach(function (o) { if (o.type === 'moto' && mine.indexOf(o.name) < 0) bad.push('ちがう 楽器 ' + o.name); });
  ['K', 'M', 'S'].forEach(function (k) { got[k] = S[k] ? moto(S[k]) : []; }); if (S.hajiku) { got.chord = moto(S.hajiku[0]); got.bass = moto(S.hajiku[1]); }
  else got.gen = src.filter(function (o) { return o.type === 'custom' && o.det === 0; }).map(function (o) { return { f: o.v, t: o.t }; });
  const low = (S.hajiku ? got.bass : got.gen)[0]; if (!low) return { bad: ['低い 音が 鳴らない'], n: 0 };
  const first = Math.min.apply(null, [m.lead, m.chord, m.bass].map(function (s) { return notes(s).l[0].at; })), t0 = Math.min.apply(null, got.lead.concat(got.chord || got.gen, got.bass || []).map(function (o) { return o.t; })) - first * step;
  const want = {}, put = function (k, f, t, x) { if (t < until - 0.001) (want[k] = want[k] || []).push(Object.assign({ f: f, t: t }, x)); };
  for (let k = 0; t0 + k * total * step < until; k++) {
    const at = function (e) { return t0 + (k * total + e.at) * step; }, L = notes(m.lead).l;
    L.forEach(function (e, i) { const f = HZ(e.n[0]), b = i ? L[i - 1] : k ? L[L.length - 1] : null, on = b && (i ? b.at + b.len === e.at : e.at === 0 && b.at + b.len === total) && b.n[0] !== e.n[0]; put('lead', S.lead[0] === 'custom' ? f + S.lead[2] : f * S.lead[1], at(e), S.lead[0] === 'fue' ? { from: on ? HZ(b.n[0]) : f * 0.985 } : {}); });
    notes(m.chord).l.forEach(function (e) { e.n.forEach(function (x, i) { put(S.hajiku ? 'chord' : 'gen', HZ(x), at(e) + i * S.zure); }); }); notes(m.bass).l.forEach(function (e) { put(S.hajiku ? 'bass' : 'gen', HZ(e.n[0]), at(e)); });
    notes(m.drum).l.forEach(function (e) { e.n.forEach(function (x) { put(x, 0, at(e)); }); });
  }
  const order = function (a, b) { return Math.abs(a.t - b.t) > 0.0005 ? a.t - b.t : a.f - b.f; };
  Object.keys(got).forEach(function (k) {
    const g = got[k].map(function (o) { return { f: o.f === undefined ? o.v || 0 : o.f, t: o.t, from: o.from }; }).filter(function (o) { return o.t < until - 0.001; }).sort(order), w = (want[k] || []).sort(order); n += w.length;
    if (g.length !== w.length) bad.push(k + ' の 数 ' + g.length + '(正しくは ' + w.length + ')');
    for (let i = 0; i < w.length && i < g.length; i++) if (!near(g[i].f, w[i].f) || Math.abs(g[i].t - w[i].t) > 0.0005 || (w[i].from && !near(g[i].from, w[i].from))) { bad.push(k + ' の ' + (i + 1) + 'つ目 ' + J([g[i], w[i]])); break; }
  });
  return { bad: bad, n: n };
};

const WALK = 'document.getElementById("hudl") && document.getElementById("hudl").textContent.length > 3 && document.getElementById("cv")';      // 地図が 出て、動ける
/* ページより 先に: 作った 音の 部品を 数える。off(長さ秒)なら、エンジンの 音の 時計を OfflineAudioContext に して、80ミリ秒の くり返しを その 時計で 動かす */
const HOOK = function (off) {
  return '(' + function (off) {
    const R = window.__r = { src: [], room: 0, on: 0, node: 0, max: [], out: new Set(), ctx: null, err: [], made: 0 }, B = (window.BaseAudioContext || window.AudioContext).prototype, con = AudioNode.prototype.connect, dis = AudioNode.prototype.disconnect, linked = new Set(), AP = AudioParam.prototype;
    window.addEventListener('error', function (e) { R.err.push(e.message); }); window.addEventListener('unhandledrejection', function (e) { R.err.push(String(e.reason)); });
    const ex = AP.exponentialRampToValueAtTime, sv = AP.setValueAtTime; AP.exponentialRampToValueAtTime = function (v) { this.__to = v; return ex.apply(this, arguments); }; AP.setValueAtTime = function (v) { if (this.__first === undefined) this.__first = v; return sv.apply(this, arguments); };
    const watch = function (n, rec) { const s = n.start; n.start = function (t, o) { R.src.push(rec(t, o)); R.on++; n.addEventListener('ended', function () { R.on--; }); return s.apply(n, arguments); }; return n; };
    const co = B.createOscillator, cs = B.createBufferSource, cc = B.createConvolver, cb = B.createBuffer;
    B.createOscillator = function () { const n = co.call(this); return watch(n, function (t) { const f = n.frequency; return { type: n.type, v: f.value, to: f.__to, first: f.__first, det: n.detune.value, t: t }; }); };
    B.createBufferSource = function () { const n = cs.call(this); return watch(n, function (t, o) { const b = n.buffer, B = n.context.__moto, k = Object.keys(B).filter(function (x) { return B[x] === b; })[0] || '?', q = /^(\D+)([\d.]+)?$/.exec(k); return { type: k === 'saa' ? 'saa' : 'moto', name: q[1], f: q[2] ? R.pitch(b) : 0, off: o || 0, t: t }; }); };
    /* はじく 音の もとの 高さ: いちばん 強い 高さを 音符の 高さの 中から さがす */
    R.pitch = function (b) { if (b.__f) return b.__f; const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(b.sampleRate * 0.5)); let best = 0; for (let k = 36; k <= 90; k++) { const f = 440 * Math.pow(2, (k - 69) / 12), c = 2 * Math.cos(2 * Math.PI * f / b.sampleRate); let p = 0, q = 0; for (let i = 0; i < n; i++) { const s = d[i] + c * p - q; q = p; p = s; } const e = p * p + q * q - c * p * q; if (e > best) { best = e; b.__f = f; } } return b.__f; };
    B.createConvolver = function () { R.room++; const n = cc.call(this); n.__room = 1; return n; }; B.createBuffer = function () { R.made++; return cb.apply(this, arguments); };
    /* out: スピーカーに つながって いる 曲の 出口(ひびきの 部品も つながる もの)。効果音は 1つずつ 直に つなぐので 数えない */
    AudioNode.prototype.connect = function (t) { if (!linked.has(this)) { linked.add(this); R.node++; } if (this.__room) t.__song = 1; if (t === this.context.destination) R.out.add(this); return con.apply(this, arguments); };
    AudioNode.prototype.disconnect = function () { if (linked.delete(this)) R.node--; R.out.delete(this); return dis.apply(this, arguments); };
    R.outs = function () { return Array.from(R.out).filter(function (n) { return n.__song; }).length; };
    if (!off) return;
    const si = window.setInterval, ci = window.clearInterval; let tick = null; window.setInterval = function (f, ms) { if (ms === 80) { tick = f; return 'oto'; } return si.apply(window, arguments); }; window.clearInterval = function (n) { if (n === 'oto') tick = null; else ci(n); };
    window.AudioContext = function () { const c = R.ctx = new OfflineAudioContext(2, Math.ceil(off * 24000), 24000); Object.defineProperty(c, 'state', { get: function () { return 'running'; } }); return c; };
    /* 80ミリ秒ごとに 時計を 止めて、エンジンの くり返しを 1回 動かす。end 秒で オフに する */
    R.run = function (end) {
      const c = R.ctx, go = OfflineAudioContext.prototype.resume; let k = 1;
      const next = function () { const t = k++ * 0.08; if (t < off - 0.05) c.suspend(t).then(function () { next(); setTimeout(function () { if (tick) tick(); R.max.push([c.currentTime, R.on, R.node]); if (!R.stop && c.currentTime >= end) { R.stop = c.currentTime; R.nstop = R.src.length; document.getElementById('snd').onclick(); } go.call(c); }, 0); }); };
      next(); return c.startRendering().then(function (b) {
        const d = b.getChannelData(0), top = function (a, z) { let m = 0; for (let i = Math.floor(a * 24000); i < z * 24000 && i < d.length; i++) m = Math.max(m, Math.abs(d[i])); return m; };
        return { src: R.src, room: R.room, made: R.made, moto: Object.keys(c.__moto).filter(function (k) { return c.__moto[k].numberOfChannels; }), max: R.max, stop: R.stop, more: R.src.length - R.nstop, before: top(R.stop - 1, R.stop), after: top(R.stop + 0.1, off), err: R.err };
      });
    };
  }.toString() + ')(' + (off || 0) + ');';
};
const visit = async function (c, q) { await c.send('Page.navigate', { url: 'about:blank' }); await c.until('location.href === "about:blank"'); await c.send('Page.navigate', { url: BASE + q }); return c.until('document.readyState === "complete" && location.search === ' + J(q)); };
const HOOKS = new Map(), hookOn = async function (c, js) { const h = await c.send('Page.addScriptToEvaluateOnNewDocument', { source: js }), un = function () { return c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: h.identifier }); }; HOOKS.set(c, (HOOKS.get(c) || []).concat(un)); return un; };      // 1つの ブラウザを 使い回すので、仕事が 終わるたびに はずす(HOOKS)

/* 2. 1つの 場面 */
const PEAK = {};
const sceneJob = function (id, song) {
  return async function (c) {
    const m = M.courses[id].music[song], len = notes(m.lead).total * 30 / m.tempo, five = song === 'battle' || song === 'boss', end = len * (five ? 5 : 1) + (song === 'movie' ? -0.6 : 2.5), at = id + ' の ' + song + ': ';      // 5周の あと 6周目の はじめまで。さいごに オフに する
    await hookOn(c, HOOK(end + 1.5)); await visit(c, '?course=' + id + '&debug=' + place(id, song));
    if (!ok(await c.until('window.MathRPG && document.getElementById("snd") && ' + (five ? '/あらわれた/.test(document.getElementById("msg").textContent)' : song === 'movie' ? 'document.getElementById("mv")' : WALK), 20000), at + '場面が 開く')) return;
    ok(await c.ev('document.getElementById("snd").textContent === "♪オフ" && !window.__r.ctx'), at + 'はじめは オフ');
    /* 音の もとを 少しずつ 作り終えてから、はじめから 鳴らし直す(作る 間に 検査の 時計が 先に 進まない ように) */
    const first = await c.ev('document.getElementById("snd").onclick(); Object.keys(window.__r.ctx.__moto).filter(function (k) { return window.__r.ctx.__moto[k].numberOfChannels && k !== "hibiki" && k !== "saa"; })'); ok(!first.length, at + '押した ときに、太鼓と はじく 音の もとを まとめて 作らない(画面を 止めない) ' + J(first)); ok(await c.until('MathRPG.oto.left() === 0', 20000), at + '音の もとが できる');
    const r = await c.ev('document.getElementById("snd").onclick(); window.__r.src = []; window.__r.room = 0; document.getElementById("snd").onclick(); window.__r.run(' + end + ')'), q = compare(id, song, r.src, r.stop + 0.1);
    ok(!q.bad.length && q.n > 20, at + '正しい 曲が 正しい 楽器で、正しい 時に 鳴る ' + J(q)); ok(r.room === 1 && !r.err.length, at + 'ひびきは 1つ、エラーなし ' + J([r.room, r.err]));
    const all = MOTOS(id).concat(['hibiki', 'saa']); ok(r.made === r.moto.length && r.moto.every(function (k) { return all.indexOf(k) >= 0; }), at + '音の もとは 1つずつ 1回だけ、その 大地で 使う ものだけを 作る ' + J([r.made, r.moto.length, r.moto.filter(function (k) { return all.indexOf(k) < 0; })]));
    ok(!r.more && r.before > 0.005 && r.after === 0, at + 'オフに すると 0.1秒 たつ 前に 止まる ' + J([r.more, r.before, r.after])); const last = r.max[r.max.length - 1]; ok(last[1] === 0, at + '止めた あと、鳴って いる 部品が 残らない ' + J(last));
    const top = function (k, i) { return Math.max.apply(null, r.max.filter(function (x) { return x[0] >= k * len && x[0] < Math.min((k + 1) * len, r.stop); }).map(function (x) { return x[i]; })); }; PEAK[id + ' ' + song] = [top(0, 1), top(0, 2)];
    if (five) { const on = [0, 1, 2, 3, 4].map(function (k) { return top(k, 1); }), nd = [0, 1, 2, 3, 4].map(function (k) { return top(k, 2); }); PEAK[id + ' ' + song] = [Math.max.apply(null, on), Math.max.apply(null, nd)]; ok(on[4] <= on[1] + 4 && nd[4] <= nd[1] + 14 && on[4] < 90, at + '5周しても 部品が たまらない(鳴って いる 数 ' + on + '、つながって いる 数 ' + nd + ')'); }
    ok(PEAK[id + ' ' + song][0] <= MAE_KAZU[id][song], at + '1度に 鳴る 音の もとが、前の 太鼓の ときより ふえない ' + PEAK[id + ' ' + song][0] + '(前 ' + MAE_KAZU[id][song] + ')');
  };
};

/* 使い回す 音と 手本(先生の 資料 50 の 数。鈴は 前からの 音)を くらべる。手本は、部品を 重ねて 鳴らす。[名前, ちがいの 大きさ(dB), 1/100秒ごとの 大きさの ちがい] */
const TEHON = async function () {
  const G = MathRPG.oto.GAKKI, SR = 48000, T0 = 512 / SR, out = [], ren = async function (f) { const c = new OfflineAudioContext(1, 2.5 * SR, SR); f(c, c.destination); return (await c.startRendering()).getChannelData(0); };
  const noise = function (c) { const n = SR * 3, b = c.createBuffer(1, n, SR), d = b.getChannelData(0); let s = 2027; for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) % 2147483648; d[i] = s / 1073741824 - 1; } const x = c.createBufferSource(); x.buffer = b; return x; };
  const fil = function (c, type, f, Q) { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = Q; return x; };
  const nami = function (c, o, hi, lo, drop, a, up, hold, ring, t) { const x = c.createOscillator(), g = c.createGain(); if (hi === lo) x.frequency.value = hi; else { x.frequency.setValueAtTime(hi, t); x.frequency.exponentialRampToValueAtTime(lo, t + drop); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + up); g.gain.setTargetAtTime(0, t + up + hold, ring); x.connect(g); g.connect(o); x.start(t); };
  const saa = function (c, o, fs, v, up, hold, ring, t, from, end) { const n = noise(c), g = c.createGain(); let at = n; fs.forEach(function (x) { at.connect(x); at = x; }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.setTargetAtTime(0, t + hold, ring); at.connect(g); g.connect(o); n.start(t, from); n.stop(t + end); };
  const taiko = function (hi, lo, drop, up, mix, ring, skin) { return function (c, o) { mix.forEach(function (a, i) { nami(c, o, hi * (i + 1), lo * (i + 1), drop, a, up, 0.008, ring[i], T0); }); saa(c, o, [fil(c, 'bandpass', skin[0], 0.8), fil(c, 'lowpass', skin[0] * 1.8, 1)], skin[1], up / 2, up / 2 + 0.004, skin[2], T0, 0, 0.19); }; };
  const utsu = function (l, up, ue) { return function (c, o) { l.forEach(function (p) { nami(c, o, p[0] * ue, p[0], 0.012, p[1], up, 0, p[2], T0 + (p[3] || 0)); }); }; }, fuchi = utsu([[410, 0.46, 0.018], [655, 0.44, 0.015], [980, 0.20, 0.010]], 0.002, 1.06);
  const cym = function (up, ring, from, to, dark, vol) { return function (c, o) { saa(c, o, [fil(c, 'highpass', 480, 0.6)].concat([0, 1].map(function () { const l = fil(c, 'lowpass', from, 0.6); l.frequency.setValueAtTime(from, T0); l.frequency.setTargetAtTime(to, T0 + up, dark); return l; })), vol, up, up, ring, T0, 0.3, 2.4); }; };
  const L = {
    taikoKazu: taiko(190, 105, 0.06, 0.005, [0.66, 0.46, -0.42, 0.28, -0.16], [0.085, 0.06, 0.045, 0.035, 0.025], [520, 0.8, 0.012]), taikoShiki: taiko(145, 66, 0.08, 0.003, [0.7, -0.42, 0.48, 0.44, 0.36, -0.26], [0.12, 0.08, 0.065, 0.05, 0.04, 0.032], [650, 1.1, 0.012]),
    taikoKawa: taiko(125, 64, 0.09, 0.01, [0.72, -0.48, 0.52, 0.46, 0.32, -0.18], [0.13, 0.085, 0.065, 0.05, 0.04, 0.03], [380, 0.5, 0.014]), taikoOka: taiko(110, 52, 0.12, 0.011, [0.76, -0.5, 0.56, 0.56, 0.42, -0.28], [0.17, 0.11, 0.085, 0.065, 0.05, 0.04], [420, 0.6, 0.016]),
    kaigara: function (c, o) { [[1400, 0.90, 0, 0.026], [1000, 0.60, 0.012, 0.018]].forEach(function (p, i) { saa(c, o, [fil(c, 'bandpass', p[0], 1.1), fil(c, 'lowpass', 2400, 0.5)], p[1], 0.010, 0.012, p[3], T0 + p[2], 0.1 + i * 0.3, 0.3); }); },
    fuchi: function (c, o) { fuchi(c, o); saa(c, o, [fil(c, 'bandpass', 800, 1.4)], 0.7, 0.002, 0.003, 0.008, T0, 0, 0.15); }, mokugi: utsu([[520, 0.58, 0.024], [835, 0.28, 0.015], [1240, 0.06, 0.008]], 0.003, 1.04), suzu: utsu([[1175, 0.20, 0.05, 0], [1480, 0.14, 0.045, 0.018], [1760, 0.08, 0.04, 0.036]], 0.006, 1),
    cymbalShiki: cym(0.006, 0.11, 2400, 1100, 0.09, 0.44), cymbalOka: cym(0.06, 0.3, 1900, 750, 0.22, 0.68) };
  for (const k of Object.keys(L)) {
    const a = await ren(L[k]), b = await ren(function (c, o) { const v = G[k](c, o, 0, T0); if (v.all.length !== 1) throw new Error(k + ': 1打の 部品が 1つで ない'); }), n = SR / 100; let e = 0, s = 0, pk = 0, env = 0; for (let i = 0; i < a.length; i++) { e += (a[i] - b[i]) * (a[i] - b[i]); s += a[i] * a[i]; pk = Math.max(pk, Math.abs(a[i])); }
    for (let i = 0; i + n <= a.length; i += n) { let x = 0, y = 0; for (let j = i; j < i + n; j++) { x += a[j] * a[j]; y += b[j] * b[j]; } env = Math.max(env, Math.abs(Math.sqrt(x / n) - Math.sqrt(y / n)) / pk); } out.push([k, 10 * Math.log10(e / s + 1e-12), env]);
  }
  return out;
};
/* その 大地の 6曲の 音の もとを 全部 作る(48000Hz)。大きさ(バイト)、名前、1回に 続けて 計算する いちばん 長い 時間(ミリ秒。3回 測った いちばん 短い もの)*/
const OMOSA = function (id) {
  const O = MathRPG.oto, C = MathRPG.courses[id], K = O.KUMI[C.oto.kumi], songs = Object.keys(C.music).map(function (k) { return C.music[k]; }), r = { ms: 1e9 };
  for (let n = 0; n < 3; n++) {
    const c = new OfflineAudioContext(2, 4800, 48000), k = O.open(c, K, c.destination, 'town', 0.2); O.note(c, K, k.inp, 'lead', O.parse(C.music.town.lead).ev[0], 0, 0.2, false); let top = 0; r.names = O.moto(c, K, songs).map(function (m) { const g = O.calc(c, m); for (;;) { const t = performance.now(), d = g.next().done; top = Math.max(top, performance.now() - t); if (d) break; } return m.name; }).sort(); r.ms = Math.min(r.ms, top); r.bytes = O.bytes(c);
  }
  return r;
};
const tehonJob = async function (c) {
  await visit(c, '?course=' + IDS[0] + '&debug=x'); await c.until('window.MathRPG && MathRPG.oto'); const r = await c.ev('(' + TEHON + ')()'); ok(r.length === 10, '手本と くらべる'); r.forEach(function (x) { ok(x[1] < -30 && x[2] < 0.01, '手本と 同じ 音 ' + J(x)); });
  console.log('  使い回す 太鼓の 音と 手本の ちがい: いちばん 大きい もので ' + (100 * Math.pow(10, Math.max.apply(null, r.map(function (x) { return x[1]; })) / 20)).toFixed(1) + '%');
  for (const id of IDS) { await visit(c, '?course=' + id + '&debug=x'); await c.until('window.MathRPG && MathRPG.courses[' + J(id) + ']'); const q = await c.ev('(' + OMOSA + ')(' + J(id) + ')'); ok(q.bytes < 5e6 && J(q.names) === J(MOTOS(id)), id + ': 音の もとは 5MB より 小さい ' + J([q.bytes, q.names.length, MOTOS(id).length])); ok(q.ms < 20, id + ': 音の もとを 少しずつ 作れる(続けて ' + q.ms.toFixed(1) + 'ミリ秒)'); console.log('  ' + id + ' の 音の もと ' + q.names.length + '個 ' + (q.bytes / 1e6).toFixed(1) + 'MB、続けて 計算する 時間 ' + q.ms.toFixed(1) + 'ミリ秒まで'); }
};

/* 3. 大きさ。ページの 中で 1曲を 音に して 測る。lufs: 耳の 感じ方に 合わせた 大きさ(BS.1770)、peak: いちばん 大きい 値、
   sfx: 効果音の 音の 高さの 近く(上下 1/3オクターブ)で、効果音が 曲より 何 dB 大きいか。曲の いろいろな 所で くらべ、悪い ほうから 1割の 値。
   drum: 小さい スピーカーでも 出る 500〜2000Hz の 7つの 帯の うち、太鼓(K と M べつべつ)が いちばん よく 聞こえる 帯で、打った すぐ あとの 0.04秒の 太鼓が ほかの パートより 何 dB 大きいか。[まん中の 値, 悪い ほうから 1割の 値] */
const HAKARU = function (id, song) {
  const O = MathRPG.oto, C = MathRPG.courses[id], m = C.music[song], K = O.KUMI[C.oto.kumi], SR = 48000, step = 30 / m.tempo, l = [], T0 = 0.05; let total = 0;
  O.PARTS.forEach(function (p) { if (!m[p]) return; const r = O.parse(m[p]); total = r.total; r.ev.forEach(function (e) { l.push({ p: p, e: e, t: T0 + e.at * step }); }); }); l.sort(function (a, b) { return a.t - b.t; });
  const dur = total * step;
  const play = function (only) {      // only: 'drum' なら 太鼓だけ、'hoka' なら 太鼓の ほか。音符は 1秒ずつ 足す(先に 全部 つなぐと とても おそい)
    const c = new OfflineAudioContext(2, Math.ceil((dur + 0.5) * SR), SR), g = c.createGain(), k = O.open(c, K, g, song, C.oto.vol[song]); g.connect(c.destination); O.moto(c, K, [m]); let i = 0;
    const add = function (T) { while (i < l.length && l[i].t < T + 1.2) { const x = l[i++]; if (only && (x.p === 'drum') !== (only === 'drum')) continue; const v = O.note(c, K, k.inp, x.p, x.e, x.t, step, false); let n = v.src.length; v.src.forEach(function (o) { o.onended = function () { if (!--n) v.all.forEach(function (y) { y.disconnect(); }); }; }); } };
    add(0); for (let T = 1; T < dur + 0.4; T++) c.suspend(T).then(function () { add(T); c.resume(); }); return c.startRendering();
  };
  const eff = function (n) { const c = new OfflineAudioContext(1, Math.ceil(0.6 * SR), SR); let t = 0.01; O.SFX[n].forEach(function (x) { const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = x[0]; g.gain.setValueAtTime(0.07, t); g.gain.setValueAtTime(0.07, t + x[1] * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + x[1]); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + x[1] + 0.02); t += x[1]; }); return c.startRendering(); };
  const filt = function (d, b, a) { const o = new Float32Array(d.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < d.length; i++) { const y = b[0] * d[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = d[i]; y2 = y1; y1 = y; o[i] = y; } return o; };
  const kw = function (d) { return filt(filt(d, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, 0.73248077421585]), [1, -2, 1], [-1.99004745483398, 0.99007225036621]); };
  const band = function (d, f) { const w = 2 * Math.PI * f / SR, al = Math.sin(w) * Math.sinh(Math.log(2) / 2 * (2 / 3) * w / Math.sin(w)), a0 = 1 + al, b = [al / a0, 0, -al / a0], a = [-2 * Math.cos(w) / a0, (1 - al) / a0]; return filt(filt(d, b, a), b, a); };
  const pow = function (d, i, n) { let s = 0; for (let k = i; k < i + n && k < d.length; k++) s += d[k] * d[k]; return s / n; };
  return Promise.all([play(), eff('ok'), eff('ng')].concat(m.drum ? [play('drum'), play('hoka')] : [])).then(function (r) {
    const L = r[0].getChannelData(0), Q = r[0].getChannelData(1), kl = kw(L), kr = kw(Q), n = Math.round(0.4 * SR), bl = []; let peak = 0; for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(Q[i]));
    for (let i = 0; i + n < dur * SR; i += n / 4) bl.push(pow(kl, i, n) + pow(kr, i, n)); const lu = function (x) { return -0.691 + 10 * Math.log10(x); }, mean = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }; let g = bl.filter(function (x) { return lu(x) > -70; }); const th = lu(mean(g)) - 10; g = g.filter(function (x) { return lu(x) > th; });
    const mono = new Float32Array(L.length); for (let i = 0; i < L.length; i++) mono[i] = (L[i] + Q[i]) / 2; const out = { id: id, song: song, lufs: lu(mean(g)), peak: peak, sum: peak, sfx: {} };
    if (song === 'battle' || song === 'boss') ['ok', 'ng'].forEach(function (name, k) {
      const e = r[k + 1].getChannelData(0); let at = 0.01; const T = O.SFX[name].map(function (q) { const o = { at: at, n: Math.round((q[1] + 0.06) * SR) }; at += q[1]; o.e = pow(band(e, q[0]), Math.round(o.at * SR), o.n); o.m = band(mono, q[0]); return o; }), v = [];
      for (let t = 1; t < dur - 1; t += 0.13) v.push(Math.max.apply(null, T.map(function (o) { return 10 * Math.log10(o.e / (pow(o.m, Math.round((t + o.at) * SR), o.n) + 1e-12)); }))); v.sort(function (a, b) { return a - b; }); out.sfx[name] = v[Math.floor(v.length * 0.1)];
    });
    if (m.drum) { const nn = Math.round(0.04 * SR), B = [500, 630, 800, 1000, 1260, 1590, 2000].map(function (f) { return [band(r[3].getChannelData(0), f), band(r[4].getChannelData(0), f)]; }); out.drum = {}; ['K', 'M'].forEach(function (k) { const u = l.filter(function (x) { return x.p === 'drum' && x.e.n.split('+')[0] === k; }).map(function (x) { const i = Math.round(x.t * SR); return Math.max.apply(null, B.map(function (b) { return 10 * Math.log10(pow(b[0], i, nn) / (pow(b[1], i, nn) + 1e-12)); })); }).sort(function (a, b) { return a - b; }); out.drum[k] = [u[Math.floor(u.length / 2)], u[Math.floor(u.length * 0.1)]]; }); }
    out.sum = peak + 0.07 * 1.3; return out;      // 効果音(0.07。波の 角の 分を 足す)と 重なった とき
  });
};
const DRUM = { K: [-1, -5], M: [-5, -11] };      // 太鼓の 大きさの 下の きまり [まん中の 値, 悪い ほうから 1割の 値]。前の 太鼓(K)は −17〜−28 / −22〜−35 で、うもれて いた。M(ふち・木・鈴・貝がら)は 前から 聞こえて いて、前より 小さく しない
const measured = [];
const loudJob = function (id, song) { return async function (c) { await visit(c, '?course=' + id + '&debug=x'); await c.until('window.MathRPG && MathRPG.courses[' + J(id) + ']'); measured.push(await c.ev('(' + HAKARU + ')(' + J(id) + ', ' + J(song) + ')')); }; };
const loudCheck = function () {
  const by = function (id, s) { return measured.filter(function (r) { return r.id === id && r.song === s; })[0]; }; if (!ok(measured.length === IDS.length * 6, '大きさ: 全部の 曲を 測る ' + measured.length)) return;
  if (HAKARU_ONLY) IDS.forEach(function (id) { SONGS.forEach(function (s) { const r = by(id, s); console.log('  ' + [id.padEnd(9), s.padEnd(8), 'LUFS ' + r.lufs.toFixed(2) + '(前 ' + (MAE[id] ? MAE[id][s] : '-') + ')', '最大 ' + r.peak.toFixed(3)].concat(r.sfx.ok === undefined ? [] : ['正解 +' + r.sfx.ok.toFixed(1) + 'dB', 'まちがい +' + r.sfx.ng.toFixed(1) + 'dB'], r.drum ? Object.keys(r.drum).map(function (k) { return '太鼓 ' + k + ' ' + r.drum[k].map(function (x) { return x.toFixed(1); }).join(' / ') + 'dB'; }) : []).join('  ')); }); });
  SONGS.forEach(function (s) { const l = IDS.map(function (id) { return by(id, s).lufs; }); ok(Math.max.apply(null, l) - Math.min.apply(null, l) <= 1, s + ': 大地で 大きさが そろう ' + l.map(function (x) { return x.toFixed(1); })); });
  measured.forEach(function (r) { const at = r.id + ' の ' + r.song + ': '; if (MAE[r.id]) ok(r.lufs <= MAE[r.id][r.song] + 0.05, at + '前の 曲より 大きくない ' + r.lufs.toFixed(2)); ok(r.lufs >= -27.5, at + '小さすぎない ' + r.lufs.toFixed(2)); ok(r.sum < 0.9, at + '全部の パートと 効果音が 重なっても 割れない ' + r.sum.toFixed(2)); if (r.sfx.ok !== undefined) ok(r.sfx.ok >= 3.5 && r.sfx.ng >= 3.5, at + '正解と まちがいの 効果音が 聞こえる ' + J(r.sfx)); if (r.drum) ok(['K', 'M'].every(function (k) { return r.drum[k][0] >= DRUM[k][0] && r.drum[k][1] >= DRUM[k][1]; }), at + '小さい スピーカーでも 太鼓が うもれない ' + J(r.drum)); });
};

/* 4. 本物の 時計。曲が 変わる・前の 記録・oto の ない コース・音の 部品が 使えない 機械 */
const tapSnd = async function (c) { const at = await c.ev('(function () { const b = document.getElementById("snd").getBoundingClientRect(); return [(b.left + b.right) / 2, (b.top + b.bottom) / 2]; })()'); for (const t of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type: t, x: at[0], y: at[1], button: 'left', clickCount: 1 }); };      // 本物の タップ(b.click() では、ブラウザが 音の 時計を 止めた まま)
const heard = function (c, n) { return c.until('window.__r.src.length >= ' + n, 20000); };
const changeJob = async function (c) {
  const id = IDS[0], C = M.courses[id], key = 'hajimari:' + id; await hookOn(c, HOOK(0)); await visit(c, '?course=' + id + '&debug=x'); await c.until(WALK); await tapSnd(c); ok(await heard(c, 12) && await c.ev('window.__r.outs()') === 1, '町の 曲が 鳴る');
  await c.ev('window.__r.src = []; document.getElementById("mnu").click()'); await c.until('document.querySelectorAll("#choices .ch").length > 5'); await c.ev('Array.from(document.querySelectorAll("#choices .ch")).filter(function (b) { return b.textContent === "オープニング"; })[0].click()'); await c.until('document.getElementById("mv")');
  ok(await c.until('window.__r.room === 2 && window.__r.outs() === 1', 5000), '曲が 変わると、前の 曲の 音と ひびきが 消える ' + await c.ev('window.__r.outs()')); ok(await c.until('!document.getElementById("mv")', 20000) && await c.until('window.__r.room === 3 && window.__r.outs() === 1', 5000), 'オープニングが 終わると 町の 曲に もどる');
  await tapSnd(c); ok(await c.until('window.__r.outs() === 0 && window.__r.on === 0', 5000) && !(await c.ev('window.__r.err')).length, 'オフに すると 音の 部品が なくなる');
  /* 記録の オンと オフ */
  for (const on of [true, false]) {
    const s = M.newState({ name: 'ソラ', gender: 0, job: 'hero' }); s.sound = on; s.pos = Object.assign({}, C.start); s.seen = { news: 1, movie: 1 }; await visit(c, '?date=2026-12-29'); await c.ev('localStorage.clear(); localStorage.setItem(' + J(key) + ', ' + J(J(s)) + ')');
    await visit(c, '?course=' + id); await c.until('document.querySelector(\'#ov button[data-a="continue"]\')'); await c.ev('document.querySelector(\'#ov button[data-a="continue"]\').click()'); await c.until('document.getElementById("snd").textContent === ' + J(on ? '♪オン' : '♪オフ')); await new Promise(function (r) { setTimeout(r, 500); });
    const r = await c.ev('({ n: window.__r.src.length, room: window.__r.room, snd: document.getElementById("snd").textContent, s: JSON.parse(localStorage.getItem(' + J(key) + ')).sound })'); ok(on ? r.n > 0 && r.room >= 1 && r.snd === '♪オン' && r.s === true : r.n === 0 && r.room === 0 && r.snd === '♪オフ' && r.s === false, '記録の 音の 設定が そのまま 使える ' + J(r));
  }
};
const plainJob = async function (c) {
  const id = IDS[0], m = M.courses[id].music.town, menu = 'document.querySelectorAll("#choices .ch").length > 5';
  const see = async function (js, course, wait) { const un = [await hookOn(c, HOOK(0)), js ? await hookOn(c, js) : null, course ? await c.hook(course) : null].filter(Boolean); await visit(c, '?course=' + id + '&debug=x'); await c.until(WALK); await tapSnd(c); await c.until('window.__r.src.length >= 6', wait || 15000); const r = await c.ev('({ src: window.__r.src, room: window.__r.room, err: window.__r.err, snd: document.getElementById("snd").textContent })'); await c.ev('document.getElementById("mnu").click()'); r.alive = !!await c.until(menu, 5000); r.err = await c.ev('window.__r.err'); for (const u of un) await u(); return r; };
  const moto = function (r) { const n = notes(m.lead).l, b = notes(m.bass).l, near = function (l, v) { return l.some(function (e) { return Math.abs(HZ(e.n[0]) - v) < 0.01; }); }; return r.src.length >= 5 && r.src.every(function (o) { return o.type === 'square' && near(n, o.v) || o.type === 'triangle' && near(b, o.v); }); };
  let r = await see('', 'delete c.oto'); ok(moto(r) && r.room === 0 && r.alive && !r.err.length, 'oto の ない コースは、もとの 音(メロディーと 低い 音だけ) ' + J([r.src.length, r.room, r.err]));
  r = await see('delete BaseAudioContext.prototype.createConvolver;'); ok(moto(r) && r.alive && !r.err.length, 'ひびきの 部品が ない 機械: もとの 音で 鳴り、遊べる ' + J([r.src.length, r.err]));
  r = await see('BaseAudioContext.prototype.createPeriodicWave = BaseAudioContext.prototype.createBufferSource = function () { throw new Error("テスト"); };'); ok(r.src.some(function (o) { return o.type === 'square'; }) && r.alive && !r.err.length, '楽器の 部品が 使えない 機械: もとの 音で 鳴り、遊べる ' + J([r.src.length, r.err]));
  r = await see('BaseAudioContext.prototype.createOscillator = BaseAudioContext.prototype.createGain = function () { throw new Error("テスト"); };', '', 1000); ok(r.alive && !r.err.length && r.snd === '♪オン', '音の 部品が 1つも 使えない 機械でも 遊べる ' + J(r.err));
  /* 太鼓の もとだけ 作れない: 草原で、メロディー・和音・低い 音は いつもの 楽器で 鳴り、太鼓だけ 鳴らない */
  { const S = SIGN[M.courses[id].oto.kumi], un = [await hookOn(c, HOOK(0)), await hookOn(c, '(' + function () { const B = BaseAudioContext.prototype, f = B.createBuffer; B.createBuffer = function (a, n, rate) { const P = this.__plan || {}; if (Object.keys(P).some(function (k) { return P[k].nakute && Math.ceil(P[k].sec * rate) === n; })) { window.__ng = (window.__ng || 0) + 1; throw new Error('テスト'); } return f.apply(this, arguments); }; } + ')();')];
    await visit(c, '?course=' + id + '&debug=' + place(id, 'field')); await c.until(WALK); await tapSnd(c); const on = await heard(c, 60), v = await c.ev('({ n: window.__r.src.map(function (o) { return o.name || o.type; }), ng: window.__ng, room: window.__r.room })'); await c.ev('document.getElementById("mnu").click()');
    ok(on && v.ng > 0 && v.room === 1 && ['chord', 'bass'].every(function (_, i) { return v.n.indexOf(S.hajiku[i]) >= 0; }) && v.n.indexOf(S.K) < 0 && v.n.indexOf(S.M) < 0 && v.n.indexOf('square') < 0 && !!await c.until(menu, 5000) && !(await c.ev('window.__r.err')).length, '太鼓の もとだけ 作れない 機械: 太鼓だけ 鳴らず、ほかは いつもの 楽器で 鳴り、遊べる ' + J([on, v.ng, v.room])); for (const u of un) await u(); }
  r = await see('window.AudioContext = function () { throw new Error("テスト"); };', '', 1000); ok(r.alive && !r.err.length, '音の 時計が 作れない 機械でも 遊べる ' + J(r.err)); r = await see('window.AudioContext = window.webkitAudioContext = undefined;', '', 1000); ok(r.alive && !r.err.length, '音の しくみが ない 機械でも 遊べる ' + J(r.err));
};

(async function () {
  const t0 = Date.now(); console.log('\n■ 曲と 楽器(ブラウザ)'); if (!IDS.length) { console.log('  oto の ある コースが ない'); process.exit(0); }
  IDS.forEach(function (id) {
    const C = M.courses[id], K = M.oto.KUMI[C.oto.kumi]; ok(!!K && !!SIGN[C.oto.kumi] && SONGS.every(function (s) { return C.oto.vol[s] > 0 && !!C.music[s]; }), id + ': 組と、6曲と、曲ごとの 大きさ'); if (!K) return;
    SONGS.forEach(function (s) { const m = C.music[s], P = M.oto.PARTS.filter(function (p) { return m[p]; }), l = P.map(function (p) { return notes(m[p]).total; }); ok(l.length >= 3 && l.every(function (x) { return x === l[0]; }), id + ' の ' + s + ': 使って いる パートの 長さが 同じ ' + l); ok(notes(m.drum).l.every(function (e) { return e.n.every(function (x) { return !!K.drum[x]; }); }), id + ' の ' + s + ': 太鼓の 字が 組に ある');
      const L = notes(m.lead).l, E = M.oto.parse(m.lead).ev, T = notes(m.lead).total; ok(L.length === E.length && L.every(function (e, i) { const a = L[i + 1], z = i === L.length - 1, wrap = z && L[0].at === 0 && e.at + e.len === T && L[0].n[0] !== e.n[0], tie = z ? wrap : a.at === e.at + e.len && a.n[0] !== e.n[0]; return E[i].tie === tie && (z || Math.abs(E[i + 1].from - (tie ? HZ(e.n[0]) : 0)) < 0.01) && (!z || Math.abs(E[0].again - (wrap ? HZ(e.n[0]) : 0)) < 0.01); }), id + ' の ' + s + ': つなぐ 所の しるし'); });
    const sec = notes(C.music.movie.lead).total * 30 / C.music.movie.tempo, total = M.movie.total(M.movie.plan(M.movie.cast(C))) / 1000; ok(total - sec <= 0.5 && sec - total < 4, id + ': オープニングの 絵(' + total + '秒)と 曲(' + sec.toFixed(1) + '秒)が 合う');
  });
  const exe = findChrome(); if (!exe || typeof WebSocket === 'undefined') { console.log('  Chrome / Edge が 見つからないので、ブラウザの 検査は とばす'); process.exit(fails ? 1 : 0); }
  const jobs = []; if (!HAKARU_ONLY) { ['boss', 'battle'].forEach(function (s) { IDS.forEach(function (id) { jobs.push(sceneJob(id, s)); }); }); jobs.push(tehonJob, changeJob, plainJob); ['town', 'field', 'dungeon', 'movie'].forEach(function (s) { IDS.forEach(function (id) { jobs.push(sceneJob(id, s)); }); }); } SONGS.forEach(function (s) { IDS.forEach(function (id) { jobs.push(loudJob(id, s)); }); });
  await inChrome(exe, async function (c) { while (jobs.length) { const j = jobs.shift(); try { await j(c); } catch (e) { ok(false, '検査が 動かない: ' + (e.stack || e)); } for (const un of HOOKS.get(c) || []) await un().catch(function () { /* もう はずした */ }); HOOKS.delete(c); } }, ok); loudCheck();      // 1つの ブラウザを 使い回す

  if (!HAKARU_ONLY) IDS.forEach(function (id) { console.log('  ' + id + ' 1度に 鳴る(0.25秒 先の 予約を ふくむ)音の もとの 数(前 → 今): ' + SONGS.filter(function (s) { return PEAK[id + ' ' + s]; }).map(function (s) { return s + ' ' + MAE_KAZU[id][s] + ' → ' + PEAK[id + ' ' + s][0]; }).join('、')); });
  console.log((fails ? '  ✗ 曲と 楽器: ' + fails + ' 件の 失敗(' : '  ✓ 曲と 楽器: すべて合格(') + checks + ' 件、' + Math.round((Date.now() - t0) / 1000) + '秒)'); process.exit(fails ? 1 : 0);
})();
