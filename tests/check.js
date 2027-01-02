/* ============================================================
 * tests/check.js — 自動テスト
 *   node tests/check.js            … courses/ の 全部の 大地(コース)
 *   node tests/check.js hj-kazu    … その 大地だけ(画面の 検査も。ほかの 大地の ファイルは 読まない)
 *   0. 止まらないこと(別プロセスで 型ごとに 20000 問・階ごとに 2000 回。時間切れなら 場所を報告)
 *   1. エンジンの判定・数式表示・図(SVG)・新しい入力(選ぶ/並べ替え/不等式/小数)・記録のことば・こわれたデータへの そなえ
 *   2. すべての問題の型(各 400 問): 正解・表示・誤答データ
 *   3. ダンジョン生成(1200 回 × 3 階)と 隠し通路
 *   4. コースのデータ(マップ・敵・ドット絵・称号・強さのバランス)
 * courses/ にある 大地を 順に 調べる。1つの 大地だけの 表と 検査は tests/courses/<コースID>.js に 書く(書き方は docs/new-course.md)。
 * ============================================================ */
'use strict';
const fs = require('fs'), path = require('path');
const M = require('../engine.js');
const LOAD = require('./load.js'), ONLY = process.argv[2] === '--fuzz' ? process.argv[4] : process.argv[2];      // ONLY: 1つの 大地だけの とき その ID
const LOADED = LOAD.load(ONLY), LIST = LOAD.listed();      // LIST: index.html の COURSES
/* 大地ごとの 表と 検査(tests/courses/<コースID>.js)。TABLE('pw') → { コースID: その 表 } */
const SPEC = {}; LOADED.forEach(id => { SPEC[id] = LOAD.spec(id); });
const TABLE = k => Object.fromEntries(LOADED.filter(id => SPEC[id][k]).map(id => [id, SPEC[id][k]])), isDraft = id => LIST.some(c => c.id === id && c.draft === true);
const U = M.util, D = M.dungeon, R = M.rules;
/* KaTeX(公式カードの 数式だけに 使う。katex/ フォルダ。ブラウザと 同じ ファイルを Node でも 読む) */
const KX = (function () { try { return require('../katex/katex.min.js'); } catch (e) { return null; } })();

/* 「止まらないこと」の確認は 別プロセスで 最初に行う(終わらないループがあっても、時間切れで 打ち切って 場所を報告できる) */
const { spawnSync } = require('child_process');
const FUZZ_TYPES = 20000, FUZZ_FLOORS = 2000;       // 型ごとの問題数、階ごとの生成回数
function runFuzz() {
  const post = m => fs.appendFileSync(process.argv[3], JSON.stringify(m) + '\n'), now = () => Number(process.hrtime.bigint()) / 1e6;
  const seeds = U.makeRng(20261114);
  Object.keys(M.courses).forEach(function (cid) {
    const C = M.courses[cid], refs = Object.keys(C.types);
    Object.keys(C.enemies).forEach(id => { const E = C.enemies[id]; E.types.concat(E.phase2 ? E.phase2.types : []).forEach(r => { if (typeof r !== 'string') refs.push(r); }); });
    refs.forEach(function (ref) {
      const label = cid + ' 型 ' + (typeof ref === 'string' ? ref : ref.type + JSON.stringify(ref.opt));
      post({ start: label });
      let max = 0, total = 0, errs = 0, bad = 0, first = '';
      for (let i = 0; i < FUZZ_TYPES; i++) {
        const seed = Math.floor(seeds.next() * 4294967296), t0 = now(); let q = null;
        try { q = M.buildQuestion(C, ref, U.makeRng(seed)); } catch (e) { errs++; first = first || 'seed ' + seed + ': ' + e.message; }
        const dt = now() - t0; total += dt; if (dt > max) max = dt;
        // 画面に出せる形か(図の組み立てを含むので 時間がかかる)は 10 問に 1 問 調べる。生成そのものは 全問 調べている
        if (q && i % 10 === 0) { const e = M.checkQuestion(q); if (e) { bad++; first = first || 'seed ' + seed + ': ' + e; } }
        if (!q && errs === 0) { bad++; first = first || 'seed ' + seed + ': 問題が 作られなかった'; }
      }
      post({ done: label, kind: 'type', n: FUZZ_TYPES, max: max, avg: total / FUZZ_TYPES, errs: errs, bad: bad, first: first });
    });
    Object.keys(C.dungeons).forEach(function (did) {
      const d = C.dungeons[did];
      for (let fl = 0; fl < d.floors.length; fl++) {
        const label = cid + ' ダンジョン ' + did + ' ' + (fl + 1) + '階';
        post({ start: label });
        let max = 0, total = 0, errs = 0, bad = 0, safe = 0, pmax = 0, first = '';
        for (let i = 0; i < FUZZ_FLOORS; i++) {
          const entry = Math.floor(seeds.next() * 2147483647), t0 = now(); let f = null;
          try { f = D.genFloor(D.floorSeed(entry, fl)); } catch (e) { errs++; first = first || 'seed ' + entry + ': ' + e.message; }
          const dt = now() - t0; total += dt; if (dt > max) max = dt;
          if (!f) continue;
          if (f.safe) safe++;
          const dist = D.bfs(f.grid, f.start);
          if (dist[f.exit.y][f.exit.x] <= 0 || f.chests.some(c => dist[c.y][c.x] <= 0)) { bad++; first = first || 'seed ' + entry + ': 階段か宝箱に 行けない'; }
          const t1 = now(), solid = (x, y) => D.isSolid(f.grid[y][x]);
          const r = M.path.find(f.w, f.h, solid, f.start, f.exit, (x, y) => f.grid[y][x] === D.T.NEXT), r2 = M.path.find(f.w, f.h, solid, f.start, { x: 0, y: 0 });
          pmax = Math.max(pmax, now() - t1);
          if (r.goal.x !== f.exit.x || r.goal.y !== f.exit.y || solid(r2.goal.x, r2.goal.y)) { bad++; first = first || 'seed ' + entry + ': 道探しが 階段に着かない'; }
        }
        post({ done: label, kind: 'floor', n: FUZZ_FLOORS, max: max, avg: total / FUZZ_FLOORS, errs: errs, bad: bad, safe: safe, pmax: pmax, first: first });
      }
    });
  });
  post({ end: true });
}
if (process.argv[2] === '--fuzz') { runFuzz(); return; }

let fails = 0, checks = 0;
const seen = {};
function ok(cond, msg) {
  checks++;
  if (cond) return true;
  fails++;
  const key = msg.replace(/\d+/g, '#');
  seen[key] = (seen[key] || 0) + 1;
  if (seen[key] <= 3) console.log('  ✗ ' + msg);
  return false;
}
function section(name) { console.log('\n■ ' + name); }
function tryDo(msg, fn) { try { return fn(); } catch (e) { ok(false, msg + ' → ' + e.message); return undefined; } }
const tool = cid => ({ M: M, C: M.courses[cid], cid: cid, ok: ok, section: section, tryDo: tryDo, fails: () => fails });      // tests/courses/ の 検査に わたす 道具

/* HTML が くずれていないか(タグの対応、マークアップ記号の残り) */
function htmlOk(html) {
  const stack = [], re = /<(\/?)([a-z]+)[^>]*?(\/?)>/g; let m;
  while ((m = re.exec(html))) {
    if (m[2] === 'br' || m[2] === 'path' || m[3] === '/') continue;
    if (m[1]) { if (stack.pop() !== m[2]) return 'タグの対応が おかしい'; } else stack.push(m[2]);
  }
  if (stack.length) return 'タグが 閉じていない';
  const text = html.replace(/<[^>]*>/g, '');
  if (/[{}^_□]/.test(text)) return 'マークアップの記号が 残っている: ' + text;
  if (/undefined|NaN|null|\[object/.test(text)) return '表示に undefined / NaN などが まじっている: ' + text;
  return null;
}
function renderOk(label, src, withBlanks) {
  if (typeof src !== 'string' || !src.length) return ok(false, label + ' が 空');
  const html = tryDo(label + ' の表示「' + src + '」', () => U.mathHTML(src, withBlanks === true));
  if (html === undefined) return false;
  const e = htmlOk(html);
  return ok(!e, label + '「' + src + '」: ' + e);
}
/* 図(SVG)が くずれていないか: タグの対応、NaN など、枠の外への はみ出し */
function figOk(svg) {
  if (typeof svg !== 'string') return '図が 作れない';
  const e = htmlOk(svg); if (e) return e;
  if (/NaN|Infinity/.test(svg)) return '図に 計算できない数がある';
  const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg); if (!vb) return 'viewBox がない';
  const W = +vb[1], H = +vb[2]; let bad = null;
  if (!(W === 300 && H >= 20 && H <= 320)) return '図の大きさが おかしい(' + W + '×' + H + ')';
  svg.replace(/ (x|x1|x2|cx|y|y1|y2|cy)="(-?[\d.]+)"/g, function (m, k, v) { const lim = /y/.test(k) ? H : W; if (+v < -1 || +v > lim + 1) bad = k + '=' + v; return m; });
  svg.replace(/ points="([^"]*)"/g, function (m, list) { list.split(' ').forEach(function (pr) { const q = pr.split(','); if (+q[0] < -1 || +q[0] > W + 1 || +q[1] < -1 || +q[1] > H + 1) bad = 'points ' + pr; }); return m; });
  return bad ? '図が 枠の外に はみ出している(' + bad + ')' : null;
}
/* 順列を すべて作る */
function perms(n) { const out = []; (function rec(rest, acc) { if (!rest.length) return out.push(acc); rest.forEach((x, i) => rec(rest.slice(0, i).concat(rest.slice(i + 1)), acc.concat([x]))); })(Array.from({ length: n }, (_, i) => i), []); return out; }
/* その答えを キーで打てるか */
function typeable(raw, keys) {
  if (raw === '*') return true;
  if (raw === '-') return true;
  if (raw === '+' || raw === '<' || raw === '>' || raw === 'α' || raw === 'β') return keys.indexOf(raw) >= 0;
  if (!/^[-0-9√π/.+±()]+$/.test(raw)) return false;
  const pf = /^\((.+)\)\/(.+)$/.exec(raw), parts = pf ? [pf[1], pf[2]] : raw.split('/');
  if (parts.length > 1 && keys.indexOf('分数') < 0) return false;
  if (raw.indexOf('√') >= 0 && keys.indexOf('√') < 0) return false;
  if (raw.indexOf('π') >= 0 && keys.indexOf('π') < 0) return false;
  if (raw.indexOf('.') >= 0 && keys.indexOf('.') < 0) return false;
  if (raw.indexOf('±') >= 0 && keys.indexOf('±') < 0) return false;
  const joined = /[+±]/.test(parts[0]) || parts[0].indexOf('-', 1) > 0;          // 2つの項を つないだ形
  if (joined && keys.indexOf('±') < 0 && keys.indexOf('+') < 0) return false;
  if (parts[0].indexOf('+') >= 0 && keys.indexOf('+') < 0) return false;
  return parts.every(p => p.length >= 1 && p.length <= 10);
}

/* お手本(コースの otehon)。形・表示・図と、例の 答えを、画面に 出る 文字だけから 計算し直して 調べる(整数どうしの 分数の 計算。コースの 中の 計算は 使わない) */
function otehonOk(C) {
  const O = M.otehon, J = JSON.stringify, own = (SPEC[C.id] || {}).otehon || {};      // own: 大地ごとの notValue・calc・env・isExample・seed・textToo・line・across(docs/new-course.md)
  /* 画面に 出る 式を 計算する({a/b}・√3・√{12}・3^2・2√3・小数・かっこ・+ - × ÷)。計算できない 文字が あれば エラー。-3^2 は -9 */
  const calc0 = function (x) {
    let i = 0; const S = String(x).replace(/ /g, ''), bad = () => { throw new Error('読めない 式 ' + x); };
    const add = () => { let v = mul(); while (S[i] === '+' || S[i] === '-') { const o = S[i++], w = mul(); v = o === '+' ? v + w : v - w; } return v; };
    const mul = () => { let v = una(); while (S[i] === '×' || S[i] === '÷') { const o = S[i++], w = una(); v = o === '×' ? v * w : v / w; } return v; };
    const una = () => { if (S[i] === '-') { i++; return -una(); } if (S[i] === '+') { i++; return una(); } let v = pow(); while (S[i] === '√') v *= pow(); return v; };
    const pow = () => { let v = atom(); if (S[i] === '^') { i++; let m; if (S[i] === '{') { m = /^\{(\d+)\}/.exec(S.slice(i)); } else m = /^(\d)/.exec(S.slice(i)); if (!m) bad(); i += m[0].length; v = Math.pow(v, +m[1]); } return v; };
    const atom = () => {
      if (S[i] === '(') { i++; const v = add(); if (S[i++] !== ')') bad(); return v; }
      if (S[i] === '{') { i++; const v = add(); if (S[i++] !== '/') bad(); const w = add(); if (S[i++] !== '}') bad(); return v / w; }
      if (S[i] === '√') { i++; const m = /^\{(\d+)\}|^(\d)/.exec(S.slice(i)); if (!m) bad(); i += m[0].length; return Math.sqrt(+(m[1] || m[2])); }
      const m = /^\d+(\.\d+)?/.exec(S.slice(i)); if (!m) bad(); i += m[0].length; return +m[0];
    };
    const v = add(); if (i !== S.length) bad(); return v;
  };
  /* ここで 読めない 式(文字式など)は、大地の otehon.calc が 値を 返せば それを 使う */
  const calc = function (x, env) { try { return calc0(x); } catch (e) { const v = own.calc ? own.calc(String(x), env) : null; if (typeof v === 'number' && isFinite(v)) return v; throw e; } };
  const same = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-9, can = (t, env) => { try { return calc(t, env); } catch (e) { return null; } };
  const nums = t => String(t).replace(/ cm$/, '').replace(/^\( (.+) , (.+) \)$/, '$1、$2').split(/、| と | : /).map(u => can(u.replace(/^(商|あまり|[a-d] =) /, '')));      // 「a = 3、b = 1」→ [3, 1]、「4 と 3」→ [4, 3]、「( -2 , 4 )」→ [-2, 4]、「3 : 5」→ [3, 5]
  /* 例と 同じ 問題か(画面の 文字だけで 見る。エンジンの M.otehon.isExample とは 別に 書く) */
  const byFig = D => !!(D.same && D.same.fig);      // 問題の 文が いつも 同じで、図だけが ちがう 型(same.fig)。例か どうかは 大地の otehon.isExample が 図を 見て 決める
  const isEx = (id, q, D) => byFig(D) ? own.isExample(id, q, D) : q.expr === D.q || (!q.expr && q.text.indexOf(D.q) === 0) || !!(own.isExample && own.isExample(id, q, D));
  ok(J(O.list(C)) === J(Object.keys(C.otehon)), 'お手本: どれも コースに ある 型 ' + Object.keys(C.otehon));
  O.list(C).forEach(function (id) {
    const D = C.otehon[id], at = 'お手本 ' + id + ': ', lines = D.steps.concat(D.after || []), q0 = M.buildQuestion(C, id, U.makeRng(1)), pick = !!(q0.choices || q0.order), ans = pick ? [] : nums(D.ans); ok(pick || ans.length && ans.every(v => v !== null), at + '答えが 読める ' + D.ans);      // pick: 選ぶ 型・ならべる 型。答えは 数で なく 選択肢の 文字(ならべる 型は、解き方の 行が 正しい 順)
    [D.title, D.q, D.ans, D.next].concat(D.think, lines.map(s => s.e), lines.map(s => s.t), (D.after || []).map(s => s.head)).forEach((t, i) => { renderOk(at + i, t); ok(U.countBlanks(t || '') === 0, at + '□ は 書かない ' + t); });
    ok(D.think.length >= 1 && D.think.length <= 3 && D.steps.length >= 2 && D.steps.length <= 5, at + '考え方は 1〜3、解き方は 2〜5 行');
    // 例は その型で 本当に 出る 問題で、出たときの 正解と お手本の 答えが 同じ
    let hit = null; const sd0 = (own.seed || {})[id]; for (let i = sd0 === undefined ? 0 : -1; i < 20000 && !hit; i++) { const q = M.buildQuestion(C, id, U.makeRng(i < 0 ? sd0 : i * 7919 + 11)); if (isEx(id, q, D)) hit = q; }
    let nb = 0; const full = hit && hit.form ? hit.form.replace(/□/g, () => hit.answers[nb++]) : '';      // 答えの 形に 正解を 入れた 文字(「□x + □」→「80x + 120」)
    ok(hit && (hit.order ? J(D.steps.map(s => s.e.replace(/\n/g, ''))) === J(hit.order) && D.ans === '上の 1 から ' + hit.order.length + ' の 順' : pick ? hit.choices.filter(c => c.ok).map(c => c.text).join() === D.ans : full === D.ans || hit.answers.length === ans.length && hit.answers.every((v, i) => same(calc(U.am(v)), ans[i]))), at + '例「' + D.q + '」が その型の 問題に ある・正解が 同じ ' + J(hit && (hit.answers || hit.choices)));
    if (ans.length === 1 && can(D.q) !== null && (own.notValue || []).indexOf(id) < 0) ok(same(calc(D.q), ans[0]), at + '例「' + D.q + '」を 計算すると 答え ' + D.ans);
    // 式: 「=」の ある 行は 両がわが 同じ。「あまり」は 確かめ算。「、」で ならべた 数は 整数の ならび。「a = 4」は 答え。「=」の ない 式は 途中の 数(計算できる こと)
    lines.forEach(function (s) {
      const am = /^(\d+) ÷ (\d+) = (\d+) あまり (\d+)$/.exec(s.e), at2 = at + '式「' + s.e + '」が 正しい';
      { const r = own.line ? own.line(id, D, s) : undefined; if (r !== undefined) return ok(r === true, at2 + '(大地の 検査)'); }      // 答えが 2つの 方程式など、下の 読み方で たりない 行
      if (am) return ok(+am[2] * +am[3] + +am[4] === +am[1] && +am[4] < +am[2], at2);
      if (/、/.test(s.e)) return ok(s.e.split('、').every((v, i, l) => /^\d+$/.test(v) && (!i || +v > +l[i - 1])), at2);
      if (/^a = /.test(s.e)) return ok(s.e === 'a = ' + D.ans, at2);
      const env = own.env ? own.env(id, D, s) : undefined, p = s.e.split(' = ').map(t => can(t, env)); ok(p.every(v => same(v, p[0])), at2 + ' ' + J(p));
    });
    if (!pick) { const e = D.steps[D.steps.length - 1].e, l = e.split(' = ').pop() + ((own.unit || {})[id] || ''); ok(l === D.ans.replace(/ cm$/, '') || (ans.length === 1 && same(can(l), ans[0])) || ans.every(v => e.replace(/ /g, '').indexOf(String(v)) >= 0) || ((own.across || []).indexOf(id) >= 0 && ans.every(v => D.steps.some(t => { const u = t.e.split(' = ').pop(); return u === String(v) || same(can(u), v); }))), at + 'さいごの 行で 答えが 出る ' + e); }
    // 図: かける・枠の 中・書いた 数と ぬった 数が 同じ
    O.stages(D, false).forEach(function (s, k) {
      if (!s.fig) return; const e = figOk(tryDo(at + k + ' の図', () => M.figure.svg(s.fig))); ok(!e, at + k + ' の図: ' + e);
      const f = s.fig; if (f.type === 'dots' && f.label) ok(f.fill === +f.label && f.n % f.group === 0, at + k + ': 丸の 数と ' + f.label);
      if (f.type === 'grid') { ok(f.rows.length === 2 && f.rows.every(q => q.length === f.cols), at + k + ': 表の 列の 数'); [].concat(...(f.box || []).map(q => [[q[0], q[1]], [q[2], q[3]]]), (f.x || []), Object.keys(f.fill || {}).map(q => q.split(',').map(Number))).forEach(q => ok(q[0] < 2 && q[1] < f.cols, at + k + ': 表の 外を 指して いない')); (f.go || []).forEach(q => { const a = can(f.rows[q[0]][q[1]]), to = f.rows[q[0]][q[1] + 1], b = can(to), m = /^([×÷]) (\d+|[a-z])$/.exec(q[2]), by = m && can(m[2]); ok(a !== null && (m && to === '' || b !== null && (m ? same(m[1] === '×' ? a * by : a / by, b) : !q[2] || same(b - a, calc(q[2])))), at + k + ': 矢印の 前と 後ろ ' + J(q)); }); }
      if (f.type === 'line') { (f.go || []).forEach(q => ok(q[1] - q[0] === calc(q[2]) && Math.abs(q[0]) <= 6 && Math.abs(q[1]) <= 6, at + k + ': 数直線の 矢印 ' + J(q))); if (f.go) ok(f.go[0][0] === f.from && (f.to === undefined || f.go[f.go.length - 1][1] === f.to) && f.go.every((q, i) => !i || q[0] === f.go[i - 1][1]), at + k + ': 矢印が つながる'); if (f.mark !== undefined) ok(f.mark === f.to, at + k + ': 大きい 目もりは 止まった 所'); (f.pts || []).forEach(q => ok(Math.abs(q[0] - calc(q[1])) < 0.06 && Math.abs(q[0]) <= 6, at + k + ': 数直線の 点の 所 ' + J(q))); }
      if (f.type === 'tiles') ok(f.left.every((t, i) => +t === 4 * (f.left.length === 1 ? f.ny : i + 1)) && f.bottom.every((t, i) => +t === 6 * (f.bottom.length === 1 ? f.nx : i + 1)) && (!f.box || 4 * f.ny === 6 * f.nx), at + k + ': 板の 長さ');
      if (f.type === 'square') { const ar = f.cell ? f.n * f.n * +f.cell : f.area && +f.area, l = f.side.split(' = '); ok(l.every(t => same(calc(t) * calc(t), ar)) && (!f.parts || f.parts.length === f.n), at + k + ': 正方形の 面積と 1辺 ' + f.side); }
      if (f.type !== 'bars') return;
      f.bars.forEach(function (b) {
        const all = b.g.join(''); ok(b.g.every(r => r.length === b.g[0].length) && [].concat(b.x || [], b.add || []).every(i => i < b.g[0].length), at + k + ': マスの 数が そろう');
        const fr = /^\{(\d+)\/(\d+)\}$/.exec(b.label || ''), c1 = c => all.split(c).length - 1, one = b.at === undefined ? all.length : 0;
        if (b.box) ok(!/\./.test(b.g[0].slice(b.box[0], b.box[1])), at + k + ': 囲んだ マスは ぬって ある');
        (b.boxes || []).forEach(q => ok(q[0] < q[1] && q[1] <= b.g[0].length && (q[2] || 0) < b.g.length, at + k + ': 囲みが マスの 中'));
        if (fr && one) ok(+fr[2] === one && (b.box ? [b.box[1] - b.box[0]] : [c1('b') + c1('y') + c1('l'), c1('b'), c1('y')]).indexOf(+fr[1]) >= 0, at + k + ': 図の マスと 書いた 数 ' + b.label);
        else if (fr) ok(same(calc(b.label), b.g[b.at].length / all.length), at + k + ': 図の ' + b.label);
      });
    });
    const S0 = O.stages(D, false), S1 = O.stages(D, true); ok(S0[0].k === 'think' && S0[1].k === 'q' && S0[S0.length - 1].k === 'next' && J(S1) === J(S0.slice(0, -1)) && S0[1 + D.steps.length + 1].k === 'ans', at + '順番 ' + S0.map(s => s.k));
    // 練習: 同じ 型で、例とも 本番とも ちがう 問題
    const R1 = U.makeRng(id.length * 31 + 7), sd = () => Math.floor(R1.next() * 4294967296);
    for (let i = 0; i < 300; i++) { const q = M.buildQuestion(C, id, U.makeRng(i * 13 + 1)), p = O.practice(C, id, q, sd); ok(p && p.type === id && p.practice === true && !isEx(id, p, D) && (byFig(D) ? J(p.fig) !== J(q.fig) || p.text !== q.text : p.text.indexOf(D.q) !== 0) && (byFig(D) || (p.expr || p.text) !== (q.expr || q.text) || ((own.textToo || []).indexOf(id) >= 0 && p.text !== q.text)) && !M.checkQuestion(p), at + '練習の 問題 ' + (p && p.expr) + ' / 本番 ' + q.expr); }
    // エンジンの isExample が 正しい(例は 見つけ、ほかは まちがえない)
    if (hit) ok(O.isExample(D, hit), at + 'エンジンが 例と 同じ 問題に 気づく');
    for (let i = 0; i < 2000; i++) { const q = M.buildQuestion(C, id, U.makeRng(i * 4021 + 5)); ok(O.isExample(D, q) === isEx(id, q, D), at + 'エンジンの 見分け方 ' + (q.expr || q.text)); }
  });
}

/* ---------- 0. 止まらないこと・時間がかかりすぎないこと(最初に行う) ---------- */
section('止まらないこと・時間がかかりすぎないこと(型ごとに ' + FUZZ_TYPES + ' 問、階ごとに ' + FUZZ_FLOORS + ' 回)');
(function () {
  const LIMIT = parseInt(process.env.MATHRPG_FUZZ_LIMIT || '120000', 10), SLOW_MS = 250, AVG_MS = 2;     // 全体で 120秒 かかったら 打ち切り。1回 250ms、平均 2ms を こえたら 失敗
  const tmp = path.join(require('os').tmpdir(), 'mathrpg-fuzz-' + process.pid + '.jsonl');   // 結果は 一時ファイルで 受け取る
  fs.writeFileSync(tmp, '');
  const res = spawnSync(process.execPath, [__filename, '--fuzz', tmp].concat(ONLY || []), { stdio: 'ignore', timeout: LIMIT });
  const out = fs.readFileSync(tmp, 'utf8'); try { fs.unlinkSync(tmp); } catch (e) { /* 消せなくても よい */ }
  let current = '(開始前)', ended = false, nType = 0, nFloor = 0, slowT = null, slowF = null, pmax = 0, safe = 0;
  out.split('\n').forEach(function (line) {
    let m; try { m = JSON.parse(line); } catch (e) { return; }
    if (m.start) { current = m.start; return; }
    if (m.end) { ended = true; return; }
    ok(m.errs === 0, m.done + ': 例外が出た(' + m.errs + ' 回) ' + m.first);
    ok(m.bad === 0, m.done + ': こわれた結果(' + m.bad + ' 回) ' + m.first);
    ok(m.max < SLOW_MS, m.done + ': 1回に ' + m.max.toFixed(1) + 'ms かかった');
    ok(m.avg < AVG_MS, m.done + ': 平均 ' + m.avg.toFixed(3) + 'ms');
    if (m.kind === 'type') { nType++; if (!slowT || m.max > slowT.max) slowT = m; }
    else {
      nFloor++; safe += m.safe; pmax = Math.max(pmax, m.pmax);
      ok(m.safe <= m.n / 100, m.done + ': 安全な階への 作り直しが 多すぎる(' + m.safe + ')'); ok(m.pmax < SLOW_MS, m.done + ': 道探しに ' + m.pmax.toFixed(1) + 'ms');
      if (!slowF || m.max > slowF.max) slowF = m;
    }
  });
  if (slowT) console.log('  型 ' + nType + ' 種類 × ' + FUZZ_TYPES + ' 問: いちばん遅い 1問 ' + slowT.max.toFixed(2) + 'ms(' + slowT.done + '、平均 ' + slowT.avg.toFixed(4) + 'ms)');
  if (slowF) console.log('  階 ' + nFloor + ' 個 × ' + FUZZ_FLOORS + ' 回: いちばん遅い 生成 ' + slowF.max.toFixed(2) + 'ms(' + slowF.done + '、平均 ' + slowF.avg.toFixed(4) + 'ms)、道探し 最大 ' + pmax.toFixed(2) + 'ms、安全な階への作り直し ' + safe + ' 回');
  if (!ended) {
    const why = res.error && res.error.code === 'ETIMEDOUT' ? LIMIT / 1000 + '秒たっても 終わらない(終わらないループの うたがい)' : 'とちゅうで 止まった(終了コード ' + res.status + ')';
    ok(false, why + ' → 止まった場所: ' + current);
    console.log('\n✗ 止まる場所があるため、ほかの検査は 行いません(' + current + ' を 先に直してください)');
    process.exit(1);
  }
})();

/* ---------- 1. エンジン ---------- */
section('エンジン: 答えの判定');
(function () {
  const q = { answers: ['√3/2'] };
  ok(U.judge(q, ['√3/2']).result === 'correct', '√3/2 は正解');
  ok(U.judge(q, ['2√3/4']).result === 'unsimplified', '2√3/4 は「約分しよう」');
  ok(U.judge(q, ['3/2√3']).result === 'unsimplified', '3/2√3 は 有理化すると まだ 約分できるので「直そう」');
  ok(U.judge(q, ['√12/4']).result === 'unsimplified', '√12/4 は「簡単にしよう」');
  ok(U.judge(q, ['1/2']).result === 'wrong', '1/2 は不正解');
  ok(U.judge(q, ['√']).result === 'invalid', '√ だけは 書き方の誤り');
  ok(U.judge({ answers: ['-√3/3'] }, ['-1/√3']).result === 'correct', '-1/√3 は 正解(2026-12-24 先生の決定。前は 有理化を 促していた)');
  /* 有理化していない形も 正解(全コース)。約分・√ の中の 整理が まだの形は 入れ直し、値が ちがえば 不正解 */
  const J1 = (a, x) => U.judge({ answers: [a] }, [x]).result;
  [['√3/3', '1/√3'], ['√2/2', '1/√2'], ['-√2/2', '-1/√2'], ['2√5/5', '2/√5'], ['-2√5/5', '-2/√5'], ['√6/3', '√2/√3'], ['√2/4', '1/2√2'], ['3√2/2', '3/√2'], ['40√6/3', '40√2/√3'], ['±√3/3', '±1/√3']].forEach(p => {
    ok(J1(p[0], p[1]) === 'correct', p[1] + ' は ' + p[0] + ' と 同じく 正解'); ok(J1(p[0], p[0]) === 'correct', p[0] + ' は 今までどおり 正解');
    if (p[0][0] !== '±') ok(J1(p[0], p[1][0] === '-' ? p[1].slice(1) : '-' + p[1]) === 'wrong', p[1] + ' の 符号ちがいは 不正解');
  });
  [['1/2', '2/4'], ['2√2', '√8'], ['√2/4', '1/√8'], ['√2', '2/√2'], ['√3', '3/√3'], ['√3/3', '√2/√6'], ['√2', '√6/√3'], ['√3/3', '2/2√3'], ['1/2', '1/√4'], ['√3/3', '3/√27'], ['√3/3', '3√3/9']].forEach(p => ok(J1(p[0], p[1]) === 'unsimplified', p[1] + ' は 入れ直し(' + J1(p[0], p[1]) + ')'));
  [['√3/3', '1/√2'], ['√3/3', '√3'], ['√3/3', '-1/√3'], ['√2/2', '1/2'], ['√2/2', '1/√3'], ['2√5/5', '1/√5'], ['2√5/5', '√5/2'], ['√6/3', '√3/√2']].forEach(p => ok(J1(p[0], p[1]) === 'wrong', p[1] + ' は ' + p[0] + ' の 不正解'));
  ok(U.judge({ answers: ['√5/5', '-2√5/5'] }, ['1/√5', '-2/√5']).result === 'correct' && U.judge({ answers: ['√5/5', '-2√5/5'] }, ['1/√5', '-2√5/5']).result === 'correct', '2つ 答える: 有理化していない形・まぜた形');
  ok(U.judge({ answers: ['√5/5', '1/2'] }, ['1/√5', '2/4']).result === 'unsimplified' && U.judge({ answers: ['√5/5', '1/2'] }, ['1/√5', '1/3']).result === 'wrong', '2つ 答える: 片方が 約分前なら 入れ直し、ちがえば 不正解');
  ok(U.judge({ answers: ['√3/3', '√2/2'], unordered: [[0, 1]] }, ['1/√2', '1/√3']).result === 'correct', '順不同でも 有理化していない形は 正解');
  ok(U.judge({ answers: ['√3/3'], accept: v => Math.abs(v[0] * v[0] - 1 / 3) < 1e-9 }, ['-1/√3']).result === 'correct', 'accept の 問題でも 正解');
  ok(M.judgeAny({ input: 'ineq', sol: { kind: 'between', eq: true, a: '-√2/2', b: '√3/3' }, mistakes: [] }, { kind: 'between', eq: true, raws: ['-1/√2', '1/√3'] }).result === 'correct', '不等式の 境界でも 正解');
  /* 有理化が いる所(ボス戦。judge の 3つ目が true)。1/√2・1/√3 は どこでも 正解。約分・√ の中を 先に 言う */
  const J2 = (a, x) => { const r = U.judge({ answers: [].concat(a) }, [].concat(x), true); return r.result === 'unsimplified' ? (r.rat ? 'rat' : 'red') + r.index : r.result; };
  [['√3/3', '1/√3'], ['-√3/3', '-1/√3'], ['√2/2', '1/√2'], ['-√2/2', '-1/√2'], ['±√3/3', '±1/√3'], ['√3/3', '√3/3'], ['2√5/5', '2√5/5'], ['1/2', '1/2']].forEach(p => ok(J2(p[0], p[1]) === 'correct', '有理化が いる所でも ' + p[1] + ' は 正解'));
  [['2√5/5', '2/√5'], ['-2√5/5', '-2/√5'], ['√5/5', '1/√5'], ['√6/3', '√2/√3'], ['√2/4', '1/2√2'], ['3√2/2', '3/√2'], ['2√3/3', '2/√3'], ['±√6/3', '±√2/√3']].forEach(p => ok(J2(p[0], p[1]) === 'rat0', '有理化が いる所: ' + p[1] + ' は 有理化の 入れ直し(' + J2(p[0], p[1]) + ')'));
  [['1/2', '2/4'], ['2√2', '√8'], ['√2', '2/√2'], ['√3', '3/√3'], ['√2', '√6/√3'], ['√3/3', '2/2√3'], ['√2/4', '1/√8'], ['2√5/5', '4/2√5'], ['√3/3', '3/√27']].forEach(p => ok(J2(p[0], p[1]) === 'red0', '有理化が いる所: ' + p[1] + ' は 約分・√ の中を 先に 言う(' + J2(p[0], p[1]) + ')'));
  [['2√5/5', '1/√5'], ['2√5/5', '-2/√5'], ['√3/3', '1/√2']].forEach(p => ok(J2(p[0], p[1]) === 'wrong', '有理化が いる所: ' + p[1] + ' は 不正解'));
  ok(J2(['√5/5', '1/2'], ['1/√5', '1/2']) === 'rat0' && J2(['√5/5', '2√5/5'], ['√5/5', '2/√5']) === 'rat1' && J2(['√5/5', '1/2'], ['1/√5', '2/4']) === 'red1' && J2(['√3/3', '2√5/5'], ['1/√3', '2/√5']) === 'rat1' && J2(['√5/5', '1/2'], ['1/√5', '1/3']) === 'wrong', '2つ 答える: 直す 空欄の 番号と、言う 順');
  ok(J1('±√2/2', '(±√2)/2') === 'correct' && J2('±√2/2', '(±1)/√2') === 'correct' && J2('±2√3/3', '(±2)/√3') === 'rat0' && J2('±√2/2', '(±2)/√8') === 'red0' && J1('±√2/2', '(±√3)/2') === 'wrong', '± の 分数を 画面の キーで 入れた 形(分子に ±)');
  const q3 = { answers: ['2√5/5'], accept: v => Math.abs(v[0] * v[0] - 4 / 5) < 1e-9 }, q4 = { input: 'ineq', sol: { kind: 'between', eq: true, a: '-√3/3', b: '2√5/5' }, mistakes: [] };
  ok(U.judge(q3, ['-2/√5'], true).rat === true && U.judge(q3, ['-2/√5']).result === 'correct', 'accept の 問題も 場所で ちがう');
  const r4 = M.judgeAny(q4, { kind: 'between', eq: true, raws: ['-1/√3', '2/√5'] }, true); ok(r4.rat === true && r4.index === 1 && M.judgeAny(q4, { kind: 'between', eq: true, raws: ['-1/√3', '2/√5'] }).result === 'correct', '不等式の 境界も 場所で ちがう');
  /* 有理化が いる所の 表示: 有理化した形が 最後。どこでも 正解の 1/√2 は そのまま。√ の ない「(= …)」は さわらない */
  ok(U.ratLast('sin A = {2/√5}(= {2√5/5}), cos A = -{1/2√2}(= -{√2/4})') === 'sin A = {2/√5} = {2√5/5}, cos A = -{1/2√2} = -{√2/4}' && U.ratLast('-{1/√2}(= -{√2/2})、∠BAC(= 180° - 60°)') === '-{1/√2}(= -{√2/2})、∠BAC(= 180° - 60°)', 'ratLast');
  /* 分数の 前の マイナスと かっこは 改行で 切れない */
  const mh = U.mathHTML('A = -{1/√2}(= -{√2/2})、B'); ok(mh.split('white-space:nowrap').length === 3 && /nowrap">−<span class="mf">/.test(mh) && /nowrap">\(= −<span class="mf">.*<\/span>\)<\/span>、(?:<\/span>)*B$/.test(mh), 'マイナスの あとで 改行しない');
  ok(U.mathHTML('3 - {1/2}').indexOf('nowrap') < 0 && U.mathHTML('(-√3, 1)').replace(/<[^>]*>/g, '') === '(−3, 1)' && U.mathHTML('a(= {1/2})b').replace(/<[^>]*>/g, '') === 'a(= 12)b', '引き算は そのまま・文字は 消えない');
  /* 長い 式の 折り返し(2026-12-27): 「= …」「+ …」の まとまりを span.fe で 作る。画面での 切れ目は tests/wrap.js */
  { const fe = t => U.mathHTML(t).replace(/<\/?bw>/g, '').replace(/<span class="fe">/g, '[').replace(/<\/span>/g, ']').replace(/<sup>(.*?)<\/sup>/g, '^$1'), eq = (t, w) => ok(fe(t) === w, '折り返しの まとまり ' + t + ' → ' + fe(t));
    eq('(x - 1)^2 - (x + 3) = ax + b', '[[(x [− 1)^2]] [[− (x] [+ 3)]]] [[= ax] [+ b]]'); eq('x + 5', '[x [+ 5]]'); eq('答えは x = 3、y = 2', '答えは [x [= 3、]][y [= 2]]'); eq('5 × 2 = 10', '[5 [× 2]] [= 10]');
    ['x', '+ は − に 変わる', '前の − は', '(-√3, 1)', 'a = 3\nb'].forEach(t => ok(U.mathHTML(t).replace(/<br>/g, '\n').replace(/<[^>]*>/g, '') === t.replace(/-/g, '−').replace('√3', '3'), '文字は 変わらない ' + t)); ok(U.mathHTML('前の - は').indexOf('class="fe"') > 0 && U.mathHTML('x と y').indexOf('fe') < 0, '記号と つぎの 言葉も はなさない');
    /* 文の 折り返し(2026-12-27): 文節と 座標の まとまりを <bw> で 作る。画面での 切れ目は tests/wrap.js */
    const bw = t => U.mathHTML(t).replace(/<bw>/g, '[').replace(/<\/bw>/g, ']').replace(/<[^>]*>/g, ''), eb = (t, w) => ok(bw(t) === w, '文節の まとまり ' + t + ' → ' + bw(t));
    eb('点は ( -1 , 5 )。x^2 の 値を 求めよ。', '[点は] [( −1 , 5 )。]x2 [の] [値を] [求めよ。]'); eb('2点 (-1, 1)、(1, 5) を', '[2点] [(−1, 1)、][(1, 5)] [を]'); eb('( {1/2} , 3 ) なら', '[( 12 , 3 )] [なら]'); eb('「7400円。」と 書く', '[「7400円。」][と] [書く]'); eb('x = 3', 'x = 3'); eb('求めよ', '求めよ');
    ok(M.otehon.html('点 ( 4 , -2 ) は').indexOf('( 4 , −2 )') > 0 && M.otehon.chunks('点 (1, 5) は').join('|') === '点| |(1, 5)| |は', 'お手本でも 座標は 1つの まとまり');
    ok(U.exprHTML('x + y = 7、x - y = 1').indexOf('class="fe"') < 0 && U.exprHTML('S = {1/2}ah、h = k × {S/a}').indexOf('class="fe"') < 0, '連立方程式と → の 2行の 式は 今の まま'); }
  ok(U.fillForm('a = □, b = □', ['√2/2', '3'], ['{1/√2}(= {√2/2})', null]) === 'a = {1/√2}(= {√2/2}), b = 3', 'answerShow は 表示だけを 変える');
  ok(U.judge({ answers: ['5π/6'] }, ['5π/6']).result === 'correct', '5π/6');
  ok(U.judge({ answers: ['5π/6'] }, ['10π/12']).result === 'unsimplified', '10π/12');
  ok(U.judge({ answers: ['0'] }, ['0']).result === 'correct', '0');
  ok(U.judge({ answers: ['0'] }, ['-0']).result === 'unsimplified', '-0');
  ok(U.judge({ answers: ['2'] }, ['4/2']).result === 'unsimplified', '4/2');
  ok(U.judge({ answers: ['6', '+', '2', '4'], unordered: [[0, 2]] }, ['2', '+', '6', '4']).result === 'correct', '順不同の正解');
  ok(U.judge({ answers: ['6', '-', '2', '4'], unordered: [] }, ['2', '-', '6', '4']).result === 'wrong', '引き算は順不同にしない');
  ok(U.judge({ answers: ['<', '-2'] }, ['<', '-2']).result === 'correct', '不等号つきの答え');
  ok(U.judge({ answers: ['<', '-2'] }, ['>', '-2']).result === 'wrong', '不等号の向きちがい');
  const j = U.judge({ answers: ['1/8'], mistakes: [{ answers: ['-8'], tag: 't', msg: 'm' }] }, ['-8']);
  ok(j.result === 'wrong' && j.mistake && j.mistake.tag === 't', 'よくある誤答を 見分ける');
  ok(!U.judge({ answers: ['1/8'], mistakes: [{ answers: ['-8'], tag: 't', msg: 'm' }] }, ['7']).mistake, '当てはまらない誤答は 診断なし');
  ok(U.fracStr(-6, 4) === '-3/2' && U.fracStr(4, 2) === '2' && U.fracStr(3, -6) === '-1/2', 'fracStr');
  ok(U.piStr(5, 6) === '5π/6' && U.piStr(2, 2) === 'π' && U.piStr(0, 3) === '0' && U.piStr(-3, 12) === '-π/4' && U.piStr(24, 12) === '2π', 'piStr');
  ok(Math.abs(U.parseValue('-2√3/3').num + 2 * Math.sqrt(3) / 3) < 1e-12, 'parseValue の数値');
})();
section('エンジン: 数式の表示');
(function () {
  ['sin 75° = {√6 + √2/4}', '2^{-3} = {1/8}', '8^{{2/3}}', '8^{-{2/3}}', '[3]√{27} = 3', 'log_2 8', 'log_{{1/2}} (x - 1) > -2', '□ sin(θ □ □)', '{√□ □ √□/□}', 'a\nb', '0 ≦ θ < 2π']
    .forEach(s => renderOk('見本', s, true));
  ok(U.mathHTML('□ に入る数').indexOf('class="blank"') < 0 && U.mathHTML('□ に入る数').indexOf('□') >= 0, '問題文の □ は 空欄にせず ただの文字で出す');
  ok(U.mathHTML('{1/2}').indexOf('class="mf"') >= 0, '分数は 縦に組む');
  ok(U.mathHTML('2^3').indexOf('<sup>3</sup>') >= 0, '指数は 上付き');
  ok(U.mathHTML('√3').indexOf('class="mr"') >= 0 && U.mathHTML('√3').indexOf('<svg') >= 0, '√ は 根号を描く');
  ok(U.mathHTML('[3]√8').indexOf('class="mi"') >= 0, '累乗根の 左肩の数');
  ok(U.mathHTML('-1').indexOf('−1') >= 0, '- は − で表示');
  ok(U.countBlanks('□ sin(θ □ □)') === 3 && (U.mathHTML('□ sin(θ □ □)', true).match(/class="blank"/g) || []).length === 3, '空欄の数');
  ok(U.fillForm('□ sin(θ □ □)', ['2', '-', 'π/6']) === '2 sin(θ - {π/6})', '答えを 式に はめる');
  let threw = false; try { U.mathHTML('{1/2'); } catch (e) { threw = true; } ok(threw, '} の不足は エラーにする');
})();

section('エンジン: 小数・選ぶ・並べ替え・不等式の答え');
(function () {
  ok(U.judge({ answers: ['7.5'] }, ['7.5']).result === 'correct' && U.judge({ answers: ['-0.87'] }, ['-0.87']).result === 'correct', '小数の答え');
  ok(U.judge({ answers: ['7.5'] }, ['7.50']).result === 'correct' && U.judge({ answers: ['7.5'] }, ['7.6']).result === 'wrong', '7.50 は 7.5 と同じ、7.6 は ちがう');
  ok(U.judge({ answers: ['0.5'] }, ['1/2']).result === 'correct' && U.judge({ answers: ['3'] }, ['3.0']).result === 'correct', '0.5 と 1/2、3 と 3.0 は 同じ値');
  ['3.', '.5', '1.5/2', '1/2.5', '1.5√2', '1.5π', '1.2.3'].forEach(r => ok(U.parseValue(r) === null, r + ' は 書き方の誤り'));
  ok(Math.abs(U.parseValue('-12.75').num + 12.75) < 1e-12, '小数の数値');
  // 選ぶ
  const qc = { input: 'choice', choice: [{ text: 'a', ok: false, tag: 't1', msg: 'm1' }, { text: 'b', ok: true }, { text: 'c', ok: false }] };
  ok(M.judgeAny(qc, [1]).result === 'correct' && M.judgeAny(qc, [0]).mistake.tag === 't1' && M.judgeAny(qc, [2]).result === 'wrong' && !M.judgeAny(qc, [2]).mistake, '選ぶ: 正解・診断つきの誤答・診断なしの誤答');
  ok(M.judgeAny(qc, [0, 1]).result === 'wrong' && M.judgeAny(qc, []).result === 'wrong', '選ぶ: 2つ選ぶ・何も選ばないは 不正解');
  const qm = { input: 'choice', multi: true, choice: [{ text: 'a', ok: true }, { text: 'b', ok: false }, { text: 'c', ok: true }] };
  ok(M.judgeAny(qm, [2, 0]).result === 'correct' && M.judgeAny(qm, [0]).mistake.tag === 'choice-missing' && M.judgeAny(qm, [0, 1, 2]).result === 'wrong', 'すべて選ぶ: 順番は問わない・足りない・多すぎる');
  // 並べ替え
  const qo = { input: 'order', order: ['p', 'q', 'r'], orderShow: [2, 0, 1], mistakes: [{ order: [0, 2, 1], tag: 'o', msg: 'm' }] };
  ok(M.judgeAny(qo, [0, 1, 2]).result === 'correct' && M.judgeAny(qo, [0, 2, 1]).mistake.tag === 'o' && M.judgeAny(qo, [1, 0, 2]).result === 'wrong' && M.judgeAny(qo, [0, 1]).result === 'wrong', '並べ替えの判定');
  ok(M.answerText(qo) === 'イ → ウ → ア', '並べ替えの正解の表示(' + M.answerText(qo) + ')');
  // 不等式
  const S = (kind, eq, a, b) => ({ input: 'ineq', sol: { kind: kind, eq: eq, a: a, b: b } }), I = (kind, eq, raws) => ({ kind: kind, eq: eq, raws: raws });
  ok(M.judgeAny(S('outside', false, '1', '3'), I('outside', false, ['1', '3'])).result === 'correct', 'x<1, 3<x');
  ok(M.judgeAny(S('outside', false, '1', '3'), I('outside', true, ['1', '3'])).result === 'wrong', '等号の有無が ちがえば 不正解');
  ok(M.judgeAny(S('outside', false, '1', '3'), I('between', false, ['1', '3'])).result === 'wrong', '内側と外側が 逆なら 不正解');
  ok(M.judgeAny(S('outside', false, '1', '3'), I('outside', false, ['3', '1'])).result === 'wrong', '値の順が 逆なら 不正解');
  ok(M.judgeAny(S('between', true, '-1/2', '√3'), I('between', true, ['-1/2', '√3'])).result === 'correct', '分数・根号の入った範囲');
  ok(M.judgeAny(S('between', true, '-1/2', '3'), I('between', true, ['-2/4', '3'])).result === 'unsimplified', '約分していない範囲は 入れ直し');
  ok(M.judgeAny(S('all'), I('all', false, [])).result === 'correct' && M.judgeAny(S('all'), I('none', false, [])).result === 'wrong', 'すべての実数 / 解なし');
  ok(M.judgeAny(S('except', false, '2'), I('except', false, ['2'])).result === 'correct' && M.judgeAny(S('except', false, '2'), I('outside', false, ['2', '2'])).result === 'correct', '2 以外のすべての実数 = x<2, 2<x');
  ok(M.judgeAny(S('point', false, '2'), I('point', true, ['2'])).result === 'correct' && M.judgeAny(S('point', false, '2'), I('between', true, ['2', '2'])).result === 'correct', 'x=2 = 2≦x≦2');
  ok(M.judgeAny(S('gt', true, '1/3'), I('gt', true, ['1/3'])).result === 'correct' && M.judgeAny(S('gt', true, '1/3'), I('lt', true, ['1/3'])).result === 'wrong', 'm≧1/3 と 向きちがい');
  ok(M.judgeAny(S('lt', false, '1'), I('lt', false, ['√'])).result === 'invalid', '書きかけは 書き方の誤り');
  const qi = Object.assign(S('outside', false, '1', '3'), { mistakes: [{ sol: { kind: 'between', a: '1', b: '3' }, tag: 'io', msg: 'm' }, { sol: { kind: 'all' }, tag: 'al', msg: 'm' }] });
  ok(M.judgeAny(qi, I('between', true, ['1', '3'])).mistake.tag === 'io' && M.judgeAny(qi, I('all', false, [])).mistake.tag === 'al' && !M.judgeAny(qi, I('between', false, ['0', '3'])).mistake, '不等式の よくある誤答');
  ok(M.sol.markup({ kind: 'outside', a: '1', b: '3' }) === 'x < 1, 3 < x' && M.sol.markup({ kind: 'between', eq: true, a: '-1/2', b: '3' }, 'm') === '-{1/2} ≦ m ≦ 3' && M.sol.markup({ kind: 'none' }) === '解なし', '不等式の表示');
  ok(M.sol.contains({ kind: 'outside', eq: true, a: '1', b: '3' }, 1) && !M.sol.contains({ kind: 'outside', a: '1', b: '3' }, 1) && M.sol.contains({ kind: 'except', a: '2' }, 5) && !M.sol.contains({ kind: 'except', a: '2' }, 2), '範囲に入るかどうか');
  // 問題にしたときの 並べ替え(毎回 変わる・種が同じなら同じ)
  const fake = { types: {
    c: { gen: () => ({ text: 't', choices: ['正解', '誤答1', '誤答2', '誤答3'], hint: 'h', explain: ['a', 'b'] }) },
    o: { gen: () => ({ text: 't', order: ['1つ目', '2つ目', '3つ目'], hint: 'h', explain: ['a', 'b'] }) },
    i: { gen: () => ({ text: 't', sol: { kind: 'between', a: '1', b: '3' }, hint: 'h', explain: ['a', 'b'] }) },
    badC: { gen: () => ({ text: 't', choices: ['同じ', '同じ'], hint: 'h', explain: ['a', 'b'] }) },
    badI: { gen: () => ({ text: 't', sol: { kind: 'between', a: '3', b: '1' }, hint: 'h', explain: ['a', 'b'] }) },
    badF: { gen: () => ({ text: 't', form: '□', answers: ['1'], fig: { type: 'geo', items: [{ t: 'circle', c: [0, 0], r: NaN }] }, hint: 'h', explain: ['a', 'b'] }) } } };
  const pos = {}, ord = {};
  for (let i = 0; i < 200; i++) {
    const c = M.buildQuestion(fake, 'c', U.makeRng(i)), o = M.buildQuestion(fake, 'o', U.makeRng(i));
    pos[c.choice.findIndex(x => x.ok)] = 1; ord[o.orderShow.join('')] = 1;
    ok(c.input === 'choice' && c.choice.filter(x => x.ok).length === 1 && c.choice.find(x => x.ok).text === '正解' && M.checkQuestion(c) === null, '選ぶ問題: 1つ目が正解・並べ替えても 正解は変わらない');
    ok(o.input === 'order' && o.orderShow.join('') !== '012' && M.checkQuestion(o) === null, '並べ替え問題: はじめから 正しい順では 出さない');
    ok(JSON.stringify(M.buildQuestion(fake, 'c', U.makeRng(i)).choice) === JSON.stringify(c.choice), '同じ種なら 同じ並び');
  }
  ok(Object.keys(pos).length === 4, '選択肢は 毎回 並べ替える(正解の位置が 4通り 出る)');
  ok(Object.keys(ord).length === 5, '並べ替えの 出し方が 5通り 出る');
  ok(M.buildQuestion(fake, 'i', U.makeRng(1)).input === 'ineq' && M.checkQuestion(M.buildQuestion(fake, 'i', U.makeRng(1))) === null, '不等式の問題');
  ['badC', 'badI', 'badF'].forEach(b => ok(typeof M.checkQuestion(M.buildQuestion(fake, b, U.makeRng(1))) === 'string' && M.safeQuestion(fake, [b], b, () => 1) === null, 'こわれた問題(' + b + ')は 出さない'));
})();

section('エンジン: 和・差の形の値(2±√7 など)');
(function () {
  const J = (ans, inp) => U.judge({ answers: [ans] }, [inp]).result, V = U.parseValue;
  ok(J('2±√7', '2±√7') === 'correct' && J('(3±√5)/2', '(3±√5)/2') === 'correct' && J('-1±2√3', '-1±2√3') === 'correct' && J('±3', '±3') === 'correct' && J('±√3/2', '±√3/2') === 'correct', '± の答え');
  ok(J('2±√7', '2+√7') === 'wrong' && J('2±√7', '2-√7') === 'wrong' && J('2±√7', '-2±√7') === 'wrong' && J('2±√7', '2±√5') === 'wrong' && J('(3±√5)/2', '3±√5') === 'wrong', '± の 片方だけ・符号ちがい・√ の中身ちがい・分母の わすれは 不正解');
  ok(J('2±√7', '(4±2√7)/2') === 'unsimplified' && J('2±√7', '2±√28') === 'wrong' && J('2±2√7', '2±√28') === 'unsimplified' && J('(3±√5)/2', '(6±2√5)/4') === 'unsimplified', '約分していない・√ の中を 簡単にしていない形は 入れ直し');
  ok(J('2+√7', '2+√7') === 'correct' && J('2-√7', '2-√7') === 'correct' && J('2+√7', '2-√7') === 'wrong' && J('(3-√5)/2', '(3-√5)/2') === 'correct' && J('2+√7', '√7+2') === 'correct', '+ − の値(項の順は どちらでも)');
  ok(J('√6+√2', '√2+√6') === 'correct' && J('(√6-√2)/4', '(√6-√2)/4') === 'correct' && J('(√6-√2)/4', '(√2-√6)/4') === 'wrong', '√ どうしの 和・差');
  ok(J('5', '2+3') === 'unsimplified' && J('4', '2+√4') === 'unsimplified' && J('3√2', '√2+2√2') === 'unsimplified' && J('2', '2±√0') === 'unsimplified', '1つの数に まとまる書き方は 入れ直し');
  ['2±', '±', '2±3', '3±√5/2', '(3±√5)', '(3)/2', '2+√7+1', '2±√7±1', '(3±√5)/√2', '2±π', '1.5±√2', '±-3', '(3±√5)/0'].forEach(r => ok(V(r) === null, r + ' は 書き方の誤り'));
  ok(Math.abs(V('2-√7').num - (2 - Math.sqrt(7))) < 1e-12 && Math.abs(V('(3+√5)/2').num - (3 + Math.sqrt(5)) / 2) < 1e-12, '+ − の値の数値');
  const pm = V('(3±√5)/2'); ok(pm.pm && isNaN(pm.num) && Math.abs(pm.nums[0] - (3 - Math.sqrt(5)) / 2) < 1e-12 && Math.abs(pm.nums[1] - (3 + Math.sqrt(5)) / 2) < 1e-12, '± の値は 2つの数の組');
  ok(V('2±√7').simple && V('(3±√5)/2').simple && !V('(4±2√6)/2').simple && !V('0±√3').simple && V('±√3').key === V('0±√3').key, '最も簡単な形かどうか');
  ok(U.am('2±√7') === '2 ± √7' && U.am('(3±√5)/2') === '{3 ± √5/2}' && U.am('-1-2√3') === '-1 - 2√3' && U.am('±√3/2') === '±{√3/2}' && U.am('-√7') === '-√7', '和・差の値の表示');
  renderOk('± の表示', U.am('(-1±√13)/2')); renderOk('+ の表示', 'x < ' + U.am('2-√7') + ', ' + U.am('2+√7') + ' < x');
  // 不等式の境界
  const S = (kind, eq, a, b) => ({ input: 'ineq', sol: { kind: kind, eq: eq, a: a, b: b }, mistakes: [], explain: ['a', 'b'], text: 't', hint: 'h', keys: ['+', '√'] }), I = (kind, eq, raws) => ({ kind: kind, eq: eq, raws: raws });
  const q = S('outside', false, '2-√7', '2+√7');
  ok(M.checkQuestion(q) === null && M.judgeAny(q, I('outside', false, ['2-√7', '2+√7'])).result === 'correct' && M.answerText(q) === 'x < 2 - √7, 2 + √7 < x', 'x < 2−√7, 2+√7 < x(' + M.answerText(q) + ')');
  ok(M.judgeAny(q, I('outside', false, ['2+√7', '2-√7'])).result === 'wrong' && M.judgeAny(q, I('between', false, ['2-√7', '2+√7'])).result === 'wrong' && M.judgeAny(q, I('outside', false, ['(4-2√7)/2', '2+√7'])).result === 'unsimplified', '境界の 左右が逆・内外が逆は 不正解、約分前は 入れ直し');
  const ql = { input: 'ineq', sol: { kind: 'outside', a: 'α', b: 'β' }, letters: { α: 1, β: 4 }, mistakes: [], explain: ['a', 'b'], text: 't', hint: 'h', keys: ['α', 'β'] };
  ok(M.checkQuestion(ql) === null && M.judgeAny(ql, { kind: 'outside', eq: false, raws: ['α', 'β'] }).result === 'correct' && M.judgeAny(ql, { kind: 'outside', eq: false, raws: ['β', 'α'] }).result === 'wrong' && M.judgeAny(ql, { kind: 'between', eq: false, raws: ['α', 'β'] }).result === 'wrong' && M.answerText(ql) === 'x < α, β < x' && M.sol.contains(ql.sol, 0, ql.letters) && !M.sol.contains(ql.sol, 2, ql.letters), '文字 α、β で答える不等式');
  ok(typeof M.checkQuestion(Object.assign({}, ql, { letters: undefined })) === 'string' && typeable('α', ['α', 'β']) && !typeable('α', ['√']), '文字の答えには letters と キーが必要');
  ok(M.sol.contains(q.sol, -1) && !M.sol.contains(q.sol, 0) && M.sol.contains(q.sol, 5) && !M.sol.contains(q.sol, 2 - Math.sqrt(7)), '境界が √ を含む範囲に 入るかどうか');
  ok(typeof M.checkQuestion(S('between', false, '2+√7', '2-√7')) === 'string' && typeof M.checkQuestion(S('gt', false, '2±√7')) === 'string', '境界が 大小逆・± の不等式は 問題として 出さない');
  ok(typeable('(3±√5)/2', ['±', '√', '分数']) && !typeable('(3±√5)/2', ['±', '√']) && !typeable('2±√7', ['+', '√']) && typeable('2-√7', ['+', '√']) && !typeable('2-√7', ['√']) && !typeable('2+√7', ['±', '√']), 'キーで入力できるかの 判定');
})();

section('エンジン: 図(SVG)');
(function () {
  const G = M.geo, R = U.makeRng(77), fig = f => tryDo('図 ' + f.type, () => M.figure.svg(f));
  // 図形の計算
  for (let i = 0; i < 300; i++) {
    const c = [R.int(-5, 5), R.int(-5, 5)], r = R.int(1, 9), d1 = R.int(0, 359), p = G.on(c, r, d1), tl = G.tangentAt(c, p, 3, 4);
    ok(Math.abs(G.dist(c, p) - r) < 1e-9, '円周上の点');
    ok(Math.abs((tl[1][0] - tl[0][0]) * (p[0] - c[0]) + (tl[1][1] - tl[0][1]) * (p[1] - c[1])) < 1e-9 && Math.abs(G.dist(tl[0], p) - 3) < 1e-9 && Math.abs(G.dist(tl[1], p) - 4) < 1e-9, '接線は 半径に垂直');
    const P = G.on(c, r + R.int(1, 9), R.int(0, 359)), tf = G.tangentFrom(c, r, P);
    ok(tf && tf.every(t => Math.abs(G.dist(c, t) - r) < 1e-9 && Math.abs((t[0] - c[0]) * (t[0] - P[0]) + (t[1] - c[1]) * (t[1] - P[1])) < 1e-7), '外の点からの接線の接点');
    ok(G.tangentFrom(c, r, G.on(c, r * 0.5, d1)) === null, '円の中の点からは 接線が引けない');
    const a = G.on(c, r, d1), b = G.on(c, r, d1 + R.int(40, 140)), e = G.on(c, r, d1 + R.int(180, 320)), cc = G.circum(a, b, e);
    ok(cc && G.dist(cc.c, c) < 1e-7 && Math.abs(cc.r - r) < 1e-7, '3点を通る円');
    const ft = G.foot(P, a, b); ok(Math.abs((ft[0] - P[0]) * (b[0] - a[0]) + (ft[1] - P[1]) * (b[1] - a[1])) < 1e-7, '垂線の足');
    const mt = G.meet(a, e, b, P); if (mt) ok(Math.abs((mt[0] - a[0]) * (e[1] - a[1]) - (mt[1] - a[1]) * (e[0] - a[0])) < 1e-6, '2直線の交点');
    ok(Math.abs(G.angleDeg(c, G.on(c, 1, 10), G.on(c, 3, 10 + 73)) - 73) < 1e-9, '角の大きさ');
  }
  ok(G.circum([0, 0], [1, 1], [2, 2]) === null && G.meet([0, 0], [1, 1], [0, 1], [1, 2]) === null, '一直線上の3点・平行な2直線は null');
  // 図の種類ごと(数値を ランダムに変えても くずれない)
  for (let i = 0; i < 300; i++) {
    const c = [R.int(-20, 20), R.int(-20, 20)], r = R.int(1, 40) / 4, A = G.on(c, r, R.int(0, 359)), B = G.on(c, r, R.int(0, 359)), P = G.on(c, r * (1.2 + R.next() * 3), R.int(0, 359)), tf = G.tangentFrom(c, r, P), tl = G.tangentAt(c, A, r, r * 1.5);
    const svg = fig({ type: 'geo', items: [{ t: 'circle', c: c, r: r }, { t: 'seg', a: A, b: B, label: 'x', color: 'acc' }, { t: 'line', a: P, b: tf[0] }, { t: 'seg', a: P, b: tf[1], dash: true, label: R.int(1, 99), side: -1 },
      { t: 'seg', a: tl[0], b: tl[1] }, { t: 'poly', pts: [A, B, tf[0]], fill: true }, { t: 'angle', at: P, a: tf[0], b: tf[1], label: R.int(10, 170) + '°' }, { t: 'right', at: tf[0], a: c, b: P },
      { t: 'point', p: A, label: 'A', away: c }, { t: 'point', p: P, label: 'P', pos: 'ne' }, { t: 'point', p: c, label: 'O', dir: 200 }, { t: 'text', p: G.mid(A, B), s: 'ℓ' }] });
    const e = figOk(svg); ok(!e, '図 geo(円・接線・弦・三角形): ' + e);
    if (i === 0) ok((svg.match(/<circle/g) || []).length === 4 && (svg.match(/<line/g) || []).length === 4 && (svg.match(/<text/g) || []).length === 7 && svg.indexOf('stroke-dasharray') > 0, '図 geo: 部品が そろっている');
    const a2 = R.pick([1, -1, 0.5, 2]), p2 = R.int(-3, 3), q2 = R.int(-4, 4);
    const e2 = figOk(fig({ type: 'geo', view: [p2 - 4, -6, p2 + 4, 6], items: [{ t: 'axis', x: [p2 - 4, p2 + 4], y: [-6, 6] }, { t: 'curve', pts: G.parabola(a2, -2 * a2 * p2, a2 * p2 * p2 + q2, p2 - 4, p2 + 4), color: 'acc' }, { t: 'point', p: [p2, q2], label: '頂点', pos: q2 > 0 ? 'n' : 's' }] }));
    ok(!e2, '図 geo(放物線と軸): ' + e2);
    // 箱ひげ図
    const v = [R.int(-50, 50)]; for (let k = 0; k < 4; k++) v.push(v[k] + R.int(0, 30) / 2);
    const bs = fig({ type: 'boxplot', rows: [{ label: 'A組', v: v, out: [v[4] + R.int(1, 9)] }, { label: 'B組', v: v.map(x => x + 3) }], unit: '(点)' }), eb = figOk(bs); ok(!eb, '図 箱ひげ図: ' + eb);
    const xs = []; bs.replace(/<rect x="([\d.]+)"[^>]*width="([\d.]+)"/g, (m, x, w) => { xs.push(+x, +x + +w); return m; });
    ok(xs.length === 4 && xs[0] <= xs[1] + 1e-9 && Math.abs((xs[1] - xs[0]) - (xs[3] - xs[2])) < 0.3, '図 箱ひげ図: 箱の幅が Q3−Q1 に 比例する');
    ok(!figOk(fig({ type: 'boxplot', rows: [{ v: [10, 20, 30, 45, 60] }], axis: [0, 70, 10], minor: 5 })), '図 箱ひげ図: 目盛りを 指定');
    // 散布図・ヒストグラム・表
    const pts = []; for (let k = R.int(1, 30); k > 0; k--) pts.push([R.int(-100, 100) / 4, R.int(0, 1000) / 7]);
    const ss = fig({ type: 'scatter', pts: pts, xl: '数学(点)', yl: '英語(点)' }), es = figOk(ss); ok(!es, '図 散布図: ' + es);
    ok((ss.match(/<circle/g) || []).length === pts.length, '図 散布図: 点の数が データの数と同じ');
    const fr = []; for (let k = R.int(1, 12); k > 0; k--) fr.push(R.int(0, 40));
    const hs = fig({ type: 'hist', start: R.int(0, 9) * 10, width: R.pick([1, 5, 10, 0.5]), freqs: fr, xl: '(点)', yl: '(人)' }), eh = figOk(hs); ok(!eh, '図 ヒストグラム: ' + eh);
    const hts = []; hs.replace(/<rect [^>]*height="([\d.]+)"/g, (m, h) => { hts.push(+h); return m; });
    const mx = Math.max.apply(null, fr), hm = Math.max.apply(null, hts);
    ok(hts.length === fr.length && fr.every((f, k) => mx === 0 || Math.abs(hts[k] / (hm || 1) - f / mx) < 0.02), '図 ヒストグラム: 柱の高さが 度数に 比例する');
    const et = figOk(fig({ type: 'table', head: ['階級(点)', '度数(人)'], rows: fr.slice(0, 6).map((f, k) => [k * 10 + '以上 ' + (k * 10 + 10) + '未満', f]) })); ok(!et, '図 表: ' + et);
    // 見取り図
    [M.solids.cuboid(R.int(1, 9), R.int(1, 9), R.int(1, 9)), M.solids.prism(R.int(3, 6), R.int(1, 5), R.int(1, 9)), M.solids.pyramid(R.int(3, 6), R.int(1, 5), R.int(1, 9))].forEach(function (sd) {
      const sv = fig(Object.assign({}, sd, { mark: [sd.edges[R.int(0, sd.edges.length - 1)]], shade: [sd.faces[0]], segs: [[Object.keys(sd.verts)[0], Object.keys(sd.verts)[2]]] })), ev = figOk(sv);
      ok(!ev, '図 見取り図: ' + ev);
      ok((sv.match(/<text/g) || []).length === Object.keys(sd.verts).length && (sv.match(/<line/g) || []).length === sd.edges.length + 1, '図 見取り図: 頂点の名前と 辺が そろっている');
    });
  }
  // 見取り図の 頂点の名前が、辺・対角線・ほかの名前に 重ならない
  const dseg = (pt, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy, t = L2 ? Math.max(0, Math.min(1, ((pt[0] - a[0]) * vx + (pt[1] - a[1]) * vy) / L2)) : 0; return Math.hypot(pt[0] - a[0] - vx * t, pt[1] - a[1] - vy * t); };
  let worst = 99, nSolid = 0;
  for (let i = 0; i < 400; i++) {
    const sd = [M.solids.cuboid(R.int(2, 9), R.int(2, 9), R.int(2, 9)), M.solids.prism(R.int(3, 6), R.int(2, 5), R.int(2, 9)), M.solids.pyramid(R.int(3, 6), R.int(2, 5), R.int(2, 9))][i % 3], vn = Object.keys(sd.verts);
    const sv = M.figure.svg(Object.assign({}, sd, i % 2 ? { segs: [[vn[0], vn[vn.length - 1]]], mark: [sd.edges[R.int(0, sd.edges.length - 1)]] } : {})), lines = [], texts = [];
    sv.replace(/<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g, (m, a, b, c, d) => { lines.push([[+a, +b], [+c, +d]]); return m; });
    sv.replace(/<text x="([-\d.]+)" y="([-\d.]+)"/g, (m, a, b) => { texts.push([+a, +b]); return m; });
    let near = 99; texts.forEach((t, k) => { lines.forEach(l => { near = Math.min(near, dseg(t, l[0], l[1])); }); texts.forEach((o, j) => { if (j !== k) near = Math.min(near, Math.hypot(t[0] - o[0], t[1] - o[1]) - 6); }); });
    worst = Math.min(worst, near); nSolid++;
    ok(texts.length === vn.length && near >= 6.5, '見取り図: 頂点の名前が 線や ほかの名前から 6.5px 以上 離れている(いちばん近い所 ' + near.toFixed(1) + 'px、' + ['直方体', '角柱', '角錐'][i % 3] + ')');
    ok(!figOk(sv), '見取り図: 名前を置いても 枠から はみ出さない');
  }
  console.log('  見取り図 ' + nSolid + ' 個: 頂点の名前と 線の いちばん近い所 ' + worst.toFixed(1) + 'px');
  const cube = M.figure.svg(M.solids.cuboid(4, 4, 4));
  ok((cube.match(/stroke-dasharray/g) || []).length === 3 && (cube.match(/<line/g) || []).length === 12 && 'ABCDEFGH'.split('').every(n => cube.indexOf('>' + n + '</text>') > 0), '立方体: 辺 12本のうち かくれた 3本が 破線、頂点 A〜H');
  const pr = M.solids.prism(3, 3, 5); ok(Object.keys(pr.verts).join('') === 'ADBECF' && pr.edges.length === 9 && pr.faces.length === 5, '三角柱 ABC-DEF: 辺 9、面 5');
  const py = M.solids.pyramid(4, 3, 5); ok(Object.keys(py.verts).length === 5 && py.edges.length === 8 && py.faces.length === 5, '四角錐: 頂点 5、辺 8、面 5');
  ['x', null, { type: 'nai' }, { type: 'geo', items: [{ t: 'nai' }] }, { type: 'scatter', pts: [[NaN, 1]] }, { type: 'solid', verts: { A: [0, 0, 0] }, edges: ['AZ'] }].forEach(function (b) {
    let threw = false; try { M.figure.svg(b); } catch (e) { threw = true; } ok(threw, 'こわれた図のデータは エラーにする(問題は 出さずに 作り直す)');
  });
  /* お手本の 図: もじのタイル・てんびん・4つに 分けた 長方形(2026-12-26)。どの 数でも 枠の 中に 入り、数だけ かく。できない 数は エラー */
  const cnt = (s, t) => s.split('>' + t + '</text>').length - 1;
  for (let i = 0; i < 400; i++) {
    const rows = Array.from({ length: R.int(1, 2) }, () => [R.int(0, 4), R.int(1, 8)]), t = fig({ type: 'xtiles', rows: rows, box: R.pick([undefined, 'x', '1']), label: '4(3x + 8)', under: '12x' }), et = figOk(t), sum = k => rows.reduce((a, r) => a + r[k], 0); ok(!et && cnt(t, 'x') === sum(0) && cnt(t, '1') === sum(1), '図 もじのタイル ' + JSON.stringify(rows) + ': ' + et);
    const g = R.int(1, 4), side = () => { const both = R.chance(0.5), x = g === 1 ? R.int(0, 5) : both || g > 2 ? 0 : g, box = g > 2 && both, n = box ? 0 : g * R.int(1, Math.floor(12 / g)); if (box) return { x: g, n: 0, group: g }; return { x: x, n: n, group: g > 1 ? g : undefined, cut: [R.int(0, x), R.int(0, n)], label: R.pick([undefined, '5x - 2x']) }; }, l = side(), r = side(), b = fig({ type: 'scale', left: l, right: r }), eb = figOk(b);
    ok(!eb && cnt(b, 'x') === l.x + r.x && cnt(b, '1') === l.n + r.n, '図 てんびん ' + JSON.stringify([l, r]) + ': ' + eb);
  }
  /* てんびんの ×: 数だけ 付き、× の ない ものが × の ある ものの 上に のって いない(1段だけなら 左から) */
  for (let i = 0; i < 400; i++) {
    const p = () => { const x = R.int(0, 7), n = R.int(x ? 0 : 1, 12); return { x: x, n: n, cut: [R.int(0, x), R.int(0, n)] }; }, l = p(), r = p(), v = fig({ type: 'scale', left: l, right: r }), at = [], xs = {}; let m;
    const re = /<text x="([\d.]+)" y="([\d.]+)"[^>]*>(x|1)<\/text>/g; while ((m = re.exec(v))) at.push({ x: +m[1], y: +m[2], t: m[3], side: +m[1] < 150 ? 0 : 1 });
    const ln = /<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)" stroke="#d82800"/g; while ((m = ln.exec(v))) xs[((+m[1] + +m[3]) / 2).toFixed(1) + ',' + ((+m[2] + +m[4]) / 2).toFixed(1)] = 1;
    at.forEach(q => { q.cut = Object.keys(xs).some(k => { const c = k.split(',').map(Number); return Math.abs(c[0] - q.x) < 0.3 && Math.abs(c[1] - q.y) < 0.3; }); });
    const cn = (s, t) => at.filter(q => q.side === s && q.t === t && q.cut).length; ok(cn(0, 'x') === l.cut[0] && cn(0, '1') === l.cut[1] && cn(1, 'x') === r.cut[0] && cn(1, '1') === r.cut[1], 'てんびん: × の 数 ' + JSON.stringify([l, r]));
    ok(at.every(q => !q.cut || at.every(z => z.cut || z.t !== q.t || z.side !== q.side || z.y > q.y - 5)), 'てんびん: 上の 段から × を 付ける ' + JSON.stringify([l, r]));
  }
  /* 連立方程式: 2つの 式を 上下に ならべて { を 付ける。ほかの「、」は 変えない。画面の 文字は もとの まま */
  ['x + y = 7、x - y = 1', 'y = -2x + 3、3x - 2y = -8', '3x + 2y = 7、2x - 2y = 8 → ax = 15', 'x + 3y = 7、-x + y = 1 なら'].forEach(t => { const h = U.exprHTML(t); ok(!!U.systemOf(t) && /<svg/.test(h) && (h.match(/display:block/g) || []).length === 2 && !htmlOk(h) && h.replace(/<[^>]*>/g, '') === U.mathHTML(t).replace(/<[^>]*>/g, ''), '連立方程式の 表示 ' + t); });
  ['a = 3、b = 1', '2、3、5、8', '5x - 4 = 2x + 8', '足して 7、かけて 12', 'x + 2y = 5 を 3倍 → 3x + ay = b', 'ax + b = 7、答えは a = 2', '{3/4} = {c4/d}'].forEach(t => ok(!U.systemOf(t) && U.exprHTML(t) === U.mathHTML(t), '連立方程式で ない ' + t));
  /* 1つ目を 解いた 形が 2つ目の もの: 上下に ならべ、{ は 付けず、2行目に 小さい → */
  ['x^2 + 3x + 1 = 0、x = {p ± √q/2}', 'S = {1/2}ah、h = k × {S/a}', 'y = {1/60}xt、t = k × {y/x}', 'y = 60xt、x = k × {y/t}', 'L = 2πr、r = k × {L/π}', 'y = {3/10}a、a = ky', 'm = {a + b/2}、a = km - b', 'V = {1/3}Sh、h = k × {V/S} なら'].forEach(t => { const h = U.exprHTML(t), p = U.pairOf(t); ok(!!p && !p.sys && !U.systemOf(t) && /class="sol"/.test(h) && !/class="sys"/.test(h) && h.indexOf('M0 5 L13 5') > 0 && (h.match(/<svg viewBox="0 0 1/g) || []).length === 1 && (h.match(/display:block/g) || []).length === 2 && !htmlOk(h) && h.replace(/<[^>]*>/g, '') === U.mathHTML(t).replace(/<[^>]*>/g, ''), '解いた 形の 表示 ' + t); });
  ['x = 2y - 1、2x + y = 8', '3x + y = 10、x = 2', '3x + 2y = 14、y = 2x → ax = 14', '2x + y = 14、x = 3y なら'].forEach(t => { const h = U.exprHTML(t); ok(!!U.systemOf(t) && /class="sys"/.test(h) && !/class="sol"/.test(h), '片方が x = か y = の 連立方程式 ' + t); });
  /* 図の 書き足し(神殿と 大蔵): 表の sep・list・drop、数直線の pts・arms、長方形の sideBox */
  [{ type: 'grid', cols: 2, rows: [['x - 3', 'x + 5'], ['x = 3', '']], pad: [58, 58], sep: [[0, 0, '×'], [0, 1, '= 0'], [1, 1, '= 17']], list: ['a = 2', 'b = -3', 'c = -1'] }, { type: 'grid', cols: 3, rows: [['-b', 'b^2 - 4ac', '2a'], ['-3', '5', '2']], pad: [58, 5], cap: 'x = {-3 ± √5/2}', drop: [[0, -7, -20], [1, 38, -22], [2, 25, 12, true]] },
    { type: 'line', from: 0, pts: [[2.6, '√7'], [-2.6, '-√7']], arms: true }, { type: 'line', from: 0, pts: [] }, { type: 'area', side: ['x', '-4'], top: ['x', '+3'], cells: [['x^2', '+3x'], ['-4x', '-12']], sideBox: true, head: 'x = -3', label: ['= 0', 'x = 4'] }].forEach(b => { const e = figOk(fig(b)); ok(!e, '図 ' + JSON.stringify(b) + ': ' + e); });
  /* 図の 書き足し(2026-12-26): 表の join・sign・まん中の side、横の 文字を 2つ・3つ、長方形の 上の 文字、2つに 分けた 長方形・正方形・× */
  [{ type: 'grid', cols: 3, rows: [['-x^2', '+6x', '+9'], ['12', '', '+1']], side: 'かけて 12', pad: [76, 58], join: [0, 1, 2], sign: [[0, 0], [1, 2]], foot: [], label: ['x = -4', 'y = 3'] }, { type: 'bars', bars: [{ g: ['bbyy'], over: [[2, '4x']], under: [], label: ['10', 'x = 2', 'y = 4'] }] }, { type: 'bars', bars: [{ g: ['bb'], over: [] }] },
    { type: 'area', side: ['3x'], top: ['2x', '3'], cells: [['6x^2', '9x']], head: '2x + 3' }, { type: 'area', square: true, side: ['x', '-12'], top: ['x', '-12'], cells: [['x^2', '-12x'], ['-12x', '144']], box: [[0, 1], [1, 0]], x: [[1, 1]] }, { type: 'area', side: ['x', '+5'], top: ['x', '-3'], cells: [['', ''], ['', '']], label: ['12 と -10', '2x'] }].forEach(b => { const e = figOk(fig(b)); ok(!e, '図 ' + JSON.stringify(b) + ': ' + e); });
  [{ type: 'area', side: ['x'], top: ['x', '3'], cells: [['', '']], box: [[1, 0]] }, { type: 'area', side: ['x'], top: ['x', '3'], cells: [['', '']], x: [[1, 0]] }, { type: 'area', side: ['x', '2'], top: ['x', '3'], cells: [['', '']] }].forEach(b => { let threw = false; try { M.figure.svg(b); } catch (e) { threw = true; } ok(threw, '長方形: できない 形は エラー ' + JSON.stringify(b)); });
  const area = { type: 'area', top: ['x', '3'], side: ['x', '2'], cells: [['x^2', '3x'], ['2x', '6']], fill: { '0,0': 'b', '0,1': 'y', '1,0': 'l' }, box: [[1, 1]], cap: '(x + 2)(x + 3)' }, ea = figOk(fig(area)); ok(!ea, '図 4つに 分けた 長方形: ' + ea); ok(!figOk(fig({ type: 'area', top: ['12x', '-15'], side: ['12x', '-15'], cells: [['', ''], ['', '-180x']], box: [[0, 0, 0, 1], [1, 0]] })), '図 4つに 分けた 長方形: 空きと 長い 文字');
  [{ type: 'xtiles', rows: [[1, 1], [1, 1], [1, 1]] }, { type: 'xtiles', rows: [[1.5, 1]] }, { type: 'xtiles', rows: [[9, 4]] }, { type: 'scale', left: { x: 1 }, right: { n: 13 } }, { type: 'scale', left: { x: 1, cut: [2, 0] }, right: { n: 3 } }, { type: 'scale', left: { x: 3, group: 2 }, right: { n: 4 } }, { type: 'scale', left: { x: 3, n: 3, group: 3 }, right: { n: 12, group: 3 } }, { type: 'area', top: ['x'], side: ['x', '2'], cells: [['', ''], ['', '']] }, { type: 'area', top: ['x', '3'], side: ['x', '2'], cells: [['', ''], ['', '']], box: [[0, 2]] }].forEach(function (b) { let threw = false; try { M.figure.svg(b); } catch (e) { threw = true; } ok(threw, 'お手本の 図: できない 数は エラーに する ' + JSON.stringify(b)); });
  /* 図の 書き足し(変化の川。2026-12-26): 2つの 目もりの テープ・マスの 長方形・丸・数直線・さいころの 表・方眼と はっきりした 軸・矢印・囲み・箱ひげ図の 印・表の 矢印。枠の 中に 入り、文字が 重ならない */
  const texts = s => (s.match(/<text [^>]*>[^<]*/g) || []).map(t => { const g = k => (new RegExp(' ' + k + '="([^"]*)"').exec(t) || [])[1], z = +(g('font-size') || 13), v = t.slice(t.indexOf('>') + 1), w = v.split('').reduce((n, ch) => n + (/[ -~]/.test(ch) ? 0.5 : 1), 0) * z, an = g('text-anchor'), x = +g('x') - (an === 'end' ? w : an === 'middle' ? w / 2 : 0); return [x, +g('y') - z * 0.4, x + w, +g('y') + z * 0.4, v]; }).filter(q => q[4].trim());      // 図の 文字の だいたいの 場所 [左, 上, 右, 下, 文字]
  const laps = s => { const l = texts(s), o = []; l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (a[4] === b[4] && Math.abs(a[0] + a[2] - b[0] - b[2]) < 1) return; if (a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1) o.push(a[4] + '/' + b[4]); })); return o.join(' '); };
  for (let i = 0; i < 400; i++) {      // テープ: 目もりが どんなに 近くても、数が 重ならない
    const n = R.pick([10, 20, 25, 50, 60, 100, 200]), k = R.int(1, n - 1), d = [0, k, n], p = R.chance(0.4) && k > 1 ? R.int(1, k - 1) : 0, a = p ? [0, p, k, n] : d, nm = R.chance(0.3), un = nm ? '' : 'えん', f = { type: 'tape', at: a, top: a.map(v => v + '%'), bottom: a.map((v, j) => j === 1 ? R.pick(['？', v * 7 + un]) : v * 7 + un), fill: R.pick([undefined, [0, k]]), dash: R.pick([undefined, [k, n]]), cut: R.pick([undefined, 4, 10]), name: nm ? ['x', 'y'] : undefined }, s = fig(f), e = figOk(s) || laps(s); ok(!e, '図 テープ ' + JSON.stringify(f) + ': ' + e);
  }
  const G0 = [{ t: 'grid', x: [-5, 5], y: [-5, 5] }, { t: 'axis', x: [-5.5, 5.5], y: [-5.5, 5.5], strong: true, zero: '0', num: [[-5, 5], [-5, 5]] }];
  [{ type: 'geo', items: G0.concat([{ t: 'arrow', a: [0, 0], b: [-2, 0], label: '-2', pos: 's', end: true }, { t: 'point', p: [-2, 4], label: 'A', pos: 'ne', r: 4.5 }, { t: 'ring', p: [1, 3] }]) }, { type: 'blocks', parts: [{ g: ['bbyy', 'bb--', 'yy w'], left: 'たて', right: 'みぎ', top: '4', box: [0, 1] }], label: '12', pad: [40, 60], head: true }, { type: 'blocks', parts: [{ g: ['bb', 'bb'], in: '4' }, { g: ['bb', 'bb'], in: '4' }], wrap: true, under: '8' },
    { type: 'balls', t: ['7', '2', '12', '4', '9'], x: [0, 4], ring: [2] }, { type: 'balls', t: ['3', '4', '6', '9', '10', '13', '15'], box: [[0, 2], [4, 6]], c: '.b...b.', go: [1, 5, '9'] }, { type: 'balls', t: ['1', '2', '3', '4'], over: '4', under: [0, 2, '3'], c: 'bbb.' }, { type: 'span', from: 20, to: 30, bar: '10', mid: true, name: '25', go: [[1, '5'], [-1, '5']] }, { type: 'dice', mark: [[2, 6], [6, 2]], label: '36', name: ['おおきい', 'ちいさい'] },
    { type: 'boxplot', rows: [{ label: 'かず', v: [2, 6, 8, 14, 18] }], axis: [0, 20, 2], drop: [6, 14], fill: true, over: [6, 14, '8'] }, { type: 'boxplot', rows: [{ label: 'かず', v: [2, 6, 8, 14, 18] }], axis: [0, 20, 2], over: null, thick: true }, { type: 'grid', cols: 4, rows: [['0', '1', '2', '3'], ['5', '7', '9', '11']], side: ['x', 'y'], pad: [30, 5], arc: [[1, 0, 1, '+2'], [1, 1, 2, '+2'], [1, 0, 3, '+6']], arc0: false, arc2: true }].forEach(b => { const s = fig(b), e = figOk(s) || laps(s); ok(!e, '図 ' + JSON.stringify(b) + ': ' + e); });
  ok(texts('<text x="10" y="10" font-size="10">あい</text>').length === 1 && laps('<text x="10" y="10" font-size="10">あい</text><text x="18" y="10" font-size="10">うえ</text>') !== '', '文字の 重なりを さがす 道具'); ok(texts(fig({ type: 'tape', at: [0, 100], top: ['0%', '100%'] })).length === 2 && texts(fig({ type: 'balls', t: ['7', '2'] })).length === 2, '図の 文字を 読む 道具');
  { const thin = fig({ type: 'geo', items: [{ t: 'axis', x: [-5, 5], y: [-5, 5] }] }), st = fig({ type: 'geo', items: G0 }); ok(!/#70709a/.test(thin) && (st.match(/#70709a/g) || []).length >= 1 && thin !== fig({ type: 'geo', items: [{ t: 'axis', x: [-5, 5], y: [-5, 5], strong: true }] }), '方眼と はっきりした 軸は、書いた ときだけ'); }
  /* 図の 書き足し(形の丘。2026-12-27): 方眼の 切りばり・積み木・色を ぬる 三角形と 角・立体の 面と 線。枠の 中に 入り、文字が 重ならない。できない 形は エラー */
  { const nl = (s, re) => (s.match(re) || []).length, thr = b => { let t = false; try { M.figure.svg(b); } catch (e) { t = true; } return t; }, B = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], areaOf = l => Math.abs(l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
    const fillArea = (s, px) => (s.match(/<polygon points="[^"]*" fill="[^"]*" stroke="none"/g) || []).map(p => areaOf(/points="([^"]*)"/.exec(p)[1].split(' ').map(q => q.split(',').map(Number))) / px / px);
    /* 切りばり: 動かす・半分だけ 回す ときは、ぬった 広さの 合計が かわらない。うつす(copy)ときは 1つ分 ふえる。もとの 場所は 点線 */
    for (let i = 0; i < 300; i++) {
      const w = R.int(3, 10), h = R.int(2, 7), a = R.int(1, w - 1), T3 = [[0, 0], [a, 0], [0, h]], kind = R.pick(['by', 'turn', 'copy']), c = kind === 'turn' ? { p: T3, turn: [a / 2, h / 2] } : { p: T3, by: [w, 0], copy: kind === 'copy' };
      const W = kind === 'turn' ? w : w * 2, s = fig({ type: 'paper', w: W, h: h, shapes: [B(0, 0, w, h)], cut: [c], items: [{ t: 'text', p: [w / 2, 0], s: w + 'cm', off: [0, 14] }], pad: [24, 28][i % 2] }), e = figOk(s) || laps(s); ok(!e, '図 切りばり ' + JSON.stringify([w, h, a, kind]) + ': ' + e);
      const l = fillArea(s, 1), t1 = l.reduce((x, y) => x + y, 0), px2 = l[l.length - 1] / (a * h / 2); ok(l.length === 2 && Math.abs(t1 / px2 - (w * h + (kind === 'copy' ? a * h / 2 : 0))) < 0.05 * w * h, '切りばり: ぬった 広さ ' + JSON.stringify([w, h, a, kind, t1 / px2])); ok(nl(s, /stroke-dasharray/g) === (kind === 'copy' ? 0 : 1), '切りばり: もとの 場所の 点線 ' + kind);
      ok(nl(s, /class="ht"/g) > 0 || a * h < 4, '切りばり: 動かした 形は ななめの 線の 印');
    }
    /* 積み木: 10 × 10 × 10 まで。見える 線の 数が、横・奥・段の 数と 合う */
    for (let w = 1; w <= 10; w++) for (let d = 1; d <= 10; d++) for (let h = 1; h <= 10; h += 3) {
      const s = fig({ type: 'cubes', w: w, d: d, h: h, side: [w + 'cm', d + 'cm', h + 'cm'], top: '1L', one: h > 1 ? '1cm³' : undefined }), e = figOk(s) || laps(s); ok(!e, '図 積み木 ' + [w, d, h] + ': ' + e); ok(nl(s, /<line /g) === 2 * (w - 1) + 2 * (d - 1) + 2 * (h - 1) + 1 + (h > 1 ? 1 : 0), '積み木: 線の 数 ' + [w, d, h]);
      if (h > 1) { const o = fig({ type: 'cubes', w: w, d: d, h: 1, of: h, side: ['', '', h + 'cm'] }), p = fig({ type: 'cubes', w: w, d: d, h: h, plain: true, n: Math.min(4, h) }); ok(!(figOk(o) || figOk(p)) && nl(o, /stroke-dasharray/g) === 7 && nl(p, /stroke-dasharray/g) === 3 * Math.min(4, h), '積み木: 点線の 箱・線の ない 箱 ' + [w, d, h]); }
    }
    [{ type: 'cubes', w: 11, d: 1, h: 1 }, { type: 'cubes', w: 2, d: 0, h: 1 }, { type: 'cubes', w: 2, d: 2, h: 1.5 }, { type: 'cubes', w: 2, d: 2, h: 2, n: 5 }, { type: 'cubes', w: 2, d: 2, h: 3, of: 2 }, { type: 'paper', w: 4, h: 4, shapes: [B(0, 0, 5, 4)] }, { type: 'paper', w: 4, h: 4, shapes: [B(0, 0, 4, 4)], cut: [{ p: B(0, 0, 1, 1) }] }, { type: 'paper', w: 4, h: 4, shapes: [B(0, 0, 4, 4)], cut: [{ p: B(0, 0, 1, 4), by: [4, 0] }] },
      { type: 'paper', w: 4, h: 4, shapes: [{ p: B(0, 0, 4, 4), fill: 'red' }] }, { type: 'geo', items: [{ t: 'poly', pts: B(0, 0, 1, 1), fill: 'green' }] }].forEach(b => ok(thr(b), '図: できない 形は エラー ' + JSON.stringify(b)));
    /* 色の 名前で ぬる・角を ぬる・文字を ずらす・√ と 単位の 文字。ふつうの 図(fill: true)の かき方は 前の まま */
    const T = [[0, 0], [6, 0], [2, 4]], g1 = fig({ type: 'geo', items: [{ t: 'poly', pts: T, fill: 'acc' }, { t: 'angle', at: T[0], a: T[1], b: T[2], label: '63°', fill: 'acc3', edge: true, r: 40, ld: 26, lc: 'acc2' }, { t: 'text', p: [3, 0], s: '3√{10}cm', off: [0, 16] }, { t: 'text', p: [4, 2], s: '5cm', off: [16, 0] }] }), g0 = fig({ type: 'geo', items: [{ t: 'poly', pts: T, fill: true }] });
    ok(!figOk(g1) && nl(g1, /class="ht"/g) > 5 && /cm</.test(g1), '図 ぬる 色と 文字'); ok(!figOk(g0) && nl(g0, /class="ht"/g) === 0 && nl(g0, /<polygon/g) === 1, '図 ふつうの ぬり方は 前の まま');
    const V = M.solids.cuboid(8, 4, 8), so = fig(Object.assign({}, V, { labels: false, pad: [46, 26], paint: [{ p: ['E', 'F', 'G', 'H'], fill: 'acc' }], lines: [{ a: 'E', b: 'C', color: 'acc', w: 3 }], notes: [{ p: [4, 2, 4], off: [-26, -8], s: '12cm' }] })), s0 = fig(Object.assign({}, V, { labels: false })); ok(!figOk(so) && nl(so, /<line /g) === nl(s0, /<line /g) + nl(so, /class="ht"/g) + 1, '図 立体の 面・線・文字'); }
  /* 方眼の 図: 文字(O・目もりの 数・点の 名前)が、点と 線(軸も)に 重ならない(2026-12-27)。型は 2000問ずつ、お手本は 全部の 場面 */
  { const at = (t, k) => (new RegExp(' ' + k + '="([^"]*)"').exec(t) || [])[1], GRID = '#70709a';
    const hit = s => { const T = texts(s), o = [], d = (t, x, y) => Math.hypot(Math.max(0, t[0] - x, x - t[2]), Math.max(0, t[1] - y, y - t[3]));
      (s.match(/<circle[^>]*>/g) || []).forEach(c => { if (at(c, 'fill')) T.forEach(t => { if (d(t, +at(c, 'cx'), +at(c, 'cy')) < +at(c, 'r')) o.push(t[4] + ' と 点'); }); });
      (s.match(/<line[^>]*>/g) || []).forEach(l => { if (at(l, 'stroke') === GRID) return; const [a, b, c, e] = ['x1', 'y1', 'x2', 'y2'].map(k => +at(l, k)), n = Math.ceil(Math.hypot(c - a, e - b)) + 1; T.forEach(t => { for (let i = 0; i <= n; i++) if (d(t, a + (c - a) * i / n, b + (e - b) * i / n) < 0.8) { o.push(t[4] + ' と 線'); return; } }); });
      return o.concat(laps(s) || []).join('、'); };
    const gridOf = f => !!f && f.type === 'geo' && f.items.some(i => i.t === 'grid'), pt = (x, y) => fig({ type: 'geo', items: G0.slice(0, 1).concat([{ t: 'axis', x: [-5.5, 5.5], y: [-5.5, 5.5], strong: true }, { t: 'point', p: [x, y] }]) }), O = s => texts(s).find(t => t[4] === 'O');
    ok(hit('<text x="10" y="10" font-size="10">O</text><circle cx="16" cy="10" r="4" fill="#fff"/>') !== '' && hit('<text x="10" y="10" font-size="10">O</text><line x1="0" y1="12" x2="30" y2="12"/>') !== '', '文字と 点・線の 重なりを さがす 道具');
    { const a = O(pt(3, 3)), b = O(pt(0, -1)), c = O(pt(-1, 0)); ok(a[0] === b[0] && b[1] < a[1] && c[0] > a[0] && c[1] < a[1], 'O は 重なる ときだけ 左下 → 左上 → 右上 に 動く'); }
    Object.keys(M.courses).forEach(cid => { const C = M.courses[cid]; let n = 0;
      Object.keys(C.types).forEach(id => { if (!gridOf(M.buildQuestion(C, id, U.makeRng(1)).fig)) return; for (let i = 0; i < 2000; i++) { const q = M.buildQuestion(C, id, U.makeRng(i * 31 + 5)), e = hit(fig(q.fig)); n++; ok(!e, cid + ' ' + id + ' の 図 ' + e + ' ' + JSON.stringify(q.answers)); } });
      M.otehon.list(C).forEach(id => M.otehon.stages(C.otehon[id], false).forEach((s, k) => { if (gridOf(s.fig)) { const e = hit(fig(s.fig)); n++; ok(!e, cid + ' お手本 ' + id + ' ' + k + ' の 図 ' + e); } }));
      if (n) console.log('  ' + cid + ': 方眼の 図 ' + n + ' 枚で 文字・点・線が 重ならない'); }); }
  [{ type: 'tape', at: [0, 50, 40] }, { type: 'tape', at: [0, 100], top: ['0%'] }, { type: 'blocks', parts: [] }, { type: 'balls', t: [] }, { type: 'span', from: 30, to: 20 }, { type: 'dice', mark: [[7, 1]] }, { type: 'geo', items: [{ t: 'grid', x: [5, -5], y: [-5, 5] }] }, { type: 'geo', items: [{ t: 'arrow', a: [0, 0], b: [NaN, 1] }] }].forEach(b => { let threw = false; try { M.figure.svg(b); } catch (e) { threw = true; } ok(threw, '図: できない 形は エラー ' + JSON.stringify(b)); });
  const ax = M.figure.niceAxis(3, 97, 5); ok(ax.lo === 0 && ax.hi === 100 && ax.step === 20 && ax.ticks.length === 6, 'きりのよい目盛り');
})();

section('エンジン: 図をかく入力・表の空欄・図を選ぶ4択');
(function () {
  const DR = M.draw, R = U.makeRng(4242), J = (q, inp) => M.judgeAny(q, inp);
  // 箱ひげ図
  const qb = { input: 'boxplot', plot: { type: 'boxplot', axis: [10, 30, 5], step: 1, v: [12, 15, 21, 27, 30] }, mistakes: [{ v: [12, 16, 21, 26, 30], tag: 'inc', msg: 'm' }] };
  ok(J(qb, [12, 15, 21, 27, 30]).result === 'correct', '箱ひげ図: 5つの値が 合えば 正解');
  ok(J(qb, [12, 16, 21, 26, 30]).mistake.tag === 'inc', '箱ひげ図: コースの誤答を 見分ける');
  ok(J(qb, [12, 14, 21, 27, 30]).mistake.tag === 'box-q1' && J(qb, [12, 15, 20, 27, 30]).mistake.tag === 'box-med' && J(qb, [11, 15, 21, 27, 30]).mistake.tag === 'box-min' && J(qb, [12, 15, 21, 28, 29]).mistake.tag === 'box-q3', '箱ひげ図: どの値が ちがうかを 見分ける');
  ok(J(qb, [12, 21, 15, 27, 30]).mistake.tag === 'box-order' && J(qb, [12, 15, null, 27, 30]).result === 'invalid' && J(qb, [12, 15, 21]).result === 'invalid', '箱ひげ図: 順番が おかしい・置いていない値がある');
  // ヒストグラム
  const qh = { input: 'hist', plot: { type: 'hist', start: 40, width: 10, freqs: [2, 5, 8, 4, 1], max: 10 }, mistakes: [] };
  ok(J(qh, [2, 5, 8, 4, 1]).result === 'correct' && J(qh, [0, 2, 5, 8, 4]).mistake.tag === 'hist-shift' && J(qh, [5, 8, 4, 1, 0]).mistake.tag === 'hist-shift', 'ヒストグラム: 正解・階級 1つぶんの ずれ');
  ok(J(qh, [2, 5, 8, 4, 2]).mistake.tag === 'hist-total' && J(qh, [2, 5, 7, 5, 1]).mistake.tag === 'hist-class' && /60 以上 70 未満/.test(J(qh, [2, 5, 7, 5, 1]).mistake.msg) && J(qh, [2, 5, 8]).result === 'invalid', 'ヒストグラム: 合計ちがい・ちがう階級を 知らせる');
  // 散布図
  const qs = { input: 'scatter', plot: { type: 'scatter', xr: [0, 8, 1], yr: [0, 8, 1], pts: [[1, 2], [3, 3], [4, 6], [6, 5], [7, 7]] }, mistakes: [] };
  ok(J(qs, [[7, 7], [6, 5], [4, 6], [3, 3], [1, 2]]).result === 'correct', '散布図: 置く順番は 問わない');
  ok(J(qs, [[2, 1], [3, 3], [6, 4], [5, 6], [7, 7]]).mistake.tag === 'scatter-swap' && J(qs, [[1, 2], [3, 3], [4, 6], [6, 5]]).mistake.tag === 'scatter-count' && J(qs, [[1, 2], [3, 3], [4, 6], [6, 5], [7, 6]]).mistake.tag === 'scatter-point', '散布図: x と y が逆・点の数ちがい・位置ちがい');
  // 位置 ⇔ 値(ランダムな目盛りで、タップした位置から もとの値に もどる)
  for (let i = 0; i < 300; i++) {
    const lo = R.int(-20, 50), st = R.pick([0.5, 1, 2, 5]), n = R.int(8, 40), pb = { type: 'boxplot', axis: [lo, lo + st * n, st * R.pick([2, 5])], step: st };
    const k = R.int(0, n), v = lo + st * k; ok(Math.abs(DR.boxHit(pb, DR.boxX(pb, v)) - v) < 1e-9 && DR.boxHit(pb, -50) === lo && DR.boxHit(pb, 999) === lo + st * n, '箱ひげ図: 位置 → 値(はしを こえたら はしの値)');
    const ph = { type: 'hist', start: 0, width: 10, freqs: Array.from({ length: R.int(2, 8) }, () => 0), max: R.pick([10, 15, 20]) }, ci = R.int(0, ph.freqs.length - 1), cv = R.int(0, ph.max), hp = DR.histPos(ph, ci, cv), hh = DR.histHit(ph, hp[0], hp[1]);
    ok(hh && hh.i === ci && hh.v === cv && DR.histHit(ph, 5, 100) === null && DR.histHit(ph, hp[0], 999).v === 0 && DR.histHit(ph, hp[0], -99).v === ph.max, 'ヒストグラム: 位置 → 階級と高さ(下の はしは 0)');
    const sx = R.pick([1, 2, 5, 10]), nx = R.int(4, 10), ny = R.int(4, 10), ps = { type: 'scatter', xr: [0, sx * nx, sx], yr: [10, 10 + 2 * ny, 2] }, px = sx * R.int(0, nx), py = 10 + 2 * R.int(0, ny), sp = DR.scPos(ps, px, py), sh = DR.scHit(ps, sp[0] + 3, sp[1] - 3);
    ok(sh && sh[0] === px && sh[1] === py && DR.scHit(ps, 2, 150) === null && DR.scHit(ps, 150, 299) === null, '散布図: 位置 → 方眼の交点(方眼の外は 無視)');
  }
  // かいている途中の図・正しい図
  [[qb, [null, 15, null, null, 30]], [qb, [12, 15, 21, 27, 30]], [qh, [0, 3, 10, 0, 1]], [qs, []], [qs, [[0, 0], [8, 8], [4, 4]]]].forEach(function (c) {
    const e = figOk(DR.svg(c[0].plot, c[1], 1)); ok(!e, 'かいている途中の図(' + c[0].input + '): ' + e);
    const e2 = figOk(M.figure.svg(DR.answerFig(c[0]))); ok(!e2, '正しい図(' + c[0].input + '): ' + e2);
  });
  ok(DR.svg(qb.plot, [12, 15, 21, 27, 30], 0).indexOf('<rect') > 0 && DR.svg(qb.plot, [12, 21, 15, 27, 30], 0).indexOf('<rect') < 0, '箱ひげ図: 5つの値が 順に そろったときだけ 箱を かく');
  ok((DR.svg(qs.plot, [[1, 2], [3, 3]], -1).match(/<circle/g) || []).length === 2 && (DR.svg(qh.plot, [2, 0, 8, 0, 0], 0).match(/fill="rgba\(60/g) || []).length === 2, '散布図の点・ヒストグラムの柱の数');
  // 表の空欄
  const fake = { types: {
    t: { gen: () => ({ text: 't', table: { head: ['階級', '度数'], rows: [['40 以上 50 未満', { a: '3' }], ['50 以上 60 未満', { a: '7' }], ['計', '10']] }, hint: 'h', explain: ['a', 'b'], mistakes: [{ answers: ['7', '3'], tag: 'sw', msg: 'm' }] }) },
    dev: { gen: () => ({ text: 't', table: { head: ['x', 'x - 平均', '(x - 平均)^2'], rows: [['4', { a: '-1.5' }, { a: '2.25' }]] }, keys: ['.'], hint: 'h', explain: ['a', 'b'] }) },
    badT: { gen: () => ({ text: 't', table: { rows: [['a', 'b'], ['c']] }, hint: 'h', explain: ['a', 'b'] }) },
    noBlank: { gen: () => ({ text: 't', table: { rows: [['a', 'b']] }, hint: 'h', explain: ['a', 'b'] }) },
    badBox: { gen: () => ({ text: 't', plot: { type: 'boxplot', axis: [0, 10, 5], step: 1, v: [1, 5, 3, 7, 9] }, hint: 'h', explain: ['a', 'b'] }) },
    offBox: { gen: () => ({ text: 't', plot: { type: 'boxplot', axis: [0, 10, 5], step: 1, v: [1, 2.5, 3, 7, 12] }, hint: 'h', explain: ['a', 'b'] }) },
    badHist: { gen: () => ({ text: 't', plot: { type: 'hist', start: 0, width: 10, freqs: [3, 12, 1], max: 10 }, hint: 'h', explain: ['a', 'b'] }) },
    badSc: { gen: () => ({ text: 't', plot: { type: 'scatter', xr: [0, 8, 1], yr: [0, 8, 1], pts: [[1, 1], [1, 1]] }, hint: 'h', explain: ['a', 'b'] }) },
    bigSc: { gen: () => ({ text: 't', plot: { type: 'scatter', xr: [0, 30, 1], yr: [0, 8, 1], pts: [[1, 1]] }, hint: 'h', explain: ['a', 'b'] }) },
    fc: { gen: () => ({ text: 't', choices: [{ fig: DR.plotFig(qh.plot, [2, 5, 8, 4, 1]), ok: true }, { fig: DR.plotFig(qh.plot, [1, 4, 8, 5, 2]), tag: 'x', msg: 'm' }, { fig: DR.plotFig(qh.plot, [8, 5, 2, 4, 1]) }, { text: 'どれでもない' }], hint: 'h', explain: ['a', 'b'] }) },
    fcDup: { gen: () => ({ text: 't', choices: [{ fig: DR.plotFig(qh.plot, [2, 5, 8, 4, 1]), ok: true }, { fig: DR.plotFig(qh.plot, [2, 5, 8, 4, 1]) }], hint: 'h', explain: ['a', 'b'] }) } } };
  const qt = M.buildQuestion(fake, 't', U.makeRng(1));
  ok(qt.input === 'table' && qt.answers.join() === '3,7' && M.checkQuestion(qt) === null && J(qt, ['3', '7']).result === 'correct' && J(qt, ['7', '3']).mistake.tag === 'sw' && J(qt, ['3', '8']).result === 'wrong' && J(qt, ['3', '']).result === 'invalid', '表の空欄: 答えは 表から集め、ふつうの空欄と 同じように 判定する');
  const th = DR.tableHTML(qt.table, 'input'), ta = DR.tableHTML(qt.table, 'answer');
  ok(!htmlOk(th) && !htmlOk(ta) && (th.match(/class="blank"/g) || []).length === 2 && ta.indexOf('class="blank"') < 0 && ta.indexOf('<b>3</b>') > 0 && (th.match(/<tr>/g) || []).length === 4, '表の表示(入力用は 空欄 2つ、答えは 数が入る)');
  const qd = M.buildQuestion(fake, 'dev', U.makeRng(1)); ok(M.checkQuestion(qd) === null && J(qd, ['-1.5', '2.25']).result === 'correct' && DR.tableHTML(qd.table, 'input').indexOf('<sup>2</sup>') > 0, '偏差の表(小数・負の数・見出しの数式)');
  ['badT', 'noBlank', 'badBox', 'offBox', 'badHist', 'badSc', 'bigSc', 'fcDup'].forEach(b => ok(typeof M.checkQuestion(M.buildQuestion(fake, b, U.makeRng(1))) === 'string', 'こわれたデータ(' + b + ')は 問題として 出さない'));
  // 図を選ぶ4択
  const pos = {};
  for (let i = 0; i < 200; i++) {
    const c = M.buildQuestion(fake, 'fc', U.makeRng(i)), oi = c.choice.findIndex(x => x.ok); pos[oi] = 1;
    ok(M.checkQuestion(c) === null && J(c, [oi]).result === 'correct' && c.choice.every((x, k) => k === oi || J(c, [k]).result === 'wrong') && JSON.stringify(DR.answerFig(c)) === JSON.stringify(c.choice[oi].fig), '図の4択: 正しい図だけが 正解(図と 文の選択肢を まぜてもよい)');
    [qb, qh, qs].forEach(function (q0) {
      const fc = DR.asFigChoice(Object.assign({ text: 't', hint: 'h', explain: ['a', 'b'], keys: [] }, q0), U.makeRng(i));
      ok(fc && fc.input === 'choice' && !fc.plot && fc.choice.length === 4 && M.checkQuestion(fc) === null && new Set(fc.choice.map(x => JSON.stringify(x.fig))).size === 4 && fc.choice.filter(x => x.ok).length === 1, '図をかく問題(' + q0.input + ')を 図の4択に 作りかえる');
    });
  }
  ok(Object.keys(pos).length === 4, '図の4択も 毎回 並べ替える');
  const fb = DR.asFigChoice(Object.assign({ text: 't', hint: 'h', explain: ['a', 'b'], keys: [] }, qb), U.makeRng(1));
  ok(fb.choice.some(c => c.tag === 'inc') && fb.cols === 1 && /正しい図/.test(fb.text), '4択にするとき、コースの誤答の図を 先に使う');
  ok(M.newState({ name: 'あ', gender: 0, job: 'hero' }).figChoice === false, '「図の問題:えらぶ」の設定は はじめ オフ(かく)');
})();

section('エンジン: 開発用表示ではセーブしない');
(function () {
  const src = fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8');
  const sets = src.match(/localStorage\.(setItem|removeItem|clear)\(/g) || [];
  ok(sets.length === 2, 'localStorage に書くのは save() と ふりがなの 設定 saveFuri() の 2か所だけ(' + sets.length + ' か所)');
  ok(/function saveFuri\(\) \{ if \(DEV\) return; try \{ localStorage\.setItem\(FURI\.KEY, /.test(src), 'saveFuri() も 開発用表示(DEV)なら 何もしない');
  ok(/setFuri\(course\.furigana === true && \(DEV \? [^:]*: FURI\.saved\(\)\)\)/.test(src), 'ふりがなの 設定は 開発用表示では 読まない');
  ok(M.furigana.KEY.indexOf('hajimari:') !== 0, 'ふりがなの 設定の 名前は 記録と 別');
  ok(/function save\(\) \{ if \(!S \|\| DEV\) return;/.test(src), 'save() は 開発用表示(DEV)なら 何もしない');
  ok(/const DEV = \[[^\]]*'debug'[^\]]*'pad'[^\]]*\]\.some/.test(src), '&debug= や &pad= などがあれば DEV になる');
  ok(/\(DEV \? debugMain\(\) : main\(\)\)/.test(src), '開発用表示では セーブを読まない debugMain で始める');
  const dm = src.slice(src.indexOf('async function debugMain'), src.indexOf('requestAnimationFrame(frame);\n  (DEV'));
  ok(dm.length > 0 && dm.indexOf('load()') < 0 && dm.indexOf('localStorage') < 0, 'debugMain は セーブデータを 読み書きしない');
})();

/* ふりがな(コースの furigana: true。読みの 表は yomi.js)。画面での 見え方は tests/furigana.js(2026-12-26) */
section('ふりがな: 読みの 表・見本・全部の 文');
(function () {
  const F = M.furigana, Y = require('../yomi.js'), n0 = fails, J = JSON.stringify, HAN = /[\u3400-\u9fff々]/; F.setTable(Y);
  const bare = h => h.replace(/<[^>]*>/g, ''), read = s => F.cut(s).filter(x => x[1]).map(x => x[0] + ':' + x[1]).join(' ');
  const tableOk = (Y, at) => Object.keys(Y).forEach(w => { const p = F.split(w, Y[w]); ok(HAN.test(w) && !HAN.test(Y[w]) && !!p && p.every(x => HAN.test(x[0]) ? /^[ぁ-んァ-ヶー]+$/.test(x[1]) : x[1] === '') && p.map(x => x[0]).join('') === w, at + '読みの 表: ' + w + ' → ' + Y[w] + ' ' + J(p)); }); tableOk(Y, '');
  // 先生の 見本
  [['正の 数', '正:せい 数:すう'], ['同じ 数', '同:おな 数:すう'], ['数の浜', '数:すう 浜:はま'], ['わられる数', '数:すう'], ['組の 数', '組:くみ 数:かず'], ['何の 数を', '何:なん 数:かず'], ['マイナスの 数を 数えると', '数:かず 数:かぞ'], ['マイナスの 数を ひくと', '数:すう'], ['聞かれて いるのは どちらの 数か', '聞:き 数:かず'], ['どちらの 数を 100%', '数:すう'], ['聞かれて いる 数は', '聞:き 数:かず'], ['1つ分の 数', '分:ぶん 数:すう'], ['正解した 数', '正解:せいかい 数:かず'], ['準備中', '準備中:じゅんびちゅう'], ['0 の 数', '数:かず'], ['全部の 数に', '全部:ぜんぶ 数:かず'], ['全部の 数を 使って', '全部:ぜんぶ 数:すう 使:つか'], ['数え落とし', '数:かぞ 落:お'], ['何を', '何:なに'], ['上がった', '上:あ'], ['戦闘中', '戦闘中:せんとうちゅう'], ['足して', '足:た']].forEach(x => ok(read(x[0]) === x[1], '見本: ' + x[0] + ' → ' + read(x[0])));
  ok(F.html('<b title="数">足して</b> 3', null) === '<b title="数"><ruby style="--n:1">足<rt data-r="た"></rt></ruby>して</b> 3', '漢字の 所だけに 付け、タグの 中には 付けない');
  ['{分子/分母}', '√{数}', 'x^{数}', 'a_{数}'].forEach(s => { const h = U.mathHTML(s); ok(HAN.test(bare(h)) && F.html(h) === h, '数式の 中には 付けない: ' + s); });
  ['<span class="katex"><span class="mord">数</span></span>', '<svg><text>数</text></svg>'].forEach(h => ok(F.html(h) === h, '公式カードの 数式と 図には 付けない'));
  ok(F.html(U.mathHTML('分母を {1/2} に 足す')).replace(/<ruby .*?<\/ruby>/g, '').indexOf('class="mf"') > 0 && /<\/span> に <ruby [^>]*>足/.test(F.html(U.mathHTML('分母を {1/2} に 足す')).replace(/<\/?bw>/g, '')), '数式の あとの 文には 付ける');
  ok(F.html('分母は、数を 足す', null, true) === '<span class="fw"><ruby style="--n:3">分母<rt data-r="ぶんぼ"></rt></ruby>は、</span><wbr><span class="fw"><ruby style="--n:2">数<rt data-r="すう"></rt></ruby>を</span> <span class="fw"><ruby style="--n:1">足<rt data-r="た"></rt></ruby>す</span>', 'お手本と ムービーでは 言葉の とちゅうで 改行しない');
  { const rb = (w, r) => '<ruby style="--n:' + r.length + '">' + w + '<rt data-r="' + r + '"></rt></ruby>', fw = (x) => '<span class="fw">' + x + '</span>';
    ok(F.html('前の 数、c は') === rb('前', 'まえ') + 'の ' + fw(rb('数', 'すう') + '、') + 'c は', '問題文と 解説でも「数」と「、」は 行の 切れ目で はなれない: ' + F.html('前の 数、c は'));
    /* 空白を またぐ 言葉の 読みは、文節の まとまり <bw> が 入っても 同じ */
    ['正解した 数は', '全部の 数に 足す。数を 数える', '組の 数は 7400円。', '何の 数を 求めよ'].forEach(t => { const h = F.html(U.mathHTML(t)), g = F.glue(U.mathHTML(t)); ok(/<bw>/.test(h) && h.replace(/<\/?bw>/g, '') === F.html(t) && g.replace(/<\/?bw>/g, '') === F.glue(t) && F.html(U.mathHTML(t), null, true).replace(/<\/?bw>/g, '') === F.html(t, null, true), '<bw> が 入っても 読みは 同じ: ' + h); });
    ok(F.html('代金は 7400円。数は 5') === rb('代金', 'だいきん') + 'は ' + fw('7400' + rb('円', 'えん') + '。') + rb('数', 'すう') + 'は 5', '数字と すぐ後ろの 漢字(7400円)は 行の 切れ目で はなれない: ' + F.html('代金は 7400円。数は 5')); }
  { const got = [], y = F.cut('鬱な 数').pop()[1]; ok(F.html('鬱な 数', (k, s) => got.push(k + s)) === '鬱な <ruby style="--n:' + y.length + '">数<rt data-r="' + y + '"></rt></ruby>' && J(got) === J(['鬱鬱な 数']), '読みの ない 漢字は 作らずに 出し、知らせる'); }
  // コースの yomi: yomi.js の 表に 足す。同じ 言葉は コースの ほう。外すと もとに もどる
  F.addTable({ '開きます': 'ひらきます', '式の谷': 'しきのたに' }); ok(read('開きます。式の谷') === '開:ひら 式:しき 谷:たに' && read('同じ 数') === '同:おな 数:すう', 'コースの yomi を 足す・同じ 言葉は コースの ほう ' + read('開きます。式の谷'));
  F.addTable(); ok(read('開きます。式の谷') === '開:あ 式:しき', 'コースの yomi を 外すと yomi.js の 表だけ ' + read('開きます。式の谷'));
  // 文の 全部。同じ 文は 1回だけ 調べる(結果は おぼえておく。読みの 表が 変わるので、コースごとに 新しく する)
  let memo = new Map(); const use = t => { F.addTable(t); memo = new Map(); };
  const look = s => { if (!memo.has(s)) { const h = U.mathHTML(s), miss = []; const r = F.html(h, k => miss.push(k)); memo.set(s, miss.length ? '読みが ない ' + miss.join('') : bare(r) !== bare(h) ? '文が 変わる' : ''); } return memo.get(s); };
  const strs = function (o, out) { if (typeof o === 'string') { if (HAN.test(o)) out.push(o); } else if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (k !== 'rows' && k !== 'sprites' && k !== 'music' && k !== 'types') strs(o[k], out); }); return out; };
  Object.keys(M.courses).filter(c => M.courses[c].furigana).forEach(function (cid) {
    const C = M.courses[cid]; let nq = 0; if (C.yomi !== undefined) tableOk(C.yomi, cid + ' の '); use(C.yomi);
    Object.keys(C.types).forEach(function (id) { for (let i = 0; i < 500; i++) { const q = M.buildQuestion(C, id, U.makeRng(i * 7919 + 26)), bad = strs(q, []).map(s => look(s) && look(s) + ': ' + s).filter(Boolean); nq++; ok(!bad.length, cid + ' ' + id + ' ' + bad[0]); } });
    const L = strs(C, []); L.forEach(s => ok(!look(s), cid + ': ' + look(s) + ': ' + s));
    ok(L.length >= 70 && [C.title, C.subtitle].every(s => L.indexOf(s) >= 0), cid + ': コースの 文 ' + L.length);
    console.log('  ' + cid + ': 問題 ' + nq + ' 問・コースの 文 ' + L.length + ' 個' + (C.yomi ? '・コースの 読み ' + Object.keys(C.yomi).length + ' 語' : ''));
  });
  use();
  /* エンジンの 文(メニュー・道具・職業・戦闘など)。debugMain から うしろは 開発用なので 見ない。注釈は のぞく */
  const src = fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8'), body = src.slice(0, src.indexOf('async function debugMain')), lits = new Set();
  const re = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|\/(?![*\/ ])(?:[^\/\\\n\[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[gimuy]*/g; let m;
  while ((m = re.exec(body))) { const s = (m[1] || m[2] || '').replace(/\\n/g, '\n').replace(/<[^>]*>?/g, ' '); if (HAN.test(s)) lits.add(s); }
  lits.forEach(s => { const miss = F.cut(s).filter(x => x[1] === null).map(x => x[0]).join(''); ok(!miss, 'エンジンの 文: 読みが ない ' + miss + ': ' + s); });
  ok(lits.size > 300 && ['戦士', 'もどりの鈴', '称号 かくとく!', '町へ もどる', '正解!'].every(s => Array.from(lits).some(x => x.indexOf(s) >= 0)), 'エンジンの 文 ' + lits.size);
  /* コースを えらぶ 画面。ここでは コースの ファイルを 読まないので、yomi.js の 表だけで 読めること。一覧に 出さない 大地(draft)の 題名は、公開する ときに 調べる */
  { const page = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), said = (page.match(/fr\('([^'<]+)', top/g) || []).map(s => s.slice(4, s.lastIndexOf("'"))); ok(said.length === 3, '大地を えらぶ 画面の 題と 文 ' + J(said)); said.forEach(s => ok(!look(s), '大地を えらぶ 画面: ' + look(s) + ': ' + s)); }
  LIST.forEach(c => { if (M.courses[c.id]) ok(!!c.furigana === !!M.courses[c.id].furigana, 'コースを えらぶ 画面の furigana が コースと そろう: ' + c.id); if (c.furigana && !c.draft) ok(!look(c.title) && !look(c.sub), 'コースを えらぶ 画面: ' + look(c.title) + look(c.sub)); });
  if (fails === n0) console.log('  読みの 表 ' + Object.keys(Y).length + ' 語、エンジンの 文 ' + lits.size + ' 個: すべての 漢字に 読みが 付く');
})();

/* math-rpg と 同じ t-immr9.github.io で 公開するので、ブラウザの 保存場所が 同じになる。
   保存の名前が 同じだと、生徒の 考査用の 記録を こわす(2026-12-25)。 */
section('保存の名前: math-rpg と 同じ名前を 使わない');
['engine.js', 'index.html'].forEach(function (f) {
  const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  ['mathrpg:', 'mathpet:'].forEach(function (k) { ok(src.indexOf(k) < 0, f + ' に math-rpg の 保存の名前「' + k + '」が 残っている'); });
});

section('エンジン: こわれた問題・こわれた階でも 止まらない');
(function () {
  // ダンジョン: 作り直しの上限に達したら「安全な階」になる
  const sf = D.genFloor(123, { tries: 0 }), sd = D.bfs(sf.grid, sf.start);
  ok(sf.safe === true && sd[sf.exit.y][sf.exit.x] > 0 && sf.chests.length === 1 && sd[sf.chests[0].y][sf.chests[0].x] > 0, '上限に達したら 安全な階(階段と宝箱に 行ける)');
  ok(sf.grid[sf.start.y][sf.start.x] === D.T.BACK && sf.grid[sf.exit.y][sf.exit.x] === D.T.NEXT, '安全な階にも 入口と 次の階段がある');
  let threw = false; try { D.genFloor(NaN); D.genFloor(-1); D.genFloor(1e15); D.genFloor(5, { w: 27, h: 21, tries: 3 }); } catch (e) { threw = true; }
  ok(!threw, 'ダンジョン生成は どんな種でも 例外を出さない');
  // 問題: 例外を出す型・□ が問題文にある型は 使わず、同じ敵の ほかの型にする
  const good = { text: 'つぎの値を求めよ。', expr: '2^3', form: '□', answers: ['8'], hint: 'h', explain: ['a', 'b'], mistakes: [] };
  const fake = { types: {
    boom: { gen: function () { throw new Error('boom'); } },
    blankText: { gen: function () { return Object.assign({}, good, { text: '□ に入る数を答えよ。' }); } },
    count: { gen: function () { return Object.assign({}, good, { form: '□ + □' }); } },
    badAns: { gen: function () { return Object.assign({}, good, { answers: ['8//2'] }); } },
    badMark: { gen: function () { return Object.assign({}, good, { explain: ['{1/2', 'b'] }); } },
    nothing: { gen: function () { return null; } },
    fine: { gen: function () { return Object.assign({}, good); } } } };
  let k = 0; const seedFn = () => ++k;
  ['boom', 'blankText', 'count', 'badAns', 'badMark', 'nothing'].forEach(function (bad) {
    let q = null, t = false; try { q = M.safeQuestion(fake, [bad, 'fine'], bad, seedFn); } catch (e) { t = true; }
    ok(!t && q && q.type === 'fine', 'こわれた型(' + bad + ')は とばして 別の型の問題にする');
    let q2 = 'x', t2 = false; try { q2 = M.safeQuestion(fake, [bad], bad, seedFn); } catch (e) { t2 = true; }
    ok(!t2 && q2 === null, 'こわれた型(' + bad + ')しかなければ null(戦闘は 安全に終わる)');
  });
  ok(M.checkQuestion(M.buildQuestion(fake, 'fine', U.makeRng(1))) === null, '正しい問題は 通る');
  ok(/□/.test(M.checkQuestion(M.buildQuestion(fake, 'blankText', U.makeRng(1))) || ''), '問題文の □ を 見つける');
  // 道探し: 囲まれている・盤の外・1マスだけ でも 止まらない
  const wall = (x, y) => !(x === 2 && y === 2);
  const r1 = M.path.find(5, 5, wall, { x: 2, y: 2 }, { x: 4, y: 4 });
  ok(r1.path.length === 0 && r1.goal.x === 2 && r1.goal.y === 2, '囲まれていたら その場に とどまる');
  const r2 = M.path.find(1, 1, () => false, { x: 0, y: 0 }, { x: 99, y: -99 });
  ok(r2.path.length === 0, '1マスだけの盤でも 止まらない');
  const r3 = M.path.find(40, 40, () => false, { x: 0, y: 0 }, { x: 1000, y: 1000 }, () => true);
  ok(r3.path.length <= 78 && r3.goal.x >= 0 && r3.goal.y >= 0, '盤の外をタップしても 盤の中で止まる');
})();

/* ---------- 敵の出現(2026-12: 1つの階で 出会う敵は ENCOUNTER.floorFoes 体まで)---------- */
/* 階段まで まっすぐ 進んだときに 1つの階で 出会う敵の数を、本物の階(genFloor)と engine.js の 出現の決まりで 数える。
   engine.js の encounter と 同じ数え方: 階に 入ると floorStart 歩、出会うたびに dungeon 歩。にげても 1体。floorFoes 体で 出なくなる。乱数は 種で 固定 */
const EN = M.ENCOUNTER;
function floorBattles(steps, rng) {
  const pick = r => r[0] + Math.floor(rng.next() * (r[1] - r[0] + 1));
  let left = pick(EN.floorStart), n = 0;
  for (let s = 0; s < steps && n < EN.floorFoes; s++) if (--left <= 0) { n++; left = pick(EN.dungeon); }
  return n;
}
const STRAIGHT = (function () {
  section('敵の出現');
  const rng = U.makeRng(20261219); let sum = 0, max = 0; const N = 2000;
  for (let i = 0; i < N; i++) { const f = D.genFloor((i * 2654435761) >>> 0), st = D.bfs(f.grid, f.start)[f.exit.y][f.exit.x], b = floorBattles(st, rng); sum += b; max = Math.max(max, b); }
  const avg = sum / N;
  ok(EN.floorFoes >= 1 && EN.floorFoes <= 4, '1つの階で 出会う敵は 1〜4体まで(' + EN.floorFoes + ')');
  ok(EN.field[0] >= 8 && EN.dungeon[0] >= 6 && EN.floorStart[0] >= 4, '敵の間隔が 前(4〜9歩)より 広い(草原 ' + EN.field.join('〜') + '、ダンジョン ' + EN.dungeon.join('〜') + ' 歩)');
  ok(max <= EN.floorFoes, '1つの階で 出会う敵は ' + EN.floorFoes + '体まで(最大 ' + max + ')');
  ok(avg >= 1.5 && avg <= EN.floorFoes, '階段まで まっすぐ 進むと 1つの階で 平均 ' + avg.toFixed(2) + ' 体(1.5〜' + EN.floorFoes + ')');
  console.log('  階段まで まっすぐ: 1つの階で 平均 ' + avg.toFixed(2) + ' 体 / ザコの 経験値・ゴールド ×' + M.FOE_REWARD);
  ok(R.xpOf({ level: 5, hp: 1 }) === Math.round(19 * M.FOE_REWARD) && R.xpOf({ level: 5, hp: 1, boss: true }) === 19, 'ザコだけ 経験値が ×' + M.FOE_REWARD + '(ボスは そのまま)');
  return avg;
})();

/* ---------- 2〜4. コースごと ---------- */
const ids = Object.keys(M.courses);
ok(ids.length > 0, 'コースが 1つ以上ある');
let cardTex = 0;                     // 公式カードの KaTeX の 数式の 数(全コースの 合計)
/* 図(geo)の 中の 文字の 一覧 [{ s: 図の 文字, tex: KaTeX の 書き方 }](公式カードの 図の 検査用。角の 印の 空の ラベルは のぞく) */
function figLabels(f) {
  const out = [];
  (f.items || []).forEach(it => {
    if (it.t === 'text') out.push({ s: String(it.s), tex: it.tex });
    else if ((it.t === 'point' || it.t === 'seg' || it.t === 'angle') && it.label !== undefined && String(it.label) !== '') out.push({ s: String(it.label), tex: it.tex });
    else if (it.t === 'axis') { const tx = it.tex || {}; out.push({ s: it.xl || 'x', tex: tx.x }); if (it.y) out.push({ s: it.yl || 'y', tex: tx.y }, { s: 'O', tex: tx.O }); }
  });
  return out;
}
function figTexOf(f) { return figLabels(f).filter(l => l.tex !== undefined); }
ids.forEach(function (cid) {
  const C = M.courses[cid];
  console.log('\n══════ コース: ' + cid + '(' + C.title + ') ══════');

  section('問題の型(各 400 問)');
  const usedTypes = {};
  Object.keys(C.enemies).forEach(id => { const E = C.enemies[id]; E.types.concat(E.phase2 ? E.phase2.types : []).forEach(r => { usedTypes[typeof r === 'string' ? r : r.type] = 1; }); });
  const refs = [];
  Object.keys(C.types).forEach(id => refs.push(id));
  Object.keys(C.enemies).forEach(id => { const E = C.enemies[id]; E.types.concat(E.phase2 ? E.phase2.types : []).forEach(r => { if (typeof r !== 'string') refs.push(r); }); });
  refs.forEach(function (ref) {
    const id = typeof ref === 'string' ? ref : ref.type, label = typeof ref === 'string' ? id : id + JSON.stringify(ref.opt);
    const t = C.types[id];
    if (!ok(!!t, '型 ' + id + ' が 定義されている')) return;
    ok(typeof t.name === 'string' && typeof t.level === 'number', label + ': name と level がある');
    if (typeof ref === 'string') ok(usedTypes[id], label + ': どの敵にも 使われていない');
    let withMistake = 0; const variety = {}, before = fails, kinds = {}, shown = {}, fcPos = {};
    for (let i = 0; i < 400 && fails - before < 6; i++) {
      const q = tryDo(label + ' #' + i + ' の生成', () => M.buildQuestion(C, ref, U.makeRng(1000 + i * 7919)));
      if (!q) continue;
      const tag = label + ' #' + i;
      renderOk(tag + ' text', q.text);
      if (q.expr !== undefined) renderOk(tag + ' expr', q.expr);
      const cq = M.checkQuestion(q);
      if (!ok(cq === null, tag + ': 画面に出せる形(' + cq + ')')) continue;
      renderOk(tag + ' hint', q.hint);
      ok(Array.isArray(q.explain) && q.explain.length >= 2 && q.explain.length <= 3, tag + ': 解説は 2〜3行');
      (q.explain || []).forEach((l, k) => renderOk(tag + ' 解説' + (k + 1), l));
      // 「{ × 180°/4}」のように、かける数の ない × が 分数・行の はじめに 来ていない(2026-12 deg-rad の 表示の 不具合。「÷ a = × {1/a}」のような 書き方は よい)
      (q.explain || []).forEach((l, k) => ok(!/(^|\{)\s*×/.test(String(l)), tag + ' 解説' + (k + 1) + ': かける数の ない ×(' + l + ')'));
      if (q.fig) { const fe = figOk(tryDo(tag + ' 図', () => M.figure.svg(q.fig))); ok(!fe, tag + ' 図: ' + fe); }
      ok(q.keys.length <= (q.input === 'ineq' ? 3 : 4) && q.keys.every(k => ['√', 'π', '分数', '+', '<', '>', '.', '±', 'α', 'β'].indexOf(k) >= 0), tag + ': 追加キーは 4つまで(不等式は 3つまで)・決まった名前');
      renderOk(tag + ' 正解の表示', M.answerText(q));
      /* 有理化がいる 答え: 1/√3 の形でも 正解。answerShow は answers と 同じ値 */
      if (q.input === 'form') {
        const alt = q.answers.map(a => { const m = /^(-?)(\d*)√(\d+)\/(\d+)$/.exec(a); if (!m) return a; const h = (x, y) => y ? h(y, x % y) : x, g = h(+m[3], +m[4]), r = m[3] / g, k = m[4] / g; return g === 1 ? a : m[1] + (r > 1 ? m[2] + '√' + r : m[2] || '1') + '/' + (k > 1 ? k : '') + '√' + g; });
        if (alt.join() !== q.answers.join()) ok(M.judgeAny(q, alt).result === 'correct', tag + ': ' + alt.join('、') + ' も 正解');
        if (q.answerShow) { ok(q.answerShow.length === q.answers.length, tag + ': answerShow の 数'); q.answerShow.forEach((x, i) => { if (x) x.replace(/\)$/, '').split('(= ').forEach(y => { const v = U.parseValue(y.replace(/[{}]/g, '')), w = U.parseValue(q.answers[i]); ok(v && w && v.key === w.key, tag + ': 表示 ' + x + ' は 答え ' + q.answers[i] + ' と 同じ値'); }); }); }
      }
      ok(M.judgeAny(q, M.correctInput(q)).result === 'correct', tag + ': 正解を入れると 正解になる');
      ok(M.judgeAny(q, M.wrongInput(q)).result === 'wrong', tag + ': まちがいを入れると 不正解になる');
      kinds[q.input] = 1;
      if (q.input === 'form' || q.input === 'table') {
        if (q.input === 'form' && !renderOk(tag + ' form', q.form, true)) continue;
        if (q.input === 'table') ['input', 'answer'].forEach(md => { const te = htmlOk(M.draw.tableHTML(q.table, md)); ok(!te, tag + ' 表: ' + te); });
        // 入力画面と同じ組み立てで、空欄の数が 答えの数と 同じ(ちがうと 入力画面が止まる)
        const ui = U.mathHTML(q.text) + (q.expr ? U.mathHTML(q.expr) : '') + (q.input === 'form' ? U.mathHTML(q.form, true) : M.draw.tableHTML(q.table, 'input')) + U.mathHTML(q.hint || '');
        ok((ui.match(/class="blank"/g) || []).length === q.answers.length, tag + ': 入力画面の空欄の数が 答えの数と ちがう');
        const vals = q.answers.map(U.parseValue);
        if (!ok(vals.every(v => v), tag + ': 答えの書き方が正しい ' + JSON.stringify(q.answers))) continue;
        ok(vals.every(v => v.simple), tag + ': 答えは 最も簡単な形 ' + JSON.stringify(q.answers));
        ok(q.answers.every(a => typeable(a, q.keys)), tag + ': 答えを キーで入力できる ' + JSON.stringify(q.answers) + ' keys=' + q.keys.join(''));
        // 正解の数値を、別の計算(Math の関数)と つきあわせる
        if (q.num) {
          ok(q.num.length === vals.length && q.num.every((x, k) => x === null || (isFinite(x) && Math.abs(vals[k].num - x) <= 1e-7 * Math.max(1, Math.abs(x)))),
            tag + ': 正解の値が 検算と合う ' + JSON.stringify(q.answers) + ' ≠ ' + JSON.stringify(q.num) + '  ' + (q.expr || q.form));
        } else if (q.verify) {
          ok(tryDo(tag + ' verify', () => q.verify(vals.map(v => v.num), q.answers)) === true, tag + ': 正解が 検算(verify)を通る ' + JSON.stringify(q.answers) + '  ' + (q.expr || q.form));
        } else ok(t.noNum === true, tag + ': num か verify が必要(公式の穴うめなどは noNum:true)');
        // よくある誤答
        if (q.mistakes.length) withMistake++;
        q.mistakes.forEach(function (m, k) {
          const mt = tag + ' 誤答' + (k + 1);
          if (!ok(m && Array.isArray(m.answers) && m.answers.length === q.answers.length && typeof m.tag === 'string' && m.tag && typeof m.msg === 'string', mt + ': answers・tag・msg がある')) return;
          renderOk(mt + ' ひとこと', m.msg);
          const full = m.answers.map((a, x) => a === '*' ? q.answers[x] : a);
          if (!ok(full.every(a => U.parseValue(a)), mt + ': 書き方が正しい ' + JSON.stringify(m.answers))) return;
          ok(m.answers.every(a => typeable(a, q.keys)), mt + ': キーで入力できる ' + JSON.stringify(m.answers));
          const r = U.judge(q, full).result;
          ok(r === 'wrong', mt + ': 正解と同じ値に なっている ' + JSON.stringify(m.answers) + ' (正解 ' + JSON.stringify(q.answers) + ')');
          if (r === 'wrong') { const jm = U.judge(q, full).mistake; ok(!!jm, mt + ': 入力すると 診断が出る'); }
        });
      } else if (q.input === 'choice') {
        const it = q.choice, okIdx = M.correctInput(q);
        shown[it.findIndex(c => c.ok) + ':' + it.map(c => c.text || 'fig').join('|')] = 1;
        it.forEach(function (c, k) {
          if (c.text) renderOk(tag + ' 選択肢' + (k + 1), c.text);
          if (c.fig) { const fe = figOk(tryDo(tag + ' 選択肢の図', () => M.figure.svg(c.fig))); ok(!fe, tag + ' 選択肢' + (k + 1) + 'の図: ' + fe); }
          ok(!!(c.text || c.fig), tag + ': 選択肢に 文か 図がある');
          if (c.ok) return;
          const j = M.judgeAny(q, [k]);
          ok(j.result === 'wrong', tag + ': まちがいの選択肢「' + c.text + '」だけを選ぶと 不正解');
          if (c.tag) { ok(j.mistake && j.mistake.tag === c.tag && typeof c.msg === 'string' && c.msg.length > 0, tag + ': 選択肢「' + c.text + '」に ひとこと(msg)がある'); renderOk(tag + ' 選択肢のひとこと', c.msg); }
        });
        if (it.some(c => !c.ok && c.tag)) withMistake++;
        ok(M.judgeAny(q, it.map((_, k) => k)).result === 'wrong', tag + ': 全部選ぶと 不正解');
        if (q.multi) { if (okIdx.length > 1) ok(M.judgeAny(q, okIdx.slice(1)).result === 'wrong', tag + ': 一部だけ選ぶと 不正解'); }
        else ok(okIdx.length === 1, tag + ': 正解は 1つ(複数なら multi になる)');
        if (q.verify) ok(tryDo(tag + ' verify', () => q.verify()) === true, tag + ': 正解の選択肢が 検算(verify)を通る');
      } else if (q.input === 'order') {
        const n = q.order.length;
        shown[q.orderShow.join('')] = 1;
        q.order.forEach((x, k) => renderOk(tag + ' 手順' + (k + 1), x));
        if (n <= 5) perms(n).forEach(pm => ok((M.judgeAny(q, pm).result === 'correct') === pm.every((x, k) => x === k), tag + ': 正しい順だけが 正解'));
        if (q.mistakes.length) withMistake++;
        q.mistakes.forEach(function (m, k) {
          const mt = tag + ' 誤答' + (k + 1);
          if (!ok(Array.isArray(m.order) && typeof m.tag === 'string' && m.tag && typeof m.msg === 'string' && m.msg, mt + ': order・tag・msg がある')) return;
          renderOk(mt + ' ひとこと', m.msg);
          const j = M.judgeAny(q, m.order);
          ok(j.result === 'wrong' && !!j.mistake, mt + ': 正解と同じ順に なっている、または 診断が出ない');
        });
      } else if (q.plot) {
        /* 図をかく入力(箱ひげ図・ヒストグラム・散布図) */
        const pl = q.plot, ci = M.correctInput(q), DR = M.draw, g = DR.geom;
        kinds.draw = 1; withMistake++;                         // まちがいの種類は エンジンが 自動で見分ける
        const e1 = figOk(DR.svg(pl, pl.type === 'boxplot' ? [null, null, null, null, null] : pl.type === 'hist' ? pl.freqs.map(() => 0) : [], 0)), e2 = figOk(DR.svg(pl, ci, 1)), e3 = figOk(M.figure.svg(DR.answerFig(q)));
        ok(!e1 && !e2 && !e3, tag + ': かく図・正しい図が くずれている ' + (e1 || e2 || e3));
        // 目盛りから 少しずれた所(間隔の 4割)を タップしても、正しい値が入る
        [-0.4, 0, 0.4].forEach(function (off) {
          let tapped;
          if (pl.type === 'boxplot') { const sp = DR.boxX(pl, pl.axis[0] + DR.step(pl)) - DR.boxX(pl, pl.axis[0]); tapped = ci.map(v => DR.boxHit(pl, DR.boxX(pl, v) + off * sp)); ok(sp >= 4.4, tag + ': 箱ひげ図の 置ける位置の間隔が せますぎる(' + sp.toFixed(1) + ')'); }
          else if (pl.type === 'hist') {
            const bw = (g.hist.W - g.hist.l - g.hist.r) / pl.freqs.length, un = (g.hist.H - g.hist.t - g.hist.b) / DR.histMax(pl);
            tapped = ci.map((v, k) => { const ps = DR.histPos(pl, k, v), h = DR.histHit(pl, ps[0] + off * bw, ps[1] + off * un); return h && h.i === k ? h.v : -1; });
            ok(bw >= 30 && un >= 9, tag + ': ヒストグラムの 柱の幅・1目盛りの高さが 小さすぎる(' + bw.toFixed(0) + '、' + un.toFixed(1) + ')');
          } else {
            const sx = DR.scPos(pl, pl.xr[0] + pl.xr[2], pl.yr[0])[0] - DR.scPos(pl, pl.xr[0], pl.yr[0])[0], sy = DR.scPos(pl, pl.xr[0], pl.yr[0])[1] - DR.scPos(pl, pl.xr[0], pl.yr[0] + pl.yr[2])[1];
            tapped = ci.map(pt => { const ps = DR.scPos(pl, pt[0], pt[1]); return DR.scHit(pl, ps[0] + off * sx, ps[1] - off * sy) || [NaN, NaN]; });
            ok(sx >= 25 && sy >= 25, tag + ': 散布図の 方眼の間隔が せますぎる(' + sx.toFixed(0) + ')');
          }
          ok(M.judgeAny(q, tapped).result === 'correct', tag + ': 図の上をタップして 正解を かける(ずれ ' + off + ')');
        });
        const jw = M.judgeAny(q, M.wrongInput(q));
        ok(jw.mistake && jw.mistake.tag && jw.mistake.msg, tag + ': まちがえた図には ひとことが出る') && renderOk(tag + ' 図のひとこと', jw.mistake.msg);
        q.mistakes.forEach(function (m, k) {
          const mv = m.v || m.freqs || m.pts, j = M.judgeAny(q, mv);
          ok(typeof m.tag === 'string' && m.tag && typeof m.msg === 'string' && m.msg && j.result === 'wrong' && j.mistake === m, tag + ' 誤答' + (k + 1) + ': 正解と同じ図に なっている、または 診断が出ない');
          renderOk(tag + ' 誤答' + (k + 1) + ' ひとこと', m.msg);
        });
        // 図を選ぶ4択に 作りかえられる(かくのが むずかしい端末用)
        const fc = DR.asFigChoice(q, U.makeRng(i * 13 + 3));
        if (ok(!!fc && M.checkQuestion(fc) === null, tag + ': 図を選ぶ4択に 作りかえられる(' + (fc ? M.checkQuestion(fc) : 'まちがいの図が 3つ 作れない') + ')')) {
          const oi = fc.choice.findIndex(c => c.ok); fcPos[oi] = 1;
          ok(fc.choice.length === 4 && fc.choice.filter(c => c.ok).length === 1 && new Set(fc.choice.map(c => JSON.stringify(c.fig))).size === 4, tag + ': 4つの図が すべて ちがい、正解は 1つ');
          ok(JSON.stringify(fc.choice[oi].fig) === JSON.stringify(DR.answerFig(q)) && M.judgeAny(fc, [oi]).result === 'correct' && fc.choice.every((c, k) => k === oi || (M.judgeAny(fc, [k]).result === 'wrong' && !!M.judgeAny(fc, [k]).mistake)), tag + ': 4択でも 正しい図だけが 正解');
          fc.choice.forEach(c => { const fe = figOk(M.figure.svg(c.fig)); ok(!fe, tag + ' 4択の図: ' + fe); });
        }
        if (q.verify) ok(tryDo(tag + ' verify', () => q.verify()) === true, tag + ': 正しい図のデータが 検算(verify)を通る');
        else ok(t.noNum === true, tag + ': 図をかく問題には verify が必要');
      } else {
        const sl = q.sol, LT = q.letters, vs = [sl.a, sl.b].filter(x => x !== undefined), nums = vs.map(x => U.parseValue(x).letter ? LT[x] : U.parseValue(x).num);
        ok(vs.every(x => U.parseValue(x).simple && typeable(x, q.keys)), tag + ': 不等式の値は 最も簡単な形で、キーで入力できる ' + JSON.stringify(vs));
        const xs = [0, -1000, 1000, 0.123];
        // 境界ちょうどの数は、√ を含まない値のときだけ 代入する(√ を含む値は 小数にすると ごくわずかに ずれるため、すぐ前後の数で 確かめる)
        nums.forEach((v, k) => { if (vs[k].indexOf('√') < 0) xs.push(v); xs.push(v - 1e-6, v + 1e-6, v - 0.5, v + 0.5, v - 7, v + 7); });
        if (nums.length === 2) xs.push((nums[0] + nums[1]) / 2);
        // 正解の範囲を、もとの不等式に 数を代入して 確かめる
        if (typeof q.inside === 'function') xs.forEach(x => ok(M.sol.contains(sl, x, LT) === !!q.inside(x), tag + ': x = ' + x + ' が 答えの範囲に 入るかどうかが、もとの不等式と 合わない  ' + (q.expr || '') + ' → ' + M.answerText(q)));
        else ok(t.noNum === true, tag + ': 不等式の問題には inside(x)(もとの条件を 代入して確かめる関数)が必要');
        // ほかの形・等号の有無を 入れたとき、同じ範囲のときだけ 正解になる
        const a0 = vs[0] || '0', b0 = vs[1] || (Number.isInteger(nums[0] === undefined ? 0 : nums[0]) ? String((nums[0] === undefined ? 0 : nums[0]) + 1) : null);
        M.sol.shapes.forEach(k => [false, true].forEach(function (eq) {
          if (b0 === null && ['between', 'outside'].indexOf(k) >= 0) return;
          const inp = { kind: k, eq: eq, raws: ['between', 'outside'].indexOf(k) >= 0 ? [a0, b0] : ['all', 'none'].indexOf(k) >= 0 ? [] : [a0] };
          const mine = { kind: k, eq: eq, a: inp.raws[0], b: inp.raws[1] }, nv = r => (U.parseValue(r).letter ? LT[r] : U.parseValue(r).num), pts = xs.concat([nv(a0), b0 === null ? 0 : nv(b0), nv(a0) + 1e-6, nv(a0) - 1e-6]);
          const same = pts.every(x => M.sol.contains(mine, x, LT) === M.sol.contains(sl, x, LT));
          ok((M.judgeAny(q, inp).result === 'correct') === same, tag + ': 「' + M.sol.markup(mine, q.solVar) + '」の判定が おかしい(正解 ' + M.answerText(q) + ')');
        }));
        if (q.mistakes.length) withMistake++;
        q.mistakes.forEach(function (m, k) {
          const mt = tag + ' 誤答' + (k + 1);
          if (!ok(m.sol && typeof m.tag === 'string' && m.tag && typeof m.msg === 'string' && m.msg, mt + ': sol・tag・msg がある')) return;
          renderOk(mt + ' ひとこと', m.msg);
          const pickV = (x, d) => (x !== undefined && x !== '*') ? x : d;
          const inp = { kind: m.sol.kind, eq: m.sol.eq === undefined ? !!sl.eq : !!m.sol.eq, raws: [pickV(m.sol.a, a0), pickV(m.sol.b, b0 || '1')].slice(0, { between: 2, outside: 2, all: 0, none: 0 }[m.sol.kind] === undefined ? 1 : { between: 2, outside: 2, all: 0, none: 0 }[m.sol.kind]) };
          ok(inp.raws.every(x => typeable(x, q.keys)), mt + ': キーで入力できる ' + JSON.stringify(inp.raws));
          const j = M.judgeAny(q, inp);
          ok(j.result === 'wrong' && !!j.mistake, mt + ': 正解と同じ範囲に なっている、または 診断が出ない(' + M.sol.markup({ kind: inp.kind, eq: inp.eq, a: inp.raws[0], b: inp.raws[1] }) + ')');
        });
      }
      variety[(q.expr || '') + '|' + q.text + '|' + M.answerText(q) + '|' + (q.fig ? JSON.stringify(q.fig).length : '')] = 1;
    }
    if (kinds.choice) ok(Object.keys(shown).length >= 2, label + ': 選択肢の並びが 毎回 変わる');
    if (kinds.order) ok(Object.keys(shown).length >= 2, label + ': 並べ替えの 出し方が 毎回 変わる');
    if (kinds.draw) ok(Object.keys(fcPos).length >= 3, label + ': 図を選ぶ4択にしたとき、正解の位置が 毎回 変わる');
    ok(withMistake > 0 || ((SPEC[C.id] || {}).noMistake || []).indexOf(id) >= 0, label + ': よくある誤答のデータが 1つもない');
    ok(Object.keys(variety).length >= 4, label + ': 問題の種類が 少なすぎる(' + Object.keys(variety).length + ' 通り)');
  });
  console.log('  型 ' + Object.keys(C.types).length + ' 種類を 検査');

  /* pet.basic(草原の型 → 単元。公式カードの 割りふりで 使う): 型が あり、単元は はじめから 入れる ダンジョン */
  if (C.pet && C.pet.basic) Object.keys(C.pet.basic).forEach(t => ok(!!C.types[t] && [].concat(C.pet.basic[t]).every(u => !!C.dungeons[u] && !C.dungeons[u].extra && !C.dungeons[u].need), cid + ' の pet.basic: ' + t));
  /* 公式カード(cards。書き方は docs/course-format.md)。カードの ある コースだけ 調べる */
  if (C.cards) {
    section('公式カード');
    const cm = M.cardMap(C), cids = Object.keys(C.cards);
    cids.forEach(function (id) {
      const c = C.cards[id];
      ok(!!C.dungeons[id] || Object.keys(C.cardOf || {}).some(t => [].concat(C.cardOf[t]).indexOf(id) >= 0), 'カード ' + id + ': ダンジョンID か cardOf で 使われている');
      ok(typeof c.name === 'string' && c.name.length > 0, 'カード ' + id + ': name がある');
      ok(Array.isArray(c.lines) && c.lines.length >= 1 && c.lines.length <= 8, 'カード ' + id + ': 公式(lines)は 1〜8行');
      ok(c.ex === undefined || (Array.isArray(c.ex) && c.ex.length <= 4), 'カード ' + id + ': 例(ex)は 4行まで');
      // 文面は KaTeX の 書き方: $…$ の 中が 数式(KaTeX で 表示できる。日本語は \text{…} の 中だけ)、外は 文字(数式の 記号を 残さない)
      (c.lines || []).concat(c.ex || []).forEach((l, k) => {
        const tag = 'カード ' + id + ' ' + (k + 1) + '行目';
        if (!ok(typeof l === 'string' && l.length > 0, tag + ': 文字列が ある')) return;
        ok(!/□/.test(l), tag + ': □ を 書かない');
        const parts = l.split('$');
        if (!ok(parts.length % 2 === 1, tag + ': $ が 2つずつ 対に なっている「' + l + '」')) return;
        parts.forEach((s, i) => {
          if (i % 2) {
            ok(s.trim().length > 0, tag + ': 空の $$ が ある');
            if (KX) { try { KX.renderToString(s, { throwOnError: true, strict: 'error' }); cardTex++; } catch (e) { ok(false, tag + ': KaTeX で 表示できない「' + s + '」(' + e.message + ')'); } }
          } else ok(!/[\\^_{}]/.test(s) && !/undefined|NaN/.test(s), tag + ': $ の 外に 数式の 記号(\\ ^ _ { })が 残っている「' + s + '」');
        });
        if (KX) { const h = M.cardLineHTML(l, KX); ok(h.indexOf('katex-error') < 0 && (parts.length === 1 || h.indexOf('class="katex"') >= 0), tag + ': エンジンの 表示(cardLineHTML)で 数式が 出る'); }
      });
      // カードの 図(figs。なくてもよい):問題の図と 同じ しくみ(figureSVG)で かける。2つまで
      if (c.figs !== undefined && ok(Array.isArray(c.figs) && c.figs.length >= 1 && c.figs.length <= 2, 'カード ' + id + ': 図(figs)は 1〜2個の 配列')) {
        c.figs.forEach((f, k) => {
          let s = ''; try { s = M.figure.svg(f); } catch (e) { s = 'ERR ' + e.message; }
          ok(/^<svg /.test(s) && !/NaN|undefined|Infinity/.test(s), 'カード ' + id + ' の 図 ' + (k + 1) + ': かける(' + s.slice(0, 60) + ')');
          ok(!/□/.test(JSON.stringify(f)), 'カード ' + id + ' の 図 ' + (k + 1) + ': □ を 書かない');
          // 図の 文字の KaTeX(tex)は strict で 表示できる(日本語は \text の 中だけ)。KaTeX が なくても 読めるよう ふつうの 文字も 図に かく
          figTexOf(f).forEach(l => {
            const tag = 'カード ' + id + ' の 図 ' + (k + 1) + ' の 文字「' + l.s + '」';
            if (!ok(typeof l.tex === 'string' && l.tex.trim().length > 0 && l.tex.indexOf('$') < 0, tag + ': tex は $ の ない 文字列')) return;
            if (KX) { try { KX.renderToString(l.tex, { throwOnError: true, strict: 'error' }); cardTex++; } catch (e) { ok(false, tag + ': KaTeX で 表示できない「' + l.tex + '」(' + e.message + ')'); } }
            ok(s.indexOf('data-tex="' + l.tex.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') + '"') >= 0, tag + ': 図の 文字に KaTeX の 印(data-tex)が 付く');
          });
          // カードの 図の 文字は 全部 KaTeX(2026-12-19 先生の指示。角の 印の 空の ラベルは のぞく)。点の 名前は 立てた字、日本語は \text(太字)の 中
          const all = figLabels(f), tx = figTexOf(f), fg = 'カード ' + id + ' の 図 ' + (k + 1);
          ok(all.length > 0 && all.length === tx.length, fg + ': 文字が 全部 KaTeX(' + tx.length + ' / ' + all.length + '。ない文字: ' + all.filter(l => !l.tex).map(l => l.s).join(',') + ')');
          tx.forEach(l => {
            if (/^[A-Z]$/.test(l.s) && l.s !== 'R') ok(l.tex === '\\mathrm{' + l.s + '}', fg + ': 点 ' + l.s + ' は 立てた字(\\mathrm)');
            const jp = (l.s.match(/[ぁ-んァ-ン一-龥ー]/g) || []).join(''), inText = (String(l.tex).match(/\\text\{[^}]*\}/g) || []).join('');
            if (jp) ok(jp.split('').every(ch => inText.indexOf(ch) >= 0), fg + ': 「' + l.s + '」の 日本語は \\text の 中(太字)');
          });
        });
        const fh = M.cardFigsHTML(c);
        ok(/^<div class="cfig">/.test(fh) && (fh.match(/<div class="cfw"/g) || []).length === c.figs.length && !/visibility/.test(fh), 'カード ' + id + ': 図は KaTeX が なくても ふつうの 文字で 出る(cardFigsHTML)');
      }
    });
    /* 公式の巻物は、同じ ID の カードを 開く(2026-12-20 先生の承認ずみ)。カードの ある コースでは 巻物と カードが 1対1 */
    if ((C.scrolls || []).length) {
      const si = C.scrolls.map(s => s.id).sort().join(','), ci = Object.keys(C.cards).sort().join(',');
      ok(si === ci, C.id + ': 巻物と 公式カードが 1対1(巻物 ' + si + ' / カード ' + ci + ')');
      ok(C.scrolls.every(s => Array.isArray(s.lines) && s.lines.length > 0), C.id + ': 巻物の 文も 残す(カードの ない とき・KaTeX が 読みこめない ときに 出す)');
    }
    // 発展(隠しダンジョン)だけの型を のぞいて、草原・ダンジョン・魔王の城の 全部の型に カードが ある
    const inExtra = {}, inMain = {};
    const mark = (o, e) => { const E = C.enemies[e]; if (E) E.types.concat(E.phase2 ? E.phase2.types : []).forEach(r => { o[typeof r === 'string' ? r : r.type] = 1; }); };
    Object.keys(C.dungeons).forEach(did => { const d = C.dungeons[did]; [d.boss].concat(...d.floors.map(f => f.enemies)).forEach(e => mark(d.extra ? inExtra : inMain, e)); });
    Object.keys(C.zones || {}).forEach(z => C.zones[z].enemies.forEach(e => mark(inMain, e)));
    const miss = Object.keys(inMain).filter(t => !cm[t]);
    ok(miss.length === 0, '発展以外の 全部の型に 公式カードが ある(ない型: ' + miss.join(',') + ')');
    Object.keys(cm).forEach(t => ok(!!C.types[t] && cm[t].every(id => !!C.cards[id]), '型 ' + t + ' の カードが ある'));
    console.log('  カード ' + cids.length + ' 枚 / カードの ある型 ' + Object.keys(cm).length + ' / 発展だけの型 ' + Object.keys(inExtra).filter(t => !inMain[t]).length + ' / KaTeX の 数式 ' + cardTex + ' 個(ここまでの 合計)');
  }

  section('ダンジョン生成(1200 回 × 3 階)');
  let stepSum = 0, n = 0;
  for (let s = 0; s < 1200; s++) {
    const entry = (s * 2654435761) >>> 0;
    for (let fl = 0; fl < 3; fl++) {
      const f = tryDo('ダンジョン生成 seed=' + entry, () => D.genFloor(D.floorSeed(entry, fl)));
      if (!f) continue;
      const dist = D.bfs(f.grid, f.start);
      ok(dist[f.exit.y][f.exit.x] > 0, '階段に たどり着ける seed=' + entry + ' 階=' + fl);
      ok(f.grid[f.start.y][f.start.x] === D.T.BACK && f.grid[f.exit.y][f.exit.x] === D.T.NEXT, '入口と 次の階段が ある');
      ok(f.chests.length >= 1 && f.chests.length <= 2 && f.chests.every(c => dist[c.y][c.x] > 0 && f.grid[c.y][c.x] === D.T.CHEST), '宝箱は 1〜2個で 取りに行ける');
      ok(f.grid.every((row, y) => row.every((t, x) => (y > 0 && y < f.h - 1 && x > 0 && x < f.w - 1) || t === D.T.WALL)), '外周は 壁');
      ok(dist[f.exit.y][f.exit.x] >= 6 && dist[f.exit.y][f.exit.x] <= 80, '階段までの 歩数が ほどよい(' + dist[f.exit.y][f.exit.x] + ')');
      const again = D.genFloor(D.floorSeed(entry, fl));
      ok(JSON.stringify(again.grid) === JSON.stringify(f.grid), '同じ種なら 同じ形(中にいる間は変わらない)');
      stepSum += dist[f.exit.y][f.exit.x]; n++;
    }
    const a = D.genFloor(D.floorSeed(entry, 0)), b = D.genFloor(D.floorSeed(entry + 1, 0));
    if (s < 50) ok(JSON.stringify(a.grid) !== JSON.stringify(b.grid), '入り直すと 形が変わる');
  }
  console.log('  階段までの平均 ' + (stepSum / n).toFixed(1) + ' 歩');
  section('ボス部屋と 隠し通路');
  [[true, false, false], [false, false, false], [false, true, false], [false, true, true], [true, true, false], [true, true, true]].forEach(function (v) {
    const f = D.bossRoom({ bossAlive: v[0], hasHidden: v[1], hiddenOpen: v[2] }), dist = D.bfs(f.grid, f.start), h = f.hidden;
    ok(JSON.stringify(D.bossRoom({ bossAlive: v[0], hasHidden: v[1], hiddenOpen: v[2] }).grid) === JSON.stringify(f.grid), 'ボス部屋は 毎回同じ形');
    ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => dist[f.boss.y + d[1]][f.boss.x + d[0]] > 0), 'ボスの となりまで 行ける');
    ok(v[0] ? f.grid[f.boss.y][f.boss.x] === D.T.BOSS : dist[f.warp.y][f.warp.x] > 0 && f.grid[f.warp.y][f.warp.x] === D.T.WARP, 'ボスがいる / 倒したあとは 帰りの魔法陣');
    if (v[1] && v[2]) ok(f.grid[h.y][h.x] === D.T.HIDDEN && dist[h.y][h.x] > 0, '条件を満たすと 隠し通路に 入れる');
    else ok(dist[h.y][h.x] < 0 && D.isSolid(f.grid[h.y][h.x]), '条件を満たすまで 隠し通路は 通れない');
  });

  section('タップ移動の道探し');
  (function () {
    /* 1つの盤面で、いろいろなマスをタップして確かめる */
    function checkBoard(label, w, h, solid, avoid, from, rng, taps) {
      const grid = []; for (let y = 0; y < h; y++) { grid.push([]); for (let x = 0; x < w; x++) grid[y].push(solid(x, y) ? D.T.WALL : D.T.FLOOR); }
      const dist = D.bfs(grid, from);
      for (let k = 0; k < taps; k++) {
        const to = { x: rng.int(-1, w), y: rng.int(-1, h) }, cx = Math.max(0, Math.min(w - 1, to.x)), cy = Math.max(0, Math.min(h - 1, to.y));
        const tag = label + ' (' + from.x + ',' + from.y + ')→(' + to.x + ',' + to.y + ')';
        [null, avoid].forEach(function (av) {
          const r = tryDo(tag, () => M.path.find(w, h, solid, from, to, av)); if (!r) return;
          let px = from.x, py = from.y, good = true, through = false;
          r.path.forEach(function (p, i) {
            if (Math.abs(p.x - px) + Math.abs(p.y - py) !== 1 || p.x < 0 || p.y < 0 || p.x >= w || p.y >= h || solid(p.x, p.y)) good = false;
            if (av && i < r.path.length - 1 && av(p.x, p.y)) through = true;
            px = p.x; py = p.y;
          });
          ok(good, tag + ': 1マスずつ進み、壁を通らない');
          ok(px === r.goal.x && py === r.goal.y && !solid(r.goal.x, r.goal.y), tag + ': 道の終わりが 行き先(通れるマス)');
          const reachable = !solid(cx, cy) && dist[cy][cx] >= 0;
          if (reachable) {
            ok(r.goal.x === cx && r.goal.y === cy, tag + ': 行けるマスには 必ずたどり着く');
            if (!av) ok(r.path.length === dist[cy][cx], tag + ': 最短の道(' + r.path.length + ' 歩、最短は ' + dist[cy][cx] + ')');
            else ok(r.path.length >= dist[cy][cx], tag + ': 最短より短くは ならない');
          } else {
            let best = 1e9;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (dist[y][x] >= 0 && !(av && av(x, y) && !(x === from.x && y === from.y))) best = Math.min(best, Math.abs(x - cx) + Math.abs(y - cy));
            ok(Math.abs(r.goal.x - cx) + Math.abs(r.goal.y - cy) === best, tag + ': 行けないマスなら いちばん近い行けるマスへ');
            ok(!through, tag + ': 階段などを 通り道にしない');
          }
          ok(r.adjacent === (Math.abs(r.goal.x - cx) + Math.abs(r.goal.y - cy) === 1), tag + ': となりかどうかの判定');
        });
      }
    }
    let boards = 0;
    for (let s = 0; s < 150; s++) {
      const f = D.genFloor(D.floorSeed(s * 97 + 3, s % 3)), rng = U.makeRng(s + 77);
      const solid = (x, y) => D.isSolid(f.grid[y][x]), avoid = (x, y) => f.grid[y][x] === D.T.NEXT || f.grid[y][x] === D.T.BACK;
      checkBoard('ダンジョン#' + s, f.w, f.h, solid, avoid, f.start, rng, 25); boards++;
      // 次の階段をタップしたら、階段まで行ける
      const r = M.path.find(f.w, f.h, solid, f.start, f.exit, avoid);
      ok(r.goal.x === f.exit.x && r.goal.y === f.exit.y && r.path.length > 0, 'ダンジョン#' + s + ': 階段をタップすると 階段に着く');
      f.chests.forEach(c => { const rc = M.path.find(f.w, f.h, solid, f.start, c, avoid); ok(rc.goal.x === c.x && rc.goal.y === c.y, 'ダンジョン#' + s + ': 宝箱をタップすると 宝箱に着く'); });
    }
    [true, false].forEach(function (alive) {
      const f = D.bossRoom({ bossAlive: alive, hasHidden: true, hiddenOpen: !alive }), solid = (x, y) => D.isSolid(f.grid[y][x]);
      const avoid = (x, y) => [D.T.BACK, D.T.WARP, D.T.HIDDEN].indexOf(f.grid[y][x]) >= 0;
      checkBoard('ボス部屋', f.w, f.h, solid, avoid, f.start, U.makeRng(alive ? 1 : 2), 200); boards++;
      const r = M.path.find(f.w, f.h, solid, f.start, alive ? f.boss : f.hidden, avoid);
      if (alive) ok(r.adjacent && r.path.length > 0, 'ボスをタップすると となりまで歩く(そこで調べる)');
      else ok(r.goal.x === f.hidden.x && r.goal.y === f.hidden.y && !r.path.slice(0, -1).some(p => avoid(p.x, p.y)), '隠し通路をタップすると、魔法陣を ふまずに 通路へ着く');
    });
    Object.keys(C.maps).forEach(function (mid) {
      const m = C.maps[mid], lg = Object.assign({}, M.BASE_LEGEND, C.legend || {}, m.legend || {}), w = m.rows[0].length, h = m.rows.length;
      const cell = (x, y) => lg[m.rows[y][x]], solid = (x, y) => !!cell(x, y).solid, avoid = (x, y) => !cell(x, y).solid && !!cell(x, y).event;
      const walk = []; m.rows.forEach((r, y) => r.split('').forEach((ch, x) => { if (!lg[ch].solid) walk.push({ x: x, y: y }); }));
      const rng = U.makeRng(mid.length + 9);
      for (let k = 0; k < 12; k++) { checkBoard('マップ ' + mid, w, h, solid, avoid, rng.pick(walk), rng, 60); boards++; }
      // 町の人・看板をタップしたら となりまで歩ける
      const from = mid === C.start.map ? C.start : walk[0];
      m.rows.forEach((r, y) => r.split('').forEach((ch, x) => {
        if (lg[ch].solid && lg[ch].event && mid === C.start.map) ok(M.path.find(w, h, solid, from, { x: x, y: y }, avoid).adjacent, 'マップ ' + mid + ' の「' + ch + '」をタップすると となりまで歩く');
      }));
    });
    console.log('  盤面 ' + boards + ' 枚で 検査');
    ok(M.MOVE_MS >= 200 && M.MOVE_MS <= 400, '移動の速さ MOVE_MS(' + M.MOVE_MS + ')が ゆっくりめ(200〜400)');
  })();

  section('コースのデータ');
  /* 公式の巻物(なくてもよい)。記録のことばに 入るのは 5つまで */
  if (C.scrolls !== undefined) {
    ok(Array.isArray(C.scrolls) && C.scrolls.length >= 1 && C.scrolls.length <= 5, '公式の巻物は 1〜5 個');
    ok(new Set(C.scrolls.map(s => s.id)).size === C.scrolls.length, '公式の巻物の id が 重ならない');
    C.scrolls.forEach(s => {
      ok(typeof s.id === 'string' && s.id && typeof s.name === 'string' && s.name && Number.isInteger(s.price) && s.price > 0, '巻物 ' + s.id + ': id・name・price がある');
      ok(Array.isArray(s.lines) && s.lines.length >= 1, '巻物 ' + s.id + ': lines がある');
      (s.lines || []).forEach((l, k) => renderOk('巻物 ' + s.id + ' の ' + (k + 1) + ' 行目', l));
    });
  }
  const legendOf = m => Object.assign({}, M.BASE_LEGEND, C.legend || {}, m.legend || {});
  const tileOk = name => !!(M.art.TILES[name] || (C.tiles && C.tiles[name]));
  const entrances = {};
  Object.keys(C.maps).forEach(function (mid) {
    const m = C.maps[mid], lg = legendOf(m), w = m.rows[0].length;
    m.rows.forEach((r, y) => {
      ok(r.length === w, 'マップ ' + mid + ' の ' + y + ' 行目の長さ(' + r.length + ')が ' + w + ' と ちがう');
      r.split('').forEach(ch => ok(!!lg[ch], 'マップ ' + mid + ': 文字「' + ch + '」が legend にない'));
    });
    Object.keys(lg).forEach(ch => ok(tileOk(lg[ch].tile), 'legend「' + ch + '」の tile ' + lg[ch].tile + ' が ない'));
    /* 印が 立つと 変わる 絵(tileWhen)と 曲(bgmWhen)。印は この コースの ボス */
    const flagOk = f => typeof f === 'string' && /^boss:/.test(f) && M.bossIds(C).indexOf(f.slice(5)) >= 0, only2 = (o, k) => Object.keys(o).sort().join() === ['flag', k].sort().join();
    /* tileWhen は 1つ(前からの 書き方)か、一覧。印が 立って いる ものの うち、いちばん 後ろの 絵(印の 立った 順番には よらない)。印の 組み合わせを 全部 ためす */
    Object.keys(lg).forEach(ch => { const t = lg[ch].tileWhen; if (t === undefined) return; const l = [].concat(t), at = 'legend「' + ch + '」の tileWhen ' + JSON.stringify(t);
      if (!ok(l.length > 0 && l.length <= 5 && new Set(l.map(x => x.flag)).size === l.length && l.every(x => only2(x, 'tile') && flagOk(x.flag) && tileOk(x.tile) && x.tile !== lg[ch].tile), at)) return;
      for (let b = 0; b < 1 << l.length; b++) { const on = l.filter((x, k) => b >> k & 1), want = on.length ? on[on.length - 1].tile : lg[ch].tile; [on, on.slice().reverse()].forEach(o => ok(M.when.tileOf(lg[ch], Object.fromEntries(o.map(x => [x.flag, 1]))) === want, at + ' 印 ' + on.map(x => x.flag))); } ok(M.when.tileOf(lg[ch], undefined) === lg[ch].tile, at + ' 印なし'); });
    if (m.bgmWhen !== undefined) ok(only2(m.bgmWhen, 'bgm') && flagOk(m.bgmWhen.flag) && ['town', 'field', 'dungeon', 'movie'].indexOf(m.bgmWhen.bgm) >= 0 && M.when.bgmOf(m, {}) === (m.bgm || 'field') && M.when.bgmOf(m, { [m.bgmWhen.flag]: 1 }) === m.bgmWhen.bgm, 'マップ ' + mid + ' の bgmWhen ' + JSON.stringify(m.bgmWhen));
    // 歩いて行ける範囲
    const start = mid === C.start.map ? C.start : null;
    const from = start || (function () {
      let p = null; Object.keys(C.maps).filter(o => o !== mid).forEach(o => { const l2 = legendOf(C.maps[o]); Object.keys(l2).forEach(ch => { const ev = l2[ch].event; if (ev && ev.type === 'map' && ev.map === mid) p = { x: ev.x, y: ev.y }; }); }); return p;
    })();
    if (!ok(!!from, 'マップ ' + mid + ' に 入る方法がある')) return;
    const cell = (x, y) => (m.rows[y] && lg[m.rows[y][x]]) || null;
    ok(cell(from.x, from.y) && !cell(from.x, from.y).solid, 'マップ ' + mid + ' の 出現位置が 歩ける場所');
    const reach = {}, queue = [[from.x, from.y]]; reach[from.x + ',' + from.y] = 1;
    while (queue.length) {
      const p = queue.shift();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => {
        const x = p[0] + d[0], y = p[1] + d[1], c = cell(x, y); if (!c) return;
        if (c.solid) { if (c.event) reach['ev:' + x + ',' + y] = 1; return; }
        if (!reach[x + ',' + y]) { reach[x + ',' + y] = 1; queue.push([x, y]); }
        const v = c.event; if (v && v.type === 'map' && v.map === mid && !reach[v.x + ',' + v.y]) { ok(cell(v.x, v.y) && !cell(v.x, v.y).solid, 'マップ ' + mid + ' の 船の 着く 所が 歩ける'); reach[v.x + ',' + v.y] = 1; queue.push([v.x, v.y]); }      // 同じ マップの 中を わたる 船
      });
    }
    m.rows.forEach((r, y) => r.split('').forEach((ch, x) => {
      const c = lg[ch]; if (!c) return;
      if (c.event) {
        ok(reach[x + ',' + y] || reach['ev:' + x + ',' + y], 'マップ ' + mid + ' の (' + x + ',' + y + ')「' + ch + '」に たどり着ける');
        if (c.event.type === 'dungeon') { ok(!!C.dungeons[c.event.id], 'ダンジョン ' + c.event.id + ' がある'); entrances[c.event.id] = 1; }
        if (c.event.type === 'map') ok(!!C.maps[c.event.map], '行き先マップ ' + c.event.map + ' がある');
      }
      if (c.zone) ok(!!C.zones[c.zone], 'zone ' + c.zone + ' がある');
    }));
  });
  ok(C.maps[C.start.map], 'はじまりの場所のマップがある');
  Object.keys(C.zones).forEach(z => C.zones[z].enemies.forEach(e => ok(C.enemies[e] && !C.enemies[e].boss, 'zone ' + z + ' の敵 ' + e)));

  // ドット絵
  function spriteOk(label, def, map) {
    const rows = M.art.expandSprite(def);
    ok(rows.length === rows[0].length || rows[0].length === 8 && rows.length === 8, label + ': 正方形(' + rows[0].length + '×' + rows.length + ')');
    rows.forEach((r, y) => {
      ok(r.length === rows[0].length, label + ' の ' + y + ' 行目の長さが ' + r.length);
      r.split('').forEach(ch => { const c = map && map[ch] !== undefined ? map[ch] : ch; ok(c === '.' || !!M.art.PAL[c], label + ': 色「' + ch + '」が パレットにない'); });
    });
  }
  Object.keys(M.art.TILES).forEach(n => spriteOk('タイル ' + n, M.art.TILES[n]));
  M.JOBS.forEach(j => [0, 1].forEach(g => spriteOk('主人公 ' + j.id + g, { rows: M.art.heroRows(j.id, g) }, M.art.heroPal(j.id, g))));
  const looks = {}; M.JOBS.forEach(j => [0, 1].forEach(g => { looks[M.art.heroRows(j.id, g).join('') + JSON.stringify(M.art.heroPal(j.id, g))] = 1; }));
  ok(Object.keys(looks).length === 12, '主人公の見た目が 12通り');
  spriteOk('NPC', M.art.NPC, { h: 'n', s: 'S', e: 'K', k: 'n', 1: 'B', 2: 'g' });
  Object.keys(C.sprites).forEach(n => spriteOk('敵の絵 ' + n, C.sprites[n]));

  // 敵
  const names = {};
  Object.keys(C.enemies).forEach(function (id) {
    const E = C.enemies[id];
    ok(typeof E.name === 'string' && !names[E.name], '敵 ' + id + ' の名前が 重複していない'); names[E.name] = 1;
    ok(!!C.sprites[E.sprite], '敵 ' + id + ' の絵 ' + E.sprite + ' がある');
    ok(E.level >= 1 && E.types.length >= 1, '敵 ' + id + ' に level と types がある');
    E.types.concat(E.phase2 ? E.phase2.types : []).forEach(r => ok(!!C.types[typeof r === 'string' ? r : r.type], '敵 ' + id + ' の型 ' + JSON.stringify(r) + ' がある'));
    const hits = Math.ceil(R.enemyMaxHp(E) / R.playerDamage(E.level, 1, 'hero'));
    if (E.boss) { ok(hits >= 5 && hits <= 8, 'ボス ' + id + ' は 5〜8問で倒せる(' + hits + ')'); ok(typeof E.line === 'string', 'ボス ' + id + ' に セリフがある'); }
    else ok(hits >= 1 && hits <= 2, 'ザコ ' + id + ' は 1〜2問で倒せる(' + hits + ')');
    if (E.swap) spriteOk('敵 ' + id + ' の色ちがい', C.sprites[E.sprite], E.swap);
    if (E.phase2) { ok(E.phase2.name && E.phase2.types.length, '変身後の名前と型'); if (E.phase2.swap) spriteOk('変身後 ' + id, C.sprites[E.sprite], E.phase2.swap); }
  });
  ok(M.bossIds(C).length <= 12, 'ボスは 12体まで(記録のことばの都合)');
  /* 物語の 書き方(せりふの 出し分け・勝ったあとの 文・中の 看板・背景の 色・はじまりの ムービー)。どれも なくてもよい */
  const isText = t => typeof t === 'string' && t.length > 0, isBoss = b => !!(C.enemies[b] && C.enemies[b].boss), hex = h => /^#[0-9a-f]{6}$/i.test(h), talkIds = {};
  Object.keys(C.maps).forEach(mid => { const lg = C.maps[mid].legend || {}; Object.keys(lg).forEach(ch => {
    const ev = lg[ch].event; if (!ev || ev.type !== 'talk') return; const at = 'マップ ' + mid + ' の「' + ch + '」: ';
    ok(Array.isArray(ev.lines) && ev.lines.length > 0, at + 'lines がある');
    ev.lines.forEach(l => { if (typeof l === 'string') return ok(isText(l), at + '文'); ok(isText(l.text) && ['first', 'before', 'after'].filter(k => l[k]).length >= 1 && !(l.first && (l.before || l.after)) && l.before !== (l.after || 0) && Object.keys(l).every(k => ['text', 'first', 'before', 'after'].indexOf(k) >= 0), at + '条件つきの 文は text と、first か、before・after(両方なら「after に 勝って、before に 勝つ前」) ' + JSON.stringify(l)); [l.before, l.after].filter(Boolean).forEach(b => ok(isBoss(b), at + '条件の ボス ' + b)); });
    if (ev.lines.some(l => l.first)) ok(isText(ev.id), at + 'first を 使う 人には id が いる'); if (ev.id) { ok(!talkIds[ev.id], at + 'id が 重ならない ' + ev.id); talkIds[ev.id] = 1; }
    [0, 1].forEach(n => ok(M.talk.lines(ev, n ? Object.assign({ ['talk:' + ev.id]: 1 }, ...M.bossIds(C).map(b => ({ ['boss:' + b]: 1 }))) : {}).length > 0, at + (n ? '全部の ボスに 勝ったあと' : 'はじめ') + 'にも 話す ことが ある'));
  }); });
  /* gather: of の ダンジョンの need が いくつ そろったかで 変わる 文(0 = none、とちゅう = some、全部 = open、ボスに 勝ったあと = done) */
  Object.keys(C.maps).forEach(mid => { const lg = C.maps[mid].legend || {}; Object.keys(lg).forEach(ch => {
    const ev = lg[ch].event; if (!ev || ev.type !== 'gather') return; const at = 'マップ ' + mid + ' の「' + ch + '」の gather: ', d = C.dungeons[ev.of];
    if (!ok(!!d && Array.isArray(d.need) && d.need.length > 0 && ['none', 'some', 'open', 'done'].every(k => isText(ev[k])) && ev.some.split('{k}').length === 2 && Object.keys(ev).length === 6, at + 'of(need の ある ダンジョン)と 4つの 文。some に {k} が 1つ')) return;
    const n = d.need.length, F = k => Object.fromEntries(d.need.slice(0, k).map(f => [f, 1])), g = f => M.when.gather(C, ev, f);
    for (let k = 0; k <= n; k++) ok(g(F(k)) === (k === 0 ? ev.none : k === n ? ev.open : ev.some.replace('{k}', n - k)), at + k + 'こ そろった とき'); ok(g(undefined) === ev.none && g(Object.assign(F(n), { ['boss:' + d.boss]: 1 })) === ev.done, at + 'ボスに 勝ったあと');
  }); });
  /* 階ごとの 型(floors の types): その 階の 敵だけ・その 敵の types の 一部・全部の 階を 合わせると もれが ない */
  Object.keys(C.dungeons).forEach(id => { const fs0 = C.dungeons[id].floors, J = JSON.stringify, seen = {}; fs0.forEach((f, k) => f.enemies.forEach(e => { const t = M.when.floorTypes(f, e); (seen[e] = seen[e] || []).push.apply(seen[e], (t || C.enemies[e].types).map(J)); if (t) ok(t.length > 0 && t.every(x => C.enemies[e].types.map(J).indexOf(J(x)) >= 0), 'ダンジョン ' + id + ' ' + (k + 1) + '階の types: ' + e); }));
    fs0.forEach((f, k) => { if (f.types !== undefined) ok(Object.keys(f.types).length > 0 && Object.keys(f.types).every(e => f.enemies.indexOf(e) >= 0), 'ダンジョン ' + id + ' ' + (k + 1) + '階の types は その 階の 敵だけ'); }); Object.keys(seen).forEach(e => ok(C.enemies[e].types.every(x => seen[e].indexOf(J(x)) >= 0), 'ダンジョン ' + id + ' の ' + e + ': どの 階にも 出ない 型が ない')); });
  Object.keys(C.enemies).forEach(id => { const E = C.enemies[id]; if (E.winLine !== undefined) ok(E.boss && isText(E.winLine), 'ボス ' + id + ' の winLine'); if (E.boss) [E.name].concat(E.phase2 ? [E.phase2.name] : []).forEach(n => ok(n.length <= 14, 'ボスの 名前は 14文字まで(はば320で 名前と 体力の 線を 1行に 出すため): ' + n)); });
  Object.keys(C.dungeons).forEach(id => { const d = C.dungeons[id]; if (d.bossSign !== undefined) ok(isText(d.bossSign), 'ダンジョン ' + id + ' の bossSign'); d.floors.forEach((f, k) => { if (f.sign !== undefined) ok(isText(f.sign), 'ダンジョン ' + id + ' ' + (k + 1) + '階の sign'); }); });
  Object.keys(C.zones).forEach(z => { const bg = C.zones[z].bg; if (bg !== undefined) ok(Array.isArray(bg) && bg.every(b => hex(b[0]) && Number.isInteger(b[1]) && b[1] > 0) && bg.reduce((a, b) => a + b[1], 0) === 112, 'zone ' + z + ' の bg: [色, 高さ] の 高さが 合わせて 112'); });
  if (C.opening !== undefined) { const o = M.movie.opening(C); const cols = { sea: { sky: 4, sea: 2, sand: 2, sun: 0, mist: 0 }, sato: { sky: 2, hill: 2, field: 3, water: 2, ground: 2, mist: 0 }, kawabe: { sky: 3, sun: 0, hill: 2, water: 2, bed: 3, grass: 3, plume: 2, ground: 2, hub: 4, mist: 0 }, oka: { sky: 3, moon: 0, hill: 2, grass: 3, ground: 2, flower: 2, firefly: 0, dome: 3, wall: 2, scope: 0, mist: 0 } }[C.opening.place]; ok(!!o && !!cols && Object.keys(cols).every(k => cols[k] ? o[k].length === cols[k] && o[k].every(hex) : hex(o[k])), 'opening: 場所・色・intro が 3つ 以上'); if (C.opening.catch !== undefined) ok(isText(C.opening.catch), 'opening の catch'); (C.opening.props || []).concat(C.opening.stand || [], C.opening.house || [], C.opening.side || [], [].concat.apply([], (C.opening.seiza || []).map(n => [1, 2, 3, 4].map(k => n + k)))).forEach(n => ok(tileOk(n), 'opening の 絵 ' + n)); ok((C.opening.seiza || []).length <= 4, 'opening の seiza は 4つまで'); ok((C.opening.props || []).length <= 4, 'opening の props は 4つまで'); ok(C.intro.length === 4, 'opening: intro は 4つ(ムービーの 文 3つと、行き先)'); }
  if (C.ending !== undefined) { const e = M.ending.get(C), st = f => ({ flags: f }), all = ['boss', 'place', 'text', 'bgm', 'glow', 'sky', 'eve', 'dusk']; ok(!!e && C.enemies[e.boss].boss && isText(e.text) && ['movie', 'field', 'town'].indexOf(e.bgm) >= 0 && Object.keys(C.ending).every(k => all.indexOf(k) >= 0) && (e.glow || []).every(n => (e.props || []).indexOf(n) >= 0), 'ending: boss・place・text・bgm・glow');
    const w = st({ ['boss:' + e.boss]: 1 }); ok(!M.ending.due(C, st({})) && M.ending.due(C, w) && !M.ending.due(C, st({ ['boss:' + e.boss]: 1, ending: 1 })) && !M.ending.due(Object.assign({}, C, { ending: undefined }), w), 'ending: さいごの ボスに 勝って、まだ 見て いない ときだけ');
    const s0 = M.newState({ name: 'ソラ', gender: 0, job: 'hero' }), s1 = JSON.parse(JSON.stringify(s0)); s1.flags.ending = 1; ok(M.password.encode(C, s0) === M.password.encode(C, s1) && M.restoreState(s1).flags.ending === 1, 'ending: 見た 印は 記録に 残り、記録のことばは 変わらない'); }
  if (C.music) Object.keys(C.music).forEach(k => { const m = C.music[k], len = t => t.split(/\s+/).reduce((a, x) => a + (/^(-|[A-G][#b]?\d):\d+$/.test(x) ? +x.split(':')[1] : NaN), 0); ok(['town', 'field', 'dungeon', 'battle', 'boss', 'movie'].indexOf(k) >= 0 && m.tempo > 0 && len(m.lead) > 0 && len(m.lead) === len(m.bass), 'music ' + k + ': 音符が 読めて、2つの 音の 長さが 同じ(' + len(m.lead) + '・' + len(m.bass) + ')');
    /* 伴奏 chord と 太鼓 drum(どちらも なくてもよい)。「+」は 同時に 鳴らす */
    const len2 = (t, one) => t.split(' ').reduce((a, x) => a + (new RegExp('^(-|' + one + '(\\+' + one + ')*):\\d+$').test(x) ? +x.split(':')[1] : NaN), 0); if (m.chord) ok(len2(m.chord, '[A-G][#b]?\\d') === len(m.lead), 'music ' + k + ': chord の 長さが lead と 同じ'); if (m.drum) ok(len2(m.drum, '[A-Z]') === len(m.lead), 'music ' + k + ': drum の 長さが lead と 同じ'); });
  if (C.oto !== undefined) ok(!!M.oto.KUMI[C.oto.kumi] && Object.keys(C.music || {}).every(k => C.oto.vol[k] > 0 && C.oto.vol[k] < 1), 'oto: 楽器の 組と、曲ごとの 大きさ');

  if (C.floorName !== undefined) ok(isText(C.floorName) && C.floorName.split('{n}').length === 2, 'floorName: 階の 番号が 入る {n} が 1つ');
  if (C.otehon !== undefined) otehonOk(C);

  // ダンジョンと 開放の順番
  Object.keys(C.dungeons).forEach(function (id) {
    const d = C.dungeons[id];
    ok(d.name && d.unit && d.level >= 1, 'ダンジョン ' + id + ': 名前・単元・目安レベル');
    ok(d.floors.length >= 1 && d.floors.length <= 3, 'ダンジョン ' + id + ': 1〜3階 + ボス部屋');
    ok(C.enemies[d.boss] && C.enemies[d.boss].boss, 'ダンジョン ' + id + ' の ボス');
    d.floors.forEach((f, k) => f.enemies.forEach(e => {
      ok(C.enemies[e] && !C.enemies[e].boss, 'ダンジョン ' + id + ' ' + (k + 1) + '階の敵 ' + e);
      if (C.enemies[e]) ok(C.enemies[e].level >= d.level && C.enemies[e].level <= C.enemies[d.boss].level, 'ダンジョン ' + id + ' の敵 ' + e + ' の level が 目安〜ボスの間');
    }));
    (d.need || []).concat(d.hidden ? d.hidden.need : []).forEach(f => ok(/^boss:/.test(f) && C.enemies[f.slice(5)] && C.enemies[f.slice(5)].boss, 'ダンジョン ' + id + ' の条件 ' + f));
    if (d.hidden) ok(!!C.dungeons[d.hidden.to] && d.hidden.need.length > 0, 'ダンジョン ' + id + ' の 隠し通路の行き先');
    if (d.need) ok(typeof d.needText === 'string', 'ダンジョン ' + id + ': 入れないときの説明');
  });
  const flags = {}, open = {}; let changed = true;
  const has = list => (list || []).every(f => flags[f]);
  while (changed) {
    changed = false;
    Object.keys(C.dungeons).forEach(function (id) {
      const d = C.dungeons[id];
      const can = (entrances[id] && has(d.need)) || Object.keys(C.dungeons).some(o => open[o] && C.dungeons[o].hidden && C.dungeons[o].hidden.to === id && has(C.dungeons[o].hidden.need));
      if (can && !open[id]) { open[id] = 1; flags['boss:' + d.boss] = 1; changed = true; }
    });
  }
  Object.keys(C.dungeons).forEach(id => ok(open[id], 'ダンジョン ' + id + ' に いつか 入れる(開放条件が 壊れていない)'));
  Object.keys(C.dungeons).forEach(id => { const d = C.dungeons[id]; if (d.hidden) ok(!has.call(null, []) || d.hidden.need.every(f => f !== 'boss:' + C.dungeons[d.hidden.to].boss), '隠し通路 ' + id + ' の条件が 行き先のボスに なっていない'); });

  // 称号
  ok(C.titles.level.length >= 1 && C.titles.level[0].lv === 1, 'Lv1 の称号がある');
  ok(C.titles.special.length <= 16, '特別称号は 16個まで(記録のことばの都合)');
  C.titles.special.forEach(t => {
    const c = t.cond || {};
    ok(t.id && t.name && (c.boss ? !!(C.enemies[c.boss] && C.enemies[c.boss].boss) : (c.combo > 0 || c.streak > 0)), '特別称号 ' + t.id + ' の条件');
  });

  section('強さのバランス');
  Object.keys(C.dungeons).forEach(function (id) {
    const d = C.dungeons[id], A = d.level, E = { level: A, atk: 1 };
    const at = Math.ceil(R.maxHp(A, 'hero') / R.enemyDamage(E, A));
    ok(at >= 3 && at <= 4, id + ': 目安レベルちょうどで 不正解 3〜4回(' + at + ')');
    if (A > 5) { const low = Math.ceil(R.maxHp(A - 5, 'hero') / R.enemyDamage(E, A - 5)); ok(low >= 1 && low <= 2, id + ': 5レベル低いと 不正解 1〜2回(' + low + ')'); }
    const B = C.enemies[d.boss], bl = B.level - 5;
    if (bl >= 1) {
      // 5レベル低い状態で ボスに全問正解しても、怒りの波動(3ターンごと)で 力つきる
      let hp = R.maxHp(bl, 'hero'), ehp = R.enemyMaxHp(B), turn = 0, combo = 0;
      while (ehp > 0 && hp > 0) { turn++; combo++; ehp -= R.playerDamage(bl, combo, 'hero'); if (ehp > 0 && turn % 3 === 0) hp -= Math.max(1, Math.round(R.enemyDamage(B, bl) * 0.5)); }
      const wrongOk = Math.ceil(hp / R.enemyDamage(B, bl));
      ok(hp <= 0 || wrongOk <= 1, id + ' のボス: 5レベル低いと まず勝てない(全問正解でも のこりHP ' + hp + ')');
    }
  });
  Object.keys(C.zones).forEach(z => C.zones[z].enemies.forEach(e => {
    const w = Math.ceil(R.maxHp(1, 'hero') / R.enemyDamage(C.enemies[e], 1));
    ok(w >= 5, '草原の ' + e + ': Lv1 でも 不正解 5回まで 耐えられる(' + w + ')');
    ok(R.enemyMaxHp(C.enemies[e]) <= R.playerDamage(1, 1, 'hero'), '草原の ' + e + ': Lv1 の 1問正解で 倒せる');
  }));
  section('修行(入口の「修行する」で 戦う 敵)');
  Object.keys(C.dungeons).filter(id => !C.dungeons[id].extra).forEach(function (id) {
    const d = C.dungeons[id], tf = M.trainFoes(C, id), all = [].concat(...tf);
    ok(tf.length > 0 && tf.length <= d.floors.length, id + ': 修行で 戦う ザコが いる(' + tf.length + ' 階ぶん)');
    ok(all.every(e => C.enemies[e] && !C.enemies[e].boss && d.floors.some(f => f.enemies.indexOf(e) >= 0)), id + ': 修行の 敵は その ダンジョンの 階の ザコだけ(ボスは 出ない)');
    ok(all.every(e => R.xpOf(C.enemies[e]) === Math.round((4 + 3 * C.enemies[e].level) * (C.enemies[e].hp || 1) * M.FOE_REWARD)), id + ': 修行の 経験値は ダンジョンの ザコと 同じ(×' + M.FOE_REWARD + ')');
  });

  section('出会う敵の数と レベル');
  /* 「階段まで まっすぐ進み、草原では 戦わない」でも、各ボスの 目安レベル(ボスの level)に 届くこと。
     順番は 入る条件(need)の ない ダンジョンを 目安レベルの 低い順 → need の ある ダンジョン(魔王の城)。発展(extra)は のぞく。経験値の 職業の 上乗せは 入れない */
  (function () {
    const ds = Object.keys(C.dungeons).filter(id => !C.dungeons[id].extra);
    const order = ds.filter(id => !C.dungeons[id].need).sort((a, b) => C.dungeons[a].level - C.dungeons[b].level).concat(ds.filter(id => C.dungeons[id].need));
    const lvOf = xp => { let lv = 1; while (xp >= R.needXp(lv)) { xp -= R.needXp(lv); lv++; } return lv; };
    let xp = 0; const line = [];
    order.forEach(function (id) {
      const d = C.dungeons[id], B = C.enemies[d.boss];
      d.floors.forEach(f => { xp += STRAIGHT * f.enemies.reduce((a, e) => a + R.xpOf(C.enemies[e]), 0) / f.enemies.length; });
      const lv = lvOf(xp);
      ok(lv >= B.level, id + ': 階段まで まっすぐでも ボスの 目安 Lv' + B.level + ' に 届く(Lv' + lv + ')');
      line.push(id + ' Lv' + lv + '/' + B.level);
      xp += R.xpOf(B);
    });
    console.log('  まっすぐ 進んだときの ボス前の レベル / ボスの 目安: ' + line.join('、'));
  })();
  let total = 0; for (let lv = 1; lv < 20; lv++) total += R.needXp(lv);
  console.log('  Lv20 までの経験値 ' + total + '(Lv10 のザコ約 ' + Math.round(total / R.xpOf({ level: 10, hp: 1.2 })) + ' 体ぶん)');
  ok(R.levelCap(C, {}) === C.levelCap.base && R.levelCap(C, { [C.levelCap.extendFlag]: 1 }) === C.levelCap.extended, 'レベル上限の 切りかえ');

  section('記録のことば');
  ok(Array.from(M.password.alphabet).length === 64 && new Set(Array.from(M.password.alphabet)).size === 64, '文字は 64種類');
  for (let i = 0; i < 300; i++) {
    const r = U.makeRng(i + 5), st = M.newState({ name: r.pick(['ソラ', 'あいうえおか', 'ヴァーミリ', 'ー', 'つむぎ']), gender: r.int(0, 1), job: r.pick(M.JOBS).id });
    st.lv = r.int(1, 40); st.xp = r.int(0, 900); st.gold = r.int(0, 16383); st.items.herb = r.int(0, 63); st.items.bell = r.int(0, 15);
    M.bossIds(C).forEach(b => { if (r.chance(0.5)) st.flags['boss:' + b] = 1; });
    st.titles = C.titles.special.filter(() => r.chance(0.5)).map(t => t.id); st.title = st.titles[0] || null;
    st.days.streak = r.int(0, 7); st.stats.maxCombo = r.int(0, 127);
    /* 版 2: 公式の巻物・服の色・ひらめきの書・まもりの札(半分の回だけ 持たせる) */
    const extra = i % 2 === 1;
    if (extra) { (C.scrolls || []).forEach(s => { if (r.chance(0.5)) st.scrolls[s.id] = 1; }); st.color = r.int(0, 7); st.items.book = r.int(0, 3); st.items.charm = r.int(0, 3); }
    const hasEx = Object.keys(st.scrolls).length > 0 || st.color > 0 || st.items.book > 0 || st.items.charm > 0;
    const pw = M.password.encode(C, st), o = M.password.decode(C, pw);
    ok(pw.length === (hasEx ? 29 : 27), '記録のことばは 27文字(巻物などを 持つときは 29文字)');
    ok(o && JSON.stringify(o.scrolls) === JSON.stringify((C.scrolls || []).filter(s => st.scrolls[s.id]).map(s => s.id)) && o.color === st.color && o.book === st.items.book && o.charm === st.items.charm, '記録のことばで 巻物・服の色・道具も 元にもどる #' + i);
    ok(o && o.name === st.name && o.gender === st.gender && o.job === st.job && o.lv === st.lv && o.xp === st.xp && o.gold === st.gold && o.herb === st.items.herb && o.bell === st.items.bell &&
      JSON.stringify(o.titles) === JSON.stringify(st.titles) && o.title === st.title && o.streak === st.days.streak && o.maxCombo === st.stats.maxCombo &&
      JSON.stringify(o.bosses) === JSON.stringify(M.bossIds(C).filter(b => st.flags['boss:' + b])), '記録のことばで 元にもどる #' + i);
    const ch = Array.from(pw), k = r.int(0, pw.length - 1); ch[k] = M.password.alphabet[(M.password.alphabet.indexOf(ch[k]) + 1 + r.int(0, 62)) % 64];
    if (i < 100) ok(M.password.decode(C, ch.join('')) === null || i < 0, '1文字 ちがうと 受けつけない #' + i);
  }
});

/* 今の RPG の セーブ(見本を 80通り)を 読み直しても、項目が 1つも 変わらない。
   前の版の セーブに ある、今は 使わない 項目(kyuka・wardrobe・costume)が 入っていても 読める */
section('RPG の セーブ: 読み直しても 変わらない');
(function () {
  ids.forEach(function (cid) {
  const C = M.courses[cid], OLD3 = { kyuka: { '2026fuyu:1': 1, '2026fuyu:all': 1 }, wardrobe: { fuyu: 1 }, costume: 'fuyu' };
  for (let i = 0; i < 80; i++) {
    const r = U.makeRng(900 + i), st = M.newState({ name: r.pick(['ソラ', 'つむぎ', 'ハル']), gender: r.int(0, 1), job: r.pick(M.JOBS).id });
    st.lv = r.int(1, 40); st.xp = r.int(0, 900); st.gold = r.int(0, 16000); st.hp = r.int(1, 99); st.items = { herb: r.int(0, 63), bell: r.int(0, 15), book: r.int(0, 3), charm: r.int(0, 3) };
    M.bossIds(C).forEach(b => { if (r.chance(0.5)) st.flags['boss:' + b] = 1; }); st.titles = C.titles.special.filter(() => r.chance(0.5)).map(t => t.id); st.title = st.titles[0] || null;
    st.color = r.int(0, 7); st.days = { last: '2026-12-1', streak: r.int(0, 9) }; st.stats.maxCombo = r.int(0, 40); st.stats.types = { a: [1, 2] }; st.pos = { x: 3, y: 4 }; st.review = ['a'];
    const old = JSON.parse(JSON.stringify(st)), json = JSON.stringify(old), L = M.restoreState(JSON.parse(json));
    ok(!!L && Object.keys(old).every(k => JSON.stringify(L[k]) === JSON.stringify(old[k])), '今の RPG の セーブを 読んでも 項目が 1つも 変わらない #' + i);
    ok(JSON.stringify(M.restoreState(JSON.parse(JSON.stringify(L)))) === JSON.stringify(L), 'セーブを もう一度 読み直しても 同じ #' + i);
    const L3 = M.restoreState(Object.assign(JSON.parse(json), JSON.parse(JSON.stringify(OLD3))));
    ok(!!L3 && Object.keys(old).every(k => JSON.stringify(L3[k]) === JSON.stringify(old[k])), '今は 使わない 項目が 入った 前の セーブも、ほかの 項目は 変わらずに 読める #' + i);
    const o = M.password.decode(C, M.password.encode(C, L3)); ok(!!o && o.lv === L3.lv && o.gold === L3.gold && o.herb === Math.min(L3.items.herb, 63), '前の セーブから 作った 記録のことばが 使える #' + i);
  }
  });
  const bad = M.restoreState({ v: 1, name: 'ソラ', kyuka: 'x', wardrobe: [1], costume: 'nai' });
  ok(!!bad && bad.name === 'ソラ' && bad.lv === 1, '今は 使わない 項目が おかしな 値でも 読める');
  ok(M.restoreState(null) === null && M.restoreState({}) === null, '読めない セーブは null');
})();

section('コースの 一覧(index.html の COURSES)と はじめの 画面');
(function () {
  const J = JSON.stringify, src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), L = LIST, files = LOAD.files(), idOf = l => l.map(c => c.id);
  ok(L.length > 0 && /MathRPG\.visibleCourses\(COURSES, MathRPG\.courseToday\(location\.search\)\)/.test(src), 'index.html: 一覧は 日付で しぼって 出す');
  ok(L.length > 0 && L[0].id === 'hj-kazu' && new Set(idOf(L)).size === L.length && files.every(id => idOf(L).indexOf(id) >= 0) && L.every(c => c.draft || files.indexOf(c.id) >= 0), 'courses/ の ファイルは どれも 一覧に あり、公開する 大地(draft で ない)には ファイルが ある。数の浜が いちばん上 ' + J(idOf(L)) + ' / ' + files);
  ok(L.every(c => c.title && (!M.courses[c.id] || c.title === M.courses[c.id].title) && c.sub && (c.draft === undefined || c.draft === true) && (!c.from || /^\d{4}-\d{2}-\d{2}$/.test(c.from)) && (!c.to || /^\d{4}-\d{2}-\d{2}$/.test(c.to))), '一覧の 題名・説明・日付・draft の 書き方が 正しい');
  ok(J(LOADED) === J(Object.keys(M.courses)), 'コースの ID が ファイルの 名前と 同じ ' + J(LOADED));
  LOADED.forEach(id => ok(LOAD.hasSpec(id), 'tests/courses/' + id + '.js(その 大地だけの 表と 検査)が ある'));
  ok(J(M.visibleCourses(L, '2026-12-27').map(c => c.id + ' ' + c.title)) === J(['hj-kazu 数の浜', 'hj-shiki 式の里', 'hj-kawa 変化の川', 'hj-oka 形の丘']), '今 出すのは 4つの 大地(この 順。?course= なしでは えらぶ 画面。画面の 動きは tests/furigana.js)');
  ok(L.filter(c => c.draft).length === 0, '作っている とちゅうの 大地は ない(新しい 大地を 作る ときは ここに 名前を 書く)');
  L.forEach(c => { if (M.courses[c.id]) ok(c.sub === M.courses[c.id].subtitle, '一覧の 説明が コースの subtitle と 同じ: ' + c.id); });
  ok(/<title>はじまりの大地 \| すうがくRPG<\/title>/.test(src) && !/コースを えらぶ<|すうがく RPG</.test(src), 'index.html: 題名は「はじまりの大地」「大地を えらぶ」');
  // 日付で しぼる しくみ(あとの 大地で 使う)
  const S = [{ id: 'a' }, { id: 'b', from: '2026-12-21' }, { id: 'c', to: '2026-12-31' }, { id: 'd', from: '2026-12-21', to: '2026-12-31' }, { id: 'e', draft: true }, { id: 'f', from: '2026-12-21', draft: true }], see = d => M.visibleCourses(S, d).map(c => c.id).join('');
  ok(see('2026-12-20') === 'ac' && see('2026-12-21') === 'abcd' && see('2026-12-31') === 'abcd' && see('2027-01-01') === 'ab', 'from の 日から to の 日まで 出す・draft は いつも 出さない・並びは そのまま');
  { const la = (d, x) => M.ending.lands(S, d, x, id => id !== 'f').map(c => c.id).join(''); ok(la('2026-12-25') === 'abcd' && la('2026-12-25', true) === 'abcde' && la('2027-01-01', true) === 'abe' && M.ending.lands(undefined, '2026-12-25', true, () => true).length === 0, '大地を えらぶ: 公開して いる ものだけ。&draft=1 なら draft も(ファイルの ない ものは 出さない)'); ok(/MathRPG\.start\(id, app, \{ courses: COURSES \}\)/.test(src), 'index.html: COURSES を ゲームに 渡す'); }
  ok(M.courseToday('?date=2027-01-08', new Date(2026, 11, 13)) === '2027-01-08' && M.courseToday('', new Date(2026, 11, 3)) === '2026-12-03' && M.courseToday('?date=abc', new Date(2027, 0, 8)) === '2027-01-08', '今日の 日付(確認用の ?date= も)');
})();

/* KaTeX(公式カードの 数式だけに 使う。作業ルールの 例外:katex/ フォルダと 公式カードだけ) */
section('KaTeX(公式カードの 数式)');
(function () {
  const root = path.join(__dirname, '..'), kd = path.join(root, 'katex');
  ok(!!KX && typeof KX.renderToString === 'function', 'katex/katex.min.js が 読める');
  ok(!!KX && KX.version === '0.16.11', 'KaTeX の 版は 0.16.11(先生の ほかの 教材と 同じ。今は ' + (KX && KX.version) + ')');
  ['katex.min.js', 'katex.min.css', 'LICENSE'].forEach(f => ok(fs.existsSync(path.join(kd, f)), 'katex/' + f + ' が ある'));
  const css = fs.existsSync(path.join(kd, 'katex.min.css')) ? fs.readFileSync(path.join(kd, 'katex.min.css'), 'utf8') : '';
  const fonts = (css.match(/url\(fonts\/[^)]+\.woff2\)/g) || []).map(u => u.slice(4, -1));
  ok(fonts.length >= 20, 'CSS が 文字の形(woff2)を 読む(' + fonts.length + ' 個)');
  fonts.forEach(f => ok(fs.existsSync(path.join(kd, f)), 'katex/' + f + ' が ある'));
  ['index.html'].forEach(function (g) {
    const src = fs.readFileSync(path.join(root, g), 'utf8'), head = src.split('</head>')[0];
    ok(head.indexOf('<link rel="stylesheet" href="katex/katex.min.css">') >= 0, g + ': head で katex/katex.min.css を 読む');
    ok(head.indexOf('<script defer src="katex/katex.min.js"></script>') >= 0, g + ': head で katex/katex.min.js を defer で 読む');
    ok(!/https?:\/\/[^"']*katex/i.test(src), g + ': KaTeX を CDN から 読まない');
  });
  if (Object.values(M.courses).some(C => C.cards)) ok(cardTex > 0, '公式カードの 数式を KaTeX で 確かめた(' + cardTex + ' 個)');
  // 図の 文字の KaTeX の 印(data-tex)は tex を 書いた 部品だけ(問題の図は 今までどおり ふつうの 文字)
  const g0 = M.figure.svg({ type: 'geo', items: [{ t: 'text', p: [0, 0], s: '√2' }, { t: 'point', p: [1, 1], label: 'A' }, { t: 'axis', x: [-1, 1], y: [0, 1] }] });
  const g1 = M.figure.svg({ type: 'geo', items: [{ t: 'text', p: [0, 0], s: '√2', tex: '\\sqrt{2}' }, { t: 'seg', a: [0, 0], b: [1, 0], label: 'a', tex: 'a' }, { t: 'axis', x: [-1, 1], y: [0, 1], tex: { x: 'x', y: 'y', O: '\\mathrm{O}' } }] });
  ok(g0.indexOf('data-tex') < 0 && (g1.match(/data-tex=/g) || []).length === 5 && g1.indexOf('data-tex="\\sqrt{2}"') > 0, '図の 文字: tex の ある 部品だけ KaTeX の 印が 付く(問題の図は 変わらない)');
  // カードの 1行の 表示(エンジン): $ の 外は エスケープ、数式は KaTeX、$ が 奇数なら 文字のまま、KaTeX が なければ 文字のまま
  if (KX) {
    const h = M.cardLineHTML('a < b の とき $x^2$', KX);
    ok(h.indexOf('a &lt; b の とき ') === 0 && h.indexOf('class="katex"') > 0, 'カードの 行: 文字は エスケープ、$…$ は KaTeX');
    ok(M.cardLineHTML('$x^2', KX) === '$x^2' && M.cardLineHTML('<b>$x$</b>', null) === '&lt;b&gt;$x$&lt;/b&gt;', 'カードの 行: $ が 対に ならない・KaTeX が ない ときは 文字のまま');
    ok(M.cardLineHTML('$\\frac{1}{$', KX).indexOf('katex-error') > 0, 'カードの 行: 書き方の まちがいでも 止まらない(赤い 文字で 出る)');
  }
})();

/* ============================================================
 * 問題の 重さ(2026-12-24 先生の指示):暗算で 解ける 数か。ザコは 1問1手、ボスは 2〜3手
 * 大地ごとに tests/courses/<コースID>.js の weight に 型を 書く。答えの 出し直しなど、その 大地だけの 検査は 同じ ファイルの check に 書く
 * ============================================================ */
const WEIGHT = TABLE('weight');
ok(Object.keys(M.courses).every(id => M.courses[id].noRepeat === true && !!WEIGHT[id]), 'どの コースも、重さの 表(weight)と noRepeat が ある');

ids.forEach(function weightTests(cid) {
  const C = M.courses[cid], W = WEIGHT[cid], J = JSON.stringify;
  section('問題の 重さ: ' + cid + '(全部の型)');
  if (W) tryDo(cid + ' の 重さの 表', function () {
    const all = W.one.concat(W.many), last = W.last || [], level = W.level || {}, tid = r => r.type || r;
    ok(J(Object.keys(C.types).sort()) === J(all.filter(k => k.indexOf('{') < 0).sort()), '全部の型が weight の 表に ある');
    // 出る 場所: ふつうの敵は 1手、ボスは 2〜3手。型の level は 場所と 合う(weight の review = 草原の 型を もう一度 出す、さいごの ダンジョンの 敵と、さいごの ボスに まぜると 決めた 軽い 型 last だけは level 0 でも よい)
    if (W.review) ok(W.review.every(e => { const ds = Object.keys(C.dungeons).filter(d => C.dungeons[d].floors.some(f => f.enemies.indexOf(e) >= 0)); return ds.length === 1 && C.dungeons[ds[0]].boss === W.lastBoss; }), 'review の 敵は さいごの ダンジョンだけ');
    Object.keys(C.enemies).forEach(e => C.enemies[e].types.map(M.heavy.key).forEach(t => ok((e === W.lastBoss ? W.many.concat(last) : C.enemies[e].boss ? W.many : W.one).indexOf(t) >= 0, e + ': 重さの 合わない 型 ' + t)));
    const lvOf = (es, want, where) => es.forEach(e => C.enemies[e].types.map(tid).forEach(t => ok(C.types[t].level === want, where + ' の ' + e + ': ' + t + ' の level が ' + want + ' で ない')));
    Object.keys(C.zones).forEach(z => lvOf(C.zones[z].enemies, (level[z] || [])[0], z));
    Object.keys(C.dungeons).forEach(d => { const D0 = C.dungeons[d], L = level[d] || []; D0.floors.concat({ enemies: [D0.boss] }).forEach((f, k) => f.enemies.forEach(e => (M.when.floorTypes(f, e) || C.enemies[e].types).map(tid).forEach(t => ok(C.types[t].level <= L[k] && (C.types[t].level >= 1 || (W.review || []).indexOf(e) >= 0 || (e === W.lastBoss && last.indexOf(t) >= 0)), d + ' ' + (k + 1) + ': ' + e + ' の ' + t + ' の level')))); });
  });
  // 同じ 問題を 2回 続けて 出さない
  let again = 0; Object.keys(C.enemies).forEach(function (e) { const refs = C.enemies[e].types, R1 = U.makeRng(e.length * 977 + 5); let last = ''; for (let i = 0; i < 2000; i++) { const q = M.freshQuestion(C, refs, () => R1.pick(refs), () => Math.floor(R1.next() * 4294967296), last), s = M.revenge.sig(q); if (s === last) again++; last = s; } });
  ok(C.noRepeat === true && again === 0, '同じ 問題が 2回 続いた(' + again + ' 回)');
  // 画面の 文に「ザコ」と 学年の 名前を 出さない
  const NG = /ザコ|算数|数学|小学|中学|高校|[小中高][1-6１-６一二三]|[1-6１-６]年|学年|考査/, texts = [C.title, C.subtitle].concat(C.intro, (C.opening || {}).catch || [], (C.ending || {}).text || []);
  Object.keys(C.enemies).forEach(e => texts.push(C.enemies[e].name, C.enemies[e].line || '', C.enemies[e].winLine || '')); Object.keys(C.dungeons).forEach(d => texts.push(C.dungeons[d].name, C.dungeons[d].unit, C.dungeons[d].bossSign || '', ...C.dungeons[d].floors.map(f => f.sign || '')));
  Object.keys(C.maps).forEach(m => Object.keys(C.maps[m].legend || {}).forEach(k => { const v = C.maps[m].legend[k].event || {}; texts.push.apply(texts, (v.lines || []).map(l => typeof l === 'string' ? l : l.text).concat(v.text || [], v.type === 'gather' ? [v.none, v.some, v.open, v.done] : [])); }));
  (C.scrolls || []).forEach(s => texts.push(s.name, ...s.lines)); C.titles.level.concat(C.titles.special).forEach(t => texts.push(t.name));
  Object.keys(C.types).forEach(t => { texts.push(C.types[t].name); for (let i = 0; i < 50; i++) { const q = M.buildQuestion(C, t, U.makeRng(i * 31 + 3)); texts.push(q.text, q.hint, ...q.explain, ...q.mistakes.map(x => x.msg || '')); } });
  Object.keys(C.otehon || {}).forEach(t => { const D = C.otehon[t]; texts.push(D.title, D.next, ...D.think, ...D.steps.concat(D.after || []).map(s => s.t)); });
  texts.forEach(t => ok(typeof t === 'string' && !NG.test(t), cid + ': 出さない ことばが ある「' + t + '」'));
  // お手本を 見た 印: 記録のことばには 入らず、印の ない 古い セーブは「まだ 見ていない」
  { const st = M.newState({ name: 'ソラ', gender: 0, job: 'hero' }), w = M.password.encode(C, st), r = M.restoreState(JSON.parse(J(st))); ok(M.otehon.list(C).every(id => !M.otehon.seen(r, id)), 'はじめは まだ 見ていない'); M.otehon.list(C).forEach(id => { st.flags[M.otehon.key(id)] = 1; }); const r2 = M.restoreState(JSON.parse(J(st))); ok(M.otehon.list(C).every(id => M.otehon.seen(r2, id)) && M.password.encode(C, st) === w, '見た 印が セーブに 残り、記録のことばは 変わらない'); }
  // その 大地だけの 検査
  if (SPEC[cid].check) tryDo('tests/courses/' + cid + '.js の check', () => SPEC[cid].check(tool(cid)));
});

/* 重い問題(コースの heavy = 3手 以上)は、同じ 戦闘で 3問 続けない。戦闘の 次の 1問の えらび方(engine.js の pickRef)を まねて 数える */
(function heavyTests() {
  const J = JSON.stringify, key = M.heavy.key;
  section('重い問題: 同じ 戦闘で 3問 続けない');
  Object.keys(M.courses).filter(cid => M.courses[cid].heavy).forEach(function (cid) {
    const C = M.courses[cid], used = new Set(), foes = [];
    Object.keys(C.enemies).forEach(function (e) { const E = C.enemies[e]; [E.types, E.phase2 ? E.phase2.types : null].forEach(l => { if (!l) return; l.forEach(r => used.add(key(r))); if (l.some(r => M.heavy.is(C, r))) { foes.push(e); ok(E.boss && l.some(r => !M.heavy.is(C, r)), cid + ' ' + e + ': 重い 型は ボスだけに 出て、重くない 型も ある'); } }); });
    ok(C.heavy.every(k => used.has(k)) && foes.length > 0, cid + ': heavy の 型は どこかの ボスが 出す ' + J(C.heavy));
    const R1 = U.makeRng(20261224); let max = 0, hv = 0, all = 0;
    foes.forEach(e => [1, 0.7].forEach(function (p) { for (let k = 0; k < 3000; k++) {
      const l = C.enemies[e].types, rev = []; let last = null, run = 0, retry = null;
      for (let i = 0; i < 12; i++) {
        const hold = retry && M.heavy.is(C, retry) && M.heavy.list(C, l, run) !== l ? retry : null; if (hold) retry = null;
        const r = retry || M.pickRef(C, l, rev, last, run, R1.next()); retry = null; run = M.heavy.is(C, r) ? run + 1 : 0; max = Math.max(max, run); all++; if (run) hv++; last = r.type || r;
        if (R1.next() < p) { if (hold) retry = hold; const j = rev.indexOf(last); if (j >= 0) rev.splice(j, 1); } else { retry = r; rev.push(last); }
      }
    } }));
    ok(max <= 2 && hv > 0, cid + ': 重い問題は 2問までしか 続かない(いちばん 長くて ' + max + ' 問、' + hv + ' / ' + all + ')');
    console.log('  ' + cid + ': ' + foes.join('・') + ' の 重い問題 ' + hv + ' / ' + all + '、続くのは ' + max + ' 問まで');
  });
})();

/* ============================================================
 * 分野(敵の fields)から 1問ずつ。次の 1問の 決め方は エンジンの NEXTQ(本物の 戦闘と 同じ もの)を そのまま 使う。
 * 画面で 動かす 本物の 戦闘は tests/revenge.js。どの 敵に どの 分野を 書くかは tests/courses/<コースID>.js の fields
 * ============================================================ */
(function fieldsTests() {
  section('分野: さいごの ボスは どの 分野からも 1問ずつ・fields の ない 敵は 今までどおり');
  const J = JSON.stringify, V = M.revenge, N = M.nextq, H = M.heavy, key = H.key, tid = r => r.type || r, WANT = TABLE('fields'), sorted = l => J(l.map(key).sort());
  Object.keys(M.courses).forEach(cid => {
    const C = M.courses[cid], want = WANT[cid] || {}, has = Object.keys(C.enemies).filter(e => C.enemies[e].fields !== undefined);
    ok(J(has.sort()) === J(Object.keys(want).sort()), cid + ': fields を 書いた 敵 ' + J(has));
    has.forEach(e => {
      const E = C.enemies[e], F = E.fields, all = [].concat(...F);
      ok(F.length >= 2 && F.every(f => Array.isArray(f) && f.length > 0) && new Set(all.map(key)).size === all.length && sorted(all) === sorted(E.types), cid + ' ' + e + ': fields の 型は types と 過不足なく 同じで、重ならない');
      ok(J(F) === J(want[e]), cid + ' ' + e + ': 決めた 分野の とおり ' + J(F));
    });
  });
  /* 1つの 戦闘。o = { lv, p: 正解する 割合, carry: 前の 戦闘からの 持ちこし, max: いちばん 長くて 何問 }。主人公は 倒れない ことに して、出方だけを 見る */
  const fight = function (C, E, R1, o) {
    const S = { review: [], revenge: o.carry || null }, b = { phase: 1, lastType: null, heavy: 0, out: [], retry: V.begin(C, S, false) }, log = [];
    let hp = R.enemyMaxHp(E), combo = 0, last = '';
    while (hp > 0 && log.length < (o.max || 60)) {
      const was = b.retry, n = N.make(C, E, b, S.review, last, () => R1.next()); if (!n.q) { log.push(null); break; }
      last = n.sig; b.retry = null; N.shown(C, E, b, n); if (was && was.carried) S.revenge = null;
      const right = R1.next() < o.p; log.push({ t: n.q.type, k: key(n.ref), was: was, rv: n.rv, hold: n.hold, sig: n.sig });
      if (right) { V.right(S, n.rv, false); if (n.hold) b.retry = n.hold; combo++; hp -= R.playerDamage(o.lv, combo, 'warrior'); const i = S.review.indexOf(n.q.type); if (i >= 0) S.review.splice(i, 1); }
      else { combo = 0; S.review.push(n.q.type); if (S.review.length > 12) S.review.shift(); b.retry = V.wrong(S, n.rv, n.rv ? n.rv.ref : n.ref, n.sig, false); }
    }
    return log;
  };
  /* 決まりの とおりか(エンジンの FIELDS を 使わずに 見る) */
  const obey = function (C, E, log) {
    const F = E.fields.map(f => f.map(tid)), out = new Set(), bad = []; let run = 0;
    log.forEach(function (x, i) {
      if (!x) return bad.push(i + ': 問題が 出ない');
      const f = F.findIndex(g => g.indexOf(x.t) >= 0), heavy = (C.heavy || []).indexOf(x.k) >= 0;
      if (x.was && !x.hold) { if (x.t !== tid(x.was.ref)) bad.push(i + ': リベンジが 先に 出ない'); }
      else if (f < 0) bad.push(i + ': この 敵に ない 型 ' + x.t);
      else if (out.size < F.length && out.has(f)) bad.push(i + ': まだ 出ていない 分野が あるのに ' + x.t);
      if (x.hold && heavy) bad.push(i + ': 重い リベンジの 前に はさむ 問題が 重い');
      if (i && x.sig === log[i - 1].sig) bad.push(i + ': 同じ 問題が 続く');
      run = heavy ? run + 1 : 0; if (run > 2) bad.push(i + ': 重い 問題が 3問 続く');
      if (f >= 0) out.add(f);
    });
    return { bad: bad, out: out.size };
  };
  Object.keys(WANT).forEach(cid => Object.keys(WANT[cid]).forEach(function (e) {
    const C = M.courses[cid], E = C.enemies[e], n = E.fields.length, at = t => E.fields.findIndex(f => f.map(tid).indexOf(t) >= 0), R1 = U.makeRng(20261227), tag = cid + ' ' + e + ': ';
    /* 全問 正解 1000回: はじめの 4問に 4つの 分野が 1問ずつ。順番の 24とおりが 同じくらい(カイ2乗。自由度 23 の 0.1% の 点 = 49.7) */
    const perm = {}, pos = E.fields.map(() => E.fields.map(() => 0)); let four = 0, len = 99, bad = [];
    for (let k = 0; k < 1000; k++) {
      const l = fight(C, E, R1, { lv: E.level + k % 4, p: 1 }), h = l.slice(0, n).map(x => x ? at(x.t) : -1); bad = bad.concat(obey(C, E, l).bad); len = Math.min(len, l.length);
      if (h.length === n && new Set(h).size === n && h.indexOf(-1) < 0) { four++; perm[h.join('')] = (perm[h.join('')] || 0) + 1; h.forEach((f, i) => pos[i][f]++); }
    }
    ok(n === 4 && four === 1000 && !bad.length, tag + '全問 正解の 戦闘 1000回の うち ' + four + '回で、はじめの 4問に 4つの 分野が 1問ずつ ' + bad.slice(0, 3));
    const exp = 1000 / 24, ps = Object.keys(perm), chi = ps.reduce((a, p) => a + Math.pow(perm[p] - exp, 2) / exp, 0) + (24 - ps.length) * exp;
    ok(chi < 49.7 && [].concat(...pos).every(x => x > 190 && x < 310), tag + '分野の 順番が かたよらない(カイ2乗 ' + chi.toFixed(1) + '、何問目に どの 分野か ' + J(pos) + ')');
    /* どの 職業でも、レベルの 上限でも、4問 より 前に 戦いが 終わらない */
    let short = 99; for (let lv = E.level; lv <= R.levelCap(C, {}); lv++) Object.keys(M.JOBS).forEach(j => { let hp = R.enemyMaxHp(E), c = 0; while (hp > 0) hp -= R.playerDamage(lv, ++c, j); short = Math.min(short, c); });
    ok(short >= n, tag + 'いちばん 強い 主人公でも ' + n + '問は 出る(' + short + '問)');
    /* まちがいを まぜる */
    let mix = 0, qs = 0; bad = []; [0.8, 0.5, 0.2].forEach(p => { for (let k = 0; k < 1000; k++) { const l = fight(C, E, R1, { lv: E.level, p: p, max: 40 }), r = obey(C, E, l); qs += l.length; bad = bad.concat(r.bad); if (r.out === n) mix++; } });
    ok(!bad.length && mix > 1500, tag + 'まちがいを まぜた 戦闘 3000回が 決まりの とおり(どの 分野も 出た 戦闘 ' + mix + ')' + bad.slice(0, 3));
    /* リベンジを 持ちこす: 分野に ある 型は その 分野に 数え、ない 型は 数えない */
    let inn = 0, outs = 0; bad = [];
    Object.keys(C.types).filter(t => V.ref(C, { t: t, s: 'x' })).forEach(t => [1, 0.6].forEach(p => { for (let k = 0; k < 20; k++) {
      const l = fight(C, E, R1, { lv: E.level, p: p, carry: { t: t, s: 'x' }, max: 40 }), f = at(t); if (f < 0) outs++; else inn++; bad = bad.concat(obey(C, E, l).bad);
      if (!l[0] || l[0].t !== t || !l[0].rv || !l[0].rv.carried) bad.push('持ちこしが 1問目に 出ない ' + t);
      if (p === 1) { const h = l.slice(f < 0 ? 1 : 0, f < 0 ? n + 1 : n).map(x => at(x.t)); if (h.length !== n || new Set(h).size !== n || h.indexOf(-1) >= 0) bad.push('持ちこし ' + t + ' の とき ' + J(h)); }
    } }));
    ok(!bad.length && inn > 0 && outs > 0, tag + 'リベンジを 持ちこした 戦闘(分野に ある 型 ' + inn + '回・ない 型 ' + outs + '回)が 決まりの とおり ' + bad.slice(0, 3));
    /* 問題を 作れない 型が あっても 止まらず、代わりに 出た 型の 分野で 数える */
    bad = []; E.types.map(tid).forEach(function (t) {
      const broken = Object.assign({}, C.types[t], { gen: () => { throw new Error('作れない'); } }), C2 = Object.assign({}, C, { types: Object.assign({}, C.types, { [t]: broken }) });
      for (let k = 0; k < 40; k++) {
        const b = { phase: 1, lastType: null, heavy: 0, out: [], retry: null }, seen2 = new Set(); let last = '';
        for (let i = 0; i < 8; i++) { const x = N.make(C2, E, b, [], last, () => R1.next()); if (!x.q || x.q.type === t) { bad.push(t); break; } last = x.sig; N.shown(C2, E, b, x); seen2.add(at(x.q.type)); if (J(b.out.slice().sort()) !== J(Array.from(seen2).sort())) bad.push(t + ' の 代わりに ' + x.q.type + ' ' + J(b.out)); }
      }
    });
    ok(!bad.length, tag + '問題を 作れない 型が あっても、止まらず、出た 型の 分野で 数える ' + bad.slice(0, 3));
    /* 重い型だけの 分野が 残って いても、重い 問題は 3問 続けない */
    const hr = E.types.filter(r => H.is(C, r)), E2 = Object.assign({}, E, { fields: [hr.slice(0, 1), E.types.filter(r => !H.is(C, r)).slice(0, 2)] }); let hv = 0;
    for (let k = 0; hr.length && k < 200; k++) if (H.is(C, N.make(C, E2, { phase: 1, lastType: null, heavy: 2, out: k % 2 ? [1] : [], retry: null }, [], '', () => R1.next()).ref)) hv++;
    ok(hv === 0, tag + '重い型だけの 分野が 残っても、重い 問題は 3問 続かない(' + hv + ')');
    console.log('  ' + tag + '全問 正解 1000回(4分野が 1問ずつ ' + four + '回・順番の かたより カイ2乗 ' + chi.toFixed(1) + '。49.7 まで)、まちがい入り 3000回 ' + qs + '問、持ちこし ' + (inn + outs) + '回');
  }));
  /* fields の ない 敵: 前の 版(2026-12-26 の battle の 中)の 書き方と、同じ 乱数で 同じ 問題が 出る。fields の ある ボスも、fields を とれば 前と 同じ */
  const before = function (C, E, b, review, last, rnd) {
    const list = E.types; if (b.retry && H.is(C, b.retry.ref) && H.list(C, list, b.heavy) !== list) b.retry = null;
    const again = !!b.retry && (b.retry.carried || list.indexOf(b.retry.ref) >= 0), seedFn = () => Math.floor(rnd() * 4294967296);
    let q = M.freshQuestion(C, list, () => again ? b.retry.ref : M.pickRef(C, list, review, b.lastType, b.heavy, rnd()), seedFn, last);
    for (let k = 0; again && q && k < 6 && V.sig(q) === b.retry.sig; k++) q = M.freshQuestion(C, list, () => b.retry.ref, seedFn, '') || q;
    return q;
  };
  let same = 0, diff = 0;
  Object.keys(M.courses).forEach(cid => { const C = M.courses[cid], carr = Object.keys(C.types).filter(t => V.ref(C, { t: t, s: 'x' })); Object.keys(C.enemies).filter(e => !C.enemies[e].phase2).forEach(function (e, no) {
    const E = Object.assign({}, C.enemies[e], { fields: undefined });
    for (let k = 0; k < 60; k++) {
      const A = U.makeRng(k * 7919 + no), B = U.makeRng(k * 7919 + no), Z = U.makeRng(k + 5), S = { review: [], revenge: k % 3 ? null : { t: carr[(k + no) % carr.length], s: 'x' } }, b = { phase: 1, lastType: null, heavy: 0, out: [], retry: V.begin(C, S, false) }; let last = '';
      for (let i = 0; i < 12; i++) {
        const q0 = before(C, E, Object.assign({}, b), S.review, last, () => A.next()), n = N.make(C, E, b, S.review, last, () => B.next());
        if (q0 && n.q && q0.type === n.q.type && M.qSig(q0) === M.qSig(n.q) && A.next() === B.next()) same++; else diff++;
        last = n.sig; b.retry = null; N.shown(C, E, b, n);
        if (Z.next() < 0.6) { if (n.hold) b.retry = n.hold; const j = S.review.indexOf(n.q.type); if (j >= 0) S.review.splice(j, 1); } else { S.review.push(n.q.type); b.retry = V.wrong(S, n.rv, n.rv ? n.rv.ref : n.ref, n.sig, false); }
      }
    }
  }); });
  ok(diff === 0 && same > 5000, 'fields の ない 敵は、同じ 乱数なら 前と 同じ 問題(同じ ' + same + '・ちがう ' + diff + ')');
  console.log('  fields の ない 敵: 前の 版と 同じ 問題 ' + same + '問・ちがう 問題 ' + diff + '問');
})();

/* ============================================================
 * リベンジ(まちがえた 次の 同じ型の問題)の きまりごと。画面の 動きは tests/revenge.js
 * ============================================================ */
/* 記録のことばの 見本(前の 版の エンジンで 作った もの)は tests/courses/<コースID>.js の pw・pwOtomo。書きかえない */
const PW_BEFORE = TABLE('pw'), PW_OTOMO = TABLE('pwOtomo');
(function revengeTests() {
  const V = M.revenge, J = JSON.stringify, mk = () => M.newState({ name: 'ソラ', gender: 0, job: 'hero' });
  section('リベンジ: 持ちこし・上乗せ・セーブ');
  Object.keys(M.courses).forEach(function (cid) {
    const C = M.courses[cid], refs = [], n0 = fails;
    Object.keys(C.enemies).forEach(id => { const E = C.enemies[id]; E.types.concat(E.phase2 ? E.phase2.types : []).forEach(r => refs.push(r)); });
    refs.forEach(function (ref) {
      const tid = typeof ref === 'string' ? ref : ref.type, q = M.buildQuestion(C, ref, U.makeRng(77)), sig = V.sig(q);
      // 戦闘中: まちがえる → 同じ型を もう一度 → 正解で 1回だけ 成功
      let S = mk(); const rv = V.wrong(S, null, ref, sig, false);
      ok(rv && rv.ref === ref && rv.sig === sig && !rv.carried && S.revenge.t === tid, cid + ' ' + tid + ': まちがえたら 次は 同じ型');
      const rv2 = V.wrong(S, rv, ref, sig, false); ok(rv2 && !rv2.carried && S.revenge.t === tid, cid + ' ' + tid + ': リベンジ問題を まちがえたら もう一度');
      ok(V.right(S, rv2, false) === true && S.revenge === null && V.right(S, null, false) === false && V.begin(C, S, false) === null, cid + ' ' + tid + ': 成功は 1回だけ。そのあとは 持ちこさない');
      // 答えずに 終わる(負け・にげ・閉じる)→ セーブを 読み直しても 次の 戦闘の 1問目に 同じ型(opt も 同じ)
      S = mk(); V.wrong(S, null, ref, sig, false); S = M.restoreState(JSON.parse(J(S)));
      const c = V.begin(C, S, false);
      ok(c && c.carried && c.sig === sig && J(c.ref) === J(ref), cid + ' ' + tid + ': 閉じて 開いても 同じ型を 持ちこす(' + J(c && c.ref) + ')');
      // 特訓: 出ない・消えない・上書きしない・成功しても 消えない
      const keep = J(S.revenge); ok(V.begin(C, S, true) === null && !!V.wrong(S, null, refs[0], 'zz', true) && V.right(S, { ref: ref }, true) && J(S.revenge) === keep, cid + ' ' + tid + ': にがて特訓では 持ちこしが 変わらない');
      // 持ちこした 問題を まちがえる → もう 出ない(エンジンは 問題を 出したときに S.revenge を 消す)
      S.revenge = null; ok(V.wrong(S, c, ref, sig, false) === null && S.revenge === null && V.begin(C, S, false) === null, cid + ' ' + tid + ': 持ちこした 問題を まちがえたら 次へ 持ちこさない');
      ok(V.sig(q) === V.sig(M.buildQuestion(C, ref, U.makeRng(77))) && V.sig(q).length <= 8, cid + ' ' + tid + ': 問題の しるしは 短く、同じ問題なら 同じ');
    });
    ['x', 5, [], {}, { t: '' }, { t: 5 }, { t: 'nai', s: 'a' }, { t: 'toString' }, { t: '__proto__' }, true].forEach(function (bad) {
      const S = M.restoreState({ v: 1, name: 'ソラ', job: 'hero', lv: 5, hp: 10, revenge: bad }); let r = 'x', t = false; try { r = V.begin(C, S, false); } catch (e) { t = true; }
      ok(!!S && !t && r === null && S.revenge === null, cid + ': おかしな 持ちこし ' + J(bad) + ' は 捨てて 止まらない');
    });
    if (fails === n0) console.log('  ' + cid + ': 敵の 型 ' + refs.length + ' 個');
  });
  // 古い セーブ・HP 0 の セーブ
  const old = mk(); delete old.revenge; old.hp = 12; const L = M.restoreState(JSON.parse(J(old)));
  ok(L && L.revenge === null && Object.keys(old).every(k => J(L[k]) === J(old[k])), '古い セーブ(リベンジの 項目なし)は ほかの 項目を 変えずに 読める');
  [0, -5, null, 'x'].forEach(h => { const S = M.restoreState(JSON.parse(J(Object.assign(mk(), { lv: 7, hp: h })))); ok(S && S.hp === R.maxHp(7, 'hero'), 'HP が ' + h + ' の セーブは 最大HP で 始まる'); });
  // 記録のことば: 前の 版の エンジンで 作った ことば(27文字・29文字)が 同じように 読める。レベルや ボスが 同じ 記録からは 同じ ことばが できる
  Object.keys(PW_BEFORE).forEach(function (cid) { PW_BEFORE[cid].forEach(function (w, i) {
    const o = M.password.decode(M.courses[cid], w.pw); ok(w.pw.length === [27, 29][i] && J(o) === w.out, cid + ': 前の 版で 書きうつした ' + [27, 29][i] + '文字の ことばが 同じように 読める');
  }); });
  ok(Object.keys(M.courses).every(id => isDraft(id) || PW_BEFORE[id] && PW_OTOMO[id]), 'ことばの 見本が 公開する 全コースに ある');
  const S1 = mk(); S1.revenge = { t: 'a', s: 'b' }; ok(M.password.encode(M.courses[ids[0]], mk()) === M.password.encode(M.courses[ids[0]], S1), '持ちこしは 記録のことばを 変えない');

  section('リベンジ: わざと まちがえても 1問あたりの 経験値が 得にならない(全コース・草原も)');
  /* まちがえた 次は かならず リベンジに 成功する、いちばん 得な 進め方で くらべる。wrong: まちがえる 問題の 番号。実際に 起きた まちがいだけを 数える */
  const sim = function (E, lv, job, combo, wrong) {
    let hp = R.maxHp(lv, job), e = R.enemyMaxHp(E), t = 0, c = combo, rev = false, n = 0, made = 0, rights = 0;
    while (e > 0 && hp > 0 && t < 99) {
      t++;
      if (wrong.indexOf(t) >= 0) { made++; rev = true; c = 0; hp -= R.enemyDamage(E, lv); if (hp <= 0) break; }
      else { rights++; if (rev) { n++; rev = false; } c++; e -= R.playerDamage(lv, c, job); if (e <= 0) break; }
      if (E.boss && t % 3 === 0) hp -= Math.max(1, Math.round(R.enemyDamage(E, lv) * 0.5));
    }
    return { q: t, made: made, n: n, rights: rights, win: e <= 0 && hp > 0 };
  };
  const sets = []; for (let a = 1; a <= 10; a++) { sets.push([a]); for (let b = a + 1; b <= 10; b++) { sets.push([a, b]); for (let d = b + 1; d <= 10; d++) sets.push([a, b, d]); } }
  const done = {}; let cases = 0, foes = 0;
  Object.keys(M.courses).forEach(function (cid) { const C = M.courses[cid]; Object.keys(C.enemies).forEach(function (eid) {
    const E = C.enemies[eid], key = J([E.level, E.hp, E.atk, E.xp, !!E.boss]), x0 = R.xpOf(E), one = V.xp(x0, E, 1, 1); foes++;
    ok(V.xp(x0, E, 0, 3) === 0 && one > 0 && one === Math.round(x0 / Math.max(1, E.hp || 1) / 2), cid + ' ' + eid + ': 上乗せは 1問ぶんの 半分(' + one + ' / ' + x0 + ')');
    if (done[key]) return; done[key] = 1;            // 強さが 同じ 敵は 1回だけ 計算する
    M.JOBS.forEach(function (j) { const X = Math.round(x0 * (j.xp || 1)); for (let lv = Math.max(1, E.level - 8); lv <= Math.min(40, E.level + 8); lv++) for (let c = 0; c <= 11; c++) {
      const z = sim(E, lv, j.id, c, []); if (!z.win) continue;
      let worst = null;
      sets.forEach(function (w) { const r = sim(E, lv, j.id, c, w); if (!r.win || r.made !== w.length) return; cases++; if ((X + V.xp(X, E, r.n, r.rights)) * z.q > X * r.q) worst = w; });
      // 前の 戦闘で わざと まちがえて にげ(1問・経験値 0)、持ちこしに 成功する
      const r = sim(E, lv, j.id, 0, []); if (r.win) { cases++; if ((X + V.xp(X, E, 1, r.rights)) * z.q > X * (r.q + 1)) worst = ['持ちこし']; }
      ok(!worst, cid + ' ' + eid + '(' + j.id + ' Lv' + lv + ' ' + c + 'コンボから): わざと まちがえると 得になる ' + J(worst));
    } });
  }); });
  console.log('  敵 ' + foes + ' 体(強さの ちがう ' + Object.keys(done).length + ' 通り)、' + cases + ' 通りの 進め方');
})();

/* ============================================================
 * おとも(仲間モンスター)の きまりごと。画面の 動きは tests/otomo.js
 * ============================================================ */
/* おともの 並び順(記録のことばの 番号)は tests/courses/<コースID>.js の otomoOrder */
const OTOMO_ORDER = TABLE('otomoOrder');
(function otomoTests() {
  const O = M.otomo, J = JSON.stringify, mk = () => M.newState({ name: 'ソラ', gender: 0, job: 'hero' }), KIND = ['hiso', 'tate', 'teate'], cids = Object.keys(M.courses);
  section('おとも: 敵と 助けの 割りふり・並び順');
  cids.forEach(function (cid) {
    const C = M.courses[cid], L = O.list(C), zako = Object.keys(C.enemies).filter(id => !C.enemies[id].boss), cnt = KIND.map(k => L.filter(id => C.otomo[id] === k).length);
    ok(J(L.slice().sort()) === J(zako.slice().sort()) && Object.keys(C.otomo).length === L.length, cid + ': 全部の ザコに 助けが あり、ボスは おともに ならない');
    ok(L.length <= O.MAX, cid + ': おともは ' + O.MAX + ' 体まで(' + L.length + ')');
    ok(Math.max(...cnt) - Math.min(...cnt) <= 1, cid + ': 3種類の 数が そろっている(' + cnt.join('・') + ')');
    Object.keys(C.zones).forEach(z => ok(new Set(C.zones[z].enemies.map(id => C.otomo[id])).size >= 2, cid + ' ' + z + ': 草原に ちがう 助けの 敵が 2種類 以上'));
    ok(!!OTOMO_ORDER[cid] && L.join(' ') === OTOMO_ORDER[cid], cid + ': おともの 並び順が 変わっていない');
    console.log('  ' + cid + ': ' + L.length + ' 体(ひそひそ ' + cnt[0] + '・たて ' + cnt[1] + '・てあて ' + cnt[2] + ')');
  });

  section('おとも: 助けは 1回の 戦闘で 1度だけ・特訓では 働かない');
  cids.forEach(function (cid) { const C = M.courses[cid]; O.list(C).forEach(function (id) {
    const S = mk(); ok(O.begin(C, S, false) === null, cid + ': おともが いなければ 助けは ない'); O.add(C, S, id);
    const h = O.begin(C, S, false), k = C.otomo[id];
    ok(KIND.filter(x => x !== k).every(x => !O.use(h, x)) && O.use(h, k) === true && KIND.every(x => !O.use(h, x)) && !O.use(h, k), cid + ' ' + id + ': 自分の 助けだけを 1度だけ');
    ok(O.use(O.begin(C, S, false), k) === true, cid + ' ' + id + ': 次の 戦闘では また 使える'); ok(O.begin(C, S, true) === null && KIND.every(x => !O.use(null, x)), cid + ' ' + id + ': にがて特訓では 働かない');
  }); });
  for (let max = 1; max <= 400; max++) for (const hp of [1, Math.ceil(max / 2), max - 1, max]) { const h = O.heal(hp, max); ok(h >= 0 && hp + h <= Math.max(hp, max) && h <= Math.max(1, Math.round(max * 0.1)) && (hp < max ? h >= 1 : h === 0), 'てあては 最大HPの 1割まで(' + hp + '/' + max + ')'); }

  section('おとも: ひそひそから 答えが 分からない(全部の型)');
  /* エンジンの 見分け(OTOMO.tells)を 使わずに、文字の ならびで 調べる。答えと 同じ 書き方(符号は 見ない)が 文の 中に あれば 失敗 */
  const flat = s => String(s).replace(/−/g, '-').replace(/\s+/g, '').replace(/√\{(\d+)\}/g, '√$1'), esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const inside = function (line, ans) {
    const a = flat(ans).replace(/^[-±]/, ''), l = flat(line), forms = [a];
    if (a.indexOf('/') > 0) { const p = a.split('/'); forms.push('{' + p[0] + '/' + p[1] + '}'); const r = /^(\d*)√(\d+)$/.exec(p[0]); if (r) forms.push('{' + (r[1] || 1) + '/' + p[1] + '}√' + r[2]); if (/^\d+$/.test(p[0]) && /^\d+$/.test(p[1])) forms.push(String(+p[0] / +p[1])); }
    return forms.some(f => new RegExp('(^|[^\\d.√])' + esc(f) + '(?![\\d.])').test(l));
  };
  cids.forEach(function (cid) {
    const C = M.courses[cid], n = { line: 0, hint: 0, none: 0 }, types = Object.keys(C.types), n0 = fails;
    types.forEach(function (t) { for (let sd = 1; sd <= 400; sd++) {
      const q = M.buildQuestion(C, t, U.makeRng(sd * 6151 + 29)), w = O.whisper(q), tag = cid + ' ' + t + '#' + sd; n[w.kind]++;
      if (w.kind === 'hint') { ok(w.text === q.hint && typeof w.text === 'string' && w.text.length > 0, tag + ': ヒントは いつもの 💡ヒントと 同じ文');
        /* ヒントに 答えが 出ていないか。問題文に ある 数・公式に 出る 1 と 2 と 1/2・「…」の ある 例の ならびは のぞく */
        const pb = q.text + ' ' + (q.expr || ''), hit = /…/.test(q.hint) ? [] : (q.answers || []).filter(a => typeof a === 'string' && !/^-?(0|1|2|1\/2)$/.test(a) && !/^[-+<>αβ]$/.test(a) && inside(q.hint, a) && !inside(pb, a) && !(a === 'π' && pb.indexOf('π') >= 0)); ok(!hit.length, tag + ': ヒントに 答え ' + hit.join(' と ') + ' が 出ている「' + q.hint + '」'); continue; }
      if (w.kind === 'none') { ok(w.text === '', tag + ': ヒントからも 答えが 分かる ときは 何も 言わない'); continue; }
      ok(w.text === q.explain[0], tag + ': 1行目は 解説の 1行目そのまま');
      ok(['form', 'table', undefined].indexOf(q.input) >= 0, tag + ': 選ぶ・並べ替え・図を かく・不等式の 形の 問題は ヒント(' + q.input + ')');
      ok(!q.answers.some(a => /^[-+<>αβ]$/.test(a)), tag + ': 符号を 答える 問題は ヒント');
      const hit = q.answers.filter(a => inside(w.text, a)); ok(!hit.length, tag + ': 1行目に 答え ' + hit.join(' と ') + ' が 出ている「' + w.text + '」');
      if (q.accept) { const ns = (flat(w.text).match(/\d+/g) || []).map(Number), two = q.answers.length === 2; ok(!two || !ns.some(x => ns.some(y => [[x, y], [-x, y], [x, -y], [-x, -y]].some(p => { try { return q.accept(p, p.map(String)) === true; } catch (e) { return false; } }))), tag + ': 1行目の 数の 組が 正解に なる「' + w.text + '」'); }
    } });
    if (fails === n0) console.log('  ' + cid + ': 型 ' + types.length + ' × 400 問(1行目 ' + n.line + '・ヒント ' + n.hint + '・言わない ' + n.none + ')');
  });

  section('おとも: レベル不足で 全問正解でも 勝てない ボスには、おともが いても 勝てない');
  /* kind: 助けの 種類、wrong: まちがえる 問題の 番号。体力は 満タンから */
  const fight = function (E, lv, job, kind, wrong) {
    const mh = R.maxHp(lv, job), D = R.enemyDamage(E, lv), half = Math.max(1, Math.round(D * 0.5)); let hp = mh, e = R.enemyMaxHp(E), c = 0, rev = false; const h = kind ? { kind: kind, used: false } : null;
    for (let t = 1; t < 200; t++) {
      if (wrong.indexOf(t) >= 0) { c = 0; rev = true; hp -= O.use(h, 'tate') ? half : Math.max(1, D); if (hp <= 0) return false; }
      else { c++; e -= R.playerDamage(lv, c, job); if (rev) { rev = false; const g = O.heal(hp, mh); if (g > 0 && O.use(h, 'teate')) hp += g; } if (e <= 0) return true; }
      if (t % 3 === 0) { hp -= half; if (hp <= 0) return false; }
    }
    return false;
  };
  const W = [[]]; for (let a = 1; a <= 12; a++) { W.push([a]); for (let b = a + 1; b <= 12; b++) { W.push([a, b]); for (let d = b + 1; d <= 12; d++) W.push([a, b, d]); } }
  let lost = 0, cases = 0; const seen = {};
  cids.forEach(cid => M.bossIds(M.courses[cid]).forEach(function (bid) {
    const E = M.courses[cid].enemies[bid], key = J([E.level, E.hp, E.atk]); if (seen[key]) return; seen[key] = 1;
    M.JOBS.forEach(j => { for (let lv = 1; lv <= 40; lv++) { if (fight(E, lv, j.id, null, [])) continue; lost++;
      const w = KIND.map(k => W.filter(x => { cases++; return fight(E, lv, j.id, k, x); }).map(x => k + ':' + x)).reduce((a, b) => a.concat(b), []);
      ok(!w.length, cid + ' ' + bid + '(' + j.id + ' Lv' + lv + '): おともが いると 勝ててしまう ' + w.slice(0, 3).join(' ')); } });
  }));
  ok(lost > 0, '全問正解でも 勝てない 組み合わせが ある'); console.log('  勝てない 組み合わせ ' + lost + ' 通り × まちがえ方・助け = ' + cases + ' 通り');

  section('おとも: なりやすさ・1体目は 3勝目までに かならず');
  cids.forEach(function (cid) {
    const C = M.courses[cid], L = O.list(C), RT = { field: [0.4, 3], dungeon: [0.25, 5], castle: [0.2, 5] };
    L.forEach(function (id) {
      const p = O.place(C, id), z = Object.keys(C.zones).some(k => C.zones[k].enemies.indexOf(id) >= 0); ok((p === 'field') === z && J(O.RATE[p]) === J(RT[p]), cid + ' ' + id + ': 場所ごとの なりやすさ(' + p + ')');
      const S = mk(); O.add(C, S, L[(L.indexOf(id) + 1) % L.length]);                 // 2体目から: くじに はずれ続けても、同じ敵 N回目で かならず
      let k = 1; while (!O.win(C, S, id, 0.9999)) k++; ok(k === RT[p][1] && S.otomo.cur !== id, cid + ' ' + id + ': はずれ続けても ' + RT[p][1] + '回目で かならず(' + k + ')');
      const before = J(S.otomo); ok(!O.win(C, S, id, 0) && J(S.otomo) === before, cid + ' ' + id + ': 図鑑に いる 敵は あらためて 仲間に ならない');
      const S2 = mk(); O.add(C, S2, L[(L.indexOf(id) + 1) % L.length]); ok(!O.win(C, S2, id, RT[p][0]), cid + ' ' + id + ': くじの はずれ'); ok(O.win(C, S2, id, RT[p][0] - 0.0001), cid + ' ' + id + ': くじの あたり');
    });
    for (let i = 0; i < 500; i++) { const r = U.makeRng(i + 1); let S = mk(), k = 0, got = false; while (!got && k < 9) { k++; got = O.win(C, S, r.pick(L), i % 2 ? 0.9999 : r.int(0, 9999) / 10000); if (i % 3 === 0) S = M.restoreState(JSON.parse(J(S))); } ok(got && k <= 3 && O.cur(C, S) && O.met(C, S).length === 1, cid + ': 1体目は 3勝目までに かならず(' + k + ')'); }
    M.bossIds(C).concat(['#train', 'nai', 'constructor', '__proto__', null]).forEach(id => { const S = mk(), b = J(S); ok(!O.win(C, S, id, 0) && J(S) === b, cid + ': ' + id + ' は 仲間に ならない'); });
  });

  section('おとも: 古い セーブ・こわれた 値');
  const old = mk(); delete old.otomo; old.gold = 77; const Lo = M.restoreState(JSON.parse(J(old))); ok(Lo && J(Lo.otomo) === J({ cur: null, dex: {}, wins: {}, first: 0 }) && Object.keys(old).every(k => J(Lo[k]) === J(old[k])), '古い セーブ(おともの 項目なし)は ほかの 項目を 変えずに 読める');
  cids.forEach(function (cid) { const C = M.courses[cid], A = O.list(C)[0], B = M.bossIds(C)[0];
    [null, 0, 'x', true, [], [1], {}, { cur: A }, { cur: 5, dex: 5, wins: 5, first: 'x' }, { cur: 'nai', dex: { nai: 1 } }, { cur: B, dex: { [B]: 1 } }, { cur: 'constructor', dex: { constructor: 1 } }, JSON.parse('{"cur":"__proto__","dex":{"__proto__":1}}'), { cur: {}, dex: [A], wins: { [A]: -3 }, first: -2 }, { dex: { [A]: 0 }, wins: { [A]: 1e99 }, first: NaN }].forEach(function (bad) {
      let t = null, S = null; try { S = M.restoreState(JSON.parse(J(Object.assign(mk(), { otomo: bad })))); ok(O.cur(C, S) === null && O.met(C, S).length === 0 && O.begin(C, S, false) === null, cid + ': こわれた 値 ' + J(bad) + ' は おともなし'); const w = M.password.encode(C, S); ok(w.length === 27 && !('otomo' in M.password.decode(C, w)), cid + ': こわれた 値でも ことばは 27文字'); O.win(C, S, A, 0); ok(O.cur(C, S) === A, cid + ': そのあと 仲間に できる ' + J(bad)); } catch (e) { t = e; }
      ok(!t, cid + ': こわれた 値 ' + J(bad) + ' で 止まる ' + t);
    });
    const S = mk(); O.add(C, S, A); O.win(C, S, O.list(C)[1], 0.9999); const keep = J(S.otomo); ok(J(M.restoreState(JSON.parse(J(S))).otomo) === keep, cid + ': 正しい 値は そのまま 読める');
  });

  section('おとも: 記録のことば');
  Object.keys(PW_BEFORE).forEach(cid => PW_BEFORE[cid].forEach(w => { const o = M.password.decode(M.courses[cid], w.pw); ok(o && !('otomo' in o), cid + ': 前に 書きうつした ' + w.pw.length + '文字の ことばは「おともなし」'); }));
  Object.keys(PW_OTOMO).forEach(cid => { const w = PW_OTOMO[cid], o = M.password.decode(M.courses[cid], w.pw); ok(o && o.otomo === w.otomo && o.lv === w.lv && o.gold === w.gold, cid + ': おともを 連れた 前の ことばから、同じ おともに もどる'); });
  cids.forEach(function (cid) { const C = M.courses[cid]; O.list(C).forEach(function (id, i) { [0, 1].forEach(function (v2) {
    const S = M.newState({ name: 'あいうえおか', gender: 1, job: 'mage' }); S.lv = 21; S.xp = 33; S.gold = 456; if (v2) { S.color = 3; S.items.charm = 2; }
    const p0 = M.password.encode(C, S), o0 = M.password.decode(C, p0); O.add(C, S, id); O.list(C).slice(0, 5).forEach(x => { S.otomo.dex[x] = 1; });
    const p = M.password.encode(C, S), o = M.password.decode(C, p), rest = Object.assign({}, o); delete rest.otomo;
    ok(p.length === (v2 ? 29 : 27) && p0.length === p.length && !('otomo' in o0) && o.otomo === id && J(rest) === J(o0), cid + ' ' + id + ': ' + p.length + '文字の ことばから 同じ おともに もどり、ほかは 変わらない');
    if (i === O.list(C).length - 1) { const C2 = Object.assign({}, C, { otomo: Object.fromEntries(Object.entries(C.otomo).slice(0, -1)) }), o2 = M.password.decode(C2, p); ok(o2 && !('otomo' in o2), cid + ': 知らない 番号の ことばは「おともなし」で 読める'); }
  }); }); });
})();

/* 前の 版の 本物の 画面で 遊んだ セーブ(tests/courses/<コースID>.js の save。ある 大地だけ) */
ids.filter(cid => SPEC[cid].save).forEach(cid => tryDo('tests/courses/' + cid + '.js の save', () => SPEC[cid].save(tool(cid))));

/* ------------------------------------------------------------
 * オープニングムービー(M.movie)の きまりごと。画面の 動きは tests/movie.js
 * ------------------------------------------------------------ */
(function movieTests() {
  const V = M.movie, J = JSON.stringify, mk = () => M.newState({ name: 'ソラ', gender: 0, job: 'hero' }), cids = Object.keys(M.courses);
  /* 全部の 場面を 50ミリ秒ごとに 動かして、絵の 置き場所を 調べる */
  const walk = function (cast, label) {
    const plan = V.plan(cast); ok(plan.length >= 3 && plan[plan.length - 1].id === 'title' && plan.every((s, i) => s.at === (i ? plan[i - 1].at + plan[i - 1].ms : 0)), label + ': 場面が つながっている ' + J(plan));
    plan.forEach(function (s) {
      const seen = {}, key = o => o.k + (o.i === undefined ? '' : o.i), cut = o => !(o.x >= 0 && o.y >= 0 && o.x + o.w <= V.W && o.y + o.h <= V.H), hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      let last = null;
      for (let t = 0; t <= s.ms; t += 50) {
        const it = V.items(s.id, t, cast, false); last = it;
        ok(it.every(o => [o.x, o.y, o.w, o.h].every(Number.isInteger) && o.w > 0 && o.h > 0) && Object.keys(seen).every(k => it.some(o => key(o) === k)), label + ' ' + s.id + ' ' + t + 'ms: 出た 絵は 消えない(点滅しない)'); it.forEach(o => { seen[key(o)] = 1; });
        const hero = it.find(o => o.k === 'hero'), foe = it.find(o => o.k === 'foe'); if (hero && foe) ok(foe.x + foe.w <= hero.x && !cut(hero), label + ' ' + s.id + ' ' + t + 'ms: ザコは 主人公の 後ろ');
      }
      [last, V.items(s.id, 0, cast, true)].forEach((it, n) => { ok(!it.some(cut), label + ' ' + s.id + (n ? '(静止画)' : '') + ': 絵が 切れない ' + J(it.filter(cut))); const ch = it.filter(o => o.k !== 'seal'), se = it.filter(o => o.k === 'seal'); ok([ch, se].every(l => !l.some((a, i) => l.some((b, j) => i < j && hit(a, b)))), label + ' ' + s.id + ': 絵が 重ならない'); });
      if (s.id === 'seal') ok(last.filter(o => o.k === 'boss').length === cast.bosses.length && last.filter(o => o.k === 'seal').length === cast.bosses.length, label + ': ボスと 封印の 数が 同じ');
      const tx = V.text(s.id, cast, 'あいうえおか'); ok(typeof tx === 'string' && !/undefined|null|NaN/.test(tx) && (tx || s.id === 'title'), label + ' ' + s.id + ': 文 ' + tx);
    });
    return plan;
  };

  /* opening を 書かない コースの ムービー(夜の城 → 魔王 → 封印 → 夜明け → 題名)。今は 使う コースが ないので、plainMovie: true の 大地(数の浜)から opening を とって 調べる */
  section('オープニング: opening の ない コースの 5場面(顔ぶれは コースの データから)');
  cids.filter(cid => !M.courses[cid].opening || SPEC[cid].plainMovie).forEach(function (cid) {
    const C = Object.assign({}, M.courses[cid], { opening: undefined }), c = V.cast(C), plan = walk(c, cid), total = V.total(plan), last = Object.values(C.dungeons).find(d => (d.need || []).length >= 4);
    ok(plan.length === 5 && total >= 12000 && total <= 14000, cid + ': 5場面・12〜14秒(' + total + 'ms)');
    ok(c.maou && c.maou.id === last.boss && c.bosses.length === 4 && J(c.bosses.map(b => 'boss:' + b.id)) === J(last.need) && c.foe && !C.enemies[c.foe.id].boss && c.title === C.title, cid + ': 魔王・4体の ボス・ザコ・題名');
    ok(V.text('night', c, 'ソラ') === 'ある夜、北の城に あかりが ともった。' && V.text('maou', c, 'ソラ') === C.enemies[c.maou.id].name && V.text('seal', c, 'ソラ').replace('\n', '') === '城の門には 4つの封印。かぎを にぎるのは、4体の ボス。' && V.text('dawn', c, 'ソラ').replace('\n', '') === 'ソラは 町を 出た。まちがえても、もう一度 いどめばいい。', cid + ': 先生の 決めた 文');
    const li = V.intro(C, true); ok(li.length === 1 && li[0] === C.intro[C.intro.length - 1] && J(V.intro(C, false)) === J(C.intro), cid + ': 流したあとは さいごの 文(行き先)だけ、流さなかったら 全部 ' + J(li));
  });

  section('オープニング: コースの opening と、せりふの 出し分け');
  cids.filter(cid => M.courses[cid].opening).forEach(function (cid) {
    const C = M.courses[cid], plan = walk(V.cast(C), cid);
    [undefined, null, {}, { place: 'nai' }, { place: 'toString' }].forEach(o => ok(!V.cast(Object.assign({}, C, { opening: o })).opening, 'opening が ない・知らない 場所なら 5場面の ムービー ' + J(o)));
    if (SPEC[cid].movie) tryDo('tests/courses/' + cid + '.js の movie', () => SPEC[cid].movie(tool(cid), plan));
  });
  (function () {
    /* せりふ: はじめて・勝つ前・勝ったあと */
    const T = M.talk, ev = { id: 'x', lines: [{ first: true, text: 'は' }, 'い', { before: 'b', text: 'ま' }, { after: 'b', text: 'あ' }] };
    [[{}, 'はいま'], [undefined, 'はいま'], [{ 'talk:x': 1 }, 'いま'], [{ 'talk:x': 1, 'boss:b': 1 }, 'いあ'], [{ 'boss:b': 1 }, 'はいあ'], [{ 'boss:c': 1, 'talk:y': 1 }, 'はいま']].forEach(x => ok(T.lines(ev, x[0]).join('') === x[1], 'せりふの 出し分け ' + J(x) + ' → ' + T.lines(ev, x[0]).join('')));
    /* 前の版の セーブ(印が ない)も 読めて、記録のことばは 印で 変わらない */
    cids.forEach(function (cid) { const C = M.courses[cid], boss = M.bossIds(C)[0], old = mk(); old.flags = { ['boss:' + boss]: 1 }; const r = M.restoreState(JSON.parse(J(old))), r2 = M.restoreState(JSON.parse(J(Object.assign({}, old, { flags: Object.assign({ 'talk:chourou': 1, 'sign:bunsuu:1': 1, 'sign:bunsuu:boss': 1 }, old.flags) }))));
    ok(r && r2 && r.flags['boss:' + boss] === 1 && r2.flags['talk:chourou'] === 1 && M.password.encode(C, r) === M.password.encode(C, r2), '古い セーブも 読める・新しい 印は 記録のことばを 変えない'); });
  })();

  section('オープニング: 魔王や ボスが 足りない コースでも 止まらない');
  cids.forEach(function (cid) {
    const C = M.courses[cid], E = C.enemies, only = f => Object.fromEntries(Object.entries(E).filter(f)), castle = C.dungeons.castle || { boss: 'nai', need: ['boss:nai'] }, D = o => Object.assign({}, C.dungeons, { castle: Object.assign({}, castle, o) });
    const cases = { 'そのまま': {}, '魔王が いない': { enemies: only(e => e[0] !== castle.boss) }, 'ボスが 1体も いない': { enemies: only(e => !e[1].boss) }, 'ザコが いない': { enemies: only(e => e[1].boss), otomo: {} }, '敵が いない': { enemies: {}, otomo: {} }, 'ダンジョンが ない': { dungeons: {} }, '絵が ない': { sprites: {} }, 'もとの データが ない': { enemies: undefined, dungeons: undefined, sprites: undefined, otomo: undefined, title: undefined, intro: undefined }, '条件が ない': { dungeons: D({ need: undefined }) }, '知らない ボス': { dungeons: D({ need: ['boss:nai', 'x'] }) } };
    const bs = M.bossIds(C); for (let n = 1; n <= 10; n++) cases['ボス ' + n + '体'] = { dungeons: D({ boss: bs[bs.length - 1], need: Array.from({ length: n }, (_, i) => 'boss:' + bs[i % bs.length]) }) };
    Object.keys(cases).forEach(function (k) { let e = null; try { const C2 = Object.assign({}, C, cases[k]), c = V.cast(C2); walk(c, cid + '(' + k + ')'); V.intro(C2, true); V.intro(C2, false); } catch (x) { e = x; } ok(!e, cid + '(' + k + '): 止まる ' + (e && e.stack)); });
  });

  section('オープニング: 見た 印と お知らせ');
  ok(J(mk().seen) === '{}', '新しい 記録は まだ 見ていない');
  [undefined, null, 0, 'x', [], [1], {}, { movie: 0, news: '' }, { nai: 1 }, JSON.parse('{"__proto__":{"movie":1}}')].forEach(function (bad) { const S = Object.assign(mk(), { gold: 77 }); if (bad === undefined) delete S.seen; else S.seen = bad; const r = M.restoreState(JSON.parse(J(S))); ok(r && r.gold === 77 && J(r.seen) === '{}', '印が ない・こわれた セーブ ' + J(bad) + ' も 読める'); });
  [['movie'], ['news'], ['movie', 'news']].forEach(function (ks) { const o = {}; ks.forEach(k => { o[k] = 1; }); ok(J(M.restoreState(JSON.parse(J(Object.assign(mk(), { seen: o })))).seen) === J(o) && J(V.keep(mk(), { seen: o }).seen) === J(o), '印 ' + ks + ' は 残り、やり直しても 引きつぐ'); });
  [null, undefined, {}, { seen: 'x' }].forEach(old => ok(J(V.keep(mk(), old).seen) === '{}', '前の セーブに 印が なければ 付けない ' + J(old)));
  ok(V.NEWS_TITLE === 'あたらしく なったよ' && J(V.NEWS) === J(['まちがえても、次の 問題に 正解すると リベンジ成功! 経験値が ふえる', '勝った敵が、旅の おともに なることが ある', 'メニューの「オープニング」で、物語が 見られる']), 'お知らせの 文(先生の 決めた 文)');
  cids.forEach(function (cid) { const C = M.courses[cid], a = mk(), b = mk(); b.seen = { movie: 1, news: 1 }; ok(M.password.encode(C, a) === M.password.encode(C, b), cid + ': 印は 記録のことばに 入らない(ことばは 変わらない)'); });
  Object.keys(PW_BEFORE).forEach(cid => PW_BEFORE[cid].forEach(w => ok(!!M.password.decode(M.courses[cid], w.pw), cid + ': 前に 書きうつした ことばが 読める')));
})();

/* 入力画面の 置き場所(画面の大きさごと)。Chrome / Edge を 画面なしで 動かす 別の検査(tests/layout.js)。
   Chrome が ない パソコンでは とばす。MATHRPG_LAYOUT=0 で とばせる(急ぐとき)。 */
if (process.env.MATHRPG_LAYOUT !== '0') {
  const lr = spawnSync(process.execPath, [path.join(__dirname, 'layout.js')].concat(ONLY || []), { stdio: 'inherit', timeout: 1800000 });
  checks++;
  if (lr.status !== 0) { fails++; console.log('  ✗ 入力画面の 置き場所の検査に 失敗(上の ✗ を 見る。node tests/layout.js で くりかえせる)'); }
} else console.log('\n■ 入力画面の 置き場所: MATHRPG_LAYOUT=0 なので とばした');

/* 修行: ダンジョンの 入口の「修行する」(ブラウザ。tests/shugyo.js)。問題・ポイント欄・同じ型を もう一度・経験値・ゴールドを 調べる。
   Chrome が ない パソコンでは とばす。MATHRPG_SHUGYO=0 で とばせる */
if (process.env.MATHRPG_SHUGYO !== '0') {
  const sr = spawnSync(process.execPath, [path.join(__dirname, 'shugyo.js')].concat(ONLY || []), { stdio: 'inherit', timeout: 1800000 });
  checks++;
  if (sr.status !== 0) { fails++; console.log('  ✗ 修行(ブラウザ)の 検査に 失敗(node tests/shugyo.js で くりかえせる)'); }
} else console.log('\n■ 修行(ブラウザ): MATHRPG_SHUGYO=0 なので とばした');

/* リベンジ: 本物の 戦闘・閉じて 開き直し・「リベンジ成功!」の 画面(ブラウザ。tests/revenge.js)。
   Chrome が ない パソコンでは とばす。MATHRPG_REVENGE=0 で とばせる */
if (process.env.MATHRPG_REVENGE !== '0') {
  const rr = spawnSync(process.execPath, [path.join(__dirname, 'revenge.js')].concat(ONLY || []), { stdio: 'inherit', timeout: 1800000 });
  checks++;
  if (rr.status !== 0) { fails++; console.log('  ✗ リベンジ(ブラウザ)の 検査に 失敗(node tests/revenge.js で くりかえせる)'); }
} else console.log('\n■ リベンジ(ブラウザ): MATHRPG_REVENGE=0 なので とばした');

/* 全コースの ボスの 全部の 型: 有理化していない 正しい 値が「まちがい」に ならない(1/√2・1/√3 は 正解、ほかは 入れ直し)。
   書き方は tests/unrat.js の variants(エンジンの 判定を 使わずに 作る)。ザコ戦では 約分ずみなら 正解 */
section('有理化していない 正しい 値: 全コースの ボスの 型と、見本の 答え');
(function () {
  const variants = require('./unrat.js').variants; let n = 0; const kinds = {};
  /* 見本の 答え p√r/q を 作って 調べる(コースの 型に 出ない 形も) */
  const hcf = (a, b) => b ? hcf(b, a % b) : a;
  [2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 30].forEach(r => { for (let p = 1; p <= 9; p++) for (let d = 1; d <= 12; d++) if (hcf(p, d) === 1) ['', '-'].forEach(function (g) {
    const a = g + (p > 1 ? p : '') + '√' + r + (d > 1 ? '/' + d : ''), q = M.buildQuestion({ types: { x: { gen: () => ({ text: '見本', form: '□', answers: [a], keys: ['√', '分数'], hint: 'h', explain: ['a', 'b'], mistakes: [] }) } } }, 'x', U.makeRng(1));
    ok(M.judgeAny(q, [a], true).result === 'correct' && M.judgeAny(q, [(g ? '' : '-') + a.slice(g.length)], true).result === 'wrong', '見本 ' + a + ': そのままなら 正解、符号が ちがえば まちがい');
    variants(a).forEach(v => { n++; const x = M.judgeAny(q, [v.raw], true), z = M.judgeAny(q, [v.raw]); ok(v.want === 'any' ? x.result === 'correct' : x.result === 'unsimplified' && !!x.rat === (v.want === 'rat'), '見本 ' + a + ' を ' + v.raw + ' と 入れると ' + v.want + '(' + JSON.stringify(x) + ')'); ok(z.result === (v.want === 'red' ? 'unsimplified' : 'correct'), '見本 ' + a + ': ザコ戦の ' + v.raw + '(' + z.result + ')'); });
  }); });
  Object.keys(M.courses).forEach(id => {
    const C = M.courses[id], seen = {};
    Object.keys(C.enemies).forEach(e => {
      const E = C.enemies[e]; if (!E.boss) return;
      E.types.concat(E.phase2 ? E.phase2.types : []).forEach(ref => {
        const key = JSON.stringify(ref); if (seen[key]) return; seen[key] = 1;
        for (let s = 1; s <= 300; s++) {
          const q = M.buildQuestion(C, ref, U.makeRng(s * 13 + 5)), ineq = q.input === 'ineq'; if (['form', 'table', 'ineq'].indexOf(q.input) < 0) break;
          const A = ineq ? [q.sol.a, q.sol.b].filter(x => x !== undefined) : q.answers, tag = id + ' ' + e + ' ' + key + ' #' + s;
          const put = raws => ineq ? { kind: q.sol.kind, eq: !!q.sol.eq, raws: raws } : raws;
          A.forEach((a, i) => {
            variants(a).forEach(v => {
              const raws = A.slice(); raws[i] = v.raw; n++; kinds[id + ' ' + q.type] = 1;
              const r = M.judgeAny(q, put(raws), true), z = M.judgeAny(q, put(raws));
              const want = v.want === 'any' ? r.result === 'correct' : r.result === 'unsimplified' && !!r.rat === (v.want === 'rat') && r.index === i;
              ok(want, tag + ': ' + a + ' を ' + v.raw + ' と 入れると ' + v.want + '(' + JSON.stringify(r) + ')');
              ok(z.result === (v.want === 'red' ? 'unsimplified' : 'correct'), tag + ': ザコ戦の ' + v.raw + '(' + z.result + ')');
            });
            /* 5+3√3・(-5±√34)/3 の 形の 答えに 分母の √ を 付けた 書き方((5√3+9)/√3 など)は「書き方を たしかめよう」。まちがいには しない */
            const m = /^\(?(-?\d+)([+±-])(\d*)√(\d+)\)?(?:\/(\d+))?$/.exec(String(a));
            if (m) { const raws = A.slice(); raws[i] = '(' + m[1] + '√' + m[4] + m[2] + (m[3] || 1) * m[4] + ')/' + (m[5] || '') + '√' + m[4]; n++; ok(M.judgeAny(q, put(raws), true).result !== 'wrong', tag + ': ' + raws[i] + ' は まちがいに しない'); }
          });
        }
      });
    });
  });
  ok(n > (ONLY ? 3000 : 5000), '調べた 書き方の 数(' + n + ')');      // 1つの 大地だけの ときは 型が 少ない
  console.log('  ' + n + ' とおりの 書き方。√ の 答えが ある ボスの 型: ' + Object.keys(kinds).map(k => k.split(' ')[1]).join('・'));
})();

/* 有理化していない 答え: RPG の 戦闘で 本物の キーから 入れる(ブラウザ。tests/unrat.js)。
   Chrome が ない パソコンでは とばす。MATHRPG_UNRAT=0 で とばせる */
if (process.env.MATHRPG_UNRAT !== '0') {
  const ur = spawnSync(process.execPath, [path.join(__dirname, 'unrat.js')].concat(ONLY || []), { stdio: 'inherit', timeout: 1800000 });
  checks++;
  if (ur.status !== 0) { fails++; console.log('  ✗ 有理化していない 答え(ブラウザ)の 検査に 失敗(node tests/unrat.js で くりかえせる)'); }
} else console.log('\n■ 有理化していない 答え(ブラウザ): MATHRPG_UNRAT=0 なので とばした');

/* おとも: 助け・仲間に なるところ・マップ・図鑑・上の らん(ブラウザ。tests/otomo.js)。
   Chrome が ない パソコンでは とばす。MATHRPG_OTOMO=0 で とばせる */
if (process.env.MATHRPG_OTOMO !== '0') {
  const or = spawnSync(process.execPath, [path.join(__dirname, 'otomo.js')].concat(ONLY || []), { stdio: 'inherit', timeout: 1800000 });
  checks++;
  if (or.status !== 0) { fails++; console.log('  ✗ おとも(ブラウザ)の 検査に 失敗(node tests/otomo.js で くりかえせる)'); }
} else console.log('\n■ おとも(ブラウザ): MATHRPG_OTOMO=0 なので とばした');

/* オープニング・メニューの 12項目・お知らせ(ブラウザ。tests/movie.js)。
   Chrome が ない パソコンでは とばす。MATHRPG_MOVIE=0 で とばせる */
if (process.env.MATHRPG_MOVIE !== '0') {
  const mr = spawnSync(process.execPath, [path.join(__dirname, 'movie.js')].concat(ONLY || []), { stdio: 'inherit', timeout: 1800000 });
  checks++;
  if (mr.status !== 0) { fails++; console.log('  ✗ オープニング(ブラウザ)の 検査に 失敗(node tests/movie.js で くりかえせる)'); }
} else console.log('\n■ オープニング(ブラウザ): MATHRPG_MOVIE=0 なので とばした');

/* おしまい: さいごの ボスに 勝つ → 場面 → クリアの 画面 → 2つの ボタン・大地を えらぶ・前の セーブ(ブラウザ。tests/ending.js)。
   Chrome が ない パソコンでは とばす。MATHRPG_ENDING=0 で とばせる */
if (process.env.MATHRPG_ENDING !== '0') {
  const er = spawnSync(process.execPath, [path.join(__dirname, 'ending.js')].concat(ONLY || []), { stdio: 'inherit', timeout: 1800000 });
  checks++;
  if (er.status !== 0) { fails++; console.log('  ✗ おしまい(ブラウザ)の 検査に 失敗(node tests/ending.js で くりかえせる)'); }
} else console.log('\n■ おしまい(ブラウザ): MATHRPG_ENDING=0 なので とばした');

/* 長い 式の 折り返し: 全部の 型の 式が、行に 入らない ときに 「=」や + - の 前で 切れる(ブラウザ。tests/wrap.js)。
   Chrome が ない パソコンでは とばす。MATHRPG_WRAP=0 で とばせる */
if (process.env.MATHRPG_WRAP !== '0') {
  const wr = spawnSync(process.execPath, [path.join(__dirname, 'wrap.js')].concat(ONLY || []), { stdio: 'inherit', timeout: 1800000 });
  checks++;
  if (wr.status !== 0) { fails++; console.log('  ✗ 長い 式の 折り返し(ブラウザ)の 検査に 失敗(node tests/wrap.js で くりかえせる)'); }
} else console.log('\n■ 長い 式の 折り返し(ブラウザ): MATHRPG_WRAP=0 なので とばした');

/* お手本: 全部の 行と 図・練習・とばす・2回目は 出ない・メニュー・前の 版の セーブ(ブラウザ。tests/otehon.js)。
   Chrome が ない パソコンでは とばす。MATHRPG_OTEHON=0 で とばせる */
if (process.env.MATHRPG_OTEHON !== '0') {
  const hr = spawnSync(process.execPath, [path.join(__dirname, 'otehon.js')].concat(ONLY || []), { stdio: 'inherit', timeout: 1800000 });
  checks++;
  if (hr.status !== 0) { fails++; console.log('  ✗ お手本(ブラウザ)の 検査に 失敗(node tests/otehon.js で くりかえせる)'); }
} else console.log('\n■ お手本(ブラウザ): MATHRPG_OTEHON=0 なので とばした');

/* 同じ 型ばかり 続かない 出し方・通しプレイ・ダンジョンの 途中の 前の 記録(tests/narabi.js)。
   Chrome が ない パソコンでは、ブラウザの 所だけ とばす。MATHRPG_NARABI=0 で とばせる */
if (process.env.MATHRPG_NARABI !== '0') {
  const nr = spawnSync(process.execPath, [path.join(__dirname, 'narabi.js')].concat(ONLY || []), { stdio: 'inherit', timeout: 1800000 });
  checks++;
  if (nr.status !== 0) { fails++; console.log('  ✗ 型の 出し方の 検査に 失敗(node tests/narabi.js で くりかえせる)'); }
} else console.log('\n■ 型の 出し方: MATHRPG_NARABI=0 なので とばした');

/* ふりがな: 見え方・オンとオフ・設定・ほかの コースは そのまま(ブラウザ。tests/furigana.js)。長いので 大地ごとに 分けて、続けて 動かす。
   Chrome が ない パソコンでは とばす。MATHRPG_FURIGANA=0 で とばせる */
if (process.env.MATHRPG_FURIGANA !== '0') {
  const F = require('./furigana.js'), ids = ONLY ? [].concat(ONLY) : F.ids(), bad = F.each(ids);
  checks += ids.length;
  bad.forEach(id => { fails++; console.log('  ✗ ふりがな(ブラウザ)の 検査に 失敗(node tests/furigana.js ' + id + ' で くりかえせる)'); });
} else console.log('\n■ ふりがな(ブラウザ): MATHRPG_FURIGANA=0 なので とばした');

/* 曲と 楽器: 正しい 曲が 正しい 楽器で 鳴る・くり返しの つなぎ目・大きさ・効果音・音の 部品が 使えない 機械(ブラウザ。tests/oto.js)。
   Chrome が ない パソコンでは とばす。MATHRPG_OTO=0 で とばせる */
if (process.env.MATHRPG_OTO !== '0') {
  const tr = spawnSync(process.execPath, [path.join(__dirname, 'oto.js')].concat(ONLY || []), { stdio: 'inherit', timeout: 1800000 });
  checks++;
  if (tr.status !== 0) { fails++; console.log('  ✗ 曲と 楽器の 検査に 失敗(node tests/oto.js で くりかえせる)'); }
} else console.log('\n■ 曲と 楽器: MATHRPG_OTO=0 なので とばした');

/* 検査用の Chrome が 1つも 残っていない(tests/chrome.js)。残っていたら 失敗に して、止める */
{
  const cr = spawnSync(process.execPath, [path.join(__dirname, 'chrome.js')], { encoding: 'utf8', timeout: 180000 });
  console.log('\n■ ' + ((cr.stdout || '').trim() || '検査用の Chrome を 数えられない')); ok(cr.status === 0 && /残り 0$/.test((cr.stdout || '').trim()), '検査の あとに Chrome が 残っていない');
}

console.log('\n' + (fails ? '✗ ' + fails + ' 件の 失敗(検査 ' + checks + ' 件)' : '✓ すべて合格(検査 ' + checks + ' 件)'));
process.exit(fails ? 1 : 0);
