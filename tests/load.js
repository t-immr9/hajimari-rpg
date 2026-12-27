/* ============================================================
 * どの 大地(コース)を 調べるかを 決めて 読みこむ。tests/ の 検査が みんなで 使う
 *   load(id)   … id を 書けば その 大地の ファイルだけ、書かなければ courses/ の 全部を 読む。もどり値は コースIDの ならび
 *   files()    … courses/ に ある コースID
 *   spec(id)   … tests/courses/<コースID>.js の 中身(その 大地だけの 表と 検査。なければ {})
 *   listed()   … index.html の COURSES
 * ほかの 大地を 作っている とちゅうでも、id を 書けば その ファイルは 読まないので、じゃまに ならない。
 * ============================================================ */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'courses'), SPECS = path.join(__dirname, 'courses');

function files() { return fs.readdirSync(DIR).filter(function (f) { return f.endsWith('.js'); }).map(function (f) { return f.slice(0, -3); }); }
function load(only) {
  const all = files();
  if (only && all.indexOf(only) < 0) { console.log('✗ courses/' + only + '.js が ない(今 ある 大地: ' + all.join('・') + ')'); process.exit(1); }
  const ids = only ? [only] : all; ids.forEach(function (id) { require(path.join(DIR, id + '.js')); });
  return ids;
}
function hasSpec(id) { return fs.existsSync(path.join(SPECS, id + '.js')); }
function spec(id) { return hasSpec(id) ? require(path.join(SPECS, id + '.js')) : {}; }
function listed() { const m = /var COURSES = (\[[\s\S]*?\n\]);/.exec(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')); return m ? require('vm').runInNewContext(m[1]) : []; }

module.exports = { files: files, load: load, hasSpec: hasSpec, spec: spec, listed: listed };
