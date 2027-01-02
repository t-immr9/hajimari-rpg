/* ============================================================
 * コース: はじまりの大地 ④ 形の丘
 * 星の 夜の 丘。かどっこの草原・ひろさの草原・たかくの森・うつしえの洞窟・まどかの塔・ちょっかくの神殿・もやの天文台
 * 型 47・敵 27(ザコ 22・ボス 5)・お手本 47。文・絵・地図・曲は 先生の 資料の 写し
 * ============================================================ */
(function () {
'use strict';
const M = (typeof MathRPG !== 'undefined') ? MathRPG : require('../engine.js');
const U = M.util;

/* 条件に合う数値が出るまで 引き直す(200 回で打ち切り、安全な値にする) */
function pickUntil(make, ok, fallback) {
  for (let i = 0; i < 200; i++) { const v = make(); if (ok(v)) return v; }
  return fallback;
}

const types = {};

/* はじまりの大地 ④ 形の丘  問題の型 その1（24回目）
   かどっこの草原 3型 と、ひろさの草原 8型。どれも ザコ用で level 0。
   U と pickUntil は、コースファイルの先頭に ある 前提。図の 道具は M.geo と M.solids を 使う。拡張子は .txt だが、中身は JavaScript。
   決まり … 答えは 整数。円の 型は、form に π を 入れて おき、空欄には π の 前の 整数だけを 書く（1π に なる 問題は 出さない）。
             cm^2、m^3 などは、文では ^ で、図の 中では ² ³ の 文字で 書く。
             図の 角度は 本当の 大きさ。長さも、問題の 数の 割合の まま、図 全体の 大きさが いつも 同じくらいに なるように そろえて かく。
             長さの 文字は、線の どちらがわに 出るかを まちがえないように、text で 場所を 決めて 置く（L … 2つの 点の まん中から、点 o の 反対がわへ ずらして 書く）。
   どの型も、問題は 自作。 */

/* ==================== かどっこの草原 ==================== */

/* ---- ないかくナマケモノ ---- */
types['hj-angle-tri'] = {
  name: '三角形の残りの角', level: 0,
  gen: function (R) {
    /* 場面 0：ふつうの 三角形 1：直角三角形 2：三角形の 板。
       v … 分かって いる 2つの 角。5 の 倍数か、足すと 10 の 倍数に なる 組 */
    const s = R.pick([0, 0, 1, 2]);
    const v = pickUntil(function () { const a = s === 1 ? 90 : R.chance(0.7) ? 5 * R.int(6, 22) : R.int(31, 99); return [a, s === 1 ? (R.chance(0.6) ? 5 * R.int(5, 13) : R.int(26, 64)) : a % 5 === 0 ? 5 * R.int(6, 18) : 10 * R.int(7, 14) - a]; },
      function (v) { const x = 180 - v[0] - v[1]; return v[1] >= 30 && v[1] <= 100 && x >= 30 && x <= 110 && (s === 1 || v[0] !== 90 && v[1] !== 90 && x !== 90) && !(v[0] === 50 && v[1] === 60) && x !== v[0] && x !== v[1]; }, s === 1 ? [90, 35] : [70, 65]);
    const a = v[0], b = v[1], x = 180 - a - b, ans = String(x);
    /* 図：いちばん 大きい 角を 上に おき、底辺 10 の 三角形を かく。ときどき 上下を さかさに する */
    const L = [[a, a + '°'], [b, b + '°'], [x, 'x']], w = a >= b && a >= x ? 0 : b >= x ? 1 : 2, f = R.chance(0.5), l = L[(w + (f ? 1 : 2)) % 3], r = L[(w + (f ? 2 : 1)) % 3];
    const c = function (d) { return 1 / Math.tan(d * Math.PI / 180); }, h = 10 / (c(l[0]) + c(r[0])), u = R.chance(0.3) ? -1 : 1;
    const P = [0, 0], Q = [10, 0], T = [h * c(l[0]), u * h];
    const mark = function (at, p, q, z) { return z[1] === '90°' ? { t: 'right', at: at, a: p, b: q } : { t: 'angle', at: at, a: p, b: q, label: z[1], color: z[1] === 'x' ? 'acc' : 'fg', r: z[0] < 50 ? 26 : 17 }; };
    const E = [{ answers: [String(a + b)], tag: 'angle-no-subtract', msg: '2つの 角を 足した あと、する ことが 残って いないか 見直そう' }, { answers: [String(360 - a - b)], tag: 'angle-360', msg: '三角形の 3つの 角の 和は 何度だったかを 見直そう' }];
    if (s !== 1) E.push({ answers: [String(180 - a)], tag: 'angle-one-only', msg: '分かって いる 角を、2つとも 使ったか 見直そう' });
    return {
      text: ['三角形の 2つの 角が ' + a + '° と ' + b + '°。残りの 角 x は 何度か。', '直角三角形の 1つの 角が ' + b + '°。残りの 角 x は 何度か。', '三角形の 板の 角を はかると、2つの 角が ' + a + '° と ' + b + '°。残りの 角 x は 何度か。'][s],
      form: 'x = □°', answers: [ans],
      fig: { type: 'geo', items: [{ t: 'poly', pts: u > 0 ? [P, Q, T] : [P, T, Q], fill: true }, mark(P, Q, T, l), mark(Q, T, P, r), mark(T, P, Q, L[w])] },
      num: [M.geo.angleDeg(w === 2 ? T : l[1] === 'x' ? P : Q, w === 2 ? P : l[1] === 'x' ? Q : T, w === 2 ? Q : l[1] === 'x' ? T : P)],     /* 検算：かいた 図の 角を はかる */
      hint: '三角形の 3つの 角を 合わせると、まっすぐな 線に なる',
      explain: [(s === 1 ? '直角は 90°。' : '') + '分かって いる 2つの 角の 和は ' + a + ' + ' + b + ' = ' + (a + b), '180 - ' + (a + b) + ' = ' + x + ' なので、答えは x = ' + x + '°'],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return !E.slice(0, i).some(function (q) { return q.answers[0] === e.answers[0]; }); }))
    };
  }
};

/* ---- がいかくガチョウ ---- */
types['hj-angle-ext'] = {
  name: '三角形の外角', level: 0,
  gen: function (R) {
    /* k … 0：外角を 求める 1：外角と 1つの 内角から、もう 1つの 内角を 求める。
       v … 外角の となりに ない 2つの 内角。N … 頂点の 名前（3番目が 外角の ある 頂点）。t … 図を 回す 角度、g … 左右を うらがえすか */
    const k = R.chance(0.6) ? 0 : 1, N = R.pick(['ABC', 'BCA', 'CAB', 'ACB', 'BAC', 'CBA']), t = 30 * R.int(0, 11), g = R.chance(0.5) ? -1 : 1;
    const v = pickUntil(function () { const a = R.chance(0.75) ? 5 * R.int(6, 20) : R.int(31, 89); return [a, a % 5 === 0 ? 5 * R.int(6, 20) : 10 * R.int(7, 14) - a]; },
      function (v) { const y = v[0] + v[1]; return v[0] >= 40 && v[1] >= 40 && v[1] <= 95 && y >= 80 && y <= 135 && y !== 90 && v[0] !== 90 && v[1] !== 90 && v[0] !== v[1] && !(v[0] === 50 && v[1] === 60) && (k === 0 || v[1] !== 180 - y); }, [55, 70]);
    const a = v[0], b = v[1], y = a + b, m = k === 0 ? y : b, ans = String(m), W = Math.PI / 180;
    /* 図：2番目の 頂点を (0, 0)、3番目の 頂点を (n, 0) に おき、その先へ 辺を のばす。いちばん 長い 辺を 8 に そろえてから 回す */
    const z = 8 / Math.max(Math.sin(a * W), Math.sin(b * W), Math.sin((180 - y) * W)), n = z * Math.sin(a * W), q = z * Math.sin((180 - y) * W);
    const F = function (p, r) { const i = p * g, c = Math.cos(t * W), s = Math.sin(t * W); return [i * c - r * s, i * s + r * c]; };
    const A = F(q * Math.cos(b * W), q * Math.sin(b * W)), B = F(0, 0), C = F(n, 0), D = F(n + 2.6, 0), O = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
    const E = k === 0 ? [{ answers: [String(180 - y)], tag: 'ext-inner', msg: '外角では なく、となりの 内角を 答えて いないか 見直そう' }, { answers: [String(360 - y)], tag: 'angle-360', msg: '外角と となりの 内角を 合わせると 何度かを 見直そう' }, { answers: [String(Math.abs(a - b))], tag: 'ext-diff', msg: '2つの 角を 足すのか、ひくのかを 見直そう' }]
      : [{ answers: [String(180 - y)], tag: 'ext-inner', msg: '外角の となりの 角を 答えて いないか 見直そう' }, { answers: [String(y + a)], tag: 'ext-add', msg: '外角は、どの 2つの 角の 和かを 見直そう' }, { answers: [String(180 - a)], tag: 'ext-straight', msg: '外角の 大きさを 使ったか 見直そう' }];
    return {
      text: '図の 三角形で、' + (k === 0 ? '角' + N[0] + ' は ' + a + '°、角' + N[1] + ' は ' + b + '°。頂点' + N[2] + ' の 外角 x は 何度か。' : '頂点' + N[2] + ' の 外角は ' + y + '°、角' + N[0] + ' は ' + a + '°。角' + N[1] + ' の 大きさ x は 何度か。'),
      form: 'x = □°', answers: [ans],
      fig: { type: 'geo', items: [{ t: 'poly', pts: [A, B, C], fill: true }, { t: 'seg', a: C, b: D },
        { t: 'angle', at: A, a: B, b: C, label: a + '°', color: 'fg', r: a < 50 ? 26 : 17 }, { t: 'angle', at: B, a: C, b: A, label: k === 0 ? b + '°' : 'x', color: k === 0 ? 'fg' : 'acc', r: b < 50 ? 26 : 17 }, { t: 'angle', at: C, a: D, b: A, label: k === 0 ? 'x' : y + '°', color: k === 0 ? 'acc' : 'fg' },
        { t: 'point', p: A, label: N[0], away: O, dot: false }, { t: 'point', p: B, label: N[1], away: O, dot: false }, { t: 'point', p: C, label: N[2], away: A, dot: false }] },
      num: [k === 0 ? M.geo.angleDeg(C, D, A) : M.geo.angleDeg(B, C, A)],     /* 検算：かいた 図の 角を はかる */
      hint: '外角は、となりに ない 2つの 角を 合わせた 大きさ',
      explain: k === 0 ? ['外角 x は、角' + N[0] + ' と 角' + N[1] + ' を 合わせた 大きさ', a + ' + ' + b + ' = ' + y + ' なので、答えは x = ' + y + '°'] : ['外角の ' + y + '° は、角' + N[0] + ' と x を 合わせた 大きさ', y + ' - ' + a + ' = ' + b + ' なので、答えは x = ' + b + '°'],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return !E.slice(0, i).some(function (q) { return q.answers[0] === e.answers[0]; }); }))
    };
  }
};

/* ---- へいこうコウノトリ ---- */
types['hj-angle-parallel'] = {
  name: '平行線と角', level: 0,
  gen: function (R) {
    /* k … 0：同位角 1：錯角 2：足して 180° に なる 内がわの 角。
       d … ななめの 直線が、平行な 直線と 作る 角。i、j … 上の 交わる 所と、下の 交わる 所で、どの 角か（右から 左回りに 0、1、2、3）。
       t … 図を 回す 角度。e … 分かって いる 角が 上か */
    const k = R.pick([0, 1, 2]), t = R.pick([0, 0, 15, -15, 30, -30, 90, 75]), e = R.chance(0.5);
    const d = pickUntil(function () { return R.chance(0.6) ? 5 * R.int(9, 27) : R.int(46, 134); }, function (d) { return Math.abs(d - 90) >= 10 && d !== 110 && d !== 70; }, 65);
    const w = k === 0 ? R.pick([[0, 0], [1, 1], [2, 2], [3, 3]]) : k === 1 ? R.pick([[2, 0], [3, 1]]) : R.pick([[2, 1], [3, 0]]);
    const Z = function (i) { return i % 2 === 0 ? d : 180 - d; }, p = Z(e ? w[0] : w[1]), x = Z(e ? w[1] : w[0]), ans = String(x), W = Math.PI / 180;
    const F = function (u, v) { const c = Math.cos(t * W), s = Math.sin(t * W); return [u * c - v * s, u * s + v * c]; };
    const o = 2.3 / Math.tan(d * W), n = 2.3, S = function (i, y, r) { const g = [0, d, 180, 180 + d, 360], a = g[i] * W, b = g[i + 1] * W, c = y > 0 ? o : -o; return { t: 'angle', at: F(c, y), a: F(c + Math.cos(a), y + Math.sin(a)), b: F(c + Math.cos(b), y + Math.sin(b)), label: r ? 'x' : p + '°', color: r ? 'acc' : 'fg', r: Z(i) < 50 ? 26 : 17 }; };
    const V = function (y) { return [{ t: 'seg', a: F(-5, y), b: F(5, y) }, { t: 'seg', a: F(3.7, y + 0.28), b: F(4.1, y) }, { t: 'seg', a: F(3.7, y - 0.28), b: F(4.1, y) }]; };     /* 直線と、平行の 印（やじり） */
    const E = [{ answers: [String(180 - x)], tag: 'parallel-kind', msg: '同じ 大きさの 角か、合わせて 180° の 角かを 見直そう' }, { answers: [String(360 - p)], tag: 'angle-360', msg: 'まっすぐな 線の 角は 何度だったかを 見直そう' }];
    return {
      text: '図の 直線 ℓ と m は 平行。x は 何度か。',
      form: 'x = □°', answers: [ans],
      fig: { type: 'geo', items: V(2.3).concat(V(-2.3), [{ t: 'seg', a: F(o + n * Math.cos(d * W), 2.3 + n * Math.sin(d * W)), b: F(-o - n * Math.cos(d * W), -2.3 - n * Math.sin(d * W)) },
        { t: 'point', p: F(5, 2.3), label: 'ℓ', away: F(0, 2.3), dot: false }, { t: 'point', p: F(5, -2.3), label: 'm', away: F(0, -2.3), dot: false }, S(w[0], 2.3, !e), S(w[1], -2.3, e)]) },
      num: [k === 2 ? 180 - p : p],     /* 検算：同位角と 錯角は 同じ、内がわの となりどうしは 合わせて 180° */
      hint: '平行な 2つの 直線は、同じ 角度で 交わる。同じ 大きさの 角を さがす',
      explain: k === 0 ? ['x は、' + p + '° の 角と 同じ 位置に ある 角（同位角）', '平行なら 同位角は 等しいので、答えは x = ' + x + '°'] : k === 1 ? ['x は、' + p + '° の 角と ななめに 向かい合う 内がわの 角（錯角）', '平行なら 錯角は 等しいので、答えは x = ' + x + '°'] : ['x の となりの 角が、' + p + '° と 等しい。合わせると まっすぐな 線', '180 - ' + p + ' = ' + x + ' なので、答えは x = ' + x + '°'],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return !E.slice(0, i).some(function (q) { return q.answers[0] === e.answers[0]; }); }))
    };
  }
};

/* ==================== ひろさの草原 ==================== */

/* ---- めんせきメンドリ ---- */
types['hj-area-tri'] = {
  name: '三角形の面積', level: 0,
  gen: function (R) {
    /* s … 0：図形だけ 1：板 2：花だん（m） 3：布。e … 使わない 辺の 長さを 書くか。o … 高さが 三角形の 外に あるか（4回に 1回）。
       v … [底辺, 高さ, 左の 辺]。左の 辺から、頂点の 真下の 場所 d が 決まる */
    const s = R.pick([0, 0, 0, 1, 2, 3]), e = R.chance(0.5), o = R.chance(0.25), g = R.chance(0.5) ? -1 : 1;
    const D = function (v) { return Math.sqrt(v[2] * v[2] - v[1] * v[1]); };
    const v = pickUntil(function () { const h = R.int(3, 12); return [R.int(4, 16), h, h + R.int(1, 5)]; },
      function (v) { const b = v[0], h = v[1], d = D(v); return b * h % 2 === 0 && b * h <= 160 && h >= 0.45 * b && h <= (o ? 1.25 : 0.95) * b && b !== h && v[2] !== b && (o ? d >= 1.2 * b && d <= 1.6 * b : d >= 0.25 * b && d <= 0.8 * b) && !(b === 8 && h === 5); }, o ? [5, 6, 9] : [10, 6, 7]);
    const b = v[0], h = v[1], c = v[2], d = D(v), m = b * h / 2, ans = String(m), u = s === 2 ? 'm' : 'cm', z = 5.5 / Math.max(Math.max(b, d) / 1.9, h), X = function (x, y) { return [g * z * x, z * y]; };
    const L = function (p, q, o, s) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = (o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1; return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d * (0.55 + 0.5 * Math.abs(y / d)), (p[1] + q[1]) / 2 - i * x / d * (0.55 + 0.5 * Math.abs(y / d))], s: s }; };
    const T = X(d, h), H = X(d, 0), P = X(0, 0), Q = X(b, 0), f = o || d > b / 2 ? X(0, 0) : Q, K = ['三角形', '三角形の 板', '三角形の 花だん', '三角形の 布'][s];
    const I = [{ t: 'poly', pts: [P, Q, T], fill: true }, { t: 'seg', a: T, b: H, dash: true }, { t: 'right', at: H, a: T, b: f }, L(X(d, o ? h : 0.66 * h), H, o ? P : d > b / 2 ? Q : P, h + u), L(P, Q, T, b + u)];
    if (o) I.push({ t: 'seg', a: Q, b: H, dash: true });
    if (e) I.push(L(T, P, Q, c + u));
    let n = 0; for (let i = 0; i < h; i++) n += b * (h - i - 0.5) / h;     /* 検算：高さ 1 の おびに 分けて、面積を 足す */
    const E = [{ answers: [String(b * h)], tag: 'area-no-half', msg: '長方形では なく、三角形の 面積に なって いるか 見直そう' }];
    if (e && b * c % 2 === 0) E.push({ answers: [String(b * c / 2)], tag: 'area-slant', msg: '底辺と 直角に なって いる 長さを 選んだか 見直そう' });
    E.push({ answers: [String(b + h)], tag: 'area-add', msg: '長さを 足すのか、かけるのかを 見直そう' });
    return {
      text: e ? '図の ' + K + 'の 面積は 何' + u + '^2 か。' : '底辺 ' + b + u + '、高さ ' + h + u + ' の ' + K + (s ? 'が ある。この ' + ['', '板', '花だん', '布'][s] : '') + 'の 面積は 何' + u + '^2 か。',
      form: '□ ' + u + '^2', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [n],
      hint: '三角形は、底辺と 高さが 同じ 長方形の 半分',
      explain: ['底辺は ' + b + u + '、高さは ' + h + u + '。' + b + ' × ' + h + ' = ' + b * h, '三角形は その 半分。' + b * h + ' ÷ 2 = ' + m + ' なので、答えは ' + m + ' ' + u + '^2'],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return !E.slice(0, i).some(function (q) { return q.answers[0] === e.answers[0]; }); }))
    };
  }
};

types['hj-area-para'] = {
  name: '平行四辺形と台形の面積', level: 0,
  gen: function (R) {
    /* k … 0：平行四辺形 1：台形。s … 0：図形だけ 1：板 2：土地（m） 3：紙。
       平行四辺形 v = [底辺, 高さ, ななめの 辺]。台形 v = [上の 辺, 高さ, 下の 辺, 左の ずれ] */
    const k = R.chance(0.5) ? 1 : 0, s = R.pick([0, 0, 0, 1, 2, 3]), g = R.chance(0.5) ? -1 : 1, u = s === 2 ? 'm' : 'cm';
    const D = function (v) { return Math.sqrt(v[2] * v[2] - v[1] * v[1]); };
    const v = pickUntil(function () { const h = R.int(3, 10); return k === 0 ? [R.int(5, 15), h, h + R.int(1, 3)] : [R.int(3, 12), h, R.int(3, 14), R.pick([0.25, 0.4, 0.5, 0.6])]; },
      function (v) {
        const a = v[0], h = v[1], c = v[2], d = D(v);
        return k === 0 ? a * h <= 120 && h >= 0.4 * a && h <= 1.1 * a && a !== h && a !== c && d >= 0.2 * a && d <= 0.7 * a
          : Math.abs(a - c) >= 2 && Math.min(a, c) >= 0.35 * Math.max(a, c) && (a + c) * h % 2 === 0 && (a + c) * h <= 200 && h >= 0.4 * Math.max(a, c) && h <= 1.1 * Math.max(a, c) && ((a + c) % 2 === 0 || h % 2 === 0) && (a < c || h % 2 === 0 || a + c <= 20) && !(a === 3 && c === 5 && h === 4) && (a + c) % 2 * (a + c > 20 ? 1 : 0) === 0;
      }, k === 0 ? [9, 6, 7] : [4, 6, 10, 0.4]);
    const h = v[1], a = v[0], c = v[2], m = k === 0 ? a * h : (a + c) * h / 2, ans = String(m);
    const d = k === 0 ? D(v) : (c - a) * v[3], q = k === 0 ? d : Math.max(d, 0) + 0.3 * Math.min(a, c), B = k === 0 ? a : c;
    const z = 5.5 / Math.max((k === 0 ? a + d : Math.max(a + d, c) - Math.min(d, 0)) / 1.9, h), X = function (x, y) { return [g * z * x, z * y]; };
    const L = function (p, q, o, s) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = (o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1; return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d * (0.55 + 0.5 * Math.abs(y / d)), (p[1] + q[1]) / 2 - i * x / d * (0.55 + 0.5 * Math.abs(y / d))], s: s }; };
    const P = [X(0, 0), X(B, 0), X(d + a, h), X(d, h)], K = k === 0 ? '平行四辺形' : '台形';
    const I = [{ t: 'poly', pts: P, fill: true }, { t: 'seg', a: X(q, 0), b: X(q, h), dash: true }, { t: 'right', at: X(q, 0), a: X(q, h), b: X(B, 0) }, L(X(q, 0), X(q, h), X(q - 1, 0), h + u), L(P[0], P[1], P[2], B + u)];
    I.push(k === 0 ? L(P[3], P[0], P[1], c + u) : L(P[2], P[3], P[0], a + u));
    let n = 0; for (let i = 0; i < 4; i++) { const p = P[i], z = P[(i + 1) % 4]; n += (p[0] * z[1] - z[0] * p[1]) / 2; }     /* 検算：かいた 図の 頂点から 面積を 出し、もとの 大きさに もどす */
    const E = k === 0 ? [{ answers: [String(a * c)], tag: 'area-slant', msg: '底辺と 直角に なって いる 長さを 選んだか 見直そう' }] : [{ answers: [String((a + c) * h)], tag: 'area-no-half', msg: '同じ 台形 2つ分の 面積に なって いないか 見直そう' }, { answers: [String(c * h)], tag: 'trap-one-side', msg: '上の 辺と 下の 辺を、両方 使ったか 見直そう' }];
    if (k === 0 && a * h % 2 === 0) E.push({ answers: [String(a * h / 2)], tag: 'area-half', msg: '三角形の 面積に なって いないか 見直そう' });
    if (k === 0) E.push({ answers: [String(2 * (a + c))], tag: 'area-round', msg: 'まわりの 長さでは なく、面積を 出したか 見直そう' });
    return {
      text: (s === 0 ? '図の ' + K : '図のような ' + K + 'の ' + ['', '板', '土地', '紙'][s] + 'が ある。この ' + ['', '板', '土地', '紙'][s]) + 'の 面積は 何' + u + '^2 か。',
      form: '□ ' + u + '^2', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [Math.abs(n) / z / z],
      hint: k === 0 ? 'はしを 切って 動かすと、長方形に なる' : '同じ 台形を 2つ 合わせると、平行四辺形に なる',
      explain: k === 0 ? ['底辺は ' + a + u + '、高さは ' + h + u + '。たて ' + h + u + ' の 長方形に 直せる', a + ' × ' + h + ' = ' + m + ' なので、答えは ' + m + ' ' + u + '^2'] : ['2つ 合わせると、底辺は ' + a + ' + ' + c + ' = ' + (a + c) + '、高さは ' + h, 'その 半分。' + (a + c) + ' × ' + h + ' ÷ 2 = ' + m + ' なので、答えは ' + m + ' ' + u + '^2'],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return !E.slice(0, i).some(function (q) { return q.answers[0] === e.answers[0]; }); }))
    };
  }
};

types['hj-area-unit'] = {
  name: '面積の単位を直す', level: 0,
  gen: function (R) {
    /* k … 0：m² → cm² 1：cm² → m² 2：cm² → mm² 3：mm² → cm²。s … 場面が あるか。n … 大きい 単位で 表した 数（10 の 倍数には しない） */
    const k = R.int(0, 3), s = R.chance(0.5), j = k < 2, z = j ? 10000 : 100, A = j ? 'm' : 'cm', B = j ? 'cm' : 'mm';
    const n = pickUntil(function () { return s && (k === 3 || k === 1) ? R.int(2, 9) : s && k === 2 ? R.int(12, 60) : s ? R.int(3, 18) : R.int(2, j ? 25 : 60); }, function (n) { return n % 10 !== 0 && !(k === 0 && n === 2); }, 6);
    const w = n * z, r = k % 2 === 1, m = r ? n : w, ans = String(m);
    const E = r ? [{ answers: [String(w / (j ? 100 : 10))], tag: 'unit-length', msg: '長さの 単位を 直す ときの 数で わって いないか 見直そう' }, { answers: [String(n * 10)], tag: 'unit-zero', msg: '0 を いくつ 取るかを 見直そう' }]
      : [{ answers: [String(n * (j ? 100 : 10))], tag: 'unit-length', msg: '長さの 単位を 直す ときの 数を かけて いないか 見直そう' }, { answers: [String(w / 10)], tag: 'unit-zero', msg: '0 を いくつ 付けるかを 見直そう' }];
    if (!j) E.pop();
    if (!j) E.push({ answers: [String(r ? w : w * 10)], tag: 'unit-zero', msg: r ? '数が 大きく なるのか、小さく なるのかを 見直そう' : '0 を いくつ 付けるかを 見直そう' });
    let c = 0; const y = j ? 100 : 10; for (let i = 0; i < y; i++) c += n * y;     /* 検算：1つの 正方形を たてに 1れつずつ 数える */
    return {
      text: (s ? [['部屋の 床の 広さは ' + n + 'm^2。これは 何cm^2 か。', 'かべに ぬる 広さは ' + n + 'm^2。これは 何cm^2 か。'], ['鉄の 板の 面積は ' + w + 'cm^2。これは 何m^2 か。', '布の 面積は ' + w + 'cm^2。これは 何m^2 か。'], ['カードの 面積は ' + n + 'cm^2。これは 何mm^2 か。', 'シールの 面積は ' + n + 'cm^2。これは 何mm^2 か。'], ['太い 電線の 切り口の 面積は ' + w + 'mm^2。これは 何cm^2 か。', 'ボタンの 面積は ' + w + 'mm^2。これは 何cm^2 か。']][k][R.int(0, 1)] : r ? w + B + '^2 は 何' + A + '^2 か。' : n + A + '^2 は 何' + B + '^2 か。'),
      form: '□ ' + (r ? A : B) + '^2', answers: [ans],
      fig: { type: 'geo', items: [{ t: 'poly', pts: [[0, 0], [4, 0], [4, 4], [0, 4]], fill: true }, { t: 'text', p: [2, -0.4], s: '1' + A }, { t: 'text', p: [4.6, 2], s: '1' + A }, { t: 'text', p: [2, 2], s: '1' + A + '²' }] },
      num: [r ? w / (c / n) : c],
      hint: '1' + A + ' は 何' + B + 'かを 先に 考えて、たてと 横の 両方を 直す',
      explain: ['1' + A + '^2 は、1つの 辺が ' + y + B + ' の 正方形。' + y + ' × ' + y + ' = ' + z, (r ? w + ' ÷ ' + z : n + ' × ' + z) + ' = ' + m + ' なので、答えは ' + m + ' ' + (r ? A : B) + '^2'],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return !E.slice(0, i).some(function (q) { return q.answers[0] === e.answers[0]; }); }))
    };
  }
};

/* ---- まるまるマーモット ---- */
types['hj-area-circle'] = {
  name: '円の面積', level: 0,
  gen: function (R) {
    /* d … 直径で 聞くか（半分）。s … 0：図形だけ 1：板 2：花だん（m） 3：ピザ。r … 半径（1、2 は 出さない） */
    const d = R.chance(0.5), s = R.pick([0, 0, 0, 1, 2, 3]), u = s === 2 ? 'm' : 'cm', w = R.pick([0, 30, 150]);
    const c = M.geo.on([0, 0], d ? 0 : 1.35, w), e = M.geo.on([0, 0], w === 0 ? 0.5 : 0.85, w === 150 ? 60 : w + 90);     /* 長さの 文字の 場所：半径は 半径の まん中、直径は 中心の、すぐ 上 */
    const r = pickUntil(function () { return s === 2 ? R.int(3, 9) : s === 3 ? R.int(8, 15) : R.pick([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 20]); }, function (r) { return !(r === 3 && !d && s === 0) && r !== 13 && r !== 14; }, 10);
    const m = r * r, ans = String(m), L = (d ? '直径 ' + 2 * r : '半径 ' + r) + u, G = M.geo, O = [0, 0];
    let n = 0; for (let i = 1; i <= r; i++) n += 2 * i - 1;     /* 検算：はば 1 の 輪に 分けて 足す（π の 前の 数だけ） */
    const E = [{ answers: [String(2 * r)], tag: 'circle-len', msg: 'まわりの 長さでは なく、面積を 出したか 見直そう' }];
    E.push(d ? { answers: [String(4 * m)], tag: 'circle-diameter', msg: '直径を、半径に 直して から 使ったか 見直そう' } : { answers: [String(r)], tag: 'circle-no-square', msg: '半径を 何回 使うかを 見直そう' });
    if (!d) E.push({ answers: [String(2 * m)], tag: 'circle-double', msg: '半径 × 半径 に なって いるか 見直そう' });
    return {
      text: L + ' の ' + ['円の 面積は 何', '丸い 板の 面積は 何', '丸い 花だんの 面積は 何', '丸い ピザの 面積は 何'][s] + u + '^2 か。π を 使って 答えよ。',
      form: '□π ' + u + '^2', answers: [ans],
      fig: { type: 'geo', items: [{ t: 'circle', c: O, r: 2.7 }, { t: 'seg', a: d ? G.on(O, 2.7, w + 180) : O, b: G.on(O, 2.7, w), color: 'acc' }, { t: 'point', p: O }, { t: 'text', p: [c[0] + e[0], c[1] + e[1]], s: (d ? 2 * r : r) + u }] },
      num: [n],
      hint: '円の 面積は、半径を 1つの 辺と する 正方形の π 倍',
      explain: [d ? '直径が ' + 2 * r + u + ' なので、半径は ' + 2 * r + ' ÷ 2 = ' + r : '半径 × 半径 で、' + r + ' × ' + r + ' = ' + m, (d ? r + ' × ' + r + ' = ' + m + ' なので' : 'その π 倍なので') + '、答えは ' + m + 'π ' + u + '^2'],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return !E.slice(0, i).some(function (q) { return q.answers[0] === e.answers[0]; }); }))
    };
  }
};

types['hj-circle-len'] = {
  name: '円周の長さ', level: 0,
  gen: function (R) {
    /* d … 直径で 聞くか（半分）。s … 0：図形だけ 1：池（m） 2：丸い 皿 3：車輪が 1回 回って 進む 長さ。r2 … 直径 */
    const d = R.chance(0.5), s = R.pick([0, 0, 0, 1, 2, 3]), u = s === 1 ? 'm' : 'cm', w = R.pick([0, 30, 150]);
    const c = M.geo.on([0, 0], d ? 0 : 1.35, w), e = M.geo.on([0, 0], w === 0 ? 0.5 : 0.85, w === 150 ? 60 : w + 90);     /* 長さの 文字の 場所：半径は 半径の まん中、直径は 中心の、すぐ 上 */
    const q = pickUntil(function () { const a = s === 1 ? R.int(3, 20) : s === 2 ? R.int(5, 15) : s === 3 ? 5 * R.int(5, 12) : R.int(3, 30); return d ? (s === 3 ? 2 * a - 2 * a % 10 : R.chance(0.5) ? 2 * a : Math.max(2 * a - 1, 7)) : 2 * a; }, function (q) { return q !== 4 && !(q === 10 && !d); }, 20);
    const r = q / 2, ans = String(q), L = (d ? '直径 ' + q : '半径 ' + r) + u, G = M.geo, O = [0, 0], E = [], put = function (n, tag, msg) { if (Math.round(n) === n && n < 1000 && n !== q && !E.some(function (e) { return e.answers[0] === String(n); })) E.push({ answers: [String(n)], tag: tag, msg: msg }); };
    put(r * r, 'circle-area', '面積では なく、まわりの 長さを 出したか 見直そう');
    if (d) { put(2 * q, 'circle-diameter-twice', '直径を、もう 1回 2倍に して いないか 見直そう'); put(r, 'circle-half', '半径と 直径の どちらを 使うかを 見直そう'); }
    else { put(r, 'circle-radius-only', '半径と 直径の どちらを 使うかを 見直そう'); put(4 * r, 'circle-diameter-twice', '半径から 直径を 出す 計算を 見直そう'); }
    let n = 0; for (let i = 0; i < 4; i++) n += r / 2;     /* 検算：4つに 分けた 円周の 1つ分は {r/2}π */
    return {
      text: [L + ' の 円の 円周は 何cm か。', L + ' の 丸い 池の まわりの 長さは 何m か。', L + ' の 丸い 皿の まわりの 長さは 何cm か。', L + ' の 車輪が 1回 回ると、何cm 進むか。'][s] + 'π を 使って 答えよ。',
      form: '□π ' + u, answers: [ans],
      fig: { type: 'geo', items: [{ t: 'circle', c: O, r: 2.7 }, { t: 'seg', a: d ? G.on(O, 2.7, w + 180) : O, b: G.on(O, 2.7, w), color: 'acc' }, { t: 'point', p: O }, { t: 'text', p: [c[0] + e[0], c[1] + e[1]], s: (d ? q : r) + u }] },
      num: [n],
      hint: '円周は、直径の π 倍',
      explain: [d ? '円周は 直径の π 倍で、直径は ' + q + u : '直径は、半径の 2倍で ' + r + ' × 2 = ' + q, 'その π 倍なので、答えは ' + q + 'π ' + u],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return !E.slice(0, i).some(function (q) { return q.answers[0] === e.answers[0]; }); }))
    };
  }
};

/* ---- たいせきセキレイ ---- */
types['hj-vol-prism'] = {
  name: '柱の体積', level: 0,
  gen: function (R) {
    /* k … 0：直方体（たて、横、高さ） 1：三角柱（底面積と 高さ） 2：円柱（底面積は π の 付いた 数。図は なし）。
       s … 場面が あるか。v … k = 0 は [たて, 横, 高さ]、ほかは [底面積, 高さ] */
    const k = R.pick([0, 0, 1, 1, 2]), s = R.chance(0.5), w = R.chance(0.5);
    const v = pickUntil(function () { return k === 0 ? (s ? (w ? [R.int(2, 6) * 10, R.int(2, 6) * 10, R.int(2, 5) * 10] : [R.int(4, 9), R.int(5, 12), R.int(3, 10)]) : [R.int(2, 9), R.int(2, 10), R.int(2, 10)]) : k === 1 ? [R.int(6, 40), R.int(3, 12)] : [R.pick([9, 16, 25, 36, 49, 100]), R.int(3, 12)]; },
      function (v) {
        if (k === 0) { const m = v[0] * v[1] * v[2]; return (s && w ? m <= 60000 : m <= 480 && v[0] * v[1] <= 60 && (v[2] <= 5 || v[2] === 10 || v[0] * v[1] <= 20 || v[0] * v[1] % 10 === 0)) && v[0] !== v[1]; }
        return v[0] * v[1] <= 400 && (v[0] % 10 === 0 || v[1] === 10 || v[0] <= 12 || v[1] <= 5) && !(v[0] === 12 && v[1] === 5) && v[1] !== 11 && v[0] !== v[1];
      }, k === 0 ? (s && w ? [20, 30, 40] : [4, 5, 3]) : k === 1 ? [20, 7] : [25, 4]);
    const S = k === 0 ? v[0] * v[1] : v[0], h = k === 0 ? v[2] : v[1], m = S * h, ans = String(m), z = k === 2 ? 'π' : '', E = [], put = function (n, tag, msg) { if (Math.round(n) === n && n !== m && !E.some(function (e) { return e.answers[0] === String(n); })) E.push({ answers: [String(n)], tag: tag, msg: msg }); };
    if (k === 0) { put(S, 'vol-base-only', '底の 面積で 止まって いないか 見直そう'); put(v[0] + v[1] + v[2], 'vol-add', '長さを 足すのか、かけるのかを 見直そう'); put(2 * (v[0] * v[1] + v[1] * v[2] + v[2] * v[0]), 'vol-surface', '表面の 広さでは なく、体積を 出したか 見直そう'); }
    else { put(S * h / 3, 'vol-third', '先の とがった 形では なく、柱の 体積に なって いるか 見直そう'); if (k === 1) put(S + h, 'vol-add', '底面積と 高さを 足すのか、かけるのかを 見直そう'); put(S * h / 2, 'vol-half', '底面積が もう 出て いる ことに 注目して 見直そう'); if (E.length === 0) put(S * h * h, 'vol-height-twice', '高さを 何回 かけるかを 見直そう'); }
    let n = 0; for (let i = 0; i < h; i++) n += S;     /* 検算：高さ 1 の 段を 1つずつ 積む */
    const q = v[0] % 10 === 0 && v[1] % 10 === 0, t = s && k === 0 && q;
    const o = {
      text: (k === 0 ? 'たて ' + v[0] + 'cm、横 ' + v[1] + 'cm、' + (t ? '深さ ' : '高さ ') + h + 'cm の ' + (t ? '水そうに、水を いっぱいに 入れる。水の' : s ? '直方体の 箱が ある。この 箱の' : '直方体の')
        : '底面積 ' + S + z + 'cm^2、高さ ' + h + 'cm の ' + (k === 1 ? (s ? '三角柱の 積み木が ある。この 積み木の' : '三角柱の') : (s ? '円柱の 缶が ある。この 缶の' : '円柱の'))) + ' 体積は 何cm^3 か。' + (k === 2 ? 'π を 使って 答えよ。' : ''),
      form: '□' + z + ' cm^3', answers: [ans],
      num: [n],
      hint: '1段に いくつ 入るかを 出して、それを 何段 積むかを 考える',
      explain: [k === 0 ? '1段分は、たて × 横 で ' + v[0] + ' × ' + v[1] + ' = ' + S : '1段分は 底面積と 同じ 数で ' + S + z + '。それを ' + h + '段 積む', S + ' × ' + h + ' = ' + m + ' なので、答えは ' + m + z + ' cm^3'],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return !E.slice(0, i).some(function (q) { return q.answers[0] === e.answers[0]; }); }))
    };
    const c = k === 0 ? 5 / Math.max(v[0], v[1], v[2]) : 1, y = k === 1 ? Math.sqrt(4 * S / Math.sqrt(3)) : 0, x = 5 / Math.max(y, h), f = function (n) { return Math.max(n, 1.4); };
    if (k === 0) o.fig = Object.assign({}, M.solids.cuboid(f(c * v[1]), f(c * v[0]), f(c * h)), { labels: false, shade: [['E', 'F', 'G', 'H']] });
    if (k === 1) o.fig = Object.assign({}, M.solids.prism(3, f(x * y) / Math.sqrt(3), f(x * h)), { labels: false, shade: [['D', 'E', 'F']] });     /* prism(何角柱か, 底面の 中心から 頂点までの 長さ, 高さ) */
    return o;
  }
};

types['hj-vol-cone'] = {
  name: '錐の体積', level: 0,
  gen: function (R) {
    /* k … 0：底面が 正方形の 四角錐（1つの 辺と 高さ） 1：四角錐（底面積と 高さ） 2：円錐（底面積は π の 付いた 数。図は なし）。
       s … 場面が あるか。S … 底面積、h … 高さ */
    const k = R.pick([0, 0, 1, 1, 2]), s = R.chance(0.5);
    const v = pickUntil(function () { return [k === 0 ? R.int(2, 10) : k === 1 ? R.int(6, 60) : R.pick([9, 16, 25, 36, 49, 81, 100]), R.int(3, 15)]; },
      function (v) { const S = k === 0 ? v[0] * v[0] : v[0], h = v[1]; return S * h % 3 === 0 && S * h <= 900 && (S % 3 === 0 && S / 3 * h <= 300 || h % 3 === 0) && h !== 11 && h !== 13 && h !== 14 && (h <= 12 || S <= 20) && (S / 3 <= 12 && S % 3 === 0 || h / 3 <= 5 && h % 3 === 0) && !(S === 12 && h === 5) && (k !== 0 || h >= 0.6 * v[0] && h <= 2.5 * v[0]) && S !== h && !(k === 2 && s && h * h > S); }, k === 0 ? [6, 5] : k === 1 ? [24, 5] : [36, 5]);
    const S = k === 0 ? v[0] * v[0] : v[0], h = v[1], m = S * h / 3, ans = String(m), z = k === 2 ? 'π' : '', b = h % 3 === 0, E = [{ answers: [String(S * h)], tag: 'vol-no-third', msg: '柱の 体積に なって いないか 見直そう' }];
    if (S * h % 2 === 0) E.push({ answers: [String(S * h / 2)], tag: 'vol-half', msg: '三角形の 面積と とりちがえて いないか 見直そう' });
    if (k === 0 && v[0] * h % 3 === 0 && v[0] * h / 3 !== S * h / 2) E.push({ answers: [String(v[0] * h / 3)], tag: 'vol-side-only', msg: '底面の 面積を 先に 出したか 見直そう' });
    let n = 0; for (let i = 0; i < 1000; i++) n += S * h * Math.pow((i + 0.5) / 1000, 2) / 1000;     /* 検算：先から うすい 板に 切って 足す（1000まい） */
    const o = {
      text: (k === 0 ? '底面が 1つの 辺 ' + v[0] + 'cm の 正方形で、高さが ' + h + 'cm の 四角錐' : '底面積 ' + S + z + 'cm^2、高さ ' + h + 'cm の ' + (k === 1 ? '四角錐' : '円錐')) + (s ? ['の 置き物が ある。この 置き物の', 'の 形を した 容器が ある。この 容器の', 'の 形に もった 砂が ある。この 砂の'][k] : 'の') + ' 体積は 何cm^3 か。' + (k === 2 ? 'π を 使って 答えよ。' : ''),
      form: '□' + z + ' cm^3', answers: [ans],
      num: [Math.round(n * 1000) / 1000],
      hint: '底面と 高さが 同じ 柱の、3つに 分けた 1つ分',
      explain: [k === 0 ? '底面積は ' + v[0] + ' × ' + v[0] + ' = ' + S + '。同じ 底面と 高さの 柱を 考える' : '同じ 底面と 高さの 柱の、3つに 分けた 1つ分', (b ? S + ' × ' + h + ' ÷ 3 = ' : S + ' ÷ 3 × ' + h + ' = ') + m + ' なので、答えは ' + m + z + ' cm^3'],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return !E.slice(0, i).some(function (q) { return q.answers[0] === e.answers[0]; }); }))
    };
    const y = Math.sqrt(S), c = 5 / Math.max(y, h), f = function (n) { return Math.max(n, 1.6); };
    if (k < 2) o.fig = Object.assign({}, M.solids.pyramid(4, f(c * y) / Math.sqrt(2), f(c * h)), { labels: false, shade: [['A', 'B', 'C', 'D']] });     /* pyramid(何角錐か, 底面の 中心から 頂点までの 長さ, 高さ) */
    return o;
  }
};

types['hj-vol-unit'] = {
  name: '体積の単位を直す', level: 0,
  gen: function (R) {
    /* k … 0：L → cm³ 1：cm³ → L 2：m³ → L 3：L → m³ 4：mL → cm³ 5：cm³ → mL。s … 場面が あるか。n … 大きい 単位で 表した 数 */
    const k = R.pick([0, 0, 1, 1, 2, 2, 3, 3, 4, 5]), s = R.chance(0.5), j = k < 4, z = j ? 1000 : 1, r = k % 2 === 1;
    const A = ['L', 'L', 'm^3', 'm^3', 'mL', 'mL'][k], B = ['cm^3', 'cm^3', 'L', 'L', 'cm^3', 'cm^3'][k];
    const n = j ? pickUntil(function () { return s ? (k < 2 ? R.int(2, 20) : k === 2 ? R.int(2, 60) : R.int(5, 40)) : R.int(2, 90); }, function (n) { return !(k === 0 && n === 3) && n !== 10; }, 6) : R.pick([120, 150, 180, 200, 250, 280, 300, 350, 400, 450, 500, 600, 750, 900]);
    const w = n * z, m = r ? n : w, ans = String(m), y = k < 2 ? 10 : 1, e = k < 2 ? 'cm' : k < 4 ? 'm' : 'cm';
    const E = j ? (r ? [{ answers: [String(n * 10)], tag: 'unit-zero', msg: '0 を いくつ 取るかを 見直そう' }, { answers: [String(w * 1000)], tag: 'unit-way', msg: '数が 大きく なるのか、小さく なるのかを 見直そう' }] : [{ answers: [String(n * 100)], tag: 'unit-zero', msg: '0 を いくつ 付けるかを 見直そう' }, { answers: [String(n * 10)], tag: 'unit-length', msg: 'たて、横、高さの 3つとも 直したか 見直そう' }])
      : [{ answers: [String(n * 1000)], tag: 'unit-ml', msg: 'mL と L を とりちがえて いないか 見直そう' }, { answers: [String(n * 10)], tag: 'unit-zero', msg: '1mL の 大きさを 見直そう' }];
    const T = [[n + 'L 入る 水そうが ある。これは 何cm^3 か。', '灯油が ' + n + 'L ある。これは 何cm^3 か。'], ['体積が ' + w + 'cm^3 の 箱が ある。これは 何L か。', 'ポリタンクに 水が ' + w + 'cm^3 入る。これは 何L か。'], ['学校の タンクに、水が ' + n + 'm^3 ある。これは 何L か。', '工事で 使う 砂が ' + n + 'm^3 ある。これは 何L か。'], ['家で、1か月に 水を ' + w + 'L 使った。これは 何m^3 か。', '畑に 水を ' + w + 'L まいた。これは 何m^3 か。'], ['コップに 水が ' + n + 'mL 入って いる。これは 何cm^3 か。', '牛乳が ' + n + 'mL ある。これは 何cm^3 か。'], ['水の 中に 石を 入れると、水が ' + n + 'cm^3 あふれた。これは 何mL か。', 'ねん土の かたまりが ' + n + 'cm^3 ある。これは 何mL か。']];
    const h = 4, g = 1.5, l = y + e, I = [{ t: 'poly', pts: [[0, 0], [h, 0], [h, h], [0, h]], fill: true }, { t: 'seg', a: [0, h], b: [g, h + g] }, { t: 'seg', a: [g, h + g], b: [h + g, h + g] }, { t: 'seg', a: [h + g, h + g], b: [h, h] }, { t: 'seg', a: [h + g, g], b: [h + g, h + g] }, { t: 'seg', a: [h, 0], b: [h + g, g] }, { t: 'text', p: [h + g + 1, g + h / 2], s: l }, { t: 'text', p: [h + g / 2 + 1.05, g / 2 - 0.3], s: l }, { t: 'text', p: [h / 2, -0.4], s: l }, { t: 'seg', a: [0, 0], b: [g, g], dash: true }, { t: 'seg', a: [g, g], b: [h + g, g], dash: true }, { t: 'seg', a: [g, g], b: [g, h + g], dash: true }];
    let c = 0; for (let i = 0; i < 10; i++) c += n * 10 * 10;     /* 検算：1段に 10 × 10 こ、10段 */
    return {
      text: s ? T[k][R.int(0, 1)] : r ? w + B + ' は 何' + A + ' か。' : n + A + ' は 何' + B + ' か。',
      form: '□ ' + (r ? A : B), answers: [ans],
      fig: { type: 'geo', items: I },
      num: [j ? (r ? w / (c / n) : c) : n],
      hint: k < 2 ? '1つの 辺が 10cm の 箱に 入る 水が 1L' : k < 4 ? '1m の 中に 10cm は いくつ 入るか。それを たて、横、高さで 考える' : '1L も 1mL も、cm を 使った 箱の 大きさで 考える',
      explain: [k < 2 ? '1L は、1つの 辺が 10cm の 箱。10 × 10 × 10 = 1000 で、1000cm^3' : k < 4 ? '1m^3 に、1L の 箱は 10 × 10 × 10 = 1000 こ 入る' : '1L = 1000mL で、1L = 1000cm^3。だから 1mL は 1cm^3', (j ? (r ? w + ' ÷ 1000' : n + ' × 1000') + ' = ' + m + ' なので' : '数は 変わらないので') + '、答えは ' + m + ' ' + (r ? A : B)],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return !E.slice(0, i).some(function (q) { return q.answers[0] === e.answers[0]; }); }))
    };
  }
};

/* はじまりの大地 ④ 形の丘  問題の型 その2（25回目）
   たかくの森 7型。1階は level 1、2階は level 2、ボスは level 3。
   U と pickUntil は、コースファイルの先頭に ある 前提。図の 道具は M.geo だけを 使う。拡張子は .txt だが、中身は JavaScript。
   決まり … 答えは 整数。図の 角度は 本当の 大きさで、長さの 割合も 問題の 数と 同じ。
             50° より 小さい 角は、角の 印を 大きくして（r: 26）、文字が 線に かからない ように する。
             長さの 文字は、線の どちらがわに 出るかを まちがえない ように、text で 場所を 決めて 置く。
             等しい 辺の 印は、辺を 横ぎる 短い 線。等しい 角の 印は、○ と ×。
   hj-proof-order の order … 正しい 順に ならべた 4つの 文。画面では まぜて 出す もの として 書いた。
   どの型も、問題は 自作。 */

/* ==================== たかくの森 1階 ==================== */

/* ---- かどかどカモシカ ---- */
types['hj-poly-sum'] = {
  name: '多角形の内角の和', level: 1,
  gen: function (R) {
    /* k … 0：内角の 和を 求める 1：和から 何角形かを 当てる。n … 角の 数（4から 8）。種類は、2つの 聞き方 × 5 で 10 */
    const k = R.chance(0.5) ? 1 : 0, n = R.int(4, 8), m = (n - 2) * 180, W = ['四', '五', '六', '七', '八'][n - 4] + '角形', ans = String(k ? n : m), G = M.geo;
    /* 図：円の 上に 頂点を 置き、少しずつ ずらして いびつな 形に する。和から 当てる 問題では、答えが 見えない ように、三角形を 1つだけ かく */
    const t = R.int(0, 359), P = [], w = k ? 3 : n; for (let i = 0; i < w; i++) P.push(G.on([0, 0], 2.7, t + 360 * i / w + R.int(-14, 14) * (k ? 2 : 5) / w));
    let s = 0; for (let i = 0; i < w; i++) s += G.angleDeg(P[i], P[(i + 1) % w], P[(i + w - 1) % w]);
    let c = 3; for (let i = 0, u = 180; i < 10; i++) if (u < m) { u += 180; c++; }     /* 検算：三角形を 1つずつ 足して、和が 同じに なるまで 数える */
    const I = [{ t: 'poly', pts: P, fill: true }]; if (k) I.push({ t: 'text', p: [0, 0], s: '180°' });
    return {
      text: k ? '内角の 和が ' + m + '° の 多角形は、何角形か。' : '図の ' + W + 'の、内角の 和は 何度か。',
      form: k ? '□角形' : '□°', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [k ? c : s],     /* 検算：和を 求める 問題は、かいた 図の 角を 全部 はかって 足す */
      hint: '1つの 頂点から 線を 引いて、三角形に 分ける',
      explain: k ? ['三角形 1つで 180°。' + m + ' ÷ 180 = ' + (n - 2) + ' なので、三角形が ' + (n - 2) + 'つ', '三角形は、角より 2つ 少ない。' + (n - 2) + ' + 2 = ' + n + ' なので、答えは ' + n + '角形'] : ['1つの 頂点から 線を 引くと、三角形が ' + n + ' - 2 = ' + (n - 2) + 'つ', '180 × ' + (n - 2) + ' = ' + m + ' なので、答えは ' + m + '°'],
      mistakes: U.mistakes([ans], k ? [{ answers: [String(n - 2)], tag: 'poly-tri-count', msg: '三角形が いくつ あるかを、そのまま 答えて いないか 見直そう' }, { answers: [String(n - 1)], tag: 'poly-off-one', msg: '三角形と 角が、いくつ ちがうかを 見直そう' }]
        : [{ answers: [String(n * 180)], tag: 'poly-no-minus', msg: '三角形が いくつ できるかを、図に 線を 引いて 見直そう' }, { answers: [String((n - 1) * 180)], tag: 'poly-off-one', msg: '三角形を 1つ 多く 数えて いないか 見直そう' }])
    };
  }
};

types['hj-quad-angle'] = {
  name: '四角形の残りの角', level: 1,
  gen: function (R) {
    /* v … 4つの 角。図は、角の 大きさを 本当に その とおりに かく。x … 答える 角の 番号 */
    const G = M.geo, W = Math.PI / 180, x = R.int(0, 3);
    const B = function (v, t) { const P = [[0, 0], [t[0], 0]], d = G.on(P[0], 1, v[0]), c = [Math.cos((180 - v[1]) * W), Math.sin((180 - v[1]) * W)], D = [d[0] * t[1], d[1] * t[1]]; const g = v[0] + 180 + v[3], e = [Math.cos(g * W), Math.sin(g * W)], k = c[0] * e[1] - c[1] * e[0]; if (Math.abs(k) < 0.05) return null; const a = ((D[0] - P[1][0]) * e[1] - (D[1] - P[1][1]) * e[0]) / k; return [P[0], P[1], [P[1][0] + c[0] * a, c[1] * a], D]; };
    const good = function (P) { if (!P) return false; const L = P.map(function (p, i) { return G.dist(p, P[(i + 1) % 4]); }), m = Math.max.apply(null, L); return P[2][1] > 0 && Math.min.apply(null, L) >= 0.5 * m; };
    const v = pickUntil(function () { const a = 5 * R.int(12, 26), b = 5 * R.int(12, 26), c = 5 * R.int(12, 26); return [a, b, c, 360 - a - b - c, R.int(80, 120) / 100, R.int(70, 110) / 100]; },
      function (v) { return v[3] >= 60 && v[3] <= 130 && v[x] !== 90 && [0, 1, 2, 3].every(function (i) { return i === x || v[i] !== v[x]; }) && good(B(v, [v[4], v[5]])) && [0, 1, 2, 3].every(function (i) { const P = B(v, [v[4], v[5]]); return Math.abs(G.angleDeg(P[i], P[(i + 1) % 4], P[(i + 3) % 4]) - v[i]) < 1e-6; }); }, [80, 95, 75, 110, 1, 1]);
    const c0 = 15 * R.int(0, 23), C = Math.cos(c0 * W), S = Math.sin(c0 * W), P = B(v, [v[4], v[5]]).map(function (p) { return [5 * (p[0] * C - p[1] * S), 5 * (p[0] * S + p[1] * C)]; });
    const I = [{ t: 'poly', pts: P, fill: true }].concat(P.map(function (p, i) { return { t: 'angle', at: p, a: P[(i + 1) % 4], b: P[(i + 3) % 4], label: i === x ? 'x' : v[i] + '°', color: i === x ? 'acc' : 'fg' }; }));
    const o = [0, 1, 2, 3].filter(function (i) { return i !== x; }).map(function (i) { return v[i]; }), s = o[0] + o[1] + o[2], ans = String(v[x]);
    return {
      text: '図の 四角形で、x は 何度か。', form: 'x = □°', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [G.angleDeg(P[x], P[(x + 1) % 4], P[(x + 3) % 4])],     /* 検算：かいた 図の 角を はかる */
      hint: '四角形は 三角形 2つ分。4つの 角の 和は いつも 同じ',
      explain: ['四角形の 内角の 和は 180 × 2 = 360 で、360°', o.join(' + ') + ' = ' + s + '。360 - ' + s + ' = ' + v[x] + ' なので、答えは x = ' + v[x] + '°'],
      mistakes: U.mistakes([ans], [{ answers: [String(180 - v[x])], tag: 'angle-ext', msg: '外がわの 角を 答えて いないか 見直そう' }, { answers: [String(s - 180)], tag: 'quad-180', msg: '四角形の 内角の 和が 何度かを 見直そう' }, { answers: [String(v[x] + 10)], tag: 'angle-calc', msg: '3つの 角の 足し算を、もう一度 たしかめよう' }, { answers: [String(v[x] - 10)], tag: 'angle-calc', msg: '3つの 角の 足し算を、もう一度 たしかめよう' }])
    };
  }
};

/* ---- せいたかくタカ ---- */
types['hj-poly-ext'] = {
  name: '正多角形の外角', level: 1,
  gen: function (R) {
    /* k … 0：1つの 外角を 求める 1：外角から 何角形かを 当てる 2：1つの 内角を 求める。n … 角の 数（360 が わり切れる もの だけ） */
    const k = R.pick([0, 1, 2]), n = pickUntil(function () { return R.pick([3, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24]); }, function (n) { return !(k === 0 && n === 8); }, 6);
    const e = 360 / n, W = '正' + { 3: '三', 5: '五', 6: '六', 8: '八', 9: '九', 10: '十', 12: '十二', 15: '十五', 18: '十八', 20: '二十', 24: '二十四' }[n] + '角形', m = k === 0 ? e : k === 1 ? n : 180 - e, ans = String(m), G = M.geo;
    /* 図：角の 数が 8 までなら、全体を かく。多い ときと、何角形かを 当てる ときは、となり合う 2つの 辺だけを 大きく かく */
    const z = k !== 1 && n <= 8, g = z ? R.pick([0, 90, 180, 270]) : R.pick([0, 180]), l = z ? 5.4 * Math.sin(Math.PI / n) : 5, Q = [[0, 0]]; for (let i = 0; i < (z ? n - 1 : 2); i++) Q.push(G.on(Q[i], l, g + e * i));
    const A = Q[0], B = Q[1], C = Q[2], D = G.on(B, z ? Math.min(l, 2.6) : 5, g), I = z ? [{ t: 'poly', pts: Q, fill: true }] : [{ t: 'seg', a: A, b: B }, { t: 'seg', a: B, b: C }];
    const o = { t: 'angle', at: B, a: k === 2 ? C : D, b: k === 2 ? A : C, label: k === 1 ? e + '°' : 'x', color: k === 1 ? 'fg' : 'acc' };
    if (k !== 2 && e < 50) o.r = Math.max(26, Math.round(9 / Math.tan(e * Math.PI / 360)));     /* 小さい 角ほど、印を 大きく する */
    I.push(o); if (k !== 2) I.push({ t: 'seg', a: B, b: D, dash: true });
    const v = G.angleDeg(B, k === 2 ? A : D, C), E = [];
    if (k === 0) E.push([180 - e, 'ext-inner', '外角では なく、内角を 答えて いないか 見直そう'], [(n - 2) * 180, 'poly-sum-instead', '内角の 和を 出して いないか 見直そう'], [180 / n, 'ext-half-turn', '外角を 全部 合わせると 何度かを 見直そう']);
    if (k === 1) E.push([180 / e, 'ext-half-turn', '外角を 全部 合わせると 何度かを 見直そう'], [180 - e, 'ext-inner', '1つの 内角を 出して、止まって いないか 見直そう']);
    if (k === 2) E.push([e, 'ext-outer', '内角では なく、外角を 答えて いないか 見直そう'], [(n - 2) * 180, 'poly-sum-instead', '1つ分では なく、内角の 和を 答えて いないか 見直そう']);
    return {
      text: k === 0 ? W + 'の 1つの 外角 x は 何度か。' : k === 1 ? '1つの 外角が ' + e + '° の 正多角形は、正何角形か。' : W + 'の 1つの 内角 x は 何度か。',
      form: k === 1 ? '正□角形' : 'x = □°', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [k === 1 ? Math.round(360 / v * 1e6) / 1e6 : v],     /* 検算：かいた 図の 角を はかる */
      hint: k === 2 ? '先に 外角を 出す。外角を 全部 合わせると、ちょうど 1まわり' : '外角を 全部 合わせると、ちょうど 1まわり',
      explain: k === 0 ? ['外角の 和は、1まわりで 360°。' + n + 'この 外角は どれも 同じ', '360 ÷ ' + n + ' = ' + e + ' なので、答えは x = ' + e + '°'] : k === 1 ? ['外角の 和は、1まわりで 360°。' + e + '° が いくつ 入るかを 見る', '360 ÷ ' + e + ' = ' + n + ' なので、答えは 正' + n + '角形'] : ['1つの 外角は 360 ÷ ' + n + ' = ' + e, '外角と 内角で まっすぐな 線。180 - ' + e + ' = ' + m + ' なので、答えは x = ' + m + '°'],
      mistakes: U.mistakes([ans], E.filter(function (q, i) { return Math.round(q[0]) === q[0] && q[0] !== m && !E.slice(0, i).some(function (p) { return p[0] === q[0]; }); }).slice(0, 3).map(function (q) { return { answers: [String(q[0])], tag: q[1], msg: q[2] }; }))
    };
  }
};

/* ==================== たかくの森 2階 ごうどうドードー ==================== */

types['hj-cong-side'] = {
  name: '合同な図形の対応する辺と角', level: 2,
  gen: function (R) {
    /* k … 0：辺の 長さ 1：角の 大きさ（3割）。2つ目の 三角形は、回して、半分は うら返す。頂点の 名前は でたらめに 付け、対応は 文の 順番で 分かる */
    const k = R.chance(0.3) ? 1 : 0, N = R.pick(['DEF', 'DFE', 'EDF', 'EFD', 'FDE', 'FED']), j = R.int(0, 2), G = M.geo, W = Math.PI / 180;
    /* v … k = 0 は [AB, BC, CA]、k = 1 は [角A, 角B, 角C] */
    const v = pickUntil(function () { if (k) { const a = 5 * R.int(7, 19), b = 5 * R.int(7, 19); return [a, b, 180 - a - b]; } return [R.int(4, 12), R.int(4, 12), R.int(4, 12)]; },
      function (v) { const a = Math.max(v[0], v[1], v[2]), i = Math.min(v[0], v[1], v[2]), d = v[0] + v[1] + v[2]; return v[0] !== v[1] && v[1] !== v[2] && v[2] !== v[0] && (k ? i >= 40 && a !== 90 : d - a >= 1.25 * a && i >= 0.55 * a && a * a !== v[0] * v[0] + v[1] * v[1] + v[2] * v[2] - a * a); }, k ? [50, 60, 70] : [6, 8, 7]);
    const b = k ? 10 * Math.sin(v[2] * W) : v[0], c = k ? 10 * Math.sin(v[0] * W) : v[1], a = k ? 10 * Math.sin(v[1] * W) : v[2];     /* AB、BC、CA の 長さ */
    const q = Math.acos((b * b + a * a - c * c) / (2 * a * b)) / W, S = [[0, 0], [b, 0], G.on([0, 0], a, q)];
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* Y … 2つの 形を 横に ならべ、全体の 大きさを そろえる。3つ目に、何倍に したかを 返す */
    const Y = function (S, Q) { const x = function (S, i, f) { return f.apply(null, S.map(function (p) { return p[i]; })); }, w = [S, Q].map(function (S) { return x(S, 0, Math.max) - x(S, 0, Math.min); }), h = [S, Q].map(function (S) { return x(S, 1, Math.max) - x(S, 1, Math.min); }), z = Math.min(7.6 / (w[0] + w[1]), 5 / Math.max(h[0], h[1])), D = [0, w[0] * z + 2.6]; const o = [S, Q].map(function (S, i) { return S.map(function (p) { return [(p[0] - x(S, 0, Math.min)) * z + D[i], (p[1] - (x(S, 1, Math.max) + x(S, 1, Math.min)) / 2) * z]; }); }); return [o[0], o[1], z]; };
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    const Z = Y(T(S, 15 * R.int(0, 23), 1), T(S, 15 * R.int(0, 23), R.chance(0.5) ? -1 : 1)), P = Z[0], Q = Z[1], O = [C(P), C(Q)], I = [{ t: 'poly', pts: P, fill: true }, { t: 'poly', pts: Q, fill: true }];
    for (let i = 0; i < 3; i++) { I.push({ t: 'point', p: P[i], label: 'ABC'[i], away: O[0], dot: false }, { t: 'point', p: Q[i], label: N[i], away: O[1], dot: false }); if (!k) I.push(L(P[i], P[(i + 1) % 3], O[0], v[i] + 'cm')); else if (i !== (j + 2) % 3) I.push(A(P[i], P[(i + 1) % 3], P[(i + 2) % 3], v[i] + '°', 'fg')); }
    const u = (j + 1) % 3, X = k ? N[j] : N[j] + N[u], Y0 = k ? 'ABC'[j] : 'ABC'[j] + 'ABC'[u], ans = String(v[j]);
    return {
      text: '図の 三角形ABC と 三角形' + N + ' は 合同。頂点は、対応する 順に 書いて ある。' + (k ? '角' : '辺') + X + (k ? ' は 何度か。' : ' は 何cm か。'),
      form: k ? '□°' : '□ cm', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [k ? G.angleDeg(Q[j], Q[u], Q[(j + 2) % 3]) : G.dist(Q[j], Q[u]) / Z[2]],     /* 検算：2つ目の 三角形の 辺と 角を、図から はかる */
      hint: '合同は、ぴったり 重なる こと。名前の 何番目どうしが 重なるかを 見る',
      explain: ['頂点の 順番を くらべると、' + (k ? '角' : '辺') + X + ' に 対応するのは ' + (k ? '角' : '辺') + Y0, '合同なら 対応する ' + (k ? '角の 大きさは' : '辺の 長さは') + ' 同じ。答えは ' + v[j] + (k ? '°' : ' cm')],
      mistakes: U.mistakes([ans], [{ answers: [String(v[u])], tag: 'cong-order', msg: '頂点の 順番を、1文字ずつ くらべて 見直そう' }, { answers: [String(v[(j + 2) % 3])], tag: 'cong-look', msg: '見た目の 向きだけで 決めて いないか 見直そう' }])
    };
  }
};

types['hj-cong-cond'] = {
  name: '合同条件を選ぶ', level: 2,
  gen: function (R) {
    /* 選ぶ 問題。w … 0：3組の 辺 1：2組の 辺と その間の 角 2：1組の 辺と その両端の 角。
       j … 印を 付け始める 頂点。v … 3つの 角。同じ 印の 所が 等しい */
    const w = R.pick([0, 1, 2]), j = R.int(0, 2), G = M.geo, W = Math.PI / 180;
    const v = pickUntil(function () { const a = R.int(40, 100), b = R.int(40, 100); return [a, b, 180 - a - b]; }, function (v) { return v[2] >= 40 && Math.abs(v[0] - v[1]) >= 8 && Math.abs(v[1] - v[2]) >= 8 && Math.abs(v[2] - v[0]) >= 8 && Math.abs(v[0] - 90) > 4 && Math.abs(v[1] - 90) > 4 && Math.abs(v[2] - 90) > 4; }, [50, 60, 70]);
    const S = [[0, 0], [Math.sin(v[2] * W), 0], G.on([0, 0], Math.sin(v[1] * W), v[0])];
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* Y … 2つの 形を 横に ならべ、全体の 大きさを そろえる。3つ目に、何倍に したかを 返す */
    const Y = function (S, Q) { const x = function (S, i, f) { return f.apply(null, S.map(function (p) { return p[i]; })); }, w = [S, Q].map(function (S) { return x(S, 0, Math.max) - x(S, 0, Math.min); }), h = [S, Q].map(function (S) { return x(S, 1, Math.max) - x(S, 1, Math.min); }), z = Math.min(7.6 / (w[0] + w[1]), 5 / Math.max(h[0], h[1])), D = [0, w[0] * z + 2.6]; const o = [S, Q].map(function (S, i) { return S.map(function (p) { return [(p[0] - x(S, 0, Math.min)) * z + D[i], (p[1] - (x(S, 1, Math.max) + x(S, 1, Math.min)) / 2) * z]; }); }); return [o[0], o[1], z]; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    /* K … 辺の まん中に、辺を 横ぎる 短い 線を n本 */
    const K = function (p, q, n) { const d = G.dist(p, q), x = (q[0] - p[0]) / d, y = (q[1] - p[1]) / d, o = []; for (let i = 0; i < n; i++) { const c = [(p[0] + q[0]) / 2 + x * 0.17 * (i - (n - 1) / 2), (p[1] + q[1]) / 2 + y * 0.17 * (i - (n - 1) / 2)]; o.push({ t: 'seg', a: [c[0] - y * 0.22, c[1] + x * 0.22], b: [c[0] + y * 0.22, c[1] - x * 0.22], color: 'acc' }); } return o; };
    const Z = Y(T(S, 15 * R.int(0, 23), 1), T(S, 15 * R.int(0, 23), R.chance(0.5) ? -1 : 1)), F = [Z[0], Z[1]]; let I = [{ t: 'poly', pts: F[0], fill: true }, { t: 'poly', pts: F[1], fill: true }];
    const V = function (i) { return (j + i) % 3; };     /* 印を 付ける 辺は、V(0)V(1)、V(0)V(2)、V(1)V(2) */
    F.forEach(function (P) {
      I = I.concat(K(P[V(0)], P[V(1)], 1)); if (w < 2) I = I.concat(K(P[V(0)], P[V(2)], 2)); if (w === 0) I = I.concat(K(P[V(1)], P[V(2)], 3));
      if (w > 0) I.push(A(P[V(0)], P[V(1)], P[V(2)], '○', 'fg')); if (w === 2) I.push(A(P[V(1)], P[V(2)], P[V(0)], '×', 'acc3'));
    });
    const c = ['3組の 辺が それぞれ 等しい', '2組の 辺と その間の 角が それぞれ 等しい', '1組の 辺と その両端の 角が それぞれ 等しい'];
    const D = ['cong-count-side', 'cong-between', 'cong-both-ends'], E = ['印の 付いた 辺が、何組 あるかを 見直そう', '印の 付いた 角が、2つの 辺の 間に あるかを 見直そう', '印の 付いた 角が、いくつ あるかを 見直そう'];
    return {
      text: '図の 2つの 三角形は、同じ 印の 所が 等しい。合同と 言うために 使う 条件は どれか。',
      choices: c.map(function (s, i) { return i === w ? { text: s, ok: true } : { text: s, tag: D[i], msg: E[i] }; }), cols: 1,
      fig: { type: 'geo', items: I },
      verify: function () { return I.filter(function (i) { return i.t === 'angle'; }).length / 2 === w; },     /* 検算：図に ある 角の 印を 数える */
      hint: '印の 付いた 辺が 何組、角が 何組 あるかを 数える',
      explain: [['印の 付いた 辺が 3組。角の 印は ない', '印の 付いた 辺が 2組、角が 1組。その 角は、2つの 辺の 間に ある', '印の 付いた 辺が 1組、角が 2組。角は、その 辺の 両端に ある'][w], '答えは ' + c[w]]
    };
  }
};

types['hj-cong-need'] = {
  name: '合同に足りない角を選ぶ', level: 2,
  gen: function (R) {
    /* 2組の 辺が 等しい。間の 角は、2つの 辺に 共通な 頂点の 角。j … 共通な 頂点の 番号。N … 2つ目の 三角形の 頂点の 名前（対応する 順） */
    const j = R.int(0, 2), N = R.pick(['DEF', 'DFE', 'EDF', 'EFD', 'FDE', 'FED']), A = 'ABC', p = (j + 1) % 3, q = (j + 2) % 3, t = R.chance(0.5);
    const E = function (i, k) { const a = Math.min(i, k), b = Math.max(i, k); return A[a] + A[b] + ' = ' + N[a] + N[b]; }, L = t ? [E(j, p), E(j, q)] : [E(j, q), E(j, p)], T = function (i) { return '角' + A[i] + ' = 角' + N[i]; };
    return {
      text: '三角形ABC と 三角形' + N + ' で、' + L.join('、') + '。2つの 三角形が 合同と 言うには、あと どの 角が 等しいと よいか。',
      choices: [0, 1, 2].map(function (i) { return i === j ? { text: T(i), ok: true } : { text: T(i), tag: 'cong-between', msg: 'その 角が、等しい 2つの 辺の 間に あるかを 見直そう' }; }), cols: 1,
      verify: function () { const c = A.split('').filter(function (z) { return L.every(function (s) { return s.slice(0, 2).indexOf(z) >= 0; }); }); return c.length === 1 && c[0] === A[j]; },     /* 検算：2つの 式の 左に、どちらにも 出てくる 文字を さがす */
      hint: '三角形を かいて、等しい 2つの 辺に 印を 付けて みる',
      explain: ['三角形ABC で 等しいと 分かった 2つの 辺は、頂点' + A[j] + ' で つながる', '間の 角が 等しいと「2組の 辺と その間の 角」に なる。答えは ' + T(j)]
    };
  }
};

/* ==================== たかくの森 ボス 森の測量士タカクノスケ ==================== */

types['hj-isosceles-ext'] = {
  name: '二等辺三角形の底角と外角', level: 3,
  gen: function (R) {
    /* k … 0：頂角 → 頂点C の 外角 1：頂点C の 外角 → 頂角 2：頂点A の 外角 → 底角 3：底角 → 頂角。a … 頂角（偶数）、b … 底角 */
    const k = R.pick([0, 0, 0, 0, 1, 1, 1, 2, 2, 3]), G = M.geo, W = Math.PI / 180;
    const a = pickUntil(function () { return R.chance(0.7) ? 10 * R.int(4, 12) : 2 * R.int(19, 60); }, function (a) { return a !== 90 && a !== 60 && !(k === 0 && a === 40); }, 50), b = (180 - a) / 2, y = k === 2 ? 180 - a : 180 - b, m = [y, a, b, a][k], ans = String(m);
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    const h = Math.sin(b * W) * 4.6, d = Math.cos(b * W) * 4.6, X = k === 2 ? G.lerp([-d, 0], [0, h], 1.5) : [d + 2.4, 0];     /* X … のばした 線の 先 */
    const P = T([[0, h], [-d, 0], [d, 0], X], a < 80 ? R.pick([0, 0, 15, -15, 180, 90, -90, 30, -30]) : R.pick([0, 0, 15, -15, 180, 165, 195]), R.chance(0.5) ? -1 : 1), O = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
    const K = function (p, q) { const l = G.dist(p, q), x = (q[0] - p[0]) / l * 0.22, y = (q[1] - p[1]) / l * 0.22, c = G.mid(p, q); return { t: 'seg', a: [c[0] - y, c[1] + x], b: [c[0] + y, c[1] - x], color: 'acc3' }; };
    const g = { 0: [P[0], P[1], P[2], a], 1: [P[1], P[2], P[0], b], 2: [P[2], P[3], P[0], y], 3: [P[0], P[3], P[2], y] }, f = [[0, 2], [2, 0], [3, 1], [1, 0]][k], p = g[f[0]], q = g[f[1]];
    const I = [{ t: 'poly', pts: [P[0], P[1], P[2]], fill: true }]; if (k < 3) I.push({ t: 'seg', a: k === 2 ? P[0] : P[2], b: P[3] });
    const V = P[k === 2 ? 0 : 2], w = P[k === 2 ? 2 : 0], t = G.foot(w, P[1], V), H = [V[0] + w[0] - t[0], V[1] + w[1] - t[1]];     /* 外角の ある 頂点の 名前は、のばした 線の 反対がわに 書く */
    I.push(K(P[0], P[1]), K(P[0], P[2]), A(p[0], p[1], p[2], p[3] + '°', 'fg'), A(q[0], q[1], q[2], 'x', 'acc'));
    for (let i = 0; i < 3; i++) I.push({ t: 'point', p: P[i], label: 'ABC'[i], away: k < 3 && i === (k === 2 ? 0 : 2) ? H : O, dot: false });
    const E = [[[b, 'iso-base', '外角では なく、内がわの 角を 答えて いないか 見直そう'], [180 - a, 'iso-two-base', '2つの 底角の 和で 止まって いないか 見直そう'], [180 - a / 2, 'iso-half-top', '頂角を 半分に して いないか 見直そう']],
      [[b, 'iso-base', '底角を 出して、止まって いないか 見直そう'], [2 * b, 'iso-two-base', '2つの 底角の 和で 止まって いないか 見直そう'], [y / 2, 'iso-half-top', '外角を 半分に して いないか 見直そう']],
      [[a, 'iso-top', '底角では なく、頂角を 答えて いないか 見直そう'], [a / 2, 'iso-half-top', '外角が、どの 角の 和かを 見直そう'], [y, 'iso-two-base', '底角 1つ分に なって いるか 見直そう']],
      [[2 * b, 'iso-two-base', '2つの 底角の 和で 止まって いないか 見直そう'], [180 - b, 'iso-one-base', '底角を 2つとも 使ったか 見直そう'], [b, 'iso-same', 'どの 2つの 角が 同じかを 見直そう']]][k];
    return {
      text: '図の 三角形ABC は、AB = AC の 二等辺三角形。' + ['角A が ' + a + '° の とき、頂点C の 外角 x', '頂点C の 外角が ' + y + '° の とき、角A の 大きさ x', '頂点A の 外角が ' + y + '° の とき、角B の 大きさ x', '角B が ' + b + '° の とき、角A の 大きさ x'][k] + ' は 何度か。',
      form: 'x = □°', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [G.angleDeg(q[0], q[1], q[2])],     /* 検算：かいた 図の 角を はかる */
      hint: '二等辺三角形は、底角が 2つとも 同じ 大きさ',
      explain: [['角B と 角C は 同じ。180 - ' + a + ' = ' + 2 * b, '1つ分は ' + 2 * b + ' ÷ 2 = ' + b, '外角は 180 - ' + b + ' = ' + y + ' なので、答えは x = ' + y + '°'], ['となりの 角C は 180 - ' + y + ' = ' + b, '角B も 同じ ' + b + '°。2つで ' + b + ' × 2 = ' + 2 * b, '180 - ' + 2 * b + ' = ' + a + ' なので、答えは x = ' + a + '°'], ['頂点A の 外角は、角B と 角C の 和と 同じ 大きさ', '角B と 角C は 同じ。' + y + ' ÷ 2 = ' + b + ' なので、答えは x = ' + b + '°'], ['角C も 同じ ' + b + '°。2つで ' + b + ' × 2 = ' + 2 * b, '180 - ' + 2 * b + ' = ' + a + ' なので、答えは x = ' + a + '°']][k],
      mistakes: U.mistakes([ans], E.filter(function (q, i) { return Math.round(q[0]) === q[0] && q[0] !== m && !E.slice(0, i).some(function (p) { return p[0] === q[0]; }); }).map(function (q) { return { answers: [String(q[0])], tag: q[1], msg: q[2] }; }))
    };
  }
};

types['hj-parallel-bend'] = {
  name: '平行線の間の折れ線', level: 3,
  gen: function (R) {
    /* k … 0：折れ目の 角を 求める 1：折れ目の 角から、もう 1つの 角を 求める（下を 聞くか 上を 聞くかも 半分ずつ）。v … 上と 下の 角 */
    const k = R.chance(0.5) ? 1 : 0, f = R.chance(0.5) ? 1 : 0, G = M.geo, W = Math.PI / 180;
    const v = pickUntil(function () { const a = R.chance(0.7) ? 5 * R.int(6, 14) : R.int(31, 69); return [a, a % 5 === 0 ? 5 * R.int(6, 14) : R.int(31, 69)]; }, function (v) { const s = v[0] + v[1]; return v[0] !== v[1] && s >= 60 && s <= 130 && s !== 90 && !(v[0] === 30 && v[1] === 45) && !(v[0] === 45 && v[1] === 30) && (v[0] % 5 === 0 || s % 10 === 0 || v[0] % 10 + v[1] % 10 < 10); }, [35, 40]);
    const a = v[0], b = v[1], s = a + b, h = 2.5, p = [h / Math.tan(a * W), h], q = [h / Math.tan(b * W), -h], r = Math.max(p[0], q[0]) + 1.2;
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    const P = T([p, q, [0, 0], [-1.6, h], [r, h], [-1.6, -h], [r, -h], [r - 0.9, h + 0.26], [r - 0.5, h], [r - 0.9, h - 0.26], [r - 0.9, 0.26 - h], [r - 0.5, -h], [r - 0.9, -0.26 - h]], R.pick([0, 0, 0, 180, 90, 15, -15]), R.chance(0.5) ? -1 : 1), S = function (i, j) { return { t: 'seg', a: P[i], b: P[j] }; };
    const m = k === 0 ? s : v[1 - f], ans = String(m), X = function (n, i) { return k === 0 ? (i === 2 ? 'x' : n + '°') : i === 2 ? n + '°' : i === 1 - f ? 'x' : n + '°'; }, B = function (at, c, d, n, i) { const l = X(n, i); return A(at, c, d, l, l === 'x' ? 'acc' : 'fg'); };
    const I = [S(3, 4), S(5, 6), S(7, 8), S(9, 8), S(10, 11), S(12, 11), S(0, 2), S(2, 1), { t: 'point', p: P[4], label: 'ℓ', away: P[3], dot: false }, { t: 'point', p: P[6], label: 'm', away: P[5], dot: false }, B(P[0], P[3], P[2], a, 0), B(P[1], P[5], P[2], b, 1), B(P[2], P[0], P[1], s, 2)];
    const w = v[f], E = k === 0 ? [[180 - s, 'bend-triangle', '三角形の 残りの 角と まちがえて いないか 見直そう'], [Math.abs(a - b), 'bend-diff', '2つの 角を 足すのか、ひくのかを 見直そう'], [360 - s, 'angle-360', '折れ目の どちらがわの 角かを 見直そう']] : [[s + w, 'bend-add', '折れ目の 角が、どの 2つの 角の 和かを 見直そう'], [180 - s, 'bend-straight', '折れ目に、平行な 線を 1本 引いて 見直そう'], [w, 'bend-same', '2つの 角が 同じだと 決めつけて いないか 見直そう']];
    return {
      text: '図の 直線 ℓ と m は 平行。x は 何度か。',
      form: 'x = □°', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [k === 0 ? G.angleDeg(P[2], P[0], P[1]) : f === 0 ? G.angleDeg(P[1], P[5], P[2]) : G.angleDeg(P[0], P[3], P[2])],     /* 検算：かいた 図の 角を はかる */
      hint: '折れ目を 通って、ℓ と m に 平行な 線を 1本 足す',
      explain: ['折れ目に 平行な 線を 引くと、折れ目の 角が 2つに 分かれる', '錯角は 等しいので、1つは ' + (k ? w : a) + '°、もう 1つは ' + (k ? '残り' : b + '°'), (k ? s + ' - ' + w : a + ' + ' + b) + ' = ' + m + ' なので、答えは x = ' + m + '°'],
      mistakes: U.mistakes([ans], E.filter(function (q, i) { return q[0] !== m && !E.slice(0, i).some(function (p) { return p[0] === q[0]; }); }).map(function (q) { return { answers: [String(q[0])], tag: q[1], msg: q[2] }; }))
    };
  }
};

types['hj-proof-order'] = {
  name: '証明の並べ替え', level: 3,
  gen: function (R) {
    /* 証明は 8つ。D … [問題文, 分かって いる こと, 使う 条件（0：3組の 辺 1：2組の 辺と その間の 角 2：1組の 辺と その両端の 角）, 三角形 2つ, 辺か 角か, 言える こと, 頂点の 場所, かく 線, 印]。
       文字は A、B、C、D、M で 書いて おき、N の 文字に かえる */
    const N = R.pick(['ABCDM', 'PQRST', 'EFGHK']), g = R.chance(0.5) ? -1 : 1, G = M.geo;
    const D = R.pick([
      ['△ABC は、AB = AC。辺BC の まん中の 点を M と する。∠B = ∠C を 示す。', 'AB = AC、BM = CM、AM は 共通', 0, 'ABM', 'ACM', '角', '∠B = ∠C', { A: [0, 4.6], B: [-2.8, 0], C: [2.8, 0], M: [0, 0] }, ['ABCA', 'AM'], ['AB1', 'AC1', 'BM2', 'CM2']],
      ['線分AB の まん中の 点M を 通り、AB と 直角な 線の 上に 点C が ある。AC = BC を 示す。', 'AM = BM、CM は 共通、∠CMA = ∠CMB = 90°', 1, 'CAM', 'CBM', '辺', 'AC = BC', { A: [-3.4, 0], B: [3.4, 0], C: [0, 4], M: [0, 0] }, ['AB', 'CM', 'ACB'], ['AM1', 'BM1'], ['MAC']],
      ['線分AB と 線分CD が、どちらも まん中の 点M で 交わる。AC = BD を 示す。', 'AM = BM、CM = DM、∠AMC = ∠BMD', 1, 'ACM', 'BDM', '辺', 'AC = BD', { A: [-3.4, 1.6], B: [3.4, -1.6], C: [-2.2, -2.3], D: [2.2, 2.3], M: [0, 0] }, ['AB', 'CD', 'AC', 'BD'], ['AM1', 'BM1', 'CM2', 'DM2']],
      ['平行四辺形ABCD の 対角線が、点M で 交わる。AM = CM を 示す。', 'AB = CD、∠ABM = ∠CDM、∠BAM = ∠DCM', 2, 'ABM', 'CDM', '辺', 'AM = CM', { A: [-2.4, 2.3], B: [-4.2, -2.3], C: [2.4, -2.3], D: [4.2, 2.3], M: [0, 0] }, ['ABCDA', 'AC', 'BD'], ['AB1', 'CD1'], [], ['ABM', 'CDM'], ['BAM', 'DCM']],
      ['四角形ABCD は、AB = AD、CB = CD。∠B = ∠D を 示す。', 'AB = AD、CB = CD、AC は 共通', 0, 'ABC', 'ADC', '角', '∠B = ∠D', { A: [-3.8, 0], B: [-1.4, 2.5], C: [4, 0], D: [-1.4, -2.5] }, ['ABCDA', 'AC'], ['AB1', 'AD1', 'BC2', 'CD2']],
      ['線分MC は、∠AMB を 2等分する。MA = MB の とき、AC = BC を 示す。', 'MA = MB、MC は 共通、∠AMC = ∠BMC', 1, 'AMC', 'BMC', '辺', 'AC = BC', { M: [-4, 0], A: [-0.4, 3], B: [-0.4, -3], C: [3.8, 0] }, ['MA', 'MB', 'MC', 'AC', 'BC'], ['MA1', 'MB1'], [], ['MCA', 'MBC']],
      ['四角形ABCD は、AB と CD、AD と BC が それぞれ 平行。AB = CD を 示す。', 'AC は 共通、∠BAC = ∠DCA、∠BCA = ∠DAC', 2, 'ABC', 'CDA', '辺', 'AB = CD', { A: [-2.2, 2.2], B: [-4, -2.2], C: [2.2, -2.2], D: [4, 2.2] }, ['ABCDA', 'AC'], [], [], ['ABC', 'CDA'], ['ACD', 'CAB']],
      ['正三角形ABC の 辺BC と CA の 上に、BD = CM と なる 点D、M が ある。AD = BM を 示す。', 'AB = BC、BD = CM、∠B = ∠C = 60°', 1, 'ABD', 'BCM', '辺', 'AD = BM', { A: [0, 5.2], B: [-3, 0], C: [3, 0], D: [-0.9, 0], M: [1.95, 1.819] }, ['ABCA', 'AD', 'BM'], ['BD1', 'CM1']]]);
    const F = function (s) { return s.replace(/[ABCDM]/g, function (c) { return N['ABCDM'.indexOf(c)]; }); }, P = function (c) { return [g * D[7][c][0], D[7][c][1]]; }, c = ['3組の 辺', '2組の 辺と その間の 角', '1組の 辺と その両端の 角'][D[2]];
    const I = []; D[8].forEach(function (s) { for (let i = 1; i < s.length; i++) I.push({ t: 'seg', a: P(s[i - 1]), b: P(s[i]) }); });
    D[9].forEach(function (s) { const p = P(s[0]), q = P(s[1]), n = Number(s[2]), l = G.dist(p, q), x = (q[0] - p[0]) / l, y = (q[1] - p[1]) / l; for (let i = 0; i < n; i++) { const e = (i - (n - 1) / 2) * 0.17, m = [(p[0] + q[0]) / 2 + x * e, (p[1] + q[1]) / 2 + y * e]; I.push({ t: 'seg', a: [m[0] - y * 0.2, m[1] + x * 0.2], b: [m[0] + y * 0.2, m[1] - x * 0.2], color: 'acc3' }); } });
    (D[10] || []).forEach(function (s) { I.push({ t: 'right', at: P(s[0]), a: P(s[1]), b: P(s[2]) }); });
    [[D[11], '○', 'fg'], [D[12], '×', 'acc']].forEach(function (z) { (z[0] || []).forEach(function (s) { const o = { t: 'angle', at: P(s[0]), a: P(s[1]), b: P(s[2]), label: z[1], color: z[2] }; if (G.angleDeg(o.at, o.a, o.b) < 50) o.r = 26; I.push(o); }); });
    Object.keys(D[7]).forEach(function (k) { const p = P(k), o = D[0].indexOf('平行四辺形') === 0 || D[0].indexOf('線分CD') > 0 ? [p[0] - 1, p[1] - (k === 'M' ? 0.1 : 0)] : [0, 1.2]; I.push({ t: 'point', p: p, label: F(k), away: k === 'M' && o[0] !== 0 ? [0, 1] : o[0] !== 0 ? [0, 0] : o, dot: k === 'M' }); });
    return {
      text: F(D[0]) + '証明の 文を、正しい 順に ならべよ。',
      order: [F(D[1]), 'だから、' + c + 'が それぞれ 等しい', 'この 条件から、△' + F(D[3]) + ' ≡ △' + F(D[4]), '合同なら 対応する ' + D[5] + 'は 等しい。' + F(D[6])],
      fig: { type: 'geo', items: I },
      hint: '△ は 三角形、∠ は 角、≡ は 合同。分かって いる こと、使う 条件、合同、言える こと の 順',
      explain: ['はじめに、分かって いる ことを ならべる。つぎに、それで 使える 条件を 書く', '条件が そろったので 合同と 言える。さいごに、合同から 言える ことを 書く']
    };
  }
};

/* ==================== 図の 文字の 重なりを なくす ====================
   2つの 三角形を ならべる 型は、向きに よって 長さや 角の 文字が 重なる ことが ある。画面に 出る 図を いちど 作って、文字の 場所を くらべ、
   重なって いたら 問題を 作り直す（40回まで）。問題の 種類の 割合は 変わらない。types と いっしょに、この まとまりも 写す */
(function (ids) {
  const wide = function (s) { return Array.from(s).reduce(function (n, c) { return n + ('○×'.indexOf(c) >= 0 ? 0.8 : c === '°' ? 0.35 : c === 'm' ? 0.85 : 0.56); }, 0); };
  const clear = function (fig) {
    const b = [], re = /<text x="([-\d.]+)" y="([-\d.]+)"([^>]*)>([^<]*)</g, s = M.figure.svg(fig); let m;
    while ((m = re.exec(s))) { const z = Number((/font-size="([\d.]+)"/.exec(m[3]) || [0, 14])[1]), w = wide(m[4]) * z / 2 + 1, x = Number(m[1]), y = Number(m[2]), h = z * 0.36 + 1; b.push([x - w, y - h, x + w, y + h]); }
    return b.every(function (p, i) { return b.slice(i + 1).every(function (q) { return p[0] >= q[2] || q[0] >= p[2] || p[1] >= q[3] || q[1] >= p[3]; }); });
  };
  ids.forEach(function (id) { const gen = types[id].gen; types[id].gen = function (R, opt) { let q = gen(R, opt); for (let i = 0; i < 40 && !clear(q.fig); i++) q = gen(R, opt); return q; }; });
})(['hj-cong-side', 'hj-cong-cond']);

/* はじまりの大地 ④ 形の丘  問題の型 その3（25回目）
   うつしえの洞窟 6型。1階は level 1、2階は level 2、ボスは level 3。
   U と pickUntil は、コースファイルの先頭に ある 前提。図の 道具は M.geo だけを 使う。拡張子は .txt だが、中身は JavaScript。
   決まり … 答えは 整数か、整数の 比。相似な 図の 大きさの 割合は、問題の 比と 同じ。角度も 本当の 大きさ。
             対応する 角の 印は、○ と ×。50° より 小さい 角は、印を 大きく する（r: 26）。
             長さの 文字は、線の どちらがわに 出るかを まちがえない ように、text で 場所を 決めて 置く。
   どの型も、問題は 自作。 */

/* ==================== うつしえの洞窟 1階 そうじアライグマ ==================== */

types['hj-similar-ratio'] = {
  name: '相似比', level: 1,
  gen: function (R) {
    /* v … [小さい方の 比, 大きい方の 比, 何倍か]。k … 0：対応する 辺だけに 長さを 書く 1：ほかの 辺にも 長さを 書き、○ と × の 角から 対応を さがす。
       r … 大きい方から 言うか。S … 3つの 角 */
    const k = R.chance(0.5) ? 1 : 0, r = R.chance(0.5), G = M.geo, W = Math.PI / 180;
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    const v = pickUntil(function () { return [R.int(1, 6), R.int(2, 7), R.int(2, 8)]; }, function (v) { return v[0] < v[1] && gcd(v[0], v[1]) === 1 && v[0] / v[1] >= 0.5 && v[1] * v[2] <= 40 && v[0] * v[2] >= (k ? 5 : 3) && !(v[0] === 2 && v[1] === 3 && v[2] === 2); }, [3, 4, 3]);
    const a = v[0], b = v[1], p = a * v[2], q = b * v[2];
    /* u … [もう 1つの 辺の 長さ, 間の 角]。k = 1 では、その 長さも 整数。3つの 角は どれも 50° 以上に する */
    const F = function (e, t) { return [[p, 0], [0, 0], G.on([0, 0], e, t)]; }, H = function (S) { return Math.min(G.angleDeg(S[0], S[1], S[2]), G.angleDeg(S[1], S[2], S[0]), G.angleDeg(S[2], S[0], S[1])); };
    const u = pickUntil(function () { return [k ? p + R.pick([-3, -2, -1, 1, 2, 3, 4]) : p * R.int(80, 125) / 100, R.int(50, 78)]; }, function (u) { return H(F(u[0], u[1])) >= 49.9 && u[0] !== p && u[0] !== q; }, [k ? (p + 1 === q ? p - 1 : p + 1) : p * 0.9, 55]), S = F(u[0], u[1]);
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* Y … 2つの 形を 横に ならべ、全体の 大きさを そろえる。3つ目に、何倍に したかを 返す */
    const Y = function (S, Q) { const x = function (S, i, f) { return f.apply(null, S.map(function (p) { return p[i]; })); }, w = [S, Q].map(function (S) { return x(S, 0, Math.max) - x(S, 0, Math.min); }), h = [S, Q].map(function (S) { return x(S, 1, Math.max) - x(S, 1, Math.min); }), z = Math.min(7.6 / (w[0] + w[1]), 5 / Math.max(h[0], h[1])), D = [0, w[0] * z + 2.6]; const o = [S, Q].map(function (S, i) { return S.map(function (p) { return [(p[0] - x(S, 0, Math.min)) * z + D[i], (p[1] - (x(S, 1, Math.max) + x(S, 1, Math.min)) / 2) * z]; }); }); return [o[0], o[1], z]; };
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    const w = r, X = T(S, 15 * R.int(0, 23), 1), B = T(S.map(function (z) { return [z[0] * b / a, z[1] * b / a]; }), 15 * R.int(0, 23), R.chance(0.5) ? -1 : 1), Z = w ? Y(B, X) : Y(X, B), P = Z[w ? 1 : 0], Q = Z[w ? 0 : 1];
    const I = [{ t: 'poly', pts: P, fill: true }, { t: 'poly', pts: Q, fill: true }, L(P[0], P[1], C(P), p + 'cm', 'acc'), L(Q[0], Q[1], C(Q), q + 'cm', 'acc'), A(P[0], P[1], P[2], '○', 'fg', 12), A(Q[0], Q[1], Q[2], '○', 'fg'), A(P[1], P[2], P[0], '×', 'acc3', 12), A(Q[1], Q[2], Q[0], '×', 'acc3')];
    if (k) { I[2].color = I[3].color = undefined; I.push(L(P[1], P[2], C(P), u[0] + 'cm')); }
    let d = 1; for (let i = 2; i <= p; i++) if (p % i === 0 && q % i === 0) d = i;     /* 検算：2つの 長さを どちらも わり切る いちばん 大きい 数 */
    const ans = r ? [String(b), String(a)] : [String(a), String(b)], J = function (m, n) { return r ? [String(n), String(m)] : [String(m), String(n)]; };
    const E = [{ answers: [ans[1], ans[0]], tag: 'ratio-order', msg: '小さい方と 大きい方の、どちらを 先に 言うかを 見直そう' }, { answers: J(p, q), tag: 'ratio-not-simple', msg: 'まだ 同じ 数で わり切れないか 見直そう' }];
    if (k) { let g = 1; for (let i = 2; i <= u[0]; i++) if (u[0] % i === 0 && q % i === 0) g = i; if (u[0] * b !== q * a) E.push({ answers: J(u[0] / g, q / g), tag: 'similar-pair', msg: '○ と × の 印を 見て、対応する 辺を さがそう' }); }
    return {
      text: '図の 2つの 三角形は 相似で、同じ 印の 角が 対応する。' + (r ? '大きい方と 小さい方' : '小さい方と 大きい方') + 'の 相似比を、いちばん 簡単な 整数の 比で 表せ。',
      form: '□ : □', answers: ans,
      fig: { type: 'geo', items: I },
      num: r ? [q / d, p / d] : [p / d, q / d],
      hint: '○ と × に はさまれた 辺どうしが 対応する。その 長さを くらべる',
      explain: ['対応する 辺は ' + (r ? q + 'cm と ' + p + 'cm。比は ' + q + ' : ' + p : p + 'cm と ' + q + 'cm。比は ' + p + ' : ' + q), '両方を ' + v[2] + ' で わって、答えは ' + ans[0] + ' : ' + ans[1]],
      mistakes: U.mistakes(ans, E.filter(function (e, i) { return e.answers.join() !== ans.join() && !E.slice(0, i).some(function (z) { return z.answers.join() === e.answers.join(); }); }))
    };
  }
};

types['hj-similar-side'] = {
  name: '相似比から辺を求める', level: 1,
  gen: function (R) {
    /* v … [小さい方の 比, 大きい方の 比, 何倍か]。k … 0：大きい方を 求める 1：小さい方を 求める。
       s … 0：相似比が 文に ある 1：もう 1組の 辺から、何倍かを 見つける（組の 倍 t） */
    const k = R.chance(0.5) ? 1 : 0, s = R.chance(0.5) ? 1 : 0, G = M.geo;
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    const v = pickUntil(function () { return s ? R.pick([[1, 2], [2, 3], [3, 4], [3, 5], [4, 5]]).concat([R.int(2, 12), R.int(2, 9)]) : [R.int(1, 5), R.int(2, 6), R.int(2, 9), 1]; },
      function (v) { const f = v[3] / v[2]; return v[0] < v[1] && gcd(v[0], v[1]) === 1 && v[0] / v[1] >= 0.5 && v[1] * v[2] <= 45 && v[0] * v[2] >= 3 && !(v[0] === 2 && v[1] === 3 && v[2] === 4) && (s === 0 || v[2] !== v[3] && f >= 0.8 && f <= 1.25 && v[0] * v[3] >= 3 && v[1] * v[3] <= 36); }, s ? [1, 2, 5, 4] : [3, 5, 4, 1]);
    const a = v[0], b = v[1], p = a * v[2], q = b * v[2], m = k ? p : q, n = k ? q : p, ans = String(m);
    /* 図の 三角形：辺01 が 聞く 辺、辺12 が もう 1組の 辺。間の 角を きめて かく */
    const e = s ? v[3] / v[2] : R.pick([0.8, 0.88, 1.12, 1.25]), F = function (t) { return [[1, 0], [0, 0], G.on([0, 0], e, t)]; };
    const S = F(pickUntil(function () { return R.int(50, 78); }, function (t) { const S = F(t); return Math.min(G.angleDeg(S[0], S[1], S[2]), G.angleDeg(S[2], S[0], S[1])) >= 49.9; }, 55));     /* 3つの 角が どれも 50° 以上 */
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* Y … 2つの 形を 横に ならべ、全体の 大きさを そろえる。3つ目に、何倍に したかを 返す */
    const Y = function (S, Q) { const x = function (S, i, f) { return f.apply(null, S.map(function (p) { return p[i]; })); }, w = [S, Q].map(function (S) { return x(S, 0, Math.max) - x(S, 0, Math.min); }), h = [S, Q].map(function (S) { return x(S, 1, Math.max) - x(S, 1, Math.min); }), z = Math.min(7.6 / (w[0] + w[1]), 5 / Math.max(h[0], h[1])), D = [0, w[0] * z + 2.6]; const o = [S, Q].map(function (S, i) { return S.map(function (p) { return [(p[0] - x(S, 0, Math.min)) * z + D[i], (p[1] - (x(S, 1, Math.max) + x(S, 1, Math.min)) / 2) * z]; }); }); return [o[0], o[1], z]; };
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    const w = s === 1 && R.chance(0.5), X = T(S.map(function (z) { return [z[0] * a / b, z[1] * a / b]; }), 15 * R.int(0, 23), 1), B = T(S, 15 * R.int(0, 23), R.chance(0.5) ? -1 : 1), Z = w ? Y(B, X) : Y(X, B), P = Z[w ? 1 : 0], Q = Z[w ? 0 : 1];
    const I = [{ t: 'poly', pts: P, fill: true }, { t: 'poly', pts: Q, fill: true }, L(P[0], P[1], C(P), k ? 'x' : p + 'cm', k ? 'acc' : undefined), L(Q[0], Q[1], C(Q), k ? q + 'cm' : 'x', k ? undefined : 'acc')];
    [P, Q].forEach(function (F, i) { I.push(A(F[1], F[0], F[2], '○', 'fg', i ? 0 : 12), A(F[2], F[0], F[1], '×', 'acc3', i ? 0 : 12)); if (s) I.push(L(F[1], F[2], C(F), (i ? b : a) * v[3] + 'cm')); });
    const E = [[k ? n - (b - a) * v[3] : n + (b - a) * v[3], 'similar-diff', '長さの 差では なく、何倍かで 考えて いるか 見直そう'], [n * (k ? b : a) / (k ? a : b), 'similar-inverse', '大きく なるのか、小さく なるのかを 見直そう']]; if (s) E.push([(k ? a : b) * v[3], 'similar-pair', '印を 見て、対応する 辺を えらんだか 見直そう']); else E.push([n * (b - a), 'similar-times-diff', '比の 数を 引いて から かけて いないか 見直そう']);
    const H = function (n, x, y) { return n + (x === 1 ? '' : ' ÷ ' + x) + (y === 1 ? '' : ' × ' + y); };     /* ÷ 1 と × 1 は 書かない */
    return {
      text: '図の 2つの 三角形は 相似で、同じ 印の 角が 対応する。' + (s ? '' : '小さい方と 大きい方の 相似比は ' + a + ' : ' + b + '。') + 'x は 何cm か。',
      form: 'x = □ cm', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [Math.round((k ? G.dist(P[0], P[1]) / G.dist(Q[0], Q[1]) : G.dist(Q[0], Q[1]) / G.dist(P[0], P[1])) * n * 1e6) / 1e6],     /* 検算：かいた 図の 辺を はかって くらべる */
      hint: s ? '長さが 2つとも 分かる 辺の 組で、何倍かを 見る' : '分かって いる 長さは、比の いくつ分かを 見る',
      explain: s ? ['もう 1組の 辺は ' + a * v[3] + 'cm と ' + b * v[3] + 'cm。比に すると ' + a + ' : ' + b, H(n, k ? b : a, k ? a : b) + ' = ' + m + ' なので、答えは x = ' + m + ' cm'] : a === 1 ? ['大きい方は、小さい方の ちょうど ' + b + '倍', H(n, k ? b : 1, k ? 1 : b) + ' = ' + m + ' なので、答えは x = ' + m + ' cm'] : ['比の ' + (k ? b : a) + ' が ' + n + 'cm なので、比の 1つ分は ' + n + ' ÷ ' + (k ? b : a) + ' = ' + v[2] + 'cm', v[2] + ' × ' + (k ? a : b) + ' = ' + m + ' なので、答えは x = ' + m + ' cm'],
      mistakes: U.mistakes([ans], E.filter(function (z, i) { return Math.round(z[0]) === z[0] && z[0] > 0 && z[0] !== m && !E.slice(0, i).some(function (y) { return y[0] === z[0]; }); }).map(function (z) { return { answers: [String(z[0])], tag: z[1], msg: z[2] }; }))
    };
  }
};

types['hj-similar-shadow'] = {
  name: '影で高さをはかる', level: 1,
  gen: function (R) {
    /* 棒の 高さ h、影 s。大きい ものの 影は k倍。高さは h × k。o … 大きい もの */
    const v = pickUntil(function () { return [R.int(1, 4), R.int(1, 6), R.int(2, 9)]; }, function (v) { const a = v[0], b = v[1], k = v[2]; return a !== b && b * k <= 36 && a * k <= 30 && b * k - b + a !== a * k; }, [1, 2, 5]), h = v[0], s = v[1], k = v[2], o = R.pick(['木', '電柱', '旗の さお']), ans = String(h * k), S = s * k;
    return {
      text: '同じ ときに、高さ ' + h + 'm の 棒の 影は ' + s + 'm、' + o + 'の 影は ' + S + 'm だった。' + o + 'の 高さは 何m か。', form: '□ m', answers: [ans],
      num: [S * h / s],     /* 検算：影 1m あたりの 高さから 出す */
      hint: '棒と その 影、' + o + 'と その 影で できる 2つの 三角形は 相似',
      explain: ['影は ' + S + ' ÷ ' + s + ' = ' + k + ' で ' + k + '倍', '高さも ' + k + '倍で ' + h + ' × ' + k + ' = ' + h * k + '。答えは ' + h * k + 'm'],
      mistakes: U.mistakes([ans], [{ answers: [String(S - s + h)], tag: 'similar-add', msg: '何m ちがうかでは なく、何倍かを 見直そう' }, { answers: [String(k)], tag: 'similar-times', msg: '何倍かを 答えて 止まって いないか 見直そう' }, { answers: [String(S)], tag: 'shadow-as-height', msg: '影の 長さを そのまま 答えて いないか 見直そう' }])
    };
  }
};

/* ==================== うつしえの洞窟 2階 ==================== */

/* ---- ひきのばしイカ ---- */
types['hj-similar-area'] = {
  name: '相似比と面積比', level: 2,
  gen: function (R) {
    /* k … 0：相似比 → 面積比 1：面積比 → 相似比。r … 大きい方から 言うか。g … 形（三角形、四角形、五角形） */
    const k = R.chance(0.5) ? 1 : 0, r = R.chance(0.5), g = R.int(0, 2), G = M.geo;
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    const v = pickUntil(function () { return [R.int(1, 9), R.int(2, 10)]; }, function (v) { return v[0] < v[1] && gcd(v[0], v[1]) === 1 && v[0] / v[1] >= 0.3 && !(k === 0 && v[0] === 2 && v[1] === 3); }, [3, 5]);
    const a = v[0], b = v[1], S = [[[0, 0], [1, 0], [R.pick([0.2, 0.35, 0.7]), 0.9]], [[0, 0], [1.1, 0], [1.3, 0.8], [0.1, 0.9]], [[0, 0], [0.9, 0], [1.2, 0.6], [0.6, 1.1], [-0.1, 0.7]]][g];
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* Y … 2つの 形を 横に ならべ、全体の 大きさを そろえる。3つ目に、何倍に したかを 返す */
    const Y = function (S, Q) { const x = function (S, i, f) { return f.apply(null, S.map(function (p) { return p[i]; })); }, w = [S, Q].map(function (S) { return x(S, 0, Math.max) - x(S, 0, Math.min); }), h = [S, Q].map(function (S) { return x(S, 1, Math.max) - x(S, 1, Math.min); }), z = Math.min(7.6 / (w[0] + w[1]), 5 / Math.max(h[0], h[1])), D = [0, w[0] * z + 2.6]; const o = [S, Q].map(function (S, i) { return S.map(function (p) { return [(p[0] - x(S, 0, Math.min)) * z + D[i], (p[1] - (x(S, 1, Math.max) + x(S, 1, Math.min)) / 2) * z]; }); }); return [o[0], o[1], z]; };
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const d = 15 * R.int(0, 23), w = r, X = T(S.map(function (z) { return [z[0] * a / b, z[1] * a / b]; }), d, 1), B = T(S, d, 1), Z = w ? Y(B, X) : Y(X, B), P = Z[w ? 1 : 0], Q = Z[w ? 0 : 1];
    const I = [{ t: 'poly', pts: P, fill: true }, { t: 'poly', pts: Q, fill: true }, { t: 'seg', a: P[0], b: P[1], color: 'acc' }, { t: 'seg', a: Q[0], b: Q[1], color: 'acc' }];
    const J = function (m, n) { return r ? [String(n), String(m)] : [String(m), String(n)]; }, ans = k ? J(a, b) : J(a * a, b * b), O = r ? '大きい方と 小さい方' : '小さい方と 大きい方', c = k ? J(a * a, b * b) : J(a, b);
    if (k === 0) I.push(L(P[0], P[1], C(P), String(a), 'acc'), L(Q[0], Q[1], C(Q), String(b), 'acc'));
    let n = [0, 0]; if (k) { for (let i = 1; i <= 10; i++) { if (i * i === a * a) n[0] = i; if (i * i === b * b) n[1] = i; } } else { for (let i = 0; i < a; i++) n[0] += 2 * i + 1; for (let i = 0; i < b; i++) n[1] += 2 * i + 1; }     /* 検算：方眼の ますを、かぎの 形に 足して いく */
    const E = k ? [{ answers: [c[0], c[1]], tag: 'area-as-length', msg: '長さの 比と 面積の 比を、同じに して いないか 見直そう' }, { answers: [ans[1], ans[0]], tag: 'ratio-order', msg: '小さい方と 大きい方の、どちらを 先に 言うかを 見直そう' }] : [{ answers: [c[0], c[1]], tag: 'area-as-length', msg: '長さの 比と 面積の 比を、同じに して いないか 見直そう' }, { answers: J(2 * a, 2 * b), tag: 'sq-double', msg: '2倍では なく、同じ 数を 2つ かけたか 見直そう' }, { answers: [ans[1], ans[0]], tag: 'ratio-order', msg: '小さい方と 大きい方の、どちらを 先に 言うかを 見直そう' }];
    return {
      text: '図の 2つの ' + ['三角形', '四角形', '五角形'][g] + 'は 相似。' + O + 'の ' + (k ? '面積の 比が ' : '相似比が ') + c[0] + ' : ' + c[1] + ' の とき、' + (k ? '相似比を' : '面積の 比を') + ' 求めよ。',
      form: '□ : □', answers: ans,
      fig: { type: 'geo', items: I },
      num: r ? [n[1], n[0]] : n,
      hint: k ? '同じ 数を 2つ かけると その 数に なるのは、いくつかを さがす' : 'たても 横も 同じだけ のびる ことを、方眼で 考える',
      explain: k ? ['面積は、たてと 横の 両方が のびる。だから、同じ 数を 2つ かけた 比', [ans[0], ans[1]].map(function (z) { return z + ' × ' + z + ' = ' + z * z; }).join('、') + ' なので、答えは ' + ans[0] + ' : ' + ans[1]] : ['たても 横も のびるので、面積は 同じ 数を 2つ かけた 比', [c[0], c[1]].map(function (z) { return z + ' × ' + z + ' = ' + z * z; }).join('、') + ' なので、答えは ' + ans[0] + ' : ' + ans[1]],
      mistakes: U.mistakes(ans, E)
    };
  }
};

types['hj-similar-times'] = {
  name: '広げた絵の面積は何倍か', level: 2,
  gen: function (R) {
    /* r が 真なら、面積が 何倍かから 長さが 何倍か */
    const r = R.chance(0.4), k = R.int(3, 12), q = k * k, o = R.pick(['写真', 'ポスター', '地図', '正方形の 紙', '三角形の 旗']), ans = String(r ? k : q);
    let n = 0; for (let i = 0; i < k; i++) n += 2 * i + 1; let m = 0; for (let t = q, i = 1; t > 0; i += 2) { t -= i; m++; }     /* 検算：方眼の ますを、かぎの 形に 足して いく。もどす ときは ひいて いく */
    return {
      text: r ? o + 'を、形を かえずに 大きくしたら、面積が ' + q + '倍に なった。1辺の 長さは 何倍に なったか。' : o + 'を、形を かえずに、1辺の 長さが ' + k + '倍に なる ように 大きくした。面積は 何倍に なるか。', form: '□ 倍', answers: [ans],
      num: [r ? m : n],
      hint: r ? '同じ 数を 2つ かけると ' + q + ' に なるのは いくつかを さがす' : 'たても 横も ' + k + '倍に なる ことを 考える',
      explain: r ? ['たても 横も 同じだけ のびる。面積は、同じ 数を 2つ かけた 数に なる', k + ' × ' + k + ' = ' + q + ' なので、答えは ' + k + '倍'] : ['たても 横も ' + k + '倍に のびる', k + ' × ' + k + ' = ' + q + ' なので、答えは ' + q + '倍'],
      mistakes: U.mistakes([ans], r ? [{ answers: [String(q)], tag: 'area-as-length', msg: '長さと 面積の ふえ方を、同じに して いないか 見直そう' }, q % 2 === 0 ? { answers: [String(q / 2)], tag: 'sq-double', msg: '2 で わるのでは なく、2つ かけて なる 数を さがそう' } : null] : [{ answers: [String(k)], tag: 'area-as-length', msg: '長さと 面積の ふえ方を、同じに して いないか 見直そう' }, { answers: [String(2 * k)], tag: 'sq-double', msg: '2倍では なく、同じ 数を 2つ かけたか 見直そう' }])
    };
  }
};

/* ---- ちゅうてんテントウムシ ---- */
types['hj-midpoint'] = {
  name: '中点を結ぶ線', level: 2,
  gen: function (R) {
    /* k … 0：中点を 結ぶ 線を 求める 1：もとの 辺を 求める 2：平行なので 同じ 角。
       N … 頂点の 名前。1番目の 頂点から 出る 2つの 辺に、中点が ある。n … もとの 辺の 長さ（偶数）、h … 角 */
    const k = R.pick([0, 0, 1, 1, 2]), N = R.pick(['ABC', 'BCA', 'CAB', 'ACB', 'BAC', 'CBA']), n = pickUntil(function () { return 2 * R.int(3, 20); }, function (n) { return !(k === 0 && n === 10); }, 14), G = M.geo, W = Math.PI / 180;
    const u = pickUntil(function () { return [5 * R.int(9, 16), 5 * R.int(9, 16)]; }, function (u) { return u[0] !== u[1] && u[0] + u[1] >= 100 && u[0] + u[1] <= 135; }, [60, 50]), t = 180 - u[0] - u[1];
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    const S = [G.on([0, 0], 6.4 * Math.sin(u[1] * W) / Math.sin(t * W), u[0]), [0, 0], [6.4, 0]], P = T(S, R.pick([0, 0, 0, 180, 180, 15, -15, 165, 195]), R.chance(0.5) ? -1 : 1), D = G.mid(P[0], P[1]), E = G.mid(P[0], P[2]), O = C(P);
    const K = function (p, q, n) { const d = G.dist(p, q), x = (q[0] - p[0]) / d, y = (q[1] - p[1]) / d, o = []; for (let i = 0; i < n; i++) { const c = [(p[0] + q[0]) / 2 + x * 0.17 * (i - (n - 1) / 2), (p[1] + q[1]) / 2 + y * 0.17 * (i - (n - 1) / 2)]; o.push({ t: 'seg', a: [c[0] - y * 0.2, c[1] + x * 0.2], b: [c[0] + y * 0.2, c[1] - x * 0.2], color: 'acc3' }); } return o; };
    let I = [{ t: 'poly', pts: P, fill: true }, { t: 'seg', a: D, b: E }].concat(K(P[0], D, 1), K(D, P[1], 1), K(P[0], E, 2), K(E, P[2], 2));
    [P[0], P[1], P[2]].forEach(function (p, i) { I.push({ t: 'point', p: p, label: N[i], away: O, dot: false }); }); I.push({ t: 'point', p: D, label: 'M', away: E, dot: true }, { t: 'point', p: E, label: 'N', away: D, dot: true });
    if (k < 2) I.push(L(D, E, P[0], k ? n / 2 + 'cm' : 'x', k ? undefined : 'acc'), L(P[1], P[2], P[0], k ? 'x' : n + 'cm', k ? 'acc' : undefined)); else I.push(A(P[1], P[0], P[2], u[0] + '°', 'fg'), A(D, P[0], E, 'x', 'acc'));
    const m = k === 0 ? n / 2 : k === 1 ? n : u[0], ans = String(m), z = k === 0 ? n : n / 2, B = N[1] + N[2];
    const F = k === 2 ? [[180 - u[0], 'parallel-kind', '平行な 線の、同じ 位置の 角を 見て いるか 見直そう'], [u[0] / 2, 'angle-half', '角の 大きさまで 半分に して いないか 見直そう']] : [[k ? z / 2 : z * 2, 'mid-way', '半分に するのか、2倍に するのかを 見直そう'], [z, 'mid-same', '2つの 線の 長さを、同じに して いないか 見直そう']];
    return {
      text: '図の 三角形ABC で、M と N は 辺' + N[0] + N[1] + ' と 辺' + N[0] + N[2] + ' の 中点。' + ['辺' + B + ' が ' + n + 'cm の とき、MN の 長さ x は 何cm か。', 'MN が ' + n / 2 + 'cm の とき、辺' + B + ' の 長さ x は 何cm か。', '角' + N[1] + ' が ' + u[0] + '° の とき、角x は 何度か。'][k],
      form: k === 2 ? 'x = □°' : 'x = □ cm', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [k === 2 ? G.angleDeg(D, P[0], E) : Math.round((k ? G.dist(P[1], P[2]) / G.dist(D, E) : G.dist(D, E) / G.dist(P[1], P[2])) * z * 1e6) / 1e6],     /* 検算：かいた 図の 線と 角を はかる */
      hint: '中点を 結ぶ 線は、向かいの 辺と 平行で、長さは 半分',
      explain: k === 2 ? ['中点を 結ぶ 線 MN は、向かいの 辺' + B + ' と 平行', '同じ 位置の 角（同位角）は 等しいので、答えは x = ' + m + '°'] : ['中点を 結ぶ 線の 長さは、向かいの 辺' + B + ' の 半分', (k ? z + ' × 2' : z + ' ÷ 2') + ' = ' + m + ' なので、答えは x = ' + m + ' cm'],
      mistakes: U.mistakes([ans], F.filter(function (q) { return Math.round(q[0]) === q[0]; }).map(function (q) { return { answers: [String(q[0])], tag: q[1], msg: q[2] }; }))
    };
  }
};

/* ==================== うつしえの洞窟 ボス 洞窟の写し絵師ノビチヂミ ==================== */

types['hj-similar-par'] = {
  name: '平行線と線分の比', level: 3,
  gen: function (R) {
    /* 三角形ABC の 辺AB の 上に D、辺AC の 上に E。DE は BC に 平行。AD : AB = a : b。
       k … 0：AD、DB、DE → BC 1：AD、DB、BC → DE 2：AD、DE、BC → DB 3：DB、DE、BC → AD 4：AE、EC、DE → BC 5：AD、DB、AE → EC */
    const k = R.pick([0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5]), G = M.geo;
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    const v = pickUntil(function () { const g = R.int(1, 8), t = Math.max(1, Math.round(g * R.int(80, 140) / 100)), a = R.pick([[1, 2], [2, 3], [3, 4], [2, 5], [3, 5], [4, 7], [5, 7]]); return [a[0], a[1], k === 4 ? t : g, t, k === 4 ? g : t]; },
      function (v) { const a = v[0], b = v[1], s = [a * v[2], (b - a) * v[2], b * v[2]], e = [a * v[3], b * v[3]], c = [a * v[4], (b - a) * v[4]]; return a < b && gcd(a, b) === 1 && a / b >= 0.4 && a / b <= 0.76 && s[2] <= 24 && s[0] >= 2 && s[1] >= 2 && e[1] <= 30 && e[0] >= 3 && c[0] + c[1] <= 24 && c[0] >= 2 && c[1] >= 2 && (k === 4 ? e[0] !== c[0] : e[0] !== s[0] && c[0] !== s[0]) && !(s[0] === 4 && s[1] === 2 && e[0] === 6) && (k === 4 ? c[0] + c[1] > 0.7 * e[1] && c[0] + c[1] < 1.2 * e[1] : k === 5 ? c[0] + c[1] > 0.94 * s[2] && c[0] + c[1] < 1.35 * s[2] : s[2] > 0.7 * e[1] && s[2] < 1.2 * e[1]); }, k === 4 ? [3, 5, 1, 5, 4] : [3, 5, 3, 4, 4]);
    const a = v[0], b = v[1], AD = a * v[2], DB = (b - a) * v[2], AB = AD + DB, DE = a * v[3], BC = b * v[3], AE = a * v[4], EC = (b - a) * v[4], AC = AE + EC;
    /* 図：BC を 1 と して、AB（または AC）の 長さの 割合を 問題と 合わせる。角の 大きさは、つぶれない ように えらぶ */
    const l = k === 5 ? 1 : (k === 4 ? AC : AB) / BC, S = k === 5 ? [G.on([0, 0], 1, 62), [0, 0]] : [G.on([0, 0], l, R.pick([55, 65, 75])), [0, 0], [1, 0]];
    if (k === 5) { const x = AC / AB, h = S[0][1]; S.push([S[0][0] + Math.sqrt(x * x - h * h), 0]); }
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    const g = (R.chance(0.5) ? -1 : 1) * (k === 4 ? -1 : 1), z = 5.4 / Math.max(S[0][1], (Math.max(S[2][0], S[0][0]) - Math.min(0, S[0][0])) / 1.8), P = T(S.map(function (p) { return [p[0] * z, p[1] * z]; }), R.pick([0, 0, 0, 180]), g), q = k === 4 ? [2, 1] : [1, 2];     /* k = 4 は、AC を 長さの 合う 辺に する */
    const A0 = P[0], B = P[q[0]], F = P[q[1]], D = G.lerp(A0, B, a / b), E = G.lerp(A0, F, a / b), O = C(P), J = function (p, r, o, n, w) { return L(p, r, o, w ? 'x' : n + 'cm', w ? 'acc' : undefined); };
    const V = function (p) { const m = G.mid(B, F); return [2 * p[0] - m[0], 2 * p[1] - m[1]]; };     /* D と E の 名前は、BC の まん中の 方へ 書く */
    const I = [{ t: 'poly', pts: [A0, B, F], fill: true }, { t: 'seg', a: D, b: E }, { t: 'point', p: A0, label: 'A', away: O, dot: false }, { t: 'point', p: B, label: 'B', away: O, dot: false }, { t: 'point', p: F, label: 'C', away: O, dot: false }, { t: 'point', p: D, label: 'D', away: V(D), dot: true }, { t: 'point', p: E, label: 'E', away: V(E), dot: true }];
    if (k !== 4) I.push(J(A0, D, O, AD, k === 3), J(D, B, O, DB, k === 2)); if (k > 3) I.push(J(A0, E, O, AE, false), J(E, F, O, EC, k === 5)); if (k < 5) I.push(J(D, E, A0, DE, k === 1), J(B, F, A0, BC, k === 0 || k === 4));
    const m = [BC, DE, DB, AD, BC, EC][k], ans = String(m), M0 = 'DE は BC に 平行。';
    const W = [[DE * DB / AD, DE + DB, DE * AB / DB], [BC * DB / AD, BC - DB, BC * AD / DB, BC * DB / AB], [AB, BC - DE, DE], [AB, DB * DE / BC, BC - DE], [DE * EC / AE, DE + EC, DE * AC / EC], [AC, AE + DB - AD, DB]][k].filter(function (n, i, w) { return Math.round(n) === n && n > 0 && n !== m && w.indexOf(n) === i; }).slice(0, 3);
    const Y = ['小さい 三角形と 大きい 三角形の、どの 辺どうしを くらべたかを 見直そう', '長さの 差では なく、何倍かで 考えて いるか 見直そう', '辺の 全体と、分けた 1つ分を とりちがえて いないか 見直そう'], y = function (n) { return [[1, 0, 2][n === DE + DB ? 0 : 1], [1, 0][n === BC - DB ? 0 : 1], n === AB ? 2 : n === BC - DE ? 1 : 0, n === AB ? 2 : n === BC - DE ? 1 : 0, n === DE + EC ? 1 : 0, n === AC ? 2 : n === AE + DB - AD ? 1 : 0][k]; };
    const N = function (n, x, y) { return n + (x === 1 ? '' : ' ÷ ' + x) + (y === 1 ? '' : ' × ' + y); };     /* ÷ 1 と × 1 は 書かない */
    return {
      text: '図の 三角形ABC で、' + M0 + ['AD = ' + AD + 'cm、DB = ' + DB + 'cm、DE = ' + DE + 'cm の とき、BC', 'AD = ' + AD + 'cm、DB = ' + DB + 'cm、BC = ' + BC + 'cm の とき、DE', 'AD = ' + AD + 'cm、DE = ' + DE + 'cm、BC = ' + BC + 'cm の とき、DB', 'DB = ' + DB + 'cm、DE = ' + DE + 'cm、BC = ' + BC + 'cm の とき、AD', 'AE = ' + AE + 'cm、EC = ' + EC + 'cm、DE = ' + DE + 'cm の とき、BC', 'AD = ' + AD + 'cm、DB = ' + DB + 'cm、AE = ' + AE + 'cm の とき、EC'][k] + ' は 何cm か。',
      form: ['BC', 'DE', 'DB', 'AD', 'BC', 'EC'][k] + ' = □ cm', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [Math.round((k === 0 || k === 4 ? DE * G.dist(B, F) / G.dist(D, E) : k === 1 ? BC * G.dist(D, E) / G.dist(B, F) : k === 2 ? AD * G.dist(D, B) / G.dist(A0, D) : k === 3 ? DB * G.dist(A0, D) / G.dist(D, B) : AE * G.dist(E, F) / G.dist(A0, E)) * 1e6) / 1e6],     /* 検算：かいた 図の 線を はかって くらべる */
      hint: ['小さい 三角形ADE と 大きい 三角形ABC に 分けて くらべる。AB の 長さは？', '小さい 三角形ADE と 大きい 三角形ABC に 分けて くらべる。AB の 長さは？', 'DE と BC を くらべて、何倍かを 見る。それを AD に 使う', 'DE と BC を くらべて、何倍かを 見る。DB は その 差に あたる', '小さい 三角形ADE と 大きい 三角形ABC に 分けて くらべる。AC の 長さは？', 'AD と DB を くらべる。AE と EC も 同じ 比に なる'][k],
      explain: [['大きい 三角形の AB は ' + AD + ' + ' + DB + ' = ' + AB + 'cm', '相似比は AD : AB = ' + a + ' : ' + b, N(DE, a, b) + ' = ' + BC + ' なので、答えは BC = ' + BC + ' cm'], ['大きい 三角形の AB は ' + AD + ' + ' + DB + ' = ' + AB + 'cm', '相似比は AD : AB = ' + a + ' : ' + b, N(BC, b, a) + ' = ' + DE + ' なので、答えは DE = ' + DE + ' cm'], ['相似比は DE : BC = ' + a + ' : ' + b, 'AB は ' + N(AD, a, b) + ' = ' + AB + 'cm', AB + ' - ' + AD + ' = ' + DB + ' なので、答えは DB = ' + DB + ' cm'], ['相似比は DE : BC = ' + a + ' : ' + b + '。AD が ' + a + ' なら、AB は ' + b, 'DB は 比の ' + b + ' - ' + a + ' = ' + (b - a) + ' に あたる', N(DB, b - a, a) + ' = ' + AD + ' なので、答えは AD = ' + AD + ' cm'], ['大きい 三角形の AC は ' + AE + ' + ' + EC + ' = ' + AC + 'cm', '相似比は AE : AC = ' + a + ' : ' + b, N(DE, a, b) + ' = ' + BC + ' なので、答えは BC = ' + BC + ' cm'], ['平行なので、AD : DB と AE : EC は 同じ 比', AD + ' : ' + DB + ' = ' + a + ' : ' + (b - a), N(AE, a, b - a) + ' = ' + EC + ' なので、答えは EC = ' + EC + ' cm']][k],
      mistakes: U.mistakes([ans], W.map(function (n) { return { answers: [String(n)], tag: ['par-wrong-pair', 'similar-diff', 'par-whole-part'][y(n)], msg: Y[y(n)] }; }))
    };
  }
};

types['hj-similar-area2'] = {
  name: '面積比から面積を求める', level: 3,
  gen: function (R) {
    /* v … [小さい方の 比, 大きい方の 比, 比の 1つ分の 面積]。k … 0：大きい方の 面積 1：小さい方の 面積。
       s … 0：図形 1：旗 2：写真 3：タイル。f … 相似比を、辺の 長さで 出すか。e … その ときの、比の 1つ分の 長さ。
       u … 辺を 1 と した ときの 高さ。長さで 出す ときは、本当の 面積と 合う 高さに する */
    const k = R.chance(0.5) ? 1 : 0, s = R.pick([0, 0, 0, 1, 2, 3]), f = s === 3 || R.chance(0.35) ? 0 : 1, G = M.geo;
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    const v = pickUntil(function () { return [R.int(1, 5), R.int(2, 6), R.int(2, 12), f ? R.int(2, 5) : 0]; }, function (v) { const a = v[0], b = v[1], n = v[2], u = (s === 2 ? 1 : 2) * n / v[3] / v[3]; return a < b && (f === 0 || (s === 2 ? u >= 0.5 && u <= 0.85 : u >= 0.7 && u <= 1.4)) && gcd(a, b) === 1 && a / b >= 0.33 && b * b * n <= 300 && a * a * n >= 3 && (n <= 9 || n === 10 || b <= 3) && !(a === 2 && b === 3 && n === 3); }, f ? (s === 2 ? [2, 5, 6, 3] : [2, 5, 4, 3]) : [2, 5, 4, 0]);
    const a = v[0], b = v[1], n = v[2], e = v[3], u = f ? (s === 2 ? 1 : 2) * n / e / e : s === 2 ? 0.7 : 0.9, p = a * a * n, q = b * b * n, m = k ? p : q, w = k ? q : p, ans = String(m);
    const S = s === 0 ? (f || R.chance(0.5) ? [[0, 0], [1, 0], [0.35, u]] : [[0, 0], [1.1, 0], [1.3, 0.8], [0.1, 0.9]]) : s === 1 ? [[0, 0], [0, 1], [u, 0.5]] : s === 2 ? [[0, 0], [1, 0], [1, u], [0, u]] : [[0, 0.45], [0.26, 0], [0.78, 0], [1.04, 0.45], [0.78, 0.9], [0.26, 0.9]];
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* Y … 2つの 形を 横に ならべ、全体の 大きさを そろえる。3つ目に、何倍に したかを 返す */
    const Y = function (S, Q) { const x = function (S, i, f) { return f.apply(null, S.map(function (p) { return p[i]; })); }, w = [S, Q].map(function (S) { return x(S, 0, Math.max) - x(S, 0, Math.min); }), h = [S, Q].map(function (S) { return x(S, 1, Math.max) - x(S, 1, Math.min); }), z = Math.min(7.6 / (w[0] + w[1]), 5 / Math.max(h[0], h[1])), D = [0, w[0] * z + 2.6]; const o = [S, Q].map(function (S, i) { return S.map(function (p) { return [(p[0] - x(S, 0, Math.min)) * z + D[i], (p[1] - (x(S, 1, Math.max) + x(S, 1, Math.min)) / 2) * z]; }); }); return [o[0], o[1], z]; };
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const d = s ? 0 : 15 * R.int(0, 23), h = false, X = T(S.map(function (z) { return [z[0] * a / b, z[1] * a / b]; }), d, 1), B = T(S, d, 1), Z = h ? Y(B, X) : Y(X, B), P = Z[h ? 1 : 0], Q = Z[h ? 0 : 1], c = e ? 'cm' : '', g = s === 3 ? 1 : 0;
    const I = [{ t: 'poly', pts: P, fill: true }, { t: 'poly', pts: Q, fill: true }, { t: 'seg', a: P[g], b: P[g + 1], color: 'acc' }, { t: 'seg', a: Q[g], b: Q[g + 1], color: 'acc' }, L(P[g], P[g + 1], C(P), a * (e || 1) + c, 'acc'), L(Q[g], Q[g + 1], C(Q), b * (e || 1) + c, 'acc')];
    let r = 0; for (let i = 0; i < (k ? a : b); i++) r += (2 * i + 1) * n;     /* 検算：ますを かぎの 形に 足して いく */
    const N = s === 0 ? (S.length === 3 ? '三角形' : '四角形') : ['', '三角の 旗', '写真', '六角形の タイル'][s], E = [[a * b * n, 'area-as-length', '面積にも 相似比を そのまま 使って いないか 見直そう'], [k ? q - (b - a) * (e || 1) : p + (b - a) * (e || 1), 'similar-diff', '差では なく、何倍かで 考えて いるか 見直そう'], [w, 'area-same', '形が 同じでも、広さは ちがう ことを 見直そう']];
    return {
      text: '図の 2つの ' + N + 'は 相似で、' + (e ? '対応する 辺が ' + a * e + 'cm と ' + b * e + 'cm。' : '相似比は ' + a + ' : ' + b + '。') + (k ? '大きい方' : '小さい方') + 'の 面積が ' + w + 'cm^2 の とき、' + (k ? '小さい方' : '大きい方') + 'の 面積は 何cm^2 か。',
      form: '□ cm^2', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [r],
      hint: '面積の 比は、相似比の 数を それぞれ 2つ かけた もの',
      explain: [(e ? '相似比は ' + a + ' : ' + b + '。' : '') + '面積の 比は ' + a + ' × ' + a + ' = ' + a * a + ' と ' + b + ' × ' + b + ' = ' + b * b, '比の ' + (k ? b * b : a * a) + ' が ' + w + 'cm^2' + (k || a > 1 ? '。1つ分は ' + w + ' ÷ ' + (k ? b * b : a * a) + ' = ' + n : ''), (k && a === 1 ? w + ' ÷ ' + b * b : n + ' × ' + (k ? a * a : b * b)) + ' = ' + m + ' なので、答えは ' + m + ' cm^2'],
      mistakes: U.mistakes([ans], E.slice(0, 2).filter(function (z, i) { return z[0] > 0 && z[0] !== m && (i === 0 || z[0] !== E[0][0]); }).map(function (z) { return { answers: [String(z[0])], tag: z[1], msg: z[2] }; }))
    };
  }
};

/* ==================== 図の 文字の 重なりを なくす ====================
   2つの 三角形を ならべる 型は、向きに よって 長さや 角の 文字が 重なる ことが ある。画面に 出る 図を いちど 作って、文字の 場所を くらべ、
   重なって いたら 問題を 作り直す（40回まで）。問題の 種類の 割合は 変わらない。types と いっしょに、この まとまりも 写す */
(function (ids) {
  const wide = function (s) { return Array.from(s).reduce(function (n, c) { return n + ('○×'.indexOf(c) >= 0 ? 0.8 : c === '°' ? 0.35 : c === 'm' ? 0.85 : 0.56); }, 0); };
  const clear = function (fig) {
    const b = [], re = /<text x="([-\d.]+)" y="([-\d.]+)"([^>]*)>([^<]*)</g, s = M.figure.svg(fig); let m;
    while ((m = re.exec(s))) { const z = Number((/font-size="([\d.]+)"/.exec(m[3]) || [0, 14])[1]), w = wide(m[4]) * z / 2 + 1, x = Number(m[1]), y = Number(m[2]), h = z * 0.36 + 1; b.push([x - w, y - h, x + w, y + h]); }
    return b.every(function (p, i) { return b.slice(i + 1).every(function (q) { return p[0] >= q[2] || q[0] >= p[2] || p[1] >= q[3] || q[1] >= p[3]; }); });
  };
  ids.forEach(function (id) { const gen = types[id].gen; types[id].gen = function (R, opt) { let q = gen(R, opt); for (let i = 0; i < 40 && !clear(q.fig); i++) q = gen(R, opt); return q; }; });
})(['hj-similar-ratio', 'hj-similar-side']);

/* はじまりの大地 ④ 形の丘  問題の型 その4（26回目）
   まどかの塔 7型。1階は level 1、2階は level 2、ボスは level 3。
   U と pickUntil は、コースファイルの先頭に ある 前提。図の 道具は M.geo だけを 使う。拡張子は .txt だが、中身は JavaScript。
   決まり … 図の 角度は 本当の 大きさ。中心角が 180° を こえる 円周角の 問題は 出さない。1π は 出さない。
             50° より 小さい 角は、角の 印を 大きく する（r: 26、36° より 小さい ときは r: 34）。
             100° からの おうぎ形の 角の 印は、curve で かく（angle では、180° を こえると 小さい 方に 出る。3けたの 数字が 印に ふれる ことも ある）。
   どの型も、問題は 自作。 */

/* ==================== まどかの塔 1階 ==================== */

/* ---- ぐるぐるグモ ---- */
types['hj-circ-ins'] = {
  name: '中心角から円周角', level: 1,
  gen: function (R) {
    /* s … 0：円周角が 中心を はさむ 1：はさまない 2：片方の 辺が 直径 3：同じ 弧の 円周角どうし（3割）。
       v … [円周角, 点P（と 点Q）の 場所]。場所は、弧AB の はしから 測った 角 */
    const s = R.chance(0.3) ? 3 : R.pick([0, 1, 2]), G = M.geo;
    const w = function (v) { return 3 * Math.cos((v[0] + v[1] / 2) * Math.PI / 180) / Math.cos(v[1] * Math.PI / 360); };     /* はさまない 形で、線PA が 中心角の まん中を 通る 所までの きょり */
    const v = pickUntil(function () { const a = R.chance(0.7) ? 5 * R.int(6, 16) : R.int(30, 80), m = s === 0 ? R.int(200, 2 * a + 160) - 2 * a : s === 1 ? R.int(45, 100) : R.int(40, 160); return [a, m, R.int(m + 60, m + 180)]; },
      function (v) { const c = 2 * v[0]; return v[0] !== 50 && (s !== 1 || c + v[1] <= 165 && (w(v) >= 1.9 || w(v) <= 1.15)) && (s !== 3 || v[0] <= 75 && v[2] <= 320 - c); }, s === 1 ? [30, 45, 120] : [40, 120, 200]);
    const a = v[0], c = 2 * a, t = 15 * R.int(0, 23), g = R.chance(0.5) ? -1 : 1, on = function (d) { return G.on([0, 0], 3, t + g * d); };
    /* Z … 点 p から 線分 ab までの きょり。O … 中心の 点と 文字。線からも、まん中の 角の 文字からも、いちばん はなれた 向きに 文字を 置く */
    const Z = function (p, a, b) { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y))); return G.dist(p, [a[0] + x * t, a[1] + y * t]); };
    const O = function (I) { let m = -1, w = [0, 1]; for (let i = 0; i < 24; i++) { const c = G.on([0, 0], 0.6, 15 * i); let n = 9; I.forEach(function (q) { if (q.t === 'seg') n = Math.min(n, Z(c, q.a, q.b)); if (q.t === 'angle' && G.dist(q.at, [0, 0]) < 0.01) { const e = G.mid(q.a, q.b), l = G.dist(e, [0, 0]); n = Math.min(n, l < 0.01 ? 9 : G.dist(c, [e[0] / l * 1.1, e[1] / l * 1.1]) * 0.7); } }); if (n > m) { m = n; w = c; } } return { t: 'point', p: [0, 0], label: 'O', away: [-w[0], -w[1]] }; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; if (s.length > 3) o.label = undefined; return o; };     /* 50° より 小さい 角は、印を 大きく する。3けたの 数字は、印に ふれない ように、下で 別に 書く */
    const X = on(0), Y = on(c), P = on(s === 2 ? 180 : c + v[1]), I = [{ t: 'circle', c: [0, 0], r: 3 }, { t: 'seg', a: P, b: X }, { t: 'seg', a: P, b: Y }], C = [0, 0];
    if (s === 3) { const Q = on(c + v[2]); I.push({ t: 'seg', a: Q, b: X }, { t: 'seg', a: Q, b: Y }, A(Q, X, Y, a + '°', 'fg'), { t: 'point', p: Q, label: 'Q', away: C }); }
    else { if (s < 2) I.push({ t: 'seg', a: C, b: X }); I.push({ t: 'seg', a: C, b: Y }, A(C, X, Y, c + '°', 'fg', s === 1 && w(v) <= 1.15 ? 36 : 0)); I.push(O(I)); if (c > 99) { const e = on(c / 2), f = s === 1 && w(v) <= 1.15 ? 0.63 : 0.42; I.push({ t: 'text', p: [e[0] * f, e[1] * f], s: c + '°', color: 'fg' }); } }
    I.push(A(P, X, Y, 'x', 'acc'), { t: 'point', p: X, label: 'A', away: C }, { t: 'point', p: Y, label: 'B', away: C }, { t: 'point', p: P, label: 'P', away: C });
    const ans = String(a), E = s === 3 ? [[c, 'circ-double', '同じ 弧の 円周角を、2倍に して いないか 見直そう'], [180 - a, 'circ-supp', '180° から ひく 必要が あるか 見直そう']] : [[c, 'circ-same-as-center', '中心角と 円周角を、同じと 考えて いないか 見直そう'], [2 * c, 'circ-double', '半分に するのか、2倍に するのかを 見直そう'], [180 - c, 'circ-supp', '180° から ひく 必要が あるか 見直そう']];
    return {
      text: s === 3 ? '図の 4つの 点 A、B、P、Q は、同じ 円の 上に ある。x は 何度か。' : '図の 点O は 円の 中心。x は 何度か。',
      form: 'x = □°', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [G.angleDeg(P, X, Y)],     /* 検算：かいた 図の 角を はかる */
      hint: s === 3 ? '2つの 円周角が、どちらも 弧AB を 見て いる' : '同じ 弧に 対する 円周角は、中心角の 半分',
      explain: s === 3 ? ['x も ' + a + '° も、弧AB に 対する 円周角', '同じ 弧の 円周角は 等しいので、答えは x = ' + a + '°'] : ['中心角も 円周角も、同じ 弧AB を 見て いる', c + ' ÷ 2 = ' + a + ' なので、答えは x = ' + a + '°'],
      mistakes: U.mistakes([ans], E.filter(function (q) { return q[0] !== a && q[0] < 360; }).filter(function (q, i, L) { return !L.slice(0, i).some(function (z) { return z[0] === q[0]; }); }).map(function (q) { return { answers: [String(q[0])], tag: q[1], msg: q[2] }; }))
    };
  }
};

types['hj-circ-cen'] = {
  name: '円周角から中心角', level: 1,
  gen: function (R) {
    /* s … 0：円周角が 中心を はさむ 1：はさまない 2：片方の 辺が 直径。v … [円周角, 点P の 場所] */
    const s = R.pick([0, 1, 2]), G = M.geo;
    const w = function (v) { return 3 * Math.cos((v[0] + v[1] / 2) * Math.PI / 180) / Math.cos(v[1] * Math.PI / 360); };     /* はさまない 形で、線PA が 中心角の まん中を 通る 所までの きょり */
    const v = pickUntil(function () { const a = R.chance(0.7) ? 5 * R.int(6, 16) : R.int(30, 80); return [a, s === 0 ? R.int(200, 2 * a + 160) - 2 * a : R.int(45, 100)]; },
      function (v) { return v[0] !== 35 && v[0] !== 60 && (s !== 1 || 2 * v[0] + v[1] <= 165 && (w(v) >= 1.9 || w(v) <= 1.15)); }, s === 1 ? [30, 45] : [40, 120]);
    const a = v[0], c = 2 * a, t = 15 * R.int(0, 23), g = R.chance(0.5) ? -1 : 1, on = function (d) { return G.on([0, 0], 3, t + g * d); };
    /* Z … 点 p から 線分 ab までの きょり。O … 中心の 点と 文字。線からも、まん中の 角の 文字からも、いちばん はなれた 向きに 文字を 置く */
    const Z = function (p, a, b) { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y))); return G.dist(p, [a[0] + x * t, a[1] + y * t]); };
    const O = function (I) { let m = -1, w = [0, 1]; for (let i = 0; i < 24; i++) { const c = G.on([0, 0], 0.6, 15 * i); let n = 9; I.forEach(function (q) { if (q.t === 'seg') n = Math.min(n, Z(c, q.a, q.b)); if (q.t === 'angle' && G.dist(q.at, [0, 0]) < 0.01) { const e = G.mid(q.a, q.b), l = G.dist(e, [0, 0]); n = Math.min(n, l < 0.01 ? 9 : G.dist(c, [e[0] / l * 1.1, e[1] / l * 1.1]) * 0.7); } }); if (n > m) { m = n; w = c; } } return { t: 'point', p: [0, 0], label: 'O', away: [-w[0], -w[1]] }; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    const X = on(0), Y = on(c), P = on(s === 2 ? 180 : c + v[1]), C = [0, 0], I = [{ t: 'circle', c: C, r: 3 }, { t: 'seg', a: P, b: X }, { t: 'seg', a: P, b: Y }, { t: 'seg', a: C, b: Y }];
    if (s < 2) I.push({ t: 'seg', a: C, b: X });
    I.push(A(C, X, Y, 'x', 'acc', s === 1 && w(v) <= 1.15 ? 36 : 0)); I.push(O(I));
    I.push(A(P, X, Y, a + '°', 'fg'), { t: 'point', p: X, label: 'A', away: C }, { t: 'point', p: Y, label: 'B', away: C }, { t: 'point', p: P, label: 'P', away: C });
    const ans = String(c), E = [[a, 'circ-same-as-center', '中心角と 円周角を、同じと 考えて いないか 見直そう'], [a / 2, 'circ-half', '半分に するのか、2倍に するのかを 見直そう'], [180 - a, 'circ-supp', '180° から ひく 必要が あるか 見直そう']];
    return {
      text: '図の 点O は 円の 中心。x は 何度か。',
      form: 'x = □°', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [G.angleDeg(C, X, Y)],     /* 検算：かいた 図の 角を はかる */
      hint: '同じ 弧に 対する 中心角と 円周角の うち、大きいのは 中心角',
      explain: ['中心角も 円周角も、同じ 弧AB を 見て いる', '中心角は 円周角の 2倍。' + a + ' × 2 = ' + c + ' なので、答えは x = ' + c + '°'],
      mistakes: U.mistakes([ans], E.filter(function (q) { return q[0] !== c && Math.round(q[0]) === q[0]; }).map(function (q) { return { answers: [String(q[0])], tag: q[1], msg: q[2] }; }))
    };
  }
};

/* ---- ちょっけいチョウチョ ---- */
types['hj-circ-dia'] = {
  name: '直径に対する円周角', level: 1,
  gen: function (R) {
    /* k … 0：三角形の 2つの 角 1：半径OC で 分けた、頂点C の 2つの 角。a … 分かって いる 角 */
    const k = R.pick([0, 0, 0, 1, 1]), G = M.geo, a = pickUntil(function () { return R.chance(0.6) ? 5 * R.int(6, 12) : R.int(30, 60); }, function (a) { return a !== 45 && a !== 35; }, 40);
    const t = 15 * R.int(0, 23), g = R.chance(0.5) ? -1 : 1, on = function (d) { return G.on([0, 0], 3, t + g * d); };
    /* Z … 点 p から 線分 ab までの きょり。O … 中心の 点と 文字。線からも、まん中の 角の 文字からも、いちばん はなれた 向きに 文字を 置く */
    const Z = function (p, a, b) { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y))); return G.dist(p, [a[0] + x * t, a[1] + y * t]); };
    const O = function (I) { let m = -1, w = [0, 1]; for (let i = 0; i < 24; i++) { const c = G.on([0, 0], 0.6, 15 * i); let n = 9; I.forEach(function (q) { if (q.t === 'seg') n = Math.min(n, Z(c, q.a, q.b)); if (q.t === 'angle' && G.dist(q.at, [0, 0]) < 0.01) { const e = G.mid(q.a, q.b), l = G.dist(e, [0, 0]); n = Math.min(n, l < 0.01 ? 9 : G.dist(c, [e[0] / l * 1.1, e[1] / l * 1.1]) * 0.7); } }); if (n > m) { m = n; w = c; } } return { t: 'point', p: [0, 0], label: 'O', away: [-w[0], -w[1]] }; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    const f = R.chance(0.5), P = on(0), Q = on(180), T = on(180 - 2 * a), C = [0, 0], I = [{ t: 'circle', c: C, r: 3 }, { t: 'seg', a: P, b: Q }, { t: 'seg', a: P, b: T }, { t: 'seg', a: Q, b: T }];     /* P … 角が a の はし、Q … もう 1つの はし */
    if (k) I.push({ t: 'seg', a: C, b: T }, A(T, P, C, a + '°', 'fg'), A(T, C, Q, 'x', 'acc')); else I.push(A(P, Q, T, a + '°', 'fg'), A(Q, P, T, 'x', 'acc'));
    I.push(O(I), { t: 'point', p: P, label: f ? 'A' : 'B', away: C }, { t: 'point', p: Q, label: f ? 'B' : 'A', away: C }, { t: 'point', p: T, label: 'C', away: C });
    const m = 90 - a, ans = String(m), E = [[180 - a, 'dia-no-90', '直径に 対する 円周角の 大きさを 使ったか 見直そう'], [a, 'dia-isosceles', '2つの 角が 同じだと 決めて いないか 見直そう'], [180 - 2 * a, 'dia-as-base', 'ひとしい 角が 2つ あると 考えて いないか 見直そう']];
    return {
      text: '図の AB は 円の 直径で、点O は 中心。x は 何度か。',
      form: 'x = □°', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [k ? G.angleDeg(T, C, Q) : G.angleDeg(Q, P, T)],     /* 検算：かいた 図の 角を はかる */
      hint: '直径は、中心角が 180° の とき。その 半分が 円周角',
      explain: ['直径に 対する 円周角なので、角C は 90°', k ? '90 - ' + a + ' = ' + m + ' なので、答えは x = ' + m + '°' : '残りは 180 - 90 - ' + a + ' = ' + m + ' なので、答えは x = ' + m + '°'],
      mistakes: U.mistakes([ans], E.filter(function (q, i) { return q[0] !== m && !E.slice(0, i).some(function (z) { return z[0] === q[0]; }); }).map(function (q) { return { answers: [String(q[0])], tag: q[1], msg: q[2] }; }))
    };
  }
};

/* ==================== まどかの塔 2階 おうぎオウギワシ ==================== */

types['hj-sector-frac'] = {
  name: 'おうぎ形は円の何分のいくつか', level: 2,
  gen: function (R) {
    /* k … 0：中心角から 分数 1：分数から 中心角。L … [分子, 分母]。分母は 12 まで、中心角は 整数 */
    const k = R.chance(0.5) ? 1 : 0, G = M.geo, L = [[1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 6], [5, 6], [1, 8], [3, 8], [5, 8], [1, 9], [2, 9], [4, 9], [5, 9], [1, 10], [3, 10], [7, 10], [1, 12], [5, 12], [7, 12]];
    const v = pickUntil(function () { return R.pick(L); }, function (v) { return !(k === 0 && v[0] === 1 && v[1] === 6); }, [2, 5]), p = v[0], q = v[1], c = 360 * p / q, F = '{' + p + '/' + q + '}', t = 15 * R.int(0, 23);
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    /* 図：円を うすく かき、おうぎ形を ぬる */
    const O = [0, 0], S = [O]; for (let i = 0; i <= c; i += 2) S.push(G.on(O, 3, t + i)); if (c % 2) S.push(G.on(O, 3, t + c));
    const s = k ? 'x' : c + '°', o = k ? 'acc' : 'fg', I = [{ t: 'circle', c: O, r: 3, color: 'dim' }, { t: 'poly', pts: S, fill: true }];
    if (c < 100) I.push(A(O, S[1], S[S.length - 1], s, o)); else { const B = []; for (let i = 0; i <= 60; i++) B.push(G.on(O, 0.7, t + c * i / 60)); I.push({ t: 'curve', pts: B, color: o }, { t: 'text', p: G.on(O, 1.4, t + c / 2), s: s, color: o }); }
    let n = 0; for (let i = 1; i + 1 < S.length; i++) n += G.angleDeg(O, S[i], S[i + 1]);     /* 検算：かいた おうぎ形の 角を、細かく 分けて 足す */
    n = Math.round(n * 1e6) / 1e6;
    const ans = k ? String(c) : U.fracStr(p, q), E = k ? [[360 / q, 'sector-one', '1つ分の 角で、止まって いないか 見直そう'], [180 * p / q, 'sector-half', '1周が 何度かを 見直そう'], [360 - c, 'sector-rest', '残りの 角を 答えて いないか 見直そう']]
      : [[U.fracStr(c, 180), 'sector-half', '1周が 何度かを 見直そう'], [U.fracStr(q - p, q), 'sector-rest', '残りの 部分を 答えて いないか 見直そう'], [U.fracStr(q, p), 'sector-inverse', 'わる 順番が 逆に なって いないか 見直そう']];
    return {
      text: k ? '図の おうぎ形は、円の ' + F + ' の 大きさ。中心角 x は 何度か。' : '図の おうぎ形は、円の 何分の いくつか。分数で 答えよ。',
      form: k ? 'x = □°' : '円の □', answers: [ans], keys: k ? undefined : ['分数'],
      fig: { type: 'geo', items: I },
      num: [k ? n : n / 360],
      hint: k ? '1周の 360° を、分母の 数で 同じ 大きさに 分ける' : '1周は 360°。中心角が、その どれだけに あたるかを 見る',
      explain: k ? ['360 ÷ ' + q + ' = ' + 360 / q + ' で、1つ分は ' + 360 / q + '°', p === 1 ? 'その 1つ分なので、答えは x = ' + c + '°' : 'その ' + p + 'つ分。' + 360 / q + ' × ' + p + ' = ' + c + ' なので、答えは x = ' + c + '°'] : ['1周は 360° なので、分数で 書くと {' + c + '/360}', '分母と 分子を ' + 360 / q + ' で わって、答えは 円の ' + F],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return String(e[0]) !== ans && (!k || Math.round(e[0]) === e[0]) && !E.slice(0, i).some(function (z) { return String(z[0]) === String(e[0]); }); }).map(function (e) { return { answers: [String(e[0])], tag: e[1], msg: e[2] }; }))
    };
  }
};

types['hj-construct'] = {
  name: '使う作図を選ぶ', level: 2,
  gen: function (R) {
    /* 選ぶ 問題。w … 0：垂直二等分線 1：角の 二等分線 2：垂線。場面は 7つずつで、全部で 21。
       場面の はじめの 文字 … p：2つの 点 から 考える a：角（2つの 線）から 考える l：1つの 点と 1本の 線から 考える */
    const w = R.pick([0, 1, 2]), z = R.pick([
      ['p2つの 家の、どちらからも 同じ きょりに ある 場所を 全部 つないだ 線', 'p校庭に 立って いる 2人の、どちらからも 同じ 遠さに なる 線', 'p2つの 島の、どちらからも いつも 同じ きょりを 保って 進む 船の 通り道', 'p紙に かいた 点A と 点B が、ぴったり 重なる ように 折った ときの 折り目', 'p線分AB の まん中を 通って、AB と 直角に 交わる 線', 'p2本の 木の、どちらの 根もとからも 同じ きょりに まく ロープの 線', 'p三角形ABC の 中で、頂点A と 頂点B から 同じ きょりに ある 点を 全部 つないだ 線'],
      ['a1つの 点から 分かれる 2本の 道の 間で、どちらの 道からも 同じ きょりに ある 所を つないだ 線', 'a紙に かいた 角の 2つの 辺が、ぴったり 重なる ように 折った ときの 折り目', 'aおうぎ形の ピザを、同じ 形の 2つに 切り分ける 線', 'a部屋の すみから、両がわの かべと いつも 同じ きょりを 保って 進む ロボットの 道', 'a三角形ABC の 中で、辺AB と 辺AC から 同じ きょりに ある 点を 全部 つないだ 線', 'a時計の 長い はりと 短い はりが 作る 角を、同じ 大きさの 2つに 分ける 線', 'a2つの まっすぐな 線が 交わって できた 角を、ちょうど 半分に する 線'],
      ['l家から、まっすぐな 川まで 行く いちばん 短い 道', 'l三角形ABC の 底辺を BC と した ときの、頂点A からの 高さ', 'l直線の 外に ある 点P を 通って、その 直線と 直角に 交わる 線', 'lまっすぐな 道の わきの 1つの 点から、道と 直角に のびる さくの 線', 'l沖の 船から、まっすぐな 海岸までの きょりを はかる 線', 'l点P を 中心に、直線に ちょうど ふれる 円を かく ときの、ふれる 所までの 半径', 'l電柱の 上の はしから、平らな 地面に まっすぐ おろした 線']][w]);
    const c = ['垂直二等分線', '角の 二等分線', '垂線'], D = ['con-two-points', 'con-angle', 'con-point-line'], E = ['2つの 点から 同じ きょりの 話か どうかを 見直そう', '2つの 線に はさまれた 角が あるかを 見直そう', '1つの 点から、1本の 線へ 引く 話かを 見直そう'];
    return {
      text: '「' + z.slice(1) + '」を かきたい。使う 作図は どれか。',
      choices: c.map(function (s, i) { return i === w ? { text: s, ok: true } : { text: s, tag: D[i], msg: E[i] }; }), cols: 1,
      verify: function () { return 'pal'.indexOf(z.charAt(0)) === w; },
      hint: '何から 同じ きょりか、何と 直角かを 考える',
      explain: [['2つの 点から 同じ きょりに ある 点は、まん中を 通る 直角な 線の 上に ならぶ', '角の 2つの 辺から 同じ きょりに ある 点は、角を 半分に 分ける 線の 上に ならぶ', '点から 線までの いちばん 短い 線は、その 線と 直角に 交わる'][w], '答えは ' + c[w]]
    };
  }
};

types['hj-sector-arc'] = {
  name: '円周から弧の長さを求める', level: 2,
  gen: function (R) {
    /* L … [分子, 分母]。円周は 分母の 倍数 */
    const G = M.geo, v = pickUntil(function () { return [R.pick([[1, 3], [1, 4], [1, 5], [1, 6], [1, 8], [1, 9], [1, 10], [1, 12], [2, 3], [3, 4], [2, 5]]), R.int(2, 9)]; }, function (v) { const q = v[0][1]; return q * v[1] >= 12 && q * v[1] <= 72 && v[0][0] * v[1] !== q && v[1] !== q; }, [[1, 6], 4]), p = v[0][0], q = v[0][1], n = v[1], l = q * n, c = 360 * p / q, k = p * n, ans = String(k), t = 15 * R.int(0, 23), O = [0, 0], S = [O], U2 = [];
    for (let i = 0; i <= c; i += 2) { S.push(G.on(O, 3, t + i)); U2.push(G.on(O, 3, t + i)); } if (c % 2) { S.push(G.on(O, 3, t + c)); U2.push(G.on(O, 3, t + c)); }
    const I = [{ t: 'circle', c: O, r: 3, color: 'dim' }, { t: 'poly', pts: S, fill: true }, { t: 'curve', pts: U2, color: 'acc' }];
    if (c < 100) { const o = { t: 'angle', at: O, a: S[1], b: S[S.length - 1], label: c + '°', color: 'fg' }; if (c < 49.8) o.r = c < 36 ? 34 : 26; I.push(o); } else { const B = []; for (let i = 0; i <= 60; i++) B.push(G.on(O, 0.7, t + c * i / 60)); I.push({ t: 'curve', pts: B, color: 'fg' }, { t: 'text', p: G.on(O, 1.5, t + c / 2), s: c + '°', color: 'fg' }); }
    let a = 0; for (let i = 1; i < U2.length; i++) a += G.angleDeg(O, U2[i - 1], U2[i]);     /* 検算：かいた 弧の 角を 細かく 足して、円周に かける */
    return {
      text: '図の 円の 円周は ' + l + 'cm。中心角が ' + c + '° の おうぎ形の、弧の 長さは 何cm か。', form: '□ cm', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [Math.round(a * l / 360 * 1e6) / 1e6],
      hint: '中心角が、1周の 360° の どれだけかを 見る。弧も 円周の 同じだけ',
      explain: [c + '° は、360° の {' + p + '/' + q + '}', '弧も 円周の {' + p + '/' + q + '} で ' + l + ' ÷ ' + q + (p === 1 ? '' : ' × ' + p) + ' = ' + k + '。答えは ' + k + 'cm'],
      mistakes: U.mistakes([ans], [{ answers: [String(l - k)], tag: 'sector-rest', msg: '残りの 部分を 答えて いないか 見直そう' }, { answers: [String(2 * k)], tag: 'sector-half', msg: '1周が 何度かを 見直そう' }, p > 1 ? { answers: [String(n)], tag: 'sector-one', msg: '1つ分で、止まって いないか 見直そう' } : null])
    };
  }
};

/* ==================== まどかの塔 ボス 塔の時計師エンシュウサイ ==================== */

types['hj-sector-len'] = {
  name: 'おうぎ形の弧の長さと面積', level: 3,
  gen: function (R) {
    /* k … 0：弧の 長さ 1：面積。r … 半径、c … 中心角。s … 0：図だけ 1から 3：場面。答えは 整数 × π で、1π は 出さない */
    const k = R.chance(0.5) ? 1 : 0, s = R.chance(0.5) ? 0 : R.int(1, 3), G = M.geo;
    const v = pickUntil(function () { return [R.int(3, 18), R.pick([30, 40, 45, 60, 72, 80, 90, 100, 108, 120, 135, 140, 144, 150, 160, 200, 210, 216, 225, 240, 270, 300])]; },
      function (v) { const r = v[0], c = v[1], n = k ? r * r * c / 360 : 2 * r * c / 360; return Math.round(n) === n && n >= 2 && n <= 90 && !(r === 6 && c === 60) && !(k === 0 && r === 4) && (r <= 12 || k === 0); }, [9, 80]);
    const r = v[0], c = v[1], w = k ? r * r : 2 * r, m = w * c / 360, ans = String(m), u = s === 3 ? 'm' : 'cm', t = 15 * R.int(0, 23);
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    let d = 1; for (let i = 2; i <= c; i++) if (c % i === 0 && 360 % i === 0) d = i;
    const p = c / d, q = 360 / d, F = '{' + p + '/' + q + '}', O = [0, 0], S = [O]; for (let i = 0; i <= c; i += 1) S.push(G.on(O, 3, t + i));
    const I = [{ t: 'poly', pts: S, fill: true }, L(O, S[1], G.on(O, 1.5, t + 20), r + u)];
    if (c < 100) I.push(A(O, S[1], S[S.length - 1], c + '°', 'fg')); else { const B = []; for (let i = 0; i <= 60; i++) B.push(G.on(O, 0.7, t + c * i / 60)); I.push({ t: 'curve', pts: B, color: 'fg' }, { t: 'text', p: G.on(O, 1.4, t + c / 2), s: c + '°', color: 'fg' }); }
    let n = 0; for (let i = 1; i + 1 < S.length; i++) { const e = G.angleDeg(O, S[i], S[i + 1]) * Math.PI / 180 * r; n += k ? e * r / 2 : e; }     /* 検算：弧を 1° ずつに 分けて 足す。面積は、細い 三角形に 分けて 足す */
    const E = [[k ? 2 * r * c / 360 : r * r * c / 360, 'sector-len-area', '弧の 長さと 面積を、とりちがえて いないか 見直そう'], [w, 'sector-whole', '円の 全体で、止まって いないか 見直そう'], [k ? 2 * r * r * c / 360 : r * c / 360, 'sector-two', k ? '円の 面積は、半径を 何回 使うかを 見直そう' : '円周は、直径の 何倍かを 見直そう']];
    return {
      text: (s ? '半径 ' + r + u + '、中心角 ' + c + '° の おうぎ形の ' + ['', '旗', 'チョコレート', '花だん'][s] + 'が ある。' + (k ? 'この ' + ['', '旗', 'チョコレート', '花だん'][s] + 'の 面積は 何' + u + '^2 か。' : '丸い ふちの 長さは 何' + u + ' か。') : '図の おうぎ形の ' + (k ? '面積は 何cm^2 か。' : '弧の 長さは 何cm か。')) + 'π を 使って 答えよ。',
      form: '□π ' + u + (k ? '^2' : ''), answers: [ans],
      fig: { type: 'geo', items: I },
      num: [Math.round(n / Math.PI * 1e6) / 1e6],
      hint: '先に、おうぎ形が 円の 何分の いくつかを 出す',
      explain: ['中心角から、円の {' + c + '/360} = ' + F, (k ? '円の 面積は π × ' + r + ' × ' + r + ' = ' + w + 'π' : '円周は 2 × π × ' + r + ' = ' + w + 'π'), w + ' ÷ ' + q + (p === 1 ? '' : ' × ' + p) + ' = ' + m + ' なので、答えは ' + m + 'π ' + u + (k ? '^2' : '')],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return Math.round(e[0]) === e[0] && e[0] > 1 && e[0] !== m && !E.slice(0, i).some(function (z) { return z[0] === e[0]; }); }).map(function (e) { return { answers: [String(e[0])], tag: e[1], msg: e[2] }; }))
    };
  }
};

types['hj-circ-same'] = {
  name: '直径と同じ弧の円周角', level: 3,
  gen: function (R) {
    /* 直径の はしを P、Q、円の 上の 点を S、T と する。角QPS = a、角PTS = 90 - a。
       k … 0：角QPS から 角PTS 1：角PTS から 角QPS。e … 0：線を 足さない 1：線QS も かく 2：線QT も かく（どの 弧かを まよわせる）。
       v … [a, T の 場所] */
    const k = R.chance(0.5) ? 1 : 0, e = R.pick([0, 1, 2]), G = M.geo;
    /* Z … 点 p から 線分 ab までの きょり。O … 中心の 点と 文字。線からも、まん中の 角の 文字からも、いちばん はなれた 向きに 文字を 置く */
    const Z = function (p, a, b) { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y))); return G.dist(p, [a[0] + x * t, a[1] + y * t]); };
    const O = function (I) { let m = -1, w = [0, 1]; for (let i = 0; i < 24; i++) { const c = G.on([0, 0], 0.6, 15 * i); let n = 9; I.forEach(function (q) { if (q.t === 'seg') n = Math.min(n, Z(c, q.a, q.b)); if (q.t === 'angle' && G.dist(q.at, [0, 0]) < 0.01) { const e = G.mid(q.a, q.b), l = G.dist(e, [0, 0]); n = Math.min(n, l < 0.01 ? 9 : G.dist(c, [e[0] / l * 1.1, e[1] / l * 1.1]) * 0.7); } }); if (n > m) { m = n; w = c; } } return { t: 'point', p: [0, 0], label: 'O', away: [-w[0], -w[1]] }; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    const F = function (v, f) { return [f(0), f(180), f(180 - 2 * v[0]), f(180 + v[1])]; }, H = function (p, a, b) { const n = G.angleDeg(p, a, b), d = ((n < 36 ? 34 : n < 49.8 ? 26 : 17) + 14) / 24, x = G.lerp(p, a, 1 / G.dist(p, a)), y = G.lerp(p, b, 1 / G.dist(p, b)), m = G.mid(x, y); return G.lerp(p, m, d / G.dist(p, m)); };     /* H … 角の 文字の だいたいの 場所 */
    const v = pickUntil(function () { return [R.chance(0.6) ? 5 * R.int(6, 12) : R.int(30, 60), R.int(40, 140)]; },
      function (v) { const D = F(v, function (d) { return G.on([0, 0], 3, d); }); return v[0] !== 45 && v[0] !== 35 && Z([0, 0], D[2], D[3]) >= 0.6 && Z(H(D[0], D[1], D[2]), D[2], D[3]) >= 0.7 && Z(H(D[3], D[0], D[2]), D[0], D[1]) >= 0.6; }, [40, 60]);
    const a = v[0], b = 90 - a, t = 15 * R.int(0, 23), g = R.chance(0.5) ? -1 : 1, D = F(v, function (d) { return G.on([0, 0], 3, t + g * d); }), P = D[0], Q = D[1], S = D[2], T = D[3], C = [0, 0];
    const f = R.chance(0.5), h = R.chance(0.5), N = [f ? 'A' : 'B', f ? 'B' : 'A', h ? 'C' : 'D', h ? 'D' : 'C'], I = [{ t: 'circle', c: C, r: 3 }, { t: 'seg', a: P, b: Q }, { t: 'seg', a: P, b: S }, { t: 'seg', a: P, b: T }, { t: 'seg', a: S, b: T }];
    if (e) I.push({ t: 'seg', a: Q, b: e === 1 ? S : T });
    I.push(O(I), A(P, Q, S, k ? 'x' : a + '°', k ? 'acc' : 'fg'), A(T, P, S, k ? b + '°' : 'x', k ? 'fg' : 'acc'));
    D.forEach(function (p, i) { I.push({ t: 'point', p: p, label: N[i], away: C }); });
    const n = k ? b : a, m = 90 - n, ans = String(m), y = function (i, j, l) { return '角' + N[i] + N[j] + N[l]; }, J = N[0] < N[2] ? N[0] + N[2] : N[2] + N[0];
    const E = [[n, 'same-wrong-arc', 'どの 弧に 対する 円周角かを 見直そう'], [180 - n, 'dia-no-90', '直径に 対する 円周角の 大きさを 使ったか 見直そう'], [2 * n, 'circ-double', '円周角と 中心角を、とりちがえて いないか 見直そう']];
    return {
      text: '図の AB は 円の 直径で、点O は 中心。x は 何度か。',
      form: 'x = □°', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [k ? G.angleDeg(P, Q, S) : G.angleDeg(T, P, S)],     /* 検算：かいた 図の 角を はかる */
      hint: '直径に 対する 円周角と、同じ 弧に 対する 円周角の 2つを さがす',
      explain: k ? ['弧' + J + ' に 対する 円周角なので、' + y(0, 1, 2) + ' も ' + b + '°', '直径AB に 対する 円周角なので、' + y(0, 2, 1) + ' は 90°', '残りは 180 - 90 - ' + b + ' = ' + a + ' なので、答えは x = ' + a + '°'] : ['直径AB に 対する 円周角なので、' + y(0, 2, 1) + ' は 90°', '残りの ' + y(0, 1, 2) + ' は 180 - 90 - ' + a + ' = ' + b, 'x も、同じ 弧' + J + ' に 対する 円周角。答えは x = ' + b + '°'],
      mistakes: U.mistakes([ans], E.filter(function (q, i) { return q[0] !== m && !E.slice(0, i).some(function (z) { return z[0] === q[0]; }); }).map(function (q) { return { answers: [String(q[0])], tag: q[1], msg: q[2] }; }))
    };
  }
};

/* ==================== 図の 文字の 重なりを なくす ====================
   円の 図は、向きに よって 角の 数字や 点の 名前が、線や ほかの 文字に ふれる ことが ある。画面に 出る 図を いちど 作って、
   文字の 場所と 線の 場所を くらべ、ふれて いたら 問題を 作り直す（40回まで）。types と いっしょに、この まとまりも 写す */
(function (ids) {
  const wide = function (s) { return Array.from(s).reduce(function (n, c) { return n + (c === '°' ? 0.35 : c === 'm' ? 0.85 : 0.56); }, 0); };
  const clear = function (fig) {
    const s = M.figure.svg(fig), b = [], L = [], tx = /<text x="([-\d.]+)" y="([-\d.]+)"([^>]*)>([^<]*)</g, ln = /<line[^>]*x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g, pl = /<poly(gon|line) points="([^"]*)"/g, ci = /<circle cx="([-\d.]+)" cy="([-\d.]+)" r="([\d.]+)"/g; let m;
    while ((m = tx.exec(s))) { const z = Number((/font-size="([\d.]+)"/.exec(m[3]) || [0, 13])[1]), w = wide(m[4]) * z / 2, x = Number(m[1]), y = Number(m[2]), h = z * 0.36; b.push([x - w, y - h, x + w, y + h]); }
    while ((m = ln.exec(s))) L.push([[Number(m[1]), Number(m[2])], [Number(m[3]), Number(m[4])]]);
    while ((m = pl.exec(s))) { const p = m[2].trim().split(' ').map(function (q) { return q.split(',').map(Number); }); for (let i = m[1] === 'gon' ? 0 : 1; i < p.length; i++) L.push([p[(i + p.length - 1) % p.length], p[i]]); }
    while ((m = ci.exec(s))) { const x = Number(m[1]), y = Number(m[2]), r = Number(m[3]); if (r > 10) for (let i = 0; i < 72; i++) L.push([[x + r * Math.cos(i * Math.PI / 36), y + r * Math.sin(i * Math.PI / 36)], [x + r * Math.cos((i + 1) * Math.PI / 36), y + r * Math.sin((i + 1) * Math.PI / 36)]]); }
    const hit = function (q, l) { const n = Math.ceil(Math.max(Math.abs(l[1][0] - l[0][0]), Math.abs(l[1][1] - l[0][1]))) || 1; for (let i = 0; i <= n; i++) { const x = l[0][0] + (l[1][0] - l[0][0]) * i / n, y = l[0][1] + (l[1][1] - l[0][1]) * i / n; if (x > q[0] && x < q[2] && y > q[1] && y < q[3]) return true; } return false; };
    return b.every(function (p, i) { return !L.some(function (l) { return hit(p, l); }) && b.slice(i + 1).every(function (q) { return p[0] >= q[2] || q[0] >= p[2] || p[1] >= q[3] || q[1] >= p[3]; }); });
  };
  ids.forEach(function (id) { const gen = types[id].gen; types[id].gen = function (R, opt) { let q = gen(R, opt); for (let i = 0; i < 40 && !clear(q.fig); i++) q = gen(R, opt); return q; }; });
})(['hj-circ-ins', 'hj-circ-cen', 'hj-circ-dia', 'hj-sector-frac', 'hj-sector-len', 'hj-circ-same']);

/* はじまりの大地 ④ 形の丘  問題の型 その5（26回目）
   ちょっかくの神殿 7型。1階は level 1、2階は level 2、ボスは level 3。
   U と pickUntil は、コースファイルの先頭に ある 前提。図の 道具は M.geo だけを 使う。拡張子は .txt だが、中身は JavaScript。
   決まり … √ の 答えは、いちばん 簡単な 形だけ（1√7 や √1 は 出さない）。まだ 簡単に できる 形は、数の浜と 同じで「入れ直し」に なるので、誤答に 入れない。
             √ が 出る 型は、答えが 整数の ときも √ の キーを 出す（キーで 答えの 形が 分からない ように）。
             図の 辺の 長さの 割合と 角度は、問題の 数と 同じ。向きは 15° ずつ 回し、半分は うら返す。
   どの型も、問題は 自作。 */

/* ==================== ちょっかくの神殿 1階 ==================== */

/* ---- ちょっかくカラス ---- */
types['hj-pyth-hyp'] = {
  name: '斜辺の2乗を求める', level: 1,
  gen: function (R) {
    /* k … 0：直角三角形 1：長方形の 対角線。p、q … 直角を はさむ 2つの 辺。c … 斜辺の 文字 */
    const k = R.pick([0, 0, 0, 1, 1]), G = M.geo, c = k ? R.pick(['d', 'x', 'c']) : R.pick(['c', 'x', 'y', 'h', 'a']);
    const v = pickUntil(function () { return [R.int(2, 10), R.int(2, 10)]; }, function (v) { const a = Math.min(v[0], v[1]), b = Math.max(v[0], v[1]); return a !== b && a / b >= (k ? 0.6 : 0.29) && !(a === 3 && b === 5); }, [5, 7]), p = v[0], q = v[1], m = p * p + q * q, ans = String(m);
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* B … 形の 大きさを そろえて まん中に 置く。2つ目に、何倍に したかを 返す */
    const B = function (S) { const x = function (i, f) { return f.apply(null, S.map(function (p) { return p[i]; })); }, a = x(0, Math.min), b = x(0, Math.max), c = x(1, Math.min), d = x(1, Math.max), z = Math.min(7 / (b - a), 4.6 / (d - c)); return [S.map(function (p) { return [(p[0] - (a + b) / 2) * z, (p[1] - (c + d) / 2) * z]; }), z]; };
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const F = B(T([[0, 0], [p, 0], [0, q], [p, q]], 15 * R.int(0, 23), R.chance(0.5) ? -1 : 1)), S = F[0], I = k ? [{ t: 'poly', pts: [S[0], S[1], S[3], S[2]], fill: true }, { t: 'seg', a: S[1], b: S[2], color: 'acc' }] : [{ t: 'poly', pts: [S[0], S[1], S[2]], fill: true }];
    I.push({ t: 'right', at: S[0], a: S[1], b: S[2] }, L(S[0], S[1], S[2], String(p)), L(S[0], S[2], S[1], String(q)), L(S[1], S[2], S[0], c, 'acc'));
    const E = [[(p + q) * (p + q), 'pyth-sum-square', '足してから 2乗して いないか 見直そう'], [2 * (p + q), 'sq-double', '2乗を 2倍と まちがえて いないか 見直そう'], [Math.abs(p * p - q * q), 'pyth-minus', '足すのか、ひくのかを 見直そう']];
    return {
      text: k ? '図の 長方形で、対角線の 長さは ' + c + '。' + c + '^2 の 値を 求めよ。' : '図の 直角三角形で、斜辺の 長さは ' + c + '。' + c + '^2 の 値を 求めよ。',
      form: c + '^2 = □', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [Math.round(Math.pow(G.dist(S[1], S[2]) / F[1], 2) * 1e6) / 1e6],     /* 検算：かいた 図の 斜辺を はかる */
      hint: '3つの 辺に 正方形を かくと、小さい 2つの 広さの 和が、大きい 1つと 同じ',
      explain: [k ? '対角線は、直角三角形の 斜辺に なる。2つの 辺の 2乗を 足す' : '斜辺の 2乗は、ほかの 2つの 辺の 2乗の 和', p + '^2 + ' + q + '^2 = ' + p * p + ' + ' + q * q + ' = ' + m + ' なので、答えは ' + c + '^2 = ' + m],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return e[0] !== m && !E.slice(0, i).some(function (z) { return z[0] === e[0]; }); }).map(function (e) { return { answers: [String(e[0])], tag: e[1], msg: e[2] }; }))
    };
  }
};

types['hj-pyth-leg2'] = {
  name: '残りの辺の2乗を求める', level: 1,
  gen: function (R) {
    /* k … 0：直角三角形 1：長方形。h … 斜辺（対角線）、p … 分かって いる 辺。c … 求める 辺の 文字 */
    const k = R.pick([0, 0, 0, 1, 1]), G = M.geo, c = R.pick(['x', 'y', 'a', 'b', 'c']);
    const v = pickUntil(function () { return [R.int(4, 12), R.int(2, 11)]; }, function (v) { const r = v[1] / v[0]; return r >= (k ? 0.52 : 0.32) && r <= (k ? 0.85 : 0.94) && !(v[0] === 7 && v[1] === 3); }, [8, 5]), h = v[0], p = v[1], m = h * h - p * p, ans = String(m), q = Math.sqrt(m);
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* B … 形の 大きさを そろえて まん中に 置く。2つ目に、何倍に したかを 返す */
    const B = function (S) { const x = function (i, f) { return f.apply(null, S.map(function (p) { return p[i]; })); }, a = x(0, Math.min), b = x(0, Math.max), c = x(1, Math.min), d = x(1, Math.max), z = Math.min(7 / (b - a), 4.6 / (d - c)); return [S.map(function (p) { return [(p[0] - (a + b) / 2) * z, (p[1] - (c + d) / 2) * z]; }), z]; };
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const F = B(T([[0, 0], [p, 0], [0, q], [p, q]], 15 * R.int(0, 23), R.chance(0.5) ? -1 : 1)), S = F[0], I = k ? [{ t: 'poly', pts: [S[0], S[1], S[3], S[2]], fill: true }, { t: 'seg', a: S[1], b: S[2] }] : [{ t: 'poly', pts: [S[0], S[1], S[2]], fill: true }];
    I.push({ t: 'right', at: S[0], a: S[1], b: S[2] }, L(S[0], S[1], S[2], String(p)), L(S[0], S[2], S[1], c, 'acc'), L(S[1], S[2], S[0], String(h)));
    const E = [[h * h + p * p, 'pyth-which-hyp', '斜辺が どれかを 見直そう'], [(h - p) * (h - p), 'pyth-sum-square', 'ひいてから 2乗して いないか 見直そう'], [2 * (h - p), 'sq-double', '2乗を 2倍と まちがえて いないか 見直そう']];
    return {
      text: k ? '図の 長方形で、対角線は ' + h + '。' + c + '^2 の 値を 求めよ。' : '図の 直角三角形で、' + c + '^2 の 値を 求めよ。',
      form: c + '^2 = □', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [Math.round(Math.pow(G.dist(S[0], S[2]) / F[1], 2) * 1e6) / 1e6],     /* 検算：かいた 図の 辺を はかる */
      hint: '直角の 向かいに ある 辺が 斜辺。いちばん 長い 辺を さがす',
      explain: ['斜辺は ' + h + '。斜辺の 2乗から、分かって いる 辺の 2乗を ひく', h + '^2 - ' + p + '^2 = ' + h * h + ' - ' + p * p + ' = ' + m + ' なので、答えは ' + c + '^2 = ' + m],
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return e[0] !== m && !E.slice(0, i).some(function (z) { return z[0] === e[0]; }); }).map(function (e) { return { answers: [String(e[0])], tag: e[1], msg: e[2] }; }))
    };
  }
};

/* ---- しゃへんシャチ ---- */
types['hj-pyth-root'] = {
  name: '2乗の値から長さを求める', level: 1,
  gen: function (R) {
    /* v … [√ の 外の 数, 中の 数]。中が 1 なら 整数。整数と √ を 半分ずつ。s … 0：式だけ 1：正方形の 面積から */
    const e = R.chance(0.5), s = R.chance(0.45) ? 1 : 0, c = s ? 'x' : R.pick(['x', 'y', 'a', 'c', 'h']);
    const v = e ? [R.int(3, 12), 1] : R.pick([[2, 2], [2, 3], [2, 6], [2, 7], [2, 10], [3, 2], [3, 3], [3, 5], [3, 6], [3, 7], [4, 2], [4, 3], [5, 2], [5, 3], [6, 2], [1, 5], [1, 7], [1, 10], [1, 13], [1, 15]]);
    const sh = function (k, n) { return (k === 1 ? '' : k) + (n < 10 ? '√' + n : '√{' + n + '}'); }, st = function (k, n) { return n === 1 ? String(k) : (k === 1 ? '' : k) + '√' + n; };     /* sh … 画面の 書き方。st … 答えの 形 */
    const sq = function (N) { let k = 1; for (let i = 2; i * i <= N; i++) if (N % (i * i) === 0) k = i; return [k, N / (k * k)]; };     /* √N を k√n に 直す */
    const k = v[0], n = v[1], N = k * k * n, ans = st(k, n), W = n === 1 ? String(k) : sh(k, n);
    const E = [[N % 2 === 0 ? String(N / 2) : '', 'sq-double', '2乗を 2倍と まちがえて いないか 見直そう'], [String(N), 'sqrt-forget', '2乗の 値を、そのまま 答えて いないか 見直そう'], [n > 1 && k > 1 ? st(k * k, n) : '', 'sqrt-sq-out', '2乗の 数を、そのまま √の 外に 出して いないか 見直そう']];
    const o = {
      text: s ? '図の 正方形の 面積は ' + N + 'cm^2。1つの 辺の 長さ x は 何cm か。' : '直角三角形の 辺の 長さ ' + c + ' は、' + c + '^2 = ' + N + ' に なる。' + c + ' を 求めよ。',
      form: c + ' = □' + (s ? ' cm' : ''), answers: [ans], keys: ['√'],
      num: [Math.sqrt(N)],
      hint: '2乗して ' + N + ' に なる 正の 数を さがす。整数で なければ √ で 書く',
      explain: n === 1 ? [k + ' × ' + k + ' = ' + N, '長さは 正の 数なので、答えは ' + c + ' = ' + W + (s ? ' cm' : '')] : k === 1 ? ['2乗して ' + N + ' に なる 正の 数は ' + W, '√の 中は、これより 小さく できない。答えは ' + c + ' = ' + W + (s ? ' cm' : '')] : ['2乗して ' + N + ' に なる 正の 数は ' + sh(1, N), N + ' = ' + k * k + ' × ' + n + ' で、√' + (k > 3 ? '{' + k * k + '}' : k * k) + ' = ' + k + ' を √の 外に 出す', '答えは ' + c + ' = ' + W + (s ? ' cm' : '')],
      mistakes: U.mistakes([ans], E.filter(function (z) { return z[0] !== '' && z[0] !== ans; }).map(function (z) { return { answers: [z[0]], tag: z[1], msg: z[2] }; }))
    };
    if (s) o.fig = { type: 'geo', items: [{ t: 'poly', pts: [[0, 0], [4, 0], [4, 4], [0, 4]], fill: true }, { t: 'text', p: [2, 2], s: N + 'cm²' }, { t: 'text', p: [2, -0.6], s: 'x', color: 'acc' }] };
    return o;
  }
};

/* ==================== ちょっかくの神殿 2階 じょうぎネズミ ==================== */

types['hj-tri-45'] = {
  name: '45°の直角三角形', level: 2,
  gen: function (R) {
    /* k … 0：短い 辺 m から 斜辺 m√2 1：斜辺 m√2 から 短い 辺 m 2：短い 辺から もう 1つの 辺 3：短い 辺 m√2 から 斜辺 2m
       4：短い 辺 m√2 から もう 1つの 辺 m√2。答えに √ が 残るのは 0 と 4 で、合わせて 半分 */
    const k = R.pick([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 3, 3, 3, 4, 4]), G = M.geo, m = pickUntil(function () { return R.int(2, 15); }, function (m) { return !(k === 0 && m === 3) && (k < 3 || m <= 10); }, 5);
    const sh = function (k, n) { return (k === 1 ? '' : k) + (n < 10 ? '√' + n : '√{' + n + '}'); }, st = function (k, n) { return n === 1 ? String(k) : (k === 1 ? '' : k) + '√' + n; };     /* sh … 画面の 書き方。st … 答えの 形 */
    const sq = function (N) { let k = 1; for (let i = 2; i * i <= N; i++) if (N % (i * i) === 0) k = i; return [k, N / (k * k)]; };     /* √N を k√n に 直す */
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* B … 形の 大きさを そろえて まん中に 置く。2つ目に、何倍に したかを 返す */
    const B = function (S) { const x = function (i, f) { return f.apply(null, S.map(function (p) { return p[i]; })); }, a = x(0, Math.min), b = x(0, Math.max), c = x(1, Math.min), d = x(1, Math.max), z = Math.min(7 / (b - a), 4.6 / (d - c)); return [S.map(function (p) { return [(p[0] - (a + b) / 2) * z, (p[1] - (c + d) / 2) * z]; }), z]; };
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    const F = B(T([[0, 0], [1, 0], [0, 1]], 15 * R.int(0, 23), R.chance(0.5) ? -1 : 1)), S = F[0], f = R.chance(0.5) ? 1 : 2, r = sh(m, 2);
    const g = k === 1 || k > 2 ? r : String(m), I = [{ t: 'poly', pts: S, fill: true }, { t: 'right', at: S[0], a: S[1], b: S[2] }, A(S[f], S[0], S[3 - f], '45°', 'fg')], H = L(S[1], S[2], S[0], k === 1 ? g : 'x', k === 1 ? undefined : 'acc');
    const y = g.replace(/[{}]/g, '');
    I.push(L(S[0], S[1], S[2], k === 1 ? 'x' : y, k === 1 ? 'acc' : undefined)); if (k === 2 || k === 4) I.push(L(S[0], S[2], S[1], 'x', 'acc')); else { H.s = H.s.replace(/[{}]/g, ''); I.push(H); }
    const ans = k === 0 || k === 4 ? st(m, 2) : String(k === 3 ? 2 * m : m), E = [[[String(2 * m), 'tri-two', '辺の 比が 2倍か √2倍かを 見直そう'], [st(m, 3), 'tri-other', 'どの 三角形の 辺の 比を 使うかを 見直そう']], [[String(2 * m), 'tri-times', 'かけるのか、わるのかを 見直そう'], [st(m, 3), 'tri-other', 'どの 三角形の 辺の 比を 使うかを 見直そう']], [[st(m, 2), 'tri-hyp', '聞かれて いるのは どの 辺かを 見直そう'], [String(2 * m), 'tri-two', '2つの 角が 同じ ときの、辺の 長さを 見直そう']], [[st(m, 2), 'tri-same', '斜辺は、短い 辺より 長いかを 見直そう'], [st(2 * m, 2), 'tri-root-mul', '√2 × √2 が いくつに なるか 見直そう']], [[String(2 * m), 'tri-hyp', '聞かれて いるのは どの 辺かを 見直そう'], [String(m), 'tri-times', '2つの 角が 同じ ときの、辺の 長さを 見直そう']]][k];
    return {
      text: '図の 直角三角形で、x の 長さを 求めよ。',
      form: 'x = □', answers: [ans], keys: ['√'],
      fig: { type: 'geo', items: I },
      num: [k === 0 ? G.dist(S[1], S[2]) / G.dist(S[0], S[1]) * m : k === 1 ? G.dist(S[0], S[1]) / G.dist(S[1], S[2]) * m * Math.sqrt(2) : k === 2 || k === 4 ? G.dist(S[0], S[2]) / G.dist(S[0], S[1]) * m * (k === 4 ? Math.sqrt(2) : 1) : G.dist(S[1], S[2]) / G.dist(S[0], S[1]) * m * Math.sqrt(2)],     /* 検算：かいた 図の 長さの 割合を 使う */
      hint: '正方形を ななめに 半分に 切った 形。辺の 比は 1 : 1 : √2',
      explain: ['残りの 角も 45° で、2つの 短い 辺は 同じ 長さ', k === 0 ? '斜辺は、短い 辺の √2倍。答えは x = ' + r : k === 1 ? '斜辺 ' + r + ' は、短い 辺の √2倍。答えは x = ' + m : k === 2 ? 'x は、もう 1つの 短い 辺と 同じ。答えは x = ' + m : k === 4 ? 'x は、もう 1つの 短い 辺と 同じ。答えは x = ' + r : r + ' × √2 = ' + m + ' × 2 = ' + 2 * m + ' なので、答えは x = ' + 2 * m],
      mistakes: U.mistakes([ans], E.map(function (z) { return { answers: [z[0]], tag: z[1], msg: z[2] }; }))
    };
  }
};

types['hj-tri-30'] = {
  name: '30°・60°の直角三角形', level: 2,
  gen: function (R) {
    /* いちばん 短い 辺 m、斜辺 2m、もう 1つの 辺 m√3。
       k … 0：短い 辺から 斜辺 1：斜辺から 短い 辺 2：短い 辺から もう 1つの 辺 3：斜辺から もう 1つの 辺 4：もう 1つの 辺から 短い 辺 */
    const k = R.pick([0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4]), G = M.geo, m = pickUntil(function () { return R.int(2, 12); }, function (m) { return m > 2 || k === 0 || k === 3; }, 5);
    const sh = function (k, n) { return (k === 1 ? '' : k) + (n < 10 ? '√' + n : '√{' + n + '}'); }, st = function (k, n) { return n === 1 ? String(k) : (k === 1 ? '' : k) + '√' + n; };     /* sh … 画面の 書き方。st … 答えの 形 */
    const sq = function (N) { let k = 1; for (let i = 2; i * i <= N; i++) if (N % (i * i) === 0) k = i; return [k, N / (k * k)]; };     /* √N を k√n に 直す */
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* B … 形の 大きさを そろえて まん中に 置く。2つ目に、何倍に したかを 返す */
    const B = function (S) { const x = function (i, f) { return f.apply(null, S.map(function (p) { return p[i]; })); }, a = x(0, Math.min), b = x(0, Math.max), c = x(1, Math.min), d = x(1, Math.max), z = Math.min(7 / (b - a), 4.6 / (d - c)); return [S.map(function (p) { return [(p[0] - (a + b) / 2) * z, (p[1] - (c + d) / 2) * z]; }), z]; };
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const A = function (p, q, r, s, c, n) { const o = { t: 'angle', at: p, a: q, b: r, label: s, color: c }; const d = M.geo.angleDeg(p, q, r); if (n) o.r = n; if (d < 49.8) o.r = d < 36 ? 34 : 26; return o; };     /* 50° より 小さい 角は、印を 大きく する */
    const F = B(T([[0, 0], [1, 0], [0, Math.sqrt(3)]], 15 * R.int(0, 23), R.chance(0.5) ? -1 : 1)), S = F[0], f = R.int(0, 2), r = sh(m, 3), W = [[0, 1], [1, 2], [0, 2]], N = [String(m), String(2 * m), st(m, 3)];
    const I = [{ t: 'poly', pts: S, fill: true }, { t: 'right', at: S[0], a: S[1], b: S[2] }]; if (f !== 1) I.push(A(S[1], S[0], S[2], '60°', 'fg')); if (f !== 0) I.push(A(S[2], S[0], S[1], '30°', 'fg'));
    const g = [0, 1, 0, 1, 2][k], w = [1, 0, 2, 2, 0][k], u = W[g], z = W[w]; I.push(L(S[u[0]], S[u[1]], S[3 - u[0] - u[1]], N[g]), L(S[z[0]], S[z[1]], S[3 - z[0] - z[1]], 'x', 'acc'));
    const ans = N[w], E = [[[st(m, 2), 'tri-other', 'どの 三角形の 辺の 比を 使うかを 見直そう'], [st(m, 3), 'tri-long', '聞かれて いるのは どの 辺かを 見直そう']], [[String(4 * m), 'tri-times', '2倍に するのか、半分に するのかを 見直そう'], [st(m, 3), 'tri-long', '聞かれて いるのは どの 辺かを 見直そう']], [[st(m, 2), 'tri-other', 'どの 三角形の 辺の 比を 使うかを 見直そう'], [String(2 * m), 'tri-hyp', '聞かれて いるのは どの 辺かを 見直そう']], [[String(m), 'tri-short', '短い 辺を 出した 所で、止まって いないか 見直そう'], [st(2 * m, 3), 'tri-no-half', '先に、いちばん 短い 辺を 出したか 見直そう']], [[String(3 * m), 'tri-times', 'かけるのか、わるのかを 見直そう'], [String(2 * m), 'tri-hyp', '聞かれて いるのは どの 辺かを 見直そう']]][k];
    return {
      text: '図の 直角三角形で、x の 長さを 求めよ。',
      form: 'x = □', answers: [ans], keys: ['√'],
      fig: { type: 'geo', items: I },
      num: [G.dist(S[z[0]], S[z[1]]) / G.dist(S[u[0]], S[u[1]]) * [m, 2 * m, m * Math.sqrt(3)][g]],     /* 検算：かいた 図の 長さの 割合を 使う */
      hint: '正三角形を 半分に 切った 形。辺の 比は、短い 方から 1 : √3 : 2',
      explain: ['いちばん 短い 辺は、30° の 角の 向かいに ある 辺', ['斜辺は その 2倍。' + m + ' × 2 = ' + 2 * m + ' なので、答えは x = ' + 2 * m, '斜辺の 半分。' + 2 * m + ' ÷ 2 = ' + m + ' なので、答えは x = ' + m, 'x は、短い 辺の √3倍。答えは x = ' + r, '短い 辺は ' + 2 * m + ' ÷ 2 = ' + m + '。x は その √3倍で、答えは x = ' + r, r + ' は、短い 辺の √3倍。答えは x = ' + m][k]],
      mistakes: U.mistakes([ans], E.map(function (z) { return { answers: [z[0]], tag: z[1], msg: z[2] }; }))
    };
  }
};

types['hj-pyth-check'] = {
  name: '直角三角形を見分ける', level: 2,
  gen: function (R) {
    /* g … 直角三角形に なる 3辺（2乗の 値）、n … ならない 3辺。長い 順に ならべず、小さい 順に 書く。√ は 1つまで */
    const g = R.pick([[9, 16, 25], [36, 64, 100], [25, 144, 169], [1, 4, 5], [1, 9, 10], [4, 9, 13], [4, 16, 20], [1, 16, 17], [4, 25, 29], [9, 25, 34], [7, 9, 16], [5, 4, 9], [11, 25, 36]]);
    const P = R.shuffle([[4, 9, 16], [16, 25, 36], [25, 36, 49], [36, 49, 81], [16, 36, 64], [25, 64, 81], [9, 25, 36], [49, 64, 100], [25, 25, 64], [16, 16, 36], [9, 9, 16], [4, 9, 15], [9, 16, 30], [4, 16, 19], [25, 81, 100]]).slice(0, 2);
    const q = function (N) { const r = Math.round(Math.sqrt(N)); if (r * r === N) return String(r); let k = 1; for (let i = 2; i * i <= N; i++) if (N % (i * i) === 0) k = i; const m = N / (k * k); return (k === 1 ? '' : k) + (m < 10 ? '√' + m : '√{' + m + '}'); };
    const T = function (v) { return v.map(function (n) { return q(n) + 'cm'; }).join('、'); }, L = R.shuffle([g].concat(P));
    const Z = function (v) { const s = v.slice().sort(function (a, b) { return a - b; }).map(Math.sqrt), c = (s[0] * s[0] + s[1] * s[1] - s[2] * s[2]) / (2 * s[0] * s[1]); return Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI; };     /* 検算：いちばん 大きい 角を 計算する */
    return {
      text: '3つの 辺の 長さ（cm）が つぎの 三角形の 中で、直角三角形は どれか。', expr: L.map(function (v) { return '(' + v.map(q).join(', ') + ')'; }).join('、'),
      choices: L.map(function (v) { return v === g ? { text: T(v), ok: true } : { text: T(v), tag: 'pyth-check', msg: '短い 2つの 辺の 2乗を 足して、長い 辺の 2乗と くらべよう' }; }), cols: 1,
      verify: function () { return L.every(function (v) { return (Math.abs(Z(v) - 90) < 1e-6) === (v === g); }); },
      hint: '2乗して くらべる。短い 2つを 足すと、いちばん 長い 辺の 2乗に なるか',
      explain: [T(g).replace(/cm/g, '') + ' を 2乗すると ' + g.join('、'), g[0] + ' + ' + g[1] + ' = ' + g[2] + ' で ちょうど 合う', '答えは ' + T(g)]
    };
  }
};

/* ==================== ちょっかくの神殿 ボス 神殿の棟梁サンヘイタ ==================== */

types['hj-pyth-full'] = {
  name: '直角三角形の辺の長さを求める', level: 3,
  gen: function (R) {
    /* k … 0：斜辺を 求める 1：残りの 辺を 求める。s … 0：図だけ 1、2：場面。e … 答えが 整数か（4割より 少なく する）。
       L … [分かって いる 数, 分かって いる 数, √ の 外, √ の 中] の 一覧 */
    const k = R.chance(0.5) ? 1 : 0, s = R.chance(0.5) ? 0 : R.int(1, 2), e = R.chance(0.35), G = M.geo;
    const sh = function (k, n) { return (k === 1 ? '' : k) + (n < 10 ? '√' + n : '√{' + n + '}'); }, st = function (k, n) { return n === 1 ? String(k) : (k === 1 ? '' : k) + '√' + n; };     /* sh … 画面の 書き方。st … 答えの 形 */
    const sq = function (N) { let k = 1; for (let i = 2; i * i <= N; i++) if (N % (i * i) === 0) k = i; return [k, N / (k * k)]; };     /* √N を k√n に 直す */
    const L0 = []; for (let a = 2; a <= 15; a++) for (let b = 2; b <= 15; b++) { const N = k ? a * a - b * b : a * a + b * b, h = k ? a : Math.sqrt(N), x = k ? b : Math.min(a, b), c = N > 0 ? sq(N) : [0, 0]; if (N > 3 && x / h >= 0.28 && x / h <= 0.94 && (c[1] === 1) === e && (e || a <= 12 && b <= 12 && (c[0] > 1 || N < 80)) && !(k === 0 && a * b === 24 && a + b === 10)) L0.push([a, b, c[0], c[1]]); }
    const v = R.pick(L0), a = v[0], b = v[1], N = k ? a * a - b * b : a * a + b * b, ans = st(v[2], v[3]), W = v[3] === 1 ? String(v[2]) : sh(v[2], v[3]), p = b, q = k ? Math.sqrt(N) : a, u = s ? (k === 0 && s === 2 ? 'km' : 'm') : '';
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* B … 形の 大きさを そろえて まん中に 置く。2つ目に、何倍に したかを 返す */
    const B = function (S) { const x = function (i, f) { return f.apply(null, S.map(function (p) { return p[i]; })); }, a = x(0, Math.min), b = x(0, Math.max), c = x(1, Math.min), d = x(1, Math.max), z = Math.min(7 / (b - a), 4.6 / (d - c)); return [S.map(function (p) { return [(p[0] - (a + b) / 2) * z, (p[1] - (c + d) / 2) * z]; }), z]; };
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    /* 場面の ある ときは、図の 向きを 場面に 合わせる（地面は 横、かべや さおは たて） */
    const F = B(T([[0, 0], [p, 0], [0, q]], s ? 0 : 15 * R.int(0, 23), k === 0 && s === 2 ? -1 : R.chance(0.5) ? -1 : 1)), S = F[0], I = [{ t: 'poly', pts: S, fill: true }, { t: 'right', at: S[0], a: S[1], b: S[2] }];
    I.push(L(S[0], S[1], S[2], p + u), L(S[0], S[2], S[1], k ? 'x' : a + u, k ? 'acc' : undefined), L(S[1], S[2], S[0], k ? a + u : 'x', k ? undefined : 'acc'));
    const z = sq(k ? a * a + b * b : Math.abs(a * a - b * b)), E = [[String(k ? a - b : a + b), 'pyth-no-square', '2乗してから 計算したか 見直そう'], [String(N), 'sqrt-forget', '2乗の 値を、そのまま 答えて いないか 見直そう'], [z[1] > 0 && a !== b ? st(z[0], z[1]) : '', 'pyth-which-hyp', '斜辺が どれかを 見直そう']];
    return {
      text: s === 0 ? '図の 直角三角形で、x の 長さを 求めよ。' : k ? ['', '長さ ' + a + 'm の はしごを、かべから ' + b + 'm はなして 立てかけた。はしごの 上の はしの 高さは 何m か。', 'さおの 上から、長さ ' + a + 'm の ロープを ぴんと はった。根もとから ' + b + 'm の 地面に とどいた。さおの 高さは 何m か。'][s] : ['', 'たて ' + a + 'm、横 ' + b + 'm の 長方形の 広場を、ななめに 横切る。その 道の 長さは 何m か。', '東へ ' + b + 'km、つぎに 北へ ' + a + 'km 進んだ。はじめの 所からの まっすぐな きょりは 何km か。'][s],
      form: s ? '□ ' + u : 'x = □', answers: [ans], keys: ['√'],
      fig: { type: 'geo', items: I },
      num: [(k ? G.dist(S[0], S[2]) : G.dist(S[1], S[2])) / F[1]],     /* 検算：かいた 図の 辺を はかる */
      hint: '斜辺が どれかを 見つけて、2乗の 式を 作る',
      explain: [k ? 'x^2 は、斜辺の 2乗から、もう 1つの 辺の 2乗を ひいた 数' : 'x^2 は、直角を はさむ 2つの 辺の 2乗の 和', a + '^2 ' + (k ? '-' : '+') + ' ' + b + '^2 = ' + a * a + (k ? ' - ' : ' + ') + b * b + ' = ' + N, (v[3] === 1 ? N + ' = ' + v[2] + ' × ' + v[2] : v[2] === 1 ? 'x は ' + sh(1, N) + ' で、これより 簡単に できない' : N + ' = ' + v[2] * v[2] + ' × ' + v[3]) + (v[3] === 1 || v[2] > 1 ? ' なので、' : '。') + '答えは ' + (s ? '' : 'x = ') + W + (s ? ' ' + u : '')],
      mistakes: U.mistakes([ans], E.filter(function (y, i) { return y[0] !== '' && y[0] !== ans && !E.slice(0, i).some(function (x) { return x[0] === y[0]; }); }).map(function (y) { return { answers: [y[0]], tag: y[1], msg: y[2] }; }))
    };
  }
};

types['hj-dist'] = {
  name: '座標の2点の距離', level: 3,
  gen: function (R) {
    /* 点A、点B は -6 から 6 の 整数の 点。a、b … 横と たての ちがい。e … 答えが 整数か */
    const e = R.chance(0.35), G = M.geo;
    const sh = function (k, n) { return (k === 1 ? '' : k) + (n < 10 ? '√' + n : '√{' + n + '}'); }, st = function (k, n) { return n === 1 ? String(k) : (k === 1 ? '' : k) + '√' + n; };     /* sh … 画面の 書き方。st … 答えの 形 */
    const sq = function (N) { let k = 1; for (let i = 2; i * i <= N; i++) if (N % (i * i) === 0) k = i; return [k, N / (k * k)]; };     /* √N を k√n に 直す */
    const L0 = []; for (let a = 1; a <= 9; a++) for (let b = 1; b <= 8; b++) { const c = sq(a * a + b * b); if ((c[1] === 1) === e && (e || c[0] > 1 || a * a + b * b < 80)) L0.push([a, b, c[0], c[1]]); }
    const L1 = L0.filter(function (z) { return z[0] < 6 && z[1] < 5; }), v = R.pick(!e && R.chance(0.6) ? L1 : L0), a = v[0], b = v[1], N = a * a + b * b, ans = st(v[2], v[3]), W = v[3] === 1 ? String(v[2]) : sh(v[2], v[3]);
    const s = a > 5 || b > 4 || R.chance(0.3), l = s ? -1 : 0;     /* s … 負の 座標が あるか（6割） */
    const P = pickUntil(function () { return [R.int(6 * l, 6 - a), R.int(5 * l, 5 - b), R.chance(0.5)]; }, function (P) { return (!s || P[0] < 0 || P[1] < 0) && P[0] * P[1] * (P[0] + a) * (P[1] + b) !== 0; }, s ? [a === 6 ? -5 : -6, b === 5 ? -4 : -5, true] : [1, 1, true]);     /* 点が 軸の 上に 来ない ように する */
    const x = P[0], y = P[1], X = x + a, Y = y + b, f = R.chance(0.5), J = P[2] ? [[x, y], [X, Y]] : [[x, Y], [X, y]], A = f ? J[0] : J[1], D = f ? J[1] : J[0], H = R.chance(0.5) ? [A[0], D[1]] : [D[0], A[1]];     /* H … 直角の 頂点 */
    const g = [Math.min(-1, x - 1), Math.max(1, X + 1), Math.min(-1, y - 1), Math.max(1, Y + 1)], C = [g[0] - 0.5, g[1] + 0.5, g[2] - 0.5, g[3] + 0.5];
    const c1 = Math.abs(Math.abs(A[0]) - Math.abs(D[0])), c2 = Math.abs(Math.abs(A[1]) - Math.abs(D[1])), z = sq(c1 * c1 + c2 * c2), w = c1 * c1 + c2 * c2;
    const E = [[String(a + b), 'dist-add', '横と たてを、そのまま 足して いないか 見直そう'], [String(N), 'sqrt-forget', '2乗の 値を、そのまま 答えて いないか 見直そう'], [w > 0 && w !== N ? st(z[0], z[1]) : '', 'dist-sign', '負の 数の 所から、何マス はなれて いるかを 見直そう']];
    return {
      text: '図の 2点 A(' + A[0] + ', ' + A[1] + ')、B(' + D[0] + ', ' + D[1] + ') の きょりを 求めよ。',
      form: '□', answers: [ans], keys: ['√'],
      fig: { type: 'geo', items: [{ t: 'grid', x: [g[0], g[1]], y: [g[2], g[3]] }, { t: 'axis', x: [C[0], C[1]], y: [C[2], C[3]], strong: true }, { t: 'seg', a: A, b: H, dash: true, color: 'acc2' }, { t: 'seg', a: H, b: D, dash: true, color: 'acc2' }, { t: 'seg', a: A, b: D, color: 'acc' }, { t: 'point', p: A, label: 'A', away: D }, { t: 'point', p: D, label: 'B', away: A }] },
      num: [G.dist(A, D)],
      hint: '横に 何マス、たてに 何マスかを 数えて、直角三角形を 作る',
      explain: ['横の ちがいは ' + a + '、たての ちがいは ' + b, a + '^2 + ' + b + '^2 = ' + a * a + ' + ' + b * b + ' = ' + N, (v[3] === 1 ? N + ' = ' + v[2] + ' × ' + v[2] + ' なので、' : v[2] === 1 ? 'きょりは ' + sh(1, N) + ' で、これより 簡単に できない。' : N + ' = ' + v[2] * v[2] + ' × ' + v[3] + ' なので、') + '答えは ' + W],
      mistakes: U.mistakes([ans], E.filter(function (q, i) { return q[0] !== '' && q[0] !== ans && !E.slice(0, i).some(function (o) { return o[0] === q[0]; }); }).map(function (q) { return { answers: [q[0]], tag: q[1], msg: q[2] }; }))
    };
  }
};

/* はじまりの大地 ④ 形の丘  問題の型 その6（26回目）
   もやの天文台 3型（最後のボス 天文台の主ズケイボシ）。どれも level 4。これで「はじまりの大地」の 型が 全部 そろう。
   U と pickUntil は、コースファイルの先頭に ある 前提。図の 道具は M.geo と M.solids を 使う。拡張子は .txt だが、中身は JavaScript。
   決まり … √ の 答えは、いちばん 簡単な 形だけ。√ が 出る 型は、答えが 整数の ときも √ の キーを 出す。1π は 出さない。
             立体は cuboid(横, たて, 高さ)。頂点の 名前は 出さない（labels: false）。円柱は、切り開いた 図を geo で かく。
             図の 長さの 割合は、問題の 数と 同じ。
   どの型も、問題は 自作。 */

/* ==================== もやの天文台 最後のボス ==================== */

types['hj-equi'] = {
  name: '正三角形の高さと面積', level: 4,
  gen: function (R) {
    /* k … 0：高さ 1：面積。s … 1つの 辺（偶数）。w … 0：図だけ 1から 3：場面。高さは n√3、面積は n × n × √3（n は 辺の 半分） */
    const k = R.chance(0.5) ? 1 : 0, w = R.chance(0.5) ? 0 : R.int(1, 3), G = M.geo, s = pickUntil(function () { return 2 * R.int(2, 10); }, function (s) { return !(k === 1 && s === 4); }, 6), n = s / 2, u = w === 3 ? 'm' : 'cm';
    const sh = function (k, n) { return (k === 1 ? '' : k) + (n < 10 ? '√' + n : '√{' + n + '}'); }, st = function (k, n) { return n === 1 ? String(k) : (k === 1 ? '' : k) + '√' + n; };     /* sh … 画面の 書き方。st … 答えの 形 */
    const sq = function (N) { let k = 1; for (let i = 2; i * i <= N; i++) if (N % (i * i) === 0) k = i; return [k, N / (k * k)]; };     /* √N を k√n に 直す */
    const T = function (S, d, g) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return S.map(function (p) { return [g * p[0] * c - p[1] * s, g * p[0] * s + p[1] * c]; }); };     /* T … 左右を うら返し（g = -1）、d° 回す */
    /* C … まん中の 点。L … 辺 pq の まん中から、点 o の 反対がわへ ずらして 文字を 置く */
    const C = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
    const L = function (p, q, o, s, c) { const x = p[0] - q[0], y = p[1] - q[1], d = Math.sqrt(x * x + y * y), i = ((o[0] - q[0]) * y - (o[1] - q[1]) * x > 0 ? -1 : 1) * (0.5 + 0.5 * Math.abs(y / d)); return { t: 'text', p: [(p[0] + q[0]) / 2 + i * y / d, (p[1] + q[1]) / 2 - i * x / d], s: s, color: c }; };
    const d = w ? 0 : 15 * R.int(0, 23), S = T([[-2.6, -2.25], [2.6, -2.25], [0, 2.6 * Math.sqrt(3) - 2.25]], d, 1), H = G.mid(S[0], S[1]), I = [{ t: 'poly', pts: S, fill: true }, L(S[1], S[2], S[0], s + u)];
    if (k === 0) I.push({ t: 'seg', a: S[2], b: H, dash: true, color: 'acc' }, { t: 'right', at: H, a: S[0], b: S[2] }, { t: 'text', p: (function () { const p = G.lerp(H, S[2], 0.36), a = G.lerp(H, S[1], 0.2); return [p[0] + a[0] - H[0], p[1] + a[1] - H[1]]; })(), s: 'x', color: 'acc' });
    const m = k ? n * n : n, ans = st(m, 3), c = s / G.dist(S[0], S[1]), Q = ['', '板', '旗', '花だん'][w], z = k ? '^2' : '';
    const E = k ? [[st(2 * m, 3), 'area-no-half', '三角形の 面積に なって いるか 見直そう'], [String(2 * m), 'equi-side-height', '高さの かわりに、辺の 長さを 使って いないか 見直そう'], [String(m), 'sqrt-drop', '√を 書き忘れて いないか 見直そう']] : [[st(s, 3), 'equi-no-half', '半分に 切った 三角形の、短い 辺を 見直そう'], [String(n), 'sqrt-drop', '√を 書き忘れて いないか 見直そう'], [st(n, 2), 'tri-other', 'どの 三角形の 辺の 比を 使うかを 見直そう']];
    return {
      text: w ? '1つの 辺 ' + s + u + ' の 正三角形の ' + Q + 'が ある。この ' + Q + 'の ' + (k ? '面積' : '高さ') + 'は 何' + u + z + ' か。' : '図の 正三角形は、1つの 辺が ' + s + 'cm。' + (k ? '面積は 何cm^2 か。' : '高さ x は 何cm か。'),
      form: '□ ' + u + z, answers: [ans], keys: ['√'],
      fig: { type: 'geo', items: I },
      num: [k ? Math.abs((S[1][0] - S[0][0]) * (S[2][1] - S[0][1]) - (S[1][1] - S[0][1]) * (S[2][0] - S[0][0])) / 2 * c * c : G.dist(H, S[2]) * c],     /* 検算：かいた 図の 高さと 面積を はかる */
      hint: 'まん中で 半分に 切ると、30°、60° の 直角三角形が できる',
      explain: ['半分に 切った 三角形の 短い 辺は ' + s + ' ÷ 2 = ' + n].concat(k ? ['高さは その √3倍で、' + sh(n, 3) + u, s + ' × ' + sh(n, 3) + ' ÷ 2 = ' + sh(m, 3) + ' なので、答えは ' + sh(m, 3) + ' ' + u + '^2'] : ['高さは その √3倍。答えは ' + sh(n, 3) + ' ' + u]),
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return e[0] !== ans && !E.slice(0, i).some(function (q) { return q[0] === e[0]; }); }).map(function (e) { return { answers: [e[0]], tag: e[1], msg: e[2] }; }))
    };
  }
};

types['hj-box-diag'] = {
  name: '直方体の対角線', level: 4,
  gen: function (R) {
    /* e … 答えが 整数か（半分）。q … 立方体か（√ の 中の 4分の1）。w … 0：直方体 1：箱に 入る 棒。
       L0 … [たて, 横, 高さ, √ の 外, √ の 中] の 一覧。いちばん 短い 辺は、いちばん 長い 辺の 4分の1 以上 */
    const e = R.chance(0.5), q = !e && R.chance(0.25), w = R.chance(0.4) ? 1 : 0;
    const sh = function (k, n) { return (k === 1 ? '' : k) + (n < 10 ? '√' + n : '√{' + n + '}'); }, st = function (k, n) { return n === 1 ? String(k) : (k === 1 ? '' : k) + '√' + n; };     /* sh … 画面の 書き方。st … 答えの 形 */
    const sq = function (N) { let k = 1; for (let i = 2; i * i <= N; i++) if (N % (i * i) === 0) k = i; return [k, N / (k * k)]; };     /* √N を k√n に 直す */
    const L0 = []; for (let a = 2; a <= 12; a++) for (let b = 2; b <= 12; b++) for (let h = 2; h <= 15; h++) { const N = a * a + b * b + h * h, c = sq(N), x = Math.max(a, b, h), y = Math.min(a, b, h); if ((c[1] === 1) === e && (a === b && b === h) === q && y / x >= 0.25 && N <= 361 && (e || c[0] > 1 && c[1] <= 30) && !(N === 49)) L0.push([a, b, h, c[0], c[1]]); }
    const v = R.pick(L0), a = v[0], b = v[1], h = v[2], N = a * a + b * b + h * h, K = a * a + b * b, ans = st(v[3], v[4]), W = v[4] === 1 ? String(v[3]) : sh(v[3], v[4]), z = sq(K);
    const c = 5 / Math.max(a, b, h), B = M.solids.cuboid(c * b, c * a, c * h);
    /* T … 見取り図での 向き（度）。対角線が、横・たて・おくゆきの 辺と 重なって 見える 向きは 使わない（8° 以上 はなれた ものから 選ぶ。なければ、いちばん はなれた もの）。短く 見えすぎる 向きも 使わない */
    const T = function (x, y, h) { return Math.atan2(h + y * 0.45 * Math.sin(35 * Math.PI / 180), x + y * 0.45 * Math.cos(35 * Math.PI / 180)) * 180 / Math.PI; };
    const J = [['A', 'G'], ['B', 'H'], ['C', 'E'], ['D', 'F']].map(function (d) { const p = B.verts[d[0]], q = B.verts[d[1]], t = T(q[0] - p[0], q[1] - p[1], q[2] - p[2]); return { d: d, l: Math.hypot(q[0] - p[0] + (q[1] - p[1]) * 0.45 * Math.cos(35 * Math.PI / 180), q[2] - p[2] + (q[1] - p[1]) * 0.45 * Math.sin(35 * Math.PI / 180)), n: Math.min.apply(null, [0, 35, 90].map(function (e) { const g = Math.abs(t - e) % 180; return Math.min(g, 180 - g); })) }; }), j = Math.max.apply(null, J.map(function (o) { return o.n; }));
    const J2 = J.filter(function (o) { return o.n >= Math.min(8, j); }), J3 = J2.filter(function (o) { return o.l >= 0.6 * Math.max.apply(null, J2.map(function (z) { return z.l; })); }), D = R.pick(J3).d, P = B.verts[D[0]], Q = B.verts[D[1]];
    const E = [[String(a + b + h), 'pyth-no-square', '2乗してから 足したか 見直そう'], [String(N), 'sqrt-forget', '2乗の 値を、そのまま 答えて いないか 見直そう'], [st(z[0], z[1]), 'box-base-only', '底の 対角線で、止まって いないか 見直そう']], y = q ? '1つの 辺 ' + a + 'cm の 立方体' : 'たて ' + a + 'cm、横 ' + b + 'cm、高さ ' + h + 'cm の ' + (w ? '箱' : '直方体');
    return {
      text: y + (w ? (q ? 'の 箱' : '') + 'に、まっすぐな 細い 棒を 入れる。入る 棒の 長さは、いちばん 長くて 何cm か。' : 'が ある。中を 通る 対角線の 長さは 何cm か。'),
      form: '□ cm', answers: [ans], keys: ['√'],
      fig: Object.assign({}, B, { labels: false, segs: [D] }),
      num: [Math.sqrt([0, 1, 2].reduce(function (n, i) { return n + (P[i] - Q[i]) * (P[i] - Q[i]); }, 0)) / c],     /* 検算：かいた 図の 頂点から はかる */
      hint: '底の 対角線、高さ、中の 対角線で、直角三角形が できる',
      explain: ['底の 対角線の 2乗は ' + a + '^2 + ' + b + '^2 = ' + a * a + ' + ' + b * b + ' = ' + K, 'それと 高さで もう 1回。' + K + ' + ' + h + '^2 = ' + K + ' + ' + h * h + ' = ' + N, N + ' = ' + (v[4] === 1 ? v[3] + ' × ' + v[3] : v[3] * v[3] + ' × ' + v[4]) + ' なので、答えは ' + W + ' cm'],
      mistakes: U.mistakes([ans], E.map(function (x) { return { answers: [x[0]], tag: x[1], msg: x[2] }; }))
    };
  }
};

types['hj-cyl-surface'] = {
  name: '円柱の表面積', level: 4,
  gen: function (R) {
    /* k … 0：表面積 1：側面だけ（3割）。w … 0：円柱 1：場面。r … 底面の 半径、h … 高さ */
    const k = R.chance(0.3) ? 1 : 0, w = R.chance(0.45) ? 1 : 0, G = M.geo;
    const v = pickUntil(function () { return [R.int(2, 8), R.int(3, 15)]; }, function (v) { const r = v[0], h = v[1]; return h / r >= 0.7 && h / r <= 4 && 2 * r * (r + h) <= 240 && !(r === 2 && h === 5) && r !== h; }, [3, 7]), r = v[0], h = v[1], A = 2 * r * h, C = r * r, m = k ? A : A + 2 * C, ans = String(m);
    /* 図：側面を 切り開いた 長方形（横は 円周と 同じ 長さ）と、2つの 円 */
    const l = 2 * Math.PI * r, z = Math.min(8.6 / l, 5.4 / (h + 4 * r)), X = l * z / 2, Y = h * z / 2, e = r * z, x1 = R.pick([-0.4, -0.2, 0, 0.2]) * X, x2 = R.pick([-0.4, -0.2, 0, 0.2]) * X;
    const I = [{ t: 'poly', pts: [[-X, -Y], [X, -Y], [X, Y], [-X, Y]], fill: true }, { t: 'circle', c: [x1, Y + e], r: e }, { t: 'circle', c: [x2, -Y - e], r: e }, { t: 'point', p: [x1, Y + e] }, { t: 'seg', a: [x1, Y + e], b: [x1 + e, Y + e], color: 'fg' }, { t: 'text', p: [x1 + e + 0.75, Y + e], s: r + 'cm', color: 'fg' }, { t: 'text', p: [X + 1, 0], s: h + 'cm', color: 'fg' }];
    const E = k ? [[A + 2 * C, 'cyl-all', '聞かれて いるのは どの 部分かを 見直そう'], [r * h, 'cyl-radius', '側面の 横の 長さが、円周に なって いるか 見直そう'], [C * h, 'cyl-volume', '体積を 出して いないか 見直そう']] : [[A, 'cyl-side-only', '底面を 足し忘れて いないか 見直そう'], [A + C, 'cyl-one-base', '底面が いくつ あるかを 見直そう'], [r * h + 2 * C, 'cyl-radius', '側面の 横の 長さが、円周に なって いるか 見直そう']];
    const f = '底面の 半径 ' + r + 'cm、高さ ' + h + 'cm の 円柱';
    return {
      text: (w ? f + (k ? 'の 形の かんが ある。まわりに 紙を ぴったり 1周 まく。紙の 面積は 何cm^2 か。' : 'の 形の 積み木が ある。全部の 面に 色を ぬる。ぬる 広さは 何cm^2 か。') : '図は、' + f + 'を 切り開いた もの。' + (k ? '側面の 面積' : '表面積') + 'は 何cm^2 か。') + 'π を 使って 答えよ。',
      form: '□π cm^2', answers: [ans],
      fig: { type: 'geo', items: I },
      num: [Math.round(((2 * X) * (2 * Y) + (k ? 0 : 2 * Math.PI * G.dist([x1, Y + e], [x1 + e, Y + e]) * e)) / z / z / Math.PI * 1000) / 1000],     /* 検算：かいた 図の 長方形と 円の 面積を 足す */
      hint: '側面を 切って 開くと 長方形。その 横は、底面の 円周と 同じ 長さ',
      explain: ['側面の 横は、円周と 同じで 2 × π × ' + r + ' = ' + 2 * r + 'π'].concat(k ? [h + ' × ' + 2 * r + ' = ' + A + ' なので、答えは ' + A + 'π cm^2'] : ['側面は ' + h + ' × ' + 2 * r + ' = ' + A + ' で ' + A + 'π。円 1つは ' + r + ' × ' + r + ' = ' + C + ' で ' + C + 'π', A + ' + ' + C + ' × 2 = ' + m + ' なので、答えは ' + m + 'π cm^2']),
      mistakes: U.mistakes([ans], E.filter(function (e, i) { return e[0] !== m && !E.slice(0, i).some(function (q) { return q[0] === e[0]; }); }).map(function (e) { return { answers: [String(e[0])], tag: e[1], msg: e[2] }; }))
    };
  }
};

/* ==================== お手本 ====================
 * はじめて 出る 型の 前に 1回だけ 見せる(書き方は docs/course-format.md の「お手本」)。文と 式は 先生の 資料「6_丘のお手本」の まま。図は 資料の「図の案」どおり。
 * 長い 式の \n は、幅 320 の 画面で 切れない ように 行を かえる しるし(文字は 資料の まま) */
/* 図の 道具(くり返し 使う 書き方を まとめた もの)。geo の 点は [右, 上]、角は 度。長さの 割合と 角の 大きさは 本当の もの */
const G = M.geo, geo = function (items, o) { return Object.assign({ type: 'geo', pad: 22, items: items }, o || {}); };
const poly = function (pts, fill, o) { return Object.assign({ t: 'poly', pts: pts }, fill ? { fill: fill } : {}, o || {}); };
const sg = function (a, b, o) { return Object.assign({ t: 'seg', a: a, b: b }, o || {}); };
const YE = { color: 'acc', w: 3.4 }, BL = { color: 'acc2', w: 3.4 }, GR = { color: 'acc3', w: 3.4 }, DOT = { dash: true, color: 'dim', w: 1.8 };
const tx = function (p, s, o) { return Object.assign({ t: 'text', p: p, s: s }, o || {}); };      // off: [右, 下] に ずらす
/* 線 pq の そばの 文字。点 o の 反対がわに 書く(文字の はばだけ はなす。far: もっと 外へ) */
const by = function (p, q, o, s, opt) {
  let x = p[1] - q[1], y = q[0] - p[0]; const L = Math.hypot(x, y), sd = (o[0] - p[0]) * x + (o[1] - p[1]) * y > 0 ? -1 : 1, z = (opt || {}).size || 15; x *= sd / L; y *= sd / L;
  const w = String(s).replace(/[{}]/g, '').length * z * 0.29, d = 5 + ((opt || {}).far || 0) + Math.abs(x) * w + Math.abs(y) * z * 0.5;
  return Object.assign({ t: 'text', p: G.mid(p, q), off: [x * d, -y * d], s: s, size: z }, opt || {});
};
/* 角の 印。文字は、角の 2つの 線に 重ならない 所まで はなす */
const an = function (at, a, b, label, color, o) {
  const d = G.angleDeg(at, a, b), r = d < 50 ? 24 : 17, l = label ? { label: label, ld: Math.max(r + (String(label).length > 3 ? 18 : 13), Math.min(54, String(label).length * 4 / Math.tan(d * Math.PI / 360) + 9)) } : {};
  return Object.assign({ t: 'angle', at: at, a: a, b: b, color: color || 'acc2', r: r }, l, o || {});
};
const ra = function (at, a, b, o) { return Object.assign({ t: 'right', at: at, a: a, b: b }, o || {}); };
const nm = function (p, label, away) { return { t: 'point', p: p, label: label, away: away, dot: false }; };      // 点の 名前だけ
/* 切った 角を、点 at の from° から to° の 所に ならべる */
const wedge = function (at, from, to, label, color, r) { return an(at, G.on(at, 1, from), G.on(at, 1, to), label, color, { fill: color, edge: true, r: r || 44, ld: r ? r - 14 : 28, w: 2, lc: 'fg' }); };
/* 三角形: 左下 [0, 0]、右下 [w, 0]。左の 角 a°、右の 角 b° */
const tri = function (a, b, w) { const c = function (d) { return 1 / Math.tan(d * Math.PI / 180); }, h = w / (c(a) + c(b)); return [[0, 0], [w, 0], [h * c(a), h]]; };
const box = function (x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; };
/* 円 c の from° から to° までの ふちの 点と、おうぎ形 */
const arc = function (c, r, from, to) { const l = [], n = Math.max(2, Math.ceil(Math.abs(to - from) / 4)); for (let i = 0; i <= n; i++) l.push(G.on(c, r, from + (to - from) * i / n)); return l; };
const pie = function (c, r, from, to) { return [c].concat(arc(c, r, from, to)); }, cv = function (pts, o) { return Object.assign({ t: 'curve', pts: pts }, o || {}); };
const circ = function (c, r, o) { return Object.assign({ t: 'circle', c: c, r: r }, o || {}); }, dt = function (p, o) { return Object.assign({ t: 'point', p: p }, o || {}); };
/* 方眼の 切りばり(paper)と 積み木(cubes) */
const paper = function (w, h, shapes, items, o) { return Object.assign({ type: 'paper', w: w, h: h, shapes: shapes, items: items || [] }, o || {}); };
const cubes = function (w, d, h, o) { return Object.assign({ type: 'cubes', w: w, d: d, h: h }, o || {}); };
/* 同じ 長さの 印: 線 pq の まん中を 横ぎる 短い 線を n本。z: 線の 長さの 半分 */
const tick = function (p, q, n, z, color) {
  const l = G.dist(p, q), x = (q[0] - p[0]) / l, y = (q[1] - p[1]) / l, o = []; z = z || 0.22;
  for (let i = 0; i < n; i++) { const e = (i - (n - 1) / 2) * z * 0.85, c = [(p[0] + q[0]) / 2 + x * e, (p[1] + q[1]) / 2 + y * e]; o.push(sg([c[0] - y * z, c[1] + x * z], [c[0] + y * z, c[1] - x * z], { color: color || 'acc3', w: 2 })); }
  return o;
};
/* 線 pq を n こに 切る 目もり(両はしも) */
const cuts = function (p, q, n, z) { const o = []; for (let i = 0; i <= n; i++) { const c = G.lerp(p, q, i / n), l = G.dist(p, q), x = (q[0] - p[0]) / l * z, y = (q[1] - p[1]) / l * z; o.push(sg([c[0] - y, c[1] + x], [c[0] + y, c[1] - x], { w: 2 })); } return o; };
/* 形を k倍して(g = -1 なら うら返して)、d° 回し、左下の はしを [x, y] に 置く */
const put = function (S, k, d, x, y, g) {
  const c = Math.cos(d * Math.PI / 180) * k, s = Math.sin(d * Math.PI / 180) * k, L = S.map(function (p) { return [(g || 1) * p[0] * c - p[1] * s, (g || 1) * p[0] * s + p[1] * c]; });
  const a = Math.min.apply(null, L.map(function (p) { return p[0]; })), b = Math.min.apply(null, L.map(function (p) { return p[1]; })); return L.map(function (p) { return [p[0] - a + x, p[1] - b + y]; });
};
const cen = function (S) { return [S.reduce(function (n, p) { return n + p[0]; }, 0) / S.length, S.reduce(function (n, p) { return n + p[1]; }, 0) / S.length]; };
const names = function (S, str) { return S.map(function (p, i) { return nm(p, str[i], cen(S)); }); };
/* 辺 pq の 外がわ(点 o の 反対がわ)の 正方形と、中の 文字 */
const sqOn = function (p, q, o, s, fill, c) { let x = p[1] - q[1], y = q[0] - p[0]; if ((o[0] - p[0]) * x + (o[1] - p[1]) * y > 0) { x = -x; y = -y; } const S = [p, q, [q[0] + x, q[1] + y], [p[0] + x, p[1] + y]]; return [poly(S, fill), tx(cen(S), s, { off: [0, 0], size: 17, color: c })]; };
/* 同じ 図を 少しずつ かえて 使う もの(大地の 場所ごと) */
/* かどっこの草原・ひろさの草原 */
const T1 = tri(70, 50, 8), A1 = [an(T1[0], T1[1], T1[2], '70°', 'acc2'), an(T1[1], T1[2], T1[0], '50°', 'acc3'), an(T1[2], T1[0], T1[1], 'x', 'acc')], V1 = { view: [-1, -5, 9, 6.7], pad: 16 }, C1 = [4, -4.1];
const cut1 = [poly(T1, 'dim')].concat(A1, [sg([0, -4.1], [8, -4.1], { w: 2.4 }), wedge(C1, 110, 180, '70°', 'acc2'), wedge(C1, 60, 110, '50°', 'acc3')]), T1b = tri(90, 35, 8);
const exT = function (a, b, x, more) { const t = tri(b, x, 6), D = [9.4, 0]; return geo([poly(t, 'dim'), sg(t[1], D), nm(t[2], 'A', [t[2][0], 0]), nm(t[0], 'B', [1, 0.6]), tx(t[1], 'C', { off: [0, 13] })].concat(more(t, D)), { view: [-0.6, -1.2, 9.6, t[2][1] + 0.9], pad: 14 }); };
const ex1 = function (more) { return exT(55, 65, 60, function (t, D) { return [an(t[2], t[0], t[1], '55°', 'acc2'), an(t[0], t[1], t[2], '65°', 'acc3')].concat(more(t, D)); }); };
const pU = [-2.2 / Math.tan(65 * Math.PI / 180), 2.2], pD = [-pU[0], -2.2], to = function (p, d) { return G.on(p, 1, d); }, yaji = function (y) { return [sg([-5, y], [5, y]), sg([3.7, y + 0.28], [4.1, y]), sg([3.7, y - 0.28], [4.1, y])]; };
const para3 = function (more) { return geo(yaji(2.2).concat(yaji(-2.2), [sg(G.on(pU, 2.2, 115), G.on(pD, 2.2, -65)), tx([5, 2.2], 'ℓ', { off: [11, 0], size: 15 }), tx([5, -2.2], 'm', { off: [11, 0], size: 15 })], more), { pad: 18 }); };
const a65 = an(pU, to(pU, -65), to(pU, 0), '65°', 'acc2'), a65f = Object.assign({ fill: 'acc2' }, a65), b65 = an(pD, to(pD, -65), to(pD, 0), '65°', 'acc2', { fill: 'acc2' }), xR = an(pD, to(pD, 0), to(pD, 115), 'x', 'acc'), naname = sg(G.on(pD, 2.4, 115), G.on(pD, 2.2, -65), GR);
const triP = [[0, 0], [12, 0], [4, 7]], h7 = [sg([4, 0], [4, 7], { dash: true, w: 2 }), ra([4, 0], [4, 7], [5, 0]), tx([4, 2.4], '7cm', { off: [20, 0], size: 15 }), tx([6, 0], '12cm', { off: [0, 13], size: 15 })], wide = { p: box(0, 0, 12, 7), fill: '', color: 'acc', w: 3.2 };
const triCut = { cut: [{ p: [[0, 0], [0, 7], [4, 7]], turn: [2, 3.5] }, { p: [[12, 0], [12, 7], [4, 7]], turn: [8, 3.5], fill: 'acc3' }] };
const heiko = [[0, 0], [9, 0], [13, 6], [4, 6]], moved = { cut: [{ p: [[0, 0], [4, 0], [4, 6]], by: [9, 0] }] }, L96 = [tx([8.5, 0], '9cm', { off: [0, 13], size: 15 }), tx([4, 3], '6cm', { off: [20, 0], size: 15 })];
const dai = [[0, 0], [10, 0], [7, 6], [3, 6]], L14 = [tx([7, 0], '14cm', { off: [0, 13], size: 15 })];
const m2 = function (b, more) { return geo([poly(box(0, 0, 4, 4), 'acc2'), tx([2, 0], b, { off: [0, 13], size: 15 }), tx([4, 2], b, { off: [b.length * 4.5 + 7, 0], size: 15 }), tx([2, 2.3], '1m²', { size: 18 })].concat(more || []), { maxH: 210 }); };
const m2s = function (n) { const l = []; for (let i = 0; i < n; i++) l.push(poly(box(i * 1.15, 0, 1, 1), 'acc2'), tx([i * 1.15 + 0.5, 0.5], '1m²', { size: n > 4 ? 13 : 16 })); return geo(l, { pad: 14, maxH: 90 }); };
const slice = 22.5, half = slice / 2, piz = function () { const l = []; for (let i = 0; i < 16; i++) l.push(poly(pie([0, 0], 5, i * slice, (i + 1) * slice), i < 8 ? 'acc2' : 'acc', { w: 1.2 })); return l; };
const narabe = function () { const l = [], w = 10 * Math.sin(half * Math.PI / 180), h = 5 * Math.cos(half * Math.PI / 180); for (let i = 0; i < 8; i++) l.push(poly(pie([i * w, 0], 5, 90 - half, 90 + half), 'acc2', { w: 1.2 }), poly(pie([(i + 0.5) * w, h], 5, 270 - half, 270 + half), 'acc', { w: 1.2 })); return l.concat([tx([3.75 * w, 0], '5π cm', { off: [0, 18], size: 16 }), tx([8 * w - w / 4, h / 2], '5cm', { off: [26, 0], size: 16 })]); };
const maru = function (n, d) { return [circ([0, 0], 8), sg(d ? [-8, 0] : [0, 0], [8, 0], YE), dt([0, 0]), tx(d ? [0, 0] : [4, 0], n, { off: [0, -13], size: 16 })]; }, PI16 = 16 * Math.PI;
const nobasu = function (s) { const x = -PI16 / 2, y = -14, l = maru('16cm', true).concat([sg([x, y], [x + 48, y], { w: 2.4 }), sg([x + 48, y], [-x, y], { color: 'acc', w: 3.4 })]); for (let i = 0; i < 3; i++) l.push(sg([x + 16 * i + 0.5, y + 2.6], [x + 16 * i + 15.5, y + 2.6], i === 1 ? GR : BL)); [0, 1, 2, 3].forEach(function (i) { l.push(sg([x + 16 * i, y - 1], [x + 16 * i, y + 3.6], { w: 1.6 })); }); return geo(l.concat(s ? [tx([0, y], s, { off: [0, 18], size: 17 })] : []), { view: [x, -19, -x, 8], pad: 16 }); };
const S30 = Math.sqrt(30), sui = function (n, s, h, more) { const c = s / 2, p = { type: 'solid', labels: false, verts: { O: [c, c, h], A: [0, 0, 0], B: [s, 0, 0], C: [s, s, 0], D: [0, s, 0] }, edges: ['AB', 'BC', 'CD', 'DA', 'OA', 'OB', 'OC', 'OD'], faces: [['A', 'B', 'C', 'D'], ['O', 'A', 'B'], ['O', 'B', 'C'], ['O', 'C', 'D'], ['O', 'D', 'A']], paint: [{ p: ['A', 'B', 'C', 'D'], fill: 'acc' }], lines: [], notes: [{ p: [c, 0, 0], off: [0, 14], s: n }] }; return more(p, s, h); };
const takasa = function (p, x, y, h, s) { p.pad = [50, 26]; p.lines.push({ a: [x, y, 0], b: [x, y, h], w: 1.6 }, { a: [x - 0.3, y, 0], b: [x + 0.3, y, 0], w: 1.6 }, { a: [x - 0.3, y, h], b: [x + 0.3, y, h], w: 1.6 }); p.notes.push({ p: [x, y, h / 2], off: [22, 0], s: s }); return p; };      // 高さの 線
/* となりに、底面と 高さが 同じ 直方体。3つに 分けて、下から k こ 水の 色を ぬる(k = 0 なら 分けない) */
const tonari = function (k) { return sui('30cm²', S30, 7, function (p, s, h) {
  const x = 8.6, q = M.solids.cuboid(s, s, h, 'PQRSTUVW'), face = function (a, b, c, d) { p.paint.push({ p: [a, b, c, d], fill: 'acc2' }); }; Object.keys(q.verts).forEach(function (n) { p.verts[n] = [q.verts[n][0] + x, q.verts[n][1], q.verts[n][2]]; }); p.bodies = [['O', 'A', 'B', 'C', 'D'], Object.keys(q.verts)]; p.edges = p.edges.concat(q.edges); p.faces = p.faces.concat(q.faces);
  if (!k) p.paint.push({ p: ['T', 'U', 'V', 'W'], fill: 'acc' }); else for (let i = 0; i < 3; i++) { const a = h * i / 3, b = h * (i + 1) / 3; if (i < k) { face([x, 0, a], [x + s, 0, a], [x + s, 0, b], [x, 0, b]); face([x + s, 0, a], [x + s, s, a], [x + s, s, b], [x + s, 0, b]); } if (i === 2 && k === 3) face([x, 0, b], [x + s, 0, b], [x + s, s, b], [x, s, b]); if (i < 2) p.lines.push({ a: [x, 0, b], b: [x + s, 0, b], w: 2 }, { a: [x + s, 0, b], b: [x + s, s, b], w: 2 }); p.notes.push({ p: [x + s / 2, 0, (a + b) / 2], s: String(i + 1), size: 17 }); }
  return takasa(p, x + s + 0.8, s, h, '7cm'); }); };
/* たかくの森 */
/* 多角形 H を、はじめの 頂点から 三角形に 分ける。lab: true なら 三角形 1つずつに 180° */
const fan = function (deg, cut, lab) { const H = deg.map(function (d) { return G.on([0, 0], 3, d); }), n = H.length, l = [poly(H, 'acc2'), dt(H[0], { r: 5, color: 'acc' })]; for (let i = 2; i < n - 1 && cut; i++) l.push(sg(H[0], H[i], { dash: true, w: 2 })); for (let i = 1; i < n - 1 && lab; i++) { const a = G.dist(H[i], H[i + 1]), b = G.dist(H[0], H[i + 1]), c = G.dist(H[0], H[i]), s = a + b + c; l.push(tx([0, 1].map(function (k) { return (a * H[0][k] + b * H[i][k] + c * H[i + 1][k]) / s; }), '180°', { off: [0, 0], size: 14 })); } return geo(l); };
const ROKU = [236, 304, 2, 62, 118, 182];
/* 正n角形(まん中が [0, 0])の、右下の かどの 外角。all: ほかの 外角にも 印、turn: まわりを 1周する 矢印 */
const gai = function (n, label, o) {
  o = o || {}; const e = 360 / n, Q = [], l = 8 * Math.sin(Math.PI / n), c = o.lc || 'acc'; for (let i = 0; i < n; i++) Q.push(G.on([0, 0], 4, -90 - e / 2 + e * i)); const D = [Q[1][0] + 2.6, Q[1][1]], I = [poly(Q, 'dim'), sg(Q[1], D, { dash: true, w: 2 })];
  if (o.all) for (let i = 2; i <= n; i++) { const p = Q[i % n], d = e * (i - 1); I.push(sg(p, G.on(p, 1.25, d), { dash: true, w: 1.6 }), an(p, G.on(p, 1, d), G.on(p, 1, d + e), '', 'acc3', { r: 18, w: 2.4 })); }
  if (o.turn) { const t = arc([0, 0], 5, -28, 292); I.push(cv(t, { color: 'acc3', w: 3 }), { t: 'arrow', a: G.on([0, 0], 5, 288), b: G.on([0, 0], 5, 297), color: 'acc3', w: 0.5 }, tx([0, 0], '360°', { off: [0, 0], size: 22, color: 'acc3' })); }
  I.push(an(Q[1], D, Q[2], label, c, { w: 2.4 })); if (o.inner) I.push(an(Q[1], Q[2], Q[0], o.inner, 'acc', { w: 2.4 })); return geo(I, { view: [-5.2, -5.2, 5.2, 5.2], pad: 6 });
};
const G1 = put([[0, 0], [6, 0], G.on([0, 0], 7, Math.acos(4 / 84) * 180 / Math.PI)], 1, 0, 0, 0), G2 = put(G1, 1, -60, 9.5, 0, -1);      // 三角形ABC(6、9、7)と、うら返して 回した 三角形EFD
const gou = function (more, o) { return geo([poly(G1, 'acc2'), poly(G2, 'dim')].concat(names(G1, 'ABC'), names(G2, 'EFD'), [by(G1[0], G1[1], G1[2], '6cm'), by(G1[1], G1[2], G1[0], '9cm'), by(G1[2], G1[0], G1[1], '7cm')], more), { view: [-1, 0, 18.4, 7.6], pad: 26 }); };
const maruT = function (S, i, c) { const q = cen(S), d = G.dist(S[i], q); return { t: 'ring', p: [S[i][0] + (S[i][0] - q[0]) / d * 13 / 12.8, S[i][1] + (S[i][1] - q[1]) / d * 13 / 12.8], r: 10, color: c, w: 2.6 }; };      // 名前の 文字を 囲む 丸
const maru3 = ['acc2', 'acc3', 'acc'].map(function (c, i) { return [maruT(G1, i, c), maruT(G2, i, c)]; }).reduce(function (a, b) { return a.concat(b); }, []), CAED = [sg(G1[2], G1[0], YE), sg(G2[2], G2[0], YE)];
const J1 = [[0, -2.1], [3.49, -2.1], [0.97, 2.1]], J2 = [[10.2, 0.88], [8.46, -2.14], [6.09, 2.14]], VJ = { view: [0, -2.2, 10.2, 2.2] }, sirusi = function (S, w) { const m = function (p, q, s, c) { return an(S[p], S[q], S[3 - p - q], s, c); }; return w === 'sas' ? tick(S[0], S[1], 1, 0, 'acc').concat(tick(S[0], S[2], 2, 0, 'acc'), [m(0, 1, '○', 'acc2')]) : w === 'sss' ? tick(S[0], S[1], 1, 0, 'acc').concat(tick(S[0], S[2], 2, 0, 'acc'), tick(S[1], S[2], 3, 0, 'acc')) : tick(S[0], S[1], 1, 0, 'acc').concat([m(0, 1, '○', 'acc2'), m(1, 0, '×', 'acc3')]); };
const futatu = function (w, more) { return geo([poly(J1, 'dim'), poly(J2, 'dim')].concat(more || [], sirusi(J1, w), sirusi(J2, w)), VJ); }, huto = [J1, J2].map(function (S) { return [sg(S[0], S[1], GR), sg(S[0], S[2], BL)]; }).reduce(function (a, b) { return a.concat(b); }, []);
/* AB = AC で、頂角が a° の 三角形。P: [A, B, C]、X: のばした 線の 先(top: BA を のばす) */
const nito = function (a, more, top) { const b = (180 - a) / 2 * Math.PI / 180, P = [[0, 4.6 * Math.sin(b)], [-4.6 * Math.cos(b), 0], [4.6 * Math.cos(b), 0]], X = top ? G.lerp(P[1], P[0], 1.45) : [P[2][0] + 2.6, 0]; return geo([poly(P, 'dim'), sg(top ? P[0] : P[2], X)].concat(tick(P[0], P[1], 1), tick(P[0], P[2], 1), [nm(P[0], 'A', top ? [P[0][0] + 1, P[0][1] - 0.4] : [0, 0]), nm(P[1], 'B', [0, 1.2]), tx(P[2], 'C', { off: top ? [9, 9] : [0, 13] })], more(P, X)), { pad: 24 }); };
const nito1 = function (more) { return nito(50, function (P, X) { return [an(P[0], P[1], P[2], '50°', 'acc2')].concat(more(P, X)); }); }, soko = function (P, s) { return [an(P[1], P[2], P[0], s, 'acc3', { fill: 'acc3' }), an(P[2], P[0], P[1], s, 'acc3', { fill: 'acc3' })]; };
/* 上の 角 a°、下の 角 b° の 折れ線。折れ目は [0, 0] */
const ore = function (a, b, s, more) {
  const h = 2.5, t = function (d) { return Math.tan(d * Math.PI / 180); }, p = [h / t(a), h], q = [h / t(b), -h], r = 4.7, O = [0, 0], I = []; [h, -h].forEach(function (y) { I.push(sg([-1.6, y], [r, y]), sg([r - 0.9, y + 0.26], [r - 0.5, y]), sg([r - 0.9, y - 0.26], [r - 0.5, y])); });
  I.push(sg(O, p), sg(O, q), tx([r, h], 'ℓ', { off: [11, 0], size: 15 }), tx([r, -h], 'm', { off: [11, 0], size: 15 }), an(p, [0, h], O, s[0], s[0] === 'x' ? 'acc' : 'acc2'), an(q, [0, -h], O, s[1], s[1] === 'x' ? 'acc' : 'acc3')); return geo(I.concat(more(O, p, q, r)), { view: [-1.6, -h, r, h], pad: 22 });
};
const sen = function (r) { return sg([0, 0], [r, 0], { dash: true, w: 2 }); }, ue = function (O, p, r) { return an(O, [r, 0], p, '35°', 'acc2', { fill: 'acc2', ld: 44 }); }, sita = function (O, q, r) { return an(O, q, [r, 0], '50°', 'acc3', { fill: 'acc3', r: 24, ld: 40 }); };
const PA = [0, 4.6], PB = [-2.8, 0], PC = [2.8, 0], PM = [0, 0], VP = { view: [-4.2, -0.4, 4.2, 4.9], pad: 24 }, sm = function (p, d) { return [p[0] + d, p[1]]; };
const syomei = function (more) { return geo([poly([PA, PB, PC], 'dim'), sg(PA, PM)].concat(more || [], tick(PA, PB, 1), tick(PA, PC, 1), tick(PB, PM, 2), tick(PM, PC, 2), [nm(PA, 'A', [0, 0]), nm(PB, 'B', [0, 1.5]), nm(PC, 'C', [0, 1.5]), tx(PM, 'M', { off: [0, 13] })]), VP); };
const migi = function (d) { return [poly([sm(PA, d), sm(PM, d), sm(PC, d)], 'acc2'), nm(sm(PA, d), 'A', [d - 0.4, 3]), tx(sm(PM, d), 'M', { off: [0, 13] }), nm(sm(PC, d), 'C', [0, 1.5])].concat(tick(sm(PA, d), sm(PC, d), 1), tick(sm(PM, d), sm(PC, d), 2)); }, hidari = function (d) { return [sm(PA, -d), sm(PB, -d), sm(PM, -d)]; };
/* うつしえの洞窟 */
const kaku2 = function (S) { return [an(S[0], S[1], S[2], '○', 'acc2', { r: 12, ld: 22 }), an(S[1], S[2], S[0], '×', 'acc3', { r: 12, ld: 23 })]; }, VS = { view: [0, -0.6, 10.6, 5.6], pad: 24 };
const S3 = tri(62, 55, 3), S5 = put(S3, 5 / 3, 35, 4.8, 0), S5b = put(S3, 5 / 3, 0, 4.8, 0);      // 12cm を 3、20cm を 5 の 長さで かく
/* 相似な 2つの 三角形。A、B: 形、a、b: ○ と × の 間の 辺の 文字、nA、nB: その 辺を いくつに 切るか、t: 1つ分の 文字、tA、tB: その 文字を いくつ 書くか */
const soji = function (A, B, a, b, o) {
  o = o || {}; const I = [poly(A, 'acc2'), poly(B, 'acc2')]; [[A, a, o.nA, o.tA], [B, b, o.nB, o.tB]].forEach(function (q) { const S = q[0]; if (o.bold) I.push(sg(S[0], S[1], YE)); if (q[2]) cuts(S[0], S[1], q[2], 0.2).forEach(function (c) { I.push(c); }); for (let i = 0; i < (q[3] || 0); i++) I.push(by(G.lerp(S[0], S[1], i / q[2]), G.lerp(S[0], S[1], (i + 1) / q[2]), S[2], o.t, { size: 12, color: 'acc' })); if (q[1]) I.push(by(S[0], S[1], S[2], q[1], { far: q[3] > 1 ? 30 : q[3] ? 17 : 0, color: q[1] === 'x' ? 'acc' : undefined })); });
  return geo(I.concat(kaku2(A), kaku2(B), o.more || []), o.v || VS);
};
const K9 = [[0, 0], [2.7, 0], G.on([0, 0], 2.43, 62)], K18 = put(K9, 2, 30, 4.6, 0);      // 辺が 10 と 9 の 三角形と、その 2倍
const sho = box(0, 0, 1, 1), dai3 = box(2, 0, 3, 3), hutaA = [{ p: sho, fill: 'acc', color: 'acc' }, dai3], kyu = []; for (let i = 0; i < 9; i++) kyu.push({ p: sho, by: [2 + i % 3, Math.floor(i / 3)], copy: true });
/* 方眼に かいた 三角形ABC と、中点を 結ぶ 線 MN。t: Aの 横の 場所 */
const tyu = function (s, b, o) {
  o = o || {}; const t = o.t || 3, A = [t, 6], B = [0, 0], C = [8, 0], m = [t / 2, 3], n = [(t + 8) / 2, 3], I = [sg(m, n, { w: 2.6 }), dt(m), dt(n), nm(A, 'A', [t, 0]), tx(B, 'B', { off: [-12, 4] }), tx(C, 'C', { off: [12, 4] }), tx(m, 'M', { off: [-13, -4] }), tx(n, 'N', { off: [13, -4] })];
  if (s) I.push(tx(G.mid(m, n), s, { off: [0, 12], size: 16, color: s === 'x' ? 'acc' : undefined })); if (b) I.push(tx([4, 0], b, { off: [0, 14], size: 16, color: b === 'x' ? 'acc' : undefined }));
  return paper(8, 6, [[B, C, A]].concat(o.small ? [{ p: [m, n, A], fill: 'acc', color: 'acc' }] : []), I.concat(o.more ? o.more(m, n, A, B, C) : []), { cut: o.cut, maxH: 236, pad: 26 });
};
const utusu = [{ p: [[1.5, 3], [5.5, 3], [3, 6]], by: [-1.5, -3], copy: true }, { p: [[1.5, 3], [5.5, 3], [3, 6]], by: [2.5, -3], copy: true, fill: 'acc3' }];
/* 三角形ABC と 平行な 線DE。L: { AB: [AD の 長さ, AB の 長さ], BC, AC }、t: 辺の 文字 [AD, DB, DE, BC, AE, EC] */
const heiE = function (AB, AD, BC, AC, t) {
  const x = (AB * AB - AC * AC + BC * BC) / 2 / BC, B = [0, 0], C = [BC, 0], A = [x, Math.sqrt(AB * AB - x * x)], D = G.lerp(A, B, AD / AB), E = G.lerp(A, C, AD / AB), w = function (p, q, o, s) { return s ? [by(p, q, o, s, { color: s === 'x' ? 'acc' : undefined })] : []; };
  return geo([poly([A, B, C], 'dim'), sg(D, E, { w: 2.2 }), nm(A, 'A', [x, 0]), nm(B, 'B', [BC / 2, AB / 3]), nm(C, 'C', [BC / 2, AB / 3]), tx(D, 'D', { off: [-13, -3] }), tx(E, 'E', { off: [13, -3] })].concat(w(A, D, C, t[0]), w(D, B, C, t[1]), w(D, E, B, t[2]), w(B, C, A, t[3]), w(A, E, B, t[4]), w(E, C, B, t[5])), { pad: 26 });
};
/* 大きい 三角形ABC と、取り出した 小さい 三角形ADE を ならべる。d: 何行目か */
const naraE = function (d) {
  const S = [[0, 0], [15, 0], G.on([0, 0], 12, 66)], Q = put(S, 2 / 3, 0, 19, 0), I = [poly(S, 'dim'), poly(Q, 'acc2'), nm(S[2], 'A', [S[2][0], 0]), nm(S[0], 'B', [0, 1]), nm(S[1], 'C', [15, 1]), nm(Q[2], 'A', [Q[2][0], 0]), nm(Q[0], 'D', [19, 1]), nm(Q[1], 'E', [29, 1])];
  if (d > 1) I.push(sg(S[0], S[2], YE), sg(Q[0], Q[2], YE)); if (d > 1) cuts(S[0], S[2], 3, 0.5).concat(cuts(Q[0], Q[2], 2, 0.5)).forEach(function (c) { I.push(c); }); I.push(by(S[0], S[2], S[1], '12cm'), by(Q[0], Q[2], Q[1], '8cm'), by(Q[0], Q[1], Q[2], '10cm', { far: d > 2 ? 17 : 0 }));
  if (d > 2) cuts(Q[0], Q[1], 2, 0.5).concat([by(Q[0], G.mid(Q[0], Q[1]), Q[2], '5cm', { size: 13, color: 'acc' })]).forEach(function (c) { I.push(c); }); if (d > 3) cuts(S[0], S[1], 3, 0.5).concat([0, 1, 2].map(function (i) { return by([5 * i, 0], [5 * i + 5, 0], S[2], '5cm', { size: 13, color: 'acc' }); })).forEach(function (c) { I.push(c); });
  return geo(I, { view: [-1, -2.4, 29.4, 11], pad: 18 });
};
/* 直角の 二等辺三角形を 2つ(1辺が a と b)。k: 1辺 1 の 三角形に 分ける、n: 小さい方の 1つに 5cm²、c: 大きい方の 色 */
const menH = function (a, b, s, t, o) {
  o = o || {}; const x = a + 1, T = function (x, y, n) { return [[x, y], [x + n, y], [x, y + n]]; }, I = [tx([a / 2, 0], s, { off: [0, 14], size: 16 }), tx([x + b / 2, 0], t, { off: [0, 14], size: 16 })];
  if (o.k) [[0, a], [x, b]].forEach(function (q) { for (let i = 1; i < q[1]; i++) I.push(sg([q[0] + i, 0], [q[0] + i, q[1] - i]), sg([q[0], i], [q[0] + q[1] - i, i]), sg([q[0] + i, 0], [q[0], i])); });
  if (o.n) I.push(poly(T(1, 1, 1), 'acc', { color: 'acc', w: 2.6 }), tx([2, 2], '5cm²', { off: [10, -8], color: 'acc', size: 16 })); return paper(x + b, b, [T(0, 0, a), { p: T(x, 0, b), fill: o.c }], I, { maxH: 210 });
};
/* まどかの塔 */
const O0 = [0, 0], at = function (d) { return G.on(O0, 5, d); }, OP = { pad: 26, maxH: 236 }, ten = function (d, s) { return nm(at(d), s, O0); };
/* 円と、点 P から A、B への 線。a、b、p: 点の 向き(度)、more(A, B, P)、o.c: 中心からの 線、o.O: O の 名前の ずれ */
const enP = function (a, b, p, o, more) { const A = at(a), B = at(b), P = at(p); return geo([circ(O0, 5), sg(P, A), sg(P, B)].concat(o.c ? [sg(O0, A), sg(O0, B)] : [], more(A, B, P), [dt(O0, { r: 3.4 }), ten(a, 'A'), ten(b, 'B'), ten(p, 'P')], o.O ? [tx(O0, 'O', { off: o.O })] : []), OP); };
const en1 = function (more) { return enP(-160, -20, 100, { c: true, O: [13, -9] }, more); }, hen = function (S, c) { return poly(S, c, { line: false }); }, onaji = function (l) { return [].concat.apply([], l.map(function (p) { return tick(O0, G.lerp(O0, p, 0.62), 1, 0.35); })); }, naka = function (P) { return sg(P, at(-80), { dash: true, w: 2 }); };
const en2 = function (more, tail) { return enP(-30, 50, 150, { O: [-4, 14] }, function (A, B, P) { return [sg(O0, B)].concat(more(A, B, P), [an(P, A, B, '40°', 'acc2')]); }); };
/* 直径AB と 円の 上の 点C(向き c°) */
const enD = function (c, more) { const A = at(180), B = at(0), C = at(c); return geo([circ(O0, 5), sg(A, B), sg(A, C), sg(B, C)].concat(more(A, B, C), [dt(O0, { r: 3.4 }), ten(180, 'A'), ten(0, 'B'), ten(c, 'C')]), OP); }, hankei = cv(arc(O0, 1.1, 180, 360), { color: 'acc', w: 2.4 });
const en3 = function (more) { return enD(80, function (A, B, C) { return [an(A, B, C, '40°', 'acc2')].concat(more(A, B, C)); }); }, chok = function (A, B, C) { return [ra(C, A, B, { w: 2.2 }), tx(C, '90°', { off: [-2, 27], size: 14 }), hankei, tx(O0, '180°', { off: [0, 34], color: 'acc', size: 16 }), tx(O0, 'O', { off: [0, -12] })]; };
/* 円を n こに 切り、はじめの k こを ぬる。o.mid: ぬった 所の まん中の 文字、o.a: 中心角の 文字 */
const kiru = function (n, k, o) { o = o || {}; const e = 360 / n, I = [circ(O0, 5, { color: 'dim' })]; for (let i = 0; i < k; i++) I.push(poly(pie(O0, 5, i * e, i * e + e), o.fill || (o.two && i % 2 ? 'acc3' : 'acc2'), { w: 1.8 })); for (let i = 0; i < n && !o.plain; i++) I.push(sg(O0, at(i * e), { w: 1.8 })); return geo(I.concat(o.more || []), OP); };
const VC = { view: [-4.4, -3, 4.4, 4.2], pad: 14, maxH: 220 }, ie = [[-3, 0], [3, 0]], ieAB = [dt(ie[0], { r: 5 }), dt(ie[1], { r: 5 }), tx(ie[0], 'A', { off: [-9, 14], size: 15 }), tx(ie[1], 'B', { off: [9, 14], size: 15 })], ieM = [sg(ie[0], ie[1])].concat(tick(ie[0], O0, 1), tick(O0, ie[1], 1), [dt(O0, { r: 4 }), tx(O0, 'M', { off: [13, 13], size: 15 })]);
const ieP = [sg(ie[0], [0, 3]), sg(ie[1], [0, 3])].concat(tick(ie[0], [0, 3], 2, 0, 'acc2'), tick(ie[1], [0, 3], 2, 0, 'acc2'), [dt([0, 3], { r: 4, color: 'acc' }), tx([0, 3], 'P', { off: [15, -4], size: 15 })]);
const r9 = tx([2.5, 0], '9cm', { off: [0, 13], size: 15 }), huti = function (a, b, s, d, c) { const p = at((a + b) / 2), t = (a + b) / 2 * Math.PI / 180; return [cv(arc(O0, 5, a, b), { color: c || 'acc', w: 5 }), tx(p, s, { off: [Math.cos(t) * d, -Math.sin(t) * d], color: c || 'acc', size: 17 })]; };
/* 直径AB と、上の 点C(向き c°)、下の 点D(向き d°)。o: O の 名前の ずれ */
const enS = function (c, d, more, o) { const A = at(180), B = at(0), C = at(c), D = at(d); return geo([circ(O0, 5)].concat(more(A, B, C, D), [sg(A, B), sg(A, C), sg(A, D), sg(C, D), sg(B, C), dt(O0, { r: 3.4 }), tx(O0, 'O', { off: o || [-10, 12] }), ten(180, 'A'), ten(0, 'B'), ten(c, 'C'), ten(d, 'D')]), OP); }, en4 = function (more) { return enS(80, -75, function (A, B, C, D) { return more(A, B, C, D).concat([an(A, B, C, '40°', 'acc2')]); }); };
/* ちょっかくの神殿 */
const p25 = [[0, 0], [2, 0], [0, 5]], L25 = [tx([1, 0], '2', { off: [0, 13], size: 16 }), tx([0, 2.5], '5', { off: [-12, 0], size: 16 }), tx([1, 2.5], 'c', { off: [11, -4], color: 'acc', size: 17 })], waku = { p: box(0, 0, 7, 7), fill: '', color: 'acc', w: 3.4 };
const san3 = [[[2, 0], [7, 0], [7, 2]], [[7, 2], [7, 7], [5, 7]], [[5, 7], [0, 7], [0, 5]]].map(function (p) { return { p: p, fill: 'acc3' }; }), go5 = tx([5.4, 0.62], '5', { size: 16 }), P77 = { maxH: 236 };
/* 直角三角形 [直角, 右, 上] と、3つの 辺の 外がわの 正方形。t: 辺の 文字 [下, たて, 斜辺]、q: 正方形の 中の 文字(なければ かかない) */
const sanH = function (w, h, t, q, o) {
  o = o || {}; const T = [[0, 0], [w, 0], [0, h]], I = [], E = [[0, 1, 2], [0, 2, 1], [1, 2, 0]]; let on = false; E.forEach(function (e, i) { if (q && q[i]) { on = true; sqOn(T[e[0]], T[e[1]], T[e[2]], q[i], i === 2 ? 'acc' : 'acc3').forEach(function (z) { I.push(z); }); } }); I.push(poly(T, 'acc2'), ra(T[0], T[1], T[2])); if (o.bold) I.push(sg(T[1], T[2], YE));
  E.forEach(function (e, i) { if (t[i] && !(q && q[i])) I.push(by(T[e[0]], T[e[1]], T[e[2]], t[i], { size: 16, color: t[i] === 'x' ? 'acc' : undefined })); }); return geo(I, on || o.all ? { view: [-h, -w, w + h, w + h], pad: 6, maxH: 250 } : { pad: 26, maxH: 200 });
};
const S56 = Math.sqrt(56);
const R45 = Math.sqrt(45), sei = function (s, b) { return geo([poly(box(0, 0, 6, 6), 'acc2'), tx([3, 3], s, { off: [0, 0], size: 26 }), tx([3, 0], b, { off: [0, 15], size: 18, color: b === 'x' ? 'acc' : undefined })], { maxH: 220, pad: 30 }); };
const kyuS = function (b) { const l = [poly(box(0, 0, 6, 6), 'acc2'), poly(box(0, 4, 2, 2), 'acc'), tx([1, 5], '5', { off: [0, 0], size: 20 })]; [2, 4].forEach(function (i) { l.push(sg([i, 0], [i, 6]), sg([0, i], [6, i])); }); return geo(l.concat([1, 3, 5].filter(function () { return b; }).map(function (x) { return tx([x, 0], '√5', { off: [0, 15], size: 17, color: 'acc' }); }), b ? [] : [tx([3, 0], 'x', { off: [0, 15], size: 18, color: 'acc' })]), { maxH: 220, pad: 30 }); };
const T45 = [[5, 0], [0, 0], [5, 5]], han = function (b, d, o) { return geo([poly(box(0, 0, 5, 5), '', DOT), poly(T45, 'acc2'), ra([5, 0], [0, 0], [5, 5]), an([0, 0], [5, 0], [5, 5], '45°', 'acc2', { ld: 46 }), tx([2.5, 0], b, { off: [0, 14], size: 17, color: b === 'x' ? 'acc' : undefined }), by([0, 0], [5, 5], [5, 0], d, { size: 17, color: d === 'x' ? 'acc' : undefined })], { maxH: 226, pad: 28 }); };
const V30 = [0, 5 * Math.sqrt(3)], han3 = function (b, t, s, o) { o = o || {}; const c = function (s) { return s === 'x' ? 'acc' : undefined; }, I = [poly([[0, 0], [5, 0], V30], 'acc2')]; if (!o.half) I.unshift(poly([[-5, 0], [0, 0], V30], o.both ? 'acc3' : '', o.both ? {} : DOT)); if (o.half) I.push(ra([0, 0], [5, 0], V30, { w: 2.2 })); I.push(an([5, 0], V30, [0, 0], '60°', 'acc2'), an(V30, [0, 0], [5, 0], '30°', 'acc2', { r: 30, ld: 45 }), tx([2.5, 0], b, { off: [0, 14], size: 17, color: c(b) })); if (t) I.push(by([0, 0], V30, [5, 0], t, { size: 17, color: c(t) })); if (s) I.push(by([5, 0], V30, [0, 0], s, { size: 17, color: c(s) })); return geo(I, { view: [-5, 0, 5, V30[1]], maxH: 226, pad: 24 }); };
/* 点 A と B、H: 直角の かど。y: たての はんい */
const kyori = function (A, B, H, y, more) { return geo([{ t: 'grid', x: [-4, 4], y: y }].concat(more.nuru ? [poly([A, H, B], 'acc2', { line: false })] : [], [{ t: 'axis', x: [-4.4, 4.4], y: [y[0] - 0.4, y[1] + 0.4], strong: true }], more, [sg(A, B, { color: 'acc', w: 2.6 }), { t: 'point', p: A, label: 'A', away: B }, { t: 'point', p: B, label: 'B', away: A }]), { maxH: 226 }); };
const kA = [-3, -1], kB = [3, 2], kH = [3, -1], yoko = [sg(kA, kH, { dash: true, color: 'acc2', w: 2.4 }), tx([1, -1], '6', { off: [0, 13], color: 'acc2', size: 17 })], tateK = [sg(kH, kB, { dash: true, color: 'acc3', w: 2.4 }), tx([3, 0.5], '3', { off: [12, -2], color: 'acc3', size: 17 })], tyoku = [ra(kH, kA, kB, { w: 2.2 })];
const kyo1 = function (more) { return kyori(kA, kB, kH, [-3, 3], more); }, nuri = function (l) { return Object.assign(l, { nuru: true }); };
/* もやの天文台 */
const VE = [0, 3 * Math.sqrt(3)], EL = [-3, 0], ER = [3, 0], sei6 = function (side, more, all) { return geo([poly([EL, ER, VE], all ? 'acc' : 'dim'), by(ER, VE, O0, side, { size: 16 })].concat(more || []), { view: [-3, 0, 3, VE[1]], maxH: 226, pad: 26 }); };
const mannaka = function (o) { return (o.half ? [poly([O0, ER, VE], 'acc2')] : []).concat([sg(O0, VE, { dash: true, w: 2.2 }), ra(O0, ER, VE, { w: 2.2 })], o.a ? [an(ER, VE, EL, '60°', 'acc2')] : [], o.b ? [tx([1.5, 0], o.b, { off: [0, 14], size: 16 })] : [], o.h ? [tx([0, 1.5], o.h, { off: [o.h === 'x' ? -11 : -31, 0], size: 16, color: 'acc' })] : []); };
/* 横 w、おくゆき d、高さ h の 直方体。中を 通る 対角線は、左下の 手前(E)から 右上の おく(C)。t: 辺の 文字 [横, おくゆき, 高さ] */
const hako = function (w, d, h, t, o) { const B = M.solids.cuboid(w, d, h); return Object.assign({}, B, { labels: false, pad: [46, 26], notes: [{ p: [w / 2, 0, 0], off: [0, 14], s: t[0] }, { p: [w, d / 2, 0], off: [19, 9], s: t[1] }, { p: [w, d, h / 2], off: [18, 0], s: t[2] }].filter(function (n) { return n.s; }).concat(o.notes || []), segs: ['EC'].concat(o.segs || []), paint: o.paint || [], lines: o.lines || [] }); };
const soko4 = { segs: ['EG'], paint: [{ p: ['E', 'F', 'G', 'H'], fill: 'acc' }] }, san = { paint: soko4.paint, lines: ['EG', 'GC', 'EC'].map(function (e) { return { a: e[0], b: e[1], color: 'acc', w: 3.2 }; }) }, H848 = ['8cm', '4cm', '8cm'];
const tenkai = function (o) {
  const X = 3 * Math.PI, c1 = [0, 7], c2 = [0, -7], I = [poly(box(-X, -4, 2 * X, 8), o.rect ? 'acc2' : ''), circ(c1, 3), circ(c2, 3)]; if (o.up) I.push(poly(arc(c1, 3, 0, 356), 'acc', { line: false })); if (o.down) I.push(poly(arc(c2, 3, 0, 356), 'acc', { line: false }), circ(c2, 3), tx(c2, '9π', { off: [0, 0], size: 17 }));
  if (o.edge) I.push(circ(c1, 3, { color: 'acc', w: 3.6 }), sg([-X, 4], [X, 4], YE), tx([6.4, 4], '6π', { off: [0, -13], color: 'acc', size: 17 })); if (o.rect) I.push(tx([0, 0], '48π', { off: [0, 0], size: 20 })); I.push(sg(c1, [3, 7], { w: 2.4 }), dt(c1), tx([3, 7], '3cm', { off: [22, 0], size: 16 }), tx([X, 0], '8cm', { off: [21, 0], size: 16 })); if (o.up) I.push(tx([0, 5.6], '9π', { off: [0, 0], size: 17 }));
  return geo(I, { view: [-X, -10, X, 10], pad: 8, maxH: 240 });
};
const otehon = {
  /* ---- かどっこの草原・ひろさの草原 ---- */
  'hj-angle-tri': {
    title: '3つで まっすぐ',
    think: ['三角形の 3つの 角を 切って ならべると、まっすぐな 線に なる。', 'まっすぐな 線の 角は 180°。だから、3つの 角の 和も 180°。'],
    q: '三角形の 2つの 角が 70° と 50°。残りの 角 x は 何度か。', fig: geo([poly(T1, 'dim')].concat(A1)),
    steps: [
      { e: '70 + 50 = 120', t: '分かって いる 2つの 角を 合わせる', fig: geo(cut1, V1) },
      { e: '180 - 120 = 60', t: 'まっすぐな 線までの 残りが x', fig: geo(cut1.concat([wedge(C1, 0, 60, 'x', 'acc')]), V1) },
      { e: '70 + 50 + 60 = 180', t: 'たしかめ。3つで 180° に なった', fig: geo(cut1.concat([wedge(C1, 0, 60, '60°', 'acc'), tx(C1, '180°', { off: [0, 13], color: 'acc', size: 15 })]), V1) }],
    ans: 'x = 60°',
    after: [
      { head: '直角と 35° なら', e: '180 - 90 - 35 = 55', t: '図の 四角い 印は 直角。90° と 読む', fig: geo([poly(T1b, 'dim'), ra(T1b[0], T1b[1], T1b[2]), an(T1b[1], T1b[2], T1b[0], '35°', 'acc3'), an(T1b[2], T1b[0], T1b[1], 'x', 'acc')]) }],
    next: '180° まで、あと いくつかな'
  },
  'hj-angle-ext': {
    title: '外がわの 角',
    think: ['辺を まっすぐ のばすと、外がわに 角が できる。これが 外角。', '外角と、となりの 内がわの 角（内角）で、まっすぐな 線 180°。'],
    q: '図の 三角形で、角A は 55°、角B は 65°。頂点C の 外角 x は 何度か。', fig: ex1(function (t, D) { return [an(t[1], D, t[2], 'x', 'acc')]; }),
    steps: [
      { e: '180 - 55 - 65 = 60', t: '3つの 角の 和から、角C は 60°', fig: ex1(function (t, D) { return [an(t[1], D, t[2], 'x', 'acc'), an(t[1], t[2], t[0], '60°', 'dim', { lc: 'fg' })]; }) },
      { e: '180 - 60 = 120', t: '外角と 角C で まっすぐな 線', fig: ex1(function (t, D) { return [an(t[1], D, t[2], 'x', 'acc'), an(t[1], t[2], t[0], '60°', 'dim', { lc: 'fg' }), sg(t[1], D, YE), tx(t[1], '180°', { off: [34, 14], color: 'acc', size: 15 })]; }) },
      { e: '55 + 65 = 120', t: '残り 2つの 角の 和と 同じに なる', fig: ex1(function (t) { return [wedge(t[1], 0, 65, '65°', 'acc3'), wedge(t[1], 65, 120, '55°', 'acc2')]; }) }],
    ans: 'x = 120°',
    after: [
      { head: '外角が 110°、角A が 45° なら', e: '110 - 45 = 65', t: '外角から、分かって いる 角を ひく', fig: exT(45, 65, 70, function (t, D) { return [an(t[2], t[0], t[1], '45°', 'acc2'), an(t[0], t[1], t[2], 'x', 'acc'), an(t[1], D, t[2], '110°', 'acc3')]; }) }],
    next: 'となりに ない 角は どれかな'
  },
  'hj-angle-parallel': {
    title: '同じ 角を さがす',
    think: ['平行な 2つの 直線に ななめの 線を 引くと、同じ 角が 2か所に できる。', 'まず、分かって いる 角と 同じ 大きさの 角を 1つ 見つける。'],
    q: '図の 直線 ℓ と m は 平行。x は 何度か。', same: { ans: ['115'], fig: ['"label":"65°","color":"fg"', '"label":"x","color":"acc"', '"a":[-5,2.3]'] }, fig: para3([a65, xR]),
    steps: [
      { e: '65', t: '上の 65° を、下の 線まで ずらす', fig: para3([a65f, b65, xR]) },
      { e: '65 + x = 180', t: 'その 角と x で まっすぐな 線', fig: para3([naname, a65f, b65, xR]) },
      { e: '180 - 65 = 115', t: '180° から ひく', fig: para3([naname, a65f, b65, xR, tx(pD, '180°', { off: [-30, 13], color: 'acc3', size: 15 })]) }],
    ans: 'x = 115°',
    after: [
      { head: '同じ 位置の 角なら', e: 'x = 65', t: '同位角と いう。ずらすと ぴったり 重なる', fig: para3([a65f, an(pD, to(pD, -65), to(pD, 0), 'x', 'acc', { fill: 'acc' })]) },
      { head: 'ななめ 向かいの 角なら', e: 'x = 65', t: '錯角と いう。これも 同じ 大きさ', fig: para3([a65f, an(pD, to(pD, 115), to(pD, 180), 'x', 'acc', { fill: 'acc' })]) }],
    next: '同じ 角か、合わせて 180° か'
  },
  'hj-area-tri': {
    title: '長方形の 半分',
    think: ['三角形を 長方形で 囲む。外の すきまは、三角形と 同じ 広さ。', '高さは、底辺から まっすぐ 上に はかった 長さ。'],
    q: '底辺 12cm、高さ 7cm の 三角形の 面積は 何cm^2 か。', fig: paper(12, 7, [triP], h7),
    steps: [
      { e: '12 × 7 = 84', t: '三角形を 囲む 長方形の 面積', fig: paper(12, 7, [triP, wide], h7) },
      { e: '84 ÷ 2 = 42', t: '三角形は、その ちょうど 半分', fig: paper(12, 7, [triP, wide], h7, triCut) },
      { e: '12 × 7 ÷ 2 = 42', t: '1つの 式に まとめると こう なる' }],
    ans: '42 cm^2',
    after: [
      { head: 'ななめの 辺が 8cm なら', e: '12 × 7 ÷ 2 = 42', t: 'ななめの 長さは 使わない', fig: paper(12, 7, [triP], h7.concat([tx([2, 3.5], '8cm', { off: [-22, -6], color: 'dim', size: 15 })])) },
      { head: '底辺 6cm で、高さが 外なら', e: '6 × 7 ÷ 2 = 21', t: '底辺を のばした 線から はかる', fig: paper(9, 7, [[[0, 0], [6, 0], [9, 7]]], [sg([6, 0], [9, 0], { dash: true, w: 2 }), sg([9, 0], [9, 7], { dash: true, w: 2 }), ra([9, 0], [9, 7], [6, 0]), tx([9, 3.5], '7cm', { off: [26, 0], size: 15 }), tx([3, 0], '6cm', { off: [0, 13], size: 15 })], { pad: 42 }) }],
    next: '底辺と 直角の 長さは どれかな'
  },
  'hj-area-para': {
    title: '切って 動かす',
    think: ['平行四辺形は、はしの 三角形を 切って 動かすと、長方形に なる。', '台形は、同じ ものを 2つ 合わせると、平行四辺形に なる。'],
    q: '図の 平行四辺形の 面積は 何cm^2 か。', same: { text: '平行四辺形の', ans: ['54'], fig: ['"s":"6cm"', '"s":"9cm"', '"s":"7cm"'] }, fig: paper(13, 6, [heiko], [sg([4, 0], [4, 6], { dash: true, w: 2 }), ra([4, 0], [4, 6], [5, 0]), tx([4, 3], '6cm', { off: [20, 0], size: 15 }), tx([4.5, 0], '9cm', { off: [0, 13], size: 15 }), by([0, 0], [4, 6], [9, 0], '7cm')]),
    steps: [
      { e: '9', t: '動かしても、横の 長さは 9cm の まま', fig: paper(13, 6, [heiko], L96, moved) },
      { e: '6', t: 'たては 高さの 6cm。7cm では ない', fig: paper(13, 6, [heiko], L96.concat([sg([4, 0], [4, 6], { color: 'acc3', w: 5 })]), moved) },
      { e: '9 × 6 = 54', t: 'できた 長方形の 面積と 同じ', fig: paper(13, 6, [{ p: box(4, 0, 9, 6), fill: 'acc3', color: 'acc3', w: 3 }], L96) }],
    ans: '54 cm^2',
    after: [
      { head: '上 4cm、下 10cm の 台形なら', e: '4 + 10 = 14', t: '2つ 合わせた ときの 底辺', fig: paper(17, 6, [dai], L14, { cut: [{ p: dai, turn: [8.5, 3], copy: true }] }) },
      { head: 'その 高さが 6cm なら', e: '14 × 6 ÷ 2 = 42', t: '2つ分なので、半分に する', fig: paper(17, 6, [dai], L14, { cut: [{ p: dai, turn: [8.5, 3], copy: true, fill: 'dim' }] }) }],
    next: 'たては どの 長さかな'
  },
  'hj-area-unit': {
    title: 'たても 横も 直す',
    think: ['1m^2 は、たても 横も 1m の 正方形の 広さ。1m は 100cm。', '1cm^2 の 正方形が、100こずつ 100れつ ならぶ。'],
    q: '7m^2 は 何cm^2 か。', fig: m2('1m'),
    steps: [
      { e: '100 × 100 = 10000', t: '100倍では なく、10000倍', fig: m2('100cm', [poly(box(0, 0, 0.42, 0.42), 'acc', { color: 'acc' }), tx([0.42, 0.42], '1cm²', { off: [20, -6], color: 'acc', size: 15 })]) },
      { e: '7 × 10000', t: '7m^2 なので、その 7つ分', fig: m2s(7) },
      { e: '7 × 10000 = 70000', t: '7 の あとに 0 を 4つ' }],
    ans: '70000 cm^2',
    after: [
      { head: '40000cm^2 を m^2 に するなら', e: '40000 ÷ 10000 = 4', t: '10000cm^2 ごとに 1m^2', fig: m2s(4) },
      { head: '6cm^2 を mm^2 に するなら', e: '6 × 10 × 10 = 600', t: '1cm は 10mm。10 × 10 で 100倍', fig: paper(10, 10, [box(0, 0, 10, 10)], [tx([5, 0], '10mm', { off: [0, 13], size: 15 }), tx([10, 5], '10mm', { off: [25, 0], size: 15 }), tx([5, 10], '1cm²', { off: [0, -13], size: 15 })], { maxH: 210 }) }],
    next: 'たても 横も、直したかな'
  },
  'hj-area-circle': {
    title: '切って ならべる',
    think: ['円を 細かく 分けて ならべると、長方形に 近づく。', '横は 円周の 半分、たては 半径。円周は 直径の π 倍（π は 3.14 くらい）。'],
    q: '半径 5cm の 円の 面積は 何cm^2 か。π を 使って 答えよ。', fig: geo([circ([0, 0], 5), sg([0, 0], [5, 0], YE), dt([0, 0]), tx([2.5, 0], '5cm', { off: [0, -13], size: 16 })], { maxH: 190 }),
    steps: [
      { e: '10 × π ÷ 2 = 5 × π', t: '横。円周の 半分は 半径の π 倍', fig: geo(piz(), { maxH: 190 }) },
      { e: '5 × π × 5', t: '横に、たての 5cm を かける', fig: geo(narabe(), { view: [-1, -0.6, 17.4, 5.4], pad: 26 }) },
      { e: '5 × 5 × π = 25π', t: '半径 × 半径 の π 倍に なる' }],
    ans: '25π cm^2',
    after: [
      { head: '直径 12cm なら', e: '6 × 6 × π = 36π', t: '12 ÷ 2 = 6。先に 半径を 出す', fig: geo([circ([0, 0], 6), sg([-6, 0], [6, 0], { w: 2 }), sg([0, 0], G.on([0, 0], 6, 60), YE), dt([0, 0]), tx([0, 0], '12cm', { off: [0, 13], size: 16 }), by([0, 0], G.on([0, 0], 6, 60), [6, 0], '6cm', { size: 16, color: 'acc' })], { maxH: 190 }) }],
    next: '半径は 何cm かな'
  },
  'hj-circle-len': {
    title: '直径の π 倍',
    think: ['どんな 円でも、まわりの 長さは 直径の 3.14倍くらい。', 'この 数を π（パイ）と 書く。だから 円周は 直径の π 倍。'],
    q: '半径 8cm の 円の 円周は 何cm か。π を 使って 答えよ。', fig: geo(maru('8cm'), { maxH: 190 }),
    steps: [
      { e: '8 × 2 = 16', t: '直径は、半径の 2つ分', fig: geo(maru('16cm', true), { maxH: 190 }) },
      { e: '16 × π', t: '円周は、直径の π 倍', fig: nobasu('') },
      { e: '16π', t: '× を 書かずに、数の あとに π', fig: nobasu('16π cm') }],
    ans: '16π cm',
    after: [
      { head: '直径 15cm なら', e: '15 × π = 15π', t: '直径なので、2倍に しない', fig: geo(maru('15cm', true), { maxH: 190 }) }],
    next: '半径か 直径か、先に 見よう'
  },
  'hj-vol-prism': {
    title: '1段分を 積む',
    think: ['体積は、1つの 辺が 1cm の 立方体が いくつ 入るか。', 'まず 1段分を 数えて、それを 何段 積むかを 考える。'],
    q: 'たて 3cm、横 4cm、高さ 6cm の 直方体の 体積は 何cm^3 か。', fig: cubes(4, 3, 6, { plain: true, side: ['4cm', '3cm', '6cm'] }),
    steps: [
      { e: '3 × 4 = 12', t: '1段に 12こ 入る', fig: cubes(4, 3, 1, { of: 6, side: ['4cm', '3cm', '6cm'] }) },
      { e: '12 × 6 = 72', t: '高さが 6cm なので、6段 積む', fig: cubes(4, 3, 6, { side: ['4cm', '3cm', '6cm'] }) },
      { e: '3 × 4 × 6 = 72', t: '1つの 式に まとめると こう なる' }],
    ans: '72 cm^3',
    after: [
      { head: '底面積 20cm^2、高さ 7cm なら', e: '20 × 7 = 140', t: '三角柱も 同じ。1段分は 20', fig: Object.assign({}, M.solids.prism(3, Math.sqrt(80 / Math.sqrt(3)) / Math.sqrt(3), 7), { labels: false, paint: [{ p: ['D', 'E', 'F'], fill: 'acc' }], notes: [{ p: [0, 1.96, 0], off: [0, 14], s: '20cm²' }, { p: 'E', off: [22, -80], s: '7cm' }] }) },
      { head: '底面積 25πcm^2、高さ 4cm なら', e: '25π × 4 = 100π', t: '円柱も 同じ。π は 付けた まま', fig: null }],
    next: '1段分は いくつかな'
  },
  'hj-vol-cone': {
    title: '3回で いっぱい',
    think: ['先の とがった 形を 錐と いう。底面と 高さが 同じ 柱と くらべる。', '錐の 入れ物で 水を 3回 入れると、柱が ちょうど いっぱい。'],
    q: '底面積 30cm^2、高さ 7cm の 四角錐の 体積は 何cm^3 か。', fig: sui('30cm²', S30, 7, function (p, s, h) { return takasa(p, s + 1.8, s / 2, h, '7cm'); }),
    steps: [
      { e: '30 × 7 = 210', t: '底面と 高さが 同じ 柱の 体積', fig: tonari(0) },
      { e: '210 ÷ 3 = 70', t: '3回で いっぱい。1回分は 3で わる', fig: tonari(3) },
      { e: '30 ÷ 3 × 7 = 70', t: '先に 3で わると、計算が 楽', fig: tonari(1) }],
    ans: '70 cm^3',
    after: [
      { head: '底面の 1つの 辺が 6cm、高さ 5cm なら', e: '6 × 6 × 5 ÷ 3 = 60', t: '先に 底面積 6 × 6 = 36 を 出す', fig: sui('6cm', 6, 5, function (p, s, h) { p.notes.push({ p: [s, s / 2, 0], off: [22, 10], s: '6cm' }); return takasa(p, s + 1.6, s / 2, h, '5cm'); }) },
      { head: '底面積 36πcm^2、高さ 5cm なら', e: '36π × 5 ÷ 3 = 60π', t: '円錐も 同じ。π は 付けた まま', fig: null }],
    next: '柱の いくつ分かな'
  },
  'hj-vol-unit': {
    title: '1L の 箱',
    think: ['たて、横、高さが どれも 10cm の 箱に 入る 水が 1L。', 'この 箱に 1cm^3 の 立方体が いくつ 入るかを 数える。'],
    q: '4L は 何cm^3 か。', fig: cubes(1, 1, 1, { plain: true, side: ['10cm', '10cm', '10cm'], top: '1L', max: 120 }),
    steps: [
      { e: '10 × 10 = 100', t: '1段に 100こ 入る', fig: cubes(10, 10, 1, { of: 10, side: ['10cm', '10cm', '10cm'] }) },
      { e: '100 × 10 = 1000', t: '10段で 1000こ。1L は 1000cm^3', fig: cubes(10, 10, 10, { side: ['10cm', '10cm', '10cm'] }) },
      { e: '4 × 1000 = 4000', t: '4L なので、その 4つ分', fig: cubes(1, 1, 1, { plain: true, n: 4, top: '1L' }) }],
    ans: '4000 cm^3',
    after: [
      { head: '5m^3 を L に するなら', e: '5 × 1000 = 5000', t: '1m^3 に、1L の 箱が 1000こ 入る', fig: cubes(10, 10, 10, { side: ['1m', '1m', '1m'], one: '1L' }) },
      { head: '250mL を cm^3 に するなら', e: '250', t: '1mL は 1cm^3。数は 同じ', fig: cubes(1, 1, 1, { plain: true, side: ['1cm', '1cm', '1cm'], one: '1mL', max: 90 }) }],
    next: '1L は 何cm^3 だったかな'
  },
  /* ---- たかくの森 ---- */
  'hj-poly-sum': {
    title: '三角形に 分ける',
    think: ['多角形の 内がわの 角が 内角。1つの 頂点から 線を 引いて 分ける。', 'できた 三角形は、どれも 3つの 角の 和が 180°。'],
    q: '図の 六角形の、内角の 和は 何度か。', fig: fan(ROKU),
    steps: [
      { e: '6 - 2 = 4', t: '両どなりには 引けない。三角形は 4つ', fig: fan(ROKU, true) },
      { e: '180 × 4 = 720', t: '三角形 4つ分の 角を 合わせる', fig: fan(ROKU, true, true) },
      { e: '180 + 180 + 180 + 180 = 720', t: 'たしかめ。1つずつ 足しても 同じ' }],
    ans: '720°',
    after: [
      { head: '四角形 なら', e: '180 × 2 = 360', t: '三角形が 2つ', fig: fan([222, 322, 38, 140], true) },
      { head: '内角の 和が 900° なら', e: '900 ÷ 180 + 2 = 7', t: '三角形が 5つ。角は それより 2つ 多い', fig: fan([240, 295, 345, 38, 90, 142, 192], true) }],
    next: '三角形は いくつ できるかな'
  },
  'hj-quad-angle': {
    title: '4つの 角の 和は 360°',
    think: ['四角形に 線を 1本 引くと、三角形が 2つ できる。', 'だから、4つの 角の 和は 180° の 2つ分。'],
    q: '図の 四角形で、x は 何度か。', same: { fig: ['"label":"80°"', '"label":"95°"', '"label":"110°"'] }, fig: { type: 'geo', items: [{ t: 'poly', pts: [[0.0000, 0.0000], [5.0000, 0.0000], [5.2161, 2.4703], [0.7988, 4.5301]], fill: true }, { t: 'angle', at: [0.0000, 0.0000], a: [5.0000, 0.0000], b: [0.7988, 4.5301], label: '80°', color: 'fg' }, { t: 'angle', at: [5.0000, 0.0000], a: [5.2161, 2.4703], b: [0.0000, 0.0000], label: '95°', color: 'fg' }, { t: 'angle', at: [5.2161, 2.4703], a: [0.7988, 4.5301], b: [5.0000, 0.0000], label: '110°', color: 'fg' }, { t: 'angle', at: [0.7988, 4.5301], a: [0.0000, 0.0000], b: [5.2161, 2.4703], label: 'x', color: 'acc' }] },
    steps: [
      { e: '180 × 2 = 360', t: '三角形 2つ分' },
      { e: '80 + 95 + 110 = 285', t: '分かって いる 3つの 角を 足す' },
      { e: '360 - 285 = 75', t: '残りが x' }],
    ans: 'x = 75°',
    after: [{ head: '1つの 角 x と、90°、90°、60° なら', e: '360 - 240 = 120', t: '90 + 90 + 60 = 240', fig: null }],
    next: '4つ 合わせると 何度かな'
  },
  'hj-poly-ext': {
    title: '1周すると 360°',
    think: ['辺を まっすぐ のばした とき、外に できる 角が 外角。', '外がわを 1周すると、向きは ちょうど 360° 回る。'],
    q: '正十二角形の 1つの 外角 x は 何度か。', fig: gai(12, 'x'),
    steps: [
      { e: '360', t: '1周で 回る 角。角が いくつでも 同じ', fig: gai(12, 'x', { turn: true }) },
      { e: '360 ÷ 12 = 30', t: '12この 角で、同じだけ 回る', fig: gai(12, 'x', { all: true }) },
      { e: '30 × 12 = 360', t: 'たしかめ。12回で 1周した', fig: gai(12, '30°', { all: true }) }],
    ans: 'x = 30°',
    after: [
      { head: '1つの 外角が 40° なら', e: '360 ÷ 40 = 9', t: '40° が 9こで 1周。正九角形', fig: gai(9, '40°') },
      { head: '正五角形の 内角 なら', e: '180 - 72 = 108', t: '外角は 72°。180° から ひく', fig: gai(5, '72°', { inner: 'x', lc: 'acc2' }) }],
    next: '1周は 360°。角は いくつかな'
  },
  'hj-cong-side': {
    title: '重なる 所を 見る',
    think: ['合同は、ぴったり 重なる こと。重なる 所を「対応する」と 言う。', '名前は、重なる 順に 書いて ある。向きが ちがっても 同じ。'],
    q: '図の 三角形ABC と 三角形EFD は 合同。頂点は、対応する 順に 書いて ある。辺DE は 何cm か。', same: { text: '三角形EFD は 合同。頂点は、対応する 順に 書いて ある。辺DE', fig: ['"s":"6cm"', '"s":"9cm"', '"s":"7cm"}]'] }, fig: gou([]),
    steps: [
      { e: 'ABC、EFD', t: 'A と E、B と F、C と D が 重なる', fig: gou(maru3) },
      { e: 'DE = CA', t: 'D は C に、E は A に 重なる', fig: gou(CAED) },
      { e: 'CA = 7', t: '図で CA は 7cm。DE も 同じ', fig: gou(CAED.concat([by(G2[2], G2[0], G2[1], '7cm', { color: 'acc' })])) }],
    ans: '7 cm',
    after: [
      { head: '角F なら', e: '角F = 角B', t: 'F は B に 重なる。角B の 大きさを 読む', fig: gou([an(G1[1], G1[2], G1[0], '', 'acc', { fill: 'acc', r: 22 }), an(G2[1], G2[2], G2[0], '', 'acc', { fill: 'acc', r: 22 })]) }],
    next: '名前の 順番を くらべよう'
  },
  'hj-cong-cond': {
    title: '印を 数える',
    think: ['同じ 印の 所は 等しい。辺の 印と 角の 印を、分けて 数える。', '3つ そろうと 形が 1つに 決まる。だから 合同と 言える。'],
    q: '図の 2つの 三角形は、同じ 印の 所が 等しい。合同と 言うために 使う 条件は どれか。', same: { fig: '"pts":[[10.2,0.88071' }, fig: futatu('sas'),
    steps: [
      { e: '2', t: '印の 付いた 辺は 2組', fig: futatu('sas', huto) },
      { e: '1', t: '印の 付いた 角は 1組', fig: futatu('sas', huto.concat([J1, J2].map(function (S) { return an(S[0], S[1], S[2], '', 'acc2', { fill: 'acc2', r: 40 }); }))) },
      { e: '2 + 1 = 3', t: '3つ そろった。角は 2つの 辺に はさまれる', fig: geo([poly(J2, '', DOT), poly(J1, 'acc2'), poly(J1, 'acc', { color: 'acc', w: 3 })].concat(sirusi(J1, 'sas')), VJ) }],
    ans: '2組の 辺と その間の 角が それぞれ 等しい',
    after: [
      { head: '辺の 印が 3組 なら', e: '3', t: '角の 印は ない。3組の 辺が 等しい', fig: futatu('sss') },
      { head: '辺が 1組、角が 2組 なら', e: '1 + 2 = 3', t: '角は、その 辺の 両端に ある', fig: futatu('asa') }],
    next: '辺は 何組、角は 何組かな'
  },
  'hj-cong-need': {
    title: '間の 角を さがす',
    think: ['2組の 辺が 等しい だけでは、合同とは 言えない。ひらき方が 変わる。', '2つの 辺の 間の 角が 等しいと、形が 1つに 決まる。'],
    q: '三角形ABC と 三角形DEF で、AB = DE、BC = EF。', fig: { type: 'geo', items: [{ t: 'poly', pts: [[0.6, 3], [0, 0], [4, 0]], fill: true }, { t: 'seg', a: [0.6, 3], b: [0, 0], color: 'acc' }, { t: 'seg', a: [0, 0], b: [4, 0], color: 'acc' }, { t: 'point', p: [0.6, 3], label: 'A', pos: 'n', dot: false }, { t: 'point', p: [0, 0], label: 'B', pos: 'sw', dot: false }, { t: 'point', p: [4, 0], label: 'C', pos: 'se', dot: false }] },
    steps: [
      { e: 'AB = DE、BC = EF', t: '等しいのは、辺AB と 辺BC' },
      { e: '角B', t: '2つの 辺は B で つながる。間の 角は 角B', fig: { type: 'geo', items: [{ t: 'poly', pts: [[0.6, 3], [0, 0], [4, 0]], fill: true }, { t: 'seg', a: [0.6, 3], b: [0, 0], color: 'acc' }, { t: 'seg', a: [0, 0], b: [4, 0], color: 'acc' }, { t: 'angle', at: [0, 0], a: [4, 0], b: [0.6, 3], label: '○', color: 'acc' }, { t: 'point', p: [0.6, 3], label: 'A', pos: 'n', dot: false }, { t: 'point', p: [0, 0], label: 'B', pos: 'sw', dot: false }, { t: 'point', p: [4, 0], label: 'C', pos: 'se', dot: false }] } },
      { e: '角B = 角E', t: 'これで「2組の 辺と その間の 角」に なる' }],
    ans: '角B = 角E',
    after: [{ head: 'AC = DF、BC = EF なら', e: '角C = 角F', t: '2つの 辺は C で つながる', fig: null }],
    next: '2つの 辺は どこで つながるかな'
  },
  'hj-isosceles-ext': {
    title: '同じ 角が 2つ',
    think: ['二等辺三角形は、2つの 辺が 同じ 長さ。下の 2つの 角も 同じ。', '同じ 辺の 間の 角が 頂角。残りの 2つが 底角。'],
    q: '図の 三角形ABC は、AB = AC の 二等辺三角形。角A が 50° の とき、頂点C の 外角 x は 何度か。', fig: nito1(function (P, X) { return [an(P[2], X, P[0], 'x', 'acc')]; }),
    steps: [
      { e: '180 - 50 = 130', t: '3つの 角の 和から、頂角を ひく', fig: nito1(function (P, X) { return soko(P, '').concat([an(P[2], X, P[0], 'x', 'acc')]); }) },
      { e: '130 ÷ 2 = 65', t: '底角は 2つとも 同じ。半分に する', fig: nito1(function (P, X) { return soko(P, '65°').concat([an(P[2], X, P[0], 'x', 'acc')]); }) },
      { e: '180 - 65 = 115', t: '外角と 角C で、まっすぐな 線', fig: nito1(function (P, X) { return soko(P, '65°').concat([an(P[2], X, P[0], 'x', 'acc'), sg(P[2], X, YE), tx(P[2], '180°', { off: [32, 14], color: 'acc', size: 15 })]); }) },
      { e: '50 + 65 = 115', t: 'たしかめ。残り 2つの 角の 和と 同じ', fig: nito1(function (P) { return [an(P[1], P[2], P[0], '65°', 'acc3'), wedge(P[2], 0, 65, '65°', 'acc3'), wedge(P[2], 65, 115, '50°', 'acc2')]; }) }],
    ans: 'x = 115°',
    after: [
      { head: '頂点C の 外角が 125° で、角A なら', e: '180 - 55 × 2 = 70', t: '底角は 180 - 125 = 55。それが 2つ', fig: nito(70, function (P, X) { return [an(P[0], P[1], P[2], 'x', 'acc')].concat(soko(P, '55°'), [an(P[2], X, P[0], '125°', 'acc2')]); }) },
      { head: '頂点A の 外角が 130° で、角B なら', e: '130 ÷ 2 = 65', t: '外角は、底角 2つの 和と 同じ', fig: nito(50, function (P, X) { return [an(P[0], X, P[2], '130°', 'acc2'), an(P[1], P[2], P[0], 'x', 'acc'), an(P[2], P[0], P[1], '', 'acc3')]; }, true) }],
    next: '同じ 大きさの 角は どれかな'
  },
  'hj-parallel-bend': {
    title: '線を 1本 足す',
    think: ['平行は、のばしても 交わらない こと。折れ目に 平行な 線を 1本 足す。', 'すると 錯角（ななめ 向かいの 同じ 角）が、2つ 見える。'],
    q: '図の 直線 ℓ と m は 平行。x は 何度か。', same: { fig: ['"label":"35°","color":"fg"', '"label":"50°","color":"fg"', '"label":"x","color":"acc"'] }, fig: ore(35, 50, ['35°', '50°'], function (O, p, q) { return [an(O, q, p, 'x', 'acc')]; }),
    steps: [
      { e: '35', t: '上の 35° は、足した 線の 上がわの 角', fig: ore(35, 50, ['35°', '50°'], function (O, p, q, r) { return [sen(r), ue(O, p, r)]; }) },
      { e: '50', t: '下の 50° は、足した 線の 下がわの 角', fig: ore(35, 50, ['35°', '50°'], function (O, p, q, r) { return [sen(r), ue(O, p, r), sita(O, q, r)]; }) },
      { e: '35 + 50 = 85', t: '折れ目の 角は、2つを 合わせた もの', fig: ore(35, 50, ['35°', '50°'], function (O, p, q, r) { return [sen(r), ue(O, p, r), sita(O, q, r), an(O, q, p, '85°', 'acc', { r: 62, ld: 80, w: 3.4 })]; }) }],
    ans: 'x = 85°',
    after: [
      { head: '折れ目が 100°、上が 40° で、下 なら', e: '100 - 40 = 60', t: '上の 分を ひくと、下の 分が 残る', fig: ore(40, 60, ['40°', 'x'], function (O, p, q, r) { return [sen(r), an(O, q, p, '100°', 'acc2', { ld: 38 })]; }) }],
    next: '平行な 線を 心の 中で 引こう'
  },
  'hj-proof-order': {
    title: '理由を つなぐ',
    think: ['証明は、なぜ そう 言えるかを、順番に 書いた 文。', '前の 行が、つぎの 行の 理由に なる ように ならべる。'],
    q: '△ABC（三角形ABC）は、AB = AC。辺BC の まん中の 点を M と する。∠B = ∠C（角B = 角C）を 示す。証明の 文を、正しい 順に ならべよ。', same: { text: '△ABC は、AB = AC。辺BC の まん中の 点を M と する。∠B = ∠C を 示す。' }, fig: syomei(),
    steps: [
      { e: 'AB = AC、BM = CM、AM は 共通', t: '分かって いる こと。図の 印を 書く', fig: syomei([sg(PA, PB, YE), sg(PA, PC, YE), sg(PB, PM, BL), sg(PM, PC, BL), sg(PA, PM, GR)]) },
      { e: 'だから、3組の 辺が それぞれ 等しい', t: '使う 条件。前の 行に 辺が 3組', fig: geo([poly(hidari(0.8), 'acc'), nm(sm(PA, -0.8), 'A', [-0.4, 3]), nm(sm(PB, -0.8), 'B', [0, 1.5]), tx(sm(PM, -0.8), 'M', { off: [0, 13] })].concat(tick(sm(PA, -0.8), sm(PB, -0.8), 1), tick(sm(PB, -0.8), sm(PM, -0.8), 2), migi(0.8)), VP) },
      { e: 'この 条件から、△ABM ≡ △ACM', t: '≡ は「合同」の 記号。条件が そろったので 言える', fig: geo([poly(hidari(0.8), '', DOT)].concat(migi(0.8), [poly([sm(PA, 0.8), sm(PM, 0.8), sm(PC, 0.8)], 'acc', { color: 'acc', w: 3 })]), VP) },
      { e: '合同なら 対応する 角は 等しい。∠B = ∠C', t: '∠B は「角B」の こと。重なる 角は 同じ', fig: syomei([an(PB, PM, PA, '○', 'acc', { fill: 'acc', ld: 32 }), an(PC, PA, PM, '○', 'acc', { fill: 'acc', ld: 32 })]) }],
    ans: '上の 1 から 4 の 順',
    after: [
      { head: 'AC = BC を 示す なら', e: '合同なら 対応する 辺は 等しい。AC = BC', t: 'さいごの 行が、角から 辺に かわる', fig: geo([sg([-3.4, 0], [3.4, 0]), sg([0, 0], [0, 4]), sg([-3.4, 0], [0, 4], YE), sg([3.4, 0], [0, 4], YE), ra([0, 0], [1, 0], [0, 1])].concat(tick([-3.4, 0], PM, 1), tick(PM, [3.4, 0], 1), [nm([-3.4, 0], 'A', [0, 1.5]), nm([3.4, 0], 'B', [0, 1.5]), nm([0, 4], 'C', [0, 0]), tx(PM, 'M', { off: [0, 13] })]), VP) }],
    next: 'はじめに 分かって いる ことは？'
  },
  /* ---- うつしえの洞窟 ---- */
  'hj-similar-ratio': {
    title: '形は 同じ、大きさが ちがう',
    think: ['形を かえずに、大きく したり 小さく したり した ものが 相似。', '同じ 印の 間の 辺が 対応する。その 長さの 比が 相似比。'],
    q: '図の 2つの 三角形は 相似で、同じ 印の 角が 対応する。小さい方と 大きい方の 相似比を、いちばん 簡単な 整数の 比で 表せ。', same: { text: '小さい方と 大きい方の', fig: ['"s":"12cm","color":"acc"', '"s":"20cm","color":"acc"'] }, fig: soji(S3, S5, '12cm', '20cm'),
    steps: [
      { e: '12 : 20', t: '○ と × の 間の 辺を くらべる', fig: soji(S3, S5, '12cm', '20cm', { bold: true }) },
      { e: '12 ÷ 4 = 3、20 ÷ 4 = 5', t: '両方を 同じ 4 で わる', fig: soji(S3, S5, '12cm', '20cm', { bold: true, nA: 3, nB: 5 }) },
      { e: '3 : 5', t: 'もう わり切れない。これが 答え', fig: soji(S3, S5b, '12cm', '20cm', { bold: true, nA: 3, nB: 5 }) }],
    ans: '3 : 5',
    after: [
      { head: '大きい方と 小さい方 なら', e: '5 : 3', t: '聞かれた 順に 書く' }],
    next: '○ と × の 間は どの 辺かな'
  },
  'hj-similar-side': {
    title: 'どの 辺も 同じ 何倍か',
    think: ['相似な 形は、どの 辺も 同じ 何倍かに なって いる。', '差では なく、比の 1つ分が 何cm かを 考える。'],
    q: '図の 2つの 三角形は 相似で、同じ 印の 角が 対応する。小さい方と 大きい方の 相似比は 3 : 5。x は 何cm か。', same: { text: '小さい方と 大きい方の 相似比は 3 : 5。', fig: ['"s":"12cm"', '"s":"x"'] }, fig: soji(S3, S5, '12cm', 'x'),
    steps: [
      { e: '12 ÷ 3 = 4', t: '比の 3 が 12cm。1つ分は 4cm', fig: soji(S3, S5, '12cm', 'x', { nA: 3, tA: 1, t: '4cm' }) },
      { e: '4 × 5 = 20', t: '大きい方は、その 5つ分', fig: soji(S3, S5, '12cm', 'x', { nA: 3, nB: 5, tA: 1, tB: 5, t: '4cm' }) },
      { e: '12 : 20 = 3 : 5', t: 'たしかめ。比が もとに もどった' }],
    ans: 'x = 20 cm',
    after: [
      { head: '大きい方が 35cm で、小さい方 なら', e: '35 ÷ 5 × 3 = 21', t: '5つ分が 35cm。その 3つ分', fig: soji(S3, S5, 'x', '35cm') },
      { head: 'ほかの 辺が 9cm と 18cm、x が 10cm の 方 なら', e: '10 × 2 = 20', t: '9 から 18 は 2倍。x も 2倍', fig: soji(K9, K18, '10cm', 'x', { more: [by(K9[0], K9[2], K9[1], '9cm'), by(K18[0], K18[2], K18[1], '18cm')] }) }],
    next: '比の 1つ分は 何cm かな'
  },
  'hj-similar-shadow': {
    title: '影も 相似',
    think: ['同じ ときなら、日の 光は 同じ 向きに さす。', 'だから、棒と 影、木と 影で できる 三角形は 相似に なる。'],
    q: '同じ ときに、高さ 1m の 棒の 影は 2m、木の 影は 10m だった。', fig: { type: 'geo', items: [{ t: 'poly', pts: [[0, 0], [2, 0], [0, 1]], fill: true }, { t: 'poly', pts: [[4, 0], [14, 0], [4, 5]], fill: true }, { t: 'text', p: [1, 0], s: '2m', off: [0, 14] }, { t: 'text', p: [9, 0], s: '10m', off: [0, 14] }, { t: 'text', p: [0, 0.5], s: '1m', off: [-16, 0] }] },
    steps: [
      { e: '10 ÷ 2 = 5', t: '影は 5倍' },
      { e: '1 × 5 = 5', t: '高さも 5倍' }],
    ans: '5 m',
    after: [{ head: '高さ 2m の 棒の 影が 3m、電柱の 影が 12m なら', e: '2 × 4 = 8', t: '影は 12 ÷ 3 で 4倍', fig: null }],
    next: '影は 何倍かな'
  },
  'hj-similar-area': {
    title: 'たても 横も のびる',
    think: ['相似な 形は、たても 横も 同じだけ のびる。', 'だから、広さは 同じ 数を 2つ かけた 分だけ ふえる。'],
    q: '図の 2つの 四角形は 相似。小さい方と 大きい方の 相似比が 1 : 3 の とき、面積の 比を 求めよ。', fig: paper(5, 3, [sho, dai3], [], { maxH: 200 }),
    steps: [
      { e: '1 × 1 = 1', t: '小さい方を、1ますと 考える', fig: paper(5, 3, hutaA, [tx([0.5, 0.5], '1', { size: 20 })], { maxH: 200 }) },
      { e: '3 × 3 = 9', t: '大きい方は、たて 3ます、横 3ます', fig: paper(5, 3, hutaA, [tx([0.5, 0.5], '1', { size: 20 })], { maxH: 200, cut: kyu }) },
      { e: '1 : 9', t: '3倍では なく 9倍。面積の 比に なる', fig: paper(5, 3, hutaA, [tx([0.5, 0.5], '1', { size: 20 }), tx([3.5, 1.5], '9', { size: 34 })], { maxH: 200, cut: kyu }) }],
    ans: '1 : 9',
    after: [
      { head: '相似比が 3 : 5 なら', e: '3 × 3 = 9、5 × 5 = 25', t: 'どちらも 同じ 数を 2つ かける', fig: paper(9, 5, [{ p: box(0, 0, 3, 3), fill: 'acc' }, box(4, 0, 5, 5)], [], { maxH: 200 }) },
      { head: '面積の 比が 16 : 49 で、相似比 なら', e: '4 × 4 = 16、7 × 7 = 49', t: '2つ かけて 16 と 49 に なる 数', fig: paper(12, 7, [{ p: box(0, 0, 4, 4), fill: 'acc' }, box(5, 0, 7, 7)], [], { maxH: 200 }) }],
    next: '同じ 数を 2つ かけよう'
  },
  'hj-similar-times': {
    title: '面積は 2つ分 のびる',
    think: ['形を かえずに 大きくすると、たても 横も 同じだけ のびる。', '面積は たて × 横。だから、同じ 数を 2つ かける。'],
    q: '写真を、形を かえずに、1辺の 長さが 3倍に なる ように 大きくした。', fig: { type: 'paper', w: 5, h: 3, shapes: [{ p: [[0, 0], [1, 0], [1, 1], [0, 1]], fill: 'acc' }, [[2, 0], [5, 0], [5, 3], [2, 3]]], maxH: 200 },
    steps: [
      { e: '3 × 1 = 3', t: 'たても 横も 3倍。1ますが 3ますに なる' },
      { e: '3 × 3 = 9', t: 'たて 3ます、横 3ます。面積は 9倍' }],
    ans: '9 倍',
    after: [{ head: '面積が 49倍に なったら', e: '7 × 7 = 49', t: '1辺の 長さは 7倍', fig: null }],
    next: '同じ 数を 2つ かけよう'
  },
  'hj-midpoint': {
    title: 'ちょうど 2倍の 三角形',
    think: ['中点は、辺の まん中の 点。結ぶと、小さい 三角形が できる。', '大きい 三角形は、小さい 三角形の ちょうど 2倍の 大きさ。'],
    q: '図の 三角形ABC で、M と N は 辺AB と 辺AC の 中点。辺BC が 16cm の とき、MN の 長さ x は 何cm か。', fig: tyu('x', '16cm'),
    steps: [
      { e: 'AB = AM × 2', t: 'M は まん中。AC も AN の 2倍', fig: tyu('x', '16cm', { small: true }) },
      { e: 'BC = MN × 2', t: '形が 同じなので、BC も 2倍', fig: tyu('x', '16cm', { small: true, cut: utusu }) },
      { e: '16 ÷ 2 = 8', t: 'だから、MN は BC の 半分', fig: tyu('8cm', '16cm', { small: true, more: function () { return cuts([0, 0], [8, 0], 2, 0.2); } }) }],
    ans: 'x = 8 cm',
    after: [
      { head: 'MN が 9cm で、BC なら', e: '9 × 2 = 18', t: 'もとの 辺は 2倍', fig: tyu('9cm', 'x') },
      { head: '角B が 65° で、角x なら', e: 'x = 65', t: 'MN と BC は 平行。同じ 位置の 角', fig: tyu('', '', { t: 2.8, more: function (m, n, A, B, C) { return [an(B, C, A, '65°', 'acc2', { w: 2.4 }), an(m, n, A, 'x', 'acc', { w: 2.4 })]; } }) }],
    next: '半分に するか、2倍に するか'
  },
  'hj-similar-par': {
    title: '小さい 三角形を 取り出す',
    think: ['小さい 三角形ADE を 取り出して、大きい 三角形ABC と ならべる。', 'DB は 三角形の 辺では ない。AB は、AD と DB を 足した 長さ。'],
    q: '図の 三角形ABC で、DE は BC に 平行。AD = 8cm、DB = 4cm、DE = 10cm の とき、BC は 何cm か。', fig: heiE(12, 8, 15, 13.7, ['8cm', '4cm', '10cm', 'x']),
    steps: [
      { e: '8 + 4 = 12', t: '大きい 三角形の 辺AB の 長さ', fig: naraE(1) },
      { e: '8 : 12 = 2 : 3', t: 'AD と AB を くらべる。相似比', fig: naraE(2) },
      { e: '10 ÷ 2 = 5', t: '比の 2 が DE の 10cm。1つ分は 5cm', fig: naraE(3) },
      { e: '5 × 3 = 15', t: 'BC は、その 3つ分', fig: naraE(4) }],
    ans: 'BC = 15 cm',
    after: [
      { head: 'AD = 9cm、DE = 12cm、BC = 20cm で、DB なら', e: '9 ÷ 3 × 5 - 9 = 6', t: '比は 3 : 5。AB から AD を ひく', fig: heiE(15, 9, 20, 17.5, ['9cm', 'x', '12cm', '20cm']) },
      { head: 'AD = 10cm、DB = 5cm、AE = 12cm で、EC なら', e: '12 ÷ 2 = 6', t: 'AD と DB は 2 : 1。右も 同じ 比', fig: heiE(15, 10, 17, 18, ['10cm', '5cm', '', '', '12cm', 'x']) }],
    next: 'AB は 何cm かを 先に 出そう'
  },
  'hj-similar-area2': {
    title: '比の 1つ分を 出す',
    think: ['面積の 比は、相似比の 数を それぞれ 2つ かけた もの。', '面積の 比の 1つ分が 何cm^2 かを 出して、いくつ分かを かける。'],
    q: '図の 2つの 三角形は 相似で、相似比は 3 : 4。小さい方の 面積が 45cm^2 の とき、大きい方の 面積は 何cm^2 か。', fig: menH(3, 4, '3', '4'),
    steps: [
      { e: '3 × 3 = 9、4 × 4 = 16', t: '面積の 比は 9 : 16', fig: menH(3, 4, '3', '4', { k: true }) },
      { e: '45 ÷ 9 = 5', t: '比の 9 が 45cm^2。1つ分は 5cm^2', fig: menH(3, 4, '3', '4', { k: true, n: true }) },
      { e: '5 × 16 = 80', t: '大きい方は、その 16こ分', fig: menH(3, 4, '3', '4', { k: true, n: true, c: 'acc' }) }],
    ans: '80 cm^2',
    after: [
      { head: '相似比 2 : 5、大きい方が 100cm^2 なら', e: '100 ÷ 25 × 4 = 16', t: '面積の 比は 4 : 25。1つ分は 4', fig: menH(2, 5, '2', '5', { k: true }) },
      { head: '辺が 6cm と 8cm なら', e: '6 : 8 = 3 : 4', t: '先に、相似比を 小さい 数に する', fig: menH(3, 4, '6cm', '8cm') }],
    next: '面積の 比は、いくつと いくつ？'
  },
  /* ---- まどかの塔 ---- */
  'hj-circ-ins': {
    title: '半分に なる わけ',
    think: ['弧は 円の ふちの 一部分。中心から 見る 角が 中心角。', '円の 上の 点から 見る 角が 円周角。同じ 弧で くらべる。'],
    q: '図の 点O は 円の 中心。x は 何度か。', same: { text: '図の 点O は 円の 中心。', fig: '"s":"140°"' }, fig: en1(function (A, B, P) { return [an(O0, A, B, '140°', 'acc2', { ld: 32 }), an(P, A, B, 'x', 'acc')]; }),
    steps: [
      { e: '80 + 60 = 140', t: '線PO を のばして、中心角を 2つに 分ける', fig: en1(function (A, B, P) { return [naka(P), an(O0, A, at(-80), '80°', 'acc2', { ld: 34 }), an(O0, at(-80), B, '60°', 'acc3', { ld: 34 }), an(P, A, B, '', 'acc', { r: 26, fill: 'acc' })]; }) },
      { e: '80 ÷ 2 = 40', t: '二等辺三角形の 外角は、底角の 2つ分', fig: en1(function (A, B, P) { return [hen([O0, P, A], 'acc2'), naka(P), an(O0, A, at(-80), '80°', 'acc2', { ld: 34 }), an(O0, at(-80), B, '60°', 'acc3', { ld: 34 }), an(P, A, O0, '40°', 'acc2'), an(A, O0, P, '40°', 'acc2')].concat(onaji([P, A])); }) },
      { e: '60 ÷ 2 = 30', t: 'もう 1つの 二等辺三角形も 同じ', fig: en1(function (A, B, P) { return [hen([O0, P, A], 'acc2'), hen([O0, P, B], 'acc3'), naka(P), an(O0, A, at(-80), '80°', 'acc2', { ld: 34 }), an(O0, at(-80), B, '60°', 'acc3', { ld: 34 }), an(P, A, O0, '40°', 'acc2'), an(A, O0, P, '40°', 'acc2'), an(P, O0, B, '30°', 'acc3'), an(B, P, O0, '30°', 'acc3')].concat(onaji([P, A, B])); }) },
      { e: '40 + 30 = 70', t: '円周角は、中心角 140° の ちょうど 半分', fig: en1(function (A, B, P) { return [an(O0, A, B, '140°', 'acc2', { ld: 32 }), an(P, A, B, '70°', 'acc', { fill: 'acc', r: 34, ld: 48, w: 3 })]; }) }],
    ans: 'x = 70°',
    after: [
      { head: '中心角が 90° なら', e: '90 ÷ 2 = 45', t: '点P が 横に あっても、半分は かわらない', fig: enP(-160, -70, 5, { c: true, O: [2, -13] }, function (A, B, P) { return [an(O0, A, B, '90°', 'acc2', { r: 13, ld: 42 }), an(P, A, B, 'x', 'acc')]; }) },
      { head: '同じ 弧の 円周角が 35° なら', e: 'x = 35', t: 'どちらも、同じ 中心角の 半分', fig: enP(-125, -55, 50, { O: [0, -13] }, function (A, B, P) { const Q = at(135); return [sg(Q, A), sg(Q, B), an(Q, A, B, '35°', 'acc2'), an(P, A, B, 'x', 'acc', { r: 28, ld: 42 }), ten(135, 'Q')]; }) }],
    next: 'どの 弧を 見て いるかな'
  },
  'hj-circ-cen': {
    title: '2つ分に もどす',
    think: ['円周角は、同じ 弧の 中心角の 半分。', 'だから 中心角は、円周角の 2つ分に なる。'],
    q: '図の 点O は 円の 中心。x は 何度か。', same: { fig: '"label":"40°"' }, fig: en2(function (A, B) { return [an(O0, A, B, 'x', 'acc')]; }),
    steps: [
      { e: '40', t: 'OP と OB は 半径。角B も 40°', fig: en2(function (A, B, P) { return [an(O0, A, B, 'x', 'acc'), an(B, P, O0, '40°', 'acc3')].concat(tick(O0, P, 1, 0.35), tick(O0, B, 1, 0.35)); }) },
      { e: '40 + 40 = 80', t: '外角は、残り 2つの 角の 和', fig: en2(function (A, B, P) { return [an(B, P, O0, '40°', 'acc3'), wedge(O0, -30, 10, '40°', 'acc2', 58), wedge(O0, 10, 50, '40°', 'acc3', 58)]; }) },
      { e: '40 × 2 = 80', t: '円周角の 2つ分が 中心角', fig: en2(function (A, B, P) { return [an(B, P, O0, '40°', 'acc3'), an(O0, A, B, '80°', 'acc', { fill: 'acc', r: 26, ld: 42, w: 3 })]; }) }],
    ans: 'x = 80°',
    after: [
      { head: '円周角が 75° なら', e: '75 × 2 = 150', t: '点P が どこに あっても 2つ分', fig: enP(-165, -15, 95, { c: true, O: [13, -9] }, function (A, B, P) { return [an(O0, A, B, 'x', 'acc'), an(P, A, B, '75°', 'acc2')]; }) }],
    next: '半分かな、2つ分かな'
  },
  'hj-circ-dia': {
    title: '直径なら 90°',
    think: ['直径は、中心を 通って 円を 横切る 線。半径 2つ分の 長さ。', '直径の 両はしを 中心から 見ると、まっすぐで 180°。'],
    q: '図の AB は 円の 直径で、点O は 中心。x は 何度か。', same: { fig: '"label":"40°"' }, fig: en3(function (A, B, C) { return [an(B, C, A, 'x', 'acc'), tx(O0, 'O', { off: [0, 13] })]; }),
    steps: [
      { e: '180 ÷ 2 = 90', t: '円周角は 中心角の 半分。角C は 90°', fig: en3(function (A, B, C) { return [an(B, C, A, 'x', 'acc')].concat(chok(A, B, C)); }) },
      { e: '180 - 90 - 40 = 50', t: '3つの 角の 和は 180°', fig: en3(function (A, B, C) { return [an(B, C, A, '50°', 'acc')].concat(chok(A, B, C)); }) },
      { e: '40 + 50 + 90 = 180', t: 'たしかめ。3つ 足すと もどる' }],
    ans: 'x = 50°',
    after: [
      { head: '角C が OC で 分かれ、片方が 30° なら', e: '90 - 30 = 60', t: '角C 全体が 90°。そこから ひく', fig: enD(60, function (A, B, C) { return [sg(O0, C), an(C, A, O0, '30°', 'acc2'), an(C, O0, B, 'x', 'acc'), tx(O0, 'O', { off: [0, 13] })]; }) }],
    next: '90° は どこに あるかな'
  },
  'hj-sector-frac': {
    title: '円を 切り分ける',
    think: ['おうぎ形は、2つの 半径で 円を 切り取った 形。', '1周は 360°。中心角で、円の どれだけかが 分かる。'],
    q: '図の おうぎ形は、円の 何分の いくつか。分数で 答えよ。', same: { fig: '"label":"72°"' }, fig: kiru(5, 1, { plain: true, more: [an(O0, at(0), at(72), '72°', 'acc')] }),
    steps: [
      { e: '360 ÷ 72 = 5', t: '72° が 5つで、ちょうど 1周', fig: kiru(5, 1, { more: [an(O0, at(0), at(72), '72°', 'acc')] }) },
      { e: '{72/360} = {1/5}', t: '円を 5つに 分けた 1つ分', fig: kiru(5, 1, { more: [tx(G.on(O0, 3, 36), '{1/5}', { off: [0, 0], size: 20 })] }) },
      { e: '72 × 5 = 360', t: 'たしかめ。5つ 合わせると 円に なる', fig: kiru(5, 5, { more: [cv(arc(O0, 1.1, 0, 360), { color: 'acc', w: 2.4 }), tx([5, 0], '360°', { off: [26, 0], color: 'acc', size: 16 })] }) }],
    ans: '円の {1/5}',
    after: [
      { head: '中心角が 150° なら', e: '{150/360} = {5/12}', t: '30° が 12こで 1周。その 5こ分', fig: kiru(12, 5, { more: [cv(arc(O0, 0.9, 0, 150), { color: 'acc', w: 2.4 }), tx(at(75), '150°', { off: [6, -13], color: 'acc', size: 15 })] }) },
      { head: '円の {3/8} の 大きさ なら', e: '360 ÷ 8 × 3 = 135', t: '1つ分は 45°。その 3つ分が 中心角', fig: kiru(8, 3, { more: [cv(arc(O0, 0.9, 0, 135), { color: 'acc', w: 2.4 }), tx(G.on(O0, 1.9, 67.5), 'x', { off: [0, 0], color: 'acc', size: 16 })] }) }],
    next: '1周の どれだけかな'
  },
  'hj-construct': {
    title: '何から 同じ きょり？',
    think: ['二等分線は、同じ 大きさの 2つに 分ける 線。', '垂線は、ある 線と 直角に 交わる 線。どれを 使うか えらぶ。'],
    q: '「2つの 家の、どちらからも 同じ きょりに ある 場所を 全部 つないだ 線」を かきたい。使う 作図は どれか。', fig: geo(ieAB, VC),
    steps: [
      { e: 'AM = BM', t: '家が A と B。まん中の M は 同じ きょり', fig: geo(ieM.concat(ieAB), VC) },
      { e: 'AP = BP', t: 'M から 直角に 進んだ P も、同じ きょり', fig: geo(ieM.concat(ieAB, ieP), VC) },
      { e: '90°', t: 'まん中を 通る 直角な 線の 上に ならぶ', fig: geo([sg([0, -3], [0, 4.2], YE)].concat(ieM, ieAB, ieP, [ra(O0, [-1, 0], [0, 1], { w: 2.2 })], [1.7, -1.3, -2.4].map(function (y) { return dt([0, y], { r: 4, color: 'acc' }); })), VC) }],
    ans: '垂直二等分線',
    after: [
      { head: '2本の 道から 同じ きょり なら', e: '角の 二等分線', t: '道が 作る 角を、同じ 2つに 分ける', fig: geo([sg([-4, 0], G.on([-4, 0], 8, 28), { w: 2.4 }), sg([-4, 0], G.on([-4, 0], 8, -28), { w: 2.4 }), sg([-4, 0], [4, 0], YE), an([-4, 0], [4, 0], G.on([-4, 0], 8, 28), '○', 'acc2', { r: 40, ld: 58 }), an([-4, 0], G.on([-4, 0], 8, -28), [4, 0], '○', 'acc2', { r: 40, ld: 58 })], { view: [-4.2, -3.8, 4.2, 3.8], pad: 14, maxH: 200 }) },
      { head: '家から まっすぐな 川まで いちばん 短い 道 なら', e: '垂線', t: '川と 直角に 交わる 線が、いちばん 短い', fig: geo([sg([-4, -2], [4, -2], { w: 2.4 }), tx([4, -2], 'ℓ', { off: [11, 0], size: 15 }), sg([0, 2.6], [-2.6, -2], { dash: true, color: 'dim', w: 2 }), sg([0, 2.6], [3, -2], { dash: true, color: 'dim', w: 2 }), sg([0, 2.6], [0, -2], YE), ra([0, -2], [1, -2], [0, 2], { w: 2.2 }), dt([0, 2.6], { r: 5 }), tx([0, 2.6], 'P', { off: [0, -14], size: 15 })], { view: [-4, -2, 4, 2.6], pad: 24, maxH: 200 }) }],
    next: '何から 同じ きょりかな'
  },
  'hj-sector-arc': {
    title: '弧も 同じ 割合',
    think: ['おうぎ形の まるい 所の 長さが、弧の 長さ。', '中心角が 1周の 半分なら、弧も 円周の 半分。同じ 割合に なる。'],
    q: '図の 円の 円周は 24cm。中心角が 90° の おうぎ形の、弧の 長さは 何cm か。', fig: null,
    steps: [
      { e: '360 ÷ 90 = 4', t: '90° が 4つで、ちょうど 1周' },
      { e: '24 ÷ 4 = 6', t: '円周を 4つに 分けた 1つ分' }],
    ans: '6 cm',
    after: [{ head: '中心角が 270° なら', e: '6 × 3 = 18', t: '90° の 3つ分。弧も 3つ分' }],
    next: '1周の どれだけかな'
  },
  'hj-sector-len': {
    title: '円の 何こ分かな',
    think: ['弧の 長さは、円周を 同じに 切り分けた 何こ分か。', '面積も 同じ 考え方。先に、円の どれだけかを 出す。'],
    q: '図の おうぎ形の 弧の 長さは 何cm か。π を 使って 答えよ。', same: { text: '図の おうぎ形の 弧の 長さは', fig: ['"s":"9cm"', '"label":"80°"'] }, fig: geo([poly(pie(O0, 5, 0, 80), 'acc2'), an(O0, at(0), at(80), '80°', 'acc'), r9], OP),
    steps: [
      { e: '{80/360} = {2/9}', t: '円を 9つに 分けた 2つ分', fig: kiru(9, 2, { more: [r9] }) },
      { e: '2 × π × 9 = 18π', t: '円の 全体なら、円周は 18π', fig: kiru(9, 2, { more: [r9, cv(arc(O0, 5, 0, 360), { color: 'acc', w: 5 }), tx(at(140), '18π', { off: [-20, -8], color: 'acc', size: 17 })] }) },
      { e: '18 ÷ 9 = 2', t: '9つに 分けた 1つ分は 2π', fig: kiru(9, 2, { more: [r9].concat(huti(0, 40, '2π', 18)) }) },
      { e: '2 × 2 = 4', t: 'その 2つ分が、弧の 長さ', fig: kiru(9, 2, { more: [r9].concat(huti(0, 80, '4π', 18)) }) }],
    ans: '4π cm',
    after: [
      { head: '同じ おうぎ形の 面積 なら', e: '9 × 9 ÷ 9 × 2 = 18', t: '円の 面積 81π の、9つに 分けた 2つ分', fig: kiru(9, 2, { fill: 'acc', more: [r9] }) },
      { head: '半径 12cm、中心角 150° の 面積 なら', e: '12 × 12 ÷ 12 × 5 = 60', t: '円の {5/12}。12に 分けた 5つ分', fig: kiru(12, 5, { fill: 'acc', more: [tx([5, 0], '12cm', { off: [-20, 13], size: 15 })] }) }],
    next: 'まず 円の どれだけかを 出そう'
  },
  'hj-circ-same': {
    title: '同じ 弧を さがす',
    think: ['直径が あれば、円の 上に 90° の 角が できる。', '同じ 弧を 見て いる 円周角は、みんな 同じ 大きさ。'],
    q: '図の AB は 円の 直径で、点O は 中心。x は 何度か。', same: { fig: '"label":"40°"' }, fig: en4(function (A, B, C, D) { return [an(D, A, C, 'x', 'acc')]; }),
    steps: [
      { e: '180 ÷ 2 = 90', t: '直径AB を 見て いる 角ACB は 90°', fig: en4(function (A, B, C, D) { return [an(D, A, C, 'x', 'acc'), ra(C, A, B, { w: 2.4, color: 'acc3' })]; }) },
      { e: '180 - 90 - 40 = 50', t: '三角形ABC の、残りの 角ABC', fig: en4(function (A, B, C, D) { return [hen([A, B, C], 'acc2'), an(D, A, C, 'x', 'acc'), ra(C, A, B, { w: 2.4, color: 'acc3' }), an(B, C, A, '50°', 'acc')]; }) },
      { e: 'x = 50', t: '角ABC も x も、弧AC を 見て いる', fig: en4(function (A, B, C, D) { return [cv(arc(O0, 5, 80, 180), { color: 'acc', w: 6 }), an(D, A, C, 'x', 'acc', { fill: 'acc' }), an(B, C, A, '50°', 'acc', { fill: 'acc' })]; }) }],
    ans: 'x = 50°',
    after: [
      { head: '角ADC が 32° で、角BAC なら', e: '90 - 32 = 58', t: '角ABC も 32°。90° から ひく', fig: enS(116, -75, function (A, B, C, D) { return [an(A, B, C, 'x', 'acc'), an(D, A, C, '32°', 'acc2')]; }, [13, 13]) }],
    next: 'x は どの 弧を 見て いるかな'
  },
  /* ---- ちょっかくの神殿 ---- */
  'hj-pyth-hyp': {
    title: '広さで くらべる',
    think: ['斜辺は、直角の 向かいに ある いちばん 長い 辺。', '3つの 辺に 正方形を かいて、広さを くらべる。'],
    q: '図の 直角三角形で、斜辺の 長さは c。c^2 の 値を 求めよ。', same: { text: '斜辺の 長さは c。', fig: ['"s":"2"', '"s":"5"'] }, fig: paper(7, 7, [p25], L25, P77),
    steps: [
      { e: '7 × 7 = 49', t: '1つの 辺が 2 + 5 の 正方形を かく', fig: paper(7, 7, [p25, waku], L25.concat([tx([4.5, 3.5], '49', { size: 26, color: 'acc' })]), P77) },
      { e: '2 × 5 ÷ 2 × 4 = 20', t: '中に、同じ 三角形が 4つ 入る', fig: paper(7, 7, [p25].concat(san3, [waku]), L25.concat([go5]), P77) },
      { e: '49 - 20 = 29', t: '残りの ななめの 正方形は、斜辺 c の 正方形', fig: paper(7, 7, [p25].concat(san3, [{ p: [[2, 0], [7, 2], [5, 7], [0, 5]], fill: 'acc', color: 'acc', w: 3 }]), L25.concat([go5, tx([3.5, 3.5], '29', { size: 26 })]), P77) },
      { e: '2^2 + 5^2 = 29', t: 'ほかの 2つの 辺の 正方形を 足しても 同じ', fig: paper(7, 5, [{ p: box(0, 0, 2, 2), fill: 'acc', color: 'acc' }, box(2, 0, 5, 5)], [tx([1, 1], '4', { size: 22 }), tx([4.5, 2.5], '25', { size: 26 }), tx([1, 0], '2', { off: [0, 13], size: 16 }), tx([4.5, 0], '5', { off: [0, 13], size: 16 })], P77) }],
    ans: 'c^2 = 29',
    after: [
      { head: '長方形の 辺が 6 と 7 で、対角線 なら', e: '6^2 + 7^2 = 85', t: '対角線は、向かいの 角を 結ぶ 線。斜辺に なる', fig: geo([poly(box(0, 0, 7, 6), 'dim'), sg([0, 0], [7, 6], YE), ra([7, 0], [0, 0], [7, 6]), tx([3.5, 0], '7', { off: [0, 13], size: 16 }), tx([7, 3], '6', { off: [12, 0], size: 16 }), tx([3.5, 3], 'x', { off: [-10, -8], color: 'acc', size: 17 })], { maxH: 210, pad: 26 }) }],
    next: '斜辺は どこに あるかな'
  },
  'hj-pyth-leg2': {
    title: '大きい 広さから ひく',
    think: ['斜辺の 正方形は、ほかの 2つを 合わせた 広さ。', 'だから、斜辺の 方から 片方を ひくと、残りが 出る。'],
    q: '図の 直角三角形で、x^2 の 値を 求めよ。', same: { text: '図の 直角三角形で、x^2', fig: ['"s":"9"', '"s":"5"'] }, fig: sanH(S56, 5, ['x', '5', '9']),
    steps: [
      { e: '9^2 = 81', t: '斜辺に かいた、いちばん 大きい 正方形', fig: sanH(S56, 5, ['x', '5', '9'], ['', '', '81']) },
      { e: '5^2 = 25', t: '分かって いる 辺の 正方形', fig: sanH(S56, 5, ['x', '5', '9'], ['', '25', '81']) },
      { e: '81 - 25 = 56', t: '残りの 正方形が x^2', fig: sanH(S56, 5, ['x', '5', '9'], ['56', '25', '81']) }],
    ans: 'x^2 = 56',
    after: [
      { head: '長方形の 対角線が 11、1つの 辺が 7 なら', e: '11^2 - 7^2 = 72', t: '対角線が 斜辺。もう 1つの 辺の 2乗が 出る', fig: geo([poly(box(0, 0, Math.sqrt(72), 7), 'dim'), sg([0, 0], [Math.sqrt(72), 7], { w: 2.6 }), ra([Math.sqrt(72), 0], [0, 0], [Math.sqrt(72), 7]), tx([Math.sqrt(18), 0], 'x', { off: [0, 13], size: 17, color: 'acc' }), tx([Math.sqrt(72), 3.5], '7', { off: [12, 0], size: 16 }), tx([Math.sqrt(18), 3.5], '11', { off: [-12, -9], size: 16 })], { maxH: 210, pad: 26 }) }],
    next: 'いちばん 長い 辺は どれかな'
  },
  'hj-pyth-root': {
    title: '広さから 辺へ',
    think: ['x^2 = 45 は、正方形の 広さが 45 と いう こと。', 'x は その 1つの 辺。2乗して 45 に なる 正の 数。'],
    q: '直角三角形の 辺の 長さ x は、x^2 = 45 に なる。x を 求めよ。', fig: sei('45', 'x'),
    steps: [
      { e: '6^2 = 36、7^2 = 49', t: '45 に なる 整数は ない。√ で 書く', fig: geo([poly(box(0, 0, 6, 6), 'acc3'), tx([3, 3], '36', { size: 22 }), poly(box(7.4, 0, R45, R45), 'acc2'), tx([7.4 + R45 / 2, R45 / 2], '45', { size: 22 }), poly(box(8.8 + R45, 0, 7, 7), 'acc'), tx([12.3 + R45, 3.5], '49', { size: 22 }), tx([3, 0], '6', { off: [0, 14], size: 16 }), tx([7.4 + R45 / 2, 0], 'x', { off: [0, 14], size: 17, color: 'acc' }), tx([12.3 + R45, 0], '7', { off: [0, 14], size: 16 })], { pad: 24 }) },
      { e: '45 = 9 × 5', t: '3 の 2乗の 9 が かくれて いる', fig: kyuS(false) },
      { e: '√{45} = 3√5', t: '√9 = 3 を、√の 外に 出す', fig: kyuS(true) }],
    ans: 'x = 3√5',
    after: [
      { head: 'x^2 = 81 なら', e: '√{81} = 9', t: '整数に なる ときは、√ は いらない', fig: sei('81', '9') }],
    next: 'かくれた 2乗の 数を さがそう'
  },
  'hj-tri-45': {
    title: '正方形を 半分に',
    think: ['正方形を ななめに 半分に 切ると、45° の 直角三角形。', '2つの 短い 辺は、もとの 正方形の 辺で 同じ 長さ。'],
    q: '図の 直角三角形で、x の 長さを 求めよ。', same: { fig: ['"s":"5"', '"label":"45°"'], ans: ['5√2'] }, fig: han('5', 'x'),
    steps: [
      { e: '5^2 + 5^2 = 50', t: '斜辺の 2乗は、2つの 辺の 2乗の 和', fig: geo(sqOn([0, 0], [5, 0], [5, 5], '25', 'acc3').concat(sqOn([5, 0], [5, 5], [0, 0], '25', 'acc3'), sqOn([0, 0], [5, 5], [5, 0], '50', 'acc'), [poly(T45, 'acc2'), ra([5, 0], [0, 0], [5, 5])]), { pad: 8, maxH: 240 }) },
      { e: '50 = 25 × 2', t: '5 の 2乗の 25 を 取り出す' },
      { e: '√{50} = 5√2', t: '斜辺は、いつも 短い 辺の √2倍', fig: han('5', '5√2') }],
    ans: 'x = 5√2',
    after: [
      { head: '斜辺が 7√2 で、短い 辺 なら', e: '7√2 ÷ √2 = 7', t: '逆に たどると、√2 が 消える', fig: han('x', '7√2') },
      { head: '短い 辺が 4√2 で、斜辺 なら', e: '4√2 × √2 = 8', t: '√2 × √2 は 2。4 × 2 に なる', fig: han('4√2', 'x') }],
    next: 'x は 斜辺かな、短い 辺かな'
  },
  'hj-tri-30': {
    title: '正三角形を 半分に',
    think: ['正三角形を 半分に 切ると、30°、60° の 直角三角形。', 'いちばん 短い 辺は、斜辺の ちょうど 半分に なる。'],
    q: '図の 直角三角形で、x の 長さを 求めよ。', same: { fig: '"s":"5"', ans: ['5√3'] }, fig: han3('5', 'x', ''),
    steps: [
      { e: '5 × 2 = 10', t: '斜辺は、もとの 正三角形の 1つの 辺', fig: han3('5', 'x', '10', { both: true }) },
      { e: '10^2 - 5^2 = 75', t: '斜辺の 2乗から、短い 辺の 2乗を ひく', fig: han3('5', 'x', '10', { half: true }) },
      { e: '√{75} = 5√3', t: '75 = 25 × 3。短い 辺の √3倍', fig: han3('5', '5√3', '10', { half: true }) }],
    ans: 'x = 5√3',
    after: [
      { head: '斜辺が 14 で、短い 辺 なら', e: '14 ÷ 2 = 7', t: '斜辺の 半分', fig: han3('x', '', '14', { half: true }) },
      { head: '斜辺が 8 で、もう 1つの 辺 なら', e: '8 ÷ 2 × √3 = 4√3', t: '先に 短い 辺。それを √3倍 する', fig: han3('', 'x', '8', { half: true }) }],
    next: 'いちばん 短い 辺を さがそう'
  },
  'hj-pyth-check': {
    title: '2乗して くらべる',
    think: ['直角三角形では、短い 2つの 辺の 2乗を 足すと、長い 辺の 2乗に なる。', '逆に、そう なって いれば、直角三角形と 言える。'],
    q: '(4, 5, 6)、(3, 4, 5)、(6, 7, 9)', fig: null,
    steps: [
      { e: '4^2 + 5^2 = 41', t: '4cm、5cm、6cm を しらべる' },
      { e: '6^2 = 36', t: '41 と 合わない。だから ちがう' },
      { e: '3^2 + 4^2 = 25', t: '3cm、4cm、5cm を しらべる' },
      { e: '5^2 = 25', t: 'ちょうど 合う。直角三角形に なる' }],
    ans: '3cm、4cm、5cm',
    after: [{ head: '1cm、2cm、√5cm なら', e: '1^2 + 2^2 = 5', t: '√5 の 2乗も 5。これも 直角三角形', fig: null }],
    next: '長い 辺は どれかな'
  },
  'hj-pyth-full': {
    title: 'どれが 斜辺かな',
    think: ['求めるのが 斜辺か、ほかの 辺かを 先に 見る。', '2乗の 式を 作り、さいごに √ で 長さに もどす。'],
    q: '図の 直角三角形で、x の 長さを 求めよ。', same: { text: '図の 直角三角形で', fig: ['"s":"2"', '"s":"6"'], ans: ['2√10'] }, fig: sanH(6, 2, ['6', '2', 'x']),
    steps: [
      { e: '2^2 + 6^2 = 40', t: '求めるのは 斜辺。2乗どうしを 足す', fig: sanH(6, 2, ['6', '2', 'x'], ['36', '4', '40'], { bold: true }) },
      { e: '40 = 4 × 10', t: '2 の 2乗の 4 を 取り出す' },
      { e: '√{40} = 2√{10}', t: '√4 = 2 を、√の 外に 出す', fig: sanH(6, 2, ['6', '2', '2√{10}'], null, { bold: true }) }],
    ans: 'x = 2√{10}',
    after: [
      { head: '斜辺が 13、1つの 辺が 12 なら', e: '√{13^2 - 12^2} = 5', t: '斜辺が 分かって いる。25 の √ は 5', fig: sanH(12, 5, ['12', 'x', '13']) },
      { head: '10m の はしごを、かべから 4m はなす なら', e: '√{10^2 - 4^2} = 2√{21}', t: 'はしごが 斜辺。84 = 4 × 21', fig: geo([sg([0, 0], [0, 10], { w: 4, color: 'dim' }), sg([-1.4, 0], [6, 0], { w: 4, color: 'dim' }), sg([4, 0], [0, Math.sqrt(84)], YE), ra([0, 0], [1, 0], [0, 1]), by([4, 0], [0, Math.sqrt(84)], [0, 0], '10m', { size: 16 }), tx([2, 0], '4m', { off: [0, 14], size: 16 }), tx([0, Math.sqrt(21)], 'x', { off: [-13, 0], size: 17, color: 'acc' })], { maxH: 226, pad: 22 }) }],
    next: '足すかな、ひくかな'
  },
  'hj-dist': {
    title: 'マスを 数える',
    think: ['2点を 結ぶ ななめの 線を、斜辺と 見る。', '横に 何マス、たてに 何マスで、直角三角形が できる。'],
    q: '図の 2点 A(-3, -1)、B(3, 2) の きょりを 求めよ。', fig: kyo1([]),
    steps: [
      { e: '3 - (-3) = 6', t: '横は 6マス。0 を またいで 数える', fig: kyo1(yoko) },
      { e: '2 - (-1) = 3', t: 'たては 3マス', fig: kyo1(yoko.concat(tateK)) },
      { e: '6^2 + 3^2 = 45', t: '斜辺の 2乗', fig: kyo1(nuri(yoko.concat(tateK, tyoku))) },
      { e: '√{45} = 3√5', t: '45 = 9 × 5。√9 = 3 を 外に 出す', fig: kyo1(nuri(yoko.concat(tateK, tyoku, [tx([-1, 0], '3√5', { off: [-14, -16], color: 'acc', size: 17 })]))) }],
    ans: '3√5',
    after: [
      { head: 'A(-2, 4)、B(2, 1) なら', e: '√{4^2 + 3^2} = 5', t: '横 4マス、たて 3マス。25 の √ は 5', fig: kyori([-2, 4], [2, 1], [-2, 1], [-1, 5], [sg([-2, 4], [-2, 1], { dash: true, color: 'acc3', w: 2.4 }), sg([-2, 1], [2, 1], { dash: true, color: 'acc2', w: 2.4 })]) }],
    next: '横は 何マス、たては 何マス？'
  },
  /* ---- もやの天文台 ---- */
  'hj-equi': {
    title: '半分に 切って 高さ',
    think: ['正三角形を まん中で 切ると、30°、60° の 直角三角形。', '切った 線が 高さ。短い 辺の √3倍に なる。'],
    q: '図の 正三角形は、1つの 辺が 6cm。面積は 何cm^2 か。', fig: sei6('6cm'),
    steps: [
      { e: '6 ÷ 2 = 3', t: '短い 辺は、もとの 辺の 半分', fig: sei6('6cm', mannaka({ half: true, a: true, b: '3cm' })) },
      { e: '3 × √3 = 3√3', t: '高さは、短い 辺の √3倍', fig: sei6('6cm', mannaka({ half: true, a: true, b: '3cm', h: '3√3cm' })) },
      { e: '6 × 3√3 ÷ 2 = 9√3', t: '底辺 × 高さ ÷ 2', fig: sei6('6cm', mannaka({ h: '3√3cm' }).concat([tx(O0, '6cm', { off: [0, 14], size: 16 })]), true) }],
    ans: '9√3 cm^2',
    after: [
      { head: '1つの 辺が 10cm で、高さ なら', e: '10 ÷ 2 × √3 = 5√3', t: '半分に してから √3倍', fig: sei6('10cm', mannaka({ h: 'x' })) }],
    next: 'まず 半分に 切ろう'
  },
  'hj-box-diag': {
    title: '2回 使う',
    think: ['底の 面に、対角線を 1本 引く。これが 1つ目の 斜辺。', 'その 線と 高さで、もう 1つ 直角三角形が できる。'],
    q: 'たて 4cm、横 8cm、高さ 8cm の 直方体が ある。中を 通る 対角線の 長さは 何cm か。', fig: hako(8, 4, 8, H848, {}),
    steps: [
      { e: '4^2 + 8^2 = 80', t: '底の 対角線の 2乗。√に しないで おく', fig: hako(8, 4, 8, H848, soko4) },
      { e: '80 + 8^2 = 144', t: '底の 対角線と 高さで、もう 1回', fig: hako(8, 4, 8, H848, san) },
      { e: '√{144} = 12', t: '12 × 12 = 144 なので、長さは 12', fig: hako(8, 4, 8, H848, Object.assign({ notes: [{ p: [4, 2, 4], off: [-26, -8], s: '12cm', color: 'acc', size: 16 }] }, san)) }],
    ans: '12 cm',
    after: [
      { head: '1つの 辺が 5cm の 立方体 なら', e: '√{5^2 + 5^2 + 5^2} = 5√3', t: '75 = 25 × 3。辺が 3つとも 同じ', fig: hako(5, 5, 5, ['5cm', '5cm', '5cm'], { notes: [{ p: [2.5, 2.5, 2.5], off: [-10, -12], s: 'x', color: 'acc', size: 17 }] }) }],
    next: '底の 対角線から はじめよう'
  },
  'hj-cyl-surface': {
    title: '切って 開く',
    think: ['側面は、まわりの 面。切って 開くと 長方形に なる。', '表面積は、全部の 面の 広さの 和。円 2つと 長方形 1つ。'],
    q: '図は、底面の 半径 3cm、高さ 8cm の 円柱を 切り開いた もの。表面積は 何cm^2 か。π を 使って 答えよ。', fig: tenkai({}),
    steps: [
      { e: '2 × π × 3 = 6π', t: '長方形の 横は、円周と 同じ 長さ', fig: tenkai({ edge: true }) },
      { e: '8 × 6 = 48', t: '側面は、たて × 横で 48π', fig: tenkai({ edge: true, rect: true }) },
      { e: '3 × 3 = 9', t: '円は 1つで 9π', fig: tenkai({ edge: true, rect: true, up: true }) },
      { e: '48 + 9 × 2 = 66', t: '円は 上と 下に 2つ。合わせて 66π', fig: tenkai({ edge: true, rect: true, up: true, down: true }) }],
    ans: '66π cm^2',
    after: [
      { head: '側面だけの 面積 なら', e: '8 × 6 = 48', t: '長方形だけ。円は 足さない', fig: tenkai({ rect: true }) }],
    next: '切り開いた 形を 思いうかべよう'
  }
};

/* ==================== 敵の 絵(自作。16×16、ボスは 24×24。1文字が 1ドット) ====================
 * swap は もやの天文台で 使う ときの 色の 置きかえ */
const sprites = {};
/* ==================== かどっこの草原 ==================== */

/* ないかくナマケモノ … おなかに 三角形。3つの 角の 色が ちがう（内角） */
sprites['hj-namakemono'] = { rows: [
  'NNNNNNNNNNNNNNNN',
  'nnKeKnnnnnnKeKnn',
  '..KeK......KeK..',
  '..KeKKKKKKKKeK..',
  '..KeEEEEEEEEeK..',
  '.KeEEEEEEEEEEeK.',
  '.KeEnWKEEKWnEeK.',
  '.KennKKnnKKnneK.',
  '.KeEEEEEEEEEEeK.',
  '..KeEEEKKEEEeK..',
  '..KeeeeeeeeeeK..',
  '..KeeeeRReeeeK..',
  '..KeeeYRRYeeeK..',
  '..KeeYYYYYYeeK..',
  '..KeCCYYYYBBeK..',
  '...KKKKKKKKKK...'] };

/* がいかくガチョウ … 黄色い 辺を まっすぐ のばした 形。とがった 灰色の 三角形の そとに、赤い しるし（外角） */
sprites['hj-gachou'] = { rows: [
  '..KKKK..........',
  '.KGGGGK.........',
  'OOKWKGK.........',
  'OOOKKGK.........',
  '.KKGGGK.........',
  '...KGGK.........',
  '...KGGK.........',
  '...KGGKKKKKKK...',
  '...KGGGGgGGGGKK.',
  '...KGGGgggGGGWWK',
  '...KGGgggggRGWWK',
  '...KGYYYYYYYYYYK',
  '....KGGGGGGGGGK.',
  '.....KKOKKOKKK..',
  '......OO.OO.....',
  '................'] };

/* へいこうコウノトリ … まっすぐで 平行な 赤い 足 2本に、黄色い 線が ななめに 交わる */
sprites['hj-kounotori'] = { rows: [
  '.........KKK....',
  '........KWWWK...',
  '........KWKWK...',
  '........KWWRRRRR',
  '........KWWKRR..',
  '..KKKKKKWWWK....',
  '.KWWWWWWWWWK....',
  'KKWWWWWWWWWK....',
  'bbbbbWWWWWWK....',
  '.bbbbbbbWWK.....',
  '..KKKKKKKK......',
  '....R...R.YY....',
  '....R...YY......',
  '....R.YYR.......',
  '....YY..R.......',
  '..YYR...R.......'],
  swap: { K: 'v', R: 'M', W: 'p', Y: 'T', b: 'V' } };


/* ==================== ひろさの草原 ==================== */

/* めんせきメンドリ … つばさが 四角形。ななめの 線で 色が 分かれ、三角形 2つに 見える */
sprites['hj-mendori'] = { rows: [
  '...RR.R.........',
  '..KRRRRK....KK..',
  '..KrrrrK...KrrK.',
  '.KrWKrrK..KrrrK.',
  'YYrKKrrrKKrrrrK.',
  '.YKrrrrrrrrrrrK.',
  '..RRrrrrrrrrrrK.',
  '..RKrYYYYYYrrrK.',
  '...KrOYYYYYrrK..',
  '...KrOOYYYYrrK..',
  '...KrOOOOYYrrK..',
  '...KrOOOOOYrK...',
  '....KKrrrrrK....',
  '.EyEKKKKKKKEyE..',
  '..yEyEyEyEyEy...',
  '...EEEEEEEEE....'] };

/* まるまるマーモット … おなかが 白い 円。青い 点が 中心、赤い 線が 半径 */
sprites['hj-maamotto'] = { rows: [
  '...KK......KK...',
  '..KNNKKKKKKNNK..',
  '..KNeeeeeeeeNK..',
  '..KeWKeeeeWKeK..',
  '..KeKKeEEeKKeK..',
  '..KPeEEnnEEePK..',
  '...KeEEKKEEeK...',
  '..KKeeEEEEeeKK..',
  '.KeeWWWWWWWWeeK.',
  'KeeWWWWWWWWWWeeK',
  'KeeWWWWWWWWWWeeK',
  'KNeWWWWBRRRRReNK',
  'KeeWWWWWWWWWWeeK',
  '.KeeWWWWWWWWeeK.',
  '..KeeeWWWWeeeK..',
  '...KKNNKKNNKK...'] };

/* たいせきセキレイ … 同じ 大きさの 緑の 箱を つんだ 上に とまる（体積） */
sprites['hj-sekirei'] = { rows: [
  '...KKKK.......WK',
  '..KggggK.....WgK',
  '.KWWKggK....WgK.',
  'yyWKKWgK...WgK..',
  '..KWWWggKKKgK...',
  '..KKKWgggggK....',
  '..KWWWWgggK.....',
  '...KWWWWgK......',
  '....KWWKK.......',
  '.....y..y.......',
  '..KKKKKKKKKKKKK.',
  '..KLLKLLKLLKLLK.',
  '..KllKllKllKllK.',
  '..KKKKKKKKKKKKK.',
  '..KLLKLLKLLKLLK.',
  '..KllKllKllKllK.'] };


/* ==================== たかくの森 ==================== */

/* かどかどカモシカ … 体に 黄色い 六角形。赤い 線が 頂点と 頂点を 結ぶ（対角線） */
sprites['hj-kamoshika'] = { rows: [
  '..G.G...........',
  '..G.GK..........',
  '.KNKNKK.........',
  '.KNNNNNK........',
  'KNWKNNNEK.......',
  'KNKKNNEEKKKKKK..',
  'KEENNEEENNNNNNK.',
  '.KKEEEENNYYYYNNK',
  '...KEEENYRNNNYNK',
  '...KEENYNNRRNNYK',
  '....KNNNYNNNRYNK',
  '....KNNNNYYYYNNK',
  '....KNNKKKKKNNK.',
  '....KNNK...KNNK.',
  '....KnnK...KnnK.',
  '....KKKK...KKKK.'] };

/* せいたかくタカ … つばさに、辺の 長さの そろった 八角形 */
sprites['hj-taka'] = { rows: [
  '....KKKKK.......',
  '...KNNNNNK......',
  '..KNYKNNNK......',
  '.KyyKKNNNK......',
  '.KyKEENNNNK.....',
  '..K.KEEENNNK....',
  '....KEnEENNNK...',
  '....KEEEYYYNNK..',
  '....KnEYnnnYNK..',
  '....KEEYnnnYNNK.',
  '....KEnYnnnYNNK.',
  '.....KEEYYYNNNK.',
  '.....KyyKKKnNnNK',
  '..NNNNyyNNNKNnNK',
  '..nnnnnnnnnKnNnK',
  '............KKK.'] };

/* ごうどうドードー … むねの 左右に、形も 大きさも 同じ 三角形が 2つ */
sprites['hj-doodoo'] = { rows: [
  '....KKKKK.......',
  '...KtttttK......',
  '..KTTWKttK......',
  '.KyTTKKttK......',
  'KyyYTTtttK......',
  'KyYYKKtttK...KK.',
  'KyKK.KttttKKKWWK',
  '.K...KttttttttWK',
  '....KttttttttttK',
  '....KtYttttttYtK',
  '....KtYYttttYYtK',
  '....KtYYYttYYYtK',
  '.....KttttttttK.',
  '......KKyKKyKK..',
  '.......yy.yy....',
  '................'] };


/* ==================== うつしえの洞窟 ==================== */

/* そうじアライグマ … 手に 小さい 三角形と 大きい 三角形。大きさだけ ちがう */
sprites['hj-araiguma'] = { rows: [
  '..KK......KK....',
  '.KgGKKKKKKGgK...',
  '.KggggggggggK...',
  '.KgWWWggWWWgK...',
  '.KWKKKWWKKKWK.KK',
  '.KWKWKggKWKWKKgK',
  '.KgWWWWWWWWgKKgK',
  '..KgWWKKWWgK.nnK',
  '...KKKWWKKK.KggK',
  '..KggggggggKKggK',
  '.KYKgGGGGgYKKnnK',
  '.KYYKGGGGKYYKggK',
  '.KKKgGGGGgYYYgK.',
  '..KggGGGGgYYYYK.',
  '..KggKKKKggKKK..',
  '..KKK....KKK....'],
  swap: { K: 'v', G: 'C', W: 'W', Y: 'P', g: 'p', n: 'V' } };

/* ひきのばしイカ … 大きい イカの となりに、同じ 形の 小さい イカ */
sprites['hj-ika'] = { rows: [
  '....K...........',
  '...KOK..........',
  '..KOOOK.........',
  '.KOOROOK........',
  'KOOOOOOOK.......',
  'KKKOOOKKK.......',
  '..KOROK.........',
  '..KOOOK.........',
  '..KOORK.....K...',
  '.KKOOOKK...KOK..',
  '.KWWOWWK..KOOOK.',
  '.KWKOKWK..KKOKK.',
  '.KOOOOOK..KWOWK.',
  '.KO.O.OK...KOK..',
  '.O.O.O.O..O.O.O.',
  'O..O.O..O..O.O..'] };

/* ちゅうてんテントウムシ … せなかの 白い 線の、ちょうど まん中に 青い 点（中点） */
sprites['hj-tentoumushi'] = { rows: [
  '................',
  '.n..KKKKKKK.....',
  '..nKRRRRRRRKK...',
  '..KRRKKRRRRRRK..',
  '.KRRRKKRRRKKRRK.',
  'KKKRRRRRRRKKRRK.',
  'KEEKRRRRRRRRRRRK',
  'EWKEKYWWWBWWWYRK',
  'EKKEKRRRRRRRRRRK',
  'EEEEKRRKKRRRKKRK',
  'KEPEKRRKKRRRKKRK',
  '.KKKKRRRRRRRRRK.',
  '...KKKKKKKKKKKK.',
  '...n..n..n..n...',
  '..n..n..n..n....',
  '................'] };


/* ==================== まどかの塔 ==================== */

/* ぐるぐるグモ … 上から 見た 丸い クモ。下が 頭、上が おなか。おなかに 黄色い 円と、円周角の 赤い 線。白い 糸で ぶら下がる(先生の がわで 描き直した) */
sprites['hj-gumo'] = { rows: [
  '.......WW.......',
  '..B....WW....B..',
  '.B.B..KKKK..B.B.',
  'B...BKBBBBKB...B',
  'B..BKYYYYYYKB..B',
  '..BKYBBRRBBYKB..',
  '.B.KYBRBBRBYK.B.',
  'B.BKYRBBBBRYKB.B',
  'B.B.KYYYYYYK.B.B',
  'B.BB.KKKKKK.BB.B',
  '....BKBBBBKB....',
  '...BKWKBBWKKB...',
  '..B.KKKBBKKK.B..',
  '.B..KPBBBBPK..B.',
  '.B...KKKKKK...B.',
  '................'],
  swap: { K: 'v', B: 'G', P: 'M', R: 'V', W: 'W', Y: 'C' } };

/* ちょっけいチョウチョ … はねに 黄色い 円。赤い 線が 円の 端から 端まで（直径） */
sprites['hj-chouchou'] = { rows: [
  '.....Y....Y.....',
  '.KKK..Y..Y..KKK.',
  'KPPPKKKnnKKKPPPK',
  'KPYYYPKWWKPYYYPK',
  'KYPPPYKNNKYPPPYK',
  'KYRRRYPEEPYRRRYK',
  'KYPPPYPNNPYPPPYK',
  'KPYYYPPEEPPYYYPK',
  '.KPPPPPNNPPPPPK.',
  '..KKPPKEEKPPKK..',
  '..KMMMKNNKMMMK..',
  '.KMMMMKEEKMMMMK.',
  '.KMWMMKNNKMMWMK.',
  '..KMMKKEEKKMMK..',
  '...KK..KK..KK...',
  '................'] };

/* おうぎオウギワシ … 広げた つばさが おうぎの 形。同じ 角で 3つに 分かれる */
sprites['hj-oogiwashi'] = { rows: [
  '................',
  '................',
  '.....G.GG.G.....',
  '....KKGGGGKK....',
  '..KKKWKGGKWKKK..',
  '.KKYKKKyyKKKYKK.',
  '.KYYOKGyyGKOYYK.',
  'KYYYYOKGGKOYYYYK',
  'KOYYYYKggKYYYYOK',
  'OOOOYKWWWWKYOOOO',
  'OOOOOKWggWKOOOOO',
  'KK...KWWWWK...KK',
  '.....KWggWK.....',
  '......KKKK......',
  '......y..y......',
  '.....yy..yy.....'] };


/* ==================== ちょっかくの神殿 ==================== */

/* ちょっかくカラス … つばさに 直角三角形。黄色い かどが 直角 */
sprites['hj-karasu'] = { rows: [
  '................',
  '...KKKK.........',
  '..KVVVVK........',
  '.KVWKvvvK.......',
  'gggKKvvvK.......',
  '.gKvvvvvvK......',
  '...KvvvvvvKK....',
  '...KBBBBBBBBK...',
  '...KBYYBBBBVVK..',
  '...KBYBBBBVVVVK.',
  '...KBBBBBVVKvvvK',
  '...KBBBBVVKKKvvK',
  '....KBBVVK..KKvK',
  '.....KKKKK....KK',
  '......y.y.......',
  '.....yy.yy......'],
  swap: { K: 'v', B: 'T', V: 'G', W: 'W', Y: 'M', g: 'V', v: 'g', y: 'P' } };

/* しゃへんシャチ … 直角三角形の 板の、いちばん 長い ななめの 辺に そって とび出す（斜辺） */
sprites['hj-shachi'] = { rows: [
  '....KKKK...K....',
  '..KKbbbbK.KbK...',
  '.KbbbbbbbKbbK...',
  'KbbbWWWbbbbbK...',
  'KbWKbWWbbbbbbK..',
  'KWWKKbbbbbbbbbK.',
  '.KWWWWbbbbbbbbK.',
  '..KKWWWWbbbbbbbK',
  '..Y.KKWWWWbbbbbK',
  '..YY..KKWWWbbbK.',
  '..Y.YY..KKWWbbK.',
  '..Y...YY..KKbbKK',
  '..Y.....YY.KbbbK',
  '..YYY.....YKbKbK',
  '..Y.Y.......KYKK',
  '..YYYYYYYYYYYYYY'] };

/* じょうぎネズミ … 三角じょうぎを 持つ */
sprites['hj-nezumi'] = { rows: [
  '.KKK......KKK...',
  'KGGGK....KGGGK..',
  'KGPPGKKKKGPPGK..',
  'KGPPGGGGGGPPGK..',
  '.KKGGGGGGGGKK...',
  '..KGWKGGWKGK....',
  '..KGKKGGKKGK....',
  '..KPGGPPGGPK....',
  '...KGGKKY.......',
  '....KKGGYY......',
  '...KGGGGYCY.....',
  '..KGGWWGYCCY....',
  'P.KGWWWGGCCCY...',
  'P.KGWWWWYCCCCY..',
  '.PKGGWWWYCCCCCY.',
  '..KKKKKKYYYYYYYY'] };

/* ---------- ボス ---------- */
/* 森の測量士タカクノスケ … 手に 三脚の ついた 測る 道具。むねに 六角形。頂点から 頂点へ 赤い 線を 1本 引いて、分けて ある */
sprites['hj-b-mori4'] = { rows: [
  '.........KKKKKK.........',
  '.......KKddddddKK.......',
  '.....KKddddYYddddKK.....',
  '...KKdddddYllYdddddKK...',
  '..KddddddddYYddddddddK..',
  '..KKKKKKKKKKKKKKKKKKKK..',
  '....KnSSSSSSSSSSSSnK....',
  '....KnSnnSSSSSSnnSnK....',
  '...KSSSWKSSSSSSKWSSSK...',
  '...KSSSKKSSSSSSKKSSSK...',
  '....KSPPSSSssSSSPPSK....',
  '....KSSSSSSSSSSSSSSK....',
  '.....KSSSSKKKKSSSSK.....',
  '......KSSSSSSSSSSK..KKK.',
  '....KKKKKSSSSSSKKKKKYYYK',
  '...KllllWKKSSKKWlllKYCYK',
  '..KlllllllYYYYlllllKYYYK',
  '.KllKllllYRWWWYllKSSKnK.',
  '.KllKlllYWWRWWWYlKSSnnnK',
  '.KllKllYWWWRRWWWYKKKnKn.',
  '.KSSKlllYWWWRWWYlK.n.n.n',
  '.KSSKllllYWWWRYllK.n.n.n',
  '..KKKnnnnnYYYYnnnKn..n..',
  '....KKKKKKKKKKKKKKn..n..'] };

/* 洞窟の写し絵師ノビチヂミ … 左に 小さい 絵、右に 大きい 絵。同じ 形の 家を、大きさだけ 変えて 写した（相似） */
sprites['hj-b-doukutsu4'] = { rows: [
  '........KKKKKKKK........',
  '......KKMMMMMMMMKK......',
  '.....KMMMPPMMMMMMMK.....',
  '....KMMMMMMMMMMMMMMK....',
  '....KKMMMMMMMMMMMMKK....',
  '.....KKKKKKKKKKKKKK.....',
  '....KnnSSnSSSSnSSnnK....',
  '....KnSSSSSSSSSSSSnK....',
  '....KnSWKSSSSSSKWSnK....',
  '....KnSKKSSSSSSKKSnK....',
  '....KnPPSSSSSSSSPPnK....',
  '....KnnSSSnnnnSSSnnK....',
  '.....KKSSnSRRSnSSKK.....',
  '.......KSSSSSSSSK.......',
  '......KKKKSSSSKKKK......',
  'KKKKKKKtttKKKKttKKKKKKKK',
  'KWWWWWKttttWWtttKWWWWWWK',
  'KWWRWWKtttttttttKWWRRWWK',
  'KWRRRWKKttttttttKWRRRRWK',
  'KWEBEWKSKttttttKSRRRRRRK',
  'KWWWWWKSKttttttKSWEEEEWK',
  'KKKKKKKKKttttttKKWEBBEWK',
  '.......KbbbKKbbbKWEBBEWK',
  '.......KKKKKKKKKKKKKKKKK'] };

/* 塔の時計師エンシュウサイ … むねに 大きな 丸い 時計。中心から 出る 2本の 赤い 針が、弧を 見こむ 角（中心角） */
sprites['hj-b-tou4'] = { rows: [
  '........KKKKKKKK........',
  '.......KNNNNNNNNK.......',
  '......KNNNNNNNNNNK......',
  '......KYYYYYYYYYYK......',
  '....KKKKKKKKKKKKKKKK....',
  '...KNNNNNNNNNNNNNNNNK...',
  '....KKKGSSSSSSSSGKKK....',
  '....KGSSSSSSSSSSSSGK....',
  '...KSKYYYKSSSSYYYKSSK...',
  '...KSYCWCYKKKYCWCYSSK...',
  '...KSYCKCYSSSYCKCYSSK...',
  '....KSYYYWWssWWYYYSK....',
  '....KGGWWWWWWWWWWGGK....',
  '....KGGWWGKKKKGWWGGK....',
  '.....KGGKKYBBYKKGGK.....',
  '....KKKKKYWBBWYKKKKK....',
  '...KyyyKYWWWWWWYKyyyK...',
  '..KyyyKYWWWRRWWWYKyyyK..',
  '.KyyyyKYWWRWWRWWYKyyyyK.',
  '.KyyKyKYWRWWWWRWYKyKyyK.',
  '.KyyKyKYRWWWWWWRYKyKyyK.',
  '.KSSKyyKYWWWWWWYKyyKSSK.',
  '.KSSKyyKKYWWWWYKKyyKSSK.',
  '..KKKKKKKKYYYYKKKKKKKK..'] };

/* 神殿の棟梁サンヘイタ … 直角に 曲がった 金の さしがねを 持ち、耳に えんぴつを はさむ。むねに 水色の 直角三角形、赤い しるしが 直角 */
sprites['hj-b-shinden4'] = { rows: [
  '.........KKKKKK.........',
  '........KnnnnnnK........',
  '.....KKKKRRRRRRKKKK.....',
  '....KnnnnnnnnnnnnnnK....',
  '...KnnnNNnnnnnnnnnnnK...',
  '...KnnnnnnnnnnnnnnnnK.RR',
  '....KnsnnnssssssnnnsK.OY',
  '...KsssWKssssssKWsssKOY.',
  '...KsssKKssssssKKsssOY..',
  '....KssssssSSssssssW....',
  '....KsnsssnnnnsssnsK....',
  '....KnnsssWWWWsssnnK....',
  '.....KnnssssssssnnK.....',
  '......KKnnnnnnnnKK......',
  '.YYK.KKKKKnnnnKKKKKK....',
  '.YYK.KbbCWKKKKWbbbbK....',
  '.YYKKbbbCCWWWWbbbbbbK...',
  '.YYKbbbbCCCCbbbbbbbbbK..',
  '.YYKbbKbRRCCCbbbbbKbbK..',
  '.YYKKssKRRCCCCCbbbKssK..',
  '.YYYYssYYYYYYYYYYYYssY..',
  '.YYYYYYYYYYYYYYYYYYYYY..',
  '.KKKKKKKKKKKKKKKKKKKKK..',
  '......KKKKKK..KKKKKK....'] };

/* 天文台の主ズケイボシ … 頭に 大きな 星の かんむり。夜空の 色の 衣に、3つの 星を 線で 結んだ 三角形。まわりにも 小さな 星 */
sprites['hj-b-tenmondai'] = { rows: [
  '...........YY...........',
  '...Y......YWWY......Y...',
  '.....p.KYYYWWYYYK.p.....',
  '..p....KKYWWWWYKK....p..',
  '....KKKKYYYKKYYYKKKK....',
  '...KYKYKYKKvvKKYKYKYK...',
  '...KYYYYYYYYYYYYYYYYK...',
  '...KyYCYyYYRRYYyYCYyK...',
  '...KKKKKKKKKKKKKKKKKK...',
  '..KppppSpSSSSSSpSppppK..',
  '..KpppSSSSSSSSSSSSpppK..',
  '..KppSSWKSSSSSSKWSSppK..',
  '..KppSSKKSSSSSSKKSSppK..',
  '..KppPPSSSSSSSSSSPPppK..',
  '..KpppSSSSRRRRSSSSpppK..',
  '..KppKKSSSSRRSSSSKKppK..',
  '.KKKKvvKKSSYYSSKKvvKKKK.',
  'KYYYYvvvvvYWWYvvvvvYYYYK',
  'KvyYyvvvvvvYYvvvvvvyYyvK',
  'KvvvvvKvvvCvvCvvvKvvvvvK',
  'KvYvvvKYvCvvvvCvYKvvvYvK',
  'KvvvvKYWYvvvvvvYWYKvvvvK',
  'KYYYYKvYvCCCCCCvYvKYYYYK',
  'KKSSKvvYYvvvvvvYYvvKSSKK'] };

/* ==================== 敵 ====================
 * level: 強さの目安レベル  hp: 何発で倒せるかの目安(1 = 目安レベルで1発)  atk: 反撃の強さの倍率
 * 強さは ほかの 大地の 同じ 順番の 場所と 同じ。敵を 足すときは 末尾に 足す(記録のことばが ボスと おともの 並び順を 使う) */
const Z = { level: 1, hp: 0.5, atk: 0.6 };
function foe(name, sprite, typesList, o) { return Object.assign({ name: name, sprite: sprite, types: typesList }, Z, o || {}); }
const enemies = {
  // かどっこの草原
  namakemono: foe('ないかくナマケモノ', 'hj-namakemono', ['hj-angle-tri']),
  gachou: foe('がいかくガチョウ', 'hj-gachou', ['hj-angle-ext']),
  kounotori: foe('へいこうコウノトリ', 'hj-kounotori', ['hj-angle-parallel']),
  // ひろさの草原
  mendori: foe('めんせきメンドリ', 'hj-mendori', ['hj-area-tri', 'hj-area-para', 'hj-area-unit']),
  maamotto: foe('まるまるマーモット', 'hj-maamotto', ['hj-area-circle', 'hj-circle-len']),
  sekirei: foe('たいせきセキレイ', 'hj-sekirei', ['hj-vol-prism', 'hj-vol-cone', 'hj-vol-unit']),
  // たかくの森
  kamoshika: foe('かどかどカモシカ', 'hj-kamoshika', ['hj-poly-sum', 'hj-quad-angle'], { level: 2, hp: 1, atk: 1 }),
  taka: foe('せいたかくタカ', 'hj-taka', ['hj-poly-ext'], { level: 2, hp: 1, atk: 1 }),
  doodoo: foe('ごうどうドードー', 'hj-doodoo', ['hj-cong-side', 'hj-cong-cond', 'hj-cong-need'], { level: 3, hp: 1.2, atk: 1 }),
  takakunosuke: { name: '森の測量士タカクノスケ', sprite: 'hj-b-mori4', boss: true, level: 5, hp: 6, atk: 1.2, line: '拙者は 測量士タカクノスケ。かくれた 線を 1本 引けば、角は おのずと 見えてくる!',
    winLine: 'おみごとで ござる! かくれた 線を、しかと 見ぬかれたな。空に 星座が もどりもうした。お通りあれ!',
    item: '「かめ座の ほし石」が 光った! こうらの 六角形に 線を 引くと、4つの 三角形に 分かれて いる。',
    types: ['hj-isosceles-ext', 'hj-parallel-bend', 'hj-proof-order'] },
  // うつしえの洞窟
  araiguma: foe('そうじアライグマ', 'hj-araiguma', ['hj-similar-ratio', 'hj-similar-side', 'hj-similar-shadow'], { level: 3, hp: 1, atk: 1 }),
  ika: foe('ひきのばしイカ', 'hj-ika', ['hj-similar-area', 'hj-similar-times'], { level: 4, hp: 1.2, atk: 1 }),
  tentoumushi: foe('ちゅうてんテントウムシ', 'hj-tentoumushi', ['hj-midpoint'], { level: 5, hp: 1.3, atk: 1 }),
  nobichidimi: { name: '洞窟の写し絵師ノビチヂミ', sprite: 'hj-b-doukutsu4', boss: true, level: 6, hp: 6, atk: 1.2, line: 'わたしは 写し絵師ノビチヂミ。大きさは 変えても、形は 変えない。比を ごらんなさい!',
    winLine: 'すばらしい! のばしても ちぢめても、同じ 形を 見つけましたね。空にも 絵が もどりました。お進みなさい',
    item: '「親子くじら座の ほし石」が 光った! 親と 子で 大きさは ちがっても、形は そっくり 同じだ。',
    types: ['hj-similar-par', 'hj-similar-area2'] },
  // まどかの塔
  gumo: foe('ぐるぐるグモ', 'hj-gumo', ['hj-circ-ins', 'hj-circ-cen'], { level: 8, hp: 1.2, atk: 1 }),
  chouchou: foe('ちょっけいチョウチョ', 'hj-chouchou', ['hj-circ-dia'], { level: 8, hp: 1.2, atk: 1 }),
  oogiwashi: foe('おうぎオウギワシ', 'hj-oogiwashi', ['hj-sector-frac', 'hj-construct', 'hj-sector-arc'], { level: 9, hp: 1.3, atk: 1 }),
  enshuusai: { name: '塔の時計師エンシュウサイ', sprite: 'hj-b-tou4', boss: true, level: 11, hp: 6, atk: 1.2, line: 'わしは 時計師エンシュウサイ。中心から 見た 角の 半分、それが 円周の 上の 角じゃ!',
    winLine: 'かちり! うむ、針が ぴたりと 合ったわい。同じ 弧なら、どこから 見ても 同じ 角じゃ。さあ、先へ 進むのじゃ',
    item: '「時計座の ほし石」が 光った! 円の 上の どこから 見ても、同じ 弧なら、いつも 同じ 角だ。',
    types: ['hj-sector-len', 'hj-circ-same'] },
  // ちょっかくの神殿
  karasu: foe('ちょっかくカラス', 'hj-karasu', ['hj-pyth-hyp', 'hj-pyth-leg2'], { level: 12, hp: 1.2, atk: 1 }),
  shachi: foe('しゃへんシャチ', 'hj-shachi', ['hj-pyth-root'], { level: 13, hp: 1.3, atk: 1 }),
  nezumi: foe('じょうぎネズミ', 'hj-nezumi', ['hj-tri-45', 'hj-tri-30', 'hj-pyth-check'], { level: 14, hp: 1.3, atk: 1 }),
  sanheita: { name: '神殿の棟梁サンヘイタ', sprite: 'hj-b-shinden4', boss: true, level: 16, hp: 6, atk: 1.2, line: 'おいらは 棟梁サンヘイタ。直角が 1つと 辺が 2つ あれば、残りの 長さも わかるぜ!',
    winLine: 'やるじゃねえか! 測りも しないで、長さを ぴたりと 当てたな。気もちの いい 仕事だ。さあ、通りな!',
    item: '「ほかけ船座の ほし石」が 光った! 帆は 直角三角形。たてと 横が 決まれば、斜辺も 1つに 決まる。',
    types: ['hj-pyth-full', 'hj-dist'] },
  // もやの天文台(前に 出た 敵の 色ちがい)
  moya_kounotori: foe('もやの へいこうコウノトリ', 'hj-kounotori', ['hj-angle-parallel'], { level: 18, hp: 1.3, atk: 1, swap: sprites['hj-kounotori'].swap }),
  moya_araiguma: foe('もやの そうじアライグマ', 'hj-araiguma', ['hj-similar-ratio', 'hj-similar-side'], { level: 18, hp: 1.3, atk: 1, swap: sprites['hj-araiguma'].swap }),
  moya_gumo: foe('もやの ぐるぐるグモ', 'hj-gumo', ['hj-circ-ins', 'hj-circ-cen'], { level: 19, hp: 1.3, atk: 1, swap: sprites['hj-gumo'].swap }),
  moya_karasu: foe('もやの ちょっかくカラス', 'hj-karasu', ['hj-pyth-hyp', 'hj-pyth-leg2'], { level: 19, hp: 1.3, atk: 1, swap: sprites['hj-karasu'].swap }),
  zukeiboshi: { name: '天文台の主ズケイボシ', sprite: 'hj-b-tenmondai', boss: true, level: 21, hp: 8, atk: 1.2, line: 'わたしは 天文台の主ズケイボシ。図に 1本 線を 足せば、道が 見える。さあ、えがいてごらん!',
    winLine: 'えがけたね! 星と 星も、線で 結べば 形に なる。もやは 晴れた。さあ、屋根を 開けて、空を 見よう!',
    types: ['hj-circ-ins', 'hj-isosceles-ext', 'hj-similar-side', 'hj-similar-par', 'hj-sector-len', 'hj-cyl-surface', 'hj-pyth-full', 'hj-equi', 'hj-box-diag'],
    /* 分野: 角と円周角 / 相似 / おうぎ形と円柱 / 三平方の定理。戦闘の はじめに 1問ずつ 出す(docs/course-format.md) */
    fields: [['hj-circ-ins', 'hj-isosceles-ext'], ['hj-similar-side', 'hj-similar-par'], ['hj-sector-len', 'hj-cyl-surface'], ['hj-pyth-full', 'hj-equi', 'hj-box-diag']] }
};
/* おとも(勝つと 仲間に なる 敵)の 助け: hiso = ひそひそ、tate = たて、teate = てあて。並び順は 記録のことばに 入る。公開したあとは 変えない(敵を 足すときは 末尾に)*/
const otomo = { namakemono: 'hiso', gachou: 'tate', kounotori: 'teate', mendori: 'hiso', maamotto: 'tate', sekirei: 'teate', kamoshika: 'hiso', taka: 'tate', doodoo: 'teate',
  araiguma: 'hiso', ika: 'tate', tentoumushi: 'teate', gumo: 'hiso', chouchou: 'tate', oogiwashi: 'teate', karasu: 'hiso', shachi: 'tate', nezumi: 'teate',
  moya_kounotori: 'hiso', moya_araiguma: 'tate', moya_gumo: 'teate', moya_karasu: 'hiso' };

/* ==================== 地図の 絵・色・背景 ====================
 * 夜の 色に するため、草・道・木・山・家・看板も この 大地だけの 絵。mirror: true は 左半分だけ。8×8 は くり返し
 * 空: moya(もや)→ hoshi・nagareboshi、fuchi(もやと さく)→ fuchi2。ishi1〜4 = 暗い ほし石、hosiishi1〜4 = 光った ほし石 */
const tiles = {
  kusa: { rows: ['tttttttt', 'tttttTtt', 'tttttttt', 'tdtttttt', 'tttttttt', 'ttttttdt', 'ttTttttt', 'tttttttt'] },
  kusa2: { rows: ['tttttttt', 'tWtttttt', 'WYWttttt', 'tWtttttt', 'tttttttt', 'tttttPtt', 'ttttPYPt', 'tttttPtt'] },
  michi: { rows: ['pppppppp', 'pppVpppp', 'pppppppp', 'pGpppppp', 'ppppppVp', 'pppppppp', 'ppVppppp', 'ppppppGp'] },
  tsukimi: { rows: ['tdtttWttttdttttt', 'tttttYYttttttWtt', 'tttttddttttttYYt', 'tYtttdtttttttddt', 'tddttttttYtttdtt', 'tdtttttttddttttt', 'tttttttttdtttttt', 'tttttttttttLtttt', 'tttYttttttttWttt', 'tttddtttttttYYtt', 'tttdtttYttttddtt', 'tttttttddtttdttt', 'ttttLttdtttttttt', 'tWttttttttWttttY', 'dYYtttttttYYtttd', 'tddtttttttddtttd'] },
  hatake: { rows: ['pppppppppppppppp', 'pddLddLddLddLddL', 'pdlldlldlldlldll', 'pddddddddddddddd', 'pddddddddddddddd', 'pddlddlddlddlddl', 'pdlldlldlldlldll', 'pddddddddddddddd', 'pddddddddddddddd', 'pddLddLddLddLddL', 'pdlldlldlldlldll', 'pddddddddddddddd', 'pddddddddddddddd', 'pddlddlddlddlddl', 'pdlldlldlldlldll', 'pddddddddddddddd'] },
  ike: { rows: ['BBBBBBBB', 'BWBBBBBB', 'BBBBbbBB', 'BBBBBBBB', 'BBBBBBYB', 'bbBBBBBB', 'BBBBBBBB', 'BBBCCBBB'] },
  ki4: { under: 'kusa', mirror: true, rows: ['.....KKK', '...KKtTT', '..KddddT', '.KdddTdd', '.KdTdddd', 'KddddddT', 'KddddTdd', 'KdTddddd', 'Kddddddd', '.KdddddT', '..Kddddd', '...KKKKn', '......Kn', '......Kn', '.....Knn', '.....KKK'] },
  yama4: { under: 'kusa', mirror: true, rows: ['.......K', '.......K', '......KW', '......KW', '.....KBW', '.....KBC', '....KBBC', '....KbbC', '...KbbbC', '..KbbbBb', '..Kbbbbb', '.Kbbbbbb', '.KbbBbbb', 'Kbbbbbbb', 'Kbbbbbbb', 'KKKKKKKK'] },
  ie4: { under: 'kusa', mirror: true, rows: ['........', '......KK', '....KKBB', '..KKBBBB', 'KKBBBCBB', 'KBBCBBBB', 'KbbbbbbB', 'KKKKKKKK', '.KGGGGGG', '.KGKKKKG', '.KGKYYKG', '.KGKWYKG', '.KGKYYKG', '.KGKKKKG', '.KGGGGGG', '.KKKKKKK'] },
  fuda4: { under: 'kusa', mirror: true, rows: ['........', '........', '.KKKKKKK', '.KNNNNNN', '.KNEEEEE', '.KNEKKEK', '.KNEEEEE', '.KNEKEKK', '.KNEEEEE', '.KNNNNNN', '.KKKKKKK', '......Kn', '......Kn', '......Kn', '......KK', '........'] },
  gaitou: { under: 'kusa', mirror: true, rows: ['........', '.....KKK', '....KggG', '...KKKKK', '...KYYYY', '...KYYWW', '...KYYWW', '...KYYYY', '...KKKKK', '......Kg', '......Kg', '......Kg', '......Kg', '......Kg', '.....Kgg', '....KKKK'] },
  moya: { rows: ['gggggggg', 'gGGGgggg', 'GGGGGggg', 'ggggggpp', 'gggggppp', 'gggGGggg', 'ggGGGGGg', 'pppggggg'] },
  hoshi: { rows: ['KKKKKKKKKKKKKKKK', 'KKKKKKKKKCKKKKKK', 'KKWKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKpKKKKWKK', 'KKKKKKKKKKKKKKKK', 'KKKKKYKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKWKKKK', 'KKKKKKKKKKKKKKKK', 'KCKKKKKKKKKKKKKK', 'KKKKKKKWKKKKKKKK', 'KKKKKKKKKKKKKKpK', 'KKKKKKKKKKKKKKKK'] },
  nagareboshi: { rows: ['KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKWKKKKKKKKKBBKK', 'KKKKKKKKKKKBKKKK', 'KKKKKKKKKKBKKKKK', 'KKKKKKKKCBKKKKKK', 'KKKKKKKCKKKKKKKK', 'KKKKKKCKKKKKKKKK', 'KKKKWCKKKKKKKKKK', 'KKKWYKKKKKKKKKKK', 'KKWYKKKKKKKKKKKK', 'KKYKKKKKKKKKKKKK', 'KKKKKKKKKKKKWKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKWKKKKKKKKKK', 'KKKKKKKKKKKKKKKK'] },
  fuchi: { rows: ['gggggggggggggggg', 'gGGGgggggGGGgggg', 'GGGGGgggGGGGGggg', 'ggggggppggggggpp', 'gggggpppgggggppp', 'gggGGggggggGGggg', 'TTTTTTTTTTTTTTTT', 'tttEnttttttEnttt', 'tttEnttttttEnttt', 'EEEEnEEEEEEEnEEE', 'nnnEnnnnnnnEnnnn', 'tdtEnttttdtEnttt', 'EEEEnEEEEEEEnEEE', 'nnnEnnnnnnnEnnnn', 'ttTEntttttTEnttt', 'tttttttttttttttt'] },
  fuchi2: { rows: ['KKKKKKKKKKKKKKKK', 'KKKKKKKKKCKKKKKK', 'KKWKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKpKKKKWKK', 'TTTTTTTTTTTTTTTT', 'tttEnttttttEnttt', 'tttEnttttttEnttt', 'EEEEnEEEEEEEnEEE', 'nnnEnnnnnnnEnnnn', 'tdtEnttttdtEnttt', 'EEEEnEEEEEEEnEEE', 'nnnEnnnnnnnEnnnn', 'ttTEntttttTEnttt', 'tttttttttttttttt'] },
  kame1: { rows: ['KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKp', 'KKKKKKKKKKKKKKKK', 'KpKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKYKKKKKKK', 'KKKKKKKYWYKKKKKK', 'KKKKKKKKYCKKKKKK', 'KKKKKKKKKKCYKKKK', 'KKKKKKKKKKYWYCCC', 'KKKKKKKKKKKYVVKK', 'KKKKKKKKKKCKKKVV', 'KKKKKKKKKKCKKKKK', 'KKKKKKKKKCKKKKKK', 'KKKKKKKKKCKKKKKK', 'KKKKKKKKCKKKKKKK'] },
  kame2: { rows: ['KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKpKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKYKKKKKKK', 'KKKKKKKYWYKKKKKK', 'KKKKKKKCYKKKKKKK', 'KKKKYCCKKKKKKKKK', 'CCCYWYKKKKKKKKKK', 'KKKKYCKKKKKKKKKK', 'KKKKKKCKKKKKKKKK', 'VKKKKKCKKKKKKKKK', 'KVVKKKKCKKKKKKKK', 'KKKVVKKCKKCCCKKK', 'KKKKKVVKCKKKKCCK'] },
  kame3: { rows: ['KKKKKKKYCKKKKKKK', 'KKCCCCYWYVVVVVVV', 'KKKKKKKYCKKKKKKK', 'KKKKKKKKCKKKKKKK', 'KKKKKKKKKCKKKKKK', 'KKKKKKKKKCKKKKKK', 'KKKKKKKKKKCKKKKK', 'KKKKKKKKKKCKKKVV', 'KKKKKKKKKKKCYVKK', 'KKKKKKKKKKKYWYCC', 'KKKKKKKKKKCCYKKK', 'KKKKKKKKYCKKKKKK', 'KKKKKKKYWYKKKKKK', 'KKpKKKKKYKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK'] },
  kame4: { rows: ['KKKKKKKVCYKKKKYK', 'VVVVVVVVYWYKKYWY', 'KKKKKKKVCYKKKKYK', 'KKKKKVVKCKKKKCCK', 'KKKVVKKCKKCCCKKK', 'KVVKKKKCKKKKKKKK', 'VKKKKKCKKKKKKKKK', 'KKKKKKCKKKKKKKKK', 'KKKKYCKKKKKKKKKK', 'CKCYWYKKKKKKKKKK', 'KKKKYCCKKKKKKKKK', 'KKKKKKKCYKKKKKpK', 'KKKKKKKYWYKKKKKK', 'KKKKKKKKYKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK'] },
  kujira1: { rows: ['KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKp', 'KKKKKKKKKKKKKKKK', 'KpKKKKKKKKKKKKKK', 'KKKKKKKKKKKKCCCC', 'KKKKKKKKKKKCKKKK', 'KKKKKKKKKKCCKKKK', 'KKKKKKKKKCKKKKKK', 'KKKKKKKKYCKKWKKK', 'KKKKKKKYWYKKKKKK', 'KKKKKKKKYCKKKKKK', 'KKKKKKKKKCKKKKKK', 'KKKKKKKKKKCKKKKK', 'KKKKKKKKKKKCKKKK', 'KKKKKKKKKKKCCCCC', 'KKKKKKKKKKKKKKKK'] },
  kujira2: { rows: ['KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KYKKKKKKKKKKKYKK', 'YWYKKKKKKKKKYWYK', 'KYCCKKKKKKKKKYKK', 'KKKKCCKKKKKKCCKK', 'KKKKKKCCKKKCCCKK', 'KKKKKKKKCCKCKKCK', 'KKKKKKKKKCCKKKYK', 'KKKKKKKKKKKKKYWY', 'KKKKKKKKKKKKCCYK', 'KKKKKKKKKKKCKKKK', 'KKKKKKKKKCCKKKKK', 'KKKKKKCCCKKKKKKK', 'CYCCCCKKKKKKpKKK', 'YWYKKKKKKKKKKKKK'] },
  kujira3: { rows: ['KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKY', 'KKKKKKKCCCKKKKYW', 'KKKKKCCKKKCCKKKY', 'KKKKCKKKKKKKCKCC', 'KKKYCKWKKKKKKCCK', 'KKYWYKKKKKKKKKKC', 'KKKYCKKKKKKKKKCK', 'KKKKKCCKKYCCCCKK', 'KKKKKKKCYWYKKKKK', 'KKpKKKKKKYKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK'] },
  kujira4: { rows: ['KYKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'YKKKKKKKKKKKKKKK', 'CKKKKKKKKKKKKKKK', 'CKKKKKKKKKKKKKKK', 'CKKKKKKKKKKKKKKK', 'CKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKpK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK'] },
  tokei1: { rows: ['KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKp', 'KKKKKKKKKKKKKKKK', 'KpKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKCCY', 'KKKKKKKKKKKCCKKK', 'KKKKKKKKKCWKKKKK', 'KKKKKKKKCCKKKKKK', 'KKKKKKKCKKKKKKKK', 'KKKKKKCKKKKKKKKK', 'KKKKKCWKKKKKKKKK', 'KKKKKCKKKKKKKKKK', 'KKKKKCKKKKKKKKKK', 'KKKKCKKKKKKKKKKK', 'KKKKCKKKKKKKKKKK', 'KKKKYKKKKKKKKKKK'] },
  tokei2: { rows: ['KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKpKK', 'YKKKKKKKKKKKKKKK', 'WYCCKKKKKKKKKKKK', 'YKKKCCKKKKKKKKKK', 'KKKKKKWCKKKKKKKK', 'YKKKKKKCCKKKKKKK', 'YKKKKKKKKCKKKKKK', 'YKKKKKKKKKCKKKKK', 'YKKKKKKKKKWCKKKK', 'YKKKKKKKKKKCKKKK', 'YKKKKKKKKKKCKKKK', 'YKKKKKKKKKKKCKKK', 'YKKKKKKKKKKKCKKK', 'YKKKKKKKKKKKYKKK'] },
  tokei3: { rows: ['KKKYWYKKKKKKKKKY', 'KKKKYKKKKKKKKKKK', 'KKKKCKKKKKKKKKKK', 'KKKKCKKKKKKKKKKK', 'KKKKKCKKKKKKKKKK', 'KKKKKCKKKKKKKKKK', 'KKKKKCWKKKKKKKKK', 'KKKKKKCKKKKKKKKK', 'KKKKKKKCKKKKKKKK', 'KKKKKKKKCCKKKKKK', 'KKKKKKKKKCWKKKKK', 'KKKKKKKKKKKCCKKK', 'KKKKKKKKKKKKKCCY', 'KKpKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK'] },
  tokei4: { rows: ['WYKKKKKKKKKYWYKK', 'YKYKKKKKKKKKYKKK', 'KKKYYYKKKKKKCKKK', 'KKKKKKYKKKKKCKKK', 'KKKKKKKKKKKCKKKK', 'KKKKKKKKKKKCKKKK', 'KKKKKKKKKKWCKKKK', 'KKKKKKKKKKCKKKKK', 'KKKKKKKKKCKKKKKK', 'KKKKKKKCCKKKKKKK', 'KKKKKKWCKKKKKKKK', 'YKKKCCKKKKKKKKpK', 'WYCCKKKKKKKKKKKK', 'YKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK'] },
  hune1: { rows: ['KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKp', 'KKKKKKKKKKKKKKKK', 'KpKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKC', 'KKKKKKKKKKKKKKCK', 'KKKKKKKKKKKKKCKK', 'KKKKKKKKKKKKKCKK', 'KKKKKKKKKKKKCKKK', 'KKKKKKKKKKKCKKKK', 'KKKKKKKKKKCKKKKK', 'KKKKKKKKKKCKKKKK', 'KKKKKKKKKCKKKKKK'] },
  hune2: { rows: ['KKKKKKKKKKKKKKKK', 'KKKKKKKKKKKKKKKK', 'KKYCKKKKKKKKKpKK', 'KYWYKKKKKKKKKKKK', 'KCYCKKKKKKKKKKKK', 'CKCCKKKKKKKKKKKK', 'CKCCKKKKKKKKKKKK', 'KKCCKKKKKKKKKKKK', 'KKCCVKKKKKKKKKKK', 'KKCCVVKKKKKKKKKK', 'KKCCVVKKKKKKKKKK', 'KKCCVKVKKKKKKKKK', 'KKCCVKVKKKKKKKKK', 'KKCCVKKVKKKKKKKK', 'KKCCVKKKVKKKpKKK', 'KKCCVKKKVKKKKKKK'] },
  hune3: { rows: ['KKKKKKKKCKKKKKKK', 'KKKKKKKCKKKKKKKV', 'KKKKKKKCKKKKKKKV', 'KKKKKYCKKKKKKKKV', 'KKKKYWYCCCCCCCCV', 'KKKKKYKKKKKKKKKK', 'KKYKKKKKKKKKKKKK', 'KYWYCCCCCCCCCCCC', 'KKYCKKKKKKKKKKKK', 'KKKKCKKKKKKKKKKK', 'KKKKCKKKKKKKKKKK', 'KKKKKCKKKKKKKKKK', 'KKKKKKCYKKKKKKKK', 'KKpKKKYWYCCCCCCC', 'KKKKKKKYKKKKKKKK', 'KKKKKKKKKKKKKKKK'] },
  hune4: { rows: ['KKCCVKKKKVKKKKKK', 'VVVCVKKKKVKKKKKK', 'KKCCVKKKKKVKKKKK', 'KKYCVKKKKKVKKKKK', 'CYWYVVVVVVVVKKKK', 'KKYCKKKKKKKKKKKK', 'KKKCKKKKKKKKKKYK', 'CCCCCCCCCCCCCYWY', 'KKKKKKKKKKKKKCYK', 'KKKKKKKKKKKKCKKK', 'KKKKKKKKKKKKCKKK', 'KKKKKKKKKKKCKKpK', 'KKKKKKKKKYCKKKKK', 'CCCCCCCCYWYKKKKK', 'KKKKKKKKKYKKKKKK', 'KKKKKKKKKKKKKKKK'] },
  hosiishi1: { under: 'kusa', rows: ['........Y.......', 'Y...Y......Y...Y', '.....KKKKKK.....', '...KGGGGGGGGK...', '..KGGGYYYYGGGK..', '.YKGGYGGGGYGGKY.', '.KGGGYGGGGYGGGK.', '.KGGYGGGGGGYGGK.', '.KGGGYGGGGYGGGK.', '.KGGGYGGGGYGGGK.', '.KGGGGYYYYGGGGK.', '.KGGGGGGGGGGGGK.', '.KGGGGGGGGGGGGK.', '.KGggggggggggGK.', '.KKKKKKKKKKKKKK.', '................'] },
  ishi1: { under: 'kusa', rows: ['................', '................', '.....KKKKKK.....', '...KggggggggK...', '..KgggKKKKgggK..', '..KggKggggKggK..', '.KgggKggggKgggK.', '.KggKggggggKggK.', '.KgggKggggKgggK.', '.KgggKggggKgggK.', '.KggggKKKKggggK.', '.KggggggggggggK.', '.KggggggggggggK.', '.KgKKKKKKKKKKgK.', '.KKKKKKKKKKKKKK.', '................'] },
  hosiishi2: { under: 'kusa', rows: ['........Y.......', 'Y...Y......Y...Y', '.....KKKKKK.....', '...KGGGGGGGGK...', '..KGGGGGGGGGGK..', '.YKYYYYYGGGGGKY.', '.KGYGGGYGGGGGGK.', '.KGGYGYGGGYYYGK.', '.KGGYGYGGGYGYGK.', '.KGGGYGGGGGYGGK.', '.KGGGYGGGGGYGGK.', '.KGGGGGGGGGGGGK.', '.KGGGGGGGGGGGGK.', '.KGggggggggggGK.', '.KKKKKKKKKKKKKK.', '................'] },
  ishi2: { under: 'kusa', rows: ['................', '................', '.....KKKKKK.....', '...KggggggggK...', '..KggggggggggK..', '..KKKKKKgggggK..', '.KgKgggKggggggK.', '.KggKgKgggKKKgK.', '.KggKgKgggKgKgK.', '.KgggKgggggKggK.', '.KgggKgggggKggK.', '.KggggggggggggK.', '.KggggggggggggK.', '.KgKKKKKKKKKKgK.', '.KKKKKKKKKKKKKK.', '................'] },
  hosiishi3: { under: 'kusa', rows: ['........Y.......', 'Y...Y......Y...Y', '.....KKKKKK.....', '...KGGGGGGGGK...', '..KGGGYYYYGGGK..', '.YKGGYGGGGYGGKY.', '.KGGYGGYGGGYGGK.', '.KGGYGGYYGGYGGK.', '.KGGYGGGGGGYGGK.', '.KGGGYGGGGYGGGK.', '.KGGGGYYYYGGGGK.', '.KGGGGGGGGGGGGK.', '.KGGGGGGGGGGGGK.', '.KGggggggggggGK.', '.KKKKKKKKKKKKKK.', '................'] },
  ishi3: { under: 'kusa', rows: ['................', '................', '.....KKKKKK.....', '...KggggggggK...', '..KgggKKKKgggK..', '..KggKggggKggK..', '.KggKggKgggKggK.', '.KggKggKKggKggK.', '.KggKggggggKggK.', '.KgggKggggKgggK.', '.KggggKKKKggggK.', '.KggggggggggggK.', '.KggggggggggggK.', '.KgKKKKKKKKKKgK.', '.KKKKKKKKKKKKKK.', '................'] },
  hosiishi4: { under: 'kusa', rows: ['........Y.......', 'Y...Y......Y...Y', '.....KKKKKK.....', '...KGGGGGGGGK...', '..KGGGGGGGYGGK..', '.YKGGGGGGYYGGKY.', '.KGGGGGGYGYGGGK.', '.KGGGGGYGGYGGGK.', '.KGGGGYGGGYGGGK.', '.KGGGYGGGGYGGGK.', '.KGGYYYYYYYGGGK.', '.KGGGGGGGGGGGGK.', '.KGGGGGGGGGGGGK.', '.KGggggggggggGK.', '.KKKKKKKKKKKKKK.', '................'] },
  ishi4: { under: 'kusa', rows: ['................', '................', '.....KKKKKK.....', '...KggggggggK...', '..KgggggggKggK..', '..KggggggKKggK..', '.KggggggKgKgggK.', '.KgggggKggKgggK.', '.KggggKgggKgggK.', '.KgggKggggKgggK.', '.KggKKKKKKKgggK.', '.KggggggggggggK.', '.KggggggggggggK.', '.KgKKKKKKKKKKgK.', '.KKKKKKKKKKKKKK.', '................'] },
  hikari: { rows: ['tttttttttttttttt', 'tttttTtttttttTtt', 'tttttttttttttttt', 'tdtttttttdtttttt', 'tttttttttttttttt', 'ttttttdtttttttdt', 'ttTtttttttTttttt', 'YtttYtttYtttYttt', 'WWYYWWYYWWYYWWYY', 'YtttYTttYtttYTtt', 'tttttttttttttttt', 'tdtttttttdtttttt', 'tttttttttttttttt', 'ttttttdtttttttdt', 'ttTtttttttTttttt', 'tttttttttttttttt'] },
  i_machi4: { under: 'kusa', mirror: true, rows: ['........', '......KK', '....KKBB', '..KKBBCB', '.KBBBBBB', '.KKKKKKK', '.KGGGGGG', '.KGYYGGn', '.KGYWGGn', '.KGGGGGn', '.KGGGGnn', '.KGGGGnn', '.KKKKKKK', '........', '........', '........'] },
  yuka4: { rows: ['vvvvvvvv', 'vvvvvpvv', 'vvvvvvvv', 'vvvvvvvv', 'vpvvvvvv', 'vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv'] },
  kinoko4: { rows: ['ddddddKKKKdddddd', 'dddKKKTTTTKKKddd', 'ddKTTTTWTTTTTKdd', 'dKTTWTTTTTTWTTKd', 'dKTTTTTTTTTTTTKd', 'KTTTTTTWTTTTTTTK', 'KttTTTTTTTTTTttK', 'KttttttttttttttK', 'dKKKKKEEEEKKKKKd', 'dddddKEEEeKddddd', 'dldddKEEEeKddldd', 'dddddKEEEeKddddd', 'ddldKEEEEeeKdddd', 'ddddKEEEEeeKdldd', 'dddddKKKKKKddddd', 'dddddddddddddddd'] },
  i_mori4: { under: 'kusa', mirror: true, rows: ['....KKKK', '..KKTddd', '.KdddddT', 'KddTdddd', 'Kddddddd', 'KdddddTd', 'KTdddddd', 'KdddddKK', '.KdddKKK', '.KKddKKK', 'Y..KKKKK', 'YY..nKKK', 'W...nKKK', 'W..nnKKK', '........', '........'] },
  i_ana4: { under: 'kusa', mirror: true, rows: ['........', '........', '.....bbb', '...bbBBB', '..bBBCBB', '.bBBBKKK', '.bCBKKKK', 'bBBKKKKK', 'bBBKKKCK', 'bBKKKCWC', 'bBKKKCWC', 'bBKKKKCK', 'bBKKKKKK', 'bbbKKKKK', '........', '........'] },
  i_tou4: { under: 'kusa', mirror: true, rows: ['.......K', '......KN', '.....KNN', '....KNNN', '....KKKK', '....KEEE', '....KEKK', '....KEKW', '....KEKY', '....KEKK', '....KEEE', '....KNNN', '....KEEE', '...KKEEn', '...KEEnn', '...KKKnn'] },
  i_shinden4: { under: 'kusa', mirror: true, rows: ['.......K', '......KW', '.....KWW', '....KWWG', '...KWWGG', '..KWWGGB', '.KWWWWWW', 'KKKKKKKK', '.KWGKWGK', '.KWGKWGn', '.KWGKWGn', '.KWGKWGn', '.KWGKWGn', 'KKKKKKKK', 'KGGGGGGG', 'KKKKKKKK'] },
  i_tenmondai: { under: 'kusa', rows: ['................', '................', '....KCCCCCCK....', '...KCCCCCCCCK...', '..KCCCCCCCCCCK..', '..KCCCCCCCCCCK..', '.KCCCCCCCCCCCCK.', '.KCCCCCCCCCCCCK.', '.KKKKKKKKKKKKKK.', '.KGGGGGGGGGGGGK.', '.KGGGGGGGGGGGGK.', '.KGKKGGnnGGKKGK.', '.KGKKGGnnGGKKGK.', '.KGGGGGnnGGGGGK.', '.KGGGGGnnGGGGGK.', '.KKKKKKKKKKKKKK.'] },
  i_tenmondai_on: { under: 'kusa', rows: ['.............WW.', '.......KKK..OO..', '....KCCKKKCOO...', '...KCCCKKKOOK...', '..KCCCCKKOOCCK..', '..KCCCCKOOCCCK..', '.KCCCCCOOKCCCCK.', '.KCCCCCOOKCCCCK.', '.KKKKKKKKKKKKKK.', '.KGGGGGGGGGGGGK.', '.KGGGGGGGGGGGGK.', '.KGYYGGnnGGYYGK.', '.KGYYGGnnGGYYGK.', '.KGGGGGnnGGGGGK.', '.KGGGGGnnGGGGGK.', '.KKKKKKKKKKKKKK.'] }
};
const themes = {
  mori4: { id: 'mori4', floor: 'yuka4', wall: 'kinoko4', swap: {}, bg: ['#0c1a30', '#1c4a58', '#2c7c78'] },
  doukutsu4: { id: 'doukutsu4', floor: 'floor_cave', wall: 'wall_cave', down: true, swap: { N: 'B', n: 'b', y: 'W' }, bg: ['#081038', '#1c3c90', '#58a0d8'] },
  tou4: { id: 'tou4', floor: 'floor_tower', wall: 'wall_tower', swap: { G: 'e', g: 'n', b: 'n', v: 'N' }, bg: ['#20140c', '#6c4820', '#c89848'] },
  shinden4: { id: 'shinden4', floor: 'floor_cave', wall: 'wall_tower', swap: { G: 'W', g: 'p', n: 't', N: 'T' }, bg: ['#e4ecf8', '#88a8d0', '#345888'] },
  tenmondai: { id: 'tenmondai', floor: 'floor_castle', wall: 'wall_castle', swap: { V: 'p', v: 'b', r: 'K', R: 'Y', K: 'b' }, bg: ['#0a0c24', '#1c2458', '#4058a0'] }
};
/* 草原の 戦闘の 背景(上から [色, 高さ]。合わせて 112) */
const tsukimino = [['#0c1430', 14], ['#142450', 14], ['#1c3870', 14], ['#2c5490', 12], ['#103848', 8], ['#1c6460', 12], ['#d8c850', 1], ['#247870', 14], ['#e0d058', 1], ['#1c6460', 22]];   // 星の夜・遠くの 丘・月見草
const dandanbata = [['#0c1430', 14], ['#142450', 14], ['#1c3870', 12], ['#2c5490', 10], ['#103848', 8], ['#8878c8', 1], ['#28683c', 8], ['#8878c8', 2], ['#307844', 12], ['#8878c8', 2], ['#38884c', 29]];   // 星の夜・遠くの 丘・段々の 畑

/* ==================== マップ ==================== */
/* 丘の広場の ほし石: ボスに 勝つと 暗い 石が 光り、地面の 光の 線と、空の 星座も 出る(tileWhen)。どれに 話しかけても、いくつ 光ったかの 文(gather) */
const GATHER = { type: 'gather', of: 'tenmondai',
  none: '丘の 広場だ。ほし石が 4つ、暗い ままで ならんで いる。ボスに 1体 勝つたびに、1つ 光るよ。',
  some: '暗い ほし石は、あと {k}こ。森、洞窟、塔、神殿の ボスに 勝つと、星座が もどり、石が 光るよ。',
  open: 'ほし石が 4つとも 光った! 石と 石が 光の 線で 結ばれ、「もやの天文台」への 道が 開いたよ。',
  done: '天文台の 屋根が ひらいた! 空 いっぱいの 星の 中を、流れ星が 走る。星見の夜の 始まりだ!' };
function ishi(boss, n) { return { tile: 'ishi' + n, solid: true, tileWhen: { flag: 'boss:' + boss, tile: 'hosiishi' + n }, event: GATHER }; }
/* 石と 石の 間の 光の 線(いつも 通れる) */
function hikari(boss) { return { tile: 'kusa', tileWhen: { flag: 'boss:' + boss, tile: 'hikari' } }; }
/* 空の 星座(4マスで 1つ)。ボスに 勝つまでは もや */
function sora(boss, tile) { return { tile: 'moya', solid: true, tileWhen: { flag: 'boss:' + boss, tile: tile } }; }
/* 空の ほかの 所・空と 地面の さかい: さいごの ボスに 勝つと、もやが 晴れる(町と 大地で 同じ) */
const SORA = { '-': { tile: 'moya', solid: true, tileWhen: { flag: 'boss:zukeiboshi', tile: 'hoshi' } },
  '+': { tile: 'moya', solid: true, tileWhen: { flag: 'boss:zukeiboshi', tile: 'nagareboshi' } },
  _: { tile: 'fuchi', solid: true, tileWhen: { flag: 'boss:zukeiboshi', tile: 'fuchi2' } } };
/* 天文台への 道の 看板(町の 北の 出口と、大地の 天文台の 前) */
const KITA = { tile: 'fuda4', solid: true, event: { type: 'sign', text: '【この先 もやの天文台】広場の ほし石が 4つ 光ると、石と 石が 光の 線で つながり、道が あらわれます。\n【道しるべ】北:もやの天文台' } };
const maps = {
  town: {
    bgm: 'town', bgmWhen: { flag: 'boss:zukeiboshi', bgm: 'movie' },      // さいごの ボスに 勝ったあとは オープニングの 曲
    rows: [
      '---+--------+----',
      '-AD--IJ---NO--RS-',
      '-EG--KM-+-PQ--VW-',
      '________n________',
      'T.L11U22=33Y44F.T',
      'T.u....q=.t...u.T',
      'T..hhh..=..hhh..T',
      'T..hih..=..hch..T',
      'T.,.=.w.=.v.=.,.T',
      'Tz..=========..sT',
      'y===============x',
      'Tu..j...=...m..uT',
      'T.,...t.=.hhh.,.T',
      'T..k....=.hph...T',
      'T......b====..r.T',
      'T.u...,.....,.u.T',
      'TTTTTTTTTTTTTTTTT'],
    legend: Object.assign({}, SORA, {
      A: sora('takakunosuke', 'kame1'),
      D: sora('takakunosuke', 'kame2'),
      E: sora('takakunosuke', 'kame3'),
      G: sora('takakunosuke', 'kame4'),
      I: sora('nobichidimi', 'kujira1'),
      J: sora('nobichidimi', 'kujira2'),
      K: sora('nobichidimi', 'kujira3'),
      M: sora('nobichidimi', 'kujira4'),
      N: sora('enshuusai', 'tokei1'),
      O: sora('enshuusai', 'tokei2'),
      P: sora('enshuusai', 'tokei3'),
      Q: sora('enshuusai', 'tokei4'),
      R: sora('sanheita', 'hune1'),
      S: sora('sanheita', 'hune2'),
      V: sora('sanheita', 'hune3'),
      W: sora('sanheita', 'hune4'),
      L: ishi('takakunosuke', 1),
      U: ishi('nobichidimi', 2),
      Y: ishi('enshuusai', 3),
      F: ishi('sanheita', 4),
      1: hikari('takakunosuke'),
      2: hikari('nobichidimi'),
      3: hikari('enshuusai'),
      4: hikari('sanheita'),
      t: { tile: 'gaitou', solid: true },
      u: { tile: 'tsukimi' },
      i: { tile: 'wood', solid: true, npc: { pal: { 1: 'R', 2: 'N', h: 'y' } }, event: { type: 'inn' } },
      c: { tile: 'wood', solid: true, npc: { pal: { 1: 'W', 2: 'W', h: 'g' } }, event: { type: 'church' } },
      p: { tile: 'wood', solid: true, npc: { pal: { 1: 'l', 2: 'N', h: 'K' } }, event: { type: 'shop' } },
      /* 長老: 次に 行く 所の 助言は 1つだけ(森 → 洞窟 → 塔 → 神殿 → 天文台の 順)。先に 進んだ 分は とばす */
      v: { tile: 'kusa', solid: true, npc: { pal: { 1: 'V', 2: 'b', h: 'G' } }, event: { type: 'talk', id: 'chourou', lines: [
        { first: true, text: '長老「ようこそ。わたしは 長老、星の 地図を かいて いるの。今夜は 星見の夜なのに、星が 消えて しまったのよ」' },
        { first: true, text: '長老「かどっこの草原では、まっすぐな 線を さがすのよ。180° が どこに あるか、見えるかしら」' },
        '長老「まちがえた 線も、消さずに 残して おくのよ。つぎに どこへ 引けば よいか、教えて くれるわ」',
        '長老「困ったら、図を 大きく かいて みて。分かって いる ことを 書きこむと、何か 見えて こないかしら」',
        { after: 'takakunosuke', before: 'nobichidimi', text: '長老「かめ座が もどったわ。三角形に 分けて 角を 知る 力は、橋や 屋根を 組む ときにも 役に 立つのよ」' },
        { after: 'nobichidimi', before: 'enshuusai', text: '長老「親子くじら座が もどったわ。相似を 使えば、登れない 木の 高さも、影の 長さから 分かるのよ」' },
        { after: 'enshuusai', before: 'sanheita', text: '長老「時計座が もどったわ。円と 角を むすぶ 力は、まわる ものの 動きを 調べる ときにも 役に 立つのよ」' },
        { after: 'sanheita', before: 'zukeiboshi', text: '長老「ほかけ船座が もどったわ。直角三角形の 力は、地図の 上の 遠い 2つの 場所を はかる ときにも 使えるのよ」' },
        { before: 'takakunosuke', text: '長老「ひろさの草原では、長方形に 直せないか 考えるのよ。切って 動かしたら、どう なるかしら」' },
        { before: 'takakunosuke', text: '長老「森では、三角形に 分けて みるのよ。どこに 線を 引いたら、数えやすく なるかしら」' },
        { after: 'takakunosuke', before: 'nobichidimi', text: '長老「洞窟では、小さい 形と 大きい 形を ならべるのよ。どの 辺と どの 辺が 組に なるかしら」' },
        { after: 'nobichidimi', before: 'enshuusai', text: '長老「塔では、角が 見て いる 弧を 指で なぞるのよ。同じ 弧を 見て いる 角は、ほかに ないかしら」' },
        { after: 'enshuusai', before: 'sanheita', text: '長老「神殿では、まず 直角を さがすのよ。その 向かいが 斜辺。ほら、もう 見つかったかしら」' },
        { after: 'sanheita', before: 'zukeiboshi', text: '長老「主の 問題では、図に 1本 線を 足すのよ。知って いる 形が、中に かくれて いないかしら」' },
        { after: 'zukeiboshi', text: '長老「見て、空 いっぱいの 星よ! あなたが 引いた 線の おかげね。さあ、みんなで 丘に 登りましょう」' },
        { after: 'zukeiboshi', text: '長老「丘の 旅は、ここで おしまいよ。つぎの 大地へは、メニューの「大地を えらぶ」から 行けるわ」' }] } },
      w: { tile: 'kusa', solid: true, npc: { pal: { 1: 'Y', 2: 'N', h: 'n' } }, event: { type: 'talk', lines: [
        'こども「三角形の 2つの 角が 45° と 60°。足して 105° と 思うよね? 残りの 角だから、ほら、75° だね!」',
        'こども「内角が 40° と 75°。外角は 65° と 思うよね? それは となりの 内角。ほら、足して 115° だね!」',
        'こども「平行な 線に ななめの 線。どこも 70° と 思うよね? となりは 180 - 70 で、ほら、110° だね!」'] } },
      k: { tile: 'kusa', solid: true, npc: { pal: { 1: 'L', 2: 'b', h: 'K' } }, event: { type: 'talk', lines: [
        'こども「底辺 8cm、高さ 5cm の 三角形。40 と 思うよね? 長方形の 半分だから、ほら、20cm^2 だね!」',
        'こども「半径 4cm の 円の 面積。8π と 思うよね? それは 円周。4 × 4 で、ほら、16π cm^2 だね!」',
        'こども「1m^2 は 100cm^2 と 思うよね? たても 横も 100cm だから、ほら、10000cm^2 だね!」',
        'こども「底面積 12cm^2、高さ 5cm の 円錐。60 と 思うよね? 柱の 3分の1 で、ほら、20cm^3 だね!」'] } },
      m: { tile: 'kusa', solid: true, npc: { pal: { 1: 'P', 2: 'v', h: 'N' } }, event: { type: 'talk', lines: [
        'こども「五角形は 三角形が 5つと 思うよね? 1つの 頂点から 切ると 3つ。ほら、内角の 和は 540° だね!」',
        'こども「正八角形の 外角。8つ 足すと 1080° と 思うよね? ぐるっと 1周で 360°。ほら、1つは 45° だね!」',
        'こども「3つの 角が 同じなら 合同と 思うよね? 大きさが ちがう ことも あるよ。ほら、辺も 1つ いるね!」',
        'こども「二等辺三角形で、頂角の 外角が 130°。底角も 130° と 思うよね? 2つ分だから、ほら、65° だね!」'] } },
      b: { tile: 'kusa', solid: true, npc: { pal: { 1: 'R', 2: 'K', h: 'n' } }, event: { type: 'talk', lines: [
        'こども「相似比 2 : 3 で、小さい方が 8cm。1 足して 9 と 思うよね? 1つ分は 4cm。ほら、12cm だね!」',
        'こども「相似比が 2 : 5。面積の 比も 2 : 5 と 思うよね? たても 横も のびるから、ほら、4 : 25 だね!」',
        'こども「AD が 6、DB が 2。DE : BC は 6 : 2 と 思うよね? AB は 8。ほら、6 : 8 だね!」'] } },
      r: { tile: 'kusa', solid: true, npc: { pal: { 1: 'W', 2: 'B', h: 'y' } }, event: { type: 'talk', lines: [
        'こども「中心角が 110°。同じ 弧の 円周角も 110° と 思うよね? 円の 上から 見ると 半分。ほら、55° だね!」',
        'こども「直径の 両はしと、円の 上の 点を 結ぶ。角は 点で かわると 思うよね? ほら、いつでも 90° だね!」',
        'こども「半径 6cm、中心角 120° の 弧。円周の 12π と 思うよね? 円の 3分の1 で、ほら、4π cm だね!」'] } },
      j: { tile: 'kusa', solid: true, npc: { pal: { 1: 'O', 2: 'n', h: 'K' } }, event: { type: 'talk', lines: [
        'こども「直角を はさむ 辺が 4 と 5。足して 9^2 と 思うよね? 16 + 25 で、ほら、c^2 は 41 だね!」',
        'こども「斜辺が 8、ほかの 辺が 3。64 に 9 を 足すと 思うよね? 8 が 斜辺だから ひいて、ほら、55 だね!」',
        'こども「30° の 直角三角形で、短い 辺が 4。斜辺は 4√3 と 思うよね? 斜辺は 2倍だから、ほら、8 だね!」'] } },
      q: KITA,
      z: { tile: 'fuda4', solid: true, event: { type: 'sign', text: '【道しるべ】西:かどっこの草原 / たかくの森 / ちょっかくの神殿' } },
      s: { tile: 'fuda4', solid: true, event: { type: 'sign', text: '【道しるべ】東:ひろさの草原 / うつしえの洞窟 / まどかの塔' } },
      n: { tile: 'michi', event: { type: 'map', map: 'world', x: 16, y: 12 } },
      x: { tile: 'michi', event: { type: 'map', map: 'world', x: 17, y: 13 } },
      y: { tile: 'michi', event: { type: 'map', map: 'world', x: 15, y: 13 } }
    })
  },
  /* まん中が ながれぼしの町。西 = かどっこの草原・森・神殿、東 = ひろさの草原・洞窟・塔、北 = もやの天文台。上の 3だんは 空 */
  world: {
    bgm: 'field',
    rows: [
      '----------+---------------+------',
      '------+--------------------------',
      '-------------___K___---------+---',
      '_____________^.q=..^_____________',
      '^^^^^^....^^^...=...^^^^^^^^^^^.^',
      '^^^J........^...==......^C^....^^',
      '^...ffffffff.....=.,ddddd=ddddd.^',
      '^..ffffffffff....=..ddddd=ddddd.^',
      '^.fffffffffff,.===,.ddddd=ddddd.^',
      '^ffffTfffffffff=....ddddd=ddddd.^',
      '^ffffffffffffff=...============.^',
      '^ffffffffffffuf==.s=ddddd=ddddd.^',
      'Tffffffffffff==.=..=ddddd=ddddd.T',
      'T.fffffffTffff==H===ddddd=ddddd.T',
      'T.ffffffffff,f......ddddd=ddddd.T',
      'TT.Ffffffffff.,...,......=.....TT',
      'TTT..ffffff.T..~~~...dddd=dddd.TT',
      'TTTTTTT...TTT.~~~~~.TTT....TGTTTT',
      'TTTTTTTTTTTT.~~~~~~~.TTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT'],
    legend: Object.assign({}, SORA, {
      f: { tile: 'tsukimi', zone: 'kadokko' },
      d: { tile: 'hatake', zone: 'hirosa' },
      '~': { tile: 'ike', solid: true },
      H: { tile: 'i_machi4', event: { type: 'map', map: 'town', x: 8, y: 9 } },
      F: { tile: 'i_mori4', event: { type: 'dungeon', id: 'takaku' } },
      C: { tile: 'i_ana4', event: { type: 'dungeon', id: 'utsushie' } },
      G: { tile: 'i_tou4', event: { type: 'dungeon', id: 'madoka' } },
      J: { tile: 'i_shinden4', event: { type: 'dungeon', id: 'chokkaku' } },
      K: { tile: 'i_tenmondai', tileWhen: { flag: 'boss:zukeiboshi', tile: 'i_tenmondai_on' }, event: { type: 'dungeon', id: 'tenmondai' } },      // さいごの ボスに 勝つと 屋根が 開く
      q: KITA,
      u: { tile: 'fuda4', solid: true, event: { type: 'sign', text: '【かどっこの草原】まっすぐな 線の 180° と、平行な 線に 注目。' } },
      s: { tile: 'fuda4', solid: true, event: { type: 'sign', text: '【ひろさの草原】底辺と 高さ、半径、それから 単位に 注目。' } }
    })
  }
};
/* unit は 中に 入る前に 出る 看板の 文(エンジンが「【たかくの森】」と「目安レベル」を 付ける) */
const dungeons = {
  takaku: { name: 'たかくの森', unit: '三角形が いくつ できるかに 注目。道中は 暗算で 進めます。', level: 2, theme: 'mori4', boss: 'takakunosuke',
    floors: [{ enemies: ['kamoshika', 'taka'] },
      { enemies: ['doodoo'], sign: '【2階】ここからは 合同。同じ 印の 辺と 角が、いくつ あるかに 注目。' }],
    bossSign: '【この先 測量士の やぐら】かくれた 線と、理由の 順番に 注目。体力を 回復して 進もう。' },
  utsushie: { name: 'うつしえの洞窟', unit: 'どの 辺と どの 辺が 組に なるかに 注目。道中は 暗算で 進めます。', level: 3, theme: 'doukutsu4', boss: 'nobichidimi',
    floors: [{ enemies: ['araiguma'] },
      { enemies: ['ika', 'tentoumushi'], sign: '【2階】ここからは 広さの 比と、辺の まん中の 点に 注目。' }],
    bossSign: '【この先 写し絵師の 部屋】平行な 線と、広さの 比に 注目。体力を 回復して 進もう。' },
  madoka: { name: 'まどかの塔', unit: '円の 中心と、角が 見て いる 弧に 注目。道中は 暗算で 進めます。', level: 8, theme: 'tou4', boss: 'enshuusai',
    floors: [{ enemies: ['gumo', 'chouchou'] },
      { enemies: ['oogiwashi'], sign: '【2階】円の どれだけか、何から 同じ きょりかに 注目。' }],
    bossSign: '【この先 時計師の 仕事場】直径と、同じ 弧を 見る 角に 注目。体力を 回復して 進もう。' },
  chokkaku: { name: 'ちょっかくの神殿', unit: '直角の 場所と、その 向かいの 辺に 注目。道中は 暗算で 進めます。', level: 12, theme: 'shinden4', boss: 'sanheita',
    floors: [{ enemies: ['karasu', 'shachi'] },
      { enemies: ['nezumi'], sign: '【2階】三角定規と 同じ 形が 出ます。45° か、30° と 60° かに 注目。' }],
    bossSign: '【この先 棟梁の 仕事場】どれが 斜辺かに 注目。体力を 回復して 進もう。' },
  tenmondai: { name: 'もやの天文台', unit: '道中は 暗算で。角、辺、弧の どれを 聞かれて いるかに 注目。', level: 18, theme: 'tenmondai', boss: 'zukeiboshi',
    need: ['boss:takakunosuke', 'boss:nobichidimi', 'boss:enshuusai', 'boss:sanheita'],
    needText: GATHER.some,
    openText: GATHER.open,
    floors: [{ enemies: ['moya_kounotori', 'moya_araiguma'] },
      { enemies: ['moya_gumo', 'moya_karasu'], sign: '【2階】平行な 線、組に なる 辺、円の 中心、直角に 注目。' },
      { enemies: ['moya_kounotori', 'moya_araiguma', 'moya_gumo', 'moya_karasu'], sign: '【3階】森、洞窟、塔、神殿の 問題が まじって 出ます。何を 聞かれているかに 注目。' }],
    bossSign: '【この先 主の 部屋】かくれた 直角三角形に 注目。計算用紙を 用意しよう。' }
};

/* ==================== 曲・オープニング・おしまい ==================== */
/* はじまりの大地 ④ 形の丘の 曲(自作。2026-12-27 下書き。先生の OK を まつ。11_丘の曲.txt)
   lead メロディー・chord 伴奏・bass 低い 音・drum 太鼓(2026-12-29 アレンジ)。音符は 名前:長さ(8分音符 いくつ分)。-:2 は 休み。A+B は 同時に 鳴らす。コースの M.registerCourse に music: MUSIC として わたす。
   前の 3つの 大地より 高い 音(E6 まで)を 使う。最後の ボスに 勝ったあとの 町は movie「星がともる丘」を 流す(bgmWhen)。 */
const MUSIC = {
  /* オープニング「星がともる丘」 星が1つずつともるように、音がすばやく上へのぼっていく曲 */
  movie: { tempo: 96,
    lead: 'B4:1 E5:1 G#5:1 B5:5 -:2 A5:1 G#5:1 F#5:4 C#5:1 E5:1 A5:1 C#6:5 -:2 B5:1 A5:1 G#5:4 F#5:2 G#5:1 A5:1 B5:2 D#6:2 E6:7 -:1',
    chord: '-:4 B3+E4:4 F#3+D#4:6 -:2 -:3 A3+C#4:5 B3+E4:6 -:2 -:2 B3+F#4:6 G#3+B3+E4:6 -:2',
    bass: 'E2:4 B2:4 B2:8 A2:8 E2:4 G#2:4 B2:8 E2:8',
    drum: '' },
  /* 町「ながれぼしの町」 低い音から高い音へ、大きくとび上がって始まる、ゆったりした夜の曲 */
  town: { tempo: 92,
    lead: 'A4:2 A5:4 F#5:2 G5:3 F#5:1 E5:4 B4:2 G5:4 D5:2 F#5:3 E5:1 D5:3 -:1 B4:2 F#5:4 D5:2 E5:3 D5:1 C#5:3 -:1 B4:2 D5:2 G5:2 B5:2 A5:6 -:2 D5:1 F#5:1 A5:1 F#5:1 D6:4 C#6:3 B5:1 A5:4 B5:3 A5:1 G5:2 D5:2 F#5:6 -:2 G5:2 B5:2 A5:2 G5:2 F#5:3 G5:1 F#5:2 D5:2 E5:2 G5:2 C#5:3 E5:1 D5:6 -:2',
    chord: '-:2 F#3+A3+D4:5 -:1 -:2 B3+E4:5 -:1 -:2 G3+B3+D4:5 -:1 -:2 F#3+A3+D4:5 -:1 -:2 F#3+B3+D4:5 -:1 -:2 A3+E4:5 -:1 -:2 B3+D4:5 -:1 -:2 A3+C#4+E4:6 -:4 A3+D4:4 -:1 A3+C#4:6 -:1 -:1 B3+D4:6 -:1 -:2 A3+D4:6 -:1 B3+E4:6 -:1 -:1 B3+D4:6 -:1 -:1 A3+E4:6 -:1 -:2 F#3+A3+D4:6',
    bass: 'D3:4 A2:4 E2:4 B2:4 G2:4 D3:4 D3:4 A2:4 B2:4 F#2:4 A2:4 E3:4 G2:4 D3:4 A2:4 E2:4 D3:4 A2:4 F#2:4 C#3:4 G2:4 D3:4 D3:4 A2:4 E2:4 B2:4 B2:4 F#2:4 A2:4 E3:4 D3:4 A2:4',
    drum: '' },
  /* 草原「月夜のさんぽ」 短く切った高い音が、きらきら光るようにはずむ曲 */
  field: { tempo: 124,
    lead: 'E5:1 -:1 C#6:1 -:1 A5:1 -:1 E5:2 F#5:3 G#5:1 A5:3 -:1 E5:1 -:1 B5:1 -:1 G#5:1 -:1 E5:2 C#5:3 D5:1 E5:3 -:1 F#5:1 -:1 D6:1 -:1 A5:1 -:1 F#5:2 G#5:3 A5:1 B5:3 -:1 C#6:2 A5:1 B5:1 C#6:2 F#5:2 B5:6 -:2 A5:3 F#5:1 D5:2 F#5:2 G#5:3 E5:1 B4:2 E5:2 A5:2 C#6:2 B5:1 A5:1 E5:2 F#5:6 -:2 D5:1 F#5:1 A5:2 D6:2 C#6:2 B5:1 G#5:1 E5:2 G#5:2 B5:2 A5:1 -:1 E5:1 -:1 C#5:1 -:1 E5:2 A5:6 -:2',
    chord: '-:1 A3+E4:1 -:1 C#4+E4:1 -:1 A3+E4:1 -:2 -:1 F#3+D4:5 -:2 -:1 B3+E4:1 -:1 B3+E4:1 -:1 G#3+E4:1 -:2 -:1 A3+E4:5 -:2 -:1 A3+D4:1 -:1 D4+F#4:1 -:1 A3+D4:1 -:2 -:1 B3+E4:5 -:2 -:1 A3+C#4:1 -:1 A3+C#4:1 -:1 C#4+F#4:1 -:1 A3+C#4:1 -:1 B3+E4:3 B3+G#4:4 -:1 F#3+A3+D4:6 -:1 -:1 G#3+B3+E4:6 -:1 -:1 A3+C#4+E4:6 -:1 -:1 A3+C#4:3 C#4+F#4:4 -:1 A3+D4:1 -:1 A3+D4:1 -:1 D4+F#4:1 -:1 A3+F#4:1 -:1 B3+E4:1 -:1 B3+E4:1 -:1 B3+E4:1 -:1 B3+E4:1 -:1 A3+E4:1 -:1 C#4+E4:1 -:1 A3+E4:1 -:2 -:1 A3+C#4:3 C#4+E4:4',
    bass: 'A2:2 -:2 E2:2 -:2 D3:4 A2:4 E3:2 -:2 B2:2 -:2 A2:4 E2:4 D3:2 -:2 A2:2 -:2 E3:4 B2:4 F#2:2 -:2 C#3:2 -:2 E3:4 E2:4 D3:4 A2:4 E3:4 B2:4 A2:4 E3:4 F#2:4 C#3:4 D3:2 -:2 A2:2 -:2 E3:2 -:2 B2:2 -:2 A2:2 -:2 E2:2 -:2 A2:4 E2:4',
    drum: 'K:4 M:4 K:6 M:2 K:4 M:4 K:6 M:2 K:4 M:4 K:6 M:2 K:4 M:4 K:4 K:2 M:2 K:4 M:4 K:6 M:2 K:4 M:4 K:6 M:2 K:4 M:4 K:6 M:2 K:4 M:4 K:6 M:2' },
  /* ダンジョン「水晶のひびき」 長い音のあとに、高い音が小さく返ってくる、静かな曲 */
  dungeon: { tempo: 80,
    lead: 'F#5:4 -:2 D6:1 -:1 C#5:4 -:2 A#5:1 -:1 D5:4 -:2 B5:1 -:1 E5:3 F#5:1 G5:3 -:1 F#5:2 E5:2 D5:3 -:1 C#5:2 D5:2 E5:3 -:1 D5:2 B4:2 G5:3 -:1 F#5:6 -:2 B5:4 -:2 F#5:1 -:1 A5:4 -:2 E5:1 -:1 G5:4 -:2 D5:1 -:1 F#5:3 E5:1 D5:3 -:1 E5:2 G5:2 B5:3 -:1 D5:2 F#5:2 B5:3 -:1 C#5:2 A#4:2 F#5:3 -:1 B4:6 -:2',
    chord: '-:2 F#3+D4:4 -:2 -:2 F#3+C#4:4 -:2 -:2 G3+D4:4 -:2 -:2 B3+E4:4 -:2 -:2 B3+D4:4 -:2 -:2 A3+E4:4 -:2 -:2 B3+D4:4 -:2 -:2 A#3+C#4:5 -:1 -:4 B3+D4:3 -:1 -:4 A3+C#4:3 -:1 -:4 G3+B3:3 -:1 -:2 A3+D4:4 -:2 -:2 B3+E4:5 -:1 -:2 B3+D4:5 -:1 -:2 A#3+C#4:5 -:1 -:2 F#3+B3:5 -:1',
    bass: 'B2:6 -:2 F#2:6 -:2 G2:6 -:2 E2:6 -:2 B2:4 F#2:4 A2:4 E2:4 G2:6 -:2 F#2:4 C#3:4 B2:6 -:2 A2:6 -:2 G2:6 -:2 D3:6 -:2 E2:6 -:2 B2:6 -:2 F#2:6 -:2 B2:4 F#2:4',
    drum: '' },
  /* 戦闘「流星をおいかけて」 高い所から大きくすべりおりて始まる、かけ足の曲 */
  battle: { tempo: 156,
    lead: 'C#6:3 A5:3 F#5:2 G#5:1 A5:1 B5:1 G#5:1 E5:3 -:1 F#5:3 D5:3 A4:2 C#5:1 E5:1 G#5:1 E5:1 C#5:3 -:1 D5:3 F#5:3 A5:2 B5:1 A5:1 G#5:1 B5:1 E5:3 -:1 A5:2 F#5:1 G#5:1 A5:2 C#6:2 F5:2 G#5:2 C#6:3 -:1 D6:3 C#6:1 A5:2 F#5:2 B5:3 A5:1 G#5:2 E5:2 C#6:2 A5:1 C#6:1 E5:2 A5:2 A5:1 F#5:1 C#5:2 F#5:3 -:1 F#5:1 A5:1 D6:2 C#6:1 A5:1 F#5:2 E5:1 G#5:1 B5:2 A5:1 G#5:1 E5:2 F#5:2 D5:2 B4:2 D5:2 F5:2 C#5:2 F5:2 G#5:2',
    chord: 'A3+C#4+F#4:2 -:1 A3+C#4+F#4:2 -:1 A3+C#4:1 -:1 B3+E4:2 -:1 B3+E4:2 -:1 G#3+B3:1 B3+E4:1 A3+D4:2 -:1 A3+D4:2 -:1 F#3+A3:1 -:1 G#3+C#4:2 -:1 C#4+E4:2 -:1 G#3+C#4:1 C#4+E4:1 A3+D4:2 -:1 D4+F#4:2 -:1 D4+F#4:1 -:1 B3+E4:2 -:1 B3+E4:2 -:1 G#3+B3:1 B3+E4:1 A3+C#4:2 -:1 C#4+F#4:2 -:1 C#4+F#4:1 -:1 G#3+C#4:2 -:1 C#4+F4:2 -:1 G#3+C#4:1 C#4+F4:1 A3+D4+F#4:3 -:1 D4+F#4:3 -:1 B3+E4:3 -:1 B3+E4:3 -:1 A3+C#4+E4:3 -:1 A3+C#4:3 -:1 A3+C#4:3 -:1 C#4+F#4:3 -:1 A3+D4+F#4:3 -:1 A3+F#4:3 -:1 B3+E4:3 -:1 B3+E4:3 -:1 B3+D4:3 -:1 B3+F#4:3 -:1 G#3+C#4:2 -:1 C#4+F4:2 -:1 C#4+F4:1 C#4+F4:1',
    bass: 'F#2:3 F#2:3 C#3:2 E3:3 E3:3 B2:2 D3:3 D3:3 A2:2 C#3:3 C#3:3 G#2:2 D3:3 D3:3 A2:2 E3:3 E3:3 B2:2 F#2:3 F#2:3 C#3:2 C#3:3 C#3:3 G#2:2 D3:2 A2:2 D3:2 A2:2 E3:2 B2:2 E3:2 B2:2 A2:2 E3:2 A2:2 E3:2 F#2:2 C#3:2 F#2:2 C#3:2 D3:2 D3:2 A2:2 D3:2 E3:2 B2:2 E3:2 G#2:2 B2:2 F#2:2 B2:2 D3:2 C#3:3 C#3:3 G#2:2',
    drum: 'K:3 K:3 K:2 K:3 K:3 M:2 K:3 K:3 K:2 K:3 K:3 M:2 K:3 K:3 K:2 K:3 K:3 M:2 K:3 K:3 K:2 K:2 K:2 K:1 K:1 K:1 K:1 K+M+S:2 K:2 K:2 M:2 K:2 K:2 K:1 K:1 M:2 K:2 K:2 K:2 M:2 K:2 K:2 K:1 K:1 M:2 K+M:2 K:2 K:2 M:2 K:2 K:2 K:1 K:1 M:2 K:2 K:2 K:2 M:2 K:3 K:3 K:1 K:1' },
  /* ボス「星をはかる者」 大きな望遠鏡がゆっくり向きを変えるような、重みのある曲 */
  boss: { tempo: 120,
    lead: 'B5:2 E5:4 G5:2 F#5:2 B4:4 D#5:2 G5:2 C5:4 E5:2 D5:2 F#5:2 A5:3 -:1 B5:2 G5:4 D5:2 C6:2 A5:2 E5:3 -:1 B4:2 D#5:2 F#5:2 B5:2 E5:6 -:2 C6:3 B5:1 A5:2 E5:2 B5:3 A5:1 G5:3 -:1 A5:3 G5:1 F#5:2 D5:2 G5:2 B5:2 E5:3 -:1 C5:1 E5:1 G5:2 C6:2 B5:2 A5:1 G5:1 E5:2 C5:2 E5:2 D#5:2 F#5:2 B5:2 A5:2 F#5:2 D#5:2 B4:3 -:1',
    chord: 'G3+B3+E4:6 -:2 F#3+B3+D#4:6 -:2 G3+C4+E4:6 -:2 A3+D4+F#4:6 -:2 G3+B3+D4:6 -:2 A3+C4+E4:6 -:2 F#3+B3+D#4:6 -:2 G3+B3+E4:4 B3+E4+G4:4 A3+C4+E4:3 -:1 C4+E4:3 -:1 G3+B3+D4:3 -:1 B3+D4:3 -:1 A3+D4+F#4:3 -:1 A3+D4:3 -:1 B3+E4:3 -:1 G3+B3+E4:3 -:1 G3+C4+E4:3 -:1 C4+E4:2 G3+E4:2 A3+C4+E4:3 -:1 A3+C4:3 -:1 B3+D#4+F#4:3 -:1 B3+D#4+F#4:3 -:1 F#3+B3+D#4:4 -:1 B3+D#4:3',
    bass: 'E2:6 B2:2 B2:6 F#2:2 C3:6 G2:2 D3:6 A2:2 G2:6 D3:2 A2:6 E2:2 B2:6 F#2:2 E2:4 G2:4 A2:3 A2:1 E3:2 A2:2 G2:3 G2:1 D3:2 G2:2 D3:3 D3:1 A2:2 D3:2 E3:3 E3:1 B2:2 E3:2 C3:3 C3:1 G2:4 A2:3 A2:1 E3:2 A2:2 B2:3 B2:1 F#2:2 B2:2 B2:3 B2:1 F#2:2 B2:2',
    drum: 'K:3 K:1 K:4 K:3 K:1 K:2 M:2 K:3 K:1 K:4 K:3 K:1 K:2 M:2 K:3 K:1 K:4 K:3 K:1 K:2 M:2 K:3 K:1 K:4 K:2 K:2 K:1 K:1 K:1 K:1 K+M+S:2 K:1 K:1 K:2 M:2 K:2 K:1 K:1 K:2 K:2 K:2 K:1 K:1 K:2 M:2 K:2 K:1 K:1 K:2 K:2 K+M+S:2 K:1 K:1 K:2 M:2 K:2 K:1 K:1 K:2 K:2 K:2 K:1 K:1 K:2 M:2 K:3 K:1 K:2 K:1 K:1' }
};

/* はじまりの ムービー(文は intro の 1つ目〜3つ目、題の 下に catch)。house = 道の わきの 家の 絵 */
const opening = { place: 'oka', catch: '形を よく 見れば、かくれた 線が 見えて くる。', house: 'ie4', seiza: ['kame', 'kujira', 'tokei', 'hune'] };
/* おしまい: さいごの ボスに はじめて 勝った あと。もやが 晴れて 屋根が 開き、星座と 流れ星が 見える。文は 丘の広場の さいごの 文と 同じ */
const ending = { boss: 'zukeiboshi', place: 'oka', bgm: 'movie', text: GATHER.done };

M.registerCourse({
  id: 'hj-oka',
  title: '形の丘',
  subtitle: 'はじまりの大地 ④\n角・面積と体積・相似\n円周角・三平方の定理',
  heavy: ['hj-equi', 'hj-box-diag', 'hj-cyl-surface'],      // 計算用紙を 使う、さいごの ボス用の 型。同じ 戦闘で 3問 続けない
  noRepeat: true,                     // 同じ 問題を 2回 続けて 出さない
  furigana: true,                     // 漢字に ふりがなを 付ける(読みの 表は yomi.js)
  glue: true,                         // ふりがなが オフの ときも、数字と 漢字(180度)、文字と「、」「。」を 行の 切れ目で はなさない
  figFit: true,                       // 小さい 画面でも 問題の 図が 切れない ように 縮める(docs/course-format.md)
  yomi: { '書かず': 'かかず', '入る': 'はいる', '印': 'しるし', '調べ': 'しらべ', '道が 開いた': 'みちが ひらいた' },      // yomi.js に 入れると、前の 大地の 読みが 変わる 言葉
  start: { map: 'town', x: 8, y: 9 },
  intro: ['ここは 形の丘。月明かりの 下で 草が 銀色に ゆれ、丘の 上に 天文台が 見える。',
    'でも、うすい もやで 星が 消え、天文台の 屋根も 閉じて しまった。これでは 星見の夜を 始められない。',
    '{n}は ながれぼしの町を 出た。まちがえても、もう一度 いどめば いい。',
    'まずは かどっこの草原へ。(歩く:行きたい場所を タップ)'],
  opening: opening, ending: ending, music: MUSIC, otehon: otehon,
  oto: { kumi: 'hoshizora', vol: { town: 0.246, field: 0.21, dungeon: 0.225, battle: 0.169, boss: 0.197, movie: 0.23 } },      // 楽器の 組(鉄琴・弦・遠い 太鼓・鈴・シンバル)と、曲ごとの 大きさ(node tests/oto.js hakaru で 測って 決めた)
  floorName: '{n}階',                 // 画面の 上の「B1F」を「1階」に
  levelCap: { base: 30, extended: 30, extendFlag: 'boss:zukeiboshi' },      // ほかの 大地と 同じ(上限は のびない)
  zones: { kadokko: { enemies: ['namakemono', 'gachou', 'kounotori'], bg: tsukimino }, hirosa: { enemies: ['mendori', 'maamotto', 'sekirei'], bg: dandanbata } },
  legend: { '.': { tile: 'kusa' }, ',': { tile: 'kusa2' }, '=': { tile: 'michi' }, 'T': { tile: 'ki4', solid: true }, '^': { tile: 'yama4', solid: true },
    h: { tile: 'ie4', solid: true } },      // 草・道・木・山・家も この 大地の 絵(町と 大地で 同じ。空は 上の SORA)
  tiles: tiles, themes: themes,
  maps: maps, dungeons: dungeons, enemies: enemies, otomo: otomo, sprites: sprites, types: types,
  /* 公式の巻物(道具屋で 買い、メニューの「どうぐ」から 読む)。並び順は 記録のことばに 入るので 足すときは 末尾に(5つまで) */
  scrolls: [
    { id: 'kado', name: '角の決まりの巻物', price: 300, lines: ['三角形の 内角の 和は 180°:45° と 60° なら、残りは 75°', 'n角形の 内角の 和は 180° × (n - 2):五角形なら 180° × 3 = 540°', '平行な 線では、同位角と 錯角が 等しい:上が 70° なら、下も 70°'] },
    { id: 'hirosa', name: '面積と体積の巻物', price: 300, lines: ['三角形は 底辺 × 高さ ÷ 2:8 × 5 ÷ 2 = 20', '円の 面積は π × 半径 × 半径:半径 4cm なら 16π cm^2', '錐の 体積は、底面積 × 高さ ÷ 3:12 × 5 ÷ 3 = 20'] },
    { id: 'souji', name: '相似比と面積比の巻物', price: 300, lines: ['相似なら、対応する 辺の 比は どこも 同じ:2 : 3 = 8 : 12', '面積の 比は、相似比を 2乗した 比:2 : 5 なら 4 : 25', 'DE と BC が 平行なら、AD : AB = DE : BC:6 : 8 = 9 : 12'] },
    { id: 'enshuu', name: '円周角の定理の巻物', price: 300, lines: ['円周角は、同じ 弧の 中心角の 半分:中心角が 110° なら 55°', '同じ 弧の 円周角は、どこでも 等しい:1つが 55° なら、ほかも 55°', '直径に 対する 円周角は 90°:片方の 角が 40° なら、もう 片方は 50°'] },
    { id: 'sanheihou', name: '三平方の定理と三角定規の比の巻物', price: 300, lines: ['a^2 + b^2 = c^2。c は 斜辺:4^2 + 5^2 = 41 なので c = √{41}', '45° の 直角三角形は、辺の 比が 1 : 1 : √2:短い 辺が 5 なら 斜辺は 5√2', '30° と 60° なら、比は 1 : √3 : 2:短い 辺が 4 なら、ほかは 4√3 と 8'] }],
  titles: {
    level: [{ lv: 1, name: '月明かりの旅人' }, { lv: 5, name: '星さがしの歩き手' }, { lv: 10, name: '星座を読む旅人' }, { lv: 15, name: '望遠鏡の見はり番' }, { lv: 20, name: '星の地図をかく人' }],
    special: [{ id: 'takaku', name: 'かくれた線を引く人', cond: { boss: 'takakunosuke' } },
      { id: 'utsushie', name: '形を写す名人', cond: { boss: 'nobichidimi' } },
      { id: 'madoka', name: '弧を見つめる目', cond: { boss: 'enshuusai' } },
      { id: 'chokkaku', name: '直角の帆を張る人', cond: { boss: 'sanheita' } },
      { id: 'tenmondai', name: '星と星をつなぐ人', cond: { boss: 'zukeiboshi' } }]
  }
});
})();
