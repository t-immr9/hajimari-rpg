/* ============================================================
 * 同じ 型ばかり 続かない 出し方(engine.js の KATA)
 *   node tests/narabi.js                    … 全部の 大地
 *   node tests/narabi.js hj-kazu            … その 大地だけ
 *   node tests/narabi.js hj-kazu node       … ブラウザなしの 所だけ(browser なら ブラウザの 所だけ)
 * 1. 型の 出し方(ブラウザなし): 全部の ダンジョンの 全部の 階・草むら・修行で、3回の 戦いを 1万回ずつ。
 *    どの 階も 型が 3つ 以上。全部 正解なら 1問目の 型が 3回とも ちがう。まちがえても、リベンジ問題の ほかは 同じ 型が 続かない。どの 型も 同じ くらい 出る。
 *    1回の 戦いで 2問・3問 出る とき、型が 1つの 敵、重い 型の 決まり、持ちこした リベンジ、ボス、ない・こわれた 記録も 見る。
 * 2. 通しプレイ(ブラウザ): はじめから 入れる ダンジョンを 1つずつ、入口から ボスに 勝つ まで。
 * 3. 前の 記録(ブラウザ): ダンジョンの 途中で やめた、新しい 項目の ない 記録で 続けられる。ほかの 記録は 変わらない。閉じて 開き直しても、出た 型を おぼえて いる。
 * Chrome(または Edge)を 画面なしで 動かす。見つからないときは とばす。MATHRPG_NARABI=0 で とばせる(tests/check.js から)
 * ============================================================ */
'use strict';
const ARG = process.argv.slice(2), ONLY = ARG.filter(function (a) { return a !== 'node' && a !== 'browser'; })[0], MODE = ARG.filter(function (a) { return a === 'node' || a === 'browser'; })[0]; process.argv.length = 2;
const { inChrome, findChrome } = require('./movie.js'), M = require('../engine.js'), LOAD = require('./load.js'), IDS = LOAD.load(ONLY).filter(function (id) { return M.courses[id]; });
const K = M.kata, H = M.heavy, J = JSON.stringify, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
let checks = 0, fails = 0; const ok = function (c, t) { checks++; if (!c) { fails++; if (fails < 40) console.log('  ✗ ' + t); } return !!c; }; ok.done = function (t) { console.log('  ✓ ' + t); };
const kuji = function (s) { return function () { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/* ---------- 1. 型の 出し方 ---------- */
const nodePart = function (cid) {
  const C = M.courses[cid], rnd = kuji(20270102), t00 = Date.now(); let battles = 0;
  /* KARUI: 型の 名前だけ 同じで、中身を 軽い たし算に した コース。型の 選び方は 問題の 中身を 見ないので、1万回ずつの 所は これで 数える。本物の 型では 回数を へらして 同じ ことを 見る */
  const KARUI = Object.assign({}, C, { types: {} }); Object.keys(C.types).forEach(function (id) { KARUI.types[id] = { name: id, level: 1, gen: function (R) { const a = R.int(1, 400), b = R.int(1, 400); return { text: '計算せよ。', expr: a + ' + ' + b, form: '□', answers: [String(a + b)], num: [a + b], hint: 'たす', explain: ['たす'], mistakes: [] }; } }; });
  /* 場所: 階・草むら・修行。foes は エンジンに 渡す 形 */
  const PLACES = [];
  Object.keys(C.dungeons).forEach(function (d) {
    const D = C.dungeons[d], of = function (f, n) { return f.enemies.map(function (e) { return { eid: e, n: n, types: M.when.floorTypes(f, e) }; }); };
    D.floors.forEach(function (f, n) { PLACES.push({ name: d + ' ' + (n + 1) + '階', kai: true, foes: of(f, n) }); }); PLACES.push({ name: d + ' 修行', kai: true, foes: [].concat.apply([], D.floors.map(of)) });
  });
  Object.keys(C.zones).forEach(function (z) { PLACES.push({ name: z, foes: C.zones[z].enemies.map(function (e) { return { eid: e, n: 0, types: null }; }) }); });
  /* 1回の 戦い。rights: 何問 正解したら 勝つか、miss: 何問目を まちがえるか(なければ 0)。st.carry: 前から 持ちこした リベンジ。もどり値は 出た 型 [{ k: 型の しるし, rv: リベンジか }] */
  const fight = function (course, box, foes, rights, miss, rnd, st) {
    const jun = K.draw(course, K.of(box, 'k'), K.list(course, foes), st.review, rnd), E0 = course.enemies[jun.eid], f = foes.filter(function (x) { return x.eid === jun.eid && x.n === jun.n; })[0], E = f.types ? Object.assign({}, E0, { types: f.types, fields: undefined }) : E0, b = { phase: 1, lastType: null, heavy: 0, out: [], retry: st.carry || null, jun: jun }, out = []; st.carry = null; st.eid = jun.eid; st.n = jun.n; battles++;
    for (let n = 1, r = 0; r < rights && n < 30; n++) {
      const q = M.nextq.make(course, E, b, st.review, st.last, rnd); if (!ok(!!q.q, '問題が 作れる ' + jun.eid)) break; st.last = q.sig; b.retry = null; M.nextq.shown(course, E, b, q); out.push({ k: H.key(q.ref), rv: !!q.rv, heavy: H.is(course, q.ref) });
      if (n === miss) b.retry = { ref: q.ref, sig: q.sig, carried: false }; else { r++; if (q.hold) b.retry = q.hold; }
    }
    return out;
  };
  const kinds = function (foes) { return new Set(K.list(C, foes).map(function (e) { return e.key; })).size; };
  [[KARUI, 10000, 0.06], [C, 300, 0.4]].forEach(function (z) { const X = z[0], N = z[1]; PLACES.forEach(function (p) {
    const t = kinds(p.foes), first = {}, tag = cid + ' ' + p.name; let same3 = 0, same2 = 0, row = 0, bad = 0;
    for (let i = 0; i < N; i++) {
      const box = {}, st = { review: [] }, f = [0, 1, 2].map(function () { return fight(X, box, p.foes, 1, 0, rnd, st)[0].k; }), d = new Set(f).size;
      f.forEach(function (k) { first[k] = (first[k] || 0) + 1; }); if (d === 1) same3++; if (d < Math.min(3, t)) same2++; if (f[0] === f[1] || f[1] === f[2]) row++;
    }
    ok((t >= 3 || !p.kai && t > 1) && !same3 && !same2 && !row, tag + ': 3回の 戦いの 1問目が 3回とも ちがう 型 ' + J([t, same3, same2, row])); const v = Object.values(first), even = 3 * N / t; ok(v.length === t && v.every(function (x) { return Math.abs(x - even) < even * z[2]; }), tag + ': どの 型も 同じ くらい 出る ' + J(first));
    /* 1問ずつ まちがえる: 1問で 勝つ 戦いで 1問目、2問 いる 戦いで 1問目・2問目 */
    [[1, 1], [2, 1], [2, 2]].forEach(function (w) { let run = 0; for (let i = 0; i < Math.max(300, N / 5); i++) {
      const box = {}, st = { review: [] }; let prev = null; for (let n = 0; n < 3; n++) fight(X, box, p.foes, w[0], w[1], rnd, st).forEach(function (q) { if (q.rv) { if (q.k !== prev) bad++; } else if (q.k === prev) run++; prev = q.k; });
    } ok(!run && !bad, tag + ': まちがえても、リベンジ問題の ほかは 同じ 型が 続かない ' + J([w, run, bad])); });
    /* 1回で 2問・3問 出る とき */
    [2, 3].forEach(function (r) { let run = 0; for (let i = 0; i < Math.max(100, N / 5); i++) { const box = {}, st = { review: [] }, a = [].concat.apply([], [0, 1, 2].map(function () { return fight(X, box, p.foes, r, 0, rnd, st); })); for (let k = 1; k < a.length; k++) if (a[k].k === a[k - 1].k) run++; } ok(!run, tag + ': 1回に ' + r + '問 出る ときも 続かない ' + run); });
  }); });
  /* にがてな 型は 同じ 回数の 中で 先に 出やすい */
  { const p = PLACES[0], ids = K.list(C, p.foes).map(function (e) { return e.key; }), t = new Set(ids).size; let n = 0; for (let i = 0; i < 4000; i++) if (fight(KARUI, {}, p.foes, 1, 0, rnd, { review: [ids[1], ids[1]] })[0].k === ids[1]) n++; ok(Math.abs(n / 4000 - 5 / (4 + t)) < 0.04, cid + ': にがてな 型は 出やすい ' + n / 4000); }
  /* 型が 1つの 敵: 2問目から 同じ 階の ほかの 型。型が 2つ 以上の 敵は 自分の 型だけ */
  PLACES.forEach(function (p) { for (let i = 0; i < 300; i++) { const st = { review: [] }, q = fight(KARUI, {}, p.foes, 4, 0, rnd, st), f = p.foes.filter(function (x) { return x.eid === st.eid && x.n === st.n; })[0], own = (f.types || C.enemies[st.eid].types).map(H.key), any = K.list(C, p.foes.filter(function (x) { return x.n === st.n; })).map(function (e) { return e.key; }); ok(own.indexOf(q[0].k) >= 0 && q.every(function (x) { return (own.length > 1 ? own : any).indexOf(x.k) >= 0; }), cid + ' ' + p.name + ': ' + st.eid + ' の 出す 型 ' + J(q)); } });
  /* 重い 型は 3問 続かない(重い 型を 混ぜた、ためしの 敵で)*/
  { const big = C.heavy, kei = K.list(C, PLACES[0].foes)[0].ref, T = Object.assign({}, KARUI, { enemies: { a: { types: big.concat(big.length < 2 ? [{ type: big[0], opt: { a: 1 } }] : [], [kei]), level: 4 }, b: { types: [kei], level: 4 } } }); T.heavy = T.enemies.a.types.slice(0, -1).map(H.key); const foes = [{ eid: 'a', n: 0, types: null }, { eid: 'b', n: 0, types: null }]; let bad = 0, seen = 0; for (let i = 0; i < 1500; i++) { let run = 0; fight(T, {}, foes, 6, i % 4, rnd, { review: [] }).forEach(function (q) { run = q.heavy ? run + 1 : 0; if (run === 2) seen++; if (run > 2) bad++; }); } ok(!bad && seen > 100, cid + ': 重い 型が 3問 続かない ' + J([bad, seen])); }
  /* 持ちこした リベンジ: 1問目に 出て、数えて、そのあとは ふつうに */
  PLACES.forEach(function (p) { const e = K.list(C, p.foes); for (let i = 0; i < 100; i++) { const c = e[i % e.length], box = {}, q = fight(C, box, p.foes, 2, 0, rnd, { review: [], carry: { ref: c.ref, sig: 'x', carried: true } }); ok(q[0].k === c.key && q[0].rv && q[1].k !== q[0].k && box.k.c[c.key] === 1 && box.k.f[c.key] === 1, cid + ' ' + p.name + ': 持ちこし ' + J([c.key, q, box])); } });
  /* ない・こわれた・知らない 型の 記録でも 止まらない。数えた 分は 記録に 残る */
  { const p = PLACES[0], S = M.newState({ name: 'ソラ', gender: 0, job: 'hero' }), e = K.list(C, p.foes); S.dun = { id: Object.keys(C.dungeons)[0], floor: 0, seed: 1, opened: {}, met: {}, kata: {}, x: 1, y: 1 }; K.shown({ K: K.of(S.dun.kata, 0) }, e[0].ref); const R = M.restoreState(JSON.parse(J(S))); ok(J(R.dun) === J(S.dun) && R.dun.kata[0].l === e[0].key && R.dun.kata[0].c[e[0].key] === 1, cid + ': 階で 出た 型の 数が 記録に 残る ' + J(R.dun.kata));
    [undefined, null, 3, 'x', [], { c: null, f: 5, l: {} }, { c: { a: -1, b: 'x', c: NaN }, f: [], l: 'nai' }, { c: { 'mukashi-no-kata': 9 }, f: {}, l: 'mukashi-no-kata' }].forEach(function (v) { const box = v === undefined ? {} : { k: v }, q = [0, 1, 2].map(function () { return fight(C, box, p.foes, 1, 0, rnd, { review: [] })[0].k; }); ok(new Set(q).size === 3, cid + ': こわれた 記録でも 止まらず、3回とも ちがう ' + J(v)); });
    ok(K.draw(C, K.of({}, 'k'), K.list(C, [{ eid: 'nai', n: 0 }]), [], rnd) === null && !K.list(C, [{ eid: p.foes[0].eid, n: 0, types: ['nai'] }]).length, cid + ': ない 敵と ない 型は とばす'); }
  /* ボスは 今までどおり(jun が ない): 同じ くじなら、前の 決め方(pickRef を そのまま)と 同じ 型が 同じ 順に 出る */
  M.bossIds(C).forEach(function (bid) { const E = C.enemies[bid], b = { phase: 1, lastType: null, heavy: 0, out: [], retry: null, jun: null }, r1 = kuji(7), r2 = kuji(7), a = [], w = []; let last = null, run = 0, lt = null; const out = [];
    for (let i = 0; i < 40; i++) { const q = M.nextq.make(C, E, b, [], last, r1); last = q.sig; M.nextq.shown(C, E, b, q); a.push(q.sig);
      const ref0 = { v: null }, q2 = M.freshQuestion(C, E.types, function () { return (ref0.v = M.pickRef(C, M.fields.list(C, E, E.types, out, run, r2), [], lt, run, r2())); }, function () { return Math.floor(r2() * 4294967296); }, i ? w[i - 1] : null); w.push(M.revenge.sig(q2)); run = H.is(C, ref0.v) ? run + 1 : 0; lt = q2.type; const g = M.fields.of(E, ref0.v); if (g >= 0 && out.indexOf(g) < 0) out.push(g); }
    ok(J(a) === J(w), cid + ': ボス ' + bid + ' の 出し方は 前と 同じ'); });
  ok.done(cid + ': 型の 出し方 ' + PLACES.length + 'か所、' + battles + '回の 戦い(' + Math.round((Date.now() - t00) / 1000) + '秒)');
};

/* ---------- 2・3. ブラウザ ---------- */
const browserPart = function (cid) { return async function (c) {
  const C = M.courses[cid], KEY = 'hajimari:' + cid;
  /* 通しプレイ(時計を 8倍 速くする) */
  const fast = await c.send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + function (T) { const st = window.setTimeout.bind(window), si = window.setInterval.bind(window), pn = performance.now.bind(performance); window.setTimeout = function (f, ms) { return st(f, (ms || 0) / T); }; window.setInterval = function (f, ms) { return si(f, (ms || 0) / T); }; performance.now = function () { return pn() * T; }; window.requestAnimationFrame = function (f) { return st(function () { f(performance.now()); }, 16); }; }.toString() + ')(8);' });
  for (const d of Object.keys(C.dungeons).filter(function (x) { return !C.dungeons[x].need; })) {
    const t0 = Date.now(), D = C.dungeons[d]; await c.go('?course=' + cid + '&debug=toushi:' + d); const r = JSON.parse(await c.until('window.__toushi && window.__toushi.done ? JSON.stringify(window.__toushi) : null', 120000) || 'null'), tag = cid + ' ' + d; if (!ok(!!r && !r.err.length && r.floors.length === D.floors.length + 1, tag + ': ボスまで 通せる ' + J(r && [r.err, r.floors.length]))) continue;
    r.floors.forEach(function (f, n) {
      if (n === D.floors.length) return ok(f.won && f.battles.length === 1 && f.battles[0].boss && f.battles[0].types.every(function (x) { return C.enemies[D.boss].types.concat((C.enemies[D.boss].phase2 || {}).types || []).some(function (y) { return (y.type || y) === x; }); }), tag + ': ボスに 勝つ ' + J(f));
      const all = [].concat.apply([], f.battles.map(function (b) { return b.types; })), h = f.battles.map(function (b) { return b.types[0]; }); ok(f.battles.length === 3 && !f.foes && new Set(h).size === 3 && all.every(function (x, i) { return x !== all[i - 1]; }) && f.kata && Object.values(f.kata.c).reduce(function (a, x) { return a + x; }, 0) === all.length, tag + ' ' + (n + 1) + '階: 3回の 戦いで 型が 続かない ' + J(f));
    });
    console.log('  ' + tag + ': ' + r.floors.map(function (f) { return f.battles.map(function (b) { return b.types.join('・'); }).join(' / '); }).join(' | ') + '(' + Math.round((Date.now() - t0) / 1000) + '秒)');
  }
  await c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: fast.identifier });
  /* 前の 記録: ダンジョンの 途中、1回 戦った あと。kata が ない */
  const did = Object.keys(C.dungeons)[0], s0 = M.newState({ name: 'ソラ', gender: 0, job: 'warrior' }); s0.lv = 9; s0.hp = M.rules.maxHp(9, 'warrior'); s0.gold = 321; s0.seen = { movie: 1, news: 1 }; s0.scrolls = {}; s0.otomo = { cur: null, dex: {}, wins: {}, first: 1 }; s0.review = [Object.keys(C.types)[0]]; Object.keys(C.types).forEach(function (t) { s0.flags[M.otehon.key(t)] = 1; }); s0.pos = Object.assign({}, C.start); s0.dun = { id: did, floor: 0, seed: 5, opened: {}, met: { 0: 1 }, x: 0, y: 0, ret: Object.assign({}, C.start) };
  const f = M.dungeon.genFloor(M.dungeon.floorSeed(5, 0)), plain = function (x, y) { return (f.grid[y] || [])[x] === 1; };
  await c.go('?date=2026-12-24'); await c.ev('localStorage.clear(); localStorage.setItem(' + J(KEY) + ', ' + J(J(s0)) + ')');
  const saved = async function () { return JSON.parse(await c.ev('Object.defineProperty(document, "hidden", { configurable: true, get: function () { return true; } }); document.dispatchEvent(new Event("visibilitychange")); delete document.hidden; localStorage.getItem(' + J(KEY) + ')')); };
  const open = async function () { await c.go('?course=' + cid); await c.until('document.querySelector(\'#ov button[data-a="continue"]\')'); await c.ev('window.__err = []; window.addEventListener("error", function (e) { window.__err.push(e.message); }); window.addEventListener("unhandledrejection", function (e) { window.__err.push(String(e.reason)); }); document.querySelector(\'#ov button[data-a="continue"]\').click()'); await sleep(600); };
  const key = async function (k, ms) { await c.ev('document.dispatchEvent(new KeyboardEvent("keydown", { key: ' + J(k) + ', bubbles: true }))'); await sleep(ms || 20); await c.ev('document.dispatchEvent(new KeyboardEvent("keyup", { key: ' + J(k) + ', bubbles: true }))'); };
  await open(); let s = await saved(); const same = function (a, b) { const g = function (o) { const x = JSON.parse(J(o)); delete x.days; delete x.titles; delete x.title; delete x.dun; return J(x); }; return g(a) === g(b); };
  ok(s.dun && s.dun.id === did && s.dun.floor === 0 && s.dun.met[0] === 1 && J(s.dun.kata) === '{}' && J(Object.keys(s0.dun).sort()) === J(Object.keys(s.dun).filter(function (k) { return k !== 'kata'; }).sort()), cid + ': 前の 記録で、ダンジョンの 途中から 続く ' + J(s.dun)); ok(same(s, s0), cid + ': ほかの 記録は そのまま ' + J(Object.keys(Object.assign({}, s, s0)).filter(function (k) { return J(s[k]) !== J(s0[k]); }).map(function (k) { return [k, s0[k], s[k]]; }))); ok(M.password.encode(C, M.restoreState(s)) === M.password.encode(C, M.restoreState(Object.assign(JSON.parse(J(s0)), { titles: s.titles, title: s.title, days: s.days })))      /* 連続日数だけは、きょう 遊んだ 分 ふえる */, cid + ': 記録のことばも 同じ');
  /* 歩いて 戦う → 戦いの とちゅうで 閉じて 開き直す → もう一度。1回目と 2回目の 型が ちがう */
  const got = []; for (let n = 0; n < 2; n++) {
    const met = s.dun.met[0]; let k = 0; for (; k < 80 && s.dun.met[0] === met; k++) { const x = s.dun.x, y = s.dun.y, d = [['ArrowRight', 1, 0], ['ArrowLeft', -1, 0], ['ArrowDown', 0, 1], ['ArrowUp', 0, -1]].filter(function (v) { return plain(x + v[1], y + v[2]); }); if (!ok(d.length > 0, cid + ': 歩ける')) break; await key(d[k % d.length][0], 60); const t0 = Date.now(); do { await sleep(30); s = await saved(); } while (s.dun.x === x && s.dun.y === y && s.dun.met[0] === met && Date.now() - t0 < 1500); }
    for (let i = 0; i < 60 && !(s.dun.kata[0] && Object.keys(s.dun.kata[0].c).length > n); i++) { await key('Enter'); await sleep(120); s = await saved(); if (await c.ev('document.getElementById("keys").classList.contains("on")')) break; }
    s = await saved(); ok(s.dun.met[0] === met + 1 && s.dun.kata[0] && Object.keys(s.dun.kata[0].c).length === n + 1, cid + ': ' + (n + 1) + '回目の 戦いの 型を おぼえる ' + J([k, s.dun])); got.push(s.dun.kata[0] && s.dun.kata[0].l); ok(!(await c.ev('window.__err.length')), cid + ': エラーなし ' + await c.ev('window.__err.join()'));
    const before = J(s.dun.kata); await open(); s = await saved(); ok(J(s.dun.kata) === before, cid + ': 閉じて 開き直しても おぼえて いる ' + J(s.dun.kata));
  }
  ok(got[0] && got[1] && got[0] !== got[1], cid + ': 開き直した あとの 戦いも、ちがう 型 ' + J(got)); ok.done(cid + ': 前の 記録(ダンジョンの 途中)で 続けられる ' + J(got));
}; };
(async function () {
  console.log('\n■ 同じ 型ばかり 続かない'); const exe = findChrome();
  for (const cid of IDS) { const t0 = Date.now(); if (MODE !== 'browser') nodePart(cid); if (MODE === 'node') continue; if (!exe) { console.log('  Chrome が ないので とばす'); continue; } await inChrome(exe, browserPart(cid), ok); console.log('  (' + cid + ': ' + Math.round((Date.now() - t0) / 1000) + '秒)'); }      // ブラウザは 1つずつ
  console.log(fails ? '✗ ' + fails + ' 件の 失敗(検査 ' + checks + ' 件)' : '✓ 同じ 型: すべて合格(検査 ' + checks + ' 件)'); process.exit(fails ? 1 : 0);
})();
