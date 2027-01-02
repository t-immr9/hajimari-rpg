/* ============================================================
 * 長い 式の 折り返し(engine.js の breakHTML と index.html の .fe): ブラウザでの 検査
 *   node tests/wrap.js           … 全コース
 *   node tests/wrap.js hj-shiki  … 1つのコースだけ
 * 全部の 型の 問題の 式を、はば 320 と 390 の 問題の 枠に 出して、
 *   ・1行に 入る 式は 1行の まま(折り返しの まとまりを 作らない ときと 同じ 高さ)
 *   ・式を「、」で ならべた ものは、1つ1つの 式が 行に 入るなら「、」の あとだけで 切れる
 *   ・入らない 式は「=」の 前で 切れる。それでも 入らない ときだけ、かっこの 外の + - の 前で 切れる。+ - = が 行の 終わりに 残らない・かっこの 中で 切れない
 * を 調べる。
 * 文(問題文・ヒント・解説・答え・ひとこと・コースの せりふと 看板)は、はば 320 と 390、ふりがな オンと オフで 出して、
 *   ・行が かわるのは、空白か「、。」の 所だけ(1行より 長い 文節の 中は よい)
 *   ・「( -1 , 5 )」の ような 座標の 中で かわらない
 *   ・行の はじめが「、」「。」などに ならない・数字と 漢字(7400円)が はなれない・横に はみ出さない
 * を 調べる(BREAKS。お手本は tests/otehon.js が 同じ ものを 使う)。Chrome(または Edge)を 画面なしで 動かす。見つからないときは「とばす」。
 * ============================================================ */
'use strict';
const path = require('path'), M = require('../engine.js'), H = require('./movie.js'), J = JSON.stringify;      // movie.js が コースを 読む(ID を 書けば その 大地だけ)
const SEEDS = 60, LONG = '(x - 1)^2 - (x - 1)(x - 3) = ax + b';

/* 画面の 中で 動く。要素 el の 中で、行が かわっては いけない 所で かわって いる ものを 返す。エンジンの まとまり(bw・fe)は 使わずに、字の 場所だけを 見る。
   分数・√・空欄は # 1文字、上付きは 前の 字の つづき。st を わたすと、行が かわった 数を st.n に 足す */
const BREAKS = function (el, st) {
  const ch = [], bad = [], cs = getComputedStyle(el), lh = parseFloat(cs.lineHeight), W = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const walk = function (n) {
    if (n.nodeType === 3) { for (let i = 0; i < n.length; i++) { if (/\s/.test(n.data[i])) { ch.push({ c: ' ' }); continue; } const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const r = g.getBoundingClientRect(); if (r.width) ch.push({ c: n.data[i], y: (r.top + r.bottom) / 2, w: r.width }); } return; }
    if (n.nodeType !== 1 || /^(svg|RT|SUP|SUB|WBR)$/.test(n.tagName)) return;
    if (n.tagName === 'BR') { ch.push({ c: '\n' }); return; }
    if (/^(mf|mr|blank|sys|sol)( |$)/.test(n.className)) { const r = n.getBoundingClientRect(); ch.push({ c: '#', y: (r.top + r.bottom) / 2, w: r.width }); return; }
    n.childNodes.forEach(walk);
  };
  walk(el); const s = ch.map(function (x) { return x.c; }).join(''), inC = {}; let last = -1;
  s.replace(/\([^()、。\n]*,[^()、。\n]*\)/g, function (m, at) { for (let i = at + 1; i < at + m.length; i++) inC[i] = 1; });
  const cutAt = function (i) { return /\s/.test(s[i]) || /\s/.test(s[i - 1] || ' ') || /[、。][」』)]*$/.test(s.slice(0, i)) && !/[、。」』)]/.test(s[i]); };      // i の 前で 行を かえて よい
  ch.forEach(function (x, i) {
    if (/\s/.test(x.c)) return; const p = last; last = i; if (p < 0 || Math.abs(x.y - ch[p].y) < lh * 0.5) return;
    if (st) st.n++; const at = s.slice(Math.max(0, i - 8), i) + '｜' + s.slice(i, i + 6);
    if (inC[i]) bad.push('座標の 中 ' + at); if (/[、。」』)!?]/.test(x.c)) bad.push('行の はじめが ' + x.c + ' ' + at); if (p === i - 1 && /\d/.test(s[p]) && /[\u3400-\u9fff]/.test(x.c)) bad.push('数字と 漢字 ' + at);
    if (cutAt(i)) return; let a = i, b = i, w = 0; while (a > 0 && !cutAt(a)) a--; do b++; while (b < s.length && !cutAt(b)); for (let k = a; k < b; k++) w += ch[k].w || 0;
    if (w <= W - 1) bad.push('言葉の とちゅう ' + at);
  });
  if (el.scrollWidth > el.clientWidth + 1) bad.push('横に はみ出す ' + s.slice(0, 20)); return bad;
};
/* 画面の 中で 動く。1つの コースの 文を 全部 出して BREAKS で 調べる */
const textPage = function (SEEDS, BREAKS, on) {
  const M = window.MathRPG, F = M.furigana, C = M.courses[new URLSearchParams(location.search).get('course')], U = M.util, msg = document.getElementById('msg'), seen = {}, bad = [], st = { n: 0 }; let n = 0;
  const one = function (id, box, src, blanks) {
    if (typeof src !== 'string' || !/[ぁ-ん一-龠,]/.test(src) || seen[box + src]) return; seen[box + src] = 1; n++;
    const h = U.mathHTML(src.replace(/\{n\}/g, 'ヴァミリオン'), blanks), o = box.split('>'); msg.innerHTML = '<div class="' + o[0] + '"><div class="' + o[1] + '">' + (on ? F.html(h) : C.glue === true ? F.glue(h) : h) + '</div></div>';
    BREAKS(msg.firstChild.firstChild, st).forEach(function (b) { bad.push(id + ' ' + o[1] + ': ' + b); });
  };
  Object.keys(C.types).forEach(function (id) {
    for (let i = 0; i < SEEDS; i++) {
      const q = M.buildQuestion(C, id, U.makeRng(i * 7919 + 26)); one(id, 'q>qt', q.text); one(id, 'q>qh', '💡 ' + q.hint); q.explain.forEach(function (l) { one(id, 'ex>exl', l); }); one(id, 'ex>eph', q.hint);
      q.mistakes.concat(q.choices || []).forEach(function (m) { if (m.msg) one(id, 'ex>epm', '💡 ' + m.msg); }); if (q.form && q.answers) { one(id, 'q>qf', q.form, true); one(id, 'ex>exa', 'こたえ ' + U.fillForm(q.form, q.answers, q.answerShow)); }
    }
  });
  const strs = function (o, key) { if (typeof o === 'string') one(key, 'tk>mt', o); else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (['rows', 'sprites', 'music', 'types', 'otehon', 'yomi'].indexOf(k) < 0) strs(o[k], key || k); }); }; strs(C, '');
  return JSON.stringify({ n: n, cut: st.n, bad: bad });
};

/* 画面の 中で 動く。式ごとの 行の ならび(行が 変わる = 次の 字の 左が もどる) */
const page = function (SEEDS, LONG) {
  const M = window.MathRPG, C = M.courses[new URLSearchParams(location.search).get('course')], U = M.util, msg = document.getElementById('msg'), seen = {}, out = [];
  const lines = function (el) {
    const L = []; let last = null, cur = '';
    const add = function (t, r) { if (last && r.left < last.left - 8 && r.bottom > last.top + 6) { L.push(cur); cur = ''; } cur += t; last = r; };
    const walk = function (n) {
      if (n.nodeType === 3) {
        for (let i = 0; i < n.length; i++) { const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const r = g.getBoundingClientRect(); if (/\s/.test(n.data[i])) cur += ' '; else if (r.width) add(n.data[i], r); }
        return;
      }
      if (n.nodeType !== 1 || n.tagName === 'svg' || n.tagName === 'RT') return;
      if (/^(SUP|SUB)$/.test(n.tagName)) { cur += '^' + n.textContent; return; }
      if (/^(mf|mr)$/.test(n.className)) { add('#', n.getBoundingClientRect()); return; }
      n.childNodes.forEach(walk);
    };
    walk(el); return L.concat(cur).map(function (s) { return s.trim(); });
  };
  const one = function (id, e) {
    if (seen[e] || U.pairOf(e)) return; seen[e] = 1;
    msg.innerHTML = '<div class="q"><div class="qtop"><div class="qe">' + U.exprHTML(e) + '</div></div></div>';
    const el = msg.querySelector('.qe'), h = el.getBoundingClientRect().height, l = h > parseFloat(getComputedStyle(el).lineHeight) * 1.5 ? lines(el) : [], w = el.clientWidth, over = el.scrollWidth - w;
    el.innerHTML = U.exprHTML(e).replace(/<span class="fe">/g, '<span>'); const h0 = el.getBoundingClientRect().height;      // まとまりを 作らない とき
    Object.assign(el.style, { whiteSpace: 'nowrap', display: 'inline-block', padding: 0 });
    const eq = Math.max.apply(null, e.split(/(?= = )/).map(function (x) { el.innerHTML = U.mathHTML(x.trim()); return el.getBoundingClientRect().width; }));      // 「=」の 前で 切った とき、いちばん 長い 行の はば
    const p = e.split(/(?<=、)/), li = p.length > 1 && !/[ぁ-ん一-龠]/.test(e) && Math.max.apply(null, p.map(function (x) { el.innerHTML = U.mathHTML(x); return el.getBoundingClientRect().width; })) <= w - 0.5;      // 「、」で ならべた 式の 1つ1つが、行に 入るか
    out.push({ id: id, e: e, l: l, h: h, h0: h0, over: over, eq: eq <= w - 0.5, li: li });
  };
  one('見本', LONG);
  Object.keys(C.types).forEach(function (id) { for (let i = 0; i < SEEDS; i++) { const q = M.buildQuestion(C, id, U.makeRng(i * 7919 + 26)); if (q.expr) one(id, q.expr); } });
  return JSON.stringify(out);
};

async function main() {
  const exe = H.findChrome();
  if (!exe || typeof WebSocket === 'undefined') { console.log('■ 長い 式の 折り返し(ブラウザ): Chrome / Edge か WebSocket が ないので とばす'); return 0; }
  console.log('\n■ 長い 式の 折り返し(ブラウザ。' + path.basename(exe) + ')');
  let fails = 0, checks = 0; const ok = function (v, m) { checks++; if (!v && ++fails <= 12) console.log('  ✗ ' + m); return v; };
  const open = async function (c, cid, w, q) { await c.size(w, w === 320 ? 568 : 844, 1); await c.go('?course=' + cid + '&debug=ask:' + Object.keys(M.courses[cid].types)[0] + (q || '')); await c.until('document.querySelector("#msg .q")'); };
  await H.inChrome(exe, async function (c) {
    for (const cid of Object.keys(M.courses)) for (const w of [320, 390]) {
      await open(c, cid, w); const R = JSON.parse(await c.ev('(' + page + ')(' + SEEDS + ',' + J(LONG) + ')')), f0 = fails; let n = 0;
      R.forEach(function (r) {
        const at = cid + ' ' + w + ' ' + r.id + ': ' + (r.l.join(' / ') || r.e); ok(r.over <= 0, at + ' 横に はみ出す');
        if (!r.l.length) { ok(Math.abs(r.h - r.h0) < 0.6, at + ' 1行の 高さが 変わる'); return; }
        if (r.l.length > 1) n++;      // 分数の ある 式は、1行でも 高い
        r.l.forEach(function (x, i) { const d = (x.match(/\(/g) || []).length - (x.match(/\)/g) || []).length; ok(d === 0 && (i === r.l.length - 1 || !/[-−+±×÷=]$/.test(x)) && (!i || (r.li ? /、$/.test(r.l[i - 1]) : /^[-−+±=]/.test(x))), at + ' の ' + (i + 1) + '行目'); });
        if (r.eq && !r.li && / = /.test(r.e)) ok(r.l.slice(1).every(function (x) { return x[0] === '='; }), at + ' は「=」の 前だけで 入る');
      });
      if (w === 320) ok(R[0].l.join('/') === '(x − 1)^2 − (x − 1)(x − 3)/= ax + b', cid + ' 見本 ' + R[0].l.join('/'));
      if (fails === f0) console.log('  ✓ ' + cid + ' はば ' + w + ': 式 ' + R.length + ' 種類、2行 以上に なる もの ' + n);
    }
  }, ok);
  for (const cid of Object.keys(M.courses)) {      // ブラウザは 1つずつ
    await H.inChrome(exe, async function (c) {
      for (const w of [320, 390]) for (const on of M.courses[cid].furigana ? [true, false] : [false]) {
        await open(c, cid, w, '&furi=' + (on ? 1 : 0)); const r = JSON.parse(await c.ev('(' + textPage + ')(' + SEEDS + ',' + BREAKS + ',' + on + ')')), at = cid + ' ' + w + (on ? ' オン' : ' オフ'), f0 = fails;
        checks += r.n; ok(r.n > 300 && r.cut > 100, at + ' 調べた 文 ' + r.n + '・行の かわり目 ' + r.cut); r.bad.forEach(function (b) { ok(false, at + ' ' + b); });
        if (fails === f0) console.log('  ✓ ' + at + ': 文 ' + r.n + ' 種類、行の かわり目 ' + r.cut + '(言葉と 座標の とちゅうで かわらない)');
      }
    }, ok);
  }
  console.log(fails ? '  ✗ 長い 式の 折り返し(ブラウザ): ' + fails + ' 件の 失敗' : '  ✓ 長い 式の 折り返し(ブラウザ): すべて合格(' + checks + ' 件)');
  return fails;
}
if (require.main === module) main().then(function (f) { process.exit(f ? 1 : 0); });
module.exports = { BREAKS: BREAKS };
