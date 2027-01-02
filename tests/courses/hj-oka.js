/* ============================================================
 * 「形の丘」だけの 表と 検査。tests/check.js(と 画面の 検査)が 読む。1つで 動かすときは node tests/check.js hj-oka
 * 書き方は docs/new-course.md。どの 大地にも 同じ 検査は tests/check.js に ある
 * 答えは、画面に 出る 文字と 図の 点だけから 計算し直す(型の 中の 計算は 使わない)
 * ============================================================ */
'use strict';
const J = JSON.stringify;

/* 式の 計算。3 × √3、√{5^2 + 5^2}、2√{10}、{72/360}、25π × 4、3 - (-3) が 読める。env = { x: 3 } の ように 文字の 値を わたす。読めなければ エラー */
function calc(src, env) {
  const S = String(src).replace(/\s/g, ''); let i = 0;
  const bad = function () { throw new Error('読めない 式 ' + src); };
  const add = function () { let v = mul(); while (S[i] === '+' || S[i] === '-') { const o = S[i++], w = mul(); v = o === '+' ? v + w : v - w; } return v; };
  const mul = function () { let v = una(); while (S[i] === '×' || S[i] === '÷') { const o = S[i++], w = una(); v = o === '×' ? v * w : v / w; } return v; };
  const una = function () { if (S[i] === '-') { i++; return -una(); } let v = pow(); while (i < S.length && /[a-zπ√({]/.test(S[i])) v *= pow(); return v; };
  const pow = function () { let v = atom(); if (S[i] !== '^') return v; i++; if (!/\d/.test(S[i] || '')) bad(); return Math.pow(v, +S[i++]); };
  const atom = function () {
    const c = S[i] || '';
    if (c === '(') { i++; const v = add(); if (S[i++] !== ')') bad(); return v; }
    if (c === '{') { i++; const v = add(); if (S[i++] !== '/') bad(); const w = add(); if (S[i++] !== '}') bad(); return v / w; }
    if (c === '√') { i++; if (S[i] === '{') { i++; const v = add(); if (S[i++] !== '}') bad(); return Math.sqrt(v); } const m = /^\d/.exec(S.slice(i)); if (!m) bad(); i++; return Math.sqrt(+m[0]); }
    if (c === 'π') { i++; return Math.PI; }
    if (/[a-z]/.test(c)) { i++; if (!env || typeof env[c] !== 'number') bad(); return env[c]; }
    const m = /^\d+(\.\d+)?/.exec(S.slice(i)); if (!m) bad(); i += m[0].length; return +m[0];
  };
  const v = add(); if (i !== S.length) bad(); return v;
}
const same = function (a, b) { return typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)); };
const near = function (a, b, d) { return Math.abs(a - b) <= d; };
/* 「12 : 20 = 3 : 5」「3 × 4 = 12、5 × 4 = 20」が 正しいか */
function rowOk(s, env) { return s.split('、').every(function (p) { const l = p.split(' = '), r = l.map(function (t) { const q = t.split(' : ').map(function (u) { return calc(u, env); }); return q.length === 2 ? q[0] / q[1] : q[0]; }), w = l.map(function (t) { return / : /.test(t); }); return l.length > 1 && r.every(function (v) { return same(v, r[0]); }) && w.every(function (v) { return v === w[0]; }); }); }
const N = function (t) { return (String(t).match(/\d+(?:\.\d+)?/g) || []).map(Number); };
const gcd = function (a, b) { return b ? gcd(b, a % b) : a; };

/* ---- 図を 読む 道具 ---- */
const item = function (f, t) { return (f && f.items || []).filter(function (x) { return x.t === t; }); };
const D2 = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }, MID = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
const DEG = function (o, a, b) { const x = Math.atan2(a[1] - o[1], a[0] - o[0]) - Math.atan2(b[1] - o[1], b[0] - o[0]); let d = Math.abs(x * 180 / Math.PI) % 360; if (d > 180) d = 360 - d; return d; };
const AREA = function (P) { let s = 0; P.forEach(function (p, i) { const q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(s) / 2; };
/* 線 pq の まん中に いちばん 近い 文字 */
const labelOf = function (f, p, q) { const m = MID(p, q); return item(f, 'text').slice().sort(function (a, b) { return D2(a.p, m) - D2(b.p, m); })[0].s; };
/* 名前の ついた 点の 場所 */
const NAMES = function (f) { const o = {}; item(f, 'point').forEach(function (p) { if (p.label) o[p.label] = p.p; }); return o; };
/* 角の 印: 数字の 印は かいた 角と 同じ、x の 印は かいた 角が 答え */
function angles(f, ans) { const l = item(f, 'angle'); return l.every(function (a) { const d = DEG(a.at, a.a, a.b); if (!a.label || /^[○×]$/.test(a.label)) return true; return near(d, a.label === 'x' ? ans : N(a.label)[0], 0.3); }); }
const xOf = function (f) { return item(f, 'angle').filter(function (a) { return a.label === 'x'; })[0]; }, givenOf = function (f) { return item(f, 'angle').filter(function (a) { return /^\d/.test(a.label || ''); }).map(function (a) { return N(a.label)[0]; }).concat(item(f, 'text').filter(function (t) { return /^\d+°$/.test(t.s); }).map(function (t) { return N(t.s)[0]; })); };
/* 直角三角形・長方形の 図: 2つの 辺(l)と 斜辺(h)の 長さと 文字。k = 1 の 長さ */
function rightTri(f) {
  const P = item(f, 'poly')[0].pts, R = item(f, 'right')[0].at, r = P.filter(function (p) { return D2(p, R) < 1e-6; })[0], o = P.length === 3 ? P.filter(function (p) { return p !== r; }) : [P[(P.indexOf(r) + 1) % 4], P[(P.indexOf(r) + 3) % 4]];
  const T = [[r, o[0]], [r, o[1]], o].map(function (e) { return { d: D2(e[0], e[1]), s: labelOf(f, e[0], e[1]) }; }); if (!near(DEG(r, o[0], o[1]), 90, 0.01)) throw new Error('直角で ない');
  const v = T.map(function (t) { return /^\d/.test(t.s) ? calc(t.s.replace(/k?m$|cm$/, '')) : null; }), i = v.findIndex(function (x) { return x === null; }), ks = T.map(function (t, j) { return v[j] === null ? null : v[j] / t.d; }).filter(function (k) { return k !== null; });
  if (ks.some(function (k) { return !near(k, ks[0], ks[0] * 0.01); })) throw new Error('長さの 割合が ちがう ' + J(T)); return { leg: v[2] !== null ? 1 : 0, v: v, i: i, x: T[i].d * ks[0], n: v.filter(function (x) { return x !== null; }).length };
}
/* 分かって いる 2つの 辺から、のこりの 辺の 2乗 */
const pyth = function (R) { return R.i === 2 ? R.v[0] * R.v[0] + R.v[1] * R.v[1] : R.v[2] * R.v[2] - Math.pow(R.v[R.i ? 0 : 1], 2); };
/* 相似な 2つの 三角形: ○ × で 対応する 辺 [小さい方の 長さ, 大きい方の 長さ, 小さい方の 文字, 大きい方の 文字] */
function simTri(f) {
  const P = item(f, 'poly').map(function (p) { return p.pts; }), A = item(f, 'angle'), T = P.map(function (p) { const at = function (m) { return p.findIndex(function (q) { return A.some(function (a) { return a.label === m && D2(a.at, q) < 1e-6; }); }); }, o = at('○'), x = at('×'); return [p[o], p[x], p[3 - o - x]]; });
  if (P[0].length !== 3) throw new Error('三角形で ない'); if (D2(T[0][0], T[0][1]) > D2(T[1][0], T[1][1])) T.reverse(); const tx = item(f, 'text'), k = D2(T[1][0], T[1][1]) / D2(T[0][0], T[0][1]);
  const own = function (p, q, t) { const m = MID(p, q), l = tx.filter(function (z) { return T[t].concat([m]).length && D2(z.p, m) < 1.6 && [[0, 1], [0, 2], [1, 2]].every(function (e) { return [0, 1].every(function (u) { return D2(z.p, MID(T[u][e[0]], T[u][e[1]])) >= D2(z.p, m) - 1e-9; }); }); }); return l.length ? l[0].s : ''; };
  return { k: k, e: [[0, 1], [0, 2], [1, 2]].map(function (e) { const a = [T[0][e[0]], T[0][e[1]]], b = [T[1][e[0]], T[1][e[1]]]; if (!near(D2(b[0], b[1]) / D2(a[0], a[1]), k, 1e-6)) throw new Error('相似で ない'); return [D2(a[0], a[1]), D2(b[0], b[1]), own(a[0], a[1], 0), own(b[0], b[1], 1)]; }) };
}
const KANJI = { 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十二: 12, 十五: 15, 十八: 18, 二十: 20, 二十四: 24 };
/* 作図: どんな 線か を、意味で 分ける(2つの 点から 同じ きょり → 垂直二等分線、2つの 線から 同じ きょり・角を 半分 → 角の 二等分線、点から 線へ まっすぐ → 垂線) */
const SAKUZU = [[/2つの 家|2つの 島|2人の|2本の 木|頂点A と 頂点B|点A と 点B|線分AB の まん中/, '垂直二等分線'], [/2本の 道の 間|両がわの かべ|辺AB と 辺AC|2つの まっすぐな 線が|2つの 辺が、ぴったり|ピザ|時計/, '角の 二等分線'], [/川まで|点P を 通って|頂点A からの 高さ|海岸まで|道と 直角に|地面に まっすぐ|ちょうど ふれる/, '垂線']];
/* 証明の 文を 1つずつ 読む。3つ 等しい ことを ならべた 行 fact、条件 cond、合同 cong、さいごの 行 end */
function lineOf(s) {
  let m; if ((m = /^だから、(?:3組の (辺)|2組の 辺と その間の (角)|1組の 辺と その両端の (角))が それぞれ 等しい$/.exec(s))) return { t: 'cond', k: m[1] ? 'sss' : /^だから、2/.test(s) ? 'sas' : 'asa' };
  if ((m = /^この 条件から、△([A-Z]{3}) ≡ △([A-Z]{3})$/.exec(s))) return { t: 'cong', a: m[1], b: m[2] };
  if ((m = /^合同なら 対応する (辺|角)は 等しい。(.+)$/.exec(s))) return { t: 'end', k: m[1], s: m[2] };
  return { t: 'fact', l: s.split('、') };
}
/* 並べた 文が、前から 順に つながって いるか: 条件は 前に ならべた 等しい ことの 数と 合い、合同は すぐ 前の 条件から、さいごの 行は 前の 合同の 対応から */
function proofOk(L) {
  let fact = null, cond = null, cong = null, end = false;
  for (let i = 0; i < L.length; i++) {
    const p = lineOf(L[i]), pv = i ? lineOf(L[i - 1]).t : '';
    if (p.t === 'fact') { if (fact || i) return false; const g = p.l.filter(function (x) { return /∠/.test(x); }).length; fact = { a: g, s: p.l.length - g }; }
    else if (p.t === 'cond') { if (!fact || cond) return false; if (J(fact) !== J({ sss: { a: 0, s: 3 }, sas: { a: 1, s: 2 }, asa: { a: 2, s: 1 } }[p.k])) return false; cond = p.k; }
    else if (p.t === 'cong') { if (!cond || pv !== 'cond') return false; cong = p; }
    else { if (!cong || end) return false; const q = p.s.split(' = '), ix = function (w, T) { return w.replace('∠', '').split('').map(function (c) { return T.indexOf(c); }).sort().join(); }; if (ix(q[0], cong.a) !== ix(q[1], cong.b) || /-1/.test(ix(q[0], cong.a)) || (p.k === '角') !== /∠/.test(p.s)) return false; end = true; }
  }
  return end;
}
/* 証明の 中の「等しい」が、図の 中で 本当に 等しいか */
function proofFig(q) {
  const P = NAMES(q.fig), len = function (w) { return D2(P[w[0]], P[w[1]]); };
  const ang = function (w) { w = w.replace('∠', ''); if (w.length === 3) return DEG(P[w[1]], P[w[0]], P[w[2]]); const e = item(q.fig, 'seg').filter(function (s) { return D2(s.a, P[w]) < 1e-6 || D2(s.b, P[w]) < 1e-6; }).map(function (s) { return D2(s.a, P[w]) < 1e-6 ? s.b : s.a; }); return Math.max.apply(null, e.map(function (a) { return Math.max.apply(null, e.map(function (b) { return DEG(P[w], a, b); })); })); };
  const eq = function (s) { if (/ は 共通$/.test(s)) return true; const v = s.split(' = ').map(function (t) { return /°$/.test(t) ? N(t)[0] : /∠/.test(t) ? ang(t) : len(t); }); return v.every(function (x) { return near(x, v[0], 0.02); }); };
  const L = q.order.map(lineOf), g = L.filter(function (l) { return l.t === 'cong'; })[0], tri = [[0, 1], [1, 2], [0, 2]].every(function (e) { return near(len(g.a[e[0]] + g.a[e[1]]), len(g.b[e[0]] + g.b[e[1]]), 0.02); });
  const goal = /([A-Z∠]+ = [A-Z∠]+) を 示す/.exec(q.text)[1], end = L.filter(function (l) { return l.t === 'end'; })[0].s; return tri && end === goal && eq(goal) && L.filter(function (l) { return l.t === 'fact'; })[0].l.every(eq);
}

/* ---- 型ごとの 答えの 確かめ。t: 問題の 文、f: 図、v: 答えの 値 ---- */
const UNIT = { 'mm^2': 0.01, 'cm^2': 1, 'm^2': 10000, 'cm^3': 1, 'm^3': 1e6, L: 1000, mL: 1 };
const unitOk = function (t, f, v) { const m = /(\d+)(mm\^2|cm\^2|m\^2|cm\^3|m\^3|mL|L)(?![\w^]).*何(mm\^2|cm\^2|m\^2|cm\^3|m\^3|mL|L)/.exec(t); return !!m && same(m[1] * UNIT[m[2]] / UNIT[m[3]], v); };
/* 長方形・三角形・平行四辺形・台形: かいた 形の 広さ × (1 の 長さ)^2。長さは どれも 図と 同じ 割合 */
function areaFig(f, v) { const P = item(f, 'poly')[0].pts, h = item(f, 'seg').filter(function (s) { return s.dash; }).sort(function (a, b) { return D2(b.a, b.b) - D2(a.a, a.b); }), H = item(f, 'right')[0]; const hs = h.filter(function (s) { return near(DEG(H.at, H.a, H.b), 90, 0.01) && (D2(s.a, H.at) < 1e-6 || D2(s.b, H.at) < 1e-6) && (D2(s.a, H.a) < 1e-6 || D2(s.b, H.a) < 1e-6 || D2(s.a, H.b) < 1e-6 || D2(s.b, H.b) < 1e-6); })[0], k = N(labelOf(f, hs.a, hs.b))[0] / D2(hs.a, hs.b); return near(AREA(P) * k * k, v, 0.01) && item(f, 'text').every(function (t) { return P.some(function (p, i) { const q = P[(i + 1) % P.length]; return near(D2(p, q) * k, N(t.s)[0], 0.51); }) || near(D2(hs.a, hs.b) * k, N(t.s)[0], 0.01); }); }
const circOk = function (t, f, r) { const s = item(f, 'seg')[0], c = item(f, 'circle')[0], n = N(item(f, 'text')[0].s)[0], d = D2(s.a, s.b) / c.r; return near(d, 1, 1e-6) ? n === r : near(d, 2, 1e-6) && n === 2 * r; };
const FORM = {
  'hj-angle-tri': function (t, f, v) { return v === 180 - (/直角/.test(t) ? 90 : 0) - N(t).filter(function (n) { return n >= 10; }).reduce(function (a, b) { return a + b; }, 0) && angles(f, v) && (!/直角/.test(t) || item(f, 'right').length === 1); },
  'hj-angle-ext': function (t, f, v) { const a = +/(?:角[ABC]) は (\d+)°/.exec(t)[1], m = /外角は (\d+)°/.exec(t), n = N(t); return (m ? m[1] - a : n[0] + n[1]) === v && angles(f, v); },
  'hj-angle-parallel': function (t, f, v) { const g = givenOf(f); return g.length === 1 && (v === g[0] || v === 180 - g[0]) && angles(f, v); },
  'hj-area-tri': function (t, f, v) { const n = N(t.replace(/m\^2/g, '')); return (n.length < 2 || n[0] * n[1] / 2 === v) && areaFig(f, v); },
  'hj-area-para': function (t, f, v) { return areaFig(f, v) && item(f, 'poly')[0].pts.length === 4; },
  'hj-area-unit': unitOk, 'hj-vol-unit': unitOk,
  'hj-area-circle': function (t, f, v) { const n = N(t)[0], r = /直径/.test(t) ? n / 2 : n; return same(v, r * r * Math.PI) && circOk(t, f, r); },
  'hj-circle-len': function (t, f, v) { const n = N(t)[0], r = /直径/.test(t) ? n / 2 : n; return same(v, 2 * r * Math.PI) && circOk(t, f, r); },
  'hj-vol-prism': function (t, f, v) { const n = N(t.replace(/m\^[23]/g, '')), p = /πcm/.test(t) ? Math.PI : 1; return same(v, n.slice(0, /^底面積/.test(t) ? 2 : 3).reduce(function (a, b) { return a * b; }, p)); },
  'hj-vol-cone': function (t, f, v) { const n = N(t.replace(/m\^[23]/g, '').replace('1つの 辺', '')), p = /πcm/.test(t) ? Math.PI : 1; return same(v, (/^底面積/.test(t) ? n[0] : n[0] * n[0]) * n[1] / 3 * p); },
  'hj-poly-sum': function (t, f, v) { const m = /図の (.+?)角形/.exec(t), n = item(f, 'poly')[0].pts.length; return m ? KANJI[m[1]] === n && v === (n - 2) * 180 : v === N(t)[0] / 180 + 2; },
  /* 2027-01-02 に 足した 型。四角形: 4つの 角は かいた 図と 同じで、分かって いる 3つと 合わせて 360° */
  'hj-quad-angle': function (t, f, v) { const g = givenOf(f); return item(f, 'poly')[0].pts.length === 4 && g.length === 3 && item(f, 'angle').length === 4 && g[0] + g[1] + g[2] + v === 360 && angles(f, v) && g.indexOf(v) < 0; },
  'hj-similar-shadow': function (t, f, v) { const n = N(t); return n.length === 3 && v * n[1] === n[0] * n[2] && n[1] < n[2]; },
  'hj-similar-times': function (t, f, v) { const a = /面積が (\d+)倍に なった。1辺の 長さは 何倍/.exec(t), b = /1辺の 長さが (\d+)倍に なる .+面積は 何倍/.exec(t); return !a !== !b && (a ? v * v === +a[1] && v > 0 : v === b[1] * b[1]); },
  'hj-sector-arc': function (t, f, v) { const l = +/円周は (\d+)cm/.exec(t)[1], c = +/中心角が (\d+)°/.exec(t)[1], g = givenOf(f); return v * 360 === l * c && g.length === 1 && g[0] === c && near(fanDeg(f), c, 0.3) && angles(f, v) && item(f, 'circle').length === 1 && near(D2(item(f, 'poly')[0].pts[0], item(f, 'circle')[0].c), 0, 1e-6); },
  'hj-poly-ext': function (t, f, v) { const m = /^正(.+?)角形の 1つの (内|外)角/.exec(t), a = item(f, 'angle')[0]; return m ? near(m[2] === '外' ? 360 / KANJI[m[1]] : 180 - 360 / KANJI[m[1]], v, 1e-9) && angles(f, v) : same(360 / N(t)[1], v) && N(a.label)[0] === N(t)[1] && angles(f, v); },
  'hj-cong-side': function (t, f, v) {
    const m = /三角形([A-Z]{3}) と 三角形([A-Z]{3}) は/.exec(t), P = NAMES(f), w = /(辺|角)([A-Z]+) は 何/.exec(t), pr = [[0, 1], [1, 2], [0, 2]], d = function (T, e) { return D2(P[T[e[0]]], P[T[e[1]]]); }; if (!pr.every(function (e) { return near(d(m[1], e), d(m[2], e), 1e-6); })) return false;
    const w1 = w[2].split('').map(function (c) { return m[1][m[2].indexOf(c)]; }); if (w[1] === '辺') { const k = N(labelOf(f, P[w1[0]], P[w1[1]]))[0]; return k === v && pr.every(function (e) { const a = P[m[1][e[0]]], b = P[m[1][e[1]]]; return near(D2(a, b) / D2(P[w1[0]], P[w1[1]]), N(labelOf(f, a, b))[0] / k, 0.01); }); }
    const o = m[2].replace(w[2], ''); return near(DEG(P[w[2]], P[o[0]], P[o[1]]), v, 0.3) && angles(f, v);
  },
  'hj-isosceles-ext': function (t, f, v) { const n = N(t)[0], P = NAMES(f); return near(D2(P.A, P.B), D2(P.A, P.C), 1e-6) && v === (/頂点A の 外角/.test(t) ? n / 2 : /頂点C の 外角が/.test(t) ? 180 - 2 * (180 - n) : /角A が/.test(t) ? 90 + n / 2 : 180 - 2 * n) && angles(f, v); },
  'hj-parallel-bend': function (t, f, v) { const g = givenOf(f), x = xOf(f), o = item(f, 'angle').filter(function (a) { return a.at[0] === 0 && a.at[1] === 0; })[0]; return g.length === 2 && angles(f, v) && (x === o ? g[0] + g[1] === v : Math.abs(g[0] - g[1]) === v); },
  'hj-similar-area': function (t, f, v, a) { const m = /(相似|面積の )比が (\d+) : (\d+)/.exec(t), p = item(f, 'poly').map(function (z) { return z.pts; }).sort(function (x, y) { return AREA(y) - AREA(x); }), k = Math.sqrt(AREA(p[0]) / AREA(p[1])), r = [+m[2], +m[3]], s = m[1] === '相似' ? r : r.map(Math.sqrt), ans = m[1] === '相似' ? r.map(function (n) { return n * n; }) : s; return s.every(Number.isInteger) && gcd(s[0], s[1]) === 1 && J(ans) === J(a.map(Number)) && near(Math.max(s[0], s[1]) / Math.min(s[0], s[1]), k, 0.01) && (s[0] > s[1]) === /大きい方と 小さい方/.test(t); },
  'hj-midpoint': function (t, f, v) { const P = NAMES(f), m = /M と N は 辺(\w)(\w) と 辺(\w)(\w) の/.exec(t), n = N(t)[0]; return near(D2(P.M, MID(P[m[1]], P[m[2]])), 0, 1e-6) && near(D2(P.N, MID(P[m[3]], P[m[4]])), 0, 1e-6) && (/°/.test(t) ? v === n && angles(f, v) : v === (/ MN の 長さ x|、MN の/.test(t) ? n / 2 : 2 * n)); },
  'hj-similar-par': function (t, f, v) { const P = NAMES(f), k = {}; t.replace(/([A-E]{2}) = (\d+)cm/g, function (z, s, n) { k[s] = +n; return z; }); k[/、([A-E]{2}) は 何/.exec(t)[1]] = v; const u = Object.keys(k), r = u.map(function (s) { return k[s] / D2(P[s[0]], P[s[1]]); }); return u.length === 4 && near(DEG(P.B, P.A, P.C), DEG(P.D, P.A, P.E), 1e-6) && (function () { const a = k.AD, b = k.DB, c = k.AE, d = k.EC, e = k.DE, g = k.BC; return c && d && a ? same(a * d, b * c) : same(e * ((a || c) + (b || d)), g * (a || c)); })() && r.every(function (x, i) { return near(x, r[0], r[0] * 0.02) || /^(AE|EC)$/.test(u[i]) || u.some(function (s) { return /^(AE|EC)$/.test(s); }); }); },
  'hj-similar-area2': function (t, f, v) { const m = /相似比は (\d+) : (\d+)|辺が (\d+)cm と (\d+)cm/.exec(t), a = +(m[1] || m[3]), b = +(m[2] || m[4]), s = +/面積が (\d+)cm/.exec(t)[1], p = item(f, 'poly').map(function (z) { return AREA(z.pts); }).sort(function (x, y) { return x - y; }); return a < b && same(v, /小さい方の 面積が/.test(t) ? s * b * b / a / a : s * a * a / b / b) && near(Math.sqrt(p[1] / p[0]), b / a, 0.01); },
  'hj-circ-ins': function (t, f, v) { const g = givenOf(f); return g.length === 1 && onCirc(f) && v === (/4つの 点/.test(t) ? g[0] : g[0] / 2) && angles(f, v) && arcText(f); },
  'hj-circ-cen': function (t, f, v) { const g = givenOf(f); return g.length === 1 && onCirc(f) && v === g[0] * 2 && angles(f, v) && D2(xOf(f).at, item(f, 'circle')[0].c) < 1e-6; },
  'hj-circ-dia': function (t, f, v) { const g = givenOf(f), P = NAMES(f); return g.length === 1 && onCirc(f) && diam(f) && v === 90 - g[0] && angles(f, v) && near(DEG(P.C, P.A, P.B), 90, 0.01); },
  'hj-circ-same': function (t, f, v) { const g = givenOf(f); return g.length === 1 && onCirc(f) && diam(f) && v === 90 - g[0] && angles(f, v); },
  'hj-sector-frac': function (t, f, v, a) { const d = fanDeg(f), m = /\{(\d+)\/(\d+)\}/.exec(t); if (m) return same(v, 360 * m[1] / m[2]) && near(d, v, 0.3) && angles(f, v); const p = a[0].split('/').map(Number), g = givenOf(f)[0]; return p[0] * 360 === g * p[1] && gcd(p[0], p[1]) === 1 && near(d, g, 0.3); },
  'hj-sector-len': function (t, f, v) { const d = fanDeg(f), a = givenOf(f)[0], r = N(item(f, 'text').filter(function (s) { return /m$/.test(s.s); })[0].s)[0], n = N(t.replace(/m\^2/g, '')); return near(d, a, 0.3) && (!/^半径/.test(t) || n[0] === r && n[1] === a) && same(v, (/長さは/.test(t) ? 2 * Math.PI * r : Math.PI * r * r) * a / 360); },
  'hj-pyth-hyp': function (t, f, v) { const R = rightTri(f); return R.i === 2 && same(pyth(R), v) && near(R.x * R.x, v, 0.02 * v); },
  'hj-pyth-leg2': function (t, f, v) { const R = rightTri(f); return R.i < 2 && same(pyth(R), v) && near(R.x * R.x, v, 0.02 * v) && (!/対角線/.test(t) || N(t)[0] === R.v[2]); },
  'hj-pyth-root': function (t, f, v) { const n = f ? N(item(f, 'text')[0].s)[0] : +/\^2 = (\d+)/.exec(t)[1]; return near(v * v, n, 1e-9) && (!f || N(t)[0] === n && near(D2(item(f, 'poly')[0].pts[0], item(f, 'poly')[0].pts[1]), D2(item(f, 'poly')[0].pts[1], item(f, 'poly')[0].pts[2]), 1e-6)); },
  'hj-tri-45': function (t, f, v) { return tokubetu(f, v, 45); }, 'hj-tri-30': function (t, f, v) { return tokubetu(f, v, 30); },
  'hj-pyth-full': function (t, f, v) { const R = rightTri(f), n = N(t); if (!near(v * v, pyth(R), 1e-9) || !near(R.x, v, 0.02 * v)) return false; if (/たて/.test(t)) return R.i === 2 && near(v * v, n[0] * n[0] + n[1] * n[1], 1e-9); if (/東へ/.test(t)) return R.i === 2 && near(v * v, n[0] * n[0] + n[1] * n[1], 1e-9); if (/はしご|ロープ/.test(t)) return R.i < 2 && near(v * v, n[0] * n[0] - n[1] * n[1], 1e-9); return true; },
  'hj-dist': function (t, f, v) { const n = t.match(/-?\d+(?=[,)])/g).map(Number), P = NAMES(f); return J(P.A.concat(P.B)) === J(n) && near(v * v, Math.pow(n[2] - n[0], 2) + Math.pow(n[3] - n[1], 2), 1e-9); },
  'hj-equi': function (t, f, v) { const s = +/(\d+)c?m[。 ]/.exec(t)[1], P = item(f, 'poly')[0].pts, d = [0, 1, 2].map(function (i) { return D2(P[i], P[(i + 1) % 3]); }); return d.every(function (x) { return near(x, d[0], 1e-6); }) && near(v, /面積は/.test(t) ? AREA(P) * s * s / d[0] / d[0] : AREA(P) * 2 / d[0] * s / d[0], 1e-6) && N(item(f, 'text')[0].s)[0] === s; },
  'hj-box-diag': function (t, f, v) { const n = N(t.replace('1つの', '')), e = /立方体/.test(t) ? [n[0], n[0], n[0]] : n.slice(0, 3), V = f.verts, L = function (a, b) { return Math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1], V[a][2] - V[b][2]); }, s = f.segs[0], b = f.edges.map(function (x) { return L(x[0], x[1]); }), g = [0, 4, 8].map(function (i) { return b[i]; }), k = v / L(s[0], s[1]); return near(v * v, e[0] * e[0] + e[1] * e[1] + e[2] * e[2], 1e-9) && s.length === 2 && (/立方体/.test(t) ? b.every(function (x) { return near(x, b[0], 1e-6); }) : e.every(function (x) { return b.some(function (y) { return near(y * k, x, 0.05 * x); }); })) && g.length === 3; },
  'hj-cyl-surface': function (t, f, v) { const r = +/半径 (\d+)/.exec(t)[1], h = +/高さ (\d+)/.exec(t)[1], P = item(f, 'poly')[0].pts, c = item(f, 'circle'), w = D2(P[0], P[1]), k = r / c[0].r; return same(v / Math.PI, /側面の|まわりに/.test(t) ? 2 * r * h : 2 * r * h + 2 * r * r) && c.length === 2 && c[0].r === c[1].r && near(w, 2 * Math.PI * c[0].r, 0.01 * w) && near(D2(P[1], P[2]) * k, h, 0.02 * h); }
};
const onCirc = function (f) { const c = item(f, 'circle')[0], P = NAMES(f); return Object.keys(P).every(function (n) { return n === 'O' ? D2(P[n], c.c) < 1e-6 : near(D2(P[n], c.c), c.r, 1e-6); }); };
const diam = function (f) { const P = NAMES(f); return D2(P.O, MID(P.A, P.B)) < 1e-6; };
/* 角の 数字を text で 書いた ところ(100° より 大きい とき)も、かいた 角と 同じ */
const arcText = function (f) { return item(f, 'angle').filter(function (a) { return !a.label; }).every(function (a) { return item(f, 'text').some(function (t) { return near(N(t.s)[0], DEG(a.at, a.a, a.b), 0.3); }); }); };
/* おうぎ形の 中心角(180° より 大きくても 測れる): 弧の 点を 1つずつ たどる */
const fanDeg = function (f) { const P = item(f, 'poly')[0].pts, c = P[0]; let d = 0; for (let i = 1; i < P.length - 1; i++) d += DEG(c, P[i], P[i + 1]); return P.slice(1).every(function (p) { return near(D2(p, c), D2(P[1], c), 1e-6); }) ? d : NaN; };
/* 45° と 30° の 直角三角形: 角が 図と 同じ、答えは 三平方の定理で 出した 長さ */
const tokubetu = function (f, v, a) { const P = item(f, 'poly')[0].pts, R = item(f, 'right')[0].at, o = P.filter(function (p) { return D2(p, R) > 1e-6; }), h = D2(o[0], o[1]), g = item(f, 'text').filter(function (t) { return t.s !== 'x'; })[0], e = [[R, o[0]], [R, o[1]], o], at = function (s) { const w = item(f, 'text').filter(function (t) { return t.s === s; })[0].p; return e.slice().sort(function (a, b) { return D2(MID(a[0], a[1]), w) - D2(MID(b[0], b[1]), w); })[0]; }, x = at('x'), k = at(g.s); return angles(f, v) && [DEG(o[0], R, o[1]), DEG(o[1], R, o[0])].some(function (d) { return near(d, a, 0.01); }) && h > 0 && near(D2(x[0], x[1]) / D2(k[0], k[1]) * calc(g.s), v, 1e-6); };

function right(id, q) {
  const t = q.text, f = q.fig, a = q.answers;
  if (id === 'hj-construct') { const w = SAKUZU.filter(function (r) { return r[0].test(t); }); return w.length === 1 && J(q.choices.filter(function (c) { return c.ok; }).map(function (c) { return c.text; })) === J([w[0][1]]); }
  if (id === 'hj-cong-cond') return q.choices.filter(function (c) { return c.ok; }).map(function (c) { return c.text; }).join() === { sss: '3組の 辺が それぞれ 等しい', sas: '2組の 辺と その間の 角が それぞれ 等しい', asa: '1組の 辺と その両端の 角が それぞれ 等しい' }[condOf(f)];
  if (id === 'hj-cong-need') {      // 等しい 2組の 辺の 文字から。どちらの 三角形でも、2つの 辺に 出てくる 頂点の 角で、対応も 合って いる
    const m = /^三角形(ABC) と 三角形([D-F]{3}) で、([A-C]{2}) = ([D-F]{2})、([A-C]{2}) = ([D-F]{2})。/.exec(t); if (!m) return false; const both = function (p, r) { return p.split('').filter(function (c) { return r.indexOf(c) >= 0; }); }, a = both(m[3], m[5]), b = both(m[4], m[6]), to = function (w) { return w.split('').map(function (c) { return m[2][m[1].indexOf(c)]; }).sort().join(); };
    return a.length === 1 && b.length === 1 && to(m[3]) === m[4].split('').sort().join() && to(m[5]) === m[6].split('').sort().join() && q.choices.length === 3 && q.choices.every(function (c) { const w = /^角([A-C]) = 角([D-F])$/.exec(c.text); return !!w && to(w[1]) === w[2] && !!c.ok === (w[1] === a[0] && w[2] === b[0]); });
  }
  if (id === 'hj-pyth-check') {      // 3つの 辺を それぞれ 2乗して、短い 2つの 和と 長い 1つを くらべる。どれも 三角形に なる 長さ
    const L = q.choices.map(function (c) { return c.text.split('、').map(function (s) { if (!/cm$/.test(s)) throw new Error('長さで ない ' + s); return calc(s.replace(/cm$/, '')); }).sort(function (x, y) { return x - y; }); }), sq = function (x) { return x * x; };
    return q.expr === q.choices.map(function (c) { return '(' + c.text.replace(/cm/g, '').replace(/、/g, ', ') + ')'; }).join('、') && L.length === 3 && L.every(function (s, i) { return s.length === 3 && s[0] + s[1] > s[2] + 1e-9 && near(sq(s[0]) + sq(s[1]), sq(s[2]), 1e-9) === !!q.choices[i].ok; }) && q.choices.filter(function (c) { return c.ok; }).length === 1;
  }
  if (id === 'hj-proof-order') { let n = 0; perms(q.order.length).forEach(function (p) { if (proofOk(p.map(function (i) { return q.order[i]; }))) n++; }); return n === 1 && proofOk(q.order) && proofFig(q); }
  if (id === 'hj-similar-ratio' || id === 'hj-similar-side') {
    const S = simTri(f), e = S.e.filter(function (x) { return x[2] || x[3]; }), n = function (s) { return N(s)[0]; };
    if (id === 'hj-similar-ratio') { const l = e.filter(function (x) { return x[2] && x[3]; })[0], r = [n(l[2]), n(l[3])], g = gcd(r[0], r[1]), w = [r[0] / g, r[1] / g]; if (/大きい方と 小さい方/.test(t)) w.reverse(); return J(w.map(String)) === J(a) && near(r[1] / r[0], S.k, 0.01); }
    const v = +a[0], m = /相似比は (\d+) : (\d+)/.exec(t), x = e.filter(function (z) { return z[2] === 'x' || z[3] === 'x'; })[0], o = e.filter(function (z) { return z !== x && z[2] && z[3]; })[0], k = m ? m[2] / m[1] : n(o[3]) / n(o[2]); return near(k, S.k, 0.01) && same(x[2] === 'x' ? n(x[3]) / k : n(x[2]) * k, v);
  }
  const v = a.length === 1 ? calc(a[0].replace('/', ' ÷ ').replace(/√(\d+)/g, '√{$1}')) * (/□π/.test(q.form) ? Math.PI : 1) : null; return FORM[id](t, f, v, a);
}
let U0 = null;
const perms = function (n) { if (!n) return [[]]; const o = []; perms(n - 1).forEach(function (p) { for (let i = 0; i <= p.length; i++) o.push(p.slice(0, i).concat([n - 1], p.slice(i))); }); return o; };
/* 問題の 図の 色: 青い 弧と 青い 数字は 使わない(青は 三角形の 中の 色と まぎれる。分かって いる ものは 白、聞かれて いる x は 黄色)。geo の 図の 青い 線は hj-dist の 点線だけ(hj-box-diag の 面の 対角線は、立体の 図の きまった 色)。
   blue は 部品の 色、blueSvg は 本当に かかれる 図(#3cbcfc = 青)を 見る */
const blue = function (id, f) { return (f && f.items || []).filter(function (x) { return x.color === 'acc2' && !(id === 'hj-dist' && x.t === 'seg' && x.dash); }); };
const blueSvg = function (svg) { return (svg.match(/<(text|path|circle)[^>]*>/g) || []).filter(function (t) { return t.indexOf('#3cbcfc') >= 0; }); };
const xYellow = function (f) { return (f && f.items || []).every(function (x) { return (x.label !== 'x' && x.s !== 'x') || x.color === 'acc'; }); };
/* 相似の 図の 左右: 文に 先に 出る ほうが 左。形の 大きさ(面積)と、書いて ある 数字の 両方を 見る。文に 順が 出ない とき(hj-similar-side で 相似比が ない)は null */
const LR = ['hj-similar-ratio', 'hj-similar-side', 'hj-similar-area', 'hj-similar-area2'];
function sayu(id, q) {
  const t = q.text, m = /相似比[はが] (\d+) : (\d+)|辺が (\d+)cm と (\d+)cm/.exec(t), p = /(大きい方と 小さい方|小さい方と 大きい方)の/.exec(t); if (!m && !p) return null;
  const n = m ? [+(m[1] || m[3]), +(m[2] || m[4])] : id === 'hj-similar-ratio' ? q.answers.map(Number) : null, big = p ? p[1].indexOf('大きい方') === 0 : n[0] > n[1]; if (n && n[0] > n[1] !== big) return false;
  const P = item(q.fig, 'poly').map(function (z) { return z.pts; }), lo = function (z) { return Math.min.apply(null, z.map(function (c) { return c[0]; })); }, hi = function (z) { return Math.max.apply(null, z.map(function (c) { return c[0]; })); };
  P.sort(function (a, b) { return lo(a) - lo(b); }); if (P.length !== 2 || hi(P[0]) >= lo(P[1]) || AREA(P[0]) > AREA(P[1]) !== big) return false;
  const mid = (hi(P[0]) + lo(P[1])) / 2, T = [[], []]; item(q.fig, 'text').forEach(function (z) { T[z.p[0] < mid ? 0 : 1].push(z.s === 'x' ? +q.answers[0] : N(z.s)[0]); });
  if (/面積の 比が/.test(t)) return !T[0].length && !T[1].length;      // 面積の 比だけの 問題は、図に 数字が ない
  /* hj-similar-ratio は、小さい方だけに もう 1つの 辺の 長さが ある ことが ある。対応する 2つの 数字の 組が、文の 順の 比に なって いるか */
  return T[0].length > 0 && T[1].length > 0 && (id === 'hj-similar-ratio' || T[0].length === T[1].length) && T[0].some(function (a) { return T[1].some(function (b) { return a * n[1] === b * n[0]; }); });
}
/* 合同の 条件: 印の ある 辺(線の 数ごと)と 角を 数え、2つの 三角形で 同じ 所か、角が 辺の 間か 両端かを 見る */
function condOf(f) {
  const T = item(f, 'poly').map(function (p) { return p.pts; }), tk = item(f, 'seg'), A = item(f, 'angle'), E = [[0, 1], [1, 2], [0, 2]];
  const r = T.map(function (P) {
    const e = E.map(function (x) { return tk.filter(function (s) { const m = MID(s.a, s.b); return D2(m, MID(P[x[0]], P[x[1]])) < 0.4; }).length; }), a = P.map(function (p) { return A.filter(function (z) { return D2(z.at, p) < 1e-6; }).map(function (z) { return z.label; }).join(''); });
    const ne = e.filter(Boolean).length, na = a.filter(Boolean).length, d = function (x) { return D2(P[x[0]], P[x[1]]).toFixed(4); }, g = function (i) { return DEG(P[i], P[(i + 1) % 3], P[(i + 2) % 3]).toFixed(2); }, key = [];
    E.forEach(function (x, i) { if (e[i]) key.push(e[i] + ':' + d(x)); }); a.forEach(function (m, i) { if (m) key.push(m + ':' + g(i)); });
    let k = ''; if (ne === 3 && !na) k = 'sss'; if (ne === 2 && na === 1) { const c = a.findIndex(Boolean); if (E.every(function (x, i) { return !e[i] || x.indexOf(c) >= 0; })) k = 'sas'; } if (ne === 1 && na === 2) { const x = E[e.findIndex(Boolean)]; if (x.every(function (i) { return a[i]; })) k = 'asa'; }
    return [k, key.sort().join()];
  });
  return r[0][0] && r[0][0] === r[1][0] && r[0][1] === r[1][1] ? r[0][0] : '?';
}

/* ---- お手本 ---- */
/* 「=」の ない 行・ことばの 行(ほかの 行は 計算して 確かめる)と、型ごとに 文字に 入る 値 */
const WORD = {
  'hj-angle-parallel': { 0: '65' }, 'hj-area-para': { 0: '9', 1: '6' }, 'hj-area-unit': { 1: '7 × 10000' }, 'hj-area-circle': { 1: '5 × π × 5' }, 'hj-circle-len': { 1: '16 × π', 2: '16π' }, 'hj-vol-unit': { 4: '250' }, 'hj-poly-ext': { 0: '360' },
  'hj-cong-side': { 0: 'ABC、EFD', 1: 'DE = CA', 2: 'CA = 7', 3: '角F = 角B' }, 'hj-cong-cond': { 0: '2', 1: '1', 3: '3' }, 'hj-parallel-bend': { 0: '35', 1: '50' }, 'hj-similar-ratio': { 0: '12 : 20', 2: '3 : 5', 3: '5 : 3' }, 'hj-similar-area': { 2: '1 : 9' },
  'hj-cong-need': { 0: 'AB = DE、BC = EF', 1: '角B', 2: '角B = 角E', 3: '角C = 角F' }, 'hj-midpoint': { 0: 'AB = AM × 2', 1: 'BC = MN × 2' }, 'hj-circ-cen': { 0: '40' }, 'hj-construct': { 0: 'AM = BM', 1: 'AP = BP', 2: '90°', 3: '角の 二等分線', 4: '垂線' }
};
/* 答えの あとの 行(「〜なら」)の 答え。見出しの 数から、べつに 計算した もの */
const AFTER = {
  'hj-angle-tri': [180 - 90 - 35], 'hj-angle-ext': [110 - 45], 'hj-angle-parallel': [65, 65], 'hj-area-tri': [84 / 2, 3 * 7], 'hj-area-para': [14, (4 + 10) * 3], 'hj-area-unit': [4, 600], 'hj-area-circle': [36 * Math.PI], 'hj-circle-len': [15 * Math.PI], 'hj-vol-prism': [140, 100 * Math.PI], 'hj-vol-cone': [12 * 5, 60 * Math.PI], 'hj-vol-unit': [5000, 250],
  'hj-quad-angle': [360 - 90 - 90 - 60], 'hj-cong-need': [null], 'hj-similar-shadow': [12 / 3 * 2], 'hj-similar-times': [49], 'hj-sector-arc': [24 * 270 / 360], 'hj-pyth-check': [5],      // 2027-01-02 に 足した 型
  'hj-poly-sum': [360, 7], 'hj-poly-ext': [9, 108], 'hj-cong-side': [null], 'hj-cong-cond': [null, 3], 'hj-isosceles-ext': [70, 65], 'hj-parallel-bend': [60], 'hj-proof-order': [null], 'hj-similar-ratio': [null], 'hj-similar-side': [21, 20], 'hj-similar-area': [25, 49], 'hj-midpoint': [18, 65], 'hj-similar-par': [15 - 9, 6], 'hj-similar-area2': [16, 0.75],
  'hj-circ-ins': [45, 35], 'hj-circ-cen': [150], 'hj-circ-dia': [60], 'hj-sector-frac': [5 / 12, 135], 'hj-construct': [null, null], 'hj-sector-len': [18, 60], 'hj-circ-same': [58], 'hj-pyth-hyp': [85], 'hj-pyth-leg2': [72], 'hj-pyth-root': [9], 'hj-tri-45': [7, 8], 'hj-tri-30': [7, Math.sqrt(48)], 'hj-pyth-full': [5, Math.sqrt(84)], 'hj-dist': [5], 'hj-equi': [Math.sqrt(75)], 'hj-box-diag': [Math.sqrt(75)], 'hj-cyl-surface': [48]
};
const XV = { 'hj-angle-parallel': [115, 65, 65], 'hj-circ-ins': [70, 0, 35], 'hj-midpoint': [8, 0, 65], 'hj-circ-same': [50, 50] };      // 行の 中の x(例、答えの あとの 1つ目、2つ目)
function line(id, D, s) {
  const all = D.steps.concat(D.after), k = all.indexOf(s), e = s.e.replace(/\n/g, ''), w = (WORD[id] || {})[k], na = k - D.steps.length; if (w !== undefined && e !== w) return false;
  if (id === 'hj-proof-order') return k < D.steps.length ? proofOk(D.steps.map(function (x) { return x.e.replace(/\n/g, ''); })) : lineOf(e).t === 'end' && lineOf(e).k === '辺';
  try {
    const env = { x: (XV[id] || [0, 0, 0])[na < 0 ? 0 : na + 1] }; if (w === undefined && !rowOk(e, env)) return false;
    if (na < 0) return true; const v = AFTER[id][na]; if (v === null) return w !== undefined; const p = e.split('、').pop().split(' = ').pop().split(' : ').map(function (u) { return calc(u, env); }); return same(p.length === 2 ? p[0] / p[1] : p[0], v);
  } catch (err) { return false; }
}
/* 図だけで 決まる 型の 例: 文と、図の 中の 文字(かいた 順)。見た目の 向きは 問わない */
const LB = function (f) { return item(f, 'text').map(function (t) { return t.s; }).concat(item(f, 'angle').map(function (a) { return a.label; }).filter(Boolean)); };
const EX = { 'hj-quad-angle': ['80°', '95°', '110°', 'x'], 'hj-angle-parallel': ['65°', 'x'], 'hj-area-para': ['6cm', '9cm', '7cm'], 'hj-parallel-bend': ['35°', '50°', 'x'], 'hj-circ-ins': ['140°', 'x'], 'hj-circ-cen': ['x', '40°'], 'hj-circ-dia': ['40°', 'x'], 'hj-sector-frac': ['72°'], 'hj-sector-len': ['9cm', '80°'], 'hj-circ-same': ['40°', 'x'], 'hj-pyth-hyp': ['2', '5', 'c'], 'hj-pyth-leg2': ['9', '5', 'x'], 'hj-tri-45': ['5', 'x', '45°'], 'hj-tri-30': ['5', 'x'], 'hj-pyth-full': ['2', '6', 'x'], 'hj-similar-ratio': ['12cm', '20cm', '○', '○', '×', '×'], 'hj-similar-side': ['12cm', 'x', '○', '○', '×', '×'], 'hj-cong-side': ['6cm', '9cm', '7cm'] };
function isExample(id, q, D) {
  if (id === 'hj-area-para') return /平行四辺形の/.test(q.text) && q.answers[0] === '54' && J(LB(q.fig).sort()) === J(EX[id].slice().sort());      // 文が「紙」でも、長さが 同じなら 例と 同じ
  if (id === 'hj-proof-order') return q.text.indexOf('△ABC は、AB = AC。辺BC の まん中の 点を M と する。') === 0; if (q.text !== D.q || !D.same) return false;
  if (id === 'hj-cong-cond') return J(item(q.fig, 'poly').map(function (p) { return p.pts.map(function (z) { return z.map(function (n) { return Math.round(n * 10); }); }); })) === '[[[0,-21],[35,-21],[10,21]],[[102,9],[85,-21],[61,21]]]' && condOf(q.fig) === 'sas';
  const set = function (l) { return J(l.slice().sort()); }, l = LB(q.fig); let a = l; if (id === 'hj-tri-30') a = l.filter(function (s) { return !/°/.test(s); }); if (set(a) !== set(EX[id])) return false;
  if (id === 'hj-angle-parallel') return near(DEG(item(q.fig, 'angle')[0].at, item(q.fig, 'angle')[0].a, item(q.fig, 'angle')[0].b) + DEG(item(q.fig, 'angle')[1].at, item(q.fig, 'angle')[1].a, item(q.fig, 'angle')[1].b), 180, 0.01) && item(q.fig, 'seg')[0].a[1] === 2.3;
  const w = D.ans.replace(/^x = |^c\^2 = |^x\^2 = |^円の /, '').replace(/°$| cm(\^2)?$|π cm$/, '').replace(/ : /, ',').replace(/√\{(\d+)\}/, '√$1').replace(/^\{(.+)\}$/, '$1'); return q.answers.join() === w;
}

module.exports = {
  /* 問題の 重さ。one = 1手の 型、many = 2〜3手の 型(ボス)、last = さいごの ボスだけに まぜる 軽い 型、lastBoss = さいごの ボス、
     level = 場所ごとの 型の level(草原 / ダンジョンの 1階・2階…・ボス)、review = 草原の 型を もう一度 出す、もやの天文台の 敵 */
  weight: {
    one: ['hj-angle-tri', 'hj-angle-ext', 'hj-angle-parallel', 'hj-area-tri', 'hj-area-para', 'hj-area-unit', 'hj-area-circle', 'hj-circle-len', 'hj-vol-prism', 'hj-vol-cone', 'hj-vol-unit',
      'hj-poly-sum', 'hj-quad-angle', 'hj-poly-ext', 'hj-cong-side', 'hj-cong-cond', 'hj-cong-need', 'hj-similar-ratio', 'hj-similar-side', 'hj-similar-shadow', 'hj-similar-area', 'hj-similar-times', 'hj-midpoint', 'hj-circ-ins', 'hj-circ-cen', 'hj-circ-dia', 'hj-sector-frac', 'hj-construct', 'hj-sector-arc', 'hj-pyth-hyp', 'hj-pyth-leg2', 'hj-pyth-root', 'hj-tri-45', 'hj-tri-30', 'hj-pyth-check'],
    many: ['hj-isosceles-ext', 'hj-parallel-bend', 'hj-proof-order', 'hj-similar-par', 'hj-similar-area2', 'hj-sector-len', 'hj-circ-same', 'hj-pyth-full', 'hj-dist', 'hj-equi', 'hj-box-diag', 'hj-cyl-surface'],
    last: ['hj-circ-ins', 'hj-similar-side'], lastBoss: 'zukeiboshi', review: ['moya_kounotori'],
    level: { kadokko: [0], hirosa: [0], takaku: [1, 2, 3], utsushie: [1, 2, 3], madoka: [1, 2, 3], chokkaku: [1, 2, 3], tenmondai: [1, 1, 1, 4] }
  },
  /* 分野(敵の fields)。さいごの ボスが 戦闘の はじめに 1問ずつ 出す。角と円周角 / 相似 / おうぎ形と円柱 / 三平方の定理 */
  fields: { zukeiboshi: [['hj-circ-ins', 'hj-isosceles-ext'], ['hj-similar-side', 'hj-similar-par'], ['hj-sector-len', 'hj-cyl-surface'], ['hj-pyth-full', 'hj-equi', 'hj-box-diag']] },
  noMistake: ['hj-proof-order'],       // 先生の 型に よくある 誤答が ない(ならべる 型)
  /* おともの 並び順(記録のことばの 番号)。公開したあとは 変えない・消さない。敵を 足したら ここも 末尾に 足す */
  otomoOrder: 'namakemono gachou kounotori mendori maamotto sekirei kamoshika taka doodoo araiguma ika tentoumushi gumo chouchou oogiwashi karasu shachi nezumi moya_kounotori moya_araiguma moya_gumo moya_karasu',

  /* 公開した 版(2026-12-27)の エンジンで 作った 記録のことばと、その 読み取りの 結果。書きかえない(ボス・称号・巻物・おともの 並び順が 変わると 失敗する) */
  pw: [
    { pw: 'さみひゆああああああのあないぬつちあかああなのああけと', out: '{"name":"ソラ","gender":0,"job":"hero","lv":6,"xp":20,"gold":345,"herb":5,"bell":0,"bosses":["takakunosuke","enshuusai"],"titles":["takaku","madoka"],"title":"madoka","streak":0,"maxCombo":0,"scrolls":[],"color":0,"book":0,"charm":0}' },
    { pw: 'とこおあそああああぎなあめおぜめじあとあいがるきとへむつち', out: '{"name":"つむぎ","gender":1,"job":"mage","lv":21,"xp":33,"gold":1234,"herb":7,"bell":2,"bosses":["takakunosuke","nobichidimi","zukeiboshi"],"titles":["takaku","utsushie","chokkaku","tenmondai"],"title":"tenmondai","streak":0,"maxCombo":12,"scrolls":["kado","hirosa","sanheihou"],"color":3,"book":2,"charm":1}' }],
  pwOtomo: { pw: 'さみひゆああああああごあああぬあごあああああああぬちぬ', otomo: 'moya_karasu', lv: 12, gold: 88 },      // おともを 連れた ことば(いちばん 後ろの 番号)

  /* ふりがなの 画面の 検査で 開く 所(書き方は tests/courses/hj-kazu.js) */
  seeFig: ['hj-angle-tri', 'hj-angle-ext', 'hj-angle-parallel', 'hj-area-tri', 'hj-area-para', 'hj-area-unit', 'hj-area-circle', 'hj-circle-len', 'hj-vol-unit', 'hj-poly-sum', 'hj-quad-angle', 'hj-poly-ext', 'hj-cong-side', 'hj-cong-cond', 'hj-isosceles-ext', 'hj-parallel-bend', 'hj-proof-order', 'hj-similar-ratio', 'hj-similar-side', 'hj-similar-area', 'hj-midpoint', 'hj-similar-par', 'hj-similar-area2', 'hj-circ-ins', 'hj-circ-cen', 'hj-circ-dia', 'hj-sector-frac', 'hj-sector-arc', 'hj-sector-len', 'hj-circ-same', 'hj-pyth-hyp', 'hj-pyth-leg2', 'hj-tri-45', 'hj-tri-30', 'hj-pyth-full', 'hj-dist', 'hj-equi', 'hj-box-diag', 'hj-cyl-surface'],       // 図を 見ながら 打つ 型(tests/layout.js が、図が 全部 見えるかを 調べる)
  movieLight: 0.08,      // ムービーの 絵の 平均の 明るさ。はじめから さいごまで 夜なので、ほかの 大地(0.15)より 小さい(tests/movie.js)
  screens: { tap: [['丘の広場', 2, 4], ['長老', 10, 8], ['看板', 7, 5], ['宿屋', 4, 7, 3], ['教会', 12, 7, 3]], movie: [1500, 6500, 10600, 14000], scroll: 'kado', dungeon: 'takaku', boss: 'takakunosuke', longName: '塔の時計師エンシュウサイ' },
  /* 星の 夜の 丘の ムービー。plan = 場面の ならび */
  movie: function (T, plan) {
    const M = T.M, V = M.movie, C = T.C, ok = T.ok, c = V.cast(C);
    ok(J(plan.map(function (s) { return s.id; })) === J(['oka', 'mist', 'walk', 'title']) && plan[1].ms >= 5000 && V.total(plan) === 15400, 'hj-oka: 4場面・15.4秒 ' + J(plan));
    ok(plan.slice(0, 3).every(function (s, i) { return V.text(s.id, c, 'ソラ').replace(/\n/g, '') === C.intro[i].replace('{n}', 'ソラ'); }) && V.text('title', c, 'ソラ') === '' && J(V.intro(C, true)) === J([C.intro[3]]), 'hj-oka: 文は intro の 1つ目〜3つ目、流したあとは 4つ目だけ');
    ok(c.opening.catch === '形を よく 見れば、かくれた 線が 見えて くる。' && c.maou === null && !c.bosses.length, '題の 下の 文・天文台が あっても 魔王の 場面は 出ない');
    const m = C.music.movie, sec = m.lead.split(' ').reduce(function (a, x) { return a + +x.split(':')[1]; }, 0) * 30 / m.tempo; ok(sec === 15 && V.total(plan) / 1000 - sec <= 0.5, '場面の 合計は、オープニングの 曲(' + sec.toFixed(1) + '秒)より 0.5秒を こえて 長く ない');
  },
  otehon: {
    /* 答えの 書き方: 「x = 60°」「42 cm^2」「25π cm^2」「円の {1/5}」「BC = 15 cm」「c^2 = 29」。例の 文は 読まない */
    calc: function (s, e) { const m = /^(?:(?:x|[A-E]{2}|[a-z]\^2) = |円の )?(.+?)(?:°| c?m(?:\^[23])?| 倍)?$/.exec(s); try { return calc(m[1].replace(/√(\d+)/g, '√{$1}'), e); } catch (err) { return null; } },
    line: line, isExample: isExample,
    seed: { 'hj-cong-cond': 895, 'hj-dist': 15989, 'hj-pyth-check': 4717 },      // 例が めったに 出ない 型。この 番号の 乱数で 例と 同じ 問題が 出る
    across: ['hj-sector-frac'],      // さいごの 行が 確かめの 型
    unit: { 'hj-sector-len': 'π', 'hj-cyl-surface': 'π' },      // さいごの 行(2 × 2 = 4 など)に π を 付けると 答え
    env: function () { return {}; }
  },

  check: function (T) {
    const M = T.M, U = M.util, C = T.C, cid = T.cid, ok = T.ok, W = module.exports.weight, all = W.one.concat(W.many), n0 = T.fails(), O = M.otehon; U0 = U;
    ok(C.furigana === true && C.glue === true, cid + ': furigana・glue: true');
    /* 丘の広場と 空: ボスを 倒す 順番を 24とおり 全部 ためし、1体 勝つたびに やめて 再開しても(セーブ・記録のことば)、星座・ほし石・光の 線・空・屋根・文・曲・天文台の 道・長老の 話が 同じで、進み方と 合う */
    { const w = M.when, L = C.maps.town.legend, WL = C.maps.world.legend, B = ['takakunosuke', 'nobichidimi', 'enshuusai', 'sanheita'], IS = ['L', 'U', 'Y', 'F'], SZ = [['kame', 'ADEG'], ['kujira', 'IJKM'], ['tokei', 'NOPQ'], ['hune', 'RSVW']], last = 'zukeiboshi', need = C.dungeons.tenmondai.need, all4 = [];
      const perm = function (a, b) { if (!b.length) all4.push(a); b.forEach(function (x, i) { perm(a.concat(x), b.filter(function (y, j) { return j !== i; })); }); }; perm([], B);
      const T0 = function (g, c, f) { return w.tileOf(g[c], f); };
      const view = function (f) { return J({ t: IS.map(function (c) { return T0(L, c, f); }), z: SZ.map(function (s) { return s[1].split('').map(function (c) { return T0(L, c, f); }).join(); }), h: ['1', '2', '3', '4'].map(function (c) { return T0(L, c, f); }), s: [L, WL].map(function (g) { return ['-', '+', '_'].map(function (c) { return T0(g, c, f); }).join(); }), k: T0(WL, 'K', f),
        g: IS.map(function (c) { return w.gather(C, L[c].event, f); }), m: w.bgmOf(C.maps.town, f), o: need.every(function (n) { return f[n]; }), v: M.talk.lines(L.v.event, Object.assign({ 'talk:chourou': 1 }, f)) }); };
      ok(all4.length === 24 && J(need.slice().sort()) === J(B.map(function (b) { return 'boss:' + b; }).sort()) && C.dungeons.tenmondai.boss === last && C.dungeons.tenmondai.needText === L.L.event.some && C.dungeons.tenmondai.openText === L.L.event.open, '天文台の 条件は 4体の ボス');
      const stars = function (n) { return [1, 2, 3, 4].map(function (k) { return n + k; }).join(); }, MOYA = 'moya,moya,moya,moya', GO = [/森では/, /洞窟では/, /塔では/, /神殿では/, /主の 問題では/];
      all4.forEach(function (od) {
        const st = M.newState({ name: 'ソラ', gender: 0, job: 'hero' }), won = [];
        od.concat(last).forEach(function (b, k) {
          st.flags['boss:' + b] = 1; won.push(b); const v = JSON.parse(view(st.flags)), n = Math.min(4, k + 1), end = k === 4, tag = won.join('→'), has = function (i) { return won.indexOf(B[i]) >= 0; }, e = L.L.event;
          ok(J(v.t) === J(B.map(function (x, i) { return (has(i) ? 'hosiishi' : 'ishi') + (i + 1); })) && J(v.h) === J(B.map(function (x, i) { return has(i) ? 'hikari' : 'kusa'; })), tag + ': ほし石と 光の 線 ' + v.t + ' ' + v.h);
          ok(J(v.z) === J(SZ.map(function (s, i) { return has(i) ? stars(s[0]) : MOYA; })), tag + ': 星座 ' + v.z);
          ok(v.s.every(function (x) { return x === (end ? 'hoshi,nagareboshi,fuchi2' : 'moya,moya,fuchi'); }) && v.k === (end ? 'i_tenmondai_on' : 'i_tenmondai'), tag + ': 町と 大地の 空・屋根 ' + v.s + ' ' + v.k);
          ok(v.g.every(function (t) { return t === (end ? e.done : n === 4 ? e.open : e.some.replace('{k}', 4 - n)); }), tag + ': 広場の 文 ' + v.g[0]); ok(v.o === (n === 4) && v.m === (end ? 'movie' : 'town'), tag + ': 天文台の 道・町の 曲 ' + v.m);
          const go = GO.map(function (r, i) { return v.v.some(function (t) { return r.test(t); }) ? i : -1; }).filter(function (i) { return i >= 0; }), want = [0, 1, 2, 3, 4].filter(function (i) { return (!i || has(i - 1)) && !(i === 4 ? end : has(i)); });      // ほかの 大地と 同じ: 1つ前の ボスに 勝って いて、その ボスに まだなら 助言が 出る
          ok(v.v.length >= 3 && v.v.length <= 8 && new Set(v.v).size === v.v.length && J(go) === J(want) && v.v.some(function (t) { return /ひろさの草原では/.test(t); }) === !has(0), tag + ': 長老の 話 ' + v.v.length + '・つぎの 所 ' + go);
          ok(v.v.some(function (t) { return /「大地を えらぶ」から 行けるわ/.test(t); }) === end, tag + ': 長老が「大地を えらぶ」を 教えるのは さいごの ボスの あとだけ');
          const r = M.restoreState(JSON.parse(J(st))), p = M.password.decode(C, M.password.encode(C, st)); ok(!!r && view(r.flags) === J(v) && !!p && view(Object.fromEntries(p.bosses.map(function (x) { return ['boss:' + x, 1]; }))) === J(v), tag + ': やめて 再開しても 同じ');
        });
      });
      const f0 = JSON.parse(view({})); ok(J(f0.t) === J(['ishi1', 'ishi2', 'ishi3', 'ishi4']) && f0.z.every(function (t) { return t === MOYA; }) && f0.h.every(function (t) { return t === 'kusa'; }) && f0.s.every(function (t) { return t === 'moya,moya,fuchi'; }) && f0.k === 'i_tenmondai' && f0.g.every(function (t) { return t === L.L.event.none; }) && !f0.o && f0.m === 'town', 'はじめの 広場と 空');
      ok(f0.v.some(function (t) { return /ひろさの草原では/.test(t); }) && f0.v.some(function (t) { return GO[0].test(t); }), 'はじめの 長老: ひろさの草原と 森の 助言');
      /* たかくの森: 床(こい むらさき)と かべ(緑の 地に きのこ)で 同じ 色を 使わない。色の 入れかえも しない = 道が 見分けられる */
      { const t = C.themes.mori4, used = function (n) { return Array.from(new Set(C.tiles[n].rows.join(''))); }, a = used('yuka4'), b = used('kinoko4'); ok(t.floor === 'yuka4' && t.wall === 'kinoko4' && a.concat(b).every(function (c) { return !(t.swap || {})[c]; }) && !a.some(function (c) { return b.indexOf(c) >= 0; }), 'たかくの森の 床と かべは 色が ちがう'); }
      /* 通れる・通れないは 絵が 変わっても 同じ */
      ok('LUYFADEGIJKMNOPQRSVW-+_th'.split('').every(function (c) { return (L[c] || C.legend[c]).solid === true; }) && '-+_~'.split('').every(function (c) { return WL[c].solid === true; }) && ['T', '^', 'h'].every(function (c) { return C.legend[c].solid === true; }) && '1234u'.split('').every(function (c) { return !L[c].solid; }), '空・星座・石・木は 通れない、光の 線と 月見草は 通れる');
      /* 草原の 全部の マス・入口・人・看板に 歩いて 行ける。大地では、町の 3つの 出口の どこから 出ても 同じ */
      Object.keys(C.maps).forEach(function (id) { const m = C.maps[id], lg = Object.assign({}, M.BASE_LEGEND, C.legend, m.legend), c = function (x, y) { return (m.rows[y] || '')[x] && lg[m.rows[y][x]]; }, outs = id === 'town' ? [C.start] : ['n', 'x', 'y'].map(function (k) { return L[k].event; });
        outs.forEach(function (s) { const seen = {}, q = [[s.x, s.y]]; seen[s.x + ',' + s.y] = 1; ok(c(s.x, s.y) && !c(s.x, s.y).solid && !c(s.x, s.y).event, id + ' に 着く 所 ' + s.x + ',' + s.y); while (q.length) { const p = q.shift(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { const x = p[0] + d[0], y = p[1] + d[1], k = x + ',' + y; if (c(x, y) && !c(x, y).solid && !seen[k]) { seen[k] = 1; q.push([x, y]); } }); }
          m.rows.forEach(function (r, y) { r.split('').forEach(function (ch, x) { if (lg[ch].zone || lg[ch].tile === 'tsukimi' || lg[ch].tileWhen && !lg[ch].solid || lg[ch].event) ok(seen[x + ',' + y] || (lg[ch].solid && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { return seen[(x + d[0]) + ',' + (y + d[1])]; })), id + ' の (' + x + ',' + y + ')「' + ch + '」に 歩いて 行ける'); }); }); }); });
      ok(Object.keys(C.dungeons).every(function (d) { return !C.dungeons[d].paper; }), '計算用紙の 知らせ(paper)は 使っていない(ほかの 大地と 同じ)');
      ok(!/"kari|"かりの |仮/.test(J([C.enemies, C.maps, C.dungeons, C.titles, C.scrolls, C.intro, C.otomo, C.zones])), '仮の ものが のこって いない');
      /* 開く: 天文台への 道は「ひら」、屋根は「あ」、宝箱は 前の まま「あ」 */
      M.furigana.addTable(C.yomi); const rd = function (t) { return M.furigana.cut(t).filter(function (x) { return x[0][0] === '開'; }).map(function (x) { return x[1]; }).join(); }; ok(rd(L.L.event.open) === 'ひら' && rd(C.enemies.zukeiboshi.winLine) === 'あ' && rd('宝箱が 開いた') === 'あ', '「開」の 読み'); M.furigana.addTable();
    }
    /* 道具が 正しいか(読みまちがえると、下の 検査が 意味を なくす) */
    [['√{50}', Math.sqrt(50)], ['5√2', Math.sqrt(50)], ['√{13^2 - 12^2}', 5], ['{72/360}', 0.2], ['25π × 4', 100 * Math.PI], ['3 - (-3)', 6], ['4√2 × √2', 8], ['6 × 3√3 ÷ 2', Math.sqrt(243)], ['2√{10}', Math.sqrt(40)]].forEach(function (t) { ok(near(calc(t[0]), t[1], 1e-9), '計算の 道具 ' + t[0]); });
    ok(rowOk('12 : 20 = 3 : 5') && !rowOk('12 : 20 = 5 : 3') && !rowOk('3 × 4 = 13') && rowOk('3 × 3 = 9、5 × 5 = 25'), '比と 等しい 式の 道具');
    ok(near(DEG([0, 0], [1, 0], [0, 1]), 90, 1e-9) && near(DEG([0, 0], [1, 0], [-1, -0.0001]), 180, 0.01) && AREA([[0, 0], [4, 0], [4, 3]]) === 6, '図を 測る 道具');
    { const L = ['AB = AC、BM = CM、AM は 共通', 'だから、3組の 辺が それぞれ 等しい', 'この 条件から、△ABM ≡ △ACM', '合同なら 対応する 角は 等しい。∠B = ∠C']; ok(perms(4).length === 24 && proofOk(L) && !proofOk([L[1], L[0], L[2], L[3]]) && !proofOk([L[0], L[2], L[1], L[3]]) && !proofOk(L.slice(0, 3).concat(['合同なら 対応する 角は 等しい。∠B = ∠M'])), '証明の 順を たしかめる 道具'); }
    /* 1√、√1、1π、1x、0x を 出さない(11π・√{10}・√13・21x は よい) */
    const NG = /(^|[^\d.])[01](?:[√πxyabcdh](?![a-zA-Z]))|√(?:\{1\}|1(?!\d))/;
    ok(['1√3', '√1', '√{1}', '1π', '1x', '0x', '2 × 1π', '3√1'].every(function (t) { return NG.test(t); }) && ['11π', '√13', '2√{10}', '√{13^2 - 12^2}', '21√3', '1cm', '1つ', '10π', '1cm^2', '1 × π'].every(function (t) { return !NG.test(t); }), '1√ などを さがす 式');
    const fill = function (q) { let i = 0; return q.form ? q.form.replace(/□/g, function () { return U.am(q.answers[i++]); }) : ''; };

    const kinds = {}, K = M.courses['hj-kazu'], big = { 'hj-sector-len': 0 }; let texts = 0, loose = 0, sums = 0, svgs = 0; const lr = {};
    all.forEach(function (id) {
      const set = {}, stop = T.fails();
      for (let i = 0; i < 3000 && T.fails() - stop < 5; i++) {
        const q = M.buildQuestion(C, id, U.makeRng(i * 6271 + 17)), tag = id + ' #' + i + '「' + q.text + '」'; set[M.qSig(q)] = 1;
        ok(T.tryDo(tag + ' の 計算', function () { return right(id, q); }) === true, tag + ': 答え ' + J(q.answers || (q.choices || []).filter(function (c) { return c.ok; })) + ' が 別の 計算か 図と 合わない ' + J(LB(q.fig)));
        ok(!blue(id, q.fig).length && xYellow(q.fig), tag + ': 図に 青い 弧や 数字が ある、または x が 黄色で ない ' + J(blue(id, q.fig)));
        if (q.fig && i % 10 === 0) { const b = blueSvg(M.figure.svg(q.fig)); svgs++; ok(!b.length, tag + ': かいた 図に 青い 弧や 数字が ある ' + b[0]); }
        if (LR.indexOf(id) >= 0) { const v = T.tryDo(tag + ' の 左右', function () { return sayu(id, q); }), z = lr[id] = lr[id] || { ok: 0, none: 0 }; ok(v === true || (v === null && id === 'hj-similar-side'), tag + ': 文に 出る 順と 図の 左右が ちがう ' + J(LB(q.fig))); z[v === null ? 'none' : 'ok']++; }
        [q.text, q.expr || '', fill(q), q.hint].concat(q.explain, q.order || [], LB(q.fig), (q.mistakes || []).map(function (m) { return m.msg || ''; }), (q.choices || []).map(function (c) { return c.text + ' ' + (c.msg || ''); })).forEach(function (t) { texts++; ok(!NG.test(t), tag + ': 1√、√1、1π、1x などが 出る「' + t + '」'); });
        if (id === 'hj-sector-len' && givenOf(q.fig)[0] > 180) big[id]++;
        /* √ の 中が まだ 簡単に なる 答え(√20)と、約分して いない 分数は、数の浜と 同じ「入れ直し」 */
        (q.answers || []).forEach(function (a) {
          const m = /^(\d+)√(\d+)$/.exec(a), p = /^(\d+)\/(\d+)$/.exec(a), u = m ? ['√' + m[1] * m[1] * m[2]] : p ? [p[1] * 2 + '/' + p[2] * 2, p[1] * 3 + '/' + p[2] * 3] : []; if (m || p) ok(M.judgeAny(q, [a]).result === 'correct', tag + ': 正解 ' + a);
          u.forEach(function (x) { loose++; [false, true].forEach(function (b) { ok(M.judgeAny(q, [x], b).result === 'unsimplified', tag + ': ' + x + ' は 入れ直し ' + M.judgeAny(q, [x], b).result); }); });
        });
        if (/hj-(tri-45|tri-30|pyth-root|pyth-full|dist|equi|box-diag)/.test(id)) ok(q.keys.indexOf('√') >= 0, tag + ': √ の キー');
        /* 解説の 中の 数だけの 式も 正しい */
        q.explain.forEach(function (t) { (t.match(/[-+×÷=:()\d.^{}/√π ]+|[^-+×÷=:()\d.^{}/√π ]+/g) || []).forEach(function (f, k, l) { if (f.trim().split(' = ').length < 2 || /^ *=|= *$/.test(f) || /[a-zA-Z°]$/.test(l[k - 1] || '') || /^[a-zA-Z°]/.test(l[k + 1] || '')) return; sums++; ok(T.tryDo(tag + ' の 解説', function () { return rowOk(f.trim()); }) === true, tag + ': 解説の 式「' + f + '」'); }); });
      }
      kinds[id] = Object.keys(set).length; ok(kinds[id] >= 15, id + ': 種類が 15 以上(' + kinds[id] + ')');
    });
    ok(svgs > 8000 && LR.every(function (id) { return lr[id].ok >= 1000 && (id === 'hj-similar-side' ? lr[id].none >= 1000 : !lr[id].none); }), '図の 色と 左右を 調べた 数 ' + svgs + ' ' + J(lr));
    ok(loose > 5000 && big['hj-sector-len'] > 300, '入れ直しに なる 答え ' + loose + '・180° より 大きい おうぎ形 ' + big['hj-sector-len']);
    /* 数の浜の √ と 分数の 型も 同じ「入れ直し」(同じ 扱いの 確かめ) */
    if (K) for (let i = 0; i < 300; i++) { const q = M.buildQuestion(K, 'hj-sqrt-simplify', U.makeRng(i)), m = /^(\d+)√(\d+)$/.exec(q.answers[0]), z = M.buildQuestion(K, 'hj-frac-reduce', U.makeRng(i)), p = z.answers[0].split('/'); if (m) ok(M.judgeAny(q, ['√' + m[1] * m[1] * m[2]]).result === 'unsimplified', '数の浜の √ の 型 ' + q.answers[0]); if (p.length === 2) ok(M.judgeAny(z, [p[0] * 2 + '/' + p[1] * 2]).result === 'unsimplified', '数の浜の 分数の 型 ' + z.answers[0]); }
    ok(J(C.heavy) === J(['hj-equi', 'hj-box-diag', 'hj-cyl-surface']), '計算用紙を 使う 型');

    /* お手本 */
    ok(J(O.list(C)) === J(Object.keys(C.types)) && O.list(C).length === 47, 'お手本は 47個、型と 同じ 順');
    const hits = []; let figs = 0; Object.keys(C.otehon).forEach(function (id) {
      const D = C.otehon[id], L = D.steps.concat(D.after); [D.title, D.q, D.ans, D.next].concat(D.think, L.map(function (s) { return s.e; }), L.map(function (s) { return s.t; }), L.map(function (s) { return s.head || ''; })).forEach(function (t) { if (NG.test(t)) hits.push(id + ' ' + t); });
      ok(AFTER[id] && AFTER[id].length === D.after.length, 'お手本 ' + id + ': 答えの あとの 行の 数');
      O.stages(D, false).forEach(function (s, k) { if (!s.fig) return; figs++; ok(!/[\u3400-\u9fff々ァ-ヶ]/.test(J(s.fig)), 'お手本 ' + id + ' ' + k + ': 図の 言葉は ひらがなだけ'); ok(item(s.fig, 'angle').every(function (a) { return !/^\d+°$/.test(a.label || '') || near(DEG(a.at, a.a, a.b), N(a.label)[0], 0.6); }), 'お手本 ' + id + ' ' + k + ': 角の 大きさが 数と ちがう ' + J(item(s.fig, 'angle').map(function (a) { return [a.label, DEG(a.at, a.a, a.b).toFixed(1)]; }))); });
    });
    ok(hits.length === 0, 'お手本に 1√ などが ない ' + J(hits)); ok(figs > 200, 'お手本の 図の 数 ' + figs);
    ok(J(C.otehon['hj-proof-order'].steps.map(function (s) { return s.e.replace(/\n/g, ''); })) === J((function () { for (let i = 0; i < 4000; i++) { const q = M.buildQuestion(C, 'hj-proof-order', U.makeRng(i)); if (isExample('hj-proof-order', q)) return q.order; } return null; })()), 'お手本の 証明が、問題の 正しい 順と 同じ');
    /* 図だけで 決まる 型: お手本の あとの 練習を 2000回 作って、例と 同じ 問題が 0回 */
    const only = Object.keys(C.otehon).filter(function (id) { return C.otehon[id].same; }); only.forEach(function (id) { const D = C.otehon[id], R = U.makeRng(20261227), sd = function () { return Math.floor(R.next() * 4294967296); }, main = M.buildQuestion(C, id, U.makeRng(3)); let n = 0; for (let i = 0; i < 2000; i++) { const p = O.practice(C, id, main, sd); if (!p || isExample(id, p, D)) n++; } ok(n === 0, 'お手本 ' + id + ': 練習 2000回で 例と 同じ 問題 ' + n + '回'); });
    if (T.fails() === n0) console.log('  種類の 数: ' + Object.keys(kinds).map(function (k) { return k + ' ' + kinds[k]; }).join('、') + '(文字 ' + texts + '・解説の 式 ' + sums + '・図 ' + figs + '・入れ直し ' + loose + ')');
  }
};
