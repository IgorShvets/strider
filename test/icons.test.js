// Тесты карты ассоциаций «расширение файла → иконка» (icons.js)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadIcons() {
  const ctx = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'icons.js'), 'utf8'), ctx);
  return ctx;
}

test('файлы конфигурационных форматов получают иконку configuration', () => {
  const ctx = loadIcons();
  for (const name of ['settings.json', 'config.yaml', 'app.toml', '.gitignore',
    'app.env', 'rules.hcl', 'main.tf', '.htaccess', 'package.JSON']) {
    assert.strictEqual(ctx.iconTypeForFile(name), 'configuration', name);
  }
});

test('*.txt привязаны к иконке doc', () => {
  const ctx = loadIcons();
  assert.strictEqual(ctx.iconTypeForFile('notes.txt'), 'doc');
  assert.strictEqual(ctx.iconTypeForFile('NOTES.TXT'), 'doc');
});

test('документы и офисные форматы получают иконку doc', () => {
  const ctx = loadIcons();
  for (const name of ['report.docx', 'book.pdf', 'data.csv', 'slides.pptx',
    'notes.md', 'DRAWING.VSDX']) {
    assert.strictEqual(ctx.iconTypeForFile(name), 'doc', name);
  }
});

test('книжные форматы получают иконку epub', () => {
  const ctx = loadIcons();
  for (const name of ['book.epub', 'scan.djvu', 'book.fb2', 'archive.fb2.zip',
    'kindle.mobi', 'book.azw3', 'comics.cbz', 'manual.chm', 'note.BOOK.LIT']) {
    assert.strictEqual(ctx.iconTypeForFile(name), 'epub', name);
  }
});

test('медиа-форматы получают свои иконки', () => {
  const ctx = loadIcons();
  for (const [name, type] of [
    ['photo.png', 'image'], ['pic.JPEG', 'image'], ['design.psd', 'image'],
    ['song.mp3', 'audio'], ['loop.wav', 'audio'],
    ['film.mp4', 'video'], ['clip.mkv', 'video'],
    ['movie.srt', 'subtitles'], ['subs.ass', 'subtitles'],
  ]) {
    assert.strictEqual(ctx.iconTypeForFile(name), type, name);
  }
});

test('архивы, образы, исполняемые и системные файлы получают свои иконки', () => {
  const ctx = loadIcons();
  for (const [name, type] of [
    ['backup.zip', 'archive'], ['data.7z', 'archive'], ['app.jar', 'archive'],
    ['disc.iso', 'diskimage'], ['image.img', 'diskimage'],
    ['setup.exe', 'exe'], ['install.sh', 'exe'],
    ['driver.sys', 'system'], ['lib.dll', 'system'],
    ['font.ttf', 'font'],
  ]) {
    assert.strictEqual(ctx.iconTypeForFile(name), type, name);
  }
});

test('код, базы данных, бэкапы, веб и шаблоны получают свои иконки', () => {
  const ctx = loadIcons();
  for (const [name, type] of [
    ['main.py', 'code'], ['script.lua', 'code'], ['build.gradle.kts', 'code'],
    ['data.db', 'database'], ['dump.sqlite3', 'database'],
    ['copy.tar.gz', 'backup'], ['old.bkp', 'backup'],
    ['index.html', 'webpage'], ['page.xhtml', 'webpage'],
    ['layout.css', 'template'], ['page.xaml', 'template'],
  ]) {
    assert.strictEqual(ctx.iconTypeForFile(name), type, name);
  }
});

test('прочие группы иконок: торренты, логи, временные, гео, наука, медицина, игры, 3D, черчение, проекты, ключи', () => {
  const ctx = loadIcons();
  for (const [name, type] of [
    ['file.torrent', 'torrent'],
    ['app.log', 'log'], ['trace.jsonl', 'log'],
    ['file.tmp', 'temp'], ['cache.~', 'temp'],
    ['track.gpx', 'geo'], ['map.shp', 'geo'],
    ['data.npy', 'science'], ['genes.fasta', 'science'],
    ['scan.dcm', 'medical'],
    ['mod.pk3', 'gamemod'], ['rom.nes', 'gamemod'],
    ['scene.blend', 'model3d'],
    ['plan.dwg', 'cad'],
    ['edit.prproj', 'project'],
    ['cert.pem', 'certkey'],
  ]) {
    assert.strictEqual(ctx.iconTypeForFile(name), type, name);
  }
});

test('побеждает самое длинное окончание: составные расширения не цепляются короткими', () => {
  const ctx = loadIcons();
  assert.strictEqual(ctx.iconTypeForFile('scan.nii.gz'), 'medical'); // не archive (.gz)
  assert.strictEqual(ctx.iconTypeForFile('dump.sql.gz'), 'backup');   // не archive (.gz)
  assert.strictEqual(ctx.iconTypeForFile('file.td.cfg'), 'torrent');  // не configuration (.cfg)
  assert.strictEqual(ctx.iconTypeForFile('book.fb2.zip'), 'epub');    // не archive (.zip)
  assert.strictEqual(ctx.iconTypeForFile('.thumbs.db'), 'temp');      // не database (.db)
  assert.strictEqual(ctx.iconTypeForFile('map.osm.pbf'), 'geo');
});

test('нераспознанное расширение — иконка-заглушка blank', () => {
  const ctx = loadIcons();
  assert.strictEqual(ctx.iconTypeForFile('file.zzz'), 'blank');
  assert.strictEqual(ctx.iconTypeForFile('archive'), 'blank');
  // расширений, убранных из списка, тоже заглушка
  assert.strictEqual(ctx.iconTypeForFile('.env.local'), 'blank');
  assert.strictEqual(ctx.iconTypeForFile('a.jsonx'), 'blank');
});

test('окончание .json не цепляет другие расширения вроде .jsonc', () => {
  const ctx = loadIcons();
  assert.strictEqual(ctx.iconTypeForFile('a.jsonc'), 'configuration');
  // .json — окончание только у файлов, действительно оканчивающихся на .json
  assert.strictEqual(ctx.iconTypeForFile('a.json'), 'configuration');
  assert.strictEqual(ctx.iconTypeForFile('a.jsonx'), 'blank');
});