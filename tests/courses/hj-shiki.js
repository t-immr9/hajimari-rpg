/* ============================================================
 * 「式の里」だけの 表と 検査。tests/check.js(と 画面の 検査)が 読む。1つで 動かすときは node tests/check.js hj-shiki
 * 書き方は docs/new-course.md。どの 大地にも 同じ 検査は tests/check.js に ある
 * ============================================================ */
'use strict';

/* 文字式の 計算。画面に 出る 文字だけを 読む(型の 中の 計算は 使わない)。env = { x: 3 } の ように 文字の 値を わたす。
   3x、x^{k}、{2x/3}、-(3x - 4)、× ÷、2√3、πr^2 が 読める。「÷ 3x^2」は 3x^2 を 1つの まとまりとして わる。読めなければ エラー */
function calc(src, env) {
  const S = String(src).replace(/\s/g, ''); let i = 0;
  const bad = function () { throw new Error('読めない 式 ' + src); };
  const add = function () { let v = mul(); while (S[i] === '+' || S[i] === '-') { const o = S[i++], w = mul(); v = o === '+' ? v + w : v - w; } return v; };
  const mul = function () { let v = una(); while (S[i] === '×' || S[i] === '÷') { const o = S[i++], w = una(); v = o === '×' ? v * w : v / w; } return v; };
  const una = function () { if (S[i] === '-') { i++; return -una(); } if (S[i] === '+') { i++; return una(); } let v = pow(); while (i < S.length && /[a-zA-Zπ√({]/.test(S[i])) v *= pow(); return v; };
  const pow = function () {
    let v = atom(); if (S[i] !== '^') return v; i++;
    let e; if (S[i] === '{') { i++; e = add(); if (S[i++] !== '}') bad(); } else { if (!/\d/.test(S[i] || '')) bad(); e = +S[i++]; } return Math.pow(v, e);
  };
  const atom = function () {
    const c = S[i] || '';
    if (c === '(') { i++; const v = add(); if (S[i++] !== ')') bad(); return v; }
    if (c === '{') { i++; const v = add(); if (S[i++] !== '/') bad(); const w = add(); if (S[i++] !== '}') bad(); return v / w; }
    if (c === 'π') { i++; return Math.PI; }
    if (c === '√') { i++; const m = /^\{(\d+)\}|^\d+/.exec(S.slice(i)); if (!m) bad(); i += m[0].length; return Math.sqrt(+(m[1] || m[0])); }
    if (/[a-zA-Z]/.test(c)) { i++; if (!env || typeof env[c] !== 'number') bad(); return env[c]; }
    const m = /^\d+/.exec(S.slice(i)); if (!m) bad(); i += m[0].length; return +m[0];
  };
  const v = add(); if (i !== S.length) bad(); return v;
}
const same = function (a, b) { return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)); };
/* 式 eq(「左 = 右」)が、文字 k に 整数 -60 〜 60 を 入れて 成り立つ 値。1つに 決まらなければ エラー */
function solve(eq, k, env) {
  const p = eq.split(' = '), hit = []; if (p.length !== 2) throw new Error('方程式で ない ' + eq);
  for (let n = -60; n <= 60; n++) { const e = Object.assign({}, env, { [k]: n }); if (same(calc(p[0], e), calc(p[1], e))) hit.push(n); }
  if (hit.length !== 1) throw new Error('答えが 1つで ない ' + eq + ' ' + hit); return hit[0];
}
/* 式の ならび(「左 = 右」)が 全部 成り立つ 整数の x と y。only が true なら 1組だけの ことも 見る */
function solve2(eqs, only) {
  const hit = [], ps = eqs.map(e => e.split(' = ')); if (!ps.every(p => p.length === 2)) throw new Error('方程式で ない ' + eqs);
  for (let x = -20; x <= 20; x++) for (let y = -20; y <= 20; y++) if (ps.every(p => calc(p[0], { x: x, y: y }) === calc(p[1], { x: x, y: y }))) hit.push({ x: x, y: y });
  if (!hit.length || (only && hit.length > 1)) throw new Error('x と y が 決まらない ' + eqs + ' ' + hit.length); return hit[0];
}
/* 2次方程式 eq に 合う 整数(-60 〜 60)。文字は x だけ */
function roots(eq) { const p = eq.split(' = '), hit = []; if (p.length !== 2) throw new Error('方程式で ない ' + eq); for (let n = -60; n <= 60; n++) if (same(calc(p[0], { x: n }), calc(p[1], { x: n }))) hit.push(n); return hit; }
/* 「3x^2 - 5x + 2 = 0」の 文字から a、b、c を 読む。項が なければ 0 */
function abc(eq) {
  const m = /^(\d*)x\^2(?: ([-+]) (\d*)x)?(?: ([-+]) (\d+))? = 0$/.exec(eq); if (!m) throw new Error('読めない 2次方程式 ' + eq);
  const n = (s, t) => (s === '-' ? -1 : 1) * (t === '' ? 1 : +t); return { a: n('+', m[1]), b: m[2] ? n(m[2], m[3]) : 0, c: m[4] ? n(m[4], m[5]) : 0 };
}
/* 解の 公式の 形「{-3 ± √5/2}」の 2つの 値 */
const both = t => ['+', '-'].map(o => calc(t.replace('±', o)));
const solves = (E, t) => both(t).every((x, i, l) => Math.abs(E.a * x * x + E.b * x + E.c) < 1e-9 && (!i || !same(l[0], x)));
/* 公式「S = {1/2}ah」の 右の 文字に 数を 入れて、左の 文字の 値を 出す。n は 数の 選び方 */
function values(f, n) { const p = f.split(' = '), e = {}; if (p.length !== 2 || !/^[a-zA-Z]$/.test(p[0])) throw new Error('公式で ない ' + f); [...new Set(p[1].match(/[a-zA-Z]/g))].forEach((c, i) => { e[c] = [[3, 5, 7], [8, 2, 11], [6, 9, 4]][n][i]; }); e[p[0]] = calc(p[1], e); return e; }
/* 「S = {1/2}ah、h = k × {S/a}」の k の 値(3とおりの 数で 同じに なる こと)。2つ目は k の 1次の 式 */
function kOf(t) {
  const p = t.split('、'), q = p[1].split(' = '), l = [0, 1, 2].map(n => { const e = values(p[0], n), f = k => calc(q[1], Object.assign({ k: k }, e)), k = (e[q[0]] - f(0)) / (f(1) - f(0)); if (!same(f(k), e[q[0]])) throw new Error('k の 式 ' + t); return k; });
  if (p.length !== 2 || !l.every(k => same(k, l[0]))) throw new Error('k が 1つに 決まらない ' + t + ' ' + l); return l[0];
}
/* 文章題の 文だけから 数を 読む。もどり値: 1つ分の 数 a と b、合わせた 数 n、合計 T、聞かれて いるのは 1つ目か、両方に 合う 個数 x と y(0 〜 n で 1組だけ) */
function word(t) {
  let m, w; const W = (a, b, n, T, first, second, ask) => { if (ask !== first && ask !== second) throw new Error('何を 聞いて いるか 分からない ' + t); return { a: +a, b: +b, n: +n, T: +T, first: ask === first }; };
  if ((m = /^1こ (\d+)円の (\S+)と 1こ (\d+)円の (\S+)を、合わせて (\d+)こ 買うと、代金は (\d+)円。(\S+)は 何こか。$/.exec(t))) w = W(m[1], m[3], m[5], m[6], m[2], m[4], m[7]);
  else if ((m = /^(\d+)円玉と (\d+)円玉が、合わせて (\d+)枚 ある。全部で (\d+)円。(\d+)円玉は 何枚か。$/.exec(t))) w = W(m[1], m[2], m[3], m[4], m[1], m[2], m[5]);
  else if ((m = /^入場料は、子どもが (\d+)円、大人が (\d+)円。合わせて (\d+)にんで、代金は (\d+)円。(子ども|大人)は 何人か。$/.exec(t))) w = W(m[1], m[2], m[3], m[4], '子ども', '大人', m[5]);
  else if ((m = /^タイヤが (\d)つの 自転車と、(\d)つの 三輪車が、合わせて (\d+)台 ある。タイヤは 全部で (\d+)こ。(自転車|三輪車)は 何台か。$/.exec(t))) w = W(m[1], m[2], m[3], m[4], '自転車', '三輪車', m[5]);
  else throw new Error('読めない 文章題 ' + t);
  const hit = []; for (let x = 0; x <= w.n; x++) if (w.a * x + w.b * (w.n - x) === w.T) hit.push(x); if (hit.length !== 1) throw new Error('個数が 1つに 決まらない ' + t);
  w.x = hit[0]; w.y = w.n - w.x; w.ans = w.first ? w.x : w.y; return w;
}
/* お手本の 行の うち、答えが 2つの 方程式など。正しければ true、ふつうの 読み方で よい 行は undefined */
function line(id, D, s) {
  const eq = s.head ? s.head.replace(/ なら$/, '') : D.q, P = s.e.split('、');
  if (/^hj-quad-(zero|common|factor)$/.test(id)) {      // 行の 方程式の 答えは、もとの 方程式の 答え。いつでも 成り立つ 式(因数分解)も よい
    if (!/x/.test(s.e)) return undefined; const R = roots(eq), got = P.map(roots);
    return R.length === 2 && got.every((g, i) => g.length === 121 || (/x.*x/.test(P[i]) ? J(g) === J(R) : g.length === 1 && R.indexOf(g[0]) >= 0));
  }
  if (id === 'hj-quad-sqrt') { const N = +/^x\^2 = (\d+)$/.exec(eq)[1], l = s.e.split(' = '); return l[0] !== 'x' ? undefined : l.length > 1 && l.slice(1).every(t => t[0] === '±' && same(Math.pow(calc(t.slice(1)), 2), N)); }
  if (/^hj-quad-(coef|disc|formula|form)$/.test(id)) {
    const E = abc(eq.split('、')[0]); if (/^[abc] = /.test(s.e)) return P.every(p => { const m = /^([abc]) = (-?\d+)$/.exec(p); return !!m && E[m[1]] === +m[2]; }) && (!s.head || P.length === 3);
    if (/^x = /.test(s.e)) return solves(E, s.e.slice(4));
    if (id === 'hj-quad-disc' && s.head) return same(calc(s.e.split(' = ')[0]), E.b * E.b - 4 * E.a * E.c) && same(calc(s.e.split(' = ')[1]), calc(s.e.split(' = ')[0]));
  }
  if (id === 'hj-formula-solve') { const F = eq.split('、')[0]; return [0, 1, 2].every(n => { const v = values(F, n), l = s.e.split(' = ').map(t => calc(t, v)); return l.length > 1 && l.every(x => same(x, l[0])); }); }
  if (id === 'hj-sys-word' && P.length === 2) { const v = solve2(P, true); return v.x > 0 && v.y > 0; }
  return undefined;
}
const J = JSON.stringify;
/* お手本の 1行で 使う 文字の 値。見出しに 方程式が あれば(「3 = x + 7 なら」)それを、なければ 例を 解く。方程式で ない 型は x = 7 */
function env(id, D, s) {
  const head = s && s.head ? s.head.replace(/ なら$/, '') : '', eq = / = /.test(head) ? head : D.q.split(' → ')[0], at = /^x = (-?\d+) の とき/.exec(D.q);
  if (at) return { x: +at[1] };
  if (id === 'hj-sys-word') return word(D.q);
  if (/^hj-quad-(zero|sqrt|common|factor|split)$/.test(id)) return {};      // x の ある 行は line が 見る
  if (/^hj-quad-(coef|disc|formula|form)$/.test(id)) return abc(eq.split('、')[0]);
  if (id === 'hj-formula-solve') return values('S = {1/2}ah', 0);
  if (/^hj-sys-/.test(id)) return solve2(eq.replace(/ を \d倍$/, '').split('、'));      // 連立方程式: 2つの 式の 両方に 合う x と y。式が 1つなら 合う 1組
  if (!/ = /.test(eq) || /[abk]/.test(eq)) return { x: 7 };
  return /y/.test(eq) ? { x: 7, y: solve(eq, 'y', { x: 7 }) } : { x: solve(eq, 'x') };
}

module.exports = {
  /* 問題の 重さ。one = 1手の 型(草原・森と 洞窟と 塔の 1階と 2階)、many = 2〜3手の 型(ボス)、last = さいごの ボスだけに まぜる 軽い 型、lastBoss = さいごの ボス、
     level = 場所ごとの 型の level(草原 / ダンジョンの 1階・2階…・ボス)、review = 草原の 型を もう一度 出す、もやの大蔵の 敵 */
  weight: {
    one: ['hj-letter-expr', 'hj-letter-eval', 'hj-letter-collect', 'hj-letter-dist', 'hj-mono-mul', 'hj-mono-pow', 'hj-mono-div', 'hj-minus-paren', 'hj-eq-add', 'hj-eq-mul', 'hj-eq-frac1', 'hj-eq-move', 'hj-formula-y', 'hj-eq-move-pick',
      'hj-sys-add', 'hj-sys-which', 'hj-sys-scale', 'hj-sys-subst', 'hj-sys-back', 'hj-sys-check', 'hj-expand-mid', 'hj-expand-sq', 'hj-expand-blank', 'hj-expand-diff', 'hj-factor-pair', 'hj-factor-common',
      'hj-quad-zero', 'hj-quad-sqrt', 'hj-quad-common', 'hj-quad-coef', 'hj-quad-form', 'hj-quad-split'],
    many: ['hj-eq-full', 'hj-eq-frac2', 'hj-sys-addsub', 'hj-sys-scaled', 'hj-sys-subst-full', 'hj-factor-tri', 'hj-expand-simplify', 'hj-quad-disc', 'hj-quad-factor', 'hj-quad-formula', 'hj-formula-solve', 'hj-sys-word'],
    last: ['hj-eq-move', 'hj-factor-pair'], lastBoss: 'mojibakeru', review: ['moya_hachi'],
    level: { moji: [0], shisuu: [0], ikou: [1, 2, 3], renritsu: [1, 2, 3], tenkai: [1, 2, 3], futatsu: [1, 2, 3], ookura: [2, 2, 2, 4] }
  },
  /* 分野(敵の fields)。さいごの ボスが 戦闘の はじめに 1問ずつ 出す(2026-12-27 先生の 指示)。森 / 洞窟 / 塔 / 神殿 */
  fields: { mojibakeru: [['hj-eq-move', 'hj-eq-full', 'hj-formula-solve'], ['hj-sys-scaled', 'hj-sys-word'], ['hj-factor-pair', 'hj-factor-tri'], ['hj-quad-factor']] },
  /* おともの 並び順(記録のことばの 番号)。公開したあとは 変えない・消さない。敵を 足したら ここも 末尾に 足す */
  otomoOrder: 'usagi hitsuji hachi tsubame kitsutsuki shika ookami tanuki kamereon gomushi yamaneko wani kujaku sai kuma zou maimai kamonohashi moya_hachi moya_ookami moya_yamaneko moya_kuma',

  /* 公開した 版(2026-12-27)の エンジンで 作った 記録のことばと、その 読み取りの 結果。書きかえない(ボス・称号・巻物・おともの 並び順が 変わると 失敗する) */
  pw: [
    { pw: 'さみひゆああああああのあないぬつちあかああなのああやど', out: '{"name":"ソラ","gender":0,"job":"hero","lv":6,"xp":20,"gold":345,"herb":5,"bell":0,"bosses":["ikoubee","tenkaizou"],"titles":["ikou","tenkai"],"title":"tenkai","streak":0,"maxCombo":0,"scrolls":[],"color":0,"book":0,"charm":0}' },
    { pw: 'とこおあそああああぎなあめおぜめじあとあいがるきとへむぞぢ', out: '{"name":"つむぎ","gender":1,"job":"mage","lv":21,"xp":33,"gold":1234,"herb":7,"bell":2,"bosses":["ikoubee","rentoritsu","mojibakeru"],"titles":["ikou","renritsu","futatsu","ookura"],"title":"ookura","streak":0,"maxCombo":12,"scrolls":["bunpai","ikou","kai-koushiki"],"color":3,"book":2,"charm":1}' }],
  pwOtomo: { pw: 'さみひゆああああああごあああぬあごあああああああぬわぶ', otomo: 'moya_kuma', lv: 12, gold: 88 },      // おともを 連れた ことば(いちばん 後ろの 番号)

  /* ふりがなの 画面の 検査で 開く 所(書き方は tests/courses/hj-kazu.js) */
  screens: { tap: [['広場', 7, 8], ['長老', 3, 12], ['看板', 15, 5], ['宿屋', 3, 2, 3], ['教会', 12, 2, 3]], movie: [1500, 6500, 10400, 13900], scroll: 'bunpai', dungeon: 'ikou', boss: 'ikoubee', longName: '洞窟の双子レンとリツ' },
  /* 里山の ムービー。plan = 場面の ならび */
  movie: function (T, plan) {
    const M = T.M, V = M.movie, C = T.C, ok = T.ok, J = JSON.stringify, c = V.cast(C);
    ok(J(plan.map(s => s.id)) === J(['sato', 'mist', 'walk', 'title']) && plan[1].ms === 4600 && V.total(plan) === 15200, 'hj-shiki: 4場面・15.2秒 ' + J(plan));
    ok(plan.slice(0, 3).every((s, i) => V.text(s.id, c, 'ソラ').replace(/\n/g, '') === C.intro[i].replace('{n}', 'ソラ')) && V.text('title', c, 'ソラ') === '' && J(V.intro(C, true)) === J([C.intro[3]]), 'hj-shiki: 文は intro の 1つ目〜3つ目、流したあとは 4つ目だけ');
    ok(c.opening.catch === '文字の 向こうに、数が いる。' && c.maou === null && !c.bosses.length, '題の 下の 文・大蔵が あっても 魔王の 場面は 出ない');
    const m = C.music.movie, sec = m.lead.split(' ').reduce((a, x) => a + +x.split(':')[1], 0) * 30 / m.tempo; ok(sec >= V.total(plan) / 1000 - 0.5, 'オープニングの 曲(' + sec.toFixed(1) + '秒)が 場面より 先に 終わらない');
  },
  otehon: {
    calc: function (s, e) { const m = /^[hkpqxy] = (-?\d+)$/.exec(s), t = s.replace(/^(?:x = )?±(?=[\d√])/, '').replace(/^(\d+) (?:こ|枚|にん|台)$/, '$1'); if (m) return +m[1]; try { return calc(t, e || Object.assign({ x: 7 }, values('S = {1/2}ah', 0))); } catch (err) { return null; } },
    line: line,
    /* 選ぶ 型の 正解を 式から 出す(tests/otehon.js)。足した 式・ひいた 式の 左で、その 文字を 変えても 値が 変わらない もの */
    pick: { 'hj-sys-which': function (expr, texts) { const E = expr.split('、').map(function (e) { return e.split(' = ')[0]; }), ok = texts.filter(function (t) { const m = /^(足す|ひく)と ([xy]) が 消える$/.exec(t), at = function (z) { const e = { x: 3, y: 5 }; e[m[2]] = z; return calc(E[0], e) + (m[1] === '足す' ? 1 : -1) * calc(E[1], e); }; return at(2) === at(11) && at(2) === at(-4); }); return ok.length === 1 ? ok[0] : null; } },
    across: ['hj-quad-zero', 'hj-quad-coef', 'hj-quad-factor', 'hj-quad-split'],      // 答えが いくつかの 行に 分かれて 出る 型
    env: env,
    textToo: ['hj-letter-eval', 'hj-sys-scale', 'hj-sys-subst', 'hj-sys-back'],      // 式が 同じでも、文の 中の 数(x の 値、何倍か)が ちがえば べつの 問題
    seed: { 'hj-eq-full': 8338, 'hj-sys-add': 18059, 'hj-sys-scaled': 32786, 'hj-sys-word': 30802 },                    // 例が めったに 出ない 型。この 番号の 乱数で 例と 同じ 問題が 出る
    /* 例の 文が、型の 問題文と 少し ちがう 型。「つぎの 式」に 式を 入れた 文、「もとの 式 → 直した 形」 */
    isExample: function (id, q, D) {
      if (id === 'hj-letter-eval') return q.text.replace('つぎの 式', q.expr + ' ') === D.q;
      let m; if (q.expr === D.q.replace(/\n/g, '')) return true;      // 長い 式は = の 前で 行を かえて ある
      if (id === 'hj-sys-scale') return !!(m = /^両方を (\d)倍すると、(.+) と なる。/.exec(q.text)) && q.expr + ' を ' + m[1] + '倍 → ' + m[2] === D.q;
      if (id === 'hj-sys-subst') return !!(m = /^(.+) を つぎの 式に 代入すると、(.+) と なる。/.exec(q.text)) && q.expr + '、' + m[1] + ' → ' + m[2] === D.q;
      if (id === 'hj-sys-back') return !!(m = /^(.+) の とき、つぎの 式に/.exec(q.text)) && q.expr + '、' + m[1] === D.q;
      const p = D.q.split(' → '); return p.length === 2 && q.expr === p[0] && q.text.indexOf(p[1]) >= 0;
    }
  },

  check: function (T) {
    const M = T.M, U = M.util, C = T.C, cid = T.cid, ok = T.ok, W = module.exports.weight, all = W.one.concat(W.many), n0 = T.fails();
    /* お祭りの 広場と 大蔵: ボスを 倒す 順番を 24とおり 全部 ためし、1体 勝つたびに やめて 再開しても(セーブ・記録のことば)、絵・文・曲・大蔵の 戸・長老の 話が 同じで、進み方と 合う */
    { const w = M.when, L = C.maps.town.legend, B = ['ikoubee', 'rentoritsu', 'tenkaizou', 'nijikaihime'], at = { ikoubee: ['L', 'chouchin'], rentoritsu: ['U', 'taiko'], tenkaizou: ['Y', 'yagura'], nijikaihime: ['F', 'fue'] }, last = 'mojibakeru', need = C.dungeons.ookura.need, all4 = [];
      const perm = (a, b) => { if (!b.length) all4.push(a); b.forEach((x, i) => perm(a.concat(x), b.filter((y, j) => j !== i))); }; perm([], B);
      const view = f => J({ t: B.map(b => w.tileOf(L[at[b][0]], f)), g: B.map(b => w.gather(C, L[at[b][0]].event, f)), m: w.bgmOf(C.maps.town, f), o: need.every(n => f[n]), v: M.talk.lines(L.v.event, Object.assign({ 'talk:chourou': 1 }, f)) });
      ok(all4.length === 24 && J(need.slice().sort()) === J(B.map(b => 'boss:' + b).sort()) && C.dungeons.ookura.boss === last, '大蔵の 条件は 4体の ボス');
      all4.forEach(function (od) {
        const st = M.newState({ name: 'ソラ', gender: 0, job: 'hero' }), won = [];
        od.concat(last).forEach(function (b, k) {
          st.flags['boss:' + b] = 1; won.push(b); const v = JSON.parse(view(st.flags)), n = Math.min(4, k + 1), tag = won.join('→');
          ok(J(v.t) === J(B.map(x => won.indexOf(x) >= 0 ? at[x][1] : 'dai')), tag + ': 広場の 絵 ' + v.t); const e = L.L.event;
          ok(v.g.every(t => t === (k === 4 ? e.done : n === 4 ? e.open : e.some.replace('{k}', 4 - n))), tag + ': 広場の 文 ' + v.g[0]); ok(v.o === (n === 4) && v.m === (k === 4 ? 'field' : 'town'), tag + ': 大蔵の 戸・町の 曲 ' + v.m);
          ok(v.v.length >= 3 && v.v.length <= 8 && new Set(v.v).size === v.v.length, tag + ': 長老の 話の 数 ' + v.v.length);
          const r = M.restoreState(JSON.parse(J(st))), p = M.password.decode(C, M.password.encode(C, st)); ok(!!r && view(r.flags) === J(v) && !!p && view(Object.fromEntries(p.bosses.map(x => ['boss:' + x, 1]))) === J(v), tag + ': やめて 再開しても 同じ');
        });
      });
      const f0 = JSON.parse(view({})); ok(f0.t.every(t => t === 'dai') && f0.g.every(t => t === L.L.event.none) && !f0.o && f0.m === 'town', 'はじめの 広場');
      /* 草原の 全部の マスと 橋に 歩いて 行ける(人・看板・入口は tests/check.js) */
      Object.keys(C.maps).forEach(function (id) { const m = C.maps[id], lg = Object.assign({}, M.BASE_LEGEND, C.legend, m.legend), c = (x, y) => (m.rows[y] || '')[x] && lg[m.rows[y][x]], s = id === 'town' ? C.start : { x: 15, y: 7 }, seen = { [s.x + ',' + s.y]: 1 }, q = [[s.x, s.y]]; while (q.length) { const p = q.shift(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { const x = p[0] + d[0], y = p[1] + d[1], k = x + ',' + y; if (c(x, y) && !c(x, y).solid && !seen[k]) { seen[k] = 1; q.push([x, y]); } }); } m.rows.forEach((r, y) => r.split('').forEach((ch, x) => { if (lg[ch].zone || lg[ch].tile === 'hashi') ok(seen[x + ',' + y], id + ' の (' + x + ',' + y + ')「' + ch + '」に 歩いて 行ける'); })); });
      /* いこうオオカミ: 1階は 足し算の 方程式だけ、2階は 移項だけ */
      ok(J(C.dungeons.ikou.floors.map(f => w.floorTypes(f, 'ookami'))) === J([['hj-eq-add'], ['hj-eq-move']]) && w.floorTypes(C.dungeons.ikou.floors[0], 'tanuki') === null && w.floorTypes(C.dungeons.ookura.floors[0], 'moya_ookami') === null, '階ごとの 型');
      ok(Object.keys(C.dungeons).every(d => !C.dungeons[d].paper), '計算用紙の 知らせ(paper)は 使っていない(数の浜と 同じ)');
      /* ふりがなが オフの とき: 数字と 漢字・文字と「、」「。」を はなさない。数式と タグは 変えない */
      const G = M.furigana.glue, bare = h => h.replace(/<span class="nb">([^<]*)<\/span>/g, '$1'); ok(C.glue === true && G('代金は 7400円。') === '代金は <span class="nb">7400円。</span>' && G('x、y') === '<span class="nb">x、</span>y' && G('ある。') === 'あ<span class="nb">る。</span>' && G('a &lt;、b') === 'a <span class="nb">&lt;、</span>b' && G('<b class="mf">7円。</b>') === '<b class="mf">7円。</b>', 'はなさない しくみ ' + G('代金は 7400円。'));
      Object.keys(C.types).forEach(id => { for (let i = 0; i < 100; i++) { const q = M.buildQuestion(C, id, U.makeRng(i * 53 + 9)); [q.text, q.hint].concat(q.explain).forEach(t => { const h = U.mathHTML(t), g = G(h); ok(bare(g) === h && !/\d(?:<[^>]*>)?[円枚台個倍]/.test(g.replace(/<span class="nb">[^<]*<\/span>/g, '')), id + ': はなさない しくみで 文が 変わらない「' + t + '」'); }); } });
    }
    ok(C.furigana === true, cid + ': furigana: true');
    /* 計算の 道具が 正しいか(読みまちがえると、下の 検査が 意味を なくす) */
    [['12x^5 ÷ 3x^2', { x: 2 }, 32], ['-(3x - 4)', { x: 2 }, -2], ['{2x/3} + {x/2}', { x: 6 }, 7], ['3x^2 × (-4x^3)', { x: 2 }, -384], ['(-3x^3)^2', { x: 2 }, 576], ['ax^{k}', { a: 3, k: 2, x: 5 }, 75], ['-{2/3}x', { x: 6 }, -4], ['2√3', {}, Math.sqrt(12)], ['√{12} × √3', {}, 6], ['{L/2π}', { L: 4 * Math.PI }, 2], ['{1/3}πr^2h', { r: 3, h: 2 }, 6 * Math.PI], ['{S/a + b}', { S: 12, a: 1, b: 3 }, 3]].forEach(function (t) { ok(same(calc(t[0], t[1]), t[2]), '計算の 道具 ' + t[0] + ' = ' + calc(t[0], t[1])); });

    ok(J(abc('x^2 - 5x = 0')) === J({ a: 1, b: -5, c: 0 }) && J(abc('3x^2 - x + 2 = 0')) === J({ a: 3, b: -1, c: 2 }) && J(abc('2x^2 - 9 = 0')) === J({ a: 2, b: 0, c: -9 }), 'a、b、c を 読む 道具'); ok(kOf('S = {1/2}ah、h = k × {S/a}') === 2 && same(kOf('L = 2(a + b)、a = kL - b'), 0.5), 'k を 求める 道具');
    /* 1x、-1x、0x、x^1、x^0、1√ を 出さない(11x や 10x、11√2 は よい)。公式の 文字(a、h、π など)でも 同じ */
    const NG = /(^|[^\d.])[01][a-zA-Zπ√]|[a-zA-Z]\^(\{[01]\}|[01](?!\d))/;
    ok(['1x', '-1x + 3', '0x', 'x^1', 'x^{0}', '3x^1 + 2', '2(1x)', '1√3', '±1√{13}', '1ah'].every(t => NG.test(t)) && ['11x', '10x + 1', '-21x', 'x^{12}', 'x^2', '{x/1}', '1 と x', '11√2', '10√3', '{1/2}ah'].every(t => !NG.test(t)), '1x などを さがす 式');
    const v2 = q => !!q.answers && q.answers.length === 2 && q.answers[0] !== q.answers[1];
    const fill = q => { let i = 0; return (q.form || '').replace(/□/g, () => q.answers[i++]); };
    /* 選ぶ 型: 4つの 中で、正しいのは「正解」の 1つだけ。画面の 文字だけから 見る */
    const PICK = {
      'hj-eq-move-pick': q => {      // 動かした あとも、左と 右の 差は どの x でも 同じ。もとの 式の 解も 同じ
        const gap = t => X4.map(x => { const p = t.split(' = '); return calc(p[0], { x: x }) - calc(p[1], { x: x }); }), x0 = solve(q.expr, 'x');
        return q.choices.every(c => { const p = c.text.split(' = '); return /^\d+x [-+] \d+x$/.test(p[0]) && /^-?\d+ [-+] \d+$/.test(p[1]) && (J(gap(c.text)) === J(gap(q.expr))) === !!c.ok && (calc(p[0], { x: x0 }) === calc(p[1], { x: x0 })) === !!c.ok; });
      },
      'hj-sys-which': q => {      // 足した 式、ひいた 式の 左で、その 文字だけを 変えても 値が 変わらない
        const E = q.expr.split('、').map(e => e.split(' = ')), at = (o, e) => calc(E[0][0], e) + o * calc(E[1][0], e); solve2(q.expr.split('、'), true);
        return q.choices.every(c => { const m = /^(足す|ひく)と ([xy]) が 消える$/.exec(c.text), o = m[1] === '足す' ? 1 : -1; return [[3, 5], [-2, 7]].every(z => at(o, { x: z[0], y: z[1] }) === at(o, Object.assign({ x: z[0], y: z[1] }, { [m[2]]: 11 }))) === !!c.ok; });
      },
      'hj-sys-check': q => { const E = q.expr.split('、'), s = solve2(E, true), n = { both: 0, first: 0, second: 0 }; return q.choices.every(c => { const m = /^x = (\d)、y = (\d)$/.exec(c.text), w = E.map(e => { const p = e.split(' = '); return calc(p[0], { x: +m[1], y: +m[2] }) === +p[1]; }); if (w[0] && w[1]) n.both++; else if (w[0]) n.first++; else if (w[1]) n.second++; return (w[0] && w[1]) === !!c.ok && (!c.ok || s.x === +m[1] && s.y === +m[2]); }) && n.both === 1 && n.first >= 1 && n.second >= 1; }
    };

    const X3 = [2, 3, -5], X4 = [0, 1, -3, 7], XY = [[2, 5], [-3, 4], [6, -7]], kinds = {}, near = {}; let sums = 0;
    /* 答えを、画面の 文字だけから 確かめる。もどり値は 合って いるか */
    const right = function (id, q) {
      if (PICK[id]) return q.choices.length === 4 && new Set(q.choices.map(c => c.text)).size === 4 && q.choices.filter(c => c.ok).length === 1 && PICK[id](q);
      const v = q.answers.map(Number), p = (q.expr || '').split(' = '), at = x => ({ x: x });
      switch (id) {      // 答えが 整数で ない 型
        case 'hj-quad-sqrt': { const m = /^x\^2 = (\d+)$/.exec(q.expr), x = calc(q.answers[0]); return !!m && q.form === 'x = ±□' && x > 0 && same(x * x, +m[1]); }
        case 'hj-formula-solve': {      // 公式の 文字に 数を 入れて、2つ目の 式の k を 求める。「h に ついて」の 文字も 見る
          const m = /の 公式を ([a-zA-Z]) に ついて 解くと、下の ように なる。k の 値を 求めよ。$/.exec(q.text), a = /^(\d+)(?:\/(\d+))?$/.exec(q.answers[0]), t = M.util.pairOf(q.expr);
          return !!m && !!a && !!t && !t.sys && q.expr.split('、')[1].indexOf(m[1] + ' = ') === 0 && same(kOf(q.expr), a[1] / (a[2] || 1));
        }
      }
      if (!v.every(Number.isInteger)) return false;
      switch (id) {
        case 'hj-letter-expr': {      // 文を 読んで、x が 3つの 数の ときの 合計を くらべる
          let m; const t = q.text, f = (m = /^1こ (\d+)円の .+を xこと、(\d+)円の ジュースを 1つ 買う。/.exec(t)) ? x => +m[1] * x + +m[2] : (m = /^1こ x円の .+を (\d+)こと、(\d+)円の ジュースを 1つ 買う。/.exec(t)) ? x => x * +m[1] + +m[2] : (m = /^シールが (\d+)まい ある。1日に (\d+)まいずつ ふえると、x日で/.exec(t)) ? x => +m[1] + +m[2] * x : null;
          return !!f && [1, 4, 9].every(x => f(x) === calc(fill(q), at(x)));
        }
        case 'hj-letter-eval': { const m = /^x = (-\d+) の とき、つぎの 式の 値を 求めよ。$/.exec(q.text); return !!m && calc(q.expr, at(+m[1])) === v[0]; }
        case 'hj-letter-collect': return X3.every(x => calc(q.expr, at(x)) === calc(fill(q), at(x)));
        case 'hj-letter-dist': case 'hj-minus-paren': return p[1] === 'ax + b' && X3.every(x => calc(p[0], at(x)) === calc(p[1], { x: x, a: v[0], b: v[1] }));
        case 'hj-mono-mul': case 'hj-mono-pow': case 'hj-mono-div': return p[1] === 'ax^{k}' && X3.every(x => same(calc(p[0], at(x)), calc(p[1], { x: x, a: v[0], k: v[1] })));
        case 'hj-eq-move': {          // 方程式の 解 x を さがし、ax = d に 入れる。a は 左と 右の 差の ふえ方とも 同じ
          const m = /ax = (-?\d+) と なる/.exec(q.text), d = x => calc(p[0], at(x)) - calc(p[1], at(x)), x0 = solve(q.expr, 'x'); return !!m && v[0] * x0 === +m[1] && d(1) - d(0) === v[0];
        }
        case 'hj-formula-y': return X3.every(x => { const y = v[0] * x + v[1]; return calc(p[0], { x: x, y: y }) === calc(p[1], { x: x, y: y }) && calc(p[0], { x: x, y: y + 1 }) !== calc(p[1], { x: x, y: y + 1 }); });
        case 'hj-sys-add': case 'hj-sys-scale': case 'hj-sys-subst': {      // x と y に いろいろな 数を 入れて、できた 式の 左を くらべる。右も くらべる
          let m; const E = q.expr.split('、').map(e => e.split(' = ')), all = f => XY.every(z => f({ x: z[0], y: z[1] }));
          if (id === 'hj-sys-add') return E.length === 2 && !!(m = /^2つの 式を 足すと ([xy]) が 消えて、a([xy]) = (-?\d+) と なる。a の 値を 求めよ。$/.exec(q.text)) && m[1] !== m[2] && all(e => calc(E[0][0], e) + calc(E[1][0], e) === v[0] * e[m[2]]) && +E[0][1] + +E[1][1] === +m[3];
          if (id === 'hj-sys-scale') return E.length === 1 && !!(m = /^両方を (\d)倍すると、(.+) = b と なる。a と b の 値を 求めよ。$/.exec(q.text)) && all(e => m[1] * calc(E[0][0], e) === calc(m[2], Object.assign({ a: v[0] }, e))) && m[1] * E[0][1] === v[1];
          return E.length === 1 && !!(m = /^([xy]) = (-?\d*[xy]) を つぎの 式に 代入すると、a([xy]) = (-?\d+) と なる。a の 値を 求めよ。$/.exec(q.text)) && m[1] !== m[3] && m[2].slice(-1) === m[3] && [1, 4, -3].every(k => { const e = { [m[3]]: k }; e[m[1]] = calc(m[2], e); return calc(E[0][0], e) === v[0] * k; }) && E[0][1] === m[4];
        }
        case 'hj-sys-back': { const m = /^([xy]) = (-?\d+) の とき、つぎの 式に 合う ([xy]) の 値を 求めよ。$/.exec(q.text); return !!m && m[1] !== m[3] && q.form === m[3] + ' = □' && solve(q.expr, m[3], { [m[1]]: +m[2] }) === v[0]; }
        case 'hj-sys-addsub': case 'hj-sys-scaled': case 'hj-sys-subst-full': {      // 2つの 式の 両方に 入れる。両方に 合う 組は ほかに ない
          const E = q.expr.split('、'), a = { x: v[0], y: v[1] }; return E.length === 2 && !!M.util.systemOf(q.expr) && E.every(e => { const s = e.split(' = '); return s.length === 2 && calc(s[0], a) === calc(s[1], a); }) && J(solve2(E, true)) === J(a);
        }
        case 'hj-expand-mid': case 'hj-expand-sq': case 'hj-expand-diff': case 'hj-factor-common': case 'hj-factor-tri': case 'hj-expand-simplify':      // x に 4つの 数を 入れて、左と 右を くらべる
          return p.length === 2 && X4.every(x => calc(p[0], at(x)) === calc(p[1], { x: x, a: v[0], b: v[1] }));
        case 'hj-factor-pair': { const m = /^足して (-?\d+)、かけて (-?\d+) に なる 2つの 整数を 求めよ。$/.exec(q.text); return !!m && v[0] + v[1] === +m[1] && v[0] * v[1] === +m[2]; }
        case 'hj-quad-zero': case 'hj-quad-factor': return q.form === 'x = □、□' && J(roots(q.expr)) === J(v.slice().sort((a, b) => a - b));      // もとの 式に 合う 数は この 2つだけ
        case 'hj-quad-common': return /x = 0 と もう 1つ/.test(q.text) && J(roots(q.expr)) === J([0, v[0]].sort((a, b) => a - b));
        case 'hj-quad-coef': return q.form === 'a = □、b = □、c = □' && J(Object.values(abc(q.expr))) === J(v);
        case 'hj-expand-blank': return p.length === 2 && X4.every(x => calc(p[0], { x: x, a: v[0] }) === calc(p[1], at(x))) && X4.some(x => calc(p[0], { x: x, a: -v[0] }) !== calc(p[1], at(x)));
        case 'hj-quad-form': { const E = q.expr.split('、'), e = abc(E[0]), m = /^x = \{p ± √\{(\d+)\}\/q\}$/.exec(E[1]); return !!m && q.form === 'p = □、q = □' && v[1] === 2 * e.a && [2, 3, 5, 7, 11].every(k => +m[1] % (k * k)) && solves(e, '{' + v[0] + ' ± √{' + m[1] + '}/' + v[1] + '}'); }
        case 'hj-quad-split': return q.form === 'x = □、□' && v[0] !== v[1] && J(both(q.expr.slice(4))) === J(v);
        case 'hj-quad-disc': { const E = abc(q.expr); return E.b * E.b - 4 * E.a * E.c === v[0]; }
        case 'hj-quad-formula': {      // 画面の「{p ± √q/2}」に 答えを 入れた 2つの 数が、もとの 式に 合う。√の 中は もう 簡単に できない
          const E = q.expr.split('、'), t = M.util.pairOf(q.expr), n = /^x = \{p ± √q\/(\d+)\}$/.exec(E[1]); return !!t && !t.sys && !!n && +n[1] === 2 * abc(E[0]).a && v[1] > 1 && [2, 3, 5, 7, 11].every(k => v[1] % (k * k)) && solves(abc(E[0]), '{' + v[0] + ' ± √{' + v[1] + '}/' + n[1] + '}');
        }
        case 'hj-sys-word': { const w = word(q.text); return w.ans === v[0] && w.a * w.x + w.b * w.y === w.T && w.x + w.y === w.n && w.x !== w.y; }
        default: return solve(q.expr, 'x') === v[0];      // 方程式: もとの 式に 合う 数が 1つだけで、答えと 同じ
      }
    };
    all.forEach(function (id) {
      const set = {}, stop = T.fails();
      for (let i = 0; i < 3000 && T.fails() - stop < 5; i++) {
        const q = M.buildQuestion(C, id, U.makeRng(i * 6271 + 17)), tag = id + ' #' + i + '「' + (q.expr || q.text) + '」'; set[M.qSig(q)] = 1;
        ok(T.tryDo(tag + ' の 計算', () => right(id, q)) === true, tag + ': 答え ' + J(q.answers) + ' が 別の 計算と 合わない');
        const texts = [q.text, q.expr || '', fill(q), q.hint].concat(q.explain, (q.mistakes || []).map(m => m.msg), (q.choices || []).map(c => c.text), (q.choices || []).map(c => c.msg || '')); texts.forEach(t => ok(!NG.test(t), tag + ': 1x、0x、x^1 などが 出る「' + t + '」'));
        /* 2つの 答えの 順番: 因数分解と 2数と、2次方程式の 2つの 答えは 入れかえても 正解。ほかの 型は 正解に しない */
        if (v2(q)) { const r = M.judgeAny(q, [q.answers[1], q.answers[0]]).result; ok(/^hj-(factor-(pair|tri)|quad-(zero|factor|split))$/.test(id) ? r === 'correct' && M.judgeAny(q, q.answers).result === 'correct' && M.judgeAny(q, [q.answers[0], q.answers[0]]).result !== 'correct' : r !== 'correct', tag + ': 答えを 入れかえると ' + r); }
        /* 連立方程式の ボスの 型: 解説に 出る 式は、どれも 答えの x と y で 成り立つ */
        if (W.many.indexOf(id) >= 0 && /^hj-sys-/.test(id)) { const xy = id === 'hj-sys-word' ? word(q.text) : { x: +q.answers[0], y: +q.answers[1] }; let n = 0; q.explain.join('。').split(/[、。]|[^-+×÷=xy()\d ]+/).forEach(t => { const s = t.trim().split(' = '); if (s.length < 2) return; n++; const w = s.map(u => T.tryDo(tag + ' の 解説', () => calc(u, xy))); ok(w.every(u => u === w[0]), tag + ': 解説の 式「' + t + '」'); }); ok(n >= (id === 'hj-sys-word' ? 4 : 5), tag + ': 解説の 式の 数 ' + n); }
        /* 2次方程式と 公式の 型: 解説に 出る 式も、画面の もとの 式と 合う */
        if (/^hj-quad-(zero|common|factor)$/.test(id)) { const R = roots(q.expr); let n = 0; q.explain.forEach(t => (t.match(/[-+×÷=()\d^x ]+/g) || []).forEach(f => { if (f.trim().split(' = ').length !== 2 || !/x/.test(f)) return; n++; const g = roots(f.trim()); ok(/x.*x/.test(f) ? J(g) === J(R) : g.length === 1 && R.indexOf(g[0]) >= 0, tag + ': 解説の 式「' + f + '」'); })); ok(n >= 3, tag + ': 解説の 式の 数 ' + n); }
        if (/^hj-quad-(disc|formula)$/.test(id)) { const E = abc(q.expr.split('、')[0]); let n = 0; q.explain.forEach(t => (t.match(/[-+×÷=()\d^abc ]+/g) || []).forEach(f => { const g = f.trim().split(' = '); if (g.length < 2 || !g[0]) return; n++; const w = g.map(u => T.tryDo(tag + ' の 解説', () => calc(u, E))); ok(w.every(u => same(u, w[0])), tag + ': 解説の 式「' + f + '」'); })); ok(n >= 6, tag + ': 解説の 式の 数 ' + n); }
        if (id === 'hj-formula-solve') { let n = 0; const e = Object.assign({ k: kOf(q.expr) }, values(q.expr.split('、')[0], 1)); q.explain.forEach(t => t.split(/[ぁ-んァ-ヶ一-龠、。]+/).forEach(f => { const g = f.trim().split(' = '); if (g.length < 2) return; n++; ok(same(T.tryDo(tag + ' の 解説', () => calc(g[0], e)), T.tryDo(tag + ' の 解説', () => calc(g[1], e))), tag + ': 解説の 式「' + f + '」'); })); ok(n === 3, tag + ': 解説の 式の 数 ' + n); }
        if (id === 'hj-quad-sqrt') {      // √を 簡単に していない 答え(√12、√9)は「入れ直し」。数の浜の √の 型と 同じ
          const N = /= (\d+)$/.exec(q.expr)[1], a = q.answers[0]; ok(q.keys.indexOf('√') >= 0, tag + ': √の キー'); if (a !== '√' + N) [false, true].forEach(r => ok(M.judgeAny(q, ['√' + N], r).result === 'unsimplified', tag + ': √' + N + ' は 入れ直し')); near[a === '√' + N ? 'そのまま' : /√/.test(a) ? '外に 出す' : '整数'] = 1;
        }
        if (id === 'hj-formula-solve') ok(q.keys.indexOf('分数') >= 0, tag + ': 分数の キー');
        /* 足した 型の 解説の 式も 正しい(± を 分けた 式、a や x の ある 式) */
        if (/^hj-(quad-split|expand-blank)$/.test(id)) { let n = 0; const e = { a: +q.answers[0], x: NaN }; q.explain.forEach(t => t.split(/[ぁ-んァ-ヶ一-龠、。]+/).forEach(f => { const g = f.trim().split(' = '); if (g.length < 2 || g[0] === 'x') return; n++; const w = g.map(u => T.tryDo(tag + ' の 解説', () => calc(u, e))); ok(w.every(u => same(u, w[0])), tag + ': 解説の 式「' + f + '」'); })); ok(n >= 2, tag + ': 解説の 式の 数 ' + n); }
        if (/^a = □|^□x/.test(q.form) && !/^hj-(quad-coef|expand-blank)$/.test(id)) ok(Math.abs(+q.answers[0]) >= 2, tag + ': x の 前の 数の 答えが 0、1、-1 ' + J(q.answers)); if (/^hj-mono-/.test(id) && /k = □/.test(q.form)) ok(+q.answers[1] >= 2, tag + ': 指数の 答えは 2 以上 ' + J(q.answers));
        /* 解説の 中の 数だけの 式(「-12 ÷ 3 = -4」)も 正しい */
        q.explain.forEach(t => (t.match(/[-+×÷=()\d^ ]+|[^-+×÷=()\d^ ]+/g) || []).forEach(function (f, k, l) { const g = f.trim().split(' = '); if (g.length < 2 || /[a-z{}]$/.test(l[k - 1] || '') || /^[a-z{}]/.test(l[k + 1] || '')) return; sums++; const w = g.map(u => T.tryDo(tag + ' の 解説', () => calc(u))); ok(w.every(u => u === w[0]), tag + ': 解説の 式「' + f + '」'); }));
      }
      kinds[id] = Object.keys(set).length; ok(kinds[id] >= 15, id + ': 種類が 15 以上(' + kinds[id] + ')');
    });

    ok(Object.keys(near).length === 3, 'x^2 = a の 3つの 形 ' + Object.keys(near));
    { const K = M.courses['hj-kazu']; if (K) for (let i = 0; i < 300; i++) { const q = M.buildQuestion(K, 'hj-sqrt-simplify', U.makeRng(i)), n = /√\{?(\d+)/.exec(q.expr || q.text); ok(!!n && M.judgeAny(q, ['√' + n[1]]).result === 'unsimplified', '数の浜の √の 型も、直していない 答えは 入れ直し ' + (q.expr || q.text)); } }
    ok(J(C.heavy) === J(['hj-formula-solve', 'hj-sys-word']), '計算用紙を 使う 型');
    ok(sums > 20000, '解説の 中の 数だけの 式を 調べた 数 ' + sums);

    /* お手本 */
    const O = M.otehon; ok(J(O.list(C).slice().sort()) === J(Object.keys(C.types).sort()), 'お手本は すべての 型に ある');
    const hits = []; Object.keys(C.otehon).forEach(function (id) {
      const D = C.otehon[id], L = D.steps.concat(D.after || []); [D.title, D.q, D.ans, D.next].concat(D.think, L.map(s => s.e), L.map(s => s.t), L.map(s => s.head || '')).forEach(t => { if (NG.test(t)) hits.push(id + ' ' + t); });
      /* 方程式で ない 型の「左 = 右」は、x が ほかの 数でも 同じ(たまたま 合った のでは ない) */
      if (!/^hj-(eq|formula|sys|quad)|eval/.test(id)) L.forEach(s => X3.forEach(x => { const p = s.e.split(' = ').map(t => calc(t, { x: x })); ok(p.every(v => same(v, p[0])), 'お手本 ' + id + ' x = ' + x + ' でも 同じ「' + s.e + '」'); }));
      /* 図の 中の 言葉は ひらがなだけ */
      O.stages(D, false).forEach((s, k) => { if (s.fig) ok(!/[\u3400-\u9fff々ァ-ヶ]/.test(J(s.fig)), 'お手本 ' + id + ' ' + k + ': 図の 言葉は ひらがなだけ'); });
      /* てんびん: × を 重ねた ものを とる 前も、とった あとも、左と 右が 同じ 重さ */
      O.stages(D, false).forEach((s, k) => { if (!s.fig || s.fig.type !== 'scale') return; const x = env(id, D).x, w = (p, n) => ((p.x || 0) - (n && p.cut ? p.cut[0] : 0)) * x + (p.n || 0) - (n && p.cut ? p.cut[1] : 0); ok([0, 1].every(n => w(s.fig.left, n) === w(s.fig.right, n)), 'お手本 ' + id + ' ' + k + ': てんびんの 左と 右が 同じ 重さ'); });
      /* もじのタイル: 横の 式は タイル 全部、下の 式は 囲んだ タイルと 同じ */
      O.stages(D, false).forEach((s, k) => { const f = s.fig; if (!f || f.type !== 'xtiles') return; const sum = c => f.rows.reduce((a, r) => a + (c === '1' ? 0 : 7 * r[0]) + (c === 'x' ? 0 : r[1]), 0); ok(calc(f.label, { x: 7 }) === sum() && (!f.under || calc(f.under, { x: 7 }) === sum(f.box)), 'お手本 ' + id + ' ' + k + ': タイルと 式が 同じ'); });
    });
    ok(J(hits) === J(['hj-letter-collect x は 1つ。1x とは 書かず、x と 書く']), 'お手本に 1x が 出るのは「1x とは 書かず」の 1か所だけ ' + J(hits));
    /* 例の 書き方が 式だけで ない 型: お手本の あとの 練習を 2万回 作って、例と 同じ 問題が 0回(isExample で 見る。エンジンの 見分け方とは 別) */
    const EX = Object.keys(C.otehon).filter(id => C.otehon[id].same), raw = {}; ok(['hj-letter-eval', 'hj-formula-y', 'hj-eq-move'].every(id => EX.indexOf(id) >= 0), '同じ 問題を 見分ける 型 ' + EX);
    EX.forEach(function (id) {
      const D = C.otehon[id], R = U.makeRng(20261226), sd = () => Math.floor(R.next() * 4294967296), main = M.buildQuestion(C, id, U.makeRng(3)); let n = 0, none = 0; raw[id] = 0;
      for (let i = 0; i < 20000; i++) { const p = O.practice(C, id, main, sd); if (!p) none++; else if (module.exports.otehon.isExample(id, p, D)) n++; if (module.exports.otehon.isExample(id, M.buildQuestion(C, id, U.makeRng(sd())), D)) raw[id]++; }
      ok(n === 0 && none === 0, 'お手本 ' + id + ': 練習 2万回で 例と 同じ 問題 ' + n + '回・作れない ' + none + '回');
    });
    console.log('  練習 2万回で 例と 同じ 問題は 0回(よけなければ: ' + EX.map(id => id + ' ' + raw[id] + '回').join('、') + ')');
    /* 先生の 資料の「図の案」どおりか(はじめ → 1行目 → …)。[箱, おもり]、× の 数、組、横の 文字 / タイルの 数 / マスの 色 */
    const more = id => /^hj-(sys|expand|factor)-/.test(id);      // 洞窟と 塔の 型は、×・上と 下の 文字も くらべる
    /* 神殿と 大蔵の 型の 図: 書いて ある 文字と 印を 全部 ならべる */
    const cells = r => r.map(t => t || '_').join('|'), say2 = f => f.type === 'line' ? '点 ' + f.pts.map(p => p.join(' ')).join('、') + (f.arms ? ' 矢印' : '') : f.type === 'area' ? 'たて ' + cells(f.side) + (f.sideBox ? '囲み' : '') + ' よこ ' + cells(f.top) + (f.head ? '囲み 上 ' + f.head : '') + ' 中 ' + f.cells.map(cells).join(' / ') + (f.label ? ' 横 ' + [].concat(f.label).join('、') : '')
      : (f.head ? '(' + f.head.join('|') + ') ' : '') + (f.side ? '左 ' + f.side.join('|') + ' ' : '') + (f.list ? '左 ' + f.list.join('、') + ' ' : '') + f.rows.map(cells).join(' / ') + (f.sep ? ' 間 ' + f.sep.map(q => q.join(',')).join(' ') : '') + (f.box ? ' 囲み ' + f.box.join(' ') : '') + (f.down ? ' 下へ ' + f.down.map(q => q.join(',')).join(' ') : '') + (f.go ? ' 右へ ' + f.go.map(q => q.join(',')).join(' ') : '') + (f.cap ? ' 下 ' + f.cap + (f.drop ? ' 矢印' + f.drop.map(q => q[0]).join('') : '') : '');
    const pan = p => (p.x || 0) + '-' + (p.n || 0) + (p.cut ? '×' + p.cut.join('-') : '') + (p.group ? '組' + p.group : '') + (p.label ? '「' + p.label + '」' : ''), say = (f, sid) => !f ? 'なし' : /^hj-quad-|^hj-formula-solve|^hj-sys-word/.test(sid) ? say2(f) : f.type === 'line' ? f.from + ' → ' + f.go.map(g => g[2] + ' → ' + g[1]).join(' ') + ' ' + f.label : f.type === 'scale' ? pan(f.left) + ' ' + pan(f.right) : f.type === 'xtiles' ? f.rows.map(r => r.join('-')).join('/') + (f.box ? '囲み' + f.box : '') + ' ' + f.label + (f.under ? ' ' + f.under : '') : f.type === 'area' ? 'たて ' + f.side.join('|') + ' よこ ' + f.top.join('|') + ' 中 ' + f.cells.map(r => r.join('|')).join(' / ') + (f.x ? ' ×' : '') + (f.box ? ' 囲み' : '') + (f.head ? ' 上 ' + f.head : '') + (f.label ? ' → ' + [].concat(f.label).join(' ') : '') : f.type === 'bars' ? f.bars[0].g.join('/') + (f.bars[0].boxes ? '囲み' : '') + (f.bars[0].label ? ' ' + [].concat(f.bars[0].label).join(' ') : '') + (more(sid) ? ' 下 ' + f.bars[0].under.map(u => u[1]).join('') + (f.bars[0].over && f.bars[0].over.length ? ' 上 ' + f.bars[0].over[0][1] : '') + (f.bars[0].x ? ' ×' + f.bars[0].x : '') : '') : f.rows.map(r => r.join('|')).join(' / ') + (f.join ? ' 線' : '') + (f.x && more(sid) ? ' ×' + f.x.join(' ') : '') + (f.foot && f.foot.length && more(sid) ? ' 下 ' + f.foot.map(q => q[2]).join('、') : '') + (f.label ? ' → ' + [].concat(f.label).join(' ') : '');
    const NEW = /^hj-(eq-move-pick|sys-which|sys-check|expand-blank|quad-form|quad-split)$/, say3 = f => !f ? 'なし' : say2(f) + (f.type === 'area' && f.box ? ' 囲み ' + f.box.join(' ') : '') + (f.x ? ' × ' + f.x.join(' ') : '') + (f.foot ? ' 下 ' + f.foot.map(q => q.join(',')).join(' ') : '') + (f.fill ? ' 黄 ' + Object.keys(f.fill).join(' ') : '');      // 2027-01-02 に 足した 型は、印も 全部 くらべる
    const FIGS = {
      'hj-eq-move-pick': ['なし', 'なし', 'なし', 'なし'],
      'hj-sys-which': ['3x|+2y|16 / x|+2y|8', '3x|+2y|16 / x|+2y|8 囲み 0,1,1,1', '3x|+2y|16 / x|+2y|8 × 0,1 1,1', '3x|+2y|16 / x|+2y|8 × 0,1 1,1 下 0,0,2x 2,2,8'],
      'hj-sys-check': ['(x + 2y|x - y) 左 x = 5、y = 1|x = 3、y = 2 _|_ / _|_', '(x + 2y|x - y) 左 x = 5、y = 1|x = 3、y = 2 7|_ / _|_', '(x + 2y|x - y) 左 x = 5、y = 1|x = 3、y = 2 7|4 / _|_ × 0,1', '(x + 2y|x - y) 左 x = 5、y = 1|x = 3、y = 2 7|4 / 7|_ × 0,1', '(x + 2y|x - y) 左 x = 5、y = 1|x = 3、y = 2 7|4 / 7|1 囲み 1,0,1,1 × 0,1'],
      'hj-expand-blank': ['たて x|3 よこ x|a 中 x^2|_ / 3x|15', 'たて x|3 よこ x|5 中 x^2|5x / 3x|15 囲み 1,1 黄 1,1', 'たて x|3 よこ x|5 中 x^2|5x / 3x|15 囲み 0,1 1,0'],
      'hj-quad-form': ['(a|b|c) x^2|+5x|+3 / _|_|_', '(a|b|c) x^2|+5x|+3 / 1|5|3', '(a|b|c) x^2|+5x|+3 / 1|5|3', '(a|b|c) x^2|+5x|+3 / 1|5|3', '(a|b|c) x^2|+5x|+3 / 1|5|3'],
      'hj-quad-split': ['なし', 'なし', 'なし'],
      'hj-letter-dist': ['3-4 3x + 4', '3-4/3-4 2(3x + 4)', '3-4/3-4囲みx 2(3x + 4) 6x', '3-4/3-4囲み1 2(3x + 4) 8', '3-4/3-4囲み1 6x + 8 8'],
      'hj-eq-add': ['1-3 0-7', '1-3 0-7', '1-3×0-3 0-7×0-3', '1-0 0-4'],
      'hj-eq-mul': ['3-0 0-12', '3-0 0-12', '3-0組3 0-12組3', '1-0 0-4'],
      'hj-eq-move': ['5-0 2-9', '5-0×2-0 2-9×2-0', '3-0「5x - 2x」 0-9', '3-0「3x」 0-9'],
      'hj-letter-collect': ['.....', 'bbb.. 3x', 'bbbyy 3x + 2x', 'bbbyy囲み 3x + 2x', 'bbbyy囲み 5x'],
      'hj-mono-mul': ['.....', 'bb... x^2', 'bbyyy x^2 × x^3', 'bbyyy x^2 × x^3', 'bbyyy囲み x^5'],
      'hj-mono-pow': ['bbb x^3', 'bbb/yyy x^3 × x^3', 'bbb/yyy x^3 × x^3', 'bbb/yyy囲み x^6', 'bbb/yyy囲み x^6'],
      'hj-letter-expr': ['|| / ||', '80 × 2|+|120 / ||', '80 × 2|+|120 / 80 × x|+|120', '80 × 2|+|120 / 80x|+|120'],
      'hj-letter-eval': ['3x|| / ||', '3|×|x / ||', '3|×|x / 3|×|(-4)', '3|×|x / 3|×|(-4) → -12'],
      'hj-mono-div': ['|||| / ||||', 'x|x|x|x|x / x|x|||', 'x|x|x|x|x / x|x|||', 'x|x|x|x|x / x|x||| → x^3', 'x|x|x|x|x / x|x||| → x^3'],
      'hj-minus-paren': ['3x|-4 / |', '3x|-4 / |', '3x|-4 / -3x|', '3x|-4 / -3x|+4', '3x|-4 / -3x|+4 → -3x + 4'],
      'hj-eq-frac1': ['{2/3}x|| / 4||', '{2/3}x|| / 4||', '{2/3}x|2x| / 4|12|', '{2/3}x|2x|x / 4|12|6'],
      'hj-formula-y': ['2x + y|6 / |', '2x + y|6 / |', '2x + y|6 / y|6 - 2x', '2x + y|6 / y|-2x + 6'],
      'hj-eq-full': ['5x|-4|2x|+8 / |||', '5x|-4|2x|+8 / 5x|-2x||', '5x|-4|2x|+8 / 5x|-2x|+8|+4', '5x|-4|2x|+8 / 5x|-2x|+8|+4', '5x|-4|2x|+8 / 5x|-2x|+8|+4 → x = 4', '5x|-4|2x|+8 / 5x|-2x|+8|+4 → x = 4'],
      'hj-sys-add': ['3x|+2y|7 / 2x|-2y|8', '3x|+2y|7 / 2x|-2y|8 線', '3x|+2y|7 / 2x|-2y|8 線 ×0,1 1,1', '3x|+2y|7 / 2x|-2y|8 線 ×0,1 1,1 下 5x', '3x|+2y|7 / 2x|-2y|8 線 ×0,1 1,1 下 5x、15'],
      'hj-sys-scale': ['x|+2y|5 / ||', 'x|+2y|5 / ||', 'x|+2y|5 / 3x|+6y|', 'x|+2y|5 / 3x|+6y|15'],
      'hj-sys-subst': ['bbbyyyy囲み 下 xxxyy', 'bbbyyyy囲み 下 xxx2x2x', 'bbbyyyy囲み 4x 下 xxxxxxx', 'bbbyyyy囲み 7x 下 xxxxxxx'],
      'hj-sys-back': ['.......... 10 下 ', 'bbbbbb....囲み 10 下 xxx', 'bbbbbb....囲み 10 下 xxx 上 6', 'bbbbbbyyyy囲み 10 y = 4 下 xxxy 上 6'],
      'hj-sys-addsub': ['x|+y|7 / x|-y|1', 'x|+y|7 / x|-y|1 ×0,1 1,1', 'x|+y|7 / x|-y|1 ×0,1 1,1 下 2x、8 → x = 4', '4|+y|7 / x|-y|1 下 2x、8 → x = 4', '4|+y|7 / x|-y|1 下 2x、8 → x = 4 y = 3', '4|+3|7 / 4|-3|1 下 2x、8 → x = 4 y = 3'],
      'hj-sys-scaled': ['2x|+y|8 / x|+3y|9', '2x|+y|8 / 2x|+6y|18', '2x|+y|8 / 2x|+6y|18 ×0,0 1,0', '2x|+y|8 / 2x|+6y|18 ×0,0 1,0 下 5y、10 → y = 2', '2x|+y|8 / 2x|+6y|18 ×0,0 1,0 下 5y、10 → y = 2 x = 3', '2x|+y|8 / 2x|+6y|18 ×0,0 1,0 下 5y、10 → y = 2 x = 3'],
      'hj-sys-subst-full': ['bbbbbbyyyy囲み 10 下 xxxy', 'bbbbbbyyyy囲み 10 下 xxxx2', 'bbbbbbyyyy囲み 10 下 xxxx2 上 4x ×8,9', 'bbbbbbyyyy囲み 10 x = 2 下 xxxx2 上 4x ×8,9', 'bbbbbbyyyy囲み 10 x = 2 y = 4 下 xxxy', 'bbbbbbyyyy囲み 10 x = 2 y = 4 下 xxxy'],
      'hj-expand-mid': ['たて x|3 よこ x|5 中 | / |', 'たて x|3 よこ x|5 中 |5x / |', 'たて x|3 よこ x|5 中 |5x / 3x|', 'たて x|3 よこ x|5 中 x^2|5x / 3x|15 囲み'],
      'hj-expand-sq': ['たて x|4 よこ x|4 中 | / |', 'たて x|4 よこ x|4 中 | / |', 'たて x|4 よこ x|4 中 |4x / 4x| 囲み', 'たて x|4 よこ x|4 中 |4x / 4x|16 囲み', 'たて x|4 よこ x|4 中 x^2|4x / 4x|16 囲み'],
      'hj-expand-diff': ['たて 2x|+5 よこ 2x|-5 中 | / |', 'たて 2x|+5 よこ 2x|-5 中 4x^2| / |', 'たて 2x|+5 よこ 2x|-5 中 4x^2|-10x / +10x| ×', 'たて 2x|+5 よこ 2x|-5 中 4x^2|-10x / +10x|-25 ×', 'たて 2x|+5 よこ 2x|-5 中 4x^2|-10x / +10x|-25 ×'],
      'hj-factor-pair': ['|| / ||', '12|6|4 / 1|2|3', '12|6|4 / 1|2|3 下 たして 13', '12|6|4 / 1|2|3 下 たして 13、たして 8', '12|6|4 / 1|2|3 下 たして 13、たして 8、たして 7'],
      'hj-factor-common': ['たて  よこ | 中 6x^2|9x', 'たて 3x よこ 2x| 中 6x^2|9x', 'たて 3x よこ 2x|3 中 6x^2|9x', 'たて 3x よこ 2x|3 中 6x^2|9x 上 2x + 3', 'たて 3x よこ 2x|3 中 6x^2|9x 上 2x + 3'],
      'hj-factor-tri': ['たて x| よこ x| 中 x^2| / |-15', 'たて x| よこ x| 中 x^2| / |-15', 'たて x| よこ x| 中 x^2| / |-15', 'たて x| よこ x| 中 x^2| / |-15 → 5 と -3', 'たて x|+5 よこ x|-3 中 x^2| / |-15 → 5 と -3', 'たて x|+5 よこ x|-3 中 x^2|-3x / +5x|-15 囲み → 5 と -3 2x'],
      'hj-expand-simplify': ['|| / ||', 'x^2|+6x|+9 / ||', 'x^2|+6x|+9 / x^2||-1', 'x^2|+6x|+9 / -x^2||+1', 'x^2|+6x|+9 / -x^2||+1 ×0,0 1,0 下 6x、+10', 'x^2|+6x|+9 / -x^2||+1 ×0,0 1,0 下 6x、+10'],
      'hj-eq-frac2': ['{x/2}|{x/3}|5 / ||', '{x/2}|{x/3}|5 / ||', '{x/2}|{x/3}|5 / 3x|2x|30', '{x/2}|{x/3}|5 / 3x|2x|30', '{x/2}|{x/3}|5 / 3x|2x|30 → x = 6'],
      'hj-quad-zero': ['x - 3|x + 5 / _|_ 間 0,0,× 0,1,= 0', 'x - 3|x + 5 / _|_ 間 0,0,× 0,1,= 0 囲み 0,0,0,0 下へ 0,0,0', 'x - 3|x + 5 / x = 3|_ 間 0,0,× 0,1,= 0 下へ 0,0,0', 'x - 3|x + 5 / x = 3|_ 間 0,0,× 0,1,= 0 囲み 0,1,0,1 下へ 0,0,0 1,1,0', 'x - 3|x + 5 / x = 3|x = -5 間 0,0,× 0,1,= 0 下へ 0,0,0 1,1,0'],
      'hj-quad-sqrt': ['点 ', '点 2.6 √7', '点 2.6 √7、-2.6 -√7', '点 2.6 √7、-2.6 -√7 矢印'],
      'hj-quad-common': ['たて _ よこ _|_ 中 x^2|-5x', 'たて x よこ x|-5 中 x^2|-5x', 'たて x よこ x|-5 中 x^2|-5x 横 = 0', 'たて x よこ x|-5囲み 上 x - 5 中 x^2|-5x 横 = 0', 'たて x よこ x|-5囲み 上 x - 5 中 x^2|-5x 横 = 0、x = 5'],
      'hj-quad-coef': ['(a|b|c) 3x^2|-5x|+2 / _|_|_', '(a|b|c) 3x^2|-5x|+2 / 3|_|_', '(a|b|c) 3x^2|-5x|+2 / 3|-5|_', '(a|b|c) 3x^2|-5x|+2 / 3|-5|2'],
      'hj-quad-disc': ['b^2|4ac / _|_ 間 0,0,-', '左 a = 2、b = -3、c = -1 b^2|4ac / _|_ 間 0,0,-', '左 a = 2、b = -3、c = -1 b^2|4ac / 9|_ 間 0,0,-', '左 a = 2、b = -3、c = -1 b^2|4ac / 9|-8 間 0,0,-', '左 a = 2、b = -3、c = -1 b^2|4ac / 9|-8 間 0,0,- 1,1,= 17'],
      'hj-quad-factor': ['たて _|_ よこ _|_ 中 x^2|_ / _|-12', 'たて x|-4 よこ x|+3 中 x^2|+3x / -4x|-12', 'たて x|-4 よこ x|+3 中 x^2|+3x / -4x|-12 横 = 0', 'たて x|-4囲み よこ x|+3 中 x^2|+3x / -4x|-12 横 = 0、x = 4', 'たて x|-4囲み よこ x|+3囲み 上 x = -3 中 x^2|+3x / -4x|-12 横 = 0、x = 4', 'たて x|-4囲み よこ x|+3囲み 上 x = -3 中 x^2|+3x / -4x|-12 横 = 0、x = 4'],
      'hj-quad-formula': ['-b|b^2 - 4ac|2a / _|_|_', '左 a = 1、b = 3、c = 1 -b|b^2 - 4ac|2a / _|_|_', '左 a = 1、b = 3、c = 1 -b|b^2 - 4ac|2a / _|5|_', '左 a = 1、b = 3、c = 1 -b|b^2 - 4ac|2a / -3|5|_', '左 a = 1、b = 3、c = 1 -b|b^2 - 4ac|2a / -3|5|2', '左 a = 1、b = 3、c = 1 -b|b^2 - 4ac|2a / -3|5|2 下 x = {-3 ± √5/2} 矢印012'],
      'hj-formula-solve': ['左 ひだり|みぎ S|_|_ / {1/2}ah|_|_', '左 ひだり|みぎ S|_|_ / {1/2}ah|_|_ 右へ 0,0,× 2 1,0,× 2', '左 ひだり|みぎ S|2S|_ / {1/2}ah|ah|_ 右へ 0,0,× 2 1,0,× 2', '左 ひだり|みぎ S|2S|{2S/a} / {1/2}ah|ah|h 右へ 0,0,× 2 1,0,× 2 0,1,÷ a 1,1,÷ a', '左 ひだり|みぎ S|2S|{2S/a} / {1/2}ah|ah|h 囲み 0,2,0,2 1,2,1,2 右へ 0,0,× 2 1,0,× 2 0,1,÷ a 1,1,÷ a'],
      'hj-sys-word': ['(みかん|りんご|あわせて) 左 こすう|だいきん _|_|_ / _|_|_', '(みかん|りんご|あわせて) 左 こすう|だいきん x|y|10 / _|_|_', '(みかん|りんご|あわせて) 左 こすう|だいきん x|y|10 / 50x|80y|620', '(みかん|りんご|あわせて) 左 こすう|だいきん x|y|10 / 50x|80y|620', '(みかん|りんご|あわせて) 左 こすう|だいきん 6|4|10 / 50x|80y|620', '(みかん|りんご|あわせて) 左 こすう|だいきん 6|4|10 / 300|320|620'] };
    ok(J(Object.keys(FIGS).sort()) === J(Object.keys(C.otehon).sort()), '図の案: 44個 全部');
    Object.keys(FIGS).forEach(function (id) { const got = O.stages(C.otehon[id], true).filter(s => !s.head && (s.k === 'q' || s.k === 'step')).map(s => NEW.test(id) ? say3(s.fig) : say(s.fig, id)); ok(J(got) === J(FIGS[id]), 'お手本 ' + id + ' の 図 ' + J(got)); });
    ok(Object.keys(C.otehon).every(id => { const f = (C.otehon[id].after || []).map(s => say(s.fig, id)); return J(f) === J((({ 'hj-letter-collect': ['3 → -5 → -2 -2x', 'bbbbby 6x'], 'hj-mono-mul': ['byy x^3', 'なし'], 'hj-minus-paren': ['3x|+4 / -3x|-4 → -3x - 4', 'なし'], 'hj-quad-sqrt': ['点 3 3、-3 -3 矢印', 'なし'], 'hj-quad-coef': ['(a|b|c) x^2|+4x|-3 / 1|4|-3', '(a|b|c) 2x^2|-7x|_ / 2|-7|0'] })[id] || ['なし', 'なし']).slice(0, f.length)) && (f.length >= 1 || id === 'hj-sys-check'); }), 'お手本: 答えの あとの 行の 図');
    if (T.fails() === n0) console.log('  種類の 数: ' + Object.keys(kinds).map(k => k + ' ' + kinds[k]).join('、'));
  }
};
