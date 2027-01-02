/* ============================================================
 * ふりがな(コースの furigana: true と yomi.js): ブラウザでの 検査
 *   node tests/furigana.js                  … furigana: true の 全コース(大地ごとに 分けて、1つずつ 続けて 動かす。1つ 7分まで)
 *   node tests/furigana.js hj-kazu          … 1つのコースだけ(数の浜 でなければ、下の 1 だけ)
 * 1. 生徒が 見る 画面を 2つの 大きさで 出し、ふりがなが 切れない・ほかの 字に 重ならない・読みの ない 漢字が ない・
 *    ふりがなの ある行と ない行の 高さが 同じ・ふりがなの 上を タップしても ボタンが 押せること。オフでは ふりがなが 1つも 出ない こと。
 * 2. ふつうの 画面(前の 版の セーブ tests/old-save-hj-kazu.json から): はじめは オン、メニューで 切りかえ、記録とは 別に 残る、
 *    「はじめから」でも 残る、記録と 記録のことばは 変わらない。1文字ずつ 出る 文で 行が 動かない。
 * 3. furigana の ない コースでは、何も 変わらない(数の浜から furigana を とって 調べる)。
 * 4. ?course= なしで 開くと 大地を えらぶ 画面(4つ・「つづきから」・4つの 大きさ)。出す 大地が 1つだけなら すぐ 始まる(一覧を かえて 調べる)。
 * 読みの 表と 文の 検査(500問ずつ)は tests/check.js。Chrome(または Edge)を 画面なしで 動かす。見つからないときは「とばす」。
 * ============================================================ */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const M = require('../engine.js'), H = require('./movie.js'), J = JSON.stringify;      // movie.js が コースを 読む(ID を 書けば その 大地だけ)
const CID = 'hj-kazu', KEY = M.furigana.KEY;
/* 画面の 検査で 開く 所。tests/courses/<コースID>.js の screens に 書いて なければ コースから 決める(ボスは その ダンジョンの ボス、ムービーは 場面ごとの まん中) */
const placeOf = function (cid) {
  const C = M.courses[cid], s = require('./load.js').spec(cid).screens || {}, dun = s.dungeon || Object.keys(C.dungeons)[0];
  return { tap: s.tap || [], movie: s.movie || M.movie.plan(M.movie.cast(C)).map(function (p) { return p.at + Math.round(p.ms / 2); }), scroll: s.scroll || ((C.scrolls || [])[0] || {}).id, dungeon: dun, boss: s.boss || C.dungeons[dun].boss,
    longName: s.longName || M.bossIds(C).map(function (b) { return C.enemies[b].name; }).sort(function (a, b) { return b.length - a.length; })[0] };
};
const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
const key = function (c, k) { return c.ev('document.dispatchEvent(new KeyboardEvent("keydown", { key: ' + J(k) + ', bubbles: true })); document.dispatchEvent(new KeyboardEvent("keyup", { key: ' + J(k) + ', bubbles: true }))'); };
const shot = async function (c, name) { if (!process.env.MATHRPG_SHOTS) return; const p = await c.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(process.env.MATHRPG_SHOTS, 'furigana-' + name + '.png'), Buffer.from(p.data, 'base64')); };

/* いちばん 上の 画面で、ふりがなと ほかの 字を くらべる。字の 四角は、行の 高さではなく 字の 大きさで 見る。スクロールする 枠は、見えている 所だけ */
const LOOK = '(function () { const bad = [], V = { l: 0, t: 0, r: innerWidth, b: innerHeight }, S = function (e) { return getComputedStyle(e); }, R = function (e) { return e.getBoundingClientRect(); };' +
  ' const seen = function (e) { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = S(x); if (s.display === "none" || s.visibility === "hidden" || s.opacity === "0" || (x.id === "ename" && document.querySelector("#cutin.on"))) return false; } return true; };' +      /* #ename: 敵の 名前。ボスの 登場(#cutin)の 帯の 後ろに かくれる */
  ' const box = function (e) { const o = { l: V.l, t: V.t, r: V.r, b: V.b, sc: false }; for (let x = e.parentElement; x; x = x.parentElement) { const s = S(x); if (/auto|hidden|scroll/.test(s.overflowX + s.overflowY)) { const q = R(x); o.l = Math.max(o.l, q.left); o.t = Math.max(o.t, q.top); o.r = Math.min(o.r, q.right); o.b = Math.min(o.b, q.bottom); if (/auto|scroll/.test(s.overflowY) && x.scrollHeight > x.clientHeight + 1) o.sc = true; } } return o; };' +
  ' const ink = function (q, f) { const m = (q.top + q.bottom) / 2; return { l: q.left, r: q.right, t: m - f / 2, b: m + f / 2 }; };' +
  ' const top = document.getElementById("mv") || document.getElementById("oth") || document.querySelector("#ov.on") || document.querySelector(".courses") || document.getElementById("app"), txt = [], w = document.createTreeWalker(top, 4); let n;' +
  ' while ((n = w.nextNode())) { if (!n.data.trim() || !seen(n.parentElement)) continue; const f = parseFloat(S(n.parentElement).fontSize), g = document.createRange(), o = box(n.parentElement); g.selectNodeContents(n); Array.from(g.getClientRects()).forEach(function (q) { const k = ink(q, f * 0.86); if (q.width > 1 && k.b > o.t && k.t < o.b) txt.push(Object.assign(k, { s: n.data.slice(0, 10) })); }); }' +
  ' let min = 99; const rts = Array.from(top.querySelectorAll("rt")).filter(seen);' +
  ' rts.forEach(function (rt) { const y = getComputedStyle(rt, "::before"), f = parseFloat(y.fontSize), k = ink(R(rt), f * 0.9), o = box(rt), nm = rt.parentNode.textContent + "(" + rt.getAttribute("data-r") + ")", base = parseFloat(S(rt.parentNode).fontSize); min = Math.min(min, f); if (f > Math.max(8, base * 0.6)) bad.push("ふりがなが 大きすぎる " + nm);' +
  '  if (o.sc) { if (k.b < o.t || k.t > o.b) return; } else if (k.l < o.l - 1 || k.r > o.r + 1 || k.t < o.t - 1 || k.b > o.b + 1) bad.push("切れる " + nm);' +
  '  txt.forEach(function (t) { if (Math.min(k.r, t.r) - Math.max(k.l, t.l) > 1 && Math.min(k.b, t.b) - Math.max(k.t, t.t) > 1.5) bad.push("重なる " + nm + " と " + t.s); });' +
  '  const a = rt.parentNode.nextSibling; if (a && a.nodeType === 3 && /^[、。」』)!?]/.test(a.data)) { const g = document.createRange(); g.setStart(a, 0); g.setEnd(a, 1); if (R(g).top > R(rt.parentNode).bottom - 2) bad.push("行の はじめが " + a.data[0]); } const z = rt.parentNode.previousSibling; if (z && z.nodeType === 3 && /[「『(]$/.test(z.data)) { const g = document.createRange(); g.setStart(z, z.length - 1); g.setEnd(z, z.length); if (R(g).bottom < R(rt.parentNode).top + 2) bad.push("行の おわりが " + z.data.slice(-1)); } });' +
  /* 高さ: 読みを とっても 行の 高さ(1行ぶん)が 同じ。折り返しが 変わる ときは 行の 数だけ ちがう */
  ' const blocks = new Set(); rts.forEach(function (rt) { let e = rt.parentNode; while (/^inline/.test(S(e).display) || S(e).display === "ruby") e = e.parentElement; if (!e.querySelector(".mf, .mr")) blocks.add(e); });' +
  ' blocks.forEach(function (e) { const h = R(e).height, lh = parseFloat(S(e).lineHeight), keep = e.innerHTML; e.querySelectorAll("rt").forEach(function (x) { x.remove(); }); const d = h - R(e).height, k = Math.round(d / lh); e.innerHTML = keep; if (Math.abs(d - k * lh) > 0.6) bad.push("行の 高さが そろわない " + d.toFixed(1) + " " + e.textContent.slice(0, 14)); });' +
  ' Array.from(top.querySelectorAll("button")).filter(seen).forEach(function (b) { if (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1) bad.push("ボタンの 字が 切れる " + b.textContent); });' +
  ' if (document.documentElement.scrollWidth > innerWidth) bad.push("横に はみ出す"); return JSON.stringify({ n: rts.length, min: min, bad: bad.slice(0, 6), miss: (window.__noyomi || []).slice(0, 4) }); })()';

/* 画面の 一覧。[名前, 出し方, ふりがなが 出る はず]。part = 0・1・2 に 分けて 調べる */
const SCREENS = function (c, on, CID) {
  const C = M.courses[CID], P = placeOf(CID), LONG = P.longName, OH = M.otehon.list(C).length ? 1 : 0, NM = 11 + OH;      // NM: メニューの 項目の 数(お手本の ある コースは 1つ 多い)
  const go = async function (q, wait) { await c.go('?course=' + CID + '&furi=' + (on ? 1 : 0) + '&debug=' + q); if (!await c.until(wait, 9000)) throw new Error('画面が 出ない ' + q); };
  const chs = function (n) { return 'document.querySelectorAll("#choices .ch").length >= ' + n; }, ch = function (i) { return c.ev('document.querySelectorAll("#choices .ch")[' + i + '].click()'); };
  const DONE = 'document.getElementById("msg").classList.contains("done")', OV = 'document.querySelector("#ov.on")', ids = Object.keys(C.types), L = [];
  const add = function (part, name, fn, none) { L.push({ part: part, name: name, fn: fn, none: none }); };
  P.tap.forEach(function (x) { add(0, x[0], function () { return go('tap:' + x[1] + ':' + x[2], x[3] ? chs(x[3]) : DONE); }); });
  P.movie.forEach(function (t) { add(0, 'ムービー ' + t, async function () { await go('movie:hold', 'window.__movie'); await c.ev('window.__movie.seek(' + t + ')'); }); });
  if (M.ending.get(C)) {
    add(0, 'おしまいの 場面', async function () { await go('ending:hold', 'window.__movie'); await c.ev('window.__movie.seek(4500)'); });
    add(0, 'クリアの 画面', function () { return go('ending:clear', OV); });
    add(0, '大地を えらぶ', function () { return go('lands', OV); });
  }
  add(0, 'メニュー', function () { return go('menu', chs(NM)); });
  add(0, 'どうぐ', async function () { await go('menu', chs(NM)); await ch(1); await c.until(chs(5) + ' && document.querySelectorAll("#choices .ch").length < 8'); });
  [['つよさ', 0], ['おとも', 2], ['記録のことば', 5]].concat(OH ? [['お手本の 一覧', 8]] : []).forEach(function (x) { add(0, x[0], async function () { await go('menu&otomo=all', chs(NM)); await ch(x[1]); await c.until(OV); }); });
  add(0, '道具屋', function () { return go('shop&rich=1', chs(5)); });
  [['道具を 買う', 0], ['特訓', 1], ['巻物', 2], ['服の 色', 3]].forEach(function (x) { add(0, x[0], async function () { await go('shop&rich=1', chs(5)); await c.ev('window.__old = document.querySelector("#choices .ch")'); await ch(x[1]); await c.until('document.querySelector("#choices .ch") && document.querySelector("#choices .ch") !== window.__old'); }); });
  if (P.scroll) add(0, '公式の巻物', function () { return go('scroll:' + P.scroll, OV); });
  add(0, 'お知らせ', function () { return go('news', '.nws' && 'document.querySelector(".nws")'); });
  add(0, 'ダンジョン', function () { return go('dun:' + P.dungeon + ':0', 'document.getElementById("foes").textContent'); });
  ids.forEach(function (id) {
    add(1, '入力 ' + id, async function () { await go('ask:' + id + ':3', 'document.querySelector("#keys.on")'); await key(c, 'h'); });
    add(1, '解説 ' + id, function () { return go('explain:' + id + ':3', 'document.querySelector("#msg .ex")'); });
  });
  M.otehon.list(C).forEach(function (id) { const n = M.otehon.stages(C.otehon[id], false).length; [0, 3, n - 1].forEach(function (k) { add(2, 'お手本 ' + id + ' ' + k, function () { return go('otehon:' + id + ':' + k, 'document.getElementById("oth")'); }); }); });
  [P.boss].concat(M.bossIds(C).filter(function (b) { return b !== P.boss; })).forEach(function (b) { add(2, 'ボスの 登場 ' + b, async function () { await go('battle:' + b, 'document.querySelector("#cutin.on")'); await sleep(450); }); });
  add(2, 'ボスが あらわれた', function () { return go('battle:' + P.boss, '/あらわれた/.test(document.getElementById("msg").textContent) && ' + DONE); });
  add(2, 'ボス戦', async function () { await go('battle:' + P.boss, '/あらわれた/.test(document.getElementById("msg").textContent) && ' + DONE); await sleep(60); await key(c, 'Enter'); await c.until('document.querySelector("#oth .osk") || ' + chs(4)); await sleep(280); await c.ev('(function () { const b = document.querySelector("#oth .osk"); if (b) b.click(); })()');      /* はじめての 型の お手本は とばす */ await c.until(chs(4)); });
  add(2, 'ボス戦(長い 名前)', async function () { await c.ev('(function () { const s = document.querySelector("#ename .bn span"); if (' + on + ') s.innerHTML = MathRPG.furigana.html(' + J(LONG) + '); else s.textContent = ' + J(LONG) + '; })()'); });
  add(2, 'ボス戦の 入力', async function () { await ch(0); await c.until('document.querySelector("#keys.on")'); await key(c, 'h'); });
  return L;
};
const screenJob = function (cid, sz, on, part, font) {
  return async function (c, ok) {
    let n = 0, rt = 0; await c.size(sz[0], sz[1], 2); const tag = (cid === CID ? '' : cid + ' ') + sz.join('×') + (on ? ' オン ' : ' オフ ') + (font ? font + ' ' : '');
    for (const s of SCREENS(c, on, cid).filter(function (x) { return x.part === part; })) {
      try { await s.fn(); } catch (e) { ok(false, tag + s.name + ': ' + e.message); continue; }
      if (font) await c.ev('(function () { const s = document.createElement("style"); s.textContent = "* { font-family: \'' + font + '\' !important }"; document.head.appendChild(s); })()');
      const m = JSON.parse(await c.ev(LOOK)); n++; rt += m.n;
      ok(!m.bad.length && !m.miss.length, tag + s.name + ': ' + m.bad.concat(m.miss.map(function (x) { return '読みが ない ' + x; })).join(' / '));
      ok(on ? m.n > 0 && m.min >= 8 : m.n === 0 && !await c.ev('!!document.querySelector("ruby, .furi")'), tag + s.name + ': ふりがなの 数 ' + m.n + '・いちばん 小さい 字 ' + m.min + 'px');
      await shot(c, sz[0] + (on ? '-on-' : '-off-') + s.name.replace(/[^\wぁ-んァ-ヶ一-龠]+/g, '_'));
    }
    ok.done(tag + n + ' 画面(ふりがな ' + rt + ' か所)');
  };
};

/* ふつうの 画面で: 設定・記録・タップ・1文字ずつ 出る 文 */
const realJob = async function (c, ok) {
  const C = M.courses[CID], SK = 'hajimari:' + CID, old = fs.readFileSync(path.join(__dirname, 'old-save-' + CID + '.json'), 'utf8'), get = function (k) { return c.ev('localStorage.getItem(' + J(k) + ')'); };
  const furi = function () { return c.ev('document.getElementById("app").classList.contains("furi") && !!document.querySelector("#app ruby")'); }, title = function () { return c.until('document.querySelector("#ov.on [data-a=new]")', 5000); };
  const names = function () { return c.ev('Array.from(document.querySelectorAll("#choices .ch")).map(function (b) { return b.textContent; }).join("/")'); };
  /* 絵の 上の 場所(ふりがなの まん中)を 本当に タップする */
  const tap = async function (sel) { const p = JSON.parse(await c.ev('(function () { const r = document.querySelector(' + J(sel) + ').getBoundingClientRect(); return JSON.stringify([(r.left + r.right) / 2, (r.top + r.bottom) / 2]); })()')); for (const t of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type: t, x: p[0], y: p[1], button: 'left', clickCount: 1 }); };
  await c.size(320, 568, 2); await c.go('?date=2026-12-26'); await c.ev('localStorage.clear(); localStorage.setItem(' + J(SK) + ', ' + J(old) + ')');
  await c.go('?course=' + CID); ok(!!await title() && await furi(), 'はじめは オン');
  let m = JSON.parse(await c.ev(LOOK)); ok(!m.bad.length && m.n > 5, 'はじめの 画面 ' + J(m)); ok(await get(KEY) === null, '切りかえるまで 設定は 保存しない');
  await c.ev('document.querySelector("[data-a=go], [data-a=cont]") || document.querySelector("#ov [data-a]")'); await c.ev('Array.from(document.querySelectorAll("#ov [data-a]")).find(function (b) { return b.textContent === "つづきから"; }).click()');
  await sleep(200); ok(!await c.ev('!!document.querySelector("#ov.on [data-a=new]")'), '前の 版の セーブで つづきから 遊べる');
  for (let i = 0; i < 12 && await c.ev('document.querySelector("#ov.on") ? 1 : document.getElementById("msg").textContent ? 2 : 0'); i++) { await c.ev('(function () { const b = document.querySelector("#ov.on button"); if (b) b.click(); })()'); await key(c, 'Enter'); await sleep(120); }
  const menu = async function () { await c.ev('document.getElementById("mnu").click()'); return c.until('document.querySelectorAll("#choices .ch").length === 12', 4000); };
  ok(!!await menu(), 'メニューが 開く'); const n1 = await names(); ok(/\/お手本\/ふりがな:オン\/大地を えらぶ\/とじる$/.test(n1), 'メニュー ' + n1);
  const pw = async function () { await c.ev('document.querySelectorAll("#choices .ch")[5].click()'); await c.until('document.querySelector("#ov.on .pw")', 3000); const t = await c.ev('(document.querySelector("#ov.on .pw") || {}).textContent'); await c.ev('document.querySelector("#ov.on button").click()'); await c.until('document.querySelectorAll("#choices .ch").length === 12'); return t; };
  const w1 = await pw(), s1 = await get(SK); ok(!!w1, '記録のことばが 出る'); await c.ev('document.querySelectorAll("#choices .ch")[9].click()'); await c.until('/オフ/.test(document.querySelectorAll("#choices .ch")[9].textContent)');
  ok(/ふりがな:オフ/.test(await names()) && !await furi() && !await c.ev('!!document.querySelector("#app ruby")') && await get(KEY) === 'off', 'オフに すると すぐ 消えて、別の 名前で 残る');
  ok(await get(SK) === s1 && !/furi/i.test(s1), '記録は 変わらない'); ok(await pw() === w1, '記録のことばは 変わらない');
  await c.go('?course=' + CID); await title(); ok(!await furi(), 'オフは 読み直しても 残る');
  /* はじめから: オフの ときは これまでどおり ブラウザの 確認 */
  await c.ev('window.__asked = 0; window.confirm = function () { window.__asked++; return true; }; document.querySelector("[data-a=new]").click()'); ok(!!await c.until('document.getElementById("nm")') && await c.ev('window.__asked') === 1 && await get(KEY) === 'off', 'オフ: 「はじめから」でも 設定が 残る');
  await c.ev('localStorage.setItem(' + J(KEY) + ', "on")'); await c.go('?course=' + CID); await title(); ok(await furi(), 'オンに もどる');
  await c.ev('window.__asked = 0; window.confirm = function () { window.__asked++; return true; }'); await tap('#ov [data-a=new]'); ok(!!await c.until('document.querySelector("#ov .sure")') && await c.ev('window.__asked') === 0, 'オン: ゲームの 画面で たしかめる');
  await c.ev('document.querySelector("[data-a=stop]").click()'); ok(!!await title() && await c.ev('document.querySelectorAll("#ov [data-a]").length') === 3 && await get(SK) !== null, 'やめると もとの 画面に もどり、記録は 残る');
  await tap('#ov [data-a] ruby'); ok(!!await c.until('document.querySelector("#ov textarea")', 3000), 'ふりがなの ある 字を タップしても ボタンが 押せる');
  await c.go('?course=' + CID); await title(); await c.ev('document.querySelector("[data-a=new]").click()'); await c.until('document.querySelector("#ov .sure")'); await c.ev('document.querySelector("[data-a=new]").click()'); ok(!!await c.until('document.getElementById("nm")') && await get(KEY) === 'on', 'オン: 「はじめから」で 進み、設定は 残る');
  m = JSON.parse(await c.ev(LOOK)); ok(!m.bad.length && m.n > 5, 'キャラクターを つくる 画面 ' + J(m));
  /* 1文字ずつ 出る 文: 漢字と ふりがなは いっしょに 出て、行は 動かない */
  await c.go('?course=' + CID + '&debug=tap:9:8'); const pos = '(function () { const m = document.querySelector("#msg .mt"), r = Array.from(document.querySelectorAll("#msg ruby")).map(function (e) { const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top)]; }); return JSON.stringify({ r: r, h: document.getElementById("msg").scrollHeight, split: Array.from(document.querySelectorAll("#msg ruby")).filter(function (e) { return getComputedStyle(e).visibility !== getComputedStyle(e.querySelector("rt")).visibility; }).length, hid: Array.from(document.querySelectorAll("#msg ruby")).filter(function (e) { return getComputedStyle(e).visibility === "hidden"; }).length }); })()';
  const seq = []; for (let i = 0; i < 400; i++) { const v = JSON.parse(await c.ev(pos)); if (v.r.length) seq.push(v); if (seq.length && !v.hid) break; await sleep(10); }
  ok(seq.length > 3 && seq[0].hid > 0 && seq.every(function (v) { return J(v.r) === J(seq[0].r) && v.h === seq[0].h && v.split === 0; }), '1文字ずつ 出る 間、行と 折り返しが 動かない(' + seq.length + ' 回 測った)');
  /* ?course= なし: 大地を えらぶ 画面(4つ)。つづきが ある 大地にだけ「つづきから」。題と 文は 指示の とおり。4つの 大きさ × オン・オフで 切れない・指で 下へ 動かせる */
  const LANDS = ['hj-kazu', 'hj-shiki', 'hj-kawa', 'hj-oka'], TXT = '中学校までの 数学を、旅を しながら 学び直そう。どの 大地からでも 始められるよ。', pick = function () { return c.ev('(function () { const w = document.querySelector(".courses"); return JSON.stringify(w && { t: w.querySelector(".t0").textContent + "|" + w.querySelector("h1").textContent + "|" + w.querySelector("p").textContent, a: Array.from(w.querySelectorAll("a")).map(function (a) { return a.getAttribute("href") + (a.querySelector("i") ? " " + a.querySelector("i").textContent : ""); }), rt: w.querySelectorAll("rt").length, wide: w.scrollWidth > w.clientWidth, over: w.scrollHeight - w.clientHeight, y: getComputedStyle(w).overflowY, low: Math.min.apply(null, Array.from(w.querySelectorAll("a")).map(function (a) { return a.getBoundingClientRect().height; })), title: document.title }); })()').then(JSON.parse); };
  const hrefs = function (has) { return J(LANDS.map(function (id) { return '?course=' + id + (has.indexOf(id) >= 0 ? ' つづきから' : ''); })); };
  for (const sz of [[320, 568], [375, 667], [360, 740], [390, 844]]) for (const f of ['on', 'off']) for (const has of [[], [CID], LANDS]) {
    await c.size(sz[0], sz[1], 2); await c.ev('localStorage.clear(); localStorage.setItem(' + J(KEY) + ', ' + J(f) + '); ' + has.map(function (id) { return 'localStorage.setItem(' + J('hajimari:' + id) + ', ' + J(old) + ');'; }).join('')); await c.go('?date=2026-12-27&n=' + has.length); const p = await pick(), at = 'えらぶ 画面 ' + sz.join('×') + ' ' + f + ' つづき ' + has.length + ' ';
    ok(p && p.t === 'はじまりの大地|大地を えらぶ|' + TXT && J(p.a) === hrefs(has) && p.title === 'はじまりの大地 | すうがくRPG', at + J(p)); ok(p && !p.wide && p.y === 'auto' && p.over <= 0 && p.low >= 44 && (f === 'on' ? p.rt > 20 : p.rt === 0), at + '切れない・4つとも 1画面に 入る ' + J(p));
    m = JSON.parse(await c.ev(LOOK)); ok(!m.bad.length, at + J(m)); await shot(c, 'top-' + sz[0] + '-' + f + '-' + has.length);
  }
  await c.size(320, 568, 2); await c.ev('localStorage.clear(); localStorage.setItem(' + J(SK) + ', "こわれた"); localStorage.setItem("hajimari:hj-oka", "{}")'); await c.go(''); { const p = await pick(); ok(p && J(p.a) === hrefs([]), '読めない 記録には「つづきから」を 出さない ' + J(p)); }
  /* 数の浜を おすと はじめの 画面 → 前の 記録の つづきから */
  await c.ev('localStorage.setItem(' + J(SK) + ', ' + J(old) + ')'); await c.go(''); await tap('.courses a ruby'); ok(!!await c.until('location.search === "?course=' + CID + '" && document.querySelector("#ov.on [data-a=new]")', 9000), 'ふりがなの ある 字を タップして 数の浜へ'); await c.ev('document.querySelector("#ov [data-a=continue]").click()'); await sleep(300);
  ok(await c.ev('document.getElementById("hudl").textContent.indexOf("Lv' + JSON.parse(old).lv + '") >= 0') && !await c.ev('!!document.querySelector("#ov.on [data-a=new]")'), 'えらぶ 画面から、前の 記録の つづきから 遊べる');
  /* 出す 大地が 1つだけなら、えらぶ 画面を 出さずに すぐ 始まる(ためしに 一覧を 1つに する) */
  const wrap = function (js) { return c.send('Page.addScriptToEvaluateOnNewDocument', { source: '(function () { let M; Object.defineProperty(window, "MathRPG", { configurable: true, get: function () { return M; }, set: function (v) { M = v; const f = v.visibleCourses; v.visibleCourses = function (l, d) { return ' + js + '; }; } }); })();' }); };
  const one = (await wrap('f(l, d).slice(0, 1)')).identifier; await c.go('?date=2027-04-01'); ok(!!await title() && await furi() && await c.ev('document.querySelector("#ov h1").textContent') === C.title && !await c.ev('!!document.querySelector(".courses")'), '出す 大地が 1つだけなら すぐ 始まる'); await c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: one });
  /* furigana の ない 大地が まざった とき: その 行には 付かない */
  const two = (await wrap('f(l, d).concat([{ id: "kari", title: "仮の大地", sub: "数を 数える" }])')).identifier;
  await c.go('?date=2026-12-26'); ok(await c.ev('document.querySelectorAll(".courses a").length === 5 && document.querySelectorAll(".courses a:not(.furi) ruby").length === 0 && document.querySelectorAll(".courses a.furi").length === 4'), 'furigana の ない 大地の 行には ふりがなが 付かない');
  await c.ev('localStorage.setItem(' + J(KEY) + ', "off")'); await c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: two });
  /* 作っている とちゅうの 大地(index.html の draft: true。今は ない): ファイルが まだ なくても、?course= で 開いて エラーに ならない */
  { const L = require('./load.js'), none = L.listed().filter(function (c) { return c.draft && L.files().indexOf(c.id) < 0; });
    for (const d of none) { await c.go('?course=' + d.id); const t = await c.until('(document.querySelector(".courses") || {}).textContent', 5000); ok(!!t && t.indexOf('「' + d.title + '」は まだ できて いません。') === 0, 'ファイルの ない 大地 ' + d.id + ' を 開いた とき ' + t); } }
  /* 読み(コースの yomi)は 画面でも 使う */
  { await c.ev('localStorage.setItem(' + J(KEY) + ', "on")'); const rd = function () { return c.ev('Array.from(document.querySelectorAll("#ov rt")).filter(function (e) { return e.parentNode.textContent === "大地"; }).map(function (e) { return e.getAttribute("data-r"); }).join("・")'); };      // 題の 下の「はじまりの大地」。ためしに、表と ちがう 読みを わたす
    await c.go('?course=' + CID + '&b=2'); await title(); const r0 = await rd(), undo = await c.hook('c.yomi = { "大地": "おおつち" }'); await c.go('?course=' + CID + '&b=3'); await title(); const r = await rd(); ok(r0 === 'だいち' && r === 'おおつち', 'コースの yomi が 画面に 出る ' + r0 + ' → ' + r); await undo(); }
  /* furigana の ない コース */
  await c.ev('localStorage.setItem(' + J(KEY) + ', "on")'); const undo = await c.hook('delete c.furigana');
  await c.go('?course=' + CID + '&debug=menu'); await c.until('document.querySelectorAll("#choices .ch").length > 5'); const t = await names(); ok(!/ふりがな/.test(t) && !await c.ev('!!document.querySelector("ruby, .furi")'), 'furigana の ない コース: ふりがなも メニューの 項目も ない ' + t); await undo();
  ok.done('設定・記録・はじめから・タップ・1文字ずつ・?course= なし・大地を えらぶ 画面・furigana の ない コース');
};

async function main() {
  const exe = H.findChrome();
  if (!exe) { console.log('■ ふりがな(ブラウザ): Chrome / Edge が 見つからないので とばす'); return 0; }
  if (typeof WebSocket === 'undefined') { console.log('■ ふりがな(ブラウザ): この Node には WebSocket が ないので とばす'); return 0; }
  const jobs = M.courses[CID] ? [realJob] : [];
  Object.keys(M.courses).filter(function (id) { return M.courses[id].furigana; }).forEach(function (id) {
    [[320, 568], [390, 844]].forEach(function (sz) { [true, false].forEach(function (on) { [0, 1, 2].forEach(function (p) { jobs.push(screenJob(id, sz, on, p)); }); }); });
    if (process.env.MATHRPG_FONT) [0, 1, 2].forEach(function (p) { jobs.push(screenJob(id, [320, 568], true, p, process.env.MATHRPG_FONT)); });
  });      // ほかの 文字の 形でも 見る とき
  console.log('\n■ ふりがな(ブラウザ。' + path.basename(exe) + ')');
  let fails = 0, checks = 0, next = 0;
  const worker = async function () {
    while (next < jobs.length) {
      const job = jobs[next++], lines = []; let bad = 0;
      const ok = function (c, msg) { checks++; if (!c) { bad++; if (bad <= 12) lines.push('  ✗ ' + msg); } return c; };
      ok.done = function (msg) { if (!bad) lines.push('  ✓ ' + msg); };
      await H.inChrome(exe, function (c) { return job(c, ok); }, ok);
      fails += bad; if (lines.length) console.log(lines.join('\n'));
    }
  };
  await worker();      // ブラウザは 1つずつ
  console.log(fails ? '  ✗ ふりがな(ブラウザ): ' + fails + ' 件の 失敗' : '  ✓ ふりがな(ブラウザ): すべて合格(' + checks + ' 件)');
  return fails;
}

/* 大地ごとに この ファイルを 別に 動かす(1つずつ。1つが 長く ならない ように)。調べる ことは まとめて 動かす ときと 同じ:
   画面は 大地ごと、ふつうの 画面(realJob)は 数の浜の 分で 動く。もどり値は 失敗した 大地 */
main.each = function (ids) {
  return ids.filter(function (id) {
    const t0 = Date.now(), r = spawnSync(process.execPath, [__filename, id], { stdio: 'inherit', timeout: 1800000 });
    console.log('  (ふりがな ' + id + ': ' + ((Date.now() - t0) / 60000).toFixed(1) + '分)');
    return r.status !== 0;
  });
};
main.ids = function () { return Object.keys(M.courses).filter(function (id) { return M.courses[id].furigana || id === CID; }); };

if (require.main === module) { if (process.argv[2]) main().then(function (f) { process.exit(f ? 1 : 0); }); else process.exit(main.each(main.ids()).length ? 1 : 0); }
module.exports = main;
