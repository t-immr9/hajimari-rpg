/* ============================================================
 * 検査用の Chrome(または Edge)の 起動と 終了。ブラウザを 使う 検査は、かならず ここを 通す
 * ・1つずつ: 前の ブラウザの プロセスが 全部 終わったのを 確かめてから 次を 起動する。別の 窓で 検査を 同時に 動かしても、順番を 待つ
 * ・かならず 閉じる: 成功・失敗・時間切れの どれでも finally で 閉じる。Ctrl+C でも 閉じる。
 *   検査が 強制終了 されたときは、パイプが 切れて Chrome が 自分で 終わる(--remote-debugging-pipe)
 *   node tests/chrome.js … 残っている 検査用の Chrome を 数えて、あれば 止める
 * ============================================================ */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), net = require('net'), { spawn, spawnSync, execFile } = require('child_process');
const WIN = process.platform === 'win32', sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

function findChrome() {
  const c = [process.env.MATHRPG_CHROME,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'];
  return c.find(function (p) { try { return p && fs.statSync(p).isFile(); } catch (e) { return false; } }) || null;
}

/* 順番の 札。パソコン全体で 1つだけ(名前つきパイプ)。持っている 検査が 強制終了 されても、Windows が 自動で はなす */
const FUDA = WIN ? '\\\\.\\pipe\\hajimari-rpg-kensa-chrome' : 47613;
const ATAMA = 'hajimari-kensa-';      // 使う フォルダの 名前の 頭
const take = function () { return new Promise(function (res, rej) { const s = net.createServer(function (c) { c.destroy(); }); s.once('error', function (e) { if (e.code === 'EADDRINUSE' || e.code === 'EACCES') res(null); else rej(e); }); s.listen(WIN ? FUDA : { port: FUDA, host: '127.0.0.1' }, function () { res(s); }); }); };
const lock = async function () { for (let i = 0; ; i++) { const s = await take(); if (s) return s; if (i === 100) console.log('  (ほかの 検査の ブラウザが 終わるのを 待っている)'); await sleep(100); } };

/* 使った フォルダの 名前(hajimari-kensa-)で、検査用の Chrome だけを さがす。ふだんの Chrome と ほかの アプリの 検査には さわらない。もどり値は PID */
const nokori = function () {
  const r = WIN ? spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='chrome.exe' or Name='msedge.exe'\" | Where-Object { $_.CommandLine -like '*" + ATAMA + "*' } | ForEach-Object { 'P' + $_.ProcessId }; 'OWARI'"], { encoding: 'utf8', timeout: 60000, windowsHide: true })
    : spawnSync('sh', ['-c', "ps -axo pid=,command= | grep '[h]ajimari-kensa-' | awk '{print \"P\" $1}'; echo OWARI"], { encoding: 'utf8', timeout: 60000 });
  if (!/OWARI/.test(r.stdout || '')) throw new Error('残っている Chrome を 数えられない');
  return (r.stdout.match(/P\d+/g) || []).map(function (x) { return Number(x.slice(1)); });
};
const force = function (pids) { if (!pids.length) return; if (WIN) spawnSync('taskkill', ['/F', '/T'].concat.apply(['/F', '/T'], pids.map(function (p) { return ['/PID', String(p)]; })), { stdio: 'ignore', timeout: 30000 }); else pids.forEach(function (p) { try { process.kill(p, 'SIGKILL'); } catch (e) { /* もう ない */ } }); };
/* 残っている 検査用の Chrome を 全部 止め、0 に なるまで 待つ(60秒 まで)。もどり値は 残った 数 */
const katazuke = async function () { const t0 = Date.now(); let l = nokori(); while (l.length && Date.now() - t0 < 60000) { force(l); await sleep(1000); l = nokori(); } return l.length; };

/* 今 開いている もの。node が とちゅうで 終わる ときに 残っていたら 閉じる */
const live = new Set(), LIMIT = Number(process.env.MATHRPG_LIMIT) || 480000;      // 1つの ブラウザを 使って よい 時間(8分)
process.on('exit', function () { live.forEach(function (B) { force([B.proc.pid]); }); });
['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'].forEach(function (s) { try { process.on(s, function () { process.exit(1); }); } catch (e) { /* この OS に ない */ } });
const rm = function (dir) { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }); return true; } catch (e) { return false; } };      // Chrome が 1つでも 残っていると 消せない

/* 1つ 起動する。もどり値の url は DevTools の 入口。try の 中で 使い、finally で かならず await close()。
   close は、全部の プロセスが 終わったのを 確かめるまで もどらない。終わらない ときは エラーに し、次の 起動も しない(残りを 積み重ねない)。
   limit(約束) は、時間切れ(8分)で エラーに する → finally へ 進む */
async function open(exe, name, flags) {
  const fuda = await lock(); let B = null;
  const close = async function () {
    try {
      if (!B || !live.has(B)) return;
      const end = function (ms) { return Promise.race([B.end.then(function () { return true; }), sleep(ms).then(function () { return false; })]); };
      try { B.proc.stdio[3].write('{"id":1,"method":"Browser.close"}\0'); } catch (e) { /* もう 閉じている */ }      // まず ふつうに 閉じる
      if (!(await end(5000))) { force([B.proc.pid]); await end(15000); }
      if (!rm(B.prof) && ((await katazuke()) || !rm(B.prof))) throw new Error('Chrome が 閉じない(' + B.prof + ')');
      live.delete(B);
    } finally { await new Promise(function (r) { fuda.close(r); }); }
  };
  try {
    /* 前の 検査の 残り(強制終了 など)が あれば、先に 片づける。札を 持っているので、使っている 検査は ない */
    const old = fs.readdirSync(os.tmpdir()).filter(function (d) { return d.indexOf(ATAMA) === 0; }).map(function (d) { return path.join(os.tmpdir(), d); });
    if (old.length && !old.every(rm) && ((await katazuke()) || !old.every(rm))) throw new Error('前の 検査の Chrome が 残っているので、起動しない');
    const prof = fs.mkdtempSync(path.join(os.tmpdir(), ATAMA + name + '-'));
    const proc = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-pipe', '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', '--disable-extensions'].concat(flags || [],
      ['--allow-file-access-from-files', '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank']), { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
    B = { proc: proc, prof: prof, end: new Promise(function (r) { proc.once('exit', r); proc.once('error', r); }) }; live.add(B);
    [3, 4].forEach(function (i) { proc.stdio[i].on('error', function () { /* 閉じた */ }); }); proc.stdio[4].resume();
    /* DevTools の ポート番号は プロファイルの DevToolsActivePort に 書かれる */
    let port = null, page = null;
    for (let i = 0; i < 150 && !port; i++) { await sleep(100); try { port = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch (e) { /* まだ */ } }
    if (!port) throw new Error('Chrome が 起動しない');
    for (let i = 0; i < 50 && !page; i++) { try { page = (await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).find(function (t) { return t.type === 'page'; }); } catch (e) { /* まだ */ } if (!page) await sleep(100); }
    if (!page) throw new Error('Chrome の ページが 開かない');
    const limit = function (p) { let t = null; return Promise.race([p, new Promise(function (r, rej) { t = setTimeout(function () { rej(new Error('時間切れ(' + LIMIT / 1000 + '秒)')); }, LIMIT); })]).finally(function () { clearTimeout(t); }); };
    return { url: page.webSocketDebuggerUrl, pid: proc.pid, limit: limit, close: close };
  } catch (e) { await close(); throw e; }
}

module.exports = { findChrome: findChrome, open: open, nokori: nokori, katazuke: katazuke };

if (require.main === module) (async function () { const n = nokori().length, m = n ? await katazuke() : 0; console.log('検査用の Chrome: 残り ' + n + (n ? ' → 止めたあと ' + m : '')); process.exit(m ? 1 : 0); })();
