/* ============================================================
 * コース: はじまりの大地 ③ 変化の川
 * 夕方の 川べり。くらべの草原・はやせの草原・ひれいの森・かたむきの洞窟・ほうぶつの塔・かたよりの神殿・もやの水門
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

/* はじまりの大地 ③ 変化の川  問題の型 その1（20回目）
   くらべの草原 6型と、はやせの草原 6型。どれも 草原なので level は 0、ザコ用、1手。
   U と pickUntil は、コースファイルの先頭に ある 前提。拡張子は .txt だが、中身は JavaScript。
   決まり … 答えは、いつも 正の 整数。小数や 分数の 答えは 出さない。追加の キーは なし。
             場面（s）を 先に R.pick で 選び、そのあとで 数を 選ぶ。かたよりを なくす ため。
             数の うしろの「人」や、1つだけの「分」は、読みが 変わるので 使わない。
   どの型も、問題は 自作。 */

/* ==================== くらべの草原 ==================== */

/* ---- くらべヒバリ ---- */
types['hj-ratio-simplify'] = {
  name: '比を簡単にする', level: 0,
  gen: function (R) {
    /* 場面 0：式だけ 1：リボンの 長さ 2：おりがみの まい数 3：水と シロップ。
       A : B = pk : qk。p と q は 1 より ほかに 同じ 数で われない 組。大きい 方が 前の ものと 後ろの ものは 半分ずつ */
    const s = R.pick([0, 0, 1, 2, 3]), up = R.chance(0.5);
    const C = [[1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [2, 5], [2, 7], [3, 4], [3, 5], [3, 7], [3, 8], [4, 5], [4, 7], [4, 9], [5, 6], [5, 7], [5, 8], [5, 9], [7, 8], [7, 9]];
    const v = pickUntil(function () { const c = R.pick(C); return [c[0], c[1], s === 3 ? R.pick([10, 20, 30, 50]) : R.pick([2, 3, 4, 5, 6, 8, 10])]; },
      function (v) { return v[1] * v[2] <= (s === 3 ? 250 : 60); }, [2, 3, s === 3 ? 50 : 4]);
    const p = up ? v[0] : v[1], q = up ? v[1] : v[0], k = v[2], A = p * k, B = q * k;
    /* 検算：大きい 方から 小さい 方を くり返し ひいて、両方を われる いちばん 大きい 数を さがす */
    let a = A, b = B; for (let i = 0; i < 99 && a !== b; i++) { if (a > b) a -= b; else b -= a; }
    const h = k === 20 ? 10 : k === 30 ? 10 : k === 50 ? 10 : k === 10 ? 5 : k % 2 === 0 && k > 2 ? 2 : 0;     /* とちゅうで 止まる ときに われる 数 */
    const M = [{ answers: [String(q), String(p)], tag: 'ratio-swap', msg: '前と 後ろの 順番を、問題と くらべて 見直そう' }];
    if (h) M.push({ answers: [String(A / h), String(B / h)], tag: 'ratio-half', msg: 'まだ 同じ 数で われないか 確かめよう' });
    M.push({ answers: [String(p), String(B)], tag: 'ratio-one-side', msg: '前も 後ろも、同じ 数で わったか 見直そう' });
    return {
      text: s === 0 ? 'つぎの 比を、いちばん 簡単な 整数の 比に せよ。'
        : s === 1 ? '赤い リボンが ' + A + 'cm、青い リボンが ' + B + 'cm ある。赤と 青の 長さの 比を、いちばん 簡単な 整数の 比で 表せ。'
          : s === 2 ? '白い おりがみが ' + A + 'まい、黒い おりがみが ' + B + 'まい ある。白と 黒の まい数の 比を、いちばん 簡単な 整数の 比で 表せ。'
            : '水 ' + A + 'mL と シロップ ' + B + 'mL を まぜる。水と シロップの 量の 比を、いちばん 簡単な 整数の 比で 表せ。',
      expr: s === 0 ? A + ' : ' + B : undefined, form: '□ : □', answers: [String(p), String(q)],
      num: [A / a, B / a],
      hint: A + ' と ' + B + ' の 両方を われる 数を さがす',
      explain: [A + ' も ' + B + ' も ' + k + ' で われる', A + ' ÷ ' + k + ' = ' + p + '、' + B + ' ÷ ' + k + ' = ' + q + ' なので、答えは ' + p + ' : ' + q],
      mistakes: U.mistakes([String(p), String(q)], M)
    };
  }
};

types['hj-ratio-blank'] = {
  name: '等しい比', level: 0,
  gen: function (R) {
    /* 場面 0：式だけ 1：ビーズの 数 2：酢と 油の 量 3：旗の たてと よこ。
       小さい 比 p : q と、k倍した 比 pk : qk。f は 聞く 場所（0：前 1：後ろ）。
       式だけの とき、big が true なら 大きい 方の 数を、false なら 小さい 方の 数を 聞く（k で わる） */
    const s = R.pick([0, 0, 0, 1, 2, 3]), f = R.pick([0, 1]), big = s !== 0 || R.chance(0.15);
    const v = pickUntil(function () { return [R.int(1, 9), R.int(1, 9), s === 2 ? R.pick([10, 20, 30]) : s === 3 ? 10 * R.int(1, 3) : R.int(2, 9)]; },
      function (v) {
        const x = Math.max(v[0], v[1]), y = Math.min(v[0], v[1]), g = [2, 3].some(function (d) { return x % d === 0 && y % d === 0; });
        const n = v[f], m = v[1 - f], ans = big ? n * v[2] : n, w = big ? n + m * v[2] - m : 0;
        return x !== y && !g && (y > 1 || x < 7) && x * v[2] <= (s === 2 ? 180 : s === 3 ? 180 : 72) && v[2] !== ans && w !== ans && w !== v[2] && (s !== 3 || v[0] < v[1]);
      }, [2, 3, s === 2 || s === 3 ? 20 : 4]);
    const p = v[0], q = v[1], k = v[2], P = p * k, Q = q * k, n = f === 0 ? p : q, m = f === 0 ? q : p, ans = big ? n * k : n;
    const L = p + ' : ' + q, G = big ? (f === 0 ? 'x : ' + Q : P + ' : x') : P + ' : ' + Q, S = f === 0 ? 'x : ' + q : p + ' : x';
    const U1 = ['', 'こ', 'mL', 'cm'][s];
    const M = [{ answers: [String(k)], tag: 'ratio-times', msg: '何倍かを 求めた あと、もう 1つ する ことが 残っていないか 見直そう' }];
    if (big) M.push({ answers: [String(n + m * k - m)], tag: 'ratio-add', msg: '同じ 数を 足すのか、同じ 数を かけるのかを 見直そう' });
    return {
      text: s === 0 ? '2つの 比が 等しく なるように、x の 値を 求めよ。'
        : s === 1 ? '赤い ビーズと 青い ビーズを、' + L + ' の 比で 使う。' + (f === 0 ? '青を ' + Q + 'こ 使うと、赤は 何こか。' : '赤を ' + P + 'こ 使うと、青は 何こか。')
          : s === 2 ? '酢と 油を、' + L + ' の 比で まぜる。' + (f === 0 ? '油が ' + Q + 'mL の とき、酢は 何mL か。' : '酢が ' + P + 'mL の とき、油は 何mL か。')
            : 'たてと よこの 比が ' + L + ' の 旗を 作る。' + (f === 0 ? 'よこが ' + Q + 'cm の とき、たては 何cm か。' : 'たてが ' + P + 'cm の とき、よこは 何cm か。'),
      expr: s === 0 ? (big ? L + ' = ' + G : G + ' = ' + S) : undefined, form: s === 0 ? 'x = □' : '□ ' + U1, answers: [String(ans)],
      /* 検算：外どうし、内どうしを かけた 数が 等しく なる ことから 求める */
      num: [big ? (f === 0 ? p * Q / q : q * P / p) : (f === 0 ? P * q / Q : Q * p / P)],
      hint: '分かって いる 方の 数が、' + (big ? '何倍に なったか' : 'いくつで わられたか') + 'を 見る',
      explain: big ? [m + ' が ' + m * k + ' に なったので ' + k + '倍', n + ' も ' + k + '倍して ' + n + ' × ' + k + ' = ' + ans + ' なので、答えは ' + ans + (U1 && ' ' + U1)]
        : [m * k + ' が ' + m + ' に なったので ' + k + ' で わった', n * k + ' も ' + k + ' で わって ' + n * k + ' ÷ ' + k + ' = ' + ans + ' なので、答えは ' + ans],
      mistakes: U.mistakes([String(ans)], M)
    };
  }
};

/* ---- ひゃくぶんビーバー ---- */
types['hj-pct-ten'] = {
  name: '10%をもとにして求める', level: 0,
  gen: function (R) {
    /* 場面 0：お金 1：米の 重さ 2：本の ページ 3：水の 量。t = 10% の 大きさ、n = 10% の 何倍か */
    const s = R.pick([0, 1, 2, 3]);
    const v = pickUntil(function () { return [s === 0 ? R.pick([20, 30, 40, 50, 60, 70, 80, 90, 120, 150]) : s === 2 ? R.pick([8, 9, 12, 15, 16, 20, 25, 30]) : R.pick([20, 30, 40, 50, 60, 70, 80]), R.int(2, 9)]; },
      function (v) { return v[0] * v[1] !== v[0] + 10 * v[1] && v[0] * (10 - v[1]) !== v[0] + 10 * v[1] && (v[0] % 10 === 0 || v[1] < 6) && !(v[0] === 20 && v[1] === 3); }, [40, 6]);
    const t = v[0], n = v[1], T = 10 * t, ans = String(t * n), u = ['円', 'g', 'ページ', 'mL'][s], q = ['何円か。', '何g か。', '何ページか。', '何mL か。'][s];
    const M = [{ answers: [String(t + 10 * n)], tag: 'pct-as-amount', msg: '% の 数を、そのまま 足していないか 見直そう' }];
    if (n !== 5) M.push({ answers: [String(t * (10 - n))], tag: 'pct-rest', msg: '聞かれて いるのは どちらの ぶんかを、見直そう' });
    return {
      text: ['貯金 ' + T + '円の 10% は ' + t + '円。では、', '米 ' + T + 'g の 10% は ' + t + 'g。では、', T + 'ページの 本の 10% は ' + t + 'ページ。では、', '水 ' + T + 'mL の 10% は ' + t + 'mL。では、'][s] + 10 * n + '% は ' + q,
      form: '□ ' + u, answers: [ans],
      num: [T - T * (100 - 10 * n) / 100],     /* 検算：全体から 残りの % の 分を ひく */
      hint: 10 * n + '% は、10% が いくつ分かを 考える',
      explain: [10 * n + '% は 10% の ' + n + '倍', t + ' × ' + n + ' = ' + ans + ' なので、答えは ' + ans + ' ' + u],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* ---- わりびきナマズ ---- */
types['hj-pct-off'] = {
  name: '割引・割増はもとの何%か', level: 0,
  gen: function (R) {
    /* 引き（へる）と 増し（ふえる）を 半分ずつ。それぞれ 場面は 3つ */
    const off = R.chance(0.5), s = R.pick([0, 1, 2]);
    const p = off ? R.pick([5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 60, 70, 80]) : R.pick([5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 60, 70]), ans = off ? 100 - p : 100 + p;
    const text = off ? ['定価の ' + p + '%引きで 売る。売る 値段は、定価の 何% か。', '水そうの 水を ' + p + '% ぬいた。残りの 水は、はじめの 何% か。', '本を 全体の ' + p + '% まで 読んだ。まだ 読んで いない ぶんは、全体の 何% か。'][s]
      : ['おかしの 重さを、いつもの ' + p + '%増しに した。新しい 重さは、いつもの 何% か。', '畑の 広さを ' + p + '% ふやした。新しい 広さは、もとの 何% か。', '電気代が、先月より ' + p + '% ふえた。今月の 電気代は、先月の 何% か。'][s];
    const o = off ? ['定価', 'はじめの 水', '全体'][s] : ['いつもの 重さ', 'もとの 広さ', '先月の 電気代'][s];
    return {
      text: text, form: '□ %', answers: [String(ans)],
      num: [(off ? 1000 - 10 * p : 1000 + 10 * p) / 10],     /* 検算：もとを 1000 と して 計算し、100 あたりに 直す */
      hint: 'もとの 大きさを 100% と 考える',
      explain: [o + 'を 100% と すると、' + p + '% ' + (off ? 'へる' : 'ふえる'), '100 ' + (off ? '-' : '+') + ' ' + p + ' = ' + ans + ' なので、答えは ' + ans + ' %'],
      mistakes: U.mistakes([String(ans)], [
        { answers: [String(p)], tag: 'pct-change-only', msg: '変わった ぶんだけを 答えていないか 見直そう' },
        { answers: [String(200 - ans)], tag: 'pct-off-on', msg: 'もとより ふえるのか、へるのかを 見直そう' }])
    };
  }
};

types['hj-pct-rate'] = {
  name: '何%にあたるか', level: 0,
  gen: function (R) {
    /* 場面 0：お金 1：シュートの 数 2：ひもの 長さ 3：とれた いもの 数（ふえた ときも ある）。
       B を d こに 分けた n こ分が A。答えは 100 ÷ d × n（%）。10、20、25、50、75% を 多く 出す。
       100% を こえる ものは、場面 0、2、3 だけで 出す */
    const s = R.pick([0, 1, 2, 3]);
    const w = R.pick([[10, 1], [10, 1], [5, 1], [5, 1], [4, 1], [4, 1], [2, 1], [4, 3], [4, 3], [5, 2], [5, 3], [5, 4], [10, 3], s === 1 ? [5, 2] : [2, 3], s === 1 ? [10, 7] : [5, 6], s === 1 ? [4, 1] : [4, 5]]), d = w[0], n = w[1], ans = 100 / d * n;
    const v = pickUntil(function () { return s === 0 ? 10 * d * R.int(2, 12) : s === 1 ? d * R.int(2, 8) : s === 2 ? d * R.int(3, 20) : 10 * R.int(2, 12); },
      function (B) {
        const A = B / d * n, r = 100 - ans, z = B * 100 / A;
        return B % d === 0 && B !== 100 && B <= (s === 1 ? 40 : s === 0 ? 600 : 120) && A !== ans && A !== r && Math.abs(B - A) !== ans && z !== A && !(A === 50 && B === 200);
      }, s === 1 ? (d === 5 ? 15 : d === 4 ? 12 : d === 10 ? 20 : 8) : s === 0 ? (d === 2 ? 120 : 60 * d) : s === 2 ? (d === 10 ? 60 : 3 * d) : 60);
    const B = v, A = B / d * n, u = 100 / d, z = B * 100 / A, M = [];
    M.push({ answers: [String(A)], tag: 'pct-raw', msg: '数を そのまま % に していないか 見直そう' });
    if (ans < 100 && ans !== 50) M.push({ answers: [String(100 - ans)], tag: 'pct-rest', msg: '残りの 方の % を 答えていないか 見直そう' });
    if (Math.round(z) === z && z !== ans && z !== 100 - ans) M.push({ answers: [String(z)], tag: 'pct-swap', msg: 'どちらの 数を 100% と するのかを 見直そう' });
    return {
      text: [A + '円は、' + B + '円の 何% か。', B + '回 シュートを して、' + A + '回 入った。入った 回数は、シュートした 回数の 何% か。', A + 'cm の ひもは、' + B + 'cm の ひもの 何% の 長さか。', 'いもが 去年は ' + B + 'こ、今年は ' + A + 'こ とれた。今年の 数は、去年の 数の 何% か。'][s],
      form: '□ %', answers: [String(ans)],
      num: [A * 100 / B],
      hint: B + ' を 100% と 考えて、' + A + ' を、その 半分や、4つに 分けた 1つ分などと くらべる',
      explain: [B + ' を ' + d + 'つに 分けると、1つ分は ' + B + ' ÷ ' + d + ' = ' + B / d + ' で ' + u + '%', A + ' は ' + (n === 1 ? 'ちょうど 1つ分なので、答えは ' : 'その ' + n + 'つ分で、' + u + ' × ' + n + ' = ' + ans + ' なので、答えは ') + ans + ' %'].map(function (t) { return t.replace('10つに', '10こに'); }),
      mistakes: U.mistakes([String(ans)], M)
    };
  }
};

types['hj-pct-base'] = {
  name: 'もとの量を求める', level: 0,
  gen: function (R) {
    /* 場面 0：ある 数 1：使った お金 2：読んだ ページ 3：入れた 水。
       先に c% 分（10% か 20% か 25% か 50%）の 大きさ e を 求めて、m倍すると 100%。
       a = q% に あたる 大きさ = e × j */
    const s = R.pick([0, 1, 2, 3]);
    const w = R.pick([[10, 1], [10, 1], [20, 1], [20, 1], [20, 1], [25, 1], [25, 1], [50, 1], [10, 3], [10, 3], [10, 4], [10, 6], [10, 7], [10, 8], [10, 9]]), c = w[0], j = w[1], q = c * j, m = 100 / c;
    const e = pickUntil(function () { return s === 1 ? 10 * R.int(4, 40) : s === 2 ? R.int(8, 60) : s === 3 ? R.int(2, 30) : R.int(3, 60); },
      function (e) { const b = e * m, a = e * j, k = a * q / 100; return b <= (s === 1 ? 2000 : s === 2 ? 300 : s === 3 ? 200 : 500) && (j > 1 ? e <= 12 || e % 10 === 0 && e <= 120 || e % 50 === 0 : e <= 25 || e % 10 === 0) && a !== q && !(q === 20 && a === 60) && k !== b - a; }, s === 1 ? 100 : 12);
    const a = e * j, b = e * m, k = a * q / 100, u = ['', '円', 'ページ', 'L'][s], M = [];
    if (Math.round(k) === k) M.push({ answers: [String(k)], tag: 'pct-base-swap', msg: '求めるのは、もとの 大きさか、その 一部かを 見直そう' });
    if (q !== 50) M.push({ answers: [String(b - a)], tag: 'pct-rest', msg: '残りの ぶんだけを 答えていないか 見直そう' });
    if (q !== 10) M.push({ answers: [String(a * 10)], tag: 'pct-base-ten', msg: '10倍して よいのは、何% の ときかを 考えよう' });
    return {
      text: ['ある 数の ' + q + '% が ' + a + '。ある 数を 求めよ。', '持って いた お金の ' + q + '% を 使った。使ったのは ' + a + '円。はじめに 何円 持って いたか。', '本を 全体の ' + q + '% 読んだ。読んだのは ' + a + 'ページ。この 本は 全部で 何ページか。', '水そうに 水を ' + a + 'L 入れると、全体の ' + q + '% に なった。いっぱいに すると 何L か。'][s],
      form: s === 0 ? '□' : '□ ' + u, answers: [String(b)],
      num: [a * 100 / q],
      hint: j === 1 ? q + '% が いくつ分で 100% に なるかを 考える' : 'まず、10% が いくつに なるかを 考える',
      explain: j === 1 ? [q + '% の ' + m + '倍で 100%', a + ' × ' + m + ' = ' + b + ' なので、答えは ' + b + (u && ' ' + u)] : ['10% は ' + a + ' ÷ ' + j + ' = ' + e, '100% は その 10倍で ' + e + ' × 10 = ' + b + ' なので、答えは ' + b + (u && ' ' + u)],
      mistakes: U.mistakes([String(b)], M)
    };
  }
};

/* ==================== はやせの草原 ==================== */

/* ---- はやさハヤブサ ---- 道のり、速さ、時間の 3型は、同じ 場面の 表を 使う。
   1行 = [だれが, どうする, 速さの 言葉, 長さの 単位, 時間の 単位, 速さ, 時間] */
types['hj-speed-dist'] = {
  name: '速さから道のり', level: 0,
  gen: function (R) {
    const Z = R.pick([['車', '走る', '時速', 'km', '時間', [30, 40, 50, 60, 80], [2, 3, 4, 5, 6]], ['電車', '走る', '時速', 'km', '時間', [60, 70, 80, 90, 100], [2, 3, 4, 5]], ['自転車', '走る', '分速', 'm', '分間', [200, 250, 300], [2, 3, 4, 5, 6, 8]],
      ['人', '歩く', '分速', 'm', '分間', [60, 70, 80], [4, 5, 6, 7, 8, 9]], ['犬', '走る', '秒速', 'm', '秒間', [6, 7, 8, 9], [3, 4, 5, 6, 7, 8, 9]], ['ツバメ', '飛ぶ', '秒速', 'm', '秒間', [12, 15, 20], [3, 4, 5, 6, 8]]]);
    const v = pickUntil(function () { return [R.pick(Z[5]), R.pick(Z[6])]; }, function (v) { return v[0] !== v[1] && !(v[0] === 40 && v[1] === 3); }, [Z[5][0], Z[6][1]]);
    const a = v[0], t = v[1], ans = a * t;
    let d = 0; for (let i = 0; i < t; i++) d += a;     /* 検算：1つ分ずつ 足して いく */
    return {
      text: Z[0] + 'が ' + Z[2] + ' ' + a + Z[3] + ' で ' + t + Z[4] + ' ' + Z[1] + '。進む 道のりは 何' + Z[3] + ' か。', form: '□ ' + Z[3], answers: [String(ans)],
      num: [d],
      hint: Z[2] + ' ' + a + Z[3] + ' は、1' + Z[4] + 'に ' + a + Z[3] + ' 進む 速さ',
      explain: ['1' + Z[4] + 'に ' + a + Z[3] + ' 進む', t + Z[4] + 'では ' + a + ' × ' + t + ' = ' + ans + ' なので、答えは ' + ans + ' ' + Z[3]],
      mistakes: U.mistakes([String(ans)], [{ answers: [String(a + t)], tag: 'speed-add', msg: '1' + Z[4] + 'ごとに 進む 道のりを、いくつ分 考えるか 見直そう' }]
        .concat(a % t === 0 && a / t !== ans && a / t !== a + t ? [{ answers: [String(a / t)], tag: 'speed-div', msg: '長い 時間 進むと、道のりは ふえるか へるかを 考えよう' }] : []))
    };
  }
};

types['hj-speed-speed'] = {
  name: '道のりと時間から速さ', level: 0,
  gen: function (R) {
    const Z = R.pick([['車', '走る', '時速', 'km', '時間', [30, 40, 50, 60, 70, 80], [2, 3, 4, 5]], ['船', '進む', '時速', 'km', '時間', [20, 25, 30, 35, 40], [2, 3, 4, 5, 6]], ['自転車', '走る', '分速', 'm', '分間', [200, 250, 300], [2, 3, 4, 5, 6, 8]],
      ['人', '歩く', '分速', 'm', '分間', [60, 70, 80], [4, 5, 6, 7, 8, 9]], ['馬', '走る', '秒速', 'm', '秒間', [11, 12, 15], [3, 4, 5, 6]], ['ツバメ', '飛ぶ', '秒速', 'm', '秒間', [12, 15, 20], [3, 4, 5, 6, 8]]]);
    const v = pickUntil(function () { return [R.pick(Z[5]), R.pick(Z[6])]; }, function (v) { return !(v[0] === 60 && v[1] === 3 && Z[3] === 'km'); }, [Z[5][0], Z[6][1]]);
    const a = v[0], t = v[1], D = a * t;
    let n = 0; for (let r = D; r >= t; r -= t) n++;     /* 検算：時間の 数ずつ くり返し ひいて、何回 ひけるかを 数える */
    return {
      text: Z[0] + 'が ' + D + Z[3] + ' の 道のりを ' + t + Z[4] + 'で ' + Z[1] + '。速さは ' + Z[2] + ' 何' + Z[3] + ' か。', form: Z[2] + ' □ ' + Z[3], answers: [String(a)],
      num: [n],
      hint: Z[2] + 'は、1' + Z[4] + 'に 進む 道のりの こと',
      explain: [D + Z[3] + ' を ' + t + 'つに 分けた 1つ分が、1' + Z[4] + 'に 進む 道のり', D + ' ÷ ' + t + ' = ' + a + ' なので、答えは ' + Z[2] + ' ' + a + ' ' + Z[3]],
      mistakes: U.mistakes([String(a)], [
        { answers: [String(D * t)], tag: 'speed-mul', msg: '1' + Z[4] + 'の 道のりが、全部の 道のりより 長く なっていないか 確かめよう' },
        { answers: [String(D - t)], tag: 'speed-sub', msg: '道のりを、時間の 数で 同じ 長さに 分けたか 見直そう' }])
    };
  }
};

types['hj-speed-time'] = {
  name: '道のりと速さから時間', level: 0,
  gen: function (R) {
    const Z = R.pick([['車', '走る', '時速', 'km', '時間', [30, 40, 50, 60, 80], [2, 3, 4, 5, 6]], ['船', '進む', '時速', 'km', '時間', [20, 25, 30, 35], [2, 3, 4, 5, 6]], ['自転車', '走る', '分速', 'm', '分間', [200, 250, 300], [2, 3, 4, 5, 6, 8]],
      ['人', '歩く', '分速', 'm', '分間', [60, 70, 80], [4, 5, 6, 7, 8, 9]], ['犬', '走る', '秒速', 'm', '秒間', [6, 7, 8, 9], [4, 5, 6, 7, 8, 9]], ['ツバメ', '飛ぶ', '秒速', 'm', '秒間', [12, 15, 20], [3, 4, 5, 6, 8]]]);
    const v = pickUntil(function () { return [R.pick(Z[5]), R.pick(Z[6])]; }, function (v) { return v[0] !== v[1] && !(v[0] === 40 && v[1] === 3); }, [Z[5][0], Z[6][0]]);
    const a = v[0], t = v[1], D = a * t;
    let n = 0; for (let d = 0; d < D; d += a) n++;     /* 検算：1つ分ずつ 進んで、何回で 着くかを 数える */
    return {
      text: Z[0] + 'が ' + Z[2] + ' ' + a + Z[3] + ' で ' + D + Z[3] + ' ' + Z[1] + '。かかる 時間は 何' + Z[4] + 'か。', form: '□ ' + Z[4], answers: [String(t)],
      num: [n],
      hint: '1' + Z[4] + 'に ' + a + Z[3] + ' 進む。それが いくつ分 あるかを 考える',
      explain: [D + Z[3] + ' の 中に、' + a + Z[3] + ' が いくつ あるかを 見る', D + ' ÷ ' + a + ' = ' + t + ' なので、答えは ' + t + ' ' + Z[4]],
      mistakes: U.mistakes([String(t)], [
        { answers: [String(D - a)], tag: 'speed-sub', msg: '1' + Z[4] + 'ごとに 進む 道のりが、いくつ分 あるかを 見直そう' }]
        .concat(D * a <= 99999 ? [{ answers: [String(D * a)], tag: 'speed-mul', msg: '答えの 時間が、長すぎないか 確かめよう' }] : []))
    };
  }
};

types['hj-speed-unit'] = {
  name: '速さの単位を直す', level: 0,
  gen: function (R) {
    /* 直すのは 1つだけ。時間だけ（1時間 = 60分、1分 = 60秒）か、長さだけ（1km = 1000m）。
       1行 = [だれが, どうする, 前の 速さの 言葉, 前の 単位, 後の 速さの 言葉, 後の 単位, 何倍か（わる ときは マイナス）, 答えに なる 数] */
    const c = R.pick([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    const Z = R.pick([
      [['特急', '走る', '時速', 'km', '分速', 'km', -60, [2]], ['新幹線', '走る', '時速', 'km', '分速', 'km', -60, [3, 4, 5]], ['飛行機', '飛ぶ', '時速', 'km', '分速', 'km', -60, [10, 12, 13, 14, 15]], ['人', '歩く', '時速', 'm', '分速', 'm', -60, [50, 60, 70, 80]]],
      [['新幹線', '走る', '分速', 'km', '時速', 'km', 60, [3, 4, 5]], ['飛行機', '飛ぶ', '分速', 'km', '時速', 'km', 60, [10, 12, 13, 14, 15]], ['人', '歩く', '分速', 'm', '時速', 'm', 60, [50, 60, 70, 80]]],
      [['人', '走る', '分速', 'm', '秒速', 'm', -60, [3, 4, 5, 6]], ['犬', '走る', '分速', 'm', '秒速', 'm', -60, [7, 8, 9, 10]], ['ツバメ', '飛ぶ', '分速', 'm', '秒速', 'm', -60, [11, 12, 15, 20]]],
      [['人', '走る', '秒速', 'm', '分速', 'm', 60, [3, 4, 5, 6]], ['犬', '走る', '秒速', 'm', '分速', 'm', 60, [7, 8, 9, 10]], ['ツバメ', '飛ぶ', '秒速', 'm', '分速', 'm', 60, [11, 12, 15, 20]]],
      [['人', '歩く', '時速', 'km', '時速', 'm', 1000, [3, 4, 5]], ['自転車', '走る', '時速', 'km', '時速', 'm', 1000, [12, 15, 16, 18]], ['飛行機', '飛ぶ', '分速', 'km', '分速', 'm', 1000, [10, 12, 14, 15]]],
      [['人', '歩く', '時速', 'm', '時速', 'km', -1000, [3, 4, 5]], ['自転車', '走る', '時速', 'm', '時速', 'km', -1000, [12, 15, 16, 18]], ['飛行機', '飛ぶ', '分速', 'm', '分速', 'km', -1000, [10, 12, 14, 15]]]][c]);
    /* w = 1つ分の 数。A = 問題の 数、ans = 答え */
    const w = R.pick(Z[7]), g = Math.abs(Z[6]), mul = Z[6] > 0, A = mul ? w : w * g, ans = mul ? w * g : w;
    const T = Z[2] === '時速' && Z[4] === '分速' ? ['1時間', '60分間', '1分間'] : Z[2] === '分速' && Z[4] === '時速' ? ['1分間', '1時間', '60分'] : Z[2] === '分速' ? ['1分間', '60秒間', '1秒間'] : ['1秒間', '1分間', '60秒'], len = g === 1000;
    let n = 0; if (mul) for (let i = 0; i < g; i++) n += w; else for (let r = A; r > 0; r -= g) n++;     /* 検算：くり返し 足すか ひくかして 作る */
    const M = [];
    if (len) M.push({ answers: [String(w * 100)], tag: 'unit-len', msg: '1km が 何m だったかを 思い出そう' },
      mul || A % 60 === 0 ? { answers: [String(mul ? w * 60 : A / 60)], tag: 'unit-time-len', msg: '直すのは 時間か、長さかを 見直そう' } : { answers: [String(w * 10)], tag: 'unit-zeros', msg: 'わった あとの 0 の 数を 見直そう' });
    else M.push(mul ? { answers: [String(w * 100)], tag: 'unit-hundred', msg: '1時間は 何分間か、1分間は 何秒間かを 思い出そう' } : { answers: [String(A * 60)], tag: 'unit-reverse', msg: '短い 時間に 進む 道のりは、長く なるか 短く なるかを 考えよう' },
      mul ? { answers: [String(w * 1000)], tag: 'unit-len-time', msg: '直すのは 時間か、長さかを 見直そう' } : { answers: [String(A - 60)], tag: 'unit-sub', msg: '60 で 分けるのか、60 を ひくのかを 見直そう' });
    return {
      text: Z[0] + 'が ' + Z[2] + ' ' + A + Z[3] + ' で ' + Z[1] + '。これは ' + Z[4] + ' 何' + Z[5] + ' か。', form: Z[4] + ' □ ' + Z[5], answers: [String(ans)],
      num: [n],
      hint: len ? '1km は 1000m。時間は そのまま' : Z[2] === '秒速' || Z[4] === '秒速' ? '1分間は 60秒間。長さの 単位は そのまま' : '1時間は 60分間。長さの 単位は そのまま',
      explain: len ? [mul ? '1km は 1000m なので、1000 を かける' : '1000m で 1km なので、1000 で わる', (mul ? w + ' × 1000 = ' : A + ' ÷ 1000 = ') + ans + ' なので、答えは ' + Z[4] + ' ' + ans + ' ' + Z[5]]
        : [mul ? T[0] + 'に ' + w + Z[3] + ' 進む。' + T[1] + 'は その 60こ分' : T[1] + 'で ' + A + Z[3] + ' 進む。' + T[2] + 'ぶんは、それを 60こに 分けた 1つ分', (mul ? w + ' × 60 = ' : A + ' ÷ 60 = ') + ans + ' なので、答えは ' + Z[4] + ' ' + ans + ' ' + Z[5]],
      mistakes: U.mistakes([String(ans)], M)
    };
  }
};

/* ---- ひとつぶんブタ ---- */
types['hj-unit-rate'] = {
  name: '1つぶんの量', level: 0,
  gen: function (R) {
    /* 場面 0：値段 1：重さ 2：水の 量 3：車の 燃料 4：しきつめる 数。c = 1つ分、n = いくつ分 */
    const s = R.pick([0, 1, 2, 3, 4]);
    const it = R.pick(['ペン', 'のり', 'クッキー', 'みかん']);
    const v = pickUntil(function () { return [s === 0 ? 10 * R.int(3, 15) : s === 1 ? R.int(5, 30) : s === 2 ? R.int(6, 25) : s === 3 ? R.int(8, 20) : R.int(4, 15), R.int(2, 9)]; },
      function (v) { return v[0] !== v[1] && (v[0] % 10 === 0 || v[0] <= 12 || v[1] <= 5) && v[0] * v[1] <= 900 && !(v[0] === 80 && v[1] === 5); }, [s === 0 ? 60 : 12, 4]);
    const c = v[0], n = v[1], D = c * n, u = ['円', 'g', 'L', 'km', 'まい'][s];
    let k = 0; for (let r = D; r >= n; r -= n) k++;     /* 検算：n ずつ くり返し ひいて、何回 ひけるかを 数える */
    return {
      text: [n + 'こで ' + D + '円の ' + it + 'が ある。1こ分は 何円か。', '同じ ねじ ' + n + 'こで ' + D + 'g ある。1こ分は 何g か。', '水が ' + n + '分間に ' + D + 'L 出る。1分間に 何L 出るか。', '車が ' + n + 'L の ガソリンで ' + D + 'km 走る。1L では 何km 走るか。', '同じ 広さの ゆか ' + n + 'つに、タイルを 全部で ' + D + 'まい しく。1つの ゆかには 何まいか。'][s],
      form: '□ ' + u, answers: [String(c)],
      num: [k],
      hint: D + ' を、同じ 大きさに いくつに 分けるかを 考える',
      explain: ['全部で ' + D + '。それを ' + n + 'つに 分けた 1つ分', D + ' ÷ ' + n + ' = ' + c + ' なので、答えは ' + c + ' ' + u],
      mistakes: U.mistakes([String(c)], [
        { answers: [String(D * n)], tag: 'unit-mul', msg: '1つ分が、全部より 大きく なっていないか 確かめよう' }]
        .concat(D - n !== c ? [{ answers: [String(D - n)], tag: 'unit-subtract', msg: '同じ 大きさに 分ける 計算に なって いるか 見直そう' }] : []))
    };
  }
};

/* ---- ならしイタチ ---- */
types['hj-mean'] = {
  name: '平均', level: 0,
  gen: function (R) {
    /* 場面 0：数だけ 1：ゲームの 点 2：読んだ ページ 3：ふくろの どんぐり。3つの 数と 4つの 数を 半分ずつ。
       平均 m を 先に 決め、さいごの 数で 合計を m × k に 合わせる。
       平均と まん中の 数が 同じに なる ものは、8回に 1回だけ 出す */
    const s = R.pick([0, 1, 2, 3]), k = R.pick([3, 4]), same = R.chance(0.125);
    const mid = function (x) { const y = x.slice().sort(function (a, b) { return a - b; }); return k === 3 ? y[1] : (y[1] + y[2]) / 2; };
    const x = pickUntil(function () {
      const m = s === 0 ? R.int(4, 12) : R.int(4, 15), y = [];
      for (let i = 0; i < k - 1; i++) y.push(R.int(1, 2 * m));
      y.push(m * k - y.reduce(function (a, b) { return a + b; }, 0));
      return y;
    }, function (y) {
      const t = y.reduce(function (a, b) { return a + b; }, 0), a = Math.min.apply(null, y), b = Math.max.apply(null, y);
      return a >= 1 && b <= 30 && b - a >= 3 && t <= 60 && (mid(y) === t / k) === same && y.every(function (n, i) { return y.indexOf(n) === i; });
    }, same ? (k === 3 ? [9, 3, 6] : [8, 2, 6, 4]) : (k === 3 ? [2, 13, 6] : [3, 12, 4, 9]));
    const t = x.reduce(function (a, b) { return a + b; }, 0), m = t / k, me = mid(x), r = (Math.min.apply(null, x) + Math.max.apply(null, x)) / 2;
    const L = x.join('、'), u = ['', '点', 'ページ', 'こ'][s], M = [{ answers: [String(t)], tag: 'mean-sum', msg: '合計を 出した あと、まだ する ことが 残っていないか 見直そう' }];
    if (me !== m && Math.round(me) === me) M.push({ answers: [String(me)], tag: 'mean-median', msg: '大きさの 順で まん中の 数と、平均は ちがう ことが ある' });
    if (r !== m && r !== me && Math.round(r) === r) M.push({ answers: [String(r)], tag: 'mean-ends', msg: 'いちばん 小さい 数と 大きい 数だけで なく、全部の 数を 使ったか 見直そう' });
    let d = 0; x.forEach(function (n) { d += n - x[0]; });     /* 検算：はじめの 数との ちがいだけを ならす */
    return {
      text: [L + ' の 平均を 求めよ。', 'ゲームを ' + k + '回 して、' + L.replace(/、/g, '点、') + '点を とった。平均は 何点か。', '本を ' + k + '回に 分けて、' + L.replace(/、/g, 'ページ、') + 'ページ 読んだ。1回の 平均は 何ページか。', k + 'つの ふくろに、どんぐりが ' + L.replace(/、/g, 'こ、') + 'こ 入って いる。1ふくろの 平均は 何こか。'][s],
      form: s === 0 ? '□' : '□ ' + u, answers: [String(m)],
      num: [x[0] + d / k],
      hint: '全部を 集めて、同じ 大きさに 分け直すと いくつに なるかを 考える',
      explain: ['合計は ' + x.join(' + ') + ' = ' + t, t + ' ÷ ' + k + ' = ' + m + ' なので、答えは ' + m + (u && ' ' + u)],
      mistakes: U.mistakes([String(m)], M)
    };
  }
};

/* はじまりの大地 ③ 変化の川  問題の型 その2（21回目）
   ひれいの森 6型。1階の 2型は level 1、2階の 2型は 2、ボス用の 2型は 3。
   U と pickUntil は、コースファイルの先頭に ある 前提。拡張子は .txt だが、中身は JavaScript。
   決まり … 答えは、いつも 整数。a を 答える 空欄に 1、-1、0 は 入らない。
             画面にも 答えにも 1x、-1x、0x は 出さない。前の 数が -1 の ときは -x と 書く。
             追加の キーは なし。分数で しか 打てない 誤答は 入れない。
             符号や 場面は 先に 選び、そのあとで 数を 選ぶ。かたよりを なくす ため。
   どの型も、問題は 自作。 */

/* ==================== ひれいの森 1階 ==================== */

/* ---- ひれいヒレウオ ---- */
types['hj-prop-a'] = {
  name: '比例の式を決める', level: 1,
  gen: function (R) {
    /* 場面 0：式だけ 1：「比例し」の 文 2：水の 深さ 3：クッキーの 代金 4：針金の 重さ。
       場面 2〜4 は 正の 数だけ。a は 2〜9 か -9〜-2（代金だけ 30〜120） */
    const s = R.pick([0, 0, 0, 0, 0, 1, 1, 1, 2, 3, 4]), sa = s < 2 && R.chance(0.45) ? -1 : 1, sx = s < 2 && R.chance(0.4) ? -1 : 1;
    const v = pickUntil(function () { return [s === 3 ? 10 * R.int(3, 12) : R.int(2, 9), R.int(2, 9)]; },
      function (v) { return v[0] !== v[1] && !(v[0] === 4 && v[1] === 3) && v[0] * v[1] !== v[0] + v[1]; }, [s === 3 ? 60 : 5, 3]);
    const a = sa * v[0], p = sx * v[1], q = a * p, ans = String(a);
    const P = 'x = ' + p + ' の とき y = ' + q + '。';
    let k = 0; for (let t = 0; t !== q && Math.abs(k) < 200; t += sa * p) k += sa;     /* 検算：x の 値を、y に なるまで 何回 足すかを 数える */
    const M = [{ answers: [String(q - p)], tag: 'prop-sub', msg: 'x に 何を 足すかでは なく、何を かけると y に なるかを 見直そう' }];
    if (p < 0 || q < 0) M.push({ answers: [String(-a)], tag: 'sign', msg: 'わり算の 答えの 符号を 見直そう' });
    if (Math.abs(q * p) < 1000) M.push({ answers: [String(q * p)], tag: 'prop-times', msg: 'x の 値に a を かけると y に なるか、入れて 確かめよう' });
    return {
      text: ['y = ax で、' + P, 'y は x に 比例し、' + P + 'y = ax と 書くとき、', '水そうに x分間 水を 入れると、深さが ycm に なる。y = ax で、' + P, 'クッキーを xこ 買うと、代金は y円。y = ax で、' + P, '長さが xm の 針金の 重さは yg。y = ax で、' + P][s] + 'a の 値を 求めよ。',
      form: 'a = □', answers: [ans],
      num: [k],
      hint: 'x が 1 の とき、y が いくつに なるかを 考える',
      explain: ['y = ax に 入れると、' + q + ' = a × ' + (p < 0 ? '(' + p + ')' : p), 'a = ' + q + ' ÷ ' + (p < 0 ? '(' + p + ')' : p) + ' = ' + a + ' なので、答えは a = ' + a],
      mistakes: U.mistakes([ans], M.filter(function (m, i) { return M.every(function (n, j) { return j >= i || n.answers[0] !== m.answers[0]; }); }))
    };
  }
};

types['hj-prop-val'] = {
  name: '比例の式からyを求める', level: 1,
  gen: function (R) {
    /* 場面 0：式だけ 1：針金の 重さ 2：水の 深さ 3：歩く 道のり。場面 1〜3 は 正の 数だけ。式だけの ときは y = -x も 少し 出る */
    const s = R.pick([0, 0, 0, 0, 0, 0, 1, 2, 3, 1, 2, 3]), sa = s === 0 && R.chance(0.6) ? -1 : 1, sx = s === 0 && R.chance(0.55) ? -1 : 1;
    const v = pickUntil(function () { return [s === 3 ? R.pick([50, 60, 70, 80]) : sa < 0 && R.chance(0.08) ? 1 : R.int(2, 9), R.int(2, 9)]; },
      function (v) { return v[0] !== v[1] && !(sa < 0 && sx < 0 && v[0] === 2 && v[1] === 3) && v[0] * v[1] !== v[0] + v[1]; }, [s === 3 ? 60 : 5, 3]);
    const a = sa * v[0], p = sx * v[1], y = a * p, ans = String(y), X = a === -1 ? '-x' : a + 'x';
    let k = 0; for (let i = 0; i < v[1]; i++) k += sx * a;     /* 検算：x が 1 ふえる（へる）ごとに 進む 分を、1回ずつ 足す */
    const M = [];
    if (a > 1 && p > 0) M.push({ answers: [String(a) + p], tag: 'prop-join', msg: a + ' と x の 間に、何の 記号が かくれて いるかを 見直そう' });
    if (a < 0 || p < 0) M.push({ answers: [String(-y)], tag: 'sign', msg: 'かけ算の 答えの 符号を 見直そう' });
    if (a !== -1 && (a + p !== -y || a > 0 && p > 0)) M.push({ answers: [String(a + p)], tag: 'prop-add', msg: a + ' と x の 値を、足すのか かけるのかを 見直そう' });
    return {
      text: ['y = ' + X + ' で、', '1m の 重さが ' + a + 'g の 針金が ある。xm の 重さを yg と すると、y = ' + X + '。', '水そうに x分間 水を 入れると、深さが ycm に なる。y = ' + X + ' で、', 'x分間 歩いて、ym 進む。y = ' + X + ' で、'][s] + 'x = ' + p + ' の とき、y の 値を 求めよ。',
      form: 'y = □', answers: [ans],
      num: [k],
      hint: a === -1 ? '-x は、x の 符号を 反対に した 数' : X + ' は、' + a + ' と x を かけた もの',
      explain: ['y = ' + X + ' の x に、' + p + ' を 入れる', (a === -1 ? 'y = -(' + p + ')' : 'y = ' + a + ' × ' + (p < 0 ? '(' + p + ')' : p)).replace('-(' + Math.abs(p) + ')', '-1 × ' + Math.abs(p)) + ' = ' + y + ' なので、答えは y = ' + y],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-prop-table'] = {
  name: '比例の表で何倍かを見る', level: 1,
  gen: function (R) {
    /* x が 何倍に なると y も 同じ 何倍。u … 表の はじめの x、k … 何倍か、a … 比例定数。f が 真なら、はじめの y を 答える */
    const sa = R.chance(0.3) ? -1 : 1, f = R.chance(0.3), v = pickUntil(function () { return [R.int(1, 6), R.int(2, 5), R.int(2, 9)]; }, function (v) { return v[0] * v[1] <= 20 && v[0] * v[2] !== v[0] * v[1] && v[2] !== v[0] && v[0] * v[1] * v[2] <= 90 && v[0] > 1; }, [2, 2, 3]), u = v[0], k = v[1], a = sa * v[2], y = a * u, z = y * k, ans = String(f ? y : z);
    let c = 0; for (let i = 0; i < (f ? u : u * k); i++) c += a;     /* 検算：x が 1 増える ごとに a ずつ 足す */
    return {
      text: 'y は x に 比例し、x = ' + (f ? u * k : u) + ' の とき y = ' + (f ? z : y) + '。x = ' + (f ? u : u * k) + ' の とき、y の 値を 求めよ。', form: 'y = □', answers: [ans],
      fig: { type: 'table', head: ['x', String(u), String(u * k)], rows: [['y', f ? '？' : String(y), f ? String(z) : '？']] },
      num: [c],
      hint: 'x が 何倍に なったかを 見る。y も 同じだけ 変わる',
      explain: [f ? 'x の ' + u * k + ' を ' + k + ' で わると ' + u : 'x は ' + u + ' から ' + u * k + ' で ' + k + '倍', f ? 'y も 同じ ように ' + z + ' ÷ ' + k + ' = ' + y + '。答えは y = ' + y : 'y も ' + k + '倍で ' + y + ' × ' + k + ' = ' + z + '。答えは y = ' + z],
      mistakes: U.mistakes([ans], [{ answers: [String(f ? z - (u * k - u) : y + (u * k - u))], tag: 'prop-sub', msg: 'x に いくつ 足したかでは なく、何倍に なったかを 見直そう' }, { answers: [String(f ? z * k : y * (k + 1))], tag: 'prop-times', msg: '何倍か、どちらの 向きかを 見直そう' }])
    };
  }
};

/* ==================== ひれいの森 2階 ==================== */

/* ---- はんぴれいハンミョウ ---- */
types['hj-inv-a'] = {
  name: '反比例の式を決める', level: 2,
  gen: function (R) {
    /* 場面 0：式だけ 1：「反比例し」の 文 2：長方形の たてと よこ 3：水の 分け方 4：速さと 時間。場面 2〜4 は 正の 数だけ */
    const s = R.pick([0, 0, 0, 0, 0, 1, 1, 1, 2, 3, 4]), n = s < 2 && R.chance(0.45), f = R.chance(0.5), b = !n && s < 2 && R.chance(0.3);
    const v = pickUntil(function () { return s === 4 ? [10 * R.int(3, 8), R.int(2, 6)] : s === 3 ? [R.int(2, 8), 50 * R.int(2, 6)] : [R.int(2, 12), R.int(2, 12)]; },
      function (v) { return v[0] !== v[1] && v[0] * v[1] !== 12 && (s > 2 || v[0] * v[1] <= 72) && v[0] * v[1] !== v[0] + v[1]; }, s === 4 ? [40, 3] : s === 3 ? [4, 150] : [5, 6]);
    const p = b || n && f ? -v[0] : v[0], q = b || n && !f ? -v[1] : v[1], a = p * q, ans = String(a);
    const P = 'x = ' + p + ' の とき y = ' + q + '。', B = q < 0 ? '(' + q + ')' : q;
    let k = 0; for (let i = 0; i < v[1]; i++) k += q < 0 ? -p : p;     /* 検算：x の 値を、y の 数だけ 足す（y が 負なら ひく） */
    const M = [];
    if (q % p === 0) M.push({ answers: [String(q / p)], tag: 'inv-as-prop', msg: '比例と 反比例を とりちがえて いないか、式の 形を 見直そう' });
    else if (p % q === 0) M.push({ answers: [String(p / q)], tag: 'inv-as-prop', msg: '比例と 反比例を とりちがえて いないか、式の 形を 見直そう' });
    if (p < 0 || q < 0) M.push({ answers: [String(-a)], tag: 'sign', msg: 'かけ算の 答えの 符号を 見直そう' });
    if (p + q !== -a && p + q !== 0 && M.every(function (m) { return m.answers[0] !== String(p + q); })) M.push({ answers: [String(p + q)], tag: 'inv-add', msg: 'x と y を 足すのか、かけるのかを 見直そう' });
    return {
      text: ['y = {a/x} で、' + P, 'y は x に 反比例し、' + P + 'y = {a/x} と 書くとき、', '面積が 同じ 長方形の たてを xcm、よこを ycm と すると、y = {a/x}。' + P, '水を xこの コップに 同じ 量ずつ 分けると、1こ分は ymL。y = {a/x} で、' + P, '同じ 道のりを 時速 xkm で 進むと、y時間 かかる。y = {a/x} で、' + P][s] + 'a の 値を 求めよ。',
      form: 'a = □', answers: [ans],
      num: [k],
      hint: '反比例では、x と y を かけた 数が いつも 同じ',
      explain: ['y = {a/x} なので、a は x と y を かけた 数', 'a = ' + p + ' × ' + B + ' = ' + a + ' なので、答えは a = ' + a],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-inv-val'] = {
  name: '反比例の式からyを求める', level: 2,
  gen: function (R) {
    /* 場面 0：式だけ 1：水を 分ける 2：長方形。n = a は 九九の 答え */
    const s = R.pick([0, 0, 0, 0, 1, 2]), g = s ? [1, 1] : R.pick([[1, 1], [1, 1], [1, -1], [1, -1], [-1, 1], [-1, -1]]), v = pickUntil(function () { return [R.int(2, 9), R.int(2, 9)]; }, function (v) { return v[0] !== v[1]; }, [6, 4]);
    const x = g[1] * v[0], a = g[0] * v[0] * v[1], y = a / x, ans = String(y), B = x < 0 ? '(' + x + ')' : String(x), F = (a < 0 ? '-' : '') + '{' + Math.abs(a) + '/x}';
    let f = null; for (let i = -9; i <= 9; i++) if (i * x === a) f = i;     /* 検算：x と かけて a に なる 数を さがす */
    return {
      text: ['', '水を xこの コップに 同じ 量ずつ 分けると、1こ分は ydL。', '面積が ' + a + 'cm^2 の 長方形の たてを xcm、よこを ycm と する。'][s] + 'y = ' + F + ' で、x = ' + x + ' の とき、y の 値を 求めよ。', form: 'y = □', answers: [ans],
      num: [f],
      hint: F + ' は、' + a + ' を x で わる こと',
      explain: ['x の 所に ' + x + ' を 入れると、y = ' + a + ' ÷ ' + B, a + ' ÷ ' + B + ' = ' + y + ' なので、答えは y = ' + y],
      mistakes: U.mistakes([ans], [{ answers: [String(-y)], tag: 'sign', msg: 'わり算の 答えの 符号を 見直そう' }, { answers: [String(a * x)], tag: 'inv-times', msg: 'かけるのか、わるのかを 見直そう' }, { answers: [String(a - x)], tag: 'inv-sub', msg: 'ひき算に なって いないか 見直そう' }])
    };
  }
};

/* ---- ざひょうヒョウ ---- */
types['hj-coord-read'] = {
  name: '座標を読む', level: 2,
  gen: function (R) {
    /* w = 点の 場所。0：右上 1：左上 2：左下 3：右下 は 同じ 割合。4：軸の 上 は 少し（目もりの 数に 重ならない ように 4 まで） */
    const w = R.pick([0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 4]), h = R.chance(0.5), N = R.pick(['A', 'B', 'P']);
    const v = pickUntil(function () { return [R.int(1, 5), R.int(1, 5), R.pick([1, -1])]; }, function (v) { return v[0] !== v[1] && !(w === 1 && v[0] === 3 && v[1] === 2) && (w < 4 || v[0] < 5); }, [4, 3, 1]);
    const x = w === 4 ? (h ? v[2] * v[0] : 0) : w === 1 || w === 2 ? -v[0] : v[0], y = w === 4 ? (h ? 0 : v[2] * v[0]) : w > 1 ? -v[1] : v[1], ans = [String(x), String(y)];
    /* 図：うすい 方眼、軸、目もりの 数（5 と -5 だけ）、点。数は、点と 反対の 側に 書いて 重ならないように する */
    const I = [{ t: 'grid', x: [-5, 5], y: [-5, 5] }];     /* grid（うすい 方眼）と、axis の strong（はっきりした 軸）は エンジンに 足す */
    const dy = y < 0 ? 0.6 : -0.6, dx = x < 0 ? 0.6 : -0.6;
    I.push({ t: 'axis', x: [-5.5, 5.5], y: [-5.5, 5.5], strong: true });
    [-5, 5].forEach(function (n) { I.push({ t: 'text', p: [n, dy], s: String(n) }, { t: 'text', p: [dx, n], s: String(n) }); });
    I.push({ t: 'point', p: [x, y], label: N, pos: (y < 0 ? 's' : 'n') + (x < 0 ? 'w' : 'e'), color: 'acc' });
    /* 検算：0 から 点までに こえる 方眼の 線を 1本ずつ 数える */
    let cx = 0, cy = 0; for (let i = 1; i <= 5; i++) { if (x >= i) cx++; if (x <= -i) cx--; if (y >= i) cy++; if (y <= -i) cy--; }
    const M = [{ answers: [ans[1], ans[0]], tag: 'coord-swap', msg: '横の 数と 縦の 数の 順番を 見直そう' }];
    if (x < 0 || y < 0) M.push({ answers: [String(Math.abs(x)), String(Math.abs(y))], tag: 'sign', msg: '0 から 左や 下に 進んだ 数の 書き方を 見直そう' });
    const X = x === 0 ? '横には 進まず' : (x > 0 ? '右' : '左') + 'へ ' + Math.abs(x), Y = y === 0 ? '縦には 進まない' : (y > 0 ? '上' : '下') + 'へ ' + Math.abs(y);
    return {
      text: '図の 点' + N + ' の 座標を 答えよ。', fig: { type: 'geo', items: I },
      form: '( □ , □ )', answers: ans,
      num: [cx, cy],
      hint: '0 から、横に いくつ、縦に いくつ 進むかを 順に 数える',
      explain: ['0 から ' + X + '、' + Y, '横の 数を 先に 書くので、答えは ( ' + x + ' , ' + y + ' )'],
      mistakes: U.mistakes(ans, M)
    };
  }
};

/* ==================== ひれいの森 ボス用 ==================== */

/* ---- 森の川番ヒレイジロウ ---- */
types['hj-prop-two'] = {
  name: '比例の式を作ってから使う', level: 3,
  gen: function (R) {
    /* 場面 0：式だけ 1：針金の 重さ 2：階段の 高さ 3：ガソリンと 道のり。場面 1〜3 は 正の 数だけ。
       g が 0 なら y を、1 なら x を 聞く。x = p の とき y = q、もう 1つは x = r、y = t */
    const s = R.pick([0, 0, 0, 0, 1, 2, 3]), g = R.chance(0.42) ? 1 : 0, sa = s === 0 && R.chance(0.45) ? -1 : 1, sp = s === 0 && R.chance(0.25) ? -1 : 1, sr = s === 0 && R.chance(0.3) ? -1 : 1;
    const v = pickUntil(function () { return [s === 3 ? R.int(8, 20) : s === 2 ? R.int(14, 20) : R.int(2, 9), R.int(2, 8), R.int(2, 9)]; },
      function (v) { return v[1] !== v[2] && v[0] !== v[1] && v[0] !== v[2] && (v[0] <= 12 || v[2] <= 6 && v[1] <= 6) && !(v[1] === 2 && v[0] === 3); }, [s > 1 ? 15 : 7, 3, 5]);
    const a = sa * v[0], p = sp * v[1], r = sr * v[2], q = a * p, t = a * r, L = g ? 'x' : 'y', ans = String(g ? r : t);
    const B = function (n) { return n < 0 ? '(' + n + ')' : String(n); };
    const M = [], put = function (k, tag, msg) { if (String(k) !== ans && k !== 0 && Math.abs(k) < 1000 && !M.some(function (m) { return m.answers[0] === String(k); })) M.push({ answers: [String(k)], tag: tag, msg: msg }); };
    if (g) put(p + t - q, 'prop-diff', 'y が ふえた ぶんを、そのまま x に 足して いないか 見直そう'); else put(q + r - p, 'prop-diff', 'x が ふえた ぶんを、そのまま y に 足して いないか 見直そう');
    put(a, 'stop-early', 'a の 値を 求めた あと、もう 1つ する ことが 残っていないか 見直そう');
    if (g) put(t * a, 'prop-inverse', L + ' に もどす ときに、かけるのか わるのかを 見直そう'); else put(q * r, 'prop-times', '先に、x が 1 の ときの y を 求めたか 見直そう');
    if (a < 0 || p < 0 || r < 0) { if (M.length > 2) M.pop(); put(-(g ? r : t), 'sign', 'かけ算や わり算の 符号を 見直そう'); }
    return {
      text: (s === 0 ? 'y は x に 比例し、' : ['', '針金の 重さ yg は、長さ xm に 比例する。', '階段を のぼった 高さ ycm は、のぼった 段の 数 x に 比例する。', '車が 進む 道のり ykm は、使う ガソリンの 量 xL に 比例する。'][s]) + 'x = ' + p + ' の とき y = ' + q + '。' + (g ? 'y = ' + t : 'x = ' + r) + ' の とき、' + L + ' の 値を 求めよ。',
      form: L + ' = □', answers: [ans],
      num: [g ? t * p / q : q * r / p],     /* 検算：a を 使わず、x が 何倍に なったか（y が 何倍に なったか）で 求める */
      hint: '先に y = ax の a を 求めて、式を 作る',
      explain: ['y = ax に 入れると、a = ' + q + ' ÷ ' + B(p) + ' = ' + a, '式は y = ' + a + 'x', g ? t + ' = ' + a + 'x なので、x = ' + t + ' ÷ ' + B(a) + ' = ' + r + '。答えは x = ' + r : 'x = ' + r + ' を 入れて ' + a + ' × ' + B(r) + ' = ' + t + '。答えは y = ' + t],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-inv-two'] = {
  name: '反比例の式を作ってから使う', level: 3,
  gen: function (R) {
    /* 場面 0：式だけ 1：長方形 2：水を いっぱいに する 時間 3：速さと 時間。場面 1〜3 は 正の 数だけ。
       c = x と y を かけた 数。x = p の とき y = c/p、もう 1つは x = r、y = c/r。g が 0 なら y を、1 なら x を 聞く */
    const s = R.pick([0, 0, 0, 0, 1, 2, 3]), g = R.chance(0.42) ? 1 : 0, sc = s === 0 && R.chance(0.45) ? -1 : 1, sp = s === 0 && R.chance(0.25) ? -1 : 1, sr = s === 0 && R.chance(0.3) ? -1 : 1;
    const v = pickUntil(function () { return s === 3 ? [R.pick([120, 180, 240, 300, 360]), 10 * R.int(2, 9), 10 * R.int(2, 9)] : [R.pick([12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 54, 56, 60, 72]), R.int(2, 12), R.int(2, 12)]; },
      function (v) { return v[0] % v[1] === 0 && v[0] % v[2] === 0 && v[1] !== v[2] && v[0] / v[1] >= 2 && v[0] / v[2] >= 2 && !(v[0] === 12 && v[1] === 3) && (s < 3 || v[0] / v[1] <= 9 && v[0] / v[2] <= 9); }, s === 3 ? [120, 30, 40] : [24, 4, 8]);
    const c = sc * v[0], p = sp * v[1], r = sr * v[2], q = c / p, t = c / r, L = g ? 'x' : 'y', ans = String(g ? r : t);
    const B = function (n) { return n < 0 ? '(' + n + ')' : String(n); };
    const M = [], put = function (k, tag, msg) { if (Math.round(k) === k && String(k) !== ans && k !== 0 && Math.abs(k) < 1000 && !M.some(function (m) { return m.answers[0] === String(k); })) M.push({ answers: [String(k)], tag: tag, msg: msg }); };
    put(g ? p * t / q : q * r / p, 'inv-as-prop', '片方が 2倍に なると、もう 片方は どう なるかを 見直そう');
    put(c, 'stop-early', 'a の 値を 求めた あと、もう 1つ する ことが 残っていないか 見直そう');
    if (c < 0 || p < 0 || r < 0) put(-(g ? r : t), 'sign', 'かけ算や わり算の 符号を 見直そう');
    if (M.length < 3) put(g ? p + q - t : q + p - r, 'inv-sum', 'いつも 同じに なるのは、足した 数か かけた 数かを 見直そう');
    const N = c < 0 ? '-{' + -c + '/x}' : '{' + c + '/x}';
    return {
      text: (s === 0 ? 'y は x に 反比例し、' : ['', '面積が 同じ 長方形では、よこの 長さ ycm は、たての 長さ xcm に 反比例する。', '水そうが いっぱいに なる 時間 y分間は、1分間に 入れる 水の 量 xL に 反比例する。', '同じ 道のりに かかる 時間 y時間は、速さ 時速 xkm に 反比例する。'][s]) + 'x = ' + p + ' の とき y = ' + q + '。' + (g ? 'y = ' + t : 'x = ' + r) + ' の とき、' + L + ' の 値を 求めよ。',
      form: L + ' = □', answers: [ans],
      num: [g ? p * (q / t) : q * (p / r)],     /* 検算：a を 使わず、片方が 何倍に なったかの 反対で 求める */
      hint: '先に x と y を かけて a を 求め、式を 作る',
      explain: ['反比例なので、a = ' + p + ' × ' + B(q) + ' = ' + c, '式は y = ' + N + '。x と y を かけると、いつも ' + c, (g ? 'x × ' + B(t) : B(r) + ' × y') + ' = ' + c + ' なので、' + L + ' = ' + c + ' ÷ ' + B(g ? t : r) + ' = ' + ans + '。答えは ' + L + ' = ' + ans],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* はじまりの大地 ③ 変化の川  問題の型 その3（21回目）
   かたむきの洞窟 7型。1階の 3型は level 1、2階の 2型は 2、ボス用の 2型は 3。
   U と pickUntil は、コースファイルの先頭に ある 前提。拡張子は .txt だが、中身は JavaScript。
   決まり … 答えは、いつも 整数。傾きや a を 答える 空欄に 1、-1、0 は 入らない。
             画面にも 答えにも 1x、-1x、0x は 出さない。前の 数が 1、-1 の ときは x、-x と 書く。
             追加の キーは なし。分数で しか 打てない 誤答は 入れない。
             符号や 場面は 先に 選び、そのあとで 数を 選ぶ。かたよりを なくす ため。
   どの型も、問題は 自作。 */

/* ==================== かたむきの洞窟 1階 ==================== */

/* ---- かたむキツネ ---- */
types['hj-linear-dir'] = {
  name: 'グラフの向きを選ぶ', level: 1,
  gen: function (R) {
    /* 選ぶ 問題。k … 傾きの 符号（0 は 少し）。d が 真なら、切片の 符号を 傾きと ちがう ものに する（多め）。z が 真なら 数を 先に 書く */
    const k = R.pick([1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1, -1, 0]), d = R.chance(0.64), z = k !== 0 && R.chance(0.45);
    const a = k * R.pick([1, 2, 3, 4, 5, 6]), n = a === -2 ? R.pick([1, 2, 4, 5, 6, 7, 8, 9]) : R.int(1, 9), b = k === 0 ? R.pick([1, -1]) * n : (d ? -k : k) * n;
    const X = (Math.abs(a) === 1 ? '' : Math.abs(a)) + 'x', f = function (x) { return a * x + b; };
    const E = k === 0 ? 'y = ' + b : z ? 'y = ' + b + (a < 0 ? ' - ' : ' + ') + X : 'y = ' + (a < 0 ? '-' : '') + X + (b < 0 ? ' - ' : ' + ') + n;
    const W = ['上がる', '下がる', 'ずっと 同じ 高さ'], ok = k > 0 ? 0 : k < 0 ? 1 : 2;
    const T = [null, null, null];
    if (k === 0) { T[0] = T[1] = { tag: 'dir-const', msg: '式の 中に x が あるか どうかを 見直そう' }; }
    else {
      T[1 - ok] = (b > 0) === (k > 0) ? { tag: 'dir-sign', msg: 'x が 1 増えると、y が 増えるか へるかを 見直そう' } : { tag: 'dir-intercept', msg: 'x の 前の 数を 見たか、うしろの 数を 見たかを 見直そう' };
      T[2] = { tag: 'dir-flat', msg: 'x が 変わると y も 変わるか、数を 入れて 確かめよう' };
    }
    return {
      text: 'つぎの 式の グラフは、右へ 進むと どう なるか。', expr: E,
      choices: W.map(function (w, i) { return i === ok ? { text: w, ok: true } : { text: w, tag: T[i].tag, msg: T[i].msg }; }),
      verify: function () { const u = f(5) - f(2); return (u > 0 ? 0 : u < 0 ? 1 : 2) === ok; },     /* 検算：x が 2 の ときと 5 の ときの 高さを くらべる */
      hint: 'x が 1 増えると、y が いくつ 変わるかを 考える',
      explain: k === 0 ? ['x が いくつでも、y は いつも ' + b, '高さが 変わらないので、答えは ずっと 同じ 高さ'] : ['x が 1 増えると、y は ' + Math.abs(a) + (k > 0 ? ' 増える' : ' へる'), '右へ 進むほど y が ' + (k > 0 ? '大きく' : '小さく') + ' なるので、答えは ' + W[ok]]
    };
  }
};

/* ---- せっぺんペリカン ---- */
types['hj-linear-read'] = {
  name: '傾きと切片を読み取る', level: 1,
  gen: function (R) {
    /* 傾き a と 切片 b の 符号の 組を 先に 選ぶ。z が 真なら 数を 先に 書く */
    const g = R.pick([[1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [1, -1], [1, -1], [-1, 1], [-1, 1], [-1, -1], [-1, -1], [-1, -1]]), z = R.chance(0.42);
    const v = pickUntil(function () { return [R.int(2, 9), R.int(1, 9)]; }, function (v) { return v[0] !== v[1] && !(v[0] === 2 && v[1] === 3); }, [4, 7]);
    const a = g[0] * v[0], b = g[1] * v[1], X = v[0] + 'x';
    const E = z ? 'y = ' + b + (a < 0 ? ' - ' : ' + ') + X : 'y = ' + (a < 0 ? '-' : '') + X + (b < 0 ? ' - ' : ' + ') + v[1], ans = [String(a), String(b)];
    const f = function (s) { return s.slice(4).replace(/ /g, '').match(/[+-]?[^+-]+/g); };
    const M = [{ answers: [String(b), String(a)], tag: 'linear-swap', msg: '傾きは どこの 数だったかを 見直そう' }];
    if (a < 0 || b < 0) M.push({ answers: [String(v[0]), String(v[1])], tag: 'sign', msg: '数の 前に ある 符号も いっしょに 読んだか 見直そう' });
    if (a < 0 && b < 0) M.push({ answers: [String(a), String(v[1])], tag: 'sign-one', msg: '2つの 数の 符号を、1つずつ 見直そう' });
    let p = 0, q = 0; f(E).forEach(function (t) { if (t.slice(-1) === 'x') p = Number(t.slice(0, -1)); else q = Number(t); });     /* 検算：書いた 式を 読みなおして、x の 付く 数と 付かない 数に 分ける */
    return {
      text: 'つぎの 直線の、傾きと 切片を 答えよ。', expr: E, form: '傾き □、切片 □', answers: ans,
      num: [p, q],
      hint: '傾きは x の 前の 数、切片は x が 0 の ときの y',
      explain: ['x の 前の 数は ' + a + '、x が 付いて いない 数は ' + b, '答えは 傾き ' + a + '、切片 ' + b],
      mistakes: U.mistakes(ans, M)
    };
  }
};

/* ---- のぼりザカナ ---- */
types['hj-linear-graph'] = {
  name: 'グラフから傾きを読む', level: 1,
  gen: function (R) {
    /* h … 傾きの 符号（半分ずつ）。c が 真なら、点の 1つは y軸の 上。w … 2つの 点の 横の 差。
       点は 左が (x, y)、右が (x + w, y + aw)。どちらも -5 から 5 までの 方眼の 交わる 所 */
    const h = R.chance(0.5) ? 1 : -1, c = R.chance(0.5), w = R.chance(0.58) ? 1 : 2;
    const v = pickUntil(function () { return [w === 2 ? R.int(2, 4) : R.pick([2, 2, 3, 3, 4, 5]), c ? R.pick([0, -w]) : R.int(-4, 4 - w), R.int(-5, 5)]; },
      function (v) { const e = v[2] + h * v[0] * w, b = v[2] - h * v[0] * v[1]; return Math.abs(e) <= 5 && [[v[1], v[2]], [v[1] + w, e]].every(function (m) { return m[0] * m[1] !== 0 || Math.abs(m[0] + m[1]) < 5; }) && (c || v[1] !== 0 && v[1] + w !== 0) && b !== h * v[0] && !(h > 0 && v[0] === 2 && b === 1); }, [2, c ? 0 : 1, h > 0 ? -2 : 2]);
    const a = h * v[0], x = v[1], y = v[2], x2 = x + w, y2 = y + a * w, b = y - a * x, ans = String(a);
    /* 図：うすい 方眼、軸、目もりの 数（5 と -5 だけ）、直線（方眼の 外へ 0.7マス のばし、はしの 点も 通りぬけて 見えるように）、点 2つ。
       横の 軸の 数は 軸の 下、縦の 軸の 数は 軸の 左。点や 直線に 重なる ときは 反対の 側か、少し ずらした 所に 書く（free が、数の 四角と 点・直線の あいだを 見る） */
    const I = [{ t: 'grid', x: [-5, 5], y: [-5, 5] }];     /* grid（うすい 方眼）と、axis の strong（はっきりした 軸）は エンジンに 足す */
    I.push({ t: 'axis', x: [-5.5, 5.5], y: [-5.5, 5.5], strong: true });
    const free = function (n, l) {
      const W = n < 0 ? 0.52 : 0.3, H = 0.38;
      return l.find(function (c) {
        const s = [[-W, -H], [-W, H], [W, -H], [W, H]].map(function (d) { return (a * (c[0] + d[0]) + b - c[1] - d[1]) / Math.sqrt(a * a + 1); });
        return (Math.min.apply(null, s) > 0.12 || Math.max.apply(null, s) < -0.12) && [[x, y], [x2, y2]].every(function (m) { return Math.hypot(Math.max(0, Math.abs(m[0] - c[0]) - W), Math.max(0, Math.abs(m[1] - c[1]) - H)) > 0.42; });
      }) || l[0];
    };
    [-5, 5].forEach(function (n) { I.push({ t: 'text', p: free(n, [[n, -0.6], [n, 0.6], [n + 0.3, -0.7], [n - 0.3, -0.7], [n + 0.3, 0.7], [n - 0.3, 0.7], [n + 0.5, -0.7], [n + 0.5, 0.7]]), s: String(n) }, { t: 'text', p: free(n, [[-0.6, n], [0.6, n], [-0.9, n], [0.9, n]]), s: String(n) }); });
    const E = 5.7, cut = function (s) { const t = (s * E - b) / a; return Math.abs(t) <= E ? [t, s * E] : null; }, side = function (s) { return [s * E, a * s * E + b]; };
    I.push({ t: 'seg', a: cut(-h) || side(-1), b: cut(h) || side(1), color: 'acc' }, { t: 'point', p: [x, y], color: 'acc2' }, { t: 'point', p: [x2, y2], color: 'acc2' });
    let up = 0; for (let t = y; t !== y2 && Math.abs(up) < 99; t += h) up += h;     /* 検算：左の 点から 右の 点まで、縦に 何マス 進むかを 数えて、横の マスの 数で わる */
    const M = [{ answers: [String(-a)], tag: 'slope-sign', msg: '右へ 進む とき、上がるか 下がるかを 見直そう' }];
    if (w === 2) M.push({ answers: [String(a * w)], tag: 'slope-dy', msg: '右へ 1 進んだ ときの ぶんに なって いるか 見直そう' });
    if (b !== 0 && b !== -a && b !== a * w && c) M.push({ answers: [String(b)], tag: 'slope-intercept', msg: '交わる 所の 数では なく、進み方を 見たか 見直そう' });
    return {
      text: '図の 2つの 点を 通る 直線の 傾きを 求めよ。', fig: { type: 'geo', view: [-5.5, -5.5, 5.5, 5.5], items: I },
      form: '傾き □', answers: [ans],
      num: [up / w],
      hint: '左の 点から 右へ 1 進むと、上か 下へ いくつ 進むかを 数える',
      explain: ['左の 点から 右へ ' + w + '、' + (h > 0 ? '上' : '下') + 'へ ' + v[0] * w + ' 進むと、右の 点に 着く', (w === 1 ? '右へ 1 で ' : a * w + ' ÷ 2 = ' + a + '。右へ 1 で ') + (h > 0 ? '上' : '下') + 'へ ' + v[0] + ' なので、答えは 傾き ' + a],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* ==================== かたむきの洞窟 2階 ==================== */

/* ---- かたむキツネ ---- */
types['hj-linear-rate'] = {
  name: '変化の割合', level: 2,
  gen: function (R) {
    /* 場面 0：「変化の割合」を 聞く 1：「傾き」を 聞く 2：水そうの 深さ 3：ろうそくの 長さ 4：山の 気温。3 と 4 は へる */
    const s = R.pick([0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 4]), h = s < 2 ? (R.chance(0.5) ? 1 : -1) : s === 2 ? 1 : -1;
    const v = pickUntil(function () { return s === 4 ? [6, R.int(2, 4)] : [R.int(2, s === 3 ? 4 : 9), R.int(2, 9)]; },
      function (v) { return v[0] !== v[1] && !(v[0] === 3 && v[1] === 2) && v[0] * v[1] - v[1] !== v[0]; }, [s === 4 ? 6 : 4, 3]);
    const m = v[0], d = v[1], e = m * d, a = h * m, ans = String(a);
    let n = 0; for (let r = e; r >= d; r -= d) n += h;     /* 検算：y の 分から x の 分を くり返し ひいて、何回 ひけるかを 数える */
    const M = [{ answers: [String(h * (e - d))], tag: 'rate-sub', msg: 'ひき算では なく、x が 1 増えた ときの ぶんを 出したか 見直そう' }];
    if (h < 0) M.push({ answers: [String(m)], tag: 'rate-sign', msg: 'y が へる ときの 数の 書き方を 見直そう' });
    if (e * d < 1000) M.push({ answers: [String(h * e * d)], tag: 'rate-mul', msg: 'かけるのか、同じ 大きさに 分けるのかを 見直そう' });
    const w = 'x が ' + d + ' 増えると y が ' + e + (h > 0 ? ' 増える。' : ' へる。');
    return {
      text: [w.replace('x が', '1次関数で、x が') + '変化の割合を 求めよ。', '直線の 上を 右へ 進む。' + w + 'この 直線の 傾きを 求めよ。', '水を 入れて x分後の 深さは ycm。' + w + '変化の割合を 求めよ。', '火を つけて x分後の ろうそくの 長さは ymm。' + w + '変化の割合を 求めよ。', '高さ xkm の 所の 気温は y度。' + w + '変化の割合を 求めよ。'][s],
      form: '□', answers: [ans],
      num: [n],
      hint: 'x が 1 増えると、y が いくつ 変わるかを 考える',
      explain: ['x が ' + d + ' 増えると、y は ' + h * e + ' だけ 変わる', h * e + ' ÷ ' + d + ' = ' + a + ' なので、答えは ' + a],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* ---- のぼりザカナ ---- */
types['hj-linear-dy'] = {
  name: 'yの増加量', level: 2,
  gen: function (R) {
    /* 場面 0：式だけ 1：「へる ときは マイナスを 付けて」と 書いた もの 2：水そう 3：ろうそく。h … 傾きの 符号。z が 真なら 数を 先に 書く */
    const s = R.pick([0, 0, 0, 0, 0, 1, 1, 1, 2, 3]), h = s < 2 ? (R.chance(0.5) ? 1 : -1) : s === 2 ? 1 : -1, z = s === 3 || s < 2 && R.chance(0.4);
    const v = pickUntil(function () { return [R.int(2, s === 3 ? 4 : 9), R.int(2, 9), s === 3 ? 10 * R.int(6, 15) : s === 2 ? R.int(5, 20) : R.pick([1, -1]) * R.int(1, 9)]; },
      function (v) { return v[0] !== v[1] && v[2] !== 0 && !(h > 0 && v[0] === 3 && v[1] === 4) && v[0] * v[1] !== v[0] + v[1]; }, [4, 3, s === 3 ? 90 : 7]);
    const m = v[0], d = v[1], b = v[2], a = h * m, u = a * d, ans = String(u), X = m + 'x', B = Math.abs(b);
    const E = z ? 'y = ' + b + (a < 0 ? ' - ' : ' + ') + X : 'y = ' + (a < 0 ? '-' : '') + X + (b < 0 ? ' - ' : ' + ') + B;
    const f = function (x) { return a * x + b; };
    const M = [], put = function (k, tag, msg) { if (k !== u && k !== 0 && !M.some(function (q) { return q.answers[0] === String(k); })) M.push({ answers: [String(k)], tag: tag, msg: msg }); };
    put(f(d), 'dy-value', 'y の 値では なく、変わった ぶんを 答えて いるか 見直そう');
    put(a, 'dy-one', 'x が 1 増えた ときの ぶんで 止まって いないか 見直そう');
    if (h < 0) put(-u, 'sign', 'y が 増えるのか へるのかを、符号で 表したか 見直そう');
    const w = 'x が ' + d + ' 増える とき、';
    return {
      text: [E + ' で、' + w + 'y の 増加量を 求めよ。', E + ' で、' + w + 'y は いくつ 変わるか。へる ときは マイナスを 付けて 答えよ。', '水を 入れて x分後の 深さは ycm で、' + E + '。' + w + 'y の 増加量を 求めよ。', '火を つけて x分後の ろうそくの 長さは ymm で、' + E + '。' + w + 'y の 増加量を 求めよ。'][s],
      form: '□', answers: [ans],
      num: [f(d + 3) - f(3)],     /* 検算：x が 3 の ときと、そこから d 増えた ときの y の 差 */
      hint: 'x が 1 増えると、y が いくつ 変わるかを 先に 見る',
      explain: ['x が 1 増えると、y は ' + a + ' だけ 変わる', 'それが ' + d + '回ぶんで ' + a + ' × ' + d + ' = ' + u + ' なので、答えは ' + u],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-linear-b'] = {
  name: '通る点から切片を求める', level: 2,
  gen: function (R) {
    const v = pickUntil(function () { return [R.pick([1, 1, -1]) * R.int(2, 6), R.pick([1, 1, -1]) * R.int(1, 5), R.pick([1, -1]) * R.int(1, 9)]; }, function (v) { const e = v[0] * v[1], y = e + v[2]; return y !== 0 && y !== v[2] && Math.abs(y) <= 25 && y !== v[1] && e + y !== v[2]; }, [3, 2, 4]), a = v[0], x = v[1], b = v[2], e = a * x, y = e + b, ans = String(b), s = R.chance(0.5);
    let f = y; for (let i = 0; i < Math.abs(x); i++) f -= x > 0 ? a : -a;     /* 検算：点から 1ずつ もどって、x = 0 の ときの y を 見る */
    const X = x < 0 ? '(' + x + ')' : String(x);
    return {
      text: s ? '直線 y = ' + a + 'x + b は、点 (' + x + ', ' + y + ') を 通る。b の 値を 求めよ。' : 'y = ' + a + 'x + b で、x = ' + x + ' の とき y = ' + y + '。b の 値を 求めよ。', form: 'b = □', answers: [ans],
      num: [f],
      hint: 'x と y の 数を 式に 入れると、b だけが 残る',
      explain: ['式に 入れると ' + y + ' = ' + a + ' × ' + X + ' + b', 'b = ' + y + (e < 0 ? ' + ' : ' - ') + Math.abs(e) + ' = ' + b + ' なので、答えは b = ' + b],
      mistakes: U.mistakes([ans], [{ answers: [String(y + e)], tag: 'move-sign', msg: '= を こえて 動かした 数の 符号を 見直そう' }, { answers: [String(y)], tag: 'b-as-y', msg: 'x が 0 の ときの y に なって いるか 見直そう' }, { answers: [String(y - a)], tag: 'b-one', msg: a + 'x は、' + a + ' と x の かけ算に なって いるか 見直そう' }])
    };
  }
};

/* ==================== かたむきの洞窟 ボス用 ==================== */

/* ---- 洞窟の登山家ナナメール ---- */
types['hj-linear-two'] = {
  name: '2点を通る直線の式', level: 3,
  gen: function (R) {
    /* h … 傾きの 符号、g … 切片の 符号（組を 先に 選ぶ）、e … 点の x に 負の 数を 入れるか。
       点の x は 0 に しない（切片が すぐに 分かって しまう ため）。x の 差 w は 1〜4 */
    const G = R.pick([[1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [1, -1], [1, -1], [-1, 1], [-1, 1], [-1, -1], [-1, -1], [-1, -1]]), h = G[0], g = G[1], e = R.chance(0.35), w = R.pick([1, 2, 2, 3, 3, 4]);
    const v = pickUntil(function () { return [R.int(2, 5), R.int(1, 9), e ? R.int(-4, -1) : R.int(1, 4)]; },
      function (v) {
        const a = h * v[0], b = g * v[1], p = v[2], q = p + w, y = a * p + b, t = a * q + b;
        return q !== 0 && Math.abs(q) <= 7 && Math.abs(y) <= 15 && Math.abs(t) <= 25 && y !== 0 && t !== 0 && a !== b && !(a === 2 && b === 1);
      }, e ? [3, h * g > 0 ? 7 : 7, w === 1 ? -2 : -1 - (w === 1 ? 1 : 0)] : [3, 5, 1]);
    const a = h * v[0], b = g * v[1], p = v[2], q = p + w, y = a * p + b, t = a * q + b, ans = [String(a), String(b)];
    const S = function (n) { return n < 0 ? '(' + n + ')' : String(n); }, F = function (n) { return n < 0 ? ' - ' + -n : ' + ' + n; };
    const M = [], put = function (i, j, tag, msg) { if (i !== 0 && !(i === a && j === b) && !M.some(function (k) { return k.answers[0] === String(i) && k.answers[1] === String(j); })) M.push({ answers: [String(i), String(j)], tag: tag, msg: msg }); };
    put(a, y, 'two-y-as-b', '切片は、x が 0 の ときの y に なって いるか 見直そう');
    put(-a, y + a * p, 'two-slope-sign', '右へ 進む とき、y が 増えるか へるかを 見直そう');
    put(a, y + a * p, 'two-b-sign', 'b を 求める ときに、動かした 数の 符号を 見直そう');
    return {
      text: '2点 (' + p + ', ' + y + ')、(' + q + ', ' + t + ') を 通る 直線の 式を y = ax + b と する。a と b の 値を 求めよ。',
      form: 'a = □、b = □', answers: ans,
      num: [(y - t) / (p - q), (y * q - t * p) / (q - p)],     /* 検算：b は、2点から 1つの 計算で 出す べつの 式 */
      hint: '先に、x が いくつ 増えて、y が いくつ 変わったかを 見る',
      explain: ['x は ' + w + ' 増えて、y は ' + (t - y) + ' 変わるので、a = ' + (t - y) + ' ÷ ' + w + ' = ' + a, 'y = ' + a + 'x + b に x = ' + p + ' を 入れて、' + a + ' × ' + S(p) + ' + b = ' + y, 'b = ' + y + F(-a * p) + ' = ' + b + '。答えは a = ' + a + '、b = ' + b],
      mistakes: U.mistakes(ans, M)
    };
  }
};

types['hj-linear-cross'] = {
  name: '2直線の交点', level: 3,
  gen: function (R) {
    /* 交点 (x, y) を 先に 決めて、2つの 傾き a、c から 式を 作る。d が 真なら 傾きの 符号は ちがう。交点の 場所 g も 先に 選ぶ */
    const d = R.chance(0.58), g = R.pick([[1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [-1, 1], [-1, 1], [1, -1], [1, -1], [-1, -1]]), h = R.chance(0.5) ? 1 : -1;
    const v = pickUntil(function () { return [g[0] * R.int(1, 5), g[1] * R.int(1, 9), h * R.int(1, 4), (d ? -h : h) * R.int(1, 4)]; },
      function (v) {
        const b = v[1] - v[2] * v[0], k = v[1] - v[3] * v[0];
        return v[0] !== v[1] && v[2] !== v[3] && Math.abs(v[2] - v[3]) >= 2 && b !== 0 && k !== 0 && b !== k && Math.abs(b) <= 15 && Math.abs(k) <= 15 && !(v[0] === 2 && v[1] === 3);
      }, [g[0] * 1, g[1] * 5, h * 1, d ? -h * 2 : h * 3]);
    const x = v[0], y = v[1], a = v[2], c = v[3], b = y - a * x, k = y - c * x, ans = [String(x), String(y)];
    const L = function (n) { return (n === 1 ? '' : n === -1 ? '-' : n) + 'x'; }, F = function (n) { return n < 0 ? ' - ' + -n : ' + ' + n; }, P = function (n) { return n < 0 ? '(' + n + ')' : String(n); };
    const up = a > c, n = up ? a - c : c - a, r = up ? k - b : b - k, A = L(a) + F(b), C = L(c) + F(k);     /* n は、x を まとめた ときの 前の 数（正） */
    const M = [], put = function (i, j, tag, msg) { if (Math.round(i) === i && Math.abs(j) < 1000 && !(i === x && j === y) && !M.some(function (m) { return m.answers[0] === String(i) && m.answers[1] === String(j); })) M.push({ answers: [String(i), String(j)], tag: tag, msg: msg }); };
    put(y, x, 'coord-swap', '横の 数と 縦の 数の 順番を 見直そう');
    put(r, a * r + b, 'cross-div-forget', 'x の 前の 数で わったか 見直そう');
    put((b + k) / (up ? a - c : a - c), a * (b + k) / (a - c) + b, 'move-sign', '= を こえて 動かした 数の 符号を 見直そう');
    let s = null; for (let i = -9; i <= 9; i++) if (a * i + b === c * i + k) s = [i, c * i + k];     /* 検算：x を 1つずつ 入れて、2つの 式の y が 同じに なる 所を さがす */
    const Q = a === 1 ? String(x) : a === -1 ? '-' + P(x) : a + ' × ' + P(x);
    return {
      text: 'つぎの 2つの 直線の、交点の 座標を 求めよ。', expr: 'y = ' + A + '、y = ' + C, form: '( □ , □ )', answers: ans,
      num: s,
      hint: '交点では、2つの 式の y が 同じ 数に なる',
      explain: [A + ' = ' + C + ' を 解く', (up ? '' : '右に x を 集めて ') + L(n).replace(/^x$/, 'x') + ' = ' + r + ' なので、x = ' + r + ' ÷ ' + n + ' = ' + x, 'y = ' + (a === -1 && x > 0 ? '-' + x : Q) + F(b) + ' = ' + y + '。答えは ( ' + x + ' , ' + y + ' )'],
      mistakes: U.mistakes(ans, M)
    };
  }
};

/* はじまりの大地 ③ 変化の川  問題の型 その4（22回目）
   ほうぶつの塔 6型。1階の 2型は level 1、2階の 2型は 2、ボス用の 2型は 3。
   U と pickUntil は、コースファイルの先頭に ある 前提。拡張子は .txt だが、中身は JavaScript。
   決まり … 答えは、いつも 整数。a を 答える 空欄に 1、-1、0 は 入らない。
             画面に 1x^2、-1x^2、0x は 出さない。前の 数が 1、-1 の ときは x^2、-x^2 と 書く。
             追加の キーは なし。分数で しか 打てない 誤答は 入れない。
             符号や 場面は 先に 選び、そのあとで 数を 選ぶ。かたよりを なくす ため。
   どの型も、問題は 自作。 */

/* ==================== ほうぶつの塔 1階 ==================== */

/* ---- ほうぶつセンザンコウ ---- */
types['hj-para-val'] = {
  name: 'y = ax² のyの値', level: 1,
  gen: function (R) {
    /* 場面 0：式だけ 1：坂を ころがる ボール 2：正方形の タイル 3：落ちる ボール（y = 5x^2 は 本当の 落ち方に 近い）。
       場面 1〜3 は 正の 数だけ */
    const s = R.pick([0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 3]), sa = s === 0 && R.chance(0.45) ? -1 : 1, sx = s === 0 && R.chance(0.6) ? -1 : 1;
    const v = pickUntil(function () { return [s === 1 ? R.pick([2, 3]) : s === 2 ? R.int(2, 6) : s === 3 ? 5 : R.pick([1, 2, 3, 4, 5, 10]), R.pick([2, 3, 4, 5, 6, 10])]; },
      function (v) { return v[0] * v[1] * v[1] <= (s === 3 ? 125 : 100 * v[0]) && (v[1] < 6 || v[0] < 4 || v[1] === 10) && !(v[0] === 2 && v[1] === 3) && !(v[0] === 1 && v[1] === 2) && (s !== 1 || v[1] < 7); }, [s === 3 ? 5 : 3, 4]);
    const a = sa * v[0], p = sx * v[1], q = p * p, y = a * q, ans = String(y);
    const X = (a === 1 ? '' : a === -1 ? '-' : a) + 'x^2', P = p < 0 ? '(' + p + ')^2' : p + '^2';
    let k = 0; for (let i = 0; i < v[1]; i++) for (let j = 0; j < v[1]; j++) k += a;     /* 検算：縦 |x|、横 |x| の マスに a を 1つずつ 置いて 足す */
    const M = [], put = function (n, tag, msg) { if (n !== y && !M.some(function (m) { return m.answers[0] === String(n); })) M.push({ answers: [String(n)], tag: tag, msg: msg }); };
    if (a !== 1 && a !== -1) put(a * a * q, 'para-order', '前の 数まで 2乗して いないか 見直そう');
    put(a * p * 2, 'para-double', '2乗と 2倍を まちがえて いないか 見直そう');
    if (a < 0 || p < 0) put(-y, 'sign', 'マイナスの 数を 2つ かけた ときの 符号を 見直そう');
    return {
      text: ['y = ' + X + ' で、', '坂を ころがる ボールが、x秒間に ym 進む。y = ' + X + ' で、', '1辺が xcm の 正方形の タイルを ' + a + 'まい しく。その 広さを y と すると、y = ' + X + '。', 'ボールを 落とすと、x秒間に およそ ym 落ちる。y = ' + X + ' で、'][s] + 'x = ' + p + ' の とき、y の 値を 求めよ。',
      form: 'y = □', answers: [ans],
      num: [k],
      hint: '先に x を 2乗して、そのあとで 前の 数を かける',
      explain: ['先に 2乗して、' + P + ' = ' + q, a === 1 ? 'y = x^2 なので、答えは y = ' + y : a === -1 ? 'y = -x^2 なので、マイナスを 付けて、答えは y = ' + y : a + ' × ' + q + ' = ' + y + ' なので、答えは y = ' + y],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* ---- ひらきヒトデ ---- */
types['hj-para-a'] = {
  name: 'y = ax² の式を決める', level: 1,
  gen: function (R) {
    /* 場面 0：式だけ 1：「2乗に 比例し」の 文 2：坂を ころがる ボール 3：正方形の タイル。場面 2、3 は 正の 数だけ */
    const s = R.pick([0, 0, 0, 0, 0, 1, 1, 1, 2, 3]), sa = s < 2 && R.chance(0.45) ? -1 : 1, sx = s < 2 && R.chance(0.5) ? -1 : 1;
    const v = pickUntil(function () { return [s === 2 ? R.pick([2, 3]) : R.int(2, 7), R.pick([2, 3, 4, 5, 6, 10])]; },
      function (v) { return (v[0] < 6 || v[1] < 5 || v[1] === 10) && !(v[0] === 2 && v[1] === 3); }, [3, 4]);
    const a = sa * v[0], p = sx * v[1], q = p * p, y = a * q, ans = String(a), P = p < 0 ? '(' + p + ')^2' : p + '^2';
    const T = 'x = ' + p + ' の とき y = ' + y + '。';
    let k = 0; for (let r = Math.abs(y); r >= q; r -= q) k += sa;     /* 検算：y から x の 2乗を くり返し ひいて、何回 ひけるかを 数える */
    const M = [], put = function (n, tag, msg) { if (Math.round(n) === n && n !== a && n !== 0 && !M.some(function (m) { return m.answers[0] === String(n); })) M.push({ answers: [String(n)], tag: tag, msg: msg }); };
    put(y / p, 'para-no-square', 'x を 2乗してから わったか 見直そう');
    put(y / (2 * p), 'para-double', '2乗と 2倍を まちがえて いないか 見直そう');
    if (y < 0 || p < 0) put(-a, 'sign', 'x を 2乗した 数の 符号を 見直そう');
    return {
      text: ['y = ax^2 で、' + T, 'y は x の 2乗に 比例し、' + T + 'y = ax^2 と 書くとき、', '坂を ころがる ボールが、x秒間に ym 進む。y = ax^2 で、' + T, '1辺が xcm の 正方形の タイルを しいた 広さを y と する。y = ax^2 で、' + T][s] + 'a の 値を 求めよ。',
      form: 'a = □', answers: [ans],
      num: [k],
      hint: '先に x の 2乗を 計算する。a に その 数を かけると y',
      explain: ['x の 2乗は ' + P + ' = ' + q + ' なので、' + y + ' = a × ' + q, 'a = ' + y + ' ÷ ' + q + ' = ' + a + ' なので、答えは a = ' + a],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-para-x'] = {
  name: 'y = ax² のxの値', level: 1,
  gen: function (R) {
    /* 場面 0：式だけ 1：坂の ボール 2：正方形の タイル。y は 200 まで */
    const s = R.pick([0, 0, 0, 1, 2]), h = s === 0 && R.chance(0.3) ? -1 : 1, v = pickUntil(function () { return [R.int(1, 6), R.int(2, 10)]; }, function (v) { return v[0] * v[1] * v[1] <= 200 && v[0] !== v[1] && (s !== 2 || v[0] > 1); }, [2, 3]), m = v[0], x = v[1], a = h * m, q = x * x, y = a * q, ans = String(x), E = 'y = ' + (a === 1 ? '' : a === -1 ? '-' : a) + 'x^2';
    let f = 0; for (let i = 1, t = y / a; t > 0; i += 2) { t -= i; f++; }     /* 検算：き数を 順に ひいて いく 回数 */
    return {
      text: [E + ' で、y = ' + y + ' に なる 正の 数 x を 求めよ。', '坂を ころがる ボールが、x秒間に ym 進む。' + E + ' で、y = ' + y + ' に なるのは、x が いくつの ときか。', '1辺が xcm の 正方形の タイルを ' + m + 'まい しくと、広さは ycm^2。' + E + ' で、y = ' + y + ' の とき、x の 値を 求めよ。'][s], form: 'x = □', answers: [ans],
      num: [f],
      hint: '先に x^2 が いくつかを 出す。つぎに、2乗して その 数に なる 数を さがす',
      explain: [m === 1 && h === 1 ? 'x^2 = ' + q : 'x^2 = ' + y + ' ÷ ' + (a < 0 ? '(' + a + ')' : a) + ' = ' + q, x + ' × ' + x + ' = ' + q + ' なので、答えは x = ' + x],
      mistakes: U.mistakes([ans], [{ answers: [String(q)], tag: 'para-no-root', msg: 'x^2 の 値で 止まって いないか 見直そう' }, q % 2 === 0 ? { answers: [String(q / 2)], tag: 'sq-double', msg: '2 で わるのでは なく、2乗して なる 数を さがしたか 見直そう' } : null])
    };
  }
};

/* ==================== ほうぶつの塔 2階 ==================== */

/* ---- ほうぶつセンザンコウ ---- */
types['hj-para-dir'] = {
  name: 'グラフの形を選ぶ', level: 2,
  gen: function (R) {
    /* 選ぶ 問題。w … 0：上に 開く 1：下に 開く 2：右上がりの 直線 3：右下がりの 直線（1次関数は 3割くらい） */
    const w = R.pick([0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3]), h = w % 2 === 0 ? 1 : -1, n = R.int(1, 9), a = h * n, c = R.chance(0.35) ? 0 : R.pick([1, -1]) * R.int(1, 9), q = w < 2;
    const E = 'y = ' + (a === 1 ? '' : a === -1 ? '-' : a) + (q ? 'x^2' : 'x' + (c === 0 ? '' : (c < 0 ? ' - ' : ' + ') + Math.abs(c)));
    const f = function (x) { return q ? a * x * x : a * x + c; };
    const W = ['上に 開く 曲線', '下に 開く 曲線', '右上がりの 直線', '右下がりの 直線'];
    const D = { tag: 'para-sign', msg: 'x^2 の 前の 符号を 見直そう' }, L = { tag: 'para-as-line', msg: 'x が 2乗に なって いるか どうかを 見直そう' }, S = { tag: 'line-sign', msg: 'x の 前の 符号を 見直そう' };
    return {
      text: 'つぎの 式の グラフは、どの 形か。', expr: E,
      choices: W.map(function (t, i) { const m = q ? (i < 2 ? D : L) : (i < 2 ? L : S); return i === w ? { text: t, ok: true } : { text: t, tag: m.tag, msg: m.msg }; }),
      verify: function () {     /* 検算：x が -2、0、2 の ときの y を くらべる。直線なら、0 の ときの y は ちょうど まん中 */
        const l = f(-2), m = f(0), r = f(2);
        return (l + r === 2 * m ? (r > l ? 2 : 3) : (l + r > 2 * m ? 0 : 1)) === w;
      },
      hint: 'x^2 が あるかを 見る。つぎに、前の 符号を 見る',
      explain: q ? ['x^2 が あるので、グラフは 曲線', 'x^2 の 前の 符号は ' + (a > 0 ? 'プラス' : 'マイナス') + 'なので、答えは ' + W[w]] : ['x^2 が ないので、グラフは 直線', 'x の 前の 符号は ' + (a > 0 ? 'プラス' : 'マイナス') + 'なので、答えは ' + W[w]]
    };
  }
};

/* ---- へんかカワセミ ---- */
types['hj-para-rate-step'] = {
  name: '増加量から変化の割合', level: 2,
  gen: function (R) {
    /* g … 0：「x = 1 で y = 2」の 書き方 1：「y は 2 から 18 まで」の 書き方。y の 値は、はじめから 書いて ある。
       e … x の 小さい 方が 負か */
    const g = R.pick([0, 1]), h = R.chance(0.58) ? 1 : -1, e = R.chance(0.42);
    const v = pickUntil(function () { return [R.pick([1, 1, 2, 2, 3, 4]), e ? R.int(-5, -1) : R.int(0, 4), R.pick([1, 2, 2, 3, 3, 4, 5])]; },
      function (v) { const p = v[1], q = p + v[2]; return p + q !== 0 && q <= 6 && v[0] * Math.max(p * p, q * q) <= 75 && Math.abs(v[0] * (p + q)) >= 2 && !(v[0] === 1 && p === 1 && q === 3); }, [2, e ? -4 : 1, 3]);
    const a = h * v[0], p = v[1], q = p + v[2], y = a * p * p, z = a * q * q, d = q - p, m = (z - y) / d, ans = String(m);
    const E = 'y = ' + (a === 1 ? '' : a === -1 ? '-' : a) + 'x^2', S = function (n) { return n < 0 ? '(' + n + ')' : String(n); };
    const M = [], put = function (n, tag, msg) { if (Math.round(n) === n && n !== m && n !== 0 && !M.some(function (k) { return k.answers[0] === String(n); })) M.push({ answers: [String(n)], tag: tag, msg: msg }); };
    put(z - y, 'rate-dy-only', 'y の 増えた ぶんを、x の 増えた ぶんで わったか 見直そう');
    put((z + y) / d, 'rate-plus', 'y の 増えた ぶんは、ひき算で 出したか 見直そう');
    if (M.length < 2) put(-m, 'sign', 'あとの y から 前の y を ひいたか 見直そう');
    return {
      text: (g === 0 ? E + ' は、x = ' + p + ' で y = ' + y + '、x = ' + q + ' で y = ' + z + '。この 間の ' : E + ' で、x が ' + p + ' から ' + q + ' まで 増えると、y は ' + y + ' から ' + z + ' まで 変わる。') + '変化の割合を 求めよ。',
      form: '□', answers: [ans],
      num: [a * (p + q)],     /* 検算：y = ax^2 の 変化の割合は a × (p + q) でも 出る */
      hint: 'y が 変わった ぶんを、x が 増えた ぶんで わる',
      explain: ['x は ' + d + ' 増えて、y は ' + z + ' - ' + S(y) + ' = ' + (z - y) + ' 変わる', (z - y) + ' ÷ ' + d + ' = ' + m + ' なので、答えは ' + m],
      mistakes: U.mistakes([ans], M.slice(0, 3))
    };
  }
};

types['hj-para-width'] = {
  name: '曲線のひらき方をくらべる', level: 2,
  gen: function (R) {
    /* 前の 数の、符号を 取った 大きさが いちばん 大きい ものが、いちばん せまい。半分くらいは、答えの 前の 数が マイナス（数の 大小だけで 選ぶと まちがえる） */
    const P = R.shuffle([[0.25, '{1/4}'], [0.5, '{1/2}'], [1, ''], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [8, '8']]).slice(0, 3).map(function (p) { return { k: p[0], g: R.chance(0.5) ? 1 : -1, s: p[1] }; });
    const S = P.slice().sort(function (p, q) { return q.k - p.k; }), w = S[0], E = function (p) { return 'y = ' + (p.g < 0 ? '-' : '') + p.s + 'x^2'; }, V = function (p) { return p.s || '1'; };
    return {
      text: 'つぎの 3つの グラフの 中で、ひらき方が いちばん せまい ものは どれか。', expr: P.map(E).join('、'),
      choices: P.map(function (p) { return p === w ? { text: E(p), ok: true } : { text: E(p), tag: p === S[2] ? 'para-width-rev' : 'para-width', msg: p === S[2] ? '前の 数が 大きいと、せまく なるのか どうかを 見直そう' : '+ と - を 外して、数の 大きさだけを くらべよう' }; }), cols: 1,
      verify: function () { const d = P.map(function (p) { return Math.sqrt(4 / p.k); }), i = P.indexOf(w); return d.every(function (x, j) { return j === i || x > d[i]; }); },     /* 検算：もとから 4 だけ はなれた 高さでの はばを くらべる */
      hint: 'x^2 の 前の 数の、符号を 外した 大きさを くらべる',
      explain: ['符号を 外した 大きさは、' + P.map(V).join('、'), '大きいほど、ひらき方は せまい。答えは ' + E(w)]
    };
  }
};

/* ==================== ほうぶつの塔 ボス用 ==================== */

/* ---- 塔の花火師ホウブツマル ---- */
types['hj-para-range'] = {
  name: 'yの変域', level: 3,
  gen: function (R) {
    /* 範囲 p ≦ x ≦ q。o が 真（6割）なら、間に 0 が 入る。入らない とき、t が 真なら どちらも 負。h … a の 符号 */
    const o = R.chance(0.6), t = R.chance(0.5), h = R.chance(0.55) ? 1 : -1;
    const v = pickUntil(function () { return [R.int(1, 5), R.int(1, 5), R.int(1, 6)]; },
      function (v) { return v[1] !== v[2] && (o || v[1] < v[2]) && v[0] * Math.max(v[1] * v[1], v[2] * v[2]) <= 100 && !(v[0] === 2 && v[1] === 3 && v[2] === 2); }, [2, 1, 4]);
    const a = h * v[0], p = o ? -v[1] : t ? -v[2] : v[1], q = o ? v[2] : t ? -v[1] : v[2], y = a * p * p, z = a * q * q;
    const hi = Math.max(y, z, o ? 0 : y), lo = Math.min(y, z, o ? 0 : y), ans = [String(hi), String(lo)];
    const E = (a === 1 ? '' : a === -1 ? '-' : a) + 'x^2';
    let k = -9999, l = 9999; for (let i = p; i <= q; i++) { k = Math.max(k, a * i * i); l = Math.min(l, a * i * i); }     /* 検算：範囲の 中の 整数を 1つずつ 入れて、いちばん 大きい 数と 小さい 数を さがす */
    const M = [], put = function (i, j, tag, msg) { if (!(i === hi && j === lo) && !M.some(function (m) { return m.answers[0] === String(i) && m.answers[1] === String(j); })) M.push({ answers: [String(i), String(j)], tag: tag, msg: msg }); };
    if (o) put(Math.max(y, z), Math.min(y, z), 'range-ends', '両はしだけで なく、範囲の 中に ある x も 見たか 見直そう');
    else put(h > 0 ? hi : 0, h > 0 ? 0 : lo, 'range-zero', 'x の 範囲に 0 が 入って いるか 見直そう');
    if (h < 0) put(-lo, -hi, 'sign', 'x^2 の 前の 符号を 見直そう');
    put(lo, hi, 'range-swap', '最大値と 最小値を 逆に 書いて いないか 見直そう');
    return {
      text: 'y = ' + E + ' で、' + p + ' ≦ x ≦ ' + q + ' の とき、y の 最大値と 最小値を 求めよ。',
      form: '最大値 □、最小値 □', answers: ans,
      num: [k, l],
      hint: 'グラフを かいて、範囲の 中で いちばん 高い 所と 低い 所を さがす',
      explain: ['両はしの y は、x = ' + p + ' で ' + y + '、x = ' + q + ' で ' + z, o ? 'x の 範囲に 0 が 入って いて、x = 0 では y = 0' : 'x の 範囲に 0 は 入って いないので、両はしを くらべる', '答えは 最大値 ' + hi + '、最小値 ' + lo],
      mistakes: U.mistakes(ans, M)
    };
  }
};

types['hj-para-rate'] = {
  name: 'y = ax² の変化の割合', level: 3,
  gen: function (R) {
    /* 場面 0：変化の割合 1：曲線の 上の 2点を 通る 直線の 傾き 2：坂を ころがる ボールの 平均の 速さ（正の 数だけ）。
       y の 値は 自分で 計算する。e … x の 小さい 方が 負か */
    const s = R.pick([0, 0, 0, 0, 0, 1, 1, 2, 2]), h = s < 2 && R.chance(0.53) ? -1 : 1, e = s < 2 && R.chance(0.53);
    const v = pickUntil(function () { return [s === 2 ? R.pick([2, 3]) : R.pick([1, 2, 2, 3, 3, 4]), e ? R.int(-5, -1) : R.int(s === 2 ? 1 : 0, 4), R.pick([2, 2, 3, 3, 4, 5])]; },
      function (v) { const p = v[1], q = p + v[2]; return p + q !== 0 && q <= 7 && v[0] * Math.max(p * p, q * q) <= 110 && Math.abs(v[0] * (p + q)) >= 2 && !(v[0] === 2 && p === 1 && q === 3); }, [3, e ? -4 : 1, 3]);
    const a = h * v[0], p = v[1], q = p + v[2], y = a * p * p, z = a * q * q, d = q - p, m = (z - y) / d, ans = String(m);
    const E = 'y = ' + (a === 1 ? '' : a === -1 ? '-' : a) + 'x^2', S = function (n) { return n < 0 ? '(' + n + ')' : String(n); };
    const M = [], put = function (n, tag, msg) { if (Math.round(n) === n && n !== m && n !== 0 && !M.some(function (k) { return k.answers[0] === String(n); })) M.push({ answers: [String(n)], tag: tag, msg: msg }); };
    put(z - y, 'rate-dy-only', 'y の 増えた ぶんを、x の 増えた ぶんで わったか 見直そう');
    put(a, 'rate-as-linear', 'x^2 の 前の 数が、そのまま 変化の割合に なる わけでは ない');
    put(a * d, 'rate-square-diff', 'x の 差を 使う 前に、y の 値を 2つとも 出したか 見直そう');
    if (M.length < 3) put(-m, 'sign', 'あとの y から 前の y を ひいたか 見直そう');
    return {
      text: [E + ' で、x が ' + p + ' から ' + q + ' まで 増える ときの 変化の割合を 求めよ。', E + ' の グラフの 上に、x が ' + p + ' の 点と、x が ' + q + ' の 点が ある。この 2点を 通る 直線の 傾きを 求めよ。', '坂を ころがる ボールが、x秒間に ym 進む。' + E + ' の とき、' + p + '秒後から ' + q + '秒後までの 平均の 速さは 秒速 何m か。'][s],
      form: ['□', '傾き □', '秒速 □ m'][s], answers: [ans],
      num: [a * (p + q)],     /* 検算：y = ax^2 の 変化の割合は a × (p + q) でも 出る */
      hint: '先に、x が ' + p + ' と ' + q + ' の ときの y を 出す',
      explain: ['x = ' + p + ' で y = ' + y + '、x = ' + q + ' で y = ' + z, 'x は ' + d + ' 増えて、y は ' + z + ' - ' + S(y) + ' = ' + (z - y) + ' 変わる', (z - y) + ' ÷ ' + d + ' = ' + m + ' なので、答えは ' + ['', '傾き ', '秒速 '][s] + m + (s === 2 ? ' m' : '')],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* はじまりの大地 ③ 変化の川  問題の型 その5（22回目）
   かたよりの神殿 7型。1階の 3型は level 1、2階の 2型は 2、ボス用の 2型は 3。
   U と pickUntil は、コースファイルの先頭に ある 前提。拡張子は .txt だが、中身は JavaScript。
   決まり … 答えは 整数。hj-rel-freq だけ 小数（第2位まで）で、keys: ['.'] を 付ける。
             hj-prob-one と hj-prob-dice2 は 約分した 分数で、keys: ['分数'] を 付ける。約分して いない 答えの 扱いは、数の浜の 分数の 型と 同じ。
             四分位数は、中央値を のぞいて 前半と 後半に 分け、それぞれの 中央値を 使う。
             人の 数は「にん」と 書く。
   どの型も、問題は 自作。 */

/* ==================== かたよりの神殿 1階 ==================== */

/* ---- ちゅうおうチーター ---- */
types['hj-median'] = {
  name: '中央値', level: 1,
  gen: function (R) {
    /* 場面 0：数だけ 1：ゲームの 点 2：ふくろの どんぐり 3：ひもの 長さ。k … 数の 数（5、6、7）。
       はじめから 小さい順（大きい順）には ならべない。6つの ときは、まん中 2つの 平均が 整数に なる もの */
    const s = R.pick([0, 0, 1, 2, 3]), k = R.pick([5, 5, 6, 6, 7]);
    const up = function (a, b) { return a - b; };
    const mid = function (x) { const y = x.slice().sort(up); return k === 6 ? (y[2] + y[3]) / 2 : y[(k - 1) / 2]; };
    const x = pickUntil(function () { const y = []; for (let i = 0; i < k; i++) y.push(R.int(1, 20)); return y; },
      function (y) {
        const z = y.slice().sort(up), m = mid(y);
        return y.every(function (n, i) { return y.indexOf(n) === i; }) && Math.round(m) === m && y.join() !== z.join() && y.join() !== z.slice().reverse().join() && (k === 6 ? (y[2] + y[3]) / 2 !== m : y[(k - 1) / 2] !== m);
      }, k === 5 ? [8, 15, 3, 6, 11] : k === 6 ? [9, 2, 14, 5, 7, 12] : [10, 4, 17, 2, 8, 13, 5]);
    const z = x.slice().sort(up), m = mid(x), t = x.reduce(function (a, b) { return a + b; }, 0), ans = String(m), L = x.join('、'), u = ['', '点', 'こ', 'cm'][s];
    let c = 0; for (let v = 1; v <= 20 && c === 0; v++) { const a = x.filter(function (n) { return n < v; }).length, b = x.filter(function (n) { return n > v; }).length; if (a === b && (k === 6 ? v - z[2] === z[3] - v : x.indexOf(v) >= 0)) c = v; }     /* 検算：小さい 数と 大きい 数の 個数が 同じに なる 所を さがす */
    const M = [], put = function (n, tag, msg) { if (Math.round(n) === n && n !== m && !M.some(function (q) { return q.answers[0] === String(n); })) M.push({ answers: [String(n)], tag: tag, msg: msg }); };
    put(k === 6 ? (x[2] + x[3]) / 2 : x[(k - 1) / 2], 'median-unsorted', '先に 小さい順に ならべたか 見直そう');
    if (k === 6) put(z[2], 'median-one-side', 'まん中の 数が 2つ ある ときの 出し方を 見直そう');
    put(t / k, 'median-mean', '平均では なく、まん中の 数を 答えて いるか 見直そう');
    const W = function (w) { return L.replace(/、/g, w + '、') + w; };
    return {
      text: [L + ' の 中央値を 求めよ。', 'ゲームを ' + k + '回 して、' + W('点') + 'を とった。点の 中央値を 求めよ。', k + 'つの ふくろに、どんぐりが ' + W('こ') + ' 入って いる。どんぐりの 数の 中央値を 求めよ。', k + 'つの ひもの 長さは、' + W('cm') + '。長さの 中央値を 求めよ。'][s],
      form: s === 0 ? '□' : '□ ' + u, answers: [ans],
      num: [c],
      hint: '小さい順に ならべて、両はしから 1つずつ 消して いく',
      explain: ['小さい順に ならべると ' + z.join('、'), (k === 6 ? 'まん中の 2つは ' + z[2] + ' と ' + z[3] + '。(' + z[2] + ' + ' + z[3] + ') ÷ 2 = ' + m + ' なので' : 'まん中は ' + (k + 1) / 2 + '番目なので') + '、答えは ' + m + (u && ' ' + u)],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-class-val'] = {
  name: '階級値', level: 1,
  gen: function (R) {
    /* 場面 0：数だけ 1：テストの 点 2：ボール投げの きょり 3：みかんの 重さ 4：くきの 長さ。w … 階級の はば（答えが 小数に ならない ように、ぐう数だけ） */
    const s = R.pick([0, 0, 1, 2, 3, 4]), w = R.pick(s === 1 ? [10, 10, 20] : s === 2 ? [4, 6, 10] : s === 3 ? [10, 20] : s === 4 ? [2, 4, 6, 10] : [4, 6, 10, 20, 50]);
    const v = pickUntil(function () { return w * R.int(s === 3 ? 4 : 0, 12); }, function (v) { return v + w <= [600, 100, 60, 200, 60][s] && !(v === 10 && w === 10) && v + w / 2 !== w; }, s === 3 ? 80 : 3 * w);
    const m = v + w / 2, h = v + w, u = ['', '点', 'm', 'g', 'cm'][s], ans = String(m);
    let c = 0; for (let i = v, j = h; i <= j; i++, j--) c = i;     /* 検算：両はしから 1ずつ 近づけて、出会う 所を さがす */
    const M = [{ answers: [String(v)], tag: 'class-low', msg: '階級の はしでは なく、まん中の 値か 見直そう' }, { answers: [String(h)], tag: 'class-high', msg: '階級の 大きい 方の はしを 答えて いないか 見直そう' }];
    if (w !== v && w !== h) M.push({ answers: [String(w)], tag: 'class-width', msg: '階級の はばを 答えて いないか 見直そう' });
    return {
      text: [v + '以上 ' + h + '未満の', 'テストの 点を まとめた 表が ある。' + v + '点以上 ' + h + '点未満の', 'ボール投げの きょりを まとめた 表が ある。' + v + 'm以上 ' + h + 'm未満の', 'みかんの 重さを まとめた 表が ある。' + v + 'g以上 ' + h + 'g未満の', '花の くきの 長さを まとめた 表が ある。' + v + 'cm以上 ' + h + 'cm未満の'][s] + ' 階級の、階級値を 求めよ。',
      form: s === 0 ? '□' : '□ ' + u, answers: [ans],
      num: [c],
      hint: '階級値は、階級の ちょうど まん中の 値',
      explain: [v + ' から ' + h + ' までの はばは ' + w + '。その 半分は ' + w / 2, v + ' + ' + w / 2 + ' = ' + m + ' なので、答えは ' + m + (u && ' ' + u)],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* ---- たまたまダチョウ ---- */
types['hj-rel-freq'] = {
  name: '相対度数', level: 1,
  gen: function (R) {
    /* 場面 0：たまご 1：ボール投げ 2：学校までの 道のり 3：魚の 長さ。n … 全体（100 に そろえやすい 数）、c … 100 に そろえた ときの 数 */
    const s = R.pick([0, 1, 2, 3]), n = R.pick([10, 10, 20, 25, 50, 200]);
    const c = pickUntil(function () { return n === 200 ? R.int(2, 45) : 100 / n * R.int(1, n === 10 ? 9 : n === 20 ? 19 : 24); }, function (c) { return c < 95 && c !== 50 && c !== n; }, 40);
    const k = c * n / 100, ans = String(c / 100), F = function (i) { return String(Math.round(i) / 100); };
    let r = 0; for (let i = 0; i < k; i++) r += 1 / n;     /* 検算：1つ分の 割合を、度数の 数だけ 足す */
    const M = [{ answers: [F(100 - c)], tag: 'rel-rest', msg: '残りの 方の 割合を 答えて いないか 見直そう' }];
    if (c % 10 !== 0) M.push({ answers: [String(c / 10)], tag: 'rel-point', msg: '小数点の 位置を 見直そう' });
    else M.push({ answers: [String(c / 1000)], tag: 'rel-point', msg: '小数点の 位置を 見直そう' });
    if (Math.round(n / k * 100) === n / k * 100) M.push({ answers: [String(n / k)], tag: 'rel-inverse', msg: 'どちらを どちらで わるかを 見直そう' });
    return {
      text: ['たまご ' + n + 'この 重さを はかると、60g以上 65g未満の 階級に ' + k + 'こ 入った。', n + 'にんで ボール投げを すると、20m以上 25m未満の 階級に ' + k + 'にん 入った。', n + 'にんに 学校までの 道のりを 聞くと、1km以上 2km未満の 階級に ' + k + 'にん 入った。', 'つった 魚 ' + n + 'ひきの 長さを はかると、15cm以上 20cm未満の 階級に ' + k + 'ひき 入った。'][s] + 'この 階級の 相対度数を、小数で 求めよ。',
      form: '□', answers: [ans], keys: ['.'],
      num: [r],
      hint: '相対度数は、その 階級の 数が、全体の どれだけに あたるか',
      explain: [n === 200 ? '全体の 200 を 100 に すると 半分。' + k + ' も 半分で ' + c : '全体の ' + n + ' を 100 に すると ' + 100 / n + '倍。' + k + ' も ' + 100 / n + '倍で ' + c, c + ' ÷ 100 = ' + ans + ' なので、答えは ' + ans],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* ==================== かたよりの神殿 2階 ==================== */

/* ---- はこひげアザラシ ---- */
types['hj-quartile-box'] = {
  name: '箱ひげ図から四分位範囲を読む', level: 2,
  gen: function (R) {
    /* g … 0：四分位範囲（6割まで） 1：範囲 2：中央値。e … 目もり 1つ分。値は いつも 目もりの 上 */
    const g = R.pick([0, 0, 0, 0, 0, 1, 1, 2, 2]), e = R.pick([1, 2, 5, 10]);
    const v = pickUntil(function () { return [R.int(0, 3), R.int(1, 3), R.int(1, 3), R.int(1, 3), R.int(1, 3)]; },
      function (v) { return v[0] + v[1] + v[2] + v[3] + v[4] <= 10 && !(e === 2 && v.join() === '1,1,1,1,1'); }, [1, 2, 1, 3, 2]);
    const x = []; let t = 0; for (let i = 0; i < 5; i++) { t += v[i]; x.push(e * t); }
    const m = g === 0 ? x[3] - x[1] : g === 1 ? x[4] - x[0] : x[2], ans = String(m), W = ['四分位範囲', '範囲', '中央値'][g];
    let c = 0; if (g === 2) for (let i = 0; i < v[0] + v[1] + v[2]; i++) c += e; else for (let i = x[g === 0 ? 1 : 0]; i < x[g === 0 ? 3 : 4]; i += e) c += e;     /* 検算：目もりを 1つずつ 数える */
    const M = [], put = function (n, tag, msg) { if (n !== m && n > 0 && !M.some(function (q) { return q.answers[0] === String(n); })) M.push({ answers: [String(n)], tag: tag, msg: msg }); };
    if (g === 0) { put(x[4] - x[0], 'box-range', 'ひげの はしでは なく、箱の はしを 見たか 見直そう'); put(x[3] - x[2], 'box-half', '箱の 中の 線では なく、箱の 両はしを 見たか 見直そう'); put(x[3], 'box-stop', '右はしの 数だけで、止まって いないか 見直そう'); }
    if (g === 1) { put(x[3] - x[1], 'box-iqr', '箱の はしでは なく、ひげの はしを 見たか 見直そう'); put(x[4], 'box-stop', '右はしの 数だけで、止まって いないか 見直そう'); }
    if (g === 2) { put((x[0] + x[4]) / 2 === Math.round((x[0] + x[4]) / 2) ? (x[0] + x[4]) / 2 : 0, 'box-center', '図の まん中では なく、箱の 中の 線を 見たか 見直そう'); put(x[1], 'box-left', '箱の はしでは なく、箱の 中の 線を 見たか 見直そう'); }
    return {
      text: '図の 箱ひげ図の、' + W + 'を 求めよ。', fig: { type: 'boxplot', rows: [{ label: 'すう', v: x }], axis: [0, 10 * e, e] },
      form: '□', answers: [ans],
      num: [c],
      hint: ['四分位範囲は、箱の 左はしから 右はしまでの はば', '範囲は、左の ひげの はしから、右の ひげの はしまで', '中央値は、箱の 中に ある 線の 所'][g],
      explain: [g === 0 ? '箱の 左はしは ' + x[1] + '、右はしは ' + x[3] : g === 1 ? 'ひげの 左はしは ' + x[0] + '、右はしは ' + x[4] : '箱の 中の 線は、' + x[2] + ' の 目もりの 所', g === 2 ? 'そこが データの まん中なので、答えは ' + m : (g === 0 ? x[3] + ' - ' + x[1] : x[4] + ' - ' + x[0]) + ' = ' + m + ' なので、答えは ' + m],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* ---- たまたまダチョウ ---- */
types['hj-prob-one'] = {
  name: '確率（1回だけの場合）', level: 2,
  gen: function (R) {
    /* 場面 0：さいころ 1：ふくろの 玉 2：番号の カード 3：くじ 4：ルーレット。
       n … 起こり方の 数、k … 当てはまる 数、o … よく ある まちがいの 数 */
    const s = R.pick([0, 1, 1, 2, 2, 3, 4]), A = [], B = [];
    let n = 6, k = 0, o = -1, T = '';
    if (s === 0 || s === 2) {
      n = s === 0 ? 6 : R.pick([8, 9, 10, 12, 15, 20]);
      const g = R.pick(s === 0 ? [0, 0, 1, 1, 2, 3, 5] : [0, 1, 2, 3, 3, 4]);
      const d = g === 0 || g === 1 ? pickUntil(function () { return R.int(2, n - 1); }, function (d) { return !(s === 0 && g === 0 && d === 3); }, 4) : g === 3 ? R.pick(s === 0 ? [3] : n < 12 ? [3, 4] : [3, 4, 5]) : g === 5 ? 6 : 0;
      const f = function (i) { return g === 0 ? i >= d : g === 1 ? i <= d : g === 2 ? i % 2 === 0 : g === 3 ? i % d === 0 : g === 4 ? i % 2 === 1 : d % i === 0; };
      for (let i = 1; i <= n; i++) if (f(i)) A.push(i); else B.push(i);
      k = A.length; o = g === 0 || g === 1 ? k - 1 : -1;
      const w = [d + '以上', d + '以下', 'ぐう数', d + ' の 倍数', 'き数', d + ' の 約数'][g];
      T = s === 0 ? 'さいころを 1回 投げる。' + w + 'の 目が 出る 確率を 求めよ。' : '1 から ' + n + ' までの 番号の カードが 1まいずつ ある。1まい 引いて、' + w + 'の カードが 出る 確率を 求めよ。';
    } else if (s === 1) {
      const v = pickUntil(function () { return [R.int(1, 7), R.int(1, 7), R.pick([0, 0, 1, 2, 3])]; }, function (v) { return v[0] !== v[1] + v[2] && v[0] + v[1] + v[2] >= 5 && v[0] + v[1] + v[2] <= 15; }, [3, 4, 1]);
      k = v[0]; n = v[0] + v[1] + v[2]; o = -2 - v[1] - v[2];
      const c = R.pick([['赤い', '白い', '青い'], ['白い', '赤い', '青い'], ['青い', '白い', '赤い']]);
      T = c[0] + ' 玉が ' + v[0] + 'こ、' + c[1] + ' 玉が ' + v[1] + 'こ' + (v[2] ? '、' + c[2] + ' 玉が ' + v[2] + 'こ' : '') + ' 入った ふくろから、玉を 1こ 取り出す。' + c[0] + ' 玉が 出る 確率を 求めよ。';
    } else {
      const v = pickUntil(function () { return s === 3 ? [R.pick([10, 12, 15, 20, 24, 30, 50]), R.int(2, 12)] : [R.pick([8, 10, 12]), R.int(1, 7)]; }, function (v) { return v[1] * 2 < v[0]; }, [12, 4]), g = R.chance(0.3);
      n = v[0]; k = g ? n - v[1] : v[1]; o = g ? -1 : -2 - (n - v[1]);
      T = s === 3 ? 'くじが ' + n + 'まい あり、その 中に 当たりが ' + v[1] + 'まい ある。1まい 引いて、' + (g ? 'はずれが' : '当たりが') + ' 出る 確率を 求めよ。' : '円の 板を 同じ 大きさの ' + n + 'こに 分け、' + v[1] + 'こに 色を ぬった。回した 板が 止まる とき、はりが ' + (g ? '色の ない 所を' : '色の ある 所を') + ' さす 確率を 求めよ。';
    }
    const ans = U.fracStr(k, n), M = [], put = function (a, b, tag, msg) { const t = a > 0 && a < b ? U.fracStr(a, b) : ''; if (t && t !== ans && !M.some(function (q) { return q.answers[0] === t; })) M.push({ answers: [t], tag: tag, msg: msg }); };
    if (o > 0) put(o, n, 'prob-edge', '「以上」や「以下」に、その 数を 入れたか 見直そう');
    if (o < -2) put(k, -2 - o, 'prob-odds', '下に 書くのは、全部の 数に なって いるか 見直そう');
    put(n - k, n, 'prob-rest', '当てはまらない 方の 確率を 答えて いないか 見直そう');
    if (k > 1) put(1, n, 'prob-count', '当てはまる ものを 全部 数えたか 見直そう');
    return {
      text: T, form: '□', answers: [ans], keys: ['分数'],
      num: [1 - (n - k) / n],     /* 検算：1 から、当てはまらない 方の 確率を ひく */
      hint: '起こり方は 全部で いくつか。その うち、当てはまるのは いくつか',
      explain: ['起こり方は 全部で ' + n + '通り。当てはまるのは ' + (A.length > 0 && A.length <= 6 ? A.join('、') + ' の ' : '') + k + '通り', (ans === k + '/' + n ? '{' + k + '/' + n + '} は もう 約分できないので' : '{' + k + '/' + n + '} を 約分して') + '、答えは ' + U.am(ans)],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-prob-count'] = {
  name: '確率からまい数を求める', level: 2,
  gen: function (R) {
    /* 場面 0：くじ 1：玉 2：カード。確率 p/q から 数を もどす。t … 全部の 数 */
    const s = R.int(0, 2), v = pickUntil(function () { return [R.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [1, 6], [5, 6], [1, 10], [3, 10]]), R.int(2, 10)]; }, function (v) { return v[0][1] * v[1] <= 50 && v[0][1] * v[1] >= 8 && v[0][0] * 2 !== v[0][1] + 0; }, [[1, 4], 5]), p = v[0][0], q = v[0][1], t = q * v[1], k = p * v[1], ans = String(k), F = '{' + p + '/' + q + '}';
    let c = 0; for (let i = 0; i < t; i++) if (i % q < p) c++;     /* 検算：q こずつに 分けて、p こずつ 数える */
    return {
      text: ['くじが ' + t + 'まい あり、その 中に 当たりが ある。1まい 引いて、当たりが 出る 確率は ' + F + '。当たりは 何まい あるか。', 'ふくろに 玉が ' + t + 'こ 入って いる。1こ 取り出して 赤い 玉が 出る 確率は ' + F + '。赤い 玉は 何こ あるか。', 'カードが ' + t + 'まい ある。1まい 引いて、星の カードが 出る 確率は ' + F + '。星の カードは 何まい あるか。'][s], form: s === 1 ? '□ こ' : '□ まい', answers: [ans],
      num: [c],
      hint: '全部の ' + t + ' を、分母の 数で 同じ 大きさに 分ける',
      explain: [t + ' ÷ ' + q + ' = ' + v[1] + ' で、1つ分は ' + v[1], p === 1 ? 'その 1つ分なので、答えは ' + k : 'その ' + p + 'つ分で ' + v[1] + ' × ' + p + ' = ' + k + '。答えは ' + k],
      mistakes: U.mistakes([ans], [{ answers: [String(t - k)], tag: 'prob-rest', msg: '当てはまらない 方の 数を 答えて いないか 見直そう' }, { answers: [String(v[1])], tag: 'prob-one-part', msg: '1つ分で 止まって いないか 見直そう' }, { answers: [String(q)], tag: 'prob-den', msg: '分母の 数を そのまま 答えて いないか 見直そう' }])
    };
  }
};

/* ==================== かたよりの神殿 ボス用 ==================== */

/* ---- 神殿のハコヒゲ仙人 ---- */
types['hj-prob-dice2'] = {
  name: 'さいころ2個の確率', level: 3,
  gen: function (R) {
    /* g … 0：和 1：差 2：積 3：同じ 目、両方が ぐう数 など 4：和が いくつ以下、以上 5：少なくとも 1つ。
       大きい さいころと 小さい さいころに 分けて、36通りを 全部 調べる */
    const g = R.pick([0, 0, 0, 1, 1, 2, 2, 3, 4, 4, 5]);
    const d = g === 0 ? R.pick([3, 4, 6, 7, 8, 9, 10, 11]) : g === 1 ? R.int(1, 4) : g === 2 ? R.pick([4, 6, 8, 10, 12, 15, 18, 20, 24, 30]) : g === 3 ? R.int(0, 3) : g === 4 ? R.pick([3, 4, 5, 9, 10, 11]) : R.int(1, 6);
    const f = function (a, b) { return g === 0 ? a + b === d : g === 1 ? Math.abs(a - b) === d : g === 2 ? a * b === d : g === 3 ? (d === 0 ? a === b : d === 1 ? a % 2 === 0 && b % 2 === 0 : d === 2 ? a >= 5 && b >= 5 : a % 3 === 0 && b % 3 === 0) : g === 4 ? (d < 7 ? a + b <= d : a + b >= d) : a === d || b === d; };
    const L = []; let half = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (f(a, b)) { L.push('(' + a + ', ' + b + ')'); if (a <= b) half++; }
    const k = L.length, ans = U.fracStr(k, 36);
    let r = 0; for (let a = 1; a <= 6; a++) { let c = 0; for (let b = 1; b <= 6; b++) if (f(a, b)) c++; r += c / 6 / 6; }     /* 検算：大きい さいころの 目ごとに 確率を 出して 足す */
    const M = [], put = function (a, b, tag, msg) { const t = a > 0 && a < b ? U.fracStr(a, b) : ''; if (t && t !== ans && !M.some(function (q) { return q.answers[0] === t; })) M.push({ answers: [t], tag: tag, msg: msg }); };
    put(half, 36, 'dice-order', '(1, 2) と (2, 1) を、べつの 出方として 数えたか 見直そう');
    put(k, 12, 'dice-total', '2つの さいころの 出方が、全部で 何通りかを 見直そう');
    put(36 - k, 36, 'prob-rest', '当てはまらない 方の 確率を 答えて いないか 見直そう');
    if (M.length < 3 && k > 1) put(k - 1, 36, 'dice-miss', '表を 見て、数え忘れが ないか 見直そう');
    const W = [ '出る 目の 和が ' + d + ' に なる', '出る 目の 差が ' + d + ' に なる', '出る 目の 積が ' + d + ' に なる', ['2つとも 同じ 目が 出る', '2つとも ぐう数の 目が 出る', '2つとも 5以上の 目が 出る', '2つとも 3 の 倍数の 目が 出る'][d], '出る 目の 和が ' + d + (d < 7 ? '以下' : '以上') + 'に なる', '少なくとも 1つは ' + d + ' の 目が 出る'][g];
    return {
      text: '大きい さいころと 小さい さいころを、1回ずつ 投げる。' + W + ' 確率を 求めよ。',
      form: '□', answers: [ans], keys: ['分数'],
      num: [r],
      hint: '6 × 6 の 表を かいて、当てはまる ますに 印を 付ける',
      explain: ['大きい さいころが 6通り、小さい さいころも 6通りなので、出方は 6 × 6 = 36通り', '当てはまるのは ' + (k <= 6 ? L.join('、') + ' の ' : '表の 中に ') + k + '通り', (ans === k + '/36' ? '{' + k + '/36} は もう 約分できないので' : '{' + k + '/36} を 約分して') + '、答えは ' + U.am(ans)],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-quartile-calc'] = {
  name: 'データから四分位範囲を求める', level: 3,
  gen: function (R) {
    /* n … データの 数（7、8、9、11）。場面 0：数だけ 1：ゲームの 点 2：ひもの 長さ。
       n が 奇数なら 中央値を のぞき、前半と 後半の 中央値を 第1、第3四分位数と する。どちらも 整数に なる もの */
    const n = R.pick([7, 7, 8, 9, 11]), s = R.pick([0, 0, 1, 2]), h = Math.floor(n / 2);
    const med = function (y) { const l = y.length; return l % 2 ? y[(l - 1) / 2] : (y[l / 2 - 1] + y[l / 2]) / 2; };
    const x = pickUntil(function () { const y = [R.int(1, 5)]; for (let i = 1; i < n; i++) y.push(y[i - 1] + R.pick([1, 1, 2, 2, 3, 4])); return y; },
      function (y) { const a = med(y.slice(0, h)), b = med(y.slice(n - h)); return Math.round(a) === a && Math.round(b) === b && y[n - 1] <= 40 && y.join() !== '2,3,5,6,8,9,12'; },
      n === 7 ? [3, 4, 6, 9, 10, 13, 15] : n === 8 ? [2, 4, 6, 7, 10, 11, 13, 16] : n === 9 ? [1, 3, 5, 6, 8, 11, 12, 14, 17] : [2, 3, 5, 6, 8, 9, 11, 14, 15, 17, 20]);
    const a = med(x.slice(0, h)), b = med(x.slice(n - h)), c = med(x), m = b - a, ans = String(m), L = x.join('、'), u = ['', '点', 'cm'][s];
    const at = function (p) { return h % 2 ? x[p + (h - 1) / 2] : x[p + h / 2 - 1] + (x[p + h / 2] - x[p + h / 2 - 1]) / 2; };     /* 検算：四分位数の 場所を、番号で じかに 読む */
    const M = [], put = function (k, tag, msg) { if (Math.round(k) === k && k !== m && k > 0 && !M.some(function (q) { return q.answers[0] === String(k); })) M.push({ answers: [String(k)], tag: tag, msg: msg }); };
    put(x[n - 1] - x[0], 'quartile-range', '最大値と 最小値の 差に なって いないか 見直そう');
    put(b, 'quartile-stop', '四分位数を 答えて、止まって いないか 見直そう');
    put(b - c, 'quartile-half', '中央値からでは なく、第1四分位数から はかったか 見直そう');
    const W = function (w) { return L.replace(/、/g, w + '、') + w; }, P = function (y) { return y.join('、'); };
    const Q = function (y, z) { return h % 2 ? String(z) : '(' + y[h / 2 - 1] + ' + ' + y[h / 2] + ') ÷ 2 = ' + z; };
    return {
      text: ['小さい順に ならべた ' + n + 'この データ ' + L + ' の', 'ゲームを ' + n + '回 した。点を 小さい順に ならべると、' + W('点') + '。点の', 'ひもの 長さを、小さい順に ならべると、' + W('cm') + '。長さの'][s] + ' 四分位範囲を 求めよ。',
      form: s === 0 ? '□' : '□ ' + u, answers: [ans],
      num: [at(n - h) - at(0)],
      hint: '中央値で 前半と 後半に 分けて、それぞれの まん中を さがす',
      explain: ['前半 ' + P(x.slice(0, h)) + ' の まん中は、' + Q(x.slice(0, h), a), '後半 ' + P(x.slice(n - h)) + ' の まん中は、' + Q(x.slice(n - h), b), b + ' - ' + a + ' = ' + m + ' なので、答えは ' + m + (u && ' ' + u)],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* はじまりの大地 ③ 変化の川  問題の型 その6（22回目）
   もやの水門（最後のボス） 3型。どれも level 4。これで 変化の川の 型が 全部 そろう。
   U と pickUntil は、コースファイルの先頭に ある 前提。拡張子は .txt だが、中身は JavaScript。
   決まり … 答えは 全部 整数。hj-linear-area は、2つの 軸と 交わる 所も 整数。y = -1x や y = 1x の 形は 出さない。
             hj-pct-word は 筆算を しなくても 解ける 数だけ。hj-sample-est の 答えは 10 の 倍数だけ。
   どの型も、問題は 自作。 */

/* ==================== もやの水門 最後のボス ==================== */

/* ---- 水門の番人ヘンカーン ---- */
types['hj-linear-area'] = {
  name: '直線と座標軸で囲む三角形', level: 4,
  gen: function (R) {
    /* 直線 y = ax + b（b は 正）。h … 傾きの 符号。-1 なら 右がわ、1 なら 左がわに 三角形が できる。
       n … 底辺の 長さ（x軸と 交わる 所までの 長さ） */
    const h = R.chance(0.5) ? 1 : -1;
    const v = pickUntil(function () { return [R.pick([1, 2, 2, 3, 3, 4, 5]), R.int(1, 8)]; },
      function (v) { const b = v[0] * v[1]; return b >= 3 && b <= 24 && b * v[1] % 2 === 0 && b * v[1] <= 120 && !(h === -1 && v[0] === 2 && v[1] === 3); }, [2, 4]);
    const a = h * v[0], n = v[1], b = v[0] * n, p = -h * n, m = n * b / 2, ans = String(m);
    const E = 'y = ' + (a === 1 ? '' : a === -1 ? '-' : a) + 'x + ' + b;
    let c = 0; for (let i = 0; i < n; i++) c += (b - v[0] * i + b - v[0] * (i + 1)) / 2;     /* 検算：はば 1 の たての おびに 分けて、面積を 足す */
    const M = [], put = function (k, tag, msg) { if (Math.round(k) === k && k !== m && !M.some(function (q) { return q.answers[0] === String(k); })) M.push({ answers: [String(k)], tag: tag, msg: msg }); };
    put(n * b, 'area-no-half', '長方形では なく、三角形の 面積に なって いるか 見直そう');
    put(v[0] * b / 2, 'area-slope-base', '傾きの 数を、底辺の 長さに 使って いないか 見直そう');
    put(b * b / 2, 'area-same-side', '底辺の 長さを、x軸と 交わる 所から 出したか 見直そう');
    return {
      text: '直線 ' + E + ' と、x軸、y軸で 囲まれた 三角形の 面積を 求めよ。',
      form: '□', answers: [ans],
      num: [c],
      hint: '先に、直線が x軸、y軸と 交わる 所を さがす',
      explain: ['y軸とは y = ' + b + ' の 所、x軸とは x = ' + p + ' の 所で 交わる', '底辺の 長さは ' + n + '、高さは ' + b, n + ' × ' + b + ' ÷ 2 = ' + m + ' なので、答えは ' + m],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-pct-word'] = {
  name: '割引後の値段', level: 4,
  gen: function (R) {
    /* 割引（へる）と 割増（ふえる）を 半分ずつ。それぞれ 場面は 3つ。
       T … もとの 値段、p … 何%か。w … もとに する 小さい まとまり（10% か 25%） */
    const off = R.chance(0.5), s = R.pick([0, 1, 2]), p = R.pick([10, 20, 20, 25, 30, 30, 40, 50]), w = p === 25 ? 25 : 10;
    const T = pickUntil(function () { return p === 25 ? R.pick([200, 400, 800, 1200, 1600, 2000]) : R.pick([150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000, 3000]); },
      function (T) { return (T % 100 === 0 || p === 20 || p === 40) && !(off && T === 800 && p === 20) && T * p / 100 !== T - p && !(T === 200 && p === 50); }, 400);
    const q = off ? 100 - p : 100 + p, t = T * w / 100, k = q / w, d = T * p / 100, m = t * k, ans = String(m);
    const text = off ? ['定価 ' + T + '円の ぼうしを、' + p + '%引きで 買う。はらう お金は 何円か。', '水族館の 入館料は、ふだんは ' + T + '円。雨が ふると ' + p + '%引きに なる。雨の ときの 入館料は 何円か。', 'いつもは ' + T + '円の べんとうが、夜に なると ' + p + '%引きに なる。夜の 値段は 何円か。'][s]
      : [T + '円で 仕入れた 品物に、' + p + '%の 利益を 足して 売る。売る 値段は 何円か。', 'お祭りの 会費は、去年は ' + T + '円。今年は、去年の ' + p + '%増しに する。今年の 会費は 何円か。', '昼は ' + T + '円の 乗り物が、夜は ' + p + '%増しに なる。夜の 値段は 何円か。'][s];
    const o = off ? ['定価', 'ふだんの 入館料', 'いつもの 値段'][s] : ['仕入れた 値段', '去年の 会費', '昼の 値段'][s];
    const M = [], put = function (n, tag, msg) { if (n > 0 && n !== m && !M.some(function (z) { return z.answers[0] === String(n); })) M.push({ answers: [String(n)], tag: tag, msg: msg }); };
    put(d, 'pct-change-only', '変わった ぶんだけを 答えて いないか 見直そう');
    put(off ? T - p : T + p, 'pct-as-amount', '% の 数を、そのまま 円と 考えて いないか 見直そう');
    put(off ? T + d : T - d, 'pct-off-on', 'もとより 高く なるのか、安く なるのかを 見直そう');
    return {
      text: text, form: '□ 円', answers: [ans],
      num: [off ? T - d : T + d],     /* 検算：変わる ぶんを 出して、もとの 値段から ひく、または 足す */
      hint: 'もとの 値段を 100% と 見て、何% に なるかを 先に 考える',
      explain: [o + 'を 100% と 見ると、100 ' + (off ? '-' : '+') + ' ' + p + ' = ' + q + ' で、' + q + '%', w + '% は ' + T + ' ÷ ' + 100 / w + ' = ' + t + ' で、' + t + '円', t + ' × ' + k + ' = ' + m + ' なので、答えは ' + m + ' 円'],
      mistakes: U.mistakes([ans], M)
    };
  }
};

types['hj-sample-est'] = {
  name: '標本から全体の数を推定する', level: 4,
  gen: function (R) {
    /* 場面 0：箱の 玉 1：工場の 部品 2：畑の いも 3：花の たね。
       n … 取り出した 数、c … 全体が その 何倍か、k … 取り出した 中で 当てはまる 数。答えは k × c で、10 の 倍数 */
    const s = R.pick([0, 1, 2, 3]);
    const v = pickUntil(function () { return [R.pick([10, 20, 25, 30, 40, 50]), R.pick([5, 6, 8, 10, 15, 20, 25, 30, 40, 50]), s === 3 ? R.int(4, 19) : R.int(2, 9)]; },
      function (v) {
        const n = v[0], c = v[1], k = v[2];
        return k * c % 10 === 0 && n * c >= 200 && n * c <= 2000 && n * c % 100 === 0 && n !== c && k !== c && k * c !== n && (s === 3 ? k * 2 > n && k < n : s === 1 ? k * 5 <= n : k * 2 < n) && (k < 10 || c % 10 === 0) && !(n === 20 && c === 10 && k === 3);
      }, s === 3 ? [10, 30, 8] : [40, 20, 6]);
    const n = v[0], c = v[1], k = v[2], N = n * c, m = k * c, ans = String(m);
    const M = [], put = function (z, tag, msg) { if (z > 0 && z !== m && !M.some(function (q) { return q.answers[0] === String(z); })) M.push({ answers: [String(z)], tag: tag, msg: msg }); };
    put(n * k, 'sample-times-n', '全体が、取り出した 数の 何倍かを 使ったか 見直そう');
    put(c, 'sample-stop', '何倍かを 出した 所で、止まって いないか 見直そう');
    put(N - m, 'sample-rest', '聞かれて いるのは どちらの 数かを 見直そう');
    const W = ['赤い 玉', '不良品', '200g以上の いも', '芽を 出す たね'][s];
    return {
      text: ['箱に、赤い 玉と 白い 玉が 合わせて ' + N + '個 ある。よく まぜて ' + n + '個 取り出すと、赤い 玉は ' + k + '個。赤い 玉は 全体で およそ 何個と 考えられるか。',
        '工場で 作った 部品 ' + N + '個から、くじで ' + n + '個を 選んで 調べると、不良品が ' + k + '個 あった。全体の 不良品は、およそ 何個と 考えられるか。',
        '畑で とれた いも ' + N + '個から、くじで ' + n + '個を 選んで はかると、200g以上の いもが ' + k + '個 あった。全体では、200g以上の いもは およそ 何個と 考えられるか。',
        '花の たね ' + N + '個から、くじで ' + n + '個を 選んで まくと、' + k + '個が 芽を 出した。' + N + '個 全部を まくと、およそ 何個が 芽を 出すと 考えられるか。'][s],
      form: 'およそ □ 個', answers: [ans],
      num: [k / n * N],     /* 検算：取り出した 中での 割合を、全体の 数に かける */
      hint: '取り出した 中での 割合は、全体でも だいたい 同じと 考える',
      explain: ['全体は、取り出した 数の ' + N + ' ÷ ' + n + ' = ' + c + ' で、' + c + '倍', W + 'も、だいたい ' + c + '倍 あると 考える', k + ' × ' + c + ' = ' + m + ' なので、答えは およそ ' + m + ' 個'],
      mistakes: U.mistakes([ans], M)
    };
  }
};

/* ==================== お手本 ====================
 * はじめて 出る 型の 前に 1回だけ 見せる(書き方は docs/course-format.md の「お手本」)。文と 式は 先生の 資料「6_川のお手本」の まま。図は 資料の「図の案」どおり。
 * 長い 式の \n は、幅 320 の 画面で 切れない ように = の 前で 行を かえる しるし(文字は 資料の まま) */
/* 図の 道具(くり返し 使う 書き方を まとめた もの) */
const tp = function (at, top, bottom, o) { const s = function (t) { return t ? t.split(' ') : null; }; return Object.assign({ type: 'tape', at: at.split(' ').map(Number), top: s(top), bottom: s(bottom) }, o || {}); };      // 2つの 目もりの テープ
const blk = function (base) { return function (parts, o) { return Object.assign({ type: 'blocks', parts: parts }, base, o || {}); }; };                      // マスに 分けた 長方形
const grid = function (base) { return function (rows, o) { return Object.assign({ type: 'grid', cols: rows[0].length, rows: rows }, base, o || {}); }; };      // 数の表(2段)
const times = function (n, x) { const l = []; for (let i = 0; i < n; i++) l.push(x); return l; };
const gBlue = function (n, o) { return blk({ pad: [66, 78], head: true })([Object.assign({ g: times(n, 'bbbyyyyy'), left: 'あお 12', right: 'きいろ 20' }, o || {})]); };
const gBead = function (n, row, o) { return blk({ pad: [66, 78], u: 26 })([Object.assign({ g: times(n, row) }, o || {})]); };
const gCookie = function (row, under) { return { type: 'bars', bars: [{ g: [row], over: [[3, '540えん']], under: under, tight: true }] }; };
const gPile = function (cols, o) { return blk({ pad: [8, 106], u: 11, w: 30, gap: 26 })(cols.map(function (c) { return { g: c.split('') }; }), o); };                  // たてに 積んだ 列(上の マスから)
const rect = function (h, w, left, top, num) { return { g: times(h, new Array(w + 1).join('b')), left: left, top: top, in: num }; };
const gRect = blk({ pad: [32, 14], head: true, u: 22 }), gSq = blk({ pad: [30, 14], head: true, gap: 34, u: 30, under: '' }), SQ4 = rect(2, 2, '2', '2', '4');
const XYS = ['x', 'y'], X3 = ['1', '2', '5'], X4 = ['0', '1', '2', '3'], X6 = ['0', '1', '2', '3', '4', '5'];
const gProp = grid({ side: XYS, pad: [30, 5], arc: [] }), gStep = grid({ side: XYS, pad: [30, 5], arc: [], arc0: false }), gTwo = grid({ side: XYS, pad: [30, 80] });
const gDy = grid({ side: XYS, pad: [30, 5], arc: [], arc0: false, arc2: true }), gPa = grid({ side: XYS, pad: [30, 5], head: ['', '', ''] }), gRs = grid({ side: XYS, pad: [30, 84], arc: [] });
const gSam = grid({ side: ['ぜんぶ', 'あか'], head: ['とりだした', 'ぜんたい'], pad: [60, 5], arc: [] }), T30 = [[0, 0, 1, '×30'], [1, 0, 1, '×30']];
const next = function (n, s) { const l = []; for (let i = 0; i < n; i++) l.push([1, i, i + 1, s]); return l; }, P3 = next(5, '+3'), P2 = next(3, '+2');
/* 方眼の グラフ。問題の 図(geo の grid と strong の 軸)と 同じ 見え方。dot 点、to 矢印、ln まっすぐな 線、cv y = ax^2 の 曲線、ring 丸で 囲む、tx 文字、tri 三角形 */
const gf = function (items, o) { return { type: 'geo', pad: 20, maxH: 230, view: [-5.5, -5.5, 5.5, 5.5], items: [{ t: 'grid', x: [-5, 5], y: [-5, 5] }, Object.assign({ t: 'axis', x: [-5.5, 5.5], y: [-5.5, 5.5], strong: true, zero: '0', num: [[-5, 5], [-5, 5]] }, o || {})].concat(items) }; };
const gTall = function (items) { return { type: 'geo', pad: 20, maxH: 230, items: [{ t: 'grid', x: [-4, 5], y: [-1, 9] }, { t: 'axis', x: [-4.5, 5.5], y: [-1.5, 9.5], strong: true, zero: '0', num: [[5], [5]] }].concat(items) }; };
const dot = function (x, y, label, pos) { return Object.assign({ t: 'point', p: [x, y], color: 'acc' }, label ? { label: label, pos: pos } : {}); };
const to = function (x0, y0, x1, y1, o) { return Object.assign({ t: 'arrow', a: [x0, y0], b: [x1, y1] }, o || {}); };
const ln = function (x0, y0, x1, y1) { return { t: 'seg', a: [x0, y0], b: [x1, y1], color: 'acc2', w: 2.6 }; };
const cv = function (a, x0, x1, dim) { return { t: 'curve', pts: M.geo.parabola(a, 0, 0, x0, x1), color: dim ? 'dim' : 'acc2', w: dim ? 1.8 : 3, dash: dim }; };
const ring = function (x, y) { return { t: 'ring', p: [x, y] }; }, tx = function (x, y, s) { return { t: 'text', p: [x, y], s: s, color: 'acc', size: 15 }; }, tri = function (x, y) { return { t: 'poly', pts: [[0, 0], [x, 0], [0, y]], fill: true, color: 'acc2' }; };
const LA = ln(-1, -5, 2, 4), LB = ln(-4.7 / 3, -5.7, 6.7 / 3, 5.7), LC = [ln(-3, -5, 2, 5), ln(-1, 5, 5, -1)], TL1 = ln(-0.5, 9, 4.5, -1), SEP = { t: 'text', p: [-2.1, -2], s: 'せっぺん', color: 'acc', size: 14 }, PALE = { color: 'dim', w: 2, dash: true };
const DP = [dot(-2, 4), dot(-1, 1), dot(0, 0), dot(1, 1), dot(2, 4)], CV0 = cv(1, -2, 2, true), UP4 = { t: 'seg', a: [0, 0], b: [0, 4], color: 'acc3', w: 7 }, Z0 = tx(0.6, -0.8, '0'), NOZ = { zero: '' };      // NOZ: 点の 下に 0 を 書くので、軸の 0 は 書かない
const ball = function (t, o) { return Object.assign({ type: 'balls', t: Array.isArray(t) ? t : t.split(' ') }, o || {}); }, D7 = '3 4 6 9 10 13 15', OV = { over: null }, ROOM = { over: null, under: null };      // 丸
const cls = function (o) { return Object.assign({ type: 'span', from: 20, to: 30 }, o); };                                                                      // 数直線
const hako = function (o) { return Object.assign({ type: 'boxplot', rows: [{ label: 'すう', v: [2, 6, 8, 14, 18] }], axis: [0, 20, 2], over: null }, o); };           // 箱ひげ図
const dice = function (mark, label) { return { type: 'dice', mark: mark, label: label, name: ['おおきい', 'ちいさい'] }; };                                          // さいころ 2つの 表
const otehon = {
  /* ---- くらべの草原・はやせの草原 ---- */
  'hj-ratio-simplify': {
    title: '小さい 数の 比に 直す',
    think: ['12 : 20 は、12 と 20 の 割合を くらべる 書き方。', '前も 後ろも 同じ 数で わると、割合は 変わらない。'],
    q: '12 : 20', fig: gBlue(4),
    steps: [
      { e: '12 ÷ 2 : 20 ÷ 2 = 6 : 10', t: '前も 後ろも 2 で わる', fig: gBlue(4, { box: [0, 1], top: '6 : 10' }) },
      { e: '6 ÷ 2 : 10 ÷ 2 = 3 : 5', t: 'まだ 2 で われる', fig: gBlue(4, { box: [0, 0], top: '3 : 5' }) },
      { e: '12 : 20 = 3 : 5', t: 'もう われない。いちばん 簡単な 比', fig: gBlue(4, { each: true }) }],
    ans: '3 : 5',
    after: [
      { head: '30 : 48 なら', e: '30 ÷ 6 : 48 ÷ 6 = 5 : 8', t: '一度に 6 で わっても よい', fig: null }],
    next: '両方を われる 数を さがそう'
  },
  'hj-ratio-blank': {
    title: '同じ 割合の 比を 作る',
    think: ['前と 後ろに 同じ 数を かけても、割合は 変わらない。', '両方の 数が 分かって いる 方で、何倍に なったかを 見る。'],
    q: '2 : 3 = x : 12', fig: gBead(1, 'bbyyy'),
    steps: [
      { e: '3 × 4 = 12', t: '後ろは 3 から 12 へ、4倍', fig: gBead(4, 'wwyyy', { right: 'きいろ 12' }) },
      { e: '2 × 4 = 8', t: '前も 同じ 4倍に する', fig: gBead(4, 'bbyyy', { left: 'あお 8', right: 'きいろ 12' }) },
      { e: '2 : 3 = 8 : 12', t: 'x は 8' }],
    ans: 'x = 8',
    after: [
      { head: '20 : 12 = x : 3 なら', e: '20 ÷ 4 = 5', t: '後ろを 4 で わったので、前も 4 で', fig: null },
      { head: 'ビーズの 問題なら', e: '4 : 3 = 20 : 15', t: 'どちらの 色を 聞かれたかを 見る', fig: null }],
    next: '前も 後ろも、同じ 数を かけよう'
  },
  'hj-pct-ten': {
    title: '10% の いくつ分か',
    think: ['全体を 100% と 考える。10こに 分けた 1つ分が 10%。', '30% は、10% が 3つ分。だから、10% の 大きさを 3倍する。'],
    q: '貯金 400円の 10% は 40円。では、30% は 何円か。', fig: tp('0 100', '0% 100%', '0えん 400えん'),
    steps: [
      { e: '400 ÷ 10 = 40', t: '10こに 分けた 1つ分が 10%', fig: tp('0 10 100', '0% 10% 100%', '0えん 40えん 400えん', { cut: 10, fill: [0, 10] }) },
      { e: '10 × 3 = 30', t: '30% は、10% が 3つ分', fig: tp('0 10 30 100', '0% 10% 30% 100%', '0えん 40えん ？ 400えん', { cut: 10, fill: [0, 30] }) },
      { e: '40 × 3 = 120', t: '円も 3つ分。120円に なる', fig: tp('0 10 30 100', '0% 10% 30% 100%', '0えん 40えん 120えん 400えん', { cut: 10, fill: [0, 30] }) }],
    ans: '120 円',
    after: [
      { head: '70% なら', e: '40 × 7 = 280', t: '10% が 7つ分', fig: tp('0 10 70 100', '0% 10% 70% 100%', '0えん 40えん 280えん 400えん', { cut: 10, fill: [0, 70] }) }],
    next: '10% が いくつ分か 考えよう'
  },
  'hj-pct-off': {
    title: '引いた あとは 何%',
    think: ['もとの 値段を、いつも 100% と 考える。', '20%引きは、100% から 20% を とる こと。残りが 答え。'],
    q: '定価の 20%引きで 売る。売る 値段は、定価の 何% か。', fig: tp('0 100', '0% 100%', '', { text: 'ていか' }),
    steps: [
      { e: '20 + 80 = 100', t: '100% を、20% と 残りに 分ける', fig: tp('0 80 100', '0% 80% 100%', '', { text: 'ていか' }) },
      { e: '100 - 20', t: '20% の 方を とる', fig: tp('0 80 100', '0% 80% 100%', '', { text: 'ていか', dash: [80, 100, '20% びき'] }) },
      { e: '100 - 20 = 80', t: '残りの 80% が 売る 値段', fig: tp('0 80 100', '0% 80% 100%', '', { text: 'ていか', dash: [80, 100, '20% びき'], fill: [0, 80] }) }],
    ans: '80 %',
    after: [
      { head: '畑を 20% ふやすなら', e: '100 + 20 = 120', t: 'もとより ふえると、100% より 大きい', fig: tp('0 100 120', '0% 100% 120%', '', { whole: 100, fill: [100, 120] }) },
      { head: '定価の 8%引きなら', e: '100 - 8 = 92', t: 'きりの わるい 数でも、同じ', fig: null }],
    next: '聞かれたのは、残りの ほうかな'
  },
  'hj-pct-rate': {
    title: 'もとの 何% かを 見る',
    think: ['「160円の 何% か」と 聞かれたら、160円の 方が 100%。', '円を 4つに 分けたら、% も 同じように 4つに 分ける。'],
    q: '40円は、160円の 何% か。', fig: tp('0 160', '0% 100%', '0えん 160えん'),
    steps: [
      { e: '160 ÷ 40 = 4', t: '160円は、40円が 4つ分', fig: tp('0 40 160', '0% ？ 100%', '0えん 40えん 160えん', { cut: 4 }) },
      { e: '100 ÷ 4', t: '100% も 4つに 分ける', fig: tp('0 40 160', '0% ？ 100%', '0えん 40えん 160えん', { cut: 4, fill: [0, 40] }) },
      { e: '100 ÷ 4 = 25', t: '1つ分は 25%', fig: tp('0 40 160', '0% 25% 100%', '0えん 40えん 160えん', { cut: 4, fill: [0, 40] }) }],
    ans: '25 %',
    after: [
      { head: '120円は 160円の 何% か なら', e: '25 × 3 = 75', t: '120円は、40円が 3つ分', fig: tp('0 40 120 160', '0% 25% 75% 100%', '0えん 40えん 120えん 160えん', { cut: 4, fill: [0, 120] }) },
      { head: '200円は 160円の 何% か なら', e: '25 × 5 = 125', t: 'もとより 多いと、100% を こえる', fig: tp('0 40 160 200', '0% 25% 100% 125%', '0えん 40えん 160えん 200えん', { cut: 4, whole: 160 }) }],
    next: 'どちらが 100% かを 先に 見よう'
  },
  'hj-pct-base': {
    title: '100% の 大きさを さがす',
    think: ['分かって いるのは 20% だけ。知りたいのは 100%。', '20% が 5つで 100%。だから、大きさも 5倍に なる。'],
    q: '持って いた お金の 20% を 使った。使ったのは 120円。はじめに 何円 持って いたか。', fig: tp('0 20 100', '0% 20% 100%', '0えん 120えん ？', { fill: [0, 20] }),
    steps: [
      { e: '20 × 5 = 100', t: '20% が 5つ分で 100%', fig: tp('0 20 100', '0% 20% 100%', '0えん 120えん ？', { fill: [0, 20], cut: 5 }) },
      { e: '120 × 5 = 600', t: '円も 5倍。はじめは 600円', fig: tp('0 20 100', '0% 20% 100%', '0えん 120えん 600えん', { fill: [0, 20], cut: 5 }) },
      { e: '600 ÷ 5 = 120', t: '5つに 分けると 120円で 合う' }],
    ans: '600 円',
    after: [
      { head: '30% が 120円なら', e: '120 ÷ 3 × 10 = 400', t: '先に 10% を 出してから 10倍', fig: tp('0 10 30 100', '0% 10% 30% 100%', '0えん 40えん 120えん 400えん') }],
    next: '100% は もっと 大きい はず'
  },
  'hj-speed-dist': {
    title: '進む 道のりを 求める',
    think: ['時速 50km は、1時間に 50km 進む 速さ。', '3時間なら、その 1時間ぶんを 3つ ならべる。'],
    q: '車が 時速 50km で 3時間 走る。進む 道のりは 何km か。', fig: tp('0 3', '0じかん 3じかん', '0km ？'),
    steps: [
      { e: '50 × 1 = 50', t: '1時間で 50km', fig: tp('0 1 3', '0じかん 1じかん 3じかん', '0km 50km ？', { fill: [0, 1] }) },
      { e: '50 × 2 = 100', t: '2時間なら、2つ分', fig: tp('0 1 2 3', '0じかん 1じかん 2じかん 3じかん', '0km 50km 100km ？', { fill: [0, 2] }) },
      { e: '50 × 3 = 150', t: '3時間なら、3つ分', fig: tp('0 1 2 3', '0じかん 1じかん 2じかん 3じかん', '0km 50km 100km 150km', { fill: [0, 3] }) }],
    ans: '150 km',
    after: [
      { head: '分速 70m で 5分間なら', e: '70 × 5 = 350', t: '1分間に 70m。それが 5つ分', fig: null }],
    next: '1つ分を いくつ ならべるかな'
  },
  'hj-speed-speed': {
    title: '1時間ぶんを 求める',
    think: ['時速は、1時間に 進む 道のりの こと。', '3時間ぶんの 道のりを、同じ 長さの 3つに 分ければ よい。'],
    q: '車が 150km の 道のりを 3時間で 走る。速さは 時速 何km か。', fig: tp('0 3', '0じかん 3じかん', '0km 150km'),
    steps: [
      { e: '150 ÷ 3', t: '3時間ぶんを、3つに 分ける', fig: tp('0 1 2 3', '0じかん 1じかん 2じかん 3じかん', '0km ？ ？ 150km') },
      { e: '150 ÷ 3 = 50', t: '1時間に 50km 進む。時速 50km', fig: tp('0 1 2 3', '0じかん 1じかん 2じかん 3じかん', '0km 50km ？ 150km', { fill: [0, 1] }) },
      { e: '50 × 3 = 150', t: '3つ ならべると 150km で 合う', fig: tp('0 1 2 3', '0じかん 1じかん 2じかん 3じかん', '0km 50km 100km 150km', { fill: [0, 1] }) }],
    ans: '時速 50 km',
    after: [
      { head: '60m を 4秒間で 飛ぶなら', e: '60 ÷ 4 = 15', t: '秒速は、1秒間に 進む 道のり', fig: null }],
    next: '1つ分の 長さは どれだけかな'
  },
  'hj-speed-time': {
    title: 'かかる 時間を 求める',
    think: ['1時間に 50km 進む。150km に なるまで ならべて いく。', '50km が いくつ 入るかが、かかる 時間に なる。'],
    q: '車が 時速 50km で 150km 走る。かかる 時間は 何時間か。', fig: tp('0 3', '0じかん ？', '0km 150km'),
    steps: [
      { e: '50 × 1 = 50', t: '1時間で 50km。まだ 着かない', fig: tp('0 1 3', '0じかん 1じかん ？', '0km 50km 150km', { fill: [0, 1] }) },
      { e: '50 × 2 = 100', t: '2時間で 100km。まだ 着かない', fig: tp('0 1 2 3', '0じかん 1じかん 2じかん ？', '0km 50km 100km 150km', { fill: [0, 2] }) },
      { e: '50 × 3 = 150', t: '3時間で 着く', fig: tp('0 1 2 3', '0じかん 1じかん 2じかん 3じかん', '0km 50km 100km 150km', { fill: [0, 3] }) },
      { e: '150 ÷ 50 = 3', t: 'わり算なら、1回で 分かる' }],
    ans: '3 時間',
    after: [
      { head: '分速 80m で 480m なら', e: '480 ÷ 80 = 6', t: '480m の 中に、80m が 6つ', fig: null }],
    next: 'いくつ ならべたら 着くかな'
  },
  'hj-speed-unit': {
    title: '1分間ぶんに 直す',
    think: ['1時間は 60分間。だから、1時間ぶんは 1分間ぶんが 60こ。', '直すのは 時間だけ。km は km の ままで よい。'],
    q: '新幹線が 時速 240km で 走る。これは 分速 何km か。', fig: tp('0 60', '0じかん 1じかん', '0km 240km'),
    steps: [
      { e: '1 × 60 = 60', t: '60分間で 240km 進む', fig: tp('0 60', '0ふん 60ぷん', '0km 240km') },
      { e: '240 ÷ 60', t: '1分間ぶんに するので、60こに 分ける', fig: tp('0 1 60', '0ふん 1ぷん 60ぷん', '0km ？ 240km') },
      { e: '240 ÷ 60 = 4', t: '1分間に 4km。分速 4km', fig: tp('0 1 60', '0ふん 1ぷん 60ぷん', '0km 4km 240km', { fill: [0, 1] }) }],
    ans: '分速 4 km',
    after: [
      { head: '分速 70m を 時速に 直すなら', e: '70 × 60 = 4200', t: '60分間ぶんなので、60 を かける', fig: null },
      { head: '時速 4km を m に 直すなら', e: '4 × 1000 = 4000', t: '1km は 1000m。時間は そのまま', fig: null }],
    next: '何を 直すのかを 先に 見よう'
  },
  'hj-unit-rate': {
    title: '1つ分は いくつ',
    think: ['6こ分の 値段を、同じ 大きさの 6つに 分ける。', 'その 1つが、1こ分の 値段。'],
    q: '6こで 540円の クッキーが ある。1こ分は 何円か。', fig: gCookie('bbbbbb', []),
    steps: [
      { e: '540 ÷ 6', t: '540円を、6つに 分ける', fig: gCookie('blllll', [[0.5, '？']]) },
      { e: '540 ÷ 6 = 90', t: '1こ分は 90円', fig: gCookie('blllll', [[0.5, '90えん']]) },
      { e: '90 × 6 = 540', t: '6こ分に もどすと 540円で 合う', fig: gCookie('blllll', [0, 1, 2, 3, 4, 5].map(function (i) { return [i + 0.5, '90えん']; })) }],
    ans: '90 円',
    after: [
      { head: '4分間に 48L 出る 水なら', e: '48 ÷ 4 = 12', t: '1分間ぶんは、4つに 分けた 1つ', fig: null }],
    next: '全部を いくつに 分けるかな'
  },
  'hj-mean': {
    title: 'でこぼこを ならす',
    think: ['高い 所から 低い 所へ 動かして、同じ 高さに する。', 'その 高さが 平均。集めてから、同じ 数ずつ 分けても 同じ。'],
    q: '3、4、11 の 平均を 求めよ。', fig: gPile(['bbb', 'bbbb', 'bbbbbbbbbbb']),
    steps: [
      { e: '11 - 5 = 6', t: 'いちばん 高い 所から 5 を とる', fig: gPile(['bbb', 'bbbb', '-----bbbbbb']) },
      { e: '3 + 3 = 6、4 + 2 = 6', t: '5 を、低い 2つに 分けて のせる', fig: gPile(['yyybbb', 'yybbbb', '     bbbbbb']) },
      { e: '3 + 4 + 11 = 18', t: '計算では、まず 全部を 集める', fig: gPile(['bbb', 'bbbb', 'bbbbbbbbbbb'], { label: 'あわせて 18' }) },
      { e: '18 ÷ 3 = 6', t: '3つに 同じ 数ずつ 分ける', fig: gPile(['yyybbb', 'yybbbb', '     bbbbbb'], { level: 6 }) }],
    ans: '6',
    after: [
      { head: '2、3、5、14 なら', e: '24 ÷ 4 = 6', t: '数が 4つ なので、合計を 4 で わる', fig: null }],
    next: '全部の 数を 使って ならそう'
  },
  /* ---- ひれいの森 ---- */
  'hj-prop-a': {
    title: 'x が 1 の ときの y',
    think: ['比例は、x が 2倍に なると、y も 2倍に なる 関係。', 'a は、x が 1 の ときの y の こと。比例定数と いう。'],
    q: 'y = ax で、x = 2 の とき y = 6。a の 値を 求めよ。', fig: gProp([['1', '2', '4', '8'], ['？', '6', '12', '24']]),
    steps: [
      { e: '6 = a × 2', t: 'y に 6、x に 2 を 入れる', fig: gProp([['1', '2', '4', '8'], ['？', '6', '12', '24']], { arc: [[0, 1, 2, '2ばい'], [1, 1, 2, '2ばい']] }) },
      { e: 'a = 6 ÷ 2 = 3', t: 'x が 1 なら、y は 半分の 3', fig: gProp([['1', '2', '4', '8'], ['3', '6', '12', '24']], { box: [[0, 0, 1, 0]] }) },
      { e: '3 × 2 = 6', t: 'もとの 式に 入れても 合う' }],
    ans: 'a = 3',
    after: [
      { head: 'x = -3 の とき y = 15 なら', e: 'a = 15 ÷ (-3) = -5', t: '符号が ちがう わり算は マイナス', fig: null }],
    next: 'x が 1 なら、y は いくつかな'
  },
  'hj-prop-val': {
    title: 'x に 数を 入れる',
    think: ['3x は、3 と x を かけた もの。× が かくれて いる。', 'x が 1 ふえる ごとに、y は 3 ずつ ふえる。'],
    q: 'y = 3x で、x = 5 の とき、y の 値を 求めよ。', fig: gStep([X6, ['0', '3', '6', '9', '12', '？']]),
    steps: [
      { e: 'y = 3 × x', t: 'かくれて いる × を 書く', fig: gStep([X6, ['0', '3', '6', '9', '12', '？']], { arc: P3 }) },
      { e: 'y = 3 × 5', t: 'x の 所に 5 を 入れる', fig: gStep([X6, ['0', '3', '6', '9', '12', '？']], { arc: P3, box: [[0, 5, 1, 5]] }) },
      { e: 'y = 15', t: '3 が 5つ分', fig: gStep([X6, ['0', '3', '6', '9', '12', '15']], { arc: P3, box: [[0, 5, 1, 5]] }) }],
    ans: 'y = 15',
    after: [
      { head: 'y = -3x で x = 5 なら', e: 'y = -3 × 5 = -15', t: '-3 が 5つ分', fig: null },
      { head: 'y = -3x で x = -5 なら', e: 'y = -3 × (-5) = 15', t: 'マイナスが 2つなので プラス', fig: null }],
    next: 'かくれた 記号を 思い出そう'
  },
  'hj-prop-table': {
    title: '表で 何倍かを 見る',
    think: ['比例は、x が 2倍、3倍に なると、y も 2倍、3倍に なる 関係。', '表を 横に 見て、x が 何倍に なったかを さがす。'],
    q: 'y は x に 比例し、x = 2 の とき y = 8。x = 6 の とき、y の 値を 求めよ。', fig: { type: 'grid', cols: 2, rows: [['2', '6'], ['8', '']], side: ['x', 'y'] },
    steps: [
      { e: '6 ÷ 2 = 3', t: 'x は 2 から 6 で、3倍', fig: { type: 'grid', cols: 2, rows: [['2', '6'], ['8', '']], side: ['x', 'y'], go: [[0, 0, '× 3']] } },
      { e: 'y = 8 × 3 = 24', t: 'y も 3倍に する', fig: { type: 'grid', cols: 2, rows: [['2', '6'], ['8', '24']], side: ['x', 'y'], go: [[0, 0, '× 3'], [1, 0, '× 3']] } }],
    ans: 'y = 24',
    after: [{ head: 'x = 6 の とき y = 24 で、x = 2 なら', e: '24 ÷ 3 = 8', t: '右から 左へは、同じ 数で わる', fig: null }],
    next: 'x は 何倍に なったかな'
  },
  'hj-inv-a': {
    title: 'かけた 数は 同じ',
    think: ['反比例は、x が 2倍に なると、y が 半分に なる 関係。', 'x と y を かけると、いつも 同じ 数に なる。その 数が a。'],
    q: 'y = {a/x} で、x = 3 の とき y = 6。a の 値を 求めよ。', fig: gRect([rect(3, 6, 'x', 'y')]),
    steps: [
      { e: '6 = a ÷ 3', t: '{a/x} は、a を x で わる こと', fig: gRect([rect(3, 6, '3', '6')]) },
      { e: 'a = 3 × 6 = 18', t: 'x と y を かけた 数が a', fig: gRect([rect(3, 6, '3', '6', '18'), rect(6, 3, '', '', '18'), rect(2, 9, '', '', '18')]) },
      { e: '18 ÷ 3 = 6', t: 'もとの 式に 入れても 合う', fig: gRect([rect(3, 6, '3', '6', '18')]) }],
    ans: 'a = 18',
    after: [
      { head: 'x = -2 の とき y = 7 なら', e: 'a = -2 × 7 = -14', t: '符号が ちがう かけ算は マイナス', fig: null }],
    next: '形は ちがっても、広さは 同じ'
  },
  'hj-inv-val': {
    title: 'x で わる',
    think: ['{12/x} は、12 を x で わる こと。', 'x が 大きく なるほど、y は 小さく なる。'],
    q: 'y = {12/x} で、x = 4 の とき、y の 値を 求めよ。', fig: null,
    steps: [
      { e: 'y = 12 ÷ 4', t: 'x の 所に 4 を 入れる' },
      { e: 'y = 3', t: '12 を 4つに 分けた 1つ分' },
      { e: '4 × 3 = 12', t: 'たしかめ。x と y を かけると、もとの 12。y は 3' }],
    ans: 'y = 3',
    after: [{ head: 'x = -4 なら', e: '12 ÷ (-4) = -3', t: '符号が ちがう わり算は マイナス' }],
    next: '何を 何で わるのかな'
  },
  'hj-coord-read': {
    title: '点の 場所を 書く',
    think: ['座標は、点の 場所を、横と 縦の 2つの 数で 表した もの。', '横の 数を 先に、縦の 数を あとに 書く。左と 下は マイナス。'],
    q: '図の 点A の 座標を 答えよ。', same: { text: '図の 点A の 座標を 答えよ。', fig: '"p":[-2,4]' }, fig: gf([dot(-2, 4, 'A', 'ne')]),
    steps: [
      { e: 'x = -2', t: '0 から 左へ 2。左は マイナス', fig: gf([to(0, 0, -2, 0, { label: '-2', pos: 's', end: true }), dot(-2, 4, 'A', 'ne')]) },
      { e: 'y = 4', t: 'そこから 上へ 4', fig: gf([to(0, 0, -2, 0, { label: '-2', pos: 's', end: true }), to(-2, 0, -2, 4, { label: '4', pos: 'w' }), dot(-2, 4, 'A', 'ne')]) },
      { e: '( -2 , 4 )', t: '横、縦の 順に ならべる' }],
    ans: '( -2 , 4 )',
    after: [
      { head: '( 4 , -2 ) なら', e: 'x = 4、y = -2', t: '右へ 4、下へ 2。べつの 点に なる', fig: gf([to(0, 0, 4, 0), to(4, 0, 4, -2), dot(-2, 4, 'A', 'ne'), dot(4, -2, 'B', 'w')]) },
      { head: '( 0 , 3 ) なら', e: 'x = 0、y = 3', t: '横に 進まない ときは、0 と 書く', fig: gf([to(0, 0, 0, 3), dot(0, 3, 'B', 'ne')]) }],
    next: 'いつも 0 から 歩き始めよう'
  },
  'hj-prop-two': {
    title: '式を 作って 使う',
    think: ['y = ax の a が 分かれば、どの x でも y を 求められる。', '先に a を 求める。それから、聞かれた x を 入れる。'],
    q: 'y は x に 比例し、x = 2 の とき y = 8。x = 5 の とき、y の 値を 求めよ。', fig: gTwo([X3, ['？', '8', '？']]),
    steps: [
      { e: '8 = a × 2', t: 'y に 8、x に 2 を 入れる', fig: gTwo([X3, ['？', '8', '？']], { box: [[0, 1, 1, 1]] }) },
      { e: 'a = 8 ÷ 2 = 4', t: 'x が 1 なら、y は 4', fig: gTwo([X3, ['4', '8', '？']], { box: [[0, 0, 1, 0]] }) },
      { e: 'y = 4x', t: 'これで 式が できた', fig: gTwo([X3, ['4', '8', '？']], { box: [[0, 0, 1, 0]], label: 'y = 4x' }) },
      { e: 'y = 4 × 5 = 20', t: 'x に 5 を 入れる', fig: gTwo([X3, ['4', '8', '20']], { box: [[0, 2, 1, 2]], label: 'y = 4x' }) }],
    ans: 'y = 20',
    after: [
      { head: 'y = 28 の ときの x なら', e: 'x = 28 ÷ 4 = 7', t: '28 = 4x なので、4 で わる', fig: null },
      { head: 'x = 3 の とき y = -15 なら', e: 'a = -15 ÷ 3 = -5', t: '式は y = -5x。あとは 同じ', fig: null }],
    next: 'まず、x が 1 の ときを 見よう'
  },
  'hj-inv-two': {
    title: 'かけた 数を 使う',
    think: ['反比例では、x と y を かけた 数が いつも 同じ。', '先に その 数を 求める。それを、聞かれた x で わる。'],
    q: 'y は x に 反比例し、x = 3 の とき y = 8。x = 4 の とき、y の 値を 求めよ。', fig: gRect([rect(3, 8, '3', '8')]),
    steps: [
      { e: 'a = 3 × 8 = 24', t: 'x と y を かけた 数が a', fig: gRect([rect(3, 8, '3', '8', '24')]) },
      { e: 'y = 24 ÷ x', t: 'かけて 24 に なる 式が できた' },
      { e: 'y = 24 ÷ 4 = 6', t: 'x に 4 を 入れる', fig: gRect([rect(4, 6, '4', '6', '24')]) },
      { e: '4 × 6 = 24', t: 'かけると 24 で 合う' }],
    ans: 'y = 6',
    after: [
      { head: 'x = 6 の ときの y なら', e: 'y = 24 ÷ 6 = 4', t: 'x が 3 の 2倍なので、y は 8 の 半分', fig: null },
      { head: 'y = 12 の ときの x なら', e: 'x = 24 ÷ 12 = 2', t: '24 を y の 方で わる', fig: null }],
    next: 'かけると いくつに なるかな'
  },
  /* ---- かたむきの洞窟 ---- */
  'hj-linear-dir': {
    title: '上がるか 下がるか',
    think: ['グラフは、式に 合う x と y の 組を、点に して ならべた もの。', 'x が 1 増えた とき、y が 増えるなら 上がる。へるなら 下がる。'],
    q: 'y = 2x - 5', fig: gf([]),
    steps: [
      { e: '2 × 1 - 5 = -3', t: 'x が 1 なら、y は -3', fig: gf([dot(1, -3)]) },
      { e: '2 × 2 - 5 = -1', t: 'x が 2 なら、y は -1。2 増えた', fig: gf([dot(1, -3), dot(2, -1)]) },
      { e: '2 × 3 - 5 = 1', t: 'x が 3 なら、y は 1。また 2 増えた', fig: gf([ln(0, -5, 5, 5), dot(1, -3), dot(2, -1), dot(3, 1)]) }],
    ans: '上がる',
    after: [
      { head: 'y = -2x + 5 なら', e: '-2 × 1 + 5 = 3', t: 'x が 2 なら 1。へるので 下がる', fig: null },
      { head: 'y = 4 なら', e: 'y = 4', t: 'x が いくつでも 4。高さは 同じ', fig: null }],
    next: 'x を 1 増やして みよう'
  },
  'hj-linear-read': {
    title: '式の 2つの 数の 意味',
    think: ['切片は、x が 0 の ときの y。グラフが y軸と 交わる 所。', '傾きは、x が 1 増えた ときの、y の 増え方。'],
    q: 'y = 3x - 2', fig: gf([LA]),
    steps: [
      { e: '3 × 0 - 2 = -2', t: 'x が 0 の ときの y。切片は -2', fig: gf([LA, dot(0, -2), SEP]) },
      { e: '3 × 1 - 2 = 1', t: 'x が 1 に なると、y は 1', fig: gf([LA, dot(0, -2), dot(1, 1), SEP]) },
      { e: '1 - (-2) = 3', t: 'y は 3 増えた。傾きは 3', fig: gf([LA, to(0, -2, 1, -2), to(1, -2, 1, 1, { label: '3', pos: 'e' }), dot(0, -2), dot(1, 1), SEP]) }],
    ans: '傾き 3、切片 -2',
    after: [
      { head: 'y = 5 - 4x なら', e: '5 - 4x = -4x + 5', t: '傾きは x の 前の -4、切片は 5', fig: null },
      { head: 'y = -6x - 1 なら', e: '-6 × 0 - 1 = -1', t: '切片は -1、傾きは -6', fig: null }],
    next: 'x の 前の 数が 傾き'
  },
  'hj-linear-graph': {
    title: '階段の 形で 数える',
    think: ['傾きは、右へ 1 進んだ とき、上へ いくつ 進むか。', '左の 点から 右の 点まで、右、上の 順に マスを 数える。'],
    q: '図の 2つの 点を 通る 直線の 傾きを 求めよ。', same: { fig: '"p":[0,-1],"color":"acc2"},{"t":"point","p":[1,2]' }, fig: gf([LB, dot(0, -1), dot(1, 2)]),
    steps: [
      { e: '1 - 0 = 1', t: '左の 点から、右へ 1マス', fig: gf([LB, to(0, -1, 1, -1, { label: '1', pos: 's' }), dot(0, -1), dot(1, 2)]) },
      { e: '2 - (-1) = 3', t: 'そこから 上へ 3マス', fig: gf([LB, to(0, -1, 1, -1, { label: '1', pos: 's' }), to(1, -1, 1, 2, { label: '3', pos: 'e' }), dot(0, -1), dot(1, 2)]) },
      { e: '3 ÷ 1 = 3', t: '右へ 1 で 上へ 3。傾きは 3', fig: gf([LB, to(0, -1, 1, -1, { label: '1', pos: 's' }), to(1, -1, 1, 2, { label: '3', pos: 'e' }), to(1, 2, 2, 2, PALE), to(2, 2, 2, 5, PALE), dot(0, -1), dot(1, 2)]) }],
    ans: '傾き 3',
    after: [
      { head: '右へ 1、下へ 2 なら', e: '-2 ÷ 1 = -2', t: '下へ 進む ときは マイナス', fig: null },
      { head: '右へ 2、上へ 4 なら', e: '4 ÷ 2 = 2', t: '右へ 1 進んだ ときの 数に 直す', fig: null }],
    next: '右へ 1、上か 下へ いくつかな'
  },
  'hj-linear-rate': {
    title: 'x が 1 増えた とき',
    think: ['変化の割合は、x が 1 増えた とき、y が いくつ 増えるか。', '1次関数 y = ax + b では、どこでも 同じ。傾きの こと。'],
    q: '1次関数で、x が 3 増えると y が 12 増える。変化の割合を 求めよ。', fig: tp('0 3', '0 3', '0 12', { name: XYS }),
    steps: [
      { e: '1 + 1 + 1 = 3', t: 'x の 3 は、1 が 3つ分', fig: tp('0 1 2 3', '0 1 2 3', '0 ？ ？ 12', { name: XYS }) },
      { e: '12 ÷ 3 = 4', t: 'y の 12 も、3つに 分ける', fig: tp('0 1 2 3', '0 1 2 3', '0 4 ？ 12', { name: XYS, fill: [0, 1] }) },
      { e: '4 + 4 + 4 = 12', t: '4 を 3つ 足すと 12 で 合う', fig: tp('0 1 2 3', '0 1 2 3', '0 4 8 12', { name: XYS, fill: [0, 1] }) }],
    ans: '4',
    after: [
      { head: 'x が 5 増えて y が 10 へるなら', e: '-10 ÷ 5 = -2', t: 'へる ときは マイナスを 付ける', fig: null }],
    next: '1 進むと、y は いくつかな'
  },
  'hj-linear-dy': {
    title: 'y は いくつ 増えるか',
    think: ['y の 増加量は、y が いくつ 増えたか。y の 値では ない。', 'x が 1 増えると、y は 2 増える。それを 3回ぶん 足す。'],
    q: 'y = 2x + 5 で、x が 3 増える とき、y の 増加量を 求めよ。', fig: gDy([X4, ['5', '？', '？', '？']]),
    steps: [
      { e: '2 × 1 = 2', t: 'x が 1 増えると、y は 2 増える', fig: gDy([X4, ['5', '7', '？', '？']], { arc: P2.slice(0, 1) }) },
      { e: '2 + 2 + 2 = 6', t: 'x が 3 増えるので、3回ぶん 足す', fig: gDy([X4, ['5', '7', '9', '11']], { arc: P2 }) },
      { e: '2 × 3 = 6', t: 'かけ算なら、1回で 出る' },
      { e: '11 - 5 = 6', t: 'y は 5 から 11 に なる。合う', fig: gDy([X4, ['5', '7', '9', '11']], { arc: P2.concat([[1, 0, 3, '+6']]) }) }],
    ans: '6',
    after: [
      { head: 'y = -4x + 3 で x が 2 増えるなら', e: '-4 × 2 = -8', t: 'y は 8 へる。だから -8 と 書く', fig: null }],
    next: '1回ぶんを、何回 足すかな'
  },
  'hj-linear-b': {
    title: '分かって いる 点を 入れる',
    think: ['直線が 点を 通るとは、その 点の x と y が 式に 合う こと。', 'x と y に 数を 入れると、分からないのは b だけに なる。'],
    q: '直線 y = 3x + b は、点 (2, 10) を 通る。', fig: null,
    steps: [
      { e: '10 = 3 × 2 + b', t: 'x に 2、y に 10 を 入れる' },
      { e: '10 = 6 + b', t: '3 × 2 = 6' },
      { e: 'b = 10 - 6 = 4', t: '両方から 6 を ひく' }],
    ans: 'b = 4',
    after: [{ head: 'y = -2x + b が (3, 1) を 通る なら', e: 'b = 1 + 6 = 7', t: '-2 × 3 = -6。両方に 6 を 足す' }],
    next: 'x と y は どの 数かな'
  },
  'hj-linear-two': {
    title: '先に 傾き、次に 切片',
    think: ['傾き a は、y の 増え方を、x の 増え方で わる。', '切片 b は、片方の 点の x と y を 式に 入れて 求める。'],
    q: '2点 (-1, 1)、(1, 5) を 通る 直線の 式を y = ax + b と する。a と b の 値を 求めよ。', fig: gf([dot(-1, 1), dot(1, 5)]),
    steps: [
      { e: '1 - (-1) = 2', t: 'x は -1 から 1 へ、2 増える', fig: gf([to(-1, 1, 1, 1), tx(0.5, 1.7, '2'), dot(-1, 1), dot(1, 5)]) },
      { e: 'a = (5 - 1) ÷ 2 = 2', t: 'y は 4 増える。x の 2 で わる', fig: gf([to(-1, 1, 1, 1), tx(0.5, 1.7, '2'), to(1, 1, 1, 5, { label: '4', pos: 'e' }), dot(-1, 1), dot(1, 5)]) },
      { e: '5 = 2 × 1 + b', t: 'y = 2x + b に (1, 5) を 入れる', fig: gf([ln(-4, -5, 1, 5), dot(-1, 1), dot(1, 5)]) },
      { e: 'b = 5 - 2 = 3', t: '切片は 3。式は y = 2x + 3', fig: gf([ln(-4, -5, 1, 5), dot(-1, 1), dot(1, 5), dot(0, 3, '3', 'e')]) },
      { e: '2 × (-1) + 3 = 1', t: 'もう 1つの 点 (-1, 1) でも 合う', fig: gf([ln(-4, -5, 1, 5), dot(-1, 1), dot(1, 5), dot(0, 3, '3', 'e'), ring(-1, 1)]) }],
    ans: 'a = 2、b = 3',
    after: [
      { head: '(1, 4)、(4, -5) なら', e: 'a = -9 ÷ 3 = -3', t: 'y は 9 へる。b は 7 に なる', fig: null },
      { head: '(2, 3)、(4, 13) なら', e: 'b = 3 - 10 = -7', t: 'a は 5。3 = 5 × 2 + b から 出す', fig: null }],
    next: 'まず、右へ いくつ 進むかな'
  },
  'hj-linear-cross': {
    title: '2つの 式に 合う 点',
    think: ['交点は、両方の 直線の 上に ある 点。どちらの 式にも 合う。', '交点では y が 同じ。y を もう 片方の 式に 入れかえる。'],
    q: 'y = 2x + 1、y = -x + 4', fig: gf(LC),
    steps: [
      { e: '2x + 1 = -x + 4', t: 'y に 代入する。連立方程式と 同じ', fig: gf(LC.concat([ring(1, 3)])) },
      { e: '3x = 4 - 1', t: 'x を 左に、数を 右に 集める' },
      { e: 'x = 3 ÷ 3 = 1', t: '横の 数は 1', fig: gf(LC.concat([to(1, 3, 1, 0, { label: '1', pos: 's', end: true })])) },
      { e: 'y = 2 × 1 + 1 = 3', t: '上の 式に 入れる。縦の 数は 3', fig: gf(LC.concat([to(1, 3, 1, 0, { label: '1', pos: 's', end: true }), to(1, 3, 0, 3, { label: '3', pos: 'w', end: true }), dot(1, 3)])) },
      { e: '-1 + 4 = 3', t: '下の 式に 入れても 合う' }],
    ans: '( 1 , 3 )',
    after: [
      { head: 'y = x - 4、y = 3x + 2 なら', e: '-4 - 2 = 3x - x', t: '右に x を 集める。x は -3', fig: null },
      { head: 'y = 2x + 4、y = -3x - 1 なら', e: 'y = 2 × (-1) + 4 = 2', t: 'x は -1。かっこを 付けて 入れる', fig: null }],
    next: '両方の 式で 確かめよう'
  },
  /* ---- ほうぶつの塔 ---- */
  'hj-para-val': {
    title: '先に 2乗、あとで かける',
    think: ['3x^2 は、3 × x × x の こと。2乗するのは x だけ。', '先に x を 2乗する。そのあとで、前の 数の 3 を かける。'],
    q: 'y = 3x^2 で、x = 2 の とき、y の 値を 求めよ。', fig: gSq([rect(2, 2, '2', '2')]),
    steps: [
      { e: '2^2 = 2 × 2 = 4', t: '先に、x の 2 を 2乗する', fig: gSq([rect(2, 2, '2', '2', '4')]) },
      { e: 'y = 3 × 4', t: 'そのあとで 3 を かける', fig: gSq([SQ4, SQ4, SQ4]) },
      { e: 'y = 12', t: '4 が 3つ分', fig: gSq([SQ4, SQ4, SQ4], { wrap: true, under: '12' }) }],
    ans: 'y = 12',
    after: [
      { head: 'x = -2 なら', e: '3 × (-2)^2 = 3 × 4 = 12', t: '-2 も、2乗すると 4 に なる', fig: null },
      { head: 'y = -3x^2 なら', e: '-3 × 2^2 = -3 × 4 = -12', t: '前の マイナスは、そのまま 残る', fig: null }],
    next: '2乗と かけ算、どちらが 先かな'
  },
  'hj-para-a': {
    title: '2乗してから わる',
    think: ['1次関数や 比例と 同じで、x と y を 式に 入れて a を 求める。', 'ちがうのは、x を 2乗してから わる こと。'],
    q: 'y = ax^2 で、x = 3 の とき y = 36。a の 値を 求めよ。', fig: gPa([['1', '2', '3'], ['？', '？', '36']]),
    steps: [
      { e: '36 = a × 3^2', t: 'y に 36、x に 3 を 入れる', fig: gPa([['1', '2', '3'], ['？', '？', '36']], { box: [[0, 2, 1, 2]] }) },
      { e: '36 = a × 9', t: '先に 3 を 2乗する', fig: gPa([['1', '2', '3'], ['？', '？', '36']], { box: [[0, 2, 1, 2]], head: ['', '', '9'] }) },
      { e: 'a = 36 ÷ 9 = 4', t: '3 では なく、9 で わる', fig: gPa([['1', '2', '3'], ['4', '16', '36']], { box: [[0, 0, 1, 0]], head: ['', '', '9'] }) }],
    ans: 'a = 4',
    after: [
      { head: 'x = -2 の とき y = -20 なら', e: 'a = -20 ÷ 4 = -5', t: '(-2)^2 = 4 なので、4 で わる', fig: null }],
    next: 'わる 前に、x を 2乗しよう'
  },
  'hj-para-x': {
    title: 'y から x に もどる',
    think: ['2x^2 は、x を 2乗して、2 を かけた もの。逆に もどれば よい。', '先に 2 で わる。つぎに、2乗して その 数に なる 数を さがす。'],
    q: 'y = 2x^2 で、y = 32 に なる 正の 数 x を 求めよ。', fig: null,
    steps: [
      { e: '32 = 2 × x^2', t: 'y の 所に 32 を 入れる' },
      { e: 'x^2 = 32 ÷ 2 = 16', t: '2 で わると、x^2 が 出る' },
      { e: '4 × 4 = 16', t: '2乗して 16 に なる 正の 数は 4' },
      { e: 'x = 4', t: '8 では ない。2つ かけて 16 に なる 数' }],
    ans: 'x = 4',
    after: [{ head: 'y = -3x^2 で y = -27 なら', e: 'x^2 = -27 ÷ (-3) = 9', t: 'x は 3' }],
    next: 'まず、x^2 は いくつかな'
  },
  'hj-para-dir': {
    title: '点を ならべて 見る',
    think: ['x に -2、-1、0、1、2 を 入れて、点を ならべると 形が 見える。', 'x^2 が あると 曲線。前が プラスなら 上に、マイナスなら 下に 開く。'],
    q: 'y = x^2', fig: gf([]),
    steps: [
      { e: '(-2)^2 = 4、(-1)^2 = 1', t: '左がわの 点は、下がって くる', fig: gf(DP.slice(0, 2)) },
      { e: '0^2 = 0', t: 'まん中の 点が いちばん 低い', fig: gf(DP.slice(0, 3)) },
      { e: '1^2 = 1、2^2 = 4', t: '右がわの 点は、また 上がる', fig: gf([cv(1, -2, 2)].concat(DP)) }],
    ans: '上に 開く 曲線',
    after: [
      { head: 'y = -x^2 なら', e: '-1 × 2^2 = -4', t: '点が 下に ならぶ。下に 開く 曲線', fig: gf([cv(-1, -2, 2)]) },
      { head: 'y = 2x - 1 なら', e: '2 × 2 - 1 = 3', t: 'x^2 が ない。右上がりの 直線', fig: gf([ln(-2, -5, 3, 5)]) }],
    next: 'x^2 が あるかを 先に 見よう'
  },
  'hj-para-rate-step': {
    title: 'y の 増え方を わる',
    think: ['計算は 1次関数と 同じ。y の 増え方を、x の 増え方で わる。', 'ちがうのは、どこから どこまでかで、答えが 変わる こと。'],
    q: 'y = 2x^2 は、x = 1 で y = 2、x = 4 で y = 32。この 間の 変化の割合を 求めよ。', fig: gRs([['1', '4'], ['2', '32']]),
    steps: [
      { e: '4 - 1 = 3', t: 'x は 1 から 4 へ、3 増える', fig: gRs([['1', '4'], ['2', '32']], { arc: [[0, 0, 1, '+3']] }) },
      { e: '32 - 2 = 30', t: 'y は 2 から 32 へ、30 増える', fig: gRs([['1', '4'], ['2', '32']], { arc: [[0, 0, 1, '+3'], [1, 0, 1, '+30']] }) },
      { e: '30 ÷ 3 = 10', t: 'x が 1 増える ごとに 直すと 10', fig: gRs([['1', '4'], ['2', '32']], { arc: [[0, 0, 1, '+3'], [1, 0, 1, '+30']], label: '30 ÷ 3' }) }],
    ans: '10',
    after: [
      { head: 'y が -1 から -16 まで 変わるなら', e: '-16 - (-1) = -15', t: '3 で わると -5。へるので マイナス', fig: null }],
    next: 'x と y の 増え方を 見よう'
  },
  'hj-para-width': {
    title: '前の 数で ひらき方が 決まる',
    think: ['y = ax^2 の グラフは、前の 数が 大きいほど、すぐに 高く なる。', 'すぐに 高く なると、曲線は せまく なる。+ と - は 向きだけ。'],
    q: 'y = 2x^2、y = -5x^2、y = {1/2}x^2', fig: null,
    steps: [
      { e: '2', t: 'y = 2x^2 の 大きさは 2' },
      { e: '5', t: 'y = -5x^2 は、- を 外して 5' },
      { e: '{1/2}', t: 'y = {1/2}x^2 は {1/2}。いちばん 大きいのは 5' }],
    ans: 'y = -5x^2',
    next: '符号を 外して くらべよう'
  },
  'hj-para-range': {
    title: '高い 所と 低い 所',
    think: ['グラフの うち、x の 範囲の 中だけを 見る。', 'いちばん 高い 所の y が 最大値、いちばん 低い 所の y が 最小値。'],
    q: 'y = x^2 で、-1 ≦ x ≦ 2 の とき、y の 最大値と 最小値を 求めよ。', fig: gf([CV0]),
    steps: [
      { e: '(-1)^2 = 1', t: '左の はしの 高さは 1', fig: gf([CV0, cv(1, -1, 2), dot(-1, 1)]) },
      { e: '2^2 = 4', t: '右の はしの 高さは 4', fig: gf([CV0, cv(1, -1, 2), dot(-1, 1), dot(2, 4, '4', 'e')]) },
      { e: '0^2 = 0', t: '間に x = 0 が ある。高さは 0', fig: gf([CV0, cv(1, -1, 2), dot(-1, 1), dot(2, 4, '4', 'e'), dot(0, 0), Z0], NOZ) },
      { e: '4 - 0 = 4', t: '0 から 4 まで 動く。両はしだけでは ない', fig: gf([CV0, UP4, cv(1, -1, 2), dot(-1, 1), dot(2, 4, '4', 'e'), dot(0, 0), Z0], NOZ) }],
    ans: '最大値 4、最小値 0',
    after: [
      { head: '1 ≦ x ≦ 2 なら', e: '1^2 = 1、2^2 = 4', t: '0 は 範囲の 外。最小値は 1', fig: null },
      { head: 'y = -x^2 なら', e: '-1 × 2^2 = -4', t: '下に 開く。最大値 0、最小値 -4', fig: null }],
    next: '範囲の 中に、0 は あるかな'
  },
  'hj-para-rate': {
    title: '先に y を 2つ 出す',
    think: ['先に y の 値を 2つ 出す。あとは 1次関数と 同じ 計算。', '同じ 曲線でも、場所に よって 傾きが ちがう。'],
    q: 'y = x^2 で、x が 0 から 2 まで 増える ときの 変化の割合を 求めよ。', fig: gf([cv(1, -2, 2)]),
    steps: [
      { e: '0^2 = 0、2^2 = 4', t: 'y は 0 から 4 へ、4 増える', fig: gf([cv(1, -2, 2), dot(0, 0), dot(2, 4)]) },
      { e: '2 - 0 = 2', t: 'x は 2 増える', fig: gf([cv(1, -2, 2), to(0, 0, 2, 0, { label: '2', pos: 's' }), dot(0, 0), dot(2, 4)]) },
      { e: '4 ÷ 2 = 2', t: 'y の 増え方を、x の 増え方で わる', fig: gf([cv(1, -2, 2), { t: 'seg', a: [-2.5, -5], b: [2.5, 5], color: 'dim', dash: true, w: 2 }, to(0, 0, 2, 0, { label: '2', pos: 's' }), to(2, 0, 2, 4, { label: '4', pos: 'e' }), dot(0, 0), dot(2, 4)]) }],
    ans: '2',
    after: [
      { head: 'x が 2 から 4 までなら', e: '(16 - 4) ÷ (4 - 2) = 6', t: '同じ 曲線でも、ここは もっと 急', fig: null },
      { head: 'x が -3 から 1 までなら', e: '(1 - 9) ÷ (1 - (-3)) = -2', t: '9 から 1 へ へるので マイナス', fig: null }],
    next: 'どこから どこまでかな'
  },
  /* ---- かたよりの神殿 ---- */
  'hj-median': {
    title: 'ならべて、まん中を 見る',
    think: ['中央値は、小さい順に ならべた とき、まん中に くる 数。', '両はしから 1つずつ 消して いくと、まん中が 残る。'],
    q: '7、2、12、4、9 の 中央値を 求めよ。', fig: ball('7 2 12 4 9'),
    steps: [
      { e: '2、4、7、9、12', t: 'まず、小さい順に ならべる', fig: ball('2 4 7 9 12') },
      { e: '4、7、9', t: '両はしの 2 と 12 を 消す', fig: ball('2 4 7 9 12', { x: [0, 4] }) },
      { e: '7', t: '4 と 9 も 消す。残った 数が 答え', fig: ball('2 4 7 9 12', { x: [0, 1, 3, 4], ring: [2] }) }],
    ans: '7',
    after: [
      { head: '3、5、7、9、11、14 なら', e: '(7 + 9) ÷ 2 = 8', t: 'まん中が 2つ 残る。その 平均', fig: null }],
    next: 'はじめに、小さい順に ならべよう'
  },
  'hj-class-val': {
    title: '階級の まん中の 値',
    think: ['階級は、「20以上 30未満」のように 区切った、1つの 範囲。', '階級値は、その 階級の ちょうど まん中の 値。'],
    q: '20以上 30未満の 階級の、階級値を 求めよ。', fig: cls({}),
    steps: [
      { e: '30 - 20 = 10', t: '階級の はばは 10', fig: cls({ bar: '10' }) },
      { e: '10 ÷ 2 = 5', t: 'はばの 半分は 5', fig: cls({ bar: '10', mid: true }) },
      { e: '20 + 5 = 25', t: '左の はしから 5 進む', fig: cls({ bar: '10', mid: true, name: '25', go: [[1, '5']] }) },
      { e: '30 - 5 = 25', t: '右の はしから もどっても 同じ', fig: cls({ bar: '10', mid: true, name: '25', go: [[1, '5'], [-1, '5']] }) }],
    ans: '25',
    after: [
      { head: '40以上 44未満なら', e: '(40 + 44) ÷ 2 = 42', t: '両はしを 足して、2 で わっても よい', fig: null }],
    next: 'まん中は どこかな'
  },
  'hj-rel-freq': {
    title: '全体を 1 と 見る',
    think: ['度数は、その 階級に 入る 数。全体の 数で わると 相対度数。', '全体を 1 と 見た ときの 割合なので、1 より 小さい 小数。'],
    q: 'たまご 25この 重さを はかると、60g以上 65g未満の 階級に 7こ 入った。この 階級の 相対度数を、小数で 求めよ。', fig: tp('0 25', '0 1', '0こ 25こ'),
    steps: [
      { e: '7 ÷ 25', t: '度数を、全体の 数で わる', fig: tp('0 7 25', '0 ？ 1', '0こ 7こ 25こ', { fill: [0, 7] }) },
      { e: '25 × 4 = 100、7 × 4 = 28', t: '100この うち 28こと 同じ', fig: tp('0 7 25', '0 ？ 1', '0こ 28こ 100こ', { fill: [0, 7] }) },
      { e: '28 ÷ 100 = 0.28', t: '100 で わるので、小数に 直せる', fig: tp('0 7 25', '0 0.28 1', '0こ 28こ 100こ', { fill: [0, 7] }) }],
    ans: '0.28',
    after: [
      { head: '200この うち 30こなら', e: '15 ÷ 100 = 0.15', t: '両方を 半分に して、100この うち 15こ', fig: null }],
    next: '100こに すると いくつかな'
  },
  'hj-quartile-box': {
    title: '箱の はばを 見る',
    think: ['箱ひげ図は、データを 4つに 分けた 図。箱は まん中の 半分。', '箱の 左はしが 第1四分位数、右はしが 第3四分位数。'],
    q: '図の 箱ひげ図の、四分位範囲を 求めよ。', same: { text: '図の 箱ひげ図の、四分位範囲を 求めよ。', fig: '"v":[2,6,8,14,18]' }, fig: hako({}),
    steps: [
      { e: '6', t: '箱の 左はし。第1四分位数', fig: hako({ drop: [6] }) },
      { e: '14', t: '箱の 右はし。第3四分位数', fig: hako({ drop: [6, 14] }) },
      { e: '14 - 6 = 8', t: '箱の はばが、四分位範囲', fig: hako({ drop: [6, 14], fill: true, over: [6, 14, '8'] }) }],
    ans: '8',
    after: [
      { head: '範囲なら', e: '18 - 2 = 16', t: 'ひげの はしから はしまで', fig: hako({ over: [2, 18, ''] }) },
      { head: '中央値なら', e: '8', t: '箱の 中の 線の 所を 読む', fig: hako({ thick: true }) }],
    next: '聞かれたのは、箱か ひげか 線か'
  },
  'hj-prob-one': {
    title: '全部 ならべて 数える',
    think: ['確率は、起こりやすさを 数で 表した もの。', '起こり方を 全部 ならべる。その うち、いくつ 当てはまるかを 見る。'],
    q: 'さいころを 1回 投げる。4以下の 目が 出る 確率を 求めよ。', fig: ball('1 2 3 4 5 6', ROOM),
    steps: [
      { e: '1、2、3、4、5、6', t: '目の 出方は、全部で 6通り', fig: ball('1 2 3 4 5 6', { over: '6', under: null, box: [[0, 5]] }) },
      { e: '1、2、3、4', t: '4以下は 4通り。4 も 入れる', fig: ball('1 2 3 4 5 6', { over: '6', under: [0, 3, '4'], box: [[0, 5]], c: 'bbbb..' }) },
      { e: '{4/6} = {2/3}', t: '下が 全部の 数、上が 当てはまる 数' }],
    ans: '{2/3}',
    after: [
      { head: '赤い 玉 2こ、白い 玉 5こなら', e: '2 + 5 = 7', t: '赤が 出る 確率の 下は 5 でなく 7', fig: ball(['', '', '', '', '', '', ''], { over: null, under: null, box: [[0, 6]], c: 'rrwwwww' }) }],
    next: '全部で 何通り あるかな'
  },
  'hj-prob-count': {
    title: '確率から 数を もどす',
    think: ['確率 {1/4} は、全部を 4つに 分けた 1つ分と いう こと。', 'だから、全部の 数を 分母で わると、1つ分が 分かる。'],
    q: 'くじが 20まい あり、その 中に 当たりが ある。1まい 引いて、当たりが 出る 確率は {1/4}', fig: { type: 'bars', bars: [{ g: ['....'], under: [] }] },
    steps: [
      { e: '20 ÷ 4 = 5', t: '20まいを 4つに 分けると、5まいずつ', fig: { type: 'bars', bars: [{ g: ['....'], under: [[0.5, '5'], [1.5, '5'], [2.5, '5'], [3.5, '5']] }] } },
      { e: '5 × 1 = 5', t: '当たりは、その 1つ分', fig: { type: 'bars', bars: [{ g: ['y...'], box: [0, 1], under: [[0.5, '5'], [1.5, '5'], [2.5, '5'], [3.5, '5']] }] } }],
    ans: '5 まい',
    after: [{ head: '確率が {3/4} なら', e: '5 × 3 = 15', t: '1つ分の 5まいが 3つ', fig: null }],
    next: '1つ分は いくつかな'
  },
  'hj-prob-dice2': {
    title: '表で 数える',
    think: ['2つの さいころの 出方は、6 × 6 の 表に すると 全部 見える。', '(2, 6) と (6, 2) は、べつの 出方として 数える。'],
    q: '大きい さいころと 小さい さいころを、1回ずつ 投げる。出る 目の 和が 8 に なる 確率を 求めよ。', fig: dice([]),
    steps: [
      { e: '6 × 6 = 36', t: '出方は 全部で 36通り', fig: dice([], '36') },
      { e: '2 + 6 = 8、3 + 5 = 8、\n4 + 4 = 8', t: '大きい さいころが 2、3、4 の とき', fig: dice([[2, 6], [3, 5], [4, 4]], '36') },
      { e: '5 + 3 = 8、6 + 2 = 8', t: '5、6 の とき。合わせて 5通り', fig: dice([[2, 6], [3, 5], [4, 4], [5, 3], [6, 2]], '36') },
      { e: '{5/36}', t: 'もう 約分できない' }],
    ans: '{5/36}',
    after: [
      { head: '差が 3 なら', e: '{6/36} = {1/6}', t: '(1, 4) など 3つと、その 逆の 3つ', fig: dice([[1, 4], [2, 5], [3, 6], [4, 1], [5, 2], [6, 3]], '36') },
      { head: '積が 12 なら', e: '{4/36} = {1/9}', t: '(2, 6)、(3, 4) と、その 逆の 2つ', fig: dice([[2, 6], [3, 4], [4, 3], [6, 2]], '36') }],
    next: '表の どこに 当てはまるかな'
  },
  'hj-quartile-calc': {
    title: '4つに 分けて 考える',
    think: ['中央値で 前半と 後半に 分ける。中央値は どちらにも 入れない。', '前半の まん中が 第1四分位数、後半の まん中が 第3四分位数。'],
    q: '小さい順に ならべた 7この データ 3、4、6、9、10、13、15 の 四分位範囲を 求めよ。', fig: ball(D7, OV),
    steps: [
      { e: '9', t: 'まん中の 9 が 中央値', fig: ball(D7, { over: null, ring: [3] }) },
      { e: '3、4、6', t: '前半の まん中は 4', fig: ball(D7, { over: null, ring: [3], box: [[0, 2]], c: '.b.....' }) },
      { e: '10、13、15', t: '後半の まん中は 13', fig: ball(D7, { over: null, ring: [3], box: [[0, 2], [4, 6]], c: '.b...b.' }) },
      { e: '13 - 4 = 9', t: 'まん中の 半分の はばが 9', fig: ball(D7, { ring: [3], box: [[0, 2], [4, 6]], c: '.b...b.', go: [1, 5, '9'] }) }],
    ans: '9',
    after: [
      { head: '2、4、6、7、10、11、13、16 なら', e: '(11 + 13) ÷ 2 - (4 + 6) ÷ 2 = 7', t: '4つずつに 分け、まん中 2つの 平均', fig: null }],
    next: 'まず、まん中を さがそう'
  },
  /* ---- もやの水門 ---- */
  'hj-linear-area': {
    title: '軸と 交わる 所を さがす',
    think: ['x軸と y軸は 直角に 交わるので、囲まれた 形は 直角三角形。', 'x軸の 上に 底辺、y軸の 上に 高さが ある。'],
    q: '直線 y = -2x + 8 と、x軸、y軸で 囲まれた 三角形の 面積を 求めよ。', fig: gTall([TL1]),
    steps: [
      { e: 'y = -2 × 0 + 8 = 8', t: 'y軸の 上では、x は いつも 0', fig: gTall([TL1, dot(0, 8)]) },
      { e: '0 = -2x + 8', t: 'x軸の 上では、y は いつも 0' },
      { e: 'x = 4', t: 'x軸とは、x = 4 の 所で 交わる', fig: gTall([TL1, dot(0, 8), dot(4, 0)]) },
      { e: '4 × 8 ÷ 2 = 16', t: '底辺は 4、高さは 8', fig: gTall([tri(4, 8), TL1, dot(0, 8), dot(4, 0), tx(2, -0.8, '4'), tx(-0.8, 4, '8')]) }],
    ans: '16',
    after: [
      { head: 'y = 3x + 6 なら', e: '2 × 6 ÷ 2 = 6', t: 'x = -2 の 所で 交わる。長さは 2', fig: gTall([tri(-2, 6), ln(-2.3, -0.9, 1, 9), dot(0, 6), dot(-2, 0), tx(-1.25, -0.85, '2'), tx(0.8, 3, '6')]) }],
    next: '軸と 交わる 所は どこかな'
  },
  'hj-pct-word': {
    title: 'もとを 100% と 見る',
    think: ['30%引きなら、はらうのは もとの 値段の 70%。', '先に 10% が 何円かを 出すと、暗算で できる。'],
    q: '定価 600円の ぼうしを、30%引きで 買う。はらう お金は 何円か。', fig: tp('0 100', '0% 100%', '0えん 600えん'),
    steps: [
      { e: '100 - 30 = 70', t: 'はらうのは 定価の 70%', fig: tp('0 70 100', '0% 70% 100%', '0えん ？ 600えん', { fill: [0, 70] }) },
      { e: '600 ÷ 10 = 60', t: '10% は 60円', fig: tp('0 10 70 100', '0% 10% 70% 100%', '0えん 60えん ？ 600えん', { fill: [0, 70] }) },
      { e: '60 × 7 = 420', t: '70% は、10% の 7つ分', fig: tp('0 10 70 100', '0% 10% 70% 100%', '0えん 60えん 420えん 600えん', { fill: [0, 70] }) }],
    ans: '420 円',
    after: [
      { head: '600円の 30%増しなら', e: '60 × 13 = 780', t: '100 + 30 = 130。10% の 13こ分', fig: tp('0 100 130', '0% 100% 130%', '0えん 600えん 780えん', { whole: 100, fill: [0, 130] }) },
      { head: '800円の 25%引きなら', e: '800 ÷ 4 × 3 = 600', t: '25% は 4つに 分けた 1つ。その 3つ分', fig: tp('0 25 75 100', '0% 25% 75% 100%', '0えん 200えん 600えん 800えん', { fill: [0, 75] }) }],
    next: 'もとの 何% に なるかな'
  },
  'hj-sample-est': {
    title: '一部から 全体を 考える',
    think: ['全部は 調べられない とき、一部を 取り出す。これが 標本。', '標本の 中での 割合は、全体でも だいたい 同じと 考える。'],
    q: '箱に、赤い 玉と 白い 玉が 合わせて 600個 ある。よく まぜて 20個 取り出すと、赤い 玉は 4個。赤い 玉は 全体で およそ 何個と 考えられるか。', fig: gSam([['20', '600'], ['4', '？']]),
    steps: [
      { e: '600 ÷ 20 = 30', t: '全体は、標本の 30倍', fig: gSam([['20', '600'], ['4', '？']], { arc: [[0, 0, 1, '×30']] }) },
      { e: '4 × 30', t: '赤い 玉も、だいたい 30倍 ある', fig: gSam([['20', '600'], ['4', '？']], { arc: T30 }) },
      { e: '4 × 30 = 120', t: 'ちょうどとは 言えないので「およそ」', fig: gSam([['20', '600'], ['4', '120']], { arc: T30 }) }],
    ans: 'およそ 120 個',
    after: [
      { head: '300個から 10個で、赤 2個なら', e: '2 × (300 ÷ 10) = 60', t: '標本の 30倍。赤も 30倍と 考える', fig: gSam([['10', '300'], ['2', '60']]) }],
    next: '全体は 何倍 あるかな'
  }
};

/* ==================== 敵の 絵(自作。16×16、ボスは 24×24。1文字が 1ドット) ====================
 * swap は もやの水門で 使う ときの 色の 置きかえ */
const sprites = {};
/* ==================== くらべの草原 ==================== */

/* くらべヒバリ … つばさに 2つと 3つの しるし（2 : 3 の 比） */
sprites['hj-hibari'] = { rows: [
  '......KKK.......',
  '...KKKnNnK......',
  '...KNnNnK.......',
  '..KNNNNNNK......',
  '.KNWKNNNNK......',
  'KKKKKNNENK......',
  'OOOKEEEEENK.....',
  '.KKKEnEnENNKK...',
  '...KEEnEEKKKKKK.',
  '...KEnEEKYYKYYKK',
  '...KEEEEKKKKKKKK',
  '...KEEEEKCKCKCKn',
  '....KEEEKKKKKKNn',
  '.....KEEEEEEKKKK',
  '......KKOKKOK...',
  '.......OO.OO....'],
  swap: { K: 'v', n: 'g', N: 'G', W: 'W', O: 'C', E: 'p', Y: 'P', C: 'T' } };

/* ひゃくぶんビーバー … しっぽが 10だん。1だんだけ 色が ちがう（10%） */
sprites['hj-beaver'] = { rows: [
  '................',
  '.KK......KK.....',
  'KNNKKKKKKNNK....',
  'KNNNNNNNNNNK....',
  '.KNWKNNWKNK.KKK.',
  '.KNKKNNKKNKKOOOK',
  'KNEEEnnEEENKNNNK',
  'KNEEEEEEEENKnnnK',
  '.KNEKWWKENKKNNNK',
  '.KNNKWWKNNKKnnnK',
  'KNNKKKKKKNNKNNNK',
  'KNKEEEEEEKNKnnnK',
  'KKKEEEEEEKKKNNNK',
  '.KNEEEEEENKKnnnK',
  '.KNNEEEENNNNNNNK',
  '..KKKKKKKKKKnnK.'] };

/* わりびきナマズ … 体に 値札。赤い しるしは「引く」の - */
sprites['hj-namazu'] = { rows: [
  '................',
  '.......KKKK.....',
  '......KVVVVK....',
  'V..KKKKVVKKKK...',
  '.VKVVVVVVVVVVK.K',
  '.KVVVVVVVVVVVVKV',
  'KVVWKVVVKKKKKVVV',
  'KVVKKVVVKYYYKVVV',
  'KVVVVVVVKRRRKVVV',
  'VKKKKKKVKYYYKVVK',
  'VKppppppKKKKKVVV',
  'V.KpppppppppVVKV',
  'V..KKppppppKKK.K',
  '.V...KKKKKK.....',
  '..VV............',
  '................'] };


/* ==================== はやせの草原 ==================== */

/* はやさハヤブサ … うしろに、同じ 間かくの しるしが 3つ（同じ 時間に 同じ 道のり） */
sprites['hj-hayabusa'] = { rows: [
  '....KKKKK.......',
  '...KbbbbbK......',
  '..KbbWKbbbK...CC',
  '.KYYbKKbbbK.....',
  'KYYKbWWbbbK.....',
  '.K.KbWWWbbbK..CC',
  '...KKbWWKbbbK...',
  '....KWWWKbgbK...',
  '....KWnWKbbbbKCC',
  '....KnWnKbgbbK..',
  '....KWnWWKbbbbK.',
  '....KnWnWKbgbbK.',
  '.....KWWnWKbbbbK',
  '.....KKYKYKKbbbK',
  '.....YY.YY.KKbbK',
  '.............KK.'] };

/* ひとつぶんブタ … 同じ 箱が 4つ。どの 箱にも 同じ 数だけ 入って いる */
sprites['hj-buta'] = { rows: [
  '..KK......KK....',
  '.KPPK....KPPK...',
  '.KPMPKKKKPMPK...',
  '..KPPPPPPPPK....',
  '.KPPPPPPPPPPK...',
  '.KPWKPPPPWKPK...',
  '.KPKKPPPPKKPK...',
  '.KPPPMMMMPPPK...',
  '.KPPMKMMKMPPK...',
  '..KPPMMMMPPK....',
  '.KKKKKKKKKKKKK..',
  '.KYYKYYKYYKYYK..',
  '.KYRKYRKYRKYRK..',
  '.KKKKKKKKKKKKK..',
  '..KPPK..KPPK....',
  '..KKKK..KKKK....'] };

/* ならしイタチ … 高さの そろった 3つの 箱の 上に 乗る（ならすと 同じ 高さ） */
sprites['hj-itachi'] = { rows: [
  '................',
  '.KK.KK..........',
  'KNNKNNK.........',
  'KNNNNNNK........',
  'KWKNWKNK........',
  'KKKNKKNKKKKKK...',
  'KWnnWWNNNNNNNK..',
  '.KWWWWNNNNNNNNK.',
  '..KKKWWWWWWNNNK.',
  '...KNNKKKKKNNNNK',
  '...KnnK...KnnKNN',
  'KKKKKKKKKKKKKKKN',
  'KCCCKKCCCKKCCCKK',
  'KCCCKKCCCKKCCCKK',
  'KCCCKKCCCKKCCCK.',
  'KKKKKKKKKKKKKKK.'] };


/* ==================== ひれいの森 ==================== */

/* ひれいヒレウオ … せびれが、右へ 行くほど 同じ 割合で 高く なる */
sprites['hj-hireuo'] = { rows: [
  '..............KK',
  '...........KKKRK',
  '........KKKRrRrK',
  '......KKRrRrRrRK',
  '....KKRrRrRrRrK.',
  '...KRRRrRrRrRrKK',
  '..KRRWRRWRRWRRRK',
  '.KRRRWRRWRRWRRrR',
  'KRWKRWRRWRRWRRRr',
  'KRKKRWRRWRRWRRrR',
  'KRRRRWRKKKRWRRRr',
  '.KKRRWKYrYrKRKKR',
  '...KKKYrYrYrK.KK',
  '.....KKYrYrYrK..',
  '.......KKYrYrK..',
  '.........KKKK...'] };

/* はんぴれいハンミョウ … せなかに たて長と 横長の 黄色い しるし。広さは どちらも 4マス */
sprites['hj-hanmyou'] = { rows: [
  '..K..........K..',
  '...K..K..K..K...',
  '...K.KlKKlK.K...',
  '....KKllllKK....',
  '..K.KWKllWKK.K..',
  '...KKKKllKKKK...',
  '....KllllllK....',
  '.KKKKBBBBBBKKKK.',
  'K..KRBBRRBBRK..K',
  '...KRYBRRBBRK...',
  '.KKKRYBRRYYRKKK.',
  'K..KRYBRRYYRK..K',
  '...KRYBRRBBRK...',
  '..K.KBBRRBBK.K..',
  '.K...KKBBKK...K.',
  '.K.....KK.....K.'] };

/* ざひょうヒョウ … おなかに 横と たての じく。赤い 点が 1つ */
sprites['hj-hyou'] = { rows: [
  '.KKK......KKK...',
  'KynyK....KynyK..',
  'KyyyyKKKKyyyyK..',
  '.KynyynnyynyK...',
  '.KyyyyyyyyyyK...',
  '.KyWKyyyyWKyK...',
  '.KnKKyyyyKKnK...',
  '.KyyEEnnEEyyK.K.',
  '..KyEEKKEEyK.KnK',
  '..KKyEEEEyKK.KyK',
  '.KyyWWWBWWyyKKnK',
  '.KnyWWWBRWynKyyK',
  '.KyyBBBBBByyynK.',
  '.KynWWWBWWnyyK..',
  '.KyyWWWBWWyyK...',
  '..KKKKKKKKKK....'] };


/* ==================== かたむきの洞窟 ==================== */

/* かたむキツネ … しっぽが まっすぐ 右上がり。赤い しるしは 1つずつ 上がる */
sprites['hj-kitsune'] = { rows: [
  '.K....K.........',
  'KOK..KOK........',
  'KOKKKKOK.....KK.',
  'KOOOOOOK....KWWK',
  'KWKOOWKK...KWWWK',
  'KKKOOKKK..KROWK.',
  'KWWOOWWK.KOOROK.',
  '.KWKKWK.KOOOORK.',
  '..KWWOKKOROOOK..',
  '...KOOOOOOROK...',
  '..KOOOOOOOOK....',
  '..KOWWOOOOK.....',
  '..KOWWOOOOK.....',
  '..KOWOKKOOK.....',
  '..KnnK.KnnK.....',
  '..KKKK.KKKK.....'],
  swap: { K: 'v', O: 'p', W: 'W', R: 'C', n: 'V' } };

/* せっぺんペリカン … つばさに たての じくと 横の じく。じくの 上に 赤い 点（切片） */
sprites['hj-perikan'] = { rows: [
  '....KKKK........',
  '...KWWWWK.......',
  '...KWKWWK.......',
  'KKKKKWWWK.......',
  'KOOOOOOWWK......',
  'KYYYYYYKWK......',
  'KYyYYYYKWWKKKK..',
  '.KYYYYKKWWWKWWKK',
  '..KKKK.KWWWKWWWK',
  '......KWWWWKWWgK',
  '......KKKKKRKKgK',
  '......KWWWWKWWgK',
  '.......KWWWKWgK.',
  '........KKKKKK..',
  '.........O..O...',
  '........OO.OO...'] };

/* のぼりザカナ … 同じ はばの 階段を、右上へ のぼる */
sprites['hj-zakana'] = { rows: [
  '..........KKKKK.',
  '........KKgggggK',
  '.......KgggggWKK',
  '.....KKggggggKKK',
  '....KKggggggggPK',
  '...KgKgggPPPPPK.',
  '...KKggPPPPWWK..',
  '....KgPPPWWWKK..',
  '.KKKgPPWWWKPK...',
  'KggKPPWWKKKK....',
  'KgggPWKK........',
  '.KKggK......YYYY',
  '..KggK..YYYYYyyy',
  '..KgKYYYYyyyyyyy',
  '...KYYyyyyyyyyyy',
  'YYYYYyyyyyyyyyyy'] };


/* ==================== ほうぶつの塔 ==================== */

/* ほうぶつセンザンコウ … 体を 丸めた 形が、下に 開く 曲線 */
sprites['hj-senzankou'] = { rows: [
  '......KKKK......',
  '....KKeNeNKK....',
  '...KeNeNeNeNK...',
  '..KNeNeNeNeNeK..',
  '..KeNeNeNeNeNK..',
  '.KNeNeNKKNeNeNK.',
  '.KeNeNK..KNeNeK.',
  'KNeNeK....KeNeNK',
  'KeNeNK....KNeNeK',
  'KEEEEK....KeNeNK',
  'KEWKEEK...KNeNeK',
  'KEKKEEK....KNeK.',
  'KEEEEK.....KeNK.',
  '.KEPEK.....KNeK.',
  '..KEEK......KNK.',
  '...KKK.......K..'],
  swap: { K: 'v', e: 'G', N: 'V', E: 'p', W: 'W', P: 'P' } };

/* ひらきヒトデ … おなかに、上に 開く 黄色い 曲線 */
sprites['hj-hitode'] = { rows: [
  '.......KK.......',
  '......KMMK......',
  '......KMMK......',
  '.....KMPPMK.....',
  'KKKKKKMPPMKKKKKK',
  'KMMMMMMMMMMMMMMK',
  'KMPPWKMMMMWKPPMK',
  '.KMMKKMMMMKKMMK.',
  '..KMMMMKKMMMMK..',
  '...KMYMMMMYMK...',
  '...KMYMMMMYMK...',
  '..KMMMYMMYMMMK..',
  '..KMPMMYYMMPMK..',
  '.KMPPMMKKMMPPMK.',
  '.KMMMKK..KKMMMK.',
  '..KKK......KKK..'] };

/* へんかカワセミ … つばさの 黄色い 線が、進むほど 急に なる */
sprites['hj-kawasemi'] = { rows: [
  '................',
  '......KKKK......',
  '.....KtCtCK.....',
  '....KtCtCtCK....',
  'KKKKtWKtttCK....',
  'gggggKKOOttK....',
  'KKKKKWWWOttKK...',
  '....KOOOOKTTYK..',
  '....KOOOKTTTTYK.',
  '....KOOOKTTTTYTK',
  '....KOOOKTTTTYTK',
  '.....KOOKTTYYTTK',
  '.....KOOOKYTTTK.',
  '......KKOOKKttK.',
  '........R.R.KttK',
  '.......RR.RR.KK.'] };


/* ==================== かたよりの神殿 ==================== */

/* ちゅうおうチーター … もようが 5れつ ならび、まん中の 1れつだけ 赤い（中央値） */
sprites['hj-chiitaa'] = { rows: [
  '.............KKK',
  '.KK.KK.......KnK',
  'KYKKYYK......KYK',
  'KYYYYYYK.....KYK',
  'KWKYWKYKKKKK.KYK',
  'KKKYKKYYYYYYKKYK',
  'KEKEEKEYYYYYYYYK',
  '.KEnnEnYnYRYnYnK',
  '..KEEYYYYYYYYYYK',
  '...KKYnYnYRYnYnK',
  '....KYYYYYYYYYYK',
  '....KYYKKKKKYYYK',
  '...KYYK...KYYYK.',
  '..KYYK....KYYKYK',
  '..KnKK....KnKKnK',
  '...KK......KK.KK'] };

/* はこひげアザラシ … 体に 箱ひげ図。箱の 中の 赤い 線が 中央値 */
sprites['hj-azarashi'] = { rows: [
  '................',
  '................',
  '...KKKK.........',
  '..KGGGGKK.......',
  '.KGWKGWKGKKKK...',
  '.KGKKGKKGGGGGKK.',
  'KWWWKKWWGGGGGGGK',
  'KWWKWWKWGGGGGGGK',
  'KGWWWWWGGBBBBGGK',
  '.KGGGGGGGBRWBGBK',
  '.KGGBGGGGBRWBGBK',
  '.KGGBBBBBBRWBBBK',
  '.KGGBGGGGBRWBGBK',
  '..KGGGGGGBBBBGGK',
  '.KgKKGGGGGGGGKgK',
  '.KKK.KKKKKKKKKKK'] };

/* たまたまダチョウ … 足もとに、1 の 目が 出た さいころ */
sprites['hj-dachou'] = { rows: [
  '..KKKK..........',
  '.KSSSSK.........',
  '.KWKSSK.........',
  'OOKKSSK.........',
  '.OKSSSK.........',
  '..KKSSK.........',
  '...KSSK..KKKKK..',
  '...KSSKKKnnnnnKK',
  '...KSSKnnnnnnnWW',
  '...KSSnnnnnnWWWW',
  '....KnnnnnnnnnWK',
  '.....KKnnnnnnKK.',
  'KKKKK..SSKSSK...',
  'KWRWK..SS.SS....',
  'KWWWK..SS.SS....',
  'KKKKK.SSSSSS....'],
  swap: { K: 'v', S: 'G', W: 'W', O: 'C', R: 'M', n: 'V' } };

/* ---------- ボス ---------- */
/* 森の川番ヒレイジロウ … 両わきに 水の おけ。右の おけの 水は、左の ちょうど 2倍の 高さ（片方が 2倍なら、もう 片方も 2倍） */
sprites['hj-b-mori3'] = { rows: [
  '........KKKKKKK.........',
  '......KKnnnnnnnKK.......',
  '.....KnnnnnnnnnnnK......',
  '.....KnnnnnnnnnnnK......',
  '....KRRRRRRRRRRRRRKKK...',
  '....KRRRRRRRRRRRRRRRRK..',
  '....KnssssssssssnKKRRK..',
  '...KsssWKssssKWsssK.KK..',
  '...KsssKKssssKKsssK.....',
  '....KssssssSssssssK.....',
  '....KsssssssssssssK.....',
  '.....KssKWWWWWKssK......',
  '......KssKKKKKssK.......',
  '.....KKKKssssKKKKK......',
  '...KKBBBWKssKWBBBBKKKKKK',
  '..KBBBBBBWKKWBBBBBKEKKEK',
  '.KBBBBBBBBWWBBBBBBKCCCCK',
  'KKKKKKCBBBBBBBBCBKKCCCCK',
  'KEKKEKBCBBBBBBCBCKKCCCCK',
  'KCCCCKBBBBBBBBBBBKKBBBBK',
  'KCCCCKWWWWWWWWWWWKKBBBBK',
  'KCCCCKBBBBBBBBBBBKKBBBBK',
  'KKKKKKnnnnKKnnnnnKKKKKKK',
  '....KKKKKK..KKKKKK......'] };

/* 洞窟の登山家ナナメール … リュックを せおい、同じ 高さずつ 上がる 坂の 道を 登る（1歩ごとに 同じだけ 上がる） */
sprites['hj-b-doukutsu3'] = { rows: [
  '............KR..........',
  '.......KKKKKRK..........',
  '......KttttKRK..........',
  '.....KttTTttttK.........',
  '.....KnnnnnnnnK.........',
  '...KKttttttttttKK.......',
  '....KKNSSSSSSNKK........',
  '....KNSWKSSWKSNK........',
  '....KNSKKSSKKSNK........',
  '....KNPSSSSSSPNK........',
  '.....KSSSRRSSSK..KKK....',
  '...KKKKSSSSSSKKKKSSSK...',
  '..KnnKOKKKKKKOOOOSSSLLLL',
  '..KnnKOOOYYOOOOOOKKKllll',
  '..KnnKOOOYYOOKKKLLLLNNNN',
  '..KnnKOOOYYOOK..llllNNNN',
  '..KnnKOOOOOOLLLLNNNNNNNN',
  '...KKKbbbbbbllllNNNNNNNN',
  '.....KbbKKKbNNNNNNNNNNNN',
  '.....KnnKlKnNNNNNNNNNNNN',
  '....LLLLNNNNNNNNNNNNNNNN',
  '....llllNNNNNNNNNNNNNNNN',
  'LLLLNNNNNNNNNNNNNNNNNNNN',
  'llllNNNNNNNNNNNNNNNNNNNN'] };

/* 塔の花火師ホウブツマル … 頭の 上に、左右 同じ 形の 花火の 曲線。両はしで 火花が ひらく（下に 開く 曲線） */
sprites['hj-b-tou3'] = { rows: [
  '.........YYYYYY.........',
  '.......YY......YY.......',
  '......Y..KKKKKK..Y......',
  '.....Y..KKvvvvKK..Y.....',
  '....Y..KvvvvvvvvK..Y....',
  '...Y.KKKKKKKKKKKKKK.Y...',
  '..Y.KvvvvvvvvvvvvvvK.Y..',
  '...KvvvSvvSSvvSSvvvvK...',
  '.Y.KvvSSSSSSSSSSSSvvK.Y.',
  'YO.KvSSWKSSSSSSKWSSvK.OY',
  'OWOKvSSKKSSSSSSKKSSvKOWO',
  '.O.KvPPSSSSSSSSSSPPvK.O.',
  'R.R.KKSSSRRRRRRSSSKK.R.R',
  '.....KKSSSRRRRSSSKK.....',
  '...KKMMKKSSSSSSKKMMKK...',
  '..KMMMMWWKKSSKKWWMMMMK..',
  '.KMMMMMMWWKKKKWWMMMMMMK.',
  '.KMMYMMMMWWWWWWMMMMYMMK.',
  '.KMYMYMKMMMMMMMMKMYMYMK.',
  '.KMMMMMKMMKKKKMMKMMMMMK.',
  '.KKKKKKKYYYYYYYYKKKKKKK.',
  '.KSSKKMMMMMMMMMMMMKKSSK.',
  '..KKKMMMMMMMMMMMMMMKKK..',
  '....KKKKKKKKKKKKKKKK....'] };

/* 神殿のハコヒゲ仙人 … 白い ひげが 箱ひげ図の 形。箱の 中の 赤い 線が 中央値 */
sprites['hj-b-shinden3'] = { rows: [
  '.........KKKKKK.........',
  '.......KKSSSSSSKK.......',
  '......KSSSWSSSSSSK......',
  '.....KSSSWSSSSSSSSK.....',
  '.....KSSSSSSSSSSSSK.....',
  '.....KSSSSSSSSSSSSK.....',
  '....KWWWWSSSSSSWWWWK....',
  '...KWWWSSSSSSSSSSWWWK...',
  '...KWKSSKSSSSSSKSSKWK...',
  '....KKSKSKSSSSKSKSKK....',
  '.....KPPSSSssSSSPPK.....',
  '.....KSSSSSssSSSSSK.....',
  '.KK...KKKKKKKKKKKK...KK.',
  '.KWKKKKKCCRRCCCCKKKKKWK.',
  '.KWWWWWKCCRRCCCCKWWWWWK.',
  '.KWKKKKKCCRRCCCCKKKKKWK.',
  '.KK.KKKKCCRRCCCCKKKK.KK.',
  '...KpppKKKKKKKKKKpppK...',
  '..KppppKWWWWWWWWKppppK..',
  '..KpppppKWWWWWWKpppppK..',
  '..KppppppppYYppppppppK..',
  '..KKKKpppppYYpppppKKKK..',
  '..KSSKpppppYYpppppKSSK..',
  '...KKKKKKKKKKKKKKKKKK...'] };

/* 水門の番人ヘンカーン … うしろに 大きな 水車、頭に 金の かんむり。むねに 水門。服は、夕やけの 色から 夜の 色へ 変わる */
sprites['hj-b-suimon'] = { rows: [
  '......KNNNCCCCNNNK......',
  '.....KNYNNCYYCNNYNK.....',
  '....KCCYYKYCCYKYYCCK....',
  '...KCCKYYYYCCYYYYKCCK...',
  '..KNCKKYYYYYYYYYYKKCNK..',
  '..NNNKKKKKKKKKKKKKKNNN..',
  '.KNNKKGGWGGGGGGWGGKKNNK.',
  '.KNNKGGGWSSSSSSWGGGKNNK.',
  '.KCCKGWSSSSSSSSSSWGKCCK.',
  '.CCKKGSWKSSSSSSWKSGKKCC.',
  '.CCKKGSKKSSSSSSKKSGKKCC.',
  '.KCCKGPPSSSSSSSSPPGKCCK.',
  '.KNNKGGSSSRRRRSSSGGKNNK.',
  '.KNNKGGKSSSRRSSSKGGKNNK.',
  '..NKKGGKKSSSSSSKKGGKKN..',
  '..KOOKKOWKSSSSKWbKKbbK..',
  '.KOOOOKKKKKKKKKKKKbbbbK.',
  '.KOYOOKgGGGGGGGGgKbbYbK.',
  '.KOOOOKgNnNNNNnNgKbbbbK.',
  '.KOOYOKgNnNNNNnNgKbYbbK.',
  '.KROOOKgNnNNNNnNgKbbbvK.',
  '.KKSSKKgCCCCCCCCgKKSSKK.',
  '.KRRRRKgCWCCWCCBgKvvvvK.',
  '.KKKKKKKKKKKKKKKKKKKKKK.'] };

/* ==================== 敵 ====================
 * level: 強さの目安レベル  hp: 何発で倒せるかの目安(1 = 目安レベルで1発)  atk: 反撃の強さの倍率
 * 強さは 数の浜・式の里の 同じ 順番の 場所と 同じ。敵を 足すときは 末尾に 足す(記録のことばが ボスと おともの 並び順を 使う) */
const Z = { level: 1, hp: 0.5, atk: 0.6 };
function foe(name, sprite, typesList, o) { return Object.assign({ name: name, sprite: sprite, types: typesList }, Z, o || {}); }
const enemies = {
  // くらべの草原
  hibari: foe('くらべヒバリ', 'hj-hibari', ['hj-ratio-simplify', 'hj-ratio-blank']),
  beaver: foe('ひゃくぶんビーバー', 'hj-beaver', ['hj-pct-ten', 'hj-pct-rate']),
  namazu: foe('わりびきナマズ', 'hj-namazu', ['hj-pct-off', 'hj-pct-base']),
  // はやせの草原
  hayabusa: foe('はやさハヤブサ', 'hj-hayabusa', ['hj-speed-dist', 'hj-speed-speed', 'hj-speed-time']),
  buta: foe('ひとつぶんブタ', 'hj-buta', ['hj-unit-rate', 'hj-speed-unit']),
  itachi: foe('ならしイタチ', 'hj-itachi', ['hj-mean']),
  // ひれいの森
  hireuo: foe('ひれいヒレウオ', 'hj-hireuo', ['hj-prop-a', 'hj-prop-val', 'hj-prop-table'], { level: 2, hp: 1, atk: 1 }),
  hanmyou: foe('はんぴれいハンミョウ', 'hj-hanmyou', ['hj-inv-a', 'hj-inv-val'], { level: 2, hp: 1, atk: 1 }),
  hyou: foe('ざひょうヒョウ', 'hj-hyou', ['hj-coord-read'], { level: 3, hp: 1.2, atk: 1 }),
  hireijirou: { name: '森の川番ヒレイジロウ', sprite: 'hj-b-mori3', boss: true, level: 5, hp: 6, atk: 1.2, line: 'おれは 川番ヒレイジロウ。片方が 2倍なら、もう片方も 2倍。この 流れに ついて来い!',
    winLine: 'たいした もんだ! おれの 流れに、ぴったり ついて 来たな。水車も 回るぞ。さあ、通れ!',
    item: '「足なみの 水車」が 回り出した! 回す 力が 2倍なら、くむ 水も 2倍。いつも そろって 増える。',
    types: ['hj-prop-two', 'hj-inv-two'] },
  // かたむきの洞窟(キツネと ザカナは 1階と 2階で 出す 型が ちがう。下の dungeons の types)
  kitsune: foe('かたむキツネ', 'hj-kitsune', ['hj-linear-dir', 'hj-linear-rate'], { level: 3, hp: 1, atk: 1 }),
  perikan: foe('せっぺんペリカン', 'hj-perikan', ['hj-linear-read'], { level: 4, hp: 1.2, atk: 1 }),
  zakana: foe('のぼりザカナ', 'hj-zakana', ['hj-linear-graph', 'hj-linear-dy', 'hj-linear-b'], { level: 5, hp: 1.3, atk: 1 }),
  nanameeru: { name: '洞窟の登山家ナナメール', sprite: 'hj-b-doukutsu3', boss: true, level: 6, hp: 6, atk: 1.2, line: 'わたしは 登山家ナナメール。右へ 1歩で 何段 上がるか、そこから 道が 決まるのさ!',
    winLine: 'おみごと! 1歩ごとの 上がり方を 読めば、頂上まで 見通せるのさ。さあ、この 道を 行きたまえ',
    item: '「ななめ どいの 水車」が 回り出した! はじめの 水に、1回ごとに 同じ 量の 水が 足されて いく。',
    types: ['hj-linear-two', 'hj-linear-cross'] },
  // ほうぶつの塔(センザンコウも 階で 型が ちがう)
  senzankou: foe('ほうぶつセンザンコウ', 'hj-senzankou', ['hj-para-val', 'hj-para-dir'], { level: 8, hp: 1.2, atk: 1 }),
  hitode: foe('ひらきヒトデ', 'hj-hitode', ['hj-para-a', 'hj-para-x'], { level: 8, hp: 1.2, atk: 1 }),
  kawasemi: foe('へんかカワセミ', 'hj-kawasemi', ['hj-para-rate-step', 'hj-para-width'], { level: 9, hp: 1.3, atk: 1 }),
  houbutsumaru: { name: '塔の花火師ホウブツマル', sprite: 'hj-b-tou3', boss: true, level: 11, hp: 6, atk: 1.2, line: 'あたしは 花火師ホウブツマル。x が マイナスでも、2乗すれば プラス。夜空に 曲線を えがくよ!',
    winLine: 'たまやあ! マイナスも プラスも、きれいに 花を さかせたねえ。いい ものを 見せて もらったよ。お通り!',
    item: '「水はねの 水車」が 回り出した! 速さが 2倍なら、水は 4倍の 高さまで はねて、曲線を えがく。',
    types: ['hj-para-range', 'hj-para-rate'] },
  // かたよりの神殿(ダチョウも 階で 型が ちがう)
  chiitaa: foe('ちゅうおうチーター', 'hj-chiitaa', ['hj-median', 'hj-class-val'], { level: 12, hp: 1.2, atk: 1 }),
  dachou: foe('たまたまダチョウ', 'hj-dachou', ['hj-rel-freq', 'hj-prob-one', 'hj-prob-count'], { level: 13, hp: 1.3, atk: 1 }),
  azarashi: foe('はこひげアザラシ', 'hj-azarashi', ['hj-quartile-box'], { level: 14, hp: 1.3, atk: 1 }),
  hakohige: { name: '神殿のハコヒゲ仙人', sprite: 'hj-b-shinden3', boss: true, level: 16, hp: 6, atk: 1.2, line: 'わしは ハコヒゲ仙人。まずは 小さい順に 並べるのじゃ。まん中が 見えれば、全体も 見えるぞ!',
    winLine: 'ほっほっ、あっぱれじゃ。ばらばらの 数も、並べれば 語り出す。もやも 晴れたぞ。通るが よい',
    item: '「ならしの 水車」が 回り出した! 毎日の 水の 量を 記録して、多い 日も 少ない 日も ならして 流す。',
    types: ['hj-prob-dice2', 'hj-quartile-calc'] },
  // もやの水門(前に 出た 敵の 色ちがい)
  moya_hibari: foe('もやの くらべヒバリ', 'hj-hibari', ['hj-ratio-simplify', 'hj-ratio-blank'], { level: 18, hp: 1.3, atk: 1, swap: sprites['hj-hibari'].swap }),
  moya_kitsune: foe('もやの かたむキツネ', 'hj-kitsune', ['hj-linear-dir', 'hj-linear-rate'], { level: 18, hp: 1.3, atk: 1, swap: sprites['hj-kitsune'].swap }),
  moya_senzankou: foe('もやの ほうぶつセンザンコウ', 'hj-senzankou', ['hj-para-val', 'hj-para-dir'], { level: 19, hp: 1.3, atk: 1, swap: sprites['hj-senzankou'].swap }),
  moya_dachou: foe('もやの たまたまダチョウ', 'hj-dachou', ['hj-prob-one', 'hj-rel-freq'], { level: 19, hp: 1.3, atk: 1, swap: sprites['hj-dachou'].swap }),
  henkaan: { name: '水門の番人ヘンカーン', sprite: 'hj-b-suimon', boss: true, level: 21, hp: 8, atk: 1.2, line: 'わたしは 水門の番人ヘンカーン。変わるものと、変わらないもの。きみは 見わけられるかな?',
    winLine: '見わけたね! 水は 流れて 変わっても、きまりは 変わらない。さあ、水門を 開こう。今夜は お祭りだ',
    types: ['hj-ratio-blank', 'hj-pct-word', 'hj-prop-two', 'hj-linear-two', 'hj-linear-area', 'hj-para-rate', 'hj-prob-one', 'hj-prob-dice2', 'hj-sample-est'],
    /* 分野: 割合と比例 / 1次関数 / y = ax^2 / データと確率。戦闘の はじめに 1問ずつ 出す(docs/course-format.md) */
    fields: [['hj-ratio-blank', 'hj-pct-word', 'hj-prop-two'], ['hj-linear-two', 'hj-linear-area'], ['hj-para-rate'], ['hj-prob-one', 'hj-prob-dice2', 'hj-sample-est']] }
};
/* おとも(勝つと 仲間に なる 敵)の 助け: hiso = ひそひそ、tate = たて、teate = てあて。並び順は 記録のことばに 入る。公開したあとは 変えない(敵を 足すときは 末尾に)*/
const otomo = { hibari: 'hiso', beaver: 'tate', namazu: 'teate', hayabusa: 'hiso', buta: 'tate', itachi: 'teate', hireuo: 'hiso', hanmyou: 'tate', hyou: 'teate',
  kitsune: 'hiso', perikan: 'tate', zakana: 'teate', senzankou: 'hiso', hitode: 'tate', kawasemi: 'teate', chiitaa: 'hiso', dachou: 'tate', azarashi: 'teate',
  moya_hibari: 'hiso', moya_kitsune: 'tate', moya_senzankou: 'teate', moya_dachou: 'hiso' };

/* ==================== 地図の 絵・色・背景 ==================== */
/* mirror: true は 左半分だけ。8×8 は くり返し */
const tiles = {
  kusa: { rows: ['yyyyyyyy', 'yeyyyyyy', 'yyyyyNyy', 'yyyyyyyy', 'yyNyyyyy', 'yyyyyyey', 'yNyyyyyy', 'yyyyyyyy'] },
  kusa2: { rows: ['yyyyyyyy', 'yOyyyyyy', 'ORyOyyyy', 'yOyyyyyy', 'yyyyyyyy', 'yyyyyPyy', 'yyyyPWPy', 'yyyyyPyy'] },
  michi: { rows: ['ssssssss', 'sssNssss', 'ssssssss', 'sSssssss', 'ssssssNs', 'ssssssss', 'ssNsssss', 'ssssssSs'] },
  susuki: { rows: ['EyyyEyyy', 'EEyyEEyy', 'yEyyyEyy', 'yeyEyeyy', 'yeyEEeyy', 'NeyyENyy', 'NNyyeNyy', 'yyyyeyyy'] },
  nobana: { rows: ['dddddddddddddddd', 'ddddddddlddddddd', 'dddPddddldddddld', 'ddPWPddddddddddd', 'dddPdddddddddddd', 'ddddddddddddpddd', 'ddddddlddddpWpdd', 'dlddddldddddpddd', 'dldddddddddddddd', 'dddddddddddddddd', 'dddddpdddldddddd', 'ddddpWpddldddddd', 'dddddpdddddddddd', 'dddddddddddddPdd', 'ddldddddddddPWPd', 'ddddddddddlddPdd'] },
  mizu: { rows: ['VVVVVVVV', 'VOOVVVVV', 'VVVVVppV', 'VVVVVVVV', 'VVVppVVV', 'VVVVVVVV', 'pVVVVOOp', 'VVVVVVVV'] },
  asase: { rows: ['VVVVVVVV', 'VeeeVVVV', 'eEEEeVVV', 'VeeeVVpp', 'VVVVVVVV', 'VVpVVeeV', 'VVVVeEEe', 'VVVVVeeV'] },
  kawara: { rows: ['gggggggg', 'gGGggngg', 'gGGggggg', 'gggggGgg', 'ggngGGGg', 'gggggggg', 'GGggggng', 'gggggggg'] },
  hashi3: { rows: ['GGGGGGGG', 'GgGGGGGG', 'GGGGgGGG', 'gggggggg', 'GGGGGGGG', 'GGgGGGGG', 'GGGGGGgG', 'gggggggg'] },
  yama3: { under: 'kusa', mirror: true, rows: ['.......v', '.......v', '.......v', '......vP', '.....vPV', '.....vPV', '....vPVV', '....vpVV', '...vpVvV', '..vpVVVV', '..vpVVVV', '.vVVvVVV', 'vVVVVVVV', 'vVVVVVvV', 'vVVVVVVV', 'vvvvvvvv'] },
  ki3: { under: 'kusa', mirror: true, rows: ['.....KKK', '...KKROO', '..KROOOR', '.KROORRR', '.KRORRRO', 'KRRRRROR', 'KRRORRRR', 'KrRRRRRR', 'KrrRRRRr', '.KrrRrrr', '..KrrrrK', '...KKKKn', '......Kn', '......Kn', '.....Knn', '.....KKK'] },
  ie3: { under: 'kusa', mirror: true, rows: ['........', '......KK', '....KKVV', '..KKVVpV', 'KKVVVVVV', 'KVVpVVVV', 'KvvvvvvV', 'KKKKKKKK', '.KEEEEEE', '.KEKKKKE', '.KEKYYKE', '.KEKKKKE', '.KEKYYKE', '.KEKKKKE', '.KEEEEEE', '.KKKKKKK'] },
  fuda3: { under: 'kusa', mirror: true, rows: ['........', '........', '.KKKKKKK', '.KNNNNNN', '.KNEEEEE', '.KNEKKEK', '.KNEEEEE', '.KNEKEKK', '.KNEEEEE', '.KNNNNNN', '.KKKKKKK', '......Kn', '......Kn', '......Kn', '......KK', '........'] },
  touro: { under: 'mizu', mirror: true, rows: ['........', '........', '...KKKKK', '...KYYYY', '...KYWWK', '...KYWWK', '...KYWWK', '...KYWWK', '...KYYYY', '..KKKKKK', '..KNNNNN', '..KKKKKK', '...OOOOO', '....YYYY', '......OO', '........'] },
  tatetouro: { under: 'kusa', mirror: true, rows: ['.....KKK', '...KKNNN', '..KNNNNN', '..KKKKKK', '...KEEEE', '...KEKEE', '...KEKEE', '...KEEEE', '...KKKKK', '......Kn', '......Kn', '......Kn', '......Kn', '.....KKn', '....KGGG', '....KKKK'] },
  /* 水車。tomari = 止まって いる。suisha1〜4 = 回って いる */
  tomari: { under: 'kawara', rows: ['.....KKKKKK.....', '...KKggGGggKK...', '..KKgggGGgggKK..', '.KKGgKKGGKKgGKK.', '.KggKnnGGnnKggK.', 'KggKnnnGGnnnKggK', 'KggKnnnggnnnKggK', 'KGGGGGggggGGGGGK', 'KGGGGGggggGGGGGK', 'KggKnnnggnnnKggK', 'KggKnnnGGnnnKggK', '.KggKnnGGnnKggK.', '.KKGgKKGGKKgGKK.', '..KKgggGGgggKK..', '...KKggGGggKK...', '.....KKKKKK.....'] },
  suisha1: { under: 'mizu', rows: ['.....KKKKKK.....', '...KKENNNNEKK...', '..KKNENNNNENKK..', '.KKNNKKnnKKNNKK.', '.KNNKnnnnEnKNNK.', 'KEEKnnnnEEnnKEEK', 'KNNKEEnRRnnnKNNK', 'KNNnnERRRRnnnNNK', 'KNNnnnRRRREnnNNK', 'KNNKnnnRRnEEKNNK', 'KEEKnnEEnnnnKEEK', '.KNNKnEnnnnKNNK.', 'CKKNNKKnnKKNNKKC', '.CKKNENNNNENKKC.', 'W.CKKENNNNEKKC.W', '.W.C.KKKKKK.C.W.'] },
  suisha2: { under: 'mizu', rows: ['WWW..KKKKKK.....', 'CCCWWWNNNNEKK...', 'EEECCCWWNNENKK..', 'KKKEEECCWWWNNKK.', '.KNKKKEECCCWWNK.', 'KEEKnnKKEEECCCEK', 'KNNKEEnYKKKEECCK', 'KNNnnEYYYYnKKCWK', 'KNNnnnYYYYEnnCWK', 'KNNKnnnYYnEEKCCK', 'KEEKnnEEnnnnKCWK', '.KNNKnEnnnnKNCW.', '.KKNNKKnnKKNNCC.', '..KKNENNNNENKCW.', '...KKENNNNEKKCW.', '.....KKKKKK..CC.'] },
  suisha3: { under: 'mizu', rows: ['.....KWWWWK.....', '...KWWCCCCWWK...', '..KWCCNNNNCWWK..', '.KWCCKKnnKKCCWK.', '.WCNKnnnnEnKNWW.', 'KCCKnnnnEEnnKCWK', 'WCNKEEnTTnnnKNCW', 'CNNnnETTTTnnnNNW', 'CNNnnnTTTTEnnNNC', 'KNNKnnnTTnEEKNNK', 'KEEKnnEEnnnnKEEK', 'WKNNKnEnnnnKNNKW', '.KKNNKKnnKKNNKK.', '..KKNENNNNENKK..', 'C..KKENNNNEKK..C', '.....KKKKKK.....'] },
  suisha4: { under: 'mizu', rows: ['.....KKKKKK.....', '...KKENNNNEKK...', '..KKNENNNNENKK..', '.KKNNKKnnKKNNKK.', '.KNNKnnnnEnKNNK.', 'KEEKnnnnEEnnKEEK', 'KNNKEEnPPnnnKNNK', 'KNNnnEPPPPnnnNNK', 'KNNnnnPPPPEnnNNK', 'WWWWWWWWWWWWWWWW', 'CCBCCCCCCBCCCCCC', 'CCCCCBCCCCCCBCCC', 'CBCCCCCCBCCCCCCB', 'CCCCBCCCCCCBCCCC', 'BCCCCCCBCCCCCCBC', 'CCCBCCCCCCBCCCCC'] },
  i_machi3: { under: 'kusa', mirror: true, rows: ['........', '......VV', '....VVVV', '..VVVVpV', '.VVpVVVV', '.vvvvvvv', '.KEEEEEE', '.KEYYEEn', '.KEYYEEn', '.KEEEEEn', '.KEEEEnn', '.KEEEEnn', '.KKKKKKK', '........', '........', '........'] },
  i_mori3: { under: 'kusa', mirror: true, rows: ['....KKKK', '..KKOOYY', '.KOOYYYO', 'KOOYYOOO', 'KOYOOOOO', 'KOOOOYYO', 'KsOOOOOO', 'KssOOOKK', '.KssOKKK', '.KKssKKK', '...KKKKK', '....nKKK', '....nKKK', '...nnKKK', '........', '........'] },
  i_ana3: { under: 'kusa', mirror: true, rows: ['........', '........', '.....ggg', '...ggGGG', '..gGGGGG', '.gGGGKKK', '.gGGKKKK', 'gGGKKKKK', 'gGGKKKKK', 'gGKKKKKK', 'gGKKKKKK', 'gGKKKKKK', 'gGKKKKKK', 'gggKKKKK', '........', '........'] },
  i_tou3: { under: 'kusa', mirror: true, rows: ['.......K', '......KM', '.....KMM', '....KKKK', '......KG', '......KY', '.....KKG', '....KMMM', '...KKKKK', '.....KGG', '.....KGY', '....KKGG', '...KMMMM', '..KKKKKK', '....KGGn', '....KGGn'] },
  i_shinden3: { under: 'kusa', mirror: true, rows: ['.......K', '.....KKW', '...KKWWW', '.KKWWWGG', 'KWWWWGGV', 'KKKKKKKK', '.KWGKWGK', '.KWGKWGK', '.KWGKWGn', '.KWGKWGn', '.KWGKWGn', '.KWGKWGn', '.KWGKWGn', 'KKKKKKKK', 'KGGGGGGG', 'KKKKKKKK'] },
  i_suimon: { under: 'mizu', mirror: true, rows: ['.KKKKKKK', 'KVVVVVVV', 'KKKKKKKK', '.KGGKNNN', '.KGGKNnN', '.KGgKNnN', '.KGGKNnN', '.KgGKNnN', '.KGGKNnN', '.KGGKKKK', '.KGgKCCC', '.KGGKBCC', 'KGGGKCCC', 'KGgGKCCB', 'KGGGKWCC', 'KKKKKWWC'] }
};
const themes = {
  mori3: { id: 'mori3', floor: 'floor_forest', wall: 'tree_dark', swap: { d: 'r', l: 'O' }, bg: ['#5a2438', '#a84020', '#e08830'] },
  doukutsu3: { id: 'doukutsu3', floor: 'floor_cave', wall: 'wall_cave', down: true, swap: { N: 'g', n: 'v', y: 'C' }, bg: ['#1c1440', '#4a3a80', '#6c7cb8'] },
  tou3: { id: 'tou3', floor: 'floor_tower', wall: 'wall_tower', swap: { G: 'p', g: 'v', b: 'K', v: 'V' }, bg: ['#180830', '#58186c', '#c83c70'] },
  shinden3: { id: 'shinden3', floor: 'floor_cave', wall: 'wall_tower', swap: { G: 'W', g: 'p', n: 'e', N: 'E' }, bg: ['#e8e0f8', '#a090d0', '#584888'] },
  suimon: { id: 'suimon', floor: 'floor_tower', wall: 'wall_tower', swap: { G: 'C', g: 'b', b: 'K', v: 'g' }, bg: ['#102048', '#285890', '#70a8d0'] }
};
/* 草原の 戦闘の 背景(上から [色, 高さ]。合わせて 112) */
const susukino = [['#8a4f8c', 14], ['#d8687c', 14], ['#f0986c', 14], ['#f8c078', 10], ['#5c4080', 8], ['#c8a058', 12], ['#8c6c30', 2], ['#d8b468', 14], ['#94743c', 2], ['#b89048', 22]];   // 夕やけ・むらさきの 山・すすきの 野原
const hayase = [['#8a4f8c', 14], ['#d8687c', 14], ['#f0986c', 12], ['#f8c078', 10], ['#5c4080', 8], ['#7a68b8', 6], ['#f0b078', 2], ['#7a68b8', 8], ['#c0a8e0', 1], ['#4c7850', 10], ['#345c40', 2], ['#5c8858', 25]];   // 夕やけ・山・流れの 速い 川・川べりの 草

/* ==================== マップ ==================== */
/* 川べりの 水車: ボスに 勝つと 止まった 絵から 回る 絵に 変わり、まわりの 川に 水が もどる(tileWhen)。どれに 話しかけても、いくつ 回ったかの 文(gather) */
const GATHER = { type: 'gather', of: 'suimon',
  none: '夕方の 川べりだ。水車は まだ 1つも 回って いない。ボスに 1体 勝つたびに、1つ 回り出すよ。',
  some: '止まって いる 水車は、あと {k}こ。森、洞窟、塔、神殿の ボスに 勝つと、1つずつ 回り出すよ。',
  open: '水車が 4つとも 回った! 「もやの水門」への 道が 開いたよ。番人が 待って いる。',
  done: '水門が ひらいた! 川 いっぱいに 水が 流れ、とうろうの 明かりが つづく。とうろう流しの 始まりだ!' };
function suisha(boss, tile) { return { tile: 'tomari', solid: true, tileWhen: { flag: 'boss:' + boss, tile: tile }, event: GATHER }; }
/* 町の 川: 水の ない 川原 → 水。touro = さいごの ボスに 勝つと とうろうが 流れる 所 */
function kawa(boss, touro) { const w = { flag: 'boss:' + boss, tile: 'mizu' }; return { tile: 'kawara', solid: true, tileWhen: touro ? [w, { flag: 'boss:henkaan', tile: 'touro' }] : w }; }
const maps = {
  town: {
    bgm: 'town', bgmWhen: { flag: 'boss:henkaan', bgm: 'movie' },      // さいごの ボスに 勝ったあとは オープニングの 曲
    rows: [
      'TTTTTTTTnTTTTTTTT',
      'T.hhh..q=..hhh.uT',
      'T.hih...=..hch..T',
      'T..=..w.=...=.v.T',
      'T,.==========..,T',
      'Tz......=...j..sT',
      'y===============x',
      'Tu.,..t.=.t.,..uT',
      '11L11U22B33Y44F44',
      '11152222B33634447',
      'Tuu..,..=.k..uuuT',
      'T..m....=..hhh..T',
      'T,...b..=..hph.,T',
      'T.r.....====...uT',
      'TTTTTTTTTTTTTTTTT'],
    legend: {
      L: suisha('hireijirou', 'suisha1'),
      U: suisha('nanameeru', 'suisha2'),
      Y: suisha('houbutsumaru', 'suisha3'),
      F: suisha('hakohige', 'suisha4'),
      1: kawa('hireijirou'),
      2: kawa('nanameeru'),
      3: kawa('houbutsumaru'),
      4: kawa('hakohige'),
      5: kawa('hireijirou', true),
      6: kawa('houbutsumaru', true),
      7: kawa('hakohige', true),
      B: { tile: 'hashi3' },
      t: { tile: 'tatetouro', solid: true },
      u: { tile: 'susuki' },
      i: { tile: 'wood', solid: true, npc: { pal: { 1: 'R', 2: 'N', h: 'y' } }, event: { type: 'inn' } },
      c: { tile: 'wood', solid: true, npc: { pal: { 1: 'W', 2: 'W', h: 'g' } }, event: { type: 'church' } },
      p: { tile: 'wood', solid: true, npc: { pal: { 1: 'l', 2: 'N', h: 'K' } }, event: { type: 'shop' } },
      /* 長老: 次に 行く 所の 助言は 1つだけ(森 → 洞窟 → 塔 → 神殿 → 水門の 順)。先に 進んだ 分は とばす */
      v: { tile: 'kusa', solid: true, npc: { pal: { 1: 'b', 2: 'n', h: 'W' } }, event: { type: 'talk', id: 'chourou', lines: [
        { first: true, text: '長老「ようこそ。とうろうを 作って おります、長老ですぞ。水車が 止まり、川の 水が へりましてな」' },
        { first: true, text: '長老「くらべの草原では、もとに する 数を 先に さがすのですな。もとが 決まれば、くらべられますぞ」' },
        '長老「まちがいは、川の 曲がり角ですな。遠回りに 見えても、ちゃんと 海へ 向かって おりますぞ」',
        '長老「数が 変わって いく ときは、変わらない ものを さがすのですな。そこに きまりが ありますぞ」',
        { after: 'hireijirou', before: 'nanameeru', text: '長老「森の 水車が 回りましたな。比例を 知る 力は、この先の 直線の グラフでも 役に 立ちますぞ」' },
        { after: 'nanameeru', before: 'houbutsumaru', text: '長老「洞窟の 水車が 回りましたな。傾きを 読む 力は、曲線の 進む 向きを 知る ときにも 使えますぞ」' },
        { after: 'houbutsumaru', before: 'hakohige', text: '長老「塔の 水車が 回りましたな。曲線を 読む 力は、投げた ボールの 高さを 知る ときにも 使えますぞ」' },
        { after: 'hakohige', before: 'henkaan', text: '長老「神殿の 水車が 回りましたな。データを 読む 力は、明日を 予想する ときにも 役に 立ちますぞ」' },
        { before: 'hireijirou', text: '長老「はやせの草原では、1つ分を 考えるのですな。1時間で いくつ、1こで いくつ、ですぞ」' },
        { before: 'hireijirou', text: '長老「森では、片方を 2倍に してみるのですな。もう 片方が 2倍か 半分かで、分かりますぞ」' },
        { after: 'hireijirou', before: 'nanameeru', text: '長老「洞窟では、右へ 1歩 進んでみるのですな。そこで いくつ 上がるかが、傾きですぞ」' },
        { after: 'nanameeru', before: 'houbutsumaru', text: '長老「塔では、かけるより 2乗が 先ですな。マイナスの 数も、2乗すれば プラスですぞ」' },
        { after: 'houbutsumaru', before: 'hakohige', text: '長老「神殿では、まず 小さい順に ならべるのですな。まん中が すっと 見えて きますぞ」' },
        { after: 'hakohige', before: 'henkaan', text: '長老「番人の 問題は、紙に 書いて 考えるのですな。分かる 数から 1つずつ 進めば よいのですぞ」' },
        { after: 'henkaan', text: '長老「川に 水が もどり、もやも 晴れましたな。さあ、とうろうを 流しましょう。よい 夜に なりますぞ」' },
        { after: 'henkaan', text: '長老「川の 旅は、ここで おしまいですな。つぎの 大地へは、メニューの「大地を えらぶ」から 行けますぞ」' }] } },
      w: { tile: 'kusa', solid: true, npc: { pal: { 1: 'O', 2: 'B', h: 'K' } }, event: { type: 'talk', lines: [
        'こども「12 : 20 を 6 : 10 で 止めちゃった。まだ 2 で われて、3 : 5 に なるんだったよ!」',
        'こども「2 : 3 = 8 : x で、6 を 足しちゃった。前が 4倍だから、後ろも 4倍で 12 だったよ!」',
        'こども「20%引きの 値段を、もとの 20% って 答えちゃった。20% は へる ぶんで、値段は 80% だったよ!」',
        'こども「20% が 120円の とき、120円の 20% を 出しちゃった。もとは 5倍の 600円だったよ!」'] } },
      k: { tile: 'kusa', solid: true, npc: { pal: { 1: 'Y', 2: 'V', h: 'N' } }, event: { type: 'talk', lines: [
        'こども「時速 50km で 150km 走る 時間を、かけ算に しちゃった。150 ÷ 50 で、3時間だったよ!」',
        'こども「時速 240km を 分速に する とき、60倍しちゃった。1分間は 短いから、60 で わって 4km だったよ!」',
        'こども「6こで 540円の とき、6 ÷ 540 に しちゃった。1こ分の お金は、540 ÷ 6 で 90円だったよ!」',
        'こども「3、4、11 の 平均を、まん中の 4 に しちゃった。合計の 18 を 3 で わって、6 だったよ!」'] } },
      m: { tile: 'kusa', solid: true, npc: { pal: { 1: 'L', 2: 'N', h: 'n' } }, event: { type: 'talk', lines: [
        'こども「反比例なのに、6 ÷ 3 で a を 出しちゃった。x = 3、y = 6 なら、3 × 6 で 18 だったよ!」',
        'こども「左へ 2、上へ 4 の 点を、(4, -2) に しちゃった。横が 先だから、(-2, 4) だったよ!」',
        'こども「x = 2 で y = 8 だから a = 4。ここで 止まっちゃった。x = 5 なら y = 20 だったよ!」'] } },
      b: { tile: 'kusa', solid: true, npc: { pal: { 1: 'C', 2: 'R', h: 'n' } }, event: { type: 'talk', lines: [
        'こども「y = 3x - 2 の 切片を、2 って 読んじゃった。前の 符号も いっしょに 読んで、-2 だったよ!」',
        'こども「x が 3 増えて y が 12 増えた とき、12 って 答えちゃった。12 ÷ 3 で、4 だったよ!」',
        'こども「y = 2x + 5 で x が 3 増えた とき、5 も 足しちゃった。増えるのは 2 × 3 で、6 だったよ!」'] } },
      r: { tile: 'kusa', solid: true, npc: { pal: { 1: 'P', 2: 'b', h: 'y' } }, event: { type: 'talk', lines: [
        'こども「y = 3x^2 で x = 2 の とき、先に 3 を かけちゃった。2乗が 先だから、12 だったよ!」',
        'こども「y = x^2 の -1 ≦ x ≦ 2 で、両はしだけ 見ちゃった。最小値は、x = 0 の 所で 0 だったよ!」',
        'こども「x が 3、y が 30 増えて、30 って 答えちゃった。変化の割合は、30 ÷ 3 で 10 だったよ!」'] } },
      j: { tile: 'kusa', solid: true, npc: { pal: { 1: 'V', 2: 'n', h: 'K' } }, event: { type: 'talk', lines: [
        'こども「7、2、12、4、9 の 中央値を、12 に しちゃった。小さい順に ならべると、7 だったよ!」',
        'こども「四分位範囲で、ひげの はしを 見ちゃった。見るのは 箱で、6 から 14 なら 8 だったよ!」',
        'こども「さいころ 2つの 出方を、6 + 6 で 12通りに しちゃった。6 × 6 で、36通りだったよ!」'] } },
      z: { tile: 'fuda3', solid: true, event: { type: 'sign', text: '【道しるべ】西:くらべの草原 / ひれいの森 / かたよりの神殿' } },
      s: { tile: 'fuda3', solid: true, event: { type: 'sign', text: '【道しるべ】東:はやせの草原 / かたむきの洞窟 / ほうぶつの塔' } },
      q: { tile: 'fuda3', solid: true, event: { type: 'sign', text: '【道しるべ】北:もやの水門' } },
      n: { tile: 'michi', event: { type: 'map', map: 'world', x: 13, y: 8 } },
      x: { tile: 'michi', event: { type: 'map', map: 'world', x: 14, y: 9 } },
      y: { tile: 'michi', event: { type: 'map', map: 'world', x: 12, y: 9 } }
    }
  },
  /* まん中が ゆうやけの町。西 = くらべの草原・森・神殿、東 = はやせの草原・洞窟・塔、北 = もやの水門。川(~)は、さいごの ボスに 勝つと 水が もどる */
  world: {
    bgm: 'field',
    rows: [
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^~~^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^==K~^^^^^^^^C^^^^^',
      '^^^^^fff^^^^q=~~^^^^^ddddddd^^^',
      '^^^ffffffff^.=~~~.,dddddddddd^^',
      '^^fffffffff..=.~~..ddddddddddd^',
      '^Jffffffffff.=.~~.dddddddddddd^',
      '^fffffffffff.=..~~.ddddddddddd^',
      '^ffffTfffffu.=..~~.sdddddddddd^',
      'Tffffffffff==H==BB===ddddddddd^',
      'Tfffffffffff.=..~~..dddddTdddd^',
      'TTffffffffff,=.~~~.ddddddddddG^',
      'TTTfffffTfff.==~~.,ddddddddddd^',
      'TTTTffffffff..=~~..dddddddddd^^',
      'TTFfffffff,..T~~...,ddddddd^^^^',
      'TTTTTffff..TT~~~..TT,,ddd^^^^^^',
      'TTTTTTT..TTT~~~~TTTTTT^^^^^^^^^',
      'TTTTTTTTTT~~~~~~~TTTTTTTT^^^^^^',
      'TTTTTTTT~~~~~~~~~~~TTTTTTTTT^^^'],
    legend: {
      f: { tile: 'susuki', zone: 'kurabe' },
      d: { tile: 'nobana', zone: 'hayase' },
      '~': { tile: 'asase', solid: true, tileWhen: { flag: 'boss:henkaan', tile: 'mizu' } },
      B: { tile: 'hashi3' },
      H: { tile: 'i_machi3', event: { type: 'map', map: 'town', x: 8, y: 7 } },
      F: { tile: 'i_mori3', event: { type: 'dungeon', id: 'hirei' } },
      C: { tile: 'i_ana3', event: { type: 'dungeon', id: 'katamuki' } },
      G: { tile: 'i_tou3', event: { type: 'dungeon', id: 'houbutsu' } },
      J: { tile: 'i_shinden3', event: { type: 'dungeon', id: 'katayori' } },
      K: { tile: 'i_suimon', event: { type: 'dungeon', id: 'suimon' } },
      q: { tile: 'fuda3', solid: true, event: { type: 'sign', text: '【水門への道】水車が 4つ 回ると、「もやの水門」への 道が 開きます。' } },
      u: { tile: 'fuda3', solid: true, event: { type: 'sign', text: '【くらべの草原】何を もとに するかと、何倍に なるかに 注目。' } },
      s: { tile: 'fuda3', solid: true, event: { type: 'sign', text: '【はやせの草原】1つ分の 数と、時間の 単位に 注目。' } }
    }
  }
};
/* unit は 中に 入る前に 出る 看板の 文(エンジンが「【ひれいの森】」と「目安レベル」を 付ける) */
const dungeons = {
  hirei: { name: 'ひれいの森', unit: 'y が x の 何倍かに 注目。道中は 暗算で 進めます。', level: 2, theme: 'mori3', boss: 'hireijirou',
    floors: [{ enemies: ['hireuo'] }, { enemies: ['hanmyou', 'hyou'], sign: '【2階】ここからは 反比例と 座標。かけた 答えと、横、縦の 順番に 注目。' }],
    bossSign: '【この先 川番の 小屋】先に 求める a に 注目。体力を 回復して 進もう。' },
  katamuki: { name: 'かたむきの洞窟', unit: 'x の 前の 数と、うしろの 数に 注目。道中は 暗算で 進めます。', level: 3, theme: 'doukutsu3', boss: 'nanameeru',
    floors: [{ enemies: ['kitsune', 'perikan', 'zakana'], types: { kitsune: ['hj-linear-dir'], zakana: ['hj-linear-graph'] } },
      { enemies: ['kitsune', 'zakana'], types: { kitsune: ['hj-linear-rate'], zakana: ['hj-linear-dy', 'hj-linear-b'] }, sign: '【2階】ここからは 変わり方。x が いくつ 増えたかに 注目。' }],
    bossSign: '【この先 登山家の テント】2つの 点と、2つの 式に 注目。体力を 回復して 進もう。' },
  houbutsu: { name: 'ほうぶつの塔', unit: '2乗する 数と、x^2 の 前の 数に 注目。道中は 暗算で 進めます。', level: 8, theme: 'tou3', boss: 'houbutsumaru',
    floors: [{ enemies: ['senzankou', 'hitode'], types: { senzankou: ['hj-para-val'] } },
      { enemies: ['senzankou', 'kawasemi'], types: { senzankou: ['hj-para-dir'] }, sign: '【2階】曲線の 開く 向きと、x が いくつ 増えたかに 注目。' }],
    bossSign: '【この先 花火の 打ち上げ場】x の 範囲と、y の 変わり方に 注目。体力を 回復して 進もう。' },
  katayori: { name: 'かたよりの神殿', unit: 'まん中の 数と、全体の 数に 注目。道中は 暗算で 進めます。', level: 12, theme: 'shinden3', boss: 'hakohige',
    floors: [{ enemies: ['chiitaa', 'dachou'], types: { dachou: ['hj-rel-freq'] } },
      { enemies: ['azarashi', 'dachou'], types: { dachou: ['hj-prob-one', 'hj-prob-count'] }, sign: '【2階】箱の はしと、起こり方が 全部で 何通りかに 注目。' }],
    bossSign: '【この先 仙人の 庭】4つに 分ける 所と、6 × 6 の 表に 注目。体力を 回復して 進もう。' },
  suimon: { name: 'もやの水門', unit: '道中は 暗算で。変わる ものと、変わらない ものに 注目。', level: 18, theme: 'suimon', boss: 'henkaan',
    need: ['boss:hireijirou', 'boss:nanameeru', 'boss:houbutsumaru', 'boss:hakohige'],
    needText: GATHER.some,
    openText: GATHER.open,
    floors: [{ enemies: ['moya_hibari', 'moya_kitsune'] },
      { enemies: ['moya_senzankou', 'moya_dachou'], sign: '【2階】x^2 の 前の 数と、全部の 数に 注目。' },
      { enemies: ['moya_hibari', 'moya_kitsune', 'moya_senzankou', 'moya_dachou'], sign: '【3階】森、洞窟、塔、神殿の 問題が まじって 出ます。何を 聞かれているかに 注目。' }],
    bossSign: '【この先 番人の 部屋】図と 表に 書ける ことに 注目。計算用紙を 用意しよう。' }
};

/* ==================== 曲・オープニング ==================== */
/* はじまりの大地 ③ 変化の川の 曲(自作。2026-12-27 下書き。先生の OK を まつ。11_川の曲.txt)
   lead メロディー・chord 伴奏・bass 低い 音・drum 太鼓(2026-12-29 アレンジ)。音符は 名前:長さ(8分音符 いくつ分)。-:2 は 休み。A+B は 同時に 鳴らす。コースの M.registerCourse に music: MUSIC として わたす。
   町だけ 3拍子。最後の ボスに 勝ったあとの 町は movie「水面の夕日」を 流す(bgmWhen)。 */
const MUSIC = {
  /* オープニング「水面の夕日」 高い音が1つだけ鳴り、夕日がしずむように、ゆっくり下りてくる曲 */
  movie: { tempo: 96,
    lead: 'A5:6 G5:2 F5:3 E5:1 D5:4 F5:2 D5:2 A#4:4 C5:6 A4:2 E5:2 D5:1 C5:1 D5:2 E5:2 F5:7 -:1',
    chord: '-:8 -:5 A3:1 D4:1 F4:1 -:3 D4:1 -:1 F3:1 A#3:1 D4:1 -:1 A3:1 C4:1 F4:1 -:1 C4:1 A3:1 -:1 -:1 G3:1 C4:1 E4:1 -:1 G3:1 C4:1 E4:1 -:1 A3:1 C4:1 F4:1 A4:2 -:2',
    bass: '-:8 D3:4 A2:4 A#2:4 F2:4 F2:4 C3:4 C3:4 G2:4 F2:4 C3:4',
    drum: '' },
  /* 町「ゆうやけの町」 伴奏が先に鳴り、メロディがおくれて入る、なつかしい3拍子の曲 */
  town: { tempo: 100,
    lead: '-:2 E5:2 E5:2 F5:4 E5:1 D5:1 -:2 C5:2 C5:2 D5:4 C5:1 B4:1 -:2 A4:2 C5:2 E5:4 D5:1 C5:1 -:2 D5:2 F5:2 E5:5 -:1 A5:4 G5:1 F5:1 G5:4 E5:2 F5:4 E5:1 D5:1 E5:4 C5:2 -:2 C5:2 D5:2 E5:3 D5:1 C5:2 B4:2 D5:2 G#4:2 A4:5 -:1',
    chord: '-:1 A3:1 C4+E4:1 -:1 C4+E4:1 -:1 -:1 A3:1 D4:1 F4:1 -:1 D4:1 -:1 A3:1 C4+E4:1 -:1 C4+E4:1 -:1 -:1 G3:1 B3:1 D4:1 -:1 B3:1 -:1 F3:1 A3+C4:1 -:1 A3+C4:1 -:1 -:1 G3:1 C4:1 E4:1 -:1 G3:1 -:1 F3:1 A3+D4:1 -:1 A3+D4:1 -:1 -:1 G#3:1 B3:1 E4:1 G#4:1 B4:1 -:1 A3:1 C4:1 F4:1 -:1 C4:1 -:1 G3:1 C4:1 E4:1 -:1 C4:1 -:1 A3:1 D4:1 F4:1 -:1 A3:1 -:1 A3:1 C4:1 E4:1 -:1 E4:1 -:1 F3:1 A3+C4:1 -:1 A3+C4:1 -:1 -:1 G3:1 C4+E4:1 -:1 C4+E4:1 -:1 -:1 G#3:1 B3+E4:1 -:1 B3+E4:1 -:1 -:1 A3:1 C4:1 E4:1 C4:1 A3:1',
    bass: 'A2:4 E2:2 D3:4 A2:2 A2:4 E2:2 G2:4 D3:2 F2:4 C3:2 C3:4 G2:2 D3:4 A2:2 E2:4 B2:2 F2:4 C3:2 C3:4 G2:2 D3:4 A2:2 A2:4 E2:2 F2:4 C3:2 C3:4 G2:2 E2:4 B2:2 A2:4 E2:2',
    drum: '' },
  /* 草原「川風とすすき」 風がさっとふきぬけるように、細かい音がかけ下りる曲 */
  field: { tempo: 132,
    lead: '-:1 G5:1 F#5:1 E5:1 F#5:2 B4:2 E5:5 D5:1 C5:2 -:1 D5:1 E5:1 D5:1 B4:2 G4:2 A4:6 -:2 -:1 G5:1 F#5:1 E5:1 F#5:2 G5:2 G5:3 A5:1 G5:2 E5:2 -:1 E5:1 D5:1 C5:1 E5:2 A4:2 D5:6 -:2 B4:3 D5:1 G5:4 F#5:3 E5:1 D5:4 E5:3 F#5:1 G5:2 E5:2 D5:6 -:2 C5:2 E5:2 A5:3 G5:1 F#5:2 D5:2 A4:2 D5:2 E5:2 D5:1 C5:1 G4:2 A4:2 B4:6 -:2',
    chord: 'G3+B3+E4:1 -:2 B3+E4:1 -:1 B3+E4:1 G3+B3:1 -:1 -:1 G3:1 C4:1 E4:1 -:1 G3:1 C4:1 E4:1 G3+B3+D4:1 -:2 B3+D4:1 -:1 G3+B3:1 B3+D4:1 -:1 -:1 F#3:1 A3:1 D4:1 -:1 A3:1 D4:1 F#4:1 G3+B3+E4:1 -:2 B3+E4:1 -:1 B3+E4:1 B3+E4:1 -:1 -:1 G3:1 C4:1 E4:1 -:1 G3:1 C4:1 E4:1 A3+C4+E4:1 -:2 C4+E4:1 -:1 A3+E4:1 A3+E4:1 -:1 -:1 A3:1 D4:1 F#4:1 -:1 A3:1 F#4:1 A4:1 -:1 G3:1 B3:1 D4:1 -:1 B3:1 D4:1 G4:1 -:1 F#3:1 A3:1 D4:1 -:1 A3:1 D4:1 A3:1 -:1 G3:1 C4:1 E4:1 -:1 C4:1 E4:1 C4:1 -:1 G3:1 B3:1 D4:1 -:1 B3:1 D4:1 G4:1 -:1 C4+E4:1 -:1 C4+E4:1 -:1 C4+E4:1 C4+E4:1 -:1 -:1 A3+D4:1 -:1 A3+D4:1 -:1 F#3+A3:1 A3+D4:1 -:1 -:1 C4+E4:1 -:1 G3+E4:1 -:1 G3+C4:1 C4+E4:1 -:1 -:1 G3:1 B3:1 D4:1 -:1 B3:1 D4:1 B3:1',
    bass: 'E2:3 B2:1 E3:2 B2:2 C3:4 G2:4 G2:3 D3:1 G2:2 B2:2 D3:4 A2:4 E2:3 B2:1 E3:2 B2:2 C3:4 E3:4 A2:3 E3:1 A2:2 C3:2 D3:4 F#2:4 G2:4 D3:4 D3:4 A2:4 C3:4 G2:4 G2:4 B2:4 A2:3 A2:1 E3:2 A2:2 D3:3 D3:1 A2:2 D3:2 C3:3 C3:1 G2:2 C3:2 G2:4 D3:2 B2:2',
    drum: 'K:3 K:1 M:4 K:4 M:3 M:1 K:3 K:1 M:4 K:4 M:3 M:1 K:3 K:1 M:4 K:4 M:3 M:1 K:3 K:1 M:4 K:4 M:2 K:1 K:1 K:4 M:4 K:4 M:4 K:4 M:4 K:4 M:2 M:2 K:3 K:1 M:4 K:4 M:3 M:1 K:3 K:1 M:4 K:4 M:3 M:1' },
  /* ダンジョン「しずくの道」 水のしずくが、ぽつんと落ちるような、静かな曲 */
  dungeon: { tempo: 84,
    lead: 'D5:1 -:1 A4:1 -:1 F4:3 -:1 A4:1 -:1 F4:1 -:1 D4:3 -:1 A#4:1 -:1 F4:1 -:1 D5:3 -:1 C#5:6 -:2 D5:1 -:1 A#4:1 -:1 G4:3 -:1 F4:1 -:1 A4:1 -:1 D5:3 -:1 F5:3 D5:1 A#4:2 D5:2 E5:2 C#5:2 A4:3 -:1 C5:3 A4:1 F4:4 G4:3 C5:1 E5:3 -:1 D5:3 C5:1 A#4:2 G4:2 A4:6 -:2 D5:1 -:1 F5:1 -:1 D5:2 A#4:2 G4:2 A#4:2 D5:3 -:1 C#5:2 E5:2 C#5:2 A4:2 D5:6 -:2',
    chord: '-:1 A3:1 -:5 D4:1 -:1 A3:1 -:5 A3:1 -:1 D4:1 -:5 F4:1 -:2 A3:1 E4:1 -:2 C#4:1 A3:1 -:1 A#3:1 -:5 D4:1 -:1 A3:1 -:5 F4:1 -:1 A#3:1 -:3 D4:1 -:2 -:1 A3:1 -:3 C#4:1 -:1 E4:1 -:1 A3:1 C4:1 -:2 C4:1 A3:1 -:1 -:1 G3:1 C4:1 -:2 C4:1 -:1 G4:1 -:1 A#3:1 D4:1 -:2 D4:1 -:2 -:2 A3:1 D4:1 -:2 F4:1 D4:1 -:1 D4:1 -:1 F4:1 -:4 -:1 A#3:1 -:3 D4:1 -:1 D4:1 -:1 A3:1 -:3 E4:1 -:2 -:2 A3:1 D4:1 -:2 D4:1 A3:1',
    bass: 'D3:4 A2:4 D3:4 A2:4 A#2:4 F2:4 A2:4 E2:4 G2:4 D3:4 D3:4 A2:4 A#2:4 F2:4 A2:4 E3:4 F2:4 C3:4 C3:4 G2:4 G2:4 D3:4 D3:4 A2:4 A#2:4 F2:4 G2:4 D3:4 A2:4 E2:4 D3:4 A2:4',
    drum: '' },
  /* 戦闘「早瀬わたり」 急な流れを、とび石でわたるような曲 */
  battle: { tempo: 160,
    lead: 'B4:1 E5:1 G5:1 E5:1 F#5:2 E5:2 D5:1 F#5:1 A5:1 F#5:1 D5:3 -:1 E5:1 G5:1 E5:1 C5:1 G4:2 C5:2 D#5:3 F#5:1 B4:3 -:1 E5:1 F#5:1 G5:1 F#5:1 E5:2 B4:2 D5:1 E5:1 D5:1 B4:1 G4:3 -:1 A4:1 C5:1 E5:1 C5:1 A4:2 E5:2 D#5:2 F#5:2 B4:3 -:1 G5:3 E5:1 C5:2 E5:2 F#5:3 D5:1 A4:2 D5:2 B4:2 D5:2 G5:2 D5:2 E5:1 G5:1 F#5:1 E5:1 B4:3 -:1 C5:1 E5:1 A5:2 G5:1 E5:1 C5:2 B4:1 E5:1 G5:2 F#5:1 E5:1 B4:2 E5:2 G5:2 E5:2 C5:2 D#5:2 B4:2 D#5:2 F#5:2',
    chord: '-:2 B3+E4:1 B3+E4:1 -:2 G3+B3:1 G3+B3:1 -:2 A3+D4:1 A3+D4:1 -:1 A3:1 D4:1 F#4:1 -:2 C4+E4:1 C4+E4:1 -:2 G3+E4:1 G3+E4:1 -:2 B3+D#4:1 B3+D#4:1 -:1 F#3:1 B3:1 D#4:1 -:2 B3+E4:1 B3+E4:1 -:2 G3+B3:1 G3+B3:1 -:2 B3+D4:1 B3+D4:1 -:1 G3:1 B3:1 D4:1 -:2 C4+E4:1 C4+E4:1 -:2 A3+C4:1 A3+C4:1 -:2 B3+D#4:1 B3+D#4:1 -:1 B3:1 D#4:1 F#4:1 -:1 C4+E4:1 -:1 C4+E4:1 -:1 G3+C4:1 -:1 C4+E4:1 -:1 A3+D4:1 -:1 A3+D4:1 -:1 A3+D4:1 -:1 D4+F#4:1 -:1 G3+B3:1 -:1 B3+D4:1 -:1 D4+G4:1 -:1 B3+D4:1 -:1 B3+E4:1 -:1 B3+E4:1 -:1 G3:1 B3:1 E4:1 -:1 A3+C4:1 -:1 C4+E4:1 -:1 A3+C4:1 -:1 C4+E4:1 -:1 B3+E4:1 -:1 B3+E4:1 -:1 B3+E4:1 -:1 G3+B3:1 -:1 C4+E4:1 -:1 C4+E4:1 -:1 C4+E4:1 -:1 C4+E4:1 -:2 B3+D#4:1 B3+D#4:1 -:2 B3+D#4:1 B3+D#4:1',
    bass: 'E2:2 -:1 E2:1 B2:2 E2:2 D3:2 -:1 D3:1 A2:2 D3:2 C3:2 -:1 C3:1 G2:2 C3:2 B2:2 -:1 B2:1 F#2:2 B2:2 E2:2 -:1 E2:1 B2:2 E2:2 G2:2 -:1 G2:1 D3:2 G2:2 A2:2 -:1 A2:1 E2:2 A2:2 B2:2 -:1 B2:1 F#2:2 B2:2 C3:2 G2:2 C3:2 E3:2 D3:2 A2:2 D3:2 A2:2 G2:2 D3:2 B2:2 G2:2 E2:2 B2:2 E2:2 G2:2 A2:2 E3:2 C3:2 E3:2 E3:2 B2:2 E2:2 G2:2 C3:2 G2:2 C3:2 G2:2 B2:2 -:1 B2:1 F#2:2 B2:2',
    drum: 'K:2 M:1 K:1 K:2 M:1 M:1 K:2 M:1 K:1 K:2 K:1 K:1 K:2 M:1 K:1 K:2 M:1 M:1 K:2 M:1 K:1 K:2 K:1 K:1 K:2 M:1 K:1 K:2 M:1 M:1 K:2 M:1 K:1 K:2 K:1 K:1 K:2 M:1 K:1 K:2 M:1 M:1 K:2 K:2 K:1 K:1 K:1 K:1 K+M:1 K:1 M:1 K:1 K:2 M:2 K:1 K:1 M:1 K:1 K:2 M:2 K:1 K:1 M:1 K:1 K:2 M:2 K:1 K:1 M:1 K:1 K:2 K:1 K:1 K+M:1 K:1 M:1 K:1 K:2 M:2 K:1 K:1 M:1 K:1 K:2 M:2 K:1 K:1 M:1 K:1 K:2 M:2 K:2 M:1 K:1 K:2 K:1 K:1' },
  /* ボス「水門をまもる者」 大きな水門がゆっくり動くような、力強い曲 */
  boss: { tempo: 126,
    lead: 'C5:3 D5:1 D#5:2 C5:2 C5:2 G#4:2 D#5:3 -:1 F5:3 D#5:1 C5:2 G#4:2 B4:2 D5:2 G4:3 -:1 G5:3 F5:1 D#5:2 C5:2 D5:3 C5:1 A#4:2 F4:2 G#4:2 C5:2 D#5:2 G#5:2 G5:6 -:2 G#5:3 G5:1 F5:2 C5:2 G5:3 F5:1 D#5:3 -:1 F5:3 D#5:1 D5:2 A#4:2 D#5:2 G5:2 A#4:3 -:1 D#5:1 C5:1 G#4:2 C5:2 D#5:2 F5:1 D#5:1 C5:2 F5:2 G#5:2 G5:2 F5:2 D5:2 B4:2 D5:2 G5:2 G4:3 -:1',
    chord: 'G3+C4+D#4:3 -:2 G3:1 C4:1 -:1 G#3+C4:2 -:3 G#3:1 C4:1 D#4:1 G#3+C4+F4:3 -:2 G#3:1 C4:1 -:1 G3+B3+D4:3 -:2 G3:1 B3:1 D4:1 G3+C4+D#4:3 -:2 G3:1 C4:1 -:1 A#3+D4+F4:3 -:2 A#3:1 D4:1 -:1 G#3+C4:3 -:2 G#3:1 C4:1 D#4:1 G3+B3+D4:3 -:1 G3:1 B3:1 D4:1 G4:1 -:1 G#3:1 C4:1 F4:1 -:1 G#3:1 C4:1 F4:1 -:1 G3:1 C4:1 D#4:1 -:1 G3:1 C4:1 G4:1 -:1 A#3:1 D4:1 F4:1 -:1 A#3:1 D4:1 F4:1 -:1 G3:1 A#3:1 D#4:1 -:1 G3:1 A#3:1 D#4:1 -:1 C4:1 D#4:1 C4:1 -:1 G#3:1 C4:1 D#4:1 -:1 C4:1 F4:1 C4:1 -:1 C4:1 F4:1 G#4:1 -:1 B3:1 D4:1 G4:1 -:1 D4:1 G4:1 D4:1 G3+B3+D4:2 -:3 G3:1 B3:1 D4:1',
    bass: 'C3:3 C3:1 G2:2 C3:2 G#2:3 G#2:1 D#3:2 G#2:2 F2:3 F2:1 C3:2 F2:2 G2:3 G2:1 D3:2 G2:2 C3:3 C3:1 G2:2 C3:2 A#2:3 A#2:1 F2:2 A#2:2 G#2:3 G#2:1 D#3:2 G#2:2 G2:3 G2:1 D3:2 G2:2 F2:2 C3:2 F2:2 C3:2 C3:2 G2:2 C3:2 G2:2 A#2:2 F2:2 A#2:2 F2:2 D#3:2 A#2:2 D#3:2 A#2:2 G#2:2 D#3:2 G#2:2 C3:2 F2:2 C3:2 F2:2 G#2:2 G2:2 D3:2 B2:2 D3:2 G2:3 G2:1 D3:2 B2:2',
    drum: 'K:3 K:1 K:2 M:2 K:3 K:1 K:2 M:1 M:1 K:3 K:1 K:2 M:2 K:3 K:1 K:2 M:1 M:1 K:3 K:1 K:2 M:2 K:3 K:1 K:2 M:1 M:1 K:3 K:1 K:2 M:2 K:2 K:2 K:1 K:1 K:1 K:1 K+M:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 K:1 K:1 K+M:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:2 M:1 K:1 K:3 K:1 K:2 M:1 M:1' }
};

/* はじまりの ムービー(文は intro の 1つ目〜3つ目、題の 下に catch)。house = 道の わきの 家の 絵 */
const opening = { place: 'kawabe', catch: '変わる 数の 中に、変わらない きまりが ある。', house: 'ie3' };
/* おしまい: さいごの ボスに はじめて 勝った あと。日が しずんだ ばかりの 川に、とうろうが 流れる */
const ending = { boss: 'henkaan', place: 'kawabe', bgm: 'movie', text: '川 いっぱいに 水が もどり、とうろうが 流れて いく。' };

M.registerCourse({
  id: 'hj-kawa',
  title: '変化の川',
  subtitle: 'はじまりの大地 ③\n割合・速さ・比例\n1次関数・データと確率',
  heavy: ['hj-linear-area', 'hj-pct-word', 'hj-sample-est'],      // 計算用紙を 使う、さいごの ボス用の 型。同じ 戦闘で 3問 続けない
  noRepeat: true,                     // 同じ 問題を 2回 続けて 出さない
  furigana: true,                     // 漢字に ふりがなを 付ける(読みの 表は yomi.js)
  glue: true,                         // ふりがなが オフの ときも、数字と 漢字(7400円)、文字と「、」「。」を 行の 切れ目で はなさない
  yomi: { '入る': 'はいる', '量': 'りょう', '印': 'しるし', '調べ': 'しらべ', '道が 開いた': 'みちが ひらいた', '道が 開きます': 'みちが ひらきます' },      // yomi.js に 入れると、数の浜・式の里の 読みが 変わる 言葉
  start: { map: 'town', x: 8, y: 7 },
  intro: ['ここは 変化の川。夕やけの 空の 下で、すすきが ゆれ、すずしい 風が ふく。',
    'でも、うすい もやで 4つの 水車が 止まり、川の 水が へった。これでは とうろうを 流せない。',
    '{n}は ゆうやけの町を 出た。まちがえても、もう一度 いどめば いい。',
    'まずは くらべの草原へ。(歩く:行きたい場所を タップ)'],
  opening: opening, ending: ending, music: MUSIC, otehon: otehon,
  oto: { kumi: 'yuugure', vol: { town: 0.246, field: 0.21, dungeon: 0.221, battle: 0.191, boss: 0.206, movie: 0.235 } },      // 楽器の 組(ハーモニカ・木の ギター・やわらかい 太鼓・木)と、曲ごとの 大きさ(node tests/oto.js hakaru で 測って 決めた)
  floorName: '{n}階',                 // 画面の 上の「B1F」を「1階」に
  levelCap: { base: 30, extended: 30, extendFlag: 'boss:henkaan' },      // 数の浜・式の里と 同じ(上限は のびない)
  zones: { kurabe: { enemies: ['hibari', 'beaver', 'namazu'], bg: susukino }, hayase: { enemies: ['hayabusa', 'buta', 'itachi'], bg: hayase } },
  legend: { '.': { tile: 'kusa' }, ',': { tile: 'kusa2' }, '=': { tile: 'michi' }, 'T': { tile: 'ki3', solid: true }, '^': { tile: 'yama3', solid: true },
    h: { tile: 'ie3', solid: true } },      // 草・道・木・山・家も この 大地の 絵(町と 大地で 同じ)
  tiles: tiles, themes: themes,
  maps: maps, dungeons: dungeons, enemies: enemies, otomo: otomo, sprites: sprites, types: types,
  /* 公式の巻物(道具屋で 買い、メニューの「どうぐ」から 読む)。並び順は 記録のことばに 入るので 足すときは 末尾に(5つまで) */
  scrolls: [
    { id: 'wariai', name: '割合・比・速さの巻物', price: 300, lines: ['もとを 100% と 見る:600円の 30%引きは、70% で 420円', '比は、前と 後ろを 同じ 数で わる:12 : 20 = 3 : 5', '速さは、道のり ÷ 時間:150km を 3時間で 走るなら 時速 50km'] },
    { id: 'hirei', name: '比例と反比例の巻物', price: 300, lines: ['比例は y = ax。y ÷ x が いつも 同じ:x = 2、y = 6 なら a = 3', '反比例は y = {a/x}。x × y が いつも 同じ:x = 3、y = 6 なら a = 18', '座標は、横、縦の 順:右へ 2、下へ 3 なら (2, -3)'] },
    { id: 'katamuki', name: '1次関数の傾きと切片の巻物', price: 300, lines: ['y = ax + b の a が 傾き、b が 切片:y = 3x - 2 なら 3 と -2', '傾きは、右へ 1 進むと いくつ 上がるか:3 進んで 12 上がるなら 4', '交わる 点は、右どうしを = で 結ぶ:2x + 1 = -x + 4 なら x = 1'] },
    { id: 'houbutsu', name: 'y = ax^2 と変化の割合の巻物', price: 300, lines: ['先に 2乗して、それから かける:y = 3x^2 で x = -2 なら 3 × 4 = 12', 'a が プラスなら 上に、マイナスなら 下に 開く:y = -2x^2 は 下に 開く', '変化の割合は、y の 増えた ぶん ÷ x の 増えた ぶん:30 ÷ 3 = 10'] },
    { id: 'data', name: 'データと確率の巻物', price: 300, lines: ['中央値は、小さい順に ならべた まん中:2、4、7、9、12 なら 7', '四分位範囲は、箱の はば:箱が 6 から 14 までなら 14 - 6 = 8', '確率は、当てはまる 数 ÷ 全部の 数:さいころの 4以下は {4/6} = {2/3}'] }],
  titles: {
    level: [{ lv: 1, name: '夕やけの旅人' }, { lv: 5, name: 'すすき道の歩き手' }, { lv: 10, name: '流れを読む船頭' }, { lv: 15, name: '水車の見守り手' }, { lv: 20, name: '夜の川を照らす光' }],
    special: [{ id: 'hirei', name: '流れに合わせる足', cond: { boss: 'hireijirou' } },
      { id: 'katamuki', name: 'ななめ道の登り手', cond: { boss: 'nanameeru' } },
      { id: 'houbutsu', name: '夜空に曲線をかく人', cond: { boss: 'houbutsumaru' } },
      { id: 'katayori', name: 'まん中を見ぬく目', cond: { boss: 'hakohige' } },
      { id: 'suimon', name: '川のきまりを知る人', cond: { boss: 'henkaan' } }]
  }
});
})();
