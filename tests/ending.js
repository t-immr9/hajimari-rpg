/* ============================================================
 * おしまい(コースの ending)と「大地を えらぶ」: ブラウザでの 検査
 *   node tests/ending.js           … 全コース
 *   node tests/ending.js hj-kazu   … 1つのコースだけ
 * 1. ふつうの 画面(セーブあり)で さいごの ボスに 勝つ → いつもの 文が 全部 終わってから 場面 → クリアの 画面 → 2つの ボタン。もう一度 勝っても 出ない。
 *    場面を とばす・「たおした!」の 所や 場面の 途中で 閉じて 開き直す・もう 勝っている 記録(前の 版の セーブも)で 開く。
 * 2. 大地を えらぶ: メニューから ほかの 3つの 大地に 行き、もどっても 前の 記録が 残る。「準備中」は 出ない。公開が 1つだけの とき(「準備中」)と &draft=1 は、一覧を かえて 調べる。
 * 3. 4つの 画面の 大きさ × ふりがな オン・オフで、場面の 文・クリアの 画面・大地を えらぶ 画面が 切れない。動きを 減らす 設定では 静止画。
 * MATHRPG_SHOTS=フォルダ で 画面写真も 残す。Chrome(または Edge)を 画面なしで 動かす。見つからないときは「とばす」。
 * ============================================================ */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const M = require('../engine.js'), H = require('./movie.js'), LOAD = require('./load.js'), J = JSON.stringify;      // movie.js が コースを 読む(ID を 書けば その 大地だけ)
const SIZES = [[390, 844], [375, 667], [360, 740], [320, 568]], sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
const LIST = LOAD.listed(), WARP = '部屋の中央に 帰りの魔法陣が あらわれた。', SOON = 'つぎの 大地は 準備中。できるまで まっててね。', NOTE = '大地ごとに、レベル1から 始まります。今の 記録は 消えません。';
const shot = async function (c, name) { if (!process.env.MATHRPG_SHOTS) return; const p = await c.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(process.env.MATHRPG_SHOTS, 'ending-' + name + '.png'), Buffer.from(p.data, 'base64')); };

const tools = function (c, cid) {
  const C = M.courses[cid], E = M.ending.get(C), KEY = 'hajimari:' + cid, did = Object.keys(C.dungeons).filter(function (d) { return C.dungeons[d].boss === E.boss; })[0];
  const T = {
    C: C, E: E, did: did,
    key: function (k) { return c.ev('document.dispatchEvent(new KeyboardEvent("keydown", { key: ' + J(k) + ', bubbles: true })); document.dispatchEvent(new KeyboardEvent("keyup", { key: ' + J(k) + ', bubbles: true }))'); },
    put: async function (s) { await c.go('?date=2026-12-27'); await c.ev('localStorage.clear(); localStorage.setItem(' + J(KEY) + ',' + J(J(s)) + ')'); },
    saved: async function (id) { return JSON.parse(await c.ev('localStorage.getItem(' + J(id ? 'hajimari:' + id : KEY) + ')') || 'null'); },
    /* さいごの ボスの 部屋に いる 記録。前の ボスには 勝って いる */
    base: function () {
      const s = M.newState({ name: 'ソラ', gender: 0, job: 'warrior' }), r = M.dungeon.bossRoom({ bossAlive: true });
      s.lv = 24; s.hp = 40; s.gold = 321; s.seen = { movie: 1, news: 1 }; s.stats.correct = 456; s.stats.wrong = 78;
      M.bossIds(C).forEach(function (b) { if (b !== E.boss) s.flags['boss:' + b] = 1; });
      M.otehon.list(C).forEach(function (t) { s.flags[M.otehon.key(t)] = 1; });
      ['paper:' + did, 'sign:' + did + ':boss'].forEach(function (k) { s.flags[k] = 1; });
      s.titles = C.titles.special.filter(function (t) { return t.cond && t.cond.boss && t.cond.boss !== E.boss; }).map(function (t) { return t.id; }); s.title = s.titles[0] || null;
      s.dun = { id: did, floor: C.dungeons[did].floors.length, seed: 5, opened: {}, met: {}, x: r.boss.x, y: r.boss.y + 1, ret: Object.assign({}, C.start) }; s.pos = Object.assign({}, C.start);
      return s;
    },
    open: async function (q) {
      await c.go('?course=' + cid + (q || '')); await c.until('document.querySelector(\'#ov button[data-a="continue"]\')');
      await c.ev('window.__err = []; window.addEventListener("error", function (e) { window.__err.push(e.message); }); window.addEventListener("unhandledrejection", function (e) { window.__err.push(String(e.reason)); }); document.querySelector(\'#ov button[data-a="continue"]\').click()'); await sleep(200);
    },
    state: async function () {
      return JSON.parse(await c.ev('(function () { const q = function (s) { return document.querySelector(s); }, t = function (s) { const e = q(s); return e ? e.textContent : null; };' +
        ' return JSON.stringify({ mv: t("#mv .mvc"), clr: t("#ov .clr"), lnd: t("#ov .lnd"), say: q("#msg .more") && q("#msg .mt") ? t("#msg .mt") : null, ch: t("#choices .ch"), ask: !!q(".qans .blank"), qt: t("#msg .qt"), hud: t("#hudl"), err: window.__err || [] }); })()'));
    },
    /* いどんで、ずっと 正しく 答えて 勝つ。stop(文) が true に なったら 止まる。もどり値は 出た 文。おしまいの 場面が 出るか、マップに もどったら 終わる */
    fight: async function (stop) {
      const got = []; let idle = 0; const hold = function (t) { return c.ev('document.dispatchEvent(new KeyboardEvent("' + t + '", { key: "ArrowUp", bubbles: true }))'); }; await hold('keydown'); await sleep(120); await hold('keyup'); await c.until('document.querySelector("#msg .mt")', 5000);
      for (const t0 = Date.now(); Date.now() - t0 < 60000;) {
        const s = await T.state(); if (s.mv !== null || s.clr !== null) return got;
        if (s.ask) { for (const k of String(+/(\d+)/.exec(s.qt)[1] + 1)) await T.key(k); await T.key('Enter'); idle = 0; }
        else if (s.ch) { await c.ev('document.querySelector("#choices .ch").click()'); idle = 0; }
        else if (s.say !== null && !(s.say === WARP && got[got.length - 1] === WARP && idle++ > 5)) { if (got[got.length - 1] !== s.say) got.push(s.say); if (stop && stop(s.say)) return got; await T.key('Enter'); if (s.say !== WARP) idle = 0; }
        else if (await c.ev('/^on/.test(document.getElementById("banner").className) || /^on/.test(document.getElementById("cutin").className)')) idle = 0;
        else if (++idle > 25 && got[got.length - 1] === WARP) return got;
        await sleep(40);
      }
      return got.concat('時間切れ');
    },
    click: function (sel) { return c.ev('document.querySelector(' + J(sel) + ').click()'); },
    ov: function (n) { return c.until('document.querySelector("#ov.on .' + n + '")', 9000); }
  };
  return T;
};
/* ボスの 問題を「○ + 1」だけに し、1問で 勝てる ように する(流れだけを 見る ため) */
const EASY = function (boss) {
  return 'if (c.enemies[' + J(boss) + ']) { c.types["test-tasu"] = { name: "たし算", level: 1, gen: function (R) { const a = R.int(1, 98); return { text: a + " に 1 を 足すと いくつか。", form: "□", answers: [String(a + 1)], num: [a + 1], hint: "1 を 足す", explain: ["1 を 足す"], mistakes: [] }; } };' +
    ' Object.assign(c.enemies[' + J(boss) + '], { types: ["test-tasu"], hp: 0.1 }); delete c.enemies[' + J(boss) + '].phase2; }';
};
/* 全画面の カードが 1画面に 入り、字や ボタンが 切れない */
const FIT = '(function () { const o = document.getElementById("ov"), bad = [], W = innerWidth, HH = innerHeight; if (o.scrollWidth > o.clientWidth || document.documentElement.scrollWidth > W) bad.push("横に はみ出す"); if (o.scrollHeight > o.clientHeight + 1) bad.push("1画面に 入らない " + (o.scrollHeight - o.clientHeight));' +
  ' o.querySelectorAll("h2, p, dt, dd, button").forEach(function (e) { const g = document.createRange(), b = e.getBoundingClientRect(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); if (r.left < 0 || r.right > W || b.bottom > HH || e.scrollWidth > e.clientWidth + 1 || (e.tagName === "BUTTON" && (b.height < 44 || e.scrollHeight > e.clientHeight + 1))) bad.push("切れる " + e.textContent); }); return bad.join(" / "); })()';

const flowJob = function (cid) {
  return async function (c, ok) {
    const T = tools(c, cid), C = T.C, E = T.E, want = C.start; await c.size(320, 568, 2); await c.hook(EASY(E.boss));
    /* 勝つ → 場面 → クリア → つぎの 大地へ → もどる → つづける */
    const b0 = T.base(); await T.put(b0); await T.open(); let got = await T.fight(), s = await T.saved(), n = await T.state();
    ok(got[got.length - 1] === WARP && got.some(function (t) { return /経験値/.test(t); }) && got.some(function (t) { return t.indexOf(C.enemies[E.boss].winLine) >= 0; }), cid + ': いつもの 文が 全部 終わってから 場面が 出る ' + J(got.slice(-6)));
    ok(n.mv === E.text.replace(/。(?=.)/g, '。\n') && s.flags['boss:' + E.boss] === 1 && !s.flags.ending, cid + ': 場面の 文・①の 前に 保存 ' + J(n.mv));
    const t0 = Date.now(); await T.ov('clr'); const ms = Date.now() - t0; ok(ms > 3500 && ms < 6500, cid + ': 場面は 5秒くらい ' + ms); await sleep(450);
    n = await T.state(); s = await T.saved(); const ti = (C.titles.special.filter(function (t) { return t.id === s.title; })[0] || {}).name;
    ok(n.clr === C.title + ' クリア!レベル' + s.lv + '今の 称号' + ti + '正解した 数' + s.stats.correct + '問つぎの 大地へこの 大地で つづける' && s.stats.correct === 457, cid + ': クリアの 画面 ' + n.clr);
    let bad = await c.ev(FIT); ok(!/まちが|78/.test(n.clr) && !bad, cid + ': まちがえた 数は 出さない・切れない ' + bad);
    await T.click('[data-e=next]'); await T.ov('lnd'); n = await T.state(); s = await T.saved(); const pub = M.visibleCourses(LIST, '2026-12-27').map(function (x) { return x.id; });
    const alone = pub.every(function (id) { return id === cid; });
    ok((alone ? n.lnd.indexOf(SOON) > 0 && n.lnd.indexOf(NOTE) < 0 : n.lnd.indexOf(NOTE) > 0 && n.lnd.indexOf(SOON) < 0) && (pub.indexOf(cid) >= 0) === (n.lnd.indexOf('いま ここ') > 0) && !LIST.some(function (x) { return x.draft && n.lnd.indexOf(x.title) >= 0; }), cid + ': 大地を えらぶ(公開して いる ものだけ) ' + n.lnd);
    ok(s.flags.ending === 1 && !s.dun && s.pos.map === want.map && s.pos.x === want.x && s.pos.y === want.y && s.hp === M.rules.maxHp(s.lv, s.job), cid + ': ボタンを 押すと 町・HP 全部で 保存 ' + J([s.pos, s.hp]));
    await T.click('#clb'); await T.ov('clr'); await T.click('[data-e=stay]'); await sleep(150); n = await T.state(); s = await T.saved();
    ok(n.clr === null && n.lnd === null && n.hud.indexOf('HP ' + s.hp + '/' + s.hp) > 0 && !n.err.length, cid + ': 「つづける」で 町 ' + n.hud + J(n.err));
    await c.ev('document.getElementById("mnu").click()'); ok(!!await c.until('document.querySelectorAll("#choices .ch").length > 5', 3000), cid + ': つづけた あと、メニューが 開く'); await T.key('Escape');
    /* もう一度 戦っても 2回目は 出ない */
    const s2 = Object.assign({}, s, { dun: b0.dun }); await T.put(s2); await T.open(); await sleep(300); n = await T.state(); ok(n.mv === null && n.clr === null, cid + ': 見た あとに 開いても 出ない');
    delete s2.flags['boss:' + E.boss]; await T.put(s2); await T.open(); got = await T.fight(); n = await T.state(); ok(got[got.length - 1] === WARP && n.mv === null && n.clr === null, cid + ': 2回目に 勝っても 出ない ' + J(got.slice(-2)));
    /* 「たおした!」の 所で 閉じる → 開き直すと 勝った ことが 残り、おしまいが 出る。場面の 途中で 閉じても もう一度 出る。タップで とばす */
    await T.put(b0); await T.open(); got = await T.fight(function (t) { return /たおした/.test(t); }); s = await T.saved();
    ok(/たおした/.test(got[got.length - 1]) && s.flags['boss:' + E.boss] === 1 && s.gold > 321, cid + ': 「たおした!」で もう 保存して ある ' + J(got.slice(-1)));
    for (const how of ['close', 'tap']) {
      await T.open(); for (const w0 = Date.now(); Date.now() - w0 < 20000;) { n = await T.state(); if (n.mv !== null) break; if (n.say !== null) await T.key('Enter'); await sleep(60); }
      ok(n.mv !== null, cid + ': 途中で 閉じて 開き直すと 場面から 出る(' + how + ')'); await sleep(350);
      if (how === 'close') continue;                      // 1回目は 場面の 途中で 閉じる
      for (const t of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type: t, x: 160, y: 500, button: 'left', clickCount: 1 });
      await sleep(80); n = await T.state(); s = await T.saved(); ok(n.mv === null && n.clr !== null && !s.flags.ending, cid + ': タップで とばせて、その タップで ボタンは 押されない ' + J(n.clr));
      await sleep(400); await T.click('[data-e=stay]'); await sleep(100); s = await T.saved(); ok(s.flags.ending === 1 && !s.dun, cid + ': とばしても 同じ');
    }
    if (cid === 'hj-kazu') {
      /* 前の 版の セーブ・もう 勝っている 記録・記録のことば */
      const old = JSON.parse(fs.readFileSync(path.join(__dirname, 'old-save-hj-kazu.json'), 'utf8')); await T.put(old); await T.open(); await sleep(500); n = await T.state(); s = await T.saved();
      ok(n.mv === null && n.clr === null && s.gold === old.gold && s.lv === old.lv && J(s.flags) === '{}' && !n.err.length, '前の 版の セーブ: そのまま つづく');
      M.bossIds(C).forEach(function (b) { old.flags['boss:' + b] = 1; }); old.titles = C.titles.special.filter(function (t) { return t.cond && t.cond.boss; }).map(function (t) { return t.id; });
      await T.put(old); await T.open(); ok(!!await c.until('document.getElementById("mv")', 5000), '前の 版の、もう 勝っている 記録: 出る'); await sleep(350); await T.key('Enter'); await T.ov('clr'); await sleep(400); await T.click('[data-e=stay]'); await sleep(100); s = await T.saved();
      ok(s.flags.ending === 1 && s.gold === old.gold && s.lv === old.lv && s.stats.correct === old.stats.correct && J(s.otomo) === J(old.otomo), '記録は そのまま');
      await T.open(); await sleep(500); n = await T.state(); ok(n.mv === null && n.clr === null, 'つぎに 開いた ときは 出ない');
      const Z = Object.keys(C.maps).map(function (m) { return (C.maps[m].legend || {}).Z; }).filter(function (z) { return z && z.tileWhen; })[0];
      ok(Z && M.when.tileOf(Z, {}) === 'i_toudai' && M.when.tileOf(Z, { 'boss:hifumin': 1 }) === 'i_toudai_on', '地図の 灯台に 明かりが つく');
    }
    ok.done(cid + ': 勝つ → 場面 → クリア → 2つの ボタン・とばす・閉じて 開き直す・2回目は 出ない' + (cid === 'hj-kazu' ? '・前の 版の セーブ' : ''));
  };
};

/* 大地を えらぶ(全コースの ときだけ)。公開が 1つだけの ときと &draft=1(まだ 公開しない 大地)は、ゲームに 渡す 一覧に 印を 付けて 調べる(あとの 大地で 使う) */
const landJob = async function (c, ok) {
  await c.size(320, 568, 2); const T = tools(c, 'hj-kazu'), a = Object.assign(T.base(), { dun: null }); await T.put(a);
  const menu = async function () { await c.ev('document.getElementById("mnu").click()'); await c.until('document.querySelectorAll("#choices .ch").length > 5', 4000); await c.ev('Array.from(document.querySelectorAll("#choices .ch")).filter(function (b) { return b.textContent === "大地を えらぶ"; })[0].click()'); return T.ov('lnd'); };
  const ids = function () { return c.ev('Array.from(document.querySelectorAll("#ov .lnd [data-l]")).map(function (b) { return b.getAttribute("data-l") + (b.disabled ? "*" : ""); }).join()'); };
  const made = LIST.filter(function (x) { return M.courses[x.id]; }).map(function (x) { return x.id; }), star = function (id) { return made.map(function (x) { return x + (x === id ? '*' : ''); }).join(); };
  await T.open(); ok(!!await menu(), 'メニューから 開く'); let n = await T.state(); ok(made.length === 4 && await ids() === star('hj-kazu') && n.lnd.indexOf(NOTE) > 0 && n.lnd.indexOf('準備中') < 0, '4つの 大地が 出る・「準備中」は 出ない ' + await ids() + n.lnd); let bad = await c.ev(FIT); ok(!bad, '320×568 で 切れない ' + bad);
  await T.click('#clb'); ok(!!await c.until('document.querySelectorAll("#choices .ch").length > 5', 3000), '「もどる」で メニューへ');
  const before = await T.saved(), same = function (x, y) { return J(Object.assign({}, x, { days: 0 })) === J(Object.assign({}, y, { days: 0 })); };
  for (const id of ['hj-shiki', 'hj-kawa', 'hj-oka']) {
    await T.open(); await menu();
    await T.click('[data-l=' + id + ']'); ok(!!await c.until('location.search === "?course=' + id + '" && document.querySelector("#ov [data-a=new]")', 9000), id + ' へ 移る ' + await c.ev('location.search'));
    ok(!await c.ev('!!document.querySelector("#ov [data-a=continue]")') && (await c.ev('document.querySelector("#ov h1").textContent')) === M.courses[id].title, id + ' は はじめから'); ok(same(await T.saved(), before), id + ' に 行っても、数の浜の 記録は そのまま');
    const s = Object.assign(M.newState({ name: 'ウミ', gender: 1, job: 'mage' }), { seen: { movie: 1, news: 1 } }); await c.ev('localStorage.setItem("hajimari:' + id + '",' + J(J(s)) + ')');
    await c.ev('location.reload()'); await sleep(300); await c.until('document.querySelector("#ov [data-a=continue]")'); await T.click('#ov [data-a=continue]'); await sleep(300); await menu();
    ok(await ids() === star(id), id + ': いま ここ ' + await ids()); await T.click('[data-l=hj-kazu]'); ok(!!await c.until('location.search === "?course=hj-kazu" && document.querySelector("#ov [data-a=continue]")', 9000), id + ' から 数の浜へ もどる');
    await T.click('#ov [data-a=continue]'); await sleep(300); n = await T.state(); ok(same(await T.saved(), before) && n.hud.indexOf('Lv24') > 0 && (await T.saved(id)).name === 'ウミ', 'もどっても 前の 記録が 残る ' + n.hud);
  }
  /* 数の浜だけを 公開した 一覧に する */
  const undo = (await c.send('Page.addScriptToEvaluateOnNewDocument', { source: '(function () { let M; Object.defineProperty(window, "MathRPG", { configurable: true, get: function () { return M; }, set: function (v) { M = v; const f = v.start; v.start = function (id, app, o) { o.courses.forEach(function (x) { if (x.id !== "hj-kazu") x.draft = true; }); return f(id, app, o); }; } }); })();' })).identifier;
  await T.open(); await menu(); n = await T.state(); ok(await ids() === 'hj-kazu*' && n.lnd.indexOf(SOON) > 0 && n.lnd.indexOf(NOTE) < 0, '公開が 1つだけ: 準備中 ' + n.lnd);
  await T.open('&draft=1'); await menu(); n = await T.state(); ok(await ids() === star('hj-kazu') && n.lnd.indexOf(NOTE) > 0 && n.lnd.indexOf(SOON) < 0, '&draft=1: まだ 公開しない 大地も 出す ' + await ids()); bad = await c.ev(FIT); ok(!bad, '&draft=1: 320×568 で 切れない ' + bad);
  await T.click('[data-l=hj-oka]'); ok(!!await c.until('location.search === "?course=hj-oka&draft=1" && document.querySelector("#ov [data-a=new], #ov [data-a=continue]")', 9000), '&draft=1 を 引きつぐ ' + await c.ev('location.search')); await c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: undo });
  ok.done('大地を えらぶ: 式の里・変化の川・形の丘に 行って もどる・記録は そのまま・準備中は 出ない(1つだけの ときは 出る)・&draft=1');
};

const fitJob = function (cid) {
  return async function (c, ok) {
    const E = M.ending.get(M.courses[cid]);
    for (const sz of SIZES) for (const furi of [1, 0]) {
      await c.size(sz[0], sz[1], 2); const at = cid + ' ' + sz.join('×') + (furi ? '' : ' ふりがな オフ') + ' ', nm = cid + '-' + sz[0] + (furi ? '' : '-off') + '-', q = '?course=' + cid + '&furi=' + furi + '&debug=';
      await c.go(q + 'ending:hold'); if (!ok(!!await c.until('window.__movie', 9000), at + '場面が 出ない')) continue;
      for (const t of [300, 2500, 4600]) {
        await c.ev('window.__movie.seek(' + t + ')');
        const m = JSON.parse(await c.ev('(function () { const R = function (n) { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); }, q = function (s) { return document.querySelector("#mv " + s); }, v = q("canvas").getBoundingClientRect(), a = R(q(".mvc")), k = R(q(".mvk")); return JSON.stringify([v.left >= 0 && v.top >= 0 && v.right <= innerWidth, a.left >= 0 && a.right <= innerWidth && a.top >= v.bottom && a.bottom <= k.top, q(".mvc").textContent, q(".mvt").textContent]); })()'));
        ok(m[0] && m[1] && m[2] === E.text.replace(/。(?=.)/g, '。\n') && m[3] === '', at + t + ' 文と 絵が 切れない ' + J(m)); await shot(c, nm + t);
      }
      await c.go(q + 'ending:clear'); await c.until('document.querySelector("#ov .clr")'); let bad = await c.ev(FIT); ok(!bad, at + 'クリアの 画面 ' + bad); await shot(c, nm + 'clear');
      await c.go(q + 'lands'); await c.until('document.querySelector("#ov .lnd")', 9000); bad = await c.ev(FIT); ok(!bad, at + '大地を えらぶ ' + bad); await shot(c, nm + 'lands');
    }
    /* 明るさ: 1割 以上 上がって 下がる ことが 5秒間に 1回 まで(点滅は ない)。動きを 減らす 設定では 静止画 */
    await c.go('?course=' + cid + '&debug=ending:hold'); await c.until('window.__movie');
    const lum = JSON.parse(await c.ev('(function () { const cv = document.querySelector("#mv canvas"), g = cv.getContext("2d"), out = []; for (let t = 0; t < 5000; t += 50) { window.__movie.seek(t); const d = g.getImageData(0, 0, cv.width, cv.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 28) { s += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; n++; } out.push(s / n / 255); } return JSON.stringify(out); })()'));
    let turns = 0, ext = lum[0], dir = 0;
    lum.forEach(function (v) { if (dir > 0 ? v > ext : dir < 0 ? v < ext : false) ext = v; if (Math.abs(v - ext) >= 0.1) { const d = v > ext ? 1 : -1; if (d !== dir) { turns++; dir = d; } ext = v; } }); ok(turns <= 2, cid + ': 点滅しない(明暗の 変わり目 ' + turns + ' 回)');
    await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await c.go('?course=' + cid + '&debug=ending:hold'); await c.until('window.__movie');
    ok(await c.ev('window.__movie.still && (function () { const cv = document.querySelector("#mv canvas"), a = [1, 1500, 4999].map(function (t) { window.__movie.seek(t); return cv.toDataURL(); }); return a[0] === a[1] && a[1] === a[2]; })()'), cid + ': 「動きを 減らす」では 静止画');
    ok.done(cid + ': 場面・クリア・大地を えらぶ × 4つの 大きさ × ふりがな オンオフ・点滅なし・静止画');
  };
};

async function main() {
  const only = process.argv[2], exe = H.findChrome();
  if (!exe || typeof WebSocket === 'undefined') { console.log('■ おしまい(ブラウザ): Chrome / Edge か WebSocket が ないので とばす'); return 0; }
  const jobs = []; Object.keys(M.courses).filter(function (id) { return M.ending.get(M.courses[id]); }).forEach(function (id) { jobs.push(flowJob(id), fitJob(id)); }); if (!only) jobs.push(landJob);
  console.log('\n■ おしまい・大地を えらぶ(ブラウザ。' + path.basename(exe) + ')');
  let fails = 0, checks = 0, next = 0;
  const worker = async function () {
    while (next < jobs.length) {
      const job = jobs[next++], lines = []; let bad = 0;
      const ok = function (v, msg) { checks++; if (!v) { bad++; if (bad <= 12) lines.push('  ✗ ' + msg); } return v; };
      ok.done = function (msg) { if (!bad) lines.push('  ✓ ' + msg); };
      await H.inChrome(exe, function (c) { return job(c, ok); }, ok);
      fails += bad; if (lines.length) console.log(lines.join('\n'));
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(4, Math.floor(os.cpus().length / 2))) }, worker));      // 同時に 動かす Chrome は 4つまで
  console.log(fails ? '  ✗ おしまい(ブラウザ): ' + fails + ' 件の 失敗' : '  ✓ おしまい(ブラウザ): すべて合格(' + checks + ' 件)');
  return fails;
}
if (require.main === module) main().then(function (f) { process.exit(f ? 1 : 0); });
