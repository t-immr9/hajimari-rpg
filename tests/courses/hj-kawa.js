/* ============================================================
 * 「変化の川」だけの 表と 検査。tests/check.js(と 画面の 検査)が 読む。1つで 動かすときは node tests/check.js hj-kawa
 * 書き方は docs/new-course.md。どの 大地にも 同じ 検査は tests/check.js に ある
 * ============================================================ */
'use strict';
const J = JSON.stringify;

/* 式の 計算。画面に 出る 文字だけを 読む(型の 中の 計算は 使わない)。env = { x: 3 } の ように 文字の 値を わたす。
   3x、ax^2、-x、{4/6}、{a/x}、(-2)^2、3(x - 1)、0.28、× ÷ が 読める。読めなければ エラー */
function calc(src, env) {
  const S = String(src).replace(/\s/g, ''); let i = 0;
  const bad = function () { throw new Error('読めない 式 ' + src); };
  const add = function () { let v = mul(); while (S[i] === '+' || S[i] === '-') { const o = S[i++], w = mul(); v = o === '+' ? v + w : v - w; } return v; };
  const mul = function () { let v = una(); while (S[i] === '×' || S[i] === '÷') { const o = S[i++], w = una(); v = o === '×' ? v * w : v / w; } return v; };
  const una = function () { if (S[i] === '-') { i++; return -una(); } if (S[i] === '+') { i++; return una(); } let v = pow(); while (i < S.length && /[a-z({]/.test(S[i])) v *= pow(); return v; };
  const pow = function () { let v = atom(); if (S[i] !== '^') return v; i++; if (!/\d/.test(S[i] || '')) bad(); return Math.pow(v, +S[i++]); };
  const atom = function () {
    const c = S[i] || '';
    if (c === '(') { i++; const v = add(); if (S[i++] !== ')') bad(); return v; }
    if (c === '{') { i++; const v = add(); if (S[i++] !== '/') bad(); const w = add(); if (S[i++] !== '}') bad(); return v / w; }
    if (/[a-z]/.test(c)) { i++; if (!env || typeof env[c] !== 'number') bad(); return env[c]; }
    const m = /^\d+(\.\d+)?/.exec(S.slice(i)); if (!m) bad(); i += m[0].length; return +m[0];
  };
  const v = add(); if (i !== S.length) bad(); return v;
}
const same = function (a, b) { return typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)); };
const N = function (t) { return (String(t).match(/-?\d+(?:\.\d+)?/g) || []).map(Number); };
const gcd = function (a, b) { return b ? gcd(b, a % b) : Math.abs(a); };
/* 「左 = 右」「A : B = C : D」が 正しいか。× や ÷ の ある 比は 前どうし・後ろどうしが 同じ、数だけの 比は 割合が 同じ。= が なければ 計算できる こと */
function rowOk(t, env) {
  const p = t.split(' = ');
  if (!/ : /.test(t)) { const v = p.map(function (u) { return calc(u, env); }); return v.every(function (x) { return isFinite(x) && same(x, v[0]); }); }
  const r = p.map(function (u) { const s = u.split(' : '); if (s.length !== 2) throw new Error('比で ない ' + t); return s.map(function (w) { return calc(w, env); }); }), eq = /[×÷]/.test(t);
  return r.every(function (s) { return eq ? same(s[0], r[0][0]) && same(s[1], r[0][1]) : same(s[0] * r[0][1], s[1] * r[0][0]); });
}
/* 「y = -2x + 5」の 右がわ → x の 関数 */
const fn = function (t) { const m = /^y = (.+)$/.exec(t); if (!m) throw new Error('y の 式で ない ' + t); return function (x) { return calc(m[1], { x: x }); }; };
/* 文の 中の「y = …」の 式(さいしょに 出る もの) */
const eqIn = function (t) { const m = /y = -?(?:\d*x(?:\^2)?|\d+)(?: [-+] \d*x| [-+] \d+)?/.exec(t); if (!m) throw new Error('式が ない ' + t); return m[0]; };
/* f(x) = 0 に なる 整数(1つだけ) */
const root = function (f) { const h = []; for (let x = -60; x <= 60; x++) if (same(f(x), 0)) h.push(x); if (h.length !== 1) throw new Error('0 に なる 所が 1つで ない ' + h); return h[0]; };
/* 「x = 2 の とき y = 6」に 合う 整数の a(y = ax、y = {a/x}、y = ax^2)。1つだけ */
function findA(rhs, x, y) { const h = []; for (let a = -2500; a <= 2500; a++) if (same(calc(rhs, { a: a, x: x }), y)) h.push(a); if (h.length !== 1) throw new Error('a が 1つで ない ' + rhs + ' ' + h); return h[0]; }
const at = function (t) { const m = /x = (-?\d+) の とき y = (-?\d+)/.exec(t); if (!m) throw new Error('x と y が ない ' + t); return [+m[1], +m[2]]; };
/* ならんだ 数「3点、5点、9点」→ [3, 5, 9] */
const listIn = function (t) { const m = /-?\d+[^\d、。 ]*(?:、-?\d+[^\d、。 ]*){2,}/.exec(t); if (!m) throw new Error('数の ならびが ない ' + t); return N(m[0]); };
const up = function (l) { return l.slice().sort(function (a, b) { return a - b; }); };
const med = function (l) { const s = up(l), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
/* 四分位数: 数が 奇数こなら まん中を のぞいて 前半と 後半に 分ける */
const quart = function (l) { const s = up(l), h = Math.floor(s.length / 2); return [med(s.slice(0, h)), med(s), med(s.slice(s.length - h))]; };

/* 文の「ぐう数」「3 の 倍数」「4以下」などを 調べる 関数に する */
function cond(t) {
  let m; if (/ぐう数/.test(t)) return function (n) { return n % 2 === 0; }; if (/き数/.test(t)) return function (n) { return n % 2 === 1; };
  if ((m = /(\d+) の 倍数/.exec(t))) return function (n) { return n % +m[1] === 0; }; if ((m = /(\d+) の 約数/.exec(t))) return function (n) { return +m[1] % n === 0; };
  if ((m = /(\d+)以下/.exec(t))) return function (n) { return n <= +m[1]; }; if ((m = /(\d+)以上/.exec(t))) return function (n) { return n >= +m[1]; };
  throw new Error('条件が 読めない ' + t);
}
/* 1回だけの 確率: 文を 読んで、全部の 場合を ならべて 数える。[当てはまる 数, 全部の 数] */
function one(t) {
  const all = [], cnt = function (f) { return [all.filter(f).length, all.length]; }; let m;
  if (/^さいころを 1回 投げる。/.test(t)) { for (let i = 1; i <= 6; i++) all.push(i); return cnt(cond(t.split('。')[1])); }
  if ((m = /^1 から (\d+) までの 番号の カードが 1まいずつ ある。1まい 引いて、(.+) カードが 出る/.exec(t))) { for (let i = 1; i <= +m[1]; i++) all.push(i); return cnt(cond(m[2])); }
  if ((m = /^くじが (\d+)まい あり、その 中に 当たりが (\d+)まい ある。1まい 引いて、(当たり|はずれ)が 出る/.exec(t))) { for (let i = 0; i < +m[1]; i++) all.push(i < +m[2] ? '当たり' : 'はずれ'); return cnt(function (c) { return c === m[3]; }); }
  if ((m = /^円の 板を 同じ 大きさの (\d+)こに 分け、(\d+)こに 色を ぬった。.+色の (ある|ない) 所を さす/.exec(t))) { for (let i = 0; i < +m[1]; i++) all.push(i < +m[2] ? 'ある' : 'ない'); return cnt(function (c) { return c === m[3]; }); }
  if ((m = /^(.+) 入った ふくろから、玉を 1こ 取り出す。(\S+) 玉が 出る/.exec(t))) { m[1].split('、').forEach(function (s) { const b = /^(\S+) 玉が (\d+)こ$/.exec(s); if (!b) throw new Error('玉が 読めない ' + s); for (let i = 0; i < +b[2]; i++) all.push(b[1]); }); return cnt(function (c) { return c === m[2]; }); }
  throw new Error('読めない 確率の 文 ' + t);
}
/* さいころ 2つ: 条件に 合う ます [大きい, 小さい] */
function two(t) {
  let m, f; const s = t.replace(/^.+投げる。/, '');
  if ((m = /出る 目の (和|差|積)が (\d+)(以下|以上)?\s?(?:に なる|なら|$)/.exec(s)) || (m = /^(和|差|積)が (\d+)()/.exec(s))) f = function (a, b) { const v = m[1] === '和' ? a + b : m[1] === '差' ? Math.abs(a - b) : a * b; return m[3] === '以下' ? v <= +m[2] : m[3] === '以上' ? v >= +m[2] : v === +m[2]; };
  else if (/^2つとも 同じ 目/.test(s)) f = function (a, b) { return a === b; };
  else if ((m = /^少なくとも 1つは (\d) の 目/.exec(s))) f = function (a, b) { return a === +m[1] || b === +m[1]; };
  else if ((m = /^2つとも (.+) 目が/.exec(s))) { const c = cond(m[1]); f = function (a, b) { return c(a) && c(b); }; }
  else throw new Error('読めない さいころの 文 ' + t);
  const hit = []; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (f(a, b)) hit.push([a, b]); return hit;
}
const SEC = { '秒': 1, '分': 60, '時': 3600 }, MET = { m: 1, km: 1000 };
const item = function (f, t, n) { const l = f.items.filter(function (i) { return i.t === t; }); if (n !== undefined && l.length !== n) throw new Error('図の ' + t + ' の 数 ' + l.length); return l; };

/* 答えを、画面の 文字と 図の データだけから 確かめる。もどり値は 合って いるか */
function right(id, q) {
  const t = q.text, a = q.answers || [], v = a.map(function (s) { return /\//.test(s) ? calc('{' + s + '}') : Number(s); }); let m;
  if (/^hj-(linear|para)-dir$/.test(id)) {      // 選ぶ 型: x が -2、0、2 の ときの 高さを くらべる
    const f = fn(q.expr), l = f(-2), c = f(0), r = f(2), ok = q.choices.filter(function (x) { return x.ok; }); if (ok.length !== 1) return false;
    return ok[0].text === (id === 'hj-linear-dir' ? (r > l ? '上がる' : r < l ? '下がる' : 'ずっと 同じ 高さ') : same(l + r, 2 * c) ? (r > l ? '右上がりの 直線' : '右下がりの 直線') : l + r > 2 * c ? '上に 開く 曲線' : '下に 開く 曲線');
  }
  if (id === 'hj-para-width') {      // 選ぶ 型: 同じ x で いちばん はやく 高く(低く)なる ものが、いちばん せまい
    const h = q.choices.map(function (c) { return Math.abs(fn(c.text)(10)); }), top = Math.max.apply(null, h); return q.choices.length === 3 && new Set(h).size === 3 && q.expr === q.choices.map(function (c) { return c.text; }).join('、') && q.choices.every(function (c, i) { return !!c.ok === (h[i] === top); });
  }
  if (!v.length || !v.every(isFinite)) return false;
  switch (id) {
    case 'hj-ratio-simplify': {
      if (q.expr) m = [0].concat(q.expr.split(' : ')); else { const w = /^(\S+?)い? ?(?:おりがみが |リボンが )?(\d+)(?:まい|cm|mL)(?:、| と )(\S+?)い? ?(?:おりがみが |リボンが )?(\d+)(?:まい|cm|mL) .+。(\S+)と (\S+)の (?:まい数|長さ|量)の 比を/.exec(t); if (!w || w[1] !== w[5] || w[3] !== w[6]) return false; m = [0, w[2], w[4]]; }
      return v[0] * m[2] === v[1] * m[1] && gcd(v[0], v[1]) === 1 && v[0] > 0;
    }
    case 'hj-ratio-blank': {
      if (q.expr) return rowOk(q.expr, { x: v[0] }) && !rowOk(q.expr, { x: v[0] + 1 });
      const w = /(\S+?)い?(?: ビーズ)?と (\S+?)い?(?: ビーズ)?(?:を、|の 比が )(\d+) : (\d+) .+。(\S+?)[がを] (\d+)(mL|こ|cm) (?:の とき|使うと)、(\S+?)は 何(mL|こ|cm) ?か。$/.exec(t); if (!w || w[5] === w[8] || w[7] !== w[9]) return false;
      const k = w[5] === w[1] ? [+w[6], v[0]] : [v[0], +w[6]]; return [w[1], w[2]].indexOf(w[5]) >= 0 && [w[1], w[2]].indexOf(w[8]) >= 0 && k[0] * w[4] === k[1] * w[3];
    }
    case 'hj-pct-ten': m = N(t); return m.length === 4 && m[1] === 10 && m[0] === 10 * m[2] && v[0] * 100 === m[0] * m[3];
    case 'hj-pct-off': m = N(t)[0]; return /増し|ふやした|ふえた/.test(t) ? v[0] === 100 + m : /引きで|ぬいた。残り|まで 読んだ。まだ/.test(t) && v[0] === 100 - m;
    case 'hj-pct-rate': { m = N(t); const p = /シュート|去年/.test(t) ? [m[1], m[0]] : [m[0], m[1]]; return m.length === 2 && v[0] * p[1] === 100 * p[0]; }
    case 'hj-pct-base': { m = N(t); const p = /水そう/.test(t) ? [m[1], m[0]] : m; return m.length === 2 && new RegExp(p[0] + '%').test(t) && v[0] * p[0] === 100 * p[1]; }
    case 'hj-speed-dist': m = /(秒|分|時)速 (\d+)(k?m) で (\d+)(秒|分|時)間 .+何(k?m) か。$/.exec(t); return !!m && m[1] === m[5] && m[3] === m[6] && v[0] === m[2] * m[4];
    case 'hj-speed-speed': m = /が (\d+)(k?m) の 道のりを (\d+)(秒|分|時)間で .+速さは (秒|分|時)速 何(k?m) か。$/.exec(t); return !!m && m[4] === m[5] && m[2] === m[6] && v[0] * m[3] === +m[1] && q.form === m[5] + '速 □ ' + m[6];
    case 'hj-speed-time': m = /(秒|分|時)速 (\d+)(k?m) で (\d+)(k?m) .+何(秒|分|時)間か。$/.exec(t); return !!m && m[1] === m[6] && m[3] === m[5] && v[0] * m[2] === +m[4];
    case 'hj-speed-unit': m = /(秒|分|時)速 (\d+)(k?m) で .+これは (秒|分|時)速 何(k?m) か。$/.exec(t); return !!m && q.form === m[4] + '速 □ ' + m[5] && same(m[2] * MET[m[3]] / SEC[m[1]], v[0] * MET[m[5]] / SEC[m[4]]);
    case 'hj-unit-rate': m = N(t); return m.length === 3 && m[2] === 1 && v[0] * m[0] === m[1];
    case 'hj-mean': case 'hj-median': {
      const l = listIn(t), n = /^(?:本を|ゲームを )?\s?(\d+)(?:回|つの)/.exec(t); if (n && +n[1] !== l.length) return false;
      return id === 'hj-mean' ? v[0] * l.length === l.reduce(function (x, y) { return x + y; }) : l.filter(function (x) { return x < v[0]; }).length === l.filter(function (x) { return x > v[0]; }).length && med(l) === v[0];
    }
    case 'hj-prop-a': case 'hj-inv-a': case 'hj-para-a': {
      m = { 'hj-prop-a': 'ax', 'hj-inv-a': '{a/x}', 'hj-para-a': 'ax^2' }[id]; const p = at(t); if (t.indexOf('y = ' + m) < 0 || (id === 'hj-para-a') !== /ax\^2/.test(t)) return false;
      if (/ (?:反)?比例し/.test(t) && !{ 'hj-prop-a': /x に 比例し/, 'hj-inv-a': /x に 反比例し/, 'hj-para-a': /x の 2乗に 比例し/ }[id].test(t)) return false; return findA(m, p[0], p[1]) === v[0];
    }
    case 'hj-prop-val': case 'hj-para-val': {
      const f = fn(eqIn(t)), x = /x = (-?\d+) の とき、y の 値/.exec(t); if (!x || (id === 'hj-para-val') !== /x\^2/.test(t)) return false;
      const w = /1m の 重さが (\d+)g/.exec(t) || /タイルを (\d+)まい/.exec(t); return f(+x[1]) === v[0] && (!w || f(1) === +w[1]);
    }
    case 'hj-prop-table': {      // 文と 表の 両方から。y ÷ x が 同じ
      const p = at(t), w = /。x = (\d+) の とき、y の 値を 求めよ。$/.exec(t), f = q.fig; if (!w || !/x に 比例し/.test(t) || f.type !== 'table' || f.head[0] !== 'x' || f.rows.length !== 1 || f.rows[0][0] !== 'y') return false;
      const col = function (x) { return f.rows[0][f.head.indexOf(String(x))]; }; return +f.head[1] < +f.head[2] && col(p[0]) === String(p[1]) && col(w[1]) === '？' && v[0] * p[0] === p[1] * w[1];
    }
    case 'hj-inv-val': { m = /y = (-?\{\d+\/x\}) で、x = (-?\d+) の とき、y の 値を 求めよ。$/.exec(t); const s = /面積が (\d+)cm/.exec(t); return !!m && same(calc(m[1], { x: +m[2] }), v[0]) && (!s || +m[2] * v[0] === +s[1]) && (!/水を|面積/.test(t) || (+m[2] > 0 && v[0] > 0)); }
    case 'hj-linear-b': { m = /y = (-?\d+)x \+ b (?:は、点 \((-?\d+), (-?\d+)\) を 通る。|で、x = (-?\d+) の とき y = (-?\d+)。)/.exec(t); return !!m && +m[1] * (m[2] || m[4]) + v[0] === +(m[3] || m[5]); }
    case 'hj-para-x': { const f = fn(eqIn(t)), y = /で、y = (-?\d+) (?:に なる|の とき)/.exec(t), w = /タイルを (\d+)まい/.exec(t); return !!y && /x\^2/.test(t) && v[0] > 0 && f(v[0]) === +y[1] && (!w || f(1) === +w[1]) && [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(function (x) { return f(x) === +y[1]; }).length === 1; }
    case 'hj-prob-count': { const n = /(?:が|玉が) (\d+)(まい|こ) (?:あり|ある|入って)/.exec(t), k = /確率は \{(\d+)\/(\d+)\}/.exec(t); return !!n && !!k && gcd(+k[1], +k[2]) === 1 && v[0] * k[2] === n[1] * k[1] && v[0] > 0 && v[0] < +n[1] && q.form === '□ ' + n[2] && new RegExp('何' + n[2] + ' あるか。$').test(t); }
    case 'hj-prop-two': case 'hj-inv-two': {
      const p = at(t), w = /。(x|y) = (-?\d+) の とき、(x|y) の 値を 求めよ。$/.exec(t), inv = id === 'hj-inv-two'; if (!w || w[1] === w[3] || q.form !== w[3] + ' = □' || /反比例/.test(t) !== inv) return false;
      const x = w[1] === 'x' ? +w[2] : v[0], y = w[1] === 'y' ? +w[2] : v[0]; return inv ? x * y === p[0] * p[1] : x * p[1] === y * p[0];
    }
    case 'hj-coord-read': { const p = item(q.fig, 'point', 1)[0]; m = /^図の 点([ABP]) の/.exec(t); return !!m && m[1] === p.label && p.p[0] === v[0] && p.p[1] === v[1]; }
    case 'hj-linear-read': { const f = fn(q.expr); return f(0) === v[1] && [1, 4, -3].every(function (x) { return f(x) - f(x - 1) === v[0]; }); }
    case 'hj-linear-graph': {      // 点 2つから 傾きを 出し、点も 直線の はしも 同じ 直線の 上。直線は 方眼の 外まで のび、はしの 点を 通りぬける
      const p = item(q.fig, 'point', 2).map(function (i) { return i.p; }), s = item(q.fig, 'seg', 1)[0], k = (p[1][1] - p[0][1]) / (p[1][0] - p[0][0]); return p[0][0] < p[1][0] && k === v[0] && [s.a, s.b].every(function (e) { return same(e[1] - p[0][1], k * (e[0] - p[0][0])) && Math.max(Math.abs(e[0]), Math.abs(e[1])) > 5.5; });
    }
    case 'hj-linear-rate': m = /x が (\d+) 増えると y が (\d+) (増える|へる)。/.exec(t); return !!m && v[0] * m[1] === (m[3] === 'へる' ? -m[2] : +m[2]);
    case 'hj-linear-dy': { const f = fn(eqIn(t)); m = /x が (\d+) 増える とき/.exec(t); return !!m && [0, 3, -5].every(function (x) { return f(x + +m[1]) - f(x) === v[0]; }); }
    case 'hj-linear-two': m = N(t.split('を 通る')[0].slice(2)); return m.length === 4 && m[0] !== m[2] && v[0] * m[0] + v[1] === m[1] && v[0] * m[2] + v[1] === m[3];
    case 'hj-linear-cross': { const l = q.expr.split('、').map(fn); return l.length === 2 && l.every(function (f) { return f(v[0]) === v[1]; }) && l[0](v[0] + 1) !== l[1](v[0] + 1); }
    case 'hj-para-rate-step': case 'hj-para-rate': {
      const f = fn(eqIn(t)); let p, y;
      if ((m = /x が (-?\d+) から (-?\d+) まで 増えると、y は (-?\d+) から (-?\d+) まで/.exec(t))) { p = [+m[1], +m[2]]; y = [+m[3], +m[4]]; } else if ((m = /x = (-?\d+) で y = (-?\d+)、x = (-?\d+) で y = (-?\d+)。/.exec(t))) { p = [+m[1], +m[3]]; y = [+m[2], +m[4]]; }
      else if ((m = /x が (-?\d+) から (-?\d+) まで 増える/.exec(t) || /x が (-?\d+) の 点と、x が (-?\d+) の 点/.exec(t) || /、(\d+)秒後から (\d+)秒後まで/.exec(t)) && id === 'hj-para-rate') p = [+m[1], +m[2]];
      return !!p && p[0] < p[1] && (y ? f(p[0]) === y[0] && f(p[1]) === y[1] : id === 'hj-para-rate') && same(f(p[0]) + v[0] * (p[1] - p[0]), f(p[1]));
    }
    case 'hj-para-range': { const f = fn(eqIn(t)); m = /で、(-?\d+) ≦ x ≦ (-?\d+) の とき/.exec(t); let hi = -Infinity, lo = Infinity; for (let i = m[1] * 100; i <= m[2] * 100; i++) { hi = Math.max(hi, f(i / 100)); lo = Math.min(lo, f(i / 100)); } return +m[1] < +m[2] && same(hi, v[0]) && same(lo, v[1]); }      // 0.01 ずつ 全部 調べる
    case 'hj-class-val': m = /(\d+)(g|m|cm|点)?以上 (\d+)(g|m|cm|点)?未満/.exec(t); return !!m && m[2] === m[4] && v[0] - m[1] === m[3] - v[0] && +m[1] < +m[3];
    case 'hj-rel-freq': { const n = /(\d+)(?:にん|この|ひき)/.exec(t), k = /階級に (\d+)(?:にん|こ|ひき) 入った/.exec(t); return !!n && !!k && /^0\.\d{1,2}$/.test(a[0]) && !/0$/.test(a[0]) && same(v[0] * n[1], +k[1]); }
    case 'hj-quartile-box': { const x = q.fig.rows[0].v; m = /箱ひげ図の、(四分位範囲|範囲|中央値)を/.exec(t); return q.fig.rows.length === 1 && x.every(function (n, i) { return !i || n > x[i - 1]; }) && v[0] === (m[1] === '範囲' ? x[4] - x[0] : m[1] === '中央値' ? x[2] : x[3] - x[1]); }
    case 'hj-prob-one': { const r = one(t); return r[0] > 0 && r[0] < r[1] && same(v[0], r[0] / r[1]); }
    case 'hj-prob-dice2': return same(v[0], two(t).length / 36);
    case 'hj-quartile-calc': { const l = listIn(t), k = quart(l), n = /ならべた (\d+)この|^ゲームを (\d+)回/.exec(t); return J(l) === J(up(l)) && (!n || +(n[1] || n[2]) === l.length) && v[0] === k[2] - k[0]; }
    case 'hj-linear-area': { const f = fn(eqIn(t)); return v[0] * 2 === Math.abs(f(0) * root(f)); }
    case 'hj-pct-word': { m = /(\d+)円.+?(\d+)%(引き|増し|の 利益を 足して)/.exec(t); return !!m && N(t).length === 2 && v[0] * 100 === m[1] * (100 + (m[3] === '引き' ? -m[2] : +m[2])); }
    case 'hj-sample-est': { const n = /(?:いも|部品|たね) (\d+)個から|合わせて (\d+)個/.exec(t), s = /くじで (\d+)個を|よく まぜて (\d+)個 取り出す/.exec(t), k = /(?:いもが|不良品が|まくと、|赤い 玉は) ?(\d+)個/.exec(t); return !!n && !!s && !!k && v[0] * (s[1] || s[2]) === k[1] * (n[1] || n[2]); }
  }
  throw new Error('検査の ない 型 ' + id);
}

/* お手本の 1行の 文字の 値。例か 見出しから 出す(行の 式は 使わない) */
function env(id, D, s) {
  const h = s && s.head ? s.head.replace(/ なら$/, '') : '', q = D.q; let m;
  switch (id) {
    case 'hj-ratio-blank': return {};
    case 'hj-prop-a': case 'hj-inv-a': case 'hj-para-a': { const p = at(h || q); return { x: p[0], y: p[1], a: findA({ 'hj-prop-a': 'ax', 'hj-inv-a': '{a/x}', 'hj-para-a': 'ax^2' }[id], p[0], p[1]) }; }
    case 'hj-prop-val': { const f = fn(eqIn(h || q)), x = +/x = (-?\d+)/.exec(h || q)[1]; return { x: x, y: f(x) }; }
    case 'hj-para-val': return { y: fn(eqIn(q))(2) };
    case 'hj-coord-read': { const p = h ? N(h) : item(D.fig, 'point', 1)[0].p; return { x: p[0], y: p[1] }; }
    case 'hj-prop-two': case 'hj-inv-two': {
      const inv = id === 'hj-inv-two', p = at(/の とき y =/.test(h) ? h : q), a = inv ? p[0] * p[1] : p[1] / p[0], w = /(?:。|^)(x|y) = (-?\d+) の とき(?:、|の)/.exec(h || q); if (!w) return { a: a };
      const o = inv ? a / w[2] : w[1] === 'x' ? a * w[2] : w[2] / a; return w[1] === 'x' ? { a: a, x: +w[2], y: o } : { a: a, x: o, y: +w[2] };
    }
    case 'hj-prop-table': { const p = at(q); return { y: p[1] / p[0] * /。x = (\d+)/.exec(q)[1] }; }
    case 'hj-inv-val': { const m = /y = (\{\d+\/x\}) で、x = (-?\d+)/.exec(q); return { y: calc(m[1], { x: +m[2] }) }; }
    case 'hj-linear-b': { const m = /y = (-?\d+)x \+ b.+\((-?\d+), (-?\d+)\)/.exec(h || q); return { b: m[3] - m[1] * m[2] }; }
    case 'hj-para-x': { const f = fn(eqIn(h || q)), y = +/で、? ?y = (-?\d+)/.exec(h || q)[1]; return { x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(function (x) { return f(x) === y; })[0] }; }
    case 'hj-linear-dir': return { y: fn(h || q)(1) };
    case 'hj-linear-read': return { x: 7 };
    case 'hj-linear-rate': return {};
    case 'hj-linear-two': { const p = N((h || q.split('を 通る')[0].slice(2))); const a = (p[3] - p[1]) / (p[2] - p[0]); return { a: a, b: p[1] - a * p[0] }; }
    case 'hj-linear-cross': { const l = (h || q).split('、').map(fn), x = root(function (n) { return l[0](n) - l[1](n); }); return { x: x, y: l[0](x) }; }
    case 'hj-linear-area': { const f = fn(eqIn(h || q)); return { x: root(f), y: s && /^y/.test(s.e) ? f(0) : 0 }; }
  }
  return {};
}
/* 「=」で つなぐ だけでは 正しさが 分からない 行(数の ならび・読み取った 数)。上から 順の、あるべき 文字 */
const L5 = [2, 4, 7, 9, 12], Q7 = [3, 4, 6, 9, 10, 13, 15];
const LISTS = {
  'hj-median': { 0: up(N('7、2、12、4、9')).join('、'), 1: L5.slice(1, 4).join('、'), 2: String(med(L5)) },
  'hj-quartile-calc': { 0: String(quart(Q7)[1]), 1: Q7.slice(0, 3).join('、'), 2: Q7.slice(4).join('、') },
  'hj-quartile-box': { 0: '6', 1: '14', 4: '8' }, 'hj-prob-one': { 0: [1, 2, 3, 4, 5, 6].join('、'), 1: [1, 2, 3, 4, 5, 6].filter(cond('4以下')).join('、') },
  'hj-coord-read': { 2: '( -2 , 4 )' }, 'hj-para-width': { 0: '2', 1: '5', 2: '{1/2}' }
};
/* 答えの あとの 行の、さいごの 値(見出しの 問題を ここで 計算した もの)。null は 比や 2つの 値で、行の 中だけで 見る */
const AFTER = {
  'hj-ratio-simplify': [null], 'hj-ratio-blank': [20 / 12 * 3, null], 'hj-pct-ten': [400 * 0.7], 'hj-pct-off': [100 * 1.2, 100 - 8], 'hj-pct-rate': [100 * 120 / 160, 100 * 200 / 160], 'hj-pct-base': [120 * 100 / 30],
  'hj-speed-dist': [70 * 5], 'hj-speed-speed': [60 / 4], 'hj-speed-time': [480 / 80], 'hj-speed-unit': [70 / SEC['分'] * SEC['時'], 4 * MET.km], 'hj-unit-rate': [48 / 4], 'hj-mean': [(2 + 3 + 5 + 14) / 4],
  'hj-prop-table': [24 * 2 / 6], 'hj-inv-val': [12 / -4], 'hj-linear-b': [1 + 2 * 3], 'hj-para-x': [-27 / -3], 'hj-para-width': [], 'hj-prob-count': [20 * 3 / 4],      // 2027-01-02 に 足した 型
  'hj-prop-a': [-5], 'hj-prop-val': [-15, 15], 'hj-inv-a': [-14], 'hj-coord-read': [null, null], 'hj-prop-two': [28 / 4, -15 / 3], 'hj-inv-two': [24 / 6, 24 / 12],
  'hj-linear-dir': [3, 4], 'hj-linear-read': [null, -1], 'hj-linear-graph': [-2 / 1, 4 / 2], 'hj-linear-rate': [-10 / 5], 'hj-linear-dy': [-4 * 2], 'hj-linear-two': [(-5 - 4) / (4 - 1), 3 - 2 * (13 - 3) / (4 - 2)], 'hj-linear-cross': [-6, 2],
  'hj-para-val': [3 * 4, -3 * 4], 'hj-para-a': [-20 / 4], 'hj-para-dir': [-4, 3], 'hj-para-rate-step': [-16 + 1], 'hj-para-range': [null, -4], 'hj-para-rate': [2 + 4, -3 + 1],
  'hj-median': [med([3, 5, 7, 9, 11, 14])], 'hj-class-val': [(40 + 44) / 2], 'hj-rel-freq': [30 / 200], 'hj-quartile-box': [18 - 2, 8], 'hj-prob-one': [7], 'hj-prob-dice2': [two('差が 3 なら').length / 36, two('積が 12 なら').length / 36],
  'hj-quartile-calc': [quart([2, 4, 6, 7, 10, 11, 13, 16])[2] - quart([2, 4, 6, 7, 10, 11, 13, 16])[0]], 'hj-linear-area': [2 * 6 / 2], 'hj-pct-word': [600 * 1.3, 800 * 0.75], 'hj-sample-est': [300 * 2 / 10]
};
/* お手本の 1行が 正しいか(全部の 型を ここで 見る) */
function line(id, D, s) {
  const all = D.steps.concat(D.after || []), k = all.indexOf(s), want = (LISTS[id] || {})[k], e = s.e.replace(/\n/g, ''); if (want !== undefined) return e === want;
  try {
    const E = env(id, D, s); if (!e.split('、').every(function (p) { return rowOk(p, E); })) return false;
    if (id === 'hj-linear-read' && /x/.test(e)) return [0, 1, -4].every(function (x) { return rowOk(e, { x: x }); });
    if (k < D.steps.length) return true; const w = AFTER[id][k - D.steps.length]; return w === null || same(calc(e.split(' = ').pop(), E), w);
  } catch (err) { return false; }
}

/* お手本の 図: 書いて ある 数と、かいた 形が 合うか。合わない 所の 文(なければ '') */
function figWrong(f, E) {
  const num = function (t) { const m = /^(-?\d+(?:\.\d+)?)(?:%|えん|km|じかん|ふん|ぷん|こ)?$/.exec(t); return m ? +m[1] : null; }, bad = [], ck = function (c, t) { if (!c) bad.push(t); };
  if (f.type === 'tape') {      // どの 目もりも、左からの 長さに 比例
    [f.top, f.bottom].forEach(function (l) { if (!l) return; ck(l.length === f.at.length, 'テープの 目もりの 数'); const r = []; l.forEach(function (t, i) { if (t === '？') return; const v = num(t); ck(v !== null, 'テープの 目もり ' + t); if (f.at[i] === 0) ck(v === 0, 'テープの 0'); else r.push(v / f.at[i]); }); ck((r.length || l.indexOf('？') >= 0) && r.every(function (x) { return same(x, r[0]); }), 'テープの 目もりが 長さに 合わない ' + J(l)); });
    [f.fill, f.dash].forEach(function (z) { if (z) ck(z.slice(0, 2).every(function (x) { return f.at.indexOf(x) >= 0; }), 'テープを ぬる 所が 目もりに ない'); });
    if (f.cut) ck(f.at.every(function (x) { const u = (f.whole || f.at[f.at.length - 1]) / f.cut; return same(x / u, Math.round(x / u)); }), 'テープの 分ける 線と 目もり');
  } else if (f.type === 'blocks') {
    const all = f.parts.map(function (p) { return p.g.join(''); }).join(''), c = function (r) { return function (s) { return s.split('').filter(function (x) { return r.indexOf(x) >= 0; }).length; }; }, b = c('b'), y = c('y');
    f.parts.forEach(function (p) {
      const g = p.g.join(''), n = p.g[0].length; ck(p.g.every(function (r) { return r.length === n; }), 'マスの 数'); if (p.in) ck(+p.in === g.length, '長方形の 中の 数 ' + p.in); if (/^\d+$/.test(p.left || '')) ck(+p.left === p.g.length, 'たて ' + p.left);
      if (/^\d+$/.test(p.top || '')) ck(+p.top === n, 'よこ ' + p.top); if (/ : /.test(p.top || '')) { const r = p.g.slice(p.box[0], p.box[1] + 1).join(''); ck(p.top === b(r) + ' : ' + y(r), '囲んだ マスの 比 ' + p.top); }
      if (/^あお/.test(p.left || '')) ck(N(p.left)[0] === b(g), p.left); if (/^きいろ/.test(p.right || '')) ck(N(p.right)[0] === y(g), p.right);
    });
    if (/^あわせて/.test(f.label || '')) ck(N(f.label)[0] === b(all) + y(all), f.label); if (f.under) ck(+f.under === all.length, '下の 数 ' + f.under); if (f.level) ck(f.parts.every(function (p) { return p.g.join('').replace(/[ -]/g, '').length === f.level; }), '高さの 線');
  } else if (f.type === 'grid') (f.arc || []).forEach(function (r) { const x = calc(f.rows[r[0]][r[1]]), t = f.rows[r[0]][r[2]], m = /^(?:([+×])(\d+)|(\d+)ばい)$/.exec(r[3]); ck(!!m, '表の 矢印 ' + r[3]); if (m && t !== '？') ck(m[1] === '+' ? x + +m[2] === calc(t) : x * (m[2] || m[3]) === calc(t), '表の 矢印と 数 ' + J(r)); });
  else if (f.type === 'geo') {
    const g = item(f, 'grid', 1)[0], S = item(f, 'seg').filter(function (s) { return s.color === 'acc2'; }), C = item(f, 'curve'), on = function (p) { return S.some(function (s) { return same((s.b[0] - s.a[0]) * (p[1] - s.a[1]), (s.b[1] - s.a[1]) * (p[0] - s.a[0])); }) || C.some(function (c) { return c.pts.some(function (q) { return Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.06; }); }); };
    item(f, 'axis', 1).forEach(function (x) { ck(x.strong === true, '軸が はっきりして いない'); });
    item(f, 'point').forEach(function (p) { ck(p.p.every(Number.isInteger) && [0, 1].every(function (i) { const r = i ? g.y : g.x; return p.p[i] >= r[0] && p.p[i] <= r[1]; }), '点が 方眼の 上に ない ' + p.p); if (S.length + C.length) ck(on(p.p), '点が 線の 上に ない ' + p.p); if (/^\d+$/.test(p.label || '')) ck(+p.label === p.p[1], '点の 数 ' + p.label); });
    item(f, 'arrow').forEach(function (r) { const d = [r.b[0] - r.a[0], r.b[1] - r.a[1]]; ck((d[0] === 0) !== (d[1] === 0) && d.every(Number.isInteger), '矢印の 向き'); if (r.label) ck([d[0], d[1], d[0] ? r.b[1] : r.b[0]].concat(d[0] && !r.b[0] ? [r.b[1]] : []).filter(function (x) { return x !== 0; }).indexOf(+r.label) >= 0, '矢印の 数 ' + r.label); });
    item(f, 'poly').forEach(function (p) { ck(on(p.pts[1]) && on(p.pts[2]), '三角形の かど'); const l = item(f, 'text').map(function (t) { return +t.s; }); ck(l.indexOf(Math.abs(p.pts[1][0])) >= 0 && l.indexOf(Math.abs(p.pts[2][1])) >= 0, '三角形の 長さ'); });
    C.concat(item(f, 'curve')).forEach(function (c) { const k = c.pts[0][1] / Math.pow(c.pts[0][0], 2); ck(c.pts.every(function (p) { return Math.abs(p[1] - k * p[0] * p[0]) < 1e-6; }), '曲線の 形'); });
  } else if (f.type === 'balls') { const v = f.t.map(Number); if (f.go) ck(v[f.go[1]] - v[f.go[0]] === +f.go[2], '丸の 矢印'); if (f.over && /^\d+$/.test(f.over)) ck(+f.over === f.t.length, '丸の 数 ' + f.over); if (f.under) ck(f.under[1] - f.under[0] + 1 === +f.under[2] && f.c.split('b').length - 1 === +f.under[2], '当てはまる 丸の 数'); }
  else if (f.type === 'span') { if (f.bar) ck(+f.bar === f.to - f.from, '階級の はば'); if (f.name) ck(+f.name * 2 === f.from + f.to, 'まん中'); (f.go || []).forEach(function (g) { ck(+g[1] * 2 === f.to - f.from, '半分'); }); }
  else if (f.type === 'boxplot') { const v = f.rows[0].v; (f.drop || []).forEach(function (n) { ck(v.indexOf(n) >= 0, '丸で 囲む 数'); }); if (f.over) ck(v.indexOf(f.over[0]) >= 0 && v.indexOf(f.over[1]) >= 0 && (f.over[2] === '' || f.over[1] - f.over[0] === +f.over[2]), '箱の 上の 矢印'); }
  else if (f.type === 'dice') { ck(!f.label || f.label === '36', 'ますの 数'); }
  else if (f.type === 'bars') { const b = f.bars[0], n = b.g[0].length, whole = b.over ? num(b.over[0][1]) : E; b.under.forEach(function (u) { if (u[1] !== '？') ck(num(u[1]) * n === whole, '1つ分の 数'); }); if (b.box) ck(b.g[0].split('').every(function (c, i) { return (c !== '.') === (i >= b.box[0] && i < b.box[1]); }), '囲みと 色'); }      // E: 図に 全体の 数を 書かない ときの 全体(例の 文の 数)
  else ck(false, '知らない 図 ' + f.type);
  return bad.join('・');
}

module.exports = {
  /* 問題の 重さ。one = 1手の 型、many = 2〜3手の 型(ボス)、last = さいごの ボスだけに まぜる 軽い 型、lastBoss = さいごの ボス、
     level = 場所ごとの 型の level(草原 / ダンジョンの 1階・2階…・ボス)、review = 草原の 型を もう一度 出す、もやの水門の 敵 */
  weight: {
    one: ['hj-ratio-simplify', 'hj-ratio-blank', 'hj-pct-ten', 'hj-pct-off', 'hj-pct-rate', 'hj-pct-base', 'hj-speed-dist', 'hj-speed-speed', 'hj-speed-time', 'hj-speed-unit', 'hj-unit-rate', 'hj-mean',
      'hj-prop-a', 'hj-prop-val', 'hj-prop-table', 'hj-inv-a', 'hj-inv-val', 'hj-coord-read', 'hj-linear-dir', 'hj-linear-read', 'hj-linear-graph', 'hj-linear-rate', 'hj-linear-dy', 'hj-linear-b',
      'hj-para-val', 'hj-para-a', 'hj-para-x', 'hj-para-dir', 'hj-para-rate-step', 'hj-para-width', 'hj-median', 'hj-class-val', 'hj-rel-freq', 'hj-quartile-box', 'hj-prob-one', 'hj-prob-count'],
    many: ['hj-prop-two', 'hj-inv-two', 'hj-linear-two', 'hj-linear-cross', 'hj-para-range', 'hj-para-rate', 'hj-prob-dice2', 'hj-quartile-calc', 'hj-linear-area', 'hj-pct-word', 'hj-sample-est'],
    last: ['hj-ratio-blank', 'hj-prob-one'], lastBoss: 'henkaan', review: ['moya_hibari'],
    level: { kurabe: [0], hayase: [0], hirei: [1, 2, 3], katamuki: [1, 2, 3], houbutsu: [1, 2, 3], katayori: [1, 2, 3], suimon: [2, 2, 2, 4] }
  },
  /* 分野(敵の fields)。さいごの ボスが 戦闘の はじめに 1問ずつ 出す。割合と比例 / 1次関数 / y = ax^2 / データと確率 */
  fields: { henkaan: [['hj-ratio-blank', 'hj-pct-word', 'hj-prop-two'], ['hj-linear-two', 'hj-linear-area'], ['hj-para-rate'], ['hj-prob-one', 'hj-prob-dice2', 'hj-sample-est']] },
  seeFig: ['hj-coord-read', 'hj-linear-graph', 'hj-quartile-box'],       // 図を 見ながら 打つ 型(tests/layout.js が、図が 全部 見えるかを 調べる)
  /* おともの 並び順(記録のことばの 番号)。公開したあとは 変えない・消さない。敵を 足したら ここも 末尾に 足す */
  otomoOrder: 'hibari beaver namazu hayabusa buta itachi hireuo hanmyou hyou kitsune perikan zakana senzankou hitode kawasemi chiitaa dachou azarashi moya_hibari moya_kitsune moya_senzankou moya_dachou',

  /* 公開した 版(2026-12-27)の エンジンで 作った 記録のことばと、その 読み取りの 結果。書きかえない(ボス・称号・巻物・おともの 並び順が 変わると 失敗する) */
  pw: [
    { pw: 'さみひゆああああああのあないぬつちあかああなのああむる', out: '{"name":"ソラ","gender":0,"job":"hero","lv":6,"xp":20,"gold":345,"herb":5,"bell":0,"bosses":["hireijirou","houbutsumaru"],"titles":["hirei","houbutsu"],"title":"houbutsu","streak":0,"maxCombo":0,"scrolls":[],"color":0,"book":0,"charm":0}' },
    { pw: 'とこおあそああああぎなあめおぜめじあとあいがるきとへむゆよ', out: '{"name":"つむぎ","gender":1,"job":"mage","lv":21,"xp":33,"gold":1234,"herb":7,"bell":2,"bosses":["hireijirou","nanameeru","henkaan"],"titles":["hirei","katamuki","katayori","suimon"],"title":"suimon","streak":0,"maxCombo":12,"scrolls":["wariai","hirei","data"],"color":3,"book":2,"charm":1}' }],
  pwOtomo: { pw: 'さみひゆああああああごあああぬあごあああああああぬるわ', otomo: 'moya_dachou', lv: 12, gold: 88 },      // おともを 連れた ことば(いちばん 後ろの 番号)

  /* ふりがなの 画面の 検査で 開く 所(書き方は tests/courses/hj-kazu.js) */
  screens: { tap: [['川べり', 5, 8], ['長老', 14, 3], ['看板', 15, 5], ['宿屋', 3, 2, 3], ['教会', 12, 2, 3]], movie: [1500, 6500, 10600, 14000], scroll: 'wariai', dungeon: 'hirei', boss: 'hireijirou', longName: '洞窟の登山家ナナメール' },
  /* 川べりの ムービー。plan = 場面の ならび */
  movie: function (T, plan) {
    const M = T.M, V = M.movie, C = T.C, ok = T.ok, c = V.cast(C);
    ok(J(plan.map(function (s) { return s.id; })) === J(['kawabe', 'mist', 'walk', 'title']) && plan[1].ms === 5000 && V.total(plan) === 15400, 'hj-kawa: 4場面・15.4秒 ' + J(plan));
    ok(plan.slice(0, 3).every(function (s, i) { return V.text(s.id, c, 'ソラ').replace(/\n/g, '') === C.intro[i].replace('{n}', 'ソラ'); }) && V.text('title', c, 'ソラ') === '' && J(V.intro(C, true)) === J([C.intro[3]]), 'hj-kawa: 文は intro の 1つ目〜3つ目、流したあとは 4つ目だけ');
    ok(c.opening.catch === '変わる 数の 中に、変わらない きまりが ある。' && c.maou === null && !c.bosses.length, '題の 下の 文・水門が あっても 魔王の 場面は 出ない');
    const m = C.music.movie, sec = m.lead.split(' ').reduce(function (a, x) { return a + +x.split(':')[1]; }, 0) * 30 / m.tempo; ok(sec === 15 && V.total(plan) / 1000 - sec <= 0.5, '場面の 合計は、オープニングの 曲(' + sec.toFixed(1) + '秒)より 0.5秒を こえて 長く ない');
  },
  otehon: {
    /* 答えの 書き方: 「120 円」「時速 50 km」「傾き 3」「およそ 120 個」「x = 8」。例の 文は 読まない */
    calc: function (s, e) { const m = /^(?:[秒分時]速 |傾き |切片 |最大値 |最小値 |およそ |[xy] = )?(-?\d+)(?: (?:円|%|km|時間|個|まい|こ))?$/.exec(s); if (m) return +m[1]; try { return calc(s, e); } catch (err) { return null; } },
    line: line, env: env,
    seed: { 'hj-median': 6075309, 'hj-quartile-calc': 23178 },      // 例が めったに 出ない 型。この 番号の 乱数で 例と 同じ 問題が 出る
    /* 図だけで 決まる 型: 図の 点・箱が 例と 同じか */
    isExample: function (id, q, D) {
      const P = function (f) { return J(item(f, 'point').map(function (p) { return p.p; })); };
      if (id === 'hj-coord-read') return q.text === D.q && P(q.fig) === P(D.fig); if (id === 'hj-linear-graph') return P(q.fig) === P(D.fig);
      if (id === 'hj-quartile-box') return q.text === D.q && J(q.fig.rows) === J(D.fig.rows); return false;
    }
  },

  check: function (T) {
    const M = T.M, U = M.util, C = T.C, cid = T.cid, ok = T.ok, W = module.exports.weight, all = W.one.concat(W.many), n0 = T.fails(), O = M.otehon;
    ok(C.furigana === true && C.glue === true, cid + ': furigana・glue: true');
    /* 川べりと 水門: ボスを 倒す 順番を 24とおり 全部 ためし、1体 勝つたびに やめて 再開しても(セーブ・記録のことば)、水車・町の 川・大地の 川・文・曲・水門の 道・長老の 話が 同じで、進み方と 合う */
    { const w = M.when, L = C.maps.town.legend, B = ['hireijirou', 'nanameeru', 'houbutsumaru', 'hakohige'], WH = ['L', 'U', 'Y', 'F'], RV = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 0, 6: 2, 7: 3 }, last = 'henkaan', need = C.dungeons.suimon.need, all4 = [];
      const perm = function (a, b) { if (!b.length) all4.push(a); b.forEach(function (x, i) { perm(a.concat(x), b.filter(function (y, j) { return j !== i; })); }); }; perm([], B);
      const view = function (f) { return J({ t: WH.map(function (c) { return w.tileOf(L[c], f); }), r: Object.keys(RV).map(function (c) { return w.tileOf(L[c], f); }), s: w.tileOf(C.maps.world.legend['~'], f), g: WH.map(function (c) { return w.gather(C, L[c].event, f); }), m: w.bgmOf(C.maps.town, f), o: need.every(function (n) { return f[n]; }), v: M.talk.lines(L.v.event, Object.assign({ 'talk:chourou': 1 }, f)) }); };
      ok(all4.length === 24 && J(need.slice().sort()) === J(B.map(function (b) { return 'boss:' + b; }).sort()) && C.dungeons.suimon.boss === last && C.dungeons.suimon.needText === L.L.event.some && C.dungeons.suimon.openText === L.L.event.open, '水門の 条件は 4体の ボス');
      all4.forEach(function (od) {
        const st = M.newState({ name: 'ソラ', gender: 0, job: 'hero' }), won = [];
        od.concat(last).forEach(function (b, k) {
          st.flags['boss:' + b] = 1; won.push(b); const v = JSON.parse(view(st.flags)), n = Math.min(4, k + 1), tag = won.join('→'), has = function (i) { return won.indexOf(B[i]) >= 0; }, e = L.L.event;
          ok(J(v.t) === J(B.map(function (x, i) { return has(i) ? 'suisha' + (i + 1) : 'tomari'; })), tag + ': 水車の 絵 ' + v.t);
          ok(J(v.r) === J(Object.keys(RV).map(function (c) { return k === 4 && +c > 4 ? 'touro' : has(RV[c]) ? 'mizu' : 'kawara'; })) && v.s === (k === 4 ? 'mizu' : 'asase'), tag + ': 町の 川・大地の 川 ' + v.r + ' ' + v.s);
          ok(v.g.every(function (t) { return t === (k === 4 ? e.done : n === 4 ? e.open : e.some.replace('{k}', 4 - n)); }), tag + ': 川べりの 文 ' + v.g[0]); ok(v.o === (n === 4) && v.m === (k === 4 ? 'movie' : 'town'), tag + ': 水門の 道・町の 曲 ' + v.m);
          ok(v.v.length >= 3 && v.v.length <= 8 && new Set(v.v).size === v.v.length, tag + ': 長老の 話の 数 ' + v.v.length);
          const r = M.restoreState(JSON.parse(J(st))), p = M.password.decode(C, M.password.encode(C, st)); ok(!!r && view(r.flags) === J(v) && !!p && view(Object.fromEntries(p.bosses.map(function (x) { return ['boss:' + x, 1]; }))) === J(v), tag + ': やめて 再開しても 同じ');
        });
      });
      const f0 = JSON.parse(view({})); ok(f0.t.every(function (t) { return t === 'tomari'; }) && f0.r.every(function (t) { return t === 'kawara'; }) && f0.s === 'asase' && f0.g.every(function (t) { return t === L.L.event.none; }) && !f0.o && f0.m === 'town', 'はじめの 川べり');
      ok(WH.concat(Object.keys(RV)).every(function (c) { return L[c].solid === true; }) && C.maps.world.legend['~'].solid === true, '水車と 川は いつも 通れない(絵が 変わっても 道は 変わらない)');
      /* 草原の 全部の マス・橋・すすきに 歩いて 行ける。大地では、町の 3つの 出口の どこから 出ても 同じ(人・看板・入口は tests/check.js) */
      Object.keys(C.maps).forEach(function (id) { const m = C.maps[id], lg = Object.assign({}, M.BASE_LEGEND, C.legend, m.legend), c = function (x, y) { return (m.rows[y] || '')[x] && lg[m.rows[y][x]]; }, outs = id === 'town' ? [C.start] : ['n', 'x', 'y'].map(function (k) { return L[k].event; });
        outs.forEach(function (s) { const seen = {}, q = [[s.x, s.y]]; seen[s.x + ',' + s.y] = 1; ok(c(s.x, s.y) && !c(s.x, s.y).solid && !c(s.x, s.y).event, id + ' に 着く 所 ' + s.x + ',' + s.y); while (q.length) { const p = q.shift(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { const x = p[0] + d[0], y = p[1] + d[1], k = x + ',' + y; if (c(x, y) && !c(x, y).solid && !seen[k]) { seen[k] = 1; q.push([x, y]); } }); }
          m.rows.forEach(function (r, y) { r.split('').forEach(function (ch, x) { if (lg[ch].zone || lg[ch].tile === 'hashi3' || lg[ch].tile === 'susuki' || lg[ch].event) ok(seen[x + ',' + y] || (lg[ch].solid && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { return seen[(x + d[0]) + ',' + (y + d[1])]; })), id + ' の (' + x + ',' + y + ')「' + ch + '」に 歩いて 行ける'); }); }); }); });
      /* 2つの 階に 出る 敵: 階ごとに 決めた 型だけ */
      const ft = function (d, e) { return C.dungeons[d].floors.map(function (f) { return f.enemies.indexOf(e) < 0 ? null : w.floorTypes(f, e); }); };
      ok(J([ft('katamuki', 'kitsune'), ft('katamuki', 'zakana'), ft('houbutsu', 'senzankou'), ft('katayori', 'dachou')]) === J([[['hj-linear-dir'], ['hj-linear-rate']], [['hj-linear-graph'], ['hj-linear-dy', 'hj-linear-b']], [['hj-para-val'], ['hj-para-dir']], [['hj-rel-freq'], ['hj-prob-one', 'hj-prob-count']]]) && C.dungeons.suimon.floors.every(function (f) { return !f.types; }), '階ごとの 型');
      ok(Object.keys(C.dungeons).every(function (d) { return !C.dungeons[d].paper; }), '計算用紙の 知らせ(paper)は 使っていない(数の浜・式の里と 同じ)');
      ok(!/"kari|かりの |仮/.test(J([C.enemies, C.maps, C.dungeons, C.titles, C.scrolls, C.intro, C.otomo, C.zones])), '仮の ものが のこって いない');
      /* 開く: 水門への 道と 曲線は「ひら」 */
      M.furigana.addTable(C.yomi); const rd = function (t) { return M.furigana.cut(t).filter(function (x) { return x[0][0] === '開'; }).map(function (x) { return x[1]; }).join(); }; ok([L.L.event.open, C.maps.world.legend.q.event.text, C.enemies.henkaan.winLine, C.dungeons.houbutsu.floors[1].sign, '上に 開く 曲線'].every(function (t) { return rd(t) === 'ひら'; }) && rd('宝箱が 開きます') === 'あ', '「開」の 読み'); M.furigana.addTable();
    }
    /* 道具が 正しいか(読みまちがえると、下の 検査が 意味を なくす) */
    [['3x^2', { x: -2 }, 12], ['-x + 4', { x: 3 }, 1], ['-3 × (-5)', {}, 15], ['{a/x}', { a: 18, x: 3 }, 6], ['(16 - 4) ÷ (4 - 2)', {}, 6], ['(-2)^2', {}, 4], ['28 ÷ 100', {}, 0.28], ['ax^2', { a: -2, x: 3 }, -18], ['5 - 4x', { x: 2 }, -3]].forEach(function (t) { ok(same(calc(t[0], t[1]), t[2]), '計算の 道具 ' + t[0]); });
    ok(rowOk('12 ÷ 2 : 20 ÷ 2 = 6 : 10') && rowOk('12 : 20 = 3 : 5') && !rowOk('12 ÷ 2 : 20 ÷ 2 = 3 : 5') && !rowOk('12 : 20 = 5 : 3') && !rowOk('3 × 4 = 13'), '比と 等しい 式の 道具');
    ok(J(one('さいころを 1回 投げる。6 の 約数の 目が 出る 確率を 求めよ。')) === '[4,6]' && two('大きい さいころと 小さい さいころを、1回ずつ 投げる。出る 目の 和が 8 に なる 確率を 求めよ。').length === 5 && two('大きい さいころと 小さい さいころを、1回ずつ 投げる。出る 目の 和が 4以下に なる 確率を 求めよ。').length === 6 && two('積が 12 なら').length === 4, '確率を 数える 道具');
    ok(J(quart(Q7)) === '[4,9,13]' && J(quart([2, 4, 6, 7, 10, 11, 13, 16])) === '[5,8.5,12]' && med([3, 5, 7, 9, 11, 14]) === 8, '四分位数の 道具');
    /* 1x、-1x、0x、1x^2、-1x^2 を 出さない(11x や 10x、1km は よい) */
    const NG = /(^|[^\d.])[01][xyab](?![a-z])/;
    ok(['1x', 'y = -1x + 3', '0x', '1x^2', '-1x^2', 'y = 1x', '2 - 1x', '1a'].every(function (t) { return NG.test(t); }) && ['11x', '10x + 1', '-21x', 'x^2', '1km', '1 と x', '{1/x}', '1次関数'].every(function (t) { return !NG.test(t); }), '1x などを さがす 式');
    const fill = function (q) { let i = 0; return q.form ? q.form.replace(/□/g, function () { return q.answers[i++]; }) : ''; };

    const kinds = {}, K = M.courses['hj-kazu']; let sums = 0, texts = 0, loose = 0;
    all.forEach(function (id) {
      const set = {}, stop = T.fails();
      for (let i = 0; i < 3000 && T.fails() - stop < 5; i++) {
        const q = M.buildQuestion(C, id, U.makeRng(i * 6271 + 17)), tag = id + ' #' + i + '「' + (q.expr || q.text) + '」'; set[M.qSig(q)] = 1;
        ok(T.tryDo(tag + ' の 計算', function () { return right(id, q); }) === true, tag + ': 答え ' + J(q.answers || q.choices.filter(function (c) { return c.ok; })) + ' が 別の 計算と 合わない');
        [q.text, q.expr || '', fill(q), q.hint].concat(q.explain, (q.mistakes || []).map(function (m) { return m.msg; }), (q.choices || []).map(function (c) { return c.text + ' ' + (c.msg || ''); })).forEach(function (t) { texts++; ok(!NG.test(t), tag + ': 1x、0x などが 出る「' + t + '」'); });
        if (q.answers && q.answers.length === 2 && q.answers[0] !== q.answers[1]) ok(M.judgeAny(q, q.answers.slice().reverse()).result !== 'correct', tag + ': 答えを 入れかえても 正解に なる');
        /* 確率: 約分して いない 答えは、数の浜の 分数の 型と 同じ「入れ直し」。小さな 分数の ままの 答えは 正解 */
        if (/^hj-prob-(one|dice2)$/.test(id)) {      // hj-prob-count は 答えが まい数(整数)
          const p = q.answers[0].split('/'), r = id === 'hj-prob-one' ? one(q.text) : [two(q.text).length, 36], raw = r.join('/'); ok(q.keys.indexOf('分数') >= 0 && M.judgeAny(q, q.answers).result === 'correct' && gcd(+p[0], +p[1]) === 1, tag + ': 分数の キー・約分ずみ');
          [raw, p[0] * 2 + '/' + p[1] * 2].forEach(function (u) { if (u !== q.answers[0]) { loose++; [false, true].forEach(function (b) { ok(M.judgeAny(q, [u], b).result === 'unsimplified', tag + ': ' + u + ' は 入れ直し'); }); } });
        }
        /* 解説の 中の 数だけの 式(「14 - 6 = 8」「12 : 20 = 3 : 5」)も 正しい */
        q.explain.forEach(function (t) { (t.match(/[-+×÷=:()\d.^{}/ ]+|[^-+×÷=:()\d.^{}/ ]+/g) || []).forEach(function (f, k, l) { if (f.trim().split(' = ').length < 2 || /[a-z]$/.test(l[k - 1] || '') || /^[a-z]/.test(l[k + 1] || '')) return; sums++; ok(T.tryDo(tag + ' の 解説', function () { return rowOk(f.trim()); }) === true, tag + ': 解説の 式「' + f + '」'); }); });
        /* 図: 方眼と はっきりした 軸の ある 図は、点も 数も 方眼の 中 */
        if (q.fig && q.fig.type === 'geo') { ok(item(q.fig, 'grid').length === 1 && item(q.fig, 'axis').length === 1 && item(q.fig, 'axis')[0].strong === true, tag + ': 方眼と 軸'); item(q.fig, 'point').forEach(function (p) { ok(p.p.every(function (n) { return Number.isInteger(n) && Math.abs(n) <= 5; }), tag + ': 点が 方眼の 交わる 所に ない'); }); item(q.fig, 'text').forEach(function (t) { const n = +t.s; ok(Math.abs(n) === 5 && (t.p[1] === n && Math.abs(t.p[0]) < 1 || Math.abs(t.p[0] - n) <= 0.5 && Math.abs(t.p[1]) < 1), tag + ': 目もりの 数の 場所'); }); }
        else ok(!q.fig || id === 'hj-quartile-box' || id === 'hj-prop-table', tag + ': 知らない 図');
      }
      kinds[id] = Object.keys(set).length; ok(kinds[id] >= 15, id + ': 種類が 15 以上(' + kinds[id] + ')');
    });
    ok(loose > 5000 && sums > 20000, '約分して いない 答え ' + loose + '・解説の 式 ' + sums);
    /* 数の浜の 分数の 型も、約分して いない 答えは 同じ「入れ直し」(同じ 扱いの 確かめ) */
    if (K) for (let i = 0; i < 300; i++) { const q = M.buildQuestion(K, 'hj-frac-reduce', U.makeRng(i)), p = q.answers[0].split('/'); if (p.length === 2) ok(M.judgeAny(q, [p[0] * 2 + '/' + p[1] * 2]).result === 'unsimplified', '数の浜の 分数の 型 ' + q.answers[0]); }
    ok(J(C.heavy) === J(['hj-linear-area', 'hj-pct-word', 'hj-sample-est']), '計算用紙を 使う 型');

    /* お手本 */
    ok(J(O.list(C)) === J(Object.keys(C.types)) && O.list(C).length === 47, 'お手本は 47個、型と 同じ 順');
    const hits = []; let figs = 0; Object.keys(C.otehon).forEach(function (id) {
      const D = C.otehon[id], L = D.steps.concat(D.after || []); [D.title, D.q, D.ans, D.next].concat(D.think, L.map(function (s) { return s.e; }), L.map(function (s) { return s.t; }), L.map(function (s) { return s.head || ''; })).forEach(function (t) { if (NG.test(t)) hits.push(id + ' ' + t); });
      ok(AFTER[id] && AFTER[id].length === (D.after || []).length, 'お手本 ' + id + ': 答えの あとの 行の 数');
      O.stages(D, false).forEach(function (s, k) { if (!s.fig) return; figs++; ok(!/[\u3400-\u9fff々ァ-ヶ]/.test(J(s.fig)), 'お手本 ' + id + ' ' + k + ': 図の 言葉は ひらがなだけ'); const w = T.tryDo('お手本 ' + id + ' ' + k + ' の 図', function () { return figWrong(s.fig, id === 'hj-prob-count' ? N(D.q)[0] : undefined); }); ok(w === '', 'お手本 ' + id + ' ' + k + ' の 図: ' + w); });
    });
    ok(hits.length === 0, 'お手本に 1x などが ない ' + J(hits)); ok(figs > 200, 'お手本の 図の 数 ' + figs);
    /* 図を 例の 問題と くらべる: 丸の 数、箱ひげ図、さいころの ます */
    const at0 = function (id, k) { return O.stages(C.otehon[id], true)[k].fig; }, mk = function (f) { return J(up(f.mark.map(function (p) { return p[0] * 10 + p[1]; }))); }, tm = function (l) { return J(l.map(function (p) { return p[0] * 10 + p[1]; })); }, dD = C.otehon['hj-prob-dice2'];
    ok(at0('hj-median', 1).t.join('、') === '7、2、12、4、9' && at0('hj-median', 2).t.join('、') === L5.join('、') && J(at0('hj-median', 4).ring) === '[2]', '中央値の 図'); ok(J(at0('hj-quartile-calc', 1).t.map(Number)) === J(Q7), '四分位範囲の 図');
    ok(mk(dD.steps[3].fig || at0('hj-prob-dice2', 4)) === tm(two(dD.q)) && mk(dD.after[0].fig) === tm(two(dD.after[0].head)) && mk(dD.after[1].fig) === tm(two(dD.after[1].head)), 'さいころの 表の 印が、数えた ますと 同じ');
    /* 図だけで 決まる 型: お手本の あとの 練習を 2000回 作って、例と 同じ 問題が 0回 */
    ['hj-coord-read', 'hj-linear-graph', 'hj-quartile-box'].forEach(function (id) { const D = C.otehon[id], R = U.makeRng(20261226), sd = function () { return Math.floor(R.next() * 4294967296); }, main = M.buildQuestion(C, id, U.makeRng(3)); let n = 0; ok(!!(D.same && D.same.fig), id + ': same.fig'); for (let i = 0; i < 2000; i++) { const p = O.practice(C, id, main, sd); if (!p || module.exports.otehon.isExample(id, p, D)) n++; } ok(n === 0, 'お手本 ' + id + ': 練習 2000回で 例と 同じ 問題 ' + n + '回'); });
    if (T.fails() === n0) console.log('  種類の 数: ' + Object.keys(kinds).map(function (k) { return k + ' ' + kinds[k]; }).join('、') + '(文字 ' + texts + '・解説の 式 ' + sums + '・図 ' + figs + ')');
  }
};
