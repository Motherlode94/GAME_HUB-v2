// Opens every game of the catalogue in a real browser and fails if one of them stops on a JavaScript
// error, asks for a file that does not exist, or starts needing a site it did not need before.
//
//   node tests/all-games-browser.mjs            (needs Playwright and its Chromium)
//
// What it proves: each game loads and survives its first seconds, a key press and a click.
// What it does not prove: that a game can be played to its end, or that it is fun or finished.
// Other sites are cut off during the run, so the result does not depend on the network.
import {chromium} from 'playwright';
import http from 'node:http';
import {readFileSync, existsSync, statSync} from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary'};
// The games are served with the security policy of _headers, as the host does: what it blocks is a failure.
const policy = readFileSync(path.join(root, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const server = http.createServer((request, response) => {
  let file = path.join(root, decodeURIComponent(new URL(request.url, 'http://x').pathname));
  if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) { response.writeHead(404).end(); return; }
  response.writeHead(200, {'content-type': types[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'content-security-policy': policy}).end(readFileSync(file));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;

// The catalogue, read the way the portal reads it.
const shim = {};
new Function('window', 'localStorage', readFileSync(path.join(root, 'js/wgc-data.js'), 'utf8'))(shim, {getItem: () => null, setItem() {}});
const games = shim.WGC_DATA.GAMES;

// Games that still take something from another site. A game that is not listed here must need none;
// a listed game must not need more. Remove a line when the game has been made self-contained.
const OUTSIDE = {
  'Hack n Slash': ['s3.amazonaws.com', 'img.craftpix.net', 'cdn.gamedevmarket.net'],
  'Livre dont vous êtes le héros': ['assets.mixkit.co'],
  "No Man's Dawn": ['threejs.org'],
};
// Errors that only exist because the other site is cut off: the game draws a picture it takes from elsewhere.
const KNOWN_ERRORS = {
  'Hack n Slash': [/drawImage.*'broken' state/],
};

const only = process.argv[2];
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const failures = [];
let opened = 0;
try {
  for (const game of games) {
    if (only && !game.title.toLowerCase().includes(only.toLowerCase())) continue;
    const context = await browser.newContext({viewport: {width: 1280, height: 800}});
    const page = await context.newPage();
    const errors = [], missing = [], outside = new Set();
    await context.route(url => !url.href.startsWith(base) && !/^(data|blob):/.test(url.href), route => {
      // A click of this test can lead back to the portal: what the portal asks for is not counted against the game.
      let from = '';
      try { from = decodeURI(route.request().frame().url()); } catch { /* the frame is gone */ }
      if (from.startsWith(base + path.dirname(game.playUrl))) outside.add(new URL(route.request().url()).host);
      return route.abort();
    });
    page.on('pageerror', error => errors.push(error.message.split('\n')[0]));
    page.on('console', message => { if (/Content Security Policy/.test(message.text())) errors.push('la politique de sécurité bloque : ' + message.text().replace(base, '').slice(0, 160)); });
    page.on('response', response => { if (response.status() === 404) missing.push(decodeURIComponent(response.url().replace(base, ''))); });
    page.on('dialog', dialog => dialog.dismiss().catch(() => {}));
    let status = 0;
    try {
      status = (await page.goto(base + encodeURI(game.playUrl), {waitUntil: 'load', timeout: 30000}))?.status() ?? 0;
      await page.waitForTimeout(1000);
      await page.keyboard.press('Enter').catch(() => {});
      await page.mouse.click(640, 400).catch(() => {});
      await page.waitForTimeout(800);
    } catch (error) { errors.push(`ouverture impossible : ${error.message.split('\n')[0]}`); }
    await context.close();
    opened++;
    const problems = [];
    if (status !== 200) problems.push(`la page répond ${status}`);
    const allowed = KNOWN_ERRORS[game.title] ?? [];
    for (const message of new Set(errors)) if (!allowed.some(pattern => pattern.test(message))) problems.push(`erreur JavaScript : ${message}`);
    for (const file of new Set(missing)) problems.push(`fichier introuvable : ${file}`);
    const expected = OUTSIDE[game.title] ?? [];
    for (const host of outside) if (!expected.includes(host)) problems.push(`nouvelle dépendance à un autre site : ${host}`);
    if (problems.length) failures.push({game, problems});
  }
} finally {
  await browser.close();
  server.close();
}

for (const {game, problems} of failures) {
  console.log(`ÉCHEC  #${game.id} ${game.title}  (${game.playUrl})`);
  for (const problem of problems) console.log(`         ${problem}`);
}
if (opened === 0) { console.log('Aucun jeu ne correspond.'); process.exit(1); }
if (failures.length) { console.log(`${failures.length} jeu(x) en échec sur ${opened}.`); process.exit(1); }
console.log(`PASS: ${opened} jeux s'ouvrent sans erreur JavaScript ni fichier introuvable ; ${Object.keys(OUTSIDE).length} dépendent encore d'un autre site (liste dans ce test).`);
