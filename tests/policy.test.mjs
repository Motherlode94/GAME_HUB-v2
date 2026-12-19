// The security policy of the portal and its games, and what the pages must respect for it to hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const policy = read('_headers').match(/Content-Security-Policy: (.+)/)[1];
const directive = name => policy.match(new RegExp(`(?:^|; )${name} ([^;]+)`))?.[1] ?? null;
const outside = name => directive(name).split(' ').filter(source => /^https?:/.test(source)).sort();
const tracked = pattern => execFileSync('git', ['-c', 'core.quotePath=false', 'ls-files', '-z', '--', ...pattern], {cwd: root, encoding: 'utf8', maxBuffer: 1 << 26})
  .split('\0').filter(file => file && !file.startsWith('vendor/'));

test('no script may come from another site, and nothing is evaluated from text', () => {
  assert.equal(directive('default-src'), "'self'");
  assert.deepEqual(outside('script-src'), []);
  assert.doesNotMatch(directive('script-src'), /unsafe-eval|\*/);
  assert.deepEqual(outside('style-src'), []);
  assert.deepEqual(outside('font-src'), []);
  assert.equal(directive('object-src'), "'none'");
});

test('the other sites a game may still reach are the named exceptions, and no more', () => {
  assert.deepEqual(outside('connect-src'), ['https://threejs.org']);
  assert.deepEqual(outside('media-src'), ['https://assets.mixkit.co']);
  assert.deepEqual(outside('img-src'), ['https://cdn.gamedevmarket.net', 'https://images.unsplash.com', 'https://img.craftpix.net', 'https://s3.amazonaws.com']);
});

test('no page or stylesheet of the repository loads a script, a stylesheet or a font from another site', () => {
  const files = tracked(['*.html', '*.css']);
  assert.ok(files.length > 150, `${files.length} files`);
  for (const file of files) {
    const text = read(file);
    assert.doesNotMatch(text, /<script[^>]+src=["']https?:/i, file);
    assert.doesNotMatch(text, /<link[^>]+href=["']https?:\/\/[^"']+["'][^>]*rel=["']stylesheet|<link[^>]+rel=["']stylesheet["'][^>]+href=["']https?:/i, file);
    assert.doesNotMatch(text, /@import\s+url\(\s*['"]?https?:/i, file);
    assert.doesNotMatch(text, /fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com/, file);
  }
});

test('the libraries the games use are in the repository, with their licences', () => {
  for (const file of ['vendor/three-0.128.0/three.min.js', 'vendor/three-0.128.0/LICENSE', 'vendor/fontawesome-6.4.0/css/all.min.css', 'vendor/fontawesome-6.4.0/LICENSE.txt', 'vendor/fontawesome-6.4.0/webfonts/fa-solid-900.woff2'])
    assert.ok(readFileSync(path.join(root, file)).length > 500, file);
  const notices = read('THIRD_PARTY_NOTICES.md');
  assert.match(notices, /three\.js r128/);
  assert.match(notices, /Font Awesome Free/);
});

test('the version is declared', () => {
  assert.match(JSON.parse(read('package.json')).version, /^\d+\.\d+\.\d+$/);
});
