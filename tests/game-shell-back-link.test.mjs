// The shared game shell must find the way back to the catalogue from any game, whatever its folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const source = readFileSync(path.join(root, 'js/game-shell.js'), 'utf8');
const origin = 'https://game-hub-v2.pages.dev';

// Loads the shell as a page would, then presses its "back to catalogue" button.
function backLinkFrom(pagePath, scriptSrc) {
  let click, loaded;
  const button = {tagName: 'BUTTON', dataset: {}, getAttribute: () => null, addEventListener: (type, handler) => { if (type === 'click') click = handler; }};
  const location = {pathname: encodeURI(pagePath), href: origin + encodeURI(pagePath), search: ''};
  const window = {location, addEventListener() {}, sessionStorage: {getItem: () => null}, localStorage: {getItem: () => null, setItem() {}}};
  const document = {
    currentScript: scriptSrc ? {src: scriptSrc} : null,
    getElementById: id => id === 'back-to-catalog' ? button : null,
    addEventListener: (type, handler) => { if (type === 'DOMContentLoaded') loaded = handler; },
    querySelector: () => null, readyState: 'loading',
  };
  new Function('window', 'document', 'sessionStorage', 'localStorage', 'URL', source)(window, document, window.sessionStorage, window.localStorage, URL);
  loaded();
  click({preventDefault() {}});
  return new URL(location.href, origin + encodeURI(pagePath)).pathname;
}

const games = execFileSync('git', ['-C', root, '-c', 'core.quotePath=false', 'grep', '-lz', 'game-shell.js', '--', '*.html'], {encoding: 'utf8'}).split('\0').filter(Boolean);

test('from every game that loads the shell, the back button leads to the catalogue', () => {
  assert.ok(games.length >= 8);
  for (const page of games) {
    const depth = page.split('/').length - 1;
    const script = `${origin}/${encodeURI(path.posix.join(path.posix.dirname(page), '../'.repeat(depth), 'js/game-shell.js'))}`;
    assert.equal(backLinkFrom('/' + page, script), '/index.html', page);
  }
});

test('the script address each game gives for the shell is the right one', () => {
  for (const page of games) {
    const html = readFileSync(path.join(root, page), 'utf8');
    const src = html.match(/<script src=["']([^"']*game-shell\.js)["']/)[1];
    assert.ok(existsSync(path.resolve(root, path.dirname(page), src)), `${page} → ${src}`);
    assert.equal(path.resolve(root, path.dirname(page), src), path.join(root, 'js/game-shell.js'), page);
  }
});

test('without the script address, folder names with spaces are still recognised', () => {
  // A browser gives "/A%20Revoir/…": the folder name must be decoded before it is compared.
  assert.equal(backLinkFrom('/A Revoir/_2D Sims/index.html', null), '/index.html');
  assert.equal(backLinkFrom('/A Revoir/_2D Hack n Slash/New Version/index.html', null), '/index.html');
  assert.equal(backLinkFrom('/A Faire/_2D GodSworm/index.html', null), '/index.html');
  assert.equal(backLinkFrom('/DONE/_2D Tower Defense/index.html', null), '/index.html');
  assert.equal(backLinkFrom('/_2D GTA/index.html', null), '/index.html');
});
