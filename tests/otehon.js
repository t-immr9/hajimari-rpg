/* ============================================================
 * お手本(コースの otehon): ブラウザでの 検査
 *   node tests/otehon.js                    … 全コース
 *   node tests/otehon.js hj-kazu            … 1つのコースだけ(数の浜 でなければ、下の 1 だけ)
 * 1. 4つの 画面の 大きさで、全部の お手本を 1タップずつ 進め、文・式・図・ボタンが 切れないこと、前の 行が 残ること。
 *    考え方・ひとことの 中の 短い 式(2√3・× {3/2}・3 + 2・{1/3}こ分 など)が 2行に 分かれないこと、長い 式でも 横に はみ出さないこと。
 *    練習の 入力画面と、まちがえた あとの 解説に「練習」と「とばす」が 出て、切れないこと。
 * 2. ふつうの 画面(前の 版の セーブ tests/old-save-hj-kazu.json から)で、はじめての 型の 前に 1回だけ 出る・
 *    練習を まちがえても 正解しても HP と 記録が 変わらない・どの 場面でも とばせる・2回目の 戦闘では 出ない・メニューから 見直せる。
 * MATHRPG_SHOTS=フォルダ で 画面写真も 残す。Chrome(または Edge)を 画面なしで 動かす。見つからないときは「とばす」。
 * ============================================================ */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const M = require('../engine.js'), H = require('./movie.js'), J = JSON.stringify;      // movie.js が コースを 読む(ID を 書けば その 大地だけ)
const SIZES = [[390, 844], [375, 667], [360, 740], [320, 568]], sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
const plain = function (s) { return M.util.mathHTML(s).replace(/<[^>]*>/g, ''); };
const shot = async function (c, name) { if (!process.env.MATHRPG_SHOTS) return; const p = await c.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(process.env.MATHRPG_SHOTS, 'otehon-' + name + '.png'), Buffer.from(p.data, 'base64')); };
const key = function (c, k) { return c.ev('document.dispatchEvent(new KeyboardEvent("keydown", { key: ' + J(k) + ', bubbles: true })); document.dispatchEvent(new KeyboardEvent("keyup", { key: ' + J(k) + ', bubbles: true }))'); };
const type = async function (c, s) { for (const ch of s) await key(c, ch); };

/* お手本の 画面: いまの 場面・行の 文字・はみ出し。now = いちばん 新しい 行が 全部 見えているか */
const MEASURE = '(function () { const e = document.getElementById("oth"), q = function (s) { return e.querySelector(s); }, R = function (x) { return x.getBoundingClientRect(); }, bad = [], W = innerWidth, HH = innerHeight, A = R(e);' +
  ' const inn = function (r, o) { return r.left >= o.left - 1 && r.right <= o.right + 1 && r.top >= o.top - 1 && r.bottom <= o.bottom + 1; };' +
  ' Array.from(e.querySelectorAll(".oh, .oh span, .osk, .onx, .ofig svg, .oq .oe, .ob > .oth")).forEach(function (x) { if (!inn(R(x), { left: A.left, right: A.right, top: 0, bottom: HH })) bad.push(x.className + " が 画面の 外"); if (x.scrollWidth > x.clientWidth + 1 && x.tagName !== "svg" && x.clientWidth) bad.push("横に 切れる " + x.textContent); });' +
  ' const l = q(".ol"), n = q(".os.now"), b = q(".ob"), f = R(q(".of")); if (l) { if (l.scrollWidth > l.clientWidth + 1) bad.push("行が 横に 切れる"); if (R(l).bottom > f.top + 1) bad.push("行が ボタンに 重なる"); if (n && !inn(R(n), R(l))) bad.push("新しい 行が 見えない"); if (R(l).height < 100) bad.push("行の 場所が せまい " + R(l).height); Array.from(l.querySelectorAll(".oe, .ot")).forEach(function (x) { const r = R(x); if (r.right > R(l).right + 1 || x.scrollWidth > x.clientWidth + 1) bad.push("行が 切れる " + x.textContent); }); }' +
  ' const hb = R(q(".oh")).bottom; Array.from(e.querySelectorAll(".oq rt, .ob > .olab rt")).forEach(function (x) { if (x.getClientRects().length && R(x).top < hb + 1) bad.push("ふりがなが 題の 下の 線に 重なる " + x.getAttribute("data-r") + " " + (R(x).top - hb).toFixed(1)); });' +
  ' if (b.scrollHeight > b.clientHeight + 1 || document.documentElement.scrollWidth > W) bad.push("はみ出す");' +
  ' return JSON.stringify({ k: +e.getAttribute("data-k"), s: e.getAttribute("data-s"), title: q(".oh span").textContent, rows: l ? Array.from(l.querySelectorAll(".osub, .os")).map(function (x) { return x.className === "osub" ? "#" + x.textContent : (x.querySelector(".oe") ? x.querySelector(".oe").textContent : "") + "|" + x.querySelector(".ot").textContent; }) : Array.from(e.querySelectorAll(".oth")).map(function (x) { return x.textContent; }), q: q(".oq .oe") ? q(".oq .oe").textContent : "", fig: q(".ofig") ? q(".ofig").innerHTML : "", skip: q(".osk").textContent, next: q(".onx").textContent, scroll: l ? l.scrollHeight - l.clientHeight : 0, bad: bad }); })()';
/* 文の 中の 式(エンジンの 分け方は 使わずに さがす)。数・√・分数・かっこを、記号で つないだ もの。「{1/3}こ分」の「こ分」も。文字の 項(3x・x^2・{2/3}x)も */
const ATOM = '[-+]?(?:\\d*√(?:\\{\\d+\\}|\\d+)|\\{\\d+/\\d+\\}|\\d+(?:\\.\\d+)?(?:\\(整数\\))?|\\([-\\d]+\\)|[xy])[xy]?(?:\\^(?:\\{\\d+\\}|\\d))?(?:こ分)?', FORM = new RegExp('(?:[×÷] )?' + ATOM + '(?: [-+×÷=] ' + ATOM + ')*', 'g');
const forms = function (t) { return (t.match(FORM) || []).map(plain); };
/* 式が 2行に 分かれて いないか(字の 高さの まん中が、行の 半分より ずれて いないか。分数は 1つの かたまりで 測る)。list: [[要素の 番号, [式, …]], …](.oth・.ot を 上から 数えて)。もどり値は 分かれた 式 */
const SPLIT = '(function (sel, list) { const bad = [], es = document.querySelectorAll(sel); list.forEach(function (p) { const e = es[p[0]], w = document.createTreeWalker(e, 4), at = []; let n; while ((n = w.nextNode())) for (let i = 0; i < n.length; i++) at.push([n, i]); let from = 0; const lh = parseFloat(getComputedStyle(e).lineHeight);' +
  ' p[1].forEach(function (f) { const i = e.textContent.indexOf(f, from); if (i < 0) { bad.push("ない " + f); return; } from = i + f.length; const y = []; for (let k = i; k < from; k++) { if (/\\s/.test(e.textContent[k])) continue; let r = at[k][0].parentNode.closest(".mf"); if (!r || !e.contains(r)) { r = document.createRange(); r.setStart(at[k][0], at[k][1]); r.setEnd(at[k][0], at[k][1] + 1); } r = r.getBoundingClientRect(); y.push((r.top + r.bottom) / 2); } if (Math.max.apply(null, y) - Math.min.apply(null, y) > lh * 0.5) bad.push(f + "(" + e.textContent + ")"); }); }); return JSON.stringify(bad); })';
/* 文と 座標が、言葉の とちゅうで 行を かえない(tests/wrap.js の BREAKS) */
const LINES = '(function () { const B = ' + require('./wrap.js').BREAKS + ', bad = []; document.querySelectorAll("#oth .oth, #oth .ot, #oth .oqt, #oth .oql, #oth .osub, #oth .oh span").forEach(function (e) { if (e.getClientRects().length) bad.push.apply(bad, B(e)); }); return JSON.stringify(bad); })()';
const svgOf = '(function (f) { const d = document.createElement("div"); d.innerHTML = MathRPG.figure.svg(f); return d.innerHTML; })';

const fitJob = function (cid, sz) {
  return async function (c, ok) {
    const C = M.courses[cid], tag = sz.join('x'); let n = 0, sc = 0, nf = 0;
    await c.size(sz[0], sz[1], 2);
    for (const id of M.otehon.list(C)) {
      const D = C.otehon[id], st = M.otehon.stages(D, false), at = sz.join('×') + ' ' + id + ' ';
      await c.go('?course=' + cid + '&debug=otehon:' + id); if (!ok(!!await c.until('document.getElementById("oth")'), at + 'お手本が 出ない')) continue;
      await sleep(270); const want = [];
      for (let k = 0; k < st.length; k++) {
        if (k) await c.ev('document.querySelector("#oth .onx").click()');
        const m = JSON.parse(await c.ev(MEASURE)), s = st[k]; n++; if (m.scroll > 1) sc++;
        if (s.k === 'step') { if (s.head) want.push('#' + plain(s.head)); want.push(plain(s.e) + '|' + plain(s.t)); } else if (s.k === 'ans') want.push(plain(D.ans) + '|こたえ'); else if (s.k === 'next') want.push('|' + plain(D.next));
        ok(m.k === k && m.s === s.k && m.title === plain(D.title) && m.skip === 'とばす' && m.next === (k === st.length - 1 ? '練習する ▶' : 'つぎへ ▶'), at + k + ': 場面 ' + J([m.k, m.s, m.title, m.skip, m.next]));
        ok(J(m.rows) === J(s.k === 'think' ? D.think.map(plain) : want) && m.q === (s.k === 'think' ? '' : plain(D.q)), at + k + ': 前の 行が 残り、1行ずつ 増える ' + J(m.rows));
        ok(s.fig ? m.fig === await c.ev(svgOf + '(' + J(s.fig) + ')') : m.fig === '', at + k + ': 図が 行に 合う'); ok(!m.bad.length, at + k + ': ' + m.bad.join(' / '));
        { const br = JSON.parse(await c.ev(LINES)); ok(!br.length, at + k + ': 行の かわり目 ' + br.join(' / ')); }
        /* 文の 中の 式が 2行に 分かれない */
        { const texts = s.k === 'think' ? D.think : st.slice(2, k + 1).map(function (x) { return x.k === 'step' ? x.t : x.k === 'next' ? D.next : ''; }), l = texts.map(function (t, i) { return [i, forms(t)]; }).filter(function (x) { return x[1].length; }), sp = JSON.parse(await c.ev(SPLIT + '(' + J(s.k === 'think' ? '#oth .oth' : '#oth .os .ot') + ',' + J(l) + ')')); nf += l.reduce(function (a, x) { return a + x[1].length; }, 0); ok(!sp.length, at + k + ': 式が 2行に 分かれる ' + sp.join(' / ')); }
        await shot(c, tag + '-' + id + '-' + k);
      }
      /* 練習の 入力画面 → まちがえる → 解説 */
      await c.ev('document.querySelector("#oth .onx").click()'); await c.until('document.querySelector(".qans .blank, .opts .opt")');
      const p = JSON.parse(await c.ev('(function () { const b = document.querySelector("#msg .qpr").getBoundingClientRect(), k = document.querySelector("#keys [data-k=back]"), m = document.getElementById("msg").getBoundingClientRect(); return JSON.stringify({ on: document.querySelector("#msg .qpr").textContent, top: b.top - m.top, back: k.textContent, over: k.scrollWidth - k.clientWidth, bad: MathRPG.layoutCheck(document).bad, oth: !!document.getElementById("oth") }); })()'));
      ok(p.on === '練習' && p.top >= 0 && p.back === 'とばす' && p.over <= 0 && !p.bad.length && !p.oth, at + '練習の 入力画面 ' + J(p)); await shot(c, tag + '-' + id + '-p');
      { const nb = await c.ev('document.querySelectorAll(".qans .blank").length'); for (let b = 0; b < nb; b++) { await type(c, '999'); await key(c, 'Enter'); await sleep(30); } }      /* 空欄が 2つの 型は、1つずつ 入れる */
      if (await c.ev('!!document.querySelector(".opts .opt") && !document.querySelector("#msg .qe")')) {      /* 選ぶ 型・ならべる 型で 式が なく 文と 図だけの もの: 正解は 画面から 分からないので、上から えらび、正解だった ときは 練習を やり直す(8回まで) */
        let miss = false;
        for (let r = 0; r < 8 && !miss; r++) {
          if (r) { await c.go('?course=' + cid + '&debug=otehon:' + id); await c.until('document.getElementById("oth")'); await sleep(270); for (let i = 0; i < st.length; i++) await c.ev('document.querySelector("#oth .onx").click()'); await c.until('document.querySelector(".opts .opt")'); }
          const no = await c.ev('document.querySelector(".seq") ? document.querySelectorAll(".opts .opt").length : 1'); for (let i = 0; i < no; i++) { await c.ev('document.querySelectorAll(".opts .opt")[' + i + '].click()'); await sleep(30); }
          await key(c, 'Enter'); await c.until('/正解/.test(document.getElementById("msg").textContent)'); miss = await c.ev('/不正解/.test(document.getElementById("msg").textContent)');
        }
        ok(miss, at + '選ぶ 型で まちがえられる');
      } else if (await c.ev('!!document.querySelector(".opts .opt")')) {      /* 選ぶ 型: 同じ 式の 問題を 作って 正解を 知り、ちがう ものを えらんで けってい */
        const ex = await c.ev('document.querySelector("#msg .qe").textContent'), all = await c.ev('Array.from(document.querySelectorAll(".opts .opt > span")).map(function (b) { return b.textContent; })'); let good = null;
        for (let i = 0; i < 300000 && !good; i++) { const q = M.buildQuestion(C, id, M.util.makeRng(i)); if (plain(q.expr) === ex) good = plain(q.choices.filter(function (o) { return o.ok; })[0].text); }
        if (!good) { const pick = ((require('./load.js').spec(cid).otehon || {}).pick || {})[id]; if (pick) good = pick(ex.replace(/−/g, '-'), all); }      // 式の 種類が 多くて 見つからない 型は、大地の 表の 別計算で 正解を 知る
        const no = all.findIndex(function (t) { return t !== good; }); if (ok(!!good && all.indexOf(good) >= 0 && no >= 0, at + '選ぶ 型の 正解が 分かる ' + ex + J(all))) { await c.ev('document.querySelectorAll(".opts .opt")[' + no + '].click()'); await sleep(30); await key(c, 'Enter'); }
      }
      await c.until('/不正解/.test(document.getElementById("msg").textContent)'); await key(c, 'Enter'); await key(c, 'Enter'); await c.until('document.querySelector("#msg .ex")');
      const x = JSON.parse(await c.ev('(function () { const b = document.querySelector("#msg .exsk"), r = b.getBoundingClientRect(), m = document.getElementById("msg"), q = m.getBoundingClientRect(); return JSON.stringify({ on: document.querySelector("#msg .qpr").firstChild.textContent, b: b.textContent, inn: r.top >= q.top && r.right <= q.right && r.bottom <= q.bottom, h: r.height, over: m.scrollWidth - m.clientWidth }); })()'));
      ok(x.on === '練習' && x.b === 'とばす' && x.inn && x.h >= 36 && x.over <= 0, at + '練習の 解説 ' + J(x)); await shot(c, tag + '-' + id + '-x');
    }
    /* はばより 長い 式: 中で 折り返して、横に はみ出さない */
    for (const k of [0, 3]) {
      const id = M.otehon.list(C)[0]; await c.go('?course=' + cid + '&debug=otehon:' + id + ':' + k); await c.until('document.getElementById("oth")');
      for (const t of ['長い 式 {1/2} + {1/3} + {1/4} + {1/5} + {1/6} + {1/7} + {1/8} + {1/9} + {1/10} + 2√3 × √{15} も 出る', '12 + 34 + 56 + 78 + 90 + 12 + 34 + 56 + 78 + 90 + 12 + 34 + 56 = 702 に なる']) {
        const r = JSON.parse(await c.ev('(function () { const e = document.querySelector("#oth .oth, #oth .os .ot"); e.innerHTML = MathRPG.otehon.html(' + J(t) + '); const q = e.getBoundingClientRect(), all = Array.from(e.querySelectorAll("*")).map(function (x) { return x.getBoundingClientRect().right; }); return JSON.stringify({ over: e.scrollWidth - e.clientWidth, r: Math.max.apply(null, all) - q.right, h: q.height / parseFloat(getComputedStyle(e).lineHeight), page: document.documentElement.scrollWidth - innerWidth, text: e.textContent }); })()'));
        ok(r.over <= 0 && r.r <= 1 && r.h > 1.5 && r.page <= 0 && r.text === plain(t), sz.join('×') + ' ' + k + ': 長い 式が 折り返して 横に はみ出さない ' + J(r));
      }
    }
    ok(nf > (((require('./load.js').spec(cid).otehon) || {}).forms || 0), sz.join('×') + ': 調べた 式の 数 ' + nf);
    ok.done((cid === CID ? '' : cid + ' ') + sz.join('×') + ': お手本 ' + M.otehon.list(C).length + 'つ・' + n + ' 場面(行を スクロールする 場面 ' + sc + ')・2行に 分かれない 式 ' + nf + '・練習・解説');
  };
};

/* ふつうの 画面 */
const CID = 'hj-kazu', KEY = 'hajimari:' + CID, TID = 'hj-frac-mul', FLAG = 'otehon:' + TID;
const realJob = async function (c, ok) {
  const C = M.courses[CID], old = JSON.parse(fs.readFileSync(path.join(__dirname, 'old-save-hj-kazu.json'), 'utf8'));
  const saved = async function () { return JSON.parse(await c.ev('localStorage.getItem(' + J(KEY) + ')') || 'null'); };
  const put = async function (s) { await c.go('?date=2026-12-25'); await c.ev('localStorage.setItem(' + J(KEY) + ',' + J(J(s)) + ')'); };
  const resume = async function () {
    await c.go('?course=' + CID); await c.until('document.querySelector(\'#ov button[data-a="continue"]\')');
    /* 洞窟の 敵を かけわりトカゲ(出る 型は 分数の かけ算だけ)に そろえる */
    await c.ev('window.__err = []; ["error", "unhandledrejection"].forEach(function (n) { window.addEventListener(n, function (e) { window.__err.push(e.message || String(e.reason)); }); }); MathRPG.courses["hj-kazu"].dungeons.bunsuu.floors.forEach(function (f) { f.enemies = ["tokage"]; }); document.querySelector(\'#ov button[data-a="continue"]\').click()'); await sleep(400);
  };
  const label = function () { return c.ev('(document.querySelector("#choices .ch") || {}).textContent || ""'); }, oth = function () { return c.ev('!!document.getElementById("oth")'); };
  /* 洞窟の 入口の となりから 入り、「修行する」→ お手本か「とく」が 出るまで。もどり値は 先に 出た ほう */
  let door = null; C.maps.world.rows.forEach(function (r, y) { if (r.indexOf('C') >= 0) door = { map: 'world', x: r.indexOf('C') - 1, y: y }; });
  const step = async function (d) { await c.ev('document.dispatchEvent(new KeyboardEvent("keydown", { key: "' + d + '" }))'); await sleep(100); await c.ev('document.dispatchEvent(new KeyboardEvent("keyup", { key: "' + d + '" }))'); await sleep(320); };
  const fight = async function () {
    if ((await saved()).pos.x !== door.x) await step('ArrowLeft');
    await step('ArrowRight');
    for (let i = 0; i < 250; i++) { if (await oth()) return 'oth'; const l = await label(); if (l === 'とく') return 'q'; if (l === 'はいる') await c.ev('document.querySelectorAll("#choices .ch")[1].click()'); else if (l === 'もう一度 修行する') await c.ev('document.querySelector("#choices .ch").click()'); else await key(c, 'Enter'); await sleep(50); }
    return null;
  };
  const through = async function () { await sleep(270); for (let k = 0; k < 20 && await oth(); k++) await c.ev('document.querySelector("#oth .onx").click()'); return c.until('document.querySelector(".qans .blank") && document.querySelector("#msg .qpr")', 3000); };
  const expr = function () { return c.ev('Array.from(document.querySelectorAll("#msg .qe .mf")).map(function (f) { return f.querySelector(".mn").textContent + "/" + f.querySelector(".md").textContent; }).join(" ")'); };
  const facts = function (s) { return J({ hp: s.hp, lv: s.lv, xp: s.xp, gold: s.gold, combo: s.combo, review: s.review, revenge: s.revenge, items: s.items, titles: s.titles, otomo: s.otomo, stats: Object.assign({}, s.stats, { battles: 0 }) }); };
  const start = async function (flags, revenge) { await put(Object.assign({}, old, { pos: door, dun: null, revenge: revenge || null, flags: Object.assign({}, old.flags, flags || {}) }));      /* 持ちこしの リベンジが あると 1問目が それに なるので、ふだんは なしに する */ await resume(); return saved(); };

  /* 前の 版の セーブで つづきから */
  ok(!Object.keys(old.flags).some(function (k) { return /^otehon/.test(k); }) && old.stats.correct > 0 && old.lv > 1, '見本は 前の 版で 遊んだ セーブ');
  await put(old); await resume(); const hud0 = await c.ev('document.getElementById("hudl").textContent'), sv = await saved();
  ok(hud0.indexOf('Lv' + old.lv) >= 0 && hud0.indexOf('HP ' + old.hp + '/') >= 0 && hud0.indexOf(old.gold + 'G') >= 0 && J(sv.pos) === J(old.pos) && facts(sv) === facts(old), '前の 版の セーブの つづきが、同じ 場所・同じ 記録で 始まる ' + hud0);
  /* 連続プレイの 日数は 遊んだ 日で 変わり、記録のことばにも 入る(見本の 次の 日だけ 2日に なる)。日数を 見てから、ほかが 同じかを くらべる */
  ok(sv.days.streak === 1 || sv.days.streak === old.days.streak + 1 || sv.days.last === old.days.last, '連続プレイの 日数 ' + J(sv.days));
  ok(M.password.encode(C, M.restoreState(sv)) === M.password.encode(C, M.restoreState(Object.assign({}, old, { days: sv.days }))), '記録のことばも 同じ');

  /* 1. まちがえる: HP と 記録は そのまま → 本番 */
  for (const how of ['まちがえる', '正解する', '練習で とばす', '解説で とばす', '1つ目で とばす', '行の とちゅうで とばす']) {
    const s0 = await start(), first = await fight(); if (!ok(first === 'oth', how + ': はじめての 型の 前に お手本が 出る ' + first)) continue;
    ok((await saved()).flags[FLAG] === undefined, how + ': 見おわる 前は 印が ない'); await sleep(270); const hp = await c.ev('document.getElementById("hudl").textContent');
    let p = null;
    if (how === '1つ目で とばす' || how === '行の とちゅうで とばす') { if (how[0] !== '1') for (let k = 0; k < 3; k++) await c.ev('document.querySelector("#oth .onx").click()'); await c.ev('document.querySelector("#oth .osk").click()'); }
    else {
      ok(!!await through(), how + ': 練習が 出る'); p = await expr();
      if (how === '練習で とばす') await key(c, 'Escape');
      else {
        const f = p.split(/[ /]/).map(Number); await type(c, how === '正解する' ? f[0] * f[2] + '/' + f[1] * f[3] : '999'); await key(c, 'Enter');
        await c.until(how === '正解する' ? '/^正解!/.test(document.getElementById("msg").textContent)' : '/不正解/.test(document.getElementById("msg").textContent)', 3000);
        if (how !== '正解する') { await key(c, 'Enter'); await key(c, 'Enter'); ok(!!await c.until('document.querySelector("#msg .ex .expt")', 3000), how + ': 今の 解説が 出る'); if (how[0] === '解') await c.ev('document.querySelector("#msg .exsk").click()'); else await sleep(1600); }
      }
    }
    for (let i = 0; i < 40 && await label() !== 'とく'; i++) { await key(c, 'Enter'); await sleep(50); }
    const s1 = await saved(), q = await expr();
    ok(await label() === 'とく' && !await oth() && !await c.ev('!!document.querySelector("#msg .qpr")'), how + ': 本番の 問題が 出る(「練習」の 印は ない)');
    if (p) ok(q !== p && p.split(' ').length === 2, how + ': 本番(' + q + ')は 練習(' + p + ')と ちがう 問題');
    ok(facts(s1) === facts(s0) && await c.ev('document.getElementById("hudl").textContent') === hp, how + ': HP・経験値・コンボ・正解と 誤答の 記録が 変わらない ' + hp);
    ok(s1.flags[FLAG] === 1 && J(Object.keys(s1.flags).sort()) === J(Object.keys(s0.flags).concat(FLAG).sort()), how + ': 見た 印が セーブに 残る');
    await resume(); ok(await fight() === 'q', how + ': 2回目の 戦闘では お手本が 出ない');
    ok(await c.ev('window.__err.length') === 0, how + ': エラーなし');
  }

  /* 前の 戦闘から 持ちこした リベンジ: お手本を もう 見た 型なら すぐ 本番。はじめての 型なら お手本 → 練習の あとも リベンジの まま */
  ok(old.revenge && old.revenge.t === 'hj-frac-div', '見本には 持ちこしの リベンジが ある'); await start({ 'otehon:hj-frac-div': 1 }, old.revenge);
  ok(await fight() === 'q' && /÷/.test(await c.ev('document.querySelector("#msg .qe").textContent')) && (await saved()).revenge === null, 'お手本を 見た 型の 持ちこしの リベンジ(わり算)は、1問目に すぐ 出る');
  await start({}, { t: TID, s: 'x' }); ok(await fight() === 'oth' && !!await through(), 'リベンジの 型でも、はじめてなら お手本');
  await type(c, '999'); await key(c, 'Enter'); await sleep(200); ok(J((await saved()).revenge) === J({ t: TID, s: 'x' }), '練習を まちがえても リベンジの 記録は そのまま');
  for (let i = 0; i < 60 && await label() !== 'とく'; i++) { await key(c, 'Enter'); await sleep(60); }
  ok(/リベンジ/.test(await c.ev('document.getElementById("toast").textContent')) && (await saved()).revenge === null, '練習の あとの 本番が リベンジ問題');

  /* 2. お手本が こわれていても 本番へ 進む */
  await start(); await c.ev('MathRPG.courses["hj-kazu"].otehon["' + TID + '"].steps = null'); ok(await fight() === 'q' && (await saved()).flags[FLAG] === 1, 'お手本で エラーが 出ても 本番へ 進む');

  /* 3. メニュー: 出た ものだけ 見直せる。練習は 出ない */
  await start({ [FLAG]: 1 }); const menu = async function () { await c.ev('document.getElementById("mnu").click()'); await c.until('document.querySelectorAll("#choices .ch").length === 12'); await c.ev('document.querySelectorAll("#choices .ch")[8].click()'); return c.until('document.querySelector("#ov .ohl")', 3000); };
  ok(!!await menu(), 'メニューに「お手本」'); const s2 = await saved();
  const l = JSON.parse(await c.ev('JSON.stringify(Array.from(document.querySelectorAll("#ov .ohl button")).map(function (b) { return [b.textContent, b.disabled]; }))'));
  const no = M.otehon.list(C).indexOf(TID), all = M.otehon.list(C).length;
  ok(l.length === all && l.filter(function (x) { return x[0] === '？？？' && x[1]; }).length === all - 1 && l[no][0] === C.otehon[TID].title && !l[no][1], '一覧: 出た ものだけ えらべる ' + J(l));
  for (let round = 0; round < 2; round++) {
    await c.ev('document.querySelectorAll("#ov .ohl button")[' + no + '].click()'); await c.until('document.getElementById("oth")'); await sleep(270); const n = M.otehon.stages(C.otehon[TID], true).length;
    for (let k = 1; k < n; k++) await key(c, 'Enter');
    const m = JSON.parse(await c.ev(MEASURE)); ok(m.k === n - 1 && m.next === 'とじる' && m.rows.join().indexOf(C.otehon[TID].next) < 0, '見直し: さいごは「とじる」で、練習の 前の ひとことは 出ない ' + J([m.k, m.next]));
    await key(c, 'Enter'); ok(!await oth() && await c.ev('!!document.querySelector("#ov .ohl")') && !await c.ev('!!document.querySelector(".qans .blank")'), '見直し ' + (round + 1) + '回目: 練習なしで 一覧に もどる');
  }
  await c.ev('document.getElementById("clb").click()'); await sleep(60); ok(await c.ev('document.querySelectorAll("#choices .ch").length') === 12, '一覧を とじると メニューに もどる');
  ok(J(await saved()) === J(s2), '見直しても 記録は そのまま');

  /* 4. 階の 名前 */
  await key(c, 'Escape'); await put(Object.assign({}, old, { pos: door, dun: null })); await resume(); await step('ArrowRight');
  await c.ev('window.__toasts = []; new MutationObserver(function () { const t = document.getElementById("toast"); if (/^on/.test(t.className)) window.__toasts.push(t.textContent); }).observe(document.getElementById("toast"), { attributes: true, attributeFilter: ["class"] })');
  for (let i = 0; i < 100 && await label() !== 'はいる'; i++) { await key(c, 'Enter'); await sleep(50); }
  await c.ev('document.querySelector("#choices .ch").click()'); await c.until('window.__toasts.length', 5000); const t = await c.ev('window.__toasts[0]'); ok(t === 'ぶんすうの洞窟 1階', '階の 表示 ' + t); await sleep(300); await shot(c, 'floor');
  ok.done('ふつうの 画面: 前の 版の セーブ・はじめだけ 出る・練習で 何も 変わらない・とばす・2回目は 出ない・メニュー・「1階」');
};

async function main() {
  const exe = H.findChrome();
  if (!exe) { console.log('■ お手本(ブラウザ): Chrome / Edge が 見つからないので とばす'); return 0; }
  if (typeof WebSocket === 'undefined') { console.log('■ お手本(ブラウザ): この Node には WebSocket が ないので とばす'); return 0; }
  const jobs = M.courses[CID] ? [realJob] : []; Object.keys(M.courses).filter(function (id) { return M.otehon.list(M.courses[id]).length; }).forEach(function (id) { SIZES.forEach(function (sz) { jobs.push(fitJob(id, sz)); }); });
  console.log('\n■ お手本(ブラウザ。' + path.basename(exe) + ')');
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
  console.log(fails ? '  ✗ お手本(ブラウザ): ' + fails + ' 件の 失敗' : '  ✓ お手本(ブラウザ): すべて合格(' + checks + ' 件)');
  return fails;
}

if (require.main === module) main().then(function (f) { process.exit(f ? 1 : 0); });
module.exports = main;
