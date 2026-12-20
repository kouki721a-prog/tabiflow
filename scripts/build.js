/* Copies only what the site needs into dist/. Run: npm run build */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'dist');
global.window = {}; eval(fs.readFileSync(path.join(root, 'config.js'), 'utf8'));

const files = ['index.html', 'app.css', 'app.js', 'manifest.json', 'sw.js', 'config.js', 'sync.js', 'share.js', 'line.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/line-login-icon.png', 'icons/og.png'];
['save', 'exp', 'settle', 'mission', 'quest'].forEach(n => files.push('icons/lp/' + n + '.webp'));   // the screen pictures on the first page (lossless WebP, made from the .png sources: 427KB -> 168KB)
fs.readdirSync(path.join(root, 'icons/splash')).filter(f => f.endsWith('.png')).forEach(f => files.push('icons/splash/' + f));   // iPhone start-up images
if (window.TABIWARI && window.TABIWARI.legalReady) files.push('terms.html', 'privacy.html', 'legal.css');

fs.rmSync(out, { recursive: true, force: true });
for (const f of files) { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.copyFileSync(path.join(root, f), path.join(out, f)); }
// The service worker's VERSION is stamped from the contents of everything it caches, so a release can never
// ship with a forgotten version bump (cache-first would keep people on the old app, silently).
const crypto = require('crypto');
const hash = crypto.createHash('sha256');
for (const f of files.filter(f => f !== 'sw.js').sort()) { hash.update(f); hash.update(fs.readFileSync(path.join(out, f))); }
const ver = 'tabiwari-' + hash.digest('hex').slice(0, 12);
const swOut = path.join(out, 'sw.js');
fs.writeFileSync(swOut, fs.readFileSync(swOut, 'utf8').replace(/const VERSION = '[^']*';/, "const VERSION = '" + ver + "';"));
console.log('service worker version ' + ver);
// Cloudflare header rules: a changed service worker or page must reach people quickly.
fs.writeFileSync(path.join(out, '_headers'), [
  '/*', '  X-Content-Type-Options: nosniff', '  Referrer-Policy: strict-origin-when-cross-origin',
  '/sw.js', '  Cache-Control: no-cache', '/index.html', '  Cache-Control: no-cache', '/app.js', '  Cache-Control: no-cache', '/app.css', '  Cache-Control: no-cache', '/', '  Cache-Control: no-cache', ''].join('\n'));
console.log('built dist/ (' + files.length + ' files)');
