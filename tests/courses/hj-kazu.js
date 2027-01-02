/* ============================================================
 * 「数の浜」だけの 表と 検査。tests/check.js(と 画面の 検査)が 読む。1つで 動かすときは node tests/check.js hj-kazu
 * 書き方は docs/new-course.md。どの 大地にも 同じ 検査は tests/check.js に ある
 * ============================================================ */
'use strict';
const fs = require('fs'), path = require('path');

module.exports = {
  /* 問題の 重さ。one = 1手の 型(ザコ)、many = 2〜3手の 型(ボス)、last = さいごの ボスだけに まぜる 軽い 型、lastBoss = さいごの ボス、
     level = 場所ごとの 型の level(草原 / 洞窟の 1階・2階・ボス) */
  weight: {
    one: ['hj-dec-x10', 'hj-dec-frac', 'hj-frac-same', 'hj-frac-reduce', 'hj-frac-common', 'hj-frac-one-minus', 'hj-frac-int', 'hj-frac-add-one', 'hj-frac-mul', 'hj-reciprocal', 'hj-frac-div', 'hj-mul-blank', 'hj-int-sub', 'hj-dec-add', 'hj-div-rem', 'hj-gcd', 'hj-lcm', 'hj-common-mult', 'hj-prime-find', 'hj-factorize-exp', 'hj-factorize-back', 'hj-neg-add', 'hj-neg-plain', 'hj-neg-sub', 'hj-neg-mul', 'hj-neg-pow', 'hj-sqrt-int', 'hj-sqrt-mul', 'hj-sqrt-simplify', 'hj-sqrt-add', 'hj-sqrt-rat-blank'],
    many: ['hj-frac-add', 'hj-frac-mix', 'hj-factorize-full', 'hj-lcm-word', 'hj-neg-order', 'hj-neg-pow-calc', 'hj-sqrt-sum', 'hj-sqrt-rat-full', 'hj-num-total'],
    last: ['hj-frac-add-one', 'hj-neg-plain', 'hj-sqrt-simplify'], lastBoss: 'hifumin',
    level: { sunahama: [0], shiokaze: [0], baisuu: [1, 2, 3], bunsuu: [1, 2, 3], plusminus: [2, 2, 3], nekko: [2, 2, 3], toudai: [2, 2, 2, 4] }
  },

  /* 分野(敵の fields)。さいごの ボスが 戦闘の はじめに 1問ずつ 出す(2026-12-27 先生の 指示)。分数 / 正負の 数 / √ / 総合計算 */
  fields: { hifumin: [['hj-frac-add-one', 'hj-frac-add'], ['hj-neg-plain', 'hj-neg-order'], ['hj-sqrt-simplify', 'hj-sqrt-sum'], ['hj-num-total']] },

  /* おともの 並び順(記録のことばの 番号)。公開したあとは 変えない・消さない。敵を 足したら ここも 末尾に 足す */
  otomoOrder: 'kamome yadokari penguin dangomushi tokage kame kaeru risu ari batta kinoko minomushi suzume kakkou yamori tonbo hebi tatsumuri moya_batta moya_kakkou moya_kame moya_hebi',

  /* 前の 版(81cbd99「お手本38型」。2026-12-26)の エンジンで 作った 記録のことばと、その 読み取りの 結果。書きかえない */
  pw: [
    { pw: 'さみひゆああああああのあないぬつちあえああおけああいに', out: '{"name":"ソラ","gender":0,"job":"hero","lv":6,"xp":20,"gold":345,"herb":5,"bell":0,"bosses":["koubaisuke","tsuubunta"],"titles":["bunsuu"],"title":"bunsuu","streak":0,"maxCombo":0,"scrolls":[],"color":0,"book":0,"charm":0}' },
    { pw: 'とこおあそああああぎなあめおぜめじあみあいびるきにへむべて', out: '{"name":"つむぎ","gender":1,"job":"mage","lv":21,"xp":33,"gold":1234,"herb":7,"bell":2,"bosses":["koubaisuke","tsuubunta","fugouna","rootzaemon","hifumin"],"titles":["bunsuu","baisuu","plusminus","nekko","toudai"],"title":"toudai","streak":0,"maxCombo":12,"scrolls":["yakubun-tsuubun","fugou","root"],"color":3,"book":2,"charm":1}' }],
  pwOtomo: { pw: 'さやどがあああああけごあくあぬあごあああああああぬぼぎ', otomo: 'moya_hebi', lv: 12, gold: 88 },      // おともを 連れた ことば(いちばん 後ろの 番号)

  /* お手本。notValue = 例の 式を 計算した 値が、そのまま 答えには ならない 型。forms = 画面の 検査で 調べる「文の 中の 式」の 数(これより 多い) */
  otehon: { notValue: ['hj-reciprocal'], forms: 200, seed: { 'hj-common-mult': 99050 } },      // seed: 例が めったに 出ない 型。この 番号の 乱数で 例と 同じ 問題が 出る

  /* opening の ない コースの ムービー(5場面)の 検査に、この 大地から opening を とった ものを 使う(今は 使う コースが ないため) */
  plainMovie: true,

  /* ふりがなの 画面の 検査で 開く 所。tap = [名前, x, y, 出る ボタンの 数(書かなければ 文が 出る)]、movie = ムービーを 止める 時(ミリ秒) */
  screens: { tap: [['長老', 9, 8], ['看板', 12, 5], ['宿屋', 3, 2, 3], ['教会', 9, 2, 3]], movie: [1500, 5000, 9500, 13000], scroll: 'yakubun-tsuubun', dungeon: 'bunsuu', boss: 'tsuubunta', longName: '神殿の庭師ルートザエモン' },

  /* 問題と お手本(2026-12-25)。数の 大きさ・答えを、画面に 出る 文字だけから 調べる(答えは 整数どうしの 分数の 計算で 出し直す。型の 中の 計算は 使わない) */
  check: function (T) {
    const M = T.M, U = M.util, C = T.C, cid = T.cid, ok = T.ok, J = JSON.stringify, W = module.exports.weight, all = W.one.concat(W.many), n0 = T.fails();
    ok(C.furigana === true, cid + ': furigana: true');
    // 分数 [分子, 分母] の 計算
    const g = (a, b) => b ? g(b, a % b) : Math.abs(a), red = (n, d) => { if (d < 0) { n = -n; d = -d; } const k = g(n, d) || 1; return [n / k, d / k]; };
    const val = t => { let m = /^\{(\d+)\/(\d+)\}$/.exec(t) || /^(-?\d+)\/(\d+)$/.exec(t); if (m) return red(+m[1], +m[2]); m = /^(-?\d+)(?:\.(\d+))?$/.exec(t); return m ? red(+(m[1] + (m[2] || '')), Math.pow(10, (m[2] || '').length)) : null; };
    const calc = function (expr) {
      const t = expr.split(' '), out = [val(t[0])], op = [];
      for (let i = 1; i < t.length; i += 2) { const v = val(t[i + 1]), l = out.length - 1; if (t[i] === '×') out[l] = red(out[l][0] * v[0], out[l][1] * v[1]); else if (t[i] === '÷') out[l] = red(out[l][0] * v[1], out[l][1] * v[0]); else { op.push(t[i]); out.push(v); } }
      return out.slice(1).reduce((a, v, i) => red(a[0] * v[1] + (op[i] === '+' ? 1 : -1) * v[0] * a[1], a[1] * v[1]), out[0]);
    };
    const solve = function (id, q) {
      if (id === 'hj-frac-common') { const m = /^\{(\d+)\/(\d+)\} = \{a\/(\d+)\}$/.exec(q.expr); return red(+m[1] * +m[3], +m[2]); }
      const v = calc(q.expr); return id === 'hj-reciprocal' ? red(v[1], v[0]) : v;
    };
    const kinds = {};
    all.filter(id => /^hj-(dec-x10|dec-frac|frac-|reciprocal)/.test(id)).forEach(function (id) {
      const set = {}, stop = T.fails();
      for (let i = 0; i < 3000 && T.fails() - stop < 5; i++) {
        const q = M.buildQuestion(C, id, U.makeRng(i * 6271 + 17)), tag = id + ' #' + i + '「' + q.expr + '」', src = [q.expr].concat(q.explain, q.answers).join(' ');
        set[M.qSig(q)] = 1;
        const v = T.tryDo(tag + ' の 計算', () => solve(id, q)); ok(q.answers.length === 1 && v && J(val(q.answers[0])) === J(v), tag + ': 答え ' + J(q.answers) + ' が 別の 計算 ' + J(v) + ' と 合わない');
        ok(v && v[0] > 0, tag + ': 答えは 正の数');
        const ds = []; src.replace(/(\d+)\/(\d+)/g, (m, a, b) => { ds.push(+b); return m; });
        ok(ds.every(d => d <= 20 || (id === 'hj-dec-frac' && d === 100)), tag + ': 分母は 20 まで(小数を 直す 型だけ 100)' + ds.join());
        ok(!/\^/.test(src), tag + ': 2乗は 出さない');
        if (/\d\.\d/.test(q.expr) && id !== 'hj-dec-frac') ok(/ [×÷] 100?$/.test(q.expr), tag + ': 小数の かけ算・わり算は 10 か 100 だけ');
        if (/\//.test(q.answers[0])) ok(q.keys.indexOf('分数') >= 0, tag + ': 分数の キーが ある');
        if (id === 'hj-dec-frac') ok(q.keys.indexOf('.') < 0, tag + ': 小数の まま 答えられない(小数点の キーを 出さない)');
      }
      kinds[id] = Object.keys(set).length; ok(kinds[id] >= 15, id + ': 種類が 15 以上(' + kinds[id] + ')');
    });
    /* 公倍数を 見つける: 文の 4つの 数を、2つの 数で わる。両方で わり切れるのは 答えだけ。片方だけの 数が 1つずつ、どちらでも ない 数が 1つ */
    { const seen = {}; for (let i = 0; i < 3000; i++) {
      const q = M.buildQuestion(C, 'hj-common-mult', U.makeRng(i * 6271 + 17)), m = /^(\d+)、(\d+)、(\d+)、(\d+) の 中で、(\d) と (\d) の 公倍数は どれか。その 数を 答えよ。$/.exec(q.text); if (!ok(!!m, '公倍数の 文 ' + q.text)) break; seen[q.text] = 1;
      const l = m.slice(1, 5).map(Number), a = +m[5], b = +m[6], k = l.map(n => (n % a ? 0 : 1) + (n % b ? 0 : 2)), at = k.indexOf(3);
      ok(J(k.slice().sort()) === '[0,1,2,3]' && J(q.answers) === J([String(l[at])]) && l.every((n, j) => n <= 75 && (!j || n > l[j - 1])) && b % a !== 0, '公倍数は 1つだけ ' + q.text + ' ' + J(q.answers));
      ok(q.explain[0] === l[at] + ' ÷ ' + a + ' = ' + l[at] / a + '、' + l[at] + ' ÷ ' + b + ' = ' + l[at] / b, '公倍数の 解説 ' + q.explain[0]);
      ok(q.mistakes.length === 3 && q.mistakes.every(e => { const j = l.indexOf(+e.answers[0]), w = / が (\d) で(?:も)? わり切れるか/.exec(e.msg); return j >= 0 && j !== at && !!w && l[j] % +w[1] !== 0; }), '公倍数の まちがい: ひとことの 数では わり切れない ' + J(q.mistakes));
    } kinds['hj-common-mult'] = Object.keys(seen).length; ok(kinds['hj-common-mult'] >= 15, '公倍数の 種類 ' + kinds['hj-common-mult']); }
    /* 素因数分解から もとの 数: 答えを 小さい 素数から 順に わって いくと、画面の 式に もどる */
    { const seen = {}, back = N => { const l = []; for (let p = 2; N > 1; p++) { let k = 0; while (N % p === 0) { N /= p; k++; } if (k) l.push(k > 1 ? p + '^' + k : String(p)); } return l.join(' × '); };
      ok(back(18) === '2 × 3^2' && back(32) === '2^5', '素因数分解の 道具'); for (let i = 0; i < 3000; i++) { const q = M.buildQuestion(C, 'hj-factorize-back', U.makeRng(i * 6271 + 17)), v = +q.answers[0], e = q.explain[1].split(' = '); seen[q.expr] = 1;
        ok(q.answers.length === 1 && v <= 90 && back(v) === q.expr && /\^/.test(q.expr), 'もとの 数 ' + q.expr + ' ' + J(q.answers)); ok(e[0].split(' × ').reduce((a, x) => a * +x, 1) === v && e[1].indexOf(v + ' なので、答えは ' + v) === 0, 'もとの 数の 解説 ' + J(q.explain)); }
      kinds['hj-factorize-back'] = Object.keys(seen).length; ok(kinds['hj-factorize-back'] === 20, 'もとの 数は 20種類 ' + kinds['hj-factorize-back']); }
    /* 有理化(空欄に 入る 数)。分子が 1 の ときは「1√7」と 書かず、d だけを きく(2026-12-26 先生の 指示) */
    { const seen = {}; for (let i = 0; i < 2000; i++) { const q = M.buildQuestion(C, 'hj-sqrt-rat-blank', U.makeRng(i * 6271 + 17)), m = /^\{(\d)\/√(\d)\} = \{(c?)√(\d)\/d\}$/.exec(q.expr), all = J([q.text, q.expr, q.hint, q.explain, q.mistakes]); seen[q.expr] = 1; ok(!!m && m[2] === m[4] && (m[1] === '1') === !m[3] && J(q.answers) === J(m[3] ? [m[1], m[2]] : [m[2]]) && q.form === (m[3] ? 'c = □、d = □' : 'd = □') && !/(^|[^\d])1√/.test(all) && (m[3] || !/c/.test(q.text + q.expr + q.form)), '有理化の 空欄 ' + q.expr + ' ' + q.form + ' ' + J(q.answers)); } ok(Object.keys(seen).length === 28 && ['5', '6', '7'].every(b => seen['{1/√' + b + '} = {√' + b + '/d}']), '有理化の 空欄は 28種類(分子が 1 の ものは 3つ) ' + Object.keys(seen).length); }

    // お手本: 先生の 資料の「図の案」どおりの マスの 数(青・黄色・うすい青・白・×。長方形が 2つなら / で 分ける)。はじめ → 1行目 → …
    const cnt = f => f.type === 'dots' ? (f.fill || 0) + 'こ/' + f.n + (f.group ? '囲み' + f.group : '') + (f.label || '') : f.bars.map(b => { const a = b.g.join(''), n = c => a.split(c).length - 1; return [n('b'), n('y'), n('l'), n('.'), (b.x || []).length].join('') + (b.box ? '囲み' + (b.box[1] - b.box[0]) : '') + (b.label || ''); }).join(' / ') + (f.move ? ' 矢印' : '');
    const FIGS = {
      'hj-frac-same': ['00050', '12020', '12020囲み3{3/5}', '12020囲み3{3/5}', '12022'],
      'hj-frac-one-minus': ['100001', '40000{4/4}', '40000{4/4}', '10033', '10033囲み1{1/4}'],
      'hj-frac-int': ['0こ/10', '2こ/10囲み2', '6こ/10囲み2', '6こ/10囲み26'],
      'hj-frac-add-one': ['10010 / 01030', '20020 / 01030', '20020 / 01030', '21010 / 00040 矢印', '21010囲み3{3/4} / 00040'],
      'hj-frac-mul': ['00110{1/2}', '00440{1/2}', '30140{1/2}', '30140囲み3{3/8}'] };
    ok(J(M.otehon.list(C).slice().sort()) === J(Object.keys(C.types).sort()), 'お手本は すべての 型に ある');
    Object.keys(FIGS).forEach(id => { const got = M.otehon.stages(C.otehon[id], true).filter(s => s.k === 'q' || s.k === 'step').map(s => cnt(s.fig)); ok(J(got) === J(FIGS[id]), 'お手本 ' + id + ' の 図 ' + J(got)); });
    ok(J(C.otehon['hj-frac-same'].after.map(s => s.head)) === J(['ひき算なら']), 'ひき算は 答えの あとに 見出しを 付けて 分ける');
    ok(Object.keys(C.dungeons).every(d => !C.dungeons[d].paper), cid + ': 計算用紙の 知らせ(paper)は 使っていない');
    if (T.fails() === n0) console.log('  種類の 数: ' + Object.keys(kinds).map(k => k + ' ' + kinds[k]).join('、'));
  },

  /* 前の 版の 本物の 画面で 遊んだ セーブ(tests/old-save-hj-kazu.json。書きかえない)。画面の 動きは tests/otehon.js */
  save: function (T) {
    const M = T.M, C = T.C, cid = T.cid, ok = T.ok, o = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'old-save-' + cid + '.json'), 'utf8')), J = JSON.stringify, V = M.revenge, O = M.otomo;
    T.section('前の 版の 数の浜の セーブ');
    const S = M.restoreState(JSON.parse(J(o)));
    ok(o.lv > 1 && o.stats.correct > 0, '見本は 遊んだ セーブ');
    ok(S && Object.keys(o).every(k => J(S[k]) === J(o[k])), '全部の 項目が 同じ値で 読める ' + Object.keys(o).filter(k => !S || J(S[k]) !== J(o[k])));
    ok(!!S.pos && !!C.maps[S.pos.map] && Object.keys(S.flags).filter(f => /^boss:/.test(f)).every(f => M.bossIds(C).indexOf(f.slice(5)) >= 0) && S.titles.every(t => C.titles.special.some(x => x.id === t)), '場所・ボス・称号が 今の コースに ある');
    const w = M.password.decode(C, M.password.encode(C, S)); ok(w && w.name === o.name && w.lv === o.lv && w.xp === o.xp && w.gold === o.gold && J(w.titles) === J(o.titles), '記録のことばに しても もどる');
    /* 記録の 項目が たりない(リベンジ・おとも・見た 印を 足す前の 形の)セーブでも、つづきが できて、リベンジと おともが 働く */
    const p = JSON.parse(J(o)); ['revenge', 'otomo', 'seen'].forEach(k => { delete p[k]; }); const S2 = M.restoreState(JSON.parse(J(p)));
    ok(S2 && Object.keys(p).every(k => J(S2[k]) === J(p[k])) && S2.revenge === null && O.cur(C, S2) === null && J(S2.seen) === '{}', '項目が たりない セーブ: ほかは 同じ値で、新しい 項目は 何もない 状態から 始まる');
    const L = O.list(C), rv = V.wrong(S2, null, C.enemies[L[0]].types[0], 'x', false); ok(rv && V.right(S2, rv, false) === true && V.right(S2, null, false) === false && S2.revenge === null, 'リベンジが 1回だけ 成功する');
    ok([0, 1, 2].some(() => O.win(C, S2, L[0], 0.9999)) && O.cur(C, S2) === L[0], '3勝目までに おともが できる');
  },

  /* 朝の海の ムービー。plan = 場面の ならび(絵の 置き場所は tests/check.js が 調べて ある) */
  movie: function (T, plan) {
    const M = T.M, V = M.movie, C = T.C, ok = T.ok, J = JSON.stringify, c = V.cast(C), boss = M.bossIds(C)[0];
    ok(J(plan.map(s => s.id)) === J(['sea', 'mist', 'walk', 'title']) && V.total(plan) === 13800, 'hj-kazu: 4場面・13.8秒 ' + J(plan));
    ok(plan.slice(0, 3).every((s, i) => V.text(s.id, c, 'ソラ').replace(/\n/g, '') === C.intro[i].replace('{n}', 'ソラ')) && V.text('title', c, 'ソラ') === '' && J(V.intro(C, true)) === J([C.intro[3]]) && J(V.intro(C, false)) === J(C.intro), 'hj-kazu: 文は intro の 1つ目〜3つ目、流したあとは 4つ目だけ');
    /* 灯台を 足しても(ほかの ボスを たおすと 入れる ダンジョン)、灯台守は 魔王として 出ない */
    const C2 = Object.assign({}, C, { dungeons: Object.assign({}, C.dungeons, { toudai: { name: 'もやの灯台', unit: 'x', level: 9, boss: boss, need: ['boss:' + boss], floors: [] } }) }), c2 = V.cast(C2);
    ok(c2.maou === null && !c2.bosses.length && J(V.plan(c2)) === J(plan) && !!V.cast(Object.assign({}, C2, { opening: undefined })).maou, '条件つきの ダンジョンを 足しても 魔王と 封印の 場面は 出ない');
  }
};
