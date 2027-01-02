/* ============================================================
 * コース: はじまりの大地 ① 数の浜(1回目:あさなぎの町・すなはまの草原・ぶんすうの洞窟)
 * 小数の 10倍・100倍、小数と 分数、約分、通分、分数の 計算。すべて 暗算で 解ける 重さ
 * 残りの 場所(しおかぜの草原・森・塔・神殿・灯台)は これから 足す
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

/* ==================== すなはまの草原 ==================== */

/* ---- ばいばいカモメ ---- */
types['hj-dec-x10'] = {
  name: '小数の10倍・100倍、10分の1・100分の1', level: 0,
  gen: function (R) {
    /* c = [もとの数の けた, 小数点を 動かす数]。もとの数は n × 10^けた。動かす数は 右が +、左が - */
    const c = R.pick([[-2, 1], [-2, 2], [-1, 2], [-1, -1], [0, -2]]), e = c[0], s = c[1], k = Math.abs(s);
    const n = R.int(1, 9) * 10 + R.int(1, 9);
    const show = function (d) { return String(d >= 0 ? n * Math.pow(10, d) : n / Math.pow(10, -d)); };
    const x = show(e), ans = show(e + s), T = Math.pow(10, k);
    return {
      text: 'つぎの 計算を せよ。', expr: x + (s > 0 ? ' × ' : ' ÷ ') + T, form: '□', answers: [ans], keys: ['.'],
      num: [s > 0 ? Number(x) * T : Number(x) / T],
      hint: '0 の 数だけ 小数点を 動かす。かけると 右へ、わると 左へ',
      explain: [T + ' は 0 が ' + k + 'つ なので、小数点を ' + (s > 0 ? '右' : '左') + 'へ ' + k + 'つ 動かす', x + (s > 0 ? ' × ' : ' ÷ ') + T + ' = ' + ans],
      mistakes: U.mistakes([ans], (k === 2
        ? [{ answers: [show(e + s / 2)], tag: 'dec-shift-count', msg: '0 の 数と、小数点を 動かした 数を 見くらべよう' }]
        : [{ answers: [show(e + 2 * s)], tag: 'dec-shift-count', msg: '0 の 数と、小数点を 動かした 数を 見くらべよう' }])
        .concat(s < 0
          ? [{ answers: [show(e - s)], tag: 'dec-shift-dir', msg: 'わると 小さくなるので、小数点を 動かす 向きを 見直そう' }]
          : [{ answers: [show(e + s + (k === 2 ? 1 : -2))], tag: k === 2 ? 'dec-shift-count' : 'dec-shift-dir', msg: k === 2 ? '0 の 数と、小数点を 動かした 数を 見くらべよう' : 'かけると 大きくなるので、小数点を 動かす 向きを 見直そう' }]))
    };
  }
};

/* ---- しょうすうヤドカリ ---- */
types['hj-dec-frac'] = {
  name: '小数を分数に直す', level: 0,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = [分子, 分母]。0.1 から 0.9 と、0.05 から 0.95（0.1 おき）の 19種類。
       小数の まま 打つと 正解に なるので、'.' の キーは 出さない */
    const L = [];
    for (let i = 1; i <= 9; i++) L.push([i, 10]);
    for (let i = 5; i <= 95; i += 10) L.push([i, 100]);
    const v = R.pick(L), n = v[0], m = v[1], x = String(n / m), g = gcd(n, m), ans = U.fracStr(n, m);
    return {
      text: 'つぎの 小数を 分数で 表せ。', expr: x, form: '□', answers: [ans], keys: ['分数'],
      num: [Number(x)],
      hint: m === 10 ? '0.1 は {1/10}。その 何こ分かを 考える' : '0.01 は {1/100}。その 何こ分かを 考える',
      explain: [x + ' は {' + n + '/' + m + '} と 同じ', g === 1 ? 'これは もう 約分できないので、答えは ' + U.am(ans) : '分子と 分母を ' + g + ' で わって、答えは ' + U.am(ans)],
      mistakes: U.mistakes([ans], (n === 1 ? [] : [
        { answers: [U.fracStr(1, n)], tag: 'dec-frac-one-over', msg: '小数の 数字を、分子で なく 分母に 書いていないか 見直そう' }])
        .concat([{ answers: [U.fracStr(n, m === 10 ? 100 : 10)], tag: 'dec-frac-place', msg: '小数点の 右の けた数と、分母の 0 の 数を 見くらべよう' }]))
    };
  }
};

/* ---- やくぶんペンギン ---- */
types['hj-frac-reduce'] = {
  name: '約分', level: 0,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = [約分した 分子, 約分した 分母, わる数]。もとの 分母は 20 まで */
    const L = [];
    for (let q = 2; q <= 9; q++) for (let p = 1; p < q; p++) for (let g = 2; q * g <= 20; g++) {
      if (gcd(p, q) === 1) L.push([p, q, g]);
    }
    const v = R.pick(L), p = v[0], q = v[1], g = v[2], a = p * g, b = q * g, ans = U.fracStr(a, b);
    return {
      text: 'つぎの 分数を 約分せよ。', expr: '{' + a + '/' + b + '}', form: '□', answers: [ans], keys: ['分数'],
      num: [p / q],
      hint: '分子と 分母の 両方を わり切れる、いちばん 大きい 数を さがす',
      explain: [a + ' と ' + b + ' を、どちらも ' + g + ' で わる', a + ' ÷ ' + g + ' = ' + p + '、' + b + ' ÷ ' + g + ' = ' + q + ' なので、答えは ' + U.am(ans)],
      /* 約分しきれていない 答え（もとの 分数と 同じ 値）は「入れ直し」に なるので、誤答に 入れない */
      mistakes: U.mistakes([ans], [
        { answers: [U.fracStr(p, b)], tag: 'reduce-one-side', msg: '分子と 分母の 両方を わったか 見直そう' },
        { answers: [U.fracStr(a, q)], tag: 'reduce-one-side', msg: '分子と 分母の 両方を わったか 見直そう' }])
    };
  }
};

types['hj-frac-common'] = {
  name: '通分したときの分子', level: 0,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = [分子, 分母, 何倍か]。そろえた 分母は 20 まで */
    const L = [];
    for (let q = 2; q <= 7; q++) for (let p = 1; p < q; p++) for (let k = 2; q * k <= 20; k++) {
      if (gcd(p, q) === 1) L.push([p, q, k]);
    }
    const v = R.pick(L), p = v[0], q = v[1], k = v[2], m = q * k, ans = String(p * k);
    return {
      text: 'つぎの a の 値を 求めよ。', expr: '{' + p + '/' + q + '} = {a/' + m + '}', form: 'a = □', answers: [ans],
      num: [p / q * m],
      hint: '分母が 何倍に なったかを 見て、分子も 同じだけ かける',
      explain: ['分母は ' + q + ' × ' + k + ' = ' + m, '分子にも ' + k + ' を かけて ' + p + ' × ' + k + ' = ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(p)], tag: 'frac-num-keep', msg: '分子にも 同じ 数を かけたか 見直そう' },
        { answers: [String(p + m - q)], tag: 'common-as-add', msg: '分母と 分子に 同じ 数を 足していないか 見直そう' }])
    };
  }
};

types['hj-frac-same'] = {
  name: '分母が同じ分数のたし算・ひき算', level: 0,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = [分子, 分子, 分母] の 一覧。分母は 3 から 10。
       答えは 0 より 大きく 1 より 小さく、約分が いらない 組だけ。たし算と ひき算は 半分ずつ 出す */
    const up = R.chance(0.5), L = [];
    for (let q = 3; q <= 10; q++) for (let a = 1; a < q; a++) for (let b = 1; b < q; b++) {
      const c = up ? a + b : a - b;
      if (c > 0 && c < q && gcd(c, q) === 1) L.push([a, b, q]);
    }
    const v = R.pick(L), a = v[0], b = v[1], q = v[2], c = up ? a + b : a - b;
    const s = up ? ' + ' : ' - ', x = '{' + a + '/' + q + '}', y = '{' + b + '/' + q + '}', one = '{1/' + q + '}', ans = U.fracStr(c, q);
    return {
      text: 'つぎの 計算を せよ。', expr: x + s + y, form: '□', answers: [ans], keys: ['分数'],
      num: [up ? a / q + b / q : a / q - b / q],
      hint: '分母が 同じ ときは、分母は そのまま。分子だけを ' + (up ? '足す' : '引く'),
      explain: [x + ' は ' + one + ' が ' + a + 'こ、' + y + ' は ' + one + ' が ' + b + 'こ', a + s + b + ' = ' + c + ' なので、' + one + ' が ' + c + 'こ。答えは ' + U.am(ans)],
      mistakes: U.mistakes([ans], [
        { answers: [U.fracStr(c, 2 * q)], tag: 'frac-add-both', msg: '分母どうしを 足していないか 見直そう' },
        { answers: [String(c)], tag: 'frac-den-drop', msg: '分母を 書き忘れていないか 見直そう' }]
        .concat(up || a + b === c * q ? [] : [{ answers: [U.fracStr(a + b, q)], tag: 'sub-as-add', msg: 'たし算か ひき算か、記号を 見直そう' }]))
    };
  }
};

/* ==================== ぶんすうの洞窟 ==================== */

/* ---- 1階 ぶんぼダンゴムシ ---- */
types['hj-frac-one-minus'] = {
  name: '1から分数をひく', level: 1,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* v = [分子, 分母]。約分ずみの 分数だけ なので、答えも 約分が いらない */
    const v = pickUntil(function () { return [R.int(1, 9), R.int(3, 10)]; },
      function (v) { return v[0] < v[1] && gcd(v[0], v[1]) === 1; }, [3, 8]);
    const p = v[0], q = v[1], ans = U.fracStr(q - p, q);
    return {
      text: 'つぎの 計算を せよ。', expr: '1 - {' + p + '/' + q + '}', form: '□', answers: [ans], keys: ['分数'],
      num: [1 - p / q],
      hint: '1 を、ひく 分数と 同じ 分母の 分数に 直す',
      explain: ['1 は {' + q + '/' + q + '} と 同じ', '{' + q + '/' + q + '} - {' + p + '/' + q + '} = ' + U.am(ans)],
      mistakes: U.mistakes([ans], [
        { answers: [p === 1 ? '0' : U.fracStr(p - 1, q)], tag: 'one-as-numer', msg: '1 を 分子の 1 と 考えていないか 見直そう' },
        { answers: [String(q - p)], tag: 'frac-den-drop', msg: '分母を 書き忘れていないか 見直そう' }])
    };
  }
};

types['hj-frac-int'] = {
  name: '整数と分数のかけ算', level: 1,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* v = [分子, 分母, 倍]。整数は 分母の 倍数で 30 まで（先に わり算が できる） */
    const v = pickUntil(function () { return [R.int(1, 6), R.int(2, 7), R.int(2, 9)]; },
      function (v) { return v[0] < v[1] && gcd(v[0], v[1]) === 1 && v[1] * v[2] <= 30; }, [2, 3, 2]);
    const p = v[0], q = v[1], k = v[2], n = q * k, ans = String(k * p);
    return {
      text: 'つぎの 計算を せよ。', expr: n + ' × {' + p + '/' + q + '}', form: '□', answers: [ans], keys: ['分数'],
      num: [n * p / q],
      hint: '整数は 分子に かける。先に 分母で わると、数が 小さくなる',
      explain: ['先に わると ' + n + ' ÷ ' + q + ' = ' + k, '分子を かけて ' + k + ' × ' + p + ' = ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [U.fracStr(n * p, n * q)], tag: 'frac-int-both', msg: '整数を 分母にも かけていないか 見直そう' },
        { answers: [String(n * p)], tag: 'frac-int-nodiv', msg: '分母で わるのを 忘れていないか 見直そう' }]
        .concat(p === 1 ? [] : [{ answers: [U.fracStr(n * q, p)], tag: 'frac-mul-as-div', msg: '分数を ひっくり返して いないか 見直そう' }]))
    };
  }
};

types['hj-frac-add-one'] = {
  name: '片方の分母だけ直すたし算', level: 1,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = [分子, 小さい分母, 分子, 何倍か] の 一覧。大きい分母は 10 まで。
       どちらも 約分ずみで、答えも 約分が いらない 組だけ */
    const L = [];
    for (let b = 2; b <= 5; b++) for (let k = 2; b * k <= 10; k++) for (let a = 1; a < b; a++) for (let c = 1; c < b * k; c++) {
      if (gcd(a, b) === 1 && gcd(c, b * k) === 1 && gcd(a * k + c, b * k) === 1) L.push([a, b, c, k]);
    }
    const v = R.pick(L);
    const a = v[0], b = v[1], c = v[2], k = v[3], d = b * k, ans = U.fracStr(a * k + c, d);
    const s = '{' + a + '/' + b + '}', t = '{' + c + '/' + d + '}', s2 = '{' + (a * k) + '/' + d + '}', sw = R.chance(0.5);
    return {
      text: 'つぎの 計算を せよ。', expr: sw ? t + ' + ' + s : s + ' + ' + t, form: '□', answers: [ans], keys: ['分数'],
      num: [a / b + c / d],
      hint: '大きい方の 分母に そろえる。直すのは 片方だけ',
      explain: [s + ' の 分子と 分母に ' + k + ' を かけると ' + s2, (sw ? t + ' + ' + s2 : s2 + ' + ' + t) + ' = ' + U.am(ans)],
      mistakes: U.mistakes([ans], [
        { answers: [U.fracStr(a + c, b + d)], tag: 'frac-add-both', msg: '分母どうしを 足していないか 見直そう' },
        { answers: [U.fracStr(a + c, d)], tag: 'frac-num-keep', msg: '分母を 直したとき、分子にも 同じ 数を かけたか 見直そう' }])
    };
  }
};

/* ---- 1階 かけわりトカゲ ---- */
types['hj-frac-mul'] = {
  name: '分数のかけ算', level: 1,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = [分子, 分母, 分子, 分母] の 一覧。とちゅうで 約分が いらず、答えの 分母は 20 まで。
       さいごの 条件は、2つの 誤答が 同じ 値に ならないため */
    const L = [];
    for (let b = 2; b <= 7; b++) for (let d = 2; d <= 7; d++) for (let a = 1; a < b; a++) for (let c = 1; c < d; c++) {
      if (b !== d && b * d <= 20 && gcd(a * c, b * d) === 1 && gcd(a, b) === 1 && gcd(c, d) === 1 &&
        (a * d + c * b) * b * c !== a * d * b * d) L.push([a, b, c, d]);
    }
    const v = R.pick(L);
    const a = v[0], b = v[1], c = v[2], d = v[3], ans = U.fracStr(a * c, b * d);
    return {
      text: 'つぎの 計算を せよ。', expr: '{' + a + '/' + b + '} × {' + c + '/' + d + '}', form: '□', answers: [ans], keys: ['分数'],
      num: [(a / b) * (c / d)],
      hint: 'かけ算は 通分しない。分子どうし、分母どうしを かける',
      explain: ['分子は ' + a + ' × ' + c + ' = ' + (a * c), '分母は ' + b + ' × ' + d + ' = ' + (b * d), '答えは ' + U.am(ans)],
      mistakes: U.mistakes([ans], [
        { answers: [U.fracStr(a * d + c * b, b * d)], tag: 'frac-mul-as-add', msg: '足し算の しかたで 計算していないか 見直そう' },
        { answers: [U.fracStr(a * d, b * c)], tag: 'frac-mul-as-div', msg: '分数を ひっくり返して いないか 見直そう' }])
    };
  }
};

/* ---- 2階 ひっくりガメ ---- */
types['hj-reciprocal'] = {
  name: '逆数', level: 2,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* v = [分子, 分母]。1 より 大きい 分数も 出る */
    const v = pickUntil(function () { return [R.int(1, 10), R.int(2, 10)]; },
      function (v) { return v[0] !== v[1] && gcd(v[0], v[1]) === 1; }, [3, 5]);
    const p = v[0], q = v[1], ans = U.fracStr(q, p);
    return {
      text: 'つぎの 数に 何を かけると 1 に なるか。', expr: '{' + p + '/' + q + '}', form: '□', answers: [ans], keys: ['分数'],
      num: [1 / (p / q)],
      hint: 'かけて 1 に なる 数を 逆数と いう。分子と 分母に 注目',
      explain: ['分子と 分母を 入れかえると {' + q + '/' + p + '}', '確かめると {' + p + '/' + q + '} × {' + q + '/' + p + '} = 1'].concat(p === 1 ? ['{' + q + '/1} は ' + q + ' と 同じなので、答えは ' + ans] : []),
      mistakes: U.mistakes([ans], [
        { answers: [q > p ? U.fracStr(q - p, q) : '-' + U.fracStr(p - q, q)], tag: 'recip-as-add', msg: '足して 1 に なる 数を 答えていないか 見直そう' },
        { answers: ['-' + U.fracStr(p, q)], tag: 'recip-as-neg', msg: '変えるのは 符号か、分子と 分母の 場所か、確かめよう' }])
    };
  }
};

types['hj-frac-div'] = {
  name: '分数のわり算', level: 2,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = [分子, 分母, 分子, 分母] の 一覧。とちゅうで 約分が いらず、答えの 分母は 20、分子は 30 まで */
    const L = [];
    for (let b = 2; b <= 7; b++) for (let d = 2; d <= 7; d++) for (let a = 1; a < b; a++) for (let c = 1; c < d; c++) {
      if (gcd(a * d, b * c) === 1 && gcd(a, b) === 1 && gcd(c, d) === 1 && b * c <= 20 && a * d <= 30) L.push([a, b, c, d]);
    }
    const v = R.pick(L);
    const a = v[0], b = v[1], c = v[2], d = v[3], ans = U.fracStr(a * d, b * c);
    return {
      text: 'つぎの 計算を せよ。', expr: '{' + a + '/' + b + '} ÷ {' + c + '/' + d + '}', form: '□', answers: [ans], keys: ['分数'],
      num: [(a / b) / (c / d)],
      hint: 'わる 数(後ろの 分数)を ひっくり返して、かけ算に 直す',
      explain: ['後ろを ひっくり返して {' + a + '/' + b + '} × {' + d + '/' + c + '}', '= ' + U.am(ans)],
      mistakes: U.mistakes([ans], [
        { answers: [U.fracStr(a * c, b * d)], tag: 'frac-div-noflip', msg: '後ろの 分数を ひっくり返したか 見直そう' },
        { answers: [U.fracStr(b * c, a * d)], tag: 'frac-div-flip-first', msg: '前の 分数を ひっくり返して いないか 見直そう' }])
    };
  }
};

/* ---- ボス 洞窟の石工ツウブンタ ---- */
types['hj-frac-add'] = {
  name: '分母のちがう分数のたし算', level: 3,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = [分子, 分母, 分子, 分母] の 一覧。見本1と 同じく、どちらも 約分ずみで、そろえた分母は 20 まで。
       片方だけ 直せば 足せる 組（{1/2} と {1/4} など）は hj-frac-add-one で 出すので、ここでは 出さない */
    const L = [];
    for (let b = 2; b <= 6; b++) for (let d = b + 1; d <= 6; d++) for (let a = 1; a <= 3 && a < b; a++) for (let c = 1; c <= 3 && c < d; c++) {
      if (d % b !== 0 && gcd(a, b) === 1 && gcd(c, d) === 1 && b * d / gcd(b, d) <= 20) L.push([a, b, c, d]);
    }
    const v = R.pick(L);
    const a = v[0], b = v[1], c = v[2], d = v[3], m = b * d / gcd(b, d), p = a * m / b, q = c * m / d, ans = U.fracStr(p + q, m);
    return {
      text: 'つぎの 計算を せよ。', expr: '{' + a + '/' + b + '} + {' + c + '/' + d + '}', form: '□', answers: [ans], keys: ['分数'],
      num: [a / b + c / d],
      hint: '分母を そろえてから 分子を 足す',
      explain: ['分母を ' + m + ' に そろえると {' + p + '/' + m + '} + {' + q + '/' + m + '}', '分子を 足して、答えは ' + U.am(ans)],
      mistakes: U.mistakes([ans], [
        { answers: [U.fracStr(a + c, b + d)], tag: 'frac-add-both', msg: '分母どうしを 足していないか 見直そう' },
        { answers: [U.fracStr(a + c, m)], tag: 'frac-num-keep', msg: '分母を そろえたとき、分子にも 同じ 数を かけたか 見直そう' }])
    };
  }
};

types['hj-frac-mix'] = {
  name: '分数の計算の順序（かけ算が先）', level: 3,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* P = [分子, 分母, 分子, 分母, 積の分子, 積の分母]。かけると 小さい 分数に なる 組 */
    const P = [[1, 2, 2, 3, 1, 3], [2, 3, 1, 2, 1, 3], [1, 3, 3, 4, 1, 4], [3, 4, 1, 3, 1, 4], [2, 3, 3, 4, 1, 2], [3, 4, 2, 3, 1, 2],
      [1, 2, 2, 5, 1, 5], [2, 5, 1, 2, 1, 5], [1, 4, 2, 3, 1, 6], [2, 3, 1, 4, 1, 6]];
    /* v = [分子, 分母, P の 番号, 符号]。通分した 分母は 12 まで。
       ひき算は、前から 順に 計算しても 負の数に ならない 組だけ。
       さいごの 3つの 条件は、正解、前から 順に 計算した 値 X、かけ算だけの 値の 3つが 重ならないため */
    const v = pickUntil(function () { return [R.int(1, 5), R.int(2, 6), R.int(0, P.length - 1), R.chance(0.5) ? 1 : -1]; },
      function (v) {
        const w = P[v[2]], m = v[1] * w[5] / gcd(v[1], w[5]);
        const N = (v[0] * w[1] + v[3] * w[0] * v[1]) * w[2], D = v[1] * w[1] * w[3];   /* X = N/D */
        return v[0] < v[1] && gcd(v[0], v[1]) === 1 && v[1] !== w[5] && m <= 12 && (v[3] > 0 || v[0] * w[1] > w[0] * v[1]) &&
          N * w[5] !== w[4] * D && v[0] * w[5] + v[3] * w[4] * v[1] !== w[4] * v[1] && N * v[1] * w[5] !== (v[0] * w[5] + v[3] * w[4] * v[1]) * D;
      }, [3, 4, 0, -1]);
    const a = v[0], b = v[1], w = P[v[2]], g = v[3], o = g > 0 ? ' + ' : ' - ', m = b * w[5] / gcd(b, w[5]);
    const p = a * m / b, q = w[4] * m / w[5], ans = U.fracStr(p + g * q, m), M = '{' + w[4] + '/' + w[5] + '}', A = '{' + a + '/' + b + '}';
    const K = '{' + w[0] + '/' + w[1] + '} × {' + w[2] + '/' + w[3] + '}';
    return {
      text: 'つぎの 計算を せよ。', expr: A + o + K, form: '□', answers: [ans], keys: ['分数'],
      num: [a / b + g * (w[0] / w[1]) * (w[2] / w[3])],
      hint: 'たし算・ひき算より、かけ算を 先に する',
      explain: ['かけ算が 先。' + K + ' = ' + M, A + o + M + ' = {' + p + '/' + m + '}' + o + '{' + q + '/' + m + '}', (ans === (p + g * q) + '/' + m ? '' : '{' + (p + g * q) + '/' + m + '} を 約分して、') + '答えは ' + U.am(ans)],
      mistakes: U.mistakes([ans], [
        { answers: [U.fracStr((a * w[1] + g * w[0] * b) * w[2], b * w[1] * w[3])], tag: 'order-left', msg: '前から 順に 計算していないか 見直そう' },
        { answers: [U.fracStr(w[4], w[5])], tag: 'order-stop', msg: 'かけ算の あと、前の 分数との 計算を したか 確かめよう' }])
    };
  }
};

/* ==================== しおかぜの草原 ==================== */
types['hj-mul-blank'] = {
  name: '九九の穴うめ', level: 0,
  gen: function (R) {
    const a = R.int(2, 9), b = R.int(2, 9), n = a * b, ans = String(b);
    const near = [];                       /* となりの 九九（2 から 9 の 中だけ） */
    if (b > 2) near.push(b - 1);
    if (b < 9) near.push(b + 1);
    return {
      text: a + ' に 何を かけると ' + n + ' に なるか。', form: a + ' × □ = ' + n, answers: [ans],
      num: [n / a],
      hint: a + 'の段の 九九で、答えが ' + n + ' に なる 所を さがす',
      explain: [a + 'の段の 九九で、' + a + ' × ' + b + ' = ' + n, 'わり算で ' + n + ' ÷ ' + a + ' = ' + b + ' と 求めてもよい'],
      mistakes: U.mistakes([ans], near.map(function (x) {
        return { answers: [String(x)], tag: 'kuku-near', msg: 'となりの 九九と まちがえていないか、かけて 確かめよう' };
      }).concat(n - a > b + 1 ? [{ answers: [String(n - a)], tag: 'mul-as-sub', msg: 'ひき算を していないか 見直そう' }] : []))
    };
  }
};

types['hj-int-sub'] = {
  name: 'くり下がりのあるひき算', level: 0,
  gen: function (R) {
    /* v = [ひかれる数, ひく数]。一の位で かならず くり下がる。
       一の位の 差が 5 の 組は、2つの 誤答が 同じ 値に なるので 出さない */
    const v = pickUntil(function () { return [R.int(21, 98), R.int(12, 89)]; },
      function (v) { return v[0] - v[1] >= 5 && v[0] % 10 < v[1] % 10 && v[1] % 10 - v[0] % 10 !== 5; }, [52, 18]);
    const a = v[0], b = v[1], a1 = Math.floor(a / 10), a0 = a % 10, b1 = Math.floor(b / 10), b0 = b % 10;
    const one = 10 + a0 - b0, ten = a1 - 1 - b1, ans = String(10 * ten + one);
    return {
      text: 'つぎの 計算を せよ。', expr: a + ' - ' + b, form: '□', answers: [ans],
      num: [a - b],
      hint: '一の位が 引けない ときは、十の位から 1 くり下げる',
      explain: ['一の位は くり下げて ' + (10 + a0) + ' - ' + b0 + ' = ' + one, '十の位は ' + a1 + ' - 1 - ' + b1 + ' = ' + ten, '答えは ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(a - b + 10)], tag: 'borrow-forget', msg: 'くり下げた 1 を、十の位から 引いたか 見直そう' },
        { answers: [String(10 * (a1 - b1) + b0 - a0)], tag: 'borrow-reverse', msg: '一の位を 下から 上に 引いていないか 見直そう' }])
    };
  }
};

types['hj-dec-add'] = {
  name: '小数のたし算（位をそろえる）', level: 0,
  gen: function (R) {
    /* v = [小数第一位までの数の10倍, 小数第二位までの数の100倍]。くり上がりは 出ない */
    const v = pickUntil(function () { return [R.int(11, 39), R.int(11, 59)]; },
      function (v) { return v[0] % 10 !== 0 && v[1] % 10 !== 0 && v[0] % 10 + Math.floor(v[1] / 10) < 10; }, [12, 35]);
    const a = v[0], b = v[1], x = String(a / 10), y = String(b / 100), n = a * 10 + b, ans = String(n / 100), sw = R.chance(0.5);
    return {
      text: 'つぎの 計算を せよ。', expr: sw ? y + ' + ' + x : x + ' + ' + y, form: '□', answers: [ans], keys: ['.'],
      num: [a / 10 + b / 100],
      hint: '小数点の 位置を そろえる。' + x + ' は ' + x + '0 と 同じ',
      explain: [x + ' を ' + x + '0 と 考えて、小数点を そろえる', sw ? y + ' + ' + x + '0 = ' + ans : x + '0 + ' + y + ' = ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String((a + b) / 100)], tag: 'dec-align', msg: '右はしで なく、小数点で そろえたか 見直そう' },
        { answers: [String((a + b) / 10)], tag: 'dec-align', msg: '右はしで なく、小数点で そろえたか 見直そう' }])
    };
  }
};

types['hj-div-rem'] = {
  name: 'わり算の商とあまり', level: 0,
  gen: function (R) {
    /* 商と あまりを 先に 決めて、わられる数を 作る。商は 2 から 9（九九の 中） */
    const b = R.int(3, 9), q = R.int(2, 9), r = R.int(1, b - 1), n = b * q + r;
    return {
      text: 'つぎの わり算の 商と あまりを 求めよ。', expr: n + ' ÷ ' + b, form: '商 □, あまり □', answers: [String(q), String(r)],
      num: [Math.floor(n / b), n % b],
      hint: b + 'の段の 九九で、' + n + ' を こえない いちばん 大きい 数を さがす',
      explain: [b + ' × ' + q + ' = ' + (b * q) + '、' + b + ' × ' + (q + 1) + ' = ' + (b * (q + 1)) + ' は ' + n + ' を こえる',
        n + ' - ' + (b * q) + ' = ' + r + ' なので、商 ' + q + ', あまり ' + r],
      mistakes: U.mistakes([String(q), String(r)], [
        { answers: [String(q - 1), String(r + b)], tag: 'rem-too-big', msg: 'あまりが わる数より 小さいか 見直そう' },
        { answers: [String(q + 1), String(b - r)], tag: 'quot-over', msg: '九九の 答えが、わられる数を こえていないか 見直そう' }])
    };
  }
};

/* ==================== ばいすうの森 ==================== */
types['hj-gcd'] = {
  name: '最大公約数', level: 1,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = [最大公約数, 何倍か, 何倍か]。どちらの 数も 九九の 答えで、54 まで */
    const L = [];
    for (let g = 3; g <= 9; g++) for (let m = 2; m <= 8; m++) for (let n = m + 1; n <= 9; n++) {
      if (gcd(m, n) === 1 && g * n <= 54 && g * m * n <= 120) L.push([g, m, n]);
    }
    const v = R.pick(L), g = v[0], m = v[1], n = v[2], a = g * m, b = g * n, ans = String(g);
    let p = 2; for (let i = 7; i >= 2; i--) if (g % i === 0 && i < g) p = i;     /* g の いちばん 小さい 約数 */
    return {
      text: a + ' と ' + b + ' の 最大公約数を 求めよ。', form: '□', answers: [ans],
      num: [gcd(a, b)],
      hint: '九九で、両方の 数が 出てくる いちばん 大きい 段を さがす',
      explain: [a + ' = ' + g + ' × ' + m + '、' + b + ' = ' + g + ' × ' + n, m + ' と ' + n + ' を 両方 わり切る 数は 1 だけなので、答えは ' + ans],
      mistakes: U.mistakes([ans], (g % p === 0 ? [
        { answers: [String(p)], tag: 'gcd-not-max', msg: 'もっと 大きい 数で、両方を わり切れないか 確かめよう' }] : []).concat([
        { answers: [String(g * m * n)], tag: 'gcd-lcm-swap', msg: '公約数と 公倍数の どちらを 聞かれているか 見直そう' }]))
    };
  }
};

types['hj-lcm'] = {
  name: '最小公倍数', level: 1,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = 2つの 数の 一覧。かけるだけでは 答えに ならない 組で、答えは 60 まで */
    const L = [];
    for (let a = 4; a <= 15; a++) for (let b = a + 1; b <= 20; b++) {
      if (gcd(a, b) > 1 && b % a !== 0 && a * b / gcd(a, b) <= 60) L.push([a, b]);
    }
    const v = R.pick(L), a = v[0], b = v[1], g = gcd(a, b), ans = String(a * b / g), row = [];
    for (let i = 1; i <= a / g; i++) row.push(b * i);
    return {
      text: a + ' と ' + b + ' の 最小公倍数を 求めよ。', form: '□', answers: [ans],
      num: [row.filter(function (x) { return x % a === 0; })[0]],
      hint: '大きい方の 数の 倍数を 順に 言って、小さい方で わり切れるか 見る',
      explain: [b + ' の 倍数は ' + row.join('、'), 'この中で ' + a + ' でも わり切れる 数は ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(a * b)], tag: 'lcm-as-product', msg: 'もっと 小さい 公倍数が ないか 確かめよう' },
        { answers: [String(g)], tag: 'gcd-lcm-swap', msg: '公約数と 公倍数の どちらを 聞かれているか 見直そう' }])
    };
  }
};

types['hj-common-mult'] = {
  name: '公倍数を見つける', level: 1,
  gen: function (R) {
    /* a と b の 公倍数を 1つ、片方だけの 倍数を 1つずつ、どちらでも ない 数を 1つ ならべる。b は a の 倍数に しない */
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    const v = pickUntil(function () { const a = R.int(2, 8), b = R.int(3, 9), l = a * b / gcd(a, b); return [a, b, l * R.int(1, 3)]; }, function (v) { return v[0] < v[1] && v[1] % v[0] !== 0 && v[2] >= 12 && v[2] <= 72; }, [6, 8, 48]);
    const a = v[0], b = v[1], m = v[2], A = [], B = [], C = [];
    for (let i = 11; i <= 75; i++) { const p = i % a === 0, q = i % b === 0; if (p && !q && i <= a * 12) A.push(i); if (q && !p && i <= b * 9) B.push(i); if (!p && !q) C.push(i); }
    const x = R.pick(A), y = R.pick(B), z = R.pick(C), list = [m, x, y, z].sort(function (s, t) { return s - t; }), ans = String(m);
    const chk = list.filter(function (n) { let p = 0, q = 0; for (let i = a; i <= n; i += a) p = i; for (let i = b; i <= n; i += b) q = i; return p === n && q === n; });     /* 検算：a ずつ、b ずつ 足して、ちょうど なるか */
    return {
      text: list.join('、') + ' の 中で、' + a + ' と ' + b + ' の 公倍数は どれか。その 数を 答えよ。', form: '□', answers: [ans],
      num: [chk.length === 1 ? chk[0] : -1],
      hint: a + ' でも ' + b + ' でも わり切れる 数を さがす',
      explain: [m + ' ÷ ' + a + ' = ' + m / a + '、' + m + ' ÷ ' + b + ' = ' + m / b, '両方で わり切れるのは ' + m + ' だけなので、答えは ' + m],
      mistakes: U.mistakes([ans], [{ answers: [String(x)], tag: 'mult-one', msg: x + ' が ' + b + ' でも わり切れるか 確かめよう' }, { answers: [String(y)], tag: 'mult-one', msg: y + ' が ' + a + ' でも わり切れるか 確かめよう' }, { answers: [String(z)], tag: 'mult-none', msg: z + ' が ' + a + ' で わり切れるか 確かめよう' }])
    };
  }
};

types['hj-prime-find'] = {
  name: '素数を見つける', level: 2,
  gen: function (R) {
    /* C = 素数でない数と、その 分け方。どれも 九九に 出てくる 奇数 */
    const C = [[9, 3, 3], [15, 3, 5], [21, 3, 7], [25, 5, 5], [27, 3, 9], [35, 5, 7], [45, 5, 9], [49, 7, 7], [63, 7, 9], [81, 9, 9]];
    const p = R.pick([11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61]);
    const c = R.shuffle(C).slice(0, 3).sort(function (x, y) { return x[0] - y[0]; });
    const list = c.map(function (x) { return x[0]; }).concat([p]).sort(function (x, y) { return x - y; }), ans = String(p);
    /* 検算：2 から その数の 手前まで、どれでも わり切れない 数を さがす */
    const chk = list.filter(function (x) { for (let i = 2; i < x; i++) if (x % i === 0) return false; return true; });
    return {
      text: 'つぎの 4つの 中に、素数が 1つ ある。その 数を 答えよ。', expr: list.join('、'), form: '□', answers: [ans],
      num: [chk.length === 1 ? chk[0] : -1],
      hint: '3、5、7 で わり切れる 数を のぞいていく',
      explain: [c.map(function (x) { return x[0] + ' = ' + x[1] + ' × ' + x[2]; }).join('、'), '残った ' + p + ' は、1 と ' + p + ' でしか わり切れない'],
      mistakes: U.mistakes([ans], c.map(function (x) {
        return { answers: [String(x[0])], tag: 'prime-miss', msg: x[0] + ' が 九九に 出てこないか 確かめよう' };
      }))
    };
  }
};

types['hj-factorize-exp'] = {
  name: '素因数分解の指数', level: 2,
  gen: function (R) {
    /* v = [素数, 指数, 残りの素数]。残りが 1 の ときは、1つの 素数だけの 累乗。もとの数は 81 まで。全部で 19種類 */
    const v = R.pick([[2, 2, 3], [2, 2, 5], [2, 2, 7], [2, 3, 3], [2, 3, 5], [2, 3, 7], [2, 4, 3], [2, 4, 5], [3, 2, 2], [3, 2, 5], [3, 2, 7], [3, 3, 2],
      [5, 2, 2], [5, 2, 3], [2, 4, 1], [2, 5, 1], [2, 6, 1], [3, 3, 1], [3, 4, 1]]);
    const p = v[0], k = v[1], m = v[2], N = Math.pow(p, k) * m, P = p + '^{a}', ans = String(k), row = [N];
    let c = 0; for (let x = N; c < 10 && x % p === 0; c++) { x = x / p; row.push(x); }     /* 検算：わり切れる 回数を 数える */
    return {
      text: N + ' を 素因数分解した。a の 値を 求めよ。', expr: N + ' = ' + (m === 1 ? P : p < m ? P + ' × ' + m : m + ' × ' + P), form: 'a = □', answers: [ans],
      num: [c],
      hint: N + ' を ' + p + ' で わっていき、何回 わり切れるかを 数える',
      explain: [p + ' で わっていくと ' + row.join('、'), p + ' で ' + k + '回 わり切れたので、a = ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(Math.pow(p, k))], tag: 'exp-value', msg: '指数で なく、かけた 答えを 書いていないか 見直そう' },
        { answers: [String(k - 1)], tag: 'exp-count', msg: p + ' で 何回 わり切れるか、もう一度 数えよう' }])
    };
  }
};

types['hj-factorize-back'] = {
  name: '素因数分解からもとの数', level: 2,
  gen: function (R) {
    /* v = [素数, 指数, 残りの 数…]。もとの 数は 90 まで */
    const v = R.pick([[2, 2, 3], [2, 2, 5], [2, 2, 7], [2, 2, 11], [2, 3, 3], [2, 3, 5], [2, 3, 7], [2, 4, 3], [2, 4, 5], [3, 2, 2], [3, 2, 5], [3, 2, 7], [3, 3, 2], [5, 2, 2], [5, 2, 3], [2, 2, 3, 5], [2, 2, 3, 7], [3, 2, 2, 5], [2, 5, 1], [3, 4, 1]]);
    const p = v[0], k = v[1], W = v.slice(2).filter(function (x) { return x > 1; }), P = Math.pow(p, k), r = W.reduce(function (s, x) { return s * x; }, 1), N = P * r, ans = String(N);
    const F = W.map(function (x) { return [x, String(x)]; }).concat([[p, p + '^' + k]]).sort(function (s, t) { return s[0] - t[0]; }).map(function (x) { return x[1]; }).join(' × ');
    let n = 1; for (let i = 0; i < k; i++) { let s = 0; for (let j = 0; j < p; j++) s += n; n = s; } let c = 0; for (let i = 0; i < n; i++) c += r;     /* 検算：かけ算を 足し算で する */
    const E = []; for (let i = 0; i < k; i++) E.push(p);
    return {
      text: 'ある 数を 素因数分解すると、つぎの ように なった。もとの 数を 求めよ。', expr: F, form: '□', answers: [ans],
      num: [c],
      hint: '先に ' + p + '^' + k + ' を 計算する。' + p + ' を ' + k + 'つ かける',
      explain: W.length ? [p + '^' + k + ' = ' + E.join(' × ') + ' = ' + P, [P].concat(W).join(' × ') + ' = ' + N + ' なので、答えは ' + N] : [p + '^' + k + ' は、' + p + ' を ' + k + 'つ かけた 数', E.join(' × ') + ' = ' + N + ' なので、答えは ' + N],
      mistakes: U.mistakes([ans], [{ answers: [String(p * k * r)], tag: 'pow-times', msg: p + '^' + k + ' は ' + p + ' × ' + k + ' では ない。' + p + ' を ' + k + 'つ かけたか 見直そう' }, { answers: [String(p * r)], tag: 'pow-forget', msg: '指数の ' + k + ' を 使ったか 見直そう' }, r > 1 ? { answers: [String(P)], tag: 'factor-left', msg: 'まだ かけて いない 数が ないか 見直そう' } : null])
    };
  }
};

types['hj-factorize-full'] = {
  name: '素因数分解（指数2つ）', level: 3,
  gen: function (R) {
    /* v = [素数, 素数, 指数, 指数]。もとの数は 100 まで。全部で 17種類 */
    const v = R.pick([[2, 3, 2, 1], [2, 3, 3, 1], [2, 3, 4, 1], [2, 3, 1, 2], [2, 3, 2, 2], [2, 3, 3, 2], [2, 3, 1, 3], [2, 5, 2, 1], [2, 5, 3, 1], [2, 5, 4, 1],
      [2, 5, 1, 2], [2, 5, 2, 2], [2, 7, 2, 1], [2, 7, 3, 1], [3, 5, 2, 1], [3, 5, 1, 2], [3, 7, 2, 1]]);
    const p = v[0], q = v[1], a = v[2], b = v[3], x = Math.pow(p, a), y = Math.pow(q, b), N = x * y;
    const count = function (n, d) { let c = 0; for (; c < 10 && n % d === 0; c++) n = n / d; return c; };     /* 検算：わり切れる 回数を 数える */
    return {
      text: N + ' を 素因数分解した。a と b の 値を 求めよ。', expr: N + ' = ' + p + '^{a} × ' + q + '^{b}', form: 'a = □、b = □', answers: [String(a), String(b)],
      num: [count(N, p), count(N, q)],
      hint: N + ' を、まず ' + p + ' で わり切れなくなるまで わる',
      explain: [p + ' で わり切れるだけ わると ' + N + ' = ' + x + ' × ' + y, x + ' = ' + p + '^' + a + '、' + y + ' = ' + q + '^' + b, '答えは a = ' + a + '、b = ' + b],
      mistakes: U.mistakes([String(a), String(b)], [
        { answers: [String(x), String(y)], tag: 'exp-value', msg: '指数で なく、かけた 答えを 書いていないか 見直そう' },
        { answers: [String(b), String(a)], tag: 'exp-swap', msg: 'a と b が、それぞれ どの 数の 指数かを 見直そう' }])
    };
  }
};

types['hj-lcm-word'] = {
  name: '最小公倍数の文章題', level: 3,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = 2つの 数の 一覧。hj-lcm と 同じ 組 */
    const L = [];
    for (let a = 4; a <= 15; a++) for (let b = a + 1; b <= 20; b++) {
      if (gcd(a, b) > 1 && b % a !== 0 && a * b / gcd(a, b) <= 60) L.push([a, b]);
    }
    const v = R.pick(L), a = v[0], b = v[1], g = gcd(a, b), ans = String(a * b / g), row = [];
    for (let i = 1; i <= a / g; i++) row.push(b * i);
    /* 場面は 3つ。[問題文, 答えの 形, 単位] */
    const s = R.pick([
      ['バスは ' + a + '分ごと、電車は ' + b + '分ごとに 出る。いま 同時に 出た。つぎに 同時に 出るのは 何分後か。', '□ 分後', '分後'],
      ['灯台の 赤い 光は ' + a + '秒ごと、青い 光は ' + b + '秒ごとに 光る。いま 同時に 光った。つぎに 同時に 光るのは 何秒後か。', '□ 秒後', '秒後'],
      ['たて ' + a + 'cm、横 ' + b + 'cm の 板を 同じ 向きに しきつめて、正方形を 作る。1辺は いちばん 小さくて 何cm か。', '□ cm', 'cm']]);
    return {
      text: s[0], form: s[1], answers: [ans],
      num: [row.filter(function (x) { return x % a === 0; })[0]],
      hint: '両方の 数の 倍数に なる、いちばん 小さい 数を さがす',
      explain: [a + ' と ' + b + ' の 最小公倍数を 求める', b + ' の 倍数 ' + row.join('、') + ' の 中で、' + a + ' でも わり切れる 数は ' + ans, '答えは ' + ans + ' ' + s[2]],
      mistakes: U.mistakes([ans], [
        { answers: [String(a * b)], tag: 'lcm-as-product', msg: 'もっと 小さい 公倍数が ないか 確かめよう' },
        { answers: [String(g)], tag: 'gcd-lcm-swap', msg: '公約数と 公倍数の どちらを 使うか 見直そう' },
        { answers: [String(a + b)], tag: 'lcm-as-sum', msg: '2つの 数を 足していないか 見直そう' }])
    };
  }
};

/* ==================== プラスマイナスの塔 ==================== */
types['hj-neg-add'] = {
  name: '正負の数のたし算', level: 1,
  gen: function (R) {
    /* v = [前の数, 後ろの数]。少なくとも 片方は 負の数で、答えは 0 に しない */
    const v = pickUntil(function () { return [R.int(1, 9) * (R.chance(0.6) ? -1 : 1), R.int(1, 9) * (R.chance(0.6) ? -1 : 1)]; },
      function (v) { return (v[0] < 0 || v[1] < 0) && v[0] + v[1] !== 0; }, [-7, 3]);
    const a = v[0], b = v[1], x = Math.abs(a), y = Math.abs(b), same = a * b > 0, far = x > y ? a : b;
    const show = function (n) { return '(' + (n > 0 ? '+' : '-') + Math.abs(n) + ')'; };
    /* 答えは「大きさと 符号」の 決まりで 作り、num で ふつうに 足して 確かめる */
    const size = same ? x + y : Math.abs(x - y), sign = far < 0 ? -1 : 1, ans = String(sign * size);
    return {
      text: 'つぎの 計算を せよ。', expr: show(a) + ' + ' + show(b), form: '□', answers: [ans],
      num: [a + b],
      hint: '数直線で、プラスは 右へ、マイナスは 左へ 進む',
      explain: same
        ? ['同じ 符号どうしは、大きさを 足す。' + x + ' + ' + y + ' = ' + size, '符号は マイナスの ままなので、答えは ' + ans]
        : ['ちがう 符号どうしは、大きさの 差を とる。' + Math.max(x, y) + ' - ' + Math.min(x, y) + ' = ' + size, '符号は 大きさが 大きい方と 同じなので、答えは ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(sign * (same ? Math.abs(x - y) : x + y))], tag: 'neg-size-op', msg: '2つの 符号が 同じか ちがうかを 見て、大きさを 足すか 引くか 見直そう' },
        { answers: [String(-sign * size)], tag: 'neg-sign', msg: '答えの 符号が どちらに なるか 見直そう' }])
    };
  }
};

types['hj-neg-plain'] = {
  name: 'かっこのない式の計算', level: 2,
  gen: function (R) {
    /* v = [前の数, ひく数]。答えは いつも 負の数。3 - 8 の 形と -2 - 6 の 形を 半分ずつ */
    const v = pickUntil(function () { return [R.int(1, 9) * (R.chance(1 / 3) ? -1 : 1), R.int(2, 9)]; },
      function (v) { return v[0] < v[1]; }, [-2, 6]);
    const a = v[0], b = v[1], x = Math.abs(a), size = a < 0 ? x + b : b - x, ans = '-' + size;
    return {
      text: 'つぎの 計算を せよ。', expr: a + ' - ' + b, form: '□', answers: [ans],
      num: [a - b],
      hint: '数直線で、前の 数から 左へ 進むと 考える',
      explain: ['数直線の ' + a + ' から、左へ ' + b + ' 進む',
        a < 0 ? '0 から 左へ ' + x + ' + ' + b + ' = ' + size + ' の 所なので、答えは ' + ans : '0 を こえて 左へ ' + b + ' - ' + x + ' = ' + size + ' の 所なので、答えは ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(size)], tag: 'neg-sign', msg: '答えの 符号が どちらに なるか 見直そう' },
        { answers: [String(-(a < 0 ? Math.abs(b - x) : x + b))], tag: 'neg-size-op', msg: '0 から どれだけ はなれるかを、数直線で 確かめよう' }])
    };
  }
};

types['hj-neg-sub'] = {
  name: '負の数をひく', level: 1,
  gen: function (R) {
    /* v = [前の数, ひく数の大きさ]。答えは 0 に しない */
    const v = pickUntil(function () { return [R.int(1, 9) * (R.chance(0.5) ? -1 : 1), R.int(2, 9)]; },
      function (v) { return v[0] + v[1] !== 0; }, [3, 5]);
    const a = v[0], b = v[1], ans = String(a + b);
    return {
      text: 'つぎの 計算を せよ。', expr: (a < 0 ? '(' + a + ')' : a) + ' - (-' + b + ')', form: '□', answers: [ans],
      num: [a - (-b)],
      hint: '負の数を ひくのは、正の数を 足すのと 同じ',
      explain: ['-(-' + b + ') は + ' + b + ' に 直せる', a + ' + ' + b + ' = ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(a - b)], tag: 'neg-sub-keep', msg: 'マイナスが 2つ 続く所を プラスに 直したか 見直そう' },
        { answers: [String(-(a + b))], tag: 'neg-sign', msg: '答えの 符号が どちらに なるか 見直そう' }])
    };
  }
};

types['hj-neg-mul'] = {
  name: '正負の数のかけ算・わり算', level: 1,
  gen: function (R) {
    /* v = [前の数, 後ろの数]。少なくとも 片方は 負の数（さいごの 条件は、2つの 誤答が 同じ 値に ならないため）。
       わり算は かけ算の 逆で 作るので、かならず わり切れる */
    const v = pickUntil(function () { return [R.int(2, 9) * (R.chance(0.6) ? -1 : 1), R.int(2, 9) * (R.chance(0.6) ? -1 : 1)]; },
      function (v) { return (v[0] < 0 || v[1] < 0) && v[0] + v[1] !== -v[0] * v[1]; }, [-4, -6]);
    const div = R.chance(0.4), a = div ? v[0] * v[1] : v[0], b = v[1], same = a * b > 0;
    const show = function (n) { return n < 0 ? '(' + n + ')' : String(n); };
    const x = Math.abs(a), y = Math.abs(b), size = div ? x / y : x * y, ans = String(same ? size : -size), op = div ? ' ÷ ' : ' × ';
    return {
      text: 'つぎの 計算を せよ。', expr: show(a) + op + show(b), form: '□', answers: [ans],
      num: [div ? a / b : a * b],
      hint: '先に 符号を 決める。同じ 符号なら プラス、ちがう 符号なら マイナス',
      explain: [(same ? '同じ 符号なので、答えは プラス' : 'ちがう 符号なので、答えは マイナス'), x + op + y + ' = ' + size + ' なので、答えは ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(same ? -size : size)], tag: 'neg-mul-sign', msg: 'マイナスが いくつ あるか 数えて、符号を 見直そう' }]
        .concat(div ? [] : [{ answers: [String(a + b)], tag: 'mul-as-add', msg: 'かけ算の 記号を 足し算と 見まちがえていないか 見直そう' }]))
    };
  }
};

types['hj-neg-pow'] = {
  name: '負の数の累乗（かっこの有無）', level: 2,
  gen: function (R) {
    /* 2乗は 2〜9、3乗は 2 と 3 だけ。かっこの ある・なしで 全部で 20種類 */
    const c = R.pick([[2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [2, 3], [3, 3]]);
    const n = c[0], k = c[1], par = R.chance(0.5), size = Math.pow(n, k), ans = String(par && k === 2 ? size : -size);
    const one = par ? '(-' + n + ')' : String(n), row = k === 2 ? one + ' × ' + one : one + ' × ' + one + ' × ' + one;
    let chk = 1; for (let i = 0; i < k; i++) chk *= par ? -n : n;
    return {
      text: 'つぎの 計算を せよ。', expr: par ? '(-' + n + ')^' + k : '-' + n + '^' + k, form: '□', answers: [ans],
      num: [par ? chk : -chk],
      hint: k + '乗が、マイナスにも かかるか、数だけに かかるかを 見る',
      explain: par
        ? ['かっこが あるので、マイナスごと ' + k + '回 かける', row + ' = ' + ans]
        : ['かっこが ないので、' + n + ' だけを ' + k + '回 かける。' + row + ' = ' + size, '前の マイナスを 付けて、答えは ' + ans],
      mistakes: U.mistakes([ans], [
        k === 2
          ? { answers: [String(-Number(ans))], tag: 'neg-pow-paren', msg: 'マイナスが かっこの 中か 外かを 見直そう' }
          : { answers: [String(size)], tag: 'neg-mul-sign', msg: 'マイナスを 何回 かけるか 数えて、符号を 見直そう' },
        { answers: [String(Number(ans) < 0 ? -n * k : n * k)], tag: 'sq-double', msg: k + '乗を ' + k + '倍と まちがえていないか 見直そう' }])
    };
  }
};

types['hj-neg-order'] = {
  name: '計算の順序（かけ算が先）', level: 3,
  gen: function (R) {
    /* v = [前の数, かける数, かける負の数の大きさ]。前から 順に 計算した 答えが
       0 に ならず、もう 1つの 誤答とも 重ならない 組 */
    const v = pickUntil(function () { return [R.int(2, 9), R.int(2, 5), R.int(2, 6)]; },
      function (v) { return v[0] !== v[1] && (v[0] - v[1]) * -v[2] !== v[0] - v[1] * v[2]; }, [6, 2, 3]);
    const a = v[0], b = v[1], c = v[2], ans = String(a + b * c);
    return {
      text: 'つぎの 計算を せよ。', expr: a + ' - ' + b + ' × (-' + c + ')', form: '□', answers: [ans],
      num: [a - b * (-c)],
      hint: 'ひき算より、かけ算を 先に する',
      explain: ['かけ算が 先。' + b + ' × (-' + c + ') = -' + (b * c), a + ' - (-' + (b * c) + ') = ' + a + ' + ' + (b * c), '答えは ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String((a - b) * -c)], tag: 'order-left', msg: '前から 順に 計算していないか 見直そう' },
        { answers: [String(a - b * c)], tag: 'neg-sub-keep', msg: 'マイナスが 2つ 続く所を プラスに 直したか 見直そう' }])
    };
  }
};

types['hj-neg-pow-calc'] = {
  name: '累乗と四則のまじった計算', level: 3,
  gen: function (R) {
    /* v = [2乗する数, かける数, かける数]。答えは 0 に しない */
    const v = pickUntil(function () { return [R.int(2, 5), R.int(2, 5), R.int(2, 5)]; },
      function (v) { return v[0] * v[0] !== v[1] * v[2]; }, [2, 3, 4]);
    const a = v[0], b = v[1], c = v[2], s = a * a, t = b * c, ans = String(s - t);
    return {
      text: 'つぎの 計算を せよ。', expr: '(-' + a + ')^2 - ' + b + ' × ' + c, form: '□', answers: [ans],
      num: [Math.pow(-a, 2) - b * c],
      hint: '累乗、かけ算、ひき算の 順に 計算する',
      explain: ['累乗が 先。(-' + a + ')^2 = ' + s, 'つぎに かけ算。' + b + ' × ' + c + ' = ' + t, s + ' - ' + t + ' = ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(-s - t)], tag: 'neg-pow-paren', msg: 'マイナスが かっこの 中か 外かを 見直そう' },
        { answers: [String((s - b) * c)], tag: 'order-left', msg: '前から 順に 計算していないか 見直そう' }])
    };
  }
};

/* ==================== ねっこの神殿 ==================== */
types['hj-sqrt-int'] = {
  name: '√の外れる数', level: 1,
  gen: function (R) {
    /* √4 から √{100} まで。前に - が 付く 数も 出す。全部で 18種類 */
    const n = R.int(2, 10), neg = R.chance(0.5), N = n * n, g = neg ? '-' : '', r = N < 10 ? '√' + N : '√{' + N + '}', ans = g + n;
    return {
      text: 'つぎの 数を、√を 使わずに 表せ。', expr: g + r, form: '□', answers: [ans],
      num: [(neg ? -1 : 1) * Math.sqrt(N)],
      hint: '2乗して ' + N + ' に なる 正の 数を、九九で さがす',
      explain: [n + ' × ' + n + ' = ' + N + ' なので、' + r + ' = ' + n, neg ? '前に - が 付いているので、答えは ' + ans : '√は 正の 方を 表すので、答えは ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [neg ? String(n) : '-' + n], tag: 'sqrt-sign', msg: '√の 前の 符号を 見直そう' },
        n % 2 === 0 && n > 2
          ? { answers: [g + N / 2], tag: 'sqrt-half', msg: '2乗して もとに もどる 数か、確かめよう' }
          : { answers: [g + N], tag: 'sqrt-only-off', msg: '√を 外すだけに なっていないか 見直そう' }])
    };
  }
};

types['hj-sqrt-mul'] = {
  name: '√のかけ算', level: 1,
  gen: function (R) {
    const sh = function (k, n) { return (k === 1 ? '' : k) + (n < 10 ? '√' + n : '√{' + n + '}'); };
    /* かけた あと、√の 中を それ以上 簡単に できない 組。左右の 入れかえも 入れて 20種類 */
    const v = R.shuffle(R.pick([[2, 3], [2, 5], [2, 7], [3, 5], [3, 7], [5, 6], [5, 7], [6, 7], [3, 10], [7, 10]]));
    const a = v[0], b = v[1], ans = '√' + a * b;
    return {
      text: 'つぎの 計算を せよ。', expr: sh(1, a) + ' × ' + sh(1, b), form: '□', answers: [ans], keys: ['√'],
      num: [Math.sqrt(a) * Math.sqrt(b)],
      hint: '√の 中どうしを かけて、1つの √に まとめる',
      explain: ['√の かけ算は、√の 中どうしを かける', a + ' × ' + b + ' = ' + a * b + ' なので、答えは ' + sh(1, a * b)],
      mistakes: U.mistakes([ans], [
        { answers: ['√' + (a + b)], tag: 'sqrt-mul-as-add', msg: '√の 中を 足していないか 見直そう' },
        { answers: [String(a * b)], tag: 'sqrt-drop', msg: '√を 書き忘れていないか 見直そう' }])
    };
  }
};

types['hj-sqrt-simplify'] = {
  name: '√を簡単にする', level: 1,
  gen: function (R) {
    const sh = function (k, n) { return (k === 1 ? '' : k) + (n < 10 ? '√' + n : '√{' + n + '}'); };
    /* v = [外に出る数, 中に残る数]。√8 から √{75} まで。全部で 16種類 */
    const v = R.pick([[2, 2], [2, 3], [2, 5], [2, 6], [2, 7], [2, 10], [3, 2], [3, 3], [3, 5], [3, 6], [3, 7], [4, 2], [4, 3], [5, 2], [5, 3], [6, 2]]);
    const k = v[0], n = v[1], N = k * k * n, ans = k + '√' + n;
    return {
      text: 'つぎの 数を、√の 中が いちばん 小さい 整数に なる 形に せよ。', expr: sh(1, N), form: '□', answers: [ans], keys: ['√'],
      num: [Math.sqrt(N)],
      hint: '4、9、16、25、36 の 中で、' + N + ' を わり切れる いちばん 大きい 数を さがす',
      explain: [N + ' = ' + k * k + ' × ' + n, '√' + (k > 3 ? '{' + k * k + '}' : k * k) + ' = ' + k + ' なので、' + k + ' を √の 外に 出す', '答えは ' + sh(k, n)],
      mistakes: U.mistakes([ans], [
        { answers: [k * k + '√' + n], tag: 'sqrt-sq-out', msg: '2乗の 数を、そのまま √の 外に 出していないか 見直そう' }]
        .concat(k !== n && k !== 4 ? [{ answers: [n + '√' + k], tag: 'sqrt-inout-swap', msg: '√の 外に 出す 数と、中に 残す 数を 見直そう' }] : [])
        .concat([{ answers: [String(k * n)], tag: 'sqrt-drop', msg: '√を 書き忘れていないか 見直そう' }]))
    };
  }
};

types['hj-sqrt-add'] = {
  name: '√のたし算・ひき算（同じ√をまとめる）', level: 2,
  gen: function (R) {
    const n = R.pick([2, 3, 5, 6, 7]), up = R.chance(0.5);
    const x = R.int(2, 9), y = R.int(2, 8), a = up ? x : Math.max(x, y === x ? y + 1 : y), b = up ? y : Math.min(x, y);   /* ひき算では a が b より 大きい */
    const c = up ? a + b : a - b, r = '√' + n, ans = (c === 1 ? '' : c) + r;
    return {
      text: 'つぎの 計算を せよ。', expr: a + r + (up ? ' + ' : ' - ') + b + r, form: '□', answers: [ans], keys: ['√'],
      num: [a * Math.sqrt(n) + (up ? 1 : -1) * b * Math.sqrt(n)],
      hint: '同じ ' + r + ' なので、√の 前の 数だけを 計算する',
      explain: [r + ' を 1つの まとまりと 考えて、前の 数だけ 計算する', a + (up ? ' + ' : ' - ') + b + ' = ' + c + ' なので、答えは ' + ans],
      mistakes: U.mistakes([ans], up ? [
        { answers: [c + '√' + 2 * n], tag: 'sqrt-add-inside', msg: '√の 中まで 足していないか 見直そう' },
        { answers: [a * b + r], tag: 'sqrt-coef-mul', msg: '√の 前の 数を、かけていないか 見直そう' }] : [
        { answers: [String(c)], tag: 'sqrt-drop', msg: '√を 書き忘れていないか 見直そう' },
        { answers: [(a + b) + r], tag: 'sub-as-add', msg: 'たし算か ひき算か、記号を 見直そう' }])
    };
  }
};

types['hj-sqrt-rat-blank'] = {
  name: '有理化（空欄に入る数）', level: 2,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = [分子, 分母の √の 中]。約分が いらない 組だけ。1/√2 と 1/√3 は 出さない。全部で 28種類 */
    const L = [];
    [2, 3, 5, 6, 7].forEach(function (b) {
      for (let a = 1; a <= 9; a++) if (gcd(a, b) === 1 && !(a === 1 && b < 4)) L.push([a, b]);
    });
    const v = R.pick(L), a = v[0], b = v[1], r = '√' + b, A = String(a), B = String(b);
    /* 検算：a/√b の 2乗と c√b/d の 2乗が 等しくなる、いちばん 小さい 組を さがす */
    let c0 = 0, d0 = 0;
    for (let d = 1; d <= 9 && !d0; d++) for (let c = 1; c <= 9 && !d0; c++) if (a * a * d * d === c * c * b * b) { c0 = c; d0 = d; }
    /* 分子が 1 の ときは 1√7 と 書かないので、c を なくして d だけを きく */
    if (a === 1) return {
      text: '分母を 有理化した。d の 値を 求めよ。d は いちばん 小さい 正の 整数と する。',
      expr: '{1/' + r + '} = {' + r + '/d}', form: 'd = □', answers: [B],
      num: [d0],
      hint: '分母と 分子の 両方に ' + r + ' を かける',
      explain: ['分母と 分子に ' + r + ' を かける', '分母は ' + r + ' × ' + r + ' = ' + b + '、分子は 1 × ' + r + ' = ' + r, '答えは d = ' + b],
      mistakes: U.mistakes([B], [
        { answers: [String(b * b)], tag: 'sqrt-square', msg: r + ' × ' + r + ' が いくつに なるか 見直そう' }])
    };
    return {
      text: '分母を 有理化した。c と d の 値を 求めよ。c と d は いちばん 小さい 正の 整数と する。',
      expr: '{' + a + '/' + r + '} = {c' + r + '/d}', form: 'c = □、d = □', answers: [A, B],
      num: [c0, d0],
      hint: '分母と 分子の 両方に ' + r + ' を かける',
      explain: ['分母と 分子に ' + r + ' を かける', '分母は ' + r + ' × ' + r + ' = ' + b + '、分子は ' + a + ' × ' + r + ' = ' + (a === 1 ? '' : a) + r, '答えは c = ' + a + '、d = ' + b],
      mistakes: U.mistakes([A, B], [
        { answers: [A, String(b * b)], tag: 'sqrt-square', msg: r + ' × ' + r + ' が いくつに なるか 見直そう' },
        { answers: [String(a * b), B], tag: 'rat-num-int', msg: '分子に かけた 数が、√の 付いた 数か 見直そう' }])
    };
  }
};

types['hj-sqrt-sum'] = {
  name: '√を簡単にしてからまとめる', level: 3,
  gen: function (R) {
    const sh = function (k, n) { return (k === 1 ? '' : k) + (n < 10 ? '√' + n : '√{' + n + '}'); };
    /* L = [外に出る数, 外に出る数, 中に残る数]。√の 中は 75 まで */
    const L = [], top = { 2: 6, 3: 5, 5: 3, 6: 3, 7: 3 };
    [2, 3, 5, 6, 7].forEach(function (n) {
      for (let i = 2; i <= top[n]; i++) for (let j = 2; j <= top[n]; j++) if (i !== j) L.push([i, j, n]);
    });
    const v = R.pick(L), i = v[0], j = v[1], n = v[2], up = i < j || R.chance(0.5);    /* ひき算は、答えが 正に なる ときだけ */
    const A = i * i * n, B = j * j * n, c = up ? i + j : i - j, s = up ? ' + ' : ' - ', ans = (c === 1 ? '' : c) + '√' + n;
    return {
      text: 'つぎの 計算を せよ。', expr: sh(1, A) + s + sh(1, B), form: '□', answers: [ans], keys: ['√'],
      num: [Math.sqrt(A) + (up ? 1 : -1) * Math.sqrt(B)],
      hint: 'まず、それぞれの √を 簡単に する',
      explain: [sh(1, A) + ' = ' + sh(i, n) + '、' + sh(1, B) + ' = ' + sh(j, n), i + s + j + ' = ' + c + ' なので、答えは ' + sh(c, n)],
      mistakes: U.mistakes([ans], [
        { answers: ['√' + (up ? A + B : A - B)], tag: 'sqrt-add-inside', msg: '√の 中どうしを 計算していないか 見直そう' },
        { answers: [(up ? i * i + j * j : i * i - j * j) + '√' + n], tag: 'sqrt-sq-out', msg: '2乗の 数を、そのまま √の 外に 出していないか 見直そう' }])
    };
  }
};

types['hj-sqrt-rat-full'] = {
  name: '有理化して約分する', level: 3,
  gen: function (R) {
    /* L = [答えの √の 前の 数, √の 中]。分子は 30 まで。答えは かならず 整数 × √。全部で 22種類 */
    const L = [];
    [2, 3, 5, 6, 7].forEach(function (b) { for (let k = 2; k <= 6 && k * b <= 30; k++) L.push([k, b]); });
    const v = R.pick(L), k = v[0], b = v[1], a = k * b, r = '√' + b, ans = k + '√' + b;
    return {
      text: '分母を 有理化して、簡単に せよ。', expr: '{' + a + '/' + r + '}', form: '□', answers: [ans], keys: ['√', '分数'],
      num: [a / Math.sqrt(b)],
      hint: '分母と 分子の 両方に ' + r + ' を かけてから、約分する',
      explain: ['分母と 分子に ' + r + ' を かけると {' + a + r + '/' + b + '}', a + ' ÷ ' + b + ' = ' + k + ' と 約分して、答えは ' + k + r],
      /* 約分を し忘れた 答え（6√3/3 など）は「入れ直し」に なるので、誤答に 入れない */
      mistakes: U.mistakes([ans], [
        { answers: [String(k)], tag: 'sqrt-drop', msg: '√を 書き忘れていないか 見直そう' },
        { answers: [a + '√' + b], tag: 'rat-den-forget', msg: '分母の 数で わったか 見直そう' },
        { answers: [k + '√' + b + '/' + b], tag: 'rat-reduce-half', msg: '約分した あとの 分母が いくつに なるか 見直そう' }])
    };
  }
};

/* ==================== もやの灯台 ==================== */
types['hj-num-total'] = {
  name: '累乗・分数・負の数の総合計算', level: 4,
  gen: function (R) {
    const gcd = function (x, y) { return y ? gcd(y, x % y) : x; };
    /* L = [2乗する数, 分子, 分母, 累乗と分数の積, 足し引きする数]。分母は 6 まで、積は 20 まで。答えは 0 に ならない 整数 */
    const L = [];
    for (let a = 2; a <= 6; a++) for (let q = 2; q <= 6; q++) for (let p = 1; p < q; p++) for (let c = 3; c <= 12; c++) {
      const m = a * a / q * p;
      if (gcd(p, q) === 1 && a * a % q === 0 && m <= 20 && m !== c && Math.abs(m - c) <= 12) L.push([a, p, q, m, c]);
    }
    const v = R.pick(L), a = v[0], p = v[1], q = v[2], m = v[3], c = v[4], f = '{' + p + '/' + q + '}', sq = a * a;
    const pa = R.chance(0.5);                                  /* pa … (-a)^2 の 形。ちがう ときは -a^2 の 形 */
    const ans = String(pa ? m - c : c - m), w = 2 * a * p / q;  /* w … 2乗を 2倍と まちがえた ときの 積 */
    const dbl = pa ? w - c : c - w;
    return {
      text: 'つぎの 計算を せよ。', expr: pa ? '(-' + a + ')^2 × ' + f + ' - ' + c : '-' + a + '^2 × ' + f + ' + ' + c, form: '□', answers: [ans],
      num: [pa ? Math.pow(-a, 2) * (p / q) - c : -Math.pow(a, 2) * (p / q) + c],
      hint: '累乗、かけ算、' + (pa ? 'ひき算' : 'たし算') + 'の 順に 計算する',
      explain: pa
        ? ['累乗が 先。(-' + a + ')^2 = ' + sq, 'つぎに かけ算。' + sq + ' × ' + f + ' = ' + m, m + ' - ' + c + ' = ' + ans]
        : ['累乗が 先。-' + a + '^2 = -' + sq, 'つぎに かけ算。-' + sq + ' × ' + f + ' = -' + m, '-' + m + ' + ' + c + ' = ' + ans],
      mistakes: U.mistakes([ans], [
        { answers: [String(pa ? -m - c : m + c)], tag: 'neg-pow-paren', msg: 'マイナスが かっこの 中か 外かを 見直そう' },
        { answers: [String(pa ? c - m : m - c)], tag: 'neg-sign', msg: '答えの 符号が どちらに なるか 見直そう' }]
        .concat(2 * a * p % q === 0 && a > 2 && dbl !== -Number(ans) ? [{ answers: [String(dbl)], tag: 'sq-double', msg: '2乗を 2倍と まちがえていないか 見直そう' }] : []))
    };
  }
};

/* ==================== お手本 ====================
 * はじめて 出る 型の 前に 1回だけ 見せる(書き方は docs/course-format.md の「お手本」)。文と 式は 2026-12-25 の 先生の 資料の まま。
 * 図の マス: b 青(ななめの線)、y 黄色(点)、l うすい青、. 白 */
const bar = function (g, o) { return { type: 'bars', bars: [Object.assign({ g: g }, o || {})] }; };
const otehon = {
  'hj-mul-blank': {
    title: '何を かけるか 求める',
    think: ['3 が いくつ あれば 12 に なるかを 考える。', '3の段は 3 ずつ 大きく なる。順に 数えて、12 を さがす。'],
    q: '3 に 何を かけると 12 に なるか。', fig: {type: 'dots', n: 12},
    steps: [
      { e: '3 × 3 = 9', t: '3 が 3つでは、まだ 足りない', fig: {type: 'dots', n: 12, group: 3, upto: 9, fill: 9, label: '9'} },
      { e: '9 + 3 = 12', t: 'もう 1つ 3 を 足すと 12', fig: {type: 'dots', n: 12, group: 3, fill: 12, label: '12'} },
      { e: '3 × 4 = 12', t: '3 が 4つで、ちょうど 12' },
      { e: '12 ÷ 3 = 4', t: 'わり算で 求めても よい', fig: {type: 'dots', n: 12, group: 3, fill: 12, nums: ['1', '2', '3', '4']} }],
    ans: '4',
    next: '九九の 段を 順に 言って みよう'
  },
  'hj-int-sub': {
    title: 'くり下がりの ある ひき算',
    think: ['10 を かりるとは、十の位の 1つを、一の位の 10こに 分ける こと。', '30 と 2 を 20 と 12 に 変えても、合計は 32 の まま。'],
    q: '32 - 15', fig: {type: 'bars', bars: [{g: ['bbb'], label: '30'}, {g: ['bb..........'], label: '2'}]},
    steps: [
      { e: '32 = 20 + 12', t: '2 から 5 は 引けない。10 を かりる', fig: {type: 'bars', bars: [{g: ['bb.'], x: [2], label: '20'}, {g: ['bbyyyyyyyyyy'], label: '12'}], move: {from: [0, 2], to: [1, 8]}} },
      { e: '12 - 5 = 7', t: '一の位は 12こから 5こ 引く', fig: {type: 'bars', bars: [{g: ['bb.'], x: [2], label: '20'}, {g: ['bbyyyyy.....'], x: [7, 8, 9, 10, 11], label: '7'}]} },
      { e: '20 - 10 = 10', t: '十の位は 1つ へって、2つから 引く', fig: {type: 'bars', bars: [{g: ['b..'], x: [1, 2], label: '10'}, {g: ['bbyyyyy.....'], x: [7, 8, 9, 10, 11], label: '7'}]} },
      { e: '10 + 7 = 17', t: '十の位と 一の位を 合わせる', fig: {type: 'bars', bars: [{g: ['b..'], x: [1, 2], box: [0, 1], label: '10'}, {g: ['bbyyyyy.....'], x: [7, 8, 9, 10, 11], box: [0, 7], label: '7'}], cap: '17'} }],
    ans: '17',
    next: 'まず 一の位を 見くらべよう'
  },
  'hj-dec-add': {
    title: '小数の たし算',
    think: ['0.1 の 位と 0.01 の 位は、1つ分の 大きさが ちがう。', '小数点を そろえると、同じ 位が たてに ならび、そのまま 足せる。'],
    q: '1.2 + 0.35', fig: {type: 'grid', cols: 3, rows: [['1', '2', ''], ['0', '3', '5']], head: ['1', '0.1', '0.01'], point: true, side: ['1.2', '0.35']},
    steps: [
      { e: '1.2 = 1.20', t: '0.01 の 位が ないので、0 と 考える', fig: {type: 'grid', cols: 3, rows: [['1', '2', '0'], ['0', '3', '5']], head: ['1', '0.1', '0.01'], point: true, side: ['1.20', '0.35'], fill: {'0,2':'l'}} },
      { e: '0.2 + 0.3 = 0.5', t: '2 と 足すのは、同じ 位の 3', fig: {type: 'grid', cols: 3, rows: [['1', '2', '0'], ['0', '3', '5']], head: ['1', '0.1', '0.01'], point: true, side: ['1.20', '0.35'], fill: {'0,1':'y', '1,1':'y'}} },
      { e: '1.20 + 0.35 = 1.55', t: 'ほかの 位も、同じ 位どうしで 足す', fig: {type: 'grid', cols: 3, rows: [['1', '2', '0'], ['0', '3', '5']], head: ['1', '0.1', '0.01'], point: true, side: ['1.20', '0.35'], fill: {'0,0':'b', '1,0':'b', '0,1':'y', '1,1':'y', '0,2':'b', '1,2':'b'}, cap: '1.55'} }],
    ans: '1.55',
    next: '小数点の 場所を 見くらべよう'
  },
  'hj-div-rem': {
    title: 'わり算の 商と あまり',
    think: ['4こずつ 分けて、できた 組の 数が 商、残った 数が あまり。', '残った 数が 4 以上なら、もう 1組 できる。あまりは 4 より 小さい。'],
    q: '14 ÷ 4', fig: {type: 'bars', bars: [{g: ['bbbb', 'bbbb']}, {g: ['bbbb', 'bb..']}], near: true},
    steps: [
      { e: '4 × 3 = 12', t: 'つぎの 4 × 4 = 16 は、14 を こえる', fig: {type: 'bars', bars: [{g: ['bbbb', 'bbbb'], boxes: [[0, 4, 0], [0, 4, 1]]}, {g: ['bbbb', 'bb..'], boxes: [[0, 4, 0]]}], near: true, cap: '12'} },
      { e: '14 - 12 = 2', t: '残った 2 は、4 より 小さい', fig: {type: 'bars', bars: [{g: ['bbbb', 'bbbb'], boxes: [[0, 4, 0], [0, 4, 1]]}, {g: ['bbbb', 'yy..'], boxes: [[0, 4, 0]]}], near: true, cap: '2'} },
      { e: '4 × 3 + 2 = 14', t: '確かめると、もとの 14 に もどる' },
      { e: '14 ÷ 4 = 3 あまり 2', t: '商は 3、あまりは 2', fig: {type: 'bars', bars: [{g: ['bbbb', 'bbbb'], boxes: [[0, 4, 0], [0, 4, 1]]}, {g: ['bbbb', 'yy..'], boxes: [[0, 4, 0]]}], near: true, cap: '3 あまり 2'} }],
    ans: '商 3、あまり 2',
    next: 'あまりは わる 数より 小さいよ'
  },
  'hj-dec-x10': {
    title: '小数を 10倍する',
    think: ['0.1 が 10こで 1 に なる。だから 10倍すると、位が 1つ 上がる。', '位が 1つ 上がる ことは、小数点が 右へ 1つ 動くのと 同じ。'],
    q: '0.35 × 10', fig: {type: 'grid', cols: 3, rows: [['0', '3', '5'], ['', '', '']], head: ['1', '0.1', '0.01'], point: true, label: '0.35'},
    steps: [
      { e: '0.3 × 10 = 3', t: '3 は、位が 1つ 上がる', fig: {type: 'grid', cols: 3, rows: [['0', '3', '5'], ['3', '', '']], head: ['1', '0.1', '0.01'], point: true, label: '0.35', down: [[1, 0]], fill: {'1,0':'b'}} },
      { e: '0.05 × 10 = 0.5', t: '5 も、位が 1つ 上がる', fig: {type: 'grid', cols: 3, rows: [['0', '3', '5'], ['3', '5', '']], head: ['1', '0.1', '0.01'], point: true, label: '0.35', down: [[1, 0], [2, 1]], fill: {'1,0':'b', '1,1':'y'}} },
      { e: '0.35 × 10 = 3.5', t: '小数点は 右へ 1つ 動く', fig: {type: 'grid', cols: 3, rows: [['0', '3', '5'], ['3', '5', '']], head: ['1', '0.1', '0.01'], point: true, label: '3.5', down: [[1, 0], [2, 1]], fill: {'1,0':'b', '1,1':'y'}, box: [[1, 0, 1, 1]]} }],
    ans: '3.5',
    after: [
      { head: 'わり算なら', e: '3.5 ÷ 10 = 0.35', t: '位が 1つ 下がり、小数点は 左へ', fig: null },
      { head: '100 なら', e: '0.35 × 100 = 35', t: '0 が 2つ。右へ 2つ 動く', fig: null }],
    next: '10 や 100 の 0 の 数に 注目'
  },
  'hj-dec-frac': {
    title: '小数を 分数に 直す',
    think: ['0.1 は 1 を 10こに 分けた 1こ分なので、{1/10} と 同じ。', '0.6 は 0.1 が 6こ。だから {1/10} の 6こ分と 考える。'],
    q: '0.6', fig: {type: 'bars', bars: [{g: ['..........']}]},
    steps: [
      { e: '0.6 = {6/10}', t: '{1/10} の 6こ分', fig: {type: 'bars', bars: [{g: ['bbbbbb....'], label: '{6/10}'}]} },
      { e: '6 ÷ 2 = 3', t: '分子(上の 数)を 2 で わる', fig: {type: 'bars', bars: [{g: ['bbbbbb....'], boxes: [[0, 2], [2, 4], [4, 6]], label: '{6/10}'}]} },
      { e: '10 ÷ 2 = 5', t: '分母(下の 数)も 2 で わる', fig: {type: 'bars', bars: [{g: ['bbbbbb....'], boxes: [[0, 2], [2, 4], [4, 6], [6, 8], [8, 10]], label: '{6/10}'}]} },
      { e: '0.6 = {3/5}', t: '約分しても 大きさは 同じ', fig: {type: 'bars', bars: [{g: ['bbb..'], label: '{3/5}'}]} }],
    ans: '{3/5}',
    after: [
      { head: '0.25 の ような 数なら', e: '0.25 = {25/100} = {1/4}', t: '0.01 は {1/100}。その 25こ分', fig: null }],
    next: '0.1 の 何こ分かを 考えよう'
  },
  'hj-frac-same': {
    title: '同じ 分母の たし算・ひき算',
    think: ['分母(下の 数)は 何こに 分けたか、分子(上の 数)は その 何こ分か。', '分けた 1こ分の 大きさが 同じだから、分子だけを 足せる。'],
    q: '{1/5} + {2/5}', fig: bar(['.....']),
    steps: [
      { e: '{1/5} + {2/5}', t: 'どちらも 5つに 分けた もの', fig: bar(['byy..']) },
      { e: '1 + 2 = 3', t: '1こ分と 2こ分で、3こ分', fig: bar(['byy..'], { box: [0, 3], label: '{3/5}' }) },
      { e: '{3/5}', t: '分母は 5 の まま' }],
    ans: '{3/5}',
    after: [{ head: 'ひき算なら', e: '{3/5} - {2/5} = {1/5}', t: 'ひき算も、分子だけを 引く', fig: bar(['byy..'], { x: [1, 2] }) }],
    next: 'つぎは 自分で やってみよう'
  },
  'hj-frac-reduce': {
    title: '分数の 約分',
    think: ['約分は、分子(上の 数)と 分母(下の 数)を 同じ 数で わる こと。', 'マスを まとめて 数えても、ぬった 所の 大きさは 変わらない。'],
    q: '{6/8}', fig: {type: 'bars', bars: [{g: ['bbbbbb..'], label: '{6/8}'}]},
    steps: [
      { e: '6 ÷ 2 = 3', t: '6 も 8 も、2 で わり切れる', fig: {type: 'bars', bars: [{g: ['bbbbbb..'], boxes: [[0, 2], [2, 4], [4, 6]], label: '{6/8}'}]} },
      { e: '8 ÷ 2 = 4', t: '分母も 同じ 2 で わる', fig: {type: 'bars', bars: [{g: ['bbbbbb..'], boxes: [[0, 2], [2, 4], [4, 6], [6, 8]], label: '{6/8}'}]} },
      { e: '{6/8} = {3/4}', t: '3 と 4 は、これ以上 約分できない', fig: {type: 'bars', bars: [{g: ['bbb.'], label: '{3/4}'}]} }],
    ans: '{3/4}',
    next: '同じ 数で 両方を わって みよう'
  },
  'hj-frac-common': {
    title: '通分した ときの 分子',
    think: ['分母(下の 数)が 2倍に なると、ぬった マスの 数も 2倍に なる。', '分子(上の 数)も 2倍に すれば、大きさは 同じ まま。'],
    q: '{2/3} = {a/6}', fig: {type: 'bars', bars: [{g: ['bb.'], label: '{2/3}'}, {g: ['...']}]},
    steps: [
      { e: '6 ÷ 3 = 2', t: '分母(下の 数)は 2倍に なった', fig: {type: 'bars', bars: [{g: ['bb.'], label: '{2/3}'}, {g: ['......'], add: [1, 3, 5]}]} },
      { e: '2 × 2 = 4', t: '分子(上の 数)も 2倍に する', fig: {type: 'bars', bars: [{g: ['bb.'], label: '{2/3}'}, {g: ['bbbb..'], add: [1, 3, 5]}]} },
      { e: '{2/3} = {4/6}', t: '細かく 分けても 大きさは 同じ', fig: {type: 'bars', bars: [{g: ['bb.'], label: '{2/3}', box: [0, 2]}, {g: ['bbbb..'], add: [1, 3, 5], box: [0, 4], label: '{4/6}'}]} },
      { e: 'a = 4', t: 'a は、6 の 上の 数' }],
    ans: '4',
    next: '分母が 何倍に なったかを 見て'
  },
  'hj-gcd': {
    title: '最大公約数',
    think: ['約数は、その 数を わり切れる 数。公約数は、両方に ある 約数。', '公約数の 中で、いちばん 大きい 数が 最大公約数。'],
    q: '12 と 18 の 最大公約数', fig: {type: 'grid', cols: 6, rows: [['', '', '', '', '', ''], ['', '', '', '', '', '']], side: ['12', '18']},
    steps: [
      { e: '1、2、3、4、6、12', t: '12 を わり切れる、12 の 約数', fig: {type: 'grid', cols: 6, rows: [['1', '2', '3', '4', '6', '12'], ['', '', '', '', '', '']], side: ['12', '18']} },
      { e: '1、2、3、6、9、18', t: '18 を わり切れる、18 の 約数', fig: {type: 'grid', cols: 6, rows: [['1', '2', '3', '4', '6', '12'], ['1', '2', '3', '6', '9', '18']], side: ['12', '18']} },
      { e: '1、2、3、6', t: '両方に ある 数が 公約数', fig: {type: 'grid', cols: 6, rows: [['1', '2', '3', '4', '6', '12'], ['1', '2', '3', '6', '9', '18']], side: ['12', '18'], fill: {'0,0':'y', '0,1':'y', '0,2':'y', '0,4':'y', '1,0':'y', '1,1':'y', '1,2':'y', '1,3':'y'}} },
      { e: '6', t: 'いちばん 大きい 公約数', fig: {type: 'grid', cols: 6, rows: [['1', '2', '3', '4', '6', '12'], ['1', '2', '3', '6', '9', '18']], side: ['12', '18'], fill: {'0,0':'y', '0,1':'y', '0,2':'y', '0,4':'b', '1,0':'y', '1,1':'y', '1,2':'y', '1,3':'b'}, box: [[0, 4, 0, 4], [1, 3, 1, 3]]} }],
    ans: '6',
    next: '両方を わり切れる 数は 何かな'
  },
  'hj-lcm': {
    title: '最小公倍数',
    think: ['倍数は、その 数を 何倍か した 数。公倍数は、両方に ある 倍数。', '公倍数の 中で、いちばん 小さい 数が 最小公倍数。'],
    q: '4 と 6 の 最小公倍数', fig: {type: 'bars', bars: [{g: ['............']}, {g: ['............']}]},
    steps: [
      { e: '4、8、12', t: '4 の 倍数。4 ずつ 大きく なる', fig: {type: 'bars', bars: [{g: ['bbbbyyyybbbb'], boxes: [[0, 4], [4, 8], [8, 12]], under: [[4, '4'], [8, '8'], [12, '12']]}, {g: ['............']}]} },
      { e: '6、12', t: '6 の 倍数。6 ずつ 大きく なる', fig: {type: 'bars', bars: [{g: ['bbbbyyyybbbb'], boxes: [[0, 4], [4, 8], [8, 12]], under: [[4, '4'], [8, '8'], [12, '12']]}, {g: ['bbbbbbyyyyyy'], boxes: [[0, 6], [6, 12]], under: [[6, '6'], [12, '12']]}]} },
      { e: '12', t: '両方に 出る、いちばん 小さい 数', fig: {type: 'bars', bars: [{g: ['bbbbyyyybbbb'], boxes: [[0, 4], [4, 8], [8, 12]], under: [[4, '4'], [8, '8'], [12, '12']]}, {g: ['bbbbbbyyyyyy'], boxes: [[0, 6], [6, 12]], under: [[6, '6'], [12, '12']], label: '12'}]} }],
    ans: '12',
    next: '大きい 方の 倍数から 言って みよう'
  },
  'hj-common-mult': {
    title: '公倍数を 見つける',
    think: ['倍数は、その 数の 段に 出てくる 数。わり切れるかで 分かる。', '公倍数は、両方の 段に 出てくる 数。だから、両方で わり切れる。'],
    q: '16、24、27、42 の 中で、6 と 8 の 公倍数', fig: { type: 'grid', cols: 4, rows: [['', '', '', ''], ['', '', '', '']], head: ['16', '24', '27', '42'], side: ['6 で', '8 で'] },
    steps: [
      { e: '24 ÷ 6 = 4', t: '6 で わり切れるのは 24 と 42', fig: { type: 'grid', cols: 4, rows: [['×', '4', '×', '7'], ['', '', '', '']], head: ['16', '24', '27', '42'], side: ['6 で', '8 で'] } },
      { e: '24 ÷ 8 = 3', t: '8 で わり切れるのは 16 と 24', fig: { type: 'grid', cols: 4, rows: [['×', '4', '×', '7'], ['2', '3', '×', '×']], head: ['16', '24', '27', '42'], side: ['6 で', '8 で'] } },
      { e: '24', t: '両方で わり切れるのは 24 だけ', fig: { type: 'grid', cols: 4, rows: [['×', '4', '×', '7'], ['2', '3', '×', '×']], head: ['16', '24', '27', '42'], side: ['6 で', '8 で'], fill: { '0,1': 'y', '1,1': 'y' }, box: [[0, 1, 1, 1]] } }],
    ans: '24',
    next: '両方で わって みよう'
  },
  'hj-prime-find': {
    title: '素数を さがす',
    think: ['素数は、1 と その 数でしか わり切れない 数。1 は 素数では ない。', 'ほかの 数で わり切れたら、素数では ない。3、5、7 の 順に わる。'],
    q: '9、13、45、49', fig: {type: 'grid', cols: 4, rows: [['9', '13', '45', '49'], ['', '', '', '']]},
    steps: [
      { e: '9 = 3 × 3', t: '3 で わり切れるので、ちがう', fig: {type: 'grid', cols: 4, rows: [['9', '13', '45', '49'], ['3 × 3', '', '', '']], x: [[0, 0]]} },
      { e: '45 = 3 × 15', t: 'これも 3 で わり切れる', fig: {type: 'grid', cols: 4, rows: [['9', '13', '45', '49'], ['3 × 3', '', '3 × 15', '']], x: [[0, 0], [0, 2]]} },
      { e: '49 = 7 × 7', t: '3 と 5 は だめ。7 で わり切れる', fig: {type: 'grid', cols: 4, rows: [['9', '13', '45', '49'], ['3 × 3', '', '3 × 15', '7 × 7']], x: [[0, 0], [0, 2], [0, 3]]} },
      { e: '13', t: '3、5、7 の どれでも わり切れない', fig: {type: 'grid', cols: 4, rows: [['9', '13', '45', '49'], ['3 × 3', '', '3 × 15', '7 × 7']], x: [[0, 0], [0, 2], [0, 3]], fill: {'0,1':'b'}, box: [[0, 1, 0, 1]]} }],
    ans: '13',
    next: '3、5、7 の 順に わって みよう'
  },
  'hj-factorize-exp': {
    title: '素因数分解の 指数',
    think: ['素因数分解は、数を 素数だけの かけ算に 直す こと。', '2^{3} は 2 × 2 × 2 で 8。2 の 3倍の 6 とは ちがう。'],
    q: '12 = 2^{a} × 3', fig: {type: 'grid', cols: 3, rows: [['12', '', ''], ['', '', '']]},
    steps: [
      { e: '12 ÷ 2 = 6', t: '2 で 1回 わり切れた', fig: {type: 'grid', cols: 3, rows: [['12', '6', ''], ['2', '', '']], go: [[0, 0, '']]} },
      { e: '6 ÷ 2 = 3', t: '2 で もう 1回。これで 2回', fig: {type: 'grid', cols: 3, rows: [['12', '6', '3'], ['2', '2', '']], go: [[0, 0, ''], [0, 1, '']]} },
      { e: '12 = 2 × 2 × 3', t: '3 は 素数なので、ここまで', fig: {type: 'grid', cols: 3, rows: [['12', '6', '3'], ['2', '2', '3']], go: [[0, 0, ''], [0, 1, '']]} },
      { e: '12 = 2^{2} × 3', t: '2 を 2つ かけるので、指数 a は 2', fig: {type: 'grid', cols: 3, rows: [['12', '6', '3'], ['2', '2', '3']], go: [[0, 0, ''], [0, 1, '']], fill: {'1,0':'y', '1,1':'y'}, box: [[1, 0, 1, 1]], label: '2^{2}'} }],
    ans: 'a = 2',
    after: [
      { head: '素数が 1種類なら', e: '16 = 2 × 2 × 2 × 2 = 2^{4}', t: '2 を 4つ かけるので、指数は 4', fig: {type: 'grid', cols: 4, rows: [['16', '8', '4', '2'], ['2', '2', '2', '2']], go: [[0, 0, ''], [0, 1, ''], [0, 2, '']], fill: {'1,0':'y', '1,1':'y', '1,2':'y', '1,3':'y'}, box: [[1, 0, 1, 3]], label: '2^{4}'} }],
    next: '何回 わり切れるかを 数えよう'
  },
  'hj-factorize-back': {
    title: 'もとの 数に もどす',
    think: ['素因数分解の 逆。かけ算を すれば、もとの 数に もどる。', '3^{2} は 3 × 3。先に ここを 計算する。'],
    q: '2 × 3^2', fig: { type: 'grid', cols: 3, rows: [['2', '3', '3'], ['', '', '']] },
    steps: [
      { e: '3^2 = 3 × 3 = 9', t: '3 を 2つ かける', fig: { type: 'grid', cols: 3, rows: [['2', '3', '3'], ['2', '9', '']], box: [[0, 1, 0, 2]] } },
      { e: '2 × 9 = 18', t: '残りの 2 も かける', fig: { type: 'grid', cols: 3, rows: [['2', '3', '3'], ['2', '9', '']], box: [[1, 0, 1, 1]], label: '18' } }],
    ans: '18',
    after: [{ head: '2^2 × 3 × 5 なら', e: '4 × 3 × 5 = 60', t: '2^2 は 4。全部 かける', fig: null }],
    next: '指数の ある 所から 計算しよう'
  },
  'hj-factorize-full': {
    title: '指数が 2つの 素因数分解',
    think: ['小さい 素数から 順に、わり切れなくなるまで わる。', '指数は、その 素数を いくつ かけたか。1つだけなら 1 と 書く。'],
    q: '24 = 2^{a} × 3^{b}', fig: {type: 'grid', cols: 4, rows: [['24', '', '', ''], ['', '', '', '']]},
    steps: [
      { e: '24 ÷ 2 ÷ 2 ÷ 2 = 3', t: '2 で 3回 わり切れる。残るのは 3', fig: {type: 'grid', cols: 4, rows: [['24', '12', '6', '3'], ['2', '2', '2', '']], go: [[0, 0, ''], [0, 1, ''], [0, 2, '']]} },
      { e: '24 = 2 × 2 × 2 × 3', t: '素数だけの かけ算に なった', fig: {type: 'grid', cols: 4, rows: [['24', '12', '6', '3'], ['2', '2', '2', '3']], go: [[0, 0, ''], [0, 1, ''], [0, 2, '']]} },
      { e: '2 × 2 × 2 = 2^{3}', t: '2 は 3つ なので、a は 3', fig: {type: 'grid', cols: 4, rows: [['24', '12', '6', '3'], ['2', '2', '2', '3']], go: [[0, 0, ''], [0, 1, ''], [0, 2, '']], fill: {'1,0':'y', '1,1':'y', '1,2':'y'}, box: [[1, 0, 1, 2]], cap: '2^{3}'} },
      { e: '24 = 2^{3} × 3^{1}', t: '3 は 1つだけ なので、b は 1', fig: {type: 'grid', cols: 4, rows: [['24', '12', '6', '3'], ['2', '2', '2', '3']], go: [[0, 0, ''], [0, 1, ''], [0, 2, '']], fill: {'1,0':'y', '1,1':'y', '1,2':'y', '1,3':'b'}, box: [[1, 0, 1, 2], [1, 3, 1, 3]], cap: '2^{3} × 3^{1}'} }],
    ans: 'a = 3、b = 1',
    next: '小さい 素数から わって みよう'
  },
  'hj-lcm-word': {
    title: '最小公倍数の 問題',
    think: ['板を ならべると、たては 4 の 倍数、横は 6 の 倍数に なる。', '正方形は たてと 横が 同じ。だから 両方に 出る 公倍数を さがす。'],
    q: 'たて 4cm、横 6cm の 板を 同じ 向きに しきつめて、正方形を 作る。1辺は いちばん 小さくて 何cm か。', fig: {type: 'tiles', nx: 1, ny: 1, left: ['4'], bottom: ['6']},
    steps: [
      { e: '4、8、12', t: 'たては 4cm ずつ 大きく なる', fig: {type: 'tiles', nx: 1, ny: 3, left: ['4', '8', '12'], bottom: ['6']} },
      { e: '6、12', t: '横は 6cm ずつ 大きく なる', fig: {type: 'tiles', nx: 2, ny: 3, left: ['4', '8', '12'], bottom: ['6', '12']} },
      { e: '4 × 3 = 6 × 2 = 12', t: 'たて 3まい、横 2まいで そろう', fig: {type: 'tiles', nx: 2, ny: 3, left: ['12'], bottom: ['12'], box: true} }],
    ans: '12 cm',
    after: [
      { head: '時間の 問題なら', e: '4 × 3 = 6 × 2 = 12', t: '4分ごとと 6分ごとは、12 分後に そろう', fig: {type: 'bars', bars: [{g: ['bbbbyyyybbbb'], boxes: [[0, 4], [4, 8], [8, 12]], under: [[4, '4'], [8, '8'], [12, '12']]}, {g: ['bbbbbbyyyyyy'], boxes: [[0, 6], [6, 12]], under: [[6, '6'], [12, '12']], label: '12'}]} }],
    next: 'どの 数の 倍数かを 考えよう'
  },
  'hj-frac-one-minus': {
    title: '1 から 分数を ひく',
    think: ['1 を 4つに 分けると、その 4つ分が {4/4} で、1 と 同じ。', '同じ 大きさに 分けて あれば、何こ 残るかを 数えられる。'],
    q: '1 - {3/4}', fig: bar(['b'], { label: '1' }),
    steps: [
      { e: '1 = {4/4}', t: '分母(下の 数)を 4 に 合わせる', fig: bar(['bbbb'], { label: '{4/4}' }) },
      { e: '{4/4} - {3/4}', t: '1 を {4/4} に 書きかえる' },
      { e: '4 - 3 = 1', t: '分子(上の 数)だけを 引く', fig: bar(['b...'], { x: [1, 2, 3] }) },
      { e: '{1/4}', t: '分母は 4 の まま', fig: bar(['b...'], { x: [1, 2, 3], box: [0, 1], label: '{1/4}' }) }],
    ans: '{1/4}',
    next: '1 を 分数に 変えてみよう'
  },
  'hj-frac-int': {
    title: '整数と 分数の かけ算',
    think: ['10(整数) × {3/5} は、10 を 5つに 分けた 3つ分の こと。', '1つ分は わり算で 分かるので、それを 3倍すれば よい。'],
    q: '10 × {3/5}', fig: { type: 'dots', n: 10 },
    steps: [
      { e: '10 ÷ 5 = 2', t: '分母(下の 数)で わると 1つ分', fig: { type: 'dots', n: 10, group: 2, fill: 2 } },
      { e: '2 × 3 = 6', t: '分子(上の 数)を かけて 3つ分', fig: { type: 'dots', n: 10, group: 2, fill: 6 } },
      { e: '10 × {3/5} = 6', t: '10 の うちの 6 と 分かった', fig: { type: 'dots', n: 10, group: 2, fill: 6, label: '6' } }],
    ans: '6',
    next: 'まず 1つ分を 見つけよう'
  },
  'hj-frac-add-one': {
    title: '分母の ちがう 分数を 足す',
    think: ['1こ分の 大きさが ちがうと 足せないので、分母(下の 数)を そろえる。', 'もっと 細かく 分けても、ぬった 所の 大きさは 変わらない。'],
    q: '{1/2} + {1/4}', fig: { type: 'bars', bars: [{ g: ['b.'] }, { g: ['y...'] }] },
    steps: [
      { e: '{1/2} = {2/4}', t: '上と 下の 両方に 2 を かける', fig: { type: 'bars', bars: [{ g: ['bb..'], add: [1, 3] }, { g: ['y...'] }] } },
      { e: '{2/4} + {1/4}', t: '分母が 4 に そろった' },
      { e: '2 + 1 = 3', t: '分子(上の 数)だけを 足す', fig: { type: 'bars', bars: [{ g: ['bby.'], add: [1, 3] }, { g: ['....'] }], move: { from: [1, 0], to: [0, 2] } } },
      { e: '{3/4}', t: '分母は 4 の まま', fig: { type: 'bars', bars: [{ g: ['bby.'], add: [1, 3], box: [0, 3], label: '{3/4}' }, { g: ['....'] }] } }],
    ans: '{3/4}',
    next: '直すのは 片方だけだよ'
  },
  'hj-frac-mul': {
    title: '分数と 分数の かけ算',
    think: ['{1/2} × {3/4} は、{1/2} を 4つに 分けた 3つ分の こと。', '長方形を たてと 横に 分けて、ぬった マスの 数を 見れば 分かる。'],
    q: '{1/2} × {3/4}', fig: bar(['l', '.'], { label: '{1/2}', at: 0 }),
    steps: [
      { e: '2 × 4 = 8', t: '分母(下の 数)どうし。全部の マス', fig: bar(['llll', '....'], { label: '{1/2}', at: 0 }) },
      { e: '1 × 3 = 3', t: '分子(上の 数)どうし。ぬる マス', fig: bar(['bbbl', '....'], { label: '{1/2}', at: 0 }) },
      { e: '{3/8}', t: '8マスの うちの 3マス分', fig: bar(['bbbl', '....'], { box: [0, 3], label: '{3/8}' }) }],
    ans: '{3/8}',
    next: '分母は そろえなくて よいよ'
  },
  'hj-reciprocal': {
    title: '逆数を 求める',
    think: ['かけると 1 に なる 相手の 数を、逆数と いう。', 'わって 1つ分に し、何倍かして 1 に すれば、相手が 分かる。'],
    q: '{2/3}', fig: {type: 'bars', bars: [{g: ['bb.'], label: '{2/3}'}]},
    steps: [
      { e: '{2/3} ÷ 2 = {1/3}', t: '2つ分を 2 で わって 1つ分', fig: {type: 'bars', bars: [{g: ['bb.'], box: [0, 1], label: '{1/3}'}]} },
      { e: '{1/3} × 3 = 1', t: '3つ分で、ちょうど 1', fig: {type: 'bars', bars: [{g: ['bby'], box: [0, 3], label: '1'}]} },
      { e: '{2/3} × {3/2} = 1', t: '÷ 2 と × 3 で、× {3/2} と 同じ' },
      { e: '{3/2}', t: '分子(上の 数)と 分母(下の 数)が 逆' }],
    ans: '{3/2}',
    after: [
      { head: '分子が 1 なら', e: '{1/4} × 4 = 1', t: '{1/4} の 逆数は、整数の 4', fig: {type: 'bars', bars: [{g: ['byyy'], box: [0, 4], label: '1'}]} }],
    next: 'かけて 1 に なるか 確かめよう'
  },
  'hj-frac-div': {
    title: '分数の わり算',
    think: ['2こ分が 10 なら、1こ分は 10 ÷ 2。分数で わる ときも 同じ。', '{2/3}こ分が {1/2} なら、1こ分は {1/2} ÷ {2/3}。'],
    q: '{1/2} ÷ {2/3}', fig: {type: 'bars', bars: [{g: ['b.'], label: '{1/2}'}]},
    steps: [
      { e: '{1/2} ÷ 2 = {1/4}', t: '{2/3} の 半分で、{1/3}こ分', fig: {type: 'bars', bars: [{g: ['bb..'], add: [1, 3], box: [0, 1], label: '{1/4}'}]} },
      { e: '{1/4} × 3 = {3/4}', t: '{1/3}こ分の 3倍で、1こ分', fig: {type: 'bars', bars: [{g: ['bby.'], add: [1, 3], box: [0, 3], label: '{3/4}'}]} },
      { e: '{1/2} ÷ {2/3} = {1/2} × {3/2}', t: '÷ 2 と × 3 で、× {3/2} と 同じ' },
      { e: '{1/2} × {3/2} = {3/4}', t: 'ひっくり返して かければ よい' }],
    ans: '{3/4}',
    next: 'ひっくり返して かけて みよう'
  },
  'hj-frac-add': {
    title: '両方の 分母を そろえる',
    think: ['1こ分の 大きさが ちがうと 足せないので、分母(下の 数)を そろえる。', '6 は 2 でも 3 でも わり切れるので、どちらも 6つに 分けられる。'],
    q: '{1/2} + {1/3}', fig: {type: 'bars', bars: [{g: ['b.']}, {g: ['y..']}]},
    steps: [
      { e: '{1/2} = {3/6}', t: '上と 下の 両方に 3 を かける', fig: {type: 'bars', bars: [{g: ['bbb...'], add: [1, 2, 4, 5], label: '{3/6}'}, {g: ['y..']}]} },
      { e: '{1/3} = {2/6}', t: '上と 下の 両方に 2 を かける', fig: {type: 'bars', bars: [{g: ['bbb...'], add: [1, 2, 4, 5], label: '{3/6}'}, {g: ['yy....'], add: [1, 3, 5], label: '{2/6}'}]} },
      { e: '{3/6} + {2/6} = {5/6}', t: '分子(上の 数)だけを 足す', fig: {type: 'bars', bars: [{g: ['bbbyy.'], add: [1, 2, 4, 5], box: [0, 5], label: '{5/6}'}, {g: ['......'], add: [1, 3, 5]}], move: {from: [1, 1], to: [0, 4]}} }],
    ans: '{5/6}',
    next: '2つの 分母を 見くらべよう'
  },
  'hj-frac-mix': {
    title: 'かけ算が 先の 計算',
    think: ['かけ算の 所は、ひとまとまりの 数。先に 1つの 数に する。', '先に 足すと、前の {1/3} にも かけて しまい、答えが 変わる。'],
    q: '{1/3} + {3/4} × {1/3}', fig: {type: 'bars', bars: [{g: ['b..'], label: '{1/3}'}, {g: ['lll.']}]},
    steps: [
      { e: '{3/4} × {1/3} = {3/12}', t: 'かけ算の 所を 先に まとめる', fig: {type: 'bars', bars: [{g: ['b..'], label: '{1/3}'}, {g: ['yyyllllll...'], add: [1, 2, 4, 5, 7, 8, 10, 11], label: '{3/12}'}]} },
      { e: '{3/12} = {1/4}', t: '上と 下を 3 で わって 約分', fig: {type: 'bars', bars: [{g: ['b..'], label: '{1/3}'}, {g: ['yll.'], label: '{1/4}'}]} },
      { e: '{1/3} + {1/4} = {4/12} + {3/12}', t: '分母(下の 数)を 12 に そろえる', fig: {type: 'bars', bars: [{g: ['bbbb........'], add: [1, 2, 3, 5, 6, 7, 9, 10, 11], label: '{4/12}'}, {g: ['yyy.........'], add: [1, 2, 4, 5, 7, 8, 10, 11], label: '{3/12}'}]} },
      { e: '{4/12} + {3/12} = {7/12}', t: '分子(上の 数)だけを 足す', fig: {type: 'bars', bars: [{g: ['bbbbyyy.....'], box: [0, 7], label: '{7/12}'}, {g: ['............']}], move: {from: [1, 1], to: [0, 5]}} }],
    ans: '{7/12}',
    after: [
      { head: 'ひき算なら', e: '{3/4} - {1/2} × {2/3} = {5/12}', t: 'かけ算が 先で {1/3}。それを 引く', fig: null }],
    next: 'まず かけ算を 見つけよう'
  },
  'hj-neg-add': {
    title: 'プラスと マイナスの たし算',
    think: ['0 より 小さい 数が 負の数。-5 は、0 より 5 小さい。', '数直線は 右ほど 大きい。だから +3 を 足すと、右へ 3 進む。'],
    q: '(-5) + (+3)', fig: {type: 'line'},
    steps: [
      { e: '-5', t: '0 から 左へ 5 の 所から はじめる', fig: {type: 'line', from: -5} },
      { e: '5 - 3 = 2', t: '右へ 3 進むと、0 まで あと 2', fig: {type: 'line', from: -5, go: [[-5, -2, '+3']]} },
      { e: '(-5) + (+3) = -2', t: 'まだ 0 の 左なので、符号は -', fig: {type: 'line', from: -5, go: [[-5, -2, '+3']], to: -2, mark: -2} }],
    ans: '-2',
    after: [
      { head: '同じ 符号なら', e: '(-2) + (-3) = -5', t: '左へ 2、もっと 左へ 3。合計 5', fig: {type: 'line', from: -2, go: [[-2, -5, '-3']], to: -5, mark: -5} }],
    next: '+ は 右へ、- は 左へ 進もう'
  },
  'hj-neg-plain': {
    title: '0 を こえる ひき算',
    think: ['数直線は 左ほど 小さい。だから ひくと、左へ 進む。', '2 より 大きい 6 を ひくので、0 を こえて 負の数に なる。'],
    q: '2 - 6', fig: {type: 'line', from: 2},
    steps: [
      { e: '2 - 2 = 0', t: '左へ 2 進むと、ちょうど 0', fig: {type: 'line', from: 2, go: [[2, 0, '-2']]} },
      { e: '6 - 2 = 4', t: '6 の うち、あと 4 進む' },
      { e: '0 - 4 = -4', t: '0 の 左へ 4 なので、- を 付ける', fig: {type: 'line', from: 2, go: [[2, 0, '-2'], [0, -4, '-4']], to: -4} },
      { e: '2 - 6 = -4', t: '合計で 左へ 6 進む ことに なる', fig: {type: 'line', from: 2, go: [[2, -4, '-6']], to: -4, mark: -4} }],
    ans: '-4',
    after: [
      { head: '前も マイナスなら', e: '-2 - 3 = -5', t: '-2 から、もっと 左へ 3 進む', fig: {type: 'line', from: -2, go: [[-2, -5, '-3']], to: -5, mark: -5} }],
    next: '0 を こえるか、先に 見て みよう'
  },
  'hj-neg-sub': {
    title: '負の数を ひく',
    think: ['ひく 数が 1 ずつ 小さく なると、答えは 1 ずつ 大きく なる。', '負の数は 0 より 小さい。だから ひくと、もとの 数より ふえる。'],
    q: '3 - (-2)', fig: {type: 'grid', cols: 4, rows: [['1', '0', '-1', '-2'], ['', '', '', '']], side: ['ひくすう', 'こたえ']},
    steps: [
      { e: '3 - 1 = 2', t: 'ここから ひく 数を 1 ずつ へらす', fig: {type: 'grid', cols: 4, rows: [['1', '0', '-1', '-2'], ['2', '', '', '']], side: ['ひくすう', 'こたえ']} },
      { e: '3 - 0 = 3', t: '答えは 1 ふえた', fig: {type: 'grid', cols: 4, rows: [['1', '0', '-1', '-2'], ['2', '3', '', '']], side: ['ひくすう', 'こたえ'], go: [[1, 0, '+1']]} },
      { e: '3 - (-1) = 4', t: '-1 は 0 より 1 小さい。また ふえる', fig: {type: 'grid', cols: 4, rows: [['1', '0', '-1', '-2'], ['2', '3', '4', '']], side: ['ひくすう', 'こたえ'], go: [[1, 0, '+1'], [1, 1, '+1']]} },
      { e: '3 - (-2) = 5', t: 'また 1 ふえる。3 + 2 と 同じ', fig: {type: 'grid', cols: 4, rows: [['1', '0', '-1', '-2'], ['2', '3', '4', '5']], side: ['ひくすう', 'こたえ'], go: [[1, 0, '+1'], [1, 1, '+1'], [1, 2, '+1']], box: [[0, 3, 1, 3]]} }],
    ans: '5',
    after: [
      { head: '前も マイナスなら', e: '(-3) - (-5) = 2', t: '-3 に 5 を 足すのと 同じ', fig: null }],
    next: '- が 2つ 続く 所を さがそう'
  },
  'hj-neg-mul': {
    title: 'プラスと マイナスの かけ算',
    think: ['(-3) × 2 は、-3 が 2つで -6。1つ へると、3 大きく なる。', 'かける 数を 0 より 小さく しても、同じように 3 ずつ ふえる。'],
    q: '(-3) × (-2)', fig: {type: 'grid', cols: 5, rows: [['2', '1', '0', '-1', '-2'], ['-6', '', '', '', '']], side: ['(-3) ×', 'こたえ']},
    steps: [
      { e: '(-3) × 1 = -3', t: 'かける 数を 1 ずつ へらして いく', fig: {type: 'grid', cols: 5, rows: [['2', '1', '0', '-1', '-2'], ['-6', '-3', '', '', '']], side: ['(-3) ×', 'こたえ'], go: [[1, 0, '+3']]} },
      { e: '(-3) × 0 = 0', t: '3 ふえて 0', fig: {type: 'grid', cols: 5, rows: [['2', '1', '0', '-1', '-2'], ['-6', '-3', '0', '', '']], side: ['(-3) ×', 'こたえ'], go: [[1, 0, '+3'], [1, 1, '+3']]} },
      { e: '(-3) × (-1) = 3', t: '同じように、また 3 ふえる', fig: {type: 'grid', cols: 5, rows: [['2', '1', '0', '-1', '-2'], ['-6', '-3', '0', '3', '']], side: ['(-3) ×', 'こたえ'], go: [[1, 0, '+3'], [1, 1, '+3'], [1, 2, '+3']]} },
      { e: '(-3) × (-2) = 6', t: 'また 3 ふえる。- が 2つで +', fig: {type: 'grid', cols: 5, rows: [['2', '1', '0', '-1', '-2'], ['-6', '-3', '0', '3', '6']], side: ['(-3) ×', 'こたえ'], go: [[1, 0, '+3'], [1, 1, '+3'], [1, 2, '+3'], [1, 3, '+3']], box: [[0, 4, 1, 4]]} }],
    ans: '6',
    after: [
      { head: '符号が ちがうなら', e: '(-3) × 2 = -6', t: '-3 が 2つ。- が 1つなら 答えは -', fig: {type: 'grid', cols: 5, rows: [['2', '1', '0', '-1', '-2'], ['-6', '-3', '0', '3', '6']], side: ['(-3) ×', 'こたえ'], go: [[1, 0, '+3'], [1, 1, '+3'], [1, 2, '+3'], [1, 3, '+3']], box: [[0, 0, 1, 0]]} },
      { head: 'わり算なら', e: '(-6) ÷ (-2) = 3', t: '符号の 決まりは、かけ算と 同じ', fig: null }],
    next: '先に 符号を 決めよう'
  },
  'hj-neg-pow': {
    title: 'マイナスと 累乗',
    think: ['3^2 は、3 を 2つ かけた 数。3 × 3 の こと。', 'かっこが ないので、2つ かけるのは 3 だけ。- は あとで 付ける。'],
    q: '-3^2', fig: {type: 'grid', cols: 3, rows: [['-3^2', '', ''], ['', '', '']]},
    steps: [
      { e: '-3^2 = -(3 × 3)', t: '3 だけを 2つ かける。- は 1つの まま', fig: {type: 'grid', cols: 3, rows: [['-3^2', '-(3 × 3)', ''], ['', '', '']], box: [[0, 1, 0, 1]]} },
      { e: '3 × 3 = 9', t: '先に かけ算を する' },
      { e: '-3^2 = -9', t: '9 に - を 付ける', fig: {type: 'grid', cols: 3, rows: [['-3^2', '-(3 × 3)', '-9'], ['', '', '']], box: [[0, 2, 0, 2]]} }],
    ans: '-9',
    after: [
      { head: 'かっこが あるなら', e: '(-3)^2 = (-3) × (-3) = 9', t: '- ごと 2つ かける。- が 2つで +', fig: {type: 'grid', cols: 3, rows: [['-3^2', '-(3 × 3)', '-9'], ['(-3)^2', '(-3) × (-3)', '9']], box: [[1, 2, 1, 2]]} },
      { head: '3乗なら', e: '(-2)^3 = (-2) × (-2) × (-2) = -8', t: '- が 3つなので、答えは -', fig: null }],
    next: 'かっこが あるか 見て みよう'
  },
  'hj-neg-order': {
    title: 'ひき算と かけ算の 順序',
    think: ['5 から「-3 が 2つ」を ひく 式。だから、かけ算を 先に まとめる。', 'まとめた 数が 負の数なら、かっこを 付けて ひく。'],
    q: '5 - 2 × (-3)', fig: {type: 'grid', cols: 3, rows: [['5', '-', '2 × (-3)'], ['', '', '']]},
    steps: [
      { e: '2 × (-3) = -6', t: 'かけ算が 先。- が 1つで 答えは -', fig: {type: 'grid', cols: 3, rows: [['5', '-', '2 × (-3)'], ['', '', '-6']], box: [[0, 2, 0, 2]], down: [[2, 2]]} },
      { e: '5 - 2 × (-3) = 5 - (-6)', t: '-6 に かっこを 付けて ひく', fig: {type: 'grid', cols: 3, rows: [['5', '-', '2 × (-3)'], ['5', '-', '(-6)']], down: [[2, 2]]} },
      { e: '5 - (-6) = 5 + 6', t: '-6 を ひくのは、6 を 足すのと 同じ', fig: {type: 'grid', cols: 3, rows: [['5', '-', '2 × (-3)'], ['5', '+', '6']], down: [[2, 2]], box: [[1, 1, 1, 2]]} },
      { e: '5 + 6 = 11', t: 'さいごに 足す', fig: {type: 'grid', cols: 3, rows: [['5', '-', '2 × (-3)'], ['5', '+', '6']], down: [[2, 2]], box: [[1, 1, 1, 2]], label: '11'} }],
    ans: '11',
    next: 'かけ算の 所を 先に まとめよう'
  },
  'hj-neg-pow-calc': {
    title: '累乗が ある 計算の 順序',
    think: ['累乗は、同じ 数の かけ算を まとめた もの。だから いちばん 先。', '2 × 4 も 1つの 数に まとめてから、さいごに ひく。'],
    q: '(-3)^2 - 2 × 4', fig: {type: 'grid', cols: 3, rows: [['(-3)^2', '-', '2 × 4'], ['', '', '']]},
    steps: [
      { e: '(-3)^2 = (-3) × (-3)', t: 'かっこが あるので、- ごと 2つ かける', fig: {type: 'grid', cols: 3, rows: [['(-3)^2', '-', '2 × 4'], ['', '', '']], box: [[0, 0, 0, 0]]} },
      { e: '(-3) × (-3) = 9', t: '- が 2つなので、答えは +', fig: {type: 'grid', cols: 3, rows: [['(-3)^2', '-', '2 × 4'], ['9', '', '']], box: [[0, 0, 0, 0]], down: [[0, 0]]} },
      { e: '2 × 4 = 8', t: 'つぎに かけ算。前の - は ひき算', fig: {type: 'grid', cols: 3, rows: [['(-3)^2', '-', '2 × 4'], ['9', '', '8']], box: [[0, 2, 0, 2]], down: [[0, 0], [2, 2]]} },
      { e: '9 - 8 = 1', t: 'さいごに ひき算', fig: {type: 'grid', cols: 3, rows: [['(-3)^2', '-', '2 × 4'], ['9', '-', '8']], down: [[0, 0], [2, 2]], label: '1'} }],
    ans: '1',
    next: '累乗、かけ算、ひき算の 順だよ'
  },
  'hj-sqrt-int': {
    title: '√を 外す',
    think: ['√9 は、2つ かけると 9 に なる 正の 数。', '-3 も 2つ かけると 9。でも √9 は、0 より 大きい 方だけ。'],
    q: '√9',
    steps: [
      { e: '2 × 2 = 4', t: '2 を 2つ かけても、9 より 小さい', fig: {type: 'square', n: 2, px: 64, area: '4', side: '2'} },
      { e: '3 × 3 = 9', t: '3 を 2つ かけると、ちょうど 9', fig: {type: 'square', n: 3, px: 96, area: '9', side: '3'} },
      { e: '√9 = 3', t: 'だから、√9 は 3 と 同じ 数', fig: {type: 'square', n: 3, px: 96, area: '9', side: '√9 = 3'} }],
    ans: '3',
    after: [
      { head: '前に - が あるなら', e: '-√9 = -3', t: '√9 は 3。前の - は そのまま 残す', fig: null }],
    next: '2つ かけて いくつかを 考えよう'
  },
  'hj-sqrt-mul': {
    title: '√の かけ算',
    think: ['√2 は、2つ かけると 2 に なる 数。√3 は、2つ かけると 3。', '√2 × √3 も、2つ かけると いくつに なるかを しらべる。'],
    q: '√2 × √3', fig: {type: 'grid', cols: 3, rows: [['√2', '√3', '√2 × √3'], ['', '', '']], side: ['もとのすう', '2つ かける']},
    steps: [
      { e: '√2 × √2 = 2', t: '√2 を 2つ かけると 2', fig: {type: 'grid', cols: 3, rows: [['√2', '√3', '√2 × √3'], ['2', '', '']], side: ['もとのすう', '2つ かける']} },
      { e: '√3 × √3 = 3', t: '√3 を 2つ かけると 3', fig: {type: 'grid', cols: 3, rows: [['√2', '√3', '√2 × √3'], ['2', '3', '']], side: ['もとのすう', '2つ かける']} },
      { e: '(√2 × √3) × (√2 × √3) = 2 × 3', t: 'かける 順番を 変えて、同じ √どうし', fig: {type: 'grid', cols: 3, rows: [['√2', '√3', '√2 × √3'], ['2', '3', '2 × 3']], side: ['もとのすう', '2つ かける']} },
      { e: '√2 × √3 = √6', t: '2つ かけると 6 なので √6', fig: {type: 'grid', cols: 3, rows: [['√2', '√3', '√2 × √3'], ['2', '3', '6']], side: ['もとのすう', '2つ かける'], box: [[0, 2, 1, 2]], cap: '√2 × √3 = √6'} }],
    ans: '√6',
    next: '√の 中どうしを かけて みよう'
  },
  'hj-sqrt-simplify': {
    title: '√の 中を 小さく する',
    think: ['4 は 2 を 2つ かけた 数。だから √4 は 2 で、√が 外れる。', '12 を 4 × 3 に 分けると、4 を 2 に して 外へ 出す。'],
    q: '√{12}', fig: {type: 'square', n: 1, area: '12', side: '√{12}'},
    steps: [
      { e: '12 = 4 × 3', t: '4 は 2 を 2つ かけた 数', fig: {type: 'square', n: 2, cell: '3', side: '√{12}'} },
      { e: '√{12} = √4 × √3', t: '√の かけ算を、2つに 分けた 形' },
      { e: '√4 = 2', t: '√4 は、√が 外れて 2', fig: {type: 'square', n: 2, cell: '3', low: true, side: '√{12}'} },
      { e: '√{12} = 2√3', t: '2 × √3 を 2√3 と 書く', fig: {type: 'square', n: 2, cell: '3', low: true, parts: ['√3', '√3'], side: '2√3'} }],
    ans: '2√3',
    after: [
      { head: '大きい 数なら', e: '√{48} = √{16} × √3 = 4√3', t: 'わり切れる 16 を 先に 見つけよう', fig: null }],
    next: '4 や 9 で わり切れるかな'
  },
  'hj-sqrt-add': {
    title: '√の たし算',
    think: ['√3 を 1つの まとまりと 見て、いくつ あるかを 数える。', '√2 + √3 は、まとまりが ちがうので、1つに まとめられない。'],
    q: '2√3 + 4√3', fig: {type: 'bars', bars: [{g: ['......'], under: [[0.5, '√3'], [1.5, '√3'], [2.5, '√3'], [3.5, '√3'], [4.5, '√3'], [5.5, '√3']]}]},
    steps: [
      { e: '2√3 = √3 + √3', t: '√3 が 2つ', fig: {type: 'bars', bars: [{g: ['bb....'], under: [[0.5, '√3'], [1.5, '√3'], [2.5, '√3'], [3.5, '√3'], [4.5, '√3'], [5.5, '√3']]}], cap: '2√3'} },
      { e: '4√3 = √3 + √3 + √3 + √3', t: '√3 が 4つ', fig: {type: 'bars', bars: [{g: ['bbyyyy'], under: [[0.5, '√3'], [1.5, '√3'], [2.5, '√3'], [3.5, '√3'], [4.5, '√3'], [5.5, '√3']]}], cap: '2√3 + 4√3'} },
      { e: '2 + 4 = 6', t: '合わせて、√3 が 6つ', fig: {type: 'bars', bars: [{g: ['bbyyyy'], under: [[0.5, '√3'], [1.5, '√3'], [2.5, '√3'], [3.5, '√3'], [4.5, '√3'], [5.5, '√3']], box: [0, 6]}], cap: '2√3 + 4√3'} },
      { e: '2√3 + 4√3 = 6√3', t: '√の 中の 3 は そのまま', fig: {type: 'bars', bars: [{g: ['bbyyyy'], under: [[0.5, '√3'], [1.5, '√3'], [2.5, '√3'], [3.5, '√3'], [4.5, '√3'], [5.5, '√3']], box: [0, 6]}], cap: '6√3'} }],
    ans: '6√3',
    after: [
      { head: 'ひき算なら', e: '6√3 - 2√3 = 4√3', t: '√3 が 6つから 2つ へって 4つ', fig: {type: 'bars', bars: [{g: ['bbbb..'], under: [[0.5, '√3'], [1.5, '√3'], [2.5, '√3'], [3.5, '√3'], [4.5, '√3'], [5.5, '√3']], x: [4, 5]}], cap: '4√3'} }],
    next: '同じ √が いくつ あるかな'
  },
  'hj-sqrt-rat-blank': {
    title: '分母の √を 外す',
    think: ['分母(下の 数)と 分子(上の 数)に 同じ 数を かけても、大きさは 同じ。', '√5 は 2つ かけると 5。だから √5 を かけると √が 外れる。'],
    q: '{2/√5} = {c√5/d}', fig: {type: 'grid', cols: 3, rows: [['2', '', ''], ['√5', '', '']]},
    steps: [
      { e: '{√5/√5} = 1', t: '1 を かけても、大きさは 変わらない', fig: {type: 'grid', cols: 3, rows: [['2', '× √5', ''], ['√5', '× √5', '']], box: [[0, 1, 1, 1]]} },
      { e: '√5 × √5 = 5', t: '分母の √が 外れて 5', fig: {type: 'grid', cols: 3, rows: [['2', '× √5', ''], ['√5', '× √5', '5']], box: [[0, 1, 1, 1]]} },
      { e: '2 × √5 = 2√5', t: '分子にも 同じ √5 を かける', fig: {type: 'grid', cols: 3, rows: [['2', '× √5', '2√5'], ['√5', '× √5', '5']], box: [[0, 1, 1, 1]]} },
      { e: '{2/√5} = {2√5/5}', t: 'c は 2、d は 5', fig: {type: 'grid', cols: 3, rows: [['2', '× √5', '2√5'], ['√5', '× √5', '5']], box: [[0, 2, 1, 2]], label: '{2√5/5}'} }],
    ans: 'c = 2、d = 5',
    after: [
      { head: '分子が 1 なら', e: '{1/√5} = {√5/5}', t: '1√5 とは 書かず、√5 と 書く', fig: null }],
    next: '分母と 同じ √を かけて みよう'
  },
  'hj-sqrt-sum': {
    title: '√を そろえて 足す',
    think: ['√8 と √{18} は √の 中が ちがうので、まだ まとめられない。', '中を 小さく すると、どちらも √2 に そろって、数えられる。'],
    q: '√8 + √{18}',
    steps: [
      { e: '√8 = √4 × √2 = 2√2', t: '8 は 4 × 2。√4 は 2', fig: {type: 'bars', bars: [{g: ['bb'], under: [[0.5, '√2'], [1.5, '√2']]}], cap: '2√2'} },
      { e: '√{18} = √9 × √2 = 3√2', t: '18 は 9 × 2。√9 は 3', fig: {type: 'bars', bars: [{g: ['bbyyy'], under: [[0.5, '√2'], [1.5, '√2'], [2.5, '√2'], [3.5, '√2'], [4.5, '√2']]}], cap: '2√2 + 3√2'} },
      { e: '2 + 3 = 5', t: '合わせて、√2 が 5つ', fig: {type: 'bars', bars: [{g: ['bbyyy'], under: [[0.5, '√2'], [1.5, '√2'], [2.5, '√2'], [3.5, '√2'], [4.5, '√2']], box: [0, 5]}], cap: '2√2 + 3√2'} },
      { e: '√8 + √{18} = 5√2', t: '√の 中の 2 は そのまま', fig: {type: 'bars', bars: [{g: ['bbyyy'], under: [[0.5, '√2'], [1.5, '√2'], [2.5, '√2'], [3.5, '√2'], [4.5, '√2']], box: [0, 5]}], cap: '5√2'} }],
    ans: '5√2',
    after: [
      { head: 'ひき算なら', e: '√{18} - √8 = √2', t: '3つから 2つ へって、√2 が 1つ', fig: {type: 'bars', bars: [{g: ['b..'], x: [1, 2], under: [[0.5, '√2'], [1.5, '√2'], [2.5, '√2']]}], cap: '√2'} }],
    next: 'まず √の 中を 小さく しよう'
  },
  'hj-sqrt-rat-full': {
    title: '分母の √と 約分',
    think: ['分母(下の 数)と 分子(上の 数)に 同じ 数を かけても、大きさは 同じ。', '√3 は 2つ かけると 3。√3 を かけると、分母の √が 外れる。'],
    q: '{6/√3}', fig: {type: 'grid', cols: 4, rows: [['6', '', '', ''], ['√3', '', '', '']]},
    steps: [
      { e: '√3 × √3 = 3', t: '分母に √3 を かけると 3', fig: {type: 'grid', cols: 4, rows: [['6', '', '', ''], ['√3', '× √3', '3', '']]} },
      { e: '{6/√3} = {6√3/3}', t: '分子にも 同じ √3 を かける', fig: {type: 'grid', cols: 4, rows: [['6', '× √3', '6√3', ''], ['√3', '× √3', '3', '']]} },
      { e: '6 ÷ 3 = 2', t: '√の 前の 6 と、分母の 3 で 約分', fig: {type: 'grid', cols: 4, rows: [['6', '× √3', '6√3', ''], ['√3', '× √3', '3', '']], box: [[0, 2, 1, 2]]} },
      { e: '{6√3/3} = 2√3', t: '分母は 1 に なり、2√3 が 残る', fig: {type: 'grid', cols: 4, rows: [['6', '× √3', '6√3', '2√3'], ['√3', '× √3', '3', '1']], box: [[0, 3, 1, 3]], label: '2√3'} }],
    ans: '2√3',
    next: 'さいごの 約分まで やって みよう'
  },
  'hj-num-total': {
    title: 'いろいろな 計算の 順序',
    think: ['累乗、かけ算、たし算の 順。まとまった 数から 先に 計算する。', '-2^2 で 2つ かけるのは 2 だけ。- は あとで 付ける。'],
    q: '-2^2 × {1/2} + 3', fig: {type: 'grid', cols: 3, rows: [['-2^2', '× {1/2}', '+ 3'], ['', '', '']]},
    steps: [
      { e: '-2^2 = -(2 × 2) = -4', t: '累乗が 先。4 に - を 付ける', fig: {type: 'grid', cols: 3, rows: [['-2^2', '× {1/2}', '+ 3'], ['-4', '', '']], box: [[1, 0, 1, 0]]} },
      { e: '-4 × {1/2} = -2', t: 'つぎに かけ算。-4 の 半分で -2', fig: {type: 'grid', cols: 3, rows: [['-2^2', '× {1/2}', '+ 3'], ['-4', '-2', '']], box: [[1, 1, 1, 1]], go: [[1, 0, '']]} },
      { e: '-2 + 3 = 1', t: 'さいごに たし算。右へ 3 進む', fig: {type: 'grid', cols: 3, rows: [['-2^2', '× {1/2}', '+ 3'], ['-4', '-2', '1']], box: [[1, 2, 1, 2]], go: [[1, 0, ''], [1, 1, '']]} }],
    ans: '1',
    after: [
      { head: 'かっこが あるなら', e: '(-2)^2 × {1/2} - 3 = -1', t: '(-2)^2 は 4。半分の 2 から 3 ひく', fig: {type: 'grid', cols: 3, rows: [['(-2)^2', '× {1/2}', '- 3'], ['4', '2', '-1']], box: [[1, 2, 1, 2]]} }],
    next: '1行ずつ 書いて みよう'
  }
};

/* ==================== 敵の絵 ==================== */
const sprites = {};

/* ばいばいカモメ … つばさに「×」の もよう */
sprites['hj-kamome'] = { rows: [
  '.....KKKK.......',
  '....KWWWWK......',
  '...KWWWWWWK.....',
  '.KKKWKKWWWK.....',
  'KYYYWKKWWWK.....',
  'KOYYWWWWWWKKKKK.',
  '.KKKWPWWWKGGGGGK',
  '....KWWWWKbGGGbK',
  '....KWWWWKGbGbGK',
  '....KWWWWKGGbGGK',
  '....KWWWWKGbGbGK',
  '.....KWWWKbGGGbK',
  '.....KWWWWKGGKKK',
  '......KKWWWWWKK.',
  '........OKKOK...',
  '.......OO.OO....'] };

/* しょうすうヤドカリ … からに 白い点が 1つ（小数点） */
sprites['hj-yadokari'] = { rows: [
  '...........KKK..',
  '.........KKVppK.',
  '......KKKppVppK.',
  '.....KppVppVppK.',
  'O.O.KpppVpppVpK.',
  'OKOKppWWpVppVpK.',
  'OOOKppWWpVppVK..',
  'KOOKKpppppVppK..',
  '.KOKOKKKKKKKKO.O',
  '.KOOOOOOOOOOKOKO',
  '..KOOWKOOWKOKOOO',
  '...KOKKOOKKOOOOK',
  '...KPOOOOOOPKKK.',
  '...KOOOKKOOOK...',
  '..OKKOOOOOOKKO..',
  '.OO.OKKKKKKO.OO.'] };

/* やくぶんペンギン … おなかに 分数の形（横線と、その上と下の しるし） */
sprites['hj-penguin'] = { mirror: true, rows: [
  '.....KKK',
  '...KKBBB',
  '..KBBBBB',
  '.KBBWWBB',
  '.KBWKKWB',
  '.KBWKKWO',
  '.KBPWWOO',
  '.KBBWWWO',
  'KBBWWWWW',
  'KBBWWWbb',
  'KBBWWWWW',
  'KBKWbbbb',
  '.KBWWWWW',
  '.KBWWWbb',
  '..KBWWWW',
  '.KOOOKKK'] };

/* ぶんぼダンゴムシ … せなかを 同じ はばの 線で 分けて、1つ分だけ 色が ちがう（分母） */
sprites['hj-dangomushi'] = { rows: [
  '................',
  '................',
  '................',
  'E....KKKKKK.....',
  '.E.KKGgGGgCKK...',
  '..KGGgGGGgCCgK..',
  '.KGGgGGGgCCCgGK.',
  'KKKKgGGGgCCCgGGK',
  'KEEEKGGGgCCCgGGK',
  'KWKEKGGGgCCCgGGK',
  'KKKEKGGGgCCCgGGK',
  'KEEPKGGGgCCCgGGK',
  '.KKKKKKKKKKKKKK.',
  '..E..E..E..E..E.',
  '.E..E..E..E..E..',
  '................'] };

/* かけわりトカゲ … せなかに ×と ÷ */
sprites['hj-tokage'] = { rows: [
  '................',
  '............KKK.',
  '...........KTTTK',
  '..KKKK.....KTKTK',
  '.KTTTTKKKKK.KKTK',
  'KTTWKTTTTTTKKKTK',
  'KTTKKTTTTTYTTKTK',
  'KTTTTTYTYTTTTTTK',
  'KKKTTTTYTTYYYTTK',
  '.KPTTTYTYTTTTTTK',
  '..KTTTTTTTYTTTK.',
  '..KKWWWWWWWKKK..',
  '.TTKKKKKKTTK....',
  'TTTT....TTTT....',
  'T..T....T..T....',
  '................'] };

/* ひっくりガメ … こうらに 分数の 横線と、上向き・下向きの しるし（ひっくり返す） */
sprites['hj-game'] = { rows: [
  '.......KKKKKK...',
  '.....KKLLWWLLKK.',
  '....KLLLWWWWLLLK',
  '....KLLLLLLLLLLK',
  '....KLWWWWWWWWLK',
  '....KLLLLLLLLLLK',
  '.KKKKLLLWWWWLLLK',
  'KYYYYKLLLWWLLLLK',
  'KYWKYYKllllllllK',
  'KYKKYYKKKKKKKKKK',
  'KPYYYYEEEEEEEEK.',
  '.KKYYYEEEEEEEEYK',
  '..KKKYYYKKYYYKK.',
  '....KYYK..KYYK..',
  '....KKKK..KKKK..',
  '................'],
  swap: { K: 'v', L: 'C', l: 'B', Y: 'G', E: 'W', P: 'p' } };

/* 洞窟の石工ツウブンタ … 白い 手ぬぐいと 灰色の ひげ。同じ 大きさに 切りそろえた 石 8つの うしろに 立つ（分母を そろえる） */
sprites['hj-b-doukutsu'] = { mirror: true, rows: [
  '............',
  '......KKKKKK',
  '.....KWWWWWW',
  '....KWWWWWWW',
  '....KWWGWWWW',
  '....KKKKKKKK',
  '....Kssnnnss',
  '...KsssWKsss',
  '...KsssKKssS',
  '....KssssssS',
  '....KGGGGGGG',
  '....KGGGKKKK',
  '.KKKKKssssss',
  'KBBBBBKKKKKK',
  'KsssBBNNNNNN',
  'KKKKKKKKKKKK',
  'KGGGGKKGGGGK',
  'KGGGGKKGGGGK',
  'KGggGKKGggGK',
  'KKKKKKKKKKKK',
  'KGGGGKKGGGGK',
  'KGGGGKKGGGGK',
  'KGggGKKGggGK',
  'KKKKKKKKKKKK'] };

sprites['hj-kaeru'] = { mirror: true, rows: [
  '..KKKK..',
  '.KWWWWK.',
  '.KWKKWKK',
  '.KWKKWLL',
  '.KLWWLLL',
  'KLPLLLLL',
  'KLLKLLLL',
  '.KLLKKKK',
  '.KLYYYYY',
  '.KLYddYd',
  'KLLYYYYY',
  'KLlYddYd',
  'KLlYYYYY',
  'KLlYddYd',
  'KLLKYYYY',
  '.KKKKKKK'] };

sprites['hj-risu'] = { rows: [
  '..K..K....KKKK..',
  '.KOKKOK..KNNNNK.',
  '.KOOOOK.KNOOOONK',
  'KOOOOOOKNOONNOOK',
  'KOWKOOOKNONKKNOK',
  'KOKKOOOKNONK.KK.',
  'KWWOPOOKNOOK....',
  '.KWWOOK.KNOOK...',
  '..KKOOOKKNNOOK..',
  '..KKOOOOKKNOOK..',
  '.KNNKKOOOKNNOOK.',
  'KNnnNKWOOOKNOOK.',
  'KNnnNKWWOOKNOOK.',
  '.KEEKWWWOOONNK..',
  '..KKOOKOOOOKK...',
  '...KKKKKKKK.....'] };

sprites['hj-ari'] = { rows: [
  '..........KKKK..',
  '.r....r..KEEEEK.',
  'r.r..r.r.KEeEEK.',
  '...rr....KEEEeK.',
  '..KKKKK..KKKKKK.',
  '.KRRRRRK.KRRRRK.',
  'KRWWRWWRKRrRrRRK',
  'KRWKRWKRKRrRrRRK',
  'KRWKRWKRRRrRrRRK',
  'KPRKRKRPKRrRrRRK',
  '.KRRKRRKRKRRRRK.',
  '..KRRRKRRRKKKK..',
  '...KKKKKKK.r.r..',
  '..r.r..r.r.r..r.',
  '.r..r..r.r.r..r.',
  '.r.r...r..r.r..r'] };

sprites['hj-batta'] = { rows: [
  '..Y...Y.........',
  '...Y...Y....KK..',
  '....Y...Y..KLLK.',
  '.....Y...YKLLLLK',
  '...KKKKK.KLLKKLK',
  '..KYYYYYKKLLK.KL',
  '.KYYWKYYKLLLK.KL',
  'KYYYKKYYLLLKKKKL',
  'KPYYYYYLLLLLLLKL',
  '.KKYYYYYlLLlLLKL',
  '...KKYyYYyYYyYKL',
  '...Y.KKYYYYYYK.L',
  '..Y...YKKKKKK..L',
  '.YY..Y....Y....L',
  '....YY...YY..LLL',
  '................'],
  swap: { K: 'v', Y: 'G', y: 'g', L: 'p', l: 'V', P: 'C' } };

sprites['hj-kinoko'] = { mirror: true, rows: [
  '.....KKK',
  '...KKMMM',
  '..KMMMYY',
  '.KMMMMYY',
  '.KMYYMMM',
  'KMMYYMMM',
  'KMMMMYYM',
  'KMMMMYYM',
  '.KKKKKKK',
  '...KEEEE',
  '...KEWKE',
  '...KEKKE',
  '...KPEEK',
  '...KEEEE',
  '..KEEEEE',
  '..KKKKKK'] };

sprites['hj-minomushi'] = { rows: [
  '........W.......',
  '........W.......',
  '.....KKKKKK.....',
  '....KyyyyyyK....',
  '...KyyyyyyyyK...',
  '...KyWKyyWKyK...',
  '...KyKKyyKKyK...',
  '...KPyyKKyyPK...',
  '..KKKKKKKKKKKK..',
  '.KEEKOOOKLLKEEK.',
  '.KEKOOOKLLKEEEK.',
  '.KKOOOKLLKEEEOK.',
  '.KOOOKLLKEEEOOK.',
  '..KOKLLKEEEOOK..',
  '...KKLKEEEOKK...',
  '.....KKKKKK.....'] };

sprites['hj-suzume'] = { rows: [
  '................',
  '...KKKKKK.......',
  '..KNNNNNNK......',
  '.KNNNNNNNNK.....',
  '.KWKKWWNNNNK....',
  'YYWKKWWWNNNK....',
  'YYYWWWnnWNNNK.KK',
  '.KWWWWnnWNNNNKNK',
  '.KEWWWWWWNnnnNNK',
  '.KErrrrrENnNnNK.',
  '.KErrrrrENnnnNK.',
  '..KEEEEEEEnnNK..',
  '...KEEEEEEEKK...',
  '....KKEEEKK.....',
  '......O..O......',
  '.....OO.OO......'] };

sprites['hj-kakkou'] = { rows: [
  '.........KKKK...',
  '........KCCCCK..',
  '.......KCCCCCCK.',
  '.......KCCWKCYYY',
  '.......KCCKKCYK.',
  '......KCCCCCCK..',
  '....KBBBBBBWWK..',
  '...KBBYBBYBbbK..',
  '..KBBYBBBBYWWK..',
  '..KBBYBBBBYbbK..',
  '..KBBBYBBYBWWK..',
  '.KBBBBBBBBWbK...',
  '.KBBBKKKWWWK....',
  'KBBWK..KKKK.....',
  'KBWK....Y.Y.....',
  'KKK....YY.YY....'],
  swap: { K: 'v', C: 'G', B: 'V', b: 'v', Y: 'C' } };

sprites['hj-yamori'] = { rows: [
  '......KKKK......',
  'PP...KPPPPK...PP',
  '.PPKKWKPPKWKKPP.',
  'P.PPKKKPPKKKPP.P',
  '..KPPPPPPPPPPK..',
  '...KPPPKKPPPK...',
  '...KPPPPPPPPK...',
  '...KPbPPPPPPK...',
  '...KbbbPbbbPK...',
  '...KPbPPPPPPK...',
  'P.PPPPPPPPPPPP.P',
  '.PPKKPPPPPPKKPP.',
  'PP...KPPPPK...PP',
  '......KPPPK...PK',
  '.......KPPPKKPPK',
  '........KKPPPKK.'] };

sprites['hj-tonbo'] = { mirror: true, rows: [
  '.....KKK',
  '....KWKR',
  '....KKKR',
  '.KKKKRRR',
  'KWCCCKRR',
  'KCCCCCKR',
  '.KKCCCKR',
  '..KKKKRR',
  '.KWCCCKR',
  'KCCCCKKR',
  '.KKKK.KO',
  '......KO',
  '......KR',
  '......KR',
  '......KO',
  '......KO'] };

sprites['hj-hebi'] = { rows: [
  '......KKKKKKKKK.',
  '.....KpVppVppppK',
  '.....KpVppVpWKpK',
  '.....KpVKKKpKKpK',
  '.....KppK.KppppK',
  '....KpppK.KKPpRR',
  '....KVVpK...KKR.',
  '....KpVK........',
  'KKKKpppK........',
  'KppKpVVK........',
  'KVpppVK.........',
  '.KVpppK.........',
  '.KppVK..........',
  '..KVVK..........',
  '...KK...........',
  '................'],
  swap: { K: 'v', p: 'W', V: 'C', W: 'v', R: 'p', P: 'p' } };

sprites['hj-tatsumuri'] = { rows: [
  '................',
  '................',
  '.......KKKKKK...',
  'WW.WWKKPPPPPPKK.',
  'WK.WKKPPWWWWWPPK',
  '.E..EKPPWPPPPPPK',
  '.E..KPWPWPPPPMPK',
  '.EE.KPPWPPPPMMPK',
  'KEEEKPPPPPPMMPPK',
  'KEEEEKPPMMMMPPK.',
  'KEEEEEKPPPPPKKK.',
  'KEKEEEEKKKKKEEEK',
  'KPEKEEEEEEEEEEEK',
  '.KEEEEEEEEEEEKK.',
  '..KKKKKKKKKKK...',
  '................'] };

sprites['hj-b-mori'] = { mirror: true, rows: [
  '......KK..KK',
  '.....KLLKKLL',
  '....KLLLLLLL',
  '....KlLLlLLl',
  '...KNKKKKKKK',
  '...KNNSSSSSS',
  '...KNSSnnnSS',
  '..KSKSSWKSSS',
  '..KSSSSKKSSs',
  '...KKNPSSSSs',
  '...KNNNNNNNN',
  '...KNNNNNKKK',
  '..KKNNNNNNNN',
  '.KOOKNNNNNNN',
  'KOOOOKNNNNNN',
  'KOOOOOKKKKKK',
  'KOOOOOOKEEKE',
  'KOOKOOOKEyKy',
  'KOOKOOOKKKKK',
  '.KSSSSSKEEKE',
  '.KSSSSSKEyKy',
  '..KKKKKKKKKK',
  '....KnnnnKKK',
  '...KKKKKK...'] };

sprites['hj-b-tou'] = { rows: [
  '.........KKKKKK.........',
  '.......KKppppppKK.......',
  '......KppppVVppppK......',
  '......KppVppppVppK......',
  '.....KKKppYYYYppKKK.....',
  '....KppYYYYYYYYYYppK....',
  '...KppppSSSSSSSSppppK...',
  '...KppSSSSSSSSSSSSppK...',
  '...KpSKKKSSSSSSKKKSpK...',
  '..YKpSSWKSSSSSSKWSSpKY..',
  '..YKpPSKKSSSSSSKKSPpKY..',
  '...KppSSSSRRBBSSSSppK...',
  '....KpKSSSSSSSSSSKpK....',
  '......KKSSSSSSSSKK......',
  '....KKRRYSSSSSSYBBKK....',
  '...KRRRRRYYYYYYBBBBBK...',
  '..KRRKRRRRRYYBBBBBKBBK..',
  '..KSKKWRRRRYYBBBBBKKSK..',
  '.KSSKRWRRRRYYBBBBBBKSSK.',
  '.KKKWWWWWRRYYBBWWWWWKKK.',
  '..KRRRWRRRRYYBBBBBBBBK..',
  '.KRRRRWRRRRYYBBBBBBBBBK.',
  'KRRRRRRRRRRYYBBBBBBBBBBK',
  'KKKKKKKKKKKKKKKKKKKKKKKK'] };

sprites['hj-b-shinden'] = { rows: [
  '........KK..............',
  '......KKEEKK............',
  '....KKEEeeEEKK..........',
  '..KKEEeEEEEeEEKK........',
  'KKEEeEEEeeEEEeEEKK......',
  'KeeeeeeeEEeeeeeeeK...LLL',
  'KKKKKKKKKKKKKKKKKK...L.P',
  '..KSSSSSSSSSSSSK.....L.P',
  '..KSKKSSSSSSKKSK....lL..',
  '..KSWKSSSSSSKWSK.....L..',
  '..KSKKSSssSSKKSK....LL..',
  '..KPSSSSSSSSSSPK.LL.L...',
  '..KSSnnSKKSnnSSK..L.L...',
  '...KSSSSSSSSSSK...LLL...',
  '..KKKSSSSSSSSKKK...L....',
  '.KTTTKWKSSKWKTTTK.KKKKKK',
  'KTTTTTKWKKWKTTTTTKKOOOOK',
  'KTTtTTTKWWKTTTtTTKKKKKKK',
  'KTTKTTTTKKTTTTKTTKKONNNK',
  'KTTKTTTTTTTTTTKTTKKONNNK',
  'KSSKYYYYYYYYYYKSSKKONNNK',
  '.KKKttttKKttttKKK.KNNNnK',
  '..KtttttKKtttttK...KKKK.',
  '..KKKKKKKKKKKKKK........'] };

sprites['hj-b-toudai'] = { mirror: true, rows: [
  '..........KK',
  '.........KYW',
  'YY.YY.YY.KYW',
  '.........KYY',
  '........KKKK',
  '.......KBBBB',
  '......KBBBBB',
  '.....KKKKKKK',
  '.....KSSSSSS',
  '....KSSWKSSS',
  '....KSSKKSSs',
  '....KPSSSSSs',
  '.....KWWWWWW',
  '....KKWWWWKK',
  '...KYKKWWWWW',
  '..KYYYYKKWWW',
  '..KYYYYYYKKK',
  '.KYYKYYYYYYB',
  '.KYYKYYYYYYY',
  '.KyyKYYYYBBY',
  '.KSSKYYYYYYY',
  '..KKKYYBBYYB',
  '...KYYYYYYYY',
  '...KKKKKKKKK'] };

/* ==================== 敵 ====================
 * level: 強さの目安レベル  hp: 何発で倒せるかの目安(1 = 目安レベルで1発)  atk: 反撃の強さの倍率
 * 強さは suu2-2gakki-kimatsu の 草原と はじめの 洞窟に そろえた。敵を 足すときは 末尾に 足す(記録のことばが ボスと おともの 並び順を 使う) */
const Z = { level: 1, hp: 0.5, atk: 0.6 };
function foe(name, sprite, typesList, o) { return Object.assign({ name: name, sprite: sprite, types: typesList }, Z, o || {}); }
const enemies = {
  // すなはまの草原
  kamome: foe('ばいばいカモメ', 'hj-kamome', ['hj-dec-x10']),
  yadokari: foe('しょうすうヤドカリ', 'hj-yadokari', ['hj-dec-frac']),
  penguin: foe('やくぶんペンギン', 'hj-penguin', ['hj-frac-same', 'hj-frac-reduce', 'hj-frac-common']),
  // しおかぜの草原
  kaeru: foe('くくガエル', 'hj-kaeru', ['hj-mul-blank']),
  risu: foe('くりさがリス', 'hj-risu', ['hj-int-sub', 'hj-dec-add']),
  ari: foe('あまりアリ', 'hj-ari', ['hj-div-rem']),
  // ばいすうの森
  batta: foe('ばいすうバッタ', 'hj-batta', ['hj-gcd', 'hj-lcm', 'hj-common-mult'], { level: 2, hp: 1, atk: 1 }),
  kinoko: foe('そすうキノコ', 'hj-kinoko', ['hj-prime-find'], { level: 3, hp: 1.2, atk: 1 }),
  minomushi: foe('ばらばらミノムシ', 'hj-minomushi', ['hj-factorize-exp', 'hj-factorize-back'], { level: 3, hp: 1.2, atk: 1 }),
  koubaisuke: { name: '森の頭領コウバイスケ', sprite: 'hj-b-mori', boss: true, level: 5, hp: 6, atk: 1.2, line: 'わしは 森の頭領コウバイスケ。大きな 数も、素数まで ばらせば こわくないぞ!',
    winLine: 'みごとな ばらしっぷりじゃ! 森の 奥まで 見通せるわい。さあ、通るが よい',
    item: '「そろい目の 船板」を 手に 入れた! 2 ごとの 目と 3 ごとの 目が、6 で ぴたりと そろう。', types: ['hj-factorize-full', 'hj-lcm-word'] },
  // ぶんすうの洞窟
  dangomushi: foe('ぶんぼダンゴムシ', 'hj-dangomushi', ['hj-frac-one-minus', 'hj-frac-int', 'hj-frac-add-one'], { level: 3, hp: 1, atk: 1 }),
  tokage: foe('かけわりトカゲ', 'hj-tokage', ['hj-frac-mul'], { level: 4, hp: 1.2, atk: 1 }),
  kame: foe('ひっくりガメ', 'hj-game', ['hj-reciprocal', 'hj-frac-div'], { level: 5, hp: 1.3, atk: 1 }),
  tsuubunta: { name: '洞窟の石工ツウブンタ', sprite: 'hj-b-doukutsu', boss: true, level: 6, hp: 6, atk: 1.2, line: 'おれは 洞窟の石工ツウブンタ。分母が そろうまで、1つも 足させないぞ!',
    winLine: 'みごとだ! 分母が そろうと、こんなに すっきり 見えるんだな。さあ、通ってくれ',
    item: '「切り石の いかり」を 手に 入れた! 同じ 大きさの 石が 4つ。{1/4} が 4つで、1 に なる。', types: ['hj-frac-add', 'hj-frac-mix'] },
  // プラスマイナスの塔
  suzume: foe('マイナスズメ', 'hj-suzume', ['hj-neg-add', 'hj-neg-plain'], { level: 8, hp: 1.2, atk: 1 }),
  kakkou: foe('かっこカッコウ', 'hj-kakkou', ['hj-neg-sub'], { level: 8, hp: 1.2, atk: 1 }),
  yamori: foe('ふごうヤモリ', 'hj-yamori', ['hj-neg-mul', 'hj-neg-pow'], { level: 9, hp: 1.3, atk: 1 }),
  fugouna: { name: '塔の女主人フゴウーナ', sprite: 'hj-b-tou', boss: true, level: 11, hp: 6, atk: 1.2, line: 'わたくしは 塔の女主人フゴウーナ。マイナスが 2つ 出会ったら、さて どうなるかしら?',
    winLine: 'すてきな 計算でしたわ。もやが 晴れて、空まで 見えますわね。お通りなさい',
    item: '「赤と 青の 帆」を 手に 入れた! 赤は +、青は -。風の 向きに 合わせて 使える。', types: ['hj-neg-order', 'hj-neg-pow-calc'] },
  // ねっこの神殿
  tonbo: foe('ルートンボ', 'hj-tonbo', ['hj-sqrt-int', 'hj-sqrt-mul'], { level: 12, hp: 1.2, atk: 1 }),
  hebi: foe('ねっこヘビ', 'hj-hebi', ['hj-sqrt-simplify', 'hj-sqrt-add'], { level: 13, hp: 1.3, atk: 1 }),
  tatsumuri: foe('ゆうりかタツムリ', 'hj-tatsumuri', ['hj-sqrt-rat-blank'], { level: 14, hp: 1.3, atk: 1 }),
  rootzaemon: { name: '神殿の庭師ルートザエモン', sprite: 'hj-b-shinden', boss: true, level: 16, hp: 6, atk: 1.2, line: 'それがしは 庭師ルートザエモン。√の 中に かくれた 2乗を、掘り出してみよ!',
    winLine: 'おみごと! かくれた 2乗が、みな 顔を 出した。もやも 晴れて、よい 庭に なった。通られよ',
    item: '「ねっこの 綱」を 手に 入れた! 同じ √の 根を 2つ かけると、√が 外れて まっすぐに なる。', types: ['hj-sqrt-sum', 'hj-sqrt-rat-full'] },
  // もやの灯台(前に 出た 敵の 色ちがい)
  moya_batta: foe('もやの ばいすうバッタ', 'hj-batta', ['hj-gcd', 'hj-lcm'], { level: 18, hp: 1.3, atk: 1, swap: sprites['hj-batta'].swap }),
  moya_kakkou: foe('もやの かっこカッコウ', 'hj-kakkou', ['hj-neg-sub', 'hj-neg-plain'], { level: 18, hp: 1.3, atk: 1, swap: sprites['hj-kakkou'].swap }),
  moya_kame: foe('もやの ひっくりガメ', 'hj-game', ['hj-reciprocal', 'hj-frac-div'], { level: 19, hp: 1.3, atk: 1, swap: sprites['hj-game'].swap }),
  moya_hebi: foe('もやの ねっこヘビ', 'hj-hebi', ['hj-sqrt-simplify', 'hj-sqrt-add'], { level: 19, hp: 1.3, atk: 1, swap: sprites['hj-hebi'].swap }),
  hifumin: { name: '灯台守ヒフミン', sprite: 'hj-b-toudai', boss: true, level: 21, hp: 8, atk: 1.2, line: 'よく 来た。わたしは 灯台守ヒフミン。浜で 集めた 数の 明かりを、ここに ともしてごらん!',
    winLine: '見てごらん、もやが 晴れた! 数の浜の 旅は、ここで おしまい。つぎの 大地が 待って いるよ',
    types: ['hj-num-total', 'hj-frac-add-one', 'hj-neg-plain', 'hj-sqrt-simplify', 'hj-frac-add', 'hj-neg-order', 'hj-sqrt-sum'],
    fields: [['hj-frac-add-one', 'hj-frac-add'], ['hj-neg-plain', 'hj-neg-order'], ['hj-sqrt-simplify', 'hj-sqrt-sum'], ['hj-num-total']] }      // 分数・正負の数・√・総合計算から 1問ずつ
};
/* おとも(勝つと 仲間に なる 敵)の 助け: hiso = ひそひそ、tate = たて、teate = てあて。並び順は 記録のことばに 入る。公開したあとは 変えない(敵を 足すときは 末尾に)*/
const otomo = { kamome: 'hiso', yadokari: 'tate', penguin: 'teate', dangomushi: 'tate', tokage: 'hiso', kame: 'teate',
  kaeru: 'hiso', risu: 'tate', ari: 'teate', batta: 'tate', kinoko: 'hiso', minomushi: 'teate', suzume: 'hiso', kakkou: 'tate', yamori: 'teate', tonbo: 'hiso', hebi: 'tate', tatsumuri: 'teate',
  moya_batta: 'tate', moya_kakkou: 'hiso', moya_kame: 'teate', moya_hebi: 'tate' };

/* ==================== マップ ==================== */
const maps = {
  town: {
    bgm: 'town',
    rows: [
      'TTTTTTTnTTTTTTT',
      'T,hhh.q=hhh.,.T',
      'T.hih..=hch...T',
      'T..=.m.=.=.t..T',
      'T..=======....T',
      'Tz,.k..=....s.T',
      'y=============x',
      'Twhhh..=...,..T',
      'T.hph..=.v....T',
      'T..=...=...b..T',
      'T..=====....r,T',
      'T=============T',
      '~~~~~~~~~~~~~~~'],
    legend: {
      i: { tile: 'wood', solid: true, npc: { pal: { 1: 'R', 2: 'N', h: 'y' } }, event: { type: 'inn' } },
      c: { tile: 'wood', solid: true, npc: { pal: { 1: 'W', 2: 'W', h: 'g' } }, event: { type: 'church' } },
      p: { tile: 'wood', solid: true, npc: { pal: { 1: 'l', 2: 'N', h: 'K' } }, event: { type: 'shop' } },
      /* 長老: 次に 行く 所の 助言は 1つだけ(森 → 洞窟 → 塔 → 神殿 → 灯台の 順)。先に 進んだ 分は とばす */
      v: { tile: 'grass', solid: true, npc: { pal: { 1: 'p', 2: 'g', h: 'W' } }, event: { type: 'talk', id: 'chourou', lines: [
        { first: true, text: '長老「よく 来たな、旅の者。この 大地には もやが かかっておる。見えぬのは、おぬしの せいでは ないぞ」' },
        { first: true, text: '長老「まずは 草原で 足ならしじゃ。引けぬ ときは くり下げる。小数は 小数点を そろえるのじゃ」' },
        '長老「まちがえても、また いどめば よい。どこを 見直すかが、はっきり するからのう」',
        { after: 'koubaisuke', before: 'tsuubunta', text: '長老「森の もやが 晴れたな。数を ばらす 力は、√の 計算や 式の 計算でも 役に 立つぞ」' },
        { after: 'tsuubunta', before: 'fugouna', text: '長老「洞窟の もやが 晴れたな。分数は、この先の 確率や 三角比でも、おぬしの 力に なるぞ」' },
        { after: 'fugouna', before: 'rootzaemon', text: '長老「塔の もやも 晴れたな。符号が 読めれば、方程式も グラフも、ぐっと 進めやすくなるぞ」' },
        { after: 'rootzaemon', before: 'hifumin', text: '長老「神殿の もやも 晴れたな。√とは、この先の 三角比や 2次方程式で、また 会えるぞ」' },
        { before: 'koubaisuke', text: '長老「森では 九九を 思い出すのじゃ。大きな 数も、かけ算に 分ければ 見やすく なるぞ」' },
        { after: 'koubaisuke', before: 'tsuubunta', text: '長老「洞窟では、まず 分母を 見るのじゃ。足す ときは そろえる。かける ときは そのままじゃ」' },
        { after: 'tsuubunta', before: 'fugouna', text: '長老「塔では、まず 符号を 見るのじゃ。数の 大きさは、そのあとで よい」' },
        { after: 'fugouna', before: 'rootzaemon', text: '長老「神殿では、√の 中を 見るのじゃ。かくれた 2乗を 見つければ、すっきり するぞ」' },
        { after: 'rootzaemon', before: 'hifumin', text: '長老「灯台守の 問題は、紙に 書いて 考えるが よい。累乗、かけ算、たし算の 順じゃぞ」' },
        { after: 'hifumin', text: '長老「灯台に 明かりが ともったな。つぎの 大地へは、メニューの「大地を えらぶ」から 行けるぞ」' }] } },
      w: { tile: 'grass', solid: true, npc: { pal: { 1: 'O', 2: 'B', h: 'K' } }, event: { type: 'talk', lines: [
        'こども「一の位が 引けない ときは、十の位から 1 かりるんだって。かりたら 十の位は 1 へるよ!」',
        'こども「あまりは、わる 数より かならず 小さいんだって。大きかったら、まだ 分けられるよ!」',
        'こども「小数は、小数点を そろえて 足すんだって。1.2 は 1.20 と 同じだよ!」'] } },
      k: { tile: 'grass', solid: true, npc: { pal: { 1: 'Y', 2: 'B', h: 'N' } }, event: { type: 'talk', lines: [
        'こども「10 を かけると、小数点は 右へ 1つ。10 で わると、左へ 1つ 動くんだって!」',
        'こども「0.1 は {1/10}、0.01 は {1/100} なんだって。小数は 分数に 変身できるんだよ!」',
        'こども「上と 下を 同じ 数で わっても、分数の 大きさは 変わらないんだって。ふしぎだね!」'] } },
      m: { tile: 'grass', solid: true, npc: { pal: { 1: 'L', 2: 'N', h: 'n' } }, event: { type: 'talk', lines: [
        'こども「両方を わり切れる 数の 中で、いちばん 大きいのが 最大公約数なんだって!」',
        'こども「最小公倍数は、大きい方の 数を 2倍、3倍と していくと 見つけやすいんだって!」',
        'こども「2、3、5、7 は 素数なんだって。21 は 3 × 7 に 分けられるから、素数じゃ ないよ!」',
        'こども「2^3 は、2 を 3つ かけた 数なんだって。2 × 2 × 2 で 8 だよ!」'] } },
      b: { tile: 'grass', solid: true, npc: { pal: { 1: 'C', 2: 'R', h: 'n' } }, event: { type: 'talk', lines: [
        'こども「1 は {3/3} にも {8/8} にも 変身できるんだって。ひく 分数に 合わせるんだよ!」',
        'こども「分母が 2 と 4 なら、4 に そろえるんだって。直すのは 片方だけだよ!」',
        'こども「分数の かけ算は、上どうし、下どうしを かけるんだって。通分は しないんだよ!」',
        'こども「かけて 1 に なる 相手を、逆数って いうんだって。上と 下を 入れかえるんだよ!」',
        'こども「分数の わり算は、後ろを ひっくり返して かけるんだって。前は そのままだよ!」'] } },
      t: { tile: 'grass', solid: true, npc: { pal: { 1: 'P', 2: 'b', h: 'y' } }, event: { type: 'talk', lines: [
        'こども「マイナスの 数を ひくと、プラスに 変わるんだって。-(-3) は +3 だよ!」',
        'こども「マイナスどうしを かけると、プラスなんだって。マイナスの 数を 数えると いいよ!」',
        'こども「(-3)^2 と -3^2 は ちがう 数なんだって。かっこが あるか、よく 見てみてね!」',
        'こども「かけ算は、たし算や ひき算より 先なんだって。前から 順番とは かぎらないんだよ!」'] } },
      r: { tile: 'grass', solid: true, npc: { pal: { 1: 'V', 2: 'N', h: 'K' } }, event: { type: 'talk', lines: [
        'こども「√9 は、2乗すると 9 に なる 正の 数なんだって。3 × 3 = 9 だから、3 だよ!」',
        'こども「12 は 4 × 3。4 は 2 の 2乗だから、√{12} は 2√3 に なるんだって!」',
        'こども「√の かけ算は、中どうしを かけるんだって。√2 × √3 は √6 だよ!」',
        'こども「√の たし算は、前の 数だけ 足すんだって。2√3 + 4√3 は 6√3 だよ!」',
        'こども「√5 に √5 を かけると、5 に なるんだって。これで 分母の √が 外れるよ!」',
        { after: 'rootzaemon', text: 'こども「長い 式は、累乗、かけ算、たし算や ひき算の 順なんだって。1行ずつ 書くと 見やすいよ!」' }] } },
      z: { tile: 'sign', solid: true, event: { type: 'sign', text: '【道しるべ】西:しおかぜの草原 / ばいすうの森 / ねっこの神殿' } },
      s: { tile: 'sign', solid: true, event: { type: 'sign', text: '【道しるべ】東:すなはまの草原 / ぶんすうの洞窟 / プラスマイナスの塔' } },
      q: { tile: 'sign', solid: true, event: { type: 'sign', text: '【道しるべ】北:もやの灯台' } },
      x: { tile: 'road', event: { type: 'map', map: 'world', x: 16, y: 9 } },
      y: { tile: 'road', event: { type: 'map', map: 'world', x: 14, y: 9 } },
      n: { tile: 'road', event: { type: 'map', map: 'world', x: 15, y: 8 } }
    }
  },
  /* まん中が あさなぎの町。西 = しおかぜの草原・森・神殿、東 = すなはまの草原・洞窟・塔、北の海 = もやの灯台の 島(船で 渡る) */
  world: {
    bgm: 'field',
    rows: [
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~^^^~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~^.Z.^~~~~=====~~~~~',
      '~~^^^^^~~~~~~.B.~~~==eeeee=^~~~',
      '~^^J^^^^~~~~~~~~~==eeeeeeeeG^~~',
      '~^^www^^^^~~~~~~~==eeeeeeeeee=~',
      '~^wwwwwww^^~~~=A=q=eeeeeeeee==~',
      '~^wwwwTwwwww^......eeeTeeeee^^~',
      '~TTwwwwwwwwwwu...s.eeeeeeeee^^~',
      '~TFwwwwwwwwww..H===eeeeeeeee^^~',
      '~TTwwwwwwwwww......eeeeeTeee^^~',
      '~TTwwwwTwwww^.=====eeeeeeeee^^~',
      '~^TTwwwwwww^~~=====eeeeeeeeee^~',
      '~^^TTwwwTT^~~~~====eeeeeeeeeC^~',
      '~~^^^TTT^^~~~~~~===eeeeeeeee^^~',
      '~~~~^^^^~~~~~~~~~~=eeTeeeeee^^~',
      '~~~~~~~~~~~~~~~~~~~==eeeee==~~~',
      '~~~~~~~~~~~~~~~~~~~~~=====~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~'],
    legend: {
      e: { tile: 'grass2', zone: 'sunahama' },
      w: { tile: 'grass', zone: 'shiokaze' },
      H: { tile: 'i_town', event: { type: 'map', map: 'town', x: 13, y: 6 } },
      C: { tile: 'i_cave', event: { type: 'dungeon', id: 'bunsuu' } },
      F: { tile: 'i_forest', event: { type: 'dungeon', id: 'baisuu' } },
      G: { tile: 'i_tower', event: { type: 'dungeon', id: 'plusminus' } },
      J: { tile: 'i_shinden', event: { type: 'dungeon', id: 'nekko' } },
      Z: { tile: 'i_toudai', tileWhen: { flag: 'boss:hifumin', tile: 'i_toudai_on' }, event: { type: 'dungeon', id: 'toudai' } },
      /* 船: 部品が 4つ そろうと 出る(needOf の ダンジョンと 同じ 条件) */
      A: { tile: 'ship', event: { type: 'map', map: 'world', x: 13, y: 3, needOf: 'toudai', text: '船は ゆっくり 岸を はなれた。もやの 向こうに、灯台の 島が 見えてきた。' } },
      B: { tile: 'ship', event: { type: 'map', map: 'world', x: 15, y: 7 } },
      q: { tile: 'sign', solid: true, event: { type: 'sign', text: '【船着き場】ここから 灯台の 島へ 渡れます。船の 部品が 4つ そろうと、船が 出ます。' } },
      u: { tile: 'sign', solid: true, event: { type: 'sign', text: '【しおかぜの草原】整数の 計算と、小数点の 位置に 注目。' } },
      s: { tile: 'sign', solid: true, event: { type: 'sign', text: '【すなはまの草原】小数点の 動きと、分数の 約分に 注目。' } }
    }
  }
};
/* unit は 洞窟に 入る前に 出る 看板の 文(エンジンが「【ぶんすうの洞窟】」と「目安レベル」を 付ける) */
const dungeons = {
  baisuu: { name: 'ばいすうの森', unit: '約数と 倍数に 注目。暗算で 進めます。', level: 2, theme: 'forest', boss: 'koubaisuke',
    floors: [{ enemies: ['batta'] }, { enemies: ['kinoko', 'minomushi'], sign: '【2階】ここからは 素数に 注目。' }],
    bossSign: '【この先 森の頭領の 広場】体力を 回復してから 進もう。' },
  bunsuu: { name: 'ぶんすうの洞窟', unit: '分母に 注目。暗算で 進めます。', level: 3, theme: 'cave', boss: 'tsuubunta',
    floors: [{ enemies: ['dangomushi', 'tokage'] }, { enemies: ['kame', 'tokage'], sign: '【2階】ここからは わり算。後ろの 分数に 注目。' }],
    bossSign: '【この先 石工の 仕事場】体力を 回復してから 進もう。' },
  plusminus: { name: 'プラスマイナスの塔', unit: '符号に 注目。暗算で 進めます。', level: 8, theme: 'tower', boss: 'fugouna',
    floors: [{ enemies: ['suzume', 'kakkou', 'yamori'] }, { enemies: ['suzume', 'yamori'], sign: '【2階】かっこの ある・なしに 注目。' }],
    bossSign: '【この先 女主人の 間】体力を 回復してから 進もう。' },
  nekko: { name: 'ねっこの神殿', unit: '√に 注目。ここは 暗算で だいじょうぶ。', level: 12, theme: 'shinden', boss: 'rootzaemon',
    floors: [{ enemies: ['tonbo', 'hebi'] }, { enemies: ['hebi', 'tatsumuri'], sign: '【2階】√の 前の 数と、分母の √に 注目。' }],
    bossSign: '【この先 庭師の 庭】体力を 回復してから 進もう。' },
  toudai: { name: 'もやの灯台', unit: '道中は 暗算で。灯台守の 問題には、計算用紙を 使おう。', level: 18, theme: 'toudai', boss: 'hifumin',
    need: ['boss:koubaisuke', 'boss:tsuubunta', 'boss:fugouna', 'boss:rootzaemon'],
    needText: '船の 部品は、あと {k}こ。森、洞窟、塔、神殿の ボスに 勝つと、1つずつ そろうよ。',
    openText: '船の 部品が 4つ そろった! 町の 北の 船着き場から、灯台の 島へ 渡れるよ。',
    floors: [{ enemies: ['moya_batta', 'moya_kakkou'] },
      { enemies: ['moya_kame', 'moya_hebi'], sign: '【2階】ここからは 分数の わり算と √。逆数と、√の 中の 数に 注目。' },
      { enemies: ['moya_batta', 'moya_kakkou', 'moya_kame', 'moya_hebi'], sign: '【3階】森、洞窟、塔、神殿の 問題が まじって 出ます。何を 聞かれているかに 注目。' }],
    bossSign: '【この先 灯台守の 部屋】計算用紙を 用意して、体力も 回復しよう。' }
};

/* ==================== 曲・朝の海の 色 ==================== */
/* はじまりの大地 ① 数の浜の 曲(自作。2026-12-25 先生が 決めた)
   コースの M.registerCourse に music: MUSIC として わたす。lead メロディー・chord 伴奏・bass 低い 音・drum 太鼓(2026-12-29 アレンジ)。音符は 名前:長さ(8分音符 いくつ分)。-:2 は 休み。A+B は 同時に 鳴らす。 */
const MUSIC = {
  /* 町「あさなぎの町」 ゆれる舟のような、ゆったりした曲 */
  town: { tempo: 114,
    lead: 'D5:3 B4:3 A4:2 B4:1 A4:3 G4:3 B4:3 F#4:5 -:1 E4:2 G4:1 C5:3 B4:2 A4:1 G4:3 A4:3 C5:2 B4:1 A4:5 -:1 D5:3 B4:3 A4:2 B4:1 D5:3 E5:3 D5:2 B4:1 D5:5 -:1 C5:2 B4:1 A4:2 G4:1 F#4:3 A4:3 G4:3 B4:3 G4:5 -:1',
    chord: '-:2 G3+B3:1 -:2 B3+D4:1 -:2 F#3+A3:1 -:2 A3+D4:1 -:2 G3+B3:1 -:2 B3+E4:1 -:2 F#3+B3:1 -:1 B3:1 D4:1 -:2 G3+C4:1 -:2 C4+E4:1 -:2 G3+B3:1 -:2 B3+D4:1 -:2 A3+C4:1 -:2 A3+E4:1 -:2 F#3+A3:1 -:1 A3:1 D4:1 -:1 G3:1 B3:1 -:1 B3:1 D4:1 -:1 F#3:1 A3:1 -:1 A3:1 D4:1 -:1 G3:1 B3:1 -:1 B3:1 E4:1 -:1 F#3:1 B3:1 -:1 D4:1 F#4:1 -:2 G3+E4:1 -:2 C4+E4:1 -:2 F#3+A3:1 -:2 A3+D4:1 -:2 G3+B3:1 -:2 B3+D4:1 -:2 B3+D4:1 -:1 D4:1 G4:1',
    bass: 'G2:3 D3:3 D3:3 A2:3 E2:3 B2:3 B2:3 F#2:3 C3:3 G2:3 G2:3 D3:3 A2:3 E3:3 D3:3 F#2:3 G2:3 D3:3 D3:3 A2:3 E3:3 B2:3 B2:3 F#3:3 C3:2 -:1 E3:3 D3:3 A2:3 G2:3 D3:3 G2:3 D3:3',
    drum: '' },
  /* 草原「貝がらの道」 3拍子の、のんびりした曲 */
  field: { tempo: 138,
    lead: 'C5:2 A4:2 F4:2 G4:4 E4:2 F4:2 A4:2 D5:2 C5:6 D5:3 C5:1 Bb4:2 A4:2 C5:2 F4:2 G4:2 Bb4:2 D5:2 C5:5 -:1 F5:3 E5:1 C5:2 G4:2 C5:2 E5:2 F5:2 D5:2 A4:2 C5:6 Bb4:2 D5:2 F5:2 E5:2 D5:1 C5:1 G4:2 F4:2 A4:2 C5:2 F5:5 -:1',
    chord: '-:2 A3+C4:1 -:1 A3+C4:1 -:1 -:2 G3+C4:1 -:1 G3+C4:1 -:1 -:2 A3+D4:1 -:1 A3+D4:1 -:1 -:2 A3+C4:1 A3+C4:1 C4+E4:1 -:1 -:2 A#3+D4:1 -:1 A#3+D4:1 -:1 -:2 A3+C4:1 -:1 A3+C4:1 -:1 -:2 G3+A#3:1 -:1 A#3+D4:1 -:1 -:2 G3+C4:1 G3+C4:1 C4+E4:1 G4:1 -:2 A3+C4:1 -:1 C4+F4:1 -:1 -:2 C4+E4:1 -:1 C4+E4:1 -:1 -:2 A3+D4:1 -:1 A3+F4:1 -:1 -:1 A3:1 C4:1 E4:1 C4:1 A3:1 -:2 A#3+D4:1 -:1 D4+F4:1 -:1 -:2 G3+E4:1 -:1 G3+E4:1 -:1 -:2 A3+C4:1 -:1 A3+C4:1 -:1 -:2 A3+C4:1 A3+C4:1 C4+F4:1 A4:1',
    bass: 'F2:4 C3:2 C3:4 G2:2 D3:4 A2:2 A2:4 E2:2 A#2:4 F2:2 F2:4 A2:2 G2:4 D3:2 C3:4 G2:2 F2:3 C3:3 C3:4 G2:2 D3:4 A2:2 A2:4 E3:2 A#2:4 F2:2 C3:4 E3:2 F2:4 C3:2 F2:4 C3:2',
    drum: 'K:4 M:2 K:4 M:1 M:1 K:4 M:2 K:4 M:1 M:1 K:4 M:2 K:4 M:1 M:1 K:4 M:2 K:4 M:1 M:1 K:4 M:2 K:4 M:1 M:1 K:4 M:2 K:4 M:1 M:1 K:4 M:2 K:4 M:1 M:1 K:4 M:2 K:4 M:1 M:1' },
  /* 洞窟「しずくの洞窟」 水のしずくのような、静かな曲 */
  dungeon: { tempo: 94,
    lead: 'E4:1 -:1 B4:2 G4:1 -:1 F#4:2 E4:2 D4:2 E4:3 -:1 C4:1 -:1 G4:2 E4:1 -:1 G4:2 F#4:2 A4:2 F#4:3 -:1 E4:1 -:1 B4:2 G4:1 -:1 B4:2 G4:2 B4:2 D5:3 -:1 C#5:2 A4:2 E4:2 A4:2 B4:6 -:2 C5:2 B4:1 G4:1 E4:4 D5:2 C5:1 A4:1 F#4:4 G4:2 F#4:2 E4:2 D4:2 E4:6 -:2',
    chord: '-:1 B3:1 -:3 B3:1 -:2 -:5 B3:1 -:1 B3:1 -:1 G3:1 -:3 C4:1 -:2 -:3 A3:1 -:1 A3:1 -:1 D4:1 -:1 B3:1 -:3 B3+E4:1 -:2 -:3 B3+D4:1 -:3 D4:1 -:1 A3:1 -:1 C#4:1 -:1 A3:1 -:2 -:2 F#3+B3:1 D4:1 -:2 F#4:1 D4:1 -:1 G3:1 -:3 G3:1 C4:1 -:1 -:1 A3:1 -:3 A3:1 D4:1 -:1 -:1 B3:1 -:3 G3:1 -:2 -:2 B3:1 -:3 G3:1 B3:1',
    bass: 'E2:4 B2:4 E2:4 G2:4 C3:4 G2:4 D3:4 A2:4 E2:4 B2:4 G2:4 D3:4 A2:4 C#3:4 B2:4 F#2:4 C3:2 -:2 G2:4 D3:4 A2:4 E2:4 B2:4 E2:4 B2:4',
    drum: '' },
  /* 戦闘「しぶきをあげて」 速いけれど、こわくない曲 */
  battle: { tempo: 160,
    lead: 'A4:1 C5:1 E5:2 D5:1 C5:1 A4:2 E4:1 A4:1 C5:2 B4:1 A4:1 E4:2 G4:1 B4:1 D5:2 C5:1 B4:1 G4:2 D5:1 D5:1 B4:1 G4:1 A4:2 B4:2 A4:1 C5:1 F5:2 E5:1 D5:1 C5:2 F4:1 A4:1 C5:2 A4:2 F4:2 B4:1 C5:1 D5:2 E5:2 D5:2 E5:2 D5:1 B4:1 G#4:4 A4:1 E5:1 E5:2 D5:1 C5:1 A4:2 G4:1 E5:1 E5:2 D5:1 C5:1 G4:2 F#4:1 A4:1 D5:2 E5:1 F#5:1 D5:2 E5:2 B4:2 G#4:2 B4:2',
    chord: 'A3+C4:1 -:2 C4+E4:1 -:1 A3+C4:1 C4+E4:1 -:1 A3+C4:1 -:2 C4+E4:1 -:1 A3+C4:1 A3+C4:1 -:1 G3+B3:1 -:2 B3+D4:1 -:1 G3+B3:1 B3+D4:1 -:1 B3+D4:1 -:2 G3+B3:1 -:1 B3+D4:1 B3+D4:1 -:1 A3+C4:1 -:2 C4+F4:1 -:1 A3+C4:1 C4+F4:1 -:1 A3+C4:1 -:2 C4+F4:1 -:1 A3+C4:1 A3+C4:1 -:1 B3+D4:1 -:2 D4+G4:1 -:1 B3+D4:1 D4+G4:1 -:1 B3+E4:1 -:2 B3+E4:1 -:1 B3+E4:1 B3+E4:1 E4:1 -:1 A3+C4:1 -:1 C4+E4:1 -:1 A3+C4:1 -:1 C4+E4:1 -:1 G3+C4:1 -:1 C4+E4:1 -:1 G3+C4:1 -:1 C4+E4:1 -:1 F#3+A3:1 -:1 A3+D4:1 -:1 A3+D4:1 -:1 D4+F#4:1 -:1 B3+E4:1 -:1 B3+E4:1 -:1 B3+E4:1 G#3+B3:1 E4:1',
    bass: 'A2:2 -:1 A2:1 A2:2 E2:2 A2:2 -:1 A2:1 A2:2 C3:2 G2:2 -:1 G2:1 G2:2 D3:2 G2:2 -:1 G2:1 G2:2 D3:2 F2:2 -:1 F2:1 C3:2 F2:2 F2:2 -:1 F2:1 C3:2 A2:2 G2:2 -:1 G2:1 G2:2 B2:2 E2:2 -:1 E2:1 B2:2 E2:2 A2:2 E3:2 A2:2 E3:2 C3:2 G2:2 C3:2 E3:2 D3:2 A2:2 D3:2 F#2:2 E2:2 B2:2 E2:2 G#2:2',
    drum: 'K:2 M:1 K:1 K:2 M:2 K:2 M:1 K:1 K:1 K:1 M:2 K:2 M:1 K:1 K:2 M:2 K:2 M:1 K:1 K:1 K:1 M:2 K:2 M:1 K:1 K:2 M:2 K:2 M:1 K:1 K:1 K:1 M:2 K:2 M:1 K:1 K:2 M:2 K:2 K:2 K:1 K:1 K:1 K:1 K+M:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:1 K:1 M:2' },
  /* ボス「石工の足音」 どっしりした、行進のような曲 */
  boss: { tempo: 138,
    lead: 'C4:2 C4:1 Eb4:1 G4:3 F4:1 Eb4:2 D4:1 Eb4:1 C4:4 Ab4:2 G4:1 Ab4:1 C5:3 Bb4:1 Bb4:2 F4:2 D4:4 C5:2 C5:1 D5:1 Eb5:3 D5:1 C5:2 Ab4:2 F4:4 G4:1 B4:1 D5:2 F5:2 D5:2 B4:2 G4:2 D4:4 Eb5:2 C5:2 Ab4:2 Eb5:2 D5:2 Bb4:2 F4:2 D5:2 Eb5:1 D5:1 C5:2 G4:2 Eb4:2 D5:2 B4:2 G4:4',
    chord: '-:2 D#3+G3:1 -:3 G3+C4:1 -:1 -:2 G3:1 -:3 D#3+G3:1 D#3+G3:1 -:3 G#3+C4:1 -:2 G#3+D#4:1 -:1 -:2 A#3+D4:1 -:3 F3+A#3:1 F3+A#3:1 -:2 G3+C4:1 -:3 C4+D#4:1 -:1 -:2 G#3+C4:1 -:3 G#3+C4:1 C4:1 -:2 G3+B3:1 -:3 B3+D4:1 B3+D4:1 -:2 G3+B3:1 -:2 G3:1 B3:2 -:1 C4+D#4:1 -:1 C4+D#4:1 -:1 G#3+C4:1 -:1 C4+D#4:1 -:1 A#3+D4:1 -:1 A#3+D4:1 -:1 A#3+D4:1 -:1 A#3+F4:1 -:1 G3+C4:1 -:1 G3+C4:1 -:1 C4+D#4:1 -:1 G3+C4:1 -:1 B3+D4:1 -:1 B3+D4:1 -:1 G3:1 B3:1 D4:1',
    bass: 'C3:2 -:2 G2:2 -:2 C3:2 -:2 C3:2 G2:2 G#2:2 -:2 D#3:2 -:2 A#2:2 -:2 F2:2 A#2:2 C3:2 -:2 G2:2 -:2 F2:2 -:2 C3:2 F2:2 G2:2 -:2 D3:2 -:2 G2:2 -:2 G2:2 G2:2 G#2:2 D#3:2 G#2:2 D#3:2 A#2:2 F2:2 A#2:2 F2:2 C3:2 G2:2 C3:2 D#3:2 G2:2 D3:2 G2:2 B2:2',
    drum: 'K:2 M:2 K:2 M:2 K:2 M:1 M:1 K:2 K:1 K:1 K:2 M:2 K:2 M:2 K:2 M:1 M:1 K:2 K:1 K:1 K:2 M:2 K:2 M:2 K:2 M:1 M:1 K:2 K:1 K:1 K:2 M:2 K:2 M:2 K:2 K:2 K:1 K:1 K:1 K:1 K+M:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 K:1 K:1' },
  /* はじまりのムービー「夜明けの浜」(自作) コースの MUSIC に 足す */
  movie: { tempo: 104,
    lead: 'F#4:4 A4:2 B4:5 -:1 D5:2 C#5:1 B4:3 G4:4 -:2 B4:1 C#5:1 D5:1 B4:3 C#5:1 D5:1 E5:1 C#5:3 F#5:3 E5:1 D5:2 D5:6',
    chord: '-:6 -:3 G3+B3:1 D4:2 -:3 F#3+B3:1 -:1 D4:1 -:2 G3+B3:1 -:1 B3:1 E4:1 -:2 B3+D4:1 -:1 G3:1 B3:1 -:2 A3+E4:1 -:1 A3:1 C#4:1 -:1 F#3:1 A3:1 D4:1 -:1 F#4:1 -:1 F#3:1 A3:1 D4:1 F#4:1 A4:1',
    bass: 'D3:3 A2:3 G2:3 D3:3 B2:3 F#2:3 E2:3 B2:3 G2:3 D3:3 A2:3 E3:3 D3:3 A2:3 D3:6',
    drum: '' }
};

/* はじまりの ムービー(文は intro の 1つ目〜3つ目)。sky は 夜 → 朝の 4つ、sea は 海と 波、sand は 砂と ぬれた砂 */
const opening = { place: 'sea', sky: ['#0c0c28', '#402c70', '#f0a888', '#a8dcfc'], sun: '#f8d820', sea: ['#2c7cd0', '#58b8ec'], sand: ['#f0d090', '#d0a860'], mist: '#e8ecf4' };
/* おしまい: ヒフミンに はじめて 勝った あと。夜明けの 海で、灯台に 明かりが ともり、もやが 晴れる(色は opening と 同じ) */
const ending = { boss: 'hifumin', place: 'sea', bgm: 'movie', text: '灯台に 明かりが ともり、浜の もやが 晴れた。' };
/* 草原の 戦闘の 背景: 上から [色, 高さ](合わせて 112)。朝の 空 → 海 → 波うちぎわ → 砂浜 */
const asa = [['#7cc4f4', 26], ['#a8dcfc', 18], ['#fce4c0', 10], ['#2c7cd0', 10], ['#3c98e0', 8], ['#58b8ec', 5], ['#fcfcfc', 2], ['#d0a860', 3], ['#f0d090', 11], ['#e4c480', 1], ['#f0d090', 18]];

/* しおかぜの草原の 戦闘の 背景: 朝の 空 → 遠くの 海 → 風に ゆれる 草 */
const shiokaze = [['#7cc4f4', 34], ['#a8dcfc', 18], ['#fce4c0', 8], ['#58b8ec', 6], ['#3c98e0', 4], ['#90d868', 10], ['#68c048', 1], ['#80cc58', 13], ['#58b03c', 1], ['#70c04c', 17]];
/* 神殿・灯台・船の 絵(16×16、左半分) */
const tiles = {
  i_shinden: { under: 'grass', mirror: true, rows: ['........', '......KK', '....KKWW', '..KKWWWW', '.KWWWWWW', '.KKKKKKK', '..KWGKWG', '..KWGKWG', '..KWGKWG', '..KWGKKK', '..KWGKKK', '..KWGKKK', '.KKKKKKK', '.KGGGGGG', '.KKKKKKK', '........'] },
  i_toudai: { under: 'grass', mirror: true, rows: ['.......K', '......KR', '.....KRR', '.....KKK', '.....KGG', '....KKKK', '.....KWW', '.....KWW', '.....KRR', '.....KRR', '....KWWW', '....KWWW', '....KRRR', '...KKKKK', '...KGGGG', '...KKKKK'] },
  /* 明かりの ついた 灯台(ヒフミンに 勝ったあと) */
  i_toudai_on: { under: 'grass', mirror: true, rows: ['.......K', '......KR', '...Y.KRR', '....YKKK', '.YY..KYW', '....KKKK', '...Y.KWW', '.....KWW', '.....KRR', '.....KRR', '....KWWW', '....KWWW', '....KRRR', '...KKKKK', '...KGGGG', '...KKKKK'] },
  ship: { under: 'water', mirror: true, rows: ['.......K', '.......K', '......KN', '.....KWN', '....KWWN', '...KWWWN', '..KWWWWN', '..KKKKKN', '.......N', 'KKKKKKKK', 'KNNNNNNN', '.KyyyyyN', '.KNNNNNN', '..KKKKKK', '........', '........'] }
};
const themes = {
  shinden: { id: 'shinden', floor: 'floor_forest', wall: 'wall_tower', swap: { G: 'W', g: 'G' }, bg: ['#a8dcfc', '#58a838', '#38781c'] },
  toudai: { id: 'toudai', floor: 'floor_tower', wall: 'wall_tower', swap: { G: 'W', g: 'C' }, bg: ['#8898b8', '#5868a0', '#404878'] }
};

M.registerCourse({
  id: 'hj-kazu',
  title: '数の浜',
  subtitle: 'はじまりの大地 ①\n小数・分数・負の数・√',
  noRepeat: true,                     // 同じ 問題を 2回 続けて 出さない
  furigana: true,                     // 漢字に ふりがなを 付ける(読みの 表は yomi.js)
  start: { map: 'town', x: 7, y: 8 },
  intro: ['世界の まん中に、はじまりの大地が ある。', 'いつからか うすい もやが かかり、道も 数字も 見えにくく なった。',
    '{n}は あさなぎの町を 出た。まちがえても、もう一度 いどめばいい。', 'まずは しおかぜの草原へ。(歩く:行きたい場所を タップ)'],
  opening: opening, ending: ending, music: MUSIC, otehon: otehon,
  oto: { kumi: 'umibe', vol: { town: 0.256, field: 0.207, dungeon: 0.218, battle: 0.176, boss: 0.211, movie: 0.253 } },      // 楽器の 組(親指ピアノ・小さな ギター・手の 太鼓・貝がら)と、曲ごとの 大きさ(node tests/oto.js hakaru で 測って 決めた)
  floorName: '{n}階',                 // 画面の 上の「B1F」を「1階」に
  levelCap: { base: 30, extended: 30, extendFlag: 'boss:hifumin' },      // 上限は まだ のびない。もやの灯台を 足すときに 決める
  zones: { sunahama: { enemies: ['kamome', 'yadokari', 'penguin'], bg: asa }, shiokaze: { enemies: ['kaeru', 'risu', 'ari'], bg: shiokaze } },
  tiles: tiles, themes: themes, heavy: ['hj-num-total'],
  maps: maps, dungeons: dungeons, enemies: enemies, otomo: otomo, sprites: sprites, types: types,
  /* 公式の巻物(道具屋で 買い、メニューの「どうぐ」から 読む)。並び順は 記録のことばに 入るので 足すときは 末尾に(5つまで) */
  scrolls: [
    { id: 'yakubun-tsuubun', name: '約分と通分の巻物', price: 300, lines: ['約分:分子と 分母を 同じ 数で わる', '通分:分母を そろえる。分子にも 同じ 数を かける', '例:{2/9} + {1/2} = {4/18} + {9/18} = {13/18}'] },
    { id: 'bunsuu-warizan', name: '分数のわり算の巻物', price: 300, lines: ['後ろの 分数を ひっくり返して、かけ算に 直す', '{a/b} ÷ {c/d} = {a/b} × {d/c}', '例:{1/9} ÷ {2/7} = {1/9} × {7/2} = {7/18}'] },
    { id: 'fugou', name: '符号の決まりの巻物', price: 300, lines: ['かけ算・わり算:同じ 符号なら +、ちがう 符号なら -', 'ひき算:-(-a) は +a に 直す', '累乗:(-a)^2 = a^2、-a^2 は a^2 に - を 付けた もの'] },
    { id: 'junjo', name: '計算の順序の巻物', price: 300, lines: ['はじめに、かっこの 中と 累乗', 'つぎに、かけ算と わり算', 'さいごに、たし算と ひき算'] },
    { id: 'root', name: '√の決まりの巻物', price: 300, lines: ['簡単に する:√{12} = 2√3(12 = 4 × 3。4 は 2 に なって 外へ)', 'かけ算:√2 × √3 = √6。たし算:2√3 + 4√3 = 6√3', '有理化:分母と 分子に 同じ √を かける。{2/√5} = {2√5/5}'] }],
  titles: {
    level: [{ lv: 1, name: 'はじめの一歩' }, { lv: 5, name: '貝がらひろい' }, { lv: 10, name: '波をよむ旅人' }, { lv: 15, name: '数の案内人' }, { lv: 20, name: '朝の海の達人' }],
    special: [{ id: 'bunsuu', name: '分母をそろえる手', cond: { boss: 'tsuubunta' } },
      { id: 'baisuu', name: '数をばらす人', cond: { boss: 'koubaisuke' } }, { id: 'plusminus', name: '0をこえた旅人', cond: { boss: 'fugouna' } },
      { id: 'nekko', name: '√をほどく人', cond: { boss: 'rootzaemon' } }, { id: 'toudai', name: '数の明かりをともす人', cond: { boss: 'hifumin' } }]
  }
});
})();
