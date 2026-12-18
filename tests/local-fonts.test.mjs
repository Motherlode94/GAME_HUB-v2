// The portal and the games of the catalogue take their fonts from this site.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, readdirSync} from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const shim = {};
new Function('window', 'localStorage', read('js/wgc-data.js'))(shim, {getItem: () => null, setItem() {}});
const gameFolders = shim.WGC_DATA.GAMES.map(game => path.dirname(game.playUrl));
const walk = folder => readdirSync(path.join(root, folder), {withFileTypes: true}).flatMap(entry =>
  entry.isDirectory() ? walk(path.join(folder, entry.name)) : /\.(html|css)$/.test(entry.name) ? [path.join(folder, entry.name)] : []);
const files = ['index.html', 'leaderboard.html', 'qa.html', 'space.html', ...walk('css'), ...gameFolders.flatMap(walk)];

test('no page or stylesheet of the portal and its catalogue asks Google for a font', () => {
  assert.ok(files.length > 100);
  for (const file of files) assert.doesNotMatch(read(file), /fonts\.(googleapis|gstatic)\.com/, file);
});

test('every local font stylesheet a page names exists, and so does every font file it lists', () => {
  let links = 0;
  for (const file of files) {
    for (const [, target] of read(file).matchAll(/["'(]((?:\.\.\/)*vendor\/fonts\/[^"')]+\.css)["')]/g)) {
      links++;
      assert.ok(existsSync(path.resolve(root, path.dirname(file), decodeURIComponent(target))), `${file} → ${target}`);
    }
  }
  assert.ok(links >= 20, `${links} links`);
  const sheets = readdirSync(path.join(root, 'vendor/fonts')).filter(name => name.endsWith('.css'));
  for (const sheet of sheets) {
    const faces = [...read(`vendor/fonts/${sheet}`).matchAll(/url\(\.\/([^)]+)\)/g)].map(match => match[1]);
    assert.ok(faces.length > 0, sheet);
    for (const face of faces) assert.ok(existsSync(path.join(root, 'vendor/fonts', face)), `${sheet} → ${face}`);
  }
});

test('every font family comes with its licence and is listed in the notices', () => {
  const notices = read('THIRD_PARTY_NOTICES.md');
  for (const entry of readdirSync(path.join(root, 'vendor/fonts'), {withFileTypes: true}).filter(entry => entry.isDirectory())) {
    assert.match(read(`vendor/fonts/${entry.name}/LICENSE`), /Open Font License/i, entry.name);
    assert.ok(notices.includes(`@fontsource/${entry.name}\``), entry.name);
  }
});
