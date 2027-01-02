/* ============================================================
 * コース: はじまりの大地 ② 式の里
 * 前半 = 問題の 型 44個(もじの草原・しすうの草原・いこうの森・れんりつの洞窟・てんかいの塔・ふたつの答えの神殿・もやの大蔵)と お手本 44個。
 * 後半 = 敵の 絵・敵・地図・ダンジョン・曲・オープニング・巻物・称号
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

/* はじまりの大地 ② 式の里  問題の型 その1（14回目）
   もじの草原 4型 と しすうの草原 4型。どれも 草原なので level は 0。
   U と pickUntil は、コースファイルの先頭に ある 前提。拡張子は .txt だが、中身は JavaScript。
   決まり … 画面にも 答えにも 1x、-1x、x^1、x^0 は 出さない。
             x の 前の 数を 答える 空欄に 1、-1、0 は 入らない。指数の 空欄は 2 以上。
             問題の 式の 中の x と -x は、ふつうの 書き方なので 出す（5x + x など）。
   形（符号や 順番）は 先に R.pick で 選び、そのあとで 数を 選ぶ。かたよりを なくす ため。
   どの型も、問題は 自作。 */

/* ==================== もじの草原 ==================== */

/* ---- もじもじウサギ ---- */
types['hj-letter-expr'] = {
  name: '数量を文字式で表す', level: 0,
  gen: function (R) {
    /* 場面は 3つ。k = x の 前の 数、c = そのままの 数。
       0：xこ 買う  1：1こ x円  2：x日 たつ（そのままの 数が 先に 出る） */
    const s = R.pick([0, 1, 2]), it = R.pick(['りんご', 'みかん', 'パン', 'ドーナツ']);
    const k = s === 0 ? 10 * R.int(3, 9) : R.int(2, 9), c = s === 2 ? 10 * R.int(1, 6) : 10 * R.int(10, 15);
    const text = [
      '1こ ' + k + '円の ' + it + 'を xこと、' + c + '円の ジュースを 1つ 買う。合計は 何円か。x の 式で 表せ。',
      '1こ x円の ' + it + 'を ' + k + 'こと、' + c + '円の ジュースを 1つ 買う。合計は 何円か。x の 式で 表せ。',
      'シールが ' + c + 'まい ある。1日に ' + k + 'まいずつ ふえると、x日で 何まいに なるか。x の 式で 表せ。'][s];
    /* 検算：x が 1、2 の ときの 合計を 1つずつ 足して 作り、ふえ方を 見る */
    const total = function (x) { let t = c; for (let i = 0; i < (s === 1 ? k : x); i++) t += s === 1 ? x : k; return t; };
    const each = total(2) - total(1);
    return {
      text: text, form: '□x + □', answers: [String(k), String(c)],
      num: [each, total(1) - each],
      hint: 'まず x が 2 だったら どんな 式に なるかを 考える',
      explain: [(s === 0 ? k + '円が xこ分で ' : s === 1 ? 'x円が ' + k + 'こ分で ' : '1日に ' + k + 'まいで、x日では ') + k + 'x', s === 2 ? 'はじめの ' + c + 'まいを 足して、答えは ' + k + 'x + ' + c : 'ジュースの ' + c + '円を 足して、答えは ' + k + 'x + ' + c],
      mistakes: U.mistakes([String(k), String(c)], [
        { answers: [String(c), String(k)], tag: 'expr-swap', msg: 'x を かける 数が どちらかを 見直そう' },
        { answers: [String(k + c), '0'], tag: 'expr-lump', msg: 'x が 付いた 数と 付いて いない 数を、まとめて 足していないか 見直そう' }])
    };
  }
};

types['hj-letter-eval'] = {
  name: '負の数を代入する', level: 0,
  gen: function (R) {
    /* 形は 4つ。0：3x  1：-3x  2：3x + 5  3：3x - 5。x は いつも 負の数。
       x = -2 で -2x の ときは、2つの 誤答が 同じ 数に なるので 出さない */
    const s = R.pick([0, 1, 1, 2, 3]);     /* -3x の 形を 2倍に して、答えが 負の数ばかりに ならない ように する */
    const v = pickUntil(function () { return [s < 2 ? R.int(2, 9) : R.int(2, 6), R.int(2, 9), R.int(1, 9)]; },
      function (v) { return v[0] * v[1] <= (s < 2 ? 54 : 30) && (s !== 2 || v[0] * v[1] !== v[2]) && (s !== 1 || v[0] * v[1] !== 4); }, [3, 4, 5]);
    const a = s === 1 ? -v[0] : v[0], x = -v[1], b = s === 2 ? v[2] : s === 3 ? -v[2] : 0;
    const tail = b === 0 ? '' : b > 0 ? ' + ' + b : ' - ' + (-b), m = a * x, ans = String(m + b);
    /* 検算：a × x を、x を くり返し 足して 作る */
    let t = b; for (let i = 0; i < Math.abs(a); i++) t += a > 0 ? x : -x;
    return {
      text: 'x = ' + x + ' の とき、つぎの 式の 値を 求めよ。', expr: a + 'x' + tail, form: '□', answers: [ans],
      num: [t],
      hint: a + 'x は ' + a + ' × x の こと。x の 所に、かっこを 付けた (' + x + ') を 入れる',
      explain: [a + 'x は ' + a + ' × x なので ' + a + ' × (' + x + ')' + tail, b === 0 ? a + ' × (' + x + ') = ' + ans + ' なので、答えは ' + ans : m + tail + ' = ' + ans + ' なので、答えは ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(-m + b)], tag: 'neg-mul-sign', msg: 'x に 入れた 数の 符号を 見直そう' },
        { answers: [String(a + x + b)], tag: 'mul-as-add', msg: a + 'x は、' + a + ' と x の かけ算か たし算かを 見直そう' }])
    };
  }
};

/* ---- まとめヒツジ ---- */
types['hj-letter-collect'] = {
  name: '同じ文字をまとめる', level: 0,
  gen: function (R) {
    /* 形は 4つ。0：3x + 5x  1：3x - 5x  2：-3x + 5x  3：-3x - 5x。
       前の 数が 1 の ときは x と 書く。答えが 0、x、-x に なる 組は 出さない */
    const s = R.pick([0, 1, 2, 3]), L = [];
    for (let i = 1; i <= 9; i++) for (let j = 1; j <= 9; j++) {
      const p = s < 2 ? i : -i, q = s % 2 === 0 ? j : -j;
      if (Math.abs(p + q) > 1 && i + j <= 14) L.push([p, q]);
    }
    const v = R.pick(L), p = v[0], q = v[1], i = Math.abs(p), j = Math.abs(q), n = p + q, ans = String(n), sg = n < 0 ? -1 : 1;
    const w = function (c) { return (c === 1 ? '' : c === -1 ? '-' : c) + 'x'; };
    const wrong = p * q > 0 ? Math.abs(i - j) : i + j;     /* 大きさを 足すか 引くかが 逆の とき */
    return {
      text: 'つぎの 式を まとめよ。', expr: w(p) + (q > 0 ? ' + ' : ' - ') + w(j), form: '□x', answers: [ans],
      num: [(p * 10 + q * 10) / 10],
      hint: 'x を 1つの まとまりと 見て、x の 前の 数だけを 計算する',
      explain: [p === -1 ? '-x の 前の 数は -1 と 考える' : i === 1 || j === 1 ? 'x は「1つ分の x」。前の 数は 1 と 考える' : 'x の 前の 数だけを 計算する', p + (q > 0 ? ' + ' : ' - ') + j + ' = ' + n + ' なので、答えは ' + n + 'x'],
      mistakes: U.mistakes([ans], [
        { answers: [String(-n)], tag: 'neg-sign', msg: '答えの 符号が どちらに なるか 見直そう' }]
        .concat(wrong === 0 ? [] : [{ answers: [String(sg * wrong)], tag: 'neg-size-op', msg: 'x の 前の 数を、足すか 引くか 見直そう' }]))
    };
  }
};

/* ---- ぶんぱいバチ ---- */
types['hj-letter-dist'] = {
  name: '分配法則', level: 0,
  gen: function (R) {
    /* 形は 6つ。前の 数が 正の ものを 4つ、負の ものを 2つ 入れて、2：1 に する。かっこの 中の 符号は 半分ずつ */
    const s = R.pick([[1, 1], [1, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
    const v = pickUntil(function () { return [R.int(2, 6), R.int(1, 5), R.int(1, 9)]; },
      function (v) { return v[0] * v[1] <= 20 && v[0] * v[2] <= 36; }, [3, 2, 5]);
    const k = s[0] * v[0], p = v[1], q = s[1] * v[2], a = k * p, b = k * q;
    const P = (p === 1 ? '' : p) + 'x', S = function (n) { return n < 0 ? ' - ' + (-n) : ' + ' + n; };
    const f = function (x) { return k * (p * x + q); };     /* 検算：x に 0 と 1 を 入れた 値から、a と b を 求める */
    return {
      text: 'かっこを 外すと、つぎの ように なる。a と b の 値を 求めよ。', expr: k + '(' + P + S(q) + ') = ax + b', form: 'a = □、b = □', answers: [String(a), String(b)],
      num: [f(1) - f(0), f(0)],
      hint: 'かっこの 前の ' + k + ' を、中の 2つの 両方に かける',
      explain: ['前は ' + k + ' × ' + P + ' = ' + a + 'x', '後ろは ' + k + ' × ' + (q < 0 ? '(' + q + ')' : q) + ' = ' + b, a + 'x' + S(b) + ' なので、a = ' + a + '、b = ' + b],
      mistakes: U.mistakes([String(a), String(b)], [
        { answers: [String(a), String(q)], tag: 'dist-forget', msg: 'かっこの 中の 後ろの 数にも かけたか 見直そう' },
        k > 0
          ? { answers: [String(k + p), String(b)], tag: 'coef-add', msg: 'x の 前の 数を、足していないか 見直そう' }
          : { answers: [String(a), String(-b)], tag: 'neg-mul-sign', msg: '後ろの 数の 符号を 見直そう' }])
    };
  }
};

/* ==================== しすうの草原 ==================== */

/* ---- しすうツバメ ---- */
types['hj-mono-mul'] = {
  name: '単項式のかけ算', level: 0,
  gen: function (R) {
    /* 符号は 4つから 選ぶ（- なしが 半分、前だけ、後ろだけ）。指数が 1 の ときは x と 書く。
       2x^2 × 2x^2 は、指数を かけても 前の 数を 足しても 正解と 同じに なるので 出さない */
    const s = R.pick([[1, 1], [1, 1], [-1, 1], [1, -1]]);
    const v = pickUntil(function () { return [R.int(1, 9), R.int(1, 5), R.int(1, 9), R.int(1, 5)]; },
      function (v) { return v[0] * v[2] >= 2 && v[0] * v[2] <= 36 && v[1] + v[3] <= 8 && !(v[0] === 2 && v[2] === 2 && v[1] === 2 && v[3] === 2); }, [3, 2, 4, 3]);
    const p = s[0] * v[0], m = v[1], q = s[1] * v[2], n = v[3], a = p * q, k = m + n;
    const w = function (c, e) { return (c === 1 ? '' : c === -1 ? '-' : c) + 'x' + (e === 1 ? '' : '^' + e); };
    const f = function (x) { return p * Math.pow(x, m) * q * Math.pow(x, n); };     /* 検算：x に 1 と 2 を 入れて くらべる */
    return {
      text: '計算すると、つぎの ように なる。a と k の 値を 求めよ。', expr: w(p, m) + ' × ' + (q < 0 ? '(' + w(q, n) + ')' : w(q, n)) + ' = ax^{k}', form: 'a = □、k = □', answers: [String(a), String(k)],
      num: [f(1), Math.log2(f(2) / f(1))],
      hint: '数は 数どうしで かける。x は、全部で いくつ かけて いるかを 数える',
      explain: ['数どうしは ' + p + ' × ' + (q < 0 ? '(' + q + ')' : q) + ' = ' + a, 'x は ' + m + 'つと ' + n + 'つで、' + m + ' + ' + n + ' = ' + k + 'つ', '答えは a = ' + a + '、k = ' + k],
      mistakes: U.mistakes([String(a), String(k)], [
        { answers: [String(a), String(m * n)], tag: 'exp-mul', msg: 'x を いくつ かけて いるか、並べて 数えよう' }]
        .concat(p + q === 0 ? [] : [{ answers: [String(p + q), String(k)], tag: 'coef-add', msg: 'x の 前の 数を、足していないか 見直そう' }])
        .concat(a < 0 ? [{ answers: [String(-a), String(k)], tag: 'neg-mul-sign', msg: 'マイナスが いくつ あるか 数えて、符号を 見直そう' }] : []))
    };
  }
};

types['hj-mono-pow'] = {
  name: '単項式の累乗', level: 0,
  gen: function (R) {
    /* [外の 指数, 符号] を 先に 選ぶ。2乗と 3乗は 2：1、- なしと - ありも 2：1 */
    const s = R.pick([[2, 1], [2, 1], [2, 1], [2, 1], [2, -1], [2, -1], [3, 1], [3, 1], [3, -1]]), n = s[0];
    const p = s[1] * (n === 2 ? R.int(2, 6) : R.int(2, 3)), m = n === 2 ? R.int(1, 4) : R.int(1, 3);
    const a = n === 2 ? p * p : p * p * p, k = m * n, X = 'x' + (m === 1 ? '' : '^' + m), W = p + X, B = p < 0 ? '(' + p + ')' : String(p);
    const f = function (x) { let t = 1; for (let i = 0; i < n; i++) t *= p * Math.pow(x, m); return t; };
    return {
      text: '計算すると、つぎの ように なる。a と k の 値を 求めよ。', expr: '(' + W + ')^' + n + ' = ax^{k}', form: 'a = □、k = □', answers: [String(a), String(k)],
      num: [f(1), Math.log2(f(2) / f(1))],
      hint: 'かっこの 中の 全部を ' + n + 'つ かける。数にも x にも かかる',
      explain: ['数は ' + B + '^' + n + ' = ' + a, m === 1 ? 'x は ' + n + 'つ かけるので x^' + n : X + ' を ' + n + 'つ かけるので、x は ' + m + ' × ' + n + ' = ' + k + 'つ', '答えは a = ' + a + '、k = ' + k],
      mistakes: U.mistakes([String(a), String(k)], [
        { answers: [String(p), String(k)], tag: 'coef-pow-forget', msg: 'x の 前の 数も ' + n + '乗したか 見直そう' },
        { answers: [String(a), String(m + n)], tag: 'exp-add', msg: X + ' を いくつ かけるかを、並べて 数えよう' },
        p < 0
          ? { answers: [String(-a), String(k)], tag: 'neg-mul-sign', msg: 'マイナスを いくつ かけるか 数えて、符号を 見直そう' }
          : { answers: [String(p * n), String(k)], tag: 'sq-double', msg: n + '乗を ' + n + '倍と まちがえていないか 見直そう' }])
    };
  }
};

/* ---- わりわりキツツキ ---- */
types['hj-mono-div'] = {
  name: '単項式のわり算', level: 0,
  gen: function (R) {
    /* 答えの a と k を 先に 決めて、わられる 式を 作る。k は 2 以上（x^1 と x^0 は 出さない） */
    const s = R.pick([[1, 1], [1, 1], [-1, 1], [1, -1]]);
    const v = pickUntil(function () { return [R.int(2, 9), R.int(1, 9), R.int(2, 5), R.int(1, 4)]; },
      function (v) { return v[0] * v[1] <= 54; }, [4, 3, 3, 2]);
    const q = s[1] * v[1], n = v[3], p = s[0] * v[0] * v[1], m = v[2] + n, a = s[0] * s[1] * v[0], k = v[2];
    const w = function (c, e) { return (c === 1 ? '' : c === -1 ? '-' : c) + 'x' + (e === 1 ? '' : '^' + e); };
    const f = function (x) { return p * Math.pow(x, m) / (q * Math.pow(x, n)); };
    return {
      text: '計算すると、つぎの ように なる。a と k の 値を 求めよ。', expr: w(p, m) + ' ÷ ' + (q < 0 ? '(' + w(q, n) + ')' : w(q, n)) + ' = ax^{k}', form: 'a = □、k = □', answers: [String(a), String(k)],
      num: [f(1), Math.log2(f(2) / f(1))],
      hint: '数は 数どうしで わる。x は、約分して いくつ 残るかを 数える',
      explain: ['数どうしは ' + p + ' ÷ ' + (q < 0 ? '(' + q + ')' : q) + ' = ' + a, 'x は ' + m + 'つから ' + n + 'つ へって、' + m + ' - ' + n + ' = ' + k + 'つ', '答えは a = ' + a + '、k = ' + k],
      mistakes: U.mistakes([String(a), String(k)], [
        { answers: [String(a), String(m + n)], tag: 'exp-add', msg: 'わり算の あと、x が いくつ 残るかを 数えよう' },
        { answers: [String(p - q), String(k)], tag: 'coef-sub', msg: 'x の 前の 数を、引いていないか 見直そう' }]
        .concat(a < 0 ? [{ answers: [String(-a), String(k)], tag: 'neg-mul-sign', msg: 'マイナスが いくつ あるか 数えて、符号を 見直そう' }]
          : m % n === 0 && n > 1 ? [{ answers: [String(a), String(m / n)], tag: 'exp-div', msg: '指数どうしを わっていないか 見直そう' }] : []))
    };
  }
};

/* ---- かっこはずシカ ---- */
types['hj-minus-paren'] = {
  name: 'かっこの前のマイナス', level: 0,
  gen: function (R) {
    /* 形は 5つ。0：3x + 4  1：3x - 4  2：-3x + 4  3：-3x - 4  4：4 - 3x（順番が 逆） */
    const s = R.pick([0, 1, 2, 3, 4]), i = R.int(2, 9), j = R.int(1, 9);
    const p = s < 2 ? i : -i, q = s === 1 || s === 3 ? -j : j, a = -p, b = -q;
    const S = function (n) { return n < 0 ? ' - ' + (-n) : ' + ' + n; }, W = s === 4 ? j + ' - ' + i + 'x' : p + 'x' + S(q);
    const f = function (x) { return 0 - (p * x + q); };     /* 検算：0 から かっこの 中を ひく */
    return {
      text: 'かっこを 外すと、つぎの ように なる。a と b の 値を 求めよ。', expr: '-(' + W + ') = ax + b', form: 'a = □、b = □', answers: [String(a), String(b)],
      num: [f(1) - f(0), f(0)],
      hint: '前の - は、かっこの 中の 全部に -1 を かける しるし',
      explain: ['-1 を かけるので、中の 符号が 全部 変わる', p + 'x は ' + a + 'x、' + (q > 0 ? '+' : '') + q + ' は ' + (b > 0 ? '+' : '') + b + ' に なる', '答えは a = ' + a + '、b = ' + b],
      mistakes: U.mistakes([String(a), String(b)], [
        s === 4
          ? { answers: [String(p), String(b)], tag: 'minus-half', msg: 'かっこの 中の 後ろの 符号も 変えたか 見直そう' }
          : { answers: [String(a), String(q)], tag: 'minus-half', msg: 'かっこの 中の 後ろの 符号も 変えたか 見直そう' },
        { answers: [String(p), String(q)], tag: 'minus-drop', msg: 'かっこの 前の - を わすれていないか 見直そう' }])
    };
  }
};

/* はじまりの大地 ② 式の里  問題の型 その2（15回目）
   いこうの森 7型。1階の 3型は level 1、2階の 2型は 2、ボス用の 2型は 3。
   U と pickUntil は、コースファイルの先頭に ある 前提。拡張子は .txt だが、中身は JavaScript。
   決まり … 方程式の 答え x は、先に 0 でない 整数で 決めて、そこから 式を 作る。
             画面にも 答えにも 1x、-1x、0x は 出さない。前の 数が 1、-1 の ときは x、-x と 書く。
             a を 答える 空欄に 1、-1、0 は 入らない。
             答えは 整数なので、「分数」の キーは 出さない。打てない 分数の 誤答も 入れない。
   符号、たし算と ひき算、x が ある 側は 先に 選び、そのあとで 数を 選ぶ。かたよりを なくす ため。
   どの型も、問題は 自作。 */

/* ==================== いこうの森 1階 ==================== */

/* ---- いこうオオカミ（eq-move は 2階） ---- */
types['hj-eq-add'] = {
  name: 'x + a = b を解く', level: 1,
  gen: function (R) {
    /* 形は 4つ。x + 7 = 3、x - 7 = 3、3 = x + 7、3 = x - 7。
       右側が 0 だと 2つの 誤答が 同じに なるので 出さない */
    const plus = R.chance(0.5), left = R.chance(0.55), sx = R.pick([1, -1]);
    const v = pickUntil(function () { return [sx * R.int(1, 9), R.int(1, 9)]; },
      function (v) { return v[0] + (plus ? v[1] : -v[1]) !== 0; }, [sx * 4, 7]);
    const x = v[0], a = v[1], b = plus ? x + a : x - a, ans = String(x);
    const W = 'x' + (plus ? ' + ' : ' - ') + a, K = b + (plus ? ' - ' : ' + ') + a;
    /* 検算：もとの 式の x に、-20 から 順に 数を 入れて、合う 数を さがす */
    let f = null; for (let i = -20; i <= 20; i++) if (i + (plus ? a : -a) === b) f = i;
    return {
      text: 'つぎの 方程式を 解け。', expr: left ? W + ' = ' + b : b + ' = ' + W, form: 'x = □', answers: [ans],
      num: [f],
      hint: 'x だけを 残すには、両方に 何を すれば よいかを 考える',
      explain: [(plus ? '両方から ' + a + ' を ひくと ' : '両方に ' + a + ' を 足すと ') + 'x = ' + K, K + ' = ' + ans + ' なので、答えは x = ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(plus ? b + a : b - a)], tag: 'move-sign', msg: '両方から ひくのか、両方に 足すのかを 見直そう' },
        { answers: [String(-x)], tag: 'neg-sign', msg: '答えの 符号が どちらに なるか 見直そう' }])
    };
  }
};

/* ---- つりあいタヌキ ---- */
types['hj-eq-mul'] = {
  name: 'ax = b を解く', level: 1,
  gen: function (R) {
    /* 符号は x の 前の 数と 答えで 別々に 選ぶ。形は 3x = 12 と 12 = 3x。
       8問に 1問は -x = 5 の 形（x の 前の 数が -1）。eq-frac1 の とちゅうで 出るので、先に 練習する。
       2x = 4 と -2x = -4 は、ひいた ときの 誤答が 正解や もう1つの 誤答と 同じに なるので 出さない */
    const one = R.chance(0.125), sa = R.pick([1, -1]), sx = R.pick([1, -1]), left = R.chance(0.55);
    const v = one ? [-1, sx * R.int(2, 9)] : pickUntil(function () { return [sa * R.int(2, 9), sx * R.int(2, 9)]; },
      function (v) { return Math.abs(v[0] * v[1]) <= 54 && !(Math.abs(v[0]) === 2 && v[1] === 2); }, [sa * 3, sx * 4]);
    const a = v[0], x = v[1], b = a * x, ans = String(x), A = a < 0 ? '(' + a + ')' : String(a), W = (one ? '-' : a) + 'x';
    let f = null; for (let i = -20; i <= 20; i++) if (a * i === b) f = i;     /* 検算：合う 数を さがす */
    return {
      text: 'つぎの 方程式を 解け。', expr: left ? W + ' = ' + b : b + ' = ' + W, form: 'x = □', answers: [ans],
      num: [f],
      hint: W + ' は ' + a + ' × x の こと。x だけに するには、両方を 何で われば よいかを 考える',
      explain: ['両方を ' + a + ' で わると x = ' + b + ' ÷ ' + A, b + ' ÷ ' + A + ' = ' + ans + ' なので、答えは x = ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(-x)], tag: 'neg-mul-sign', msg: 'わり算の 符号を 見直そう' }]
        .concat(one ? [] : [{ answers: [String(b - a)], tag: 'mul-as-add', msg: a + 'x は、' + a + ' と x の かけ算か たし算かを 見直そう' }]))
    };
  }
};

types['hj-eq-frac1'] = {
  name: '分数の係数を消す', level: 1,
  gen: function (R) {
    /* 分数は 分子が 1 の ものを 4割と 少し、2 以上の ものを 残り。答えは 分母の 倍数に して 整数に する */
    const F = R.chance(0.42) ? R.pick([[1, 2], [1, 3], [1, 4], [1, 5]]) : R.pick([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6]]);
    const p = F[0], q = F[1], s = R.chance(0.55) ? 1 : -1, sx = R.pick([1, -1]), left = R.chance(0.55);
    const t = sx * pickUntil(function () { return R.int(1, 6); }, function (t) { return p * q * t <= 60; }, 2);
    const x = q * t, b = s * p * t, m = b * q, c = s * p, ans = String(x);
    const W = (s < 0 ? '-' : '') + '{' + p + '/' + q + '}x', P = (c === 1 ? '' : c === -1 ? '-' : c) + 'x';
    let f = null; for (let i = -40; i <= 40; i++) if (s * p * i === b * q) f = i;     /* 検算：合う 数を さがす */
    return {
      text: 'つぎの 方程式を 解け。', expr: left ? W + ' = ' + b : b + ' = ' + W, form: 'x = □', answers: [ans],
      num: [f],
      hint: '分母を 消すには、両方に 何を かければ よいかを 考える',
      explain: ['両方に ' + q + ' を かけると ' + P + ' = ' + m].concat(c === 1 ? ['だから、答えは x = ' + ans] : c === -1 ? ['両方に -1 を かけて、答えは x = ' + ans] : ['両方を ' + c + ' で わって、答えは x = ' + ans]),
      mistakes: U.mistakes([ans], [
        { answers: [String(b / c)], tag: 'eq-right-forget', msg: '右と 左の 両方に、同じ 数を かけたか 見直そう' }]
        .concat(p > 1 ? [{ answers: [String(m)], tag: 'eq-div-forget', msg: '分母を 消した あと、x の 前の 数で わったか 見直そう' }] : [])
        .concat(s < 0 || p === 1 ? [{ answers: [String(-x)], tag: 'neg-sign', msg: '答えの 符号が どちらに なるか 見直そう' }] : []))
    };
  }
};

/* ==================== いこうの森 2階 ==================== */

/* ---- いこうオオカミ ---- */
types['hj-eq-move'] = {
  name: '移項の1手', level: 2,
  gen: function (R) {
    /* px = qx + d の x の 項を 左に 集めて ax = d に する。解 x は 整数に なる ように d を 作る。
       右側は「2x + 9」と「9 + 2x」を 半分ずつ。q の 符号、a の 符号、d の 符号も 先に 選ぶ */
    const sq = R.pick([1, -1]), sa = R.chance(0.55) ? 1 : -1, sd = R.pick([1, -1]), first = R.chance(0.5);
    const v = pickUntil(function () { return [sa * R.int(2, 9), sq * R.int(1, 9), R.int(1, 9)]; },
      function (v) { const p = v[0] + v[1]; return p !== 0 && Math.abs(p) <= 9 && Math.abs(v[0]) * v[2] <= 40; }, [sa * 3, sq * 5, 3]);
    const a = v[0], q = v[1], p = a + q, d = sd * Math.abs(a) * v[2], x = d / a, ans = String(a);
    const w = function (c) { return (c === 1 ? '' : c === -1 ? '-' : c) + 'x'; };
    const S = function (n, t) { return (n < 0 ? ' - ' : ' + ') + t; }, Q = w(Math.abs(q));
    return {
      text: 'x の 項を 左に 集めると、ax = ' + d + ' と なる。a の 値を 求めよ。', expr: w(p) + ' = ' + (first ? w(q) + S(d, Math.abs(d)) : d + S(q, Q)), form: 'a = □', answers: [ans],
      num: [(p * x - q * x) / x],     /* 検算：解 x を 入れて、左から 右の x の 項を ひいた 大きさを x で わる */
      hint: '右の ' + w(q) + ' を 消すには、両方に 何を すれば よいかを 考える',
      explain: [q > 0 ? '両方から ' + Q + ' を ひくと、左は ' + w(p) + ' - ' + Q : '両方に ' + Q + ' を 足すと、左は ' + w(p) + ' + ' + Q, '左は ' + a + 'x に なるので、答えは a = ' + ans],
      mistakes: U.mistakes([ans], (p + q === 0 ? [] : [
        { answers: [String(p + q)], tag: 'move-sign', msg: '= を こえて 動かした x の 項の 符号を 見直そう' }]).concat([
        { answers: [String(-a)], tag: 'sub-order', msg: 'どちらから どちらを ひくのかを 見直そう' }]))
    };
  }
};

/* ---- へんけいカメレオン ---- */
types['hj-formula-y'] = {
  name: 'y = の形に直す', level: 2,
  gen: function (R) {
    /* cx + y = d を y = ax + b に する。形は 2x + y = 6、y + 2x = 6 と、左右を 入れかえた もの */
    const sc = R.pick([1, -1]), sd = R.pick([1, -1]), xf = R.chance(0.5), left = R.chance(0.55);
    const c = sc * R.int(2, 9), d = sd * R.int(1, 12), a = -c, C = Math.abs(c) + 'x';
    const W = xf ? c + 'x + y' : 'y' + (c < 0 ? ' - ' : ' + ') + C, T = a + 'x' + (d < 0 ? ' - ' : ' + ') + Math.abs(d);
    const f = function (x) { return d - c * x; };     /* 検算：x に 0 と 1 を 入れた ときの y から、a と b を 求める */
    return {
      text: 'つぎの 式を y = ax + b の 形に する。a と b の 値を 求めよ。', expr: left ? W + ' = ' + d : d + ' = ' + W, form: 'a = □、b = □', answers: [String(a), String(d)],
      num: [f(1) - f(0), f(0)],
      hint: 'y だけを 残すには、' + c + 'x を どう すれば よいかを 考える',
      explain: [(c > 0 ? '両方から ' + C + ' を ひくと ' : '両方に ' + C + ' を 足すと ') + 'y = ' + d + (c > 0 ? ' - ' : ' + ') + C, 'x の 項を 前に 書くと y = ' + T, '答えは a = ' + a + '、b = ' + d],
      mistakes: U.mistakes([String(a), String(d)], [
        { answers: [String(c), String(d)], tag: 'move-sign', msg: '= を こえて 動かした x の 項の 符号を 見直そう' },
        { answers: [String(a), String(-d)], tag: 'move-extra', msg: '動かして いない 数の 符号まで 変えて いないか 見直そう' }])
    };
  }
};

types['hj-eq-move-pick'] = {
  name: '正しく移項した式を選ぶ', level: 2,
  gen: function (R) {
    /* px + s = qx + t（解 x は 整数）。正しいのは px - qx = t - s。ほかの 3つは、符号を 変え忘れた もの */
    const v = pickUntil(function () { const p = R.int(2, 9), q = R.pick([1, -1]) * R.int(2, 8), s = R.pick([1, -1]) * R.int(1, 9), x = R.pick([1, -1]) * R.int(1, 6); return [p, q, s, (p - q) * x + s, x]; },
      function (v) { return v[0] !== Math.abs(v[1]) && v[3] !== 0 && Math.abs(v[3]) <= 20 && Math.abs(v[3]) !== Math.abs(v[2]) && v[1] * v[4] !== v[2]; }, [5, 2, -3, 9, 4]);
    const p = v[0], q = v[1], s = v[2], t = v[3], x = v[4];
    const S = function (n, z) { return (n < 0 ? ' - ' : ' + ') + Math.abs(n) + (z || ''); }, E = function (a, b) { return p + 'x' + S(a * q, 'x') + ' = ' + t + S(b * s); };
    const L = [[-1, -1], [1, -1], [-1, 1], [1, 1]], D = [null, ['move-sign-x', '= を こえて 動かした x の 項の 符号を 見直そう'], ['move-sign', '= を こえて 動かした 数の 符号を 見直そう'], ['move-sign-both', '= を こえると、符号は どう なるかを 見直そう']];
    return {
      text: 'x の 項を 左に、数を 右に 集める。正しい 式は どれか。', expr: p + 'x' + S(s) + ' = ' + q + 'x' + S(t),
      choices: L.map(function (l, i) { return i === 0 ? { text: E(l[0], l[1]), ok: true } : { text: E(l[0], l[1]), tag: D[i][0], msg: D[i][1] }; }), cols: 1,
      verify: function () { return p * x + s === q * x + t && L.every(function (l, i) { return (p * x + l[0] * q * x === t + l[1] * s) === (i === 0); }); },     /* 検算：もとの 式の 解を 入れて、左と 右が 同じに なる 式は 1つだけ */
      hint: '= を こえて 動かした 項は、+ が - に、- が + に 変わる',
      explain: ['右の ' + q + 'x を 左へ 動かすと' + S(-q, 'x') + '、左の' + S(s) + ' を 右へ 動かすと' + S(-s), '答えは ' + E(-1, -1)]
    };
  }
};

/* ==================== いこうの森 ボス（森の飛脚イコウベエ） ==================== */

types['hj-eq-full'] = {
  name: '両辺にxのある1次方程式', level: 3,
  gen: function (R) {
    /* ax + b = cx + d。n = a - c を 先に 決める（n は 0、1、-1 に しない。わる 1手を かならず 入れる ため）。
       o は 書く 順番。0：5x - 4 = 2x + 8  1：-4 + 5x = 2x + 8  2：5x - 4 = 8 + 2x */
    const sn = R.chance(0.55) ? 1 : -1, sx = R.pick([1, -1]), sb = R.pick([1, -1]), sc = R.pick([1, -1]), o = R.pick([0, 0, 0, 0, 0, 1, 1, 2, 2]);
    const v = pickUntil(function () { return [sn * R.int(2, 9), sc * R.int(1, 7), sb * R.int(1, 12), sx * R.int(1, 9)]; },
      function (v) {
        const a = v[0] + v[1], d = v[0] * v[3] + v[2];
        return a !== 0 && Math.abs(a) <= 9 && d !== 0 && Math.abs(d) <= 20 && Math.abs(v[0] * v[3]) <= 36;
      }, [sn * 3, sc * 4, sb * 5, sx * 4]);
    const n = v[0], c = v[1], b = v[2], x = v[3], a = n + c, e = n * x, d = e + b, ans = String(x);
    const w = function (k) { return (k === 1 ? '' : k === -1 ? '-' : k) + 'x'; };
    const S = function (k) { return (k < 0 ? ' - ' : ' + ') + Math.abs(k); }, X = function (k) { return (k < 0 ? ' - ' : ' + ') + w(Math.abs(k)); };
    let f = null; for (let i = -30; i <= 30; i++) if (a * i + b === c * i + d) f = i;     /* 検算：もとの 式に 合う 数を さがす */
    /* 誤答は、整数に なる ものだけを 上から 3つまで 入れる */
    const M = [];
    const put = function (k, tag, msg) { if (k === Math.round(k) && k !== x && !M.some(function (m) { return m.answers[0] === String(k); }) && M.length < 3) M.push({ answers: [String(k)], tag: tag, msg: msg }); };
    put((d + b) / n, 'move-sign', '= を こえて 動かした 数の 符号を 見直そう');
    if (a + c !== 0) put((d - b) / (a + c) + 0, 'move-sign-x', '= を こえて 動かした x の 項の 符号を 見直そう');
    put(e, 'eq-div-forget', 'さいごに、x の 前の 数で わったか 見直そう');
    put(-x, 'neg-sign', 'わり算の 符号を 見直そう');
    return {
      text: 'つぎの 方程式を 解け。', expr: (o === 1 ? b + X(a) : w(a) + S(b)) + ' = ' + (o === 2 ? d + X(c) : w(c) + S(d)), form: 'x = □', answers: [ans],
      num: [f],
      hint: 'x の 項は 左に、数は 右に 集める',
      explain: ['x の 項を 左に、数を 右に 集めると ' + w(a) + X(-c) + ' = ' + d + S(-b), '左と 右を まとめると ' + n + 'x = ' + e, '両方を ' + n + ' で わって、答えは x = ' + ans],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-eq-frac2'] = {
  name: '分数の入った1次方程式', level: 3,
  gen: function (R) {
    /* 形は 5つ。0：{x/2} + {x/3} = 5  1：{x/2} - {x/5} = 3  2：{x/2} = {x/5} + 3
       3：5 = {x/2} + {x/3}  4：3 = {x/2} - {x/5}
       分母を 消した あとの x の 前の 数 n は 2 以上か -2 以下（わる 1手を かならず 入れる ため） */
    const s = R.pick([0, 0, 0, 1, 1, 2, 2, 3, 3, 4]), g = s === 0 || s === 3 ? 1 : -1, sx = R.pick([1, -1]);
    const gcd = function (y, z) { return z ? gcd(z, y % z) : y; };
    /* L = [分子, 分母, 分子, 分母, 答え]。分子は 1 か 2（2 の ときは {2x/3} と 書く） */
    const L = [];
    for (let q = 2; q <= 6; q++) for (let r = 2; r <= 6; r++) for (let i = 1; i <= 2; i++) for (let j = 1; j <= 2; j++) {
      const m = q * r / gcd(q, r), n = i * m / q + g * j * m / r;
      if (q === r || i + j > 3 || gcd(i, q) > 1 || gcd(j, r) > 1 || Math.abs(n) < 2) continue;
      for (let x = 2; x <= 30; x++) if (n * x % m === 0 && Math.abs(n * x / m) <= 12 && Math.abs(n * x) <= 100) L.push([i, q, j, r, x]);
    }
    const v = R.pick(L), i = v[0], q = v[1], j = v[2], r = v[3], x = sx * v[4], m = q * r / gcd(q, r);
    const u = i * m / q, z = j * m / r, n = u + g * z, k = n * x / m, e = k * m, ans = String(x);
    const w = function (c) { return (c === 1 ? '' : c === -1 ? '-' : c) + 'x'; };
    const A = '{' + w(i) + '/' + q + '}', B = '{' + w(j) + '/' + r + '}', O = g > 0 ? ' + ' : ' - ', S = function (c) { return (c < 0 ? ' - ' : ' + ') + Math.abs(c); };
    let f = null; for (let y = -40; y <= 40; y++) if (Math.abs(i * y / q + g * j * y / r - k) < 1e-9) f = y;     /* 検算：もとの 式に 合う 数を さがす */
    const M = [];
    const put = function (c, tag, msg) { if (c === Math.round(c) && c !== x && !M.some(function (t) { return t.answers[0] === String(c); }) && M.length < 3) M.push({ answers: [String(c)], tag: tag, msg: msg }); };
    put(k / n, 'eq-right-forget', '分数で ない 数にも、同じ 数を かけたか 見直そう');
    if (g > 0) put(k * (q + r) / (i + j), 'frac-add-both', '分母どうしを 足していないか 見直そう');
    put(e, 'eq-div-forget', 'さいごに、x の 前の 数で わったか 見直そう');
    put(-x, 'neg-sign', '答えの 符号が どちらに なるか 見直そう');
    return {
      text: 'つぎの 方程式を 解け。', expr: s < 2 ? A + O + B + ' = ' + k : s === 2 ? A + ' = ' + B + S(k) : k + ' = ' + A + O + B, form: 'x = □', answers: [ans],
      num: [f],
      hint: 'さいしょに、両方に 同じ 数を かけて 分母を 消す',
      explain: ['両方に ' + m + ' を かけると ' + (s < 2 ? w(u) + O + w(z) + ' = ' + e : s === 2 ? w(u) + ' = ' + w(z) + S(e) : e + ' = ' + w(u) + O + w(z)), (s === 2 ? 'x の 項を 左に 集めると ' : 'x の 項を まとめると ') + n + 'x = ' + e, '両方を ' + n + ' で わって、答えは x = ' + ans],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* はじまりの大地 ② 式の里  問題の型 その3（16回目）
   れんりつの洞窟 7型。1階の 2型は level 1、2階の 2型は 2、ボス用の 3型は 3。
   U と pickUntil は、コースファイルの先頭に ある 前提。拡張子は .txt だが、中身は JavaScript。
   決まり … x と y は、先に 0 でない ちがう 整数で 決めて、そこから 式を 作る。
             画面にも 答えにも 1x、-1x、0x、1y、-1y、0y は 出さない。前の 数が 1、-1 の ときは x、-x と 書く。
             x や y の 前の 数を 答える 空欄に 1、-1、0 は 入らない。
             答えは 整数なので、「分数」の キーは 出さない。打てない 分数の 誤答も 入れない。
   2つの 式を ならべる ときは、expr の 中で「、」で 区切る。
   符号や、消す 文字は 先に 選び、そのあとで 数を 選ぶ。かたよりを なくす ため。
   どの型も、問題は 自作。 */

/* ==================== れんりつの洞窟 1階 ==================== */

/* ---- けしけしゴムシ ---- */
types['hj-sys-add'] = {
  name: '2式を足して文字を消す', level: 1,
  gen: function (R) {
    /* 1つの 文字の 前の 数は r と -r。もう 1つの 文字の 前の 数 p、q を 足して a に する。
       zy が 真なら y が 消え、偽なら x が 消える。2 と 2 の 組は、足しても かけても 4 なので 出さない */
    const zy = R.chance(0.5), up = R.chance(0.5) ? 1 : -1, sa = R.chance(0.55) ? 1 : -1;
    const v = pickUntil(function () { return [R.int(-4, 7), R.int(-4, 7), R.int(1, 5), R.pick([1, -1]) * R.int(1, 5), R.pick([1, -1]) * R.int(1, 5)]; },
      function (v) {
        const n = v[0] + v[1], c = v[0] * v[3] + up * v[2] * v[4], d = v[1] * v[3] - up * v[2] * v[4];
        return v[0] !== 0 && v[1] !== 0 && n * sa >= 2 && v[3] !== v[4] && c !== 0 && d !== 0 && Math.abs(c) <= 30 && Math.abs(d) <= 30 && !(v[0] === 2 && v[1] === 2);
      }, sa > 0 ? [3, 2, 2, 3, -1] : [-4, 1, 2, 3, -1]);
    const p = v[0], q = v[1], r = up * v[2], s = v[3], t = v[4], a = p + q, c = p * s + r * t, d = q * s - r * t, L = zy ? 'x' : 'y', Z = zy ? 'y' : 'x', ans = String(a);
    const w = function (k, z) { return (k === 1 ? '' : k === -1 ? '-' : k) + z; };
    const E = function (i, j, k) { return w(i, 'x') + (j < 0 ? ' - ' : ' + ') + w(Math.abs(j), 'y') + ' = ' + k; };
    const M = [];
    const put = function (k, tag, msg) { if (k !== 0 && k !== a && !M.some(function (m) { return m.answers[0] === String(k); })) M.push({ answers: [String(k)], tag: tag, msg: msg }); };
    put(p - q, 'sys-sub', '足すのか ひくのかを 見直そう');
    put(p * q, 'coef-mul', L + ' の 前の 数を、かけて いないか 見直そう');
    return {
      text: '2つの 式を 足すと ' + Z + ' が 消えて、a' + L + ' = ' + (c + d) + ' と なる。a の 値を 求めよ。', expr: (zy ? E(p, r, c) : E(r, p, c)) + '、' + (zy ? E(q, -r, d) : E(-r, q, d)), form: 'a = □', answers: [ans],
      num: [(c + d) / s],     /* 検算：先に 決めた 文字の 値で、右どうしの 合計を わる */
      hint: Z + ' の 項は 足すと 0 に なる。' + L + ' の 前の 数だけを 見る',
      explain: [L + ' の 前の 数を 足すと ' + p + (q < 0 ? ' + (' + q + ')' : ' + ' + q) + ' = ' + a, '左は ' + a + L + ' に なるので、答えは a = ' + ans],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-sys-which'] = {
  name: '足すか、ひくかを選ぶ', level: 1,
  gen: function (R) {
    /* 消える 文字の 前の 数は、符号が 同じ（ひく）か 逆（足す）。もう 片方の 文字は、足しても ひいても 消えない。vx … x が 消える。su … 足す */
    const vx = R.chance(0.5), su = R.chance(0.5);
    const v = pickUntil(function () { return [R.int(1, 6), R.pick([1, -1]) * R.int(1, 6), R.pick([1, -1]) * R.int(1, 6), R.int(1, 5), R.int(1, 5), R.chance(0.7) ? 1 : -1]; }, function (v) { return Math.abs(v[1]) !== Math.abs(v[2]) && v[0] !== Math.abs(v[1]) && v[0] !== Math.abs(v[2]) && v[3] !== v[4]; }, [2, 3, 1, 4, 2, 1]);
    const k = v[5] * v[0], k2 = su ? -k : k, A = vx ? [k, v[1]] : [v[1], k], B = vx ? [k2, v[2]] : [v[2], k2];
    const W = function (c) { return (Math.abs(c) === 1 ? '' : Math.abs(c)); }, F = function (a) { return (a[0] < 0 ? '-' : '') + W(a[0]) + 'x' + (a[1] < 0 ? ' - ' : ' + ') + W(a[1]) + 'y = ' + (a[0] * v[3] + a[1] * v[4]); };
    const T = ['足すと x が 消える', '足すと y が 消える', 'ひくと x が 消える', 'ひくと y が 消える'], w = (su ? 0 : 2) + (vx ? 0 : 1), z = vx ? 'x' : 'y';
    return {
      text: '文字を 1つ 消したい。正しいのは どれか。', expr: F(A) + '、' + F(B),
      choices: T.map(function (t, i) { return i === w ? { text: t, ok: true } : i % 2 === w % 2 ? { text: t, tag: 'sys-op', msg: '前の 数が 同じ ときと、符号だけ ちがう ときで、どう 変わるか 見直そう' } : { text: t, tag: 'sys-letter', msg: '前の 数の 大きさが 同じ 文字は どちらかを 見直そう' }; }), cols: 1,
      verify: function () { return [A[0] + B[0], A[1] + B[1], A[0] - B[0], A[1] - B[1]].every(function (n, i) { return (n === 0) === (i === w); }); },     /* 検算：足した ときと ひいた ときの 前の 数を 全部 計算して、0 に なるのは 1つだけ */
      hint: '前の 数の 大きさが 同じ 文字を さがす。つぎに 符号を くらべる',
      explain: [z + ' の 前の 数は ' + k + ' と ' + k2 + '。' + (su ? '符号だけ ちがう' : '符号も 同じ'), (su ? '足すと 0 に なる' : 'ひくと 0 に なる') + 'ので、答えは「' + T[w] + '」']
    };
  }
};

/* ---- ふたごヤマネコ ---- */
types['hj-sys-scale'] = {
  name: '両辺を何倍かして係数をそろえる', level: 1,
  gen: function (R) {
    /* px + qy = c の 両方を k倍する。ay を 聞く ものと ax を 聞く ものを 半分ずつ */
    const sy = R.chance(0.5), sa = R.pick([1, -1]), sc = R.pick([1, -1]);
    const v = pickUntil(function () { return [R.int(1, 5), sa * R.int(1, 7), sc * R.int(1, 12), R.int(2, 5), R.pick([1, -1])]; },
      function (v) { return Math.abs(v[2] * v[3]) <= 50; }, [1, sa * 2, sc * 5, 3, 1]);
    const k = v[3], c = v[2], p = sy ? v[0] : v[1], q = sy ? v[1] : v[4] * v[0], m = v[1], a = k * m, b = k * c, X = k * p, Y = k * q;
    const w = function (n, z) { return (n === 1 ? '' : n === -1 ? '-' : n) + z; };
    const T = function (n) { return (n < 0 ? ' - ' : ' + ') + w(Math.abs(n), 'y'); };
    const f = function (x, y) { let t = 0; for (let i = 0; i < k; i++) t += p * x + q * y; return t; };     /* 検算：左を k こ 足して、1 と 0 を 入れる */
    return {
      text: '両方を ' + k + '倍すると、' + (sy ? X + 'x + ay' : 'ax' + T(Y)) + ' = b と なる。a と b の 値を 求めよ。', expr: w(p, 'x') + T(q) + ' = ' + c, form: 'a = □、b = □', answers: [String(a), String(b)],
      num: [sy ? f(0, 1) : f(1, 0), b / k * k],
      hint: '左の 全部と 右に、同じ ' + k + ' を かける',
      explain: ['左は ' + w(m, sy ? 'y' : 'x') + ' × ' + k + ' = ' + a + (sy ? 'y' : 'x'), '右は ' + c + ' × ' + k + ' = ' + b, '答えは a = ' + a + '、b = ' + b],
      mistakes: U.mistakes([String(a), String(b)], [
        { answers: [String(a), String(c)], tag: 'eq-right-forget', msg: '右にも ' + k + ' を かけたか 見直そう' },
        { answers: [String(m), String(b)], tag: 'scale-part', msg: '左の 項の 全部に ' + k + ' を かけたか 見直そう' }])
    };
  }
};

/* ==================== れんりつの洞窟 2階（だいにゅうワニ） ==================== */

types['hj-sys-subst'] = {
  name: '代入して文字を1つにする', level: 2,
  gen: function (R) {
    /* px + qy = c に y = mx を 入れて ax = c に する。yx が 偽なら、x と y の 役が 入れかわる */
    const yx = R.chance(0.55), sa = R.chance(0.55) ? 1 : -1, sm = R.chance(0.55) ? 1 : -1, sq = R.chance(0.55) ? 1 : -1;
    const v = pickUntil(function () { return [R.pick([1, -1]) * R.int(1, 7), sq * R.int(1, 4), sm * R.int(2, 4), R.pick([1, -1]) * R.int(1, 5)]; },
      function (v) { const a = v[0] + v[1] * v[2]; return a * sa >= 2 && Math.abs(a) <= 12 && Math.abs(a * v[3]) <= 40; }, sa > 0 ? (sq === sm ? [3, sq * 2, sm * 2, 2] : [7, sq, sm * 2, 2]) : (sq === sm ? [-7, sq, sm * 2, 2] : [-3, sq * 2, sm * 2, 2]));
    const p = v[0], q = v[1], m = v[2], a = p + q * m, c = a * v[3], L = yx ? 'x' : 'y', Z = yx ? 'y' : 'x', ans = String(a);
    const w = function (k, z) { return (k === 1 ? '' : k === -1 ? '-' : k) + z; };
    const S = function (k) { return k < 0 ? ' - ' : ' + '; }, i = yx ? p : q, j = yx ? q : p;
    const K = (q === 1 ? '' : q === -1 ? '-1 × ' : q + ' × ') + (m < 0 && q !== 1 ? '(' + m + L + ')' : m + L);
    const M = [];
    const put = function (k, tag, msg) { if (k !== 0 && k !== a && !M.some(function (t) { return t.answers[0] === String(k); })) M.push({ answers: [String(k)], tag: tag, msg: msg }); };
    put(p + q, 'subst-no-mul', Z + ' の 前の 数を、' + m + L + ' に かけたか 見直そう');
    put(q * m, 'subst-no-add', 'はじめから ある ' + L + ' の 項を わすれていないか 見直そう');
    return {
      text: Z + ' = ' + m + L + ' を つぎの 式に 代入すると、a' + L + ' = ' + c + ' と なる。a の 値を 求めよ。', expr: w(i, 'x') + S(j) + w(Math.abs(j), 'y') + ' = ' + c, form: 'a = □', answers: [ans],
      num: [c / v[3]],     /* 検算：先に 決めた 文字の 値で わる */
      hint: Z + ' を ' + m + L + ' に 入れかえて、' + L + ' だけの 式に する',
      explain: [q === 1 ? Z + ' は ' + m + L + ' と 同じ' : w(q, Z) + ' は ' + K + ' = ' + (q * m) + L, w(p, L) + S(q * m) + Math.abs(q * m) + L + ' = ' + a + L + ' なので、答えは a = ' + ans],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-sys-back'] = {
  name: '片方の値からもう片方を求める', level: 2,
  gen: function (R) {
    /* px + y = c に x の 値を 入れて y を 求める。kx が 偽なら、y の 値を 入れて x を 求める。
       求める 文字の 前の 数は いつも 1（書かない）。1手で 終わらせる ため */
    const kx = R.chance(0.55), sp = R.pick([1, -1]), sg = R.chance(0.6) ? 1 : -1, sy = R.pick([1, -1]);
    const v = pickUntil(function () { return [sp * R.int(2, 6), sg * R.int(1, 6), sy * R.int(1, 9)]; },
      function (v) { const c = v[0] * v[1] + v[2]; return v[1] !== v[2] && c !== 0 && Math.abs(v[0] * v[1]) <= 24 && Math.abs(c) <= 30; }, [sp * 3, sg * 2, sy * 5]);
    const p = v[0], g = v[1], y = v[2], e = p * g, c = e + y, L = kx ? 'x' : 'y', Z = kx ? 'y' : 'x', ans = String(y);
    const S = function (k) { return k < 0 ? ' - ' : ' + '; }, W = kx ? p + 'x + y' : 'x' + S(p) + Math.abs(p) + 'y';
    let f = null; for (let i = -60; i <= 60; i++) if (e + i === c) f = i;     /* 検算：式に 合う 数を さがす */
    const M = [];
    const put = function (k, tag, msg) { if (k !== y && !M.some(function (t) { return t.answers[0] === String(k); })) M.push({ answers: [String(k)], tag: tag, msg: msg }); };
    put(c + e, 'move-sign', '= を こえて 動かした 数の 符号を 見直そう');
    put(c - (p + g), 'mul-as-add', p + L + ' は、' + p + ' と ' + L + ' の かけ算か たし算かを 見直そう');
    return {
      text: L + ' = ' + g + ' の とき、つぎの 式に 合う ' + Z + ' の 値を 求めよ。', expr: W + ' = ' + c, form: Z + ' = □', answers: [ans],
      num: [f],
      hint: L + ' の 所に ' + (g < 0 ? '(' + g + ')' : g) + ' を 入れてから、' + Z + ' だけを 残す',
      explain: [p + L + ' は ' + p + ' × ' + (g < 0 ? '(' + g + ')' : g) + ' = ' + e + ' なので、' + (kx ? e + ' + y' : 'x' + S(e) + Math.abs(e)) + ' = ' + c, Z + ' = ' + c + (e < 0 ? ' + ' : ' - ') + Math.abs(e) + ' = ' + ans + ' なので、答えは ' + Z + ' = ' + ans],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-sys-check'] = {
  name: '両方の式に合う組を選ぶ', level: 2,
  gen: function (R) {
    /* ax + by = m、cx + dy = n。正しい 組 1つ、1つ目だけに 合う 組、2つ目だけに 合う 組、x と y を 入れかえた 組 */
    const at = function (e, x, y) { return e[0] * x + e[1] * y; };
    const v = pickUntil(function () { const e = [1, R.int(1, 3)], f = [R.int(1, 3), R.pick([-1, -1, 1, -2])], x = R.int(1, 6), y = R.int(1, 6), P = [], Q = []; for (let i = 0; i <= 9; i++) for (let j = 0; j <= 9; j++) { const a = at(e, i, j) === at(e, x, y), b = at(f, i, j) === at(f, x, y); if (i !== j && a && !b && !(i === y && j === x)) P.push([i, j]); if (i !== j && b && !a && !(i === y && j === x)) Q.push([i, j]); } return [e, f, [x, y], P, Q]; },
      function (v) { const e = v[0], f = v[1], s = v[2]; return s[0] !== s[1] && e[0] * f[1] - e[1] * f[0] !== 0 && v[3].length > 0 && v[4].length > 0 && !(at(e, s[1], s[0]) === at(e, s[0], s[1]) && at(f, s[1], s[0]) === at(f, s[0], s[1])); }, [[1, 2], [1, -1], [3, 2], [[5, 1], [1, 3]], [[4, 3], [2, 1]]]);
    const e = v[0], f = v[1], s = v[2], L = [s, R.pick(v[3]), R.pick(v[4]), [s[1], s[0]]];
    const W = function (c) { return Math.abs(c) === 1 ? '' : Math.abs(c); }, F = function (a) { return W(a[0]) + 'x' + (a[1] < 0 ? ' - ' : ' + ') + W(a[1]) + 'y = ' + at(a, s[0], s[1]); }, T = function (p) { return 'x = ' + p[0] + '、y = ' + p[1]; };
    const D = [null, ['sys-first-only', '2つ目の 式にも 入れて 確かめよう'], ['sys-second-only', '1つ目の 式にも 入れて 確かめよう'], ['sys-swap', 'x と y を 逆に 入れて いないか 見直そう']];
    const G = function (a) { const n = a[1] * s[1]; return (a[0] === 1 ? '' : a[0] + ' × ') + s[0] + (a[1] < 0 ? ' - ' : ' + ') + (W(a[1]) ? W(a[1]) + ' × ' : '') + s[1] + ' = ' + at(a, s[0], s[1]); };
    return {
      text: 'つぎの 2つの 式の 両方に 合う x と y の 組は どれか。', expr: F(e) + '、' + F(f),
      choices: L.map(function (p, i) { return i === 0 ? { text: T(p), ok: true } : { text: T(p), tag: D[i][0], msg: D[i][1] }; }), cols: 1,
      verify: function () { const d = e[0] * f[1] - e[1] * f[0], m = at(e, s[0], s[1]), n = at(f, s[0], s[1]); return L.every(function (p, i) { return (p[0] * d === m * f[1] - e[1] * n && p[1] * d === e[0] * n - m * f[0]) === (i === 0); }); },     /* 検算：連立方程式を 計算で 解いて くらべる */
      hint: '組を 1つずつ 入れて、2つの 式が 両方 正しく なるかを 見る',
      explain: ['1つ目は ' + G(e) + '、2つ目は ' + G(f), '両方 正しいので、答えは ' + T(s)]
    };
  }
};

/* ==================== れんりつの洞窟 ボス（洞窟の双子レンとリツ） ==================== */

types['hj-sys-addsub'] = {
  name: '足すだけで解ける連立方程式', level: 3,
  gen: function (R) {
    /* s = 0：x + y = 7、x - y = 1 の 形  1：y が 消える（前の 数が 色いろ）  2：x が 消える。
       上の 式の 消える 文字が + か - かは 半分ずつ */
    const s = R.pick([0, 0, 1, 1, 2]), up = R.pick([1, -1]), g = R.pick([[1, 1], [1, 1], [1, 1], [1, -1], [-1, 1], [-1, -1]]), zy = s < 2;
    const v = pickUntil(function () { return [s === 0 ? 1 : R.int(1, 4), s === 0 ? 1 : R.int(1, 4), s === 0 ? 1 : R.int(1, 3), g[0] * R.int(1, 8), g[1] * R.int(1, 8)]; },
      function (v) {
        const f = zy ? v[3] : v[4], h = zy ? v[4] : v[3], c = v[0] * f + up * v[2] * h, d = v[1] * f - up * v[2] * h;
        return v[3] !== v[4] && c !== 0 && d !== 0 && Math.abs(c) <= 20 && Math.abs(d) <= 20 && (s === 0 || v[0] + v[1] + v[2] > 3);
      }, s === 0 ? [1, 1, 1, g[0] * 5, g[1] * 2] : [2, 1, 1, g[0] * 3, g[1] * 2]);
    /* f = 先に 求まる 文字の 値、h = 消える 文字の 値 */
    const p = v[0], q = v[1], r = up * v[2], x = v[3], y = v[4], f = zy ? x : y, h = zy ? y : x, n = p + q, c = p * f + r * h, d = q * f - r * h;
    const L = zy ? 'x' : 'y', Z = zy ? 'y' : 'x';
    const w = function (k, z) { return (k === 1 ? '' : k === -1 ? '-' : k) + z; };
    const E = function (i, j, k) { return w(i, 'x') + (j < 0 ? ' - ' : ' + ') + w(Math.abs(j), 'y') + ' = ' + k; };
    const A = zy ? E(p, r, c) : E(r, p, c), B = zy ? E(q, -r, d) : E(-r, q, d);
    /* 消える 文字が + の 式に もどす。i は 先に 求めた 文字の 前の 数、k は 右の 数 */
    const i = up > 0 ? p : q, k = up > 0 ? c : d, z = v[2], F = up > 0 ? A : B, e = i * f;
    let u = null; for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) if (zy ? p * a + r * b === c && q * a - r * b === d : r * a + p * b === c && -r * a + q * b === d) u = [a, b];     /* 検算：2つの 式の 両方に 合う 組を さがす */
    const ans = [String(x), String(y)], M = [];
    const put = function (fi, hi, tag, msg) {
      const a = zy ? fi : hi, b = zy ? hi : fi;
      if (a === Math.round(a) && b === Math.round(b) && Math.abs(a) < 100 && Math.abs(b) < 100 && !(a === x && b === y) && !M.some(function (t) { return t.answers[0] === String(a) && t.answers[1] === String(b); })) M.push({ answers: [String(a), String(b)], tag: tag, msg: msg });
    };
    put(n * f, (k - i * n * f) / z, 'eq-div-forget', '足してから、' + L + ' の 前の 数で わったか 見直そう');
    put(f, (k + e) / z, 'move-sign', 'もとの 式に 入れた あと、動かした 数の 符号を 見直そう');
    put(h, f, 'sys-swap', 'どちらが x で どちらが y かを 見直そう');
    return {
      text: 'つぎの 連立方程式を 解け。', expr: A + '、' + B, form: 'x = □、y = □', answers: ans,
      num: u,
      hint: '2つの 式を 足すと、' + Z + ' が 消える',
      explain: ['2つの 式を 足すと ' + n + L + ' = ' + (c + d) + '、' + L + ' = ' + f, F + ' に 入れると ' + (zy ? e + ' + ' + w(z, 'y') : w(z, 'x') + (e < 0 ? ' - ' : ' + ') + Math.abs(e)) + ' = ' + k + '、' + Z + ' = ' + h, '答えは x = ' + x + '、y = ' + y],
      mistakes: U.mistakes(ans, M)
    };
  }
};

types['hj-sys-scaled'] = {
  name: '片方を何倍かして解く連立方程式', level: 3,
  gen: function (R) {
    /* 1つの 式を k倍して、文字 Z の 前の 数を そろえる。zy が 真なら Z は y。
       op = 1 は 足して 消す、-1 は ひいて 消す。sf が 真なら、何倍かする 式を 上に 書く。
       何倍か する 式：pL + uZ = c、もう 片方：qL + wZ = d（w は ku か -ku） */
    const zy = R.chance(0.55), op = zy ? (R.chance(0.85) ? 1 : -1) : -1, sf = R.chance(0.5), g = R.pick([[1, 1], [1, 1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
    const v = pickUntil(function () { return [zy ? R.int(1, 4) : R.pick([1, -1]) * R.int(1, 4), zy ? R.int(1, 5) : R.pick([1, -1]) * R.int(1, 5), zy ? R.pick([1, -1]) * R.int(1, 2) : R.int(1, 2), R.int(2, 4), g[0] * R.int(1, 6), g[1] * R.int(1, 6)]; },
      function (v) {
        const f = zy ? v[4] : v[5], h = zy ? v[5] : v[4], n = v[3] * v[0] + op * v[1], c = v[0] * f + v[2] * h, d = v[1] * f - op * v[3] * v[2] * h;
        return v[4] !== v[5] && Math.abs(v[0]) !== Math.abs(v[1]) && Math.abs(n) >= 2 && Math.abs(n) <= 14 && Math.abs(v[2] * v[3]) <= 6 && c !== 0 && d !== 0 && Math.abs(c) <= 20 && Math.abs(d) <= 24;
      }, [3, 1, 1, 2, g[0] * 3, g[1] * 2]);
    const p = v[0], q = v[1], u = v[2], k = v[3], x = v[4], y = v[5], t = -op * k * u, f = zy ? x : y, h = zy ? y : x, c = p * f + u * h, d = q * f + t * h;
    const L = zy ? 'x' : 'y', Z = zy ? 'y' : 'x', T = sf ? '上' : '下', O = sf ? '下' : '上';
    const w = function (m, z) { return (m === 1 ? '' : m === -1 ? '-' : m) + z; };
    const E = function (i, j, m) { return w(i, 'x') + (j < 0 ? ' - ' : ' + ') + w(Math.abs(j), 'y') + ' = ' + m; };
    const G = function (l, z, m) { return zy ? E(l, z, m) : E(z, l, m); };
    /* ひく ときは、前の 数が 正に なる 順で ひく */
    const n0 = k * p + op * q, N = n0 < 0 ? -n0 : n0, V = n0 < 0 ? -(k * c + op * d) : k * c + op * d;
    const D = op > 0 ? O + 'の 式と 足すと ' : n0 > 0 ? O + 'の 式を ひくと ' : O + 'の 式から ひくと ';
    const S1 = G(p, u, c), S2 = G(q, t, d), e = p * f, F = zy ? e + (u < 0 ? ' - ' : ' + ') + w(Math.abs(u), 'y') : w(u, 'x') + (e < 0 ? ' - ' : ' + ') + Math.abs(e);
    let r = null; for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) if (zy ? p * a + u * b === c && q * a + t * b === d : u * a + p * b === c && t * a + q * b === d) r = [a, b];     /* 検算：2つの 式の 両方に 合う 組を さがす */
    const ans = [String(x), String(y)], M = [];
    const put = function (fi, hi, tag, msg) {
      const a = zy ? fi : hi, b = zy ? hi : fi;
      if (a === Math.round(a) && b === Math.round(b) && Math.abs(a) < 100 && Math.abs(b) < 100 && !(a === x && b === y) && !M.some(function (m) { return m.answers[0] === String(a) && m.answers[1] === String(b); })) M.push({ answers: [String(a), String(b)], tag: tag, msg: msg });
    };
    const X = (c + op * d) / n0 + 0, W = N * f;
    put(X, (c - p * X) / u + 0, 'eq-right-forget', '何倍か した とき、右にも かけたか 見直そう');
    put(W, (c - p * W) / u + 0, 'eq-div-forget', '1つの 文字に した あと、前の 数で わったか 見直そう');
    put(h, f, 'sys-swap', 'どちらが x で どちらが y かを 見直そう');
    return {
      text: 'つぎの 連立方程式を 解け。', expr: sf ? S1 + '、' + S2 : S2 + '、' + S1, form: 'x = □、y = □', answers: ans,
      num: r,
      hint: Z + ' の 前の 数を そろえるには、どちらを 何倍 すれば よいかを 考える',
      explain: [T + 'の 式を ' + k + '倍すると ' + G(k * p, k * u, k * c), D + N + L + ' = ' + V + '、' + L + ' = ' + f, T + 'の 式に 入れると ' + F + ' = ' + c + '。答えは x = ' + x + '、y = ' + y],
      mistakes: U.mistakes(ans, M)
    };
  }
};

types['hj-sys-subst-full'] = {
  name: '代入法で解く連立方程式', level: 3,
  gen: function (R) {
    /* Z = mL + t を pL + qZ = c に 入れる。zy が 真なら Z は y。n = p + qm は 0、1、-1 に しない */
    const zy = R.chance(0.55), sm = R.chance(0.55) ? 1 : -1, sq = R.chance(0.57) ? 1 : -1, first = R.chance(0.55), g = R.pick([[1, 1], [1, 1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
    const v = pickUntil(function () { return [R.int(1, 5), sq * R.int(1, 2), sm * R.int(1, 3), g[0] * R.int(1, 7), g[1] * R.int(1, 7)]; },
      function (v) {
        const f = zy ? v[3] : v[4], h = zy ? v[4] : v[3], t = h - v[2] * f, n = v[0] + v[1] * v[2], c = v[0] * f + v[1] * h;
        return v[3] !== v[4] && t !== 0 && Math.abs(t) <= 9 && Math.abs(n) >= 2 && c !== 0 && Math.abs(c) <= 24;
      }, [3, 1, 1, g[0] * 2, g[1] * 4]);
    const p = v[0], q = v[1], m = v[2], x = v[3], y = v[4], f = zy ? x : y, h = zy ? y : x, t = h - m * f, n = p + q * m, c = p * f + q * h;
    const L = zy ? 'x' : 'y', Z = zy ? 'y' : 'x';
    const w = function (k, z) { return (k === 1 ? '' : k === -1 ? '-' : k) + z; }, S = function (k) { return k < 0 ? ' - ' : ' + '; };
    const H = w(m, L) + S(t) + Math.abs(t), A = Z + ' = ' + H, B = zy ? w(p, 'x') + S(q) + w(Math.abs(q), 'y') + ' = ' + c : w(q, 'x') + S(p) + w(p, 'y') + ' = ' + c;
    const Q = Math.abs(q) === 1 ? '' : Math.abs(q), I = zy ? w(p, 'x') + S(q) + Q + '(' + H + ') = ' + c : (q < 0 ? '-' : '') + Q + '(' + H + ') + ' + w(p, 'y') + ' = ' + c;
    const V = c - q * t, C = m * f;
    let r = null; for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) if (zy ? b === m * a + t && p * a + q * b === c : a === m * b + t && q * a + p * b === c) r = [a, b];     /* 検算：2つの 式の 両方に 合う 組を さがす */
    const ans = [String(x), String(y)], M = [];
    const put = function (fi, hi, tag, msg) {
      const a = zy ? fi : hi, b = zy ? hi : fi;
      if (a === Math.round(a) && b === Math.round(b) && Math.abs(a) < 100 && Math.abs(b) < 100 && !(a === x && b === y) && !M.some(function (k) { return k.answers[0] === String(a) && k.answers[1] === String(b); })) M.push({ answers: [String(a), String(b)], tag: tag, msg: msg });
    };
    const X = (c + q * t) / n + 0;
    put(X, m * X + t, 'move-sign', '= を こえて 動かした 数の 符号を 見直そう');
    put(V, m * V + t, 'eq-div-forget', L + ' の 前の 数で わったか 見直そう');
    put(h, f, 'sys-swap', 'どちらが x で どちらが y かを 見直そう');
    return {
      text: 'つぎの 連立方程式を 解け。', expr: first ? A + '、' + B : B + '、' + A, form: 'x = □、y = □', answers: ans,
      num: r,
      hint: Z + ' の 所に、' + H + ' を かっこを 付けて 入れる',
      explain: ['代入すると ' + I, 'まとめると ' + n + L + ' = ' + V + '、' + L + ' = ' + f, Z + ' = ' + C + S(t) + Math.abs(t) + ' = ' + h + '。答えは x = ' + x + '、y = ' + y],
      mistakes: U.mistakes(ans, M)
    };
  }
};

/* はじまりの大地 ② 式の里  問題の型 その4（16回目）
   てんかいの塔 7型。1階の 2型は level 1、2階の 3型は 2、ボス用の 2型は 3。
   U と pickUntil は、コースファイルの先頭に ある 前提。拡張子は .txt だが、中身は JavaScript。
   決まり … 画面にも 答えにも 1x、-1x、0x、x^1 は 出さない。x の 前の 数が 1、-1 の ときは x、-x と 書く。
             x や x^2 の 前の 数を 答える 空欄に 1、-1、0 は 入らない。
             順番が 自由な 2つの 答えは unordered: [[0, 1]] を 付ける。2つの 数は、いつも ちがう 数。
             答えは 整数なので、「分数」の キーは 出さない。
   符号の 組は 先に 選び、そのあとで 数を 選ぶ。かたよりを なくす ため。
   どの型も、問題は 自作。 */

/* ==================== てんかいの塔 1階（てんかいクジャク） ==================== */

types['hj-expand-mid'] = {
  name: '(x+a)(x+b) の x の係数', level: 1,
  gen: function (R) {
    /* (x + p)(x + q)。p と q の 大きさは ちがう 数（同じ 大きさは hj-expand-sq と hj-expand-diff で 出す）。
       a = p + q が 1、-1、0 に なる 組は 出さない */
    const g = R.pick([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    const v = pickUntil(function () { return [g[0] * R.int(1, 9), g[1] * R.int(1, 9)]; },
      function (v) { return Math.abs(v[0]) !== Math.abs(v[1]) && Math.abs(v[0] + v[1]) > 1; }, [g[0] * 3, g[1] * 5]);
    const p = v[0], q = v[1], a = p + q, c = p * q, ans = String(a), same = p * q > 0;
    const S = function (n) { return (n < 0 ? ' - ' : ' + ') + Math.abs(n); }, B = function (n) { return n < 0 ? '(' + n + ')' : String(n); };
    const f = function (x) { return (x + p) * (x + q); };     /* 検算：x に 1 と -1 を 入れた 値の 差は、x の 前の 数の 2倍 */
    return {
      text: 'かっこを 外すと、つぎの ように なる。a の 値を 求めよ。', expr: '(x' + S(p) + ')(x' + S(q) + ') = x^2 + ax' + S(c), form: 'a = □', answers: [ans],
      num: [(f(1) - f(-1)) / 2],
      hint: 'まん中の x の 項は 2つ できる。それを まとめる',
      explain: ['まん中の 2つは ' + p + ' × x と ' + q + ' × x', p + ' + ' + B(q) + ' = ' + a + ' なので、答えは a = ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(c)], tag: 'mid-mul', msg: 'x の 前の 数は、足すのか かけるのかを 見直そう' },
        same ? { answers: [String(Math.abs(p) > Math.abs(q) ? p - q : q - p)], tag: 'mid-sub', msg: '2つの 項を、足すのか ひくのかを 見直そう' }
          : { answers: [String(-a)], tag: 'neg-sign', msg: '答えの 符号が どちらに なるか 見直そう' }].filter(function (m) { return Number(m.answers[0]) !== a; }))
    };
  }
};

types['hj-expand-sq'] = {
  name: '2乗の展開', level: 1,
  gen: function (R) {
    /* (x + p)^2。p は ±1 から ±12 まで。2 の 2乗と 2倍は 同じ 4 なので、その 誤答は 入れない */
    const p = R.pick([1, -1]) * R.int(1, 12), a = 2 * p, b = p * p, k = Math.abs(p);
    const S = (p < 0 ? ' - ' : ' + ') + k, B = p < 0 ? '(' + p + ')' : String(p);
    const f = function (x) { return (x + p) * (x + p); };
    return {
      text: 'かっこを 外すと、つぎの ように なる。a と b の 値を 求めよ。', expr: '(x' + S + ')^2 = x^2 + ax + b', form: 'a = □、b = □', answers: [String(a), String(b)],
      num: [(f(1) - f(-1)) / 2, f(0)],
      hint: '同じ かっこを 2つ かける。まん中の x の 項は 2つ できる',
      explain: ['まん中は ' + p + ' × x が 2つで ' + a + 'x', 'さいごは ' + B + ' × ' + B + ' = ' + b, '答えは a = ' + a + '、b = ' + b],
      mistakes: U.mistakes([String(a), String(b)], [
        { answers: [String(p), String(b)], tag: 'sq-mid-half', msg: 'まん中の x の 項が いくつ できるか 見直そう' },
        { answers: ['0', String(b)], tag: 'sq-mid-forget', msg: 'まん中の x の 項を わすれていないか 見直そう' }]
        .concat(p < 0 ? [{ answers: [String(a), String(-b)], tag: 'neg-mul-sign', msg: 'さいごの 数の 符号を 見直そう' }]
          : p === 2 ? [] : [{ answers: [String(a), String(2 * p)], tag: 'sq-double', msg: '2乗を 2倍と まちがえていないか 見直そう' }]))
    };
  }
};

types['hj-expand-blank'] = {
  name: 'かっこの中の数を求める', level: 1,
  gen: function (R) {
    /* (x + p)(x + a) = x^2 + sx + c の a を 求める。p と a の 大きさは ちがう 数 */
    const g = R.pick([[1, 1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
    const v = pickUntil(function () { return [g[0] * R.int(1, 9), g[1] * R.int(1, 9)]; }, function (v) { return Math.abs(v[0]) !== Math.abs(v[1]) && Math.abs(v[0] + v[1]) > 1; }, [g[0] * 3, g[1] * 5]), p = v[0], a = v[1], s = p + a, c = p * a, ans = String(a);
    const S = function (n, z) { return (n < 0 ? ' - ' : ' + ') + Math.abs(n) + (z || ''); }, B = function (n) { return n < 0 ? '(' + n + ')' : String(n); };
    const r = []; for (let i = -9; i <= 9; i++) if (i * i - s * i + c === 0 && i !== p) r.push(i);     /* 検算：足して s、かけて c に なる 数の うち、p でない 方 */
    return {
      text: 'かっこを 外すと、つぎの ように なった。a の 値を 求めよ。', expr: '(x' + S(p) + ')(x + a) = x^2' + S(s, 'x') + S(c), form: 'a = □', answers: [ans],
      num: [r.length === 1 ? r[0] : NaN],
      hint: 'さいごの ' + c + ' は、かっこの 中の 2つの 数を かけた もの',
      explain: [p + ' と a を かけると ' + c + ' なので、a = ' + c + ' ÷ ' + B(p) + ' = ' + a, 'たしかめ。' + p + ' + ' + B(a) + ' = ' + s + ' で、x の 前の 数とも 合う。答えは a = ' + a],
      mistakes: U.mistakes([ans], [{ answers: [String(-a)], tag: 'neg-sign', msg: 'かけた 答えの 符号と 合うか 見直そう' }, { answers: [String(s)], tag: 'mid-read', msg: 'x の 前の 数を、そのまま 答えて いないか 見直そう' }, { answers: [String(c - p)], tag: 'mid-sub', msg: 'さいごの 数は、足した ものか かけた ものかを 見直そう' }])
    };
  }
};

/* ==================== てんかいの塔 2階 ==================== */

/* ---- わとさサイ ---- */
types['hj-expand-diff'] = {
  name: '和と差の積の展開', level: 2,
  gen: function (R) {
    /* (mx + q)(mx - q) = ax^2 - b。m は 2 以上（a を 1 に しない ため）。m と q は ちがう 数。+ の かっこが 先か 後かは 半分ずつ */
    const v = pickUntil(function () { return [R.int(2, 7), R.int(1, 9)]; }, function (v) { return v[0] !== v[1]; }, [2, 5]);
    const m = v[0], q = v[1], up = R.chance(0.5), a = m * m, b = q * q;
    const f = function (x) { return (m * x + q) * (m * x - q); };
    return {
      text: 'かっこを 外すと、つぎの ように なる。a と b の 値を 求めよ。', expr: '(' + m + 'x ' + (up ? '+' : '-') + ' ' + q + ')(' + m + 'x ' + (up ? '-' : '+') + ' ' + q + ') = ax^2 - b', form: 'a = □、b = □', answers: [String(a), String(b)],
      num: [f(1) - f(0), -f(0)],
      hint: 'まん中の x の 項は、足すと 0 に なって 消える',
      explain: ['まん中は ' + (up ? '-' : '') + (m * q) + 'x ' + (up ? '+' : '-') + ' ' + (m * q) + 'x = 0', 'はじめは ' + m + 'x × ' + m + 'x = ' + a + 'x^2、さいごは ' + q + ' × ' + q + ' = ' + b, '答えは a = ' + a + '、b = ' + b],
      mistakes: U.mistakes([String(a), String(b)], (q === 1 ? [{ answers: [String(m), '1'], tag: 'coef-pow-forget', msg: 'x の 前の 数も 2つ かけたか 見直そう' }] : [
        { answers: [String(m), String(b)], tag: 'coef-pow-forget', msg: 'x の 前の 数も 2つ かけたか 見直そう' },
        { answers: [String(m), String(q)], tag: 'sq-forget', msg: 'それぞれ 2つ かけたか 見直そう' }])
        .concat(q === 2 ? [] : [{ answers: [String(a), String(2 * q)], tag: 'sq-double', msg: '2乗を 2倍と まちがえていないか 見直そう' }]))
    };
  }
};

/* ---- くくりクマ ---- */
types['hj-factor-pair'] = {
  name: '足して□、かけて□になる2数', level: 2,
  gen: function (R) {
    /* 符号の 組は、両方 正 7、足すと 正の ちがう 符号 3、足すと 負の ちがう 符号 4、両方 負 3 の 割合。
       足した 数も かけた 数も、正が 6割を こえない ように した。足して 0 に なる 組と、同じ 数の 組は 出さない */
    const g = [[1, 1], [1, -1], [-1, 1], [-1, -1]][R.pick([0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3])];
    /* 大きい 方に g[0]、小さい 方に g[1] の 符号を 付ける */
    const v = pickUntil(function () { return [R.int(2, 9), R.int(1, 8)]; }, function (v) { return v[0] > v[1] && v[0] * v[1] <= 48; }, [4, 3]);
    const p = g[0] * v[0], q = g[1] * v[1], s = p + q, P = p * q, ans = [String(p), String(q)], A = Math.abs(P);
    const B = function (n) { return n < 0 ? '(' + n + ')' : String(n); };
    /* かけた 数だけ 合う、ほかの 組を 1つ さがす */
    let w = null; for (let d = 1; d * d < A; d++) if (A % d === 0 && d !== v[1] && !w) w = [g[0] * A / d, g[1] * d];
    return {
      text: '足して ' + s + '、かけて ' + P + ' に なる 2つの 整数を 求めよ。', form: '□ と □', answers: ans, unordered: [[0, 1]],
      num: [p, q].map(function (n) { return (s + (n > s - n ? 1 : -1) * Math.sqrt(s * s - 4 * P)) / 2; }),     /* 検算：足した 数と かけた 数だけから、2つの 数を 計算し直す */
      hint: 'かけて ' + P + ' に なる 組を ならべて、足した 数を くらべる',
      explain: ['かけて ' + P + ' に なる 組の 中で、足すと ' + s + ' に なる ものを さがす', p + ' × ' + B(q) + ' = ' + P + '、' + p + ' + ' + B(q) + ' = ' + s, '答えは ' + p + ' と ' + q],
      mistakes: U.mistakes(ans, [{ answers: [String(-p), String(-q)], tag: 'pair-sign', msg: '足した 数の 符号を 確かめよう' }]
        .concat(w ? [{ answers: [String(w[0]), String(w[1])], tag: 'pair-sum', msg: 'かけた 数だけで なく、足した 数も 合うか 確かめよう' }] : []))
    };
  }
};

types['hj-factor-common'] = {
  name: '共通因数でくくる', level: 2,
  gen: function (R) {
    /* wx が 真なら 6x^2 + 9x = 3x(ax + b)、偽なら 6x + 9 = 3(ax + b)。
       a と b に 共通の 数が 残らない 組だけを 出す（もう くくれない 形に する ため） */
    const gcd = function (y, z) { return z ? gcd(z, y % z) : y; };
    const wx = R.chance(0.55), sb = R.pick([1, -1]);
    const v = pickUntil(function () { return [R.int(2, 6), R.int(2, 7), sb * R.int(1, 9)]; },
      function (v) { return gcd(v[1], Math.abs(v[2])) === 1 && v[0] * v[1] <= 36 && v[0] * Math.abs(v[2]) <= 40; }, [3, 2, sb * 3]);
    const k = v[0], a = v[1], b = v[2], A = k * a, B = k * b, X = wx ? 'x' : '', G = k + X;
    const f = function (x) { return (A * x + B) / k; };     /* 検算：外に 出した ものを わって、x に 0 と 1 を 入れる */
    return {
      text: 'かっこの 外に 出せる だけ 出すと、つぎの ように なる。a と b の 値を 求めよ。', expr: A + 'x' + (wx ? '^2' : '') + (B < 0 ? ' - ' : ' + ') + Math.abs(B) + X + ' = ' + G + '(ax + b)', form: 'a = □、b = □', answers: [String(a), String(b)],
      num: [f(1) - f(0), f(0)],
      hint: '外に 出した ' + G + ' で、前の 項と 後ろの 項を それぞれ わる',
      explain: ['前は ' + A + 'x' + (wx ? '^2' : '') + ' ÷ ' + G + ' = ' + a + 'x', '後ろは ' + B + X + ' ÷ ' + G + ' = ' + b, '答えは a = ' + a + '、b = ' + b],
      mistakes: U.mistakes([String(a), String(b)], [
        { answers: [String(a), String(B)], tag: 'common-half', msg: '後ろの 項も ' + k + ' で わったか 見直そう' },
        b < 0 ? { answers: [String(a), String(-b)], tag: 'neg-sign', msg: '後ろの 項の 符号を 見直そう' } : { answers: [String(A - k), String(B - k)], tag: 'coef-sub', msg: 'わるのか ひくのかを 見直そう' }])
    };
  }
};

/* ==================== てんかいの塔 ボス（塔の大工テンカイゾウ） ==================== */

types['hj-factor-tri'] = {
  name: 'x²+bx+c の因数分解', level: 3,
  gen: function (R) {
    /* x^2 + Sx + P = (x + a)(x + b)。符号の 組の 割合は hj-factor-pair と 同じ。S が 0 の 組は 出さない。
       S が 1、-1 の ときは + x、- x と 書く */
    const g = [[1, 1], [1, -1], [-1, 1], [-1, -1]][R.pick([0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3])];
    const v = pickUntil(function () { return [R.int(2, 12), R.int(1, 9)]; }, function (v) { return v[0] > v[1] && v[0] * v[1] <= 60; }, [5, 3]);
    const p = g[0] * v[0], q = g[1] * v[1], S = p + q, P = p * q, ans = [String(p), String(q)], A = Math.abs(P);
    const T = function (n) { return (n < 0 ? ' - ' : ' + ') + Math.abs(n); }, B = function (n) { return n < 0 ? '(' + n + ')' : String(n); };
    const M = (S < 0 ? ' - ' : ' + ') + (Math.abs(S) === 1 ? '' : Math.abs(S)) + 'x';
    let w = null; for (let d = 1; d * d < A; d++) if (A % d === 0 && d !== v[1] && !w) w = [g[0] * A / d, g[1] * d];
    return {
      text: 'つぎの ように 因数分解できる。a と b の 値を 求めよ。', expr: 'x^2' + M + T(P) + ' = (x + a)(x + b)', form: 'a = □、b = □', answers: ans, unordered: [[0, 1]],
      num: [p, q].map(function (n) { return (S + (n > S - n ? 1 : -1) * Math.sqrt(S * S - 4 * P)) / 2; }),     /* 検算：足した 数と かけた 数だけから 計算し直す */
      hint: 'かけて ' + P + '、足して ' + S + ' に なる 2つの 数を さがす',
      explain: ['かけて ' + P + '、足して ' + S + ' に なる 2つの 数を さがす', p + ' × ' + B(q) + ' = ' + P + '、' + p + ' + ' + B(q) + ' = ' + S, '(x' + T(p) + ')(x' + T(q) + ') なので、a = ' + p + '、b = ' + q],
      mistakes: U.mistakes(ans, [{ answers: [String(-p), String(-q)], tag: 'pair-sign', msg: 'x の 前の 数の 符号と 合うか 確かめよう' }]
        .concat(w ? [{ answers: [String(w[0]), String(w[1])], tag: 'pair-sum', msg: 'かけた 数だけで なく、足した 数も 合うか 確かめよう' }] : []))
    };
  }
};

types['hj-expand-simplify'] = {
  name: '展開してから整理する', level: 3,
  gen: function (R) {
    /* 形は 3つ。0：(x + p)^2 - (x + r)(x - r)  1：(x + p)^2 - (x + r)(x + s)  2：(x + p)(x + q) - (x + r)(x - r)
       前の かっこを 外した x の 前の 数が M1、さいごの 数が B1。後ろは M2 と B2。x^2 は ひくと 消える。
       0 の 形は b が いつも 正なので、1 と 2 の 形で b が 負の ものを 多く する */
    const o = R.pick([0, 0, 1, 1, 2]), sa = R.chance(0.62) ? 1 : -1, sb = o > 0 && R.chance(0.52) ? -1 : 1;
    const v = pickUntil(function () { return [R.pick([1, -1]) * R.int(1, 7), R.pick([1, -1]) * R.int(1, 7), R.pick([1, -1]) * R.int(1, 7), R.pick([1, -1]) * R.int(1, 7)]; },
      function (v) {
        const q = o === 2 ? v[1] : v[0], s = o === 1 ? v[3] : -v[2], a = v[0] + q - v[2] - s, b = v[0] * q - v[2] * s;
        return a * sa > 1 && Math.abs(a) <= 20 && b * sb > 0 && (o !== 2 || (Math.abs(v[0]) !== Math.abs(q) && Math.abs(v[0] + q) > 1)) && (o !== 1 || (Math.abs(v[2]) !== Math.abs(s) && Math.abs(v[2] + s) > 1));
      }, o === 0 ? [sa * 3, 1, 1, 1] : o === 1 ? (sb > 0 ? [sa * 5, 1, sa, sa * 2] : [1, 1, -sa * 2, -sa * 3]) : [sa * 5, sa * sb * 3, 1, 1]);
    const p = v[0], q = o === 2 ? v[1] : p, r = v[2], s = o === 1 ? v[3] : -r;
    const M1 = p + q, B1 = p * q, M2 = r + s, B2 = r * s, a = M1 - M2, b = B1 - B2;
    const S = function (n) { return (n < 0 ? ' - ' : ' + ') + Math.abs(n); }, X = function (n) { return n === 0 ? '' : S(n) + 'x'; }, F = function (n) { return '(x' + S(n) + ')'; };
    const f = function (x) { return (x + p) * (x + q) - (x + r) * (x + s); };
    const M = [{ answers: [String(M1 + M2), String(B1 + B2)], tag: 'minus-half', msg: '後ろの かっこを 外す とき、全部の 符号を 変えたか 見直そう' }];
    if (o < 2) M.push({ answers: [String(p - M2), String(b)], tag: 'sq-mid-half', msg: '2乗の かっこを 外した とき、まん中の x の 項が いくつ できるか 見直そう' });
    if (o !== 1) M[0].answers = [String(M1), String(B1 + B2)];
    if (o === 2) M.push({ answers: [String(B1), String(b)], tag: 'mid-mul', msg: '前の かっこを 外した とき、x の 前の 数は 足すのか かけるのかを 見直そう' });
    return {
      text: '計算すると、つぎの ように なる。a と b の 値を 求めよ。', expr: (o === 2 ? F(p) + F(q) : F(p) + '^2') + ' - ' + F(r) + F(s) + ' = ax + b', form: 'a = □、b = □', answers: [String(a), String(b)],
      num: [f(1) - f(0), f(0)],
      hint: 'さきに 前と 後ろの かっこを それぞれ 外す。ひく 方は かっこに 入れた ままに する',
      explain: ['前は x^2' + X(M1) + S(B1) + '、後ろは x^2' + X(M2) + S(B2), 'ひくと x^2' + X(M1) + S(B1) + ' - x^2' + X(-M2) + S(-B2), 'まとめると ' + a + 'x' + S(b) + ' なので、a = ' + a + '、b = ' + b],
      mistakes: U.mistakes([String(a), String(b)], M)
    };
  }
};

/* はじまりの大地 ② 式の里  問題の型 その5（17回目）
   ふたつの答えの神殿 7型と、もやの大蔵 2型。
   神殿の 1階の 3型は level 1、2階の 1型は 2、ボス用の 3型は 3。大蔵の 2型は 4。
   U と pickUntil は、コースファイルの先頭に ある 前提。拡張子は .txt だが、中身は JavaScript。
   決まり … 画面にも 答えにも 1x、-1x、0x、x^1、1√ は 出さない。x の 前の 数が 1、-1 の ときは x、-x と 書く。
             順番が 自由な 2つの 答えは unordered: [[0, 1]] を 付ける。2つの 答えは、いつも ちがう 数。
             画面の √ は 2けたなら √{12}、答えは √12 のように { } なしで 書く。
   2つの 式を 上下に ならべる ときは、expr の 中で「、」で 区切る（hj-quad-formula、hj-formula-solve）。
   どの型も、問題は 自作。 */

/* ==================== ふたつの答えの神殿 1階 ==================== */

/* ---- ゼロゼロゾウ ---- */
types['hj-quad-zero'] = {
  name: '(x−a)(x−b)=0 を解く', level: 1,
  gen: function (R) {
    /* 答え p、q の 符号の 組。z の ものは x(x - q) = 0 の 形で、答えの 1つが 0。
       大きさは ちがう 数（同じだと、符号を 逆に した 誤答が 正解に なる ため） */
    const g = R.pick([[1, 1], [1, 1], [1, 1], [1, 1], [1, -1], [1, -1], [-1, 1], [-1, 1], [-1, -1], [0, 1], [0, -1], [0, -1]]);
    const v = pickUntil(function () { return [R.int(1, 9), R.int(1, 9)]; }, function (v) { return v[0] !== v[1]; }, [3, 5]);
    const p = g[0] * v[0], q = g[1] * v[1], ans = [String(p), String(q)];
    const F = function (n) { return n === 0 ? 'x' : '(x' + (n < 0 ? ' + ' : ' - ') + Math.abs(n) + ')'; }, I = function (n) { return n === 0 ? 'x' : 'x' + (n < 0 ? ' + ' : ' - ') + Math.abs(n); };
    /* 検算：-9 から 9 まで 順に 入れて、左が 0 に なる 数を さがす */
    const r = []; for (let i = -9; i <= 9; i++) if ((i - p) * (i - q) === 0) r.push(i);
    return {
      text: 'つぎの 方程式を 解け。', expr: F(p) + F(q) + ' = 0', form: 'x = □、□', answers: ans, unordered: [[0, 1]],
      num: r[0] === p ? r : [r[1], r[0]],
      hint: 'かけて 0 に なる とき、どちらかは かならず 0',
      explain: [I(p) + ' = 0 か、' + I(q) + ' = 0', '答えは x = ' + p + ' と x = ' + q],
      mistakes: U.mistakes(ans, [{ answers: [String(p === 0 ? 0 : -p), String(-q)], tag: 'zero-sign', msg: 'その 数を 入れると、かっこの 中が 0 に なるか 確かめよう' }]
        .concat(p === 0 ? [] : [{ answers: [String(p), String(-q)], tag: 'zero-half', msg: '2つの かっこの 両方で、0 に なるか 確かめよう' }]))
    };
  }
};

/* ---- プラマイマイ ---- */
types['hj-quad-sqrt'] = {
  name: 'x² = a を解く', level: 1,
  gen: function (R) {
    /* 形は 3つ。0：√が 残る（x^2 = 7） 1：整数に なる（x^2 = 9） 2：√の 外に 出せる（x^2 = 12）。
       キーは いつも √ を 出す（出すか どうかで、答えの 形が 分からない ように する ため） */
    const s = R.pick([0, 0, 0, 1, 1, 2, 2]);
    const v = s === 0 ? [1, R.pick([2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 17, 19, 21, 22, 23, 26, 29, 30])]
      : s === 1 ? [R.int(2, 12), 1]
        : R.pick([[2, 2], [2, 3], [2, 5], [2, 6], [2, 7], [2, 10], [3, 2], [3, 3], [3, 5], [3, 6], [3, 7], [4, 2], [4, 3], [5, 2], [5, 3], [6, 2]]);
    const k = v[0], n = v[1], N = k * k * n, ans = n === 1 ? String(k) : (k === 1 ? '' : k) + '√' + n;
    const sh = function (a, b) { return b === 1 ? String(a) : (a === 1 ? '' : a) + (b < 10 ? '√' + b : '√{' + b + '}'); };
    const M = [{ answers: [String(N)], tag: 'sqrt-drop', msg: '2乗して もとの 数に もどるか 確かめよう' }];
    if (s < 2 && N % 2 === 0 && N > 4) M.push({ answers: [String(N / 2)], tag: 'sq-double', msg: '2乗を 2倍と まちがえていないか 見直そう' });
    if (s === 2) M.push({ answers: [k * k + '√' + n], tag: 'sqrt-sq-out', msg: '2乗の 数を、そのまま √の 外に 出していないか 見直そう' });
    if (s === 2 && k !== n && k !== 4) M.push({ answers: [n + '√' + k], tag: 'sqrt-inout-swap', msg: '√の 外に 出す 数と、中に 残す 数を 見直そう' });
    return {
      text: 'つぎの 方程式を 解け。', expr: 'x^2 = ' + N, form: 'x = ±□', answers: [ans], keys: ['√'],
      num: [Math.sqrt(N)],
      hint: '2乗して ' + N + ' に なる 数は、+ と - の 2つ ある',
      explain: s === 1 ? [k + '^2 = ' + N + '、(-' + k + ')^2 = ' + N, '答えは x = ±' + k]
        : s === 0 ? ['2乗して ' + N + ' に なる 数は ' + sh(1, n) + ' と -' + sh(1, n), '答えは x = ±' + sh(1, n)]
          : ['x = ±' + sh(1, N) + ' で、' + N + ' = ' + k * k + ' × ' + n, k + ' を √の 外に 出して、答えは x = ±' + sh(k, n)],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* ---- ゼロゼロゾウ ---- */
types['hj-quad-common'] = {
  name: 'x² + ax = 0 を解く', level: 1,
  gen: function (R) {
    /* ax^2 + bx = 0。0 で ない 方の 解 x を 先に 決めて、b = -ax に する。a が 1 の ものと 2 以上の ものは 半分ずつ */
    const one = R.chance(0.5), sx = R.pick([1, -1]);
    const v = pickUntil(function () { return [one ? 1 : R.int(2, 6), sx * R.int(1, 9)]; }, function (v) { return v[0] * Math.abs(v[1]) <= 40; }, [one ? 1 : 2, sx * 3]);
    const a = v[0], x = v[1], b = -a * x, ans = String(x);
    const w = function (k, z) { return (k === 1 ? '' : k) + z; }, G = w(a, 'x');
    let f = null; for (let i = -9; i <= 9; i++) if (i !== 0 && a * i * i + b * i === 0) f = i;     /* 検算：0 の ほかに 合う 数を さがす */
    return {
      text: 'つぎの 方程式の 解は、x = 0 と もう 1つ ある。もう 1つの 解を 求めよ。', expr: w(a, 'x^2') + (b < 0 ? ' - ' : ' + ') + w(Math.abs(b), 'x') + ' = 0', form: 'x = □', answers: [ans],
      num: [f],
      hint: '左の 2つの 項の 両方に ある ' + G + ' を、かっこの 外に 出す',
      explain: ['左は ' + G + '(x' + (x < 0 ? ' + ' : ' - ') + Math.abs(x) + ') なので、' + G + ' = 0 か x' + (x < 0 ? ' + ' : ' - ') + Math.abs(x) + ' = 0', 'もう 1つの 解は x = ' + ans],
      mistakes: U.mistakes([ans], [{ answers: [String(-x)], tag: 'zero-sign', msg: 'その 数を 入れると、かっこの 中が 0 に なるか 確かめよう' }]
        .concat(a > 1 ? [{ answers: [String(-b)], tag: 'common-half', msg: 'x の 項も ' + a + ' で わったか 見直そう' }] : [])
        .concat([{ answers: ['0'], tag: 'zero-known', msg: 'x = 0 では ない 方の 解を さがそう' }]))
    };
  }
};

/* ==================== ふたつの答えの神殿 2階（こうしきカモノハシ） ==================== */

types['hj-quad-coef'] = {
  name: '解の公式に入れる a、b、c', level: 2,
  gen: function (R) {
    /* 形は 3つ。0：3つの 項が ある（7割） 1：数の 項が ない（c = 0） 2：x の 項が ない（b = 0）。
       a = 1 は 半分より 少なく する。b は 1、-1 に しない */
    const s = R.pick([0, 0, 0, 0, 0, 0, 0, 1, 1, 2]), g = R.pick([[1, 1], [1, 1], [1, 1], [1, 1], [1, -1], [1, -1], [-1, 1], [-1, 1], [-1, -1]]);
    const v = pickUntil(function () { return [R.chance(0.4) ? 1 : R.int(2, 6), R.int(2, 9), R.int(1, 9)]; }, function (v) { return v[0] !== v[1] && v[1] !== v[2]; }, [2, 5, 3]);
    const a = v[0], b = s === 2 ? 0 : g[0] * v[1], c = s === 1 ? 0 : g[1] * v[2], ans = [String(a), String(b), String(c)];
    const S = function (n, z) { return n === 0 ? '' : (n < 0 ? ' - ' : ' + ') + Math.abs(n) + z; };
    const f = function (x) { return a * x * x + b * x + c; };     /* 検算：x に 0、1、-1 を 入れた 値から、a、b、c を 求める */
    const M = [];
    if (a === 1) M.push({ answers: ['0', String(b), String(c)], tag: 'coef-one', msg: 'x^2 の 前に 数が ない とき、x^2 は いくつ あるか 考えよう' });
    if (s === 1) M.push({ answers: [String(a), '0', String(b)], tag: 'coef-place', msg: 'b は x の 前の 数、c は x の ない 数か 見直そう' });
    if (s === 2) M.push({ answers: [String(a), String(c), '0'], tag: 'coef-place', msg: 'b は x の 前の 数、c は x の ない 数か 見直そう' });
    if (b !== 0) M.push({ answers: [String(a), String(-b), String(c)], tag: 'neg-sign', msg: 'x の 前の 数の 符号を 見直そう' });
    if (c !== 0) M.push({ answers: [String(a), String(b), String(-c)], tag: 'neg-sign', msg: 'さいごの 数の 符号を 見直そう' });
    return {
      text: 'つぎの 方程式を ax^2 + bx + c = 0 と くらべて、a、b、c の 値を 求めよ。', expr: (a === 1 ? '' : a) + 'x^2' + S(b, 'x') + S(c, '') + ' = 0', form: 'a = □、b = □、c = □', answers: ans,
      num: [(f(1) + f(-1)) / 2 - f(0), (f(1) - f(-1)) / 2, f(0)],
      hint: 'a は x^2 の 前の 数、b は x の 前の 数、c は x の ない 数。符号も いっしょに 読む',
      explain: ['a は x^2 の 前の 数' + (a === 1 ? '。数が ない ときは 1' : ''), (b === 0 ? 'x の 項が ないので b は 0' : 'x の 前の 数は ' + b) + '、' + (c === 0 ? '数の 項が ないので c は 0' : 'さいごの 数は ' + c), '答えは a = ' + a + '、b = ' + b + '、c = ' + c],
      mistakes: U.mistakes(ans, M.slice(0, 3))
    };
  }
};

types['hj-quad-form'] = {
  name: '解の公式の形にまとめる', level: 2,
  gen: function (R) {
    /* √の 中は 計算して 見せる。公式の はじめの -b と、分母の 2a だけを 答える。√の 中は、外に 出せない 数だけ */
    const sq = function (n) { for (let i = 2; i * i <= n; i++) if (n % (i * i) === 0) return false; return n > 1; };
    const sb = R.chance(0.6) ? 1 : -1, v = pickUntil(function () { return [R.pick([1, 1, 1, 2, 2, 3]), sb * R.pick([3, 5, 7, 9]), R.pick([1, 1, -1]) * R.int(1, 5)]; }, function (v) { return sq(v[1] * v[1] - 4 * v[0] * v[2]) && Math.abs(v[1]) !== 2 * v[0]; }, [1, sb * 5, 3]), a = v[0], b = v[1], c = v[2], d = b * b - 4 * a * c, ans = [String(-b), String(2 * a)];
    const S = function (n, z) { return (n < 0 ? ' - ' : ' + ') + Math.abs(n) + (z || ''); }, X = function (p, q) { return 'x = {' + p + ' ± √{' + d + '}/' + q + '}'; }, E = (a === 1 ? '' : a) + 'x^2' + S(b, 'x') + S(c) + ' = 0';
    return {
      text: '方程式の 解は、つぎの ように なる。p と q の 値を 求めよ。', expr: E + '、' + X('p', 'q'), form: 'p = □、q = □', answers: ans,
      verify: function (v) { return [1, -1].every(function (g) { const x = (v[0] + g * Math.sqrt(d)) / v[1]; return Math.abs(a * x * x + b * x + c) < 1e-9; }); },     /* 検算：2つの 解を もとの 式に 入れると 0 */
      hint: '公式の はじめは -b、分母は 2a',
      explain: ['a = ' + a + '、b = ' + b + '。-b は ' + -b + '、2a は 2 × ' + a + ' = ' + 2 * a, '答えは p = ' + -b + '、q = ' + 2 * a],
      mistakes: U.mistakes(ans, [{ answers: [String(b), String(2 * a)], tag: 'formula-b', msg: '公式の はじめが b か -b かを 見直そう' }, { answers: [String(-b), String(a)], tag: 'formula-2a', msg: '分母が a か 2a かを 見直そう' }, { answers: [String(-b), '2'], tag: 'formula-2a', msg: '分母に a を 使ったか 見直そう' }])
    };
  }
};

types['hj-quad-split'] = {
  name: '±を2つに分けて計算する', level: 2,
  gen: function (R) {
    /* x = (m ± k)/r の 2つの 値 u、w。u > w。r は 2 か 4。どちらも 整数 */
    const v = pickUntil(function () { const r = R.pick([2, 2, 2, 4]), w = R.int(-9, 5), u = w + R.int(1, 11); return [r, u, w]; }, function (v) { const m = v[0] * (v[1] + v[2]) / 2, k = v[0] * (v[1] - v[2]) / 2; return v[1] !== 0 && v[2] !== 0 && m !== 0 && Math.abs(v[1]) !== Math.abs(v[2]) && Math.abs(m) <= 15 && k <= 15 && v[1] <= 9 && !(m + k === -v[2] * v[0]); }, [2, 1, -4]), r = v[0], u = v[1], w = v[2], m = r * (u + w) / 2, k = r * (u - w) / 2, ans = [String(u), String(w)];
    let f = [null, null]; for (let i = -12; i <= 12; i++) { if (r * i - m === k) f[0] = i; if (r * i - m === -k) f[1] = i; }     /* 検算：r 倍して m を ひくと k か -k に なる 数を さがす */
    return {
      text: 'つぎの 式が 表す 2つの 値を 求めよ。', expr: 'x = {' + m + ' ± ' + k + '/' + r + '}', form: 'x = □、□', answers: ans, unordered: [[0, 1]],
      num: f,
      hint: '± は「足す」と「ひく」の 2つ。分けて 計算する',
      explain: ['足す ほうは {' + m + ' + ' + k + '/' + r + '} = {' + (m + k) + '/' + r + '} = ' + u, 'ひく ほうは {' + m + ' - ' + k + '/' + r + '} = {' + (m - k) + '/' + r + '} = ' + w + '。答えは x = ' + u + ' と x = ' + w],
      mistakes: U.mistakes(ans, [{ answers: [String(u), String(-u)], tag: 'split-minus', msg: 'ひく ほうも、上の 数を 計算し直したか 見直そう' }, { answers: [String(m + k), String(m - k)], tag: 'split-div', msg: 'さいごに ' + r + ' で わったか 見直そう' }], [[0, 1]])
    };
  }
};

/* ==================== ふたつの答えの神殿 ボス（神殿の主ニジカイヒメ） ==================== */

types['hj-quad-disc'] = {
  name: '√の中（b²−4ac）を計算する', level: 3,
  gen: function (R) {
    /* 値の 符号 s を 先に 選ぶ。1：正（8割） 0：0 に なる -1：負の数。a が 1 の ものは 4割と 少し */
    const s = R.pick([1, 1, 1, 1, 1, 1, 1, 1, 0, -1]), sb = R.pick([1, -1]), sc = s === 1 ? R.pick([1, 1, -1, -1, -1]) : 1;
    const L = [];
    for (let a = 1; a <= 4; a++) for (let b = 1; b <= 9; b++) for (let c = 1; c <= 9; c++) {
      const D = b * b - 4 * a * sc * c;
      if (4 * a * c <= 72 && D * s >= 0 && (s === 0) === (D === 0) && Math.abs(D) <= 130) L.push([a, b, c]);
    }
    const o = L.filter(function (v) { return v[0] === 1; }), m = L.filter(function (v) { return v[0] > 1; });
    const v = R.chance(0.45) ? R.pick(o) : R.pick(m), a = v[0], b = sb * v[1], c = sc * v[2], h = b * b, e = 4 * a * c, D = h - e, ans = String(D);
    const w = function (k, z) { return (k === 1 ? '' : k) + z; }, B = function (n) { return n < 0 ? '(' + n + ')' : String(n); };
    const M = [];
    const put = function (k, tag, msg) { if (k !== D && !M.some(function (t) { return t.answers[0] === String(k); })) M.push({ answers: [String(k)], tag: tag, msg: msg }); };
    put(h + e, 'disc-sign', '4ac を ひく ときの 符号を 見直そう');
    if (b < 0) put(-h - e, 'neg-pow-paren', 'b の 2乗の 符号を 見直そう');
    if (v[1] !== 2) put(2 * b - e, 'sq-double', '2乗を 2倍と まちがえていないか 見直そう');
    /* 検算：x に 0、1、-1 を 入れた 値から、b^2 と 4ac を 作り直す */
    const f = function (x) { return a * x * x + b * x + c; }, q = (f(1) - f(-1)) / 2;
    return {
      text: 'つぎの 方程式で、解の 公式の √の 中の b^2 - 4ac の 値を 求めよ。', expr: w(a, 'x^2') + (b < 0 ? ' - ' : ' + ') + w(Math.abs(b), 'x') + (c < 0 ? ' - ' : ' + ') + Math.abs(c) + ' = 0', form: '□', answers: [ans],
      num: [q * q - 4 * (f(1) - q - f(0)) * f(0)],
      hint: 'さきに a、b、c を 読む。b が 負の数の ときは、かっこを 付けて 2乗する',
      explain: ['a = ' + a + '、b = ' + b + '、c = ' + c, 'b^2 は ' + B(b) + '^2 = ' + h + '、4ac は 4 × ' + a + ' × ' + B(c) + ' = ' + e, h + ' - ' + (e < 0 ? '(' + e + ') = ' + h + ' + ' + (-e) : e) + ' = ' + ans + ' なので、答えは ' + ans],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-quad-factor'] = {
  name: '因数分解で解く2次方程式', level: 3,
  gen: function (R) {
    /* 答え p、q の 符号の 組は、両方 正 7、足すと 正の ちがう 符号 3、足すと 負の ちがう 符号 4、両方 負 3 の 割合。
       式は x^2 + Sx + P = 0（S = -(p + q)、P = pq）。S が 0 の 組は 出さない */
    const g = [[1, 1], [1, -1], [-1, 1], [-1, -1]][R.pick([0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3])];
    const v = pickUntil(function () { return [R.int(2, 10), R.int(1, 9)]; }, function (v) { return v[0] > v[1] && v[0] * v[1] <= 54; }, [4, 3]);
    const p = g[0] * v[0], q = g[1] * v[1], S = -(p + q), P = p * q, A = Math.abs(P), ans = [String(p), String(q)];
    const F = function (n) { return 'x' + (n < 0 ? ' + ' : ' - ') + Math.abs(n); };
    let w = null; for (let d = 1; d * d < A; d++) if (A % d === 0 && d !== v[1] && !w) w = [g[0] * A / d, g[1] * d];
    const r = []; for (let i = -10; i <= 10; i++) if (i * i + S * i + P === 0) r.push(i);     /* 検算：もとの 式に 合う 数を さがす */
    return {
      text: 'つぎの 方程式を 解け。', expr: 'x^2' + (S < 0 ? ' - ' : ' + ') + (Math.abs(S) === 1 ? '' : Math.abs(S)) + 'x' + (P < 0 ? ' - ' : ' + ') + A + ' = 0', form: 'x = □、□', answers: ans, unordered: [[0, 1]],
      num: r[0] === p ? r : [r[1], r[0]],
      hint: '左を かっこの かけ算に 直す。かけて 0 なら、どちらかが 0',
      explain: ['左を 因数分解すると (' + F(p) + ')(' + F(q) + ') = 0', F(p) + ' = 0 か、' + F(q) + ' = 0', '答えは x = ' + p + ' と x = ' + q],
      mistakes: U.mistakes(ans, [{ answers: [String(-p), String(-q)], tag: 'zero-sign', msg: 'その 数を 入れると、かっこの 中が 0 に なるか 確かめよう' }]
        .concat(w ? [{ answers: [String(w[0]), String(w[1])], tag: 'pair-sum', msg: 'かけた 数だけで なく、足した 数も 合うか 確かめよう' }] : []))
    };
  }
};

types['hj-quad-formula'] = {
  name: '解の公式で解く2次方程式', level: 3,
  gen: function (R) {
    /* ax^2 + bx + c = 0 の 答えは x = {p ± √q/2a}。p = -b、q = b^2 - 4ac。
       q は 2 以上で、4、9、16、25、49、121 の どれでも わり切れない 数だけ（√の 外に 出せず、約分も できない）。
       b が 偶数だと q が 4 で わり切れるので、b は 奇数だけに なる。a が 1 の ものは 半分 */
    const one = R.chance(0.5), sb = R.pick([1, -1]), sc = R.pick([1, -1]), L = [];
    for (let a = one ? 1 : 2; a <= (one ? 1 : 4); a++) for (let b = 1; b <= 9; b += 2) for (let c = 1; c <= 7; c++) {
      const D = b * b - 4 * a * sc * c;
      if (D > 1 && D <= 120 && [4, 9, 16, 25, 49].every(function (k) { return D % k !== 0; })) L.push([a, b, c]);
    }
    const v = R.pick(L), a = v[0], b = sb * v[1], c = sc * v[2], h = b * b, e = 4 * a * c, q = h - e, p = -b, d = 2 * a, ans = [String(p), String(q)];
    const w = function (k, z) { return (k === 1 ? '' : k) + z; }, B = function (n) { return n < 0 ? '(' + n + ')' : String(n); }, r = q < 10 ? '√' + q : '√{' + q + '}';
    /* 検算：答えの 2つの 数 X、Y を もとの 式に 入れて 0 に なれば、X + Y と X - Y から p と q を 作り直す */
    const X = (p + Math.sqrt(q)) / d, Y = (p - Math.sqrt(q)) / d, ok = Math.abs(a * X * X + b * X + c) + Math.abs(a * Y * Y + b * Y + c) < 1e-9;
    return {
      text: '解の 公式で 解くと、下の ように なる。p と q の 値を 求めよ。', expr: w(a, 'x^2') + (b < 0 ? ' - ' : ' + ') + w(Math.abs(b), 'x') + (c < 0 ? ' - ' : ' + ') + Math.abs(c) + ' = 0、x = {p ± √q/' + d + '}', form: 'p = □、q = □', answers: ans,
      num: ok ? [(X + Y) * a, Math.round(Math.pow((X - Y) * a, 2))] : [null, null],
      hint: 'p は -b、q は b^2 - 4ac。分母は 2a',
      explain: ['a = ' + a + '、b = ' + b + '、c = ' + c + ' なので、p は -b = ' + p, 'q は b^2 - 4ac = ' + h + ' - ' + (e < 0 ? '(' + e + ')' : e) + ' = ' + q, '分母は 2 × ' + a + ' = ' + d + '。答えは p = ' + p + '、q = ' + q],
      mistakes: U.mistakes(ans, [{ answers: [String(b), String(q)], tag: 'neg-sign', msg: '公式の はじめは b では なく -b。符号を 見直そう' }]
        .concat(h + e > 0 ? [{ answers: [String(p), String(h + e)], tag: 'disc-sign', msg: '4ac を ひく ときの 符号を 見直そう' }] : [])
        .concat(b < 0 && -h - e > 0 ? [{ answers: [String(p), String(-h - e)], tag: 'neg-pow-paren', msg: 'b の 2乗の 符号を 見直そう' }] : []))
    };
  }
};

/* ==================== もやの大蔵 最後のボス（蔵番モジバケール） ==================== */

types['hj-formula-solve'] = {
  name: '公式を変形する', level: 4,
  gen: function (R) {
    /* 1行 = [何の 公式か, 公式, 求める 文字, 答えの 形, k の 分子, k の 分母, k を 数から 作り直す 計算,
             両方に する こと（解説の 1行目）, その とき できる 式（解説の 2行目）]。
       k が 整数の ものと 分数の ものを 半分ずつ 選ぶ。k が 1 に なる 公式（平行四辺形など）は 入れない。
       キーは いつも「分数」を 出す（出すか どうかで、k が 分数か 分からない ように する ため） */
    const N = [
      ['三角形の 面積', 'S = {1/2}ah', 'h', 'h = k × {S/a}', 2, 1, 6 / (12 / 4), '両方に 2 を かける', '2S = ah'],
      ['三角形の 面積', 'S = {1/2}ah', 'a', 'a = k × {S/h}', 2, 1, 4 / (12 / 6), '両方に 2 を かける', '2S = ah'],
      ['ひし形の 面積', 'S = {1/2}ab', 'b', 'b = k × {S/a}', 2, 1, 10 / (15 / 3), '両方に 2 を かける', '2S = ab'],
      ['台形の 面積', 'S = {1/2}(a + b)h', 'h', 'h = k × {S/a + b}', 2, 1, 4 / (16 / 8), '両方に 2 を かける', '2S = (a + b)h'],
      ['角すいの 体積', 'V = {1/3}Sh', 'h', 'h = k × {V/S}', 3, 1, 6 / (20 / 10), '両方に 3 を かける', '3V = Sh'],
      ['角すいの 体積', 'V = {1/3}Sh', 'S', 'S = k × {V/h}', 3, 1, 10 / (20 / 6), '両方に 3 を かける', '3V = Sh'],
      ['円すいの 体積', 'V = {1/3}πr^2h', 'h', 'h = k × {V/πr^2}', 3, 1, 6 / (18 * Math.PI / (9 * Math.PI)), '両方に 3 を かける', '3V = πr^2h'],
      ['2つの 数 a と b の 平均 m ', 'm = {a + b/2}', 'a', 'a = km - b', 2, 1, (7 + 3) / 5, '両方に 2 を かける', '2m = a + b'],
      ['時速 x km で t分間 進む 道のり y km ', 'y = {1/60}xt', 't', 't = k × {y/x}', 60, 1, 30 / (20 / 40), '両方に 60 を かける', '60y = xt'],
      ['時速 x km で t分間 進む 道のり y km ', 'y = {1/60}xt', 'x', 'x = k × {y/t}', 60, 1, 40 / (20 / 30), '両方に 60 を かける', '60y = xt']];
    const F = [
      ['円の まわりの 長さ', 'L = 2πr', 'r', 'r = k × {L/π}', 1, 2, 5 / (10 * Math.PI / Math.PI), '両方を 2π で わる', '{L/2π} = r'],
      ['長方形の まわりの 長さ', 'L = 2(a + b)', 'a', 'a = kL - b', 1, 2, (3 + 4) / 14, '両方を 2 で わる', '{1/2}L = a + b'],
      ['正三角形の まわりの 長さ', 'L = 3a', 'a', 'a = kL', 1, 3, 4 / 12, '両方を 3 で わる', '{1/3}L = a'],
      ['正方形の まわりの 長さ', 'L = 4a', 'a', 'a = kL', 1, 4, 5 / 20, '両方を 4 で わる', '{1/4}L = a'],
      ['正六角形の まわりの 長さ', 'L = 6a', 'a', 'a = kL', 1, 6, 2 / 12, '両方を 6 で わる', '{1/6}L = a'],
      ['分速 x m で t時間 進む 道のり y m ', 'y = 60xt', 't', 't = k × {y/x}', 1, 60, 2 / (6000 / 50), '両方を 60x で わる', '{y/60x} = t'],
      ['分速 x m で t時間 進む 道のり y m ', 'y = 60xt', 'x', 'x = k × {y/t}', 1, 60, 50 / (6000 / 2), '両方を 60t で わる', '{y/60t} = x'],
      ['もとの 数 a の 3割 y ', 'y = {3/10}a', 'a', 'a = ky', 10, 3, 20 / 6, '両方に 10 を かけて、3 で わる', '{10/3}y = a'],
      ['もとの 数 a の 7割 y ', 'y = {7/10}a', 'a', 'a = ky', 10, 7, 20 / 14, '両方に 10 を かけて、7 で わる', '{10/7}y = a'],
      ['もとの 数 a の 9割 y ', 'y = {9/10}a', 'a', 'a = ky', 10, 9, 20 / 18, '両方に 10 を かけて、9 で わる', '{10/9}y = a']];
    const v = R.pick(R.chance(0.5) ? N : F), n = v[4], d = v[5], ans = U.fracStr(n, d);
    return {
      text: v[0] + 'の 公式を ' + v[2] + ' に ついて 解くと、下の ように なる。k の 値を 求めよ。', expr: v[1] + '、' + v[3], form: 'k = □', answers: [ans], keys: ['分数'],
      num: [v[6]],
      hint: '方程式と 同じように、両方に 同じ ことを して、' + v[2] + ' だけを 残す',
      explain: [v[7] + 'と ' + v[8], v[2] + ' だけを 残すと ' + v[3].replace('k', U.am(ans)) + ' なので、答えは k = ' + U.am(ans)],
      mistakes: U.mistakes([ans], [
        { answers: [U.fracStr(d, n)], tag: 'inv-forget', msg: 'かけるのか わるのかを 見直そう' },
        { answers: ['1'], tag: 'coef-drop', msg: '文字の 前の 数を わすれていないか 見直そう' }])
    };
  }
};

types['hj-sys-word'] = {
  name: '個数と代金の文章題', level: 4,
  gen: function (R) {
    /* 場面は 4つ。0：品物 1：硬貨 2：入場料 3：自転車と 三輪車。
       a、b = 1つ分の 数、x、y = 答えの 個数（ちがう 数）、n = 合わせた 数、T = 合計 */
    const s = R.pick([0, 0, 1, 1, 2, 2, 3]), first = R.chance(0.5);
    const it = R.pick([['パン', 'ドーナツ'], ['みかん', 'りんご'], ['クッキー', 'ケーキ'], ['ガム', 'チョコ'], ['けしゴム', 'のり'], ['おにぎり', 'からあげ']]);
    const u = s === 0 ? pickUntil(function () { return [10 * R.int(3, 9), 10 * R.int(6, 15)]; }, function (v) { return v[1] - v[0] >= 20 && v[1] - v[0] <= 60; }, [50, 80])
      : s === 1 ? R.pick([[10, 50], [50, 100], [10, 100], [5, 10], [100, 500]])
        : s === 2 ? pickUntil(function () { return [100 * R.int(2, 5), 100 * R.int(5, 9)]; }, function (v) { return v[1] - v[0] >= 200 && v[1] - v[0] <= 500; }, [300, 500]) : [2, 3];
    const a = u[0], b = u[1];
    const v = pickUntil(function () { return [R.int(2, 9), R.int(2, 9)]; }, function (v) { return v[0] !== v[1] && v[0] + v[1] >= 7 && v[0] + v[1] <= 15; }, [6, 4]);
    const x = v[0], y = v[1], n = x + y, T = a * x + b * y, ans = String(first ? x : y), U1 = ['こ', '枚', 'にん', '台'][s];
    const text = [
      '1こ ' + a + '円の ' + it[0] + 'と 1こ ' + b + '円の ' + it[1] + 'を、合わせて ' + n + 'こ 買うと、代金は ' + T + '円。' + (first ? it[0] : it[1]) + 'は 何こか。',
      a + '円玉と ' + b + '円玉が、合わせて ' + n + '枚 ある。全部で ' + T + '円。' + (first ? a : b) + '円玉は 何枚か。',
      '入場料は、子どもが ' + a + '円、大人が ' + b + '円。合わせて ' + n + 'にんで、代金は ' + T + '円。' + (first ? '子ども' : '大人') + 'は 何人か。',
      'タイヤが 2つの 自転車と、3つの 三輪車が、合わせて ' + n + '台 ある。タイヤは 全部で ' + T + 'こ。' + (first ? '自転車' : '三輪車') + 'は 何台か。'][s];
    let f = null; for (let i = 0; i <= n; i++) if (a * i + b * (n - i) === T) f = first ? i : n - i;     /* 検算：0 から 順に 数を 入れて、合計が 合う ものを さがす */
    const k = (b - a) * y;
    return {
      text: text, form: '□ ' + U1, answers: [ans],
      num: [f],
      hint: (s === 0 ? it[0] + 'を xこ、' + it[1] + 'を yこ' : s === 1 ? a + '円玉を x枚、' + b + '円玉を y枚' : s === 2 ? '子どもを xにん、大人を yにん' : '自転車を x台、三輪車を y台') + ' と して、式を 2つ 作る',
      explain: ['x + y = ' + n + '、' + a + 'x + ' + b + 'y = ' + T, '上の 式を ' + a + '倍して、下の 式から ひくと ' + (b - a === 1 ? '' : (b - a) + 'y = ' + k + '、') + 'y = ' + y, 'x = ' + n + ' - ' + y + ' = ' + x + '。答えは ' + ans + ' ' + U1],
      mistakes: U.mistakes([ans], [{ answers: [String(first ? y : x)], tag: 'word-other', msg: '何の 数を 聞かれて いるか、問題を 読み直そう' }]
        .concat(b - a > 1 ? [{ answers: [String(first ? b * n - T : k)], tag: 'eq-div-forget', msg: '1つの 文字に した あと、前の 数で わったか 見直そう' }] : []))
    };
  }
};

/* ==================== お手本 ====================
 * はじめて 出る 型の 前に 1回だけ 見せる(書き方は docs/course-format.md の「お手本」)。文と 式は 先生の 資料「6_式のお手本」の まま。図は 資料の「図の案」どおり */
const grid = function (base) { return function (rows, o) { return Object.assign({ type: 'grid', cols: rows[0].length, rows: rows }, base, o || {}); }; };      // 数の表(2段)。base = その お手本で ずっと 同じ 書き方
const bar = function (g, o) { return { type: 'bars', bars: [Object.assign({ g: g }, o || {})] }; };                            // 長方形
const tile = function (rows, o) { return Object.assign({ type: 'xtiles', rows: rows }, o || {}); };                            // もじのタイル
const scale = function (left, right) { return { type: 'scale', left: left, right: right }; };                                  // てんびん
const xs = function (n) { const l = []; for (let i = 0; i < n; i++) l.push([i + 0.5, 'x']); return l; };                       // 長方形の マスの 下に x を 1つずつ
const E2 = ['', ''], E3 = ['', '', ''], E4 = ['', '', '', ''], E5 = ['', '', '', '', ''];
const gExpr = grid({ pad: [40, 5] }), gEval = grid({ pad: [5, 52] }), gDiv = grid({ pad: [40, 48] }), gMinus = grid({ pad: [5, 72] });
const gFrac1 = grid({ h: 42, pad: [58, 5], side: ['ひだり', 'みぎ'] }), gY = grid({ head: ['ひだり', 'みぎ'] });
const gFull = grid({ pad: [5, 52], mid: 2, span: [[0, 1, 'ひだり'], [2, 3, 'みぎ']] }), gFrac2 = grid({ h: 40, pad: [5, 52], mid: 2, span: [[0, 1, 'ひだり'], [2, 2, 'みぎ']] });
const X5 = [['x', 'x', 'x', 'x', 'x'], ['x', 'x', '', '', '']], M1 = [[0, 0, '× (-1)'], [1, 1, '× (-1)']], S2 = [[0, 0, '- 2x'], [1, 1, '- 2x']], K6 = [[0, 0, '× 6'], [1, 1, '× 6'], [2, 2, '× 6']];
const T3 = [[0, 0, '× 3'], [1, 0, '× 3']], D2 = [[0, 1, '÷ 2'], [1, 1, '÷ 2']];
const F0 = ['5x', '-4', '2x', '+8'], F2 = [F0, ['5x', '-2x', '+8', '+4']], F3 = { down: [[2, 1], [1, 3]], box: [[1, 0, 1, 1], [1, 2, 1, 3]], foot: [[0, 1, '3x'], [2, 3, '12']] };
const Q0 = ['{x/2}', '{x/3}', '5'], Q2 = [Q0, ['3x', '2x', '30']], Q3 = { down: K6, box: [[1, 0, 1, 1]], foot: [[0, 1, '5x']] };
/* 長い 式の \n は、幅 320 の 画面で 切れない ように = の 前で 行を かえる しるし(文字は 資料の まま) */
/* 洞窟と 塔: = の 左と 右を 分ける 表、4つに 分けた 長方形 */
const area = function (side, top, cells, o) { return Object.assign({ type: 'area', side: side, top: top, cells: cells }, o || {}); };
const LR = [[0, 1, 'ひだり'], [2, 2, 'みぎ']], sys = function (base) { return grid(Object.assign({ mid: 2, span: LR, foot: [] }, base)); };
const gAdd = sys({ pad: [48, 5], side: 'たす' }), gAdd0 = sys({ pad: [48, 5] }), gScale = grid({ mid: 2, span: LR }), gSum = sys({ pad: [5, 58] }), gSd = sys({ pad: [44, 58] });
const A1 = ['3x', '+2y', '7'], A2 = ['2x', '-2y', '8'], X1 = [[0, 1], [1, 1]], K3 = [[0, 0, '× 3'], [1, 1, '× 3'], [2, 2, '× 3']], B1 = ['x', '+y', '7'], B2 = ['x', '-y', '1'], FB = [[0, 0, '2x'], [2, 2, '8']];
const C1 = ['2x', '+y', '8'], C2 = ['2x', '+6y', '18'], CS = { side: ['', '× 2'], x: [[0, 0], [1, 0]] }, C5 = [[1, 1, '5y'], [2, 2, '10']];
const by = function (l, s) { return l.map(function (v) { return [v, s]; }); }, two = function (n) { const l = []; for (let i = 0; i < n; i += 2) l.push([i, i + 2]); return l; };      // 長方形の 下の 文字を 同じ 字で / 2マスずつの 囲み
const PF = { boxes: two(6).concat([[6, 10]]), under: by([1, 3, 5], 'x').concat([[8, 'y']]), over: [] };
const X2 = [[0, 1], [1, 0]], SQ = { square: true }, SQB = { square: true, box: X2 };
const N4 = [['', ''], ['', '']], gPair = grid({ pad: [76, 5], foot: [], side: 'かけて 12' }), gPair0 = grid({ pad: [76, 5], foot: [] }), PR = [['12', '6', '4'], ['1', '2', '3']], gTwo = grid({ pad: [54, 5], side: ['まえ', 'うしろ'], foot: [] });
const TR = [['x^2', ''], ['', '-15']], HR = [['6x^2', '9x']], V1 = ['x^2', '+6x', '+9'], V3 = ['-x^2', '', '+1'];
/* 神殿と 大蔵 */
const gZero = grid({ pad: [5, 52], sep: [[0, 0, '×'], [0, 1, '= 0']] }), ZR = ['x - 3', 'x + 5'], Z2 = [[0, 0, '0'], [1, 1, '0']];
const nline = function (pts, arms) { return { type: 'line', from: 0, pts: pts, arms: !!arms }; };      // 数直線の 上の 点
const HC = [['x^2', '-5x']], gCoef = grid({ head: ['a', 'b', 'c'] }), CR = ['3x^2', '-5x', '+2'];
const gDisc = grid({ pad: [66, 58], sep: [[0, 0, '-']] }), DR = ['b^2', '4ac'], DL = ['a = 2', 'b = -3', 'c = -1'], QF = [['x^2', '+3x'], ['-4x', '-12']];
const gForm = grid({ pad: [62, 5] }), GR = ['-b', 'b^2 - 4ac', '2a'], GL = ['a = 1', 'b = 3', 'c = 1'];
const T2 = [[0, 0, '× 2'], [1, 0, '× 2']], DA = [[0, 1, '÷ a'], [1, 1, '÷ a']], SR = [['S', '2S', '{2S/a}'], ['{1/2}ah', 'ah', 'h']];
const gWord = grid({ pad: [66, 5], side: ['こすう', 'だいきん'], head: ['みかん', 'りんご', 'あわせて'] }), W1 = ['x', 'y', '10'], W2 = ['50x', '80y', '620'];
const otehon = {
  /* ---- もじの草原 ---- */
  'hj-letter-expr': {
    title: '文字を 使った 式',
    think: ['x は、まだ 分からない 数の 代わりに 使う 文字。', '数の ときと 同じように 式を 考える。80 × x は 80x と 書く。'],
    q: '1こ 80円の パンを xこと、120円の ジュースを 1つ 買う。合計は 何円か。x の 式で 表せ。', fig: gExpr([E3, E3]),
    steps: [
      { e: '80 × 2 + 120', t: 'もし パンが 2こなら、この 式', fig: gExpr([['80 × 2', '+', '120'], E3], { side: ['2こ', ''] }) },
      { e: '80 × x + 120', t: '2 の 所を x に 変える', fig: gExpr([['80 × 2', '+', '120'], ['80 × x', '+', '120']], { side: ['2こ', 'xこ'], down: [[0.24, 0.24]] }) },
      { e: '80x + 120', t: '× を はぶいて、数を 前に 書く', fig: gExpr([['80 × 2', '+', '120'], ['80x', '+', '120']], { side: ['2こ', 'xこ'], box: [[1, 0, 1, 0]] }) }],
    ans: '80x + 120',
    after: [
      { head: '1こ x円なら', e: 'x × 3 + 100 = 3x + 100', t: 'x が 後ろでも 前でも、3x と 書く', fig: null },
      { head: 'シールの 問題なら', e: '40 + 3 × x = 3x + 40', t: '足す 順番は 変えて よい', fig: null }],
    next: 'もし x が 2 なら、と 考えよう'
  },
  'hj-letter-eval': {
    title: '文字に 数を 入れる',
    think: ['3x は、3 × x の こと。x の 所に、数を 入れて 計算する。', '負の数は、かっこを 付けて 入れると、符号を まちがえにくい。'],
    q: 'x = -4 の とき、3x の 値を 求めよ。', same: { expr: '3x', text: 'x = -4 の とき' }, fig: gEval([['3x', '', ''], E3]),
    steps: [
      { e: '3x = 3 × x', t: 'かくれて いる × を 書く', fig: gEval([['3', '×', 'x'], E3]) },
      { e: '3 × x = 3 × (-4)', t: 'x の 所に (-4) を 入れる', fig: gEval([['3', '×', 'x'], ['3', '×', '(-4)']], { down: [[2, 2]], box: [[1, 2, 1, 2]] }) },
      { e: '3 × (-4) = -12', t: '- が 1つなので、答えは -', fig: gEval([['3', '×', 'x'], ['3', '×', '(-4)']], { down: [[2, 2]], box: [[1, 2, 1, 2]], label: '-12' }) }],
    ans: '-12',
    after: [
      { head: '前が マイナスなら', e: '-2x = -2 × (-4) = 8', t: '- が 2つなので、答えは +', fig: null },
      { head: '後ろに 数が あるなら', e: '3x + 5 = -12 + 5 = -7', t: 'かけ算の あとに、5 を 足す', fig: null }],
    next: 'かっこを 付けて 入れて みよう'
  },
  'hj-letter-collect': {
    title: '同じ 文字を まとめる',
    think: ['x を 1つの まとまりと 見て、いくつ あるかを 数える。', '3x + 5 は、x と ただの 数なので、1つに まとめられない。'],
    q: '3x + 2x', fig: bar(['.....'], { under: xs(5) }),
    steps: [
      { e: '3x = x + x + x', t: 'x が 3つ', fig: bar(['bbb..'], { under: xs(5), label: '3x' }) },
      { e: '2x = x + x', t: 'x が 2つ', fig: bar(['bbbyy'], { under: xs(5), label: '3x + 2x' }) },
      { e: '3 + 2 = 5', t: '合わせて、x が 5つ', fig: bar(['bbbyy'], { under: xs(5), label: '3x + 2x', boxes: [[0, 5]] }) },
      { e: '3x + 2x = 5x', t: 'x は そのまま。x^2 では ない', fig: bar(['bbbyy'], { under: xs(5), label: '5x', boxes: [[0, 5]] }) }],
    ans: '5x',
    after: [
      { head: 'ひく 方が 大きいなら', e: '3x - 5x = -2x', t: '3 - 5 = -2 なので -2x', fig: { type: 'line', from: 3, go: [[3, -2, '-5']], to: -2, mark: -2, label: '-2x' } },
      { head: 'x だけが あるなら', e: '5x + x = 6x', t: 'x は 1つ。1x とは 書かず、x と 書く', fig: bar(['bbbbby'], { under: xs(6), label: '6x' }) }],
    next: 'x が いくつ あるかを 数えよう'
  },
  'hj-letter-dist': {
    title: 'かっこの 前の 数',
    think: ['2(3x + 4) は、かっこの 中の 3x + 4 が 2つ分 ある こと。', '3x も 4 も 2つずつ ある。だから、2 を 両方に かける。'],
    q: '2(3x + 4) = ax + b', fig: tile([[3, 4]], { label: '3x + 4' }),
    steps: [
      { e: '2(3x + 4) = (3x + 4) + (3x + 4)', t: 'かっこの 中が 2つ分', fig: tile([[3, 4], [3, 4]], { label: '2(3x + 4)' }) },
      { e: '2 × 3x = 6x', t: '3x が 2つで 6x', fig: tile([[3, 4], [3, 4]], { label: '2(3x + 4)', box: 'x', under: '6x' }) },
      { e: '2 × 4 = 8', t: '4 も 2つで 8', fig: tile([[3, 4], [3, 4]], { label: '2(3x + 4)', box: '1', under: '8' }) },
      { e: '2(3x + 4) = 6x + 8', t: 'a は 6、b は 8', fig: tile([[3, 4], [3, 4]], { label: '6x + 8', box: '1', under: '8' }) }],
    ans: 'a = 6、b = 8',
    after: [
      { head: '中が ひき算なら', e: '3(2x - 5) = 6x - 15', t: '- 15 は + (-15)。b は -15', fig: null },
      { head: '前が マイナスなら', e: '-3(2x - 5) = -6x + 15', t: '-3 を 両方に かける。- が 2つで +', fig: null }],
    next: 'かっこの 中の 両方に かけよう'
  },
  /* ---- しすうの草原 ---- */
  'hj-mono-mul': {
    title: 'x の かけ算',
    think: ['x^2 は x を 2つ かけた 数。x^3 は x を 3つ かけた 数。', 'かける 順番は 変えて よい。だから、数どうし、x どうしで まとめる。'],
    q: '3x^2 × 4x^3 = ax^{k}', fig: bar(['.....']),
    steps: [
      { e: '3x^2 = 3 × x × x', t: 'x を 2つ かけて いる', fig: bar(['bb...'], { under: xs(2), label: 'x^2' }) },
      { e: '4x^3 = 4 × x × x × x', t: 'x を 3つ かけて いる', fig: bar(['bbyyy'], { under: xs(5), label: 'x^2 × x^3' }) },
      { e: '3 × 4 = 12', t: '数どうしを かける' },
      { e: '3x^2 × 4x^3 = 12x^5', t: 'x は 2 + 3 で 5つ。k は 5', fig: bar(['bbyyy'], { under: xs(5), label: 'x^5', boxes: [[0, 5]] }) }],
    ans: 'a = 12、k = 5',
    after: [
      { head: '指数が ない x なら', e: '3x × 4x^2 = 12x^3', t: '3x の x は 1つ。1 + 2 で 3つ', fig: bar(['byy'], { under: xs(3), label: 'x^3' }) },
      { head: '- が あるなら', e: '3x^2 × (-4x^3) = -12x^5', t: '- が 1つなので、a は -12', fig: null }],
    next: 'x を いくつ かけて いるかな'
  },
  'hj-mono-pow': {
    title: 'かっこの 2乗',
    think: ['2乗は、かっこの 中の 全部を 2つ かける こと。', '中には 3 も x^3 も ある。だから、どちらも 2つずつ かける。'],
    q: '(3x^3)^2 = ax^{k}', fig: bar(['bbb'], { cell: 'x', label: 'x^3' }),
    steps: [
      { e: '(3x^3)^2 = 3x^3 × 3x^3', t: 'かっこの 中を 2つ かける', fig: bar(['bbb', 'yyy'], { cell: 'x', label: 'x^3 × x^3' }) },
      { e: '3 × 3 = 9', t: '3 も 2つ。3 の 2倍では ない' },
      { e: 'x^3 × x^3 = x^6', t: 'x が 3つずつ 2組で、6つ', fig: bar(['bbb', 'yyy'], { cell: 'x', label: 'x^6', boxes: [[0, 3, 0, 2]] }) },
      { e: '(3x^3)^2 = 9x^6', t: 'a は 9、k は 6' }],
    ans: 'a = 9、k = 6',
    after: [
      { head: '- が あるなら', e: '(-3x^3)^2 = 9x^6', t: '- も 2つ かけるので、a は 9', fig: null },
      { head: '3乗なら', e: '(2x^2)^3 = 2x^2 × 2x^2 × 2x^2 = 8x^6', t: 'どちらも 3つずつ かける', fig: null }],
    next: '数にも x にも かかるよ'
  },
  'hj-mono-div': {
    title: 'x の わり算',
    think: ['わり算は 分数に 直せる。上と 下に ある 同じ x は、約分できる。', '5つの x から 2つが 消える。だから、残る x は 3つ。'],
    q: '12x^5 ÷ 3x^2 = ax^{k}', fig: gDiv([E5, E5]),
    steps: [
      { e: '12x^5 ÷ 3x^2 = {12x^5/3x^2}', t: 'わり算を 分数に 直す', fig: gDiv(X5, { side: ['うえ', 'した'] }) },
      { e: '12 ÷ 3 = 4', t: '数どうしを わる' },
      { e: 'x^5 ÷ x^2 = x^3', t: 'x は 5 - 2 で、3つ 残る', fig: gDiv(X5, { side: ['うえ', 'した'], x: [[0, 0], [0, 1], [1, 0], [1, 1]], box: [[0, 2, 0, 4]], label: 'x^3' }) },
      { e: '12x^5 ÷ 3x^2 = 4x^3', t: 'a は 4、k は 3' }],
    ans: 'a = 4、k = 3',
    after: [
      { head: '指数が ない x なら', e: '12x^5 ÷ 3x = 4x^4', t: '3x の x は 1つ。5 - 1 で 4つ', fig: null },
      { head: '- が あるなら', e: '-12x^5 ÷ 3x^2 = -4x^3', t: '- が 1つなので、a は -4', fig: null }],
    next: 'x が いくつ 残るかを 数えよう'
  },
  'hj-minus-paren': {
    title: 'かっこの 前の マイナス',
    think: ['前の - は、かっこの 中の 全部に -1 を かける しるし。', '-1 を かけると、+ は - に、- は + に 変わる。'],
    q: '-(3x - 4) = ax + b', fig: gMinus([['3x', '-4'], E2]),
    steps: [
      { e: '-(3x - 4) = (-1) × (3x - 4)', t: '- を、-1 の かけ算に 直す', fig: gMinus([['3x', '-4'], E2], { down: M1 }) },
      { e: '(-1) × 3x = -3x', t: '前の 3x に かける', fig: gMinus([['3x', '-4'], ['-3x', '']], { down: M1 }) },
      { e: '(-1) × (-4) = 4', t: '後ろの -4 にも。- が 2つで +', fig: gMinus([['3x', '-4'], ['-3x', '+4']], { down: M1, box: [[1, 1, 1, 1]] }) },
      { e: '-(3x - 4) = -3x + 4', t: 'a は -3、b は 4', fig: gMinus([['3x', '-4'], ['-3x', '+4']], { down: M1, box: [[1, 1, 1, 1]], label: '-3x + 4' }) }],
    ans: 'a = -3、b = 4',
    after: [
      { head: '中が たし算なら', e: '-(3x + 4) = -3x - 4', t: '- 4 は + (-4) と 同じ。b は -4', fig: gMinus([['3x', '+4'], ['-3x', '-4']], { down: M1, label: '-3x - 4' }) },
      { head: '順番が 逆なら', e: '-(4 - 3x) = 3x - 4', t: 'a は x の 前の 数なので 3', fig: null }],
    next: '中の 符号を 全部 見て みよう'
  },
  /* ---- いこうの森 1階 ---- */
  'hj-eq-add': {
    title: 'x に 入る 数',
    think: ['= は、左と 右が 同じ 大きさの しるし。x に 入る 数を さがす。', '両方から 同じ 数を ひいても つりあう。すると、x だけが 残る。'],
    q: 'x + 3 = 7', fig: scale({ x: 1, n: 3 }, { n: 7 }),
    steps: [
      { e: 'x + 3 = 7', t: '左と 右が つりあって いる' },
      { e: 'x + 3 - 3 = 7 - 3', t: '両方から 3 を ひく', fig: scale({ x: 1, n: 3, cut: [0, 3] }, { n: 7, cut: [0, 3] }) },
      { e: 'x = 4', t: '左は x だけに なった', fig: scale({ x: 1 }, { n: 4 }) }],
    ans: 'x = 4',
    after: [
      { head: 'x - 3 = 5 なら', e: 'x = 5 + 3 = 8', t: '両方に 3 を 足す', fig: null },
      { head: '3 = x + 7 なら', e: 'x = 3 - 7 = -4', t: 'x が 右でも 同じ。負の数にも なる', fig: null }],
    next: 'x だけを 残すには どう するかな'
  },
  'hj-eq-mul': {
    title: 'x 1つ分は いくつ',
    think: ['3x は、x が 3つ ある こと。x 1つ分の 大きさを さがす。', '両方を 同じ 数で わっても つりあう。だから、3 で わる。'],
    q: '3x = 12', fig: scale({ x: 3 }, { n: 12 }),
    steps: [
      { e: '3x = 12', t: 'x 3つ分が 12' },
      { e: '3x ÷ 3 = 12 ÷ 3', t: '両方を 3 で わる', fig: scale({ x: 3, group: 3 }, { n: 12, group: 3 }) },
      { e: 'x = 4', t: 'x 1つ分は 4', fig: scale({ x: 1 }, { n: 4 }) }],
    ans: 'x = 4',
    after: [
      { head: '-3x = 12 なら', e: 'x = 12 ÷ (-3) = -4', t: '-3 で わる。- が 1つで -', fig: null },
      { head: '-x = 5 なら', e: 'x = 5 ÷ (-1) = -5', t: '-x は -1 × x。だから -1 で わる', fig: null }],
    next: '何で わると x 1つに なるかな'
  },
  'hj-eq-frac1': {
    title: '分数を 消して 解く',
    think: ['{2/3}x に 3 を かけると 2x。分母（下の 数）が 消える。', 'つりあった ままに するため、右にも 同じ 3 を かける。'],
    q: '{2/3}x = 4', fig: gFrac1([['{2/3}x', '', ''], ['4', '', '']]),
    steps: [
      { e: '3 × {2/3}x = 3 × 4', t: '左にも 右にも 3 を かける', fig: gFrac1([['{2/3}x', '', ''], ['4', '', '']], { go: T3 }) },
      { e: '2x = 12', t: '分母が 消えた', fig: gFrac1([['{2/3}x', '2x', ''], ['4', '12', '']], { go: T3 }) },
      { e: 'x = 12 ÷ 2 = 6', t: '両方を 2 で わる', fig: gFrac1([['{2/3}x', '2x', 'x'], ['4', '12', '6']], { go: T3.concat(D2) }) }],
    ans: 'x = 6',
    after: [
      { head: '{1/3}x = 4 なら', e: 'x = 3 × 4 = 12', t: '3 を かけると、もう x だけに なる', fig: null },
      { head: '-{2/3}x = 4 なら', e: 'x = 12 ÷ (-2) = -6', t: '3 を かけて -2x = 12。-2 で わる', fig: null }],
    next: '右にも 同じ 数を かけよう'
  },
  /* ---- いこうの森 2階 ---- */
  'hj-eq-move': {
    title: 'x の 項を 集める',
    think: ['2x のような x の まとまりを、x の 項と いう。左に 集めたい。', '両方から 2x を ひくと、右の 2x が 消えて、左に - 2x が 出る。'],
    q: '5x = 2x + 9 → ax = 9', same: { expr: '5x = 2x + 9' }, fig: scale({ x: 5 }, { x: 2, n: 9 }),
    steps: [
      { e: '5x - 2x = 2x + 9 - 2x', t: '両方から 2x を ひく', fig: scale({ x: 5, cut: [2, 0] }, { x: 2, n: 9, cut: [2, 0] }) },
      { e: '5x - 2x = 9', t: '右の 2x が 消えて、左に - 2x が 残る', fig: scale({ x: 3, label: '5x - 2x' }, { n: 9 }) },
      { e: '3x = 9', t: '5 - 2 = 3 なので、a は 3', fig: scale({ x: 3, label: '3x' }, { n: 9 }) }],
    ans: 'a = 3',
    after: [
      { head: '5x = -2x + 14 なら', e: '5x + 2x = 14', t: '両方に 2x を 足す。a は 7', fig: null },
      { head: '2x = 9 + 5x なら', e: '2x - 5x = 9', t: '2 - 5 = -3 なので、a は -3', fig: null }],
    next: '右の x を 消すには どう するかな'
  },
  'hj-formula-y': {
    title: 'y だけを 残す',
    think: ['x + 3 = 7 では x だけを 残す。こんどは y だけを 残す。', '方程式と 同じ。2x が じゃまなので、両方から 2x を ひく。'],
    q: '2x + y = 6 → y = ax + b', same: { expr: '2x + y = 6' }, fig: gY([['2x + y', '6'], E2]),
    steps: [
      { e: '2x + y - 2x = 6 - 2x', t: '両方から 2x を ひく', fig: gY([['2x + y', '6'], E2], { down: S2 }) },
      { e: 'y = 6 - 2x', t: '左は y だけに なった', fig: gY([['2x + y', '6'], ['y', '6 - 2x']], { down: S2 }) },
      { e: 'y = -2x + 6', t: 'x の 項を 前に 書く。a は -2、b は 6', fig: gY([['2x + y', '6'], ['y', '-2x + 6']], { down: S2 }) }],
    ans: 'a = -2、b = 6',
    after: [
      { head: 'y - 3x = 5 なら', e: 'y = 3x + 5', t: '両方に 3x を 足す', fig: null },
      { head: '-4 = 2x + y なら', e: 'y = -2x - 4', t: 'y が 右でも 同じ。b は -4', fig: null }],
    next: 'どちらに 動かすか 見て みよう'
  },
  'hj-eq-move-pick': {
    title: '= を こえると 符号が 変わる',
    think: ['項を = の 反対がわへ 動かす ことを、移項と いう。', '移項すると、+ の 項は - に、- の 項は + に なる。'],
    q: '4x + 3 = 2x + 9', fig: null,
    steps: [
      { e: '4x - 2x + 3 = 9', t: '右の 2x を 左へ。- 2x に なる' },
      { e: '4x - 2x = 9 - 3', t: '左の + 3 を 右へ。- 3 に なる' },
      { e: '2x = 6', t: '計算すると、x は 3。もとの 式にも 合う' }],
    ans: '4x - 2x = 9 - 3',
    after: [{ head: '5x - 3 = 2x + 9 なら', e: '5x - 2x = 9 + 3', t: '左の - 3 は、右へ 動かすと + 3' }],
    next: 'どの 項が = を こえたかな'
  },
  /* ---- いこうの森 ボス ---- */
  'hj-eq-full': {
    title: '文字は 左、数は 右',
    think: ['x の 項は 左に、数は 右に 集める。すると「3x = 12」の 形に なる。', '両方に 同じ ことを すれば つりあう。だから、1つずつ 動かせる。'],
    q: '5x - 4 = 2x + 8', fig: gFull([F0, E4]),
    steps: [
      { e: '5x - 2x - 4 = 8', t: '両方から 2x を ひく', fig: gFull([F0, ['5x', '-2x', '', '']], { down: [[2, 1]] }) },
      { e: '5x - 2x = 8 + 4', t: '両方に 4 を 足す', fig: gFull(F2, { down: F3.down }) },
      { e: '3x = 12', t: '左と 右を それぞれ まとめる', fig: gFull(F2, F3) },
      { e: 'x = 12 ÷ 3 = 4', t: '両方を 3 で わる', fig: gFull(F2, Object.assign({ label: 'x = 4' }, F3)) },
      { e: '5 × 4 - 4 = 2 × 4 + 8', t: 'もとの 式に 4 を 入れる。どちらも 16', fig: gFull(F2, Object.assign({ label: 'x = 4' }, F3, { span: [[0, 1, 'ひだり 16'], [2, 3, 'みぎ 16']] })) }],
    ans: 'x = 4',
    after: [
      { head: '2x + 3 = 5x - 9 なら', e: '2x - 5x = -9 - 3', t: '-3x = -12 なので、x は 4', fig: null },
      { head: '8 + 3x = x - 2 なら', e: '3x - x = -2 - 8', t: '数が 先でも 同じ。x は -5', fig: null }],
    next: 'さいごに 入れて 確かめよう'
  },
  'hj-eq-frac2': {
    title: '分母を 消して 解く',
    think: ['2 と 3 の どちらでも わり切れる 6 を かけると、分母が 消える。', 'つりあった ままに するため、右の 5 にも 6 を かける。'],
    q: '{x/2} + {x/3} = 5', fig: gFrac2([Q0, E3]),
    steps: [
      { e: '6 × {x/2} + 6 × {x/3} = 6 × 5', t: '全部に 6 を かける。右にも かける', fig: gFrac2([Q0, E3], { down: K6 }) },
      { e: '3x + 2x = 30', t: '6 ÷ 2 = 3、6 ÷ 3 = 2', fig: gFrac2(Q2, { down: K6 }) },
      { e: '5x = 30', t: 'x の 項を まとめる', fig: gFrac2(Q2, Q3) },
      { e: 'x = 30 ÷ 5 = 6', t: '両方を 5 で わる', fig: gFrac2(Q2, Object.assign({ label: 'x = 6' }, Q3)) }],
    ans: 'x = 6',
    after: [
      { head: '{x/2} = {x/5} + 3 なら', e: '5x = 2x + 30', t: '全部に 10 を かける。あとは 同じ', fig: null },
      { head: '{2x/3} + {x/2} = 7 なら', e: '4x + 3x = 42', t: '6 ÷ 3 = 2 なので、2x の 2倍で 4x', fig: null }],
    next: '右にも かけるのを わすれずに'
  },
  /* ---- れんりつの洞窟 ---- */
  'hj-sys-add': {
    title: '足して 文字を 消す',
    think: ['2つの 式の 両方に 合う x と y を さがす。まず 文字を 1つに する。', '= の 左どうし、右どうしを 足しても、つりあった まま。'],
    q: '3x + 2y = 7、2x - 2y = 8 → ax = 15', same: { expr: '3x + 2y = 7、2x - 2y = 8' }, fig: gAdd0([A1, A2]),
    steps: [
      { e: '(3x + 2y) + (2x - 2y) = 7 + 8', t: '左どうし、右どうしを 足す', fig: gAdd([A1, A2], { join: [0, 1, 2] }) },
      { e: '2y - 2y = 0', t: 'y の 項は 消える', fig: gAdd([A1, A2], { join: [0, 1, 2], x: X1 }) },
      { e: '3x + 2x = 5x', t: 'x が 3つと 2つで 5つ', fig: gAdd([A1, A2], { join: [0, 1, 2], x: X1, foot: [[0, 0, '5x']] }) },
      { e: '5x = 15', t: 'だから、a は 5', fig: gAdd([A1, A2], { join: [0, 1, 2], x: X1, foot: [[0, 0, '5x'], [2, 2, '15']] }) }],
    ans: 'a = 5',
    after: [
      { head: 'x + 3y = 7、-x + y = 1 なら', e: '4y = 8', t: '消えるのは x。a は 3 + 1 で 4', fig: null },
      { head: '-3x + y = 5、-x - y = 3 なら', e: '-4x = 8', t: '-3 と -1 を 足す。a は -4', fig: null }],
    next: 'どちらの 文字が 消えるかな'
  },
  'hj-sys-which': {
    title: '足す？ ひく？',
    think: ['文字の 前の 数の、大きさが 同じ 文字を さがす。', '符号が ちがえば 足す。符号も 同じなら ひく。どちらも 0 に なる。'],
    q: '3x + 2y = 16、x + 2y = 8', fig: { type: 'grid', cols: 3, rows: [['3x', '+2y', '16'], ['x', '+2y', '8']], mid: 2 },
    steps: [
      { e: '2y = 2y', t: 'y の 前の 数が、どちらも 2', fig: { type: 'grid', cols: 3, rows: [['3x', '+2y', '16'], ['x', '+2y', '8']], mid: 2, box: [[0, 1, 1, 1]] } },
      { e: '2y - 2y = 0', t: '符号も 同じなので、ひくと 消える', fig: { type: 'grid', cols: 3, rows: [['3x', '+2y', '16'], ['x', '+2y', '8']], mid: 2, x: [[0, 1], [1, 1]] } },
      { e: '3x - x = 2x', t: '残るのは x だけ', fig: { type: 'grid', cols: 3, rows: [['3x', '+2y', '16'], ['x', '+2y', '8']], mid: 2, x: [[0, 1], [1, 1]], foot: [[0, 0, '2x'], [2, 2, '8']] } }],
    ans: 'ひくと y が 消える',
    after: [{ head: '3x + 2y = 7、5x - 2y = 1 なら', e: '2y - 2y = 0', t: '+2y と -2y。足すと y が 消える', fig: null }],
    next: '前の 数を くらべて みよう'
  },
  'hj-sys-scale': {
    title: '式を 何倍か する',
    think: ['両方を 3倍しても、つりあった まま。x の 前の 数は 3 に なる。', '左には 2つの 項が ある。だから、両方の 項に 3 を かける。'],
    q: 'x + 2y = 5 を 3倍 → 3x + ay = b', same: { expr: 'x + 2y = 5', text: '両方を 3倍すると、3x + ay = b' }, fig: gScale([['x', '+2y', '5'], E3]),
    steps: [
      { e: '3 × (x + 2y) = 3 × 5', t: '左の 全部と 右に 3 を かける', fig: gScale([['x', '+2y', '5'], E3], { down: K3 }) },
      { e: '3 × 2y = 6y', t: '2y が 3つで 6y', fig: gScale([['x', '+2y', '5'], ['3x', '+6y', '']], { down: K3 }) },
      { e: '3x + 6y = 15', t: 'a は 6、b は 15', fig: gScale([['x', '+2y', '5'], ['3x', '+6y', '15']], { down: K3 }) }],
    ans: 'a = 6、b = 15',
    after: [
      { head: '3x - 4y = 2 を 2倍 なら', e: '6x - 8y = 4', t: 'y の 前の 数は - も 付けて -8', fig: null }],
    next: '右にも かけるのを わすれずに'
  },
  'hj-sys-subst': {
    title: '同じ 大きさに 入れかえる',
    think: ['y = 2x は、y と 2x が 同じ 大きさと いう こと。', 'だから、y を 2x に 入れかえて よい。これを 代入と いう。'],
    q: '3x + 2y = 14、y = 2x → ax = 14', same: { expr: '3x + 2y = 14', text: 'y = 2x を' }, fig: bar(['bbbyyyy'], { under: xs(3).concat(by([4, 6], 'y')), boxes: [[3, 5], [5, 7]] }),
    steps: [
      { e: '3x + 2y = 3x + 2 × 2x', t: 'y の 所に 2x を 入れる', fig: bar(['bbbyyyy'], { under: xs(3).concat(by([4, 6], '2x')), boxes: [[3, 5], [5, 7]] }) },
      { e: '2 × 2x = 4x', t: '2x が 2つで 4x', fig: bar(['bbbyyyy'], { under: xs(7), boxes: [[3, 5], [5, 7]], label: '4x' }) },
      { e: '3x + 4x = 7x', t: '7x = 14 に なる。a は 7', fig: bar(['bbbyyyy'], { under: xs(7), boxes: [[0, 7]], label: '7x' }) }],
    ans: 'a = 7',
    after: [
      { head: '2x + y = 14、x = 3y なら', e: '6y + y = 7y', t: 'x の 所に 3y を 入れる。a は 7', fig: null },
      { head: '4x + 3y = -6、y = -2x なら', e: '4x - 6x = -2x', t: '3 × (-2x) = -6x。a は -2', fig: null }],
    next: 'どの 文字を 入れかえるかな'
  },
  'hj-sys-back': {
    title: 'もう 1つの 文字を 求める',
    think: ['x が 2 だと 分かって いる。だから、x の 所に 2 を 入れて よい。', 'すると、文字は y だけ。いつもの 方程式に なる。'],
    q: '3x + y = 10、x = 2', same: { expr: '3x + y = 10', text: 'x = 2 の とき' }, fig: bar(['..........'], { under: [], over: [], label: '10' }),
    steps: [
      { e: '3 × 2 + y = 10', t: 'x の 所に 2 を 入れる', fig: bar(['bbbbbb....'], { under: by([1, 3, 5], 'x'), over: [], boxes: two(6), label: '10' }) },
      { e: '6 + y = 10', t: '3 × 2 = 6', fig: bar(['bbbbbb....'], { under: by([1, 3, 5], 'x'), over: [[3, '6']], boxes: two(6), label: '10' }) },
      { e: 'y = 10 - 6 = 4', t: '両方から 6 を ひく', fig: bar(['bbbbbbyyyy'], { under: by([1, 3, 5], 'x').concat([[8, 'y']]), over: [[3, '6']], boxes: two(6), label: ['10', 'y = 4'] }) }],
    ans: 'y = 4',
    after: [
      { head: 'x + 4y = 3、y = 2 なら', e: 'x = 3 - 8 = -5', t: 'y の 所に 2 を 入れる。4 × 2 = 8', fig: null },
      { head: '-3x + y = 2、x = -2 なら', e: 'y = 2 - 6 = -4', t: 'かっこを 付ける。-3 × (-2) = 6', fig: null }],
    next: '分かって いる 数を 入れて みよう'
  },
  'hj-sys-check': {
    title: '入れて 確かめる',
    think: ['連立方程式の 解は、2つの 式の 両方に 合う x と y の 組。', '片方だけに 合う 組は、解では ない。かならず 両方に 入れる。'],
    q: 'x + 2y = 7、x - y = 1', fig: { type: 'grid', cols: 2, rows: [['', ''], ['', '']], side: ['x = 5、y = 1', 'x = 3、y = 2'], head: ['x + 2y', 'x - y'], pad: [110, 20] },
    steps: [
      { e: '5 + 2 × 1 = 7', t: 'x = 5、y = 1 は、1つ目に 合う', fig: { type: 'grid', cols: 2, rows: [['7', ''], ['', '']], side: ['x = 5、y = 1', 'x = 3、y = 2'], head: ['x + 2y', 'x - y'], pad: [110, 20] } },
      { e: '5 - 1 = 4', t: '2つ目は 1 に ならない。だから ちがう', fig: { type: 'grid', cols: 2, rows: [['7', '4'], ['', '']], x: [[0, 1]], side: ['x = 5、y = 1', 'x = 3、y = 2'], head: ['x + 2y', 'x - y'], pad: [110, 20] } },
      { e: '3 + 2 × 2 = 7', t: 'x = 3、y = 2 は、1つ目に 合う', fig: { type: 'grid', cols: 2, rows: [['7', '4'], ['7', '']], x: [[0, 1]], side: ['x = 5、y = 1', 'x = 3、y = 2'], head: ['x + 2y', 'x - y'], pad: [110, 20] } },
      { e: '3 - 2 = 1', t: '2つ目にも 合う。これが 答え', fig: { type: 'grid', cols: 2, rows: [['7', '4'], ['7', '1']], x: [[0, 1]], box: [[1, 0, 1, 1]], side: ['x = 5、y = 1', 'x = 3、y = 2'], head: ['x + 2y', 'x - y'], pad: [110, 20] } }],
    ans: 'x = 3、y = 2',
    next: '2つとも 確かめよう'
  },
  'hj-sys-addsub': {
    title: '足すだけで 解ける',
    think: ['+ y と - y は、足すと 0。だから、式を 足すと y が 消える。', 'x が 分かったら、もとの 式に 入れて y を 求める。'],
    q: 'x + y = 7、x - y = 1', fig: gSum([B1, B2]),
    steps: [
      { e: '(x + y) + (x - y) = 7 + 1', t: '左どうし、右どうしを 足す', fig: gSum([B1, B2], { x: X1 }) },
      { e: 'x = 8 ÷ 2 = 4', t: '2x = 8 なので、2 で わる', fig: gSum([B1, B2], { x: X1, foot: FB, label: 'x = 4' }) },
      { e: '4 + y = 7', t: '上の 式の x に 4 を 入れる', fig: gSum([['4', '+y', '7'], B2], { box: [[0, 0, 0, 0]], foot: FB, label: 'x = 4' }) },
      { e: 'y = 7 - 4 = 3', t: 'x は 4、y は 3', fig: gSum([['4', '+y', '7'], B2], { box: [[0, 0, 0, 0]], foot: FB, label: ['x = 4', 'y = 3'] }) },
      { e: '4 - 3 = 1', t: '下の 式に 入れても 合う', fig: gSum([['4', '+3', '7'], ['4', '-3', '1']], { foot: FB, label: ['x = 4', 'y = 3'] }) }],
    ans: 'x = 4、y = 3',
    after: [
      { head: '2x + 3y = 5、-2x + y = 7 なら', e: '4y = 12', t: 'x が 消える。y は 3、x は -2', fig: null },
      { head: '3x - y = 7、x + y = 5 なら', e: '4x = 12', t: 'x は 3。下の 式に 入れて y は 2', fig: null }],
    next: 'さいごに 2つとも 確かめよう'
  },
  'hj-sys-scaled': {
    title: 'そろえてから 消す',
    think: ['そのまま 足しても ひいても、x と y が 両方 残る。', '下の 式を 2倍すると、x の 前の 数が 2 に そろう。ひけば 消える。'],
    q: '2x + y = 8、x + 3y = 9', fig: gSd([C1, ['x', '+3y', '9']]),
    steps: [
      { e: '2x + 6y = 18', t: '下の 式を 2倍する。右も 2倍', fig: gSd([C1, C2], { side: ['', '× 2'] }) },
      { e: '(2x + 6y) - (2x + y) = 18 - 8', t: '上の 式を ひくと、x が 消える', fig: gSd([C1, C2], CS) },
      { e: 'y = 10 ÷ 5 = 2', t: '5y = 10 なので、5 で わる', fig: gSd([C1, C2], Object.assign({ foot: C5, label: 'y = 2' }, CS)) },
      { e: 'x = 9 - 6 = 3', t: '下の 式に 入れて x + 6 = 9', fig: gSd([C1, C2], Object.assign({ foot: C5, label: ['y = 2', 'x = 3'] }, CS)) },
      { e: '2 × 3 + 2 = 8', t: '上の 式に 入れても 合う' }],
    ans: 'x = 3、y = 2',
    after: [
      { head: '3x + 2y = 7、2x - y = 7 なら', e: '4x - 2y = 14', t: '下を 2倍。+ 2y と - 2y なので 足す', fig: null },
      { head: 'x - 2y = 4、3x + y = 5 なら', e: '3x - 6y = 12', t: '上を 3倍して、x の 前を 3 に そろえる', fig: null }],
    next: 'どちらを 何倍すると そろうかな'
  },
  'hj-sys-subst-full': {
    title: '代入して 解く',
    think: ['y と x + 2 は 同じ 大きさ。y を x + 2 に 入れかえる。', '文字が x だけに なるので、いつもの 方程式と 同じに 解ける。'],
    q: 'y = x + 2、3x + y = 10', fig: bar(['bbbbbbyyyy'], Object.assign({ label: '10' }, PF)),
    steps: [
      { e: '3x + (x + 2) = 10', t: 'y の 所に かっこを 付けて 入れる', fig: bar(['bbbbbbyyyy'], { boxes: two(10), under: by([1, 3, 5, 7], 'x').concat([[9, '2']]), over: [], label: '10' }) },
      { e: '4x = 10 - 2', t: '左を まとめ、両方から 2 を ひく', fig: bar(['bbbbbbyyyy'], { boxes: [[0, 8]], x: [8, 9], under: by([1, 3, 5, 7], 'x').concat([[9, '2']]), over: [[4, '4x']], label: '10' }) },
      { e: 'x = 8 ÷ 4 = 2', t: '両方を 4 で わる', fig: bar(['bbbbbbyyyy'], { boxes: [[0, 8]], x: [8, 9], under: by([1, 3, 5, 7], 'x').concat([[9, '2']]), over: [[4, '4x']], label: ['10', 'x = 2'] }) },
      { e: 'y = 2 + 2 = 4', t: '上の 式の x に 2 を 入れる', fig: bar(['bbbbbbyyyy'], Object.assign({ label: ['10', 'x = 2', 'y = 4'] }, PF)) },
      { e: '3 × 2 + 4 = 10', t: '下の 式に 入れても 合う' }],
    ans: 'x = 2、y = 4',
    after: [
      { head: 'x = 2y - 1、2x + y = 8 なら', e: '2(2y - 1) + y = 8', t: '2 を 両方に かける。y は 2、x は 3', fig: null },
      { head: 'y = 2x - 3、5x - y = 9 なら', e: '5x - (2x - 3) = 9', t: '- が 前に あるので、- 2x + 3 に なる', fig: null }],
    next: 'かっこを 付けて 入れて みよう'
  },
  /* ---- てんかいの塔 ---- */
  'hj-expand-mid': {
    title: '長方形で 考える',
    think: ['かけ算は、長方形の 広さと 同じ。たて x + 3、よこ x + 5 と 見る。', '4つに 分けると、x の 部分が 2つ できる。それを 足す。'],
    q: '(x + 3)(x + 5)\n = x^2 + ax + 15', same: { expr: '(x + 3)(x + 5) = x^2 + ax + 15' }, fig: area(['x', '3'], ['x', '5'], N4),
    steps: [
      { e: 'x × 5 = 5x', t: '右上の 広さ', fig: area(['x', '3'], ['x', '5'], [['', '5x'], ['', '']]) },
      { e: '3 × x = 3x', t: '左下の 広さ', fig: area(['x', '3'], ['x', '5'], [['', '5x'], ['3x', '']]) },
      { e: '5x + 3x = 8x', t: 'x の 部分を まとめる。a は 8', fig: area(['x', '3'], ['x', '5'], [['x^2', '5x'], ['3x', '15']], { box: X2 }) }],
    ans: 'a = 8',
    after: [
      { head: '(x + 3)(x - 5) = x^2 + ax - 15 なら', e: '-5x + 3x = -2x', t: '- も 付けて 足す。a は -2', fig: null },
      { head: '(x - 3)(x - 5) = x^2 + ax + 15 なら', e: '-5x - 3x = -8x', t: '- が 2つとも 残る。a は -8', fig: null }],
    next: 'x の 部分は どこと どこかな'
  },
  'hj-expand-sq': {
    title: '同じ かっこを 2つ',
    think: ['(x + 4)^2 は、x + 4 が 2つ。たても よこも x + 4。', '4つに 分けると、同じ 4x が 2つ できる。だから、2つ分 足す。'],
    q: '(x + 4)^2 = x^2 + ax + b', fig: area(['x', '4'], ['x', '4'], N4, SQ),
    steps: [
      { e: '(x + 4)^2 = (x + 4)(x + 4)', t: 'たても よこも x + 4' },
      { e: '4x + 4x = 8x', t: 'まん中の 部分は 2つ。a は 8', fig: area(['x', '4'], ['x', '4'], [['', '4x'], ['4x', '']], SQB) },
      { e: '4 × 4 = 16', t: '右下の 広さ。b は 16', fig: area(['x', '4'], ['x', '4'], [['', '4x'], ['4x', '16']], SQB) },
      { e: '(x + 4)^2 = x^2 + 8x + 16', t: '4つの 部分を 全部 足す', fig: area(['x', '4'], ['x', '4'], [['x^2', '4x'], ['4x', '16']], SQB) }],
    ans: 'a = 8、b = 16',
    after: [
      { head: '(x - 4)^2 = x^2 + ax + b なら', e: '(x - 4)^2 = x^2 - 8x + 16', t: 'a は -8。b は - が 2つで 16', fig: null }],
    next: 'まん中は 2つ あるよ'
  },
  'hj-expand-blank': {
    title: 'かくれた 数を さがす',
    think: ['かっこの かけ算を、長方形の 広さで 考える。', '右下の 広さは、かっこの 中の 2つの 数を かけた もの。'],
    q: '(x + 3)(x + a)\n = x^2 + 8x + 15', same: { expr: '(x + 3)(x + a) = x^2 + 8x + 15' }, fig: { type: 'area', top: ['x', 'a'], side: ['x', '3'], cells: [['x^2', ''], ['3x', '15']] },
    steps: [
      { e: '15 ÷ 3 = 5', t: '右下は 3 と a を かけて 15。a は 5', fig: { type: 'area', top: ['x', '5'], side: ['x', '3'], cells: [['x^2', '5x'], ['3x', '15']], box: [[1, 1]], fill: { '1,1': 'y' } } },
      { e: '3 + 5 = 8', t: 'たしかめ。x の 前の 数とも 合う', fig: { type: 'area', top: ['x', '5'], side: ['x', '3'], cells: [['x^2', '5x'], ['3x', '15']], box: [[0, 1], [1, 0]] } }],
    ans: 'a = 5',
    after: [{ head: '(x - 2)(x + a) = x^2 + 4x - 12 なら', e: '-12 ÷ (-2) = 6', t: 'マイナスどうしの わり算は プラス', fig: null }],
    next: 'さいごの 数から 考えよう'
  },
  'hj-expand-diff': {
    title: 'まん中が 消える',
    think: ['2つの かっこは、+ と - だけが ちがう。まん中の x の 項を 見る。', '- 10x と + 10x は、足すと 0。だから、はじめと さいごだけ 残る。'],
    q: '(2x + 5)(2x - 5)\n = ax^2 - b', same: { expr: '(2x + 5)(2x - 5) = ax^2 - b' }, fig: area(['2x', '+5'], ['2x', '-5'], N4),
    steps: [
      { e: '2x × 2x = 4x^2', t: '2 も 2つ かける。a は 4', fig: area(['2x', '+5'], ['2x', '-5'], [['4x^2', ''], ['', '']]) },
      { e: '-10x + 10x = 0', t: 'まん中は 消える', fig: area(['2x', '+5'], ['2x', '-5'], [['4x^2', '-10x'], ['+10x', '']], { x: X2 }) },
      { e: '5 × (-5) = -25', t: 'さいごは - 25', fig: area(['2x', '+5'], ['2x', '-5'], [['4x^2', '-10x'], ['+10x', '-25']], { x: X2 }) },
      { e: '(2x + 5)(2x - 5) = 4x^2 - 25', t: '- b と くらべて、b は 25' }],
    ans: 'a = 4、b = 25',
    after: [
      { head: '(3x - 4)(3x + 4) = ax^2 - b なら', e: '(3x - 4)(3x + 4) = 9x^2 - 16', t: 'かっこの 順番が 逆でも、同じに なる', fig: null }],
    next: '残るのは どれと どれかな'
  },
  'hj-factor-pair': {
    title: '2つの 数を さがす',
    think: ['かけて 12 に なる 組は 3つだけ。だから、先に ならべる。', 'その 中から、足して 7 に なる 組を さがす。'],
    q: '足して 7、かけて 12', fig: gPair0([E3, E3]),
    steps: [
      { e: '12 × 1 = 6 × 2 = 4 × 3', t: 'かけて 12 の 組は、この 3つ', fig: gPair(PR) },
      { e: '12 + 1 = 13', t: '7 では ない', fig: gPair(PR, { foot: [[0, 0, 'たして 13']] }) },
      { e: '6 + 2 = 8', t: '7 では ない', fig: gPair(PR, { foot: [[0, 0, 'たして 13'], [1, 1, 'たして 8']] }) },
      { e: '4 + 3 = 7', t: '7 に なった。4 と 3', fig: gPair(PR, { foot: [[0, 0, 'たして 13'], [1, 1, 'たして 8'], [2, 2, 'たして 7']], box: [[0, 2, 1, 2]] }) }],
    ans: '4 と 3',
    after: [
      { head: '足して -1、かけて -12 なら', e: '-4 + 3 = -1', t: 'かけて - だから、+ と - の 組', fig: null },
      { head: '足して -7、かけて 12 なら', e: '-4 + (-3) = -7', t: 'かけて +、足して - なら、両方 -', fig: null }],
    next: 'かけ算の 組から 始めよう'
  },
  'hj-factor-common': {
    title: 'かっこの 外に 出す',
    think: ['6x^2 にも 9x にも、同じ 3x が かくれて いる。それを 外に 出す。', 'かっこを 外す ことの 逆。中は、3x で わった もの。'],
    q: '6x^2 + 9x = 3x(ax + b)', fig: area([''], ['', ''], HR, { head: '' }),
    steps: [
      { e: '6x^2 = 3x × 2x', t: '3x が 2x こ分。a は 2', fig: area(['3x'], ['2x', ''], HR, { head: '' }) },
      { e: '9x = 3x × 3', t: '3x が 3つ分。b は 3', fig: area(['3x'], ['2x', '3'], HR, { head: '' }) },
      { e: '6x^2 + 9x = 3x(2x + 3)', t: '両方に ある 3x を 外に 出す', fig: area(['3x'], ['2x', '3'], HR, { head: '2x + 3' }) },
      { e: '3x × 2x + 3x × 3 = 6x^2 + 9x', t: 'かっこを 外すと、もとに もどる' }],
    ans: 'a = 2、b = 3',
    after: [
      { head: '6x + 9 = 3(ax + b) なら', e: '6x + 9 = 3(2x + 3)', t: '両方に あるのは 数の 3 だけ', fig: null },
      { head: '6x^2 - 9x = 3x(ax + b) なら', e: '6x^2 - 9x = 3x(2x - 3)', t: '-9x を 3x で わるので、b は -3', fig: null }],
    next: '両方に ある 数と 文字は 何かな'
  },
  'hj-factor-tri': {
    title: 'かっこの 形に もどす',
    think: ['かっこを 外す ことの 逆。まん中は 足した 数、後ろは かけた 数。', 'かけて -15 の 組を ならべて、足して 2 に なる ものを さがす。'],
    q: 'x^2 + 2x - 15\n = (x + a)(x + b)', same: { expr: 'x^2 + 2x - 15 = (x + a)(x + b)' }, fig: area(['x', ''], ['x', ''], TR, { label: '' }),
    steps: [
      { e: '15 × (-1) = 5 × (-3) = -15', t: 'かけて -15 の 組。- は 小さい 方' },
      { e: '15 + (-1) = 14', t: '2 では ない' },
      { e: '5 + (-3) = 2', t: '2 に なった。5 と -3', fig: area(['x', ''], ['x', ''], TR, { label: '5 と -3' }) },
      { e: 'x^2 + 2x - 15 = (x + 5)(x - 3)', t: 'さがした 数を かっこに 入れる', fig: area(['x', '+5'], ['x', '-3'], TR, { label: '5 と -3' }) },
      { e: '(x + 5)(x - 3) = x^2 + 5x - 3x - 15', t: 'かっこを 外して 確かめる', fig: area(['x', '+5'], ['x', '-3'], [['x^2', '-3x'], ['+5x', '-15']], { box: X2, label: ['5 と -3', '2x'] }) }],
    ans: 'a = 5、b = -3',
    after: [
      { head: 'x^2 - 7x + 12 = (x + a)(x + b) なら', e: 'x^2 - 7x + 12 = (x - 4)(x - 3)', t: 'かけて +、足して -。だから 両方 -', fig: null },
      { head: 'x^2 - x - 12 = (x + a)(x + b) なら', e: 'x^2 - x - 12 = (x - 4)(x + 3)', t: '- x の 前の 数は -1。足して -1', fig: null }],
    next: '先に かけた 数の 組を ならべよう'
  },
  'hj-expand-simplify': {
    title: '外してから まとめる',
    think: ['前と 後ろに 分けて、1つずつ かっこを 外す。', '後ろは 全部を ひくので、かっこに 入れた ままに して おく。'],
    q: '(x + 3)^2 - (x + 1)(x - 1)\n = ax + b', same: { expr: '(x + 3)^2 - (x + 1)(x - 1) = ax + b' }, fig: gTwo([E3, E3]),
    steps: [
      { e: '(x + 3)^2 = x^2 + 6x + 9', t: '前の かっこを 外す', fig: gTwo([V1, E3]) },
      { e: '(x + 1)(x - 1) = x^2 - 1', t: '後ろは、まん中が 消える', fig: gTwo([V1, ['x^2', '', '-1']]) },
      { e: 'x^2 + 6x + 9 - (x^2 - 1)\n = x^2 + 6x + 9 - x^2 + 1', t: '後ろの 符号を 全部 変える', fig: gTwo([V1, V3], { sign: [[1, 0], [1, 2]] }) },
      { e: 'x^2 + 6x + 9 - x^2 + 1 = 6x + 10', t: 'x^2 は 消える。a は 6、b は 10', fig: gTwo([V1, V3], { x: [[0, 0], [1, 0]], foot: [[1, 1, '6x'], [2, 2, '+10']] }) },
      { e: '(1 + 3)^2 - (1 + 1) × (1 - 1)\n = 6 + 10', t: 'x が 1 の とき、どちらも 16' }],
    ans: 'a = 6、b = 10',
    after: [
      { head: '(x + 2)^2 - (x + 1)(x + 5) = ax + b なら', e: 'x^2 + 4x + 4 - x^2 - 6x - 5\n = -2x - 1', t: '後ろは x^2 + 6x + 5。全部 ひく', fig: null },
      { head: '(x + 5)(x - 2) - (x + 1)(x - 1) = ax + b なら', e: 'x^2 + 3x - 10 - x^2 + 1 = 3x - 9', t: '前の まん中は 5 + (-2) = 3', fig: null }],
    next: 'ひく 方の 符号は だいじょうぶかな'
  },
  /* ---- ふたつの答えの神殿 ---- */
  'hj-quad-zero': {
    title: 'かけて 0 に なる とき',
    think: ['0 × 5 = 0、4 × 0 = 0。かけて 0 なら、どちらかが 0。', 'だから、1つ目の かっこが 0 か、2つ目の かっこが 0。'],
    q: '(x - 3)(x + 5) = 0', fig: gZero([ZR, E2]),
    steps: [
      { e: 'x - 3 = 0', t: '1つ目の かっこが 0 の とき', fig: gZero([ZR, E2], { box: [[0, 0, 0, 0]], down: [[0, 0, '0']] }) },
      { e: 'x = 3', t: '両方に 3 を 足す', fig: gZero([ZR, ['x = 3', '']], { down: [[0, 0, '0']] }) },
      { e: 'x + 5 = 0', t: '2つ目の かっこが 0 の とき', fig: gZero([ZR, ['x = 3', '']], { box: [[0, 1, 0, 1]], down: Z2 }) },
      { e: 'x = -5', t: '答えは 3 と -5 の 2つ', fig: gZero([ZR, ['x = 3', 'x = -5']], { down: Z2 }) }],
    ans: 'x = 3、-5',
    after: [
      { head: 'x(x - 5) = 0 なら', e: 'x = 0、x = 5', t: 'x も かけて いる 数。0 も 答え', fig: null }],
    next: 'どちらの かっこも 0 に して みよう'
  },
  'hj-quad-sqrt': {
    title: '2乗して 7 に なる 数',
    think: ['3 × 3 = 9 も、(-3) × (-3) = 9 も、同じ 9 に なる。', 'だから、2乗して 7 に なる 数も、+ と - の 2つ ある。'],
    q: 'x^2 = 7', fig: nline([]),
    steps: [
      { e: '(√7)^2 = 7', t: '√7 は、2乗すると 7 に なる 数', fig: nline([[2.6, '√7']]) },
      { e: '(-√7)^2 = 7', t: '-√7 も、2乗すると 7', fig: nline([[2.6, '√7'], [-2.6, '-√7']]) },
      { e: 'x = ±√7', t: '2つを まとめて ± と 書く', fig: nline([[2.6, '√7'], [-2.6, '-√7']], true) }],
    ans: 'x = ±√7',
    after: [
      { head: 'x^2 = 9 なら', e: 'x = ±√9 = ±3', t: '整数に なる ときは、√を 使わない', fig: nline([[3, '3'], [-3, '-3']], true) },
      { head: 'x^2 = 12 なら', e: 'x = ±√{12} = ±2√3', t: '12 = 4 × 3 なので、2 を 外に 出す', fig: null }],
    next: '- の 方も わすれずに'
  },
  'hj-quad-common': {
    title: 'もう 1つの 答えを さがす',
    think: ['x^2 にも 5x にも x が ある。だから、x を かっこの 外に 出せる。', '両方を x で わると、x = 0 の 答えが 消えて しまう。'],
    q: 'x^2 - 5x = 0', fig: area([''], ['', ''], HC, { head: '', label: '' }),
    steps: [
      { e: 'x^2 - 5x = x(x - 5)', t: '両方に ある x を 外に 出す', fig: area(['x'], ['x', '-5'], HC, { head: '', label: '' }) },
      { e: 'x(x - 5) = 0', t: 'かけて 0 なら、どちらかが 0', fig: area(['x'], ['x', '-5'], HC, { head: '', label: '= 0' }) },
      { e: 'x - 5 = 0', t: 'x = 0 では ない 方を 見る', fig: area(['x'], ['x', '-5'], HC, { head: 'x - 5', label: '= 0' }) },
      { e: 'x = 5', t: 'もう 1つの 答え', fig: area(['x'], ['x', '-5'], HC, { head: 'x - 5', label: ['= 0', 'x = 5'] }) }],
    ans: 'x = 5',
    after: [
      { head: '2x^2 - 6x = 0 なら', e: '2x(x - 3) = 0', t: '2x を 外に 出す。もう 1つは 3', fig: null },
      { head: 'x^2 + 4x = 0 なら', e: 'x(x + 4) = 0', t: 'x + 4 = 0 なので、もう 1つは -4', fig: null }],
    next: '両方に ある ものを 外に 出そう'
  },
  'hj-quad-coef': {
    title: '3つの 数を 読む',
    think: ['解の 公式は x = {-b ± √{b^2 - 4ac}/2a}。今は 覚えなくて よい。', '使うのは a、b、c だけ。どこに ある 数かを 読む。'],
    q: '3x^2 - 5x + 2 = 0', fig: gCoef([CR, E3]),
    steps: [
      { e: 'a = 3', t: 'x^2 の 前の 数', fig: gCoef([CR, ['3', '', '']]) },
      { e: 'b = -5', t: 'x の 前の 数。- も いっしょに 読む', fig: gCoef([CR, ['3', '-5', '']]) },
      { e: 'c = 2', t: 'x の ない 数', fig: gCoef([CR, ['3', '-5', '2']]) }],
    ans: 'a = 3、b = -5、c = 2',
    after: [
      { head: 'x^2 + 4x - 3 = 0 なら', e: 'a = 1、b = 4、c = -3', t: 'x^2 は 1つなので、a は 1', fig: gCoef([['x^2', '+4x', '-3'], ['1', '4', '-3']]) },
      { head: '2x^2 - 7x = 0 なら', e: 'a = 2、b = -7、c = 0', t: 'x の ない 数が ないので、c は 0', fig: gCoef([['2x^2', '-7x', ''], ['2', '-7', '0']]) }],
    next: '符号も いっしょに 読もう'
  },
  'hj-quad-form': {
    title: '公式に 数を 入れる',
    think: ['解の 公式は x = {-b ± √{b^2 - 4ac}/2a}。', '√の 中は もう 計算して ある。はじめの -b と、分母の 2a を 入れる。'],
    q: 'x^2 + 5x + 3 = 0、x = {p ± √{13}/q}', fig: { type: 'grid', cols: 3, rows: [['x^2', '+5x', '+3'], ['', '', '']], head: ['a', 'b', 'c'] },
    steps: [
      { e: 'a = 1、b = 5', t: 'x^2 の 前の 数と、x の 前の 数', fig: { type: 'grid', cols: 3, rows: [['x^2', '+5x', '+3'], ['1', '5', '3']], head: ['a', 'b', 'c'] } },
      { e: '-b = -5', t: 'はじめの 数は、b の 符号を かえた もの。p は -5' },
      { e: '2 × 1 = 2', t: '分母は 2a。q は 2' },
      { e: 'x = {-5 ± √{13}/2}', t: '解は この 形に なる' }],
    ans: 'p = -5、q = 2',
    after: [{ head: '3x^2 - 7x + 1 = 0 なら', e: 'x = {7 ± √{37}/6}', t: 'b が -7 なので -b は 7。2a は 6', fig: null }],
    next: '-b と 2a を 思い出そう'
  },
  'hj-quad-split': {
    title: '± を 2つに 分ける',
    think: ['± は「足す」と「ひく」を まとめて 書いた 記号。', '√ が ない ときは、2つに 分けて さいごまで 計算する。'],
    q: 'x = {-3 ± 5/2}', fig: null,
    steps: [
      { e: '{-3 + 5/2} = {2/2} = 1', t: '足す ほう' },
      { e: '{-3 - 5/2} = {-8/2} = -4', t: 'ひく ほう。上は -3 - 5 で -8。2つとも 答え' }],
    ans: 'x = 1、-4',
    after: [{ head: 'x = {6 ± 2/4} なら', e: '{6 + 2/4} = 2', t: 'ひく ほうは {4/4} で 1' }],
    next: '足す ほうから 計算しよう'
  },
  'hj-quad-disc': {
    title: '√の 中を 計算する',
    think: ['公式の √の 中だけを、先に 計算する。中は b^2 - 4ac。', 'b^2 と 4ac を 1つずつ 計算して、さいごに ひく。'],
    q: '2x^2 - 3x - 1 = 0', fig: gDisc([DR, E2]),
    steps: [
      { e: 'a = 2、b = -3、c = -1', t: '符号も いっしょに 読む', fig: gDisc([DR, E2], { list: DL }) },
      { e: '(-3)^2 = 9', t: 'b が 負の数なので、かっこを 付ける', fig: gDisc([DR, ['9', '']], { list: DL }) },
      { e: '4 × 2 × (-1) = -8', t: '4ac は 4 × a × c', fig: gDisc([DR, ['9', '-8']], { list: DL }) },
      { e: '9 - (-8) = 9 + 8 = 17', t: '- が 2つで + に なる', fig: gDisc([DR, ['9', '-8']], { list: DL, sep: [[0, 0, '-'], [1, 1, '= 17']] }) }],
    ans: '17',
    after: [
      { head: 'x^2 + 2x + 3 = 0 なら', e: '2^2 - 4 × 1 × 3 = -8', t: '負の数に なる ことも ある', fig: null },
      { head: 'x^2 - 4x + 4 = 0 なら', e: '(-4)^2 - 4 × 1 × 4 = 0', t: '0 に なる ことも ある', fig: null }],
    next: '先に a、b、c を 読もう'
  },
  'hj-quad-factor': {
    title: 'かけ算に して 解く',
    think: ['左を かっこの かけ算に 直すと、「かけて 0」の 形に なる。', 'かけて 0 なら、どちらかが 0。だから、答えは 2つ 出る。'],
    q: 'x^2 - x - 12 = 0', fig: area(['', ''], ['', ''], [['x^2', ''], ['', '-12']], { head: '', label: '' }),
    steps: [
      { e: 'x^2 - x - 12 = (x - 4)(x + 3)', t: 'かけて -12、足して -1 の 組', fig: area(['x', '-4'], ['x', '+3'], QF, { head: '', label: '' }) },
      { e: '(x - 4)(x + 3) = 0', t: 'かけて 0 なら、どちらかが 0', fig: area(['x', '-4'], ['x', '+3'], QF, { head: '', label: '= 0' }) },
      { e: 'x = 4', t: 'x - 4 = 0 の とき', fig: area(['x', '-4'], ['x', '+3'], QF, { head: '', sideBox: true, label: ['= 0', 'x = 4'] }) },
      { e: 'x = -3', t: 'x + 3 = 0 の とき', fig: area(['x', '-4'], ['x', '+3'], QF, { head: 'x = -3', sideBox: true, label: ['= 0', 'x = 4'] }) },
      { e: '4^2 - 4 - 12 = 0', t: 'もとの 式に 4 を 入れると 合う' }],
    ans: 'x = 4、-3',
    after: [
      { head: 'x^2 + 7x + 12 = 0 なら', e: '(x + 4)(x + 3) = 0', t: '答えは -4 と -3。符号が 逆に なる', fig: null },
      { head: 'x^2 - 7x + 12 = 0 なら', e: '(x - 4)(x - 3) = 0', t: '答えは 4 と 3', fig: null }],
    next: '先に かけた 数の 組を ならべよう'
  },
  'hj-quad-formula': {
    title: '公式に 入れて 解く',
    think: ['かっこの かけ算に 直せない 式も、公式なら 解ける。', 'a、b、c を 読む、√の 中、公式に 入れる。この 順に 進む。'],
    q: 'x^2 + 3x + 1 = 0、x = {p ± √q/2}', fig: gForm([GR, E3]),
    steps: [
      { e: 'a = 1、b = 3、c = 1', t: '符号も いっしょに 読む', fig: gForm([GR, E3], { list: GL }) },
      { e: '3^2 - 4 × 1 × 1 = 5', t: '√の 中は b^2 - 4ac。q は 5', fig: gForm([GR, ['', '5', '']], { list: GL }) },
      { e: '-b = -3', t: '公式の はじめは -b。p は -3', fig: gForm([GR, ['-3', '5', '']], { list: GL }) },
      { e: '2 × 1 = 2', t: '分母は 2a', fig: gForm([GR, ['-3', '5', '2']], { list: GL }) },
      { e: 'x = {-3 ± √5/2}', t: '公式に 入れる。答えは 2つ', fig: gForm([GR, ['-3', '5', '2']], { list: GL, cap: 'x = {-3 ± √5/2}', drop: [[0, -7, -20], [1, 38, -22], [2, 25, 12, true]] }) }],
    ans: 'p = -3、q = 5',
    after: [
      { head: '2x^2 + 5x + 1 = 0 なら', e: 'x = {-5 ± √{17}/4}', t: 'a が 2 なので、分母は 2 × 2 = 4', fig: null },
      { head: 'x^2 - 5x + 3 = 0 なら', e: 'x = {5 ± √{13}/2}', t: 'b が -5 なので、-b は 5', fig: null }],
    next: '1つずつ 順に 計算しよう'
  },
  /* ---- もやの大蔵 ---- */
  'hj-formula-solve': {
    title: '高さ h を 求める 式',
    think: ['h だけを 左に 残す。文字が 多くても、方程式と 同じ。', '両方に 同じ ことを すれば つりあう。まず 分母を 消す。'],
    q: 'S = {1/2}ah、h = k × {S/a}', fig: gFrac1([['S', '', ''], ['{1/2}ah', '', '']]),
    steps: [
      { e: '2 × S = 2 × {1/2}ah', t: '両方に 2 を かける', fig: gFrac1([['S', '', ''], ['{1/2}ah', '', '']], { go: T2 }) },
      { e: '2S = ah', t: '分母が 消えた', fig: gFrac1([['S', '2S', ''], ['{1/2}ah', 'ah', '']], { go: T2 }) },
      { e: '{2S/a} = h', t: '両方を a で わる', fig: gFrac1(SR, { go: T2.concat(DA) }) },
      { e: 'h = 2 × {S/a}', t: '左と 右を 入れかえる。k は 2', fig: gFrac1(SR, { go: T2.concat(DA), box: [[0, 2, 0, 2], [1, 2, 1, 2]] }) }],
    ans: 'k = 2',
    after: [
      { head: 'L = 2πr、r = k × {L/π} なら', e: 'r = {L/2π} = {1/2} × {L/π}', t: '両方を 2π で わる。k は {1/2}', fig: null },
      { head: 'V = {1/3}Sh、h = k × {V/S} なら', e: '3V = Sh', t: '3 を かけてから S で わる。k は 3', fig: null }],
    next: '左と 右に 同じ ことを しよう'
  },
  'hj-sys-word': {
    title: '何を x と y に するか',
    think: ['先に 決める。みかんを xこ、りんごを yこ と する。', '分からない 数が 2つなので、個数の 式と 代金の 式を 作る。'],
    q: '1こ 50円の みかんと 1こ 80円の りんごを、合わせて 10こ 買うと、代金は 620円。みかんは 何こか。', fig: gWord([E3, E3]),
    steps: [
      { e: 'x + y = 10', t: '個数の 式。合わせて 10こ', fig: gWord([W1, E3]) },
      { e: '50x + 80y = 620', t: '代金の 式。合わせて 620円', fig: gWord([W1, W2]) },
      { e: '30y = 120', t: '上の 式を 50倍し、下から ひく' },
      { e: 'x = 10 - 4 = 6', t: 'y は 4。みかんは 6こ', fig: gWord([['6', '4', '10'], W2]) },
      { e: '50 × 6 + 80 × 4 = 620', t: 'みかん 6こ、りんご 4こで 合う', fig: gWord([['6', '4', '10'], ['300', '320', '620']]) }],
    ans: '6 こ',
    after: [
      { head: '10円玉と 50円玉の 問題なら', e: 'x + y = 12、10x + 50y = 280', t: '枚数の 式と、お金の 式', fig: null },
      { head: '子どもと 大人の 入場料なら', e: 'x + y = 9、300x + 800y = 4700', t: '人数の 式と、代金の 式', fig: null }],
    next: '聞かれて いる 数は どちらかな'
  }
};

/* ==================== 敵の 絵(自作。16×16、ボスは 24×24。1文字が 1ドット) ====================
 * swap は もやの大蔵で 使う ときの 色の 置きかえ */
const sprites = {};
/* ==================== もじの草原 ==================== */

/* もじもじウサギ … おなかに 文字の x */
sprites['hj-usagi'] = { mirror: true, rows: [
  '...KKK..',
  '..KWWWK.',
  '..KWPWK.',
  '..KWPWK.',
  '..KWPWKK',
  '..KWWWWW',
  '.KWWWWWW',
  '.KWWKWWW',
  '.KWWKWWP',
  '.KPPWWWW',
  '..KKWWWW',
  '.KWWWVWW',
  '.KWWWWVW',
  '.KWWWWWV',
  '.KWWWWVW',
  '.KKWWVWW'] };

/* まとめヒツジ … 毛の 中に、同じ 色の 毛玉が 3つと 2つ、まとまって いる */
sprites['hj-hitsuji'] = { rows: [
  '......KKKKKK....',
  '....KKWWWWWWKK..',
  '...KWWWWWWWWWWK.',
  '.KKKKWWWWWWWWWWK',
  'KNNNNKWWWWWWWWWK',
  'KNWKNKWCCWCCWWWK',
  'KNKKNKWCCWCCWPPK',
  'KNNNNKWWWWWWWPPK',
  'KPNNNKWWCCWWWWWK',
  '.KNNKWWWCCWWPPWK',
  '..KKWWWWWWWWPPWK',
  '...KWWWWWWWWWWK.',
  '....KKWWWWWWKK..',
  '.....KNKKKNK....',
  '.....NN...NN....',
  '................'] };

/* ぶんぱいバチ … 両手に 同じ みつの つぶを 1つずつ（かっこの 中の 全部に 配る） */
sprites['hj-hachi'] = { mirror: true, rows: [
  '.....Y..',
  '......Y.',
  '.....KKK',
  '....KYYY',
  '.KK.KYKY',
  'KCCKKYKY',
  'KCCCKPYY',
  'KCCCCKYY',
  '.KCCKKKK',
  '..KKYYYY',
  '.OOYYKKK',
  'OWOYKYYY',
  'OOOOKKKK',
  '.OO.KYYY',
  '.....KKK',
  '.......K'],
  swap: { K: 'v', Y: 'G', C: 'p', W: 'W', O: 'C', P: 'P' } };


/* ==================== しすうの草原 ==================== */

/* しすうツバメ … せなかの 右上に、小さな 2（指数の 場所） */
sprites['hj-tsubame'] = { rows: [
  '............YYY.',
  '..............Y.',
  '...KKKK.....YYY.',
  '..KBBBBK....Y...',
  '.KBBWKBBK...YYY.',
  'OOBBKKBBBK......',
  '.KRRBBBBBBKK....',
  '.KRRRBBBBBBBKK..',
  '..KWWWBbbbbbbBK.',
  '..KWWWWBbbbbbbbK',
  '...KWWWWWBBBKKKK',
  '....KKWWWWBBBK..',
  '......KKKKKBBBK.',
  '......O.O..KBKBK',
  '............K.KB',
  '................'] };

/* わりわりキツツキ … 木に ÷ の あなを あける */
sprites['hj-kitsutsuki'] = { rows: [
  'KNNNK...........',
  'KNNNK....RRR....',
  'KNWNK...RRRRR...',
  'KNNNK..KRRWWWK..',
  'KWWWK..KWWKKWK..',
  'KNNNYYYYWWKKWK..',
  'KNWNKYYKWWWWWK..',
  'KNNNK..KWWWKKK..',
  'KNNNK.KGGGggGGK.',
  'KNNNKKKGGgGGggGK',
  'KNNNOOKGGggGGggK',
  'KNNNK.KGGgGGggGK',
  'KNNNOOKGGggGGgK.',
  'KNNNK..KGGggGgK.',
  'KNNNK...KKKgggK.',
  'KNNNK......KggK.'] };

/* かっこはずシカ … つのが かっこの（ ）の 形 */
sprites['hj-shika'] = { mirror: true, rows: [
  '...YYY..',
  '..YY....',
  '..Y.....',
  '.YY.....',
  '..Y.....',
  '..YYKKKK',
  '.KKKOOOO',
  'KOOKOOWW',
  '.KKOOOOW',
  '..KOWKOO',
  '..KOKKOO',
  '..KOOOEE',
  '..KPOEEE',
  '...KOEEK',
  '....KEEE',
  '.....KKK'] };


/* ==================== いこうの森 ==================== */

/* いこうオオカミ … 体に 矢印（= を こえて 移す） */
sprites['hj-ookami'] = { rows: [
  '.........K.K....',
  '........KgKgK...',
  '........KgggKK..',
  '.KKK...KgggWKgK.',
  'KGggK..KgggKKggK',
  'KGgggKKKggggGGWK',
  '.KgggggggggGGGK.',
  '..KKggggYggGKK..',
  '...KggggYYgGK...',
  '...KYYYYYYYGK...',
  '...KggggYYgGK...',
  '...KggggYggGK...',
  '...KggKKKKggK...',
  '...KggK..KggK...',
  '...KGGK..KGGK...',
  '...KKKK..KKKK...'],
  swap: { K: 'v', g: 'V', G: 'p', W: 'W', Y: 'C' } };

/* つりあいタヌキ … てんびんのように、両手に 同じ ものを 持つ */
sprites['hj-tanuki'] = { mirror: true, rows: [
  '..KK....',
  '.KNNKKKK',
  '.KNNNNNN',
  '.KNNNNNN',
  'KNnnnNNN',
  'KnnWKnNN',
  'KnnKKnNK',
  '.KnnnEEE',
  'KKKKKEEE',
  'NNNNNNNN',
  '.Y.KNEEE',
  'RRRKNEEE',
  'RWRKEEEE',
  'RRRKNEEE',
  '....KNEE',
  '...KKKKK'] };

/* へんけいカメレオン … 体の 色が、とちゅうで 変わる（式の 形を 変える） */
sprites['hj-kamereon'] = { rows: [
  '.....KKK........',
  '...KKLLLK.......',
  '..KLLLLLLKKKK...',
  '.KLLWWLLLLOOOK..',
  '.KLWKKWLLLOOOOK.',
  'KLLWKKWLLLOOOOOK',
  'KLLLWWLLLLOOOOOK',
  'KKKKKLLLLLOOOOOK',
  'R.KLLLLLLLOOKOOK',
  '.RRKKLLLLOOKKKOK',
  '....KLKKKOKOOKOK',
  '....KLK.KOKOKKOK',
  '...KLLKKOOKKOOOK',
  'nnnnnnnnnnnnKKKn',
  '................',
  '................'] };


/* ==================== れんりつの洞窟 ==================== */

/* けしけしゴムシ … 消しゴムの 体。しっぽの ふしが 消えかけて いる */
sprites['hj-gomushi'] = { rows: [
  '................',
  '................',
  '..Y..Y..........',
  '...Y.Y..........',
  '..KKKKK.........',
  '.KWWWWWKKK......',
  'KWWWWWWWBBKK....',
  'KWKWWKWWBBCC.C..',
  'KWKWWKWWWWCCC.C.',
  'KPWWWWPWBBCC.C.C',
  'KWWKKWWWBBCCC.C.',
  '.KWWWWWKBBCC.C..',
  '..KKKKKKKKKK....',
  '..Y..Y..Y..Y....',
  '................',
  '................'] };

/* ふたごヤマネコ … 同じ 顔が 2つ。ひたいの しまも 同じ 数 */
sprites['hj-yamaneko'] = { mirror: true, rows: [
  '........',
  'KK....KK',
  'KOK..KOK',
  'KOOKKOOK',
  'KONOONOK',
  'KONOONOK',
  'KOOOOOOK',
  'KWKOOKWK',
  'KKKOOKKK',
  'KOOPPOOK',
  'KWWKKWWK',
  '.KWWWWK.',
  '.KOOOOK.',
  'KOOWWOOK',
  'KOOWWOOK',
  '.KKKKKK.'],
  swap: { K: 'v', O: 'C', N: 'B', W: 'W', P: 'p' } };

/* だいにゅうワニ … 口の 中に、数の 箱を 入れる ところ */
sprites['hj-wani'] = { rows: [
  '.......KKK......',
  '......KlWKK.....',
  '..KKKKKlKKlK....',
  '.KllllllllllK...',
  'KlllllllllllK...',
  'KWKWKWKWKlllKK..',
  '.rrrrrrrrKlllK..',
  '.rrYYYYrrKllllKK',
  '.rrYRRYrrKllllll',
  '.rrYYYYrrKlLllLl',
  'KWKWKWKWKllLllLl',
  'KlllllllllllllKK',
  '.KLLLLLLLLLLLLK.',
  '..KKllKKKKKllK..',
  '....llK...KllK..',
  '................'] };


/* ==================== てんかいの塔 ==================== */


/* わとさサイ … 体に + と - */
sprites['hj-sai'] = { rows: [
  '................',
  '................',
  'W......KKKKKK...',
  'WW...KKggggggKK.',
  'WWKKKgggggggggK.',
  '.WKgggggWgggggKK',
  '.KgWKggWWWgWWWgK',
  '.KgKKgggWgggggKg',
  'KggggggggggggggK',
  'KPggggggggggggK.',
  '.KKKKggggggggGK.',
  '....KgGKKKKgGK..',
  '....KgGK..KgGK..',
  '....KKKK..KKKK..',
  '................',
  '................'] };

/* くくりクマ … おなかを ひもで ひとつに くくって いる */
sprites['hj-kuma'] = { mirror: true, rows: [
  '..KKK...',
  '.KNNNKKK',
  '.KNPNNNN',
  '.KNNNNNN',
  '..KNWKNN',
  '..KNKKNN',
  '..KNNNEE',
  '..KNNEEK',
  '...KNNEE',
  '.KKNNNNN',
  'KNNNNNNN',
  'KNNYYYYR',
  'KKYYYYRR',
  '.KNNNNRN',
  '.KNNNRNN',
  '..KKKKKK'],
  swap: { K: 'v', N: 'V', E: 'G', Y: 'C', R: 'W', P: 'P', W: 'W' } };


/* ==================== ふたつの答えの神殿 ==================== */

/* ゼロゼロゾウ … 2つの 耳に 0 */
sprites['hj-zou'] = { mirror: true, rows: [
  '.KKKKK..',
  'KBBBBBKK',
  'KBWWWBCC',
  'KBWBWBCC',
  'KBWBWBCC',
  'KBWBWBKC',
  'KBWBWBKC',
  'KBWBWBCC',
  'KBWWWBPC',
  'KBBBBKCC',
  '.KKKKWKC',
  '....KWKC',
  '.....KKC',
  '......KC',
  '......KC',
  '......KK'] };

/* プラマイマイ … からに ± */
sprites['hj-maimai'] = { rows: [
  '................',
  '...KKKKKK.......',
  '..KOOOOOOK..E..E',
  '.KOOOWOOOOK.E..E',
  'KOOOOWOOOOOKKWKW',
  'KOOWWWWWOOOKEEEE',
  'KOOOOWOOOOOKEEEE',
  'KOOOOWOOOOOKEEEP',
  'KOOOOOOOOOOKEEKE',
  'KOOWWWWWOOOKEEEK',
  '.KOOOOOOOOKEEEEK',
  '..KOOOOOOKEEEEK.',
  '.KKKKKKKKEEEEEK.',
  'KEEEEEEEEEEEEK..',
  '.KKKKKKKKKKKK...',
  '................'] };

/* こうしきカモノハシ … おなかに 3つの 数の 場所（a、b、c） */
sprites['hj-kamonohashi'] = { rows: [
  '....KKKKKK......',
  '...KNNNNNNK.....',
  '..KNNNNNNNNK....',
  '..KNWKNNKWNK....',
  '..KNKKNNKKNK....',
  '.KOOOOOOOOOOK...',
  'KOOOOKOOKOOOOK..',
  'KOOOOOOOOOOOOK..',
  '.KKKKKKKKKKKK...',
  '..KNEEEEEENKKKK.',
  '.KNRRECCEYYNKnnK',
  'KNNRRECCEYYNNnNK',
  '.KKNEEEEEENKKnnK',
  '..KNNEEEENNKKKK.',
  '..KKKKKKKKKK....',
  '..OOO....OOO....'] };

/* ---------- ボスと てんかいクジャク ---------- */
/* 森の飛脚イコウベエ … 天びん棒の 荷物は、左が 赤で +、右が 青で -。むねの しるしも、足の 下の 橋も =（= を こえて 運ぶと 符号が 変わる） */
sprites['hj-b-mori2'] = { rows: [
  '........KKKKKKKK........',
  '.......KnnnnnnnnK.......',
  '......KnnnnnnnnnnK..KK..',
  '......KKKKKKKKKKKKKKWWK.',
  '.....KWWBWWBWWBWWBWKKWWK',
  '.....KWBWWBWWBWWBWWKKKK.',
  '......KKKKKKKKKKKKK.....',
  '......KSnnSSSSnnSK......',
  '.....KSSWKSSSSKWSSK.....',
  '.....KSSKKSSSSKKSSK.....',
  '......KPSSSssSSSPK......',
  '......KKSSKKKKSSKK......',
  'NNNNNNKSSKSSSSKSSKNNNNNN',
  '...N..KSSYKSSKYSSK..N...',
  'KKKKKKKKYYWKKWYYKKKKKKKK',
  'KRRYRRKKYYYWWYYYKKBBBBBK',
  'KRYYYRKKYYKKKKYYKKBYYYBK',
  'KRRYRRKKYYYYYYYYKKBBBBBK',
  'KRRRRRKKYYKKKKYYKKBBBBBK',
  'KKKKKKKKYYYYYYYYKKKKKKKK',
  '.......KKSSKKSSKK.......',
  '.EEEeEEEeEEEEEEeEEEeEEE.',
  '........................',
  '.EEEeEEEeEEEEEEeEEEeEEE.'] };

/* 洞窟の双子レンとリツ … だいだいの 服に x、青緑の 服に y。うしろの 1人は、少し かげに なって いる（どちらかを 消すと、もう 1人が 見える） */
sprites['hj-b-doukutsu2'] = { rows: [
  '........................',
  '...KKKKKKKK.............',
  '..KNNNNNNNNK.KKKKKKKK...',
  '.KNNNNNNNNNNKnnnnnnnnK..',
  '.KNNNSNNSNNNKnnnnnnnnnK.',
  '.KNSSSSSSSSNKnnsnnsnnnK.',
  '.KSSWKSSKWSSKssssssssnK.',
  '.KSSKKSSKKSSKsGKssKGssK.',
  '.KSPSSSSSSPSKsKKssKKssK.',
  '..KSSSKKSSSKssssssssssK.',
  '...KKSSSSKK.KsssKKsssK..',
  '..KKOOSSOOKK.KKssssKK...',
  '.KOOWOSSOWOOKKttssttKK..',
  '.KOOOWOOWOOOKtttssttttK.',
  'KOOKOOWWOOKOOKtWtttWttK.',
  'KOOKOWOOWOKOOKttWtWtKttK',
  'KOOKWOOOOWKOOKtttWttKttK',
  'KSSKOOOOOOKSSKttWtttKttK',
  '.KKKOOOOOOKKKKtWttttKssK',
  '...KnnnnnnKKKKttttttKKK.',
  '...KnnKKnnK..KbbbbbbK...',
  '..KKKKKKKKKK.KbbKKbbK...',
  '............KKKKKKKKKK..',
  '........................'] };

/* 塔の大工テンカイゾウ … ねじりはちまきと 灰色の ひげ。大きさの ちがう 4つに 分けた 長方形の 板を、両手で 持つ（かっこの かけ算を 広さで 見る） */
sprites['hj-b-tou2'] = { rows: [
  '.......KKKKKKKKKK.......',
  '......KGGGGGGGGGGK......',
  '.....KWWRWWRWWRWWRKKKK..',
  '.....KWRWWRWWRWWRWKRWRK.',
  '.....KKKKKKKKKKKKKKKKK..',
  '....KSGGGGSSSSGGGGSK....',
  '...KSSSWKSSSSSSKWSSSK...',
  '...KSSSKKSSssSSKKSSSK...',
  '....KPSSSSSssSSSSSPK....',
  '....KSGGGGGGGGGGGGSK....',
  '.....KGGGKKKKKKGGGK.....',
  '...KKKKKSSSSSSSSKKKKK...',
  '..KTTTTTKKKKKKKKTTTTTK..',
  '.KTTTTTTTTWWWWTTTTTTTTK.',
  '..KKKKKKKKKKKKKKKKKKKK..',
  '.KKEEEEEEEEeeEKOOOOOOKK.',
  'KSSEEeeEEEEEEEKOOOOOOSSK',
  'KSSEEEEEEeeEEEKOOOOOOSSK',
  'KSSEEEEEEEEEEEKOOOOOOSSK',
  '.KKKKKKKKKKKKKKKKKKKKKK.',
  '..KOOOOOOOOOOOKRRRRRRK..',
  '..KOOOOOOOOOOOKRRRRRRK..',
  '..KOOOOOOOOOOOKRRRRRRK..',
  '..KKKKKKKKKKKKKKKKKKKK..'] };

/* 神殿の主ニジカイヒメ … 金の かんむりと べに色の 着物。両手に 赤い 玉と 水色の 玉（答えが 2つ） */
sprites['hj-b-shinden2'] = { rows: [
  '........Y..YY..Y........',
  '.......YRYYYYYYCY.......',
  '.......KYYYYYYYYK.......',
  '......KNNNNNNNNNNK......',
  '.....KNNNNNNNNNNNNK.....',
  '....KNNNNNSNNSNNNNNK....',
  '....KNNSSSSSSSSSSNNK....',
  '....KNNSKKSSSSKKSNNK....',
  '....KNNSWKSSSSKWSNNK....',
  '.RRRKNNSKKSSSSKKSNNKCCC.',
  'RWRRRNNPPSSSSSSPPNNCWCCC',
  'RRRRRNNNSSSRRSSSNNNCCCCC',
  'RRRRRNNNSSSSSSSSNNNCCCCC',
  '.RRRKNNNNSSSSSSNNNNKCCC.',
  '.SSKKNNKWSSSSSSWKNNKKSS.',
  'KMMMMKNKMWSSSSWMKNKMMMMK',
  'KMMMMMKKMMWSSWMMKKMMMMMK',
  'KMPMMMKNKMMWWMMKNKMMMPMK',
  'KMMMMMKNKYYYYYYKNKMMMMMK',
  'KMMMPMKNKYyyyyYKNKMPMMMK',
  'KPPPPPKNKMMMMMMKNKPPPPPK',
  '.KKKKKKNKMPMMPMKNKKKKKK.',
  '....KKKPPPPPPPPPPKKK....',
  '....KKKKKKKKKKKKKKKK....'] };

/* 蔵番モジバケール … 金の 光の かざりと、x の お面。着物の そでに a と b、両手で 蔵の かぎを 持つ */
sprites['hj-b-kura'] = { rows: [
  'Y..Y..Y...YYYY...Y..Y..Y',
  'YY.YY.YYYYYRRYYYYY.YY.YY',
  '.YYYYYYYYYRRRRYYYYYYYYY.',
  '..YYYYKKKKKKKKKKKKYYYY..',
  '...YYKWWVVWWWWVVWWKYY...',
  'YYYYKWWWWVVWWVVWWWWKYYYY',
  '.YYYKWWWWWVVVVWWWWWKYYY.',
  '..YYKWWKWWWVVWWWKWWKYY..',
  'YYYYKWKWKWWVVWWKWKWKYYYY',
  '..YYKPPWWWVVVVWWWPPKYY..',
  '...YKWWWWVVWWVVWWWWKY...',
  '....YKWWVVWWWWVVWWKY....',
  '..KKKKKKKKKKKKKKKKKKKK..',
  '.KVVVVVVYYVVVVYYVVVVVVK.',
  'KVVVVVVVVYYVVYYVVVVVVVVK',
  'KVVWWVVVVVKKKKVVVVWVVVVK',
  'KVWVWVVVVKYYYYKVVVWWWVVK',
  'KVWVWVVKKKYKKYKKKVWVWVVK',
  'KVVWWWVKSSYYYYSSKVWWWVVK',
  'KVVVVVVKSSKYYKSSKVVVVVVK',
  'KYYYYYYKKKKYYYKKKYYYYYYK',
  '.KKKKKKVVVKYYKVVVKKKKKK.',
  '...KYYYYYYKYYYKYYYYYK...',
  '...KKKKKKKKKKKKKKKKKK...'] };

/* てんかいクジャク … 描き直し。小さい 頭と 首の うしろに、はねを おうぎ形に 広げる（かっこを 広げる） */
sprites['hj-kujaku'] = { rows: [
  '.......LL.......',
  '..LL..LbbL..LL..',
  '.LbbL.LbbL.LbbL.',
  '.LbbTTTYLYTTbbL.',
  '..LTTtTTYTtTTL..',
  '.LLTTTtKKKTTTLL.',
  'LbbLTTKBBBKTLbbL',
  'LbbLttKBWKKtLbbL',
  '.LLTTTKBBBOOKLL.',
  '..TTTTKBBBKKTT..',
  '.......KBK......',
  '......KBBBK.....',
  '.....KBCBBBK....',
  '.....KBCCBBK....',
  '......KBBBK.....',
  '.......O.O......'] };

/* ==================== 敵 ====================
 * level: 強さの目安レベル  hp: 何発で倒せるかの目安(1 = 目安レベルで1発)  atk: 反撃の強さの倍率
 * 強さは 数の浜の 同じ 順番の 場所と 同じ。敵を 足すときは 末尾に 足す(記録のことばが ボスと おともの 並び順を 使う) */
const Z = { level: 1, hp: 0.5, atk: 0.6 };
function foe(name, sprite, typesList, o) { return Object.assign({ name: name, sprite: sprite, types: typesList }, Z, o || {}); }
const enemies = {
  // もじの草原
  usagi: foe('もじもじウサギ', 'hj-usagi', ['hj-letter-expr', 'hj-letter-eval']),
  hitsuji: foe('まとめヒツジ', 'hj-hitsuji', ['hj-letter-collect']),
  hachi: foe('ぶんぱいバチ', 'hj-hachi', ['hj-letter-dist']),
  // しすうの草原
  tsubame: foe('しすうツバメ', 'hj-tsubame', ['hj-mono-mul', 'hj-mono-pow']),
  kitsutsuki: foe('わりわりキツツキ', 'hj-kitsutsuki', ['hj-mono-div']),
  shika: foe('かっこはずシカ', 'hj-shika', ['hj-minus-paren']),
  // いこうの森(オオカミは 1階と 2階で 出す 型が ちがう。下の dungeons の types)
  ookami: foe('いこうオオカミ', 'hj-ookami', ['hj-eq-add', 'hj-eq-move'], { level: 2, hp: 1, atk: 1 }),
  tanuki: foe('つりあいタヌキ', 'hj-tanuki', ['hj-eq-mul', 'hj-eq-frac1'], { level: 2, hp: 1, atk: 1 }),
  kamereon: foe('へんけいカメレオン', 'hj-kamereon', ['hj-formula-y', 'hj-eq-move-pick'], { level: 3, hp: 1.2, atk: 1 }),
  ikoubee: { name: '森の飛脚イコウベエ', sprite: 'hj-b-mori2', boss: true, level: 5, hp: 6, atk: 1.2, line: 'あっしは 森の飛脚イコウベエ。=を こえて 運べば 符号が 変わる。これが 道の おきてよ!',
    winLine: 'こいつは おみごと! 荷物も 符号も、まちがいなく 届いたねえ。さあ、通っておくんなせえ',
    item: '「つりあい ちょうちん」を 手に 入れた! = の 左と 右に、いつも 同じ 数だけ 明かりが ともる。',
    types: ['hj-eq-full', 'hj-eq-frac2'] },
  // れんりつの洞窟
  gomushi: foe('けしけしゴムシ', 'hj-gomushi', ['hj-sys-add', 'hj-sys-which'], { level: 3, hp: 1, atk: 1 }),
  yamaneko: foe('ふたごヤマネコ', 'hj-yamaneko', ['hj-sys-scale'], { level: 4, hp: 1.2, atk: 1 }),
  wani: foe('だいにゅうワニ', 'hj-wani', ['hj-sys-subst', 'hj-sys-back', 'hj-sys-check'], { level: 5, hp: 1.3, atk: 1 }),
  rentoritsu: { name: '洞窟の双子レンとリツ', sprite: 'hj-b-doukutsu2', boss: true, level: 6, hp: 6, atk: 1.2, line: 'ぼくらは 洞窟の双子 レンとリツ。どちらかを 消さないと、もう 1人は 見えないよ!',
    winLine: 'すごいや! レンも リツも、ちゃんと 見つけて もらえたね。2人で 道を あけるよ。どうぞ!',
    item: '「双子の 太鼓」を 手に 入れた! いっしょに 打つと、2つの どちらにも 合う 音が 見つかる。',
    types: ['hj-sys-addsub', 'hj-sys-scaled', 'hj-sys-subst-full'] },
  // てんかいの塔
  kujaku: foe('てんかいクジャク', 'hj-kujaku', ['hj-expand-mid', 'hj-expand-sq', 'hj-expand-blank'], { level: 8, hp: 1.2, atk: 1 }),
  sai: foe('わとさサイ', 'hj-sai', ['hj-expand-diff'], { level: 8, hp: 1.2, atk: 1 }),
  kuma: foe('くくりクマ', 'hj-kuma', ['hj-factor-pair', 'hj-factor-common'], { level: 9, hp: 1.3, atk: 1 }),
  tenkaizou: { name: '塔の大工テンカイゾウ', sprite: 'hj-b-tou2', boss: true, level: 11, hp: 6, atk: 1.2, line: 'わしは 塔の大工テンカイゾウ。広げるのも、まとめるのも、同じ 道具で できるんじゃ!',
    winLine: 'みごとな 組み立てじゃ! 広げても まとめても、ぴたりと 合って おるわい。さあ、通りなされ',
    item: '「組み木の やぐら」を 手に 入れた! 広げても 組み立てても、使う 部品は 同じ。',
    types: ['hj-factor-tri', 'hj-expand-simplify'] },
  // ふたつの答えの神殿
  zou: foe('ゼロゼロゾウ', 'hj-zou', ['hj-quad-zero', 'hj-quad-common'], { level: 12, hp: 1.2, atk: 1 }),
  maimai: foe('プラマイマイ', 'hj-maimai', ['hj-quad-sqrt'], { level: 13, hp: 1.3, atk: 1 }),
  kamonohashi: foe('こうしきカモノハシ', 'hj-kamonohashi', ['hj-quad-coef', 'hj-quad-form', 'hj-quad-split'], { level: 14, hp: 1.3, atk: 1 }),
  nijikaihime: { name: '神殿の主ニジカイヒメ', sprite: 'hj-b-shinden2', boss: true, level: 16, hp: 6, atk: 1.2, line: 'わらわは ニジカイヒメ。かけて 0 なら、どちらかが 0。2つの 答えを 見つけてみよ!',
    winLine: 'あっぱれ! 2つの 答えを、1つも わすれずに 見つけたのう。もやも 晴れた。通るが よい',
    item: '「二またの 笛」を 手に 入れた! 音の 出る 穴が 2つ。どちらを ふいても、正しい 音が 鳴る。',
    types: ['hj-quad-disc', 'hj-quad-factor', 'hj-quad-formula'] },
  // もやの大蔵(前に 出た 敵の 色ちがい)
  moya_hachi: foe('もやの ぶんぱいバチ', 'hj-hachi', ['hj-letter-dist'], { level: 18, hp: 1.3, atk: 1, swap: sprites['hj-hachi'].swap }),
  moya_ookami: foe('もやの いこうオオカミ', 'hj-ookami', ['hj-eq-add', 'hj-eq-move'], { level: 18, hp: 1.3, atk: 1, swap: sprites['hj-ookami'].swap }),
  moya_yamaneko: foe('もやの ふたごヤマネコ', 'hj-yamaneko', ['hj-sys-scale'], { level: 19, hp: 1.3, atk: 1, swap: sprites['hj-yamaneko'].swap }),
  moya_kuma: foe('もやの くくりクマ', 'hj-kuma', ['hj-factor-pair', 'hj-factor-common'], { level: 19, hp: 1.3, atk: 1, swap: sprites['hj-kuma'].swap }),
  mojibakeru: { name: '蔵番モジバケール', sprite: 'hj-b-kura', boss: true, level: 21, hp: 8, atk: 1.2, line: 'わたしは 蔵番モジバケール。文字に 化けた 数の 正体、見つけられるかな!',
    winLine: '見やぶられたか! 文字の 正体は、いつも 数だったのさ。もやも 晴れた。さあ、お祭りへ 行こう',
    types: ['hj-formula-solve', 'hj-sys-word', 'hj-eq-move', 'hj-factor-pair', 'hj-eq-full', 'hj-sys-scaled', 'hj-factor-tri', 'hj-quad-factor'],
    fields: [['hj-eq-move', 'hj-eq-full', 'hj-formula-solve'], ['hj-sys-scaled', 'hj-sys-word'], ['hj-factor-pair', 'hj-factor-tri'], ['hj-quad-factor']] }      // 森・洞窟・塔・神殿から 1問ずつ
};
/* おとも(勝つと 仲間に なる 敵)の 助け: hiso = ひそひそ、tate = たて、teate = てあて。並び順は 記録のことばに 入る。公開したあとは 変えない(敵を 足すときは 末尾に)*/
const otomo = { usagi: 'hiso', hitsuji: 'tate', hachi: 'teate', tsubame: 'hiso', kitsutsuki: 'tate', shika: 'teate', ookami: 'hiso', tanuki: 'tate', kamereon: 'teate',
  gomushi: 'hiso', yamaneko: 'tate', wani: 'teate', kujaku: 'hiso', sai: 'tate', kuma: 'teate', zou: 'hiso', maimai: 'tate', kamonohashi: 'teate',
  moya_hachi: 'hiso', moya_ookami: 'tate', moya_yamaneko: 'teate', moya_kuma: 'hiso' };

/* ==================== 地図の 絵・色・背景 ==================== */
/* mirror: true は 左半分だけ。8×8 は くり返し */
const tiles = {
  hana: { rows: ['LLLLLLLL', 'LLPLLLLL', 'LPWPLLLL', 'LLPLLLLL', 'LLlLLYLL', 'LLLLYWYL', 'LLLLLYLL', 'LLLLLlLL'] },
  inaho: { rows: ['LLYLLLYL', 'LYlLLYlL', 'LYlLLYlL', 'LLlLLLlL', 'LLlLLLlL', 'LLLLLLLL', 'llllllll', 'LLLLLLLL'] },
  hashi: { rows: ['NNNNNNNN', 'NNNNNNNN', 'NNNNNNNN', 'nnnnnnnn', 'NNNNNNNN', 'NNNNNNNN', 'NNNNNNNN', 'nnnnnnnn'] },
  hiroba: { rows: ['EEEEEEEE', 'EEEEEeEE', 'EEEEEEEE', 'EEEEEEEE', 'EeEEEEEE', 'EEEEEEEE', 'EEEEEEEe', 'EEEEEEEE'] },
  /* 里山の 緑の 山 と、かやぶきの 家(はじめからある ^ と h の 代わり) */
  satoyama: { under: 'grass', mirror: true, rows: ['........', '......dd', '....ddLL', '...dLLll', '..dLLlll', '..dLllld', '.dLllldl', '.dLlllll', 'dLllldll', 'dlllllll', 'dlldllll', 'dllllldl', 'dlllllll', 'dldlllll', 'dlllldll', 'dddddddd'] },
  minka: { under: 'grass', mirror: true, rows: ['.....KKK', '....KYYY', '...KYyYY', '..KYYYYy', '..KYyYYY', '.KYYYYyY', '.KYyYYYY', 'Kyyyyyyy', 'KKKKKKKK', '.KEEEEEE', '.KEKKKKE', '.KEKWKWE', '.KEKKKKE', '.KEKWKWE', '.KEKKKKE', '.KKKKKKK'] },
  /* お祭りの 道具が もどる 前の 台 */
  dai: { under: 'hiroba', mirror: true, rows: ['........', '........', '........', '........', '........', '........', '........', '........', '........', '..KKKKKK', '..KNNNNN', '..KKKKKK', '...KnK..', '...KnK..', '...KKK..', '........'] },
  chouchin: { under: 'hiroba', mirror: true, rows: ['......KK', '......Kn', '.....KKK', '....KRRR', '...KRRRR', '...KOOOO', '...KRRRR', '...KRRYY', '...KRRYY', '...KRRRR', '...KOOOO', '...KRRRR', '....KRRR', '.....KKK', '......Kn', '......KK'] },
  taiko: { under: 'hiroba', mirror: true, rows: ['........', '....KKKK', '..KKRRRR', '.KRREEEE', '.KREEEEE', 'KRREEEEE', 'KREEEEEE', 'KREEEERR', 'KREEEERR', 'KREEEEEE', 'KRREEEEE', '.KREEEEE', '.KRREEEE', '.KKKRRRR', '.KnKKKKK', '.KnK....'] },
  yagura: { under: 'hiroba', mirror: true, rows: ['.......K', '.....KKR', '...KKRRR', '.KKRRRRR', 'KRRRRRRR', 'KKKKKKKK', '..Kn....', '..KnKKKK', '.KWRWRWR', '.KRWRWRW', '.KKKKKKK', '..KNK..K', '..KNKKK.', '..KNK.K.', '..KNKK..', '..KKK...'] },
  fue: { under: 'hiroba', rows: ['................', '.....KK....KK...', '....KYYK..KYYK..', '....KYyK..KyYK..', '....KKYK..KYKK..', '.....KYyKKyYK...', '......KYYYYK....', '.......KYyK.....', '.......KyYK.....', '..KKKKKKYYKKKKK.', '..KNNNNNKKNNNNK.', '..KKKKKKKKKKKKK.', '...KnK.....KnK..', '...KnK.....KnK..', '...KKK.....KKK..', '................'] },
  kakashi: { under: 'grass', mirror: true, rows: ['........', '......KK', '.....KYY', '....KYYY', '...KYyyy', '...KKKKK', '....KEKE', '....KEEE', 'KKKKKEER', 'KBBBBBBB', 'KBWBBWBB', 'KKKKKBBB', '....KBWB', '....KKKK', '......Kn', '......Kn'] },
  i_shinden2: { under: 'grass', mirror: true, rows: ['.......K', '.....KKR', '...KKRRR', '.KKRRRRR', 'KRRRRRRR', 'KKKKKKKK', '.KEEEEEE', '.KEKKKEE', '.KKnnnKE', '.KKnnnKE', '.KKnynKE', '.KKnnnKE', '.KKnnnKE', '.KKKKKKK', 'KGGGGGGG', 'KKKKKKKK'] },
  i_ookura: { under: 'grass', mirror: true, rows: ['........', '......KK', '....KKgg', '..KKgggg', 'KKgggggg', 'KKKKKKKK', '.KWWWWWW', '.KWWWWKK', '.KWWWWKR', '.KWWWWKK', '.KWKKKKK', '.KWKNNNN', '.KWKNNNy', '.KWKNNNN', '.KgKKKKK', 'KKKKKKKK'] }
};
const themes = {
  shinden2: { id: 'shinden2', floor: 'wood', wall: 'wall_tower', swap: { G: 'E', g: 'R' }, bg: ['#fce4b0', '#c87838', '#884818'] },
  ookura: { id: 'ookura', floor: 'floor_cave', wall: 'wall_tower', swap: { G: 'W', g: 'G' }, bg: ['#c8c8d8', '#787898', '#484868'] }
};
/* 草原の 戦闘の 背景(上から [色, 高さ]。合わせて 112) */
const hanabata = [['#58b8f0', 26], ['#98d8f8', 22], ['#78b070', 10], ['#5c9c58', 8], ['#a0dc70', 12], ['#78c850', 2], ['#90d860', 12], ['#68b840', 1], ['#80cc50', 19]];   // 青空・遠くの山・花の 野原
const tanbo = [['#58b8f0', 24], ['#98d8f8', 20], ['#6ca868', 14], ['#4c8c4c', 6], ['#d8d058', 10], ['#8c9c30', 2], ['#c8cc50', 12], ['#808c28', 2], ['#b8c448', 22]];      // 青空・里山・稲の 段々

/* ==================== マップ ==================== */
/* お祭りの 広場の 台: ボスに 勝つと 道具の 絵に 変わる(tileWhen)。どれに 話しかけても、道具が いくつ もどったかの 文(gather) */
const GATHER = { type: 'gather', of: 'ookura',
  none: 'お祭りの 広場だ。道具が まだ 1つも ない。ボスに 1体 勝つたびに、1つ もどってくるよ。',
  some: 'お祭りの 道具は、あと {k}こ。森、洞窟、塔、神殿の ボスに 勝つと、1つずつ もどるよ。',
  open: 'お祭りの 道具が 4つ そろった! 「もやの大蔵」の 戸が 開いたよ。蔵番が 待って いる。',
  done: 'もやが 晴れた! ちょうちんが ともり、太鼓と 笛が 聞こえる。お祭りの 始まりだ!' };
function dai(boss, tile) { return { tile: 'dai', solid: true, tileWhen: { flag: 'boss:' + boss, tile: tile }, event: GATHER }; }
const maps = {
  town: {
    bgm: 'town', bgmWhen: { flag: 'boss:mojibakeru', bgm: 'field' },      // さいごの ボスに 勝ったあとは お祭りの 曲
    rows: [
      'TTTTTTTTnTTTTTTTT',
      'T.hhh..q=..hhh..T',
      'T.hih...=..hch.,T',
      'T..=.w..=.k.=...T',
      'T,.==========.a.T',
      'Tz......=......sT',
      'y===============x',
      'T.......=....,..T',
      'T.hhh.#L#L#..m..T',
      'T.hph.#####.....T',
      'T..===#UYU#.b...T',
      'T.,...#####...t.T',
      'T..v..##F##.r..,T',
      'T~~~~~~~~~~~~~~~T',
      'TTTTTTTTTTTTTTTTT'],
    legend: {
      '#': { tile: 'hiroba' },
      L: dai('ikoubee', 'chouchin'), U: dai('rentoritsu', 'taiko'), Y: dai('tenkaizou', 'yagura'), F: dai('nijikaihime', 'fue'),
      a: { tile: 'kakashi', solid: true },
      i: { tile: 'wood', solid: true, npc: { pal: { 1: 'R', 2: 'N', h: 'y' } }, event: { type: 'inn' } },
      c: { tile: 'wood', solid: true, npc: { pal: { 1: 'W', 2: 'W', h: 'g' } }, event: { type: 'church' } },
      p: { tile: 'wood', solid: true, npc: { pal: { 1: 'l', 2: 'N', h: 'K' } }, event: { type: 'shop' } },
      /* 長老: 次に 行く 所の 助言は 1つだけ(森 → 洞窟 → 塔 → 神殿 → 大蔵の 順)。先に 進んだ 分は とばす */
      v: { tile: 'grass', solid: true, npc: { pal: { 1: 'd', 2: 'n', h: 'W' } }, event: { type: 'talk', id: 'chourou', lines: [
        { first: true, text: '長老「よく 来たね。わたしは この 里の 長老だよ。お祭りの 道具が、もやに まぎれて しまってねえ」' },
        { first: true, text: '長老「もじの草原では、x が いくつ あるかを 数えて ごらん。3x なら、x が 3つだよ」' },
        '長老「まちがいは、足あとと 同じだよ。ふりかえれば、どこで 曲がったかが 分かるからね」',
        '長老「文字が 出ても、あわてなくて いいよ。まだ 分からない 数に、名前を 付けただけだからね」',
        { after: 'ikoubee', before: 'rentoritsu', text: '長老「ちょうちんが もどったね。式を 動かす 力は、この先の 不等式でも 役に 立つよ」' },
        { after: 'rentoritsu', before: 'tenkaizou', text: '長老「太鼓が もどったね。2つの 式を 合わせる 力で、2本の 直線が 交わる 点も 分かるよ」' },
        { after: 'tenkaizou', before: 'nijikaihime', text: '長老「やぐらが もどったね。式を 組みかえる 力は、この先の 曲線の グラフでも 役に 立つよ」' },
        { after: 'nijikaihime', before: 'mojibakeru', text: '長老「笛も もどったね。答えを 2つ さがす 力は、図形の 長さを 求める ときにも 役に 立つよ」' },
        { before: 'ikoubee', text: '長老「しすうの草原では、x を いくつ かけたかを 見て ごらん。x^3 なら、3つ かけて いるよ」' },
        { before: 'ikoubee', text: '長老「= は、てんびんの しるしだよ。左に した ことを 右にも すれば、つりあった ままだからね」' },
        { after: 'ikoubee', before: 'rentoritsu', text: '長老「文字が 2つ あっても だいじょうぶ。足すか 入れかえるか して、まず 1つに して ごらん」' },
        { after: 'rentoritsu', before: 'tenkaizou', text: '長老「かっこは、外す ことも、作る ことも できるよ。行ったり 来たり して、確かめて ごらん」' },
        { after: 'tenkaizou', before: 'nijikaihime', text: '長老「神殿では、答えが 2つ 出るよ。1つ 見つけても、もう 1つを さがして ごらん」' },
        { after: 'nijikaihime', before: 'mojibakeru', text: '長老「蔵番の 問題は、紙に 書いて 考えて ごらん。何を x に するかを、先に 決めるんだよ」' },
        { after: 'mojibakeru', text: '長老「もやが すっかり 晴れたね。さあ、お祭りだよ。文字と 友だちに なれば、どの 道も 歩けるよ」' },
        { after: 'mojibakeru', text: '長老「里の 旅は、ここで おしまいだよ。つぎの 大地へは、メニューの「大地を えらぶ」から 行けるからね」' }] } },
      w: { tile: 'grass', solid: true, npc: { pal: { 1: 'O', 2: 'B', h: 'K' } }, event: { type: 'talk', lines: [
        'こども「x に -3 を 入れる ときは、かっこを 付けるの。2x は 2 × (-3) で、-6 だよ!」',
        'こども「3x + 5 は、8x に ならないの。x と ただの 数は、べつの なかまだからね!」',
        'こども「2(3x + 4) の 2 は、4 にも かけるの。だから 6x + 8。後ろも わすれないでね!」'] } },
      k: { tile: 'grass', solid: true, npc: { pal: { 1: 'Y', 2: 'B', h: 'N' } }, event: { type: 'talk', lines: [
        'こども「(3x)^2 は 9x^2 なの。3 も x も、2つずつ かけるからだよ!」',
        'こども「x^6 ÷ x^2 は x^4 なの。x が 6つ あって、2つ 消えるからだよ!」',
        'こども「-(x - 3) は -x + 3 なの。後ろの 符号も いっしょに 変わるよ!」'] } },
      m: { tile: 'grass', solid: true, npc: { pal: { 1: 'L', 2: 'N', h: 'n' } }, event: { type: 'talk', lines: [
        'こども「3x = 12 は、両方を 3 で わるの。3x は x が 3つ だからね。x は 4 だよ!」',
        'こども「分母の 3 を 消す ときは、右にも 3 を かけるの。左だけだと、かたむいちゃうよ!」',
        'こども「5x = 2x + 12 の 2x は、左に 移すと -2x に なるの。だから 3x = 12 だよ!」',
        'こども「分母が 2 と 3 なら、全部に 6 を かけるの。分数じゃ ない 数にも かけてね!」'] } },
      b: { tile: 'grass', solid: true, npc: { pal: { 1: 'C', 2: 'R', h: 'n' } }, event: { type: 'talk', lines: [
        'こども「x + 2y = 5 を 3倍すると、3x + 6y = 15 に なるの。右の 5 も 3倍だよ!」',
        'こども「y = 2x の とき、3y は 3 × 2x で 6x に なるの。5x じゃ ないから 気を つけてね!」',
        'こども「式を ひく ときは、符号に 気を つけるの。5y から -2y を ひくと、7y に なるよ!」'] } },
      t: { tile: 'grass', solid: true, npc: { pal: { 1: 'P', 2: 'b', h: 'y' } }, event: { type: 'talk', lines: [
        'こども「(x + 4)^2 は x^2 + 16 じゃ ないの。まん中に 8x が かくれて いるよ!」',
        'こども「かけて -15、足して 2 なら、5 と -3 なの。-5 と 3 だと、足して -2 だよ!」',
        'こども「かっこの 式を ひく ときは、かっこを 付けた まま ひくの。符号が 全部 変わるからね!」'] } },
      r: { tile: 'grass', solid: true, npc: { pal: { 1: 'V', 2: 'N', h: 'K' } }, event: { type: 'talk', lines: [
        'こども「x^2 = 9 の 答えは、3 と -3 の 2つなの。-3 も、2乗すると 9 だからね!」',
        'こども「(x - 3)(x + 5) = 0 の 答えは、3 と -5 なの。入れて みると、かっこが 0 に なるよ!」',
        'こども「x^2 - 5x = 0 を x で わると、0 の 答えが 消えちゃうの。x は 外に 出してね!」',
        'こども「b が -3 の とき、b^2 は (-3)^2 で 9 なの。-9 じゃ ないよ。かっこを 付けてね!」'] } },
      z: { tile: 'sign', solid: true, event: { type: 'sign', text: '【道しるべ】西:もじの草原 / いこうの森 / れんりつの洞窟' } },
      s: { tile: 'sign', solid: true, event: { type: 'sign', text: '【道しるべ】東:しすうの草原 / てんかいの塔 / ふたつの答えの神殿' } },
      q: { tile: 'sign', solid: true, event: { type: 'sign', text: '【道しるべ】北:もやの大蔵' } },
      n: { tile: 'road', event: { type: 'map', map: 'world', x: 15, y: 7 } },
      x: { tile: 'road', event: { type: 'map', map: 'world', x: 16, y: 8 } },
      y: { tile: 'road', event: { type: 'map', map: 'world', x: 14, y: 8 } }
    }
  },
  /* まん中が ひだまりの町。西 = もじの草原・森・洞窟、東 = しすうの草原・塔・神殿、北 = もやの大蔵 */
  world: {
    bgm: 'field',
    rows: [
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^K^^^^^^^^^^^^^^^',
      '^^^^^C^^^^^~^^^=^^^^^^^^^G^^^^^',
      '^^^ffffff^^~~..=q.^^^ddddddd^^^',
      '^^fffffffff~~..=...^dddddddddd^',
      '^fffffffffff~..=..dddddddddddd^',
      '^ffffTffffff~..=..dddddTdddddd^',
      '^fffffffffffu..=.sdddddddddddd^',
      'TfffffffffffB==H===ddddddddddd^',
      'Tffffffffff~~..=..dddddddddddd^',
      'TTfffffffff~~..==.dddddddddddd^',
      'TTTffTffff~~....=..ddddTddddd^^',
      'TTTTfffff~~..k..==..ddddddddd^^',
      'TFffffff~~.......=...dddddd^^^^',
      'TTTTfff~~...,....==..,,ddd^^^^^',
      'TTTTT~~~....TT....=====J^^^^^^^',
      'TTT~~~..TTTTTTTT.....,.^^^^^^^^',
      'T~~~TTTTTTTTTTTTTTTT^^^^^^^^^^^',
      '~~TTTTTTTTTTTTTTTTTTTT^^^^^^^^^'],
    legend: {
      f: { tile: 'hana', zone: 'moji' },
      d: { tile: 'inaho', zone: 'shisuu' },
      B: { tile: 'hashi' },
      H: { tile: 'i_town', event: { type: 'map', map: 'town', x: 8, y: 7 } },
      F: { tile: 'i_forest', event: { type: 'dungeon', id: 'ikou' } },
      C: { tile: 'i_cave', event: { type: 'dungeon', id: 'renritsu' } },
      G: { tile: 'i_tower', event: { type: 'dungeon', id: 'tenkai' } },
      J: { tile: 'i_shinden2', event: { type: 'dungeon', id: 'futatsu' } },
      K: { tile: 'i_ookura', event: { type: 'dungeon', id: 'ookura' } },
      k: { tile: 'kakashi', solid: true },
      q: { tile: 'sign', solid: true, event: { type: 'sign', text: '【大蔵への道】お祭りの 道具が 4つ そろうと、「もやの大蔵」の 戸が 開きます。' } },
      u: { tile: 'sign', solid: true, event: { type: 'sign', text: '【もじの草原】x の 前の 数と、かっこの 中の 全部に 注目。' } },
      s: { tile: 'sign', solid: true, event: { type: 'sign', text: '【しすうの草原】x を いくつ かけたかと、かっこの 前の - に 注目。' } }
    }
  }
};
/* unit は 中に 入る前に 出る 看板の 文(エンジンが「【いこうの森】」と「目安レベル」を 付ける) */
const dungeons = {
  ikou: { name: 'いこうの森', unit: '= の 左と 右に 注目。道中は 暗算で 進めます。', level: 2, theme: 'forest', boss: 'ikoubee',
    floors: [{ enemies: ['ookami', 'tanuki'], types: { ookami: ['hj-eq-add'] } }, { enemies: ['ookami', 'kamereon'], types: { ookami: ['hj-eq-move'] }, sign: '【2階】ここからは 移項。= を こえる 項の 符号に 注目。' }],
    bossSign: '【この先 飛脚の 宿場】x の 項と 分母に 注目。体力を 回復して 進もう。' },
  renritsu: { name: 'れんりつの洞窟', unit: 'どの 文字が 消えるかに 注目。道中は 暗算で 進めます。', level: 3, theme: 'cave', boss: 'rentoritsu',
    floors: [{ enemies: ['gomushi', 'yamaneko'] }, { enemies: ['wani'], sign: '【2階】ここからは 代入。入れかえる 文字の 前の 数に 注目。' }],
    bossSign: '【この先 双子の 広間】先に 消す 文字に 注目。体力を 回復して 進もう。' },
  tenkai: { name: 'てんかいの塔', unit: 'かっこの 中の 2つの 数に 注目。道中は 暗算で 進めます。', level: 8, theme: 'tower', boss: 'tenkaizou',
    floors: [{ enemies: ['kujaku'] }, { enemies: ['sai', 'kuma'], sign: '【2階】かけた 数と、足した 数の 両方に 注目。' }],
    bossSign: '【この先 大工の 作業場】ひく かっこの 符号に 注目。体力を 回復して 進もう。' },
  futatsu: { name: 'ふたつの答えの神殿', unit: 'かけて 0 に なる 所に 注目。道中は 暗算で 進めます。', level: 12, theme: 'shinden2', boss: 'nijikaihime',
    floors: [{ enemies: ['zou', 'maimai'] }, { enemies: ['kamonohashi'], sign: '【2階】ここからは 解の 公式。a、b、c の 場所と 符号に 注目。' }],
    bossSign: '【この先 主の 間】かけて 0 か、公式か。√の 中にも 注目。体力を 回復して 進もう。' },
  ookura: { name: 'もやの大蔵', unit: '道中は 暗算で。何を 聞かれて いるかに 注目。', level: 18, theme: 'ookura', boss: 'mojibakeru',
    need: ['boss:ikoubee', 'boss:rentoritsu', 'boss:tenkaizou', 'boss:nijikaihime'],
    needText: GATHER.some,
    openText: GATHER.open,
    floors: [{ enemies: ['moya_hachi', 'moya_ookami'] },
      { enemies: ['moya_yamaneko', 'moya_kuma'], sign: '【2階】= の 左と 右、かけた 数と 足した 数。両方に 注目。' },
      { enemies: ['moya_hachi', 'moya_ookami', 'moya_yamaneko', 'moya_kuma'], sign: '【3階】森、洞窟、塔、神殿の 問題が まじって 出ます。何を 聞かれているかに 注目。' }],
    bossSign: '【この先 蔵番の 部屋】何を x に するかに 注目。計算用紙を 用意しよう。' }
};

/* ==================== 曲・オープニング ==================== */
/* はじまりの大地 ② 式の里の 曲(自作。2026-12-26 先生が 決めた。11_式の曲.txt)
   lead メロディー・chord 伴奏・bass 低い 音・drum 太鼓(2026-12-29 アレンジ)。音符は 名前:長さ(8分音符 いくつ分)。-:2 は 休み。A+B は 同時に 鳴らす。コースの M.registerCourse に music: MUSIC として わたす。 */
const MUSIC = {
  /* 町「ひだまりの町」 日なたを歩くような、のんびりはずむ曲 */
  town: { tempo: 120,
    lead: 'A4:2 B4:1 D5:1 E5:2 D5:2 B4:2 A4:1 F#4:1 A4:4 B4:2 D5:1 B4:1 A4:2 F#4:2 E4:5 -:1 F#4:1 A4:1 A4:2 B4:1 D5:1 F#5:2 E5:2 D5:2 B4:1 A4:1 B4:4 A4:2 F#4:1 E4:1 F#4:2 A4:2 D5:5 -:3 B4:1 B4:1 D5:2 B4:2 A4:2 F#4:2 A4:2 A4:3 -:1 E5:1 E5:1 D5:2 B4:2 D5:2 E5:6 -:2 D5:2 E5:1 D5:1 B4:2 D5:2 A4:2 B4:1 A4:1 F#4:4 E4:2 F#4:1 A4:1 B4:2 E5:2 D5:5 -:3',
    chord: '-:2 A3+D4:1 A3+D4:1 -:2 F#3+A3:2 -:2 F#3+B3:1 F#3+B3:1 -:2 B3+D4:2 -:2 G3+B3:1 G3+B3:1 -:2 B3+D4:2 -:2 A3+C#4:1 A3+C#4:1 -:1 A3+C#4:1 -:2 -:2 A3+D4:1 A3+D4:1 -:2 F#3+A3+D4:2 -:2 F#3+B3:1 F#3+B3:1 -:1 F#3:1 B3:1 D4:1 -:2 E3+A3:1 E3+A3:1 -:2 A3+C#4:2 -:2 F#3+A3:1 A3+D4:1 -:1 A4:1 F#4:1 E4:1 -:1 G3+B3:1 -:1 B3+D4:1 -:1 G3+B3:1 -:1 B3+D4:1 -:1 F#3+A3:1 -:1 A3+D4:1 -:1 F#3+A3:1 -:1 D4:1 -:1 G3+B3:1 -:1 B3+E4:1 -:1 G3+B3:1 -:1 B3+E4:1 -:1 A3+C#4:1 -:1 C#4+E4:1 -:1 A3+C#4:1 A4:1 B4:1 -:2 G3+B3:1 G3+B3:1 -:2 B3+D4:2 -:2 F#3+A3:1 F#3+A3:1 -:1 A3:1 D4:1 A3:1 -:2 E3+A3:1 E3+A3:1 -:2 A3+C#4:2 -:2 A3+D4:1 A3+D4:1 -:1 D4:1 E4:1 F#4:1',
    bass: 'D3:2 -:2 A2:2 -:2 B2:2 -:2 F#2:2 -:2 G2:2 -:2 D3:2 -:2 A2:2 -:2 E3:2 C#3:2 D3:2 -:2 A2:2 -:2 B2:2 -:2 F#2:2 -:2 A2:2 -:2 E2:2 -:2 D3:2 -:2 A2:2 F#2:2 G2:3 D3:1 G2:2 D3:2 D3:3 A2:1 D3:2 F#3:2 E3:3 B2:1 E3:2 B2:2 A2:3 E3:1 A2:2 C#3:2 G2:2 -:2 D3:2 -:2 D3:2 -:2 A2:2 -:2 A2:2 -:2 E3:2 C#3:2 D3:2 -:2 A2:2 B2:1 C#3:1',
    drum: '' },
  /* 草原「あぜ道スキップ」 お祭りの笛と太鼓。元気にはずむ曲 */
  field: { tempo: 144,
    lead: 'D5:1 D5:1 B4:1 D5:1 E5:2 D5:2 B4:1 A4:1 G4:2 B4:3 -:1 E5:1 E5:1 D5:1 B4:1 D5:2 B4:2 A4:6 -:2 D5:1 D5:1 B4:1 D5:1 G5:2 E5:2 G5:1 E5:1 D5:2 B4:3 -:1 A4:1 B4:1 D5:2 B4:1 A4:1 E4:2 G4:6 -:2 E5:3 G5:1 E5:2 D5:2 B4:3 D5:1 B4:4 A4:1 A4:1 B4:1 D5:1 E5:2 D5:2 D5:2 E5:1 D5:1 A4:4 E5:3 G5:1 A5:2 G5:2 B4:1 D5:1 E5:2 D5:4 A4:1 B4:1 D5:1 E5:1 D5:2 A4:2 G4:6 -:2',
    chord: '-:1 B3+D4:1 -:1 B3+D4:1 -:1 B3+D4:1 B3+D4:1 -:1 -:1 G3+B3:1 -:1 G3+B3:1 -:1 B3+E4:1 D4:1 E4:1 -:1 C4+E4:1 -:1 G3+E4:1 -:1 C4+E4:1 G3+E4:1 -:1 -:1 A3+D4:1 -:1 A3+D4:1 -:1 F#3+A3:1 F#4:1 A4:1 -:1 B3+D4:1 -:1 B3+D4:1 -:1 D4+G4:1 D4+G4:1 -:1 -:1 B3+E4:1 -:1 G3+B3:1 -:1 B3+E4:1 D4:1 B3:1 -:1 A3+D4:1 -:1 A3+D4:1 -:1 F#3+A3:1 F#3+A3:1 -:1 -:1 B3+D4:1 -:1 B3+D4:1 -:1 G3+B3:1 B4:1 D5:1 -:1 G3:1 C4:1 E4:1 -:1 G3:1 C4:1 E4:1 -:1 G3:1 B3:1 D4:1 -:1 G3:1 B3:1 D4:1 -:1 A3:1 E4:1 C4:1 -:1 A3:1 C4:1 E4:1 -:1 F#3:1 A3:1 D4:1 -:1 A3:1 D4:1 F#4:1 -:1 C4+E4:1 -:1 C4+E4:1 -:1 C4+E4:1 C4+E4:1 -:1 -:1 B3+D4:1 -:1 B3+D4:1 -:1 B3+D4:1 D4+G4:1 -:1 -:1 A3+D4:1 -:1 A3+D4:1 -:1 F#3+A3:1 A3+D4:1 -:1 -:1 B3+D4:1 -:1 B3+D4:1 -:1 G3+B3:1 G4:1 B4:1',
    bass: 'G2:3 G2:1 D3:2 -:2 E2:3 E2:1 B2:2 -:2 C3:3 G2:1 C3:2 G2:2 D3:3 D3:1 A2:2 F#2:2 G2:3 G2:1 D3:2 -:2 E2:3 E2:1 B2:2 -:2 D3:3 D3:1 A2:2 -:2 G2:3 D3:1 G2:2 B2:2 C3:4 G2:4 G2:4 B2:4 A2:4 E3:4 D3:4 A2:4 C3:3 G2:1 C3:2 E3:2 G2:3 G2:1 D3:2 -:2 D3:3 D3:1 A2:2 F#2:2 G2:3 D3:1 G2:2 D3:2',
    drum: 'K:4 K:2 M:2 K:4 -:2 M:1 M:1 K:4 K:2 M:2 K:4 -:2 M:1 M:1 K:4 K:2 M:2 K:4 -:2 M:1 M:1 K:4 K:2 M:2 K:4 -:2 K:1 K:1 K:4 M:4 K:4 M:4 K:4 M:4 K:4 M:2 M:2 K:4 K:2 M:2 K:4 -:2 M:1 M:1 K:4 K:2 M:2 K:4 -:2 M:1 M:1' },
  /* ダンジョン「こだまの道」 音が遠くから返ってくるような、静かな曲 */
  dungeon: { tempo: 88,
    lead: 'E4:1 -:1 F4:2 A4:1 -:1 A4:2 B4:3 -:1 A4:2 F4:2 A4:1 -:1 E4:2 B4:1 -:1 C5:2 B4:6 -:2 C5:1 -:1 C5:2 B4:1 -:1 A4:2 A4:2 B4:2 E4:3 -:1 F4:1 -:1 A4:2 F4:1 -:1 E4:2 E4:6 -:2 E5:3 -:1 C5:2 B4:2 C5:3 -:1 A4:2 F4:2 A4:1 -:1 B4:1 C5:1 B4:2 A4:2 B4:6 -:2 E5:3 -:1 F5:2 E5:2 C5:2 B4:1 A4:1 C5:3 -:1 A4:2 F4:2 E4:2 F4:2 E4:6 -:2',
    chord: '-:1 B3:1 -:3 B3+E4:1 -:2 -:3 B3+E4:1 -:4 -:1 A3:1 -:3 A3+E4:1 -:2 -:2 B3:1 E4:1 -:2 C4:1 B3:1 -:1 A3+C4:1 -:3 C4:1 -:2 -:3 A3:1 -:3 C4:1 -:1 A3:1 -:3 A3+D4:1 -:2 -:2 B3:2 -:2 F3:1 E3:1 -:1 A3:1 -:1 E4:1 -:1 A3:1 -:2 -:1 A3:1 -:1 C4:1 -:1 A3:1 -:2 -:1 A3+E4:1 -:3 A3:1 -:2 -:2 B3:1 E4:1 -:2 A3:1 B3:1 -:1 A3:1 -:1 E4:1 -:1 A3:1 -:2 -:1 A3:1 -:3 A3:1 -:1 C4:1 -:1 A3+D4:1 -:3 A3:1 -:2 -:2 B3:2 -:2 A3:1 B3:1',
    bass: 'E2:2 -:2 B2:2 -:2 E3:2 -:2 A2:2 -:2 A2:2 -:2 E3:2 -:2 E2:4 -:4 F2:4 A2:2 -:2 A2:4 E2:2 -:2 D3:2 -:2 A2:2 -:2 E2:4 B2:2 -:2 A2:4 E3:4 F2:4 C3:4 A2:4 E3:4 E2:4 B2:4 A2:4 D3:2 A2:2 F2:4 A2:4 D3:4 A2:4 E2:4 B2:4',
    drum: '' },
  /* 戦闘「おみこしの道」 かけ声が聞こえてきそうな、お祭りの曲 */
  battle: { tempo: 168,
    lead: 'D5:1 D5:1 C5:1 D5:1 F5:2 D5:2 D5:1 C5:1 A4:1 C5:1 A4:3 -:1 G4:1 G4:1 A4:1 C5:1 D5:2 C5:2 A4:1 C5:1 A4:1 G4:1 A4:3 -:1 D5:1 D5:1 C5:1 D5:1 F5:2 G5:2 G5:2 A5:1 G5:1 E5:3 -:1 F5:1 F5:1 D5:1 C5:1 D5:2 F5:2 E5:1 D5:1 C5:1 G4:1 A4:3 -:1 A4:2 C5:2 F5:3 D5:1 C5:2 D5:1 C5:1 G4:4 F4:1 G4:1 A4:1 C5:1 D5:2 F5:2 G5:4 E5:3 -:1 A5:2 G5:1 F5:1 C5:2 F5:2 G5:2 F5:1 D5:1 C5:4 D5:1 C5:1 A4:1 G4:1 F4:1 A4:1 C5:1 D5:1 E5:2 C#5:2 E5:2 A4:2',
    chord: 'A3+D4:1 -:2 A3+D4:1 -:2 A3+D4:1 -:1 A3+D4:1 -:2 F3+A3:1 -:1 D4:1 C4:1 A3:1 G3+D4:1 -:2 A#3+D4:1 -:2 G3+D4:1 -:1 A3+E4:1 -:2 C4+E4:1 -:1 E4:1 C4:1 A3:1 A3+D4:1 -:2 A3+D4:1 -:2 A3+D4:1 -:1 G3+C4:1 -:2 C4+E4:1 -:1 G3:1 C4:1 E4:1 A#3+D4:1 -:2 A#3+D4:1 -:2 A#3+D4:1 -:1 A3+E4:1 -:2 C4+E4:1 -:1 A3:1 C4:1 E4:1 -:1 A3+C4:1 -:1 A3+C4:1 -:1 C4+F4:1 -:1 A3+C4:1 -:1 G3+C4:1 -:1 G3+C4:1 -:1 C4+E4:1 -:1 C4+E4:1 -:1 A#3+D4:1 -:1 F3+D4:1 -:1 A#3+D4:1 -:1 A#3+D4:1 -:1 C4+E4:1 -:1 C4+G4:1 -:1 C4:1 E4:1 G4:1 -:1 C4+F4:1 -:1 A3+C4:1 -:1 A3+C4:1 -:1 C4+F4:1 -:1 C4+E4:1 -:1 G3+C4:1 -:1 G3+C4:1 -:1 C4+E4:1 A#3+D4:1 -:2 A#3+D4:1 -:2 A#3+D4:1 -:1 A3+C#4:1 -:2 C#4+E4:1 -:2 A3+C#4:1 E4:1',
    bass: 'D3:1 D3:1 -:1 D3:1 D3:2 A2:2 D3:1 D3:1 -:1 D3:1 A2:2 F2:2 G2:1 G2:1 -:1 G2:1 G2:2 D3:2 A2:1 A2:1 -:1 A2:1 A2:2 C3:2 D3:1 D3:1 -:1 D3:1 D3:2 A2:2 C3:1 C3:1 -:1 C3:1 C3:2 G2:2 A#2:1 A#2:1 -:1 A#2:1 A#2:2 F2:2 A2:1 A2:1 -:1 A2:1 A2:2 E2:2 F2:2 C3:2 F2:2 C3:2 C3:2 G2:2 C3:2 G2:2 A#2:2 F2:2 A#2:2 F2:2 C3:2 G2:2 C3:2 E3:2 F2:2 A2:2 C3:2 A2:2 C3:2 G2:2 E3:2 C3:2 A#2:1 A#2:1 -:1 A#2:1 F2:2 A#2:2 A2:1 A2:1 -:1 A2:1 A2:2 C#3:2',
    drum: 'K:2 K:1 K:1 K:2 M:1 M:1 K:2 K:1 K:1 M:2 K:1 K:1 K:2 K:1 K:1 K:2 M:1 M:1 K:2 K:1 K:1 M:2 K:1 K:1 K:2 K:1 K:1 K:2 M:1 M:1 K:2 K:1 K:1 M:2 K:1 K:1 K:2 K:1 K:1 K:2 M:1 M:1 K:2 K:2 K:1 K:1 K:1 K:1 K+M+S:2 M:1 K:1 K:2 M:2 K:2 M:1 K:1 K:2 M:2 K:2 M:1 K:1 K:2 M:2 K:2 M:1 K:1 K:1 K:1 M:1 M:1 K+M:2 M:1 K:1 K:2 M:2 K:2 M:1 K:1 K:2 M:2 K:3 K:3 M:2 K:2 K:1 K:1 M:2 K:1 K:1' },
  /* ボス「むきあう太鼓」 2つの太鼓がむきあうような、どっしりした曲 */
  boss: { tempo: 132,
    lead: 'A4:2 A4:1 A#4:1 D5:3 A#4:1 A4:2 F4:2 E4:3 -:1 D4:1 E4:1 F4:2 A4:2 A#4:2 A4:6 -:2 D5:2 D5:1 E5:1 F5:3 E5:1 D5:2 A#4:2 F4:3 -:1 A4:1 A#4:1 A4:2 F4:2 D4:2 E4:2 A4:2 A4:3 -:1 F5:3 E5:1 C5:2 F5:2 E5:3 F5:1 E5:3 -:1 D5:1 D5:1 A#4:2 D5:2 F5:2 E5:6 -:2 F5:1 E5:1 D5:2 A4:2 D5:2 A#4:1 A4:1 F4:2 A#4:3 -:1 D4:1 F4:1 A4:1 A#4:1 D5:1 E5:1 F5:2 E5:2 C#5:2 A4:4',
    chord: 'A3+E4:2 -:2 A3+D4:2 -:2 -:2 A3+D4:2 -:1 A3+C#4:1 A3+C#4:1 -:1 -:2 F3+A3:2 -:2 G3+D4:2 -:2 A3+C#4:1 A3+C#4:1 -:2 C#4:1 E4:1 A3+D4:2 -:2 A3+F4:2 -:2 -:2 A#3+D4:2 -:1 A#3+D4:1 A#3+D4:1 -:1 -:2 A3+D4:2 -:2 F3+A3:2 -:2 A3+C#4:2 -:1 A3:1 C#4:1 E4:1 -:1 A3+C4:1 -:1 A3+C4:1 -:1 A3+C4:1 -:1 C4+F4:1 -:1 G3+C4:1 -:1 G3+C4:1 -:1 C4+E4:1 E4:1 G4:1 -:1 A#3+D4:1 -:1 A#3+D4:1 -:1 A#3+D4:1 -:1 D4+F4:1 -:1 A3+C#4:1 -:1 A3+C#4:1 -:1 C#4+E4:1 E4:1 A4:1 -:1 A3:1 -:1 A3+D4:1 -:1 A3+D4:1 -:1 D4+F4:1 -:3 A#3+D4:1 -:1 A#3+D4:1 -:1 A#3+D4:1 -:1 F3+A3:1 -:3 A3+D4:1 -:1 A3+D4:1 A3+E4:2 -:2 A3+C#4:2 -:1 E4:1',
    bass: 'A2:2 A2:1 -:1 D3:2 D3:1 -:1 A2:2 A2:1 A2:1 E2:2 A2:2 D3:2 D3:1 -:1 D3:2 G2:2 A2:2 A2:1 A2:1 A2:2 C#3:2 D3:2 D3:1 -:1 D3:2 C3:2 A#2:2 A#2:1 A#2:1 F2:2 A#2:2 D3:2 D3:1 -:1 D3:2 A2:2 A2:2 A2:1 A2:1 A2:2 E2:2 F2:2 C3:2 F2:2 C3:2 C3:2 G2:2 C3:2 G2:2 A#2:2 F2:2 A#2:2 D3:2 A2:2 E3:2 C#3:2 A2:2 D3:2 A2:2 D3:2 C3:2 A#2:1 -:1 A#2:2 F2:2 A#2:2 D3:2 D3:2 D3:2 A2:2 A2:2 A2:1 -:1 A2:2 E2:2',
    drum: 'K:2 K:1 K:1 M:2 M:2 K:2 K:1 K:1 M:1 M:1 K:2 K:2 K:1 K:1 M:2 M:2 K:2 K:1 K:1 M:1 M:1 K:2 K:2 K:1 K:1 M:2 M:2 K:2 K:1 K:1 M:1 M:1 K:2 K:2 K:1 K:1 M:2 M:2 K:2 K:2 K:1 K:1 K:1 K:1 K+M+S:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 K:1 K:1 K+M+S:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 K:1 K:1 K:2 K:1 K:1 M:2 K:1 K:1' },
  /* オープニング「もやの里」 笛が1本で始まり、少しずつ明るくなる */
  movie: { tempo: 108,
    lead: 'D5:5 B4:1 A4:2 B4:2 D5:1 E5:1 D5:3 -:1 A4:5 F#4:1 E4:2 F#4:2 A4:2 B4:3 -:1 D5:2 E5:2 F#5:3 E5:1 E5:2 D5:1 B4:1 A4:2 E5:2 D5:7 -:1',
    chord: '-:8 -:4 B3+D4:2 -:2 -:2 A3:1 D4:1 -:2 A3:2 -:2 F#3:1 B3:1 -:1 B3+D4:1 -:1 F#4:1 -:1 G3:1 B3:1 D4:1 -:1 B3:1 D4:1 B3:1 -:1 A3:1 E4:1 A3:1 -:1 A3+C#4:1 C#4+E4:1 -:1 F#3+A3:1 D4:1 F#4:1 A4:1 -:1 A3+D4:3',
    bass: '-:8 G2:4 D3:4 D3:4 A2:4 B2:4 F#2:4 G2:4 B2:2 D3:2 A2:4 E3:2 C#3:2 D3:4 A2:4',
    drum: '' }
};

/* はじまりの ムービー(文は intro の 1つ目〜3つ目、題の 下に catch)。props = 広場に ならぶ お祭りの 道具、stand = 消えた あとの 台 */
const opening = { place: 'sato', catch: '文字の 向こうに、数が いる。', props: ['chouchin', 'taiko', 'yagura', 'fue'], stand: 'dai', house: 'minka', side: 'kakashi' };
/* おしまい: さいごの ボスに はじめて 勝った あと。夕方の 広場に ちょうちんが ともる(物と 家は opening と 同じ)。glow = 明かりが ともる 物 */
const ending = { boss: 'mojibakeru', place: 'sato', bgm: 'field', text: 'ちょうちんが ともり、太鼓と 笛が 聞こえる。お祭りの 始まりだ!', glow: ['chouchin'] };

M.registerCourse({
  id: 'hj-shiki',
  title: '式の里',
  subtitle: 'はじまりの大地 ②\n文字と式・方程式・連立方程式\n展開・因数分解',
  heavy: ['hj-formula-solve', 'hj-sys-word'],      // 計算用紙を 使う、さいごの ボス用の 型。同じ 戦闘で 3問 続けない
  noRepeat: true,                     // 同じ 問題を 2回 続けて 出さない
  furigana: true,                     // 漢字に ふりがなを 付ける(読みの 表は yomi.js)
  glue: true,                         // ふりがなが オフの ときも、数字と 漢字(7400円)、文字と「、」「。」を 行の 切れ目で はなさない
  yomi: { '書かず': 'かかず', '入る': 'はいる', '文章題': 'ぶんしょうだい', '穴': 'あな', '見えない': 'みえない' },        // yomi.js に 入れると 数の浜の 読みが 変わる 言葉
  start: { map: 'town', x: 8, y: 7 },
  intro: ['ここは 式の里。田んぼと 畑の 間を、小川が 流れる 昼の 里山だ。',
    'もうすぐ お祭り。でも、うすい もやが かかり、道具が 4つとも どこかへ 行って しまった。',
    '{n}は ひだまりの町を 出た。まちがえても、もう一度 いどめば いい。',
    'まずは もじの草原へ。(歩く:行きたい場所を タップ)'],
  opening: opening, ending: ending, music: MUSIC, otehon: otehon,
  oto: { kumi: 'matsuri', vol: { town: 0.246, field: 0.205, dungeon: 0.21, battle: 0.185, boss: 0.203, movie: 0.241 } },      // 楽器の 組(横笛・三味線・お祭りの 太鼓・ふち・シンバル)と、曲ごとの 大きさ(node tests/oto.js hakaru で 測って 決めた)
  floorName: '{n}階',                 // 画面の 上の「B1F」を「1階」に
  levelCap: { base: 30, extended: 30, extendFlag: 'boss:mojibakeru' },      // 数の浜と 同じ(上限は のびない)
  zones: { moji: { enemies: ['usagi', 'hitsuji', 'hachi'], bg: hanabata }, shisuu: { enemies: ['tsubame', 'kitsutsuki', 'shika'], bg: tanbo } },
  legend: { h: { tile: 'minka', solid: true }, '^': { tile: 'satoyama', solid: true } },
  tiles: tiles, themes: themes,
  maps: maps, dungeons: dungeons, enemies: enemies, otomo: otomo, sprites: sprites, types: types,
  /* 公式の巻物(道具屋で 買い、メニューの「どうぐ」から 読む)。並び順は 記録のことばに 入るので 足すときは 末尾に(5つまで) */
  scrolls: [
    { id: 'bunpai', name: '分配法則と符号の巻物', price: 300, lines: ['かっこの 中の 全部に かける:2(3x + 4) = 6x + 8', '前が - なら、符号が 全部 変わる:-(x - 3) = -x + 3', 'まとめるのは、同じ 文字どうし:5x + 3 + 2x = 7x + 3'] },
    { id: 'ikou', name: '移項の巻物', price: 300, lines: ['= を こえると、符号が 変わる:x + 3 = 7 なら x = 7 - 3', 'x の 項は 左、数は 右に 集める:5x = 2x + 12 なら 3x = 12', '分母は、両方に かけて 消す:{x/3} = 4 なら x = 12'] },
    { id: 'renritsu', name: '連立方程式の2つの道の巻物', price: 300, lines: ['足すか ひいて 消す:x + y = 5、x - y = 1 なら 2x = 6', '前の 数は、何倍か して そろえる:x + 2y = 7 を 3倍で 3x + 6y = 21', '入れかえて 消す:y = 2x、x + y = 6 なら x + 2x = 6'] },
    { id: 'tenkai', name: '展開と因数分解の巻物', price: 300, lines: ['まん中は 足した 数、後ろは かけた 数:(x + 2)(x + 3) = x^2 + 5x + 6', '2乗は、まん中が 2つ分:(x + 4)^2 = x^2 + 8x + 16', '因数分解は、その 逆:x^2 + 5x + 6 = (x + 2)(x + 3)'] },
    { id: 'kai-koushiki', name: '解の公式の巻物', price: 300, lines: ['ax^2 + bx + c = 0 なら x = {-b ± √{b^2 - 4ac}/2a}', '公式に 入れる:x^2 + 3x + 1 = 0 なら x = {-3 ± √5/2}', 'かけて 0 に できるなら 先に:(x - 4)(x + 3) = 0 なら x = 4、-3'] }],
  titles: {
    level: [{ lv: 1, name: 'ふたばの旅人' }, { lv: 5, name: '小川をこえる足' }, { lv: 10, name: '式の畑の育て手' }, { lv: 15, name: '山道の道しるべ' }, { lv: 20, name: '里を見守る大木' }],
    special: [{ id: 'ikou', name: 'つりあいの飛脚', cond: { boss: 'ikoubee' } },
      { id: 'renritsu', name: '2つの式を結ぶ手', cond: { boss: 'rentoritsu' } },
      { id: 'tenkai', name: '式を組む大工', cond: { boss: 'tenkaizou' } },
      { id: 'futatsu', name: '2つの答えを知る人', cond: { boss: 'nijikaihime' } },
      { id: 'ookura', name: '文字を読みとく人', cond: { boss: 'mojibakeru' } }]
  }
});
})();
