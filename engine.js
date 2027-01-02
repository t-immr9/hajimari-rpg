/* ============================================================
 * engine.js — 数学RPG ゲーム本体(コースに依存しない部分)
 *   1. 乱数            2. 答えの値と判定     3. 数式の表示(マークアップ → HTML)
 *   4. ダンジョン生成   5. 強さ・レベルの計算 6. 記録のことば
 *   7. ドット絵データ   8. ブラウザ部(描画・入力・戦闘・セーブ・音)
 * コース(courses/*.js)は MathRPG.registerCourse({...}) で登録する。
 * 1〜7 は Node でも動き、tests/check.js から検査する。
 * ============================================================ */
(function (root) {
'use strict';
const M = { version: 1, courses: {} };
M.registerCourse = function (c) { M.courses[c.id] = c; return c; };

/* ===== 1. 乱数(種から同じ並びを作れる) ===== */
function makeRng(seed) {
  let a = seed >>> 0;
  function next() {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next: next,
    int: function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
    chance: function (p) { return next() < p; },
    shuffle: function (arr) {
      const b = arr.slice();
      for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); const t = b[i]; b[i] = b[j]; b[j] = t; }
      return b;
    }
  };
}

/* ===== 2. 答えの値と判定 =====
 * 答えは「-2√3/3」「5π/6」「7」「<」のような文字列で表す。
 *   分子・分母それぞれ  [-][整数][√整数][π]  の形。分母は / のあとに書く。 */
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; }
const SYMS = { '+': '+', '-': '-', '<': '<', '>': '>' };
function squareFree(n) { for (let f = 2; f * f <= n; f++) if (n % (f * f) === 0) return false; return true; }
function parsePart(s, signOk) {
  const m = /^(-?)(\d+\.\d+|\d*)(?:√(\d+))?(π?)$/.exec(s);
  if (!m || s === '' || s === '-') return null;
  if (m[1] && !signOk) return null;
  if (m[2] === '' && m[3] === undefined && m[4] === '') return null;
  const dot = m[2].indexOf('.');
  if (dot >= 0 && (m[3] !== undefined || m[4])) return null;            // 小数に √ や π は付けない
  return { neg: !!m[1], digits: m[2], coef: m[2] === '' ? 1 : parseInt(m[2].replace('.', ''), 10), dec: dot < 0 ? 1 : Math.pow(10, m[2].length - dot - 1), hasRad: m[3] !== undefined,
    radDigits: m[3] || '', rad: m[3] === undefined ? 1 : parseInt(m[3], 10), pi: m[4] ? 1 : 0 };
}
function partSimple(p) {
  const ip = p.digits.split('.')[0];
  if (ip.length > 1 && ip[0] === '0') return false;
  if ((p.hasRad || p.pi) && (p.digits === '1' || p.digits === '0')) return false;
  if (p.hasRad && (p.rad < 2 || p.radDigits[0] === '0' || !squareFree(p.rad))) return false;
  return true;
}
/* 和・差の形の値:  2+√7  2-√7  2±√7  (3±√5)/2  ±3  ±√3/2
 *   2つの項(整数 または 整数√整数)を + − ± で つなぐ。分数にするときは 分子を かっこで囲む。
 *   ± の値は { pm: true, nums: [小さいほう, 大きいほう] }(2つの値の組)になる。 */
function hasOp(s) { return /[+±]/.test(s) || s.indexOf('-', 1) > 0; }
function ordVal(n, d, rad) {
  if (n === 0) return { key: '0', num: 0 };
  const g = gcd(n, d); n /= g; d /= g;
  return { key: n + '/' + d + 'r' + rad + 'p0', num: n / d * Math.sqrt(rad) };
}
/* もどり値: 値 / null(書き方の誤り)/ undefined(和・差の形ではない) */
function parseSum(raw) {
  const pw = /^\(±([^()+±]+)\)(\/.+)$/.exec(raw); if (pw) raw = '±' + pw[1] + pw[2];      // 画面の キーで ±√2 を 分子に 入れた 形 (±√2)/2 は ±√2/2 と 同じ
  if (raw[0] === '±' && raw.indexOf('(') < 0) {                 // ±3、±√3/2
    const rest = raw.slice(1); if (rest === '' || rest[0] === '-' || hasOp(rest)) return null;
    const v = parseValue(rest); if (!v || v.sym || v.pm) return null;
    if (v.key === '0') return { key: '0', simple: false, num: 0 };
    return { key: 'pm|0|' + v.key, simple: v.simple, unrat: v.unrat, num: NaN, pm: true, nums: [-v.num, v.num] };
  }
  const pf = /^\((.+)\)\/(.+)$/.exec(raw), body = pf ? pf[1] : raw;
  if (!pf && (raw.indexOf('(') >= 0 || raw.indexOf(')') >= 0)) return null;
  if (!hasOp(body)) return pf ? null : undefined;
  if (!pf && raw.indexOf('/') >= 0) return null;                // 3±√5/2 は あいまいなので (3±√5)/2 と書く
  let i = 1; while (i < body.length && '+-±'.indexOf(body[i]) < 0) i++;
  const op = body[i], L = parsePart(body.slice(0, i), true), Rt = parsePart(body.slice(i + 1), false);
  if (!L || !Rt || L.pi || Rt.pi || L.dec > 1 || Rt.dec > 1) return null;
  let d = 1, dp = null;
  if (pf) { dp = parsePart(pf[2], false); if (!dp || dp.hasRad || dp.pi || dp.dec > 1 || dp.coef < 1) return null; d = dp.coef; }
  const norm = function (pt, sg) {
    let c = sg * pt.coef, r = pt.rad; if (r === 0) c = 0;
    if (c === 0) return [0, 1];
    for (let f = 2; f * f <= r; f++) while (r % (f * f) === 0) { r /= f * f; c *= f; }
    return [c, r];
  };
  const A = norm(L, L.neg ? -1 : 1), B = norm(Rt, op === '-' ? -1 : 1);
  const simple = partSimple(L) && partSimple(Rt) && L.coef !== 0 && Rt.coef !== 0 && (!pf || (partSimple(dp) && d >= 2 && gcd(gcd(L.coef, Rt.coef), d) === 1));
  const plain = function (v) { return { key: v.key, simple: false, num: v.num }; };      // 1つの数に まとまる書き方(2+3、2+√4 など)は「簡単な形ではない」
  if (op === '±') {
    if (B[0] === 0) return plain(ordVal(A[0], d, A[1]));
    if (A[0] !== 0 && A[1] === B[1]) return null;               // 2±3 のような形は 受けつけない
    const a = ordVal(A[0], d, A[1]), b = ordVal(Math.abs(B[0]), d, B[1]);
    return { key: 'pm|' + a.key + '|' + b.key, simple: simple, num: NaN, pm: true, nums: [a.num - b.num, a.num + b.num] };
  }
  if (A[1] === B[1]) return plain(ordVal(A[0] + B[0], d, A[1]));
  if (A[0] === 0) return plain(ordVal(B[0], d, B[1]));
  if (B[0] === 0) return plain(ordVal(A[0], d, A[1]));
  const a = ordVal(A[0], d, A[1]), b = ordVal(B[0], d, B[1]), o = A[1] <= B[1] ? [a, b] : [b, a];
  return { key: 'sum|' + o[0].key + '|' + o[1].key, simple: simple, num: a.num + b.num };
}
/* 文字列 → { key: 値を表す正規形, simple: 最も簡単な形か, unrat: 有理化だけが まだの形か, num: 小数値 }。書き方が不正なら null */
function parseValue(raw) {
  if (typeof raw !== 'string' || raw === '') return null;
  if (SYMS[raw]) return { sym: raw, key: 'sym' + raw, simple: true, num: NaN };
  if (raw === 'α' || raw === 'β') return { key: 'let' + raw, simple: true, num: NaN, letter: raw };      // 文字のまま答える値(不等式の α、β)
  const sv = parseSum(raw); if (sv !== undefined) return sv;
  const parts = raw.split('/');
  if (parts.length > 2) return null;
  const a = parsePart(parts[0], true), b = parts.length === 2 ? parsePart(parts[1], false) : null;
  if (!a || (parts.length === 2 && !b)) return null;
  if (b && (a.dec > 1 || b.dec > 1)) return null;                       // 分数の中に小数は書かない
  let n = (a.neg ? -1 : 1) * a.coef, d = a.dec, rad = a.rad, pi = a.pi;
  if (b) { if (b.coef === 0 || b.rad === 0) return null; d = b.coef * b.rad; rad *= b.rad; pi -= b.pi; }
  if (rad === 0) n = 0;
  let simple = partSimple(a);
  if (b && (b.hasRad || b.pi || b.coef < 2 || !partSimple(b) || gcd(a.coef, b.coef) !== 1)) simple = false;
  /* 有理化だけが まだの形(1/√3、2/√5、√2/√3 など)。2/√2・3/√3・√2/√6 のように まだ 約分できる形は ちがう */
  const unrat = !!(b && b.hasRad && !b.pi && partSimple(a) && partSimple(b) && gcd(a.coef, b.coef) === 1 && gcd(a.coef, b.rad) === 1 && gcd(a.rad, b.rad) === 1);
  if (n === 0) return { key: '0', simple: raw === '0', num: 0 };
  for (let f = 2; f * f <= rad; f++) while (rad % (f * f) === 0) { rad /= f * f; n *= f; }
  const g = gcd(n, d); n /= g; d /= g;
  return { key: n + '/' + d + 'r' + rad + 'p' + pi, simple: simple, unrat: unrat, num: n / d * Math.sqrt(rad) * Math.pow(Math.PI, pi) };
}
/* 順不同グループを考えた、空欄の並べかえ一覧 */
function indexPerms(n, groups) {
  let perms = [Array.from({ length: n }, function (_, i) { return i; })];
  (groups || []).forEach(function (g) {
    const orders = []; (function rec(rest, acc) {
      if (!rest.length) { orders.push(acc); return; }
      rest.forEach(function (x, i) { rec(rest.slice(0, i).concat(rest.slice(i + 1)), acc.concat([x])); });
    })(g, []);
    const out = [];
    perms.forEach(function (p) { orders.forEach(function (o) { const q = p.slice(); g.forEach(function (pos, i) { q[pos] = p[o[i]]; }); out.push(q); }); });
    perms = out;
  });
  return perms;
}
function matchKeys(keys, targetKeys, groups) {
  if (keys.length !== targetKeys.length) return false;
  return indexPerms(keys.length, groups).some(function (p) {
    return targetKeys.every(function (t, i) { return t === '*' || t === keys[p[i]]; });
  });
}
function keysOf(strs) { return strs.map(function (s) { if (s === '*') return '*'; const v = parseValue(s); return v ? v.key : null; }); }
/* 値が 合っている 答えの 形を 見る(2026-12-24 先生の決定。全コース)。
   ふだんは 有理化していない形(2/√5)も 正解。rat = true(ボス戦)の ときは 入れ直し(rat: true)。
   ただし 1/√2・1/√3(と 負の形)は どこでも 正解(ANYFORM)。約分・√ の中が まだの 空欄が あれば、そちらを 先に 言う。index: 直す 空欄 */
const ANYFORM = /^([-±]?1|\(±1\))\/√[23]$/;
function okForm(v) { return v.simple || v.unrat === true; }
function formResult(vals, raws, rat) {
  const i = vals.findIndex(function (v) { return !okForm(v); });
  if (i >= 0) return { result: 'unsimplified', index: i };
  const k = rat ? vals.findIndex(function (v, j) { return !v.simple && !ANYFORM.test(raws[j]); }) : -1;
  return k >= 0 ? { result: 'unsimplified', rat: true, index: k } : { result: 'correct' };
}
/* 判定: correct / unsimplified(値は合っているが 約分・√ の中の整理が まだ。rat: true なら 有理化が まだ) / wrong(+ mistake) / invalid */
function judge(q, raws, rat) {
  const vals = raws.map(parseValue);
  for (let i = 0; i < vals.length; i++) if (!vals[i]) return { result: 'invalid', index: i };
  const keys = vals.map(function (v) { return v.key; });
  if (matchKeys(keys, keysOf(q.answers), q.unordered)) {
    return formResult(vals, raws, rat);
  }
  /* 正しい答えが 何通りもある問題(1次不定方程式の 整数解・一般解など)は、コースの accept(数値, 入力そのまま)が true なら 正解。
     accept を書かない問題は これまでどおり(answers と同じ値だけが 正解) */
  if (typeof q.accept === 'function') {
    let acc = false;
    try { acc = q.accept(vals.map(function (v) { return v.num; }), raws.slice()) === true; } catch (e) { acc = false; }
    if (acc) return formResult(vals, raws, rat);
  }
  const ms = q.mistakes || [];
  for (let i = 0; i < ms.length; i++) {
    if (matchKeys(keys, keysOf(ms[i].answers), ms[i].unordered || q.unordered)) return { result: 'wrong', mistake: ms[i] };
  }
  return { result: 'wrong' };
}
/* よくある誤答の一覧から、正解と同じ値になるもの・重複・書けないものを取りのぞく */
function cleanMistakes(answers, list, unordered) {
  const ck = keysOf(answers), seen = {}, out = [];
  (list || []).forEach(function (m) {
    if (!m || !m.answers || m.answers.length !== answers.length) return;
    const ks = keysOf(m.answers);
    if (ks.indexOf(null) >= 0) return;
    const full = ks.map(function (k, i) { return k === '*' ? ck[i] : k; });
    if (matchKeys(full, ck, m.unordered || unordered)) return;
    const id = ks.join('|'); if (seen[id]) return; seen[id] = 1;
    out.push(m);
  });
  return out;
}
function fracStr(n, d) {
  if (d === undefined) d = 1;
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d) || 1; n /= g; d /= g;
  return d === 1 ? String(n) : n + '/' + d;
}
function piStr(n, d) {
  if (d === undefined) d = 1;
  if (d < 0) { n = -n; d = -d; }
  if (n === 0) return '0';
  const g = gcd(n, d); n /= g; d /= g;
  return (n < 0 ? '-' : '') + (Math.abs(n) === 1 ? '' : Math.abs(n)) + 'π' + (d === 1 ? '' : '/' + d);
}

/* ===== 3. 数式の表示 =====
 * マークアップ:  {a/b} 分数   ^2 ^{…} 上付き   _2 _{…} 下付き   √3 √{…} 根号   [3]√8 累乗根
 *               □ 空欄      改行は \n          - は自動で − になる */
function parseMarkup(src) {
  const s = String(src); let i = 0;
  function pushText(out, ch) { const last = out[out.length - 1]; if (last && last.t === 'text') last.v += ch; else out.push({ t: 'text', v: ch }); }
  function group() {
    const a = seq(true); let b = null;
    if (s[i] === '/') { i++; b = seq(true); if (s[i] === '/') throw new Error('分数の / が多すぎます: ' + s); }
    if (s[i] !== '}') throw new Error('} が足りません: ' + s);
    i++;
    return b ? { t: 'frac', n: a, d: b } : { t: 'grp', c: a };
  }
  function atom() {
    if (i >= s.length) throw new Error('^ や _ のあとに何もありません: ' + s);
    if (s[i] === '{') { i++; return [group()]; }
    return [{ t: 'text', v: s[i++] }];
  }
  function rootArg() {
    if (s[i] === '{') { i++; return [group()]; }
    if (s[i] === '□') { i++; return [{ t: 'blank' }]; }
    const m = /^(\d+|[a-zA-Zα-ωπ])/.exec(s.slice(i));
    if (!m) return null;                       // 文章の中の「√ は…」は ただの文字として出す
    i += m[0].length; return [{ t: 'text', v: m[0] }];
  }
  function root(out, idx) { const a = rootArg(); if (a) out.push({ t: 'root', idx: idx, c: a }); else pushText(out, '√'); }
  function seq(inBrace) {
    const out = [];
    while (i < s.length) {
      const c = s[i];
      if (c === '}') { if (inBrace) break; throw new Error('} が多すぎます: ' + s); }
      if (c === '/' && inBrace) break;
      if (c === '{') { i++; out.push(group()); continue; }
      /* 下付きのすぐ後に上付きが続く ∫_{1}^{3} は、下端・上端を 縦に重ねる。lim_{h→0} は h→0 を lim の 下に 出す
         (数学II 微分法と積分法。2026-11-30 に足した。この2つの書き方の ときだけ 働き、ほかの 下付き・上付きは 今までどおり) */
      if (c === '_') {
        i++; const b = atom();
        if (s[i] === '^') { i++; out.push({ t: 'subsup', b: b, p: atom() }); continue; }
        const last = out[out.length - 1];
        if (last && last.t === 'text' && /lim$/.test(last.v)) { last.v = last.v.slice(0, -3); if (!last.v) out.pop(); out.push({ t: 'lim', c: b }); continue; }
        out.push({ t: 'sub', c: b }); continue;
      }
      if (c === '^') { i++; out.push({ t: 'sup', c: atom() }); continue; }
      if (c === '√') { i++; root(out, null); continue; }
      if (c === '[') {
        const m = /^\[([^\]\[{}]{1,3})\]√/.exec(s.slice(i));
        if (m) { i += m[0].length; root(out, m[1]); continue; }
      }
      if (c === '□') { i++; out.push({ t: 'blank' }); continue; }
      if (c === '\n') { i++; out.push({ t: 'br' }); continue; }
      pushText(out, c); i++;
    }
    return out;
  }
  return seq(false);
}
function escH(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
/* x̄(文字 + 上につける横棒 U+0304)は 太字の日本語フォントで 横棒が ずれるので、上線(.mbar)で かく。ȳ は 1文字(U+0233)の場合も ある */
function escM(t) { return escH(t).replace(/-/g, '−').replace(/ȳ/g, 'ȳ').replace(/Ȳ/g, 'Ȳ').replace(/([A-Za-z])̄/g, '<span class="mbar">$1</span>'); }
const ROOT_SVG = '<svg class="ms" viewBox="0 0 10 20" preserveAspectRatio="none"><path d="M0.5 12 L2.5 11 L5.5 19 L9.5 1 L10 1"/></svg>';
/* 分数・根号の すぐ前の マイナスと、「(= −{√2/2})」の かっこの 中は、とちゅうで 改行しない(−|1/√2 と 切れて 引き算に 見えるのを ふせぐ)。9√3 の 9 と √3 の 間も 同じ */
function nodesHTML(nodes, ctx) {
  let out = '', cut = 0;                       // cut: 次の 文字の はじめから もう 出した 数(とじかっこ)
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i], nx = nodes[i + 1], v = n.t === 'text' ? n.v.slice(cut) : '', m = nx && (nx.t === 'frac' || nx.t === 'root') ? (nx.t === 'root' ? /(\(= -?|-?\d+|-)$/ : /(\(= -?|-)$/).exec(v) : null;
    cut = 0;
    if (n.t !== 'text') { out += nodeHTML(n, ctx); continue; }
    if (!m) { out += escM(v); continue; }
    const af = nodes[i + 2]; if (m[1][0] === '(' && af && af.t === 'text' && af.v[0] === ')') cut = 1;
    out += escM(v.slice(0, m.index)) + '<span style="white-space:nowrap">' + escM(m[1]) + nodeHTML(nx, ctx) + (cut ? ')' : '') + '</span>';
    i++;
  }
  return out;
}
function nodeHTML(n, ctx) {
  switch (n.t) {
    case 'text': return escM(n.v);
    case 'grp': return nodesHTML(n.c, ctx);
    case 'frac': return '<span class="mf"><span class="mn">' + nodesHTML(n.n, ctx) + '</span><span class="md">' + nodesHTML(n.d, ctx) + '</span></span>';
    case 'sup': return '<sup>' + nodesHTML(n.c, ctx) + '</sup>';
    case 'sub': return '<sub>' + nodesHTML(n.c, ctx) + '</sub>';
    case 'subsup': return '<span class="mss" style="display:inline-flex;flex-direction:column;vertical-align:middle;font-size:.62em;line-height:1.15;margin:0 2px 0 1px;text-align:left"><span>' + nodesHTML(n.p, ctx) + '</span><span>' + nodesHTML(n.b, ctx) + '</span></span>';
    case 'lim': return '<span class="mlim" style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:top;line-height:1.1;margin-right:2px">lim<span style="font-size:.62em">' + nodesHTML(n.c, ctx) + '</span></span>';
    case 'root': return '<span class="mr">' + (n.idx ? '<span class="mi">' + escM(n.idx) + '</span>' : '') + ROOT_SVG + '<span class="mb">' + nodesHTML(n.c, ctx) + '</span></span>';
    case 'blank': return ctx.blanks ? '<span class="blank" data-i="' + (ctx.n++) + '"></span>' : '□';
    case 'br': return '<br>';
  }
  return '';
}
/* 長い 式の 折り返し(2026-12-27 先生の 指示)。「式 = 式」のように 記号の 両がわに 空白が ある 所を 見つけて、行に 入らない ときに 切れる 所を きめる。
   行に 入れば 見た目は 変わらない。入らなければ「= ax + b」を ひとまとまりで 次の 行へ 送り、それでも 入らない ときだけ、かっこの 外の + と - の 前で 切る。
   まとまりは span.fe(CSS で inline-block・はばは 行まで)を 重ねて 作る。記号は うしろの 数と いっしょに 包むので、行の 終わりに 残らない。
   文の 中の 短い 式(「x = 3」など)は、まるごと 1つに 包む。連立方程式の { と、→ の 付く 2行の 式(exprHTML の .sys・.sol)には 使わない */
/* 文の 折り返し(2026-12-27 先生の 指示)。文は 文節ごとに 空白で 区切って あるので、空白と「、。」の 所だけで 行を かえる。日本語の 入った 文節と、
   「( -1 , 5 )」のような 座標を <bw>(CSS で inline-block・はばは 行まで)で 包む。1行より 長い 文節だけは、中で 折り返す。
   ふりがなの FURI は <bw> を ないものと して 読みを さがす(「道が 開いた」のように、空白を またぐ 言葉が ある) */
const BW_JA = /[\u3040-\u30ff\u3400-\u9fff々]/, COORD = /\([^()、。\n]*,[^()、。\n]*\)/g, NBS = '\u0001';      // NBS: 座標の 中の 空白の かわり(ここでは 分けない)
function keepCoord(s) { return s.replace(COORD, function (m) { return m.replace(/\s/g, NBS); }); }
const FE_OP = /^[-+±×÷=<>≦≧≒≠＜＞]$/, FE_REL = /^[=<>≦≧≒≠＜＞]$/, FE_SUM = /^[-+±]$/, FE_SHORT = 28;
function breakHTML(nodes, ctx) {
  const tok = []; let b = null;                // tok: 空白で 分けた ひとかたまり { n: 部品, s: 文字 } と、空白 { ws }、改行 { br }
  const push = function (n) {
    if (!b) tok.push(b = { n: [], s: '' });
    const l = b.n[b.n.length - 1]; if (n.t === 'text' && l && l.t === 'text') l.v += n.v; else b.n.push(n.t === 'text' ? { t: 'text', v: n.v } : n);
    b.s += n.t === 'text' ? n.v : '#';
  };
  const flat = keepCoord(nodes.map(function (n) { return n.t === 'text' ? n.v : n.t === 'br' ? '\n' : '#'; }).join('')); let at = 0;      // 分数・空欄などは # 1文字と して 座標を さがす
  nodes.forEach(function (n) {
    const v = flat.substr(at, n.t === 'text' ? n.v.length : 1); at += v.length;
    if (n.t === 'br') { b = null; tok.push({ br: true }); return; }
    if (n.t !== 'text') return push(n);
    v.split(/(\s+)/).forEach(function (x) {
      if (!x) return;
      if (/^\s/.test(x)) { if (b && /\(=$/.test(b.s)) push({ t: 'text', v: x }); else { b = null; tok.push({ ws: x }); } return; }      // 「(= √2/2)」の 中では 分けない
      x.match(/[^、。]*[、。]+[」』)]*|[^、。]+/g).forEach(function (y) { push({ t: 'text', v: y.split(NBS).join(' ') }); if (/[、。]/.test(y)) b = null; });
    });
  });
  tok.forEach(function (t) { t.h = t.br ? '<br>' : t.ws || nodesHTML(t.n, ctx); if (t.n && (BW_JA.test(t.s) || /\([^)]*\s/.test(t.s) && /,/.test(t.s))) t.h = '<bw>' + t.h + '</bw>'; t.op = !!t.n && t.n.length === 1 && FE_OP.test(t.s); });
  const box = function (h) { return '<span class="fe">' + h + '</span>'; }, end = function (t) { return /[、。][」』)]*$/.test(t.s); };
  const next = function (i) { return tok[i + 1] && tok[i + 1].ws && tok[i + 2] && tok[i + 2].n ? i + 2 : -1; };
  let out = '';
  for (let i = 0; i < tok.length;) {
    const t = tok[i]; if (!t.n) { out += t.h; i++; continue; }
    const parts = t.op ? [] : [{ op: '', h: t.h, s: t.s }]; let last = i, j = t.op ? i : end(t) ? -1 : next(i);
    while (j >= 0 && tok[j].op) {
      const k = next(j); if (k < 0 || tok[k].op) break;
      parts.push({ op: tok[j].s, gap: tok[j - 1] ? tok[j - 1].h : '', h: box(tok[j].h + tok[j + 1].h + tok[k].h), s: tok[k].s }); last = k; j = end(tok[k]) ? -1 : next(k);
    }
    if (!parts.length || !parts[parts.length - 1].op) { out += t.h; i++; continue; }
    /* groups: = などの 前で 分けた もの → + - の 前で 分けた もの → 記号と 数 */
    const groups = []; let depth = 0;
    parts.forEach(function (p, n) {
      const g = groups[groups.length - 1];
      if (!n || (!depth && FE_REL.test(p.op))) groups.push({ gap: p.gap, u: [{ a: [p] }] }); else if (!depth && FE_SUM.test(p.op)) g.u.push({ gap: p.gap, a: [p] }); else g.u[g.u.length - 1].a.push(p);
      Array.from(p.s).forEach(function (c) { if (c === '(') depth++; else if (c === ')' && depth) depth--; });
    });
    const join = function (l, f) { return l.map(function (x, n) { return (n ? x.gap : '') + f(x); }).join(''); }, wrap = function (l, h) { return l.length > 1 ? box(h) : h; };
    const h = join(groups, function (g) { return wrap(g.u, join(g.u, function (u) { return wrap(u.a, join(u.a, function (p) { return p.h; })); })); });
    out += groups.length > 1 && (i || last < tok.length - 1) && h.replace(/<[^>]*>/g, '').length <= FE_SHORT ? box(h) : h;
    i = last + 1;
  }
  return out;
}
/* withBlanks = true のときだけ □ を「入力できる空欄」にする(答えの形 form 専用)。
   それ以外の文(問題文・ヒント・解説)に □ があっても、ただの文字として出す。 */
function mathHTML(src, withBlanks) { const n = parseMarkup(src), ctx = { n: 0, blanks: withBlanks === true }; return /[\s、。]/.test(src) ? breakHTML(n, ctx) : nodesHTML(n, ctx); }
function lineHTML(src) { return nodesHTML(parseMarkup(src), { n: 0 }); }      // 折り返しの まとまりを 作らない(連立方程式など 2行に ならべる 式)
/* 問題の 式・お手本の 例と 見出し。「x + y = 7、x - y = 1」のように 文字 x・y の 入った 式を「、」で 2つ ならべた ものは、上下に ならべて 左に 大きな かっこ { を 付ける。
   うしろに「 なら」「 → ax = 15」が 付いても よい。ほかは mathHTML と 同じ。答えの 形と 解説の 文には 使わない(「、」の まま)。
   「、」は 見えない ように して 残す(画面の 文字 textContent は もとの まま)。
   「S = {1/2}ah、h = k × {S/a}」のように、2つ目が 1つ目を 解いた 形(連立方程式では ない)なら、{ は 付けずに 2行目の 左に 小さい → を 付ける。
   見分け方: 使う 文字が x と y だけ(両方 ある)で、2乗も ± も なければ 連立方程式(x = 2y - 1、2x + y = 8 も)。そうで なくて、2つ目が「文字 = …」で その 文字が 1つ目に あれば 解いた 形 */
const EQN = '[^、。=→\\u3040-\\u30ff\\u3400-\\u9fff]*', SYSTEM = new RegExp('^(' + EQN + ' = ' + EQN + ')、(' + EQN + ' = ' + EQN + '?)( なら| → .+)?$');
function pairOf(src) {
  const m = SYSTEM.exec(String(src)); if (!m) return null;
  const all = m[1] + m[2], t = /^([a-zA-Z]) = /.exec(m[2]), sys = /x/.test(all) && /y/.test(all) && /[xy]/.test(m[1]) && /[xy]/.test(m[2]) && !/[a-wzA-Zα-ω^±]/.test(all);
  return sys || (t && m[1].indexOf(t[1]) >= 0) ? { eqs: [m[1], m[2]], tail: m[3] || '', sys: sys } : null;
}
function systemOf(src) { const m = pairOf(src); return m && m.sys ? m : null; }      // 連立方程式だけ
function exprHTML(src) {
  const m = pairOf(src); if (!m) return mathHTML(src);
  if (!m.sys) return '<span class="sol" style="display:inline-block;padding-left:1.1em;vertical-align:middle;text-align:left;line-height:1.7;white-space:nowrap"><span style="display:block">' + lineHTML(m.eqs[0]) + '</span><span style="display:none">、</span><span style="display:block;position:relative">' +
    '<svg viewBox="0 0 14 10" style="position:absolute;left:-1em;top:50%;width:.7em;height:.5em;margin-top:-.25em;overflow:visible;fill:none;stroke:currentColor;stroke-width:2"><path d="M0 5 L13 5 M8 0 L13 5 L8 10"/></svg>' + lineHTML(m.eqs[1]) + '</span></span>' + (m.tail ? lineHTML(m.tail) : '');
  return '<span class="sys" style="display:inline-block;position:relative;padding-left:.75em;vertical-align:middle;text-align:left;line-height:1.5;white-space:nowrap">' +
    '<svg viewBox="0 0 10 40" preserveAspectRatio="none" style="position:absolute;left:0;top:6%;width:.5em;height:88%;overflow:visible;fill:none;stroke:currentColor;stroke-width:2"><path vector-effect="non-scaling-stroke" d="M9 0 Q5 0 5 5 L5 15 Q5 20 0 20 Q5 20 5 25 L5 35 Q5 40 9 40"/></svg>' +
    '<span style="display:block">' + lineHTML(m.eqs[0]) + '</span><span style="display:none">、</span><span style="display:block">' + lineHTML(m.eqs[1]) + '</span></span>' + (m.tail ? lineHTML(m.tail) : '');
}
function countBlanks(src) { return (String(src).match(/□/g) || []).length; }

/* ===== 3b. ふりがな(コースに furigana: true が ある ときだけ。読みの 表は yomi.js)=====
 * 表示の ときだけ 付ける。答え合わせ・セーブ・記録のことば・問題を くらべる 所は、もとの 文の まま。
 * 文を 左から 見て、合う 言葉の うち いちばん 長い ものの 読みを、漢字の 所だけに ruby で 付ける。
 * 読みは <rt data-r="よみ"> に 書き、CSS(index.html)が 出す。だから 画面の 文字(textContent)は もとの 文の まま で、文を くらべる 所や 検査に ひびかない。
 * 数式の 中(分数・√・上付きなど)・図・KaTeX には 付けない。表に ない 漢字は 読みを 作らず、そのまま 出す */
const FURI = (function () {
  const HAN = /[\u3400-\u9fff々]/, RUNS = /[\u3400-\u9fff々]+|[^\u3400-\u9fff々]+/g;
  const BW = /<\/?bw>/g;                 // 文節の まとまり(breakHTML)。文の 一部と して あつかい、読みを さがす ときは ないものと する
  const TOKEN = /<(?!\/?bw>)(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|[^">])*)>|(?:[^<]|<\/?bw>)+|</g;
  const VOID = { br: 1, input: 1, img: 1, hr: 1 }, NOTAG = { svg: 1, sup: 1, sub: 1, ruby: 1, textarea: 1 }, NOCLASS = /class="(?:[^"]* )?(?:mf|mr|mss|mlim|mbar|katex)[ "]/;
  const NUM = /(?:\d[\d.,]*)?$/, PUNC = /^[、。」』)!?]*/;      // 漢字の すぐ前の 数字・すぐ後ろの「、。」など(ない ときは '')
  let index = null, base = {};           // index: はじめの 文字 → [{ w: 言葉, r: 読み, p: 分けた もの }](長い 順)。base: yomi.js の 表
  function setTable(t) { base = t; build(t); }
  /* コースの yomi(言葉 → 読み)を yomi.js の 表に 足す。同じ 言葉は コースの ほうを 使う。何も 渡さなければ yomi.js の 表だけに もどる */
  function addTable(t) { if (t || index) build(Object.assign({}, base, t)); }
  function build(t) {
    index = {};
    Object.keys(t).forEach(function (w) { (index[w[0]] || (index[w[0]] = [])).push({ w: w, r: t[w], p: null }); });
    Object.keys(index).forEach(function (c) { index[c].sort(function (a, b) { return b.w.length - a.w.length; }); });
  }
  /* 言葉と 読みを、漢字の 所と それ以外に 分ける: '足して'・'たして' → [['足', 'た'], ['して', '']]。分けられない ときは null */
  function split(w, r) {
    const runs = w.match(RUNS), m = new RegExp('^' + runs.map(function (x) { return HAN.test(x) ? '(.+?)' : x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('') + '$').exec(r); let k = 1;
    return m && runs.map(function (x) { return [x, HAN.test(x) ? m[k++] : '']; });
  }
  /* 文 → [[文字, 読み]]。読みは '' = いらない、null = 漢字なのに 表に ない */
  function cut(s) {
    const out = []; s = String(s);
    const add = function (x, r) { const l = out[out.length - 1]; if (!r && l && l[1] === r) l[0] += x; else out.push([x, r]); };
    for (let i = 0; i < s.length;) {
      const hit = ((index && index[s[i]]) || []).find(function (e) { return s.startsWith(e.w, i); });
      const p = hit && (hit.p || (hit.p = split(hit.w, hit.r)));
      if (p) { p.forEach(function (x) { add(x[0], x[1]); }); i += hit.w.length; } else { add(s[i], HAN.test(s[i]) ? null : ''); i++; }
    }
    return out;
  }
  /* <bw> の 入った 文 → cut の 結果に、<bw> を [印, false] と して もとの 場所に もどした もの(印は 空白か「、。」の となりに しか ないので、言葉の 読みは 切れない) */
  function cutBw(s) {
    const marks = []; let cutLen = 0; const t = s.replace(BW, function (m, at) { marks.push([at - cutLen, m]); cutLen += m.length; return ''; });
    if (!marks.length) return cut(t);
    const out = []; let at = 0, k = 0;
    cut(t).forEach(function (p) {
      const end = at + p[0].length;
      while (k < marks.length && marks[k][0] < end) { if (marks[k][0] > at) { out.push([t.slice(at, marks[k][0]), p[1]]); at = marks[k][0]; } out.push([marks[k++][1], false]); }
      if (at < end) out.push([t.slice(at, end), p[1]]); at = end;
    });
    while (k < marks.length) out.push([marks[k++][1], false]);
    return out;
  }
  /* cut の 結果 → HTML。keep: 言葉の とちゅうで 改行しない 所(お手本・ムービー)。ruby の あとは CSS の keep-all が きかないので、空白・「、。」で 切った ひとまとまりを span.fw で 包む。
     ほかの 所(問題文・解説など)は、すぐ前の 数字(7400円)と すぐ後ろの「、。」などだけを いっしょに 包んで、行の 切れ目で はなれないように する */
  function ruby(parts, keep) {
    let out = '', b = '', has = false;
    const flush = function () { out += has ? '<span class="fw">' + b + '</span>' : b; b = ''; has = false; };
    parts.forEach(function (x, i) {
      const pv = parts[i - 1], nx = parts[i + 1];
      if (x[1] === false) { flush(); out += x[0]; return; }
      if (x[1]) {
        const r = '<ruby style="--n:' + x[1].length + '">' + x[0] + '<rt data-r="' + x[1] + '"></rt></ruby>'; has = keep; if (keep) { b += r; return; }
        const n = pv && !pv[1] ? NUM.exec(pv[0])[0] : '', p = nx && !nx[1] ? PUNC.exec(nx[0])[0] : '';
        b += n || p ? '<span class="fw">' + n + r + p + '</span>' : r; return;
      }
      if (!keep) { let t = x[0]; if (pv && pv[1]) t = t.replace(PUNC, ''); if (nx && nx[1]) t = t.replace(NUM, ''); b += t; return; }
      x[0].split(/(\s+|[、。]+[」』)]*)/).forEach(function (t) { if (/^\s/.test(t)) { flush(); out += t; } else { b += t; if (/^[、。]/.test(t)) { flush(); out += '<wbr>'; } } });
    });
    flush(); return out;
  }
  /* HTML の、文の 所(数式・図・KaTeX の 外)だけを fn(文) に かえる */
  function eachText(h, fn) {
    let skip = 0;                        // 付けない 部品の 中に いる ときの 深さ
    return h.replace(TOKEN, function (all, close, tag, attr) {
      if (tag) {
        if (close) { if (skip) skip--; } else if (!VOID[tag.toLowerCase()] && !/\/$/.test(attr)) { if (skip || NOTAG[tag.toLowerCase()] || NOCLASS.test(attr)) skip++; }
        return all;
      }
      return skip ? all : fn(all);
    });
  }
  /* 画面に 出す HTML の、文の 所にだけ 付ける。miss(漢字, 文) は 表に ない 漢字の 知らせ */
  function html(h, miss, keep) {
    h = String(h); if (!index || !HAN.test(h)) return h;
    return eachText(h, function (all) {
      if (!HAN.test(all)) return all;
      const parts = cutBw(all); if (miss) parts.forEach(function (x) { if (x[1] === null) miss(x[0], all.replace(BW, '')); });
      return ruby(parts, !!keep);
    });
  }
  /* ふりがなが オフの とき(コースに glue: true が ある ときだけ): 数字と すぐ後ろの 漢字(7400円)、文字と すぐ後ろの「、」「。」などを span.nb で 包み、行の 切れ目で はなれないように する */
  const GLUE = /\d[\d.,]*[\u3400-\u9fff々]{1,4}[、。」』)!?]*|\d[\d.,]*[、。」』)!?]+|(?:&#?\w+;|[^\s;、。」』)!?])[、。」』)!?]+/g;
  function glue(h) { return eachText(String(h), function (t) { return t.split(/(<\/?bw>)/).map(function (x, i) { return i % 2 ? x : x.replace(GLUE, '<span class="nb">$&</span>'); }).join(''); }); }
  /* 「ふりがな:オン・オフ」。記録(hajimari:<コースID>)とは 別の 名前で 残す。何も なければ オン */
  const KEY = 'hajimari-set:furigana';
  function saved() { try { return root.localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } }
  return { KEY: KEY, saved: saved, setTable: setTable, addTable: addTable, split: split, cut: cut, html: html, glue: glue };
})();
M.furigana = FURI;
/* 答えの文字列 → マークアップ("-√3/2" → "-{√3/2}") */
function spaceOps(s) { return s.length > 1 ? s[0] + s.slice(1).replace(/[+\-±]/, ' $& ') : s; }      // 2±√7 → 2 ± √7
function answerMarkup(raw) {
  raw = String(raw);
  if (SYMS[raw]) return raw;
  if (raw[0] === '±' && raw.indexOf('(') < 0) return '±' + answerMarkup(raw.slice(1));
  const pf = /^\((.+)\)\/(.+)$/.exec(raw);
  if (pf) return '{' + spaceOps(pf[1]) + '/' + pf[2] + '}';
  if (hasOp(raw)) return spaceOps(raw);
  const p = raw.split('/');
  if (p.length === 2) { const neg = p[0][0] === '-'; return (neg ? '-' : '') + '{' + (neg ? p[0].slice(1) : p[0]) + '/' + p[1] + '}'; }
  return raw;
}
/* show: 正解の 表示(マークアップ)を 型が 決めるとき(問題の answerShow。空欄の順。なければ answers の まま) */
function fillForm(form, answers, show) { let k = 0; return String(form).replace(/□/g, function () { const i = k++; return show && show[i] ? show[i] : answerMarkup(answers[i]); }); }

/* 有理化が いる 所(judge の rat)の 表示: 「2/√5(= 2√5/5)」を「2/√5 = 2√5/5」に して、有理化した形を 最後の 答えに する。
   どこでも 正解の 1/√2・1/√3(ANYFORM)は「1/√2(= √2/2)」の まま */
function ratLast(s) { return String(s).replace(/\{1\/√[23]\}\(= [^()]*\)|\(= ([^()]*√[^()]*)\)/g, function (m, x) { return x === undefined ? m : ' = ' + x; }); }

/* ===== 3b. 図(SVG)=====
 * 問題の fig から SVG の文字列を作る。type: geo(円・接線・弦・三角形・グラフ)/ solid(空間図形の見取り図)/
 * boxplot(箱ひげ図)/ scatter(散布図)/ hist(ヒストグラム)/ table(表)。数値から描くので、数値を変えても図が合う。 */
const FIGC = { fg: '#fcfcfc', dim: '#8a8aa8', acc: '#f8d820', acc2: '#3cbcfc', acc3: '#58d854', fill: 'rgba(60,188,252,0.22)' };
function f1(v) { return String(Math.round(v * 10) / 10); }
function figColor(c) { return FIGC[c] || FIGC.fg; }
function figNum(v) { return String(parseFloat(Number(v).toFixed(6))); }
function svgWrap(w, h, body) {
  return '<svg class="fig" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" font-family="sans-serif" font-size="13" fill="none" stroke="' + FIGC.fg +
    '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
}
function svgText(x, y, str, o) {
  o = o || {};
  return '<text x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="' + (o.anchor || 'middle') + '" dominant-baseline="central" stroke="#000" stroke-width="3" paint-order="stroke" fill="' + figColor(o.color) + '"' + (o.size ? ' font-size="' + o.size + '"' : '') +
    (o.tex ? ' data-tex="' + escH(o.tex) + '"' : '') + '>' + escH(str) + '</text>';      // data-tex: 公式カードの 図だけ(KaTeX を 重ねる。cardTexFigs)
}
function svgAttr(o) { o = o || {}; return (o.dash ? ' stroke-dasharray="4 3"' : '') + (o.color ? ' stroke="' + figColor(o.color) + '"' : '') + (o.w ? ' stroke-width="' + o.w + '"' : ''); }
function svgLine(x1, y1, x2, y2, o) { return '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '"' + svgAttr(o) + '/>'; }
function svgPts(pts) { return pts.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' '); }
/* 色を ぬった 形(ふちは かかない)。色が なくても 見分ける: 青 = 印なし、黄 = 右上がりの ななめの 線、緑 = 右下がりの ななめの 線、dim = うすい 灰色で 印なし。pts は 画面の 場所 */
const FILLC = { acc2: FIGC.fill, acc: 'rgba(248,216,32,0.26)', acc3: 'rgba(88,216,84,0.24)', dim: 'rgba(138,138,168,0.22)' };
function svgFill(pts, c) {
  if (!FILLC[c]) throw new Error('ぬる 色が ちがいます: ' + c);
  let out = '<polygon points="' + svgPts(pts) + '" fill="' + FILLC[c] + '" stroke="none"/>'; const s = c === 'acc' ? 1 : c === 'acc3' ? -1 : 0, gap = 9;
  if (!s) return out;
  const u = pts.map(function (p) { return p[0] + s * p[1]; }), hi = Math.max.apply(null, u);
  for (let k = Math.ceil(Math.min.apply(null, u) / gap) * gap; k < hi; k += gap) {
    const xs = []; pts.forEach(function (p, i) { const j = (i + 1) % pts.length, a = u[i] - k, b = u[j] - k; if ((a < 0) !== (b < 0)) xs.push(p[0] + (pts[j][0] - p[0]) * a / (a - b)); });
    xs.sort(function (a, b) { return a - b; });
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 1) out += '<line class="ht" x1="' + f1(xs[i]) + '" y1="' + f1(s * (k - xs[i])) + '" x2="' + f1(xs[i + 1]) + '" y2="' + f1(s * (k - xs[i + 1])) + '" stroke="' + FIGC[c] + '" stroke-width="0.8"/>';
  }
  return out;
}
/* きりのよい目盛り */
function niceAxis(min, max, target) {
  const range = (max - min) || 1, rough = range / (target || 5), pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = [1, 2, 5, 10].filter(function (m) { return m * pow >= rough - 1e-12; })[0] * pow;
  let lo = Math.floor(min / step + 1e-9) * step, hi = Math.ceil(max / step - 1e-9) * step;
  if (hi <= lo) hi = lo + step;
  return axisTicks(lo, hi, step);
}
function axisTicks(lo, hi, step) {
  const n = Math.max(1, Math.min(60, Math.round((hi - lo) / step))), ticks = [];
  for (let i = 0; i <= n; i++) ticks.push(parseFloat((lo + i * step).toFixed(6)));
  return { lo: lo, hi: hi, step: step, ticks: ticks };
}
/* 図形の計算の道具(コースで使う)。点は [x, y]、角は度、y は上向き */
const geo = {
  on: function (c, r, deg) { const t = deg * Math.PI / 180; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; },
  dist: function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); },
  mid: function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; },
  lerp: function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; },
  /* 円周上の点 p での接線(p から両側へ l1、l2 の長さ) */
  tangentAt: function (c, p, l1, l2) {
    const d = geo.dist(c, p) || 1, u = [-(p[1] - c[1]) / d, (p[0] - c[0]) / d];
    if (l2 === undefined) l2 = l1;
    return [[p[0] - u[0] * l1, p[1] - u[1] * l1], [p[0] + u[0] * l2, p[1] + u[1] * l2]];
  },
  /* 円の外の点 P から引いた 2本の接線の接点(外になければ null) */
  tangentFrom: function (c, r, P) {
    const d = geo.dist(c, P); if (d <= r) return null;
    const a = Math.acos(r / d) * 180 / Math.PI, base = Math.atan2(P[1] - c[1], P[0] - c[0]) * 180 / Math.PI;
    return [geo.on(c, r, base + a), geo.on(c, r, base - a)];
  },
  /* 直線 ab と 直線 cd の交点(平行なら null) */
  meet: function (a, b, c, d) {
    const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = d[0] - c[0], y2 = d[1] - c[1], den = x1 * y2 - y1 * x2;
    if (Math.abs(den) < 1e-12) return null;
    const t = ((c[0] - a[0]) * y2 - (c[1] - a[1]) * x2) / den;
    return [a[0] + x1 * t, a[1] + y1 * t];
  },
  foot: function (p, a, b) { const x = b[0] - a[0], y = b[1] - a[1], t = ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y); return [a[0] + x * t, a[1] + y * t]; },
  /* 3点を通る円 { c, r }(一直線上なら null) */
  circum: function (a, b, c) {
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    if (Math.abs(d) < 1e-12) return null;
    const A = a[0] * a[0] + a[1] * a[1], B = b[0] * b[0] + b[1] * b[1], C = c[0] * c[0] + c[1] * c[1];
    const o = [(A * (b[1] - c[1]) + B * (c[1] - a[1]) + C * (a[1] - b[1])) / d, (A * (c[0] - b[0]) + B * (a[0] - c[0]) + C * (b[0] - a[0])) / d];
    return { c: o, r: geo.dist(o, a) };
  },
  /* ∠a-at-b の大きさ(0〜180 度) */
  angleDeg: function (at, a, b) {
    const u = [a[0] - at[0], a[1] - at[1]], v = [b[0] - at[0], b[1] - at[1]];
    return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]))))) * 180 / Math.PI;
  },
  /* y = ax² + bx + c のグラフの点の列 */
  parabola: function (a, b, c, x0, x1, n) { const pts = []; n = n || 40; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; pts.push([x, a * x * x + b * x + c]); } return pts; }
};
const GRIDC = '#70709a';      // 方眼の 線(軸の 白と 直線の 黄色より 暗く、数えられる 明るさ。2026-12-27 先生の 指示)
const POSDIR = { e: 0, ne: 45, n: 90, nw: 135, w: 180, sw: 225, s: 270, se: 315 };
function figGeo(f) {
  const items = f.items || [], P = [];
  items.forEach(function (it) {
    if (it.t === 'circle') { P.push([it.c[0] - it.r, it.c[1] - it.r], [it.c[0] + it.r, it.c[1] + it.r]); return; }
    if (it.t === 'axis') { P.push([it.x[0], 0], [it.x[1], 0]); if (it.y) P.push([0, it.y[0]], [0, it.y[1]]); return; }
    if (it.t === 'angle' || it.t === 'right') { P.push(it.at); return; }
    if (it.t === 'grid') { if (!(it.x[0] < it.x[1] && it.y[0] < it.y[1])) throw new Error('方眼の はばが ちがいます'); P.push([it.x[0], it.y[0]], [it.x[1], it.y[1]]); return; }
    ['a', 'b', 'p'].forEach(function (k) { if (it[k]) P.push(it[k]); });
    (it.pts || []).forEach(function (p) { P.push(p); });
  });
  let v = f.view;
  if (!v) {
    v = P.length ? [Infinity, Infinity, -Infinity, -Infinity] : [0, 0, 1, 1];
    P.forEach(function (p) { v[0] = Math.min(v[0], p[0]); v[1] = Math.min(v[1], p[1]); v[2] = Math.max(v[2], p[0]); v[3] = Math.max(v[3], p[1]); });
  } else v = v.slice();
  if (v[2] - v[0] < 1e-9) { v[0] -= 1; v[2] += 1; }
  if (v[3] - v[1] < 1e-9) { v[1] -= 1; v[3] += 1; }
  const strong = items.some(function (it) { return it.t === 'axis' && it.strong; });      // はっきりした 軸の 図は、点を 大きく、まわりの 空きを せまく(入力画面では 縮めて 出すので)
  const W = 300, m = f.pad === undefined ? (strong ? 18 : 28) : f.pad, maxH = f.maxH || (strong ? 190 : 230);
  let sc = (W - 2 * m) / (v[2] - v[0]);
  if ((v[3] - v[1]) * sc + 2 * m > maxH) sc = (maxH - 2 * m) / (v[3] - v[1]);
  const H = Math.round((v[3] - v[1]) * sc + 2 * m), ox = (W - (v[2] - v[0]) * sc) / 2;
  const X = function (x) { return ox + (x - v[0]) * sc; }, Y = function (y) { return H - m - (y - v[1]) * sc; };
  const cl = function (val, lo, hi) { return Math.max(lo, Math.min(hi, val)); };
  /* はっきりした 軸の「O」(0)と 目もりの 数の 置き場所。list(まん中の 場所。いつもの 所が はじめ)の 中で、点・線・曲線・文字に 重ならない はじめの もの。どこも 重なるなら いちばん はなれた 所。
     O は 左下 → 左上 → 右上 → 右下 → 左下の もう少し 左、数は 軸の いつもの 側 → 反対の 側。hw・hh は 字の はばと 高さの 半分 */
  let hits = null;                         // 図の 中の もの [x, y, 半径]
  const findHits = function () {
    hits = [];
    const seg = function (a, b, r) { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let i = 0; i <= n; i++) hits.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, r]); };
    const P2 = function (p) { return [X(p[0]), Y(p[1])]; }, chain = function (l, r) { l.forEach(function (p, i) { if (i) seg(P2(l[i - 1]), P2(p), r); }); };
    const text = function (x, y, s, size) { const w = String(s).length * size * 0.3; seg([x - w, y], [x + w, y], size * 0.42 + 2.5); };      // + 2.5: 「0」と「2」が ならんで 02 に 見えない ように
    items.forEach(function (it) {
      const w = (it.w || 1.6) / 2, d = POSDIR[it.pos] === undefined ? 90 : POSDIR[it.pos], c = Math.cos(d * Math.PI / 180) * 13, s = Math.sin(d * Math.PI / 180) * 13;
      if (it.t === 'point') { const p = P2(it.p); if (it.dot !== false) hits.push([p[0], p[1], it.r || 4.5]); if (it.label !== undefined) text(p[0] + c, p[1] - s, it.label, 13); }
      else if (it.t === 'seg' || it.t === 'arrow') seg(P2(it.a), P2(it.b), w); else if (it.t === 'curve') chain(it.pts, w); else if (it.t === 'poly') chain(it.pts.concat([it.pts[0]]), w);
      else if (it.t === 'ring') { const p = P2(it.p); for (let k = 0; k < 36; k++) hits.push([p[0] + (it.r || 10) * Math.cos(k * Math.PI / 18), p[1] + (it.r || 10) * Math.sin(k * Math.PI / 18), 1.7]); }
      else if (it.t === 'text') { const p = P2(it.p); text(p[0], p[1], it.s, it.size || 13); }
    });
  };
  const freeAt = function (list, hw, hh) {
    if (!hits) findHits();
    const l = list.map(function (q) { return { q: q, room: hits.reduce(function (m, h) { return Math.min(m, Math.hypot(Math.max(0, Math.abs(h[0] - q[0]) - hw), Math.max(0, Math.abs(h[1] - q[1]) - hh)) - h[2]); }, 99) }; });
    return (l.find(function (o) { return o.room >= 1; }) || l.reduce(function (a, b) { return b.room > a.room ? b : a; })).q;
  };
  let out = '', late = '';
  items.forEach(function (it) {
    if (it.t === 'circle') out += '<circle cx="' + f1(X(it.c[0])) + '" cy="' + f1(Y(it.c[1])) + '" r="' + f1(it.r * sc) + '"' + svgAttr(it) + '/>';
    else if (it.t === 'seg') {
      out += svgLine(X(it.a[0]), Y(it.a[1]), X(it.b[0]), Y(it.b[1]), it);
      if (it.label !== undefined) {
        const mx = (X(it.a[0]) + X(it.b[0])) / 2, my = (Y(it.a[1]) + Y(it.b[1])) / 2, dx = X(it.b[0]) - X(it.a[0]), dy = Y(it.b[1]) - Y(it.a[1]), L = Math.hypot(dx, dy) || 1, sd = (it.side || 1) * 12;
        out += svgText(cl(mx - dy / L * sd, 8, W - 8), cl(my + dx / L * sd, 8, H - 8), String(it.label), { color: it.lcolor || it.color, tex: it.tex });
      }
    } else if (it.t === 'line') {                 // 直線: 図の枠いっぱいまで のばす
      const e = (m - 8) / sc, bx = [v[0] - e, v[2] + e], by = [v[1] - e, v[3] + e], dx = it.b[0] - it.a[0], dy = it.b[1] - it.a[1];
      let t0 = -1e9, t1 = 1e9;
      [[dx, it.a[0], bx], [dy, it.a[1], by]].forEach(function (q) {
        if (Math.abs(q[0]) < 1e-12) return;
        const ta = (q[2][0] - q[1]) / q[0], tb = (q[2][1] - q[1]) / q[0];
        t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
      });
      if (t1 > t0 && t0 > -1e8 && t1 < 1e8) out += svgLine(cl(X(it.a[0] + dx * t0), 0, W), cl(Y(it.a[1] + dy * t0), 0, H), cl(X(it.a[0] + dx * t1), 0, W), cl(Y(it.a[1] + dy * t1), 0, H), it);
    } else if (it.t === 'poly') {      // fill: true は 青。色の 名前なら その 色(svgFill)で ぬり、line: false なら ふちを かかない
      const l = it.pts.map(function (p) { return [X(p[0]), Y(p[1])]; }), named = typeof it.fill === 'string'; if (named) out += svgFill(l, it.fill);
      if (it.line !== false) out += '<polygon points="' + svgPts(l) + '"' + (it.fill && !named ? ' fill="' + FIGC.fill + '"' : '') + svgAttr(it) + '/>';
    }
    else if (it.t === 'curve') out += '<polyline points="' + svgPts(it.pts.map(function (p) { return [cl(X(p[0]), 0, W), cl(Y(p[1]), 0, H)]; })) + '"' + svgAttr(it) + '/>';
    else if (it.t === 'point') {
      const x = X(it.p[0]), y = Y(it.p[1]);
      if (it.dot !== false) out += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + (it.r || (strong ? 4.5 : 2.6)) + '" fill="' + figColor(it.color) + '" stroke="none"/>';
      if (it.label !== undefined) {
        let d = it.away ? Math.atan2(it.p[1] - it.away[1], it.p[0] - it.away[0]) : (typeof it.dir === 'number' ? it.dir : POSDIR[it.pos] === undefined ? 90 : POSDIR[it.pos]) * Math.PI / 180;
        out += svgText(cl(x + Math.cos(d) * 13, 8, W - 8), cl(y - Math.sin(d) * 13, 8, H - 8), String(it.label), { color: it.color, tex: it.tex });
      }
    } else if (it.t === 'angle') {                // 角の印(小さい弧)と ラベル
      const a0 = Math.atan2(it.a[1] - it.at[1], it.a[0] - it.at[0]), a1 = Math.atan2(it.b[1] - it.at[1], it.b[0] - it.at[0]);
      let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d <= -Math.PI) d += 2 * Math.PI;
      const R = it.r || 17, cx = X(it.at[0]), cy = Y(it.at[1]), pts = [];
      for (let k = 0; k <= 12; k++) { const t = a0 + d * k / 12; pts.push([cx + R * Math.cos(t), cy - R * Math.sin(t)]); }
      if (it.fill) out += svgFill([[cx, cy]].concat(pts), it.fill);      // fill: 角の 中を ぬる、edge: true で 切り取った 角(2つの 辺も かく)、ld: かどから 文字までの 長さ、lc: 文字の 色
      out += '<poly' + (it.edge ? 'gon' : 'line') + ' points="' + svgPts(it.edge ? [[cx, cy]].concat(pts) : pts) + '"' + svgAttr(it) + '/>';
      if (it.label !== undefined) { const t = a0 + d / 2, q = it.ld || R + 13; out += svgText(cl(cx + q * Math.cos(t), 8, W - 8), cl(cy - q * Math.sin(t), 8, H - 8), String(it.label), { color: it.lc || it.color }); }
    } else if (it.t === 'right') {                // 直角の印
      const cx = X(it.at[0]), cy = Y(it.at[1]);
      const un = function (p) { const dx = X(p[0]) - cx, dy = Y(p[1]) - cy, L = Math.hypot(dx, dy) || 1; return [dx / L * 9, dy / L * 9]; }, u = un(it.a), w = un(it.b);
      out += '<polyline points="' + svgPts([[cx + u[0], cy + u[1]], [cx + u[0] + w[0], cy + u[1] + w[1]], [cx + w[0], cy + w[1]]]) + '"' + svgAttr(it) + '/>';
    } else if (it.t === 'text' && it.off) {      // off: [右, 下] 点から ずらす(画面の 大きさ)。この ときは、分数・√ も ノートの 形で 書ける
      out += svgNote(X(it.p[0]) + it.off[0], Y(it.p[1]) + it.off[1], it.s, it);
    } else if (it.t === 'text') out += svgText(cl(X(it.p[0]), 8, W - 8), cl(Y(it.p[1]), 8, H - 8), String(it.s), { color: it.color, size: it.size, tex: it.tex });
    else if (it.t === 'grid') {                   // うすい 方眼: 1マスごとの 細い 線
      for (let x = Math.ceil(it.x[0]); x <= it.x[1]; x++) out += svgLine(X(x), Y(it.y[0]), X(x), Y(it.y[1]), { w: 1 }).replace('<line ', '<line stroke="' + GRIDC + '" ');
      for (let y = Math.ceil(it.y[0]); y <= it.y[1]; y++) out += svgLine(X(it.x[0]), Y(y), X(it.x[1]), Y(y), { w: 1 }).replace('<line ', '<line stroke="' + GRIDC + '" ');
    } else if (it.t === 'arrow') {                // a から b への 矢印。pos: 文字を 書く 向き、end: true なら 文字は 矢印の 先
      const xa = X(it.a[0]), ya = Y(it.a[1]), xb = X(it.b[0]), yb = Y(it.b[1]), L = Math.hypot(xb - xa, yb - ya) || 1, ux = (xb - xa) / L, uy = (yb - ya) / L, c = it.color || 'acc', d = POSDIR[it.pos] === undefined ? 0 : POSDIR[it.pos] * Math.PI / 180;
      out += svgLine(xa, ya, xb - ux * 6, yb - uy * 6, { w: it.w || 3, color: c, dash: it.dash }) + '<polygon points="' + svgPts([[xb, yb], [xb - ux * 9 - uy * 5, yb - uy * 9 + ux * 5], [xb - ux * 9 + uy * 5, yb - uy * 9 - ux * 5]]) + '" fill="' + figColor(c) + '" stroke="none"/>';
      if (it.label !== undefined) out += svgText(cl((it.end ? xb : (xa + xb) / 2) + Math.cos(d) * 13, 8, W - 8), cl((it.end ? yb : (ya + yb) / 2) - Math.sin(d) * 13, 8, H - 8), String(it.label), { color: c, size: 15 });
    } else if (it.t === 'ring') out += '<circle cx="' + f1(X(it.p[0])) + '" cy="' + f1(Y(it.p[1])) + '" r="' + (it.r || 10) + '" stroke="' + (it.color ? figColor(it.color) : COUNTC.box) + '" stroke-width="' + (it.w || 3.4) + '"/>';
    else if (it.t === 'axis' && it.strong) {      // はっきりした 軸: 線も 文字も 白。num: [[横の 数], [縦の 数]] 目もりに 書く 数、zero: 'O' の 代わりに 書く 文字('' なら 書かない)
      const x0 = X(it.x[0]) - 6, x1 = Math.min(X(it.x[1]) + 10, W - 15), y0 = Y(0), xx = X(0), num = it.num || [], w = 2.2;
      out += svgLine(x0, y0, x1, y0, { w: w }) + '<polyline points="' + svgPts([[x1 - 6, y0 - 4], [x1, y0], [x1 - 6, y0 + 4]]) + '" stroke-width="' + w + '"/>'; late += svgText(Math.min(W - 8, x1 + 8), y0, it.xl || 'x', { size: 14 });      // late: 線に かくれない ように、文字は いちばん あとに 書く
      if (it.y) {
        const ya = Y(it.y[0]) + 6, yb = Y(it.y[1]) - 10, z = freeAt([[xx - 8, y0 + 9], [xx - 8, y0 - 9], [xx + 8, y0 - 9], [xx + 8, y0 + 9], [xx - 15, y0 + 9]], 4.6, 5);
        out += svgLine(xx, ya, xx, yb, { w: w }) + '<polyline points="' + svgPts([[xx - 4, yb + 6], [xx, yb], [xx + 4, yb + 6]]) + '" stroke-width="' + w + '"/>'; late += svgText(xx + 10, Math.max(8, yb), it.yl || 'y', { size: 14 }) + (it.zero === '' ? '' : svgText(z[0], z[1], it.zero || 'O', { size: 13 }));
      }
      (num[0] || []).forEach(function (v) { out += svgLine(X(v), y0 - 3, X(v), y0 + 3, { w: w }); const q = freeAt([[X(v), y0 + 12], [X(v), y0 - 12]], figNum(v).length * 3.5, 4.6); late += svgText(q[0], q[1], figNum(v), { size: 12 }); });
      (num[1] || []).forEach(function (v) { out += svgLine(xx - 3, Y(v), xx + 3, Y(v), { w: w }); const w2 = figNum(v).length * 3.5, q = freeAt([[xx - 5 - w2, Y(v)], [xx + 5 + w2, Y(v)]], w2, 4.6), left = q[0] < xx; late += svgText(xx + (left ? -5 : 5), Y(v), figNum(v), { size: 12, anchor: left ? 'end' : 'start' }); });
    } else if (it.t === 'axis') {
      const x0 = X(it.x[0]) - 6, x1 = X(it.x[1]) + 10, y0 = Y(0), tx = it.tex || {};       // tex: { x, y, O }(公式カードの 図だけ)
      out += svgLine(x0, y0, x1, y0, { color: 'dim' }) + '<polyline points="' + svgPts([[x1 - 5, y0 - 3], [x1, y0], [x1 - 5, y0 + 3]]) + '" stroke="' + FIGC.dim + '"/>' + svgText(Math.min(W - 8, x1 + 7), y0, it.xl || 'x', { color: 'dim', size: 12, tex: tx.x });
      if (it.y) {
        const xx = X(0), ya = Y(it.y[0]) + 6, yb = Y(it.y[1]) - 10;
        out += svgLine(xx, ya, xx, yb, { color: 'dim' }) + '<polyline points="' + svgPts([[xx - 3, yb + 5], [xx, yb], [xx + 3, yb + 5]]) + '" stroke="' + FIGC.dim + '"/>' + svgText(xx, Math.max(8, yb - 8), it.yl || 'y', { color: 'dim', size: 12, tex: tx.y }) + svgText(xx - 8, y0 + 9, 'O', { color: 'dim', size: 12, tex: tx.O });
      }
    } else throw new Error('図の部品の種類が ちがいます: ' + it.t);
  });
  return svgWrap(W, H, out + late);
}
/* 方眼の 切りばり。1ますは 1。左下が (0, 0)。w・h: 方眼の 横と たての ます、
   shapes: 形 [[点, …] か { p: [点, …], fill: 色の 名前(なければ 青。'' なら ぬらない)、color・w・dash: ふちの 線 }]、
   cut: [{ p: [点, …], by: [右, 上] か turn: [中心の 点](半分だけ 回す), copy: true(もとの 形を 残して うつす), fill: 色(なければ 黄) }] 切った 形は もとの 場所から 消えて、うすい 点線が 残る、
   items: 方眼の 上に かく geo の 部品(文字・点線など) */
function polyArea(p) { let s = 0; p.forEach(function (a, i) { const b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }); return s / 2; }
function polyClip(p, a, b, s) {      // 直線 ab の 左(s = 1)か 右(s = -1)に ある 所だけを 残す
  const out = [], v = function (q) { const d = s * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])); return Math.abs(d) < 1e-9 ? 0 : d; };
  p.forEach(function (q, i) { const r = p[(i + 1) % p.length], x = v(q), y = v(r); if (x >= 0) out.push(q); if (x * y < 0) out.push([q[0] + (r[0] - q[0]) * x / (x - y), q[1] + (r[1] - q[1]) * x / (x - y)]); });
  return out;
}
/* 形から、でっぱりだけの 形(piece)を 切り取った 残り */
function polyCut(shape, piece) {
  const c = polyArea(piece) < 0 ? piece.slice().reverse() : piece, rest = []; let cur = shape;
  c.forEach(function (a, i) { const b = c[(i + 1) % c.length], o = polyClip(cur, a, b, -1); if (o.length > 2 && Math.abs(polyArea(o)) > 1e-6) rest.push(o); cur = polyClip(cur, a, b, 1); });
  if (rest.length > 1) throw new Error('切った 残りが 1つの 形に なりません');
  return rest[0] || null;
}
/* 切った 形の、動かした あとの 場所 */
function cutTo(c) {
  if (!c.by === !c.turn) throw new Error('切った 形の うごかし方が ちがいます');
  return c.p.map(function (q) { return c.by ? [q[0] + c.by[0], q[1] + c.by[1]] : [2 * c.turn[0] - q[0], 2 * c.turn[1] - q[1]]; });
}
function figPaper(f) {
  const inn = function (l) { l.forEach(function (q) { if (!(q[0] >= -1e-9 && q[0] <= f.w + 1e-9 && q[1] >= -1e-9 && q[1] <= f.h + 1e-9)) throw new Error('方眼の 外です: ' + q); }); return l; };
  let shapes = (f.shapes || []).map(function (s) { return Array.isArray(s) ? { p: s } : Object.assign({}, s); }), items = [{ t: 'grid', x: [0, f.w], y: [0, f.h] }]; const old = [], put = [];
  (f.cut || []).forEach(function (c) {
    inn(c.p); put.push({ t: 'poly', pts: inn(cutTo(c)), fill: c.fill || 'acc', color: c.color || c.fill || 'acc', w: 2 });
    if (c.copy) return; old.push({ t: 'poly', pts: c.p, dash: true, color: 'dim', w: 1.6 });
    shapes = shapes.map(function (s) { const r = polyCut(s.p, c.p); return r && Object.assign({}, s, { p: r }); }).filter(Boolean);
  });
  shapes.forEach(function (s) { const o = { t: 'poly', pts: inn(s.p), color: s.color, w: s.w || 2, dash: s.dash }; if (s.fill !== '') o.fill = s.fill || 'acc2'; items.push(o); });
  return figGeo({ items: items.concat(old, put, f.items || []), pad: f.pad === undefined ? 24 : f.pad, maxH: f.maxH || 230, view: f.view });
}
/* 積み木: 1辺 1 の 小さい 立方体を 積んだ 見取り図。w: 横、d: 奥、h: 段(どれも 1〜10)。plain: true で 小さい 立方体の 線を かかない 箱(かくれた 辺は 点線)、of: 段 で その 高さまでの 箱を うすい 点線で かく、
   side: [横, 奥, 高さ] の 文字、top: 上に 書く 文字、one: 小さい 立方体 1つに 色を ぬって 左に 書く 文字、n: 同じ ものを いくつ ならべるか(4つまで) */
function figCubes(f) {
  const N = f.n || 1, w = f.w, d = f.d, h = f.h, H0 = f.of || h, ok = function (v, m) { return v >= 1 && v <= m && v === Math.floor(v); };
  if (![w, d, h, H0].every(function (v) { return ok(v, 10); }) || !ok(N, 4) || H0 < h) throw new Error('積み木の 数が ちがいます: ' + [w, d, h, H0, N]);
  const kx = 0.45 * Math.cos(35 * Math.PI / 180), ky = 0.45 * Math.sin(35 * Math.PI / 180), sd = f.side || [], L = f.one ? 46 : 12, R = sd[2] ? 46 : 12, T = f.top ? 26 : 8, B = sd[0] || sd[1] ? 26 : 8, gap = 16;
  const s = Math.min((300 - L - R - gap * (N - 1)) / N / (w + kx * d), (224 - T - B) / (H0 + ky * d), N > 1 ? 60 : f.max || 90), W1 = s * (w + kx * d), x0 = L + (300 - L - R - W1 * N - gap * (N - 1)) / 2, HH = Math.round(T + B + s * (H0 + ky * d)); let out = '';
  for (let i = 0; i < N; i++) {
    const P = function (x, y, z) { return [x0 + i * (W1 + gap) + s * (x + kx * y), HH - B - s * (z + ky * y)]; }, face = function (l, c) { out += '<polygon points="' + svgPts(l) + '" fill="' + c + '" stroke="none"/>'; }, ln = function (a, b, o) { out += svgLine(a[0], a[1], b[0], b[1], o); };
    if (H0 > h) [[[0, 0, h], [0, 0, H0]], [[w, 0, h], [w, 0, H0]], [[w, d, h], [w, d, H0]], [[0, 0, H0], [w, 0, H0]], [[w, 0, H0], [w, d, H0]], [[0, 0, H0], [0, d, H0]], [[0, d, H0], [w, d, H0]]].forEach(function (q) { ln(P.apply(null, q[0]), P.apply(null, q[1]), { dash: true, color: 'dim', w: 1.3 }); });
    if (f.plain) [[w, d, 0], [0, 0, 0], [0, d, h]].forEach(function (q) { ln(P(0, d, 0), P.apply(null, q), { dash: true, color: 'dim', w: 1.3 }); });
    face([P(0, 0, 0), P(w, 0, 0), P(w, 0, h), P(0, 0, h)], 'rgba(60,188,252,0.26)'); face([P(0, 0, h), P(w, 0, h), P(w, d, h), P(0, d, h)], 'rgba(60,188,252,0.5)'); face([P(w, 0, 0), P(w, d, 0), P(w, d, h), P(w, 0, h)], 'rgba(60,188,252,0.12)');
    if (f.one) [[P(0, 0, h - 1), P(1, 0, h - 1), P(1, 0, h), P(0, 0, h)], [P(0, 0, h), P(1, 0, h), P(1, 1, h), P(0, 1, h)]].forEach(function (l) { face(l, FIGC.acc); });
    if (!f.plain) {
      const o = { w: s < 18 ? 0.9 : 1.2 };
      for (let k = 1; k < w; k++) { ln(P(k, 0, 0), P(k, 0, h), o); ln(P(k, 0, h), P(k, d, h), o); }
      for (let k = 1; k < h; k++) { ln(P(0, 0, k), P(w, 0, k), o); ln(P(w, 0, k), P(w, d, k), o); }
      for (let k = 1; k < d; k++) { ln(P(0, k, h), P(w, k, h), o); ln(P(w, k, 0), P(w, k, h), o); }
    }
    out += '<polygon points="' + svgPts([P(0, 0, 0), P(w, 0, 0), P(w, d, 0), P(w, d, h), P(0, d, h), P(0, 0, h)]) + '" stroke-width="2"/><polyline points="' + svgPts([P(0, 0, h), P(w, 0, h), P(w, d, h)]) + '" stroke-width="2"/>'; ln(P(w, 0, 0), P(w, 0, h), { w: 2 });
    if (f.top) { const p = P(w / 2, d, H0); out += svgText(p[0], p[1] - 13, f.top, { size: 17, color: 'acc' }); }
    if (i) continue;
    if (f.one) { const p = P(0, 0, h - 0.5); out += svgLine(p[0] - 12, p[1], p[0] - 2, p[1], { color: 'acc', w: 2 }) + svgText(p[0] - 16, p[1], f.one, { size: 16, color: 'acc', anchor: 'end' }); }
    if (sd[0]) { const p = P(w / 2, 0, 0); out += svgText(p[0], p[1] + 14, sd[0], { size: 15 }); }
    if (sd[1]) { const p = P(w, d / 2, 0); out += svgText(p[0] + 7, p[1] + 10, sd[1], { size: 15, anchor: 'start' }); }
    if (sd[2]) { const p = P(w, d, H0 / 2); out += svgText(p[0] + 7, p[1], sd[2], { size: 15, anchor: 'start' }); }
  }
  return svgWrap(300, HH, out);
}
/* 空間図形の見取り図。verts: { A: [x, y, z] }(x 右、y 奥、z 上)、edges: ['AB', …]、faces: [['A','B','C','D'], …](かくれた辺を破線にするのに使う)。
   お手本で 使う 書き足し(点は 頂点の 名前か [x, y, z]): paint: [{ p: [点, …], fill: 色の 名前 }] ぬる 所、lines: [{ a: 点, b: 点, color, w, dash }] 線、notes: [{ p: 点, off: [右, 下], s: 文字, color, size }] 文字、
   bodies: [[頂点の 名前, …], …] 立体が 2つ あるとき(かくれた 辺を 1つずつ 決める)、pad: まわりの 空き(数か [左右, 上下]) */
function edgeEnds(e) { return typeof e === 'string' ? [e[0], e[1]] : [e[0], e[1]]; }
function edgeKey(e) { const p = edgeEnds(e); return p[0] < p[1] ? p[0] + p[1] : p[1] + p[0]; }
function figSolid(f) {
  const k = 0.45, ca = Math.cos(35 * Math.PI / 180), sa = Math.sin(35 * Math.PI / 180), names = Object.keys(f.verts), p2 = {};
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const cen = [0, 0, 0];
  names.forEach(function (n) {
    const q = f.verts[n]; p2[n] = [q[0] + k * ca * q[1], q[2] + k * sa * q[1]];
    x0 = Math.min(x0, p2[n][0]); x1 = Math.max(x1, p2[n][0]); y0 = Math.min(y0, p2[n][1]); y1 = Math.max(y1, p2[n][1]);
    cen[0] += q[0] / names.length; cen[1] += q[1] / names.length; cen[2] += q[2] / names.length;
  });
  if (x1 - x0 < 1e-9) x1 = x0 + 1; if (y1 - y0 < 1e-9) y1 = y0 + 1;
  const W = 300, m = Array.isArray(f.pad) ? f.pad[1] : f.pad || 30, mx = Array.isArray(f.pad) ? f.pad[0] : m, maxH = f.maxH || 220;
  let sc = (W - 2 * mx) / (x1 - x0); if ((y1 - y0) * sc + 2 * m > maxH) sc = (maxH - 2 * m) / (y1 - y0);
  const H = Math.round((y1 - y0) * sc + 2 * m), ox = (W - (x1 - x0) * sc) / 2;
  const S = function (n) { if (!p2[n]) throw new Error('頂点がありません: ' + n); return [ox + (p2[n][0] - x0) * sc, H - m - (p2[n][1] - y0) * sc]; };
  /* 見える面: 外向きの法線が 手前を向いている面 */
  const seen = {}, inFace = {}, dir = [-k * ca, 1, -k * sa], cens = (f.bodies || []).map(function (b) { return [0, 1, 2].map(function (i) { return b.reduce(function (a, n) { return a + f.verts[n][i]; }, 0) / b.length; }); });
  const at3 = function (q) { return typeof q === 'string' ? S(q) : [ox + (q[0] + k * ca * q[1] - x0) * sc, H - m - (q[2] + k * sa * q[1] - y0) * sc]; };
  (f.faces || []).forEach(function (face) {
    const bi = (f.bodies || []).findIndex(function (b) { return b.indexOf(face[0]) >= 0; }), cen1 = bi < 0 ? cen : cens[bi];
    const nrm = [0, 0, 0], fc = [0, 0, 0];
    face.forEach(function (n, i) {
      const a = f.verts[n], b = f.verts[face[(i + 1) % face.length]];
      nrm[0] += (a[1] - b[1]) * (a[2] + b[2]); nrm[1] += (a[2] - b[2]) * (a[0] + b[0]); nrm[2] += (a[0] - b[0]) * (a[1] + b[1]);
      fc[0] += a[0] / face.length; fc[1] += a[1] / face.length; fc[2] += a[2] / face.length;
    });
    if (nrm[0] * (fc[0] - cen1[0]) + nrm[1] * (fc[1] - cen1[1]) + nrm[2] * (fc[2] - cen1[2]) < 0) { nrm[0] = -nrm[0]; nrm[1] = -nrm[1]; nrm[2] = -nrm[2]; }
    const vis = nrm[0] * dir[0] + nrm[1] * dir[1] + nrm[2] * dir[2] < -1e-9;
    face.forEach(function (n, i) { const key = edgeKey([n, face[(i + 1) % face.length]]); inFace[key] = 1; if (vis) seen[key] = 1; });
  });
  const hidden = function (e) { const key = edgeKey(e); return !!inFace[key] && !seen[key]; };
  const marks = {}; (f.mark || []).forEach(function (e) { marks[edgeKey(e)] = 1; });
  let out = '';
  (f.shade || []).forEach(function (face) { out += '<polygon points="' + svgPts(face.map(S)) + '" fill="' + FIGC.fill + '" stroke="none"/>'; });
  (f.paint || []).forEach(function (q) { out += svgFill(q.p.map(at3), q.fill); });
  const draw = function (e, o) { const p = edgeEnds(e), a = S(p[0]), b = S(p[1]); return svgLine(a[0], a[1], b[0], b[1], o); };
  (f.edges || []).forEach(function (e) { if (hidden(e) && !marks[edgeKey(e)]) out += draw(e, { dash: true, color: 'dim', w: 1.2 }); });
  (f.edges || []).forEach(function (e) { if (!hidden(e) && !marks[edgeKey(e)]) out += draw(e); });
  (f.segs || []).forEach(function (sg) { const o = Array.isArray(sg) || typeof sg === 'string' ? { e: sg } : sg; out += draw(o.e, { dash: o.dash !== false, color: o.color || 'acc2' }); });
  (f.mark || []).forEach(function (e) { out += draw(e, { color: 'acc', w: 3, dash: hidden(e) }); });
  (f.lines || []).forEach(function (l) { const a = at3(l.a), b = at3(l.b); out += svgLine(a[0], a[1], b[0], b[1], l); });
  (f.notes || []).forEach(function (n) { const p = at3(n.p), o = n.off || [0, 0]; out += svgNote(p[0] + o[0], p[1] + o[1], n.s, n); });
  if (f.labels !== false) {
    /* 頂点の名前: まわり 24 方向のうち、かいてある線(辺・対角線)と ほかの名前から いちばん離れた場所に置く */
    const c2 = [0, 0], lines = [], placed = [];
    names.forEach(function (n) { const q = S(n); c2[0] += q[0] / names.length; c2[1] += q[1] / names.length; });
    (f.edges || []).concat(f.mark || []).concat((f.segs || []).map(function (sg) { return Array.isArray(sg) || typeof sg === 'string' ? sg : sg.e; })).forEach(function (e) { const pe = edgeEnds(e); lines.push([S(pe[0]), S(pe[1])]); });
    const dseg = function (pt, a, b) {
      const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy, t = L2 ? Math.max(0, Math.min(1, ((pt[0] - a[0]) * vx + (pt[1] - a[1]) * vy) / L2)) : 0;
      return Math.hypot(pt[0] - a[0] - vx * t, pt[1] - a[1] - vy * t);
    };
    names.forEach(function (n) {
      const q = S(n); let best = null, bs = -1;
      [14, 18, 23].forEach(function (rad) {
        for (let k2 = 0; k2 < 36; k2++) {
          const t = k2 * Math.PI / 18, pt = [q[0] + Math.cos(t) * rad, q[1] - Math.sin(t) * rad];
          if (pt[0] < 8 || pt[0] > W - 8 || pt[1] < 9 || pt[1] > H - 9) continue;
          let sc2 = 1e9;
          lines.forEach(function (ln) { sc2 = Math.min(sc2, dseg(pt, ln[0], ln[1])); });
          placed.forEach(function (o) { sc2 = Math.min(sc2, Math.hypot(pt[0] - o[0], pt[1] - o[1]) - 6); });
          names.forEach(function (o) { if (o !== n) { const w = S(o); sc2 = Math.min(sc2, Math.hypot(pt[0] - w[0], pt[1] - w[1])); } });
          /* 10px 離れていれば じゅうぶん。そのうえで 頂点に近く、図の外側にある場所を えらぶ */
          sc2 = Math.min(sc2, 10) - 0.05 * (rad - 14) + 0.001 * Math.hypot(pt[0] - c2[0], pt[1] - c2[1]);
          if (sc2 > bs) { bs = sc2; best = pt; }
        }
      });
      if (!best) best = [Math.max(8, Math.min(W - 8, q[0])), Math.max(9, Math.min(H - 9, q[1] - 14))];
      placed.push(best); out += svgText(best[0], best[1], n);
    });
  }
  return svgWrap(W, H, out);
}
/* 見取り図のもと(頂点・辺・面)を作る。コースで Object.assign して mark などを足す */
const solids = {
  /* 直方体 ABCD-EFGH(ABCD が上の面、A の真下が E) */
  cuboid: function (a, b, c, names) {
    const n = names || 'ABCDEFGH', v = {}, pos = [[0, b, c], [0, 0, c], [a, 0, c], [a, b, c], [0, b, 0], [0, 0, 0], [a, 0, 0], [a, b, 0]];
    pos.forEach(function (p, i) { v[n[i]] = p; });
    const E = function (i, j) { return n[i] + n[j]; }, F = function (l) { return l.map(function (i) { return n[i]; }); };
    return { type: 'solid', verts: v, edges: [E(0, 1), E(1, 2), E(2, 3), E(3, 0), E(4, 5), E(5, 6), E(6, 7), E(7, 4), E(0, 4), E(1, 5), E(2, 6), E(3, 7)],
      faces: [F([0, 1, 2, 3]), F([4, 5, 6, 7]), F([0, 1, 5, 4]), F([1, 2, 6, 5]), F([2, 3, 7, 6]), F([3, 0, 4, 7])] };
  },
  /* 正 n 角柱(上の面の名前が先。例: 三角柱 ABC-DEF) */
  prism: function (n, r, h, names) {
    const nm = names || 'ABCDEFGHIJKL', v = {}, edges = [], faces = [[], []];
    for (let i = 0; i < n; i++) {
      const t = (210 + 360 * i / n) * Math.PI / 180, x = r * Math.cos(t), y = r * Math.sin(t) + r;
      v[nm[i]] = [x, y, h]; v[nm[n + i]] = [x, y, 0];
      edges.push(nm[i] + nm[(i + 1) % n], nm[n + i] + nm[n + (i + 1) % n], nm[i] + nm[n + i]);
      faces[0].push(nm[i]); faces[1].push(nm[n + i]); faces.push([nm[i], nm[(i + 1) % n], nm[n + (i + 1) % n], nm[n + i]]);
    }
    return { type: 'solid', verts: v, edges: edges, faces: faces };
  },
  /* 正 n 角錐(頂点 O、底面 ABC…) */
  pyramid: function (n, r, h, names) {
    const nm = names || 'OABCDEFGH', v = {}, edges = [], faces = [[]];
    v[nm[0]] = [0, r, h];
    for (let i = 0; i < n; i++) {
      const t = (225 + 360 * i / n) * Math.PI / 180;
      v[nm[1 + i]] = [r * Math.cos(t), r * Math.sin(t) + r, 0];
      edges.push(nm[1 + i] + nm[1 + (i + 1) % n], nm[0] + nm[1 + i]);
      faces[0].push(nm[1 + i]); faces.push([nm[0], nm[1 + i], nm[1 + (i + 1) % n]]);
    }
    return { type: 'solid', verts: v, edges: edges, faces: faces };
  }
};
/* 箱ひげ図。rows: [{ label, v: [最小, Q1, 中央, Q3, 最大], out: [外れ値] }]、axis: [左, 右, 目盛りの間隔]、minor: 小さい目盛りの間隔 */
function figBox(f) {
  const rows = f.rows || [], all = [];
  rows.forEach(function (r) { r.v.forEach(function (x) { all.push(x); }); (r.out || []).forEach(function (x) { all.push(x); }); });
  const ax = f.axis ? axisTicks(f.axis[0], f.axis[1], f.axis[2]) : niceAxis(Math.min.apply(null, all), Math.max.apply(null, all), 6);
  const W = 300, left = rows.some(function (r) { return r.label; }) ? 44 : 18, right = 18, rowH = 36, top = f.over === undefined ? 8 : 30, H = top + rows.length * rowH + (f.unit ? 44 : 34);
  const X = function (val) { return left + (val - ax.lo) / (ax.hi - ax.lo) * (W - left - right); }, base = top + rows.length * rowH + 4;
  let out = svgLine(left, base, W - right, base, { color: 'dim' });
  if (f.minor) for (let i = 0, n = Math.min(200, Math.round((ax.hi - ax.lo) / f.minor)); i <= n; i++) { const x = X(ax.lo + i * f.minor); out += svgLine(x, base, x, base + 3, { color: 'dim', w: 1 }); }
  ax.ticks.forEach(function (t) { out += svgLine(X(t), base, X(t), base + 6, { color: 'dim' }) + svgText(X(t), base + 16, figNum(t), { color: 'dim', size: 11 }); });
  if (f.unit) out += svgText(W - right, base + 30, f.unit, { color: 'dim', size: 11, anchor: 'end' });
  rows.forEach(function (r, i) {
    const y = top + i * rowH + rowH / 2, hh = 10, q = r.v.map(X);
    out += svgLine(q[0], y, q[1], y) + svgLine(q[3], y, q[4], y) + svgLine(q[0], y - 5, q[0], y + 5) + svgLine(q[4], y - 5, q[4], y + 5) +
      '<rect x="' + f1(q[1]) + '" y="' + f1(y - hh) + '" width="' + f1(Math.max(0, q[3] - q[1])) + '" height="' + (hh * 2) + '" fill="' + FIGC.fill + '"/>' + svgLine(q[2], y - hh, q[2], y + hh, { color: 'acc', w: 2.2 });
    (r.out || []).forEach(function (o) { out += '<circle cx="' + f1(X(o)) + '" cy="' + f1(y) + '" r="3"/>'; });
    if (r.label) out += svgText(left - 8, y, r.label, { anchor: 'end', size: 12 });
  });
  /* お手本の 印(1段目)。fill: true 箱に 色と ななめの 線、thick: true 箱の 中の 線を 太く、drop: [数] 箱の はしから 目もりへの 点線と、その 数の 丸、over: [どこから, どこまで, 文字] 箱の 上の 矢印(null なら 場所だけ あける) */
  if (f.fill || f.thick || f.drop || f.over) {
    const q = rows[0].v.map(X), y = top + rowH / 2, hh = 10;
    if (f.fill) out += '<rect x="' + f1(q[1]) + '" y="' + (y - hh) + '" width="' + f1(q[3] - q[1]) + '" height="' + hh * 2 + '" fill="#1c5c9c"/>' + hatch(q[1], y - hh, q[3], y + hh, 8, 1.6, FIGC.acc2) + svgLine(q[2], y - hh, q[2], y + hh, { color: 'acc', w: 2.2 });
    if (f.thick) out += svgLine(q[2], y - hh - 3, q[2], y + hh + 3, { color: 'acc', w: 6 });
    (f.drop || []).forEach(function (v) { if (rows[0].v.indexOf(v) < 0) throw new Error('箱ひげ図に ない 数: ' + v); out += svgLine(X(v), y + hh, X(v), base + 4, { color: 'acc', w: 2.4, dash: true }) + '<circle cx="' + f1(X(v)) + '" cy="' + (base + 16) + '" r="11" fill="#0f0f1b" stroke="' + COUNTC.box + '" stroke-width="2.6"/>' + svgText(X(v), base + 16, figNum(v), { size: 13, color: 'acc' }); });
    if (f.over) { const a = X(f.over[0]), b = X(f.over[1]), ya = top + 1; out += svgLine(a, ya, b - 6, ya, { color: 'acc', w: 3 }) + '<polygon points="' + svgPts([[b, ya], [b - 9, ya - 5], [b - 9, ya + 5]]) + '" fill="' + FIGC.acc + '" stroke="none"/>' + svgLine(a, ya - 5, a, ya + 5, { color: 'acc', w: 2.4 }) + svgText((a + b) / 2, ya - 14, f.over[2], { color: 'acc', size: 16 }); }
  }
  return svgWrap(W, H, out);
}
/* 散布図。pts: [[x, y], …]、xr / yr: [最小, 最大, 目盛り](なければ自動)、xl / yl: 軸の名前 */
function figScatter(f) {
  const xs = f.pts.map(function (p) { return p[0]; }), ys = f.pts.map(function (p) { return p[1]; });
  const ax = f.xr ? axisTicks(f.xr[0], f.xr[1], f.xr[2]) : niceAxis(Math.min.apply(null, xs), Math.max.apply(null, xs), 5), ay = f.yr ? axisTicks(f.yr[0], f.yr[1], f.yr[2]) : niceAxis(Math.min.apply(null, ys), Math.max.apply(null, ys), 5);
  const W = 300, H = 220, l = 40, r = 14, t = 12, b = 34;
  const X = function (v) { return l + (v - ax.lo) / (ax.hi - ax.lo) * (W - l - r); }, Y = function (v) { return H - b - (v - ay.lo) / (ay.hi - ay.lo) * (H - t - b); };
  let out = '<rect x="' + l + '" y="' + t + '" width="' + (W - l - r) + '" height="' + (H - t - b) + '" stroke="' + FIGC.dim + '"/>';
  ax.ticks.forEach(function (v) { out += svgLine(X(v), H - b, X(v), H - b + 5, { color: 'dim' }) + svgText(X(v), H - b + 14, figNum(v), { color: 'dim', size: 11 }); });
  ay.ticks.forEach(function (v) { out += svgLine(l - 5, Y(v), l, Y(v), { color: 'dim' }) + svgText(l - 8, Y(v), figNum(v), { color: 'dim', size: 11, anchor: 'end' }); });
  f.pts.forEach(function (p) { out += '<circle cx="' + f1(X(p[0])) + '" cy="' + f1(Y(p[1])) + '" r="3.2" fill="' + FIGC.acc + '" stroke="none"/>'; });
  out += svgText((l + W - r) / 2, H - 7, f.xl || 'x', { size: 12 }) + svgText(10, t + 6, f.yl || 'y', { size: 12 });
  return svgWrap(W, H, out);
}
/* ヒストグラム。start: 最初の階級の左はし、width: 階級の幅、freqs: 度数の列 */
function figHist(f) {
  const n = f.freqs.length, ay = f.max ? axisTicks(0, f.max, f.max <= 12 ? 2 : 5) : niceAxis(0, Math.max.apply(null, f.freqs.concat([1])), 5), W = 300, H = 200, l = 34, r = 14, t = 14, b = 34;
  const bw = (W - l - r) / n, Y = function (v) { return H - b - v / ay.hi * (H - t - b); };
  let out = '';
  ay.ticks.forEach(function (v) { if (v !== Math.round(v)) return; out += svgLine(l, Y(v), W - r, Y(v), { color: 'dim', w: 0.6, dash: v > 0 }) + svgText(l - 7, Y(v), figNum(v), { color: 'dim', size: 11, anchor: 'end' }); });
  f.freqs.forEach(function (v, i) { out += '<rect x="' + f1(l + i * bw) + '" y="' + f1(Y(v)) + '" width="' + f1(bw) + '" height="' + f1(Y(0) - Y(v)) + '" fill="' + FIGC.fill + '"/>'; });
  const every = n > 8 ? 2 : 1;
  for (let i = 0; i <= n; i += every) out += svgText(l + i * bw, H - b + 12, figNum(f.start + i * f.width), { color: 'dim', size: 11 });
  out += svgLine(l, H - b, W - r, H - b) + svgText(W - r, H - 7, f.xl || '', { size: 12, anchor: 'end' }) + svgText(l, 6, f.yl || '', { size: 12, anchor: 'start' });
  return svgWrap(W, H, out);
}
/* 表(度数分布表など)。head: 見出しの行、rows: [[…], …] */
function figTable(f) {
  const rows = (f.head ? [f.head] : []).concat(f.rows || []), cols = Math.max.apply(null, rows.map(function (r) { return r.length; }).concat([1])), W = 300, rh = 24, cw = (W - 2) / cols, H = rows.length * rh + 2;
  let out = '<rect x="1" y="1" width="' + (W - 2) + '" height="' + (H - 2) + '"/>';
  rows.forEach(function (r, i) {
    if (i) out += svgLine(1, 1 + i * rh, W - 1, 1 + i * rh, { w: f.head && i === 1 ? 1.6 : 0.8 });
    r.forEach(function (c, j) { out += svgText(1 + j * cw + cw / 2, 1 + i * rh + rh / 2, String(c), { color: f.head && i === 0 ? 'acc' : undefined, size: 12 }); });
  });
  for (let j = 1; j < cols; j++) out += svgLine(1 + j * cw, 1, 1 + j * cw, H - 1, { w: 0.8 });
  return svgWrap(W, H, out);
}
/* お手本の 図(コースの otehon)。数えられる 図。色の ほかに 印でも 見分ける:青 = ななめの線、黄色 = 点、うすい青 = まばらな ななめの線、白 = 印なし。
   bars: 長方形。bars: [{ g: ['byy..'](1文字 = 1マス。b 青、y 黄色、l うすい青、. 白。2つ 書くと 2段), add: [1, 3](あとから 足した 分ける線 = 点線。左から 何本目), box: [0, 3](太い線で 囲む マス。0番から 3番の 手前まで。1段目),
         x: [1, 2](× を 重ねる マス。1段目), label: '{3/5}'(右に 書く 数), at: 0(label を 書く 段。なければ まん中), over: [[3, '6']](長方形の 上に 書く 文字。書き方は under と 同じ)、tight: true(となりの 下の 文字と くっつかない ように 小さく する), cell: 'x'(ぬった マスの 中に 書く 文字) }], move: { from: [長方形, マス], to: [長方形, マス] }(動かした しるしの 矢印)
   dots: 丸。n: 丸の 数、group: いくつずつ 四角で 囲むか、fill: 左から 青で ぬる 数、label: ぬった 丸の 下に 書く 数 */
const COUNTC = { b: '#3cbcfc', y: '#f8d820', l: '#c4e8fc', '.': '#fcfcfc', ink: '#0f0f1b', box: '#d82800' };
/* 四角(または 円)の 中だけに ひく ななめの線。gap: 線の 間 */
function hatch(x0, y0, x1, y1, gap, w, color) {
  let out = '';
  for (let c = Math.ceil((x0 + y0) / gap) * gap; c < x1 + y1; c += gap) {
    const a = Math.max(x0, c - y1), b = Math.min(x1, c - y0);
    if (b - a > 1) out += '<line x1="' + f1(a) + '" y1="' + f1(c - a) + '" x2="' + f1(b) + '" y2="' + f1(c - b) + '" stroke="' + (color || COUNTC.ink) + '" stroke-width="' + w + '" stroke-linecap="butt"/>';
  }
  return out;
}
/* 図の 横に 書く 数。'{3/5}' は たての 分数、ほかは そのまま */
function countLabel(x, y, s) {
  const m = /^\{(\d+)\/(\d+)\}$/.exec(s);
  return m ? svgText(x, y - 12, m[1], { size: 19 }) + svgLine(x - 12, y, x + 12, y, { w: 2 }) + svgText(x, y + 13, m[2], { size: 19 }) : svgText(x, y, s, { size: 21 });
}
/* 図の 中の 式。parseMarkup の 書き方({a/b}・√{12}・3^2 など)を SVG の 文字で 書く。はばは 文字ごとの 見つもりで、textLength で そろえる(どの 端末でも はみ出さない)。
   o: { size, anchor: 'start' | 'middle', max: これより 広い ときは 縮める, color } */
function richWidth(ch) { return /[0-9a-zA-Z]/.test(ch) ? 0.58 : ch === ' ' ? 0.24 : /[()]/.test(ch) ? 0.36 : /[.,]/.test(ch) ? 0.3 : ch === '-' ? 0.4 : /[+×÷=]/.test(ch) ? 0.62 : 1; }
function richLay(nodes, z) {                 // { w: はば, up: 上, dn: 下, draw(x, y) }(y は 文字の まん中)
  const parts = nodes.map(function (n) {
    if (n.t === 'text') { const w = n.v.split('').reduce(function (a, c) { return a + richWidth(c) * z; }, 0); return { w: w, up: z * 0.5, dn: z * 0.5, draw: function (x, y, c) { return n.v.trim() ? svgText(x, y, n.v, { size: f1(z), anchor: 'start', color: c }).replace('<text ', '<text xml:space="preserve" textLength="' + f1(w) + '" ') : ''; } }; }
    if (n.t === 'grp') return richLay(n.c, z);
    if (n.t === 'sup') { const a = richLay(n.c, z * 0.66); return { w: a.w + z * 0.06, up: z * 0.85, dn: z * 0.5, draw: function (x, y, c) { return a.draw(x + z * 0.04, y - z * 0.42, c); } }; }
    if (n.t === 'root') { const a = richLay(n.c, z), k = z * 0.55; return { w: a.w + k + z * 0.08, up: a.up + z * 0.16, dn: a.dn, draw: function (x, y, c) { const top = y - a.up - z * 0.08, bot = y + a.dn - z * 0.1; return '<polyline points="' + svgPts([[x + z * 0.06, y + z * 0.05], [x + k * 0.38, y], [x + k * 0.62, bot], [x + k * 0.95, top], [x + k + a.w, top]]) + '" stroke="' + figColor(c) + '" stroke-width="' + f1(z / 11) + '"/>' + a.draw(x + k, y, c); } }; }
    if (n.t === 'frac') { const q = z * 0.86, a = richLay(n.n, q), b = richLay(n.d, q), w = Math.max(a.w, b.w) + z * 0.3; return { w: w + z * 0.1, up: a.up + a.dn + z * 0.1, dn: b.up + b.dn + z * 0.1, draw: function (x, y, c) { return a.draw(x + (w - a.w) / 2, y - a.dn - z * 0.1, c) + '<line x1="' + f1(x) + '" y1="' + f1(y) + '" x2="' + f1(x + w) + '" y2="' + f1(y) + '" stroke="' + figColor(c) + '" stroke-width="2"/>' + b.draw(x + (w - b.w) / 2, y + b.up + z * 0.12, c); } }; }
    throw new Error('図の 中では 使えない 書き方 ' + n.t);
  });
  const w = parts.reduce(function (a, p) { return a + p.w; }, 0);
  return { w: w, up: Math.max.apply(null, parts.map(function (p) { return p.up; }).concat([z * 0.5])), dn: Math.max.apply(null, parts.map(function (p) { return p.dn; }).concat([z * 0.5])),
    draw: function (x, y, c) { return parts.map(function (p) { const g = p.draw(x, y, c); x += p.w; return g; }).join(''); } };
}
function svgRich(x, y, str, o) {
  const nodes = parseMarkup(String(str)); let z = o.size || 18, L = richLay(nodes, z);
  if (o.max && L.w > o.max) { z = z * o.max / L.w; L = richLay(nodes, z); }
  return L.draw(o.anchor === 'start' ? x : x - L.w / 2, y, o.color);
}
/* 図の 中の みじかい 文字。分数・√・累乗が あるときだけ svgRich で 書く(うしろの 単位 cm・m は ふつうの 文字で つなぐ) */
function svgNote(x, y, s, o) {
  s = String(s); const z = o.size || 15, q = { size: z, color: o.color }; if (!/[{^√]/.test(s)) return svgText(x, y, s, q);
  const m = /^(.*[\d}])(c?m)$/.exec(s); if (!m) return svgRich(x, y, s, q);
  const w = richLay(parseMarkup(m[1]), z).w, x0 = x - (w + m[2].length * z * 0.72) / 2; return svgRich(x0, y, m[1], { size: z, color: o.color, anchor: 'start' }) + svgText(x0 + w + 1, y, m[2], { size: z, color: o.color, anchor: 'start' });
}
/* 図の 横に 書く 式。'x = 4' か、上から ならべる ['x = 4', 'y = 3'](3つまで) */
function sideLabel(x, y, t, o) { const l = [].concat(t).filter(Boolean), g = l.length > 2 ? 21 : 26; return l.map(function (v, i) { return svgRich(x, y + (i - (l.length - 1) / 2) * g, v, l.length > 1 ? Object.assign({}, o, { size: Math.min(o.size, 18) }) : o); }).join(''); }
/* 図の 下の まん中に 書く 式(cap)の 高さ */
function capH(cap) { return !cap ? 0 : /\{[^{}]*\//.test(cap) ? 50 : 28; }
/* 表: 2段の マス(位の表・数の表)。cols: 列の 数、rows: [[上の段], [下の段]](空きは '')、head: 列の 上の 文字、side: [上, 下] の 左の 文字、point: 小数点の 線(左から 1列目の 右)、
   fill: { '段,列': 色 }、x: [[段, 列]] × を 重ねる、box: [[段, 列, 段, 列]] 太い線で 囲む(左上と 右下)、
   go: [[段, 列, 文字]] その 列から 右どなりへの 矢印(文字は 矢印の 下)、down: [[列, 列, 文字]] 上の段の 列から 下の段の 列への 矢印(文字は 矢印の 右。なくてもよい。列は 0.2 の ように ずらせる)、label: 右に 書く、cap: 下に 書く、
   join: [列] 上の段から 下の段へ ひく 線、sign: [[段, 列]] その マスの はじめの 1文字(符号)を 太い線で 囲む、side が 文字だけなら 表の 左の まん中に 書く、label は [文字, 文字] なら 上から ならべる、
   pad: [左, 右] 左の 文字と 右の 文字の 場所の はば、span: [[列, 列, 文字]] 何列かに またがる 上の 文字、foot: [[列, 列, 文字]] 何列かに またがる 下の 文字、mid: その 列の 左に 太い 線(= の 左と 右を 分ける)、h: マスの 高さ(分数を 入れる とき。なければ 34)、
   arc: [[段, 列, 列, 文字]] 列から 列への 矢印と 文字(段の 下。1つ とばした 列にも ひける。下の 段は、列を とばす 矢印を もう 1つ 下に かく)。[] なら 場所だけ あける、arc2: true で 2つ目の 高さの 場所も あける、
   sep: [[段, 列, 文字]] その 列の 右の 線の 上に 書く 記号(さいごの 列なら 表の 右の 外)、list: 表の 左に 上から ならべる 文字(3つまで。side の 代わり)、drop: [[列, よこ, たて]] 下の段の 列から cap への 矢印(行き先は cap の まん中からの ずれ。4つ目に true と 書くと、下へ 行ってから 左へ まがる) */
function figGrid(f) {
  const n = f.cols, wide = [].concat(f.side || [], f.label || '').some(function (t) { return t.length > 3; }), L = f.pad ? f.pad[0] : f.side ? (wide ? 62 : 40) : 5, R = f.pad ? f.pad[1] : f.label ? 48 : 5, w = (300 - L - R) / n, H = f.h || 34, hd = f.head || f.span ? 20 : 4;
  const g0 = (f.go || []).some(function (a) { return a[0] === 0; }), g1 = (f.go || []).some(function (a) { return a[0] === 1; }), gap = g0 ? (f.go.some(function (a) { return a[0] === 0 && a[2]; }) && g1 ? 28 : 20) : (f.down || []).some(function (q) { return q[2]; }) ? 28 : (f.down || []).length || f.join ? 18 : f.arc ? (f.arc0 === false ? 6 : 30) : 6, y = [hd, hd + H + gap], bot = y[1] + H + (f.arc ? (f.arc2 ? 54 : 30) : g1 || f.foot ? 26 : 5); let out = '', top = '';
  const cx = function (c) { return L + (c + 0.5) * w; }, head = function (x, yy, dx, dy) { return '<polygon points="' + svgPts([[x, yy], [x - dx * 8 - dy * 5, yy - dy * 8 + dx * 5], [x - dx * 8 + dy * 5, yy - dy * 8 - dx * 5]]) + '" fill="' + FIGC.acc + '" stroke="none"/>'; };
  (f.head || []).forEach(function (t, c) { out += svgRich(cx(c), 10, t, { size: 14, max: w - 4, color: 'acc2' }); });
  (f.span || []).forEach(function (q) { out += svgRich((cx(q[0]) + cx(q[1])) / 2, 10, q[2], { size: 14, max: (q[1] - q[0] + 1) * w - 4, color: 'acc2' }); });
  (f.foot || []).forEach(function (q) { out += svgRich((cx(q[0]) + cx(q[1])) / 2, y[1] + H + 14, q[2], { size: 19, max: (q[1] - q[0] + 1) * w - 14, color: 'acc' }); });
  f.rows.forEach(function (row, r) {
    if (Array.isArray(f.side) && f.side[r]) out += svgRich(L / 2 - 1, y[r] + H / 2, f.side[r], { size: 16, max: L - 6 });
    row.forEach(function (t, c) {
      const k = (f.fill || {})[r + ',' + c], xa = L + c * w;
      if (k && !COUNTC[k]) throw new Error('マスの 色が ちがいます: ' + k);
      out += '<rect x="' + f1(xa) + '" y="' + f1(y[r]) + '" width="' + f1(w) + '" height="' + H + '" fill="' + (k ? { b: '#1c5c9c', y: '#7c5c00', l: '#28405c', '.': '#0f0f1b' }[k] : '#0f0f1b') + '" stroke="#bcbcbc"/>';
      if (k) out += { b: '<line x1="' + f1(xa + 4) + '" y1="' + f1(y[r] + H - 4) + '" x2="' + f1(xa + w - 4) + '" y2="' + f1(y[r] + H - 4) + '" stroke="#3cbcfc" stroke-width="3"/>', y: [0, 1, 2].map(function (i) { return '<circle cx="' + f1(xa + w / 2 + (i - 1) * 8) + '" cy="' + f1(y[r] + H - 4) + '" r="1.8" fill="#f8d820" stroke="none"/>'; }).join('') }[k] || '';      // 色の ほかに、下の 線(青)と 点(黄色)でも 分かる
      if (t !== '') out += svgRich(cx(c), y[r] + H / 2, t, { size: 18, max: w - 7 });
    });
  });
  if (typeof f.side === 'string') out += svgRich(L / 2 - 1, (y[0] + y[1] + H) / 2, f.side, { size: 16, max: L - 6 });
  (f.join || []).forEach(function (c) { top += svgLine(cx(c), y[0] + H + 1, cx(c), y[1] - 1, { w: 2.6, color: 'acc' }); });
  (f.sign || []).forEach(function (q) { const t = f.rows[q[0]][q[1]], W = richLay(parseMarkup(t), 18).w, z = Math.min(1, (w - 7) / W), xs = cx(q[1]) - W * z / 2, ws = richWidth(t[0]) * 18 * z; top += '<rect x="' + f1(xs - 3) + '" y="' + f1(y[q[0]] + H / 2 - 11) + '" width="' + f1(ws + 5) + '" height="22" rx="3" stroke="' + COUNTC.box + '" stroke-width="3"/>'; });
  (f.x || []).forEach(function (q) { const xa = L + q[1] * w + 4, xb = xa + w - 8, ya = y[q[0]] + 4, yb = ya + H - 8; [[xa, ya, xb, yb], [xa, yb, xb, ya]].forEach(function (v) { top += svgLine(v[0], v[1], v[2], v[3], { w: 3, color: 'dim' }); }); });
  if (f.point) top += svgLine(L + w, hd - 2, L + w, y[1] + H + 2, { w: 4, color: 'acc' }) + '<circle cx="' + f1(L + w) + '" cy="' + f1(y[1] + H + 1) + '" r="4" fill="' + FIGC.acc + '" stroke="none"/>';
  if (f.mid) top += svgLine(L + f.mid * w, hd - 2, L + f.mid * w, y[1] + H + 2, { w: 5 });
  (f.box || []).forEach(function (q) { top += '<rect x="' + f1(L + q[1] * w) + '" y="' + f1(y[q[0]]) + '" width="' + f1((q[3] - q[1] + 1) * w) + '" height="' + f1(y[q[2]] + H - y[q[0]]) + '" stroke="' + COUNTC.box + '" stroke-width="4"/>'; });
  (f.go || []).forEach(function (q) { const ya = y[q[0]] + H + 7, a = cx(q[1]) + 5, b = cx(q[1] + 1) - 5; top += svgLine(a, ya, b - 5, ya, { w: 2.4, color: 'acc' }) + head(b, ya, 1, 0) + (q[2] ? svgText((a + b) / 2, ya + 11, q[2], { size: 12, color: 'acc' }) : ''); });
  (f.arc || []).forEach(function (q) { const far = q[0] === 1 && f.arc2 && q[2] - q[1] > 1, ya = y[q[0]] + H + (far ? 32 : 8), a = cx(q[1]) + 5, b = cx(q[2]) - 5; if (!(b > a)) throw new Error('やじるしの 列が ちがいます: ' + q); top += svgLine(a, ya, b - 5, ya, { w: 2.4, color: 'acc' }) + svgLine(a, ya - (far ? 28 : 5), a, ya + 4, { w: 2, color: 'acc' }) + (far ? svgLine(b, ya - 28, b, ya, { w: 2, color: 'acc', dash: true }) : '') + head(b, ya, 1, 0) + svgText((a + b) / 2, ya + 12, q[3], { size: 14, color: 'acc' }); });
  (f.down || []).forEach(function (q) { const xa = cx(q[0]), ya = y[0] + H, xb = cx(q[1]), yb = y[1] - 1, l = Math.hypot(xb - xa, yb - ya), dx = (xb - xa) / l, dy = (yb - ya) / l; top += svgLine(xa, ya, xb - dx * 6, yb - dy * 6, { w: 2.6, color: 'acc' }) + head(xb, yb, dx, dy) + (q[2] ? svgRich((xa + xb) / 2 + 9, (ya + yb) / 2, q[2], { size: 16, anchor: 'start', max: w / 2 - 10, color: 'acc' }) : ''); });
  if (f.label) top += sideLabel(300 - R / 2 + 1, (y[0] + y[1] + H) / 2, f.label, { size: 19, max: R - 6 });
  if (f.list) top += sideLabel(L / 2 - 1, (y[0] + y[1] + H) / 2, f.list, { size: 18, max: L - 6 });
  (f.sep || []).forEach(function (q) { const last = q[1] === n - 1, xs = last ? 300 - R / 2 + 1 : L + (q[1] + 1) * w, ys = y[q[0]] + H / 2; if (!last) top += '<circle cx="' + f1(xs) + '" cy="' + f1(ys) + '" r="11" fill="#0f0f1b" stroke="#bcbcbc" stroke-width="1.6"/>'; top += svgRich(xs, ys, q[2], { size: 19, max: last ? R - 6 : 18, color: 'acc' }); });
  const dr = f.drop ? 26 : 0, ch = capH(f.cap) + dr, cy = bot + dr + (ch - dr) / 2 - 2; if (f.cap) top += svgRich(150, cy, f.cap, { size: 20, max: 280, color: 'acc' });
  (f.drop || []).forEach(function (q) { const xb = 150 + q[1], yb = cy + q[2], xa = cx(q[0]), y0 = y[1] + H + 1, ya = q[3] ? yb : y0, l = Math.hypot(xb - xa, yb - ya), dx = (xb - xa) / l, dy = (yb - ya) / l; top += (q[3] ? svgLine(xa, y0, xa, yb, { w: 2.2, color: 'acc2' }) : '') + svgLine(xa, ya, xb - dx * 6, yb - dy * 6, { w: 2.2, color: 'acc2' }) + head(xb, yb, dx, dy); });
  return svgWrap(300, bot + ch, out + top);
}
/* 数直線(-6 〜 6)。from: 白い丸(はじめる 所)、to: 黒い丸の かわりに ぬった 丸(止まった 所)、go: [[どこから, どこまで, 文字]] の 矢印(何本でも 同じ 高さに ならべる)、mark: 大きく 書く 目もり、label: 右上に 書く 式、pts: [[所, 文字]] 数の 所の 点と その 上の 文字(所は 2.6 の ような 小数も)、arms: true で 0 から 点へ 矢印を 1本ずつ */
function figLine(f) {
  const X = function (v) { return 150 + v * 22; }, y = 62; let out = svgLine(8, y, 292, y, { w: 2 });
  for (let v = -6; v <= 6; v++) { const z = v === 0, m = f.mark === v; out += svgLine(X(v), y - (z ? 11 : 5), X(v), y + (z ? 11 : 5), { w: z ? 4 : 2 }) + svgText(X(v), y + 22, String(v), { size: m ? 18 : 13, color: m ? 'acc' : undefined }); }
  (f.go || []).forEach(function (q, i) { const a = X(q[0]), b = X(q[1]), d = b > a ? 1 : -1, ya = y - 22 - (f.go.length > 1 && i === 0 ? 0 : 0); out += svgLine(a, ya, b - d * 6, ya, { w: 3.4, color: 'acc' }) + '<polygon points="' + svgPts([[b, ya], [b - d * 10, ya - 6], [b - d * 10, ya + 6]]) + '" fill="' + FIGC.acc + '" stroke="none"/>' + svgLine(a, ya - 6, a, ya + 6, { w: 2.4, color: 'acc' }) + svgText((a + b) / 2, ya - 15, q[2], { size: 16, color: 'acc' }); });
  (f.pts || []).forEach(function (q) {
    const a = X(0), b = X(q[0]), d = b > a ? 1 : -1, ya = y - 20;
    if (f.arms) out += svgLine(a, ya, b - d * 6, ya, { w: 3.4, color: 'acc' }) + '<polygon points="' + svgPts([[b, ya], [b - d * 10, ya - 6], [b - d * 10, ya + 6]]) + '" fill="' + FIGC.acc + '" stroke="none"/>' + svgLine(a, ya - 6, a, ya + 6, { w: 2.4, color: 'acc' });
    out += '<circle cx="' + f1(b) + '" cy="' + y + '" r="6" fill="#d82800" stroke="#fcfcfc" stroke-width="2"/>' + svgRich(b, y - 40, q[1], { size: 19, color: 'acc' });
  });
  if (f.from !== undefined) out += '<circle cx="' + X(f.from) + '" cy="' + y + '" r="6" fill="#0f0f1b" stroke="#fcfcfc" stroke-width="3"/>';
  if (f.to !== undefined) out += '<circle cx="' + X(f.to) + '" cy="' + y + '" r="7" fill="#d82800" stroke="#fcfcfc" stroke-width="2"/>';
  if (f.label) out += svgRich(258, 16, f.label, { size: 21, max: 76 });
  return svgWrap(300, 96, out);
}
/* 板のならび。横 6・たて 4 の 板を nx まい × ny まい。left・bottom: 左・下に 書く 数(はしの 位置に 順に)、box: 全体を 囲む */
function figTiles(f) {
  const u = 10, x0 = 96, y0 = 8, w = 6 * u, h = 4 * u; let out = '';
  for (let j = 0; j < f.ny; j++) for (let i = 0; i < f.nx; i++) { const xa = x0 + i * w, ya = y0 + j * h, b = (i + j) % 2 === 0; out += '<rect x="' + xa + '" y="' + ya + '" width="' + w + '" height="' + h + '" fill="' + COUNTC[b ? 'b' : 'l'] + '" stroke="' + COUNTC.ink + '" stroke-width="3"/>' + (b ? hatch(xa, ya, xa + w, ya + h, 12, 1.4) : ''); }
  (f.left || []).forEach(function (t, j) { const ya = y0 + (f.left.length === 1 ? f.ny : j + 1) * h; out += svgLine(x0 - 10, ya, x0, ya, { w: 2 }) + svgText(x0 - 22, ya - (j === f.left.length - 1 ? 2 : 0), t, { size: 17 }); });
  (f.bottom || []).forEach(function (t, i) { const xa = x0 + (f.bottom.length === 1 ? f.nx : i + 1) * w; out += svgLine(xa, y0 + f.ny * h, xa, y0 + f.ny * h + 8, { w: 2 }) + svgText(xa, y0 + f.ny * h + 19, t, { size: 17 }); });
  if (f.box) out += '<rect x="' + x0 + '" y="' + y0 + '" width="' + f.nx * w + '" height="' + f.ny * h + '" stroke="' + COUNTC.box + '" stroke-width="5"/>';
  return svgWrap(300, y0 + f.ny * h + 32, out);
}
/* 正方形のマス。n: 1辺の マスの 数、px: 1辺の 長さ(絵の 中)、area: まん中に 書く 面積、cell: マスごとに 書く 面積、side: 下に 書く 1辺の 長さ、parts: 下の マスごとの 長さ、low: いちばん 下の 段を 太い線で 囲む */
function figSquare(f) {
  const S = f.px || 96, x0 = 150 - S / 2, y0 = 6, w = S / f.n; let out = '';
  for (let j = 0; j < f.n; j++) for (let i = 0; i < f.n; i++) out += '<rect x="' + f1(x0 + i * w) + '" y="' + f1(y0 + j * w) + '" width="' + f1(w) + '" height="' + f1(w) + '" fill="#1c5c9c" stroke="#bcdcfc" stroke-width="1.6"/>' + (f.cell ? svgText(x0 + (i + 0.5) * w, y0 + (j + 0.5) * w, f.cell, { size: 20 }) : '');
  out += '<rect x="' + f1(x0) + '" y="' + y0 + '" width="' + S + '" height="' + S + '" stroke-width="4"/>';
  if (f.area) out += '<circle cx="150" cy="' + f1(y0 + S / 2) + '" r="16" fill="#0f0f1b" stroke="none"/>' + svgText(150, y0 + S / 2, f.area, { size: 20, color: 'acc' });
  if (f.low) out += '<rect x="' + f1(x0) + '" y="' + f1(y0 + S - w) + '" width="' + S + '" height="' + f1(w) + '" stroke="' + COUNTC.box + '" stroke-width="5"/>';
  let y = y0 + S;
  if (f.parts) { f.parts.forEach(function (t, i) { out += svgRich(x0 + (i + 0.5) * w, y + 14, t, { size: 15 }); }); y += 22; }
  if (f.side) { out += svgLine(x0 + 1, y + 8, x0 + S - 1, y + 8, { w: 2 }) + svgLine(x0 + 1, y + 4, x0 + 1, y + 12, { w: 2 }) + svgLine(x0 + S - 1, y + 4, x0 + S - 1, y + 12, { w: 2 }) + svgRich(150, y + 24, f.side, { size: 18, color: 'acc' }); y += 38; }
  return svgWrap(300, y + 2, out);
}
/* もじのタイル。横に 長い 青の タイル = x 1つ、小さい 正方形の 黄色の タイル = 1 1つ(形と 中の 文字でも 見分けられる)。
   rows: [[x の まい数, 1 の まい数], …](2段まで。左から x、1 の 順)、box: 'x' か '1'(その タイルだけを 太い線で 囲む)、label: 右に 書く 式、under: 下に 書く 式(box が あれば 囲みの 下) */
function figXtiles(f) {
  const rows = f.rows || [], len = rows.map(function (r) { return 2 * r[0] + r[1]; }), most = Math.max.apply(null, len);
  if (rows.length < 1 || rows.length > 2 || !rows.every(function (r) { return r.length === 2 && r.every(function (n) { return n === Math.floor(n) && n >= 0; }); }) || most < 1 || most > 16 || (f.box && f.box !== 'x' && f.box !== '1')) throw new Error('もじのタイルの 数が ちがいます: ' + JSON.stringify(rows));
  const R = f.label ? 86 : 6, u = Math.min(26, (300 - 8 - R) / most), x0 = f.label ? 8 : (300 - most * u) / 2, y0 = 8, GAP = 10, h = rows.length * u + (rows.length - 1) * GAP; let out = '', top = '';
  const tile = function (x, y, w, s, c) { return '<rect x="' + f1(x + 1) + '" y="' + f1(y + 1) + '" width="' + f1(w - 2) + '" height="' + f1(u - 2) + '" fill="' + c + '" stroke="#fcfcfc" stroke-width="1.6"/><text x="' + f1(x + w / 2) + '" y="' + f1(y + u / 2) + '" text-anchor="middle" dominant-baseline="central" stroke="none" font-weight="bold" fill="' + COUNTC.ink + '" font-size="' + f1(u * 0.76) + '">' + s + '</text>'; };
  rows.forEach(function (r, k) {
    const y = y0 + k * (u + GAP);
    for (let i = 0; i < r[0]; i++) out += tile(x0 + i * 2 * u, y, 2 * u, 'x', COUNTC.b);
    for (let i = 0; i < r[1]; i++) out += tile(x0 + (2 * r[0] + i) * u, y, u, '1', COUNTC.y);
  });
  let mx = x0 + most * u / 2;
  if (f.box) {
    const part = rows.map(function (r) { return f.box === 'x' ? [x0, x0 + 2 * r[0] * u] : [x0 + 2 * r[0] * u, x0 + (2 * r[0] + r[1]) * u]; }), same = part.every(function (p) { return p[0] === part[0][0] && p[1] === part[0][1]; });
    (same ? [part[0]] : part).forEach(function (p, k) { if (p[1] > p[0]) top += '<rect x="' + f1(p[0] - 1) + '" y="' + f1(y0 + k * (u + GAP) - 3) + '" width="' + f1(p[1] - p[0] + 2) + '" height="' + f1((same ? h : u) + 6) + '" stroke="' + COUNTC.box + '" stroke-width="4"/>'; });      // 2段とも 同じ 所なら 1つに まとめて 囲む
    const q = part[part.length - 1]; mx = (q[0] + q[1]) / 2;
  }
  if (f.label) top += svgRich(300 - R / 2 + 3, y0 + h / 2, f.label, { size: 19, max: R - 12 });
  if (f.under) top += svgRich(Math.max(30, Math.min(270, mx)), y0 + h + 19, f.under, { size: 20, max: 120, color: 'acc' });
  return svgWrap(300, y0 + h + (f.under ? 36 : 10), out + top);
}
/* てんびん。左の 皿と 右の 皿は、いつも 同じ 高さ。x と 書いた 四角い 箱と、1 と 書いた 丸い おもり(形と 文字でも 見分けられる)。
   left・right: { x: 箱の 数, n: おもりの 数(12こまで), cut: [箱, おもり](その 数だけ × を 重ねる。上の 段から、同じ 段では 左から), group: いくつの 組に 分けて 線で 囲むか(箱と おもりの 両方が ある 皿は 2組まで), label: 皿の すぐ 下に 書く 式 } */
function figScale(f) {
  const PW = 134, B = 25, D = 21, CX = [75, 225], P = [f.left || {}, f.right || {}];
  /* 皿の 上の 置き方: 箱は 左、おもりは 右。いちばん 低く なる 列の 数を えらぶ。[箱の 列, おもりの 列, 高さ] */
  const pack = function (x, n, W) {
    let best = null;
    for (let a = x ? 1 : 0; a <= x; a++) { const c = Math.min(n, Math.floor((W - a * B) / D)); if (a * B > W || (n && c < 1)) continue; const h = Math.max(a ? Math.ceil(x / a) * B : 0, c ? Math.ceil(n / c) * D : 0); if (!best || h < best[2]) best = [a, c, h]; }
    if (!best) throw new Error('てんびんの 図に のらない'); return best;
  };
  const lay = P.map(function (p) {
    const x = p.x || 0, n = p.n || 0, g = p.group || 1, c = p.cut || [0, 0];
    if ([x, n, g, c[0], c[1]].some(function (v) { return v !== Math.floor(v) || v < 0; }) || n > 12 || x > 10 || g < 1 || x % g || n % g || c[0] > x || c[1] > n) throw new Error('てんびんの 数が ちがいます: ' + JSON.stringify(p));
    return { x: x / g, n: n / g, g: g, c: c, W: g > 1 ? PW / g - 6 : PW - 4, k: pack(x / g, n / g, g > 1 ? PW / g - 6 : PW - 4) };
  });
  const tall = Math.max(50, lay[0].k[2] + (lay[0].g > 1 ? 6 : 0), lay[1].k[2] + (lay[1].g > 1 ? 6 : 0)), y = 8 + tall; let out = '', top = '';
  const word = function (x, yy, s, z) { return '<text x="' + f1(x) + '" y="' + f1(yy) + '" text-anchor="middle" dominant-baseline="central" stroke="none" font-weight="bold" fill="' + COUNTC.ink + '" font-size="' + z + '">' + s + '</text>'; };
  const cross = function (x, yy, r) { return [[COUNTC['.'], 6], [COUNTC.box, 3.4]].map(function (c) { return [[-r, -r, r, r], [-r, r, r, -r]].map(function (d) { return '<line x1="' + f1(x + d[0]) + '" y1="' + f1(yy + d[1]) + '" x2="' + f1(x + d[2]) + '" y2="' + f1(yy + d[3]) + '" stroke="' + c[0] + '" stroke-width="' + c[1] + '"/>'; }).join(''); }).join(''); };
  /* 下から cols こずつ 積んだ n この うち、i 番(下の 段の 左が 0)を 何番目に 取るか: 上の 段から、同じ 段では 左から */
  const turn = function (i, cols, n) { const r = Math.floor(i / cols); return Math.max(0, n - (r + 1) * cols) + i % cols; };
  lay.forEach(function (q, s) {
    const cell = PW / q.g;
    for (let g = 0; g < q.g; g++) {
      const bw = q.k[0] * B, ww = q.k[1] * D, xl = CX[s] - PW / 2 + cell * (g + 0.5) - (bw + ww) / 2;
      for (let i = 0; i < q.x; i++) { const cx = xl + (i % q.k[0] + 0.5) * B, cy = y - 3 - (Math.floor(i / q.k[0]) + 0.5) * B; out += '<rect x="' + f1(cx - B / 2 + 1.5) + '" y="' + f1(cy - B / 2 + 1.5) + '" width="' + (B - 3) + '" height="' + (B - 3) + '" fill="' + COUNTC.b + '" stroke="#fcfcfc"/>' + word(cx, cy, 'x', 18); if (g * q.x + turn(i, q.k[0], q.x) < q.c[0]) top += cross(cx, cy, 8); }
      for (let i = 0; i < q.n; i++) { const cx = xl + bw + (i % q.k[1] + 0.5) * D, cy = y - 3 - (Math.floor(i / q.k[1]) + 0.5) * D; out += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="' + (D / 2 - 1.3) + '" fill="' + COUNTC.y + '" stroke="#fcfcfc"/>' + word(cx, cy, '1', 14); if (g * q.n + turn(i, q.k[1], q.n) < q.c[1]) top += cross(cx, cy, 6.5); }
      if (q.g > 1) top += '<rect x="' + f1(CX[s] - PW / 2 + cell * g + 1.5) + '" y="' + f1(y - 6 - q.k[2]) + '" width="' + f1(cell - 3) + '" height="' + f1(q.k[2] + 5) + '" rx="4" stroke="' + COUNTC.box + '" stroke-width="3"/>';
    }
    out += '<rect x="' + (CX[s] - PW / 2 - 3) + '" y="' + f1(y) + '" width="' + (PW + 6) + '" height="5" rx="2" fill="#bcbcbc" stroke="none"/>' + svgLine(CX[s], y + 5, CX[s], y + 14, { w: 4 });
    if (P[s].label) top += svgRich(CX[s], y + 32, P[s].label, { size: 20, max: 116, color: 'acc' });
  });
  out += svgLine(CX[0], y + 15, CX[1], y + 15, { w: 5 }) + '<polygon points="' + svgPts([[150, y + 17], [138, y + 42], [162, y + 42]]) + '" fill="#bcbcbc" stroke="none"/>';
  return svgWrap(300, Math.round(y + 46), out + top);
}
/* 4つに 分けた 長方形。top: よこの 長さ [左, 右]、side: たての 長さ [上, 下]、cells: [[左上, 右上], [左下, 右下]](空きは '')、fill: { '段,列': 色 }(b 青 = 下に 線、y 黄色 = 下に 点、l うすい青)、
   box: [[段, 列, 段, 列]] 太い線で 囲む(左上と 右下。1つだけなら [段, 列])、x: [[段, 列]] × を 重ねる、cap: 下に 書く 式。
   side と cells を 1段だけに すると、たての 線 1本で 2つに 分けた 形に なる。square: true で たてと よこを 同じ 長さに する、
   label: 右に 書く 式('' なら 場所だけ あける。[文字, 文字] なら 上から ならべる)、head: よこの 長さ 2つを まとめて 囲み、その 上に 書く 式('' なら 場所だけ あける)、sideBox: true で たての 長さ 2つを まとめて 囲む */
function figArea(f) {
  const n = Array.isArray(f.cells) ? f.cells.length : 0, N2 = function (l) { return Array.isArray(l) && l.length === 2; }, hd = f.head === undefined ? 0 : 30; let out = '', top = '';
  const X = f.square ? [97, 169, 215] : f.label !== undefined ? [50, 154, 230] : [60, 178, 262], Y = (n === 1 ? [28, 94] : f.square ? [28, 100, 146] : [28, 94, 142]).map(function (v) { return v + hd; }), bot = Y[n];
  if (!N2(f.top) || (n !== 1 && n !== 2) || !Array.isArray(f.side) || f.side.length !== n || !f.cells.every(N2)) throw new Error('長方形は たて 2つ(か 1つ)、よこ 2つに 分ける');
  const inside = function (r, c) { return (r === 0 || r === n - 1) && (c === 0 || c === 1); };
  f.cells.forEach(function (row, r) { row.forEach(function (t, c) {
    const k = (f.fill || {})[r + ',' + c], x = X[c], y = Y[r], w = X[c + 1] - x, h = Y[r + 1] - y;
    if (k && !{ b: 1, y: 1, l: 1 }[k]) throw new Error('マスの 色が ちがいます: ' + k);
    out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + (k ? { b: '#1c5c9c', y: '#7c5c00', l: '#28405c' }[k] : '#0f0f1b') + '" stroke="#fcfcfc" stroke-width="2.4"/>';
    if (k === 'b') out += svgLine(x + 8, y + h - 7, x + w - 8, y + h - 7, { w: 3, color: 'acc2' });
    if (k === 'y') out += [-1, 0, 1].map(function (i) { return '<circle cx="' + (x + w / 2 + i * 10) + '" cy="' + (y + h - 7) + '" r="2.2" fill="#f8d820" stroke="none"/>'; }).join('');
    if (t !== '') top += svgRich(x + w / 2, y + h / 2 - (k ? 2 : 0), t, { size: 22, max: w - 12 });
  }); });
  (f.x || []).forEach(function (q) { if (!inside(q[0], q[1])) throw new Error('× が 長方形の 外: ' + q); const xa = X[q[1]] + 7, xb = X[q[1] + 1] - 7, ya = Y[q[0]] + 7, yb = Y[q[0] + 1] - 7; top += svgLine(xa, ya, xb, yb, { w: 3, color: 'dim' }) + svgLine(xa, yb, xb, ya, { w: 3, color: 'dim' }); });
  f.top.forEach(function (t, c) { if (t !== '') top += svgRich((X[c] + X[c + 1]) / 2, 14 + hd - (hd ? 4 : 0), t, { size: 19, max: X[c + 1] - X[c] - 6, color: 'acc' }); });
  f.side.forEach(function (t, r) { if (t !== '') top += svgRich(f.square ? X[0] - 24 : X[0] / 2, (Y[r] + Y[r + 1]) / 2, t, { size: 19, max: f.square ? 42 : X[0] - 12, color: 'acc' }); });
  if (f.head) top += '<rect x="' + (X[0] + 2) + '" y="' + (hd - 4) + '" width="' + (X[2] - X[0] - 4) + '" height="28" rx="4" stroke="' + COUNTC.box + '" stroke-width="4"/>' + svgRich((X[0] + X[2]) / 2, 12, f.head, { size: 20, max: 190, color: 'acc' });
  if (f.sideBox) top += '<rect x="4" y="' + (Y[0] + 2) + '" width="' + (X[0] - 8) + '" height="' + (bot - Y[0] - 4) + '" rx="4" stroke="' + COUNTC.box + '" stroke-width="4"/>';
  if (f.label) top += sideLabel(266, (Y[0] + bot) / 2, f.label, { size: 19, max: 62 });
  (f.box || []).forEach(function (q) { const r2 = q.length > 2 ? q[2] : q[0], c2 = q.length > 2 ? q[3] : q[1]; if (!inside(q[0], q[1]) || !inside(r2, c2) || r2 < q[0] || c2 < q[1]) throw new Error('かこみが 長方形の 外: ' + q); top = '<rect x="' + X[q[1]] + '" y="' + Y[q[0]] + '" width="' + (X[c2 + 1] - X[q[1]]) + '" height="' + (Y[r2 + 1] - Y[q[0]]) + '" stroke="' + COUNTC.box + '" stroke-width="5"/>' + top; });
  const ch = capH(f.cap); if (f.cap) top += svgRich(150, bot + 6 + ch / 2, f.cap, { size: 20, max: 280, color: 'acc' });
  return svgWrap(300, bot + 6 + ch, out + top);
}
function figBars(f) {
  const x0 = 6, W = 238, RH = 34, GAP = 28, pos = []; let y = 6, out = '', top = '';
  f.bars.forEach(function (b) { if (b.over) y += 20; pos.push({ y: y, h: RH * b.g.length, w: W / b.g[0].length }); y += RH * b.g.length + (b.under ? 26 : f.move ? GAP : f.near ? 12 : GAP); if (b === f.bars[f.bars.length - 1]) y -= b.under ? 0 : f.move ? GAP : f.near ? 12 : GAP; });
  f.bars.forEach(function (b, k) {
    const p = pos[k], n = b.g[0].length;
    b.g.forEach(function (row, r) { row.split('').forEach(function (c, i) {
      const xa = x0 + i * p.w, ya = p.y + r * RH, xb = xa + p.w, yb = ya + RH;
      if (!COUNTC[c]) throw new Error('マスの 文字が ちがいます: ' + c);
      out += '<rect x="' + f1(xa) + '" y="' + f1(ya) + '" width="' + f1(p.w) + '" height="' + RH + '" fill="' + COUNTC[c] + '" stroke="none"/>';
      if (c === 'b') out += hatch(xa, ya, xb, yb, 9, 1.6); else if (c === 'l') out += hatch(xa, ya, xb, yb, 24, 1);
      else if (c === 'y') for (let u = 0; u < 3; u++) for (let v = 0; v < 2; v++) out += '<circle cx="' + f1(xa + p.w * (u + 0.5) / 3) + '" cy="' + f1(ya + RH * (v + 0.5) / 2) + '" r="2.2" fill="' + COUNTC.ink + '" stroke="none"/>';
      if (b.cell && c !== '.') top += '<circle cx="' + f1((xa + xb) / 2) + '" cy="' + f1((ya + yb) / 2) + '" r="12" fill="#0f0f1b" stroke="none"/>' + svgRich((xa + xb) / 2, (ya + yb) / 2, b.cell, { size: 19, max: 22 });
    }); });
    const ink = ' stroke="' + COUNTC.ink + '"';
    for (let i = 1; i < n; i++) { const xx = f1(x0 + i * p.w), ad = (b.add || []).indexOf(i) >= 0; out += '<line x1="' + xx + '" y1="' + f1(p.y) + '" x2="' + xx + '" y2="' + f1(p.y + p.h) + '"' + ink + ' stroke-width="' + (ad ? 2 : 3) + '"' + (ad ? ' stroke-dasharray="5 4" stroke-linecap="butt"' : '') + '/>'; }
    for (let r = 1; r < b.g.length; r++) out += '<line x1="' + x0 + '" y1="' + f1(p.y + r * RH) + '" x2="' + (x0 + W) + '" y2="' + f1(p.y + r * RH) + '"' + ink + ' stroke-width="3"/>';
    out += '<rect x="' + x0 + '" y="' + f1(p.y) + '" width="' + W + '" height="' + f1(p.h) + '"/>';
    (b.x || []).forEach(function (i) { const xa = x0 + i * p.w + 5, xb = x0 + (i + 1) * p.w - 5, ya = p.y + 5, yb = p.y + RH - 5; [[xa, ya, xb, yb], [xa, yb, xb, ya]].forEach(function (q) { top += '<line x1="' + f1(q[0]) + '" y1="' + f1(q[1]) + '" x2="' + f1(q[2]) + '" y2="' + f1(q[3]) + '"' + ink + ' stroke-width="4" stroke-opacity="0.55"/>'; }); });
    if (b.box) top += '<rect x="' + f1(x0 + b.box[0] * p.w) + '" y="' + f1(p.y) + '" width="' + f1((b.box[1] - b.box[0]) * p.w) + '" height="' + RH + '" stroke="' + COUNTC.box + '" stroke-width="5"/>';
    (b.boxes || []).forEach(function (q) { top += '<rect x="' + f1(x0 + q[0] * p.w) + '" y="' + f1(p.y + (q[2] || 0) * RH) + '" width="' + f1((q[1] - q[0]) * p.w) + '" height="' + RH * (q[3] || 1) + '" stroke="' + COUNTC.box + '" stroke-width="4"/>'; });
    (b.under || []).forEach(function (q) { top += svgRich(Math.max(8, x0 + q[0] * p.w), p.y + p.h + 14, q[1], { size: 15, max: Math.max(p.w - (b.tight ? 7 : 0), 24) }); });
    (b.over || []).forEach(function (q) { top += svgRich(x0 + q[0] * p.w, p.y - 12, q[1], { size: 18, max: 80, color: 'acc' }); });
    if (b.label && !/^\{\d+\/\d+\}$/.test(b.label)) top += sideLabel(272, p.y + p.h / 2, b.label, { size: 20, max: 50 });
    else if (b.label) top += countLabel(272, p.y + (b.at === undefined ? p.h / 2 : (b.at + 0.5) * RH), b.label);
  });
  if (f.move) {
    const a = pos[f.move.from[0]], b = pos[f.move.to[0]], up = a.y > b.y, xa = x0 + (f.move.from[1] + 0.5) * a.w, xb = x0 + (f.move.to[1] + 0.5) * b.w, ya = up ? a.y + 4 : a.y + a.h - 4, yb = up ? b.y + b.h + 3 : b.y - 3, L = Math.hypot(xb - xa, yb - ya), ux = (xb - xa) / L, uy = (yb - ya) / L;
    top += svgLine(xa, ya, xb - ux * 6, yb - uy * 6, { w: 3 }) + '<polygon points="' + svgPts([[xb, yb], [xb - ux * 11 - uy * 6, yb - uy * 11 + ux * 6], [xb - ux * 11 + uy * 6, yb - uy * 11 - ux * 6]]) + '" fill="' + FIGC.fg + '"/>';
  }
  const ch = capH(f.cap); if (f.cap) top += svgRich(150, y + 4 + ch / 2, f.cap, { size: 20, max: 280, color: 'acc' });
  return svgWrap(300, y + 6 + ch, out + top);
}
function figDots(f) {
  const D = 292 / f.n, r = Math.min(10, D / 2 - 3), cy = 22; let out = '';
  for (let i = 0; i < f.n; i++) {
    const cx = 4 + (i + 0.5) * D, on = i < (f.fill || 0);
    out += '<circle cx="' + f1(cx) + '" cy="' + cy + '" r="' + f1(r) + '" fill="' + COUNTC[on ? 'b' : '.'] + '" stroke="none"/>';
    if (on) [-5, 0, 5].forEach(function (d) { const h = Math.sqrt(r * r - d * d) / Math.SQRT2, m = d / Math.SQRT2; out += '<line x1="' + f1(cx + m - h) + '" y1="' + f1(cy + m + h) + '" x2="' + f1(cx + m + h) + '" y2="' + f1(cy + m - h) + '" stroke="' + COUNTC.ink + '" stroke-width="1.8" stroke-linecap="butt"/>'; });
  }
  for (let i = 0; f.group && i < f.n; i += f.group) if (!f.upto || i < f.upto) out += '<rect x="' + f1(4 + i * D + 1.5) + '" y="' + (cy - 17) + '" width="' + f1(D * f.group - 3) + '" height="34" rx="2" stroke-width="2.4"/>';
  if (f.nums) f.nums.forEach(function (t, i) { out += svgText(4 + (i + 0.5) * D * f.group, 52, t, { size: 18, color: 'acc' }); });
  if (f.label) { const w = f.fill * D; out += svgLine(6, 46, 2 + w, 46, { w: 2.4 }) + svgLine(6, 42, 6, 46, { w: 2.4 }) + svgLine(2 + w, 42, 2 + w, 46, { w: 2.4 }) + countLabel(4 + w / 2, 62, f.label); }
  return svgWrap(300, 76, out);
}
/* 2つの 目もりの テープ。横に 長い テープ 1本の 上の ふちと 下の ふちに、目もりと 数を 書く。上と 下で 同じ 所に ある 数は 同じ 大きさ。
   at: [0, 10, 100] 目もりの 所(はじめは 0、さいごが テープの 右の はし)、top・bottom: その 所に 書く 文字(at と 同じ 順。'？' は まだ 分からない 数。下を 使わない ときは bottom を 書かない)、
   fill: [どこから, どこまで] 色と ななめの 線、cut: いくつに 分ける 線を 引くか、whole: もとの テープの 右の はし(右へ のばした とき。そこに 太い 線)、dash: [どこから, どこまで, 文字] 点線に する 所(文字の 空白で 行を かえる)、text: テープの 中の 文字、name: [上, 下] 左の はしの 文字。
   となりの 数と 重なる ときは、少し よこへ ずらして 線で つなぐ */
function tapeWidth(t) { return t.split('').reduce(function (a, c) { return a + (c === 'm' ? 0.9 : c === '%' ? 0.92 : c === '？' ? 0.7 : richWidth(c)); }, 0) * 14; }
function figTape(f) {
  const at = f.at || [], n = at.length, end = at[n - 1], whole = f.whole || end, rows = [f.top, f.bottom], x0 = f.name ? 46 : 24, x1 = 274, y0 = 32, y1 = 64;
  if (n < 2 || at[0] !== 0 || !at.every(function (v, i) { return !i || v > at[i - 1]; }) || !rows.every(function (l, i) { return (i && !l) || (Array.isArray(l) && l.length === n); })) throw new Error('テープの 目もりが ちがいます: ' + JSON.stringify(at));
  [f.fill, f.dash].forEach(function (q) { if (q && !(q[0] >= 0 && q[1] > q[0] && q[1] <= end)) throw new Error('テープの 外: ' + q); });
  const X = function (v) { return x0 + v / end * (x1 - x0); }, body = f.dash ? f.dash[0] : end; let out = '<rect x="' + x0 + '" y="' + y0 + '" width="' + f1(X(body) - x0) + '" height="' + (y1 - y0) + '" fill="#20203a" stroke="none"/>', top = '';
  if (f.fill) out += '<rect x="' + f1(X(f.fill[0])) + '" y="' + y0 + '" width="' + f1(X(f.fill[1]) - X(f.fill[0])) + '" height="' + (y1 - y0) + '" fill="#1c5c9c" stroke="none"/>' + hatch(X(f.fill[0]), y0, X(f.fill[1]), y1, 10, 2, FIGC.acc2);
  const lines = {}; at.slice(1, -1).forEach(function (v) { lines[f1(X(v))] = 1; }); if (f.cut) for (let i = 1; i * whole / f.cut < end - 1e-9; i++) lines[f1(X(i * whole / f.cut))] = 1;
  Object.keys(lines).forEach(function (x) { out += svgLine(+x, y0, +x, y1, { w: 2 }); });
  out += '<rect x="' + x0 + '" y="' + y0 + '" width="' + f1(X(body) - x0) + '" height="' + (y1 - y0) + '" stroke-width="2.4"/>';
  if (f.dash) out += '<rect x="' + f1(X(f.dash[0])) + '" y="' + y0 + '" width="' + f1(X(f.dash[1]) - X(f.dash[0])) + '" height="' + (y1 - y0) + '" stroke="' + FIGC.dim + '" stroke-width="2" stroke-dasharray="5 4"/>' + svgLine(X(f.dash[0]), y0, X(f.dash[0]), y1, { w: 3 }) + (f.dash[2] || '').split(' ').filter(Boolean).map(function (t, i, l) { return svgText((X(f.dash[0]) + X(f.dash[1])) / 2, (y0 + y1) / 2 + (i - (l.length - 1) / 2) * 15, t, { size: 13 }); }).join('');
  if (whole < end) out += svgLine(X(whole), y0 - 3, X(whole), y1 + 3, { w: 5 });
  if (f.text) top += svgRich((X(0) + X(body)) / 2, (y0 + y1) / 2, f.text, { size: 18 });
  rows.forEach(function (l, k) {
    if (!l) return; const edge = k ? y1 : y0, d = k ? 1 : -1, lo = 2, hi = 298, GAP = 6;
    /* 文字の ならび: 重なる ものを 1つの かたまりに して、ずれが いちばん 小さい 所に 置く */
    const B = []; l.forEach(function (t, i) { const w = tapeWidth(t); B.push({ i: [i], w: [w], want: X(at[i]) - w / 2, n: 1, W: w }); while (true) { const b = B[B.length - 1], a = B[B.length - 2]; b.x = Math.max(lo, Math.min(hi - b.W, b.want)); if (!a || a.x + a.W + GAP <= b.x + 1e-9) break; B.length -= 2; B.push({ i: a.i.concat(b.i), w: a.w.concat(b.w), want: (a.want * a.n + (b.want - a.W - GAP) * b.n) / (a.n + b.n), n: a.n + b.n, W: a.W + GAP + b.W }); } });
    B.forEach(function (b) { let x = b.x; b.i.forEach(function (i, j) { const c = x + b.w[j] / 2, xt = X(at[i]), q = l[i] === '？'; top += '<polyline points="' + svgPts([[xt, edge], [xt, edge + d * 4], [Math.abs(c - xt) < 4 ? xt : c, edge + d * 9]]) + '" stroke-width="2"/>' + svgText(c, edge + d * 19, l[i], { size: q ? 17 : 14, color: q ? 'acc' : undefined }); x += b.w[j] + GAP; }); });
    if (f.name) top += svgText(11, edge + d * 17, f.name[k], { size: 16, color: 'acc2' });
  });
  return svgWrap(300, f.bottom ? 94 : 74, out + top);
}
/* マスに 分けた 長方形を よこに ならべる(下を そろえる)。たてに 積んだ 列も これで かく。
   parts: [{ g: ['bbyyy', …](上の 段から。b 青、y 黄色、. 白、w 線だけ、- 点線、空白 なし), left・right・top: 左・右・上に 書く 文字、in: まん中に 書く 文字, box: [どの 段から, どの 段まで](太い 線で 囲む。上の 段が 0), each: true(段ごとに 線で 囲む) }]、
   u: マスの 1辺(大きすぎる ときは 縮める)、w: マスの よこ(u と ちがう とき)、gap: 長方形の 間、pad: [左, 右] 文字の 場所、head: true で 上の 文字の 場所を あける、wrap: true で 全部を まとめて 囲む、under: 下に 書く 文字('' なら 場所だけ)、label: 右に 書く 文字、level: 下から 何マスの 高さに 横の 線を 引くか */
function figBlocks(f) {
  const P = f.parts || [], pad = f.pad || [8, 8], gap = f.gap === undefined ? 16 : f.gap, cols = P.reduce(function (a, p) { return a + p.g[0].length; }, 0), rows = Math.max.apply(null, P.map(function (p) { return p.g.length; }));
  if (!P.length || !P.every(function (p) { return p.g.length && p.g.every(function (r) { return r.length === p.g[0].length && /^[by.w\- ]+$/.test(r); }); })) throw new Error('長方形の マスが ちがいます: ' + JSON.stringify(P));
  const hd = f.head || P.some(function (p) { return p.top; }) ? 26 : 6, room = (300 - pad[0] - pad[1] - gap * (P.length - 1)) / cols, u = Math.min(f.u || 28, f.w ? 99 : room, (f.maxH || 126) / rows), v = f.w ? Math.min(f.w, room) : u, bot = hd + rows * u, W = cols * v + gap * (P.length - 1); let out = '', top = '', x = pad[0] + (300 - pad[0] - pad[1] - W) / 2; const xs = x;
  const wide = function (t, z) { return richLay(parseMarkup(t), z).w; };
  P.forEach(function (p) {
    const w = p.g[0].length * v, h = p.g.length * u, y = bot - h, solid = p.g.filter(function (r) { return !/[ -]/.test(r); }).length;
    p.g.forEach(function (row, r) { row.split('').forEach(function (c, i) {
      if (c === ' ') return; const xa = x + i * v, ya = y + r * u, at = '<rect x="' + f1(xa) + '" y="' + f1(ya) + '" width="' + f1(v) + '" height="' + f1(u) + '"';
      if (c === 'w' || c === '-') { out += at + (c === '-' ? ' stroke="' + FIGC.dim + '" stroke-width="1.8" stroke-dasharray="4 3"' : ' stroke-width="1.6"') + '/>'; return; }
      out += at + ' fill="' + COUNTC[c] + '" stroke="' + COUNTC.ink + '" stroke-width="2"/>';
      if (c === 'b') out += hatch(xa, ya, xa + v, ya + u, 9, 1.4); else if (c === 'y') [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]].forEach(function (q) { out += '<circle cx="' + f1(xa + v * q[0]) + '" cy="' + f1(ya + u * q[1]) + '" r="' + f1(Math.min(2, u / 9)) + '" fill="' + COUNTC.ink + '" stroke="none"/>'; });
    }); });
    if (solid) out += '<rect x="' + f1(x) + '" y="' + f1(bot - solid * u) + '" width="' + f1(w) + '" height="' + f1(solid * u) + '" stroke-width="2"/>';      // 点線と 空きは いつも 上の 段
    if (p.each) p.g.forEach(function (r, i) { top += '<rect x="' + f1(x) + '" y="' + f1(y + i * u + 1.5) + '" width="' + f1(w) + '" height="' + f1(u - 3) + '" rx="3" stroke="' + COUNTC.box + '" stroke-width="3"/>'; });
    if (p.box) top += '<rect x="' + f1(x) + '" y="' + f1(y + p.box[0] * u) + '" width="' + f1(w) + '" height="' + f1((p.box[1] - p.box[0] + 1) * u) + '" stroke="' + COUNTC.box + '" stroke-width="4.5"/>';
    if (p.left) top += svgRich(x - 6 - wide(p.left, 16) / 2, y + h / 2, p.left, { size: 16, color: 'acc' });
    if (p.right) top += svgRich(x + w + 6 + wide(p.right, 16) / 2, y + h / 2, p.right, { size: 16, color: 'acc' });
    if (p.top) top += svgRich(x + w / 2, y - 12, p.top, { size: 17, color: 'acc' });
    if (p.in) { const t = wide(p.in, 19) + 8; top += '<rect x="' + f1(x + w / 2 - t / 2) + '" y="' + f1(y + h / 2 - 12) + '" width="' + f1(t) + '" height="24" rx="6" fill="#0f0f1b" stroke="none"/>' + svgRich(x + w / 2, y + h / 2, p.in, { size: 19 }); }
    x += w + gap;
  });
  if (f.level) top += svgLine(xs - 12, bot - f.level * u, xs + W + 12, bot - f.level * u, { w: 4, color: 'acc' });
  if (f.label) top += svgRich(300 - pad[1] / 2, (hd + bot) / 2, f.label, { size: 17, max: pad[1] - 8, color: 'acc' });
  if (f.wrap) top += '<rect x="' + f1(xs - 22) + '" y="3" width="' + f1(W + 30) + '" height="' + f1(bot + 4) + '" rx="5" stroke="' + COUNTC.box + '" stroke-width="3.4"/>';
  if (f.under) top += svgRich(150, bot + 22, f.under, { size: 20, color: 'acc' });
  return svgWrap(300, bot + (f.under === undefined ? 6 : 36), out + top);
}
/* 丸(1つに 数を 1つ)。t: [書く 文字](何も 書かない ときは '')、c: 色(1文字 = 1つ。b 青、r 赤、w 白、. 色なし。青と 赤には ななめの 線も 引く)、x: [何番目] × を 重ねる、ring: [何番目] 太い 線で 囲む、
   box: [[何番目から, 何番目まで]] まとめて 囲む、over: 上に 書く 文字、under: [何番目から, 何番目まで, 文字] 下に 書く 文字、go: [何番目から, 何番目まで, 文字] 上の 矢印。over・under は null なら 場所だけ あける。番目は 0 から */
function figBalls(f) {
  const n = (f.t || []).length, D = Math.min(48, 292 / n), r = Math.min(18, D / 2 - 3), x0 = 150 - n * D / 2, hd = f.over === undefined && !f.go ? 8 : 32, cy = hd + r + 5, bot = cy + r + 5; let out = '', top = '';
  const X = function (i) { if (!(i >= 0 && i < n)) throw new Error('まるの 番号が ちがいます: ' + i); return x0 + (i + 0.5) * D; }; if (!n || n > 12) throw new Error('まるの 数が ちがいます');
  f.t.forEach(function (t, i) {
    const c = (f.c || '')[i] || '.', cx = X(i), F = { b: '#1c5c9c', r: '#a81000', w: '#fcfcfc', '.': '#0f0f1b' }[c]; if (!F) throw new Error('まるの 色が ちがいます: ' + c);
    out += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="' + f1(r) + '" fill="' + F + '" stroke-width="2"/>';
    if (c === 'b' || c === 'r') for (let d = -r + 5; d < r; d += 7) { const h = Math.sqrt(r * r - d * d) / Math.SQRT2, m = d / Math.SQRT2; out += '<line x1="' + f1(cx + m - h) + '" y1="' + f1(cy + m + h) + '" x2="' + f1(cx + m + h) + '" y2="' + f1(cy + m - h) + '" stroke="' + (c === 'b' ? FIGC.acc2 : '#fc9878') + '" stroke-width="1.6" stroke-linecap="butt"/>'; }
  });
  (f.x || []).forEach(function (i) { const c = X(i), k = r * 0.9; top += [[-k, -k, k, k], [-k, k, k, -k]].map(function (d) { return svgLine(c + d[0], cy + d[1], c + d[2], cy + d[3], { w: 3.4 }).replace('<line ', '<line stroke="' + COUNTC.box + '" '); }).join(''); });
  f.t.forEach(function (t, i) { if (t !== '') top += svgRich(X(i), cy, t, { size: 18, max: 2 * r - 5 }); });      // 数は × の 上に 書く(消した 数も 読める)
  (f.ring || []).forEach(function (i) { top += '<circle cx="' + f1(X(i)) + '" cy="' + f1(cy) + '" r="' + f1(r + 1) + '" stroke="' + FIGC.acc + '" stroke-width="5"/>'; });
  (f.box || []).forEach(function (q) { top += '<rect x="' + f1(X(q[0]) - D / 2 + 1) + '" y="' + f1(cy - r - 4) + '" width="' + f1((q[1] - q[0] + 1) * D - 2) + '" height="' + f1(2 * r + 8) + '" rx="6" stroke="' + COUNTC.box + '" stroke-width="3.4"/>'; });
  if (f.over) top += svgRich(150, 14, f.over, { size: 19, color: 'acc' });
  if (f.go) { const a = X(f.go[0]), b = X(f.go[1]), ya = 26; top += svgLine(a, ya, b - 6, ya, { w: 3, color: 'acc' }) + '<polygon points="' + svgPts([[b, ya], [b - 9, ya - 5], [b - 9, ya + 5]]) + '" fill="' + FIGC.acc + '" stroke="none"/>' + svgLine(a, ya - 5, a, ya + 5, { w: 2.4, color: 'acc' }) + svgRich((a + b) / 2, ya - 14, f.go[2], { size: 17, color: 'acc' }); }
  if (f.under) { const a = X(f.under[0]) - D / 2 + 5, b = X(f.under[1]) + D / 2 - 5; top += '<polyline points="' + svgPts([[a, bot + 2], [a, bot + 7], [b, bot + 7], [b, bot + 2]]) + '" stroke="' + FIGC.acc + '" stroke-width="2.4"/>' + svgRich((a + b) / 2, bot + 20, f.under[2], { size: 19, color: 'acc' }); }
  return svgWrap(300, bot + (f.under === undefined ? 4 : 34), out + top);
}
/* 数の 線の 1つの 区切り(数直線)。from・to: 左と 右の はしの 数、bar: 文字 はしから はしまでを 太い 線に して、上に 書く 文字、mid: true で まん中に 短い 線、name: まん中の 下に 書く 文字、go: [[1 か -1, 文字]] はしから まん中への 矢印(1 = 左の はしから、-1 = 右の はしから) */
function figSpan(f) {
  const a = 40, b = 260, m = 150, y = 74; let out = svgLine(14, y, 286, y, { w: 2 });
  if (!(f.to > f.from)) throw new Error('数の 線の はしが ちがいます');
  if (f.bar) out += svgLine(a, y, b, y, { w: 7, color: 'acc2' }) + svgLine(a, 20, b, 20, { w: 2.4, color: 'acc2' }) + svgLine(a, 15, a, 25, { w: 2.4, color: 'acc2' }) + svgLine(b, 15, b, 25, { w: 2.4, color: 'acc2' }) + '<rect x="128" y="8" width="44" height="24" fill="#0f0f1b" stroke="none"/>' + svgRich(m, 20, f.bar, { size: 18, color: 'acc2' });
  [[a, f.from], [b, f.to]].forEach(function (q) { out += svgLine(q[0], y - 9, q[0], y + 9, { w: 3 }) + svgRich(q[0], y + 24, figNum(q[1]), { size: 17 }); });
  if (f.mid) out += svgLine(m, y - 8, m, y + 8, { w: 3, color: 'acc' }); if (f.name) out += svgRich(m, y + 24, f.name, { size: 19, color: 'acc' });
  (f.go || []).forEach(function (q) { const d = q[0], s = d > 0 ? a : b, e = m - d * 3, ya = y - 16; if (d !== 1 && d !== -1) throw new Error('やじるしの 向きが ちがいます'); out += svgLine(s, ya, e - d * 6, ya, { w: 3.4, color: 'acc' }) + '<polygon points="' + svgPts([[e, ya], [e - d * 10, ya - 6], [e - d * 10, ya + 6]]) + '" fill="' + FIGC.acc + '" stroke="none"/>' + svgLine(s, ya - 6, s, ya + 6, { w: 2.4, color: 'acc' }) + svgRich((s + e) / 2, ya - 14, q[1], { size: 17, color: 'acc' }); });
  return svgWrap(300, 110, out);
}
/* 2つの さいころの 表(6 × 6)。上が 1つ目、左が 2つ目の 目。mark: [[上の 目, 左の 目]] 色と 丸を 付ける ます、name: [上, 左] の 文字、label: 右に 書く 文字 */
function figDice(f) {
  const s = 20, x0 = 96, y0 = 36; let out = '', top = ''; const on = {};
  (f.mark || []).forEach(function (q) { if (!q.every(function (v) { return v >= 1 && v <= 6 && v === Math.floor(v); }) || q.length !== 2) throw new Error('さいころの 目が ちがいます: ' + q); on[q] = 1; });
  for (let a = 1; a <= 6; a++) { out += svgText(x0 + (a - 0.5) * s, y0 - 9, String(a), { size: 14, color: 'acc2' }) + svgText(x0 - 10, y0 + (a - 0.5) * s, String(a), { size: 14, color: 'acc2' }); for (let b = 1; b <= 6; b++) { const x = x0 + (a - 1) * s, y = y0 + (b - 1) * s, k = on[[a, b]]; out += '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="' + (k ? '#1c5c9c' : '#0f0f1b') + '" stroke="#bcbcbc" stroke-width="1.4"/>'; if (k) top += '<circle cx="' + (x + s / 2) + '" cy="' + (y + s / 2) + '" r="5.5" fill="' + FIGC.acc + '" stroke="none"/>'; } }
  out += '<rect x="' + x0 + '" y="' + y0 + '" width="' + 6 * s + '" height="' + 6 * s + '" stroke-width="2.4"/>';
  if (f.name) top += svgRich(x0 + 3 * s, 10, f.name[0], { size: 14, color: 'acc2' }) + svgRich(42, y0 + 3 * s, f.name[1], { size: 14, max: 76, color: 'acc2' });
  if (f.label) top += svgRich(258, y0 + 3 * s, f.label, { size: 24, max: 72, color: 'acc' });
  return svgWrap(300, y0 + 6 * s + 5, out + top);
}
function figureSVG(fig) {
  if (!fig || typeof fig !== 'object') throw new Error('図のデータが ありません');
  const fn = { geo: figGeo, solid: figSolid, boxplot: figBox, scatter: figScatter, hist: figHist, table: figTable, bars: figBars, dots: figDots, grid: figGrid, line: figLine, tiles: figTiles, square: figSquare, xtiles: figXtiles, scale: figScale, area: figArea, tape: figTape, blocks: figBlocks, balls: figBalls, span: figSpan, dice: figDice, paper: figPaper, cubes: figCubes }[fig.type];
  if (!fn) throw new Error('図の種類が ちがいます: ' + fig.type);
  const svg = fn(fig);
  if (/NaN|Infinity|undefined/.test(svg)) throw new Error('図に 計算できない数が あります(' + fig.type + ')');
  return svg;
}

/* ===== 3c. 入力の種類 =====
 * form(空欄に数を入れる。これまでの形)/ choice(選ぶ)/ order(タップした順に並べる)/ ineq(不等式の形をえらんで 空欄を うめる) */
const KANA = ['ア', 'イ', 'ウ', 'エ', 'オ', 'カ', 'キ', 'ク'], CNUM = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫'];
const SHAPES = { between: 2, outside: 2, gt: 1, lt: 1, point: 1, except: 1, all: 0, none: 0 };     // 形 → 空欄の数
const SHAPE_ORDER = ['between', 'outside', 'gt', 'lt', 'point', 'except', 'all', 'none'];
/* 不等式の答えのマークアップ。a、b は 入れる文字列(□ や 値) */
function shapeMarkup(kind, eq, v, a, b) {
  const lt = eq ? '≦' : '<', gt = eq ? '≧' : '>';
  switch (kind) {
    case 'between': return a + ' ' + lt + ' ' + v + ' ' + lt + ' ' + b;
    case 'outside': return v + ' ' + lt + ' ' + a + ', ' + b + ' ' + lt + ' ' + v;
    case 'gt': return v + ' ' + gt + ' ' + a;
    case 'lt': return v + ' ' + lt + ' ' + a;
    case 'point': return v + ' = ' + a;
    case 'except': return a + ' 以外の すべての実数';
    case 'all': return 'すべての実数';
    case 'none': return '解なし';
  }
  throw new Error('不等式の形が ちがいます: ' + kind);
}
function solMarkup(sol, v) { return shapeMarkup(sol.kind, !!sol.eq, v || 'x', sol.a === undefined ? '' : answerMarkup(sol.a), sol.b === undefined ? '' : answerMarkup(sol.b)); }
/* x が その答え(範囲)に 入っているか */
/* letters: 答えが 文字(α、β)のときに、検算で使う数値 { α: 1, β: 4 } */
function solNum(raw, letters) { const v = parseValue(raw); return v.letter ? (letters || {})[v.letter] : v.num; }
function solContains(sol, x, letters) {
  const a = sol.a === undefined ? NaN : solNum(sol.a, letters), b = sol.b === undefined ? NaN : solNum(sol.b, letters), e = !!sol.eq;
  switch (sol.kind) {
    case 'between': return e ? (a <= x && x <= b) : (a < x && x < b);
    case 'outside': return e ? (x <= a || b <= x) : (x < a || b < x);
    case 'gt': return e ? x >= a : x > a;
    case 'lt': return e ? x <= a : x < a;
    case 'point': return x === a;
    case 'except': return x !== a;
    case 'all': return true;
    case 'none': return false;
  }
  return false;
}
/* 同じ範囲を表す 別の書き方を そろえる(x<2, 2<x は「2 以外のすべての実数」と同じ、など) */
function solNorm(kind, eq, ka, kb) {
  if (kind === 'all' || kind === 'none') return kind;
  if (kind === 'point' || kind === 'except') return kind + '|' + ka;
  if (kind === 'outside' && ka === kb) return eq ? 'all' : 'except|' + ka;
  if (kind === 'between' && ka === kb) return eq ? 'point|' + ka : 'none';
  return kind + '|' + (eq ? 1 : 0) + '|' + ka + (SHAPES[kind] === 2 ? '|' + kb : '');
}
function judgeSol(q, inp, rat) {
  const n = SHAPES[inp.kind]; if (n === undefined) return { result: 'invalid', index: 0 };
  const vals = (inp.raws || []).slice(0, n).map(parseValue);
  for (let i = 0; i < n; i++) if (!vals[i]) return { result: 'invalid', index: i };
  const keys = vals.map(function (x) { return x.key; }), c = q.sol;
  const ck = [c.a, c.b].map(function (x) { return x === undefined ? '' : parseValue(x).key; });
  if (solNorm(inp.kind, !!inp.eq, keys[0], keys[1]) === solNorm(c.kind, !!c.eq, ck[0], ck[1])) return formResult(vals, inp.raws, rat);
  const ms = q.mistakes || [];
  for (let i = 0; i < ms.length; i++) {
    const sm = ms[i].sol; if (!sm || sm.kind !== inp.kind) continue;
    if (sm.eq !== undefined && SHAPES[sm.kind] > 0 && sm.kind !== 'point' && sm.kind !== 'except' && !!sm.eq !== !!inp.eq) continue;
    if (sm.a !== undefined && sm.a !== '*' && (parseValue(sm.a) || {}).key !== keys[0]) continue;
    if (sm.b !== undefined && sm.b !== '*' && (parseValue(sm.b) || {}).key !== keys[1]) continue;
    return { result: 'wrong', mistake: ms[i] };
  }
  return { result: 'wrong' };
}
/* どの入力の種類でも使える判定。inp は form: 文字列の列 / choice: えらんだ番号の列 / order: タップした順(もとの番号)/ ineq: { kind, eq, raws }。
   rat = true: 有理化が いる 所(formResult) */
function judgeAny(q, inp, rat) {
  const kind = q.input || 'form';
  if (kind === 'form' || kind === 'table') return judge(q, inp, rat);
  if (kind === 'ineq') return judgeSol(q, inp, rat);
  if (kind === 'boxplot' || kind === 'hist' || kind === 'scatter') return judgeDraw(q, inp);
  if (kind === 'order') {
    if (inp.length === q.order.length && inp.every(function (x, i) { return x === i; })) return { result: 'correct' };
    const ms = q.mistakes || [];
    for (let i = 0; i < ms.length; i++) if (ms[i].order && ms[i].order.length === inp.length && ms[i].order.every(function (x, k) { return x === inp[k]; })) return { result: 'wrong', mistake: ms[i] };
    return { result: 'wrong' };
  }
  const pick = inp.slice().sort(function (a, b) { return a - b; }), okIdx = [];
  q.choice.forEach(function (c, i) { if (c.ok) okIdx.push(i); });
  if (pick.length === okIdx.length && pick.every(function (x, i) { return x === okIdx[i]; })) return { result: 'correct' };
  for (let i = 0; i < pick.length; i++) { const c = q.choice[pick[i]]; if (c && !c.ok && c.tag) return { result: 'wrong', mistake: { tag: c.tag, msg: c.msg || '' } }; }
  if (q.multi && pick.length && pick.every(function (x) { return q.choice[x] && q.choice[x].ok; })) return { result: 'wrong', mistake: { tag: 'choice-missing', msg: q.missingMsg || 'えらんだものは 合っている。まだ ほかにも あるよ(数え落としに 注意)' } };
  return { result: 'wrong' };
}
/* 正解の入力・まちがいの入力の例(テストと 動作確認に使う) */
function correctInput(q) {
  const kind = q.input || 'form';
  if (kind === 'form' || kind === 'table') return q.answers.slice();
  if (q.plot) return plotVal(q.plot).map(function (x) { return Array.isArray(x) ? x.slice() : x; });
  if (kind === 'order') return q.order.map(function (_, i) { return i; });
  if (kind === 'ineq') return { kind: q.sol.kind, eq: !!q.sol.eq, raws: [q.sol.a, q.sol.b].filter(function (x) { return x !== undefined; }) };
  const out = []; q.choice.forEach(function (c, i) { if (c.ok) out.push(i); }); return out;
}
function wrongInput(q) {
  const kind = q.input || 'form';
  if (q.plot) { const c = plotVal(q.plot); return q.plot.type === 'scatter' ? c.slice(1) : q.plot.type === 'hist' ? c.map(function (x, i) { return i === 0 ? (x < histMax(q.plot) ? x + 1 : x - 1) : x; }) : c.map(function (x, i) { return i === 2 ? (x - plotStep(q.plot) >= c[1] ? fix6(x - plotStep(q.plot)) : fix6(x + plotStep(q.plot))) : x; }); }
  if (kind === 'form' || kind === 'table') { const m = (q.mistakes || [])[0]; return m ? m.answers.map(function (x, i) { return x === '*' ? q.answers[i] : x; }) : q.answers.map(function () { return '9999'; }); }
  if (kind === 'order') return q.order.map(function (_, i) { return q.order.length - 1 - i; });
  if (kind === 'ineq') return { kind: q.sol.kind === 'none' ? 'all' : 'none', eq: false, raws: [] };
  for (let i = 0; i < q.choice.length; i++) if (!q.choice[i].ok) return [i];
  return [];
}
/* 正解を 表示用のマークアップにする */
function answerText(q) {
  const kind = q.input || 'form';
  if (kind === 'form') return fillForm(q.form, q.answers, q.answerShow);
  if (kind === 'table') return q.answers.map(answerMarkup).join(', ');
  if (kind === 'boxplot') return q.plot.v.map(function (x, i) { return BOXN[i] + ' ' + figNum(x); }).join('、');
  if (kind === 'hist') return '度数 ' + q.plot.freqs.join(', ');
  if (kind === 'scatter') return q.plot.pts.map(function (pt) { return '(' + figNum(pt[0]) + ', ' + figNum(pt[1]) + ')'; }).join(' ');
  if (kind === 'ineq') return solMarkup(q.sol, q.solVar);
  if (kind === 'order') return q.order.map(function (_, i) { return KANA[q.orderShow.indexOf(i)]; }).join(' → ');
  return q.choice.map(function (c, i) { return c.ok ? CNUM[i] + (c.text ? ' ' + c.text : ' の図') : null; }).filter(function (x) { return x; }).join('、 ');
}

/* ===== 3d. 図をかく入力・表の空欄・図を選ぶ4択 =====
 * plot: { type: 'boxplot', axis: [左, 右, 目盛り], step: 置ける間隔, v: [最小, Q1, 中央, Q3, 最大] }
 *       { type: 'hist', start, width, freqs: [度数…], max: たて軸の上限 }
 *       { type: 'scatter', xr: [左, 右, 間隔], yr: [下, 上, 間隔], pts: [[x, y], …] }
 * table: { head: [...], rows: [[...], …] }  空欄のマスは { a: '答え' }
 * 画面上の位置 ⇔ 値 の計算は ここにまとめ、テストからも 同じ関数で 確かめる。 */
const BOXN = ['最小値', '第1四分位数', '中央値', '第3四分位数', '最大値'], BOXS = ['最小', 'Q1', '中央', 'Q3', '最大'];
const DRAW = { box: { W: 300, H: 118, l: 16, r: 16, base: 84 }, hist: { W: 300, H: 236, l: 30, r: 10, t: 18, b: 30 }, sc: { W: 300, H: 300, l: 34, r: 14, t: 14, b: 34 } };
function fix6(v) { return parseFloat(Number(v).toFixed(6)); }
function plotStep(p) { return p.step || p.minor || p.axis[2]; }
function plotVal(p) { return p.type === 'boxplot' ? p.v : p.type === 'hist' ? p.freqs : p.pts; }
function histMax(p) { return p.max || 10; }
function boxX(p, v) { const g = DRAW.box; return g.l + (v - p.axis[0]) / (p.axis[1] - p.axis[0]) * (g.W - g.l - g.r); }
function boxHit(p, fx) {            // タップした横の位置 → いちばん近い 置ける値
  const g = DRAW.box, st = plotStep(p), raw = p.axis[0] + (fx - g.l) / (g.W - g.l - g.r) * (p.axis[1] - p.axis[0]);
  return fix6(Math.max(p.axis[0], Math.min(p.axis[1], p.axis[0] + Math.round((raw - p.axis[0]) / st) * st)));
}
function histPos(p, i, v) { const g = DRAW.hist, bw = (g.W - g.l - g.r) / p.freqs.length; return [g.l + (i + 0.5) * bw, g.H - g.b - v / histMax(p) * (g.H - g.t - g.b)]; }
function histHit(p, fx, fy) {       // タップした位置 → { i: 階級の番号, v: 高さ }
  const g = DRAW.hist, n = p.freqs.length, i = Math.floor((fx - g.l) / ((g.W - g.l - g.r) / n));
  if (i < 0 || i >= n) return null;
  return { i: i, v: Math.max(0, Math.min(histMax(p), Math.round((g.H - g.b - fy) / (g.H - g.t - g.b) * histMax(p)))) };
}
function scPos(p, x, y) { const g = DRAW.sc; return [g.l + (x - p.xr[0]) / (p.xr[1] - p.xr[0]) * (g.W - g.l - g.r), g.H - g.b - (y - p.yr[0]) / (p.yr[1] - p.yr[0]) * (g.H - g.t - g.b)]; }
function scHit(p, fx, fy) {         // タップした位置 → いちばん近い 方眼の交点 [x, y](方眼の外なら null)
  const g = DRAW.sc, nx = Math.round((p.xr[1] - p.xr[0]) / p.xr[2]), ny = Math.round((p.yr[1] - p.yr[0]) / p.yr[2]);
  const i = Math.round((fx - g.l) / (g.W - g.l - g.r) * nx), j = Math.round((g.H - g.b - fy) / (g.H - g.t - g.b) * ny);
  if (i < 0 || i > nx || j < 0 || j > ny) return null;
  return [fix6(p.xr[0] + i * p.xr[2]), fix6(p.yr[0] + j * p.yr[2])];
}
/* かいている途中の図。val: いまの入力、act: えらんでいる値・階級 */
function drawSVG(p, val, act) {
  let out = '';
  if (p.type === 'boxplot') {
    const g = DRAW.box, lo = p.axis[0], hi = p.axis[1], st = plotStep(p), ax = axisTicks(lo, hi, p.axis[2]), nm = Math.round((hi - lo) / st);
    out += svgLine(g.l, g.base, g.W - g.r, g.base, { color: 'dim' });
    if (nm <= 80) for (let i = 0; i <= nm; i++) { const x = boxX(p, lo + i * st); out += svgLine(x, g.base, x, g.base + 4, { color: 'dim', w: 1 }); }
    ax.ticks.forEach(function (t) { out += svgLine(boxX(p, t), g.base, boxX(p, t), g.base + 8, { color: 'dim' }) + svgText(boxX(p, t), g.base + 19, figNum(t), { color: 'dim', size: 11 }); });
    if (p.unit) out += svgText(g.W - g.r, g.base + 30, p.unit, { color: 'dim', size: 11, anchor: 'end' });
    if (val.every(function (v, i) { return v !== null && (i === 0 || v >= val[i - 1]); })) {      // 5つとも置けていて 順番も正しければ、箱を かく
      const q = val.map(function (v) { return boxX(p, v); }), y = g.base - 28;
      out += svgLine(q[0], y, q[1], y) + svgLine(q[3], y, q[4], y) + '<rect x="' + f1(q[1]) + '" y="' + (y - 13) + '" width="' + f1(Math.max(0, q[3] - q[1])) + '" height="26" fill="' + FIGC.fill + '"/>';
    }
    val.forEach(function (v, i) {
      if (v === null) return;
      const x = boxX(p, v), on = i === act;
      out += svgLine(x, g.base - 46, x, g.base - 6, { color: on ? 'acc' : 'acc2', w: on ? 3 : 2 }) + svgText(Math.max(14, Math.min(g.W - 14, x)), g.base - 56 - (i % 2) * 12, BOXS[i], { color: on ? 'acc' : undefined, size: 11 });
    });
    return svgWrap(g.W, g.H, out);
  }
  if (p.type === 'hist') {
    const g = DRAW.hist, n = p.freqs.length, mx = histMax(p), bw = (g.W - g.l - g.r) / n, Y = function (v) { return g.H - g.b - v / mx * (g.H - g.t - g.b); };
    if (act >= 0 && act < n) out += '<rect x="' + f1(g.l + act * bw) + '" y="' + g.t + '" width="' + f1(bw) + '" height="' + (g.H - g.t - g.b) + '" fill="rgba(248,216,32,0.13)" stroke="none"/>';
    for (let v = 0; v <= mx; v++) { out += svgLine(g.l, Y(v), g.W - g.r, Y(v), { color: 'dim', w: v % 5 === 0 ? 1 : 0.4 }); if (mx <= 10 || v % 5 === 0) out += svgText(g.l - 7, Y(v), String(v), { color: 'dim', size: 11, anchor: 'end' }); }
    for (let i = 1; i < n; i++) out += svgLine(g.l + i * bw, g.t, g.l + i * bw, g.H - g.b, { color: 'dim', w: 0.4 });
    val.forEach(function (v, i) { if (v > 0) out += '<rect x="' + f1(g.l + i * bw) + '" y="' + f1(Y(v)) + '" width="' + f1(bw) + '" height="' + f1(Y(0) - Y(v)) + '" fill="' + FIGC.fill + '"/>' + svgText(g.l + (i + 0.5) * bw, Y(v) - 8, String(v), { color: 'acc', size: 13 }); });
    for (let i = 0; i <= n; i += n > 6 ? 2 : 1) out += svgText(g.l + i * bw, g.H - g.b + 12, figNum(p.start + i * p.width), { color: 'dim', size: 11 });
    out += svgLine(g.l, g.H - g.b, g.W - g.r, g.H - g.b) + svgText(g.W - g.r, g.H - 6, p.xl || '', { size: 11, anchor: 'end' }) + svgText(g.l, 7, p.yl || '', { size: 11, anchor: 'start' });
    return svgWrap(g.W, g.H, out);
  }
  const g = DRAW.sc, nx = Math.round((p.xr[1] - p.xr[0]) / p.xr[2]), ny = Math.round((p.yr[1] - p.yr[0]) / p.yr[2]);
  for (let i = 0; i <= nx; i++) { const q = scPos(p, p.xr[0] + i * p.xr[2], p.yr[0]); out += svgLine(q[0], g.t, q[0], g.H - g.b, { color: 'dim', w: 0.5 }) + svgText(q[0], g.H - g.b + 13, figNum(p.xr[0] + i * p.xr[2]), { color: 'dim', size: 11 }); }
  for (let j = 0; j <= ny; j++) { const q = scPos(p, p.xr[0], p.yr[0] + j * p.yr[2]); out += svgLine(g.l, q[1], g.W - g.r, q[1], { color: 'dim', w: 0.5 }) + svgText(g.l - 8, q[1], figNum(p.yr[0] + j * p.yr[2]), { color: 'dim', size: 11, anchor: 'end' }); }
  out += '<rect x="' + g.l + '" y="' + g.t + '" width="' + (g.W - g.l - g.r) + '" height="' + (g.H - g.t - g.b) + '" stroke="' + FIGC.dim + '"/>';
  val.forEach(function (pt) { const q = scPos(p, pt[0], pt[1]); out += '<circle cx="' + f1(q[0]) + '" cy="' + f1(q[1]) + '" r="7" fill="' + FIGC.acc + '" stroke="#000" stroke-width="1.5"/>'; });
  out += svgText((g.l + g.W - g.r) / 2, g.H - 7, p.xl || 'x', { size: 12 }) + svgText(11, g.t + 5, p.yl || 'y', { size: 12 });
  return svgWrap(g.W, g.H, out);
}
/* 値から「できあがった図」のデータを作る(正しい図の表示・図を選ぶ4択に使う) */
function plotFig(p, val) {
  if (p.type === 'boxplot') { const st = plotStep(p); return { type: 'boxplot', rows: [{ v: val }], axis: p.axis, minor: st !== p.axis[2] && (p.axis[1] - p.axis[0]) / st <= 60 ? st : undefined, unit: p.unit }; }
  if (p.type === 'hist') return { type: 'hist', start: p.start, width: p.width, freqs: val, xl: p.xl, yl: p.yl, max: histMax(p) };
  return { type: 'scatter', pts: val, xr: p.xr, yr: p.yr, xl: p.xl, yl: p.yl };
}
function answerFig(q) {
  if (q.plot) return plotFig(q.plot, plotVal(q.plot));
  if (q.input === 'choice' && !q.multi) { const c = q.choice.filter(function (x) { return x.ok; })[0]; return c && c.fig ? c.fig : null; }
  return null;
}
function ptKey(pts) { return pts.map(function (pt) { return fix6(pt[0]) + ',' + fix6(pt[1]); }).sort().join(' '); }
function sameDraw(p, a, b) {
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  if (p.type === 'scatter') return ptKey(a) === ptKey(b);
  return a.length === b.length && a.every(function (x, i) { return typeof x === 'number' && Math.abs(x - b[i]) < 1e-9; });
}
/* かいた図の判定。まちがいの種類も 自動で見分ける(コースの mistakes が 先) */
function judgeDraw(q, inp) {
  const p = q.plot, right = plotVal(p), ms = q.mistakes || [];
  if (!Array.isArray(inp)) return { result: 'invalid', index: 0 };
  if (p.type === 'boxplot') { for (let i = 0; i < 5; i++) if (typeof inp[i] !== 'number' || !isFinite(inp[i])) return { result: 'invalid', index: i }; }
  if (p.type === 'hist' && (inp.length !== right.length || inp.some(function (x) { return typeof x !== 'number' || x < 0; }))) return { result: 'invalid', index: 0 };
  if (p.type === 'scatter' && inp.some(function (pt) { return !Array.isArray(pt) || pt.length !== 2; })) return { result: 'invalid', index: 0 };
  if (sameDraw(p, inp, right)) return { result: 'correct' };
  for (let i = 0; i < ms.length; i++) { const mv = ms[i].v || ms[i].freqs || ms[i].pts; if (mv && sameDraw(p, inp, mv)) return { result: 'wrong', mistake: ms[i] }; }
  if (p.type === 'boxplot') {
    if (!inp.every(function (v, i) { return i === 0 || v >= inp[i - 1]; })) return { result: 'wrong', mistake: { tag: 'box-order', msg: '最小値 ≦ 第1四分位数 ≦ 中央値 ≦ 第3四分位数 ≦ 最大値 の順に ならないと おかしいよ' } };
    const bad = []; inp.forEach(function (v, i) { if (Math.abs(v - right[i]) > 1e-9) bad.push(i); });
    return { result: 'wrong', mistake: { tag: 'box-' + ['min', 'q1', 'med', 'q3', 'max'][bad[0]], msg: bad.map(function (i) { return BOXN[i]; }).join('・') + ' の位置が ちがうよ。' +
      (bad.indexOf(1) >= 0 || bad.indexOf(3) >= 0 ? '四分位数は、データを 半分に分けて、それぞれの中央値を とろう' : bad.indexOf(2) >= 0 ? '中央値は、小さい順に並べたときの まん中の値' : 'データを 小さい順に並べて、はしの値を 確かめよう') } };
  }
  if (p.type === 'hist') {
    const n = right.length, tot = right.reduce(function (a, b) { return a + b; }, 0), sum = inp.reduce(function (a, b) { return a + b; }, 0);
    if (n > 1 && (inp.every(function (v, i) { return v === (i === 0 ? 0 : right[i - 1]); }) || inp.every(function (v, i) { return v === (i === n - 1 ? 0 : right[i + 1]); }))) return { result: 'wrong', mistake: { tag: 'hist-shift', msg: '柱が 階級 1つぶん ずれているよ。横軸の目盛りを 確かめよう' } };
    if (sum !== tot) return { result: 'wrong', mistake: { tag: 'hist-total', msg: '柱の高さの合計が ' + sum + ' になっているよ(度数の合計は ' + tot + ')。もう一度 表と 見くらべよう' } };
    const i = inp.findIndex(function (v, k) { return v !== right[k]; });
    return { result: 'wrong', mistake: { tag: 'hist-class', msg: figNum(p.start + i * p.width) + ' 以上 ' + figNum(p.start + (i + 1) * p.width) + ' 未満の階級の高さが ちがうよ' } };
  }
  if (ptKey(inp.map(function (pt) { return [pt[1], pt[0]]; })) === ptKey(right)) return { result: 'wrong', mistake: { tag: 'scatter-swap', msg: 'x と y が 逆だよ。横軸が x、たて軸が y' } };
  if (inp.length !== right.length) return { result: 'wrong', mistake: { tag: 'scatter-count', msg: '点の数が ちがうよ(データは ' + right.length + ' 組、置いた点は ' + inp.length + ' 個)' } };
  const rk = ptKey(right).split(' '), miss = inp.filter(function (pt) { return rk.indexOf(fix6(pt[0]) + ',' + fix6(pt[1])) < 0; }).length;
  return { result: 'wrong', mistake: { tag: 'scatter-point', msg: miss + ' 個の点の位置が ちがうよ。目盛りを 読み直そう' } };
}
/* 図を選ぶ4択の まちがいの図を 自動で作る(コースの mistakes に 図のデータがあれば そちらを先に使う) */
function autoAlts(p, R) {
  const c = plotVal(p), out = [];
  if (p.type === 'boxplot') {
    const st = plotStep(p), add = function (d) { const v = c.map(function (x, i) { return fix6(x + d[i] * st); }); if (v.every(function (x, i) { return x >= p.axis[0] && x <= p.axis[1] && (i === 0 || x >= v[i - 1]); })) out.push(v); };
    [[0, 1, 0, 0, 0], [0, -1, 0, 0, 0], [0, 0, 0, 1, 0], [0, 0, 0, -1, 0], [0, 0, 1, 0, 0], [0, 0, -1, 0, 0], [0, 1, 0, -1, 0], [0, -1, 0, 1, 0], [0, 2, 0, 0, 0], [0, 0, 0, -2, 0], [0, 1, 1, 0, 0], [0, 0, -1, -1, 0]].forEach(add);
  } else if (p.type === 'hist') {
    const n = c.length; out.push([c[n - 1]].concat(c.slice(0, n - 1)), c.slice(1).concat([c[0]]), c.slice().reverse());
    for (let i = 0; i + 1 < n; i++) { if (c[i] !== c[i + 1]) { const v = c.slice(); v[i] = c[i + 1]; v[i + 1] = c[i]; out.push(v); } if (c[i] > 0 && c[i + 1] < histMax(p)) { const v = c.slice(); v[i]--; v[i + 1]++; out.push(v); } }
  } else {
    const inR = function (pts) { return pts.every(function (pt) { return scHitOn(p, pt); }); };
    [c.map(function (pt) { return [pt[1], pt[0]]; }), c.map(function (pt) { return [fix6(p.xr[0] + p.xr[1] - pt[0]), pt[1]]; }), c.map(function (pt) { return [pt[0], fix6(p.yr[0] + p.yr[1] - pt[1])]; }),
      c.map(function (pt) { return [fix6(p.xr[0] + p.xr[1] - pt[0]), fix6(p.yr[0] + p.yr[1] - pt[1])]; }), c.map(function (pt, i) { return i === 0 ? [pt[0], fix6(pt[1] + (pt[1] + p.yr[2] <= p.yr[1] ? p.yr[2] : -p.yr[2]))] : pt; })]
      .forEach(function (v) { if (inR(v) && new Set(ptKey(v).split(' ')).size === v.length) out.push(v); });
  }
  const seen = {}, res = [];
  R.shuffle(out).forEach(function (v) { const k = p.type === 'scatter' ? ptKey(v) : v.join(','); if (!seen[k] && !sameDraw(p, v, c)) { seen[k] = 1; res.push(v); } });
  return res;
}
function scHitOn(p, pt) {           // その点が 方眼の交点の上に あるか
  const i = (pt[0] - p.xr[0]) / p.xr[2], j = (pt[1] - p.yr[0]) / p.yr[2];
  return Math.abs(i - Math.round(i)) < 1e-9 && Math.abs(j - Math.round(j)) < 1e-9 && pt[0] >= p.xr[0] - 1e-9 && pt[0] <= p.xr[1] + 1e-9 && pt[1] >= p.yr[0] - 1e-9 && pt[1] <= p.yr[1] + 1e-9;
}
/* 図をかく問題を「図を選ぶ4択」に 作りかえる(作れなければ null) */
function asFigChoice(q, R) {
  const p = q.plot; if (!p) return null;
  const c = plotVal(p), seen = {}, wrong = [], kf = function (v) { return p.type === 'scatter' ? ptKey(v) : v.join(','); };
  (q.mistakes || []).forEach(function (m) { const v = m.v || m.freqs || m.pts; if (v && !sameDraw(p, v, c) && !seen[kf(v)] && wrong.length < 3) { seen[kf(v)] = 1; wrong.push({ fig: plotFig(p, v), tag: m.tag, msg: m.msg }); } });
  autoAlts(p, R).forEach(function (v) { if (!seen[kf(v)] && wrong.length < 3) { seen[kf(v)] = 1; wrong.push({ fig: plotFig(p, v), tag: 'fig-wrong', msg: 'その図は データと 合わないよ。値を 1つずつ 図と 照らし合わせよう' }); } });
  if (wrong.length < 3) return null;
  const q2 = Object.assign({}, q), items = [{ fig: plotFig(p, c), ok: true }].concat(wrong.map(function (w) { w.ok = false; return w; }));
  delete q2.plot;
  q2.text = q.text + '\n(正しい図を 1つ 選ぼう)'; q2.choice = R.shuffle(items); q2.input = 'choice'; q2.multi = false; q2.cols = p.type === 'boxplot' ? 1 : 2; q2.mistakes = []; q2.fromDraw = true;
  return q2;
}
/* 表(HTML)。mode: 'input' = 空欄を 入力できるマスにする / 'answer' = 正解を入れて表示 */
function tableBlanks(t) { const out = []; (t.rows || []).forEach(function (r) { r.forEach(function (c) { if (c && typeof c === 'object') out.push(String(c.a)); }); }); return out; }
function tableHTML(t, mode) {
  let k = 0;
  const row = function (r, head) {
    return '<tr>' + r.map(function (c) {
      if (c && typeof c === 'object') { const i = k++; return '<td class="tb">' + (mode === 'answer' ? '<b>' + mathHTML(answerMarkup(String(c.a))) + '</b>' : '<span class="blank" data-i="' + i + '"></span>') + '</td>'; }
      return (head ? '<th>' : '<td>') + mathHTML(String(c)) + (head ? '</th>' : '</td>');
    }).join('') + '</tr>';
  };
  return '<table class="tbl">' + (t.head ? row(t.head, true) : '') + t.rows.map(function (r) { return row(r, false); }).join('') + '</table>';
}

/* ===== 4. ダンジョン生成 ===== */
const T = { WALL: 0, FLOOR: 1, NEXT: 2, BACK: 3, CHEST: 4, BOSS: 5, SEAL: 6, HIDDEN: 7, WARP: 8 };
function isSolid(t) { return t === T.WALL || t === T.BOSS || t === T.SEAL; }
function bfs(grid, from) {
  const h = grid.length, w = grid[0].length, dist = grid.map(function (r) { return r.map(function () { return -1; }); });
  const q = [[from.x, from.y]]; dist[from.y][from.x] = 0;
  for (let k = 0; k < q.length; k++) {
    const x = q[k][0], y = q[k][1];
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (dv) {
      const nx = x + dv[0], ny = y + dv[1];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || dist[ny][nx] >= 0 || isSolid(grid[ny][nx])) return;
      dist[ny][nx] = dist[y][x] + 1; q.push([nx, ny]);
    });
  }
  return dist;
}
function tryGenFloor(seed, W, H) {
  const R = makeRng(seed), g = [];
  for (let y = 0; y < H; y++) { g.push([]); for (let x = 0; x < W; x++) g[y].push(T.WALL); }
  const cw = Math.floor(W / 3), ch = Math.floor(H / 3), rooms = [];
  let skipped = 0;
  for (let cy = 0; cy < 3; cy++) for (let cx = 0; cx < 3; cx++) {
    if (skipped < 3 && R.chance(0.2)) { skipped++; continue; }
    const rw = R.int(4, cw - 2), rh = R.int(3, ch - 2);
    const rx = cx * cw + R.int(1, cw - rw - 1), ry = cy * ch + R.int(1, ch - rh - 1);
    for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) g[y][x] = T.FLOOR;
    rooms.push({ x: rx, y: ry, w: rw, h: rh, cx: rx + (rw >> 1), cy: ry + (rh >> 1) });
  }
  if (rooms.length < 4) return null;
  function corridor(a, b) {
    let x = a.cx, y = a.cy;
    const hFirst = R.chance(0.5);
    function horiz() { while (x !== b.cx) { x += x < b.cx ? 1 : -1; if (g[y][x] === T.WALL) g[y][x] = T.FLOOR; } }
    function vert() { while (y !== b.cy) { y += y < b.cy ? 1 : -1; if (g[y][x] === T.WALL) g[y][x] = T.FLOOR; } }
    if (hFirst) { horiz(); vert(); } else { vert(); horiz(); }
  }
  const order = R.shuffle(rooms), linked = [order[0]];
  for (let i = 1; i < order.length; i++) {
    let best = linked[0], bd = 1e9;
    linked.forEach(function (r) { const d = Math.abs(r.cx - order[i].cx) + Math.abs(r.cy - order[i].cy); if (d < bd) { bd = d; best = r; } });
    corridor(order[i], best); linked.push(order[i]);
  }
  for (let k = R.int(1, 2); k > 0; k--) { const a = R.pick(rooms), b = R.pick(rooms); if (a !== b) corridor(a, b); }
  const startRoom = order[0], start = { x: startRoom.cx, y: startRoom.cy };
  const dist = bfs(g, start);
  let exitRoom = null, far = -1;
  rooms.forEach(function (r) { if (r !== startRoom && dist[r.cy][r.cx] > far) { far = dist[r.cy][r.cx]; exitRoom = r; } });
  if (!exitRoom || far < 0) return null;
  const exit = { x: exitRoom.cx, y: exitRoom.cy };
  g[start.y][start.x] = T.BACK; g[exit.y][exit.x] = T.NEXT;
  const chests = [], others = rooms.filter(function (r) { return r !== startRoom && r !== exitRoom; });
  const nChest = R.int(1, 2), pool = R.shuffle(others.length ? others : rooms);
  for (let k = 0; k < nChest && k < pool.length; k++) {
    const r = pool[k];
    for (let t = 0; t < 20; t++) {
      const x = r.x + R.int(0, r.w - 1), y = r.y + R.int(0, r.h - 1);
      if (g[y][x] === T.FLOOR) { g[y][x] = T.CHEST; chests.push({ x: x, y: y }); break; }
    }
  }
  if (!chests.length) return null;
  const d2 = bfs(g, start);
  if (d2[exit.y][exit.x] < 0 || chests.some(function (c) { return d2[c.y][c.x] < 0; })) return null;
  return { w: W, h: H, grid: g, start: start, exit: exit, chests: chests, steps: d2[exit.y][exit.x] };
}
/* どうしても作れなかったときの「安全な階」(大きな部屋が1つ) */
function safeFloor(W, H) {
  const g = [];
  for (let y = 0; y < H; y++) { g.push([]); for (let x = 0; x < W; x++) g[y].push(x >= 3 && x <= W - 4 && y >= 3 && y <= H - 4 ? T.FLOOR : T.WALL); }
  const start = { x: 4, y: H >> 1 }, exit = { x: W - 5, y: H >> 1 }, chest = { x: W >> 1, y: 4 };
  g[start.y][start.x] = T.BACK; g[exit.y][exit.x] = T.NEXT; g[chest.y][chest.x] = T.CHEST;
  return { w: W, h: H, grid: g, start: start, exit: exit, chests: [chest], steps: exit.x - start.x, safe: true };
}
/* 作り直しは最大 tries 回(既定 60)。それでもだめなら 安全な階を返す(止まらない・例外を出さない)。 */
function genFloor(seed, opt) {
  opt = opt || {};
  const W = opt.w || 27, H = opt.h || 21, tries = opt.tries === undefined ? 60 : opt.tries;
  for (let k = 0; k < tries; k++) {
    try { const f = tryGenFloor((seed + k * 7919) >>> 0, W, H); if (f) return f; } catch (e) { /* 次の種で作り直す */ }
  }
  return safeFloor(W, H);
}
function floorSeed(entrySeed, floor) { return (Math.imul(entrySeed | 0, 31) + floor * 1013904223 + 12345) >>> 0; }
/* ボス部屋(毎回同じ形)。H=隠し通路 B=ボス O=帰りの魔法陣 S=もどる階段 */
const BOSS_ROOM = [
  '#############', '######H######', '#####...#####', '###.......###', '###...B...###', '###.......###',
  '###.......###', '###...O...###', '####.....####', '######S######', '#############'];
function bossRoom(o) {
  o = o || {};
  const f = { w: 13, h: 11, grid: [], chests: [], boss: null, hidden: null };
  BOSS_ROOM.forEach(function (row, y) {
    f.grid.push(row.split('').map(function (c, x) {
      if (c === '.') return T.FLOOR;
      if (c === 'S') { f.start = { x: x, y: y }; return T.BACK; }
      if (c === 'B') { f.boss = { x: x, y: y }; return o.bossAlive ? T.BOSS : T.FLOOR; }
      if (c === 'O') { f.warp = { x: x, y: y }; return o.bossAlive ? T.FLOOR : T.WARP; }
      if (c === 'H') { f.hidden = { x: x, y: y }; return o.hasHidden ? (o.hiddenOpen ? T.HIDDEN : T.SEAL) : T.WALL; }
      return T.WALL;
    }));
  });
  f.exit = f.start;
  return f;
}

/* タップ移動の道探し(幅優先探索)。
 *   solid(x,y): 通れないマス   avoid(x,y): 階段など「通り道にはしたくない」マス(行き先としては可)
 *   もどり値 { path: 1歩ずつのマスの列(今いるマスは含まない), goal: 着くマス, adjacent: goal がタップしたマスのとなりか }
 *   タップしたマスに行けないときは、いちばん近い(同じ近さなら歩数が少ない)行けるマスを goal にする。 */
function findPath(w, h, solid, from, to, avoid) {
  const tx = Math.max(0, Math.min(w - 1, to.x)), ty = Math.max(0, Math.min(h - 1, to.y));
  function search(av) {
    const dist = new Int32Array(w * h).fill(-1), prev = new Int32Array(w * h).fill(-1), q = [from.y * w + from.x];
    dist[q[0]] = 0;
    for (let k = 0; k < q.length; k++) {
      const c = q[k], x = c % w, y = (c - x) / w;
      if (k > 0 && av && av(x, y)) continue;                 // さけたいマスには入れるが、そこから先へは進まない
      for (let d = 0; d < 4; d++) {
        const nx = x + [1, -1, 0, 0][d], ny = y + [0, 0, 1, -1][d];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || solid(nx, ny)) continue;
        const n = ny * w + nx;
        if (dist[n] < 0) { dist[n] = dist[c] + 1; prev[n] = c; q.push(n); }
      }
    }
    return { dist: dist, prev: prev };
  }
  let r = search(avoid), goal = -1;
  const t = ty * w + tx;
  if (!solid(tx, ty)) {
    if (r.dist[t] >= 0) goal = t;
    else if (avoid) { const r2 = search(null); if (r2.dist[t] >= 0) { r = r2; goal = t; } }
  }
  if (goal < 0) {
    let bm = 1e9, bd = 1e9;
    for (let c = 0; c < w * h; c++) {
      if (r.dist[c] < 0) continue;
      const x = c % w, y = (c - x) / w;
      if (c !== from.y * w + from.x && avoid && avoid(x, y)) continue;
      const m = Math.abs(x - tx) + Math.abs(y - ty);
      if (m < bm || (m === bm && r.dist[c] < bd)) { bm = m; bd = r.dist[c]; goal = c; }
    }
  }
  const path = [], s0 = from.y * w + from.x;
  let c = goal, guard = w * h;                       // たどる回数に上限(万一 道がつながっていなくても 止まらない)
  for (; c !== s0 && c >= 0 && guard > 0; c = r.prev[c], guard--) path.unshift({ x: c % w, y: Math.floor(c / w) });
  if (c !== s0) return { path: [], goal: { x: from.x, y: from.y }, adjacent: false };
  const gx = goal % w, gy = Math.floor(goal / w);
  return { path: path, goal: { x: gx, y: gy }, adjacent: Math.abs(gx - tx) + Math.abs(gy - ty) === 1 };
}

/* ===== 5. 強さ・レベルの計算 ===== */
const MOVE_MS = 280;   // ★移動の速さ: 1マス歩くのにかかる時間(ミリ秒)。小さくすると速くなる
/* ★敵の出現(2026-12 生徒アンケート「敵が出すぎ」を受けて): 草原は field 歩ごと。ダンジョンは dungeon 歩ごとで、
   1つの階で 出会う敵は floorFoes 体まで(その階の のこりの数を 画面に出す。ダンジョンを 出て 入り直すと もどる)。階に 入った直後は floorStart 歩。
   戦闘のあとも この間隔を そのまま使う(前は 戦闘のたびに 4〜9歩に もどっていた) */
const ENCOUNTER = { field: [10, 18], dungeon: [8, 14], floorStart: [6, 11], floorFoes: 3 };
/* ★ザコ(ボス以外)の 経験値・ゴールドの 倍率。出会う数を へらした分を おぎなう。
   「階段まで まっすぐ進み、草原では 戦わない」でも 各ボスの 目安レベルに 届くこと(tests/check.js の「出会う敵の数と レベル」で 調べる) */
const FOE_REWARD = 1.8;
/* ★まちがえたあとの 解説は、この時間(ミリ秒)が たつまで 閉じない */
const EXPLAIN_MIN_MS = 1500;
/* 計算用紙が いる ダンジョン(コースの paper: true)に はじめて 入ったときの 知らせ(先生の 決めた 文) */
const PAPER_MSG = 'ここからは 計算用紙を 用意しよう';
const JOBS = [
  { id: 'hero', name: '勇者', desc: 'バランスがよい。経験値が すこし多い(+5%)', xp: 1.05 },
  { id: 'warrior', name: '戦士', desc: 'HPが 高い', hp: 1.2 },
  { id: 'priest', name: '僧侶', desc: '戦闘のあとに HPが すこし回復する', regen: 0.1 },
  { id: 'mage', name: '魔法使い', desc: '「ひらめき」を 1回多く使える', hint: 1 },
  { id: 'monk', name: '武闘家', desc: '連続正解(コンボ)の ダメージ上乗せが大きい', combo: 0.15 },
  { id: 'jester', name: '遊び人', desc: 'ゴールドが 多くもらえる。ときどき ふざける', gold: 1.3, jest: true }
];
function jobOf(id) { return JOBS.find(function (j) { return j.id === id; }) || JOBS[0]; }
const rules = {
  needXp: function (lv) { return Math.round(6 + 4 * lv + lv * lv / 2); },            // Lv → Lv+1 に必要な経験値
  baseHp: function (lv) { return 20 + 6 * (lv - 1); },
  maxHp: function (lv, job) { return Math.floor(rules.baseHp(lv) * (jobOf(job).hp || 1)); },
  atk: function (lv) { return 5 + 2 * lv; },
  playerDamage: function (lv, combo, job) { return Math.round(rules.atk(lv) * (1 + Math.min(Math.max(combo - 1, 0), 10) * (jobOf(job).combo || 0.1))); },
  enemyMaxHp: function (E) { return Math.ceil(rules.atk(E.level) * (E.hp || 1)); },
  /* 目安レベルちょうどで不正解3〜4回、5低いと1〜2回で倒れる強さ */
  enemyDamage: function (E, lv) {
    const f = Math.max(0.4, Math.min(3, 1 + 0.12 * (E.level - lv)));
    return Math.max(1, Math.round(rules.baseHp(E.level) / 3.5 * (E.atk || 1) * f));
  },
  xpOf: function (E) { return E.xp || Math.round((4 + 3 * E.level) * (E.hp || 1) * (E.boss ? 1 : FOE_REWARD)); },
  goldOf: function (E) { return E.gold || Math.max(1, Math.round((3 + E.level) * (E.hp || 1) * (E.boss ? 1 : FOE_REWARD))); },
  levelCap: function (course, flags) { const c = course.levelCap || { base: 30 }; return (c.extendFlag && flags[c.extendFlag]) ? c.extended : c.base; }
};
function typeId(ref) { return typeof ref === 'string' ? ref : ref.type; }
/* 問題を1問つくる。ref は 'type-id' または { type:'type-id', opt:{…} } */
function buildQuestion(course, ref, R) {
  const id = typeId(ref), t = course.types[id];
  if (!t) throw new Error('問題の型がありません: ' + id);
  const q = t.gen(R, (typeof ref === 'object' && ref.opt) || {});
  q.type = id;
  q.text = q.text || 'つぎの値を求めよ。';
  q.keys = q.keys || []; q.mistakes = q.mistakes || []; q.explain = q.explain || [];
  q.hint = q.hint || '使う公式を 思い出そう';
  /* 入力の種類: choices → 選ぶ(毎回 並べ替える)/ order → 並べ替え / sol → 不等式 / それ以外 → 空欄 */
  if (Array.isArray(q.choices)) {
    const items = q.choices.map(function (c) { return typeof c === 'string' ? { text: c } : Object.assign({}, c); });
    if (!items.some(function (c) { return c.ok; }) && items.length) items[0].ok = true;          // ok の印がなければ 1つ目が正解
    items.forEach(function (c) { c.ok = !!c.ok; });
    q.multi = !!q.multi || items.filter(function (c) { return c.ok; }).length > 1;
    q.choice = R.shuffle(items); q.input = 'choice';
  } else if (Array.isArray(q.order)) {
    let perm = q.order.map(function (_, i) { return i; });
    for (let k = 0; k < 20 && perm.every(function (x, i) { return x === i; }) && perm.length > 1; k++) perm = R.shuffle(perm);
    if (perm.length > 1 && perm.every(function (x, i) { return x === i; })) perm.push(perm.shift());       // どうしても そろってしまうときは 1つ ずらす
    q.orderShow = perm; q.input = 'order';                                                           // orderShow[画面の位置] = もとの番号
  } else if (q.sol) q.input = 'ineq';
  else if (q.plot) q.input = q.plot.type;                    // boxplot / hist / scatter(図をかく)
  else if (q.table) { q.input = 'table'; q.answers = tableBlanks(q.table); }      // 表の空欄(答えは 表の { a: … } から 集める)
  else q.input = 'form';
  return q;
}
/* 問題が 画面に出せる形か調べる。だめなら理由の文字列、よければ null */
function checkQuestion(q) {
  if (!q) return '問題がない';
  const kind = q.input || 'form';
  try {
    if (countBlanks(q.text) || countBlanks(q.expr || '') || countBlanks(q.hint)) return '問題文・式・ヒントに □ がある(□ は form だけ)';
    if (kind === 'form') {
      if (typeof q.form !== 'string') return 'form がない';
      const n = countBlanks(q.form);
      if (n < 1 || !Array.isArray(q.answers) || q.answers.length !== n) return '空欄の数と 答えの数が 合わない';
      if (!q.answers.every(function (a) { return parseValue(a); })) return '答えの書き方が 正しくない';
      mathHTML(q.form, true);
      for (let i = 0; i < q.mistakes.length; i++) if (!Array.isArray(q.mistakes[i].answers) || q.mistakes[i].answers.length !== n) return '誤答の answers の数が 合わない';
    } else if (kind === 'choice') {
      const it = q.choice;
      if (!Array.isArray(it) || it.length < 2 || it.length > CNUM.length) return '選択肢は 2〜12 個';
      if (!it.every(function (c) { return c && ((typeof c.text === 'string' && c.text.length) || c.fig); })) return '選択肢の文(または 図)が ない';
      if (new Set(it.map(function (c) { return (c.text || '') + (c.fig ? JSON.stringify(c.fig) : ''); })).size !== it.length) return '同じ選択肢が ある';
      if (!it.some(function (c) { return c.ok; }) || it.every(function (c) { return c.ok; })) return '正解と 不正解の選択肢が それぞれ 1つ以上 必要';
      it.forEach(function (c) { if (c.text) mathHTML(c.text); if (c.fig) figureSVG(c.fig); if (c.msg) mathHTML(c.msg); });
    } else if (kind === 'order') {
      const n = Array.isArray(q.order) ? q.order.length : 0;
      if (n < 3 || n > KANA.length) return '並べ替えは 3〜8 個';
      if (!q.order.every(function (x) { return typeof x === 'string' && x.length; }) || new Set(q.order).size !== n) return '並べ替えの文が 空か 重なっている';
      if (!Array.isArray(q.orderShow) || q.orderShow.slice().sort().join() !== q.order.map(function (_, i) { return i; }).join() || q.orderShow.every(function (x, i) { return x === i; })) return '並べ替えの 表示順が おかしい';
      q.order.forEach(function (x) { mathHTML(x); });
      for (let i = 0; i < q.mistakes.length; i++) { const o = q.mistakes[i].order; if (!Array.isArray(o) || o.slice().sort().join() !== q.orderShow.slice().sort().join()) return '誤答の order が おかしい'; }
    } else if (kind === 'ineq') {
      const sl = q.sol, n = SHAPES[sl.kind];
      if (n === undefined) return '不等式の形が ちがう: ' + sl.kind;
      const vals = [sl.a, sl.b].slice(0, n).map(function (x) { return typeof x === 'string' ? parseValue(x) : null; });
      if (!vals.every(function (x) { return x && !x.sym && !x.pm; })) return '不等式の答えの値が 正しくない(± は 使えない)';
      if (vals.some(function (x) { return x.letter && !(q.letters && isFinite(q.letters[x.letter])); })) return '文字で答える不等式には letters(検算用の数値)が必要';
      if (n === 2 && !(solNum(sl.a, q.letters) < solNum(sl.b, q.letters))) return '不等式の答えは a < b の順に書く';
      if (q.shapes && (q.shapes.indexOf(sl.kind) < 0 || !q.shapes.every(function (k) { return SHAPES[k] !== undefined; }))) return 'shapes に 正解の形が ない';
      for (let i = 0; i < q.mistakes.length; i++) if (!q.mistakes[i].sol || SHAPES[q.mistakes[i].sol.kind] === undefined) return '誤答の sol が おかしい';
    } else if (kind === 'table') {
      const t = q.table;
      if (!t || !Array.isArray(t.rows) || !t.rows.length) return '表の rows がない';
      const w = (t.head || t.rows[0]).length;
      if (w < 1 || w > 7 || !t.rows.every(function (r) { return Array.isArray(r) && r.length === w; })) return '表の列の数が そろっていない(7列まで)';
      if (!Array.isArray(q.answers) || q.answers.length < 1 || q.answers.length > 12) return '表の空欄は 1〜12 個';
      if (!q.answers.every(function (a) { const v = parseValue(a); return v && !v.sym; })) return '表の空欄の答えの書き方が 正しくない';
      tableHTML(t, 'input'); tableHTML(t, 'answer');
      for (let i = 0; i < q.mistakes.length; i++) if (!Array.isArray(q.mistakes[i].answers) || q.mistakes[i].answers.length !== q.answers.length) return '誤答の answers の数が 合わない';
    } else if (kind === 'boxplot' || kind === 'hist' || kind === 'scatter') {
      const pl = q.plot, isNum = function (x) { return typeof x === 'number' && isFinite(x); };
      if (!pl || pl.type !== kind) return 'plot の種類が ちがう';
      if (kind === 'boxplot') {
        const st = plotStep(pl);
        if (!Array.isArray(pl.axis) || !pl.axis.every(isNum) || !(pl.axis[1] > pl.axis[0]) || !(pl.axis[2] > 0) || !(st > 0)) return '箱ひげ図の axis・step が 正しくない';
        if ((pl.axis[1] - pl.axis[0]) / st > 60) return '箱ひげ図の 置ける位置が 多すぎる(60 以下に)';
        if (!Array.isArray(pl.v) || pl.v.length !== 5 || !pl.v.every(isNum) || !pl.v.every(function (x, i) { return i === 0 || x >= pl.v[i - 1]; })) return '箱ひげ図の v は [最小, Q1, 中央, Q3, 最大] の順';
        if (!pl.v.every(function (x) { return Math.abs(boxHit(pl, boxX(pl, x)) - x) < 1e-9; })) return '箱ひげ図の値が 置ける位置(step の倍数・axis の中)に ない';
      } else if (kind === 'hist') {
        if (!Array.isArray(pl.freqs) || pl.freqs.length < 2 || pl.freqs.length > 8 || !pl.freqs.every(function (x) { return Number.isInteger(x) && x >= 0; })) return 'ヒストグラムの freqs は 0 以上の整数を 2〜8 個';
        if (!(histMax(pl) <= 20) || Math.max.apply(null, pl.freqs) > histMax(pl) || !pl.freqs.some(function (x) { return x > 0; })) return 'ヒストグラムの max が 合わない(度数の最大以上・20 以下)';
        if (!isNum(pl.start) || !(pl.width > 0)) return 'ヒストグラムの start・width が 正しくない';
      } else {
        const okR = function (r) { return Array.isArray(r) && r.every(isNum) && r[1] > r[0] && r[2] > 0 && Math.abs((r[1] - r[0]) / r[2] - Math.round((r[1] - r[0]) / r[2])) < 1e-9 && (r[1] - r[0]) / r[2] <= 10; };
        if (!okR(pl.xr) || !okR(pl.yr)) return '散布図の xr・yr が 正しくない(方眼は たて横とも 10 マスまで)';
        if (!Array.isArray(pl.pts) || pl.pts.length < 1 || pl.pts.length > 15 || !pl.pts.every(function (pt) { return Array.isArray(pt) && pt.length === 2 && scHitOn(pl, pt); })) return '散布図の点が 方眼の交点に ない(1〜15 個)';
        if (new Set(ptKey(pl.pts).split(' ')).size !== pl.pts.length) return '散布図に 同じ点が 2つ ある';
      }
      drawSVG(pl, kind === 'boxplot' ? [null, null, null, null, null] : kind === 'hist' ? pl.freqs.map(function () { return 0; }) : [], 0); drawSVG(pl, plotVal(pl), 0);
      for (let i = 0; i < q.mistakes.length; i++) { const mv = q.mistakes[i].v || q.mistakes[i].freqs || q.mistakes[i].pts; if (!Array.isArray(mv)) return '誤答に 図のデータ(v・freqs・pts)が ない'; figureSVG(plotFig(pl, mv)); }
    } else return '入力の種類が ちがう: ' + kind;
    mathHTML(q.text); if (q.expr !== undefined) mathHTML(q.expr); mathHTML(q.hint); mathHTML(answerText(q));
    if (q.fig) figureSVG(q.fig);
    const af = answerFig(q); if (af) figureSVG(af);
    if (q.exTable !== undefined) {                      // 解説の表(数だけの表。空欄は 使わない)
      const t = q.exTable;
      if (!t || !Array.isArray(t.rows) || !t.rows.length) return '解説の表(exTable)の rows がない';
      const w = (t.head || t.rows[0]).length;
      if (w < 1 || w > 10 || !t.rows.every(function (r) { return Array.isArray(r) && r.length === w && r.every(function (c) { return typeof c === 'string' || typeof c === 'number'; }); })) return '解説の表(exTable)の列の数が そろっていないか、文字・数 以外が ある(10列まで)';
      tableHTML(t, 'answer');
    }
    q.explain.forEach(function (l) { mathHTML(l); });
    q.mistakes.forEach(function (m) { mathHTML(m.msg); });
    if (q.partialMsg !== undefined) { if (typeof q.partialMsg !== 'string' || !q.partialMsg || kind !== 'form' || q.answers.length < 2) return 'partialMsg は 空欄が 2つ以上の 空欄の形の問題に、文で 書く'; mathHTML(q.partialMsg); }
  } catch (e) { return e.message; }
  return null;
}
/* 戦闘用: 問題を安全に作る。first の型で 最大 4 回、だめなら 同じ敵のほかの型で 作り直す。
   全部だめなら null(戦闘は 敵が立ち去って 終わる)。例外は外に出さない。 */
function safeQuestion(course, refs, first, seedFn) {
  const order = [first].concat((refs || []).filter(function (r) { return r !== first; }));
  for (let i = 0; i < order.length; i++) {
    for (let k = 0; k < 4; k++) {
      try { const q = buildQuestion(course, order[i], makeRng(seedFn())); if (!checkQuestion(q)) return q; } catch (e) { /* 作り直す */ }
    }
  }
  return null;
}
/* 戦闘の 次の 1問。pick() が 返す 型で 作る。コースに noRepeat: true が あれば、直前の 問題(last = REVENGE.sig の しるし。前の 戦闘の さいごの 問題も)と 数字まで 同じ 問題を さけて 作り直す(30回まで) */
function freshQuestion(course, refs, pick, seedFn, last) {
  let q = safeQuestion(course, refs, pick(), seedFn);
  for (let k = 0; course.noRepeat && last && q && k < 30 && REVENGE.sig(q) === last; k++) q = safeQuestion(course, refs, pick(), seedFn) || q;
  return q;
}
/* 重い問題(計算用紙で 3手 以上)を 同じ 戦闘で 3問 続けて 出さない(2026-12-24 先生の指示)。
   コースの heavy: ['quad', 'quad{"exam":1}'](型の ID、opt が あれば うしろに JSON)に 書いた 型だけ。書かない コースでは 何も しない。
   run = この 戦闘で 重い問題が 何問 続いているか。敵の 型が 全部 重い ときは 止めようが ないので、コースでは 軽い型を 1つは 入れる(テストが 調べる) */
const HEAVY = {
  MAX: 2,
  key: function (ref) { return typeId(ref) + (typeof ref === 'object' && ref.opt ? JSON.stringify(ref.opt) : ''); },
  is: function (course, ref) { return (course.heavy || []).indexOf(HEAVY.key(ref)) >= 0; },
  /* つぎに 出してよい 型の 一覧 */
  list: function (course, list, run) {
    if (run < HEAVY.MAX || !course.heavy) return list;
    const l = list.filter(function (r) { return !HEAVY.is(course, r); });
    return l.length ? l : list;
  }
};
/* 敵の 型の 一覧から 1つ 選ぶ。まちがえた型(review)は 出やすく、直前と 同じ型(last)は 出にくく。rnd は 0 以上 1 未満 */
function pickRef(course, all, review, last, run, rnd) {
  const list = HEAVY.list(course, all, run), ws = list.map(function (r) {
    const id = typeId(r);
    let w = 1 + 2 * Math.min(2, review.filter(function (x) { return x === id; }).length);
    if (list.length > 1 && id === last) w *= 0.4;
    return w;
  });
  let x = rnd * ws.reduce(function (a, c) { return a + c; }, 0);
  for (let i = 0; i < list.length; i++) { x -= ws[i]; if (x <= 0) return list[i]; }
  return list[list.length - 1];
}
/* 分野(敵の fields: [['型ID', …], ['型ID', …], …]。書き方は docs/course-format.md)。戦闘の はじめに、どの 分野からも 1問ずつ 出す。
   まだ 出ていない 分野の 中から くじで 1つ 選び、その 分野の 型から pickRef で 1つ。全部 出た あとは types 全体から。書かない 敵と、変身した あと(phase2)は 今までどおり。
   out = この 戦闘で もう 出た 分野の 番号の 一覧 */
const FIELDS = {
  /* 型の 分野の 番号。どの 分野にも ない 型(前の 戦闘から 持ちこした リベンジなど)は -1 */
  of: function (E, ref) { const k = HEAVY.key(ref); return (E.fields || []).findIndex(function (f) { return f.some(function (r) { return HEAVY.key(r) === k; }); }); },
  /* つぎの 1問を 選ぶ 型の 一覧。重い問題が 続いて 重い型を 出せない ときは、軽い型の ある 分野だけから 選ぶ */
  list: function (course, E, all, out, run, rnd) {
    if (!E.fields) return all;
    const left = E.fields.map(function (_, i) { return all.filter(function (r) { return FIELDS.of(E, r) === i; }); }).filter(function (l, i) {
      return out.indexOf(i) < 0 && l.length && (run < HEAVY.MAX || l.some(function (r) { return !HEAVY.is(course, r); }));
    });
    return left.length ? left[Math.floor(rnd() * left.length)] : all;
  }
};
/* 同じ 型ばかり 続かない ように する(2027-01 先生の 指示)。場所(ダンジョンの 階・草むら・修行)ごとに、出た 型と 回数を おぼえる。ボスと にがて特訓では 使わない。
   先に 型を くじで 選び、その 型を 持つ 敵を 出す。選ぶ 順: 直前と ちがう 型 → 出た 回数が 少ない 型(まだ 出て いない 型は 0)→ 1問目に なった 回数が 少ない 型(2問目からは 多い 型。つぎの 戦いの 1問目に 取って おく)→ にがてな 型ほど 出やすい くじ。
   K = { c: { 型の しるし: 出た 回数 }, f: { 型の しるし: 1問目に なった 回数 }, l: さいごに 出た 型の しるし }。ダンジョンの 階の 分は 記録 S.dun.kata[階] に 入り、ダンジョンを 出ると 消える。草むらと 修行の 分は ページを 開いて いる 間だけ。
   E = 場所の 敵と 型の 組 [{ eid: 敵, n: 階, ref: 型, key: 型の しるし }] */
const KATA = {
  /* 入れ物 box の 名前 k の K。ない・こわれて いる ときは 空から */
  of: function (box, k) {
    const obj = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); }, own = Object.prototype.hasOwnProperty.call(box, k), K = own && obj(box[k]) ? box[k] : (box[k] = {});
    if (!obj(K.c)) K.c = {}; if (!obj(K.f)) K.f = {}; if (typeof K.l !== 'string') K.l = ''; return K;
  },
  num: function (o, k) { const v = Object.prototype.hasOwnProperty.call(o, k) ? o[k] : 0; return typeof v === 'number' && v > 0 && isFinite(v) ? v : 0; },
  /* foes: [{ eid, n, types: その 階だけの 型(なければ 敵の types)}]。ない 敵・ない 型は とばす */
  list: function (course, foes) {
    const out = [];
    foes.forEach(function (f) { const E = course.enemies[f.eid]; if (E) (f.types || E.types || []).forEach(function (r) { if (course.types[typeId(r)]) out.push({ eid: f.eid, n: f.n, ref: r, key: HEAVY.key(r) }); }); });
    return out;
  },
  /* refs の 中から 1つ。run: 重い 問題が 続いた 数、mae: 1問目 */
  pick: function (course, K, refs, review, run, rnd, mae) {
    const seen = {}; let l = HEAVY.list(course, refs, run).filter(function (r) { const k = HEAVY.key(r); return seen[k] ? false : (seen[k] = true); });
    const yet = l.filter(function (r) { return HEAVY.key(r) !== K.l; }); if (yet.length) l = yet;
    [[K.c, 1], [K.f, mae ? 1 : -1]].forEach(function (o) { const v = function (r) { return o[1] * KATA.num(o[0], HEAVY.key(r)); }, min = Math.min.apply(null, l.map(v)); l = l.filter(function (r) { return v(r) === min; }); });
    return pickRef(course, l, review, null, 0, rnd());
  },
  /* つぎの 敵と 1問目の 型。{ eid, n, K, first: 1問目の 型, more: 同じ 階の 全部の 型(型が 1つの 敵の 2問目から)}。出せる 敵が いなければ null */
  draw: function (course, K, E, review, rnd) {
    if (!E.length) return null;
    const first = KATA.pick(course, K, E.map(function (e) { return e.ref; }), review, 0, rnd, true), k = HEAVY.key(first), l = E.filter(function (e) { return e.key === k; }), e = l[Math.min(l.length - 1, Math.floor(rnd() * l.length))];
    return { eid: e.eid, n: e.n, K: K, first: e.ref, more: E.filter(function (x) { return x.n === e.n; }).map(function (x) { return x.ref; }) };
  },
  /* 敵 E が この 戦いで 出せる 型。型が 1つだけの 敵は、同じ 階の ほかの 敵の 型も 使う */
  refs: function (E, jun) { return jun && E.types.length === 1 ? E.types.concat(jun.more.filter(function (r) { return r !== E.types[0]; })) : E.types; },
  /* 型が 画面に 出た(リベンジ問題も 数える)*/
  shown: function (jun, ref) { const K = jun.K, k = HEAVY.key(ref); K.c[k] = KATA.num(K.c, k) + 1; if (!jun.kai) K.f[k] = KATA.num(K.f, k) + 1; K.l = k; jun.kai = (jun.kai || 0) + 1; }      // kai: この 戦いで 出た 問題の 数
};
/* 戦闘の 次の 1問の 決め方(画面は battle)。b = 戦闘の ようす { phase, lastType, heavy, retry, out, jun: 同じ 型ばかり 続かない しくみ(KATA.draw の もどり値。ない 戦いも ある)}、rnd は 0 以上 1 未満を 返す 関数 */
const NEXTQ = {
  /* まちがえた 次の問題は、同じ型で 数字を 変えて もう一度 = リベンジ問題(b.retry。変身して 型の一覧が 変わったときは ふつうに 選ぶ)。
     前の 戦闘から 持ちこした ときは、敵の 型の 一覧に なくても 1問目に 出す。もどり値の q が null なら 問題を 作れなかった */
  make: function (course, E, b, review, last, rnd) {
    const second = b.phase === 2 && !!E.phase2, jun = second ? null : b.jun, tlist = second ? E.phase2.types : KATA.refs(E, jun);
    /* 重い問題が 2問 続いた あとの リベンジ問題も 重い ときは、軽い問題を 1問 はさむ(hold = あとに まわした リベンジ)。その前に 戦闘が 終われば、いつもどおり 次の 戦闘に 持ちこす */
    const hold = b.retry && HEAVY.is(course, b.retry.ref) && HEAVY.list(course, tlist, b.heavy) !== tlist ? b.retry : null; if (hold) b.retry = null;
    const again = !!b.retry && (b.retry.carried || tlist.indexOf(b.retry.ref) >= 0);
    const seedFn = function () { return Math.floor(rnd() * 4294967296); };
    const pick = function () {
      if (jun && !jun.kai && jun.first) return jun.first;      // この 戦いの 1問目: 敵を 決めた ときの 型
      if (jun) return KATA.pick(course, jun.K, FIELDS.list(course, E, tlist, b.out, b.heavy, rnd), review, b.heavy, rnd);
      return pickRef(course, second ? tlist : FIELDS.list(course, E, tlist, b.out, b.heavy, rnd), review, b.lastType, b.heavy, rnd());
    };
    let picked = null, q = freshQuestion(course, tlist, function () { return (picked = again ? b.retry.ref : pick()); }, seedFn, last);
    for (let k = 0; again && q && k < 6 && REVENGE.sig(q) === b.retry.sig; k++) q = safeQuestion(course, tlist, b.retry.ref, seedFn) || q;      // 同じ数字は さける
    const same = q && typeId(picked) === q.type;
    return { q: q, hold: hold, sig: q ? REVENGE.sig(q) : '',      // sig は「図を 選ぶ 4択」に 変える前の しるし
      rv: again && q && q.type === typeId(b.retry.ref) ? b.retry : null,      // rv: この問題が リベンジ問題の とき
      ref: !q ? null : same ? picked : tlist.find(function (r) { return typeId(r) === q.type; }) || q.type };      // 出した 型(opt も)。同じ型を opt ちがいで 2つ 持つ 敵でも、出した ほうを おぼえる
  },
  /* 問題が 画面に 出た: 重い問題の 続いた 数と、出た 分野を おぼえる(問題を 作れずに 別の 型に なった ときも、出た 型で 数える) */
  shown: function (course, E, b, n) {
    b.heavy = HEAVY.is(course, n.ref) ? b.heavy + 1 : 0; b.lastType = n.q.type; if (b.jun) KATA.shown(b.jun, n.ref);
    const f = b.phase === 2 && E.phase2 ? -1 : FIELDS.of(E, n.ref); if (f >= 0 && b.out.indexOf(f) < 0) b.out.push(f);
  }
};
/* コースの 全部の 問題の 出し方: 型(opt なし)と、敵が 使う opt つきの 型 */
function allRefs(course) {
  const out = Object.keys(course.types), seen = {};
  Object.keys(course.enemies).forEach(function (id) { const E = course.enemies[id]; E.types.concat(E.phase2 ? E.phase2.types : []).forEach(function (r) { const k = HEAVY.key(r); if (typeof r === 'object' && r.opt && !seen[k]) { seen[k] = 1; out.push(r); } }); });
  return out;
}
/* リベンジ(2026-12 先生の承認ずみ): まちがえた 次は 同じ型の 数字ちがいを「リベンジ問題」として 出し、正解したら その 1問ぶんの 経験値の 半分を 上乗せする。
   その戦闘で 答えられなかった(負けた・にげた・ゲームを 閉じた)ときは、次の 戦闘の 1問目に 敵に 関係なく 1回だけ 持ちこす(セーブの S.revenge)。
   持ちこした 問題が 画面に 出たら S.revenge は 消す(まちがえても・にげても・閉じても、もう 持ちこさない。にがて特訓の 記録 = stats.types と review には 残る)。
   にがて特訓は 演出だけ(上乗せなし・S.revenge は さわらない)。rv = 出す リベンジ { ref: 型, sig: まちがえた問題の しるし, carried: 持ちこし } */
const REVENGE = {
  sig: function (q) { let h = 2166136261; const t = qSig(q); for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); },
  /* セーブの 値を 読み直す。古い セーブ(項目が ない)・こわれた 値は null(持ちこしなし) */
  clean: function (v) {
    if (!v || typeof v !== 'object' || typeof v.t !== 'string' || !v.t) return null;
    const o = { t: v.t, s: typeof v.s === 'string' ? v.s : '' };
    if (v.o && typeof v.o === 'object' && !Array.isArray(v.o)) o.o = v.o;
    return o;
  },
  /* 持ちこした 型を コースの 敵の 型の 一覧から さがす(いちども 使われていない 型・なくなった 型は null) */
  ref: function (course, v) {
    v = REVENGE.clean(v); if (!v) return null;
    const refs = [], js = JSON.stringify(v.o || null);
    Object.keys(course.enemies).forEach(function (id) { const E = course.enemies[id]; refs.push.apply(refs, E.types.concat(E.phase2 ? E.phase2.types : [])); });
    const hit = refs.filter(function (r) { return typeId(r) === v.t; });
    return hit.filter(function (r) { return JSON.stringify((typeof r === 'object' && r.opt) || null) === js; })[0] || hit[0] || null;
  },
  /* 戦闘の はじめ: 持ちこしが あれば 1問目に 出す rv(なければ null)。読めない 持ちこしは 消す */
  begin: function (course, S, training) {
    if (training || !S.revenge) return null;
    const ref = REVENGE.ref(course, S.revenge); if (!ref) { S.revenge = null; return null; }
    return { ref: ref, sig: S.revenge.s, carried: true };
  },
  /* まちがえた: 次に 出す rv を 返す。持ちこした 問題なら null(2問目からは いつもの 敵の 問題)。training でなければ 次の 戦闘への 持ちこしも 用意する */
  wrong: function (S, rv, ref, sig, training) {
    if (rv && rv.carried) return null;
    if (!training) { S.revenge = { t: typeId(ref), s: sig }; if (typeof ref === 'object' && ref.opt) S.revenge.o = ref.opt; }
    return { ref: ref, sig: sig, carried: false };
  },
  /* 正解した: リベンジ成功なら true(持ちこしは もう いらない) */
  right: function (S, rv, training) { if (!rv) return false; if (!training) S.revenge = null; return true; },
  /* 上乗せする 経験値。base: その 戦闘の 経験値、n: リベンジ成功の 回数、rights: その 戦闘で 正解した 数。
     1問ぶん = 経験値 ÷ 敵の hp(1 より 小さい 敵は 1)の 半分。わざと まちがえても 1問あたりで 得にならないよう、実際に 正解した 数で 割った 1問ぶんを こえない(レベルが 低くて 何問も かかるときだけ 効く) */
  xp: function (base, E, n, rights) { return n > 0 ? Math.min(Math.round(n * base / Math.max(1, E.hp || 1) / 2), Math.floor(n * base / Math.max(1, rights))) : 0; }
};
/* おとも(2026-12 先生の承認ずみ): 勝った ザコが ついてきて、1体が 主人公の 後ろを 歩き、1回の 戦闘で 1度だけ 自動で 助ける(にがて特訓では 働かない)。
   コースの otomo: { 敵ID: 'hiso' | 'tate' | 'teate' }。並び順は 記録のことばに 入るので、公開したあとは 変えない(足すときは 末尾。31 体まで)。
   セーブの S.otomo = { cur: 連れている 敵ID, dex: { 敵ID: 1 }(おとも図鑑), wins: { 敵ID: 勝った数 }(まだ 仲間でない 敵だけ), first: 1体目に 出会うまでに 勝った数 } */
const OTOMO = {
  EFFECTS: {
    hiso: { name: 'ひそひそ', desc: 'リベンジ問題で、解説の 1行目か ヒントを 教えてくれる' },
    tate: { name: 'たて', desc: 'まちがえたとき、反撃を 半分にする' },
    teate: { name: 'てあて', desc: 'リベンジに 成功すると、HPが 少し 回復する' }
  },
  /* ★なりやすさ [1回 勝つごとの 割合, 同じ敵に この回数 勝つと かならず]。1体目は 敵が 何でも FIRST 勝目までに かならず */
  RATE: { field: [0.4, 3], dungeon: [0.25, 5], castle: [0.2, 5] }, FIRST: 3, HEAL: 0.1, MAX: 31,
  own: function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); },
  /* おともに なれる 敵(図鑑の 並び順 = 記録のことばの 番号) */
  list: function (course) { const t = course.otomo || {}; return Object.keys(t).filter(function (id) { return OTOMO.own(course.enemies, id) && !course.enemies[id].boss && OTOMO.EFFECTS[t[id]]; }); },
  is: function (course, id) { return typeof id === 'string' && OTOMO.list(course).indexOf(id) >= 0; },
  /* 敵の いる場所: 草原 → 入る条件も extra も ない ダンジョン → 魔王の城・隠し(なりやすい ほうを 使う) */
  place: function (course, id) {
    if (Object.keys(course.zones || {}).some(function (z) { return course.zones[z].enemies.indexOf(id) >= 0; })) return 'field';
    return Object.keys(course.dungeons).some(function (d) { const D = course.dungeons[d]; return !D.need && !D.extra && D.floors.some(function (f) { return f.enemies.indexOf(id) >= 0; }); }) ? 'dungeon' : 'castle';
  },
  /* セーブの 値を 読み直す。古い セーブ(項目が ない)・こわれた 値は 「おともなし」から */
  clean: function (v) {
    const o = { cur: null, dex: {}, wins: {}, first: 0 }, obj = function (x) { return x && typeof x === 'object' && !Array.isArray(x); };
    if (!obj(v)) return o;
    if (obj(v.dex)) Object.keys(v.dex).forEach(function (k) { if (/^\w+$/.test(k) && k !== '__proto__' && v.dex[k]) o.dex[k] = 1; });
    if (obj(v.wins)) Object.keys(v.wins).forEach(function (k) { if (/^\w+$/.test(k) && k !== '__proto__' && Number.isInteger(v.wins[k]) && v.wins[k] > 0 && !OTOMO.own(o.dex, k)) o.wins[k] = Math.min(99, v.wins[k]); });
    if (Number.isInteger(v.first) && v.first > 0) o.first = Math.min(99, v.first);
    if (typeof v.cur === 'string' && OTOMO.own(o.dex, v.cur)) o.cur = v.cur;
    return o;
  },
  /* 図鑑に いる おとも(コースに いない ID は 数えない) */
  met: function (course, S) { return OTOMO.list(course).filter(function (id) { return S.otomo && OTOMO.own(S.otomo.dex, id); }); },
  /* 連れている おともの 敵ID(いなければ null) */
  cur: function (course, S) { const id = S.otomo && S.otomo.cur; return OTOMO.is(course, id) && OTOMO.own(S.otomo.dex, id) ? id : null; },
  /* ザコに 勝った: 仲間に なるなら true(rnd は 0 以上 1 未満の 乱数)。図鑑に いる 敵・ボス・特訓の まとは ならない */
  win: function (course, S, id, rnd) {
    if (!OTOMO.is(course, id)) return false;
    const o = S.otomo, none = !OTOMO.met(course, S).length;
    if (OTOMO.own(o.dex, id)) return false;
    const n = o.wins[id] = (OTOMO.own(o.wins, id) ? o.wins[id] : 0) + 1, r = OTOMO.RATE[OTOMO.place(course, id)];
    if (none) o.first++;
    if (!(rnd < r[0] || n >= r[1] || (none && o.first >= OTOMO.FIRST))) return false;
    OTOMO.add(course, S, id); return true;
  },
  /* 記録のことばの 番号(0 = いない、1〜31 = list の 並び順) */
  no: function (course, S) { return OTOMO.list(course).slice(0, OTOMO.MAX).indexOf(OTOMO.cur(course, S)) + 1; },
  /* 図鑑に 入れる。だれも 連れていなければ いっしょに 歩く */
  add: function (course, S, id) { if (!OTOMO.is(course, id)) return; S.otomo.dex[id] = 1; delete S.otomo.wins[id]; if (!OTOMO.cur(course, S)) S.otomo.cur = id; },
  /* 戦闘の はじめ: 助けの ようす { id, kind, used }(おともが いない・特訓は null) */
  begin: function (course, S, training) { const id = training ? null : OTOMO.cur(course, S); return id ? { id: id, kind: course.otomo[id], used: false } : null; },
  /* 助けを 使う: 種類が 合い、まだ 使っていなければ true(1回の 戦闘で 1度だけ) */
  use: function (h, kind) { if (!h || h.used || h.kind !== kind) return false; h.used = true; return true; },
  /* てあての 回復量(最大HP の 10%。へっている ぶんまで) */
  heal: function (hp, max) { return Math.max(0, Math.min(max - hp, Math.max(1, Math.round(max * OTOMO.HEAL)))); },
  /* 文の 中に 出てくる 数(符号は 見ない)の 一覧。数・√・分数・累乗・かけた形(3√2 など)・角度(° は 弧度法も)*/
  nums: function (text) {
    const out = [], add = function (v) { if (isFinite(v)) out.push(Math.abs(v)); };
    /* nodes を 左から 読み、ぜんぶで 1つの 数なら その値、そうでなければ NaN */
    function seq(nodes) {
      let cur = null, last = null, terms = 0, junk = false;                       // cur: いま つながっている 積、last: その 最後の 数(累乗の 底)
      const mul = function (v) { if (!isFinite(v)) { cur = last = null; junk = true; return; } add(v); if (cur === null) { cur = v; terms++; } else { cur *= v; add(cur); } last = v; };
      nodes.forEach(function (n) {
        if (n.t === 'text') (n.v.match(/\d+(?:\.\d+)?|π|°|[^\dπ°]/g) || []).forEach(function (c) {
          if (/^\d/.test(c)) mul(parseFloat(c)); else if (c === 'π') mul(Math.PI); else if (c === '°') { if (cur !== null) add(cur * Math.PI / 180); }
          else { if (!/\s/.test(c) && !(c === '-' && terms === 0 && !junk)) junk = true; cur = last = null; }
        });
        else if (n.t === 'grp') mul(seq(n.c));
        else if (n.t === 'root') { const v = seq(n.c); mul(Math.pow(v, 1 / (parseFloat(n.idx) || 2))); }
        else if (n.t === 'frac') { const a = seq(n.n), b = seq(n.d); mul(a / b); }
        else if (n.t === 'sup') { const p = seq(n.c); if (last !== null && isFinite(p)) { const v = Math.pow(last, p); cur = cur / last * v; last = v; add(v); add(cur); } else { cur = last = null; junk = true; } }
        else if (n.t === 'subsup') { seq(n.b); seq(n.p); cur = last = null; junk = true; }
        else { if (n.c) seq(n.c); cur = last = null; junk = true; }
      });
      return junk || terms !== 1 || cur === null ? NaN : cur;
    }
    seq(parseMarkup(text));
    /* 3:4・3÷4 は 分数でも 見る */
    let m; const re = /(\d+)\s*[:：÷]\s*(\d+)/g; while ((m = re.exec(text))) add(m[1] / m[2]);
    const pr = /(\d+)(?:\s*[×·]\s*\1(?!\d))+/g; while ((m = pr.exec(text))) add(m[0].split(/[×·]/).length);      // 3×3×5×5 → 指数の 2
    if (/垂直|直角|⊥/.test(text)) { add(90); add(Math.PI / 2); }
    return out;
  },
  /* 文 line を 読むと 答え(の どれか)が 分かってしまうか。迷うときは true(ヒントに 替える) */
  tells: function (q, line) {
    if ((q.input || 'form') !== 'form' && q.input !== 'table') return true;             // 選ぶ・並べ替え・不等式の 形・図をかく
    const ns = OTOMO.nums(line), has = function (v) { return ns.some(function (x) { return Math.abs(x - Math.abs(v)) < 1e-9 * Math.max(1, x); }); };
    const tell = q.answers.some(function (raw) {
      const v = parseValue(raw);
      if (!v || v.sym || v.letter) return true;                                         // 符号・文字を 答える
      if (hasOp(String(raw))) {                                                         // 2±√7・(3±√5)/2 など: √ の 部分が 出ていれば 分かる
        const parts = String(raw).replace(/[()]/g, ' ').split(/[ +\-±/]+/).filter(Boolean), rt = parts.filter(function (p) { return p.indexOf('√') >= 0; });
        return (rt.length ? rt : parts).every(function (p) { const w = parseValue(p); return !w || has(w.num); });
      }
      if (v.num === 0) return true;
      if (has(v.num * v.num)) return true;                                              // AH^2 = 32 など、2乗が 出ていれば あと √ だけ
      const fr = /^-?(\d*√?\d*)π?\/(\d+)$/.exec(String(raw)), top = fr && fr[1] && parseValue(fr[1]);
      if (top && has(top.num) && has(parseInt(fr[2], 10))) return true;                 // 分子と 分母が どちらも 出ている(2x-3 = 0 → 3/2 など)
      const dp = (String(raw).split('.')[1] || '').length;                              // 小数を 四捨五入・切り上げると 答えに なる
      if ((line.match(/\d+\.\d+/g) || []).some(function (d) { return Math.abs(parseFloat(d) - Math.abs(v.num)) < Math.pow(10, -dp); })) return true;
      return has(v.num) || (Math.abs(v.num) === 1 && /[a-zA-Zα-ω]/.test(line));         // 係数の 1 は 書かれない(x の 係数など)
    });
    if (tell) return true;
    /* 答えが 何通りも ある 問題: 文に 出てくる 数の 組が 正解に なるなら 分かってしまう */
    if (typeof q.accept === 'function') {
      const u = ns.filter(function (x, i) { return ns.indexOf(x) === i; }), all = u.concat(u.map(function (x) { return -x; }), [0]);
      if (q.answers.length > 3 || all.length > 40) return true;
      const go = function (a) { if (a.length === q.answers.length) { try { return q.accept(a, a.map(String)) === true; } catch (e) { return false; } } return all.some(function (x) { return go(a.concat([x])); }); };
      if (go([])) return true;
    }
    return false;
  },
  /* ヒントの 文に、問題文に ない 数で 答えが 出ているか(例「180° = π」で 答えが π)。1・2・1/2 は 公式にも 出るので 見ない。「2, 3, 5, 7, …」の ような 例の ならびも 見ない */
  hintTells: function (q) {
    if (/…/.test(q.hint)) return false;
    const h = OTOMO.nums(q.hint), pb = q.text + ' ' + (q.expr || ''), t = (pb.match(/\d+(?:\.\d+)?/g) || []).map(Number).concat(pb.indexOf('π') >= 0 ? [Math.PI] : []), has = function (a, v) { return a.some(function (x) { return Math.abs(x - v) < 1e-9 * Math.max(1, x); }); };
    return (q.answers || []).some(function (raw) { const w = typeof raw === 'string' ? parseValue(raw) : null; if (!w || !isFinite(w.num)) return false; const v = Math.abs(w.num); return [0, 1, 2, 0.5].indexOf(v) < 0 && has(h, v) && !has(t, v); });
  },
  /* ひそひそで 見せる もの: 途中式の 1行目(line)か ヒント(hint)。ヒントからも 答えが 分かる ときは 何も 言わない(none。助けは 次の リベンジ問題まで とっておく) */
  whisper: function (q) {
    const l = (q.explain || [])[0];
    try { if (typeof l === 'string' && l && !/[表図]|グラフ|自身/.test(l) && !OTOMO.tells(q, l)) return { kind: 'line', text: l }; } catch (e) { /* 読めない 文は ヒントに */ }
    return q.hint && !OTOMO.hintTells(q) ? { kind: 'hint', text: q.hint } : { kind: 'none', text: '' };
  }
};
function bossIds(course) { return Object.keys(course.enemies).filter(function (id) { return course.enemies[id].boss; }); }
/* 修行(ダンジョンの 入口の「修行する」)で 戦う 敵: その ダンジョンの 階ごとの ザコ(ボスは のぞく)。もどり値は [[敵ID, …](1階), …]。
   1戦ごとに 階を 1つ えらび、その階の ザコから 1体(深い階の 敵も 同じ 割合で 出る) */
function trainFoes(course, did) {
  const d = course.dungeons[did]; if (!d) return [];
  return d.floors.map(function (f) { return f.enemies.filter(function (e) { return course.enemies[e] && !course.enemies[e].boss; }); }).filter(function (l) { return l.length; });
}
/* 問題の 数字の しるし(まちがえたあと 同じ型で もう一度 出すとき、まったく同じ問題を さけるため) */
/* 問題の 中身の しるし(まちがえた 次の「同じ型で 数字を 変えて」で 同じ問題を さける)。図だけが ちがう 問題(散布図から 相関を 選ぶ など)も 見分けるよう、図と 図の選択肢も 入れる */
function qSig(q) { return JSON.stringify([q.text, q.expr || '', q.form || '', q.answers || null, q.sol || null, q.plot || null, q.table || null, q.order || null, (q.choice || []).map(function (c) { return (c.text || '') + (c.fig ? JSON.stringify(c.fig) : ''); }).sort(), q.fig || null]); }
/* 公式カードの 文面は KaTeX で 表示する(カードだけ。問題文・解説・入力画面・巻物は mathHTML のまま)。
   1行の 書き方: $…$ の 中が 数式(KaTeX の 書き方)、外は 文字のまま。$ の 数が 奇数の行は 全部 文字のまま 出す(テストで 見つける) */
function katexLib() { const K = root.katex; return K && typeof K.renderToString === 'function' ? K : null; }
function cardLineHTML(l, K) {
  const p = String(l).split('$');
  if (p.length % 2 === 0 || !K) return escH(l);
  return p.map(function (s, i) {
    if (!(i % 2)) return escH(s);
    try { return K.renderToString(s, { throwOnError: false }); } catch (e) { return escH(s); }
  }).join('');
}
/* 公式カードの 図(コースの figs。2026-12-19 先生の承認ずみ)。問題の図と 同じ figureSVG で かき、図と 同じ 縦横の比の 枠(.cfw)に 入れる。
   枠の 幅は 図の 高さが CARD_FIG_MAXH を こえない 大きさ。図の 文字は まず ふつうの 文字で かく(KaTeX が なくても 読める)。
   tex の ある 文字は、KaTeX が 読みこまれたら cardTexFigs が 図の 上に 重ねて 置きかえる */
const CARD_FIG_MAXH = [120, 104];
function cardFigsHTML(c) {
  const s = (c.figs || []).map(function (f, i) {
    let svg; try { svg = figureSVG(f); } catch (e) { return ''; }          // かけない図は とばす(テストで 見つける)
    const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg), W = vb ? +vb[1] : 300, H = vb ? +vb[2] : 150, mh = CARD_FIG_MAXH[Math.min(i, CARD_FIG_MAXH.length - 1)];
    return '<div class="cfw" style="width:min(100%, ' + Math.round(mh * W / H) + 'px)">' + svg + '</div>';
  }).join('');
  return s ? '<div class="cfig">' + s + '</div>' : '';
}
/* 図の 文字(text の data-tex)を KaTeX で 図の 上に 重ねる。位置は 枠の %(図と いっしょに 伸び縮み)。
   図の 中に 埋めこむ(foreignObject)と、iPhone(WebKit)では KaTeX の 位置を ずらす 部品(√ の 線・分数・°)が ずれて 描かれる ことが あるので 重ねる 方法に した。
   KaTeX で 表示できた 文字だけ 図の 文字を かくす(できなければ ふつうの 文字のまま)。もどり値は 置きかえた 数 */
function cardTexFigs(root, K) {
  let n = 0;
  if (!K) return n;
  Array.from(root.querySelectorAll('.cfw')).forEach(function (w) {
    const svg = w.querySelector(':scope > svg'); if (!svg) return;
    const vb = (svg.getAttribute('viewBox') || '0 0 300 150').split(/\s+/).map(Number), W = vb[2], H = vb[3];
    Array.from(svg.querySelectorAll('text[data-tex]')).forEach(function (t) {
      let h; try { h = K.renderToString(t.getAttribute('data-tex'), { throwOnError: true }); } catch (e) { return; }
      const sp = root.ownerDocument.createElement('span');
      sp.className = 'cfl'; sp.innerHTML = h;
      sp.style.left = (+t.getAttribute('x') / W * 100) + '%'; sp.style.top = (+t.getAttribute('y') / H * 100) + '%';
      sp.style.color = t.getAttribute('fill'); sp.style.setProperty('--fs', t.getAttribute('font-size') || '13');
      w.appendChild(sp); t.setAttribute('visibility', 'hidden'); n++;
    });
  });
  return n;
}
/* 図の 文字(重ねた KaTeX)が 図の 線・点・ほかの 文字に かかっていないか(cardCheck が 使う)。文字の 後ろの 四角が 線を 切ると 見にくいため */
function cardFigOverlaps(w) {
  const svg = w.querySelector(':scope > svg'), sr = svg.getBoundingClientRect(), vb = svg.getAttribute('viewBox').split(/\s+/).map(Number), k = sr.width / vb[2], bad = [];
  const boxes = Array.from(w.querySelectorAll('.cfl')).map(function (s) {
    const r = s.getBoundingClientRect();
    return { s: s.textContent.replace(/\s+/g, ' ').trim().slice(0, 12), x0: (r.left - sr.left) / k, y0: (r.top - sr.top) / k, x1: (r.right - sr.left) / k, y1: (r.bottom - sr.top) / k };
  });
  const segs = [], discs = [], rings = [], num = function (el, a) { return parseFloat(el.getAttribute(a)) || 0; };
  Array.from(svg.querySelectorAll('line,polyline,polygon,circle')).forEach(function (el) {
    const sw = (parseFloat(el.getAttribute('stroke-width')) || 1.6) / 2;
    if (el.tagName === 'line') segs.push([num(el, 'x1'), num(el, 'y1'), num(el, 'x2'), num(el, 'y2'), sw]);
    else if (el.tagName === 'circle') { const f = el.getAttribute('fill'); (f && f !== 'none' ? discs : rings).push([num(el, 'cx'), num(el, 'cy'), num(el, 'r'), sw]); }
    else {
      const p = el.getAttribute('points').trim().split(/\s+/).map(function (q) { return q.split(',').map(Number); });
      for (let i = 0; i + 1 < p.length; i++) segs.push([p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], sw]);
      if (el.tagName === 'polygon') segs.push([p[p.length - 1][0], p[p.length - 1][1], p[0][0], p[0][1], sw]);
    }
  });
  /* 線分と 四角が 交わるか(Liang–Barsky)。四角は 線の 太さの 半分だけ 広げる */
  function hitSeg(b, s) {
    const x0 = b.x0 - s[4], y0 = b.y0 - s[4], x1 = b.x1 + s[4], y1 = b.y1 + s[4], dx = s[2] - s[0], dy = s[3] - s[1];
    let t0 = 0, t1 = 1;
    const P = [-dx, dx, -dy, dy], Q = [s[0] - x0, x1 - s[0], s[1] - y0, y1 - s[1]];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(P[i]) < 1e-12) { if (Q[i] < 0) return false; continue; }
      const t = Q[i] / P[i];
      if (P[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return t0 <= t1;
  }
  function dist(b, c) { const dx = Math.max(b.x0 - c[0], 0, c[0] - b.x1), dy = Math.max(b.y0 - c[1], 0, c[1] - b.y1); return Math.hypot(dx, dy); }
  function far(b, c) { return Math.hypot(Math.max(Math.abs(b.x0 - c[0]), Math.abs(b.x1 - c[0])), Math.max(Math.abs(b.y0 - c[1]), Math.abs(b.y1 - c[1]))); }
  boxes.forEach(function (b, i) {
    if (segs.some(function (s) { return hitSeg(b, s); }) || discs.some(function (c) { return dist(b, c) < c[2] + 0.5; }) ||
      rings.some(function (c) { return dist(b, c) < c[2] + c[3] && far(b, c) > c[2] - c[3]; })) bad.push('カードの 図の 文字が 線に かかる: ' + b.s);
    boxes.forEach(function (o, j) { if (j > i && b.x0 < o.x1 && o.x0 < b.x1 && b.y0 < o.y1 && o.y0 < b.y1) bad.push('カードの 図の 文字どうしが 重なる: ' + b.s + ' と ' + o.s); });
  });
  return bad;
}
M.cardFigsHTML = cardFigsHTML;
/* 開いている 公式カードの 検査(&debug=fit・tests/layout.js・&debug=auto)。bad が 空なら 合格。
   数式が KaTeX で 出ているか、書き方の まちがい(.katex-error)が ないか、行・数式が 横に はみ出さないか、数式が 行の 上下に はみ出して となりの行に かからないか */
M.cardCheck = function (doc) {
  doc = doc || document;
  const win = doc.defaultView, card = doc.getElementById('card'), bad = [], E = 1;
  if (!card || card.className !== 'on') return { bad: ['カードが 開いていない'], m: {} };
  const err = card.querySelector('.katex-error');
  if (err) bad.push('数式の 書き方の まちがい(' + err.textContent.slice(0, 40) + ')');
  if (!card.querySelector('.katex')) bad.push('数式が KaTeX で 表示されていない(' + card.textContent.slice(0, 30) + ')');
  if (card.scrollWidth > card.clientWidth + E) bad.push('カードが 横に はみ出す(' + card.scrollWidth + 'px / ' + card.clientWidth + 'px)');
  Array.from(card.querySelectorAll('.sl')).forEach(function (sl) {
    const r = sl.getBoundingClientRect(), head = sl.textContent.replace(/\s+/g, ' ').slice(0, 16);
    if (sl.scrollWidth > sl.clientWidth + E) bad.push('行が 横に はみ出す: ' + head);
    Array.from(sl.querySelectorAll('.katex-html .base')).forEach(function (b) {
      const q = b.getBoundingClientRect();
      if (q.left < r.left - E || q.right > r.right + E) bad.push('数式が 横に はみ出す: ' + head);
      else if (q.top < r.top - E || q.bottom > r.bottom + E) bad.push('数式が 行の 上下に はみ出す: ' + head);
    });
  });
  /* カードの 図: 枠から 横に はみ出さない・小さすぎない・公式より 上 */
  let figH = 0;
  Array.from(card.querySelectorAll('.cfig')).forEach(function (fg) {
    const r = fg.getBoundingClientRect(), sc = fg.parentNode.querySelector('.scroll');
    figH += Math.round(r.height);
    if (fg.scrollWidth > fg.clientWidth + E) bad.push('カードの 図が 横に はみ出す');
    if (sc && sc.getBoundingClientRect().top < r.bottom - E) bad.push('カードの 図が 公式の 上に ない');
    Array.from(fg.querySelectorAll('.cfw > svg')).forEach(function (s) {
      const q = s.getBoundingClientRect();
      if (q.left < r.left - E || q.right > r.right + E) bad.push('カードの 図が 枠から はみ出す');
      if (q.height < 40 || q.width < 100) bad.push('カードの 図が 小さすぎる(' + Math.round(q.width) + '×' + Math.round(q.height) + ')');
    });
    /* 図の 文字(KaTeX を 重ねる):全部 置きかわった・KaTeX で 出た・枠の 中・線や ほかの 文字に かからない */
    const want = fg.querySelectorAll('text[data-tex]').length, ls = Array.from(fg.querySelectorAll('.cfl'));
    if (ls.length !== want) bad.push('カードの 図の 文字が KaTeX に なっていない(' + ls.length + ' / ' + want + ')');
    if (fg.querySelector('text[data-tex]:not([visibility="hidden"])') && ls.length === want) bad.push('カードの 図の もとの 文字が 見えている');
    ls.forEach(function (l) {
      const q = l.getBoundingClientRect(), s = l.textContent.slice(0, 12);
      if (!l.querySelector('.katex') || l.querySelector('.katex-error')) bad.push('カードの 図の 文字が KaTeX で 出ない: ' + s);
      if (q.left < r.left - E || q.right > r.right + E || q.top < r.top - E || q.bottom > r.bottom + E) bad.push('カードの 図の 文字が 枠から はみ出す: ' + s);
    });
    Array.from(fg.querySelectorAll('.cfw')).forEach(function (w) { bad.push.apply(bad, cardFigOverlaps(w)); });
  });
  if (doc.documentElement.scrollWidth > win.innerWidth + E) bad.push('横に はみ出す');
  return { bad: bad.filter(function (b, i) { return bad.indexOf(b) === i; }), m: { card: Math.round(card.scrollHeight), fig: figH } };
};
M.cardLineHTML = cardLineHTML;
/* 公式カード(コースの cards: { ダンジョンID: { name, lines: [公式], ex: [短い例] } })。もどり値は { 型ID: [カードID, …] }。
   型 → カードは 自動で決める: ① その型を出す ダンジョン(階の敵・ボス)の カード ② 草原の型は pet.basic の 単元
   ③ まだ ないとき(魔王の城だけの型など)は、同じ敵の ほかの型の カード。コースの cardOf: { 型ID: 'カードID' か [ … ] } で 上書きできる */
function cardMap(course) {
  const cards = course.cards || {}, map = {};
  if (!Object.keys(cards).length) return map;
  function add(t, cid) { if (!cards[cid]) return; const l = map[t] || (map[t] = []); if (l.indexOf(cid) < 0) l.push(cid); }
  function refsOf(e) { const E = course.enemies[e]; return E ? E.types.concat(E.phase2 ? E.phase2.types : []) : []; }
  Object.keys(course.dungeons || {}).forEach(function (did) {
    if (!cards[did]) return;
    const d = course.dungeons[did], es = [d.boss];
    d.floors.forEach(function (f) { es.push.apply(es, f.enemies); });
    es.forEach(function (e) { refsOf(e).forEach(function (r) { add(typeId(r), did); }); });
  });
  const basic = (course.pet && course.pet.basic) || {};
  Object.keys(basic).forEach(function (t) { [].concat(basic[t]).forEach(function (cid) { add(t, cid); }); });
  Object.keys(course.enemies).forEach(function (e) {
    const ids = refsOf(e).map(typeId), sib = ids.filter(function (t) { return map[t]; })[0];
    if (sib) ids.forEach(function (t) { if (!map[t]) add(t, map[sib][0]); });
  });
  const over = course.cardOf || {};
  Object.keys(over).forEach(function (t) { map[t] = []; [].concat(over[t]).forEach(function (cid) { add(t, cid); }); if (!map[t].length) delete map[t]; });
  return map;
}

/* ===== 6. 記録のことば(ひらがなの復活用パスワード) ===== */
const PW = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわがぎぐげござじずぜぞだぢづでどばびぶべぼ';
function hashStr(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 4093; return h; }
/* 版 2(29文字): 公式の巻物・服の色・ひらめきの書・まもりの札 を 持っているときだけ、うしろに 12 ビット 足す。持っていなければ これまでどおり 27文字(版 1) */
function pwExtra(course, st) {
  const sc = course.scrolls || [], it = st.items || {};
  let m = 0; sc.slice(0, 5).forEach(function (s, i) { if (st.scrolls && st.scrolls[s.id]) m |= 1 << i; });
  return { scrolls: m, color: Math.min(st.color || 0, 7), book: Math.min(it.book || 0, 3), charm: Math.min(it.charm || 0, 3) };
}
function pwEncode(course, st) {
  const bits = [], sp = course.titles.special, bosses = bossIds(course), ex = pwExtra(course, st), v2 = ex.scrolls || ex.color || ex.book || ex.charm;
  function put(v, n) { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); }
  const nm = Array.from(st.name).slice(0, 6);
  put(v2 ? 2 : 1, 3); put(nm.length, 3);
  for (let i = 0; i < 6; i++) put(i < nm.length ? Math.max(0, Math.min(255, nm[i].charCodeAt(0) - 0x3040)) : 0, 8);
  put(st.gender ? 1 : 0, 1); put(Math.max(0, JOBS.findIndex(function (j) { return j.id === st.job; })), 3);
  put(st.lv, 6); put(Math.min(st.xp, 16383), 14); put(Math.min(st.gold, 16383), 14);
  put(Math.min(st.items.herb, 63), 6); put(Math.min(st.items.bell, 15), 4);
  let bm = 0; bosses.forEach(function (id, i) { if (st.flags['boss:' + id]) bm |= 1 << i; }); put(bm, 12);
  let tm = 0; sp.forEach(function (t, i) { if (st.titles.indexOf(t.id) >= 0) tm |= 1 << i; }); put(tm, 16);
  put(st.title ? sp.findIndex(function (t) { return t.id === st.title; }) + 1 : 0, 5);
  put(Math.min(st.days.streak, 7), 3); put(Math.min(st.stats.maxCombo, 127), 7);
  if (v2) { put(ex.scrolls, 5); put(ex.color, 3); put(ex.book, 2); put(ex.charm, 2); }
  put(OTOMO.no(course, st), 5);            // 連れている おとも(1体だけ)。前は いつも 0 だった すき間なので、文字数も 前の ことばも 変わらない
  while (bits.length % 6) bits.push(0);
  const vals = [];
  for (let i = 0; i < bits.length; i += 6) vals.push(bits.slice(i, i + 6).reduce(function (a, b) { return a * 2 + b; }, 0));
  let sum = hashStr(course.id);
  vals.forEach(function (v, i) { sum = (sum * 31 + v + i) % 4096; });
  vals.push(sum >> 6, sum & 63);
  return vals.map(function (v) { return PW[v]; }).join('');
}
function pwDecode(course, text) {
  const vals = Array.from(String(text)).map(function (c) { return PW.indexOf(c); }).filter(function (v) { return v >= 0; });
  if (vals.length !== 27 && vals.length !== 29) return null;
  const body = vals.slice(0, -2), L = vals.length;
  let sum = hashStr(course.id);
  body.forEach(function (v, i) { sum = (sum * 31 + v + i) % 4096; });
  if ((sum >> 6) !== vals[L - 2] || (sum & 63) !== vals[L - 1]) return null;
  const bits = []; body.forEach(function (v) { for (let i = 5; i >= 0; i--) bits.push((v >> i) & 1); });
  let p = 0; function get(n) { let v = 0; for (let i = 0; i < n; i++) v = v * 2 + bits[p++]; return v; }
  const ver = get(3);
  if (!((ver === 1 && L === 27) || (ver === 2 && L === 29))) return null;
  const len = get(3); let name = '';
  for (let i = 0; i < 6; i++) { const c = get(8); if (i < len) name += String.fromCharCode(c + 0x3040); }
  const sp = course.titles.special, bosses = bossIds(course), o = { name: name };
  o.gender = get(1); o.job = (JOBS[get(3)] || JOBS[0]).id; o.lv = Math.max(1, get(6)); o.xp = get(14); o.gold = get(14);
  o.herb = get(6); o.bell = get(4);
  const bm = get(12); o.bosses = bosses.filter(function (_, i) { return bm & (1 << i); });
  const tm = get(16); o.titles = sp.filter(function (_, i) { return tm & (1 << i); }).map(function (t) { return t.id; });
  const ti = get(5); o.title = ti && sp[ti - 1] ? sp[ti - 1].id : null;
  o.streak = get(3); o.maxCombo = get(7);
  o.scrolls = []; o.color = 0; o.book = 0; o.charm = 0;
  if (ver === 2) {
    const sm = get(5); o.scrolls = (course.scrolls || []).slice(0, 5).filter(function (_, i) { return sm & (1 << i); }).map(function (s) { return s.id; });
    o.color = get(3); if (!COLORS[o.color]) o.color = 0; o.book = get(2); o.charm = get(2);
  }
  const mate = OTOMO.list(course)[get(5) - 1]; if (mate) o.otomo = mate;      // おともが いるときだけ 項目を 足す
  return o;
}

/* ===== 6b. コースを えらぶ画面: 日付で 出す・かくす(index.html の COURSES の from / to) =====
   from: この日から 出す / to: この日まで 出す(どちらも 'YYYY-MM-DD'。端末の 日付で 決める)。
   開発用に ?date=YYYY-MM-DD で その日として 表示できる。 */
function dateStr(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function courseToday(search, now) {
  const q = new URLSearchParams(search || '').get('date');
  return q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : dateStr(now || new Date());
}
/* 一覧に 出す コース。draft: true(まだ 公開しない 大地)は 出さない */
function visibleCourses(list, today) { return (list || []).filter(function (c) { return !c.draft && (!c.from || today >= c.from) && (!c.to || today <= c.to); }); }

/* ===== 7. ドット絵データ =====
 * 1文字 = 1ドット。'.' は透明。mirror:true は左半分だけ書いて左右対称にする。 */
const PAL = {
  K: '#0f0f1b', W: '#fcfcfc', G: '#bcbcbc', g: '#7c7c7c', R: '#d82800', r: '#881400', O: '#fc9838', Y: '#f8d820', y: '#ac7c00',
  L: '#58d854', l: '#00a800', d: '#005800', C: '#3cbcfc', B: '#0078f8', b: '#0000bc', P: '#f878f8', p: '#9878f8', V: '#6844fc',
  v: '#44009c', S: '#fcc8a0', s: '#e09050', N: '#a85c10', n: '#503000', T: '#00e8d8', t: '#008888', M: '#e40058', E: '#e8c888', e: '#b89858'
};
function expandSprite(def) {
  const rows = def.rows || def;
  return def.mirror ? rows.map(function (r) { return r + r.split('').reverse().join(''); }) : rows.slice();
}
const TILES = {
  grass: { rows: ['llllllll', 'lLllllll', 'llllldll', 'llllllll', 'llldllll', 'llllllLl', 'ldllllll', 'llllllll'] },
  grass2: { rows: ['LLLLLLLL', 'LLLlLLLL', 'LYLLLLLL', 'LLLLLlLL', 'LLLLLLLL', 'LLlLLLYL', 'LLLLLLLL', 'LlLLLLLL'] },
  road: { rows: ['EEEEEEEE', 'EEEeEEEE', 'EEEEEEEE', 'EeEEEEEE', 'EEEEEEeE', 'EEEEEEEE', 'EEeEEEEE', 'EEEEEEEE'] },
  water: { rows: ['BBBBBBBB', 'BCCBBBBB', 'BBBBBCCB', 'BBBBBBBB', 'BBBCCBBB', 'BBBBBBBB', 'CBBBBBBC', 'BBBBBBBB'] },
  wood: { rows: ['NNNNNNNn', 'NNNNNNNn', 'NNNNNNNn', 'nnnnnnnn', 'NNNnNNNN', 'NNNnNNNN', 'NNNnNNNN', 'nnnnnnnn'] },
  wall_cave: { rows: ['yNNNnNNN', 'NNNNnNNy', 'NNnNNNNn', 'nnNNyNnN', 'NNNnNNNN', 'NyNNnNNN', 'nNNNNNnN', 'NNnnNNNN'] },
  floor_cave: { rows: ['nnnnnnnn', 'nnnnnNnn', 'nnnnnnnn', 'nNnnnnnn', 'nnnnnnnn', 'nnnnNnnn', 'nnnnnnnn', 'nnnnnnnN'] },
  wall_tower: { rows: ['GGGgGGGg', 'GGGgGGGg', 'GGGgGGGg', 'gggggggg', 'GgGGGgGG', 'GgGGGgGG', 'GgGGGgGG', 'gggggggg'] },
  floor_tower: { rows: ['bbbbbbbv', 'bbbbbbbv', 'bbbbbbbv', 'bbbbbbbv', 'bbbbbbbv', 'bbbbbbbv', 'bbbbbbbv', 'vvvvvvvv'] },
  floor_forest: { rows: ['dddddddd', 'ddlddddd', 'dddddddd', 'dddddldd', 'dddddddd', 'dldddddd', 'dddddddd', 'ddddlddd'] },
  wall_castle: { rows: ['VVVvVVVv', 'VVVvVVVv', 'VVVvVVVv', 'vvvvvvvv', 'VvVVVvVV', 'VvVVVvVV', 'VvVVVvVV', 'vvvvvvvv'] },
  floor_castle: { rows: ['rrrrrrrK', 'rrrrrrrK', 'rrrRrrrK', 'rrrrrrrK', 'rrrrrrrK', 'rRrrrrrK', 'rrrrrrrK', 'KKKKKKKK'] },
  tree: { under: 'grass', mirror: true, rows: ['....dddd', '..ddllll', '.dllLlll', 'dllLllll', 'dlllllll', 'dllllLll', 'dlllllll', '.dllllll', '.ddlllll', '...dddll', '......nN', '......nN', '......nN', '.....nnN', '........', '........'] },
  tree_dark: { under: 'floor_forest', mirror: true, rows: ['....KKKK', '..KKdddd', '.KddlddD'.replace('D', 'd'), 'KddldddD'.replace('D', 'd'), 'Kddddddd', 'Kddddldd', 'Kddddddd', '.Kdddddd', '.KKddddd', '...KKKdd', '......nN', '......nN', '......nN', '.....nnN', '........', '........'] },
  mountain: { under: 'grass', mirror: true, rows: ['........', '.......g', '......gW', '......WW', '.....gGW', '....gGGW', '....GGgG', '...gGGGG', '...GGgGG', '..gGGGGg', '..GGGGGG', '.gGGgGGG', '.GGGGGGg', 'gGGGGGGG', 'GGGgGGGG', 'GGGGGGGG'] },
  house: { under: 'grass', mirror: true, rows: ['........', '.......R', '.....RRR', '...RRRRr', '.RRRRrRR', 'RRRrRRRR', 'rrrrrrrr', 'KEEEEEEE', 'KEECCEEE', 'KEECCEEE', 'KEEEEEEE', 'KEEEEEEE', 'KEEEEEEE', 'KEEEEEEE', 'KEEEEEEE', 'KKKKKKKK'] },
  stairs_down: { under: 'floor', mirror: true, rows: ['KKKKKKKK', 'KGGGGGGG', 'Kggggggg', 'KgKKKKKK', 'KgKGGGGG', 'KgKggggg', 'KgKgKKKK', 'KgKgKggg', 'KgKgKgKK', 'KgKgKgKK', 'KgKgKggg', 'KgKgKKKK', 'KgKggggg', 'KgKKKKKK', 'Kggggggg', 'KKKKKKKK'] },
  stairs_up: { under: 'floor', mirror: true, rows: ['........', '......KK', '......KW', '......KG', '....KKKK', '....KWWW', '....KGGG', '..KKKKKK', '..KWWWWW', '..KGGGGG', 'KKKKKKKK', 'KWWWWWWW', 'KGGGGGGG', 'KKKKKKKK', '........', '........'] },
  chest: { under: 'floor', mirror: true, rows: ['........', '........', '........', '..KKKKKK', '.KNNNNNN', 'KNNyyNNN', 'KNNNNNNN', 'KKKKKKKK', 'KNNNNNYY', 'KNNNNNYK', 'KNNNNNYY', 'KNNNNNNN', 'KNNNNNNN', 'KKKKKKKK', '........', '........'] },
  chest_open: { under: 'floor', mirror: true, rows: ['........', '..KKKKKK', '.Knnnnnn', '.Knnnnnn', '.KKKKKKK', 'KKKKKKKK', 'KYYYYYYY', 'KKKKKKKK', 'KNNNNNYY', 'KNNNNNYK', 'KNNNNNYY', 'KNNNNNNN', 'KNNNNNNN', 'KKKKKKKK', '........', '........'] },
  sign: { under: 'grass', mirror: true, rows: ['........', '........', '.KKKKKKK', '.KEEEEEE', '.KEnnnEn', '.KEEEEEE', '.KEnnEnn', '.KEEEEEE', '.KKKKKKK', '......Kn', '......Kn', '......Kn', '......Kn', '.....KKn', '........', '........'] },
  warp: { under: 'floor', mirror: true, rows: ['........', '........', '........', '....CCCC', '..CCTTTT', '.CTTWWWW', '.CTWWTTT', 'CTWWTTCC', 'CTWTTCCW', 'CTWWTTCC', '.CTWWTTT', '.CTTWWWW', '..CCTTTT', '....CCCC', '........', '........'] },
  seal: { mirror: true, rows: ['KKKKKKKK', 'KGGGGGGG', 'KGggggRg', 'KGgggRgg', 'KGggRggg', 'KGgRgggg', 'KGRggggR', 'KGggggRR', 'KGggggRR', 'KGRggggR', 'KGgRgggg', 'KGggRggg', 'KGgggRgg', 'KGggggRg', 'KGGGGGGG', 'KKKKKKKK'] },
  hidden: { mirror: true, rows: ['KKKKKKKK', 'KGGGGGGG', 'KGKKKKKK', 'KGKvvvvv', 'KGKvVVVV', 'KGKvVppp', 'KGKvVppp', 'KGKvVppW', 'KGKvVppW', 'KGKvVppp', 'KGKvVppp', 'KGKvVVVV', 'KGKvvvvv', 'KGKvvvvv', 'KGKvvvvv', 'KGKvvvvv'] },
  i_town: { under: 'grass', mirror: true, rows: ['........', '......RR', '....RRRR', '..RRRRrR', '.RRrRRRR', '.rrrrrrr', '.KEEEEEE', '.KECCEEn', '.KECCEEn', '.KEEEEEn', '.KEEEEnn', '.KEEEEnn', '.KKKKKKK', '........', '........', '........'] },
  i_cave: { under: 'grass', mirror: true, rows: ['........', '........', '.....ggg', '...ggGGG', '..gGGGGG', '.gGGGKKK', '.gGGKKKK', 'gGGKKKKK', 'gGGKKKKK', 'gGKKKKKK', 'gGKKKKKK', 'gGKKKKKK', 'gGKKKKKK', 'gggKKKKK', '........', '........'] },
  i_tower: { under: 'grass', mirror: true, rows: ['.....K.K', '.....KGK', '.....KGG', '.....KGG', '......KG', '......KG', '......KC', '......KC', '......KG', '......KG', '......KG', '.....KGG', '.....KGK', '.....KGK', '....KKKK', '........'] },
  i_forest: { under: 'grass', mirror: true, rows: ['....dddd', '..ddllll', '.dllLlll', 'dllLllll', 'dlllllll', 'dllllLll', 'dlllllll', 'dlllllKK', '.dlllKKK', '.ddllKKK', '...ddKKK', '....nKKK', '....nKKK', '...nnKKK', '........', '........'] },
  i_castle: { under: 'grass', mirror: true, rows: ['........', '.K.K..K.', '.KvK..Kv', '.KvKKKKv', '.KvvvvvV', '.KvVVVVV', '.KvVYVVV', '.KvVVVVV', '.KvVVVKK', '.KvVVKKK', '.KvVVKRR', '.KvVVKRR', '.KvVVKRR', '.KKKKKKK', '........', '........'] }
};
/* 主人公(職業ごと)。h=髪 s=肌 e=目 k=くつ 1,2,3=服の色 w,x=武器 */
const HEROES = {
  hero: { pal: { 1: 'B', 2: 'R', 3: 'Y', w: 'W', x: 'y' }, rows: [
    '................', '.....hhhhhh.....', '....hhhhhhhh....', '....hhsssshh..w.', '....hsessesh..w.', '....hssssssh..w.', '.....ssssss...w.', '...2211111122.w.',
    '..221111111122w.', '..22s111111sxxx.', '..22.111111..x..', '..22.133331.....', '..2..11..11.....', '.....11..11.....', '....kkk..kkk....', '................'] },
  warrior: { pal: { 1: 'g', 2: 'G', 3: 'R', w: 'W', x: 'N' }, rows: [
    '..............w.', '.....222222...w.', '....22222222..w.', '....22ssss22..w.', '....2sesses2..w.', '....hssssssh..w.', '.....ssssss...w.', '...1122222211.w.',
    '..11122222211xxx', '..11s222222s.x..', '.....222222.....', '.....133331.....', '.....11..11.....', '.....11..11.....', '....kkk..kkk....', '................'] },
  priest: { pal: { 1: 'C', 3: 'Y', w: 'W', x: 'N' }, rows: [
    '......1111...3..', '.....111111.3w3.', '....11133111.3..', '....hhsssshh.x..', '....hsessesh.x..', '....hssssssh.x..', '.....ssssss..x..', '....11111111.x..',
    '...1111331111x..', '...1s113311s1x..', '...1111331111x..', '....11133111.x..', '....11111111.x..', '....11111111....', '....kkk..kkk....', '................'] },
  mage: { pal: { 1: 'V', 3: 'Y', w: 'T', x: 'N' }, rows: [
    '.......11.......', '......1111...3..', '.....111111.3w3.', '...1111111111x..', '....hsessesh.x..', '....hssssssh.x..', '.....ssssss..x..', '....11111111.x..',
    '...1111111111x..', '...1s111111s1x..', '...1111111111x..', '....11333311.x..', '....11111111.x..', '....11111111....', '....kkk..kkk....', '................'] },
  monk: { pal: { 1: 'O', 2: 'W', 3: 'R' }, rows: [
    '................', '.....hhhhhh.....', '....hhhhhhhh....', '....33333333333.', '....hsessesh....', '....hssssssh....', '.....ssssss.....', '....11111111....',
    '..s1111221111s..', '..ss11122111ss..', '.....333333.....', '.....111111.....', '.....11..11.....', '.....11..11.....', '....sss..sss....', '................'] },
  jester: { pal: { 1: 'M', 2: 'L', 3: 'Y' }, rows: [
    '...3........3...', '...11......22...', '....111..222....', '....11112222....', '....hsessesh....', '....hssssssh....', '.....ssssss.....', '....11112222....',
    '...1111122222...', '...s11112222s...', '....11112222....', '....22221111....', '.....22..11.....', '.....22..11.....', '....333..333....', '................'] }
};
/* 性別による違い(髪の長さと色) */
function heroRows(job, gender) {
  const rows = (HEROES[job] || HEROES.hero).rows.map(function (r) { return r.split(''); });
  if (gender) for (let y = 4; y <= 9; y++) { [3, 12].forEach(function (x) { if (rows[y][x] === '.') rows[y][x] = 'h'; }); }
  return rows.map(function (r) { return r.join(''); });
}
function heroPal(job, gender) {
  return Object.assign({ h: gender ? 'r' : 'n', s: 'S', e: 'K', k: 'n' }, (HEROES[job] || HEROES.hero).pal);
}
/* オープニングの 灯台(明かりは 消えている)。12×21 */
const LIGHTHOUSE = { mirror: true, rows: ['.....K', '....KR', '...KRR', '..KRRR', '..KKKK', '...KgK', '...KgK', '...KgK', '.KKKKK', '.KGGGG', '..KKKK', '...KWW', '...KWW', '..KRRR', '..KRRR', '..KWWW', '..KWWW', '.KRRRR', '.KRRRR', '.KWWWK', '.KWWWK'] };
const NPC = { mirror: true, rows: ['........', '.....hhh', '....hhhh', '....hsss', '....hses', '....ssss', '.....sss', '....1111', '...11111', '...s1111', '....1111', '....2222', '.....22.', '.....22.', '....kkk.', '........'] };

M.util = { makeRng: makeRng, gcd: gcd, parseValue: parseValue, judge: judge, mistakes: cleanMistakes, fracStr: fracStr, piStr: piStr,
  parseMarkup: parseMarkup, mathHTML: mathHTML, exprHTML: exprHTML, systemOf: systemOf, pairOf: pairOf, countBlanks: countBlanks, am: answerMarkup, answerMarkup: answerMarkup, fillForm: fillForm, ratLast: ratLast };
M.dungeon = { T: T, isSolid: isSolid, bfs: bfs, genFloor: genFloor, safeFloor: safeFloor, floorSeed: floorSeed, bossRoom: bossRoom };
M.checkQuestion = checkQuestion; M.safeQuestion = safeQuestion;
M.figure = { svg: figureSVG, niceAxis: niceAxis }; M.geo = geo; M.solids = solids;
M.judgeAny = judgeAny; M.correctInput = correctInput; M.wrongInput = wrongInput; M.answerText = answerText;
M.sol = { markup: solMarkup, contains: solContains, shapes: SHAPE_ORDER };
M.draw = { geom: DRAW, svg: drawSVG, boxX: boxX, boxHit: boxHit, histPos: histPos, histHit: histHit, scPos: scPos, scHit: scHit, plotFig: plotFig, answerFig: answerFig, asFigChoice: asFigChoice, autoAlts: autoAlts, tableHTML: tableHTML, step: plotStep, histMax: histMax };
M.path = { find: findPath }; M.MOVE_MS = MOVE_MS;
M.rules = rules; M.JOBS = JOBS; M.buildQuestion = buildQuestion; M.bossIds = bossIds; M.cardMap = cardMap; M.qSig = qSig; M.freshQuestion = freshQuestion; M.revenge = REVENGE; M.otomo = OTOMO; M.trainFoes = trainFoes; M.heavy = HEAVY; M.pickRef = pickRef; M.fields = FIELDS; M.nextq = NEXTQ; M.kata = KATA; M.allRefs = allRefs;
M.ENCOUNTER = ENCOUNTER; M.FOE_REWARD = FOE_REWARD; M.EXPLAIN_MIN_MS = EXPLAIN_MIN_MS;
M.password = { encode: pwEncode, decode: pwDecode, alphabet: PW };
M.courseToday = courseToday; M.visibleCourses = visibleCourses;
M.art = { PAL: PAL, TILES: TILES, HEROES: HEROES, NPC: NPC, expandSprite: expandSprite, heroRows: heroRows, heroPal: heroPal };
M.BASE_LEGEND = {
  '.': { tile: 'grass' }, ',': { tile: 'grass2' }, '=': { tile: 'road' }, 'T': { tile: 'tree', solid: true }, '~': { tile: 'water', solid: true },
  '^': { tile: 'mountain', solid: true }, 'h': { tile: 'house', solid: true }
};
M.newState = function (c) {
  return { v: 1, name: c.name, gender: c.gender ? 1 : 0, job: c.job, lv: 1, xp: 0, hp: rules.maxHp(1, c.job), gold: 20, items: { herb: 3, bell: 0, book: 0, charm: 0 },
    scrolls: {}, color: 0, flags: {}, titles: [], title: null, pos: null, dun: null, combo: 0, review: [],
    stats: { battles: 0, correct: 0, wrong: 0, maxCombo: 0, mistakes: {}, types: {} }, days: { last: '', streak: 0 }, sound: false, dpad: false, figChoice: false,
    otomo: OTOMO.clean(null), seen: {},          // seen: 見た 印(movie = オープニング、news = あたらしく なったよ)
    revenge: null };            // リベンジの 持ちこし { t: 型, s: まちがえた問題の しるし, o: 型の opt }
};
/* セーブを 読み直す(ブラウザの load と テストが 使う)。版が上がって 項目が増えても 消えないよう 初期値で 補う。読めなければ null */
M.restoreState = function (d) {
  if (!d || typeof d !== 'object' || !d.v) return null;
  const base = M.newState({ name: d.name || 'ゆうしゃ', gender: d.gender, job: d.job || 'hero' });
  const st = Object.assign(base, d);
  st.stats = Object.assign(base.stats, d.stats || {}); st.items = Object.assign({ herb: 0, bell: 0, book: 0, charm: 0 }, d.items || {});
  st.scrolls = d.scrolls && typeof d.scrolls === 'object' ? d.scrolls : {}; st.color = Number.isInteger(d.color) && COLORS[d.color] ? d.color : 0;
  st.revenge = REVENGE.clean(d.revenge); st.otomo = OTOMO.clean(d.otomo); st.seen = MOVIE.clean(d.seen);
  if (!(st.hp > 0)) st.hp = rules.maxHp(st.lv, st.job) || 1;            // HP 0 の 記録(戦闘の 途中で 残ったもの)からは 始めない
  st.v = 1; return st;
};

/* ===== 7b. オープニングムービー(全コース共通。2026-12 先生の承認ずみ) =====
   魔王・ボス・ザコ・題名は コースの データから 出す。足りない ものが ある コースでは、その 場面を とばす。
   ここは 画面に よらない きまりだけ(テストが 使う)。絵を かくのは M.start の drawMovie、流すのは playMovie。
   絵は どれも 今の ドット絵。明るさは ゆっくり 変え、点滅は 使わない */
const MOVIE = {
  W: 240, H: 200,
  GUARD: 300,              // 始まって すぐの タップ(「けってい」の 2度おし)では とばさない(ミリ秒)
  SHIELD: 350,             // とばした タップが 次の 画面の ボタンに とどかないよう、指を はなしてから これだけ 受けつけない(ミリ秒)
  SCENES: [['night', 2400], ['maou', 2400], ['seal', 3600], ['dawn', 3600], ['title', 1800]],
  /* コースに opening が ある ときの 場面(場所ごと)。題の 前の 3つは、文に intro の 1つ目〜3つ目を 出す。長さの 合計は 上と 同じ 13.8秒(曲が くり返す 前に 終わる) */
  PLACES: { sea: [['sea', 3600], ['mist', 4000], ['walk', 4400], ['title', 1800]],
    sato: [['sato', 3600], ['mist', 4600], ['walk', 4400], ['title', 2600]],        // 里山: もやの 文が 長いので 4.6秒。題の 下に opening.catch。合計 15.2秒
    kawabe: [['kawabe', 3400], ['mist', 5000], ['walk', 4300], ['title', 2700]],  // 夕方の 川べり: もやの 文が いちばん 長いので 5秒。合計 15.4秒
    oka: [['oka', 3400], ['mist', 5300], ['walk', 4000], ['title', 2700]] },      // 星の 夜の 丘: もやの 文が 長いので 5.3秒。合計 15.4秒
  SEA: { sky: ['#0c0c28', '#402c70', '#f0a888', '#a8dcfc'], sun: '#f8d820', sea: ['#2c7cd0', '#58b8ec'], sand: ['#f0d090', '#d0a860'], mist: '#e8ecf4' },      // 海の 色の もと(コースの opening に 書いた ものが 優先)
  SATO: { sky: ['#58b8f0', '#98d8f8'], eve: ['#c86880', '#fcb060'], hill: ['#78b070', '#4c8c4c'], field: ['#d8d058', '#b8c448', '#808c28'], water: ['#2c7cd0', '#58b8ec'], ground: ['#e8c888', '#b89858'], mist: '#e8ecf4' },      // 里山の 色の もと: 空(上・下)、夕方の 空(おしまい)、山(遠く・近く)、田んぼ(2色と あぜ)、小川、広場と 道
  KAWABE: { sky: ['#54387c', '#d8586c', '#f8b068'], sun: '#fce078', hill: ['#8c5088', '#543c78'], water: ['#5848b0', '#a890f0'], dusk: ['#241c50', '#6c3474', '#e08058'], bed: ['#84808c', '#b4b0b8', '#5c5868'], grass: ['#a87c20', '#80601c', '#584418'], plume: ['#f0d8a0', '#c8a460'], ground: ['#d89458', '#a86838'], hub: ['#d82800', '#f8d820', '#00e8d8', '#f878f8'], mist: '#e8e4f0' },      // 夕方の 川べりの 色の もと: 空(上・中・下)、夕日、山(遠く・近く)、川、日が しずんだ あとの 空(おしまい)、川原(地・石・かげ)、草、すすき(穂・かげ)、道、水車の じく 4つ
  OKA: { sky: ['#060818', '#10245c', '#34649c'], moon: '#f8f0c0', hill: ['#16304c', '#174848'], grass: ['#1c5c58', '#2c7c74', '#b0ccd8'], ground: ['#7868b8', '#544890'], flower: ['#f8e050', '#fcfcfc'], firefly: '#d8f878', dome: ['#58b8f0', '#2c70b8', '#b0e0fc'], wall: ['#a8acb8', '#6c7084'], scope: '#fc9838', mist: '#8890b0' },      // 星の 夜の 丘の 色の もと: 空(上・中・下。はじめから さいごまで 夜)、月、丘(遠く・近く)、草(地・葉・月に 光る 銀色)、道、月見草(花・まん中)、ホタル、天文台の 屋根(地・かげ・光)、かべ、望遠鏡、もや
  NEWS_TITLE: 'あたらしく なったよ',
  NEWS: ['まちがえても、次の 問題に 正解すると リベンジ成功! 経験値が ふえる', '勝った敵が、旅の おともに なることが ある', 'メニューの「オープニング」で、物語が 見られる'],
  /* コースの opening。{ place, 色, lines: 文 3つ }。知らない 場所や、文が 足りない ときは null(今までの ムービー) */
  opening: function (course) {
    const o = course.opening, l = (course.intro || []).slice(0, 3);
    if (!o || !Object.prototype.hasOwnProperty.call(MOVIE.PLACES, o.place) || l.length < 3) return null;
    return Object.assign({}, { sea: MOVIE.SEA, sato: MOVIE.SATO, kawabe: MOVIE.KAWABE, oka: MOVIE.OKA }[o.place], o, { lines: l });
  },
  scenes: function (cast) { return cast.opening ? MOVIE.PLACES[cast.opening.place] : MOVIE.SCENES; },
  /* 出る 顔ぶれ。魔王 = 「ほかの ボスを たおすと 入れる ダンジョン」の ボス、4体の ボス = その 条件の ボス、ザコ = はじめの 草原の 敵 */
  cast: function (course) {
    const en = course.enemies || {}, sp = course.sprites || {}, ds = course.dungeons || {}, op = MOVIE.opening(course);
    if (op) return { title: course.title || '', maou: null, bosses: [], foe: null, opening: op };      // opening が ある コースでは、条件つきの ダンジョンが あっても 魔王や ボスを 出さない
    const one = function (id) { const E = en[id]; if (!E || !sp[E.sprite]) return null; const r = expandSprite(sp[E.sprite]); return { id: id, name: E.name, w: r[0].length, h: r.length }; };
    const seals = function (d) { return (d.need || []).filter(function (f) { return /^boss:/.test(f); }).map(function (f) { return f.slice(5); }); };
    const main = Object.keys(ds).map(function (k) { return ds[k]; }).filter(function (d) { return !d.extra && seals(d).length; }).sort(function (a, b) { return seals(b).length - seals(a).length; })[0];
    const foes = OTOMO.list(course).concat(Object.keys(en).filter(function (id) { return !en[id].boss; }));
    return { title: course.title || '', maou: main ? one(main.boss) : null, bosses: main ? seals(main).map(one).filter(Boolean) : [], foe: foes.map(one).filter(Boolean)[0] || null };
  },
  /* 流す 場面 [{ id, at, ms }] */
  plan: function (cast) {
    let at = 0;
    return MOVIE.scenes(cast).filter(function (s) { return (s[0] !== 'maou' || cast.maou) && (s[0] !== 'seal' || cast.bosses.length); }).map(function (s) { const o = { id: s[0], at: at, ms: s[1] }; at += s[1]; return o; });
  },
  total: function (plan) { const l = plan[plan.length - 1]; return l.at + l.ms; },
  text: function (id, cast, name) {
    if (cast.opening) { const l = cast.opening.lines[MOVIE.scenes(cast).findIndex(function (s) { return s[0] === id; })]; return l ? l.replace('{n}', name).replace(/。(?=.)/g, '。\n') : ''; }      // 文の 切れ目で 行を かえる
    const n = cast.bosses.length;
    return { night: 'ある夜、北の城に あかりが ともった。', maou: cast.maou ? cast.maou.name : '', seal: '城の門には ' + n + 'つの封印。\nかぎを にぎるのは、' + n + '体の ボス。',
      dawn: name + 'は 町を 出た。\nまちがえても、もう一度 いどめばいい。', title: '' }[id];
  },
  /* 場面 id の t ミリ秒の、キャラクターと 封印の 置き場所(後ろから 順に かく)。still = 動きを へらす(さいごの 形の 静止画) */
  items: function (id, t, cast, still) {
    const W = MOVIE.W, H = MOVIE.H, out = [], ms = MOVIE.scenes(cast).filter(function (s) { return s[0] === id; })[0][1]; if (still) t = ms;
    const k = function (a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }, ease = function (v) { return 1 - (1 - v) * (1 - v); };
    const fit = function (c, size) { const s = Math.max(1, Math.floor(size / Math.max(c.w, c.h))); return { w: c.w * s, h: c.h * s }; };
    if (cast.opening) {                                  // 主人公だけ。町から 右へ 歩く
      if (id === 'walk') out.push({ k: 'hero', x: 44 + 68 * k(500, 3800), y: 124 - (!still && t > 500 && t < 3800 && Math.floor(t / 180) % 2 ? 2 : 0), w: 48, h: 48 });
      else if (id === 'title') out.push({ k: 'hero', x: 112, y: 124, w: 48, h: 48 });
    } else if (id === 'maou') {
      const z = fit(cast.maou, 128), y = H - 10 - z.h;
      out.push({ k: 'maou', id: cast.maou.id, x: (W - z.w) / 2, y: y + (H - y) * (1 - ease(k(150, 1600))), w: z.w, h: z.h });
    } else if (id === 'seal') {
      const n = cast.bosses.length, cell = W / n, step = Math.min(650, 2600 / n), cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), ss = Math.min(32, Math.floor(84 / cols) - 6);
      cast.bosses.forEach(function (b, i) {
        const at = 250 + i * step, z = fit(b, Math.min(48, cell)), y = H - 8 - z.h;
        if (t >= at) out.push({ k: 'boss', id: b.id, i: i, x: cell * i + (cell - z.w) / 2, y: y + (H - y) * (1 - ease(k(at, at + 300))), w: z.w, h: z.h });
        const gx = W / 2 + (i % cols - (cols - 1) / 2) * (ss + 8) - ss / 2, gy = 66 + (Math.floor(i / cols) - (rows - 1) / 2) * (ss + 6) - ss / 2, q = ease(k(at + 350, at + 600));
        if (t >= at + 350) out.push({ k: 'seal', i: i, x: gx, y: gy - (gy + ss) * (1 - q), w: ss, h: ss });
      });
    } else if (id === 'dawn' || id === 'title') {
      const foot = 172, step = function (off) { return !still && id === 'dawn' && t < 3200 && Math.floor((t + off) / 180) % 2 ? 2 : 0; };
      const hx = id === 'title' ? 112 : 26 + 124 * k(400, 3200);
      if (cast.foe) { const z = fit(cast.foe, 32), end = id === 'title' ? 72 : 106; out.push({ k: 'foe', id: cast.foe.id, x: id === 'title' ? end : -36 + (end + 36) * k(1000, 3200), y: foot - z.h - step(90), w: z.w, h: z.h }); }
      out.push({ k: 'hero', x: hx, y: foot - 48 - step(0), w: 48, h: 48 });
    }
    return out.map(function (o) { o.x = Math.round(o.x); o.y = Math.round(o.y); return o; });
  },
  /* 見た 印(セーブの seen)。movie = ムービー、news = 「あたらしく なったよ」 */
  clean: function (d) { const o = {}; ['movie', 'news'].forEach(function (k) { if (d && typeof d === 'object' && Object.prototype.hasOwnProperty.call(d, k) && d[k]) o[k] = 1; }); return o; },
  /* はじめから・記録のことばで 作った 新しい 記録に、前の セーブの 印を 引きつぐ */
  keep: function (st, old) { st.seen = Object.assign(MOVIE.clean(st.seen), MOVIE.clean(old && old.seen)); return st; },
  /* はじめの 文: ムービーを 流したあとは さいごの 1つ(行き先と 操作)だけ */
  intro: function (course, played) { const l = course.intro || []; return played ? l.slice(-1) : l; }
};

M.movie = MOVIE;

/* ===== 7b1. おしまい(コースの ending。書かない コースでは 何も しない)=====
   さいごの ボスに はじめて 勝ったら、場面(オープニングと 同じ しくみの 絵と 文)→「〇〇 クリア!」の 画面 → 「つぎの 大地へ」「この 大地で つづける」。書き方は docs/course-format.md。
   見た 印は セーブの flags.ending(2つの ボタンの どちらかを 押した とき)。記録のことばには 入らない。画面は M.start の endingPlay・clearScreen・landScreen */
const ENDING = {
  MS: 5000,
  /* 正しく 書いて ある ときだけ { boss, place, text, bgm, … }。色や 物は、同じ 場所の opening に 書いた ものを 引きつぐ */
  get: function (course) {
    const e = course.ending, op = course.opening; if (!e || !e.text || !(course.enemies || {})[e.boss] || !Object.prototype.hasOwnProperty.call(MOVIE.PLACES, e.place)) return null;
    return Object.assign({}, { sea: MOVIE.SEA, sato: MOVIE.SATO, kawabe: MOVIE.KAWABE, oka: MOVIE.OKA }[e.place], op && op.place === e.place ? op : {}, e);
  },
  due: function (course, st) { const e = ENDING.get(course), f = (st && st.flags) || {}; return !!(e && f['boss:' + e.boss] && !f.ending); },
  cast: function (course) { return { title: '', maou: null, bosses: [], foe: null, opening: ENDING.get(course) }; },
  plan: function () { return [{ id: 'end', at: 0, ms: ENDING.MS }]; },
  /* 「大地を えらぶ」に ならべる もの。いま 公開している コース。draft が true(アドレスの &draft=1)の ときだけ、まだ 公開しない 大地も(has(id) = ファイルが ある もの だけ) */
  lands: function (list, today, draft, has) { const v = visibleCourses(list, today); return (list || []).filter(function (c) { return v.indexOf(c) >= 0 || (draft && c.draft && has(c.id)); }); }
};
M.ending = ENDING;

/* ===== 7b2. 印(flags)で 変わる 地図の 絵・曲・文 =====
   tileOf:  legend の tileWhen: { flag, tile } … 印が 立つと 絵が 変わる。[{ flag, tile }, …] と いくつも 書くと、印が 立って いる ものの うち いちばん 後ろの 絵
   bgmOf:   maps の bgmWhen: { flag, bgm } … 印が 立つと 曲が 変わる
   gather:  event { type: 'gather', of: ダンジョンID, none, some, open, done } … of の need が いくつ そろったかで 文を えらぶ。some の {k} は のこりの 数、done は その ダンジョンの ボスに 勝ったあと
   floorTypes: ダンジョンの 階の types: { 敵ID: [型…] } … その 階では、その 敵が この 型だけを 出す(書かなければ 敵の types) */
const WHEN = {
  tileOf: function (c, flags) { const l = [].concat(c.tileWhen || []); for (let i = l.length - 1; i >= 0; i--) if (flags && flags[l[i].flag]) return l[i].tile; return c.tile; },
  bgmOf: function (m, flags) { return m.bgmWhen && flags && flags[m.bgmWhen.flag] ? m.bgmWhen.bgm : m.bgm || 'field'; },
  gather: function (course, ev, flags) {
    const d = course.dungeons[ev.of], need = d.need || [], k = need.filter(function (f) { return !(flags || {})[f]; }).length;
    return ((flags || {})['boss:' + d.boss] ? ev.done : !k ? ev.open : k === need.length ? ev.none : ev.some).replace('{k}', k);
  },
  floorTypes: function (f, eid) { return f && f.types && Object.prototype.hasOwnProperty.call(f.types, eid) ? f.types[eid] : null; }
};
M.when = WHEN;

/* ===== 7c. 町の人の せりふの 出し分け =====
   event の lines は、文字列(いつでも)か、条件つきの 文 { text, first: true } = はじめて 話すとき だけ、{ text, before: ボスの敵ID } = 勝つ前だけ、{ text, after: ボスの敵ID } = 勝ったあとだけ。
   話した 印は flags の talk:<event の id>(first を 使う ときは event に id を 書く)。印の ない 古い セーブは「はじめて」に なる */
const TALK = {
  key: function (ev) { return 'talk:' + ev.id; },
  first: function (ev) { return !!ev.id && ev.lines.some(function (l) { return !!l.first; }); },
  lines: function (ev, flags) {
    flags = flags || {};
    return ev.lines.filter(function (l) {
      if (typeof l === 'string') return true;
      return !(l.first && flags[TALK.key(ev)]) && !(l.before && flags['boss:' + l.before]) && !(l.after && !flags['boss:' + l.after]);
    }).map(function (l) { return typeof l === 'string' ? l : l.text; });
  }
};
M.talk = TALK;

/* ===== 7d. お手本(コースの otehon。型ID → お手本)=====
   習っていない 型を、はじめて 解く 前に 1回だけ 例で 見せる。書いていない 型・コースでは 何も しない。書き方は docs/course-format.md の「お手本」。
   見た 印は セーブの flags の otehon:<型ID>(記録のことばには 入らない。印の ない 古い セーブは「まだ 見ていない」に なる)。画面は M.start の otehonPlay */
const OTEHON = {
  get: function (course, id) { const o = course.otehon; return o && Object.prototype.hasOwnProperty.call(o, id) && course.types[id] ? o[id] : null; },
  list: function (course) { return Object.keys(course.otehon || {}).filter(function (id) { return !!OTEHON.get(course, id); }); },
  key: function (id) { return 'otehon:' + id; },
  seen: function (st, id) { return !!(st.flags && st.flags[OTEHON.key(id)]); },
  /* 1回の タップで 1つずつ 出す もの。k: think(考え方)/ q(例の 問題)/ step(解き方の 1行)/ ans(答え)/ next(練習の 前の ひとこと。見直しでは 出さない)。fig は その ときの 図(書いていない 行は 前の 図の まま、null なら 図を 消す) */
  stages: function (D, review) {
    let fig = D.fig || null; const step = function (s) { fig = s.fig === undefined ? fig : s.fig; return { k: 'step', head: s.head || '', e: s.e, t: s.t, fig: fig }; };
    return [{ k: 'think' }, { k: 'q', fig: fig }].concat(D.steps.map(step), [{ k: 'ans', fig: fig }], (D.after || []).map(step), review ? [] : [{ k: 'next', fig: fig }]);
  },
  /* 問題 q が 例と 同じ 問題か。ふつうは、式(expr)が 例と 同じ 文字か、問題文が 例の 文字で 始まる もの。例の 書き方が それだけで ない 型は、
     お手本に same: { expr: 式, text: 問題文に ある 文字, fig: 図の データに ある 文字(JSON。いくつも あれば [ … ]), ans: [正解] } と 書く(書いた ものが 全部 合えば 同じ 問題) */
  isExample: function (D, q) { return D.same ? (D.same.expr === undefined || q.expr === D.same.expr) && (D.same.text === undefined || q.text.indexOf(D.same.text) >= 0) && (D.same.fig === undefined || [].concat(D.same.fig).every(function (t) { return JSON.stringify(q.fig || '').indexOf(t) >= 0; })) && (D.same.ans === undefined || (q.answers || []).join() === D.same.ans.join()) : q.expr === D.q || q.text.indexOf(D.q) === 0; },
  /* 練習の 1問。本番の 問題 q とも、例の 問題とも ちがう もの。作れなければ null(練習なしで 本番へ) */
  practice: function (course, ref, q, seedFn) {
    const D = OTEHON.get(course, typeId(ref)), main = REVENGE.sig(q), figOnly = !!(D.same && D.same.fig);      // figOnly: 文は いつも 同じで 図だけが ちがう 型。ほかの 型は、図の 向きだけ ちがう 同じ 文の 問題も 出さない
    for (let k = 0; k < 60; k++) { const p = safeQuestion(course, [ref], ref, seedFn); if (p && !OTEHON.isExample(D, p) && REVENGE.sig(p) !== main && (figOnly || p.text !== q.text || (p.expr || '') !== (q.expr || ''))) { p.practice = true; return p; } }
    return null;
  },
  /* 文を、空白(もとの まま)と「、。」の 後ろで 切った ひとまとまりに 分ける。分数などの { } の 中では 切らない。
     「3 + 2」「× {3/2}」の ように 記号で つながる 式は、空白が あっても 1つに する */
  chunks: function (src) {
    const s = keepCoord(String(src)), raw = []; let b = '', depth = 0;
    const flush = function () { if (b) raw.push(b.split(NBS).join(' ')); b = ''; };
    for (let i = 0; i < s.length; i++) {
      const c = s[i]; if (c === '{') depth++; else if (c === '}') depth--;
      if (!depth && /\s/.test(c)) { flush(); while (i + 1 < s.length && /\s/.test(s[i + 1])) b += s[i++]; b += s[i]; flush(); continue; }
      b += c; if (!depth && /[、。]/.test(c) && !/[、。」』)]/.test(s[i + 1] || '')) flush();
    }
    flush();
    const OP = /^\(?[-+±×÷=<>]$/, LEFT = /^[-+±(]*[\d√{a-z][\d√{}a-z^_.\/ +×÷=()-]*(?:\([^)]*\))?$/, RIGHT = /^[-+±(]*[\d√{a-z]/, out = [];
    for (let i = 0; i < raw.length; i++) {
      const l = out.length;
      if (OP.test(raw[i]) && /^\s+$/.test(raw[i + 1] || '') && RIGHT.test(raw[i + 2] || '')) {
        const left = l > 1 && /^\s+$/.test(out[l - 1]) && LEFT.test(out[l - 2]) ? out.splice(l - 2).join('') : '';
        out.push(left + raw[i] + raw[i + 1] + raw[i + 2]); i += 2;
      } else out.push(raw[i]);
    }
    return out;
  },
  /* 考え方・ひとことの HTML。式の ある ひとまとまりを span.ofm(CSS で inline-block)で 包み、2√3 や {1/3}こ分 を とちゅうで 改行しない。行の はばより 長い 式だけは 中で 折り返す */
  html: function (src) { return OTEHON.chunks(src).map(function (c) { let h = mathHTML(c); if (BW_JA.test(c) && h.indexOf('<bw>') < 0) h = '<bw>' + h + '</bw>'; return /\S\s+\S|[{^]|√[\da-z]/.test(c) ? '<span class="ofm">' + h + '</span>' : h; }).join(''); }
};
M.otehon = OTEHON;

/* ===== 8. ブラウザ部 ===== */
const BGM = {
  /* オープニング(46 拍 = 13.8 秒。くり返す前に ムービーが 終わる) */
  movie: { tempo: 100, lead: 'A3:3 E4:3 D4:2 F3:2 E3:2 F3:2 G#3:2 A3:2 C4:1 A3:2 D4:1 A3:2 E4:1 G#3:3 C4:2 E4:2 G4:2 A4:2 G4:2 E4:1 D4:1 G4:2 C5:6',
    bass: 'A2:8 F2:4 E2:4 A2:6 E2:6 C3:6 F2:4 G2:2 C3:8' },
  town: { tempo: 110, lead: 'A4:2 C5:2 F5:4 E5:2 D5:2 C5:4 Bb4:2 D5:2 G5:4 F5:2 E5:2 C5:4 A4:2 C5:2 F5:2 A5:2 G5:3 F5:1 D5:4 C5:2 D5:2 E5:2 G5:2 F5:6 -:2',
    bass: 'F3:4 C3:4 D3:4 A2:4 Bb2:4 G2:4 C3:4 C3:4 F3:4 A2:4 Bb2:4 Bb2:4 C3:4 C3:4 F3:6 -:2' },
  field: { tempo: 132, lead: 'E4:2 G4:2 C5:3 B4:1 A4:2 G4:2 E4:4 F4:2 A4:2 D5:3 C5:1 B4:2 G4:2 D4:4 E4:2 G4:2 C5:2 E5:2 D5:3 C5:1 A4:4 G4:2 A4:1 B4:1 C5:2 D5:2 C5:6 -:2',
    bass: 'C3:4 G3:4 A3:4 E3:4 F3:4 D3:4 G3:4 G2:4 C3:4 E3:4 F3:4 A3:4 G3:4 G2:4 C3:6 -:2' },
  dungeon: { tempo: 96, lead: 'A3:2 C4:2 E4:2 C4:2 B3:2 D4:2 E4:4 A3:2 C4:2 F4:2 E4:2 D4:2 B3:2 C4:4 E4:3 D4:1 C4:2 B3:2 A3:2 C4:2 B3:4 G#3:2 B3:2 D4:2 B3:2 A3:6 -:2',
    bass: 'A2:8 E2:8 F2:8 E2:8 A2:8 G2:8 E2:8 A2:8' },
  battle: { tempo: 168, lead: 'D4:1 D4:1 F4:1 A4:1 D5:2 C5:1 A4:1 Bb4:2 A4:1 G4:1 A4:4 D4:1 D4:1 F4:1 A4:1 D5:2 E5:1 F5:1 E5:2 D5:1 C#5:1 D5:4 F5:2 E5:1 D5:1 C5:2 A4:2 Bb4:2 A4:1 G4:1 F4:4 G4:1 A4:1 Bb4:1 G4:1 A4:2 C#5:2 D5:6 -:2',
    bass: 'D3:2 D3:2 D3:2 D3:2 Bb2:2 Bb2:2 A2:2 A2:2 D3:2 D3:2 D3:2 D3:2 C3:2 C3:2 D3:2 D3:2 F3:2 F3:2 C3:2 C3:2 Bb2:2 Bb2:2 F2:2 F2:2 G2:2 G2:2 A2:2 A2:2 D3:4 D3:2 -:2' },
  boss: { tempo: 150, lead: 'E4:3 E4:1 G4:2 F#4:2 E4:2 B4:2 A4:4 E4:3 E4:1 G4:2 A4:2 B4:2 D5:2 C5:4 B4:1 C5:1 B4:1 A4:1 G4:2 E4:2 F#4:2 D#4:2 E4:4 E5:2 D5:2 C5:2 B4:2 A4:2 F#4:2 D#4:2 B3:2',
    bass: 'E2:2 E3:2 E2:2 E3:2 C3:2 C3:2 D3:2 D3:2 E2:2 E3:2 E2:2 E3:2 A2:2 A2:2 C3:2 C3:2 G2:2 G2:2 E2:2 E2:2 B2:2 B2:2 E2:2 E2:2 C3:2 C3:2 A2:2 A2:2 B2:2 B2:2 B2:2 B2:2' }
};
const SFX = {
  cursor: [[880, 0.04]], ok: [[660, 0.07], [990, 0.12]], ng: [[196, 0.12], [147, 0.2]], hit: [[220, 0.05], [110, 0.08]], hurt: [[130, 0.08], [98, 0.15]],
  encounter: [[330, 0.06], [466, 0.06], [330, 0.06], [466, 0.06], [660, 0.12]], stairs: [[440, 0.05], [330, 0.05], [220, 0.08]],
  chest: [[523, 0.06], [659, 0.06], [784, 0.12]], heal: [[523, 0.08], [784, 0.08], [1047, 0.15]], flee: [[660, 0.05], [440, 0.05], [330, 0.08]],
  win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25]], level: [[392, 0.1], [523, 0.1], [659, 0.1], [523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.35]],
  revenge: [[392, 0.07], [523, 0.07], [784, 0.12], [659, 0.07], [1047, 0.28]],
  title: [[440, 0.12], [554, 0.12], [659, 0.12], [880, 0.12], [740, 0.12], [880, 0.12], [1109, 0.45]], lose: [[330, 0.2], [262, 0.2], [196, 0.4]]
};
/* ---------- 楽器 ----------
   楽器(GAKKI)は、1つの 音を (ctx, out, 高さHz か 0, はじまる 時, 長さ秒, つなぎ) で 予約し、使った 部品 { src: 鳴る もと, all: 全部 } を 返す。鳴り終わったら 片づけるのは 呼んだ 側。
   つなぎは { from: 前の 音の 高さ か 0, tie: 次の 音へ つなぐか }。笛と ハーモニカだけが 使う。moto の ある 楽器(はじく 音・太鼓)は、音の もとを 1回だけ 計算して 使い回す(はじく 音は 高さごとに 1つ、太鼓は 1つ)。太鼓は 1打を 部品 1つで 鳴らす。
   コースは、組(KUMI)を 1つ 選ぶ(コースの oto)。組は lead・chord・bass・drum(字 → 楽器)と、パートごとの 大きさ level・ひびきへ 送る 量 send・和音を 低い 音から ずらす 秒数 zure。
   もう 聞こえない 音(はじめの 0.03% より 小さい)は 早めに 止める(スマホを 軽くする ため)。 */
/* 1回だけ 作って 使い回す もの(音の 時計 ctx ごと) */
function motoOf(ctx, key, make) { const B = ctx.__moto || (ctx.__moto = {}); return B[key] || (B[key] = make()); }
/* ---------- 音の もと ----------
   楽器の moto(高さHz か 0, 長さ秒) → { name, sec: もとの 長さ, men: 1秒の 点の 数の めやす, nakute: 作れない とき、その 音を 鳴らさない だけに するか, calc(点の ならび d, 1秒の 点の 数, N) }。
   点の 数は、音の 時計の 速さの 1/N(men に いちばん 近く なる N)。calc は とちゅうで yield する(少しずつ 作って、画面を 止めない)。6曲ぶんで 5MB を こえない ように、はじく 音と シンバルは 点を 半分に し、いちばん 長く 鳴らす 所までの 長さで 作る(kumiMoto が 決める) */
function* motoCalc(ctx, m) {
  const B = ctx.__moto || (ctx.__moto = {}); if (B[m.name]) return; const N = Math.max(1, Math.round(ctx.sampleRate / m.men)), rate = ctx.sampleRate / N, d = new Float32Array(Math.ceil(m.sec * rate)); yield* m.calc(d, rate, N);
  if (B[m.name]) return; const b = ctx.createBuffer(1, d.length, rate); b.getChannelData(0).set(d); B[m.name] = b;
}
/* 音の もとを 出す。まだ なければ、ここで 作る。ctx.__plan: kumiMoto が 決めた 長さ。ctx.__nai: 作れなかった 太鼓 */
function motoNow(ctx, m) {
  const B = ctx.__moto || (ctx.__moto = {}), X = ctx.__nai || (ctx.__nai = {}); if (B[m.name]) return B[m.name]; if (X[m.name]) return null;
  try { const g = motoCalc(ctx, ctx.__plan && ctx.__plan[m.name] || m); while (!g.next().done); return B[m.name]; } catch (e) { if (!m.nakute) throw e; console.error(e); X[m.name] = 1; return null; }
}
/* いま 持って いる 音の もとの 大きさ(バイト。ひびきと「サー」も)*/
function motoBytes(ctx) { const B = ctx.__moto || {}; return Object.keys(B).reduce(function (n, k) { return n + (B[k].numberOfChannels ? B[k].length * B[k].numberOfChannels * 4 : 0); }, 0); }
/* 音の ふるい(Web Audio の BiquadFilter と 同じ 計算)。set(高さ) で 高さを 変えられる */
function furui(type, f, Q, SR) {
  let b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const go = function (x) { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
  go.set = function (f) {
    const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / (type === 'bandpass' ? 2 * Q : 2 * Math.pow(10, Q / 20)), a0 = 1 + al;
    if (type === 'bandpass') { b0 = al / a0; b1 = 0; b2 = -b0; } else if (type === 'lowpass') { b0 = (1 - c) / 2 / a0; b1 = 2 * b0; b2 = b0; } else { b0 = (1 + c) / 2 / a0; b1 = -2 * b0; b2 = b0; }
    a1 = -2 * c / a0; a2 = (1 - al) / a0;
  };
  go.set(f); return go;
}
/* 計算で 作る「サー」という 音の もと */
function ransuu(s) { return function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 1073741824 - 1; }; }
function saa(ctx) { return motoOf(ctx, 'saa', function () { const n = Math.floor(ctx.sampleRate), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = ransuu(54321); for (let i = 0; i < n; i++) d[i] = r(); return b; }); }
/* 倍音の 大きさ a(1つ目は 0)から 波の 形を 作る */
function nami(ctx, key, a) { return motoOf(ctx, key, function () { return ctx.createPeriodicWave(new Float32Array(a.length), new Float32Array(a)); }); }
/* 正弦波などを いくつか 重ねる。l: [[波の 形, 高さHz, 大きさ, 消える 速さ(秒), はじまりの ずれ(秒)], …]、at: 立ち上がりの 長さ、end(はじまる 時, 消える 速さ) → 止める 時、more(部品, 音量, その 行, はじまる 時) で 手を 加える */
function kasane(ctx, out, l, t, at, end, more) {
  const src = [], all = [];
  l.forEach(function (p) {
    const o = ctx.createOscillator(), g = ctx.createGain(), T = t + (p[4] || 0); o.type = p[0]; o.frequency.value = p[1];
    g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(p[2], T + at); if (more) more(o, g, p, T); else g.gain.setTargetAtTime(0, T + at, p[3]);
    o.connect(g); g.connect(out); o.start(T); o.stop(end(T, p[3])); src.push(o); all.push(o, g);
  });
  return { src: src, all: all };
}
/* 「サー」を 高さ f の まわりだけ 通して 短く 鳴らす。v: 前に 作った 部品に 足す。gain(音量) で 形を 決める */
function kosuri(ctx, out, v, f, q, t, end, gain, low, from) {
  const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = saa(ctx); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; gain(g.gain);
  n.connect(bp); v.src.push(n); v.all.push(n, bp, g);
  if (low) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = low; lp.Q.value = 0.5; bp.connect(lp); lp.connect(g); v.all.push(lp); } else bp.connect(g);
  g.connect(out); n.start(t, from || 0); n.stop(end); return v;
}
/* はじく 音。P: long ひびきの 長さ・sec もとの 長さ・top いちばん 高い 倍音・pos はじく 所・soft 高い 倍音の おさえ・dec 高い 倍音の 消える 速さ・yubi 指や ばちの 音 [なめらかさ, 長さ, 大きさ, 消える 速さ]・
   dou 胴の 音 [大きさ, 高さ, 消える 速さ]・at 立ち上がり・min/kiru/osae おさえる 時と 速さ */
function hajiku(P) {
  const play = function (ctx, out, f, t, len) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), off = t + Math.max(P.min, len * P.kiru); s.buffer = motoNow(ctx, play.moto(f));
    g.gain.setValueAtTime(1, t); g.gain.setTargetAtTime(0, off, P.osae); s.connect(g); g.connect(out); s.start(t); s.stop(off + P.osae * 8); return { src: [s], all: [s, g] };      // 次の 音の 前に、そっと 弦を おさえる
  };
  play.moto = function (f, len) {
    return { name: P.name + f.toFixed(2), men: 24000, sec: len ? Math.min(P.sec, Math.max(P.min, len * P.kiru) + P.osae * 6) : P.sec, calc: function* (d, rate, N) {
      const n = d.length;
      for (let k = 1; k <= 24 && f * k < P.top; k++) {      // 弦を はじいた 形。高い 音ほど 小さく、早く 消える。G: 点を へらした ために 高い 音が 小さく 鳴る 分を、先に 大きくして おく
        const tau = P.long / (1 + P.dec * k), w = 2 * Math.PI * f * k / rate, G = Math.pow(N * Math.sin(w / 2 / N) / Math.sin(w / 2), 2), e = Math.exp(-1 / (rate * tau)), c = e * Math.cos(w), s = e * Math.sin(w), m = Math.min(n, Math.floor(tau * 9 * rate) + 1);
        let x = Math.abs(Math.sin(k * Math.PI * P.pos)) / k * Math.exp(-f * k / P.soft) * G, y = 0;      // 1つずつ まわして 進める(毎回 sin を 計算するより ずっと 速い)
        for (let i = 0; i < m; i++) { d[i] += y; const z = x * c - y * s; y = x * s + y * c; x = z; } yield;
      }
      let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i]));
      const r = ransuu(777), Y = P.yubi, D = P.dou, tail = rate * 0.05; let y = 0;
      for (let i = 0; i < n; i++) {
        const s = i / rate; let v = d[i] / pk;
        if (s < Y[1]) { y += Y[0] * (r() - y); v += y * Y[2] * Math.exp(-s / Y[3]) + D[0] * Math.sin(2 * Math.PI * D[1] * s) * Math.exp(-s / D[2]); for (let j = 1; j < N; j++) y += Y[0] * (r() - y); }
        d[i] = v * Math.min(1, s / P.at) * Math.min(1, (n - i) / tail) * 0.8;
      }
    } };
  };
  return play;
}
/* 音の もとを 1つ 鳴らす(太鼓)。作れない 機械では null(鳴らさない)*/
function hitotsu(moto) {
  const play = function (ctx, out, f, t) { const b = motoNow(ctx, moto()); if (!b) return null; const s = ctx.createBufferSource(); s.buffer = b; s.connect(out); s.start(t); return { src: [s], all: [s] }; };
  play.moto = moto; return play;
}
/* 「サー」を ふるいに かけた 短い 音を d に 足す。z: { f: まん中の 高さ, q: せまさ, low: 高い 所を 切る [高さ, かど](なくても よい), v: 大きさ, up: 立ち上がり, hold: 消えはじめる 時, ring: 消える 速さ, end: 終わり, zure: はじまりの ずれ, from: 「サー」の 何秒目から }(秒)*/
function saaTasu(d, SR, z) {
  const r = ransuu(2027), bp = furui('bandpass', z.f, z.q, SR), lp = z.low ? furui('lowpass', z.low[0], z.low[1], SR) : function (x) { return x; }, T = z.zure || 0, a = Math.ceil(T * SR), n = Math.min(d.length, Math.floor((T + z.end) * SR)); for (let i = 0; i < Math.floor((z.from || 0) * SR); i++) r();
  for (let i = a; i < n; i++) { const s = i / SR - T; d[i] += lp(bp(r())) * z.v * (s < z.up ? s / z.up : s < z.hold ? 1 : Math.exp(-(s - z.hold) / z.ring)); }
}
/* だんだん 下がる 高さ(hi → lo、drop 秒)の、s 秒の 所の 波の 位置 */
function sagaru(hi, lo, drop) { const r = Math.log(lo / hi); return function (s) { return 2 * Math.PI * (hi === lo ? lo * s : s < drop ? hi * drop / r * (Math.exp(r * s / drop) - 1) : hi * drop / r * (lo / hi - 1) + lo * (s - drop)); }; }
/* 太鼓。低い 音と、その 2〜6倍の 音を いっしょに 下げながら 重ね、ばちや 手の 当たる 短い 音を 足す。hi・lo・drop: 高さの はじめ・終わり・下がる 長さ、up: 立ち上がり、
   mix・ring: 1〜6倍の 音の 大きさ(- は 波を 逆さに する。音割れを ふせぐ)と 消える 速さ、skin: 当たる 音の [高さ, 大きさ, 消える 速さ] */
function taiko(name, D) {
  return hitotsu(function () {
    return { name: name, men: 48000, sec: 0.05 + D.ring[0] * 7, nakute: true, calc: function* (d, SR) {
      const ph = sagaru(D.hi, D.lo, D.drop), up = D.up, hold = up + 0.008, a = D.mix.slice(), e = D.ring.map(function (r) { return Math.exp(-1 / (r * SR)); });
      for (let i = 0; i < d.length; i++) {
        const s = i / SR, p = ph(s), c = 2 * Math.cos(p); let y = Math.sin(p), z = 0, v = 0;
        for (let k = 0; k < a.length; k++) { if (s > hold) a[k] *= e[k]; v += a[k] * y; const w = c * y - z; z = y; y = w; }
        d[i] = s < up ? v * s / up : v; if (i % 2048 === 2047) yield;
      }
      saaTasu(d, SR, { f: D.skin[0], q: 0.8, low: [D.skin[0] * 1.8, 1], v: D.skin[1], up: up / 2, hold: up / 2 + 0.004, ring: D.skin[2], end: 0.19 });
    } };
  });
}
/* ふち・木・鈴・貝がら。D: { nami: [[高さ, 大きさ, 消える 速さ, はじまりの ずれ], …], at: 立ち上がり, ue: 打った ときだけ 何倍 高いか, saa: [saaTasu の z, …], sec: 長さ } */
function komono(name, D) {
  return hitotsu(function () {
    return { name: name, men: 48000, sec: D.sec, nakute: true, calc: function* (d, SR) {
      for (const p of D.nami || []) { const ph = sagaru(p[0] * (D.ue || 1), p[0], 0.012), T = p[3] || 0; for (let i = Math.ceil(T * SR); i < d.length; i++) { const s = i / SR - T; d[i] += Math.sin(ph(s)) * p[1] * (s < D.at ? s / D.at : Math.exp(-(s - D.at) / p[2])); } yield; }
      for (const z of D.saa || []) { saaTasu(d, SR, z); yield; }
    } };
  });
}
/* シンバルの ような 音。「サー」の 高い 所を 切り、鳴った あとも だんだん 暗く する。up: 立ち上がり、ring: 消える 速さ、from・to・dark: 切る 高さの はじめ・終わり・変わる 速さ、vol: 大きさ */
function cymbal(name, D) {
  return hitotsu(function () {
    return { name: name, men: 24000, sec: D.up + Math.min(2.5, D.ring * 7), nakute: true, calc: function* (d, rate, N) {
      const SR = rate * N, r = ransuu(2027), hp = furui('highpass', 480, 0.6, SR), l1 = furui('lowpass', D.from, 0.6, SR), l2 = furui('lowpass', D.from, 0.6, SR); for (let i = 0; i < Math.floor(0.3 * SR); i++) r();
      for (let i = 0; i < d.length * N; i++) {      // もとの 細かさで 計算して、N こに 1つ 使う(高い 音は もう 切って あるので 同じに 聞こえる)
        const s = i / SR; if (i % 16 === 0) { const q = (i + 8) / SR, f = q < D.up ? D.from : D.to + (D.from - D.to) * Math.exp(-(q - D.up) / D.dark); l1.set(f); l2.set(f); }
        const v = l2(l1(hp(r()))); if (i % N === 0) d[i / N] = v * D.vol * (s < D.up ? s / D.up : Math.exp(-(s - D.up) / D.ring)); if (i % 2048 === 2047) yield;
      }
    } };
  });
}
/* 弓で ひく 弦。少しずつ 高さの ちがう 3つの 音を 重ねる */
function yumi(low) {
  return function (ctx, out, f, t, len) {
    const a = [0]; for (let k = 1; k <= 14; k++) a.push(Math.exp(-k / 4.2) / Math.pow(k, 0.7));      // 高い 倍音を おさえる
    const w = nami(ctx, 'yumi', a), up = Math.min(low ? 0.10 : 0.22, len * 0.35), off = t + Math.max(up, len - 0.04), rel = Math.min(0.11, 0.04 + len * 0.06), g = ctx.createGain(), lp = ctx.createBiquadFilter(), v = { src: [], all: [lp, g] };
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + up); g.gain.setTargetAtTime(0, off, rel); lp.type = 'lowpass'; lp.frequency.value = low ? 900 : 1500; lp.Q.value = 0.3;
    [[-5, 0.34], [0, 0.40], [6, 0.30]].forEach(function (p) { const o = ctx.createOscillator(), n = ctx.createGain(); o.setPeriodicWave(w); o.frequency.value = f; o.detune.value = p[0]; n.gain.value = p[1]; o.connect(n); n.connect(lp); o.start(t); o.stop(off + rel * 7); v.src.push(o); v.all.push(o, n); });
    lp.connect(g); g.connect(out); return v;
  };
}
const KOGUITAR = { top: 4600, pos: 0.29, soft: 1700, dec: 0.3, yubi: [0.12, 0.15, 0.35, 0.008], dou: [0.1, 220, 0.03], at: 0.004, min: 0.12, kiru: 0.97, osae: 0.06 };
const SHAMISEN = { top: 5200, pos: 0.17, soft: 2600, dec: 0.22, yubi: [0.16, 0.12, 0.55, 0.010], dou: [0.16, 240, 0.022], at: 0.0025, min: 0.10, kiru: 0.95, osae: 0.06 };
const KIGUITAR = { top: 5000, pos: 0.21, soft: 2100, dec: 0.24, yubi: [0.12, 0.15, 0.3, 0.008], dou: [0.13, 108, 0.03], at: 0.003, min: 0.12, kiru: 0.97, osae: 0.08 };
const HUE = [0, 0.62, 0.17, 0.09, 0.025];      // 横笛の 倍音
const hueTop = (function () { let m = 0; for (let i = 0; i < 4096; i++) { let v = 0; for (let k = 1; k < HUE.length; k++) v += HUE[k] * Math.sin(2 * Math.PI * k * i / 4096); m = Math.max(m, Math.abs(v)); } return m; })();      // createPeriodicWave は いちばん 大きい 所を 1に そろえるので、もとの 大きさに もどす 数
const GAKKI = {
  /* 親指ピアノ: つめで 鉄の 板を はじいた、丸くて 短い 音と、木の 箱の「コッ」 */
  oyayubi: function (ctx, out, f, t, len) {
    const hold = 0.20 + 0.30 * Math.min(len, 1), off = t + len * 0.97;
    const v = kasane(ctx, out, [[1, 0.74, hold], [2, 0.13, hold * 0.45], [3, 0.05, 0.07], [5.3, 0.045, 0.022]].filter(function (p) { return f * p[0] <= 5000; }).map(function (p) { return ['sine', f * p[0], p[1], p[2]]; }), t, 0.006,
      function (T, d) { return Math.min(off + Math.min(0.10, d) * 8, T + 0.006 + d * 8); }, function (o, g, p) { g.gain.setTargetAtTime(0, t + 0.006, p[3]); g.gain.setTargetAtTime(0, off, Math.min(0.10, p[3])); });
    return kosuri(ctx, out, v, 420, 1.5, t, t + 0.12, function (g) { g.setValueAtTime(0.32, t); g.setTargetAtTime(0, t + 0.002, 0.012); });
  },
  /* 小さな ギター */
  koguitar: hajiku(Object.assign({ name: 'koguitar', long: 0.34, sec: 1.5 }, KOGUITAR)), koguitarLow: hajiku(Object.assign({ name: 'koguitarLow', long: 0.55, sec: 2.0 }, KOGUITAR)),
  /* 手で たたく 太鼓。指の はらで 打つ、明るく 丸い「トン」 */
  taikoKazu: taiko('taikoKazu', { hi: 190, lo: 105, drop: 0.06, up: 0.005, mix: [0.66, 0.46, -0.42, 0.28, -0.16], ring: [0.085, 0.06, 0.045, 0.035, 0.025], skin: [520, 0.8, 0.012] }),
  /* 貝がらを ふる「シャッ」。高い 所を けずった、かわいた 短い 音 */
  kaigara: komono('kaigara', { sec: 0.25, saa: [[1400, 0.90, 0, 0.026], [1000, 0.60, 0.012, 0.018]].map(function (p, i) { return { f: p[0], q: 1.1, low: [2400, 0.5], v: p[1], up: 0.010, hold: 0.012, ring: p[3], end: 0.3, zure: p[2], from: 0.1 + i * 0.3 }; }) }),
  /* 横笛: 続く 音は、前の 音の 高さから すばやく 移って つなぐ。長い 音だけ、あとから 少し ゆれる */
  yokobue: function (ctx, out, f, t, len, tsunagi) {
    const from = tsunagi.from, tie = tsunagi.tie, up = from ? Math.min(0.03, len * 0.2) : Math.min(0.05, len * 0.3), off = t + len + (tie ? 0.018 : -Math.min(0.05, len * 0.2)), end = off + (tie ? 0.015 : 0.055) * 8;
    const g = ctx.createGain(), o = ctx.createOscillator(), n = ctx.createGain(), v = { src: [o], all: [o, n, g] };
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + up); if (len > 0.5) g.gain.linearRampToValueAtTime(0.84, off); else g.gain.setValueAtTime(1, off); g.gain.setTargetAtTime(0, off, tie ? 0.015 : 0.055);
    o.setPeriodicWave(nami(ctx, 'hue', HUE)); n.gain.value = hueTop; o.frequency.setValueAtTime(from || f * 0.985, t); o.frequency.exponentialRampToValueAtTime(f, t + (from ? 0.02 : 0.035));
    if (len > 0.45) { const y = ctx.createOscillator(), h = ctx.createGain(); y.frequency.value = 5.2; h.gain.setValueAtTime(0, t); h.gain.setValueAtTime(0, t + 0.28); h.gain.linearRampToValueAtTime(8, t + 0.75); y.connect(h); h.connect(o.detune); y.start(t); y.stop(end); v.src.push(y); v.all.push(y, h); }
    o.connect(n); n.connect(g); o.start(t); o.stop(end); g.connect(out);
    kosuri(ctx, g, v, Math.min(f * 2, 4000), 1.1, t, end, function (a) { a.setValueAtTime(from ? 0.05 : 0.15, t); a.setTargetAtTime(0.04, t + 0.03, 0.05); }); v.src[v.src.length - 1].loop = true; return v;      // 息の 音
  },
  /* 三味線 */
  shamisen: hajiku(Object.assign({ name: 'shamisen', long: 0.30, sec: 1.1 }, SHAMISEN)), shamisenLow: hajiku(Object.assign({ name: 'shamisenLow', long: 0.42, sec: 1.5 }, SHAMISEN, { osae: 0.05 })),
  /* お祭りの 太鼓。張りの ある「ドン」。太鼓の ふちを 木の ばちで 打つ「カッ」。小さな 手持ち シンバルを 低くした「シャン」 */
  taikoShiki: taiko('taikoShiki', { hi: 145, lo: 66, drop: 0.08, up: 0.003, mix: [0.7, -0.42, 0.48, 0.44, 0.36, -0.26], ring: [0.12, 0.08, 0.065, 0.05, 0.04, 0.032], skin: [650, 1.1, 0.012] }),
  fuchi: komono('fuchi', { sec: 0.15, nami: [[410, 0.46, 0.018], [655, 0.44, 0.015], [980, 0.20, 0.010]], at: 0.002, ue: 1.06, saa: [{ f: 800, q: 1.4, v: 0.7, up: 0.002, hold: 0.003, ring: 0.008, end: 0.15 }] }),
  cymbalShiki: cymbal('cymbalShiki', { up: 0.006, ring: 0.11, from: 2400, to: 1100, dark: 0.09, vol: 0.44 }),
  /* ハーモニカ: ほんの 少し 高さの ちがう 2つの 音で「ふるえ」を 出す。長い 音は、息で ふくらんで 静まる */
  harmonica: function (ctx, out, f, t, len, tsunagi) {
    const from = tsunagi.from, tie = tsunagi.tie, up = Math.min(from ? 0.028 : 0.055, len * 0.3), off = t + len - (tie ? 0.004 : Math.min(0.05, len * 0.2)), end = off + (tie ? 0.014 : 0.045) * 8, top = from ? 0.92 : 0.9;
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(), w = nami(ctx, 'harmonica', [0, 1, 0.50, 0.34, 0.20, 0.12, 0.06, 0.035, 0.02]), v = { src: [], all: [lp, g] };
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(top, t + up); if (len > 0.5) { g.gain.linearRampToValueAtTime(1, t + len * 0.45); g.gain.linearRampToValueAtTime(0.78, off); } else g.gain.setValueAtTime(top, off); g.gain.setTargetAtTime(0, off, tie ? 0.014 : 0.045);
    lp.type = 'lowpass'; lp.frequency.value = Math.min(1500 + f * 1.6, 3600); lp.Q.value = 0.4;
    [[-2.1, 0.62], [2.1, 0.34]].forEach(function (p) { const o = ctx.createOscillator(), n = ctx.createGain(); o.setPeriodicWave(w); o.frequency.value = f + p[0]; n.gain.value = p[1]; o.connect(n); n.connect(lp); o.start(t); o.stop(end); v.src.push(o); v.all.push(o, n); });
    lp.connect(g); g.connect(out); kosuri(ctx, lp, v, 1400, 0.8, t, end, function (a) { a.value = 0.018; }); v.src[v.src.length - 1].loop = true; return v;      // 息の 音
  },
  /* 木の ギター */
  kiguitar: hajiku(Object.assign({ name: 'kiguitar', long: 0.5, sec: 1.5 }, KIGUITAR)), kiguitarLow: hajiku(Object.assign({ name: 'kiguitarLow', long: 0.75, sec: 2.0 }, KIGUITAR)),
  /* やわらかい 太鼓。布を まいた ばちで 打つ、角の ない「ボン」。木を たたく「コッ」 */
  taikoKawa: taiko('taikoKawa', { hi: 125, lo: 64, drop: 0.09, up: 0.01, mix: [0.72, -0.48, 0.52, 0.46, 0.32, -0.18], ring: [0.13, 0.085, 0.065, 0.05, 0.04, 0.03], skin: [380, 0.5, 0.014] }),
  mokugi: komono('mokugi', { sec: 0.2, nami: [[520, 0.58, 0.024], [835, 0.28, 0.015], [1240, 0.06, 0.008]], at: 0.003, ue: 1.04 }),
  /* 鉄琴: きらきらした 音。高い 所は 小さく、早く 消す */
  tekkin: function (ctx, out, f, t, len) {
    const hold = 0.26 + 0.42 * Math.min(len, 1);
    return kasane(ctx, out, [[1, 0.70, hold], [2, 0.07, hold * 0.6], [2.76, 0.085, 0.10], [4, 0.055, 0.07], [5.4, 0.02, 0.025]].filter(function (p) { return f * p[0] <= 5600; }).map(function (p) { return ['sine', f * p[0], p[1], p[2]]; }), t, 0.004,
      function (T, d) { return Math.min(T + len + Math.min(0.16, d) * 8, T + 0.004 + d * 8); }, function (o, g, p) { g.gain.setTargetAtTime(0, t + 0.004, p[3]); g.gain.setTargetAtTime(0, t + len, Math.min(0.16, p[3])); });
  },
  /* 弦: 弓で ひくように、やわらかく 広がる 音 */
  gen: yumi(false), genLow: yumi(true),
  /* 遠くで 鳴る 低い 太鼓。ゆっくり ひびく「ドーン」。小さな 鈴「チリ」。遠くで そっと 広がる 暗い「ファーン」 */
  taikoOka: taiko('taikoOka', { hi: 110, lo: 52, drop: 0.12, up: 0.011, mix: [0.76, -0.5, 0.56, 0.56, 0.42, -0.28], ring: [0.17, 0.11, 0.085, 0.065, 0.05, 0.04], skin: [420, 0.6, 0.016] }),
  suzu: komono('suzu', { sec: 0.41, nami: [[1175, 0.20, 0.05, 0], [1480, 0.14, 0.045, 0.018], [1760, 0.08, 0.04, 0.036]], at: 0.006 }),
  cymbalOka: cymbal('cymbalOka', { up: 0.06, ring: 0.3, from: 1900, to: 750, dark: 0.22, vol: 0.68 })
};
const KUMI = {
  /* 親指ピアノ・小さな ギター・手の 太鼓・貝がら */
  umibe: { lead: 'oyayubi', chord: 'koguitar', bass: 'koguitarLow', drum: { K: 'taikoKazu', M: 'kaigara' }, zure: 0.013, level: { lead: 0.54, chord: 0.32, bass: 0.35, drum: 0.40 }, send: { lead: 0.24, chord: 0.14, bass: 0.08, drum: 0.08 } },
  /* 横笛・三味線・お祭りの 太鼓・ふち・シンバル(S)*/
  matsuri: { lead: 'yokobue', chord: 'shamisen', bass: 'shamisenLow', drum: { K: 'taikoShiki', M: 'fuchi', S: 'cymbalShiki' }, zure: 0.011, level: { lead: 0.40, chord: 0.32, bass: 0.42, drum: 0.40 }, send: { lead: 0.26, chord: 0.18, bass: 0.10, drum: 0.10 } },
  /* ハーモニカ・木の ギター・やわらかい 太鼓・木 */
  yuugure: { lead: 'harmonica', chord: 'kiguitar', bass: 'kiguitarLow', drum: { K: 'taikoKawa', M: 'mokugi' }, zure: 0.014, level: { lead: 0.40, chord: 0.31, bass: 0.33, drum: 0.37 }, send: { lead: 0.26, chord: 0.16, bass: 0.08, drum: 0.10 } },
  /* 鉄琴・弦・遠い 太鼓・鈴・シンバル(S)*/
  hoshizora: { lead: 'tekkin', chord: 'gen', bass: 'genLow', drum: { K: 'taikoOka', M: 'suzu', S: 'cymbalOka' }, zure: 0, level: { lead: 0.54, chord: 0.27, bass: 0.27, drum: 0.38 }, send: { lead: 0.34, chord: 0.24, bass: 0.12, drum: 0.26 } }
};
const PARTS = ['lead', 'chord', 'bass', 'drum'], OKU = { dungeon: 1.9 };      // OKU: ひびきを 多くする 曲(ダンジョンは、遠くから 返るように)
/* ひびき: 計算で 作った 残響の もと */
function hibikiOf(ctx) {
  return motoOf(ctx, 'hibiki', function () {
    const n = Math.floor(ctx.sampleRate * 1.8), buf = ctx.createBuffer(2, n, ctx.sampleRate), r = ransuu(12345), e = Math.exp(-1 / (ctx.sampleRate * 0.4));
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let y = 0, a = 1; for (let i = 0; i < n; i++) { y += 0.4 * (r() - y); d[i] = y * a; a *= e; } }
    return buf;
  });
}
/* 1曲ぶんの つなぎ: パートごとの 入口 inp → 出口 out と ひびき。song: 曲の 名前、vol: その 曲の 大きさ */
function kumiOpen(ctx, K, out, song, vol) {
  const wet = ctx.createGain(), room = ctx.createConvolver(), inp = {}, all = [wet, room]; room.buffer = hibikiOf(ctx); wet.connect(room); room.connect(out);
  PARTS.forEach(function (p) { const g = ctx.createGain(), s = ctx.createGain(); g.gain.value = K.level[p] * vol; s.gain.value = K.send[p] * (OKU[song] || 1); g.connect(out); g.connect(s); s.connect(wet); inp[p] = g; all.push(g, s); });
  return { inp: inp, all: all };
}
/* 音符 1つを その 組の 楽器で 鳴らす。again: くり返しの 2周目から。重ねた 音は 低い 音から zure 秒ずつ ずらし、数に 合わせて 小さくする。知らない 太鼓の 字は 鳴らさない(検査で 見つける)*/
function kumiNote(ctx, K, inp, part, e, t, step, again) {
  const v = { src: [], all: [] }, len = e.len * step, add = function (w) { if (w) { v.src = v.src.concat(w.src); v.all = v.all.concat(w.all); } };
  if (part === 'drum') e.n.split('+').forEach(function (c) { if (K.drum[c]) add(GAKKI[K.drum[c]](ctx, inp.drum, 0, t, len)); });
  else if (e.fs.length > 1) { const g = ctx.createGain(); g.gain.value = 1 / Math.sqrt(e.fs.length); g.connect(inp[part]); e.fs.forEach(function (f, i) { add(GAKKI[K[part]](ctx, g, f, t + i * K.zure, len, {})); }); v.all.push(g); }
  else add(GAKKI[K[part]](ctx, inp[part], e.f, t, len, { from: again && e.again || e.from, tie: e.tie }));
  return v.src.length ? v : null;
}
/* 大地の 曲 songs(いま 鳴らす 曲が はじめ)で いる 音の もとを、作る 順に ならべる: いま 鳴らす 曲で はじめに 使う 順 → ほかの 曲で はじめに 使う 順(at は 8分音符 いくつ目か。ほかの 曲は +1000)。
   同じ もとは 1つに して、いちばん 長く 鳴らす 所の 長さで 作る。表は ctx.__plan に 置く */
function kumiMoto(ctx, K, songs) {
  const l = [], by = ctx.__plan = {};
  songs.forEach(function (m, k) { PARTS.forEach(function (p) { parseTrack(m[p]).ev.forEach(function (e) {
    (p === 'drum' ? e.n.split('+').map(function (c) { return [K.drum[c], 0]; }) : e.fs.map(function (f) { return [K[p], f]; })).forEach(function (x) {
      const G = GAKKI[x[0]]; if (!G || !G.moto) return; const o = G.moto(x[1], e.len * 30 / m.tempo), b = by[o.name], at = e.at + (k ? 1000 : 0);
      if (!b) { o.at = at; by[o.name] = o; l.push(o); } else { b.at = Math.min(b.at, at); b.sec = Math.max(b.sec, o.sec); }
    });
  }); }); });
  return l.sort(function (a, b) { return a.at - b.at; });
}
function noteFreq(n) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n); if (!m) return 0;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * Math.pow(2, (base + (parseInt(m[3], 10) + 1) * 12 - 69) / 12);
}
/* 音符を 読む。「A+B」は 同時に 鳴らす。from(前の 音の 高さ)と tie(次へ つなぐ)は、休みなしで ちがう 高さへ 進む 所。again は、くり返しで 終わりから 始めへ もどる ときの 前の 音 */
function parseTrack(str) {
  const ev = []; let pos = 0;
  if (str) str.split(/\s+/).forEach(function (tok) { const p = tok.split(':'), len = parseInt(p[1], 10); if (p[0] !== '-') { const fs = p[0].split('+').map(noteFreq); ev.push({ at: pos, len: len, n: p[0], f: fs[0], fs: fs, from: 0, again: 0, tie: false }); } pos += len; });
  ev.forEach(function (e, i) { const a = ev[i + 1]; if (a && e.at + e.len === a.at && a.f !== e.f) { e.tie = true; a.from = e.f; } });
  const a = ev[0], z = ev[ev.length - 1]; if (a && a.at === 0 && z.at + z.len === pos && a.f !== z.f) { z.tie = true; a.again = z.f; }
  return { ev: ev, total: pos };
}
M.oto = { moto: kumiMoto, calc: motoCalc, bytes: motoBytes, GAKKI: GAKKI, KUMI: KUMI, PARTS: PARTS, SFX: SFX, open: kumiOpen, note: kumiNote, parse: parseTrack };
const THEMES = {
  field: { id: 'field', floor: 'grass', wall: 'tree', bg: ['#3cbcfc', '#00a800', '#005800'] },
  cave: { id: 'cave', floor: 'floor_cave', wall: 'wall_cave', down: true, bg: ['#2a1800', '#503000', '#a85c10'] },
  tower: { id: 'tower', floor: 'floor_tower', wall: 'wall_tower', bg: ['#1c1c3c', '#44009c', '#7c7c7c'] },
  forest: { id: 'forest', floor: 'floor_forest', wall: 'tree_dark', bg: ['#002800', '#005800', '#00a800'] },
  castle: { id: 'castle', floor: 'floor_castle', wall: 'wall_castle', bg: ['#1a0030', '#881400', '#44009c'] },
  meikyu: { id: 'meikyu', floor: 'floor_cave', wall: 'wall_cave', down: true, swap: { N: 'p', n: 'v', y: 'P' }, bg: ['#12002a', '#44009c', '#9878f8'] },
  abyss: { id: 'abyss', floor: 'floor_tower', wall: 'wall_tower', swap: { G: 't', g: 'K', b: 'K', v: 't' }, bg: ['#000010', '#0f0f1b', '#008888'] }
};
const JEST = ['{n}は 三角じょうぎで 背中を かいている。', '{n}は コンパスで きれいな円を かいて 満足した。', '{n}は 「サイン、コサイン、しんこきゅう〜」と 歌っている。',
  '{n}は 電卓を さがしている。……ない。', '{n}は ノートのすみに パラパラまんがを かいた。'];
const RANDOM_NAMES = ['ソラ', 'ミナト', 'ハル', 'ユズ', 'カナタ', 'リコ', 'アオイ', 'つむぎ', 'れん', 'ひなた'];
/* 道具。battle: true は 戦闘中だけ使え、1回の戦闘で 1つまで(ボスの「怒りの波動」には 効かない) */
const ITEMS = { herb: { name: 'やくそう', price: 10, desc: 'HPを 最大の半分 回復' }, bell: { name: 'もどりの鈴', price: 25, desc: 'ダンジョンから 町へ もどる' },
  book: { name: 'ひらめきの書', price: 60, battle: true, desc: '戦闘中に ひらめき(ヒント)が 1回 ふえる' },
  charm: { name: 'まもりの札', price: 80, battle: true, desc: '次に まちがえたときの 反撃を 半分にする' } };
/* ゴールドの使い道(2026年11月): にがて特訓・公式の巻物(コースの scrolls)・服の色 */
const SHOP_RULES = { trainPrice: function (lv) { return 20 + 3 * lv; }, trainTypes: 5, trainHp: 2.2, colorPrice: 200 };
/* 服の色(主人公の服 = パレットの 1 番を 入れかえる)。0 は 職業の もとの色。並び順は 記録のことばに 入るので 足すときは 末尾に */
const COLORS = [{ name: 'もとの色', c: null }, { name: 'あか', c: 'R' }, { name: 'みどり', c: 'l' }, { name: 'ピンク', c: 'P' }, { name: 'きいろ', c: 'Y' }, { name: 'みずいろ', c: 'C' }, { name: 'くろ', c: 'K' }, { name: 'しろ', c: 'W' }];
/* 特訓の まと(にがて特訓の 相手)。わら人形ではなく、的(まと)の形 */
const TRAIN_SPRITE = { mirror: true, rows: ['........', '.....RRR', '...RRWWW', '..RWWRRR', '.RWRRWWW', '.RWRWWRR', 'RWRWRRYY', 'RWRWRYKK', 'RWRWRYKK', 'RWRWRRYY', '.RWRWWRR', '.RWRRWWW', '..RWWRRR', '...RRNNN', '.....NNn', '....nnnn'] };

M.start = function (courseId, mount, opt) {      // opt.courses: index.html の COURSES(「大地を えらぶ」に ならべる)
  const course = M.courses[courseId];
  if (!course) { mount.textContent = 'コースが見つかりません: ' + courseId; return; }
  const SAVE_KEY = 'hajimari:' + course.id;
  const params = new URLSearchParams(location.search), debug = params.get('debug') || '';
  /* 開発用の URL(&debug= &pad= &lv= &job= &g= のどれか)で開いたときは「開発用表示」。
     セーブの読み込みも書き込みも 一切しない(公開ページで使われても 進み具合に影響しない)。 */
  const DEV = ['debug', 'pad', 'lv', 'job', 'g'].some(function (k) { return params.has(k); });
  mount.innerHTML =
    '<div id="hud"><span id="hudl"></span><span id="hudr"><button id="mnu" class="mini">メニュー</button><button id="snd" class="mini">♪オフ</button></span></div>' +
    '<div id="stage"><canvas id="cv" width="240" height="176"></canvas><div id="ename"></div><div id="foes"></div><div id="toast"></div><div id="banner"></div><div id="cutin"></div><div id="fx"></div></div>' +
    '<div id="panel"><div id="msg" class="win"></div><div id="choices"></div></div>' +
    '<div id="pad"><div id="dpad"><i class="u">▲</i><i class="l">◀</i><i class="r">▶</i><i class="d">▼</i></div><div id="ab"><button id="bB">B</button><button id="bA">A</button></div></div>' +
    '<div id="keys"></div><div id="zoom"></div><div id="card"></div><div id="ov"></div>';
  const $ = function (id) { return document.getElementById(id); };
  const cv = $('cv'), msgEl = $('msg'), chEl = $('choices'), ovEl = $('ov'), keysEl = $('keys'), padEl = $('pad'), stageEl = $('stage');
  let ctx = cv.getContext('2d');
  let S = null, mode = 'title', busy = false, modal = null, cur = null, bt = null, stepsLeft = randIn(ENCOUNTER.floorStart);
  const CARDS = cardMap(course);
  function randIn(r) { return r[0] + Math.floor(Math.random() * (r[1] - r[0] + 1)); }
  const P = { x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0, dir: 'down', moving: false, t: 0 };
  const FO = { x: -1, y: -1, key: '' };           // おともの いるマス(主人公の 1つ前の マス。通れるかどうかには 関係しない)
  const input = { dir: null, lock: false };
  const wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  /* ふりがな(コースに furigana: true が ある ときだけ)。画面に 出す 直前の HTML に fr()、文字だけの 所に put() を 使う。オフの ときは 何も しない。
     オン・オフは 記録とは 別の 名前で 残す(「はじめから」でも 消えない)。開発用の 表示では 読み書きせず、&furi=0 で オフ */
  let furi = false;
  const fr = function (h, keep) { return furi ? FURI.html(h, DEV ? function (k, s) { (window.__noyomi = window.__noyomi || []).push(k + ': ' + s); } : null, keep) : course.glue === true && !keep ? FURI.glue(h) : h; };      // glue: オフの ときも、数字と 漢字などを 行の 切れ目で はなさない
  const put = function (el, t, keep) { if (furi) el.innerHTML = fr(escH(t), keep); else el.textContent = t; };
  function setFuri(on) { furi = !!on; mount.classList.toggle('furi', furi); }
  function saveFuri() { if (DEV) return; try { localStorage.setItem(FURI.KEY, furi ? 'on' : 'off'); } catch (e) { /* 保存できない端末でも遊べるようにする */ } }
  if (course.furigana === true) FURI.addTable(course.yomi);
  setFuri(course.furigana === true && (DEV ? params.get('furi') !== '0' : FURI.saved()));
  const job = function () { return jobOf(S.job); };
  const maxHp = function () { return rules.maxHp(S.lv, S.job); };

  /* ---------- 音 ---------- */
  /* 楽器の 組は コースの oto: { kumi: KUMI の 名前, vol: { 曲の 名前: 大きさ } }。書いて いない コースは、もとの 音(lead と bass だけ)。効果音は、組の 外で いつも 同じ 音。
     BUS: いまの 曲の 出口。曲ごとに 1つ 作る。曲が 変わったら、鳴って いる 音・予約ずみの 音・ひびきの 残りを まとめて 消す。live: まだ 鳴り終わって いない 音。
     音の 部品が 使えない 機械では、もとの 音に もどし(plain)、それも だめなら 鳴らさない。ゲームは 止めない */
  let AC = null, soundOn = false, bgmName = null, bgmTimer = null, bgmTracks = null, bgmPos = 0, bgmStart = 0, BUS = null, plain = false, motoList = [], motoGen = null, motoTimer = null, bgmWait = false; const BUS_FADE = 0.05;
  function tone(freq, at, dur, type, vol, B) {
    if (!AC || !freq) return null;
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, at); g.gain.setValueAtTime(vol, at + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(B ? B.out : AC.destination); o.start(at); o.stop(at + dur + 0.02); return { src: [o], all: [o, g] };
  }
  /* 鳴り終わったら、部品を はずして 忘れる */
  function keep(B, v) {
    if (!v) return; let left = v.src.length; B.live.add(v);
    v.src.forEach(function (o) { o.onended = function () { if (--left) return; v.all.forEach(function (n) { n.disconnect(); }); B.live.delete(v); }; });
  }
  function closeBus() {
    const B = BUS; BUS = null; if (!B) return; const t = B.ac.currentTime; B.out.gain.setValueAtTime(1, t); B.out.gain.linearRampToValueAtTime(0, t + BUS_FADE);
    B.live.forEach(function (v) { v.src.forEach(function (o) { try { o.stop(t + BUS_FADE + 0.01); } catch (e) { /* もう 終わった 音 */ } }); });
    setTimeout(function () { B.out.disconnect(); B.all.forEach(function (n) { n.disconnect(); }); }, 400);
  }
  function ensureAudio() {
    if (!soundOn) return;
    try {
      if (!AC) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; AC = new A(); }
      if (AC.state === 'suspended') AC.resume();
    } catch (e) { console.error(e); }
  }
  function sfx(name) {
    if (!soundOn) return; ensureAudio(); if (!AC) return;
    try {
      let t = AC.currentTime + 0.01;
      (SFX[name] || []).forEach(function (n) { tone(n[0], t, n[1], 'square', 0.07); t += n[1]; });
    } catch (e) { console.error(e); }
  }
  /* 大地の 6曲の 音の もとを、先に 少しずつ 作って おく(1回に 4ミリ秒 くらいまで。まとめて 作ると 画面が 止まる)。作れない ものは とばす。
     bgmWait: 曲の はじめ(8分音符 4つ分)の もとが できるのを 待って いる。その 間は 急いで 作り、できたら 曲を 始める */
  function motoStep() {
    motoTimer = null; if (!soundOn || !AC) return; const end = performance.now() + (bgmWait ? 8 : 4);
    while ((motoGen || motoList.length) && performance.now() < end) try { if (!motoGen) { motoGen = motoCalc(AC, motoList[0]); motoGen.at = motoList.shift().at; } if (motoGen.next().done) motoGen = null; } catch (e) { console.error(e); motoGen = null; }
    if (bgmWait && !motoHead()) bgmGo();
    if ((motoGen || motoList.length) && !motoTimer) motoTimer = setTimeout(motoStep, bgmWait ? 0 : 20);
  }
  function motoHead() { const m = motoGen || motoList[0]; return !!m && m.at < 4; }
  M.oto.left = function () { return motoList.length + (motoGen ? 1 : 0); };      // まだ 作って いない もとの 数(検査が 使う)
  function bgmGo() { bgmWait = false; bgmStart = AC.currentTime + BUS_FADE; bgmTimer = setInterval(bgmTick, 80); bgmTick(); }
  /* 80ミリ秒ごとに、0.25秒 先までの 音を 予約する。時こくは「はじめの 時 + 何個目 × 長さ」で 決める(くり返しても ずれない)。画面が 止まって いて 過ぎて しまった 音は、まとめて 鳴らさずに とばす */
  function bgmTick() {
    if (!AC || !bgmTracks || !BUS) return;
    try {
      const T = bgmTracks, step = 30 / T.tempo, B = BUS, K = T.kumi, now = AC.currentTime;
      for (;;) {
        const at = bgmStart + bgmPos * step, pos = bgmPos % T.total, again = bgmPos >= T.total; if (!(at < now + 0.25)) break; bgmPos++; if (at < now - 0.05) continue;
        T.parts.forEach(function (tr) {
          tr.ev.forEach(function (e) {
            if (e.at !== pos % tr.total) return; const t = Math.max(at, now), lead = tr.part === 'lead';
            keep(B, K ? kumiNote(AC, K, B.inp, tr.part, e, t, step, again) : tone(e.f, t, e.len * step * 0.92, lead ? 'square' : 'triangle', lead ? 0.035 : 0.09, B));
          });
        });
      }
    } catch (e) { bgmFail(e); }
  }
  function bgmFail(e) { console.error(e); const again = !plain; plain = true; if (again) playBgm(bgmName); else { clearInterval(bgmTimer); bgmTimer = null; bgmTracks = null; } }
  function playBgm(name) {
    bgmName = name;
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    bgmTracks = null; bgmWait = false; motoList = []; motoGen = null;
    try {
      closeBus();
      if (!soundOn || !name) return;
      ensureAudio(); if (!AC) return;
      const def = (course.music && course.music[name]) || BGM[name]; if (!def) return;
      const oto = course.oto, K = !plain && oto && KUMI[oto.kumi] || null, parts = PARTS.filter(function (p) { return def[p] && (K || p === 'lead' || p === 'bass'); }).map(function (p) { return Object.assign(parseTrack(def[p]), { part: p }); });
      const out = AC.createGain(); out.connect(AC.destination); BUS = { ac: AC, out: out, inp: null, all: [], live: new Set() }; if (K) Object.assign(BUS, kumiOpen(AC, K, out, name, oto.vol[name]));
      const all = course.music; motoList = K ? kumiMoto(AC, K, [def].concat(Object.keys(all).map(function (k) { return all[k]; }).filter(function (m) { return m !== def; }))).filter(function (m) { return !(AC.__moto || {})[m.name] && !(AC.__nai || {})[m.name]; }) : [];
      bgmTracks = { tempo: def.tempo, kumi: K, parts: parts, total: Math.max.apply(null, parts.map(function (p) { return p.total; })) };
      bgmPos = 0; bgmWait = motoHead(); if (motoList.length && !motoTimer) motoTimer = setTimeout(motoStep, bgmWait ? 0 : 20);
    } catch (e) { bgmFail(e); return; }
    if (!bgmWait) bgmGo();
  }
  function setSound(on) {
    soundOn = on; if (S) { S.sound = on; save(); }
    $('snd').textContent = on ? '♪オン' : '♪オフ';
    if (on) { ensureAudio(); playBgm(bgmName); } else playBgm(bgmName);
  }
  $('snd').onclick = function () { setSound(!soundOn); };
  /* 十字キーと A/B ボタンの表示(初期設定はオフ = タップ移動だけ) */
  function setPad(on) { if (S) S.dpad = !!on; mount.classList.toggle('nopad', !on); }
  setPad(false);
  $('mnu').onclick = function () { press('B'); };

  /* ---------- ドット絵 ---------- */
  function makeSprite(def, map) {
    const rows = expandSprite(def), c = document.createElement('canvas');
    c.width = rows[0].length; c.height = rows.length;
    const g = c.getContext('2d');
    rows.forEach(function (row, y) {
      for (let x = 0; x < row.length; x++) {
        let ch = row[x]; if (map && map[ch] !== undefined) ch = map[ch];
        if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); }
      }
    });
    return c;
  }
  const cache = {};
  function tileCanvas(name, th) {
    const key = 't:' + name + '|' + th.id; if (cache[key]) return cache[key];
    const def = TILES[name] || (course.tiles && course.tiles[name]) || TILES.grass;
    const c = document.createElement('canvas'); c.width = 16; c.height = 16; const g = c.getContext('2d');
    if (def.under) g.drawImage(tileCanvas(def.under === 'floor' ? th.floor : def.under, th), 0, 0);
    const sp = makeSprite(def, th.swap);
    if (sp.width === 8) { g.drawImage(sp, 0, 0); g.drawImage(sp, 8, 0); g.drawImage(sp, 0, 8); g.drawImage(sp, 8, 8); } else g.drawImage(sp, 0, 0);
    return (cache[key] = c);
  }
  function heroCanvas(jobId, gender, color) {
    const cc = color && COLORS[color] ? COLORS[color].c : null, key = 'h:' + jobId + gender + ':' + (cc || ''); if (cache[key]) return cache[key];
    const pal = heroPal(jobId, gender); if (cc) pal[1] = cc;           // 服の色(パレットの 1 番)を 入れかえる
    const c = makeSprite({ rows: heroRows(jobId, gender) }, pal);
    return (cache[key] = c);
  }
  function npcCanvas(npc) {
    const key = 'n:' + JSON.stringify(npc); if (cache[key]) return cache[key];
    return (cache[key] = makeSprite(NPC, Object.assign({ h: 'n', s: 'S', e: 'K', k: 'n', 1: 'B', 2: 'g' }, npc.pal || {})));
  }
  function enemyCanvas(E, phase2) {
    const sw = phase2 && E.phase2 ? E.phase2.swap : E.swap, key = 'e:' + E.sprite + JSON.stringify(sw || 0); if (cache[key]) return cache[key];
    return (cache[key] = makeSprite(E.sprite === '#train' ? TRAIN_SPRITE : course.sprites[E.sprite], sw));      // #train は にがて特訓の まと(エンジンの絵)
  }

  /* ---------- セーブ ---------- */
  function save() { if (!S || DEV) return; if (S.hp <= 0) return; /* 力つきた 直後は 残さない(町に もどってから 残す) */ try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 保存できない端末でも遊べるようにする */ } }
  function load() {
    try {
      return M.restoreState(JSON.parse(localStorage.getItem(SAVE_KEY)));      // 版が上がって項目が増えても消えないよう補う
    } catch (e) { return null; }
  }
  function dayStr(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function touchDays() {
    const now = new Date(), today = dayStr(now), y = new Date(now.getTime() - 86400000);
    if (S.days.last === today) return;
    S.days.streak = S.days.last === dayStr(y) ? S.days.streak + 1 : 1;
    S.days.last = today;
  }
  function hasAll(flags) { return (flags || []).every(function (f) { return S.flags[f]; }); }

  /* ---------- 画面の部品 ---------- */
  function hud() {
    if (!S) { put($('hudl'), course.title); return; }
    const mh = maxHp(), low = S.hp <= mh * 0.3;
    const hl = $('hudl'); hl.className = '';
    hl.innerHTML = '<span class="h1">' + escH(S.name) + ' Lv' + S.lv + '</span> <span class="' + (low ? 'low' : '') + '">HP ' + S.hp + '/' + mh + '</span> ' + S.gold + 'G' +
      (S.combo >= 2 ? ' <span class="cmb">' + S.combo + 'コンボ</span>' : '');
    if (hl.scrollWidth > hl.clientWidth) hl.className = 'two';           // 1行に 入らないときは 小さい文字の 2行に する(右の「メニュー」「♪」を おし出さない)
    foesShow();
  }
  /* ダンジョンの 階で 出会う敵の のこり(ENCOUNTER.floorFoes 体まで)。S.dun.met = { 階: 出会った数 } */
  function foesLeft() { return S && S.dun ? Math.max(0, ENCOUNTER.floorFoes - ((S.dun.met || {})[S.dun.floor] || 0)) : 0; }
  function foesShow() {
    const el = $('foes'), on = !!(S && S.dun && cur && cur.dun && !cur.isBoss && mode === 'map');
    el.className = on ? 'on' : '';
    put(el, on ? (foesLeft() ? 'この階の 敵 のこり ' + foesLeft() : 'この階の 敵は もう いない') : '');
  }
  function setStage(kind) {
    cv.height = kind === 'battle' ? 112 + (furi && bt && bt.E.boss ? 8 : 0) : 176; ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    $('ename').style.display = kind === 'battle' ? 'block' : 'none';
  }
  function toast(text, cls) { const t = $('toast'); put(t, text); t.className = ''; void t.offsetWidth; t.className = 'on' + (cls ? ' ' + cls : ''); }
  function fx(cls, ms) { const f = $('fx'); f.className = cls; return wait(ms).then(function () { f.className = ''; }); }
  function shake(el, cls, ms) { el.classList.add(cls); setTimeout(function () { el.classList.remove(cls); }, ms); }
  async function banner(a, b, sound, cls) {
    const el = $('banner'); el.innerHTML = fr('<div class="b1">' + escH(a) + '</div><div class="b2">' + escH(b) + '</div>');
    el.className = 'on' + (cls ? ' ' + cls : ''); sfx(sound); await wait(1500); el.className = '';
  }
  function showMsg(html) { msgEl.classList.remove('done', 'asking'); msgEl.innerHTML = fr(html); msgEl.scrollTop = 0; }
  /* メッセージを1文字ずつ表示し、A か タップで次へ */
  function say(text) {
    return new Promise(function (res) {
      showMsg('<div class="mt">' + mathHTML(text) + '</div><span class="more">▼</span>');
      const box = msgEl.firstChild, units = [];
      const walk = function (n) {
        if (n.tagName === 'BW') Array.from(n.childNodes).forEach(walk);      // 文節の まとまりの 中も 1文字ずつ
        else if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          Array.from(n.textContent).forEach(function (chr) { const s = document.createElement('span'); s.textContent = chr; s.style.visibility = 'hidden'; frag.appendChild(s); units.push(s); });
          n.parentNode.replaceChild(frag, n);
        } else if (n.tagName !== 'BR') { n.style.visibility = 'hidden'; units.push(n); }
      };
      Array.from(box.childNodes).forEach(walk);
      let k = 0, done = false;
      const timer = setInterval(function () { for (let j = 0; j < 2 && k < units.length; j++) units[k++].style.visibility = ''; if (k >= units.length) finish(); }, 22);
      function finish() { clearInterval(timer); units.forEach(function (u) { u.style.visibility = ''; }); done = true; msgEl.classList.add('done'); }
      const go = function () { if (!done) finish(); else { modal = null; msgEl.classList.remove('done'); res(); } };
      modal = { A: go, B: go };
    });
  }
  /* えらぶ。options は文字列の配列。もどり値は番号(キャンセルは -1) */
  function choose(options, opt) {
    opt = opt || {};
    return new Promise(function (res) {
      if (opt.prompt !== undefined) showMsg('<div class="mt">' + mathHTML(opt.prompt) + '</div>');
      if (opt.html !== undefined) showMsg(opt.html);
      const cols = opt.cols || 1; let sel = 0;
      chEl.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)';
      chEl.innerHTML = fr(options.map(function (l, i) { return '<button class="ch" data-i="' + i + '">' + mathHTML(l) + '</button>'; }).join(''));
      const btns = Array.from(chEl.children);
      function hi() { btns.forEach(function (b, i) { b.classList.toggle('sel', i === sel); }); }
      function pick(i) { chEl.innerHTML = ''; chEl.onclick = null; modal = null; sfx('cursor'); res(i); }
      chEl.onclick = function (e) { const b = e.target.closest('.ch'); if (b) pick(parseInt(b.getAttribute('data-i'), 10)); };
      modal = {
        noTap: true,                                   // 文章のタップで うっかり えらばないように
        A: function () { pick(sel); }, B: function () { if (opt.cancel !== false) pick(-1); },
        dir: function (d) {
          const n = options.length; let s = sel;
          if (d === 'left') s--; else if (d === 'right') s++; else if (d === 'up') s -= cols; else s += cols;
          if (s >= 0 && s < n) { sel = s; hi(); sfx('cursor'); }
        }
      };
      hi(); fitPre();
    });
  }
  function ov(html) { ovEl.innerHTML = fr(html); ovEl.className = 'on'; ovEl.scrollTop = 0; }
  function ovClose() { ovEl.className = ''; ovEl.innerHTML = ''; ovEl.onclick = null; }
  function drawTo(canvas, sprite) { const g = canvas.getContext('2d'); g.clearRect(0, 0, canvas.width, canvas.height); g.imageSmoothingEnabled = false; g.drawImage(sprite, 0, 0, canvas.width, canvas.height); }

  /* ---------- 入力 ---------- */
  function press(btn) {
    ensureAudio();
    if (ovEl.className === 'on') return;
    if (modal) { if (modal[btn]) modal[btn](); return; }
    if (busy || mode !== 'map') return;
    if (btn === 'A') interact(); else run(openMenu);
  }
  function dirPress(d) { ensureAudio(); if (modal) { if (modal.dir) modal.dir(d); return; } input.dir = d; }
  function dirRelease() { input.dir = null; input.lock = false; }
  const dpad = $('dpad'); let dheld = null;
  function dpadDir(e) {
    const r = dpad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    if (Math.abs(x) < 8 && Math.abs(y) < 8) return null;
    return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
  }
  dpad.addEventListener('pointerdown', function (e) { e.preventDefault(); try { dpad.setPointerCapture(e.pointerId); } catch (x) { /* 古い端末 */ } dheld = dpadDir(e) || 'none'; if (dheld !== 'none') dirPress(dheld); });
  dpad.addEventListener('pointermove', function (e) { if (!dheld) return; const d = dpadDir(e); if (d && d !== dheld) { dheld = d; if (!modal) input.dir = d; } });
  ['pointerup', 'pointercancel'].forEach(function (ev) { dpad.addEventListener(ev, function () { dheld = null; dirRelease(); }); });
  $('bA').addEventListener('pointerdown', function (e) { e.preventDefault(); press('A'); });
  $('bB').addEventListener('pointerdown', function (e) { e.preventDefault(); press('B'); });
  /* 図をタップすると 画面いっぱいに 大きく表示。もう一度タップで もどる */
  const zoomEl = $('zoom');
  function zoomClose() { zoomEl.className = ''; zoomEl.innerHTML = ''; }
  function zoomFig(fg) {
    const sv = fg.querySelector('svg'); if (!sv) return;
    const cp = sv.cloneNode(true); cp.removeAttribute('style');           // 入力画面で 縮めた大きさ(fitAsk)は 持ちこまない
    zoomEl.innerHTML = '<div class="zin">' + cp.outerHTML + '<div class="zt">タップで もどる</div></div>'; zoomEl.className = 'on'; sfx('cursor');
  }
  /* 入力画面の 大きさ合わせ。答えの部分(.qans)と キーは いつも 画面の中に 出す。
     問題文・図(.qtop)は 残りの高さに 収め、図は 高さに 合わせて 縮める。それでも はみ出す分は 問題文の部分だけ スクロールする。
     答えの部分が 大きすぎるとき(図の選択肢・かく図)は、答えの中の図を 縮める。最後の手段として 答えの部分も スクロールにする(.scroll)。 */
  const FIT_TOP = 72, FIT_FIG = 84;      // 問題文の部分に 少なくとも 残す高さ / 図を 縮めるときの 最小の高さ(px)
  function fitAsk() {
    if (!msgEl.classList.contains('asking')) return;
    const qt = msgEl.querySelector('.qtop'), qa = msgEl.querySelector('.qans'); if (!qt || !qa) return;
    const figs = Array.from(qt.querySelectorAll('.qfig svg')), afigs = Array.from(qa.querySelectorAll('.figopt svg, .draw svg'));
    figs.concat(afigs).forEach(function (s) { s.style.maxWidth = ''; });
    qa.style.maxHeight = ''; qa.classList.remove('scroll');
    const cs = getComputedStyle(msgEl), H = msgEl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    if (!(H > 0)) return;
    /* ならべる 問題(order): 答えの 部分が 高さの 6割を こえる 小さい 画面では、行の 間と 文字を 少し つめて、問題文と 図の 場所を 広げる */
    const seq = qa.querySelector('.seq'), tight = function (on) { const st = function (s, o) { Array.from(qa.querySelectorAll(s)).forEach(function (e) { Object.keys(o).forEach(function (k) { e.style[k] = on ? o[k] : ''; }); }); }; st('.seq', { fontSize: '14px', margin: '2px 0 4px' }); st('.opts', { gap: '4px', margin: '2px 0' }); st('.opt', { fontSize: '14px', lineHeight: '1.85', padding: '3px 8px 0', minHeight: '32px' }); };
    if (seq) { tight(false); if (qa.offsetHeight > H * 0.6) tight(true); }
    const room = H - Math.min(qt.scrollHeight, FIT_TOP);
    if (qa.offsetHeight > room && afigs.length) {
      const w0 = afigs.map(function (s) { return s.getBoundingClientRect().width; });
      for (let k = 0.9; qa.offsetHeight > room && k > 0.25; k -= 0.08) afigs.forEach(function (s, i) { s.style.maxWidth = Math.floor(w0[i] * k) + 'px'; });
    }
    if (qa.offsetHeight > room) { qa.style.maxHeight = Math.max(60, Math.floor(room)) + 'px'; qa.classList.add('scroll'); }
    shrinkFigs(figs, qt.scrollHeight - qt.clientHeight);
  }
  /* 図を、合わせて over(px)だけ 低くする(FIT_FIG より 小さくは しない) */
  function shrinkFigs(figs, over) {
    if (over > 0) figs.forEach(function (s) {
      const r = s.getBoundingClientRect(); if (!(r.height > 0)) return;
      const vb = s.viewBox && s.viewBox.baseVal, asp = vb && vb.width && vb.height ? vb.width / vb.height : r.width / r.height;
      const h = Math.max(FIT_FIG, Math.min(r.height, r.width / asp) - over / figs.length);
      s.style.maxWidth = Math.floor(h * asp) + 'px';
    });
  }
  /* 「とく」を えらぶ 前の 画面: 図が 下で 切れない ように 縮める(コースに figFit: true が ある ときだけ) */
  function fitPre() {
    if (course.figFit !== true || msgEl.classList.contains('asking')) return;
    const figs = Array.from(msgEl.querySelectorAll('.qtop .qfig svg')); if (!figs.length) return;
    figs.forEach(function (s) { s.style.maxWidth = ''; }); shrinkFigs(figs, figs[figs.length - 1].closest('.qfig').getBoundingClientRect().bottom + msgEl.scrollTop - msgEl.getBoundingClientRect().bottom + 6);      // 6: 枠の 線と すきま
  }
  window.addEventListener('resize', function () { fitAsk(); fitPre(); moreUpd(); fitMenu(); });
  zoomEl.addEventListener('click', zoomClose);
  $('panel').addEventListener('click', function (e) { const cb = e.target.closest('.cardbtn'); if (cb) { openCard(cb.getAttribute('data-t')); return; }
    const fg = e.target.closest('.qfig'); if (fg) { zoomFig(fg); return; } if (e.target.closest('#choices') || e.target.closest('.blank')) return; if (modal && modal.A && !modal.noTap) press('A'); });
  const DIRKEY = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  let kheld = null;
  document.addEventListener('keydown', function (e) {
    if (ovEl.className === 'on') return;
    if (zoomEl.className === 'on') { e.preventDefault(); zoomClose(); return; }
    if (cardEl.className === 'on') { e.preventDefault(); closeCard(); return; }          // 公式カードは どのキーでも とじる
    if (modal && modal.key && modal.key(e)) { e.preventDefault(); return; }
    if (DIRKEY[e.key]) { e.preventDefault(); kheld = e.key; if (!e.repeat || !modal) dirPress(DIRKEY[e.key]); }
    else if (e.key === 'Enter' || e.key === ' ' || e.key === 'z') { e.preventDefault(); if (!e.repeat) press('A'); }
    else if (e.key === 'Escape' || e.key === 'x') { e.preventDefault(); if (!e.repeat) press('B'); }
  });
  document.addEventListener('keyup', function (e) { if (e.key === kheld) { kheld = null; dirRelease(); } });
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
  /* ---------- タップ移動 ---------- */
  let route = null, camX = 0, camY = 0;
  const STEP_KINDS = { next: 1, back: 1, warp: 1, hidden: 1 };
  function canAct(c) { return !!c && c.solid && (!!c.event || c.k === 'boss' || c.k === 'seal'); }
  function tapTile(tx, ty) {
    if (mode !== 'map' || !S || !cur || busy || modal) return;
    tx = Math.max(0, Math.min(cur.w - 1, tx)); ty = Math.max(0, Math.min(cur.h - 1, ty));
    const from = P.moving ? { x: P.tx, y: P.ty } : { x: P.x, y: P.y }, cell = cur.cell(tx, ty);
    const r = findPath(cur.w, cur.h,
      function (x, y) { const c = cur.cell(x, y); return !c || !!c.solid; }, from, { x: tx, y: ty },
      function (x, y) { const c = cur.cell(x, y); return !!c && !c.solid && (!!c.event || !!STEP_KINDS[c.k]); });
    const act = canAct(cell) && r.adjacent ? { x: tx, y: ty } : null;
    if (!r.path.length && !act) { route = null; return; }
    route = { path: r.path, act: act, mark: act || r.goal };
    input.dir = null; sfx('cursor');
  }
  function stepRoute() {
    if (route.path.length) {
      const n = route.path[0], c = cur.cell(n.x, n.y), dx = n.x - P.x, dy = n.y - P.y;
      if (!c || c.solid || Math.abs(dx) + Math.abs(dy) !== 1) { route = null; return; }
      route.path.shift();
      tryMove(dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up');
      return;
    }
    const a = route.act; route = null;
    if (a) { P.dir = a.x > P.x ? 'right' : a.x < P.x ? 'left' : a.y > P.y ? 'down' : 'up'; bump(cur.cell(a.x, a.y), a.x, a.y); }
  }
  stageEl.addEventListener('pointerdown', function (e) {
    ensureAudio();
    if (ovEl.className === 'on' || mode !== 'map' || !S || !cur) return;
    if (modal) { if (modal.A && !modal.noTap) { e.preventDefault(); press('A'); } return; }
    const r = cv.getBoundingClientRect();
    tapTile(Math.floor(((e.clientX - r.left) / r.width * cv.width + camX) / 16), Math.floor(((e.clientY - r.top) / r.height * cv.height + camY) / 16));
  });
  function run(fn) {
    route = null;
    if (busy) return; busy = true;
    Promise.resolve().then(fn).catch(function (e) { console.error(e); recover(false); }).then(function () { busy = false; if (input.dir) input.lock = true; hud(); });
  }
  /* 思わぬエラーのあと、操作できる状態(マップ)へ もどす。toTown なら 町へ(ゴールドなどは減らさない)。 */
  function recover(toTown) {
    try {
      modal = null; route = null; bt = null; zoomClose(); closeCard(); mount.classList.remove('roomy', 'asking'); msgEl.classList.remove('asking');
      chEl.innerHTML = ''; chEl.onclick = null; msgEl.onclick = null; keysEl.className = ''; keysEl.onpointerdown = null; padEl.style.display = '';
      $('cutin').className = ''; $('banner').className = ''; $('fx').className = ''; mount.classList.remove('menu', 'tight');
      if (!S) return;
      if (S.hp <= 0) S.hp = 1;
      if (toTown) { S.dun = null; S.pos = Object.assign({}, course.start); S.combo = 0; }
      mode = 'map'; setStage('map'); loadMap(); playBgmFor(); hud(); save();
      showMsg('<div class="mt">' + (toTown ? '町へ もどった。' : 'うまく 動かなかったので、マップに もどりました。(記録は そのままです)') + '</div>');
    } catch (e) { console.error(e); }
  }
  window.addEventListener('error', function () { if (S && (busy || mode === 'battle') && ovEl.className !== 'on') { busy = false; recover(false); } });

  /* ---------- マップ ---------- */
  function staticMap(id) {
    const m = course.maps[id], legend = Object.assign({}, M.BASE_LEGEND, course.legend || {}, m.legend || {});
    return { id: id, w: m.rows[0].length, h: m.rows.length, theme: THEMES.field, bgm: WHEN.bgmOf(m, S.flags), bg: THEMES.field.bg,
      cell: function (x, y) { if (y < 0 || y >= this.h || x < 0 || x >= this.w) return null; return legend[m.rows[y][x]] || legend['.']; } };
  }
  function themeOf(d) { return (course.themes && course.themes[d.theme]) || THEMES[d.theme] || THEMES.cave; }
  function dungeonMap() {
    const D = S.dun, d = course.dungeons[D.id], th = themeOf(d), isBoss = D.floor >= d.floors.length;
    const f = isBoss ? bossRoom({ bossAlive: !S.flags['boss:' + d.boss], hasHidden: !!d.hidden, hiddenOpen: !!d.hidden && hasAll(d.hidden.need) })
      : genFloor(floorSeed(D.seed, D.floor));
    const up = !th.down, cells = {};
    cells[T.WALL] = { tile: th.wall, solid: true }; cells[T.FLOOR] = { tile: th.floor };
    cells[T.NEXT] = { tile: up ? 'stairs_up' : 'stairs_down', k: 'next' }; cells[T.BACK] = { tile: up ? 'stairs_down' : 'stairs_up', k: 'back' };
    cells[T.CHEST] = { tile: 'chest', k: 'chest' }; cells[T.BOSS] = { tile: th.floor, solid: true, k: 'boss' };
    cells[T.SEAL] = { tile: 'seal', solid: true, k: 'seal' }; cells[T.HIDDEN] = { tile: 'hidden', k: 'hidden' }; cells[T.WARP] = { tile: 'warp', k: 'warp' };
    const opened = { tile: 'chest_open' };
    return { dun: d, floor: f, isBoss: isBoss, w: f.w, h: f.h, theme: th, bgm: 'dungeon', bg: th.bg,
      cell: function (x, y) {
        if (y < 0 || y >= f.h || x < 0 || x >= f.w) return null;
        const t = f.grid[y][x];
        if (t === T.CHEST && D.opened[D.floor + ':' + x + ',' + y]) return opened;
        return cells[t];
      } };
  }
  function loadMap() {
    if (S.dun) {
      /* ダンジョン内での再開。データや階が おかしいときは 入口の階段か 町へ もどし、同じ場所で 止まり続けないようにする */
      try {
        const d = course.dungeons[S.dun.id]; if (!d) throw new Error('ダンジョンがない: ' + S.dun.id);
        S.dun.floor = Math.max(0, Math.min(d.floors.length, S.dun.floor | 0)); S.dun.opened = S.dun.opened || {}; S.dun.seed = S.dun.seed | 0;
        if (!S.dun.met || typeof S.dun.met !== 'object') S.dun.met = {};          // 前の版の セーブには ない(出会った数 0 から)
        if (!S.dun.kata || typeof S.dun.kata !== 'object' || Array.isArray(S.dun.kata)) S.dun.kata = {};      // 階ごとに 出た 型の 数(KATA)。前の版の セーブには ない
        cur = dungeonMap();
        const f = cur.floor, c = cur.cell(S.dun.x, S.dun.y);
        if (!c || c.solid || bfs(f.grid, { x: S.dun.x, y: S.dun.y })[f.start.y][f.start.x] < 0) { S.dun.x = f.start.x; S.dun.y = f.start.y; }
        P.x = S.dun.x; P.y = S.dun.y;
      } catch (e) { console.error(e); S.dun = null; S.pos = Object.assign({}, course.start); }
    }
    if (!S.dun) {
      if (!S.pos || !course.maps[S.pos.map]) S.pos = Object.assign({}, course.start);
      cur = staticMap(S.pos.map);
      const c = cur.cell(S.pos.x, S.pos.y);
      if (!c || c.solid) { S.pos = Object.assign({}, course.start); cur = staticMap(S.pos.map); }
      P.x = S.pos.x; P.y = S.pos.y;
    }
    P.moving = false; P.px = P.x * 16; P.py = P.y * 16; route = null; placeFollower(false);
    /* 次の敵までの 歩数(stepsLeft)は ここでは もどさない(戦闘のあとも loadMap を 通るため。もどすのは 階に 入ったとき) */
    if (mode === 'map') playBgmFor();
    foesShow();
  }
  function playBgmFor() { const b = cur.bgm; if (bgmName !== b || !bgmTracks) playBgm(b); }
  /* おともを 主人公の となり(できれば 後ろ)の あいている マスに 置く。となりに いて、同じ マップなら そのまま */
  function placeFollower(force) {
    const key = S.dun ? S.dun.id + ':' + S.dun.seed + ':' + S.dun.floor : S.pos.map;
    if (!force && FO.key === key && Math.abs(FO.x - P.x) + Math.abs(FO.y - P.y) === 1) return;
    FO.key = key; FO.x = P.x; FO.y = P.y;
    const back = { up: 'down', down: 'up', left: 'right', right: 'left' }[P.dir];
    [back, 'left', 'right', 'down', 'up'].some(function (d) {
      const x = P.x + DV[d][0], y = P.y + DV[d][1], c = cur.cell(x, y);
      if (!c || c.solid || c.event || c.k) return false;
      FO.x = x; FO.y = y; return true;
    });
  }
  function setPos(x, y) { P.x = x; P.y = y; P.px = x * 16; P.py = y * 16; P.moving = false; if (S.dun) { S.dun.x = x; S.dun.y = y; } else { S.pos.x = x; S.pos.y = y; } }
  const DV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function tryMove(d) {
    P.dir = d;
    const tx = P.x + DV[d][0], ty = P.y + DV[d][1], cell = cur.cell(tx, ty);
    if (!cell) return;
    if (cell.solid) { bump(cell, tx, ty); return; }
    P.tx = tx; P.ty = ty; P.t = 0; P.moving = true;
  }
  function bump(cell, x, y) {
    if (cell.event) runEvent(cell.event, x, y);
    else if (cell.k === 'boss') run(bossEvent);
    else if (cell.k === 'seal') run(function () { return say('ふしぎな力で かたく とざされている……。'); });
  }
  function interact() { const x = P.x + DV[P.dir][0], y = P.y + DV[P.dir][1], cell = cur.cell(x, y); if (cell && cell.solid) bump(cell, x, y); }
  function updateMap(dt) {
    if (busy || modal) return;
    if (P.moving) {
      P.t += dt / MOVE_MS;
      if (P.t >= 1) { P.moving = false; FO.x = P.x; FO.y = P.y; setPos(P.tx, P.ty); arrive(); }
      else { P.px = (P.x + (P.tx - P.x) * P.t) * 16; P.py = (P.y + (P.ty - P.y) * P.t) * 16; }
    }
    if (P.moving || busy) return;
    if (input.dir && !input.lock) { route = null; tryMove(input.dir); }      // 矢印キー・十字キーが優先
    else if (route) stepRoute();
  }
  function arrive() {
    const cell = cur.cell(P.x, P.y); if (!cell) return;
    if (cell.event) { runEvent(cell.event, P.x, P.y); return; }
    if (S.dun) {
      if (cell.k === 'next') return run(function () { return gotoFloor(S.dun.floor + 1, 'start'); });
      if (cell.k === 'back') return run(backStairs);
      if (cell.k === 'chest') return run(openChest);
      if (cell.k === 'warp') return run(async function () { await say('ひかりに つつまれ、外へ もどった。'); leaveDungeon(); });
      if (cell.k === 'hidden') return run(hiddenPassage);
      if (!cur.isBoss && foesLeft() > 0) encounter(cur.dun.floors[S.dun.floor].enemies, ENCOUNTER.dungeon, null, cur.dun.floors[S.dun.floor]);
    } else if (cell.zone && course.zones[cell.zone]) encounter(course.zones[cell.zone].enemies, ENCOUNTER.field, course.zones[cell.zone].bg, null, cell.zone);
  }
  const NARABI = {};      // 草むら(z:ゾーン)と 修行(d:ダンジョン)で 出た 型の 数。記録には 入れない
  function encounter(list, range, bg, floor, zone) {
    if (--stepsLeft > 0) return;
    stepsLeft = randIn(range);
    if (S.dun) { S.dun.met = S.dun.met || {}; S.dun.met[S.dun.floor] = (S.dun.met[S.dun.floor] || 0) + 1; }      // にげても 1体と数える(1つの階で 戦うのは floorFoes 回まで)
    const n = S.dun ? S.dun.floor : 0, K = S.dun ? KATA.of(S.dun.kata = S.dun.kata || {}, n) : KATA.of(NARABI, 'z:' + zone);
    const jun = KATA.draw(course, K, KATA.list(course, list.map(function (e) { return { eid: e, n: n, types: WHEN.floorTypes(floor, e) }; })), S.review, Math.random), eid = jun ? jun.eid : list[Math.floor(Math.random() * list.length)];
    run(function () { return battle(eid, null, { bg: bg, types: WHEN.floorTypes(floor, eid), jun: jun }); });
  }
  function runEvent(ev, x, y) {
    run(async function () {
      if (ev.type === 'dungeon') await enterDungeon(ev.id, { map: S.pos.map, x: x, y: y });
      else if (ev.type === 'map') { if (ev.needOf) { const d = course.dungeons[ev.needOf]; if (d.need && !hasAll(d.need)) { await say(needMsg(d)); return; } } if (ev.text) { await say(ev.text); showMsg(''); } sfx('stairs'); S.pos = { map: ev.map, x: ev.x, y: ev.y }; loadMap(); save(); }
      else if (ev.type === 'sign') await say(ev.text);
      else if (ev.type === 'gather') await say(WHEN.gather(course, ev, S.flags));
      else if (ev.type === 'talk') {
        for (const l of TALK.lines(ev, S.flags)) await say(l);
        if (TALK.first(ev) && !S.flags[TALK.key(ev)]) { S.flags[TALK.key(ev)] = 1; save(); }
      }
      else if (ev.type === 'inn') await inn();
      else if (ev.type === 'shop') await shop();
      else if (ev.type === 'church') await church();
    });
  }
  function floorLabel(d, n) { return n >= d.floors.length ? 'ボスの部屋' : course.floorName ? course.floorName.replace('{n}', n + 1) : (themeOf(d).down ? 'B' + (n + 1) + 'F' : (n + 1) + 'F'); }
  /* 入れない ときの 文。{k} は、あと いくつ 足りないか */
  function needMsg(d) { return (d.needText || 'いまは まだ 入れないようだ。').replace('{k}', d.need.filter(function (f) { return !S.flags[f]; }).length); }
  async function enterDungeon(id, ret) {
    const d = course.dungeons[id];
    if (d.need && !hasAll(d.need)) { await say(needMsg(d)); return; }
    await say('【' + d.name + '】\n' + d.unit + '\n目安レベル ' + d.level + '〜' + (d.extra ? '\n※ここから先は 考査範囲外(発展)。挑戦は自分で決めよう。' : ''));
    const c = await choose(['はいる', '修行する', 'やめる'], { cols: 3, prompt: d.name + 'に 入りますか?\n(修行する:この ダンジョンの 敵と すぐに 1戦)' });
    if (c === 1) { await paperNote(id); return shugyo(id); }
    if (c !== 0) { showMsg(''); return; }
    S.dun = { id: id, floor: 0, seed: Math.floor(Math.random() * 2147483647), opened: {}, met: {}, kata: {}, ret: ret, x: 0, y: 0 };
    await gotoFloor(0, 'start');
    await paperNote(id);
  }
  /* 計算用紙の 知らせ: コースの ダンジョンに paper: true が あれば、はじめて 入ったとき(修行も)に 1回だけ。印は S.flags の paper:<ダンジョンID> */
  async function paperNote(id) {
    if (!course.dungeons[id].paper || S.flags['paper:' + id]) return;
    S.flags['paper:' + id] = 1; save();
    await say(PAPER_MSG); showMsg('');
  }
  /* 中の 看板: 階の sign・ダンジョンの bossSign(ボスの 前)が あれば、その 階に はじめて 入ったとき 1回だけ。印は S.flags の sign:<ダンジョンID>:<階(0から)か boss>。ボスに 勝ったあとは bossSign を 出さない */
  async function floorSign(id, n) {
    const d = course.dungeons[id], boss = n >= d.floors.length, text = boss ? d.bossSign : d.floors[n].sign, key = 'sign:' + id + ':' + (boss ? 'boss' : n);
    if (!text || S.flags[key] || (boss && S.flags['boss:' + d.boss])) return;
    S.flags[key] = 1; save();
    await say(text); showMsg('');
  }
  /* 修行: 入口の 前で、その ダンジョンの ザコと すぐに 1戦(問題・ポイント欄・同じ型を もう一度・リベンジ・経験値・ゴールドは ふつうの 戦闘と 同じ)。
     勝つか にげると「もう一度 修行する/やめる」。負けたら ふつうと 同じ(町へ)。もどり値は 戦った 記録 [{ eid, result }](自動の 検査が 使う) */
  async function shugyo(id) {
    const d = course.dungeons[id], fl = trainFoes(course, id), fs = d.floors.filter(function (f) { return f.enemies.some(function (e) { return course.enemies[e] && !course.enemies[e].boss; }); }), log = [];      // fs: fl と 同じ 並びの 階
    if (!fl.length) { await say('ここでは 修行できない。'); return log; }
    for (;;) {
      const jun = KATA.draw(course, KATA.of(NARABI, 'd:' + id), KATA.list(course, [].concat.apply([], fl.map(function (l, n) { return l.map(function (e) { return { eid: e, n: n, types: WHEN.floorTypes(fs[n], e) }; }); }))), S.review, Math.random);      // 修行は 全部の 階の 型から
      const n = jun ? jun.n : Math.floor(Math.random() * fl.length), eid = jun ? jun.eid : fl[n][Math.floor(Math.random() * fl[n].length)];
      const r = await battle(eid, null, { bg: themeOf(d).bg, types: WHEN.floorTypes(fs[n], eid), jun: jun });
      log.push({ eid: eid, result: r });
      if (r === 'lose') return log;
      if (await choose(['もう一度 修行する', 'やめる'], { cols: 2, prompt: d.name + 'の 前で もう一度 修行する?' }) !== 0) { showMsg(''); return log; }
    }
  }
  async function gotoFloor(n, at) {
    sfx('stairs'); await fx('fade', 180);
    S.dun.floor = n; cur = dungeonMap();
    const p = at === 'exit' ? cur.floor.exit : cur.floor.start;
    setPos(p.x, p.y); placeFollower(true); stepsLeft = randIn(ENCOUNTER.floorStart); playBgmFor(); save();
    const d = cur.dun; showMsg(''); foesShow();
    toast(d.name + ' ' + floorLabel(d, n) + (cur.isBoss ? '(目安Lv ' + course.enemies[d.boss].level + ')' : ''));
    await floorSign(S.dun.id, n);
  }
  async function backStairs() {
    if (S.dun.floor > 0) return gotoFloor(S.dun.floor - 1, 'exit');
    if (await choose(['そとに でる', 'やめる'], { cols: 2, prompt: 'ダンジョンの 外に 出ますか?\n(入り直すと 形が 変わります)' }) === 0) leaveDungeon(); else showMsg('');
  }
  function leaveDungeon() { sfx('stairs'); S.pos = Object.assign({}, S.dun.ret || course.start); S.dun = null; loadMap(); showMsg(''); save(); }
  async function openChest() {
    const D = S.dun, d = cur.dun; D.opened[D.floor + ':' + P.x + ',' + P.y] = 1; sfx('chest');
    if ((P.x * 7 + P.y * 13 + D.seed) % 2 === 0) { S.items.herb++; await say('宝箱を あけた! やくそうを 手に入れた!'); }
    else { const g = 8 + d.level * 4; S.gold += g; await say('宝箱を あけた! ' + g + 'ゴールドを 手に入れた!'); }
    save();
  }
  async function hiddenPassage() {
    const h = cur.dun.hidden, d = course.dungeons[h.to];
    await say('【' + d.name + '】\n' + d.unit + '\n目安レベル ' + d.level + '〜' + (d.extra ? '\n※ここから先は 考査範囲外(発展)。挑戦は自分で決めよう。' : ''));
    if (await choose(['すすむ', 'やめる'], { cols: 2, prompt: 'この先へ 進みますか?' }) !== 0) { showMsg(''); return; }
    S.dun = { id: h.to, floor: 0, seed: Math.floor(Math.random() * 2147483647), opened: {}, met: {}, kata: {}, ret: S.dun.ret, x: 0, y: 0 };
    await gotoFloor(0, 'start');
  }
  function unlockedList() {
    const out = [];
    Object.keys(course.dungeons).forEach(function (id) {
      const d = course.dungeons[id];
      if (d.need && hasAll(d.need)) out.push('d:' + id);
      if (d.hidden && hasAll(d.hidden.need)) out.push('h:' + id);
    });
    return out;
  }
  async function bossEvent() {
    const d = cur.dun, E = course.enemies[d.boss];
    await say(E.name + 'が 待ちかまえている!\n目安レベル ' + E.level + '(いま Lv' + S.lv + ')');
    if (await choose(['たたかう', 'やめる'], { cols: 2, prompt: 'ボスに いどみますか?(にげられない)' }) !== 0) { showMsg(''); return; }
    const before = unlockedList(), r = await battle(d.boss);
    if (r !== 'win') return;
    cur = dungeonMap();
    for (const u of unlockedList()) {
      if (before.indexOf(u) >= 0) continue;
      const dd = course.dungeons[u.slice(2)];
      await say(u[0] === 'd' ? (dd.openText || dd.name + 'への 道が ひらいた!') : (dd.hidden.openText || 'どこかで 隠し通路が ひらいた 気がする……。'));
    }
    await say('部屋の中央に 帰りの魔法陣が あらわれた。');
    save();
    if (ENDING.due(course, S)) await endingPlay();
  }
  function drawMap(t) {
    const VW = 240, VH = 176, mw = cur.w * 16, mh = cur.h * 16, th = cur.theme;
    let camx = Math.round(P.px + 8 - VW / 2), camy = Math.round(P.py + 8 - VH / 2);
    camx = mw <= VW ? Math.round((mw - VW) / 2) : Math.max(0, Math.min(mw - VW, camx));
    camy = mh <= VH ? Math.round((mh - VH) / 2) : Math.max(0, Math.min(mh - VH, camy));
    camX = camx; camY = camy;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, VH);
    for (let ty = Math.floor(camy / 16); ty <= Math.floor((camy + VH - 1) / 16); ty++) {
      for (let tx = Math.floor(camx / 16); tx <= Math.floor((camx + VW - 1) / 16); tx++) {
        const c = cur.cell(tx, ty); if (!c) continue;
        ctx.drawImage(tileCanvas(WHEN.tileOf(c, S.flags), th), tx * 16 - camx, ty * 16 - camy);
        if (c.npc) ctx.drawImage(npcCanvas(c.npc), tx * 16 - camx, ty * 16 - camy - 2);
      }
    }
    if (cur.isBoss && !S.flags['boss:' + cur.dun.boss]) {
      const sp = enemyCanvas(course.enemies[cur.dun.boss]), b = cur.floor.boss;
      ctx.drawImage(sp, b.x * 16 + 8 - sp.width / 2 - camx, b.y * 16 + 16 - sp.height - camy + (Math.floor(t / 500) % 2));
    }
    if (route) {                                   // タップした行き先の印(四すみの かぎ形)
      const mx = route.mark.x * 16 - camx, my = route.mark.y * 16 - camy, o = Math.floor(t / 250) % 2;
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (cn) {
        const x = mx + (cn[0] ? 15 - o : o), y = my + (cn[1] ? 15 - o : o), sx = cn[0] ? -1 : 1, sy = cn[1] ? -1 : 1;
        ctx.fillStyle = '#0f0f1b'; ctx.fillRect(Math.min(x, x + sx * 4) - (sx < 0 ? 0 : 1), y - 1, 6, 3); ctx.fillRect(x - 1, Math.min(y, y + sy * 4) - (sy < 0 ? 0 : 1), 3, 6);
        ctx.fillStyle = '#f8d820'; ctx.fillRect(Math.min(x, x + sx * 3), y, 4, 1); ctx.fillRect(x, Math.min(y, y + sy * 3), 1, 4);
      });
    }
    const bob = P.moving && P.t > 0.5 ? 1 : 0, mate = OTOMO.cur(course, S);
    if (mate && (P.moving || FO.x !== P.x || FO.y !== P.y)) {                    // おとも: 主人公が 出た マスへ ついて行く。主人公より 先に かく(主人公が 前)
      const k = P.moving ? Math.min(1, P.t) : 0;
      ctx.drawImage(enemyCanvas(course.enemies[mate]), Math.round((FO.x + (P.x - FO.x) * k) * 16) - camx, Math.round((FO.y + (P.y - FO.y) * k) * 16) - camy - 1 - (P.moving ? 1 - bob : Math.floor(t / 500) % 2), 16, 16);
    }
    ctx.drawImage(heroCanvas(S.job, S.gender, S.color), Math.round(P.px) - camx, Math.round(P.py) - camy - 2 - bob);
  }

  /* ---------- 町の施設・メニュー ---------- */
  async function inn() {
    const price = 4 + S.lv;
    const c = await choose(['とまる(' + price + 'G)', 'すがたを かえる', 'やめる'], { prompt: '宿屋「いらっしゃい。ひとばん ' + price + 'ゴールドだよ。\n職業や見た目を 変えることも できるよ」' });
    if (c === 0) {
      if (S.gold < price) await say('宿屋「おや、お金が 足りないね。……今日は おまけして あげるよ」'); else S.gold -= price;
      await fx('fade', 500); S.hp = maxHp(); sfx('heal'); hud(); await say('ぐっすり 休んで、HPが 全回復した!'); save();
    } else if (c === 1) {
      const r = await createScreen({ name: S.name, gender: S.gender, job: S.job }, true);
      if (r) { S.job = r.job; S.gender = r.gender; S.hp = Math.min(S.hp, maxHp()); save(); await say('すがたを 変えた!(レベルや称号は そのまま)'); }
    }
    showMsg('');
  }
  /* 道具屋: 道具・にがて特訓・公式の巻物(コースに scrolls が あるとき)・服の色 */
  async function shop() {
    for (;;) {
      const tp = SHOP_RULES.trainPrice(S.lv), sc = course.scrolls || [];
      const menu = ['道具を 買う', 'にがて特訓(' + tp + 'G)'].concat(sc.length ? ['公式の巻物'] : [], ['服の色を かえる', 'やめる']);
      const c = await choose(menu, { cols: 2, prompt: '道具屋「いらっしゃい。なにに するかい?」 所持金 ' + S.gold + 'G\nにがて特訓:今まで まちがえた問題だけで 特訓できる' });
      const pick = menu[c];
      if (c < 0 || pick === 'やめる') break;
      if (pick === '道具を 買う') await buyItems();
      else if (pick === '公式の巻物') await buyScroll();
      else if (pick === '服の色を かえる') await buyColor();
      else if (await training(tp) === 'done') break;
    }
    showMsg('');
  }
  async function buyItems() {
    for (;;) {
      const ids = Object.keys(ITEMS);
      const c = await choose(ids.map(function (id) { return ITEMS[id].name + ' ' + ITEMS[id].price + 'G(' + S.items[id] + ')'; }).concat(['もどる']),
        { cols: 2, prompt: '所持金 ' + S.gold + 'G\n' + ids.map(function (id) { return ITEMS[id].name + ':' + ITEMS[id].desc; }).join('\n') });
      if (c < 0 || c >= ids.length) return;
      const it = ITEMS[ids[c]];
      if (S.gold < it.price) { await say('道具屋「お金が 足りないようだね」'); continue; }
      S.gold -= it.price; S.items[ids[c]]++; sfx('chest'); hud(); save();
    }
  }
  async function buyScroll() {
    const sc = course.scrolls || [];
    for (;;) {
      const c = await choose(sc.map(function (s) { return s.name + (S.scrolls[s.id] ? '(持っている)' : ' ' + s.price + 'G'); }).concat(['もどる']),
        { prompt: '道具屋「公式の巻物は、メニューの『どうぐ』から いつでも 読めるよ」 所持金 ' + S.gold + 'G' });
      if (c < 0 || c >= sc.length) return;
      const s = sc[c];
      if (S.scrolls[s.id]) { await readScroll(s); continue; }
      if (S.gold < s.price) { await say('道具屋「お金が 足りないようだね」'); continue; }
      S.gold -= s.price; S.scrolls[s.id] = 1; sfx('chest'); hud(); save();
      await say(s.name + 'を 手に入れた!\n(メニューの「どうぐ」→「公式の巻物」で 読める)');
    }
  }
  async function buyColor() {
    const p = SHOP_RULES.colorPrice;
    const c = await choose(COLORS.map(function (o, i) { return o.name + (i === S.color ? '(いま)' : i === 0 ? '(無料)' : ' ' + p + 'G'); }).concat(['もどる']), { cols: 2, prompt: '道具屋「服を そめて あげよう。強さは 変わらないよ」 所持金 ' + S.gold + 'G' });
    if (c < 0 || c >= COLORS.length || c === S.color) return;
    if (c > 0 && S.gold < p) { await say('道具屋「お金が 足りないようだね」'); return; }
    if (c > 0) S.gold -= p;
    S.color = c; sfx('heal'); hud(); save();
    await say('服の色が「' + COLORS[c].name + '」に なった!');
  }
  /* にがて特訓: まちがえた回数の多い型(と 最近まちがえた型)だけで「特訓の まと」と戦う。反撃なし・ゴールドなし */
  function weakTypes() {
    const sc = {};
    Object.keys(S.stats.types || {}).forEach(function (t) { const v = S.stats.types[t]; if (course.types[t] && v && v[1] > 0) sc[t] = v[1] * 2 - v[0] * 0.5; });
    (S.review || []).forEach(function (t) { if (course.types[t]) sc[t] = (sc[t] || 0) + 3; });
    return Object.keys(sc).filter(function (t) { return sc[t] > 0; }).sort(function (a, b) { return sc[b] - sc[a]; }).slice(0, SHOP_RULES.trainTypes);
  }
  async function training(price) {
    const ts = weakTypes();
    if (!ts.length) { await say('道具屋「まだ まちがえた問題が ないようだね。冒険で まちがえた問題が、ここで 特訓できるよ」'); return null; }
    if (S.gold < price) { await say('道具屋「お金が 足りないようだね」'); return null; }
    if (await choose(['特訓する', 'やめる'], { cols: 2, prompt: '道具屋「にがての 問題 ' + ts.length + ' 種類で 特訓しよう。まちがえても 反撃は ないよ。' + price + 'ゴールドだ」' }) !== 0) return null;
    S.gold -= price; hud(); save();
    await battle('#train', { name: '特訓の まと', sprite: '#train', level: S.lv, hp: SHOP_RULES.trainHp, atk: 1, xp: rules.xpOf({ level: S.lv, hp: 1 }), training: true, types: ts });
    return 'done';
  }
  /* 公式の巻物を 読む(コースの scrolls: { id, name, price, lines })。
     巻物と 同じ ID の 公式カードが あり、KaTeX が 読みこまれていれば、そのカードを 開く(上に「📜 巻物の名前」。2026-12-20 先生の承認ずみ)。
     カードの ない コース・KaTeX が 読みこめない ときは、今までどおり 巻物の 文を 出す。買った記録・記録のことばは 変わらない */
  function readScroll(s, plain) {           // plain: 巻物の 文で 出す(開発用 &debug=scroll:ID&plain=1。KaTeX が 読みこめない ときの 見本)
    if (!plain && course.cards && course.cards[s.id] && katexLib()) return new Promise(function (res) { showCards([s.id], { label: s.name, onClose: res }); });
    return new Promise(function (res) {
      ov('<div class="crt"><h2>' + escH(s.name) + '</h2><div class="scroll">' + s.lines.map(function (l) { return '<div class="sl">' + mathHTML(l) + '</div>'; }).join('') + '</div><button id="clb" class="big">とじる</button></div>');
      ovEl.onclick = function (e) { if (e.target.id === 'clb') { ovClose(); res(); } };
    });
  }
  async function church() {
    const c = await choose(['きろくする(セーブ)', '記録のことばを きく', 'やめる'], { prompt: '教会「ここまでの 旅を 記録しますか?」' });
    if (c === 0) { save(); sfx('heal'); await say('教会「たしかに 記録しました。\n戦いのあとにも 自動で 記録されますよ」'); }
    else if (c === 1) await passwordShow();
    showMsg('');
  }
  function useHerb() { const mh = maxHp(), heal = Math.min(mh - S.hp, Math.ceil(mh / 2)); S.items.herb--; S.hp += heal; sfx('heal'); hud(); return heal; }
  async function itemMenu(inBattle) {
    const owned = (course.scrolls || []).filter(function (s) { return S.scrolls[s.id]; });
    const c = await choose(['やくそう ×' + S.items.herb, 'もどりの鈴 ×' + S.items.bell, 'ひらめきの書 ×' + S.items.book, 'まもりの札 ×' + S.items.charm].concat(!inBattle && owned.length ? ['公式の巻物'] : [], ['やめる']), { cols: 2, prompt: 'どの道具を 使う?' });
    if (c === 2 || c === 3) {           // 戦闘で使う道具(1回の戦闘で 1つまで)
      const id = c === 2 ? 'book' : 'charm', it = ITEMS[id];
      if (S.items[id] <= 0) await say(it.name + 'を 持っていない!');
      else if (!inBattle || !bt) await say('戦いの中で 使う道具だ。');
      else if (bt['used_' + id]) await say('この戦いでは もう 使った!(1回の戦いで 1つまで)');
      else {
        S.items[id]--; bt['used_' + id] = true; sfx('chest');
        if (id === 'book') { bt.hints++; await say(it.name + 'を 読んだ! ひらめきが 1回 ふえた。(のこり ' + bt.hints + ')'); }
        else { bt.charm = true; await say(it.name + 'を かかげた! 次に まちがえたとき、反撃が 半分になる。'); }
        save(); return id;
      }
      return null;
    }
    if (c === 4 && !inBattle && owned.length) {
      const k = await choose(owned.map(function (s) { return s.name; }).concat(['もどる']), { prompt: 'どの巻物を 読む?' });
      if (k >= 0 && k < owned.length) await readScroll(owned[k]);
      return null;
    }
    if (c === 0) {
      if (S.items.herb <= 0) await say('やくそうを 持っていない!');
      else if (S.hp >= maxHp()) await say('HPは 満タンだ。');
      else { const h = useHerb(); await say(S.name + 'は やくそうを 使った! HPが ' + h + ' 回復した!'); return 'herb'; }
    } else if (c === 1) {
      if (S.items.bell <= 0) await say('もどりの鈴を 持っていない!');
      else if (inBattle) await say('戦いの最中は 使えない!');
      else if (!S.dun) await say('ダンジョンの中で 使う道具だ。');
      else { S.items.bell--; await say('もどりの鈴を 鳴らした。……町へ もどった!'); S.dun = null; S.pos = Object.assign({}, course.start); loadMap(); save(); return 'bell'; }
    }
    return null;
  }
  /* メニューの 項目と 上の 文が 入りきらない 画面(背が 低い・十字キーを 出している)では、メニューの 間だけ マップを たたむ */
  function fitMenu() {
    if (!mount.classList.contains('menu')) return;
    mount.classList.remove('tight');
    if (msgEl.scrollHeight > msgEl.clientHeight + 1 || $('panel').scrollHeight > $('panel').clientHeight + 1) mount.classList.add('tight');
  }
  async function openMenu() {
    const oh = OTEHON.list(course).length ? ['お手本'] : [];                   // お手本の ある コースだけ
    const fk = course.furigana === true ? 8 + oh.length : -1;                  // 「ふりがな」の 番号(furigana: true の コースだけ)
    const lk = 8 + oh.length + (fk > 0 ? 1 : 0);                               // 「大地を えらぶ」の 番号
    for (;;) {
      mount.classList.add('menu');
      const pr = choose(['つよさ・称号', 'どうぐ', 'おとも', '十字キー:' + (S.dpad ? 'オン' : 'オフ'), '図の問題:' + (S.figChoice ? 'えらぶ' : 'かく'), '記録のことば', '町へ もどる', 'オープニング'].concat(oh, fk > 0 ? ['ふりがな:' + (furi ? 'オン' : 'オフ')] : [], ['大地を えらぶ', 'とじる']),
        { cols: 2, prompt: 'メニュー(歩く:マップをタップ)' });
      fitMenu(); const c = await pr; mount.classList.remove('menu', 'tight');
      if (c === 7) { S.seen.movie = 1; save(); showMsg(''); await playMovie(); continue; }      // 終わると メニューに もどる(場所は そのまま)
      if (c === 0) await statusScreen();
      else if (c === lk) await landScreen();
      else if (c === 8 && oh.length) await otehonScreen();
      else if (c === fk && c > 0) { setFuri(!furi); saveFuri(); foesShow(); }      // すぐ 切りかわる(メニューを かき直す)
      else if (c === 1) { if (await itemMenu(false) === 'bell') break; }
      else if (c === 2) await otomoScreen();                                 // 音は 右上の「♪」で 切りかえる
      else if (c === 3) { setPad(!S.dpad); save(); }
      else if (c === 4) { S.figChoice = !S.figChoice; save(); }                // 図をかく問題を「かく」か「4つの図から えらぶ」か
      else if (c === 5) await passwordShow();
      else if (c === 6) {
        if (await choose(['町へ もどる', 'やめる'], { cols: 2, prompt: '町へ もどりますか?\n(ゴールドや道具は へりません。ダンジョンは 入り直しに なります)' }) === 0) {
          S.dun = null; S.pos = Object.assign({}, course.start); loadMap(); save(); sfx('stairs'); await say('町へ もどった。'); break;
        }
      }
      else break;
    }
    showMsg('');
  }

  /* ---------- 称号 ---------- */
  function levelTitle(lv) { let t = ''; course.titles.level.forEach(function (x) { if (lv >= x.lv) t = x.name; }); return t; }
  function titleName(id) { const t = course.titles.special.find(function (x) { return x.id === id; }); return t ? t.name : ''; }
  async function checkTitles() {
    for (const t of course.titles.special) {
      if (S.titles.indexOf(t.id) >= 0) continue;
      const c = t.cond || {};
      const ok = (c.boss && S.flags['boss:' + c.boss]) || (c.combo && S.stats.maxCombo >= c.combo) || (c.streak && S.days.streak >= c.streak);
      if (!ok) continue;
      S.titles.push(t.id); if (!S.title) S.title = t.id;
      await banner('称号 かくとく!', '『' + t.name + '』', 'title');
      await say('特別称号『' + t.name + '』を 手に入れた!\n(メニューの「つよさ・称号」で 名前の横に 付けられる)');
    }
  }

  /* ---------- 戦闘 ---------- */
  let lastSig = '';                              // さいごに 出した 問題の しるし(コースの noRepeat 用。戦闘が かわっても 残す。セーブは しない)
  function enameUpdate() {
    const pct = Math.max(0, Math.round(bt.hp / bt.max * 100));
    const bar = '<i class="bar"><b style="width:' + pct + '%"></b></i>', el = $('ename');
    el.className = bt.E.boss ? 'bs' : '';                 // ボスは 絵が 大きいので、名前と 線を 上の 1行に まとめる(絵の 位置は drawBattle)
    el.innerHTML = fr(bt.E.boss ? '<div class="bn"><span>' + escH(bt.name) + '</span>' + bar + '</div>' : '<span>' + escH(bt.name) + '</span>' + (bt.max > rules.atk(bt.E.level) ? bar : ''));
  }
  /* 問題の表示。上 = 問題文・図・式・ヒント(.qtop)、下 = 答えの部分(.qans)。入力画面では .qans を 下に固定する(fitAsk) */
  function qHTML(q, body) {
    return '<div class="q"><div class="qtop">' + (q.practice ? '<div class="qpr">練習</div>' : '') + '<div class="qt">' + mathHTML(q.text) + '</div>' + (q.fig ? '<div class="qfig">' + figureSVG(q.fig) + '<div class="qz">🔍 図をタップで 大きく表示</div></div>' : '') + (q.expr ? '<div class="qe">' + exprHTML(q.expr) + '</div>' : '') +
      (q.whisper ? '<div class="qh qw">ひそひそ: ' + mathHTML(q.whisper) + '</div>' : '') +
      (q.hintShown ? '<div class="qh">💡 ' + mathHTML(q.hint) + '</div>' : '') + '<div class="qmore"><span>▼ 下に つづく</span></div></div><div class="qans">' + (body || '') + '<div class="qn"></div></div></div>';
  }
  /* 問題文の部分(.qtop)に 続きが あるときだけ、下の はしに「▼ 下に つづく」を 出す(.qmore は 高さ 0 で、置き場所の計算を 変えない) */
  function moreUpd() {
    const qt = msgEl.querySelector('.qtop'); if (!qt) return;
    qt.classList.toggle('qcont', msgEl.classList.contains('asking') && qt.scrollHeight - qt.clientHeight - qt.scrollTop > 4);
  }
  /* 💡ヒントを 出したら、ヒントが 見える ところまで 問題文の部分を スクロールする */
  function showHintArea() {
    const qt = msgEl.querySelector('.qtop'), qh = qt && qt.querySelector('.qh'); if (!qh) return;
    const d = qh.getBoundingClientRect().bottom - qt.getBoundingClientRect().bottom;
    if (d > 0) qt.scrollTop += d;
    moreUpd();
  }
  const KEYLABEL = { '-': '−', '⌫': '⌫', '分数': '<span class="mf"><span class="mn">□</span><span class="md">□</span></span>', '+': '＋', '<': '＜', '>': '＞', '≦': '＜⇄≦', '.': '.', '±': '±', hint: '💡ヒント', card: '📖公式', back: 'もどる', undo: '1つ もどす' };
  function partHTML(s) {
    if (s === '') return '&nbsp;';
    if (s === '+' || s === '<' || s === '>') return KEYLABEL[s];
    if (s[s.length - 1] === '√') return (s.length > 1 ? mathHTML(spaceOps(s.slice(0, -1))) : '') + '<span class="mr">' + ROOT_SVG + '<span class="mb">&nbsp;</span></span>';
    return mathHTML(spaceOps(s));
  }
  let autoAnswer = null;
  /* 答えの入力。問題の種類(q.input)で 画面が変わる: form(空欄)/ choice(選ぶ)/ order(並べ替え)/ ineq(不等式の形+空欄)
     b.hints: ひらめきの 数、b.rat: true なら 有理化していない 答えは 入れ直し(ボス戦)。
     入れ直しは この 画面の 中だけで くり返すので、戦闘や 記録には 何も 伝わらない。
     もどり値: { judge } / null(もどる) */
  function askAnswer(q, b, prefill) {
    if (autoAnswer) return Promise.resolve(autoAnswer(q));
    return new Promise(function (res) {
      const kind = q.input || 'form', vn = q.solVar || 'x', shapes = q.shapes || SHAPE_ORDER;
      let cells = [], act = 0, note = '', picked = [], shape = null, eq = false, shapesOpen = false;
      function setCells(n) { cells = []; for (let i = 0; i < n; i++) cells.push({ num: '', den: null, part: 'num' }); act = 0; }
      function fillCells(raws) { raws.forEach(function (rw, i) { if (!cells[i]) return; const pf = /^\((.+)\)\/(.+)$/.exec(String(rw)), p = pf ? [pf[1], pf[2]] : String(rw).split('/'); cells[i].num = p[0]; cells[i].den = p.length > 1 ? p[1] : null; cells[i].part = 'num'; }); }
      if (kind === 'form') { setCells(countBlanks(q.form)); if (prefill) fillCells(prefill); }
      if (kind === 'table') setCells(q.answers.length);
      /* 図をかく入力: dv = いまの入力(箱ひげ図は 5つの値、ヒストグラムは 柱の高さ、散布図は 点の列)、dact = えらんでいる値・階級 */
      const PL = q.plot, isDraw = kind === 'boxplot' || kind === 'hist' || kind === 'scatter';
      let dv = kind === 'boxplot' ? [null, null, null, null, null] : kind === 'hist' ? PL.freqs.map(function () { return 0; }) : [], dact = 0;
      mount.classList.toggle('roomy', !!q.fig || kind !== 'form');      // 図・選択肢のある問題は、小さい画面では 敵の絵をたたんで 問題欄を広くする(CSS)
      mount.classList.add('asking');                                     // 答えている間は 敵の絵を 小さくする(CSS)
      function raw(c) { return c.den !== null ? (hasOp(c.num) ? '(' + c.num + ')' : c.num) + '/' + c.den : c.num; }      // 分子が 和・差のときは かっこで囲む
      function body() {
        if (kind === 'choice') {
          return '<div class="qs">' + (q.multi ? 'あてはまるものを すべて えらんで「けってい」' : '1つ えらんで「けってい」') + '</div><div class="opts' + (q.cols ? ' c' + q.cols : '') + '">' + q.choice.map(function (c, i) {
            return '<button class="opt' + (c.fig ? ' figopt' : '') + (picked.indexOf(i) >= 0 ? ' sel' : '') + '" data-o="' + i + '"><b>' + CNUM[i] + '</b><span>' + (c.fig ? figureSVG(c.fig) : '') + (c.text ? mathHTML(c.text) : '') + '</span></button>';
          }).join('') + '</div>';
        }
        if (kind === 'order') {
          return '<div class="qs">正しい順に タップして「けってい」</div><div class="seq">' + q.order.map(function (_, k) {
            return '<i class="' + (k < picked.length ? 'on' : '') + '">' + (k < picked.length ? KANA[q.orderShow.indexOf(picked[k])] : '&nbsp;') + '</i>';
          }).join('<s>→</s>') + '</div><div class="opts">' + q.orderShow.map(function (oi, i) {
            return '<button class="opt' + (picked.indexOf(oi) >= 0 ? ' used' : '') + '" data-o="' + i + '"><b>' + KANA[i] + '</b><span>' + mathHTML(q.order[oi]) + '</span></button>';
          }).join('') + '</div>';
        }
        if (kind === 'ineq') {
          /* 形を えらぶまでは 形の一覧。えらんだあとは 一覧を たたんで(答えの部分を 小さくして 画面に 収める)「形を かえる」で また 開く */
          if (shape && !shapesOpen) return '<div class="qrow"><span class="qs">空欄を うめる(＜ と ≦ は「＜⇄≦」キーで 切りかえ)</span><button class="shape reshape" data-s="open">形を かえる</button></div>' +
            '<div class="qf">' + mathHTML(shapeMarkup(shape, eq, vn, '□', '□'), true) + '</div>';
          return '<div class="qs">答えの形を えらぶ(そのあと 空欄を うめる)</div><div class="shapes">' + shapes.map(function (k) {
            return '<button class="shape' + (k === shape ? ' sel' : '') + '" data-s="' + k + '">' + mathHTML(shapeMarkup(k, false, vn, '□', '□')) + '</button>';
          }).join('') + '</div>';
        }
        if (kind === 'table') return '<div class="qs">表の空欄を タップして、数を入れる</div><div class="qf qtbl">' + tableHTML(q.table, 'input') + '</div>';
        if (kind === 'boxplot') {
          return '<div class="qs">値のボタンを えらんでから、数直線を タップして 位置を決める(◀ ▶ で 1目盛りずつ 動かせる)</div><div class="bfields">' + BOXS.map(function (nm, i) {
            return '<button class="bf' + (i === dact ? ' sel' : '') + '" data-bf="' + i + '"><small>' + nm + '</small><b>' + (dv[i] === null ? '—' : figNum(dv[i])) + '</b></button>';
          }).join('') + '</div><div class="draw">' + drawSVG(PL, dv, dact) + '</div>';
        }
        if (kind === 'hist') return '<div class="qs">階級ごとに、度数に合う高さを タップする(▲ ▼ で 1ずつ 直せる。0 にするときは いちばん下)</div><div class="draw">' + drawSVG(PL, dv, dact) + '</div>';
        if (kind === 'scatter') {
          return '<div class="qs">方眼の交点を タップして 点を置く(もう一度タップすると 消える)</div><div class="draw">' + drawSVG(PL, dv, -1) + '</div><div class="qs">置いた点 ' + dv.length + ' 個' +
            (dv.length ? ':' + dv.map(function (pt) { return '(' + figNum(pt[0]) + ', ' + figNum(pt[1]) + ')'; }).join(' ') : '') + '</div>';
        }
        return '<div class="qf">' + mathHTML(q.form, true) + '</div>';
      }
      /* 図の上のタップ(fx, fy は 図の座標) */
      function tap(fx, fy) {
        if (kind === 'boxplot') dv[dact] = boxHit(PL, fx);
        else if (kind === 'hist') { const hh = histHit(PL, fx, fy); if (!hh) return; dv[hh.i] = hh.v; dact = hh.i; }
        else if (kind === 'scatter') {
          const pt = scHit(PL, fx, fy); if (!pt) return;
          const k = dv.findIndex(function (o) { return o[0] === pt[0] && o[1] === pt[1]; });
          if (k >= 0) dv.splice(k, 1); else if (dv.length < 20) dv.push(pt);
        } else return;
        note = ''; sfx('cursor'); render();
      }
      function drawKey(k) {
        if (kind === 'boxplot') {
          const st = plotStep(PL);
          if (k === 'nextf') dact = (dact + 1) % 5; else if (k === 'clr') dv[dact] = null;
          else if (dv[dact] === null) note = '先に 数直線を タップして、位置を決めよう';
          else dv[dact] = fix6(Math.max(PL.axis[0], Math.min(PL.axis[1], dv[dact] + (k === 'inc' ? st : -st))));
        } else if (kind === 'hist') {
          const n = dv.length;
          if (k === 'nextf') dact = (dact + 1) % n; else if (k === 'prevf') dact = (dact + n - 1) % n;
          else dv[dact] = Math.max(0, Math.min(histMax(PL), dv[dact] + (k === 'inc' ? 1 : -1)));
        } else if (k === 'clrall') dv = [];
      }
      let figSeen = false;
      function render() {
        const t0 = msgEl.querySelector('.qtop'), a0 = msgEl.querySelector('.qans'), st = t0 ? t0.scrollTop : 0, sa = a0 ? a0.scrollTop : 0;
        showMsg(qHTML(q, body())); msgEl.classList.add('asking');
        put(msgEl.querySelector('.qn'), note);
        Array.from(msgEl.querySelectorAll('.qf .blank')).forEach(function (el, i) {      // 空欄は「答えの形」の中だけ
          const c = cells[i], on = i === act;
          if (!c) return;
          el.className = 'blank' + (on ? ' act' : '');
          if (c.den !== null) {
            const neg = c.num[0] === '-' && !hasOp(c.num);
            el.innerHTML = (neg ? '−' : '') + '<span class="mf"><span class="mn bp' + (on && c.part === 'num' ? ' cur' : '') + '" data-p="num">' + partHTML(neg ? c.num.slice(1) : c.num) +
              '</span><span class="md bp' + (on && c.part === 'den' ? ' cur' : '') + '" data-p="den">' + partHTML(c.den) + '</span></span>';
          } else el.innerHTML = partHTML(c.num);
        });
        fitAsk();
        msgEl.querySelector('.qtop').scrollTop = st; msgEl.querySelector('.qans').scrollTop = sa;      // 選択肢をタップしても 表示位置が 上へ もどらないように
        if (course.figFit === true && !figSeen && !q.practice && msgEl.querySelector('.seq')) {      // ならべる 問題: 文と 図が いっしょに 入らない 小さい 画面では、はじめに 図の 下の はしまで スクロールして おく(文は 上に ある。1つ前の 画面で 読んで いる。お手本の あとの 練習は 前の 画面が ないので、文から)
          const qt = msgEl.querySelector('.qtop'), fg = qt.querySelector('.qfig'), d = fg ? fg.getBoundingClientRect().bottom - qt.getBoundingClientRect().bottom : 0; if (d > 0) qt.scrollTop += d;
        }
        figSeen = true;
        msgEl.querySelector('.qtop').onscroll = moreUpd; moreUpd();
      }
      function pick(i) {
        if (kind === 'choice') {
          if (!q.choice[i]) return;
          if (q.multi) { const k = picked.indexOf(i); if (k >= 0) picked.splice(k, 1); else picked.push(i); } else picked = [i];
        } else if (kind === 'order') {
          const oi = q.orderShow[i]; if (oi === undefined) return;
          const k = picked.indexOf(oi);
          if (k < 0) picked.push(oi); else if (k === picked.length - 1) picked.pop();      // 最後に えらんだものは もう一度タップで 取り消し
        } else return;
        note = ''; sfx('cursor'); render();
      }
      function setShape(k) {
        if (kind !== 'ineq') return;
        if (k === 'open') { shapesOpen = true; sfx('cursor'); return render(); }
        if (shapes.indexOf(k) < 0) return;
        shapesOpen = false;
        if (k === shape) { sfx('cursor'); return render(); }      // 同じ形を えらび直したときは 入れた数を 消さない
        shape = k; setCells(SHAPES[k]); note = ''; sfx('cursor'); render();
      }
      msgEl.onclick = function (e) {
        const o = e.target.closest('.opt'), sh = e.target.closest('.shape'), bl = e.target.closest('.blank'), bf = e.target.closest('.bf'), dr = e.target.closest('.draw');
        if (bf) { dact = parseInt(bf.getAttribute('data-bf'), 10); note = ''; sfx('cursor'); return render(); }
        if (dr && isDraw) { const sv = dr.querySelector('svg'), r = sv.getBoundingClientRect(), vb = sv.viewBox.baseVal; return tap((e.clientX - r.left) / r.width * vb.width, (e.clientY - r.top) / r.height * vb.height); }
        if (o) return pick(parseInt(o.getAttribute('data-o'), 10));
        if (sh) return setShape(sh.getAttribute('data-s'));
        if (!bl || !bl.closest('.qf')) return;
        act = parseInt(bl.getAttribute('data-i'), 10);
        const bp = e.target.closest('.bp'); if (bp && cells[act] && cells[act].den !== null) cells[act].part = bp.getAttribute('data-p');
        note = ''; render();
      };
      function finish(v) { closeCard(); mount.classList.remove('roomy', 'asking'); msgEl.classList.remove('asking'); msgEl.onclick = null; keysEl.onpointerdown = null; keysEl.className = ''; padEl.style.display = ''; modal = null; res(v); }
      function submit() {
        if (kind === 'choice') { if (!picked.length) { note = 'えらんでから 決定しよう'; return render(); } return finish({ judge: judgeAny(q, picked) }); }
        if (kind === 'order') { if (picked.length < q.order.length) { note = 'すべてを 順に タップしよう'; return render(); } return finish({ judge: judgeAny(q, picked) }); }
        if (kind === 'boxplot') {
          const k0 = dv.indexOf(null);
          if (k0 >= 0) { dact = k0; note = 'まだ 置いていない値が あるよ(' + BOXN[k0] + ')'; return render(); }
          return finish({ judge: judgeAny(q, dv.slice()) });
        }
        if (kind === 'hist') { if (dv.every(function (x) { return x === 0; })) { note = 'まだ 柱を かいていないよ'; return render(); } return finish({ judge: judgeAny(q, dv.slice()) }); }
        if (kind === 'scatter') { if (!dv.length) { note = 'まだ 点を 置いていないよ'; return render(); } return finish({ judge: judgeAny(q, dv.map(function (pt) { return pt.slice(); })) }); }
        if (kind === 'ineq' && !shape) { note = '先に 答えの形を えらぼう'; return render(); }
        for (let i = 0; i < cells.length; i++) {
          const cc = cells[i];
          if (cc.num === '' || (cc.num === '-' && cc.den !== null) || cc.den === '') {
            act = i; cc.part = cc.num === '' || cc.num === '-' ? 'num' : 'den';
            /* 空欄の一部だけ うめて 決定したとき、型に partialMsg があれば それを出す(例:2次方程式の解を 1つだけ 答えた) */
            note = q.partialMsg && cells.some(function (o) { return o.num !== '' && o.num !== '-'; }) ? q.partialMsg : 'あいている ところが あるよ'; return render();
          }
        }
        const raws = cells.map(raw), j = judgeAny(q, kind === 'ineq' ? { kind: shape, eq: eq, raws: raws } : raws, b.rat === true);
        if (j.result === 'invalid') { act = Math.min(j.index, Math.max(0, cells.length - 1)); note = '書き方を たしかめよう(例:2√3、5π、0.5、− は先頭)'; return render(); }
        if (j.result === 'unsimplified') { act = j.index; note = '値は 合っている! ' + (j.rat ? '分母を 有理化して 答えよう' : '約分できないか、√ の中を 簡単に できないか 見直そう'); sfx('cursor'); return render(); }      // 打った 答えは 残し、直す 空欄を えらぶ
        return finish({ judge: j });
      }
      function key(k) {
        note = '';
        if (shapesOpen && k !== 'hint' && k !== 'back' && k !== 'card') shapesOpen = false;      // 形の一覧を 開いたまま 打ちはじめたら、たたんで 空欄を 見せる
        if (k === 'back') return finish(null);
        if (k === 'ok') return submit();
        if (k === 'hint') {
          if (q.hintShown) note = 'ヒントは 出ているよ';
          else if (b.hints <= 0) note = 'ひらめきは もう 使えない!';
          else { b.hints--; q.hintShown = true; sfx('chest'); }
          render(); showHintArea(); return;
        }
        if (k === 'card') { openCard(q.type); return; }                 // 公式カード(何度でも。ターンは 進まない)
        if (k === 'undo') { picked.pop(); sfx('cursor'); return render(); }
        if (kind === 'choice' || kind === 'order') return;
        if (isDraw) { drawKey(k); sfx('cursor'); return render(); }
        if (k === '≦') { if (kind === 'ineq') eq = !eq; sfx('cursor'); return render(); }
        const c = cells[act];
        if (!c) { if (kind === 'ineq' && !shape) note = '先に 答えの形を えらぼう'; return render(); }
        const p = c.part, v = c[p];
        /* keys に ± か + があれば、2±√7 のように 2つの項を つなげる。tm は いま打っている項 */
        const sumOK = q.keys.indexOf('±') >= 0 || q.keys.indexOf('+') >= 0, tm = v.slice(Math.max(v.lastIndexOf('+'), v.lastIndexOf('±'), v.lastIndexOf('-')) + 1);
        const canOp = function () { return sumOK && p === 'num' && /\d$/.test(v) && v[0] !== '±' && !hasOp(v) && v.indexOf('π') < 0 && v.indexOf('.') < 0; };
        if (k === 'α' || k === 'β') { if (q.keys.indexOf(k) >= 0) { c.num = k; c.den = null; c.part = 'num'; } }
        else if (/^\d$/.test(k)) { if (c.num === '+' || c.num === '<' || c.num === '>' || c.num === 'α' || c.num === 'β') c.num = ''; if (c[p].length < 10 && c[p].slice(-1) !== 'π') c[p] += k; }
        else if (k === '-') { if (p === 'num' && (v === '' || SYMS[v])) c.num = v === '-' ? '' : '-'; else if (canOp()) c[p] += '-'; }
        else if (k === '±') { if (p === 'num' && v === '' && sumOK) c.num = '±'; else if (canOp()) c[p] += '±'; }
        else if (k === '+' && canOp()) c[p] += '+';
        else if (k === '.') { if (/\d$/.test(v) && !hasOp(v) && v[0] !== '±' && v.indexOf('.') < 0 && v.indexOf('√') < 0 && v.indexOf('π') < 0 && c.den === null && v.length < 6) c[p] += '.'; }
        else if (k === '√') { if (SYMS[v] && v !== '-') c[p] = '√'; else if (tm.indexOf('√') < 0 && v.indexOf('π') < 0 && v.indexOf('.') < 0 && v.length < 9) c[p] += '√'; }
        else if (k === 'π') { if (v.indexOf('π') < 0 && v.indexOf('.') < 0 && !hasOp(v) && v[0] !== '±' && v.slice(-1) !== '√' && !(SYMS[v] && v !== '-')) c[p] += 'π'; }
        else if (k === '分数') { if (c.den === null) { if (c.num.indexOf('.') >= 0) return render(); if (SYMS[c.num] && c.num !== '-') c.num = ''; c.den = ''; c.part = c.num === '' || c.num === '-' ? 'num' : 'den'; } else if (c.den === '') { c.den = null; c.part = 'num'; } }
        else if (k === '+' || k === '<' || k === '>') { c.num = k; c.den = null; c.part = 'num'; }
        else if (k === '⌫') { if (v.length) c[p] = v.slice(0, -1); else if (p === 'den') { c.den = null; c.part = 'num'; } else if (c.den === '') c.den = null; }
        else if (k === 'next') { if (c.den !== null && p === 'num') c.part = 'den'; else act = (act + 1) % cells.length; }
        sfx('cursor'); render();
      }
      const OKL = '<span style="white-space:nowrap">けってい</span>';      // 幅 320 でも 1行で 出す
      const kb = function (k, cls, label) { return '<button class="k' + (cls ? ' ' + cls : '') + '" data-k="' + escH(k) + '">' + (label || KEYLABEL[k] || k) + '</button>'; };
      const BACK = kb('back', 'f', b.practice ? 'とばす' : '');               // お手本の 練習では「もどる」の 所が「とばす」
      let h = '';
      if (kind === 'choice' || kind === 'order') {
        if (kind === 'order') h += '<button class="k f wide" data-k="undo">' + KEYLABEL.undo + '</button>';
      } else if (kind === 'boxplot') h += kb('dec', 'f tall', '◀ 小さく') + kb('inc', 'f tall', '大きく ▶') + kb('nextf', 'f tall', 'つぎの値') + kb('clr', 'f tall', 'けす');
      else if (kind === 'hist') h += kb('prevf', 'f tall', '◀ 前の階級') + kb('dec', 'f tall', '▼ 1 へらす') + kb('inc', 'f tall', '▲ 1 ふやす') + kb('nextf', 'f tall', '次の階級 ▶');
      else if (kind === 'scatter') h += '<button class="k f wide tall" data-k="clrall">ぜんぶ 消す</button>';
      else {
        const ex = (kind === 'ineq' ? ['≦'] : []).concat(q.keys).slice(0, 4);
        [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['-', '0', '⌫']].forEach(function (r, i) {
          r.forEach(function (k) { h += kb(k); });
          h += ex[i] ? kb(ex[i], 'x') : '<span></span>';
        });
      }
      /* いちばん下の段: 公式カードの ある型は [ヒント][📖公式][もどる][けってい]、ない型は [ヒント][もどる][けってい(2つぶん)]。段の数は 変わらない */
      h += kb('hint', 'f') + (CARDS[q.type] ? kb('card', 'f') + BACK + kb('ok', 'ok one', OKL) : BACK + kb('ok', 'ok', OKL));
      keysEl.innerHTML = fr(h); keysEl.className = 'on'; padEl.style.display = 'none';
      keysEl.onpointerdown = function (e) { const k = e.target.closest('.k'); if (k) { e.preventDefault(); ensureAudio(); key(k.getAttribute('data-k')); } };
      modal = { noTap: true, key: function (e) {
        const k = e.key;
        if ((kind === 'choice' || kind === 'order') && /^[1-9]$/.test(k)) pick(parseInt(k, 10) - 1);
        else if (/^\d$/.test(k) || k === '-' || k === '+' || k === '<' || k === '>' || k === '.' || k === '±' || k === 'α' || k === 'β') key(k);
        else if (k === 'm' && q.keys.indexOf('±') >= 0) key('±');
        else if (k === 'Backspace') key(kind === 'order' ? 'undo' : '⌫'); else if (k === 'Enter') key('ok'); else if (k === 'Escape') key('back');
        else if (k === 'Tab' || k === 'ArrowRight' || k === 'ArrowDown') key('next');
        else if (k === '/' && q.keys.indexOf('分数') >= 0) key('分数'); else if ((k === 'r' || k === 's') && q.keys.indexOf('√') >= 0) key('√');
        else if (k === 'p' && q.keys.indexOf('π') >= 0) key('π'); else if (k === 'e') key('≦'); else if (k === 'h') key('hint'); else if (k === 'c' && CARDS[q.type]) key('card'); else return false;
        return true;
      },
      /* 動作確認用(&debug=): 画面の部品を 直接 操作する */
      dev: { pick: pick, shape: setShape, tap: tap, field: function (i) { dact = i; render(); }, fill: function () {
        const ci = correctInput(q);
        if (isDraw) dv = ci; else if (kind === 'choice' || kind === 'order') picked = ci.slice(); else if (kind === 'ineq') { shape = ci.kind; eq = ci.eq; setCells(SHAPES[shape]); fillCells(ci.raws); } else fillCells(ci);
        render();
      } } };
      render();
    });
  }
  /* まちがえたあとの 解説。いちばん上に「ポイント」(誤答の ひとこと + 使う公式 = ヒントの文。ヒントを 使っていなくても 出す)、
     その下に こたえ・解説。EXPLAIN_MIN_MS たつまで 閉じない(そのあと「わかった」が 出て、タップで 閉じる)。
     opt.practice: お手本の 練習(「練習」の 印と「とばす」を 出す)。opt.mistake: 誤答の ひとこと({ msg })。opt.rat: 有理化が いる 所(有理化した形を 最後の 答えに する)。その型に 公式カードが あれば「📖 公式カード」ボタンを 出す */
  function showExplain(q, opt) {
    opt = opt || {};
    return new Promise(function (res) {
      const af = answerFig(q), isT = q.input === 'table', mk = opt.mistake, last = opt.rat ? ratLast : function (s) { return s; };
      showMsg('<div class="ex">' + (opt.practice ? '<div class="qpr">練習<button class="exsk">とばす</button></div>' : '') + '<div class="expt"><div class="ept">ポイント</div>' + (mk && mk.msg ? '<div class="epm">💡 ' + mathHTML(mk.msg) + '</div>' : '') +
        '<div class="eph">' + mathHTML(q.hint) + '</div></div>' +
        (q.expr && pairOf(q.expr) ? '<div class="qe">' + exprHTML(q.expr) + '</div>' : '') +      // 2つの 式の 問題: 解説に「上の 式」「下の 式」と 出るので、もとの 式を 見せる
        '<div class="exa">' + (q.plot ? 'こたえ(正しい図)' : isT ? 'こたえ(正しい表)' : 'こたえ <span class="exf">' + mathHTML(last(answerText(q))) + '</span>') + '</div>' +
        (af ? '<div class="qfig">' + figureSVG(af) + '</div>' : '') + (isT ? '<div class="qtbl">' + tableHTML(q.table, 'answer') + '</div>' : '') +
        (q.exTable ? '<div class="qtbl extbl">' + tableHTML(q.exTable, 'answer') + '</div>' : '') +            // 解説の表(はばが 広いときは 横に スクロール)
        q.explain.map(function (l) { return '<div class="exl">' + mathHTML(last(l)) + '</div>'; }).join('') +
        (CARDS[q.type] ? '<button class="cardbtn" data-t="' + escH(q.type) + '">📖 公式カードを 見る</button>' : '') + '</div><span class="more exok">わかった ▶</span>');
      const xt = msgEl.querySelector('.extbl');
      if (xt && xt.scrollWidth > xt.clientWidth + 1) xt.insertAdjacentHTML('afterend', fr('<div class="qz">← 表は 横に スクロールして 全部 見られる →</div>'));
      const minMs = autoAnswer ? 0 : EXPLAIN_MIN_MS;          // 自動プレイ(&debug=auto の 戦闘)では 待たない
      let ready = false, closed = false;
      const tm = setTimeout(function () { if (closed) return; ready = true; msgEl.classList.add('done'); }, minMs);
      const go = function () { if (!ready || cardEl.className === 'on') return; closed = true; clearTimeout(tm); modal = null; msgEl.classList.remove('done'); res(); };
      modal = { A: go, B: go, explain: true };
      const sk = msgEl.querySelector('.exsk'); if (sk) sk.onclick = function (e) { e.stopPropagation(); if (closed) return; ready = true; go(); };
    });
  }
  /* 公式カード(コースの cards)。入力画面の「📖公式」キーと、解説の ボタンから 開く。タップで とじる(ターンは 進まない)。
     文面の $…$ は KaTeX で 表示する(katex/ フォルダ。index.html が defer で 読みこむ)。カードの ほかは 今までどおり mathHTML。
     KaTeX が まだ 読みこまれていないときは「読みこみ中」を 出して 0.2秒ごとに 待ち、読みこまれたら かき直す(10秒で あきらめる) */
  const cardEl = $('card');
  let cardIds = null, cardPoll = 0, cardOnClose = null, cardLabel = '';
  function cardHTML(ids, fail) {
    const K = katexLib(), lab = cardLabel ? '<div class="csl">📜 ' + escH(cardLabel) + '</div>' : '';      // 巻物から 開いたときの 見出し
    /* KaTeX が まだ ない・読みこめない ときも 図は ふつうの 文字で 出す(読みこまれたら かき直して KaTeX に 置きかえる) */
    if (!K) return '<div class="cin">' + lab + '<div class="cd"><h3>📖 公式カード</h3>' + ids.map(function (id) { return cardFigsHTML(course.cards[id]); }).join('') + '<div class="scroll"><div class="sl">' +
      (fail ? '公式カードを 読みこめませんでした。ページを 読みなおしてね' : '読みこみ中…') + '</div></div></div><div class="zt">タップで とじる</div></div>';
    const line = function (l) { return '<div class="sl">' + cardLineHTML(l, K) + '</div>'; };
    return '<div class="cin">' + lab + ids.map(function (id) {
      const c = course.cards[id];
      return '<div class="cd"><h3>📖 ' + escH(c.name) + '</h3>' + cardFigsHTML(c) + '<div class="scroll">' + c.lines.map(line).join('') + '</div>' +
        (c.ex && c.ex.length ? '<div class="cx"><b>例</b>' + c.ex.map(line).join('') + '</div>' : '') + '</div>';
    }).join('') + '<div class="zt">タップで とじる</div></div>';
  }
  function openCard(t) {
    const ids = CARDS[t]; if (!ids) return false;
    return showCards(ids);
  }
  /* カードを ID で 開く。opt.label: 上に 出す 巻物の 名前、opt.onClose: とじたときに 呼ぶ(巻物を 読む ときに 使う) */
  function showCards(ids, opt) {
    opt = opt || {};
    clearInterval(cardPoll); cardIds = ids; cardLabel = opt.label || ''; cardOnClose = opt.onClose || null;
    cardEl.innerHTML = cardHTML(ids); cardEl.className = 'on'; cardEl.scrollTop = 0; sfx('cursor');
    cardTexFigs(cardEl, katexLib());
    if (!katexLib()) {
      let n = 0;
      cardPoll = setInterval(function () {
        if (cardEl.className !== 'on' || cardIds !== ids) { clearInterval(cardPoll); return; }
        const ready = !!katexLib();
        if (ready || ++n >= 50) { clearInterval(cardPoll); cardEl.innerHTML = cardHTML(ids, !ready); cardTexFigs(cardEl, katexLib()); }
      }, 200);
    }
    return true;
  }
  function closeCard() {
    const f = cardOnClose;
    clearInterval(cardPoll); cardIds = null; cardLabel = ''; cardOnClose = null; cardEl.className = ''; cardEl.innerHTML = '';
    if (f) f();
  }
  /* 公式カードの 表示の検査(&debug=fit と tests/layout.js):型の一覧が 使う カードの 組み合わせを 1つずつ 開いて 測る */
  async function checkCards(types) {
    const out = [], seen = {};
    if (!course.cards) return out;
    for (let i = 0; i < 100 && !katexLib(); i++) await wait(100);
    for (const t of types) {
      const ids = CARDS[t]; if (!ids || seen[ids.join('+')]) continue;
      seen[ids.join('+')] = 1;
      openCard(t); cardEl.getBoundingClientRect();
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      await wait(0);
      const r = M.cardCheck(document), want = ids.reduce(function (n, id) { return n + (course.cards[id].figs || []).length; }, 0), got = cardEl.querySelectorAll('.cfig .cfw > svg').length;
      if (got !== want) r.bad.push('カードの 図が ' + want + ' 個の はずが ' + got + ' 個');
      out.push({ type: '📖' + ids.join('+'), seed: 0, input: 'card', bad: r.bad, m: r.m });
      closeCard();
    }
    return out;
  }
  cardEl.addEventListener('click', function (e) { e.stopPropagation(); closeCard(); });
  /* ---------- お手本(きまりは OTEHON)---------- */
  /* お手本を 見せる。タップ(Enter)で 1つずつ 進む。前の 行は 残す。もどり値は 'done'(さいごまで)か 'skip'(とばす)。
     opt.review: メニューからの 見直し(練習の 前の ひとことは 出さない)、opt.at: はじめから ここまで 出しておく(開発用) */
  function otehonPlay(id, opt) {
    return new Promise(function (res) {
      const D = OTEHON.get(course, id), st = OTEHON.stages(D, opt.review), t0 = performance.now(), el = document.createElement('div'); let k = Math.max(0, Math.min(st.length - 1, opt.at || 0));
      el.id = 'oth';
      el.innerHTML = fr('<div class="oh"><b>お手本</b><span>' + mathHTML(D.title) + '</span></div><div class="ob"></div><div class="of"><button class="osk">とばす</button><button class="onx"></button></div>');
      const long = function (t, z) { return /[ぁ-ん]/.test(t) && t.replace(/[ \n]/g, '').length > 14 ? ' style="flex:1 1 ' + (z === 16 ? '100%' : '9em') + ';font-size:' + z + 'px;white-space:normal;word-break:keep-all"' : ''; };      // 式の 所に 長い 文が 入る とき(証明の 文など)は、小さめの 字で 折り返す
      const body = el.querySelector('.ob'), row = function (s, i) {
        const c = i === k ? ' now' : '';
        if (s.k === 'step') return (s.head ? '<div class="osub">' + exprHTML(s.head) + '</div>' : '') + '<div class="os' + c + '"><div class="oe' + (s.e.replace(/[{} ]/g, '').length > 17 ? ' osm' : '') + '"' + long(s.e, 16) + '>' + mathHTML(s.e) + '</div><div class="ot">' + OTEHON.html(s.t) + '</div></div>';
        if (s.k === 'ans') return '<div class="os oa' + c + '"><div class="ot">こたえ</div><div class="oe"' + long(D.ans, 18) + '>' + mathHTML(D.ans) + '</div></div>';
        return s.k === 'next' ? '<div class="os on' + c + '"><div class="ot">' + OTEHON.html(D.next) + '</div></div>' : '';
      };
      const draw = function () {
        const s = st[k];
        el.setAttribute('data-k', k); el.setAttribute('data-s', s.k);
        if (s.k === 'think') body.innerHTML = fr('<div class="olab">考え方</div>' + D.think.map(function (l) { return '<div class="oth">' + OTEHON.html(l) + '</div>'; }).join(''), true);
        else {
          body.innerHTML = fr('<div class="oq"><span class="olab">例</span><div class="oe' + (/[ぁ-ん一-龠]/.test(D.q) ? ' oqt' : /、/.test(D.q) && D.q.length > 20 && !pairOf(D.q) ? ' oql' : '') + '">' + exprHTML(D.q) + '</div></div>' + (s.fig ? '<div class="ofig">' + figureSVG(s.fig) + '</div>' : '') +
            '<div class="ol">' + (k > 1 ? '<div class="olab">解き方</div>' : '') + st.slice(2, k + 1).map(function (x, i) { return row(x, i + 2); }).join('') + '</div>', true);
          const l = body.querySelector('.ol'); l.scrollTop = l.scrollHeight;               // 新しい 行が いつも 見える ように
        }
        put(el.querySelector('.onx'), k < st.length - 1 ? 'つぎへ ▶' : opt.review ? 'とじる' : '練習する ▶');
      };
      const finish = function (v) { el.remove(); modal = null; res(v); };
      const next = function () { if (performance.now() - t0 < 250) return; sfx('cursor'); if (k < st.length - 1) { k++; draw(); } else finish('done'); };      // 前の 文を 進めた タップで、つづけて 進まない
      el.onclick = function (e) { e.stopPropagation(); if (e.target.closest('.osk')) { sfx('cursor'); finish('skip'); } else next(); };
      draw(); mount.appendChild(el);
      const l = body.querySelector('.ol'); if (l) l.scrollTop = l.scrollHeight;
      modal = { A: next, B: opt.review ? function () { finish('skip'); } : undefined };
    });
  }
  /* 練習: 本番と 同じ 入力画面で 1問。攻撃されず、HP・経験値・コンボ・ひらめき・記録は 何も 変わらない(S には 書かない)。まちがえたら 解説を 見せて 終わる */
  async function otehonPractice(ref, q, rat) {
    const p = OTEHON.practice(course, ref, q, function () { return Math.floor(Math.random() * 4294967296); }); if (!p) return;
    const r = await askAnswer(p, { hints: 1, rat: rat, practice: true }); if (!r) return;      // とばす
    if (r.judge.result === 'correct') { sfx('ok'); await say('正解!'); return; }
    sfx('ng'); await say('ざんねん、不正解……。'); await showExplain(p, { mistake: r.judge.mistake, rat: rat, practice: true });
  }
  /* はじめて 出る 型の お手本 → 練習。とばしても、エラーが 出ても、見たことに して 本番へ 進む */
  async function otehonFirst(ref, q, rat) {
    const mark = function () { S.flags[OTEHON.key(q.type)] = 1; save(); };
    try {
      const r = await otehonPlay(q.type, {}); mark();
      if (r === 'done') { await otehonPractice(ref, q, rat); toast('本番', 'rv'); }
    } catch (e) { console.error(e); const el = $('oth'); if (el) el.remove(); modal = null; mark(); }
    showMsg('');
  }
  /* メニューの「お手本」: 一度 出た お手本を 見直す。まだの ものは「？？？」。練習は 出さない */
  async function otehonScreen() {
    for (;;) {
      const id = await new Promise(function (res) {
        ov('<div class="card"><h2>お手本</h2><div class="ohl">' + OTEHON.list(course).map(function (t) {
          const ok = OTEHON.seen(S, t); return '<button data-h="' + t + '" class="' + (ok ? 'got' : 'yet') + '"' + (ok ? '' : ' disabled') + '>' + (ok ? mathHTML(OTEHON.get(course, t).title) : '？？？') + '</button>';
        }).join('') + '</div><button id="clb" class="big">とじる</button></div>');
        ovEl.onclick = function (e) { const b = e.target.closest('button'); if (!b || b.disabled) return; ovClose(); res(b.getAttribute('data-h')); };
      });
      if (!id) return;
      await otehonPlay(id, { review: true });
    }
  }
  async function cutin(name, line, sprite) {
    const el = $('cutin');
    el.innerHTML = fr('<div class="band"><canvas width="' + sprite.width + '" height="' + sprite.height + '"></canvas><div><div class="cn">' + escH(name) + '</div><div class="cl">' + escH(line || '') + '</div></div></div>');
    drawTo(el.querySelector('canvas'), sprite);
    el.className = 'on'; await wait(1900); el.className = '';
  }
  async function enemyAttack(mult) {
    const dmg = Math.max(1, Math.round(rules.enemyDamage(bt.E, S.lv) * mult));
    S.hp = Math.max(0, S.hp - dmg); sfx('hurt'); shake(mount, 'shake', 300); fx('hurt', 250); hud();
    await say(bt.name + 'の こうげき! ' + S.name + 'は ' + dmg + 'の ダメージを うけた!');
    return S.hp <= 0;
  }
  function mateName() { return bt && bt.help ? course.enemies[bt.help.id].name : ''; }
  function hop() { if (bt) bt.hop = performance.now() + 700; }                    // おともが 小さく はねる
  async function battle(eid, Eo, opt) {
    const E0 = Eo || course.enemies[eid], E = opt && opt.types ? Object.assign({}, E0, { types: opt.types, fields: undefined }) : E0, boss = !!E.boss;          // Eo: にがて特訓の まと など、コースにない 相手。opt.bg: 背景(修行は ダンジョンの 背景)。opt.types: その 階だけの 型(階の types)。opt.jun: 同じ 型ばかり 続かない しくみ(ボスと にがて特訓では 使わない)
    bt = { E: E, name: E.name, hp: rules.enemyMaxHp(E), max: rules.enemyMaxHp(E), hints: (boss ? 2 : 1) + (job().hint || 0), turn: 0, phase: 1,
      spr: enemyCanvas(E), blink: 0, gone: false, bg: (opt && opt.bg) || cur.bg, lastType: null, rat: boss,      // rat: ボス戦では 有理化した形で 答えさせる
      jun: boss || E.training ? null : opt && opt.jun || null, help: OTOMO.begin(course, S, E.training), heavy: 0, out: [], retry: REVENGE.begin(course, S, E.training), rights: 0, revenged: 0 };      // out: もう 出た 分野(FIELDS)、retry: 次に 出す リベンジ問題(はじめは 前の 戦闘からの 持ちこし)、revenged: リベンジ成功の 回数
    S.stats.battles++;
    playBgm(null); sfx('encounter'); await fx('flash', 450);
    mode = 'battle'; setStage('battle'); enameUpdate(); playBgm(boss ? 'boss' : 'battle');
    if (boss) await cutin(E.name, E.line, bt.spr);
    await say(E.name + 'が あらわれた!');
    let result = null;
    while (!result) {
      bt.turn++;
      const nx = NEXTQ.make(course, E, bt, S.review, lastSig, function () { return Math.random(); }), rv = nx.rv, sig = nx.sig, hold = nx.hold, ref = nx.ref;      // 次の 1問(リベンジ・分野・重い問題の きまりは NEXTQ)
      let q = nx.q; lastSig = sig;
      if (q && !autoAnswer && OTEHON.get(course, q.type) && !OTEHON.seen(S, q.type)) await otehonFirst(ref, q, bt.rat);      // お手本の ある 型が はじめて 出る ときだけ、問題の 前に(自動の 検査の 戦闘では 出さない)
      if (bt.retry && bt.retry.carried && S.revenge) { S.revenge = null; save(); }                    // 持ちこしは 1回だけ(問題を 出したら 消す)
      bt.retry = null;
      if (!q) { await say(bt.name + 'は ふしぎな けむりに つつまれて、どこかへ 消えてしまった……。'); result = 'flee'; break; }
      NEXTQ.shown(course, E, bt, nx);
      if (rv) toast(rv.carried ? '前の まちがいに リベンジ!' : 'リベンジ問題!', 'rv');
      if (q.plot && S.figChoice) { const q2 = asFigChoice(q, makeRng(Math.floor(Math.random() * 4294967296))); if (q2 && !checkQuestion(q2)) q = q2; }
      /* おともの「ひそひそ」: リベンジ問題(持ちこしも)で、解説の 1行目か ヒント。問題の 下にも 残す */
      if (rv && bt.help && bt.help.kind === 'hiso') {
        const w = OTOMO.whisper(q);
        if (w.text && OTOMO.use(bt.help, 'hiso')) {
          if (w.kind === 'line') q.whisper = w.text; else q.hintShown = true;
          hop(); sfx('chest'); await say(mateName() + 'が ひそひそ……\n' + (w.kind === 'line' ? '' : '💡 ') + w.text);
        }
      }
      if (job().jest && Math.random() < 0.18) await say(JEST[Math.floor(Math.random() * JEST.length)].replace('{n}', S.name));
      let acted = false;
      while (!acted && !result) {
        const c = await choose(['とく', 'ひらめき(のこり' + bt.hints + ')', 'どうぐ', E.training ? '特訓を やめる' : 'にげる'], { cols: 2, cancel: false, html: qHTML(q, '') });
        if (c === 0) {
          const r = await askAnswer(q, bt);
          if (!r) continue;
          acted = true;
          const st = S.stats.types[q.type] || (S.stats.types[q.type] = [0, 0]);
          if (r.judge.result === 'correct') {
            const won = REVENGE.right(S, rv, E.training); bt.rights++; if (won) bt.revenged++;
            if (hold) bt.retry = hold;
            S.combo++; S.stats.correct++; st[0]++; S.stats.maxCombo = Math.max(S.stats.maxCombo, S.combo);
            const ri = S.review.indexOf(q.type); if (ri >= 0) S.review.splice(ri, 1);
            const dmg = rules.playerDamage(S.lv, S.combo, S.job);
            bt.hp = Math.max(0, bt.hp - dmg); if (!won) sfx('ok'); sfx('hit'); bt.blink = performance.now() + 350; shake(stageEl, 'shake', 250); enameUpdate(); hud();
            if (won) $('toast').className = '';
            const show = won ? banner('リベンジ成功!', '', 'revenge', 'rv') : null;
            await say((S.combo >= 2 ? S.combo + '問連続 正解! ' : '正解! ') + bt.name + 'に ' + dmg + 'の ダメージ!');
            await show;
            if (won) {                                          // おともの「てあて」
              const h = OTOMO.heal(S.hp, maxHp());
              if (h > 0 && OTOMO.use(bt.help, 'teate')) { S.hp += h; hop(); sfx('heal'); hud(); await say(mateName() + 'の てあて! HPが ' + h + ' 回復した。'); }
            }
            if (bt.hp <= 0) { result = 'win'; break; }
            if (E.phase2 && bt.phase === 1 && bt.hp <= bt.max / 2) {
              bt.phase = 2; await fx('flash', 450); bt.name = E.phase2.name; bt.spr = enemyCanvas(E, true); enameUpdate();
              await cutin(E.phase2.name, E.phase2.line, bt.spr);
              await say(E.name + 'は 真のすがたを あらわした! 問題が 総合問題に 変わる!');
            }
          } else {
            S.combo = 0; S.stats.wrong++; st[1]++;
            S.review.push(q.type); if (S.review.length > 12) S.review.shift();
            const mk = r.judge.mistake;
            if (mk) S.stats.mistakes[mk.tag] = (S.stats.mistakes[mk.tag] || 0) + 1;
            sfx('ng'); hud();
            bt.retry = REVENGE.wrong(S, rv, rv ? rv.ref : ref, sig, E.training);
            save();                     // まちがえた 直後に 残す(ここで 閉じても 次の 戦闘で リベンジできる)。反撃の 前なので HP は 0 でない。戦闘の 途中の ようすは セーブに ないので、再開は マップから
            await say('ざんねん、不正解……。');
            await showExplain(q, { mistake: mk, rat: bt.rat });            // 誤答の ひとことは 解説の「ポイント」欄に 出す
            if (E.training) await say('まとは びくとも しない。解説を 見直して、もう一度!');      // 特訓では 反撃しない
            else {
              let half = !!bt.charm; if (half) { bt.charm = false; await say('まもりの札が 光った! 反撃が 半分に なる。'); }
              else if (OTOMO.use(bt.help, 'tate')) { half = true; hop(); await say(mateName() + 'が 前に 出た! 反撃が 半分に なった。'); }      // 札が 光ったときは とっておく(重ねない)
              if (await enemyAttack(half ? 0.5 : 1)) { result = 'lose'; break; }
            }
          }
          if (boss && bt.turn % 3 === 0) {
            await say(bt.name + 'は 力を ためている……怒りの波動!');
            if (await enemyAttack(0.5)) { result = 'lose'; break; }
          }
        } else if (c === 1) {
          if (q.hintShown) await say('💡 ' + q.hint);
          else if (bt.hints <= 0) await say('ひらめきは もう 使えない!');
          else { bt.hints--; q.hintShown = true; sfx('chest'); await say('💡 ひらめいた!\n' + q.hint); }
        } else if (c === 2) { await itemMenu(true); }
        else if (c === 3) {
          if (E.training) { await say('特訓を おわりにした。'); result = 'flee'; }
          else if (boss) await say('ボスからは にげられない!');
          else if (Math.random() < 0.7) { sfx('flee'); await say(S.name + 'は にげだした!'); result = 'flee'; }
          else { await say('にげ道を ふさがれた!'); acted = true; bt.retry = rv || hold;           // まだ 答えていない リベンジ問題は もう一度 出す
            if (await enemyAttack(1)) result = 'lose'; }
        }
      }
    }
    if (result === 'win') await winBattle(E, eid);
    else if (result === 'lose') await loseBattle();
    bt = null; mode = 'map'; setStage('map'); showMsg(''); loadMap(); playBgmFor(); hud(); save();
    return result;
  }
  async function winBattle(E, eid) {
    bt.gone = !E.winLine; playBgm(null); sfx('win');
    const base = Math.round(rules.xpOf(E) * (job().xp || 1)), plus = E.training ? 0 : REVENGE.xp(base, E, bt.revenged, bt.rights), xp = base + plus;      // plus: リベンジの 上乗せ(特訓は なし)
    const gold = E.training ? 0 : Math.round(rules.goldOf(E) * (job().gold || 1));      // 特訓は ゴールドなし
    S.gold += gold; const cap = rules.levelCap(course, S.flags);
    if (S.lv < cap) S.xp += xp;
    if (E.boss) S.flags['boss:' + eid] = 1;
    save();                                                // 文の 途中で 画面を 閉じても、勝った ことと 経験値・ゴールドが 消えない
    await say(bt.name + 'を たおした!');
    if (E.winLine) { await say(bt.name + '「' + E.winLine + '」'); bt.gone = true; }      // ボスの 勝ったあとの ひとこと(言い終わるまで 絵を 残す)
    await say(xp + 'の 経験値と ' + gold + 'ゴールドを 手に入れた!' + (plus ? '\n(うち リベンジ +' + plus + ')' : ''));
    while (S.lv < rules.levelCap(course, S.flags) && S.xp >= rules.needXp(S.lv)) {
      S.xp -= rules.needXp(S.lv); const before = maxHp(); S.lv++; S.hp += maxHp() - before; hud();
      await banner('レベルアップ!', 'Lv ' + S.lv, 'level');
      await say(S.name + 'は レベル' + S.lv + 'に 上がった!\n最大HP ' + maxHp() + ' / こうげき力 ' + rules.atk(S.lv));
      const lt = course.titles.level.find(function (x) { return x.lv === S.lv; });
      if (lt) { await banner('あたらしい称号!', '『' + lt.name + '』', 'title'); await say('レベル称号が『' + lt.name + '』に なった!'); }
    }
    if (S.lv >= rules.levelCap(course, S.flags)) S.xp = 0;
    if (job().regen) { const h = Math.min(maxHp() - S.hp, Math.ceil(maxHp() * job().regen)); if (h > 0) { S.hp += h; await say('僧侶の いのりで HPが ' + h + ' 回復した。'); } }
    if (!E.training && OTOMO.win(course, S, eid, Math.random())) {
      const f = OTOMO.EFFECTS[course.otomo[eid]], now = OTOMO.cur(course, S);
      bt.join = enemyCanvas(E); bt.hop = performance.now() + 1400; save(); sfx('title');
      await say(E.name + 'が ついてきた! 旅の おともに なった。\n【' + f.name + '】' + f.desc + (now === eid ? '' : '\n(いま いっしょなのは ' + course.enemies[now].name + '。メニューの「おとも」で かえられる)'));
    }
    if (E.item) { sfx('chest'); await say(E.item); }      // ボスが くれる もの(船の 部品など)
    await checkTitles();
  }
  async function loseBattle() {
    playBgm(null); sfx('lose');
    await say(S.name + 'は 力つきた……。');
    await fx('fade', 600);
    S.gold = Math.floor(S.gold / 2); S.hp = maxHp(); S.combo = 0; S.dun = null; S.pos = Object.assign({}, course.start);
    bt.gone = true; mode = 'map'; setStage('map'); loadMap();
    await say('気がつくと 町に もどっていた。\nゴールドが 半分に なった……。(レベルと称号は そのまま)\n草原で きたえ直して、もう一度 挑戦しよう!');
  }
  function drawBattle(t) {
    const bg = bt.bg || THEMES.field.bg, up = cv.height - 112;      // up: ふりがなの ある ボスの 名前の ために、上に 足した 高さ(setStage)
    ctx.setTransform(1, 0, 0, 1, 0, up); if (up) { ctx.fillStyle = Array.isArray(bg[0]) ? bg[0][0] : bg[0]; ctx.fillRect(0, -up, 240, up); }
    if (Array.isArray(bg[0])) { let y = 0; bg.forEach(function (b) { ctx.fillStyle = b[0]; ctx.fillRect(0, y, 240, b[1]); y += b[1]; }); }      // コースの 色: 上から [色, 高さ] の 帯
    else {
      ctx.fillStyle = bg[0]; ctx.fillRect(0, 0, 240, 112);
      ctx.fillStyle = bg[1]; ctx.fillRect(0, 80, 240, 32);
      ctx.fillStyle = bg[2]; for (let i = 0; i < 5; i++) ctx.fillRect(0, 82 + i * 7, 240, 1);
    }
    const jump = bt.hop > t ? Math.round(Math.abs(Math.sin((bt.hop - t) / 110)) * 8) : 0;
    if (bt.help) ctx.drawImage(enemyCanvas(course.enemies[bt.help.id]), 10, 74 - jump, 32, 32);      // おとも: 左下に 小さく(敵の 名前・HP・敵の 絵に 重ならない)
    if (bt.join) ctx.drawImage(bt.join, 96, 50 - jump, 48, 48);                                       // ついてきた 敵
    if (bt.gone) return;
    if (bt.blink > t && Math.floor(t / 60) % 2) return;
    const sp = bt.spr, sc = 4, w = sp.width * sc, h = sp.height * sc, bs = bt.E.boss;      // ボス(高さ 96)は 下に 下げ、ゆれも 小さくして、上の 1行(名前と 線)に 重ねない
    ctx.drawImage(sp, Math.round((240 - w) / 2), (bs ? 111 : 102) - h + Math.round(Math.sin(t / 400) * (bs ? 1 : 2)), w, h);
  }

  /* ---------- 全画面の画面(タイトル・キャラ作成・ステータス・記録のことば) ---------- */
  function titleScreen() {
    return new Promise(function (res) {
      const has = !!load();
      const draw = function () { ov('<div class="ttl"><div class="t0">すうがく RPG</div><h1>' + escH(course.title) + '</h1><div class="t2">' + escH(course.subtitle || '') + '</div><div class="heroes">' +
        JOBS.map(function () { return '<canvas width="48" height="48"></canvas>'; }).join('') + '</div><div class="vbtn">' +
        (has ? '<button data-a="continue">つづきから</button>' : '') + '<button data-a="new">はじめから</button><button data-a="pw">記録のことばを いれる</button></div>' +
        '<div class="note">音は はじめ オフです。ゲーム中の 右上「♪」で 切りかえられます。</div></div>');
      Array.from(ovEl.querySelectorAll('.heroes canvas')).forEach(function (c, i) { drawTo(c, heroCanvas(JOBS[i].id, i % 2)); }); };
      const SURE = 'いまの記録を 消して、はじめから 遊びますか?'; let asking = false;
      draw();
      /* ブラウザの 確認の まどには ふりがなを 付けられないので、ふりがなが オンの ときは ゲームの 画面で 聞く */
      const ask = function () { asking = true; ov('<div class="ttl sure"><p>' + SURE + '</p><div class="vbtn"><button data-a="new">はじめから</button><button data-a="stop">やめる</button></div></div>'); };
      ovEl.onclick = function (e) {
        const b = e.target.closest && e.target.closest('[data-a]'), a = b && b.getAttribute('data-a'); if (!a) return;
        if (a === 'stop') { asking = false; return draw(); }
        if (a === 'new' && has && !asking) { if (furi) return ask(); if (!window.confirm(SURE)) return; }
        ovClose(); res(a);
      };
    });
  }
  function createScreen(init, keepName) {
    return new Promise(function (res) {
      const sel = { name: init.name || '', gender: init.gender ? 1 : 0, job: init.job || 'hero' };
      ov('<div class="crt"><h2>' + (keepName ? 'すがたを かえる' : 'キャラクターを つくる') + '</h2>' +
        (keepName ? '' : '<div class="lab">なまえ(ひらがな・カタカナ 6文字まで)</div><div class="row"><input id="nm" maxlength="6" autocomplete="off" value="' + escH(sel.name) + '"><button id="rnd" class="mini">おまかせ</button></div>') +
        '<div class="lab">せいべつ</div><div class="row" id="gsel"><button data-g="0">おとこ</button><button data-g="1">おんな</button></div>' +
        '<div class="lab">しょくぎょう(どれを選んでも 問題と進めやすさは 同じ)</div><div class="jobs" id="jsel">' +
        JOBS.map(function (j) { return '<button data-j="' + j.id + '"><canvas width="48" height="48"></canvas><span>' + j.name + '</span></button>'; }).join('') +
        '</div><div class="jdesc" id="jd"></div><div class="err" id="er"></div><div class="row"><button id="okb" class="big">けってい</button>' + (keepName ? '<button id="ccb" class="big sub">やめる</button>' : '') + '</div></div>');
      function update() {
        Array.from(ovEl.querySelectorAll('#gsel button')).forEach(function (b) { b.classList.toggle('sel', +b.getAttribute('data-g') === sel.gender); });
        Array.from(ovEl.querySelectorAll('#jsel button')).forEach(function (b) {
          const id = b.getAttribute('data-j'); b.classList.toggle('sel', id === sel.job); drawTo(b.querySelector('canvas'), heroCanvas(id, sel.gender));
        });
        put($('jd'), jobOf(sel.job).name + ':' + jobOf(sel.job).desc);
      }
      ovEl.onclick = function (e) {
        const b = e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-g')) sel.gender = +b.getAttribute('data-g');
        else if (b.hasAttribute('data-j')) sel.job = b.getAttribute('data-j');
        else if (b.id === 'rnd') $('nm').value = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
        else if (b.id === 'ccb') { ovClose(); return res(null); }
        else if (b.id === 'okb') {
          if (!keepName) {
            sel.name = $('nm').value.trim();
            if (!/^[ぁ-ゖァ-ヺー]{1,6}$/.test(sel.name)) { put($('er'), 'なまえは ひらがな・カタカナで 1〜6文字に してください'); return; }
          }
          ovClose(); return res(sel);
        }
        update();
      };
      update();
    });
  }
  function statusScreen() {
    return new Promise(function (res) {
      function render() {
        const bosses = bossIds(course), cap = rules.levelCap(course, S.flags);
        ov('<div class="card"><div class="chead"><canvas id="scv" width="96" height="96"></canvas><div><div class="cname">' + escH(S.name) + '</div>' +
          (S.title ? '<div class="ctitle2">『' + escH(titleName(S.title)) + '』</div>' : '') +
          '<div class="cjob">' + jobOf(S.job).name + ' Lv ' + S.lv + '</div><div class="ctitle">' + escH(levelTitle(S.lv)) + '</div></div></div>' +
          '<div class="cstat"><span>HP ' + S.hp + '/' + maxHp() + '</span><span>こうげき ' + rules.atk(S.lv) + '</span><span>' + S.gold + ' G</span>' +
          '<span>つぎのLvまで ' + (S.lv >= cap ? '—' : rules.needXp(S.lv) - S.xp) + '</span><span>最大コンボ ' + S.stats.maxCombo + '</span><span>連続プレイ ' + S.days.streak + '日</span>' +
          '<span>正解 ' + S.stats.correct + '問</span><span>戦闘 ' + S.stats.battles + '回</span></div>' +
          '<div class="lab">たおしたボス</div><div class="bosses">' + bosses.map(function (id) {
            return '<div class="' + (S.flags['boss:' + id] ? 'got' : 'yet') + '"><canvas data-b="' + id + '" width="48" height="48"></canvas></div>';
          }).join('') + '</div><div class="lab">特別称号(タップで 名前の横に 付ける)</div><div class="tlist">' +
          (S.titles.length ? S.titles.map(function (id) { return '<button data-t="' + id + '" class="' + (S.title === id ? 'sel' : '') + '">' + escH(titleName(id)) + '</button>'; }).join('') : '<span class="note">まだ ありません。ボスを たおすと 手に入ります。</span>') +
          '</div><div class="cfoot">' + escH(course.title) + '</div><button id="clb" class="big">とじる</button></div>');
        drawTo($('scv'), heroCanvas(S.job, S.gender, S.color));
        Array.from(ovEl.querySelectorAll('canvas[data-b]')).forEach(function (c) { drawTo(c, enemyCanvas(course.enemies[c.getAttribute('data-b')])); });
      }
      render();
      ovEl.onclick = function (e) {
        const b = e.target.closest('button'); if (!b) return;
        if (b.id === 'clb') { ovClose(); save(); return res(); }
        if (b.hasAttribute('data-t')) { const id = b.getAttribute('data-t'); S.title = S.title === id ? null : id; const keep = ovEl.onclick; render(); ovEl.onclick = keep; }
      };
    });
  }
  /* メニューの「おとも」: 図鑑と 入れかえ。まだ 会っていない 敵は 影と「？？？」 */
  function otomoScreen() {
    return new Promise(function (res) {
      const list = OTOMO.list(course);
      function render() {
        const met = OTOMO.met(course, S), now = OTOMO.cur(course, S);
        ov('<div class="card"><h2>おとも図鑑</h2><div class="otn">' + met.length + ' / ' + list.length + '</div>' + (now ? '<div class="otn">いま いっしょ:' + escH(course.enemies[now].name) + '</div>' : '') +
          (met.length ? '<div class="lab">いっしょに 歩く おともを えらぼう</div>' : '<p class="note">まだ おともが いない。敵に 勝つと、ついてくることが ある。</p>') +
          '<div class="otl">' + list.map(function (id) {
            const ok = met.indexOf(id) >= 0;
            return '<button data-o="' + id + '" class="' + (ok ? 'got' : 'yet') + (id === now ? ' sel' : '') + '"' + (ok ? '' : ' disabled') + '><canvas data-e="' + id + '" width="32" height="32"></canvas><span>' + (ok ? escH(course.enemies[id].name) + '<small>' + OTOMO.EFFECTS[course.otomo[id]].name + '</small>' : '？？？') + '</span></button>';
          }).join('') + '</div><div class="lab">おともの 助け(1回の 戦闘で 1度だけ)</div><p class="note">' + Object.keys(OTOMO.EFFECTS).map(function (k) { return '【' + OTOMO.EFFECTS[k].name + '】' + OTOMO.EFFECTS[k].desc; }).join('<br>') +
          '</p><button id="clb" class="big">とじる</button></div>');
        Array.from(ovEl.querySelectorAll('canvas[data-e]')).forEach(function (c) { drawTo(c, enemyCanvas(course.enemies[c.getAttribute('data-e')])); });
      }
      render();
      ovEl.onclick = function (e) {
        const b = e.target.closest('button'); if (!b) return;
        if (b.id === 'clb') { ovClose(); save(); return res(); }
        const id = b.getAttribute('data-o');
        if (id && OTOMO.own(S.otomo.dex, id)) { S.otomo.cur = id; sfx('heal'); save(); const keep = ovEl.onclick, st = ovEl.scrollTop; render(); ovEl.onclick = keep; ovEl.scrollTop = st; }
      };
    });
  }
  function passwordShow() {
    return new Promise(function (res) {
      const pw = pwEncode(course, S), g = pw.match(/.{1,5}/g).join(' ');
      ov('<div class="crt"><h2>記録のことば</h2><p class="note">ノートに 書き写しておくと、機種変更や 別の端末でも つづきから 遊べます。(レベル・ゴールド・たおしたボス・称号・公式の巻物・服の色を 記録。おともは いっしょに 歩いている 1体だけ。場所は 町から)</p><div class="pw">' + g + '</div><button id="clb" class="big">とじる</button></div>');
      ovEl.onclick = function (e) { if (e.target.id === 'clb') { ovClose(); res(); } };
    });
  }
  function passwordInput() {
    return new Promise(function (res) {
      ov('<div class="crt"><h2>記録のことばを いれる</h2><p class="note">ひらがな 27文字(公式の巻物などを 持っているときは 29文字)を 入力してください(空白は あっても なくても よい)。</p><textarea id="pwi" rows="4"></textarea><div class="err" id="er"></div><div class="row"><button id="okb" class="big">けってい</button><button id="ccb" class="big sub">もどる</button></div></div>');
      ovEl.onclick = function (e) {
        if (e.target.id === 'ccb') { ovClose(); return res(null); }
        if (e.target.id !== 'okb') return;
        const o = pwDecode(course, $('pwi').value);
        if (!o) { put($('er'), '記録のことばが ちがいます。もう一度 たしかめてください。'); return; }
        const st = M.newState({ name: o.name, gender: o.gender, job: o.job });
        st.lv = Math.min(o.lv, 40); st.xp = o.xp; st.gold = o.gold; st.items.herb = o.herb; st.items.bell = o.bell; st.titles = o.titles; st.title = o.title;
        o.bosses.forEach(function (id) { st.flags['boss:' + id] = 1; });
        o.scrolls.forEach(function (id) { st.scrolls[id] = 1; }); st.color = o.color; st.items.book = o.book; st.items.charm = o.charm;
        st.days.streak = o.streak; st.stats.maxCombo = o.maxCombo; st.hp = rules.maxHp(st.lv, st.job);
        if (o.otomo) OTOMO.add(course, st, o.otomo);   // 連れていた おとも(図鑑にも 入れる)
        ovClose(); res(st);
      };
    });
  }

  /* ---------- オープニングムービー(きまりは MOVIE)---------- */
  function drawMovie(g, id, t, ms, cast, still) {
    const W = MOVIE.W, H = MOVIE.H, th = THEMES.field; if (still) t = ms;
    const k = function (a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); };
    const box = function (c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const tiles = function (name, x0, y0, x1, y1, theme) { const c = tileCanvas(name, theme || th); for (let y = y0; y < y1; y += 16) for (let x = x0; x < x1; x += 16) g.drawImage(c, x, y); };
    const art = function (name, x, y, s, map) { const key = 'm:' + name + JSON.stringify(map || 0), d = TILES[name] || (course.tiles || {})[name]; if (!d) return; const c = cache[key] || (cache[key] = makeSprite(d, map)); g.drawImage(c, x, y, 16 * s, 16 * s); };
    const stars = function (a) { g.globalAlpha = a; [[14, 18], [38, 44], [57, 12], [79, 33], [101, 20], [126, 9], [148, 38], [171, 16], [190, 50], [212, 24], [228, 60], [24, 76], [66, 64], [160, 66], [205, 84]].forEach(function (p, i) { box(i % 3 ? '#bcbcbc' : '#fcfcfc', p[0], p[1], i % 4 ? 1 : 2, i % 4 ? 1 : 2); }); g.globalAlpha = 1; };
    const disc = function (c, cx, cy, r) { g.fillStyle = c; for (let y = -r; y < r; y++) { const w = Math.round(Math.sqrt(r * r - (y + 0.5) * (y + 0.5))); g.fillRect(cx - w, cy + y, w * 2, 1); } };
    const castle = function (x, y, s, lit) { art('i_castle', x, y, s, { K: 'K', v: 'K', V: 'K', Y: lit > 0 ? 'Y' : 'K', R: lit > 1 ? 'Y' : 'K' }); };
    const morning = function (v) {                       // v: 0 = 夜 → 1 = 朝。明るさは 上がる 一方
      const st = [[12, 12, 40], [64, 44, 112], [214, 124, 104], [140, 204, 250]], p = Math.min(2.999, v * 3), i = Math.floor(p), f = p - i;
      box('rgb(' + [0, 1, 2].map(function (n) { return Math.round(st[i][n] + (st[i + 1][n] - st[i][n]) * f); }).join(',') + ')', 0, 0, W, H);
      if (v < 0.5) stars(1 - v * 2);
      disc('#f8d820', 214, Math.round(134 - 48 * v), 12);
    };
    const rgbOf = function (c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); };
    const mix = function (a, b, f) { const p = rgbOf(a), q = rgbOf(b); return '#' + p.map(function (x, n) { return ('0' + Math.round(x + (q[n] - x) * f).toString(16)).slice(-2); }).join(''); };
    /* 明かりの まわりの やわらかい 光の 輪。a = 濃さ(0〜1) */
    const halo = function (c, cx, cy, r, a) { for (let n = 4; n > 0; n--) { g.globalAlpha = 0.13 * a; disc(c, cx, cy, Math.round(r * n / 4)); } g.globalAlpha = 1; };
    /* 海の 場面(opening の place: 'sea')。sea・mist は 灯台を 近くで、walk・title は 浜から 見る。v: 0 = 夜 → 1 = 朝(上がる 一方) */
    const seaside = function (o) {
      const end = id === 'end', near = id === 'sea' || id === 'mist' || end, hz = near ? 112 : 108, v = end ? 0.32 + 0.4 * k(0, 4200) : id === 'sea' ? 0.24 * k(0, ms) : id === 'mist' ? 0.24 + 0.08 * k(0, ms) : id === 'walk' ? 0.32 + 0.68 * k(0, 3400) : 1;
      const rgb = rgbOf, p = Math.min(2.999, v * 3), i = Math.floor(p), a = rgb(o.sky[i]), b = rgb(o.sky[i + 1]);
      const sky = a.map(function (x, n) { return Math.round(x + (b[n] - x) * (p - i)); }), glow = rgb(o.sky[2]);
      box('rgb(' + sky.join(',') + ')', 0, 0, W, hz); if (v < 0.5) stars(1 - v * 2);
      for (let n = 0; n < 6; n++) box('rgba(' + glow.join(',') + ',' + (0.1 * (n + 1) * Math.min(1, v * 4) * (1 - 0.6 * v)).toFixed(3) + ')', 0, hz - 36 + n * 6, W, 6);      // 水平線の あかるみ
      disc(o.sun, 120, Math.round(hz + 36 - 70 * v), 12);
      box(o.sea[0], 0, hz, W, H - hz); box(o.sea[1], 0, hz, W, 2);
      for (let n = 0; n < 9; n++) {                        // 波: ゆっくり 左右に 動く 短い 線
        const y = hz + 5 + n * (4 + Math.floor(n / 2)), w = 10 + n * 3, dx = Math.round(Math.sin(t / 900 + n) * (2 + n / 2)); if (y > H) break;
        for (let x = (n * 37) % 50 - 40; x < W; x += 50 + n * 4) box(o.sea[1], x + dx, y, w, n > 4 ? 2 : 1);
      }
      if (v > 0.35) { g.globalAlpha = Math.min(1, (v - 0.35) * 2) * 0.7; for (let n = 0; n < 6; n++) box(o.sun, 120 - 9 + n, hz + 2 + n * 4, 18 - n * 2, 1); g.globalAlpha = 1; }      // 海に うつる 朝日
      const light = cache['m:toudai'] || (cache['m:toudai'] = makeSprite(LIGHTHOUSE)), s = near ? 4 : 2, lx = near ? 158 : 200, ly = near ? 24 : hz - 22 * s + 2;
      box('#503000', lx - 3 * s, ly + 21 * s, 18 * s, 2 * s); box('#7c7c7c', lx - 2 * s, ly + 20 * s, 16 * s, 2 * s); box('#bcbcbc', lx - s, ly + 20 * s, 10 * s, s);      // 岩
      g.drawImage(light, lx, ly, 12 * s, 21 * s);
      if (!near) {
        const wv = Math.round(Math.sin(t / 900) * 2); box('#fcfcfc', 0, 139 + wv, W, 3); box(o.sand[1], 0, 142 + wv, W, 6); box(o.sand[0], 0, 146, W, H - 146);
        [[18, 180], [47, 192], [72, 178], [96, 189], [131, 181], [158, 194], [183, 179], [214, 187], [229, 160], [203, 152], [176, 156]].forEach(function (q, n) { box(n % 3 ? o.sand[1] : '#fcfcfc', q[0], q[1], n % 3 ? 3 : 2, n % 3 ? 1 : 2); });
        if (id === 'walk') { art('house', -14, 104, 3); art('house', 30, 104, 3); }
      }
      if (v < 1) box('rgba(6,6,44,' + (0.55 * (1 - v)).toFixed(3) + ')', 0, 0, W, H);
      /* もや: うすい 帯が 左右から のびて 広がる。朝の 浜では 沖に すこしだけ 残る */
      const m = id === 'mist' || end ? 1 : id === 'walk' ? 0.75 - 0.35 * k(0, 3400) : id === 'title' ? 0.4 : 0; if (!m) return;
      const bands = near ? [[30, 9, 0], [52, 12, 500], [76, 14, 150], [96, 16, 800], [118, 16, 300], [142, 18, 1000], [166, 20, 600]] : [[70, 8, 0], [84, 10, 0], [98, 10, 0], [112, 8, 0]];
      bands.forEach(function (d, n) {
        const q = id === 'mist' ? k(200 + d[2], 2400 + d[2]) : end ? 1 - k(1400 + d[2], 3000 + d[2]) : 1, r = 1 - (1 - q) * (1 - q), len = Math.round((W + 20) * r) - (near ? 0 : 70 + n * 23), L = n % 2; if (len <= 0) return;
        g.globalAlpha = 0.34 * m;
        [[0, 0, d[1]], [8, -3, 3], [14, d[1], 3]].forEach(function (z) { const ln = len - z[0] * 2; if (ln > 0) box(o.mist, L ? W - z[0] - ln : z[0], d[0] + z[1], ln, z[2]); });
      });
      if (id === 'mist') { g.globalAlpha = 0.22 * k(300, 3200); box(o.mist, 0, 0, W, H); }
      if (end) {                                           // おしまい: もやが 左右へ 晴れ、灯台に 明かりが ともる
        g.globalAlpha = 0.22 * (1 - k(1400, 3600)); if (g.globalAlpha > 0) box(o.mist, 0, 0, W, H);
        const f = k(700, 1700), cx = lx + 6 * s, cy = ly + 6.5 * s; g.fillStyle = '#fcf0a0';
        for (let d = 10; d < W; d += 2) { const h = 6 + Math.round(d * 0.2); g.globalAlpha = 0.3 * f * Math.max(0, 1 - d / 200); if (cx - d >= -2) g.fillRect(cx - d - 2, cy - h / 2, 2, h); if (cx + d < W) g.fillRect(cx + d, cy - h / 2, 2, h); }
        halo('#fce878', cx, cy, 30, f); g.globalAlpha = f; box('#f8d820', lx + 4 * s, ly + 5 * s, 4 * s, 3 * s); box('#fcfcfc', lx + 5 * s, ly + 5 * s + 2, 2 * s, 3 * s - 4);
      }
      g.globalAlpha = 1;
    };
    const bands = function (c, list, m) { list.forEach(function (d, n) { const len = d[2], L = n % 2; if (len <= 0) return; g.globalAlpha = 0.34 * m; [[0, 0, 12], [8, -3, 3], [14, 12, 3]].forEach(function (z) { const ln = len - z[0] * 2; if (ln > 0) box(c, L ? W - z[0] - ln : z[0], d[0] + z[1], ln, z[2]); }); }); g.globalAlpha = 1; };      // もやの 帯 [y, 0, 長さ]。左と 右から かわるがわる のびる
    /* 里山の 場面(opening の place: 'sato')。空は はじめから 昼。sato・mist は 広場から、walk・title は 田んぼの 間の 道を 見る。
       props(広場に ならぶ 物の 絵の 名前)・stand(物が 消えた あとの 台)・house(家)・side(道の わきの 絵)は コースの opening に 書く。なければ かかない */
    const village = function (o) {
      const end = id === 'end', e = end ? k(0, 3000) : 0, near = id === 'sato' || id === 'mist' || end, hz = near ? 78 : 92, wave = function (x, a, b, c, d) { return Math.round(a * Math.sin(x / b + c) + d * Math.sin(x / 13 + c * 2)); };
      const s0 = end ? mix(o.sky[0], o.eve[0], e) : o.sky[0], s1 = end ? mix(o.sky[1], o.eve[1], e) : o.sky[1];      // おしまいは 昼 → 夕方
      box(s0, 0, 0, W, hz); for (let n = 0; n < 6; n++) { g.globalAlpha = (n + 1) / 6; box(s1, 0, hz - 60 + n * 10, W, 10); } g.globalAlpha = 1;
      [[22, 14, 30], [104, 32, 40], [186, 10, 26]].forEach(function (c) { const x = c[0] + Math.round(t / 900); g.globalAlpha = 0.9; box('#fcfcfc', x, c[1] + 4, c[2], 5); box('#fcfcfc', x + 5, c[1], c[2] - 14, 4); box('#fcfcfc', x + 9, c[1] + 9, c[2] - 12, 2); g.globalAlpha = 1; });      // ゆっくり 流れる 雲
      for (let x = 0; x < W; x += 2) { const a = hz - 30 - wave(x, 12, 34, 0.6, 2); box(o.hill[0], x, a, 2, hz - a); }
      for (let x = 0; x < W; x += 2) { const a = hz - 11 - wave(x, 8, 25, 2.6, 2); box(o.hill[1], x, a, 2, hz + 6 - a); }
      /* 段々の 田んぼ: 上から 段ごとに 広くなる */
      const rice = function (y, h, i, flat) {
        for (let x = 0; x < W; x += 2) { const d = flat ? 0 : wave(x, 3, 31, i * 1.7, 0); box(o.field[i % 2], x, y + d, 2, h + 8); box(o.field[2], x, y + d, 2, 2); }
        for (let r = 0; r * 6 + 5 < h; r++) for (let x = (r % 2) * 5 + 3; x < W; x += 10) { const d = flat ? 0 : wave(x, 3, 31, i * 1.7, 0); box(o.field[2], x, y + d + 4 + r * 6, 1, 3); box(o.field[(i + 1) % 2], x + 1, y + d + 3 + r * 6, 1, 2); }
      };
      if (near) [[78, 10], [89, 12], [102, 14], [117, 22]].forEach(function (b, i) { rice(b[0], b[1], i); }); else [[92, 12], [105, 14], [120, 30]].forEach(function (b, i) { rice(b[0], b[1], i); });
      if (near) for (let y = 80; y < 142; y++) { const q = y - 80, x = Math.round(136 + q * q * 0.032 + 4 * Math.sin(y / 7)), w = 4 + Math.floor(q / 5); box(o.water[0], x, y, w, 1); if ((y + Math.floor(t / 160)) % 6 < 2) box(o.water[1], x + 1 + y % 3, y, Math.max(1, w - 4), 1); }      // 小川
      const gy = near ? 138 : 150, gh = near ? H - gy : 28;
      if (o.house) { if (near) [[6, 82], [44, 90], [204, 78]].forEach(function (p) { art(o.house, p[0], p[1], 2); }); }
      if (!near) bands(o.mist, [[62, 0, 170], [78, 0, 140], [94, 0, 110]], id === 'walk' ? 0.8 - 0.3 * k(0, 3400) : 0.5);      // 山の すそに のこる もや
      if (!near) rice(178, 22, 1, true);
      box(o.ground[0], 0, gy, W, gh); box(o.ground[1], 0, gy, W, 1); if (!near) box(o.ground[1], 0, gy + gh - 1, W, 1);
      [[12, 6], [37, 14], [61, 4], [86, 18], [109, 9], [133, 21], [158, 5], [181, 16], [207, 10], [229, 20], [26, 24], [150, 13]].forEach(function (p) { box(o.ground[1], p[0], gy + p[1], 3, 1); });
      if (!near) { if (o.house && id === 'walk') { art(o.house, -14, 106, 3); art(o.house, 32, 106, 3); } if (o.side) art(o.side, 186, 106, 3); return; }
      /* 広場の 物。もやの 場面では 左から 1つずつ うすく なって 消え、台だけが のこる */
      (o.props || []).slice(0, 4).forEach(function (n, i, l) {
        const x = Math.round(W / l.length * (i + 0.5)) - 24, q = id === 'mist' ? k(1500 + i * 600, 2100 + i * 600) : 0;
        if (q > 0 && o.stand) { g.globalAlpha = q; art(o.stand, x, 146, 3); } if (q < 1) { g.globalAlpha = 1 - q; art(n, x, 146, 3); } g.globalAlpha = 1;
      });
      if (end) {                                           // おしまい: 夕方の 色が かかり、ちょうちんが 左から 順に ともる
        box('rgba(120,36,60,' + (0.3 * e).toFixed(3) + ')', 0, hz, W, H - hz);
        (o.props || []).slice(0, 4).forEach(function (n, i, l) { if ((o.glow || []).indexOf(n) >= 0) halo('#fcc050', Math.round(W / l.length * (i + 0.5)), 170, 30, k(900, 1900)); });
        const rope = function (x) { const q = (x % 120) / 120; return 14 + Math.round(4 * 16 * q * (1 - q)); };
        for (let x = 0; x < W; x += 2) box('#503000', x, rope(x), 2, 1);
        [12, 36, 60, 84, 108, 132, 156, 180, 204, 228].forEach(function (x, i) {
          const y = rope(x) + 2, f = k(700 + i * 220, 1300 + i * 220); halo('#fcc050', x, y + 7, 15, f);
          box('#0f0f1b', x - 3, y, 6, 2); box(mix('#984030', '#f06030', f), x - 5, y + 2, 10, 10); box(mix('#7c3028', '#fcb048', f), x - 5, y + 5, 10, 1); box(mix('#7c3028', '#fcb048', f), x - 5, y + 9, 10, 1); box('#0f0f1b', x - 3, y + 12, 6, 2);
          g.globalAlpha = f; box('#fce878', x - 2, y + 4, 4, 6); g.globalAlpha = 1;
        });
        return;
      }
      if (id !== 'mist') return;
      bands(o.mist, [[26, 0], [44, 300], [62, 100], [82, 500], [102, 200], [124, 600], [152, 400]].map(function (d, n) { const q = k(d[1], 2200 + d[1]), r = 1 - (1 - q) * (1 - q); return [Math.round(16 + (d[0] - 16) * r), 0, Math.round((W + 20) * r)]; }), 0.9);      // もや: 山の 上から おりて 広がる
      g.globalAlpha = 0.2 * k(300, 3400); box(o.mist, 0, 0, W, H); g.globalAlpha = 1;
    };
    /* 夕方の 川べりの 場面(opening の place: 'kawabe')。kawabe・mist は 手前の 岸から 広い 川と 4つの 水車を、walk・title は 川ぞいの 道を 見る。水車は 止まる ときも 角度が つながる。
       house(家の 絵)は コースの opening に 書く。なければ かかない */
    const riverside = function (o) {
      const end = id === 'end', near = id === 'kawabe' || id === 'mist' || end, hz = near ? 80 : 88;
      if (end) { const dark = function (l) { return l.map(function (c) { return mix(c, '#1c1448', 0.5); }); }; o = Object.assign({}, o, { sky: o.dusk, hill: dark(o.hill), grass: dark(o.grass), plume: dark(o.plume) }); }      // おしまい: 日が しずんだ あと
      const wave = function (x, a, b, c, d) { return Math.round(a * Math.sin(x / b + c) + d * Math.sin(x / 13 + c * 2)); };
      for (let y = 0; y < hz; y += 4) { const p = Math.min(1.999, y / (hz - 14) * 2), i = Math.floor(p); box(mix(o.sky[i], o.sky[i + 1], p - i), 0, y, W, 4); }
      [[16, 18, 54], [92, 10, 38], [150, 30, 62], [44, 40, 46], [196, 14, 34]].forEach(function (c) { const x = c[0] + Math.round(t / 1200); g.globalAlpha = 0.35; box(o.sky[2], x, c[1], c[2], 2); box(o.sky[2], x + 8, c[1] + 3, c[2] - 20, 2); g.globalAlpha = 1; });      // 細い 夕やけ雲
      const sx = near ? 120 : 206, sy = near ? (id === 'kawabe' ? 56 + Math.round(4 * k(0, ms)) : 60) : 68;
      if (!end) { g.globalAlpha = 0.25; disc(o.sun, sx, sy, 19); g.globalAlpha = 1; disc(o.sun, sx, sy, 13); }
      for (let x = 0; x < W; x += 2) { const a = hz - 15 - wave(x, 9, 37, 1.9, 2); box(o.hill[0], x, a, 2, hz - a); }
      for (let x = 0; x < W; x += 2) { const a = hz - 4 - wave(x, 5, 23, 4.2, 1); box(o.hill[1], x, a, 2, hz + 2 - a); }
      /* 川: 水が へると、上と 下の 岸から 川原が 見える。low: 0 = いっぱい → 1 = 少ない */
      const rt = near ? 98 : 96, rb = near ? 186 : 146, q0 = id === 'kawabe' || end ? 0 : id === 'mist' ? k(1200, 4000) : 1, low = q0 * q0 * (3 - 2 * q0);
      box(o.grass[0], 0, hz, W, rt - hz); for (let x = 1; x < W; x += 7) box(o.grass[x % 3 ? 1 : 2], x, hz + 3 + (x * 5) % Math.max(4, rt - hz - 4), 3, 1);
      box(o.bed[0], 0, rt, W, rb - rt); box(o.bed[2], 0, rt, W, 1);
      for (let n = 0; n < 70; n++) { const x = (n * 67) % 246 - 4, y = rt + 3 + (n * 29) % (rb - rt - 8), w = 4 + n % 4 * 2, h = 2 + n % 3; box(o.bed[2], x, y + h, w, 1); box(o.bed[1], x + 1, y, w - 2, 1); box(n % 3 ? o.bed[1] : '#d0ccd4', x, y + 1, w, h - 1); }
      const a = Math.round(rt + low * (near ? 40 : 16)), b = Math.round(rb - low * (near ? 16 : 10)), tint = function (y) { return mix(o.sky[2], o.water[0], Math.min(1, 0.25 + (y - rt) / (rb - rt) * 1.3)); };
      for (let y = a + 3; y < b - 3; y++) box(tint(y), 0, y, W, 1);
      for (let x = 0; x < W; x += 2) { const d = low ? wave(x, 2, 19, 0.7, 1) : 0, e = low ? wave(x, 2, 23, 2.4, 1) : 0; box(tint(a + 3), x, a + d, 2, 4 - Math.min(3, d)); box(tint(b - 4), x, b - 4 + Math.min(0, e), 2, 4 + Math.max(0, e)); }
      for (let n = 0, y = a + 5; y < b - 4; n++, y += 4 + Math.floor((y - rt) / 18)) { const w = 8 + n * 3, dx = Math.round(t / 90 * (1 - low * 0.6)) % 60; for (let x = (n * 37) % 60 - 60; x < W; x += 60) box(o.water[1], x + dx, y, w, n > 5 ? 2 : 1); }      // 流れ: ゆっくり 右へ
      g.globalAlpha = 0.8; if (!end) for (let n = 0, y = a + 3; y < b - 5; n++, y += 4) { const w = Math.max(6, 28 - n) + Math.round(3 * Math.sin(t / 800 + n * 1.9)); box(o.sun, sx - (w >> 1) + Math.round(2 * Math.sin(t / 1000 + n)), y, w, 2); } g.globalAlpha = 1;      // 川に うつる 夕日
      /* すすき。x・根もとの y・高さ・かたむき */
      const reed = function (x, y0, h, lean, n) {
        const sway = lean + Math.round(3 * Math.sin(t / 750 + n * 0.8)), at = function (q) { return x + Math.round(sway * q * q); };
        for (let y = 0; y < h * 0.45; y += 2) { const d = Math.round(y * y / h * 0.9); box(o.grass[1], x - d - 1, y0 - y, 2, 2); box(o.grass[2], x + d + 1, y0 - y, 2, 2); }
        for (let y = 0; y < h; y += 2) box(o.grass[2], at(y / h), y0 - y, 1, 2);
        for (let y = Math.round(h * 0.6); y < h; y += 2) { const w = 1 + Math.round(4 * Math.sin(Math.PI * (y / h - 0.6) / 0.42)); box(o.plume[1], at(y / h), y0 - y, w + 1, 2); box(o.plume[0], at(y / h) - 1, y0 - y, w, 2); }
      };
      if (near) {
        /* 水車: 1コマ 6度ずつ 8コマで ひとまわり分(羽根 8まい)。絵は 1回だけ 作って 使い回す */
        const v = t / 1000, turn = id === 'kawabe' || end ? v * 60 : 60 * (3.4 + (v < 2.2 ? v - v * v / 4.4 : 1.1)), frame = Math.floor(turn / 5.625) % 8;
        [30, 84, 156, 210].forEach(function (cx, i) {
          const key = 'm:wheel' + i + ':' + frame; let c = cache[key];
          if (!c) {
            c = cache[key] = document.createElement('canvas'); c.width = c.height = 24; const c2 = c.getContext('2d');
            for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
              const px = x - 11.5, py = y - 11.5, r = Math.sqrt(px * px + py * py), m = ((Math.atan2(py, px) * 180 / Math.PI - frame * 5.625) % 45 + 45) % 45, side = Math.min(m, 45 - m) * Math.PI / 180 * r;
              const col = r > 12 ? null : r < 2.6 ? o.hub[i % o.hub.length] : r < 3.6 ? '#0f0f1b' : side < 1 ? (r > 8 ? '#e8c888' : '#a85c10') : r > 11 || (r > 7.4 && r < 8.4) ? '#0f0f1b' : r > 8.4 ? '#a85c10' : null;
              if (col) { c2.fillStyle = col; c2.fillRect(x, y, 1, 1); }
            }
          }
          box('#503000', cx - 14, 130, 28, 3); [-14, 10].forEach(function (d) { box('#7c4c18', cx + d, 104, 4, 32); }); g.drawImage(c, cx - 24, 82, 48, 48);
          if (low < 0.5) { g.globalAlpha = 1 - low * 2; for (let n = 0; n < 5; n++) { const p = (t / 700 + n * 0.37 + i * 0.21) % 1; box(n % 2 ? '#fcfcfc' : o.water[1], cx - 16 + n * 7 + Math.round(p * 6), 130 - Math.round(7 * Math.sin(Math.PI * p)), 2, 2); } box(tint(130), cx - 24, 127, 48, 6); box('#fcfcfc', cx - 20, 127, 40, 1); g.globalAlpha = 1; }      // 水の 中の 所と しぶき
        });
        if (end) {                                         // うす暗く して、とうろうを 9つ 流す(明かりは 水にも うつる)
          box('rgba(20,12,68,.38)', 0, hz - 16, W, H - hz + 16);
          [[6, 141, 1], [62, 146, 1], [118, 140, 1], [186, 145, 1], [34, 156, 2], [100, 160, 2], [158, 155, 2], [222, 162, 2], [70, 172, 2]].forEach(function (p, n) {
            const z = p[2], x = Math.round((p[0] + t / (z > 1 ? 75 : 110)) % (W + 24)) - 12, y = p[1] + Math.round(Math.sin(t / 700 + n * 1.7)), w = 5 * z;
            halo('#fcb040', x, y, 9 * z, 1); g.globalAlpha = 0.4; for (let q = 0; q < 4; q++) box('#fcc860', x - w / 2 + (q % 2 ? 1 : -1), y + 4 * z + q * 3, w - q, 1); g.globalAlpha = 1;
            box('#f8a030', x - w / 2 - 0.5, y - 4 * z, w + 1, 7 * z); box('#fcf0a0', x - w / 2 + z - 0.5, y - 3 * z, w + 1 - 2 * z, 5 * z); box('#402010', x - w / 2 - z, y + 3 * z, w + 2 * z, z);
          });
        }
        if (id === 'mist') {
          bands(o.mist, [[16, 0], [38, 300], [60, 100], [84, 500], [108, 200], [132, 600], [158, 400]].map(function (d) { const q = k(d[1], 2400 + d[1]), r = 1 - (1 - q) * (1 - q); return [Math.round(6 + (d[0] - 6) * r), 0, Math.round((W + 20) * r)]; }), 0.8);
          g.globalAlpha = 0.16 * k(300, 3600); box(o.mist, 0, 0, W, H); g.globalAlpha = 1;
        }
        box(o.grass[0], 0, 186, W, 14); for (let x = 0; x < W; x += 3) box(o.grass[(x / 3) % 3], x, 188 - (x * 7) % 5, 2, 12);
        [[3, 60, 8], [14, 76, 10], [27, 54, 7], [39, 68, 9], [54, 44, 6], [70, 32, 4], [168, 30, -4], [184, 46, -6], [198, 66, -9], [211, 52, -7], [224, 78, -10], [237, 58, -8]].forEach(function (p, n) { reed(p[0], 200, p[1], p[2], n); });
        return;
      }
      bands(o.mist, [[70, 0, 150], [90, 0, 190], [112, 0, 120]], id === 'walk' ? 0.8 - 0.3 * k(0, 3400) : 0.5);      // 川の 上に のこる もや
      box(o.grass[0], 0, 146, W, 54); for (let x = 0; x < W; x += 3) { box(o.grass[(x / 3) % 3], x, 146 - (x * 7) % 4, 2, 5); box(o.grass[(x / 3 + 1) % 3], x, 180 + (x * 11) % 16, 2, 3); }
      for (let x = 100, n = 0; x < W + 8; x += 13, n++) reed(x, 152, 26 + (n * 7) % 13, n % 2 ? 5 : 3, n);
      if (o.house && id === 'walk') { art(o.house, -14, 104, 3); art(o.house, 32, 104, 3); } else for (let x = 4, n = 0; x < 96; x += 13, n++) reed(x, 152, 26 + (n * 5) % 13, n % 2 ? 5 : 3, n + 3);
      box(o.ground[0], 0, 151, W, 26); box(o.ground[1], 0, 151, W, 1); box(o.ground[1], 0, 176, W, 1);
      [[12, 6], [37, 14], [61, 4], [86, 18], [109, 9], [133, 21], [158, 5], [181, 16], [207, 10], [229, 20], [26, 21], [150, 13]].forEach(function (p) { box(o.ground[1], p[0], 151 + p[1], 3, 1); });
      for (let x = 2, n = 0; x < W + 6; x += 17, n++) reed(x, 204, 22 + (n * 5) % 10, n % 2 ? 4 : 2, n + 6);
    };
    /* 星の 夜の 丘の 場面(opening の place: 'oka')。oka・mist・end は 丘の 上の 天文台と 広い 空を、walk・title は 月見草の さく 道を 見る。空は いつも 夜。
       seiza(星座の 絵の 名前。4つまで。名前の あとに 1〜4 を 付けた 絵を、左上・右上・左下・右下に ならべる)・house(家の 絵)は コースの opening に 書く。なければ かかない */
    const starhill = function (o) {
      const end = id === 'end', near = id === 'oka' || id === 'mist' || end, v = t + (id === 'mist' ? 3400 : 0), hz = near ? 160 : 118, ease = function (q) { return q * q * (3 - 2 * q); };      // v: oka から mist へ、草の ゆれが つながる
      const haze = id === 'oka' ? 0 : id === 'mist' ? ease(k(200, 4200)) : end ? 1 - ease(k(200, 2200)) : 0.7;      // もやの こさ
      const open = id === 'oka' ? 1 : id === 'mist' ? 1 - ease(k(2700, 4300)) : end ? ease(k(900, 2500)) : 0;      // 天文台の 屋根: 1 = 開いて いる
      for (let y = 0; y < hz; y += 4) { const p = Math.min(1.999, y / hz * 2), i = Math.floor(p); box(mix(o.sky[i], o.sky[i + 1], p - i), 0, y, W, 4); }
      /* 小さい 星。もやが 来ると、ばらばらの 順に うすく なる */
      for (let n = 0; n < 96; n++) {
        const x = (n * 89 + 17) % W, y = (n * 53 + (n * n) % 37) % (hz - 26), at = (n * 37) % 100 / 100, q = id === 'mist' ? 1 - k(300 + at * 2600, 1100 + at * 2600) : end ? k(700 + at * 1500, 1500 + at * 1500) : id === 'oka' ? 1 : n % 5 ? 0 : 0.6;
        if (q > 0) { g.globalAlpha = q * (n % 3 ? 0.75 : 1); const z = n % 11 ? 1 : 2; box(['#fcfcfc', '#bcd8fc', '#fcfcfc', '#f8e8a0', '#c0b0fc'][n % 5], x, y, z, z); }
      }
      g.globalAlpha = 1;
      const mx = near ? 88 : 36, my = near ? 23 : 28, ma = 1 - 0.72 * haze; halo(o.moon, mx, my, 30, 0.9 * ma); g.globalAlpha = ma; disc(o.moon, mx, my, 13); g.globalAlpha = 0.5 * ma; [[-5, -4, 3], [4, 3, 4], [5, -7, 2]].forEach(function (c) { disc('#d8cc98', mx + c[0], my + c[1], c[2]); }); g.globalAlpha = 1;      // 月
      if (near) (o.seiza || []).slice(0, 4).forEach(function (name, i) {                                  // 星座。左から 1つずつ 消える(おしまいは 1つずつ もどる)
        const q = id === 'oka' ? 1 : end ? k(1300 + i * 450, 1900 + i * 450) : 1 - k(700 + i * 650, 1300 + i * 650), x = [0, 56, 117, 174][i], y = [3, 45, 1, 34][i]; if (q <= 0) return;
        g.globalAlpha = q; [0, 1, 2, 3].forEach(function (n) { art(name + (n + 1), x + n % 2 * 32, y + (n >> 1) * 32, 2, { K: '.', p: '.' }); }); g.globalAlpha = 1;
      });
      if (end) [[2500, 214, 8, 84], [3300, 112, 62, 58], [3900, 236, 58, 60]].forEach(function (s) {          // 流れ星: 右上から 左下へ
        const p = k(s[0], s[0] + 900); if (p <= 0 || p >= 1) return; const L = 30 * Math.sin(Math.PI * p);
        for (let n = 0; n < L; n++) { g.globalAlpha = (1 - n / L) * Math.min(1, 4 * (1 - p)); box(n < 4 ? '#fcfcfc' : '#a8d8fc', Math.round(s[1] - s[3] * p + n), Math.round(s[2] + s[3] * p * 0.75 - n * 0.75), 2, n < 4 ? 2 : 1); } g.globalAlpha = 1;
      });
      const wave = function (x, a, b, c, d) { return a * Math.sin(x / b + c) + d * Math.sin(x / 13 + c * 2); };
      const far = function (x) { return near ? 146 - wave(x, 7, 33, 0.9, 2) : hz - 18 - wave(x, 6, 31, 2.2, 1); }, top = function (x) { return near ? 159 - 15 * Math.exp(-Math.pow((x - 150) / 52, 2)) - wave(x, 2, 29, 1.2, 0) : hz - 5 - 17 * Math.exp(-Math.pow((x - 196) / 34, 2)) - wave(x, 2, 27, 0.4, 0); };
      for (let x = 0; x < W; x += 2) { const a = Math.round(far(x)); box(o.hill[0], x, a, 2, H - a); }
      /* 天文台。cx = まん中、by = 下の はし、R = 屋根の 半径 */
      const tenmondai = function (cx, by, R) {
        const h = Math.round(R * 0.95), c0 = by - h, w = R + 2, B = function (c, x, y, a, b) { box(c, Math.round(x), Math.round(y), Math.max(1, Math.round(a)), Math.max(1, Math.round(b))); }, half = function (r, y) { return Math.sqrt(Math.max(0, r * r - y * y)); };
        for (let y = 0; y < R + 2; y++) B('#0f0f1b', cx - half(R + 1.5, y), c0 - y, half(R + 1.5, y) * 2, 1);
        for (let y = 0; y < R; y++) { const a = half(R, y + 0.5); B(o.dome[0], cx - a, c0 - y, a * 2, 1); B(o.dome[1], cx + a * 0.45, c0 - y, a * 0.55, 1); B(o.dome[2], cx - a * 0.72, c0 - y, a * 0.16, 1); }
        const sx = cx + R * 0.16, sw = R * 0.62 * open; for (let y = Math.round(R * 0.12); y < R; y++) { const a = half(R, y + 0.5), l = Math.max(cx - a, sx - sw / 2), r = Math.min(cx + a, sx + sw / 2 + 1); if (r > l) B(open > 0.05 ? '#0c1030' : o.dome[1], l, c0 - y, r - l, 1); }      // 屋根の すきま(閉じると 細い 線)
        if (open > 0.05) { const L = R * 1.7 * open, T = Math.max(2, Math.round(R * 0.26)); for (let n = 0; n < L; n++) { const x = sx - R * 0.18 + n * 0.48, y = c0 - R * 0.14 - n * 0.88; B(n > L - R * 0.2 ? '#fcfcfc' : o.scope, x - T / 2, y - T / 2, T, T); } }      // 望遠鏡
        B('#0f0f1b', cx - w - 1, c0, w * 2 + 2, h + 1); B(o.wall[0], cx - w + 1, c0 + 2, w * 2 - 2, h - 2); B(o.wall[1], cx + w * 0.5, c0 + 2, w * 0.5 - 1, h - 2); B(o.wall[1], cx - w + 1, c0 + 2, w * 2 - 2, Math.max(1, R * 0.08));
        const lit = '#f8d860'; [-0.72, 0.42].forEach(function (d) { B('#0f0f1b', cx + w * d - 1, c0 + h * 0.36 - 1, R * 0.3 + 2, h * 0.32 + 2); B(lit, cx + w * d, c0 + h * 0.36, R * 0.3, h * 0.32); }); B('#503000', cx - R * 0.17, c0 + h * 0.42, R * 0.34, h * 0.58);
      };
      if (near) tenmondai(150, Math.round(top(150)) + 3, 25); else tenmondai(196, Math.round(top(196)) + 2, 11);
      for (let x = 0; x < W; x += 2) { const a = Math.round(top(x)); box(near ? o.grass[0] : o.hill[1], x, a, 2, H - a); }
      /* 草: 月の 光で、葉の さきが 銀色。風で 左から 右へ ゆれる */
      const blade = function (x, y, h, n) { const s = 3 * Math.sin(v / 700 - x / 26 + n * 0.4), at = function (q) { return x + Math.round(s * q * q); }; for (let y1 = 0; y1 < h; y1 += 2) { const q = y1 / h; box(q > 0.55 ? mix(o.grass[1], o.grass[2], (0.45 + 0.55 * Math.max(0, Math.sin(v / 700 - x / 26))) * (1 - 0.5 * haze)) : o.grass[1], at(q), y - y1, q > 0.7 ? 1 : 2, 2); } };
      const flower = function (x, y, h, n) { const s = Math.round(1.6 * Math.sin(v / 900 + n)); box(o.grass[1], x, y - h, 1, h); box(o.flower[0], x - 2 + s, y - h - 1, 5, 3); box(o.flower[0], x - 1 + s, y - h - 2, 3, 5); box(o.flower[1], x + s, y - h, 1, 1); };      // 月見草
      if (near) {
        for (let n = 0; n < 150; n++) { const x = (n * 71) % 246 - 3, y = Math.round(Math.max(top(x) + 5, 152 + n * 0.32)); if (y < H + 6) blade(x, y, 6 + Math.floor(n / 26) + n % 3, n); }
        [[14, 184, 9], [38, 194, 11], [62, 180, 8], [196, 186, 9], [222, 195, 11], [178, 196, 10], [232, 178, 8]].forEach(function (p, n) { flower(p[0], p[1], p[2], n); });
      } else {
        for (let n = 0; n < 60; n++) { const x = (n * 71) % 246 - 3; blade(x, 126 + n % 26, 6 + n % 4, n); }
        for (let x = 4, n = 0; x < W + 4; x += 11, n++) flower(x + n % 3, 150 - n % 4, 10 + (n * 5) % 7, n);
        if (o.house && id === 'walk') { art(o.house, -14, 104, 3); art(o.house, 32, 104, 3); }
        box(o.ground[0], 0, 151, W, 26); box(o.ground[1], 0, 151, W, 1); box(o.ground[1], 0, 176, W, 1);
        [[12, 6], [37, 14], [61, 4], [86, 18], [109, 9], [133, 21], [158, 5], [181, 16], [207, 10], [229, 20], [26, 21], [150, 13]].forEach(function (p) { box(o.ground[1], p[0], 151 + p[1], 3, 1); });
        box(o.grass[0], 0, 177, W, H - 177); for (let x = 1, n = 0; x < W; x += 5, n++) blade(x, 188 + (n * 7) % 14, 8 + n % 4, n);
      }
      /* もや: 夜の 色の まま、うすい 帯が かかる */
      if (haze > 0) {
        const grow = function (d, n) { const q = id === 'mist' ? k(d[1], 2600 + d[1]) : end ? 1 - k(200 + d[1], 1800 + d[1]) : 1, r = 1 - (1 - q) * (1 - q); return [d[0], 0, Math.round((W + 20) * r) - (near ? 0 : 60 + n * 17)]; };
        bands(o.mist, (near ? [[14, 0], [36, 300], [58, 100], [80, 500], [102, 200], [126, 600]] : [[52, 0], [72, 0], [92, 0]]).map(grow), near ? 0.72 : id === 'walk' ? 0.9 - 0.3 * k(0, 3400) : 0.6);
        g.globalAlpha = 0.3 * haze; box(o.mist, 0, 0, W, near ? 152 : 100); g.globalAlpha = 1;
      }
      if (!near) {
        for (let n = 0; n < 11; n++) { const x = (n * 67 + 30) % 232 + 4 + 5 * Math.sin(v / 1100 + n * 2), y = 112 + (n * 29) % 76 + 4 * Math.sin(v / 800 + n), a = 0.65 + 0.35 * Math.sin(v / 900 + n * 1.7); halo(o.firefly, Math.round(x), Math.round(y), 6, 1.5 * a); g.globalAlpha = a; box(o.firefly, Math.round(x) - 1, Math.round(y) - 1, 2, 2); g.globalAlpha = 1; }      // ホタル: ゆっくり 明るく、ゆっくり 暗く
      }
    };
    g.globalAlpha = 1;
    if (cast.opening) ({ sato: village, kawabe: riverside, oka: starhill }[cast.opening.place] || seaside)(cast.opening);
    else if (id === 'night') {
      box('#0c0c28', 0, 0, W, H); stars(1); disc('#e8e4c0', 40, 34, 11); disc('#0c0c28', 45, 31, 10);
      box('#14143c', 0, 62, W, 30); box('#202058', 0, 92, W, 26); castle(84, 58, 4, (t >= 900 ? 1 : 0) + (t >= 1300 ? 1 : 0));
      tiles('grass', 0, 118, W, H); [[-6, 128], [196, 122], [18, 156], [214, 158]].forEach(function (p) { art('tree', p[0], p[1], 2); });
      box('rgba(6,6,44,.62)', 0, 118, W, H - 118);
    } else if (id === 'maou') {
      box('#1a0030', 0, 0, W, H); box('#2a0a3c', 32, 60, 176, 140); box('#3c1244', 32, 120, 176, 80);
      tiles('wall_castle', 0, 0, 32, H, THEMES.castle); tiles('wall_castle', 208, 0, W, H, THEMES.castle); box('rgba(16,0,32,.45)', 0, 0, 32, H); box('rgba(16,0,32,.45)', 208, 0, 32, H);
    } else if (id === 'seal') {
      tiles('wall_castle', 0, 0, W, 112, THEMES.castle); box('rgba(16,0,32,.35)', 0, 0, W, 112); tiles('floor_castle', 0, 112, W, H, THEMES.castle); box('rgba(16,0,32,.35)', 0, 112, W, H - 112);
      box('#0f0f1b', 66, 12, 108, 100); box('#a85c10', 70, 16, 100, 96); box('#503000', 74, 20, 92, 92); box('#2a1800', 119, 20, 2, 92);
    } else {
      const v = id === 'title' ? 1 : k(0, 2600); morning(v);
      art('i_castle', id === 'title' ? 96 : 150, id === 'title' ? 78 : 88, id === 'title' ? 3 : 2);
      tiles('grass', 0, 118, W, H); tiles('road', 0, 144, W, 176);
      if (id === 'dawn') { art('house', -10, 84, 3); art('house', 34, 84, 3); } else [[0, 104], [32, 110], [178, 110], [208, 104]].forEach(function (p) { art('tree', p[0], p[1], 2); });
      if (v < 1) box('rgba(6,6,44,' + (0.62 * (1 - v)).toFixed(3) + ')', 0, 0, W, H);
    }
    if (id !== 'end') MOVIE.items(id, t, cast, still).forEach(function (o) {
      const sp = o.k === 'hero' ? heroCanvas(S.job, S.gender, S.color) : o.k === 'seal' ? (cache['m:seal'] || (cache['m:seal'] = makeSprite(TILES.seal))) : enemyCanvas(course.enemies[o.id]);
      g.drawImage(sp, o.x, o.y, o.w, o.h);
    });
    if (!still) { const a = Math.max(id === 'title' || id === 'mist' ? 0 : 1 - k(0, 260), id === 'dawn' || id === 'sea' || id === 'sato' || id === 'kawabe' || id === 'oka' || id === 'walk' ? 0 : k(ms - 260, ms)); if (a > 0) box('rgba(0,0,0,' + a.toFixed(3) + ')', 0, 0, W, H); }
  }
  /* 流す。どこを タップしても(Enter などの キーでも)すぐ 終わる。もどり値は「流したか」(エラーで 止めたときは false。ゲームは そのまま 続く)。
     hold: 時間を 止めて、__movie.seek(ミリ秒) で 好きな 所を 出す(テストと 画面写真用)。end: おしまいの 場面(ENDING)を 流す。曲は 次の 画面でも 続ける */
  function playMovie(hold, end) {
    return new Promise(function (res) {
      const t0 = performance.now(), KEYS = { Enter: 1, ' ': 1, z: 1, Escape: 1, x: 1 }, EVS = ['pointerdown', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend'];
      let el = null, raf = 0, limit = 0, over = false, held = null, shield = 0;
      const free = function () { clearTimeout(shield); EVS.forEach(function (n) { window.removeEventListener(n, onEv, true); }); window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true); };
      const arm = function (ms) { clearTimeout(shield); shield = setTimeout(free, ms); };
      const finish = function (ok) {
        if (over) return; over = true;
        cancelAnimationFrame(raf); clearTimeout(limit); if (el) el.remove();
        if (!end) try { playBgm(cur ? cur.bgm : null); } catch (e) { console.error(e); }
        arm(held ? 4000 : MOVIE.SHIELD);                 // 指を はなすまで(さいごの 手段として 4秒)は 次の 画面に とどけない
        res(ok);
      };
      const skip = function (h) { held = h; if (!over && performance.now() - t0 >= MOVIE.GUARD) finish(true); };
      const up = function () { held = null; if (over) arm(MOVIE.SHIELD); };
      function onEv(e) {
        e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();
        if (e.type === 'pointerdown') skip('p'); else if (e.type === 'pointerup' || e.type === 'pointercancel') up(); else if (e.type === 'click' && !over && !held) { skip(null); }
      }
      function onKey(e) {
        if (e.type === 'keyup') { if (e.key === held) up(); return; }
        if (!KEYS[e.key] && !DIRKEY[e.key]) return;
        e.stopImmediatePropagation(); e.preventDefault(); if (!over && KEYS[e.key] && !e.repeat) skip(e.key);
      }
      try {
        const cast = end ? ENDING.cast(course) : MOVIE.cast(course), plan = end ? ENDING.plan() : MOVIE.plan(cast), total = MOVIE.total(plan);
        const still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        el = document.createElement('div'); el.id = 'mv';
        el.innerHTML = '<div class="mvs"><canvas width="' + MOVIE.W + '" height="' + MOVIE.H + '"></canvas><h1 class="mvt"></h1></div><div class="mvc"></div><div class="mvk">タップで とばす</div>';
        mount.appendChild(el);
        const g = el.querySelector('canvas').getContext('2d'), cap = el.querySelector('.mvc'), ti = el.querySelector('.mvt'); g.imageSmoothingEnabled = false;
        let now = null;
        const show = function (t) {
          const sc = plan.filter(function (s) { return t >= s.at; }).pop();
          if (sc.id !== now) { now = sc.id; el.setAttribute('data-s', sc.id); cap.className = 'mvc ' + sc.id; put(cap, end ? cast.opening.text.replace(/。(?=.)/g, '。\n') : MOVIE.text(sc.id, cast, S.name), true); put(ti, sc.id === 'title' ? cast.title : '', true);
            if (sc.id === 'title' && cast.opening && cast.opening.catch) { const sm = document.createElement('small'); put(sm, cast.opening.catch, true); ti.appendChild(sm); } }      // 題の 下の 小さい 文
          drawMovie(g, sc.id, t - sc.at, sc.ms, cast, still);
        };
        const step = function () {
          if (over) return;
          try { const t = performance.now() - t0; if (t >= total) return finish(true); show(t); } catch (e) { console.error(e); return finish(false); }
          raf = requestAnimationFrame(step);
        };
        EVS.forEach(function (n) { window.addEventListener(n, onEv, { capture: true, passive: false }); }); window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
        if (hold) { window.__movie = { plan: plan, total: total, still: still, seek: show }; show(0); return; }
        playBgm(end ? cast.opening.bgm || 'movie' : 'movie'); limit = setTimeout(function () { finish(true); }, total + 1500);       // 画面の 更新が 止まっていても かならず 終わる
        step();
      } catch (e) { console.error(e); finish(false); }
    });
  }
  /* ---------- おしまい・大地を えらぶ(きまりは ENDING)---------- */
  /* さいごの ボスに はじめて 勝った あと(または 勝った 記録で 開いた とき)に 1回だけ。先に 保存する。
     2つの ボタンの どちらかを 押したら 見た 印を 付け、町の はじめの 場所に もどして(HP は 全部 回復)保存する。だから 途中で 閉じると、次に 開いた ときに もう一度 出る */
  async function endingPlay() {
    save(); showMsg(''); await playMovie(false, true);
    for (;;) {
      const a = await clearScreen();
      if (!S.flags.ending) { S.flags.ending = 1; S.dun = null; S.pos = Object.assign({}, course.start); S.hp = maxHp(); P.dir = 'down'; loadMap(); hud(); save(); }
      if (a === 'stay') break;
      await landScreen();                                  // えらぶと その 大地へ 移る。「もどる」で クリアの 画面に もどる
    }
    playBgmFor();
  }
  function clearScreen() {
    return new Promise(function (res) {
      ov('<div class="card clr"><h2>' + escH(course.title) + ' クリア!</h2><canvas id="scv" width="96" height="96"></canvas><dl><dt>レベル</dt><dd>' + S.lv + '</dd><dt>今の 称号</dt><dd>' + escH(S.title ? titleName(S.title) : levelTitle(S.lv)) +
        '</dd><dt>正解した 数</dt><dd>' + S.stats.correct + '問</dd></dl><button data-e="next" class="big">つぎの 大地へ</button><button data-e="stay" class="big sub">この 大地で つづける</button></div>');
      drawTo($('scv'), heroCanvas(S.job, S.gender, S.color));
      ovEl.onclick = function (e) { const b = e.target.closest('[data-e]'); if (b) { sfx('cursor'); ovClose(); res(b.getAttribute('data-e')); } };
    });
  }
  /* まだ 公開しない 大地の ファイルが あるか(&draft=1 の ときだけ。読みこめたら ある) */
  function landFile(id) {
    return M.courses[id] ? Promise.resolve(true) : new Promise(function (res) { const s = document.createElement('script'); s.src = 'courses/' + id + '.js'; s.onload = function () { s.remove(); res(!!M.courses[id]); }; s.onerror = function () { s.remove(); res(false); }; document.body.appendChild(s); });
  }
  /* 大地を えらぶ 画面(クリアの 画面と メニューから)。えらんだ 大地は ?course=<コースID> で 開く。「もどる」で 終わる */
  async function landScreen() {
    const nb = function (t) { return t.replace(/。(?=.)/g, '。\n').split(' ').map(function (w) { return w.split('\n').map(function (x) { return '<span>' + x + '</span>'; }).join('<wbr>'); }).join(' '); };      // 言葉の とちゅうで 行を 変えない
    const draft = params.get('draft') === '1', all = (opt && opt.courses) || [], has = {}; save();
    if (draft) for (const c of all) if (c.draft) has[c.id] = await landFile(c.id);
    const list = ENDING.lands(all, courseToday(location.search), draft, function (id) { return has[id]; }), other = list.some(function (c) { return c.id !== course.id; }), tight = list.length > 3 && innerHeight < 600 ? ' style="margin:2px 0"' : '';      // tight: 4つ以上 ならぶ ときは、小さい 画面で 行の 間を つめる
    return new Promise(function (res) {
      ov('<div class="card lnd"><h2>大地を えらぶ</h2>' + (other ? '<p' + tight + '>' + nb('大地ごとに、レベル1から 始まります。今の 記録は 消えません。') + '</p>' : '') + list.map(function (c) {
        const here = c.id === course.id; return '<button data-l="' + escH(c.id) + '"' + tight + (here ? ' class="here" disabled' : '') + '><b>' + escH(c.title) + '</b>' + (here ? '<i>いま ここ</i>' : '') + '<small>' + escH(c.sub || '') + '</small></button>';
      }).join('') + (other ? '' : '<p>' + nb('つぎの 大地は 準備中。できるまで まっててね。') + '</p>') + '<button id="clb" class="big sub">もどる</button></div>');
      ovEl.onclick = function (e) {
        const b = e.target.closest('button'); if (!b) return; sfx('cursor');
        if (b.id === 'clb') { ovClose(); return res(); }
        save(); location.href = '?course=' + encodeURIComponent(b.getAttribute('data-l')) + (draft ? '&draft=1' : '');
      };
    });
  }
  /* お知らせ「あたらしく なったよ」(前から 遊んでいる人に 1回だけ) */
  function newsScreen() {
    return new Promise(function (res) {
      ov('<div class="card nws"><h2>' + MOVIE.NEWS_TITLE + '</h2>' + MOVIE.NEWS.map(function (l) { return '<p>・' + escH(l) + '</p>'; }).join('') + '<button id="clb" class="big">とじる</button></div>');
      ovEl.onclick = function (e) { if (e.target.id === 'clb') { ovClose(); res(); } };
    });
  }

  /* ---------- 進行 ---------- */
  function frame(t) {
    if (S && cur) { if (mode === 'map') { updateMap(Math.min(50, t - (frame.last || t))); drawMap(t); } else if (mode === 'battle' && bt) drawBattle(t); }
    frame.last = t; requestAnimationFrame(frame);
  }
  async function main() {
    hud(); setStage('map');
    let fresh = false;
    while (!S) {
      const a = await titleScreen();
      if (a === 'continue') S = load();
      else if (a === 'new') { const old = load(), c = await createScreen({}, false); S = MOVIE.keep(M.newState(c), old); S.seen.news = 1; fresh = true; }      // 前に ムービーを 見た 印は 引きつぐ。新しく 始めた人に お知らせは 出さない
      else if (a === 'pw') { const old = load(); S = await passwordInput(); if (S) MOVIE.keep(S, old); }
    }
    setSound(!!S.sound); setPad(!!S.dpad);
    touchDays(); mode = 'map'; loadMap(); hud(); save(); playBgmFor();
    busy = true; let played = false;
    if (fresh && !S.seen.movie) { S.seen.movie = 1; save(); played = await playMovie(); }
    if (fresh) for (const l of MOVIE.intro(course, played)) await say(l.replace('{n}', S.name));
    if (!S.seen.news) { S.seen.news = 1; save(); await newsScreen(); }
    await checkTitles(); showMsg('');
    if (ENDING.due(course, S)) await endingPlay();                 // もう さいごの ボスに 勝っている 記録・おしまいの 途中で 閉じた 記録
    busy = false; save();
  }
  /* 開発用: ?debug=sprites | battle:敵ID | ask:型ID | explain:型ID | dun:ダンジョンID:階 | status | world | create (セーブはしない) */
  async function debugMain() {
    const a = debug.split(':');
    S = M.newState({ name: 'ソラ', gender: params.get('g') === '1' ? 1 : 0, job: params.get('job') || 'hero' });
    S.lv = parseInt(params.get('lv') || '5', 10); S.hp = maxHp(); S.gold = 123; S.days.streak = 3; S.pos = Object.assign({}, course.start);
    mode = 'map'; setStage('map'); loadMap(); hud(); setPad(params.get('pad') === '1');
    if (params.get('rich') === '1') { S.gold = 9999; S.items.book = 2; S.items.charm = 2; S.stats.types = { [Object.keys(course.types)[0]]: [1, 3] }; hud(); }     // 買い物・道具・特訓の 確認用
    /* &otomo=敵ID(カンマで いくつでも。1つ目を 連れている。all で 全部)*/
    (params.get('otomo') === 'all' ? OTOMO.list(course) : (params.get('otomo') || '').split(',')).forEach(function (id) { OTOMO.add(course, S, id); });
    if (a[0] === 'tap') { tapTile(parseInt(a[1], 10), parseInt(a[2], 10)); }
    else if (a[0] === 'movie') {              // オープニング(&debug=movie)。movie:hold は 時間を 止めて __movie.seek(ミリ秒) で 見る
      busy = true; if (a[1] === 'hold') { S.name = params.get('nm') || S.name; playMovie(true); return; }
      do { showMsg(''); await playMovie(); } while (await choose(['もう一度 見る', 'とじる'], { cols: 2, prompt: '(確認用の 画面。セーブは しません)' }) === 0);
      showMsg(''); busy = false;
    }
    else if (a[0] === 'ending') {             // おしまい(&debug=ending)。ending:hold は 場面の 時間を 止める、ending:clear は クリアの 画面から
      S.stats.correct = 123; S.title = (course.titles.special[0] || {}).id || null; busy = true;
      if (a[1] === 'hold') { playMovie(true, true); return; }
      if (a[1] === 'clear') { while (await clearScreen() === 'next') await landScreen(); } else await endingPlay();
      showMsg(''); busy = false;
    }
    else if (a[0] === 'lands') { busy = true; await landScreen(); busy = false; }
    else if (a[0] === 'news') { busy = true; await newsScreen(); busy = false; }
    else if (a[0] === 'menu') run(openMenu);
    else if (a[0] === 'shop') { busy = true; await shop(); busy = false; }
    else if (a[0] === 'scroll') {             // 公式の巻物を 読んだ 画面(&debug=scroll:巻物ID。&plain=1 で 巻物の 文 = KaTeX が 読みこめない ときの 見本)
      const s = (course.scrolls || []).filter(function (x) { return x.id === a[1]; })[0] || (course.scrolls || [])[0];
      if (s) { for (let i = 0; i < 100 && !katexLib() && params.get('plain') !== '1'; i++) await wait(100); busy = true; await readScroll(s, params.get('plain') === '1'); busy = false; showMsg(''); }
    }
    else if (a[0] === 'shugyo') {
      /* 修行の 検査(tests/shugyo.js が window.__shugyo を 読む)。発展 以外の 全部の ダンジョンで、本物の 入口の 画面から「修行する」を えらぶ。
         1戦目の 1問目は まちがえ、ほかは 正解。1戦目の あと「もう一度 修行する」、2戦目の あと「やめる」 */
      const res = [], asked = []; let point = false, again = 0;
      bossIds(course).forEach(function (b) { S.flags['boss:' + b] = 1; });              // 魔王の城の 入る条件も みたす
      S.job = 'warrior';                                                                  // 経験値・ゴールドの 上乗せの ない 職業
      autoAnswer = function (q) { asked.push({ t: q.type, s: qSig(q) }); return { judge: judgeAny(q, asked.length === 1 ? wrongInput(q) : correctInput(q)) }; };
      setInterval(function () {
        if (!modal) return;
        const labels = Array.from(chEl.querySelectorAll('.ch')).map(function (b) { return b.textContent; });
        if (labels.length) {
          const want = labels.indexOf('修行する') >= 0 ? labels.indexOf('修行する') : labels[0] === 'もう一度 修行する' ? (again++ === 0 ? 0 : 1) : 0;
          for (let k = 0; k < want; k++) modal.dir('right');
          modal.A(); return;
        }
        if (modal.explain && msgEl.querySelector('.expt .eph')) point = true;
        if (modal.A) modal.A();
      }, 5);
      const totalXp = function () { let t = S.xp; for (let l = 1; l < S.lv; l++) t += rules.needXp(l); return t; };
      busy = true;
      try {
        for (const id of Object.keys(course.dungeons).filter(function (d) { return !course.dungeons[d].extra; })) {
          const fl = trainFoes(course, id), foes = [].concat.apply([], fl), types = {};
          course.dungeons[id].floors.forEach(function (f) { f.enemies.forEach(function (e) { (WHEN.floorTypes(f, e) || course.enemies[e].types).forEach(function (r) { types[typeId(r)] = 1; }); }); });      // 階の types(その 階だけの 型)も
          S.lv = Math.min(rules.levelCap(course, S.flags) - 3, Math.max.apply(null, foes.map(function (e) { return course.enemies[e].level; })) + 2);
          S.hp = maxHp(); S.xp = 0; S.dun = null; S.pos = Object.assign({}, course.start); loadMap();
          asked.length = 0; point = false; again = 0;
          const g0 = S.gold, x0 = totalXp(), pos0 = JSON.stringify(S.pos);
          const log = await enterDungeon(id, { map: S.pos.map, x: S.pos.x, y: S.pos.y }) || [];
          const wins = log.filter(function (l) { return l.result === 'win'; });
          res.push({ id: id, battles: log.map(function (l) { return l.eid + ':' + l.result; }),
            foesOk: log.length > 0 && log.every(function (l) { return foes.indexOf(l.eid) >= 0 && !course.enemies[l.eid].boss; }),
            typesOk: asked.length > 0 && asked.every(function (x) { return types[x.t]; }),
            retry: asked.length > 1 && asked[0].t === asked[1].t, newNums: asked.length > 1 && asked[0].s !== asked[1].s, point: point,
            xp: totalXp() - x0,                // 正しい 数(ザコの 経験値 + 1戦目の リベンジの 上乗せ)は tests/shugyo.js が 計算する
            gold: S.gold - g0, goldWant: wins.reduce(function (s, l) { return s + rules.goldOf(course.enemies[l.eid]); }, 0),
            stay: !S.dun && JSON.stringify(S.pos) === pos0 && mode === 'map' });
        }
      } catch (e) { res.push({ error: String(e.stack || e) }); }
      busy = false; autoAnswer = null;
      window.__shugyo = { done: true, res: res };
      ov('<div style="font-size:11px;line-height:1.6;font-weight:normal;word-break:break-all">修行の 検査<br>' + res.map(function (r) { return escH(JSON.stringify(r)); }).join('<br>') + '</div>');
    }
    else if (a[0] === 'toushi') {
      /* 通しプレイの 検査(tests/narabi.js が window.__toushi を 読む)。debug=toushi:ダンジョンID。入口の「はいる」から、どの 階でも 敵が いなくなるまで 歩き、階段を のぼり、ボスに 勝つ まで。全問 正解 */
      const d = course.dungeons[a[1]], out = { floors: [], err: [], done: false }; let last = null, list = null;
      window.addEventListener('error', function (e) { out.err.push(e.message); }); window.addEventListener('unhandledrejection', function (e) { out.err.push(String(e.reason && e.reason.stack || e.reason)); });
      (d.need || []).forEach(function (k) { S.flags[k] = 1; }); S.lv = Math.min(rules.levelCap(course, S.flags), course.enemies[d.boss].level + 2); S.hp = maxHp();
      autoAnswer = function (q) { if (bt !== last) { last = bt; list = { name: bt.name, boss: !!bt.E.boss, types: [] }; out.floors[out.floors.length - 1].battles.push(list); } list.types.push(q.type); return { judge: judgeAny(q, correctInput(q)) }; };
      setInterval(function () { if (modal && modal.A) modal.A(); }, 5);
      const until = function (f, n) { return new Promise(function (res) { (function g() { if (mode === 'map' && !busy) updateMap(40); if (f() || --n <= 0) res(n > 0); else setTimeout(g, 1); })(); }); }, still = function () { return !busy && mode === 'map' && !route && !P.moving; };
      const go = async function (x, y) { if (!await until(still, 60000)) throw new Error('動けない'); tapTile(x, y); await until(function () { return still(); }, 60000); await until(still, 60000); };
      try {
        busy = true; await enterDungeon(a[1], Object.assign({}, course.start)); busy = false;
        for (let n = 0; n <= d.floors.length; n++) {
          if (!S.dun || S.dun.floor !== n) throw new Error(n + '階に いない ' + JSON.stringify(S.dun));
          out.floors.push({ n: n, battles: [], foes: 0, kata: null }); const o = out.floors[n], f = cur.floor;
          if (cur.isBoss) { for (let k = 0; k < 20 && !S.flags['boss:' + d.boss]; k++) await go(f.boss.x, f.boss.y); await until(still, 60000); o.won = !!S.flags['boss:' + d.boss]; break; }
          const free = []; for (let y = 0; y < cur.h; y++) for (let x = 0; x < cur.w; x++) { const c = cur.cell(x, y); if (c && !c.solid && !c.k && !c.event) free.push([x, y]); }
          for (let k = 0; foesLeft() > 0 && k < 300; k++) { const p = free[Math.floor(Math.random() * free.length)]; await go(p[0], p[1]); }
          o.foes = foesLeft(); o.kata = JSON.parse(JSON.stringify((S.dun.kata || {})[n] || null)); for (let k = 0; k < 20 && S.dun && S.dun.floor === n; k++) await go(f.exit.x, f.exit.y);      // 途中の 宝箱で 止まったら、もう一度 階段を 押す
        }
      } catch (e) { out.err.push(String(e.stack || e)); }
      autoAnswer = null; out.done = true; window.__toushi = out;
    }
    else if (a[0] === 'revenge') {
      /* リベンジの 検査(tests/revenge.js が window.__revenge を 読む)。本物の 戦闘で、答えを 決めた 順(o = 正解・x = まちがい・f = にげる)に 進める。
         &debug=revenge:fields:回数 は 分野(敵の fields)の 検査。&debug=revenge:show は 画面写真用(1問目を まちがえ、2問目で「リベンジ成功!」) */
      const out = [], evs = []; let plan = '', asked = [];
      const see = function (id) { new MutationObserver(function () { const t = $(id).textContent; if (t && /^on/.test($(id).className)) evs.push(t); }).observe($(id), { attributes: true, attributeFilter: ['class'] }); };
      see('toast'); see('banner');
      const rnd = Math.random;
      autoAnswer = function (q) { const c = plan[0] || 'o'; plan = plan.slice(1); asked.push({ t: q.type, s: qSig(q) }); return { judge: judgeAny(q, c === 'x' ? wrongInput(q) : correctInput(q)) }; };
      setInterval(function () {
        if (!modal) return;
        const b = Array.from(chEl.querySelectorAll('.ch'));
        if (b.length === 4 && plan[0] === 'f') { plan = plan.slice(1); Math.random = function () { return 0; }; b[3].click(); setTimeout(function () { Math.random = rnd; }, 0); return; }      // かならず にげられる
        if (b.length === 4 && plan[0] === 'F') { plan = plan.slice(1); Math.random = function () { return 0.99; }; b[3].click(); setTimeout(function () { Math.random = rnd; }, 0); return; }   // にげるのに 失敗する
        if (modal.A) modal.A();
      }, a[1] === 'show' ? 700 : 5);
      const totalXp = function () { let t = S.xp; for (let l = 1; l < S.lv; l++) t += rules.needXp(l); return t; };
      const play = async function (name, eid, p, o) {
        o = o || {}; const E = o.E || course.enemies[eid];
        S.job = 'warrior'; S.lv = o.lv || Math.min(E.level + (o.up === undefined ? 1 : o.up), rules.levelCap(course, S.flags) - 3); S.hp = o.hp || maxHp(); S.xp = 0; S.combo = 0; S.dun = null; S.pos = Object.assign({}, course.start); loadMap();
        plan = p; asked = []; evs.length = 0; const x0 = totalXp(), before = JSON.stringify(S.revenge);
        const result = await battle(eid, o.E);
        await wait(0);
        const r = { name: name, eid: eid, result: result, asked: asked, evs: evs.slice(), xp: totalXp() - x0, before: before, revenge: S.revenge, hp: S.hp, mode: mode, left: plan };
        out.push(r); return r;
      };
      busy = true;
      try {
        const foes = Object.keys(course.enemies).filter(function (e) { return !course.enemies[e].boss; }), ty = function (e) { return course.enemies[e].types.map(typeId); };
        const A = foes[0], B = foes.filter(function (e) { return !ty(e).some(function (t) { return ty(A).indexOf(t) >= 0; }) && course.enemies[e].level > 1 && course.enemies[e].level <= 12; }).pop();      // B: A の 型を 出さない ダンジョンの 敵
        const boss = bossIds(course)[0];
        if (a[1] === 'show') { await play('show', a[2] || B, 'xo', { up: 0 }); return; }
        if (a[1] === 'fields') {                 // fields の ある 敵と、全問 正解・まちがい入り・持ちこしの 戦闘を する
          for (const e of Object.keys(course.enemies).filter(function (x) { return course.enemies[x].fields; })) for (let k = 0; k < parseInt(a[2] || '5', 10); k++) {
            S.review = []; S.revenge = null; await play('全問 正解', e, '');
            S.review = []; S.revenge = null; await play('まちがい入り', e, 'xoxxooxo', { up: 6 });
            S.review = []; S.revenge = { t: ty(foes[k % foes.length])[0], s: 'x' }; await play('持ちこし', e, '');
          }
          busy = false; autoAnswer = null; window.__revenge = { done: true, res: out }; return;
        }
        out.push({ A: A, B: B, boss: boss, typesA: ty(A), typesB: ty(B) });
        S.revenge = null; await play('ザコ', B, 'xo');
        S.revenge = null; await play('くりかえし', B, 'xxo', { lv: Math.min(40, course.enemies[B].level + 4) });
        S.revenge = null; await play('ボス', boss, 'xo', { up: 4 });
        S.revenge = null; await play('ボス2回', boss, 'xoxo', { up: 6 });
        S.revenge = null; await play('負ける', A, 'x', { hp: 1 }); await play('負けたあと', B, 'o'); await play('そのあと', B, 'o');
        S.revenge = null; await play('にげる', A, 'xf'); await play('持ちこして まちがえる', B, 'xo', { up: 3 }); await play('もう 出ない', B, 'o');
        S.revenge = null; await play('にげる2', A, 'xf'); await play('持ちこして にげる', B, 'f'); await play('もう 出ない2', B, 'o');
        S.revenge = null; await play('にげるのに 失敗', B, 'xFo', { up: 4 });
        S.revenge = null; await play('にげる3', A, 'xf');
        await play('特訓', '#train', 'xo', { lv: 10, E: { name: '特訓の まと', sprite: '#train', level: 10, hp: SHOP_RULES.trainHp, atk: 1, xp: rules.xpOf({ level: 10, hp: 1 }), training: true, types: [ty(B)[0]] } });
        await play('特訓のあと', B, 'o');
        S.revenge = { t: 'nai', s: 'x' }; await play('なくなった型', B, 'o');
      } catch (e) { out.push({ error: String(e.stack || e) }); }
      busy = false; autoAnswer = null; window.__revenge = { done: true, res: out };
      ov('<div style="font-size:11px;line-height:1.6;font-weight:normal;word-break:break-all">リベンジの 検査<br>' + out.map(function (r) { return escH(JSON.stringify(Object.assign({}, r, { asked: (r.asked || []).map(function (x) { return x.t; }) }))); }).join('<br>') + '</div>');
    }
    else if (a[0] === 'otomo') {
      /* おともの 検査(tests/otomo.js が window.__otomo を 読む)。本物の 戦闘で、答えを 決めた 順(o・x)に 進める。&debug=otomo:dex は 図鑑、&debug=otomo:show:敵ID:順 は 画面写真用 */
      if (a[1] === 'dex') { busy = true; await otomoScreen(); busy = false; return; }
      if (a[1] === 'lines') {                  // 全部の型の ひそひその 文を 出して、横に 切れないか 測る(tests/otomo.js が window.__lines を 読む)
        const bad = []; let n = 0; const nm = OTOMO.list(course).map(function (id) { return course.enemies[id].name; }).sort(function (x, y) { return y.length - x.length; })[0];
        Object.keys(course.types).forEach(function (tid) { for (let sd = 1; sd <= 12; sd++) {
          const q = buildQuestion(course, tid, makeRng(sd * 211 + 3)), w = OTOMO.whisper(q); if (w.kind === 'none') continue; n++;
          showMsg('<div class="mt">' + mathHTML(nm + 'が ひそひそ……\n' + (w.kind === 'line' ? '' : '💡 ') + w.text) + '</div>'); if (msgEl.scrollWidth > msgEl.clientWidth + 1) bad.push(tid + '#' + sd + ' せりふ');
          if (w.kind === 'line') q.whisper = w.text; else q.hintShown = true;
          q.fig = null; showMsg(qHTML(q, '')); const el = msgEl.querySelector('.qh'); if (!el || el.scrollWidth > el.clientWidth + 1) bad.push(tid + '#' + sd + ' 問題の 下');
        } });
        window.__lines = { n: n, bad: bad }; return;
      }
      const out = [], says = []; let plan = '', full = '', rnd = null, seen = [];
      autoAnswer = function (q) { const c = plan[0] || 'o'; plan = plan.slice(1); seen.push({ t: q.type, line: q.whisper || null, hint: !!q.hintShown, shown: q.whisper ? qHTML(q, '').indexOf('class="qh qw"') >= 0 : null }); return { judge: judgeAny(q, c === 'x' ? wrongInput(q) : correctInput(q)) }; };
      let last = '';
      setInterval(function () {
        if (!modal) return;
        const m = msgEl.querySelector('.mt'); if (m && m.textContent !== last) { last = m.textContent; says.push(last); }
        if (modal.A) modal.A();
      }, a[1] === 'show' ? 2000 : 5);
      const play = async function (name, eid, p, o) {
        o = o || {}; const E = o.E || course.enemies[eid];
        S.otomo = OTOMO.clean(null); if (o.mate) OTOMO.add(course, S, o.mate);
        S.job = 'warrior'; S.lv = o.lv || Math.min(E.level + 1, rules.levelCap(course, S.flags) - 3); S.hp = o.hp || maxHp(); S.xp = 0; S.combo = 0; S.items.charm = 0; S.dun = null; S.pos = Object.assign({}, course.start);
        S.revenge = o.revenge || null; loadMap(); plan = full = p; says.length = 0; last = ''; seen = [];
        const real = Math.random; if (o.join !== undefined) { S.otomo.wins[eid] = o.join; if (o.first !== undefined) S.otomo.first = o.first; }
        const pr = battle(eid, o.E); if (o.charm) bt.charm = true;
        const result = await pr; Math.random = real;
        const r = { name: name, eid: eid, mate: o.mate || null, result: result, says: says.slice(), seen: seen, hp: S.hp, max: maxHp(), lv: S.lv, dmg: Math.max(1, Math.round(rules.enemyDamage(E, S.lv))), half: Math.max(1, Math.round(rules.enemyDamage(E, S.lv) * 0.5)), otomo: JSON.parse(JSON.stringify(S.otomo)) };
        out.push(r); return r;
      };
      busy = true;
      try {
        const L = OTOMO.list(course), of = function (k) { return L.filter(function (id) { return course.otomo[id] === k; }); }, boss = bossIds(course)[0], B = L.filter(function (id) { return course.enemies[id].level > 1; })[0];
        if (a[1] === 'show') { await play('show', a[2] || B, a[3] || 'xo', { mate: params.get('otomo') || null, join: 99, first: 9 }); return; }
        const lv = course.enemies[boss].level + 5;
        out.push({ boss: boss, hiso: of('hiso')[0], tate: of('tate')[0], teate: of('teate')[0] });
        await play('ひそひそ', boss, 'xoxo', { mate: of('hiso')[0], lv: lv });
        await play('たて', boss, 'xoxo', { mate: of('tate')[0], lv: lv });
        await play('たてと 札', boss, 'xoxo', { mate: of('tate')[0], lv: lv, charm: true });
        await play('てあて', boss, 'xoxo', { mate: of('teate')[0], lv: lv });
        await play('まんたん', boss, 'ooo', { mate: of('teate')[0], lv: lv });
        await play('持ちこし', boss, 'o', { mate: of('hiso')[0], lv: lv, revenge: { t: typeId(course.enemies[boss].types[0]), s: 'x' } });
        for (const k of ['hiso', 'tate', 'teate']) await play('特訓 ' + k, '#train', 'xoxo', { mate: of(k)[0], lv: 10, E: { name: '特訓の まと', sprite: '#train', level: 10, hp: SHOP_RULES.trainHp, atk: 1, xp: 1, training: true, types: [typeId(course.enemies[boss].types[0])] } });
        await play('仲間になる', L[0], 'o', { join: 99, first: 9 });
        await play('もう 図鑑に いる', L[0], 'o', { mate: L[0] });
        await play('ボスは ならない', boss, 'o', { lv: lv, first: 9, join: 99 });
        /* マップ: 1歩ずつ 歩いて、おともが いつも 主人公の となり(1つ前の マス)に いて、道を ふさがない */
        const walk = { steps: 0, prev: 0, back: 0 }; S.otomo = OTOMO.clean(null); OTOMO.add(course, S, L[0]); S.pos = Object.assign({}, course.start); loadMap(); busy = false;
        const step = async function (d) { const x = P.x, y = P.y; input.dir = d; for (let k = 0; k < 60 && !(P.moving); k++) updateMap(16); input.dir = null; for (let k = 0; k < 60 && P.moving; k++) updateMap(16); if (P.x === x && P.y === y) return false; walk.steps++; if (FO.x === x && FO.y === y) walk.prev++; return true; };
        for (const d of ['left', 'right', 'up', 'down', 'left', 'right', 'down', 'up']) {
          const c = cur.cell(P.x + DV[d][0], P.y + DV[d][1]); if (!c || c.solid || c.event || c.k) continue;
          if (await step(d) && !busy) { const x = FO.x, y = FO.y, bk = { up: 'down', down: 'up', left: 'right', right: 'left' }[d]; if (await step(bk) && P.x === x && P.y === y) walk.back++; }
        }
        busy = true; loadMap(); walk.keep = Math.abs(FO.x - P.x) + Math.abs(FO.y - P.y); out.push({ walk: walk });
        /* ことばで 再開 */
        const pw = pwEncode(course, S), pr = passwordInput(); $('pwi').value = pw; $('okb').click(); const st = await pr;
        out.push({ word: pw.length, cur: st.otomo.cur, dex: Object.keys(st.otomo.dex), want: L[0] });
        /* メニュー → おとも図鑑 → 入れかえ */
        autoAnswer = null; const om = openMenu(), bs = Array.from(chEl.querySelectorAll('.ch')), names = bs.map(function (b) { return b.textContent; });
        out.push({ menu: names }); ovEl.scrollTop = 0; void om;
      } catch (e) { out.push({ error: String(e.stack || e) }); }
      window.__otomo = { done: true, res: out };
      ov('<div style="font-size:11px;line-height:1.6;font-weight:normal;word-break:break-all">おともの 検査<br>' + out.map(function (r) { return escH(JSON.stringify(r)); }).join('<br>') + '</div>');
    }
    else if (a[0] === 'otehon') {             // お手本: otehon:型ID(お手本 → 練習。戦闘と 同じ)/ otehon:型ID:番号(タップ 何回目かの 画面で 止める)/ otehon(メニューの 一覧)
      busy = true;
      if (!OTEHON.get(course, a[1])) { OTEHON.list(course).forEach(function (t) { S.flags[OTEHON.key(t)] = 1; }); await otehonScreen(); busy = false; return; }
      const E = course.enemies[Object.keys(course.enemies).find(function (id) { return course.enemies[id].types.some(function (r) { return typeId(r) === a[1]; }); })];
      bt = { E: E, name: E.name, hp: 10, max: 10, hints: 1, turn: 1, phase: 1, spr: enemyCanvas(E), blink: 0, bg: THEMES.cave.bg, rat: !!E.boss }; mode = 'battle'; setStage('battle'); enameUpdate();
      if (a[2] !== undefined) { otehonPlay(a[1], { at: parseInt(a[2], 10) }); return; }
      do { showMsg(''); await otehonFirst(a[1], buildQuestion(course, a[1], makeRng(Math.floor(Math.random() * 4294967296))), bt.rat); } while (await choose(['もう一度 見る', 'とじる'], { cols: 2, prompt: '(確認用の 画面。セーブは しません)' }) === 0);
      showMsg(''); busy = false;
    }
    else if (a[0] === 'sprites') {
      const list = [];
      JOBS.forEach(function (j) { list.push(heroCanvas(j.id, 0)); list.push(heroCanvas(j.id, 1)); });
      Object.keys(course.enemies).forEach(function (id) { list.push(enemyCanvas(course.enemies[id])); if (course.enemies[id].phase2) list.push(enemyCanvas(course.enemies[id], true)); });
      Object.keys(TILES).forEach(function (n) { list.push(tileCanvas(n, THEMES.cave)); });
      ov('<div style="background:#3a6;padding:4px">' + list.map(function (c) { return '<canvas width="' + c.width * 3 + '" height="' + c.height * 3 + '" style="margin:2px;image-rendering:pixelated"></canvas>'; }).join('') + '</div>');
      Array.from(ovEl.querySelectorAll('canvas')).forEach(function (c, i) { drawTo(c, list[i]); });
    } else if (a[0] === 'battle') {
      /* tests/unrat.js が 見る 今の ようす(入れ直しで 何も 変わらないことを 調べる) */
      window.__battle = function () { return JSON.stringify({ hp: S.hp, lv: S.lv, xp: S.xp, gold: S.gold, combo: S.combo, stats: S.stats, review: S.review, revenge: S.revenge, items: S.items, foe: bt && bt.hp, turn: bt && bt.turn, rights: bt && bt.rights, hints: bt && bt.hints, retry: bt && !!bt.retry }); };
      const zn = Object.keys(course.zones).filter(function (z) { return course.zones[z].enemies.indexOf(a[1]) >= 0; })[0];
      busy = true; await battle(a[1], null, { bg: zn && course.zones[zn].bg }); busy = false; }
    else if (a[0] === 'ask' || a[0] === 'explain') {
      const eid = Object.keys(course.enemies).find(function (id) { const x = course.enemies[id]; return x.types.concat(x.phase2 ? x.phase2.types : []).some(function (r) { return typeId(r) === a[1]; }); });
      const E = course.enemies[eid];
      bt = { E: E, name: E.name, hp: 10, max: 10, hints: 1, turn: 1, phase: 1, spr: enemyCanvas(E), blink: 0, bg: THEMES.cave.bg, rat: params.has('rat') ? params.get('rat') === '1' : !!E.boss };      // &rat=1|0: 有理化が いる 所・いらない 所の 見え方
      mode = 'battle'; setStage('battle'); enameUpdate();
      const op = params.get('opt');                       // &opt=paper・&opt=boss など: 敵の 型の opt つきの 問題({ type: …, opt: { paper: 1 } })
      let q = buildQuestion(course, op ? { type: a[1], opt: { [op]: 1 } } : a[1], makeRng(parseInt(a[2] || '1', 10)));
      if (params.get('figchoice') === '1' && q.plot) q = asFigChoice(q, makeRng(7)) || q;
      q.hintShown = true;
      if (a[0] === 'ask') { askAnswer(q, bt, q.answers); if (q.input !== 'form' && params.get('fill') !== '0') modal.dev.fill(); if (params.get('zoom') === '1' && msgEl.querySelector('.qfig')) msgEl.querySelector('.qfig').click(); if (params.get('card') === '1') openCard(q.type); }
      else { showExplain(q, { mistake: params.get('mk') === '0' ? null : q.mistakes[0], rat: bt.rat }); if (params.get('card') === '1') openCard(q.type); }      // 解説: 1つ目の 誤答の ひとことを 出す(&mk=0 で 出さない)。&card=1 で 公式カードを 開いた状態
    } else if (a[0] === 'fit') {
      /* 入力画面の 置き場所の検査: 全部の型(図・選ぶ・並べ替え・不等式・かく図・表・空欄)を 出して(ヒントも 表示)、答えの部分と キーが 画面の中に あるかを 測る。
         結果は 画面と window.__fit に 出す(tests/layout.js が 読む)。&debug=fit:型ID で 1つの型だけ、&n= で 種の数 */
      const res = [], refs = allRefs(course).filter(function (r) { return !a[1] || typeId(r) === a[1]; }), ids = a[1] ? [a[1]] : Object.keys(course.types), seeds = parseInt(params.get('n') || '3', 10);
      busy = true;
      for (const rf of refs) {                                // opt つきの 型(ボス・計算用紙の 問題)も 測る
        const tid = typeId(rf);
        const eid = Object.keys(course.enemies).find(function (id) { return course.enemies[id].types.concat(course.enemies[id].phase2 ? course.enemies[id].phase2.types : []).some(function (r) { return typeId(r) === tid; }); });
        const E = course.enemies[eid] || course.enemies[Object.keys(course.enemies)[0]];
        for (let sd = 1; sd <= seeds; sd++) {
          const list = [];
          try {
            const q = buildQuestion(course, rf, makeRng(sd * 131 + 7)); list.push(q);
            if (q.plot) { const q2 = asFigChoice(buildQuestion(course, rf, makeRng(sd * 131 + 7)), makeRng(sd)); if (q2) { q2.figChoice = true; list.push(q2); } }
          } catch (e) { res.push({ type: HEAVY.key(rf), seed: sd, input: '?', bad: ['問題が 作れない: ' + e.message], m: {} }); continue; }
          for (const q of list) {
            bt ={ E: E, name: E.name, hp: 10, max: 10, hints: 1, turn: 1, phase: 1, spr: enemyCanvas(E), blink: 0, bg: THEMES.cave.bg };
            mode = 'battle'; setStage('battle'); enameUpdate();
            q.hintShown = true;
            const pr = askAnswer(q, bt, q.answers); if (q.input !== 'form') modal.dev.fill();
            await wait(0);
            const r = M.layoutCheck(document);
            res.push({ type: HEAVY.key(rf), seed: sd, input: (q.input || 'form') + (q.figChoice ? '(図の4択)' : '') + (q.fig ? '+図' : ''), bad: r.bad, m: r.m });
            modal.key({ key: 'Escape' }); await pr;
          }
        }
      }
      res.push.apply(res, await checkCards(ids));             // 公式カード(KaTeX)も 同じ画面の大きさで 測る
      const ng = res.filter(function (r) { return r.bad.length; });
      window.__fit = { done: true, w: innerWidth, h: innerHeight, res: res };
      ov('<div style="font-size:11px;line-height:1.5;font-weight:normal;word-break:break-all">画面 ' + innerWidth + '×' + innerHeight + ' / 調べた問題 ' + res.length + ' / 問題あり ' + ng.length + '<br>' +
        res.map(function (r) { return escH(r.type + '#' + r.seed + ' ' + r.input + (r.input === 'card' ? ' カードの高さ' + r.m.card + 'px' : ' 問題文' + r.m.top + 'px 答え' + r.m.ans + 'px 図' + r.m.fig + 'px') + (r.m.scroll ? ' (問題文スクロール)' : '') + (r.bad.length ? ' ✗ ' + r.bad.join(' / ') : ' ✓')); }).join('<br>') + '</div>');
    } else if (a[0] === 'dun') {
      S.dun = { id: a[1], floor: parseInt(a[2] || '0', 10), seed: 12345, opened: {}, ret: course.start, x: 0, y: 0 };
      S.dun.met = { [S.dun.floor]: parseInt(params.get('met') || '0', 10) };          // &met= で この階で もう 出会った 敵の数
      cur = dungeonMap(); setPos(cur.floor.start.x, cur.floor.start.y); placeFollower(true); foesShow(); playBgmFor();      // 音を オンに したとき、ダンジョンの 曲が 鳴るように
    } else if (a[0] === 'world') {            // はじめのマップの出口の先(外の世界)へ
      const lg = Object.assign({}, M.BASE_LEGEND, course.legend || {}, course.maps[course.start.map].legend || {});
      const ex = Object.keys(lg).map(function (k) { return lg[k].event; }).filter(function (e) { return e && e.type === 'map'; })[0];
      if (ex) { S.pos = { map: ex.map, x: ex.x, y: ex.y }; loadMap(); }
    }
    else if (a[0] === 'status') { S.flags['boss:' + bossIds(course)[0]] = 1; S.titles = [course.titles.special[0].id]; S.title = S.titles[0]; statusScreen(); }
    else if (a[0] === 'create') createScreen({}, false);
    else if (a[0] === 'auto') {
      /* 自動プレイで 戦闘の流れを ひととおり動かし、結果を画面に出す(動作確認用) */
      const log = []; let wrongMode = 0;
      window.addEventListener('error', function (e) { log.push('ERROR ' + e.message); });
      window.addEventListener('unhandledrejection', function (e) { log.push('REJECT ' + (e.reason && e.reason.stack || e.reason)); });
      autoAnswer = function (q) {
        const wrong = wrongMode === 1 || (wrongMode === 2 && Math.random() < 0.5);
        return { judge: judgeAny(q, wrong ? wrongInput(q) : correctInput(q)) };
      };
      setInterval(function () { if (modal && modal.A) modal.A(); }, 5);
      /* どのコースでも動くように、行き先・敵・ダンジョンは コースのデータから 探す */
      const bosses = bossIds(course), firstDun = Object.keys(course.dungeons).filter(function (d) { return !course.dungeons[d].need; })[0];
      try {
        /* 画面の更新回数で待つ(ヘッドレスでは 時間の進み方が ちがうため) */
        const frames = function (n, until) { return new Promise(function (res) { (function f() { updateMap(16); if (--n <= 0 || (until && until())) res(n); else setTimeout(f, 1); })(); }); };
        const idle = function () { return !route && !P.moving && !busy; };
        let far = null, npc = null, wall = null, fd = -1;
        const dist = {}, queue = [[P.x, P.y]]; dist[P.x + ',' + P.y] = 0;
        for (let k = 0; k < queue.length; k++) {
          const x = queue[k][0], y = queue[k][1], d0 = dist[x + ',' + y], c0 = cur.cell(x, y);
          if (d0 > fd && !c0.event) { fd = d0; far = { x: x, y: y }; }
          if (k > 0 && c0.event) continue;
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (dv) {
            const nx = x + dv[0], ny = y + dv[1], c = cur.cell(nx, ny); if (!c) return;
            if (c.solid) { if (c.event && c.event.type === 'talk') npc = npc || { x: nx, y: ny }; else if (!c.event) wall = wall || { x: nx, y: ny }; return; }
            if (dist[nx + ',' + ny] === undefined) { dist[nx + ',' + ny] = d0 + 1; queue.push([nx, ny]); }
          });
        }
        let moved = 0; const from = P.x + ',' + P.y;
        tapTile(far.x, far.y); const mark = JSON.stringify(route && route.mark), steps = route.path.length;
        await frames(4000, function () { moved++; return idle(); });
        log.push('タップ移動 (' + from + ')→(' + far.x + ',' + far.y + '): ' + steps + '歩 印=' + mark + ' → 着いた位置 ' + P.x + ',' + P.y + ' / 1歩あたり ' + Math.round(moved * 16 / steps) + 'ms(設定 ' + MOVE_MS + ')');
        if (npc) {
          tapTile(course.start.x, course.start.y); await frames(40); const mid = P.x + ',' + P.y; tapTile(npc.x, npc.y);
          await frames(8000, function () { return idle() && Math.abs(P.x - npc.x) + Math.abs(P.y - npc.y) === 1; });
          log.push('途中(' + mid + ')で行き先変更 → 町の人(' + npc.x + ',' + npc.y + ')をタップ: 位置 ' + P.x + ',' + P.y + ' 向き=' + P.dir + ' となり=' + (Math.abs(P.x - npc.x) + Math.abs(P.y - npc.y) === 1));
        }
        if (wall) { tapTile(wall.x, wall.y); await frames(6000, idle); log.push('通れないマス(' + wall.x + ',' + wall.y + ')をタップ → いちばん近いマスへ: ' + P.x + ',' + P.y + ' 通れる=' + !cur.cell(P.x, P.y).solid); }
        S.pos = Object.assign({}, course.start); loadMap();
      } catch (e) { log.push('EXCEPTION ' + (e.stack || e)); }
      busy = true;
      try {
        for (const bid of bosses) {
          const B = course.enemies[bid];
          S.lv = B.level + 2; S.hp = maxHp(); wrongMode = 0;
          log.push('ボス ' + bid + ' Lv' + S.lv + ' 全問正解 → ' + await battle(bid) + ' / Lv' + S.lv + ' flag=' + S.flags['boss:' + bid] + (B.phase2 ? '(変身あり)' : '') + ' 上限Lv=' + rules.levelCap(course, S.flags));
        }
        log.push('称号=' + S.titles.join(',') + ' 最大コンボ=' + S.stats.maxCombo);
        wrongMode = 1; S.lv = Math.max(1, course.enemies[bosses[0]].level - 3); S.hp = maxHp(); S.gold = 100;
        if (firstDun) S.dun = { id: firstDun, floor: 0, seed: 5, opened: {}, ret: course.start, x: 3, y: 3 };
        log.push('ボス ' + bosses[0] + ' Lv' + S.lv + ' 全問不正解 → ' + await battle(bosses[0]) + ' / gold=' + S.gold + ' hp=' + S.hp + ' dun=' + S.dun + ' pos=' + JSON.stringify(S.pos) + ' mistakes=' + JSON.stringify(S.stats.mistakes));
        wrongMode = 2; const zr = [];
        for (const e of Object.keys(course.enemies)) { if (course.enemies[e].boss) continue; S.lv = course.enemies[e].level + 2; S.hp = maxHp(); zr.push(e + ':' + await battle(e)); }
        log.push('ザコ ' + zr.length + ' 体(正解と不正解を まぜる)→ ' + zr.join(' '));
        /* まちがえた 次の問題は 同じ型で 数字を 変えて もう一度 */
        const multi = Object.keys(course.enemies).filter(function (e) { const E2 = course.enemies[e]; return !E2.boss && E2.types.length > 1; })[0];
        if (multi) {
          const asked = [], a0 = autoAnswer; let nth = 0;
          autoAnswer = function (q) { asked.push({ t: q.type, s: qSig(q) }); return { judge: judgeAny(q, nth++ === 0 ? wrongInput(q) : correctInput(q)) }; };
          S.lv = course.enemies[multi].level + 2; S.hp = maxHp(); S.revenge = null; await battle(multi); autoAnswer = a0;
          log.push('まちがえた 次の問題(' + multi + ')→ 同じ型=' + (asked.length > 1 && asked[0].t === asked[1].t) + ' 数字が ちがう=' + (asked.length > 1 && asked[0].s !== asked[1].s) + '(' + asked.map(function (x) { return x.t; }).join(' → ') + ')');
        }
        /* 本物の入力画面で、全部の型の正解を 入力して 決定する(入力画面が止まらないかの確認) */
        const auto0 = autoAnswer; autoAnswer = null; let uiOk = 0; const uiNg = [], byKind = {};
        for (const rf of allRefs(course)) {
          const tid = HEAVY.key(rf);
          for (let sd = 1; sd <= 12; sd++) {
            try {
              const q = buildQuestion(course, rf, makeRng(sd * 977 + 5)), pr = askAnswer(q, { hints: 1 });
              const ci = correctInput(q);
              const clickAt = function (fx, fy) {            // かく図の上を 実際に クリック(図の座標 → 画面の位置)
                const sv = msgEl.querySelector('.draw svg'), r = sv.getBoundingClientRect(), vb = sv.viewBox.baseVal;
                sv.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + fx / vb.width * r.width, clientY: r.top + fy / vb.height * r.height }));
              };
              if (q.plot && q.plot.type === 'boxplot') ci.forEach(function (v, i) { msgEl.querySelectorAll('.bf')[i].click(); clickAt(boxX(q.plot, v), 40); });
              else if (q.plot && q.plot.type === 'hist') ci.forEach(function (v, i) { const ps = histPos(q.plot, i, v); clickAt(ps[0], ps[1]); });
              else if (q.plot) ci.forEach(function (pt) { const ps = scPos(q.plot, pt[0], pt[1]); clickAt(ps[0], ps[1]); });
              else if (q.input === 'choice') ci.forEach(function (i) { msgEl.querySelectorAll('.opt')[i].click(); });                        // 画面の選択肢を 実際に クリック
              else if (q.input === 'order') ci.forEach(function (i) { msgEl.querySelectorAll('.opt')[q.orderShow.indexOf(i)].click(); });
              else {
                if (q.input === 'ineq') { msgEl.querySelector('.shape[data-s="' + ci.kind + '"]').click(); if (ci.eq) modal.key({ key: 'e' }); }
                (q.input === 'ineq' ? ci.raws : ci).forEach(function (raw, bi) {
                  if (bi) modal.key({ key: 'Tab' });
                  Array.from(raw).forEach(function (chr) { if (chr !== '(' && chr !== ')') modal.key({ key: chr === '√' ? 'r' : chr === 'π' ? 'p' : chr }); });
                });
              }
              modal.key({ key: 'h' }); modal.key({ key: 'Enter' });
              const r = await Promise.race([pr, wait(200).then(function () { return null; })]);
              if (r && r.judge.result === 'correct') { uiOk++; byKind[q.input] = (byKind[q.input] || 0) + 1; } else { uiNg.push(tid + '#' + sd); if (modal && modal.key) modal.key({ key: 'Escape' }); }
            } catch (e) { uiNg.push(tid + '#' + sd + '(' + e.message + ')'); recover(false); mode = 'map'; }
          }
        }
        /* 図をかく問題を「図を選ぶ4択」にしたときも、画面で 正解を えらべるか */
        let fcOk = 0, fcNg = 0;
        for (const tid of Object.keys(course.types)) {
          for (let sd = 1; sd <= 6; sd++) {
            const q0 = buildQuestion(course, tid, makeRng(sd * 31 + 2)); if (!q0.plot) break;
            const q2 = asFigChoice(q0, makeRng(sd)); if (!q2 || checkQuestion(q2)) { fcNg++; continue; }
            const pr = askAnswer(q2, { hints: 1 }); msgEl.querySelectorAll('.opt')[correctInput(q2)[0]].click(); modal.key({ key: 'Enter' });
            const r = await Promise.race([pr, wait(200).then(function () { return null; })]);
            if (r && r.judge.result === 'correct') fcOk++; else { fcNg++; if (modal && modal.key) modal.key({ key: 'Escape' }); }
          }
        }
        if (fcOk + fcNg) log.push('図をかく問題 → 図を選ぶ4択: 正解 ' + fcOk + ' 問 / 失敗 ' + fcNg);
        /* 図の拡大: 図をタップ → 大きく表示 → もう一度タップで もどる */
        const figType = Object.keys(course.types).filter(function (t) { return buildQuestion(course, t, makeRng(3)).fig; })[0];
        if (figType) {
          const pr = askAnswer(buildQuestion(course, figType, makeRng(3)), { hints: 1 });
          msgEl.querySelector('.qfig').click(); const opened = zoomEl.className === 'on' && !!zoomEl.querySelector('svg');
          zoomEl.click(); const closed = zoomEl.className === '' && !zoomEl.querySelector('svg'), still = !!msgEl.querySelector('.qfig svg') && !!modal;
          modal.key({ key: 'Escape' }); await pr;
          log.push('図の拡大(' + figType + '): タップで 開く=' + opened + ' もう一度タップで とじる=' + closed + ' 入力画面は そのまま=' + still);
        }
        /* 解説の「ポイント」欄と 1.5秒(自動プレイの 戦闘の外なので 本物と 同じ 待ち時間) */
        const exType = Object.keys(course.types)[0], qx = buildQuestion(course, exType, makeRng(5)), t0 = Date.now();
        const pex = showExplain(qx, { mistake: qx.mistakes[0] });
        const point = !!msgEl.querySelector('.expt .eph'), early = (modal.A(), !!modal);          // すぐ タップしても 閉じない
        await pex;
        log.push('解説(' + exType + '): ポイント欄=' + point + ' すぐの タップでは 閉じない=' + early + ' 閉じるまで ' + (Date.now() - t0) + 'ms(' + EXPLAIN_MIN_MS + 'ms 以上)');
        /* 公式カード: 入力画面の 📖 キー → 開く → タップで とじる。解説の ボタンからも 開く */
        const cardType = Object.keys(course.types).filter(function (t) { return CARDS[t]; })[0];
        if (cardType) {
          for (let i = 0; i < 100 && !katexLib(); i++) await wait(100);
          const pr = askAnswer(buildQuestion(course, cardType, makeRng(4)), { hints: 1 });
          const hasKey = !!keysEl.querySelector('[data-k="card"]'); modal.key({ key: 'c' });
          const opened = cardEl.className === 'on' && cardEl.querySelectorAll('.cd').length > 0;
          const tex = !!cardEl.querySelector('.katex') && !cardEl.querySelector('.katex-error'); cardEl.click();
          const closed = cardEl.className === '', still = !!modal && !!msgEl.querySelector('.qans');
          modal.key({ key: 'Escape' }); await pr;
          const qc = buildQuestion(course, cardType, makeRng(6)), pc = showExplain(qc, { mistake: qc.mistakes[0] });
          const btn = msgEl.querySelector('.cardbtn'); if (btn) btn.click();
          const opened2 = cardEl.className === 'on'; modal.A(); const kept = !!modal; cardEl.click(); await pc;
          log.push('公式カード(' + cardType + ' → ' + CARDS[cardType].join(',') + '): 📖キー=' + hasKey + ' 開く=' + opened + ' KaTeX=' + tex + ' タップで とじる=' + closed + ' 入力画面は そのまま=' + still +
            ' / 解説の ボタンで 開く=' + opened2 + ' カードの 上の タップで 解説は 閉じない=' + kept);
          const noCard = Object.keys(course.types).filter(function (t) { return !CARDS[t]; });
          log.push('公式カードの ない型 ' + noCard.length + ' 個' + (noCard.length ? '(' + noCard.join(',') + ')' : ''));
        } else log.push('公式カード: このコースには まだ ない');
        /* 公式の巻物: カードの ある 巻物は カード(上に 📜 巻物の名前)、とじると もどる。ない 巻物・plain は 巻物の 文 */
        if ((course.scrolls || []).length) {
          for (let i = 0; i < 100 && !katexLib(); i++) await wait(100);
          const sr = [];
          for (const s of course.scrolls) {
            let done = false; const pr = readScroll(s).then(function () { done = true; });
            const asCard = cardEl.className === 'on', lab = asCard && cardEl.querySelector('.csl') && cardEl.querySelector('.csl').textContent.indexOf(s.name) >= 0;
            const nm = asCard && cardEl.querySelector('.cd h3') ? cardEl.querySelector('.cd h3').textContent : '';
            const tx = asCard && !!cardEl.querySelector('.katex') && !cardEl.querySelector('.katex-error');
            if (asCard) cardEl.click(); else { const b = $('clb'); if (b) ovEl.onclick({ target: b }); }
            await pr;
            sr.push(s.id + (asCard ? '→カード「' + nm.replace('📖 ', '') + '」 見出し=' + lab + ' KaTeX=' + tx : '→巻物の文') + ' とじる=' + done);
          }
          const s0 = course.scrolls[0], pp = readScroll(s0, true), plainOk = ovEl.className === 'on' && !!ovEl.querySelector('.crt .sl') && cardEl.className !== 'on';
          ovEl.onclick({ target: $('clb') }); await pp;
          log.push('公式の巻物: ' + sr.join(' / ') + ' / KaTeX なしでは 巻物の文=' + plainOk);
        }
        autoAnswer = auto0;
        log.push('入力画面で 全型の正解を 入力 → 正解 ' + uiOk + ' 問 ' + JSON.stringify(byKind) + ' / 失敗 ' + (uiNg.length ? uiNg.join(', ') : 'なし'));
        S.dun = { id: 'nai', floor: 9, seed: 1, opened: null, x: -5, y: 99 }; loadMap(); log.push('こわれた再開データ(ない ダンジョン)→ dun=' + S.dun + ' map=' + S.pos.map);
        if (firstDun) {
          const nf = course.dungeons[firstDun].floors.length;
          S.dun = { id: firstDun, floor: 0, seed: 77, opened: {}, x: 0, y: 0, ret: course.start }; loadMap(); log.push('こわれた再開データ(壁の中)→ 階段へ ' + P.x + ',' + P.y + ' = ' + JSON.stringify(cur.floor.start)); S.dun = null; loadMap();
          wrongMode = 0; await enterDungeon(firstDun, course.start); log.push(firstDun + ' に入る → floor=' + (S.dun && S.dun.floor) + ' 位置=' + P.x + ',' + P.y);
          for (let fl = 1; fl <= nf; fl++) await gotoFloor(fl, 'start');
          log.push('ボス部屋 isBoss=' + cur.isBoss + ' 奥のマス=' + (cur.cell(6, 1).k || 'かべ'));
          await openChest();
        }
        /* にがて特訓: まちがえた型で「特訓の まと」と戦う。反撃なし・ゴールドなし */
        S.stats.types = {}; Object.keys(course.types).slice(0, 3).forEach(function (t) { S.stats.types[t] = [0, 2]; });
        const wt = weakTypes(), g0 = S.gold, h0 = S.hp, x0 = S.xp + S.lv * 1000;
        wrongMode = 2; const tr = await battle('#train', { name: '特訓の まと', sprite: '#train', level: S.lv, hp: SHOP_RULES.trainHp, atk: 1, xp: rules.xpOf({ level: S.lv, hp: 1 }), training: true, types: wt });
        log.push('にがて特訓(' + wt.join(',') + ')正解と不正解を まぜる → ' + tr + ' / ゴールド ' + g0 + '→' + S.gold + '(変わらない=' + (g0 === S.gold) + ') HP ' + h0 + '→' + S.hp + '(へらない=' + (S.hp >= h0) + ') 経験値ふえた=' + (S.xp + S.lv * 1000 > x0 || S.lv >= rules.levelCap(course, S.flags)));
        S.scrolls = {}; (course.scrolls || []).forEach(function (s, i) { if (i % 2 === 0) S.scrolls[s.id] = 1; }); S.color = 3; S.items.book = 2; S.items.charm = 1;
        const pw2 = pwEncode(course, S), o2 = pwDecode(course, pw2);
        log.push('記録のことば(巻物・服の色・道具つき)' + pw2.length + '文字 → 巻物 ' + (o2 && o2.scrolls.join(',')) + ' 服の色 ' + (o2 && o2.color) + ' 書 ' + (o2 && o2.book) + ' 札 ' + (o2 && o2.charm));
        await inn(); await church(); log.push('宿屋・教会 OK hp=' + S.hp);
        const st = pwDecode(course, pwEncode(course, S)); log.push('記録のことば → ' + (st && st.name + ' Lv' + st.lv));
        log.push('review=' + S.review.join(',') + ' / 完了');
      } catch (e) { log.push('EXCEPTION ' + (e.stack || e)); }
      ov('<div style="font-size:11px;line-height:1.5;font-weight:normal;word-break:break-all">' + log.map(escH).join('<br>') + '</div>');
    }
    else if (a[0] === 'say') say('ソラは レベル6に 上がった!\nsin 75° = {√6 + √2/4}、2^{-3} = {1/8}、[3]√{27} = 3');
  }
  requestAnimationFrame(frame);
  (DEV ? debugMain() : main()).catch(function (e) { console.error(e); });
};

/* 入力画面の 置き場所の検査(開発用 &debug=fit と tests/layout.js が 使う)。
   答えの部分(.qans)と キーが 画面の中に 入りきっているか、問題文の部分が 残っているかを 調べる。bad が 空なら 合格 */
M.layoutCheck = function (doc) {
  doc = doc || document;
  const win = doc.defaultView, vh = win.innerHeight, vw = win.innerWidth, bad = [], E = 1;
  const msg = doc.getElementById('msg'), keys = doc.getElementById('keys'), qt = msg && msg.querySelector('.qtop'), qa = msg && msg.querySelector('.qans');
  if (!msg || !keys || !qt || !qa) return { bad: ['入力画面が ない'], m: {} };
  const R = function (el) { return el.getBoundingClientRect(); };
  const mr = R(msg), ar = R(qa), kr = R(keys), tr = R(qt), px = function (v) { return Math.round(v); };
  if (!keys.classList.contains('on') || kr.height <= 0) bad.push('キーが 出ていない');
  else if (kr.top < -E || kr.bottom > vh + E) bad.push('キーが 画面の外(' + px(kr.top) + '〜' + px(kr.bottom) + 'px / 画面の高さ ' + vh + ')');
  if (ar.top < mr.top - E || ar.bottom > mr.bottom + E || ar.bottom > vh + E) bad.push('答えの部分が 枠の外(' + px(ar.top) + '〜' + px(ar.bottom) + 'px)');
  if (qa.classList.contains('scroll') || qa.scrollHeight > qa.clientHeight + 2) bad.push('答えの部分が 入りきらない(高さ ' + qa.scrollHeight + 'px に 対して ' + qa.clientHeight + 'px)');
  if (kr.height > 0 && ar.bottom > kr.top + E) bad.push('答えの部分と キーが 重なる');
  ['.qf', '.opts', '.shapes', '.seq', '.draw', '.bfields', '.qtbl'].forEach(function (sel) {
    Array.from(qa.querySelectorAll(sel)).forEach(function (el) { const r = R(el); if (r.top < ar.top - E || r.bottom > ar.bottom + E) bad.push(sel + ' が 見えない'); });
  });
  if (tr.height < 40) bad.push('問題文の部分が せまい(' + px(tr.height) + 'px)');
  if (msg.scrollHeight > msg.clientHeight + 2) bad.push('枠ぜんたいが スクロールしている');
  if (doc.documentElement.scrollWidth > vw + E) bad.push('横に はみ出す');
  const fig = qt.querySelector('.qfig svg');
  return { bad: bad, m: { top: px(tr.height), ans: px(ar.height), fig: fig ? px(R(fig).height) : 0, see: !!fig && R(fig).top >= tr.top - E && R(fig).bottom <= Math.min(tr.bottom, ar.top) + E, scroll: qt.scrollHeight > qt.clientHeight + 1 } };
};

if (typeof module !== 'undefined' && module.exports) module.exports = M;
root.MathRPG = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
