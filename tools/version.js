/* Stamps public/sw.js with the list of app files and a version made from their contents. Run it after changing anything in public/. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../public/', import.meta.url), list = [];
const walk = (d) => readdirSync(new URL(d, root), { withFileTypes: true }).forEach((f) => { if (f.isDirectory()) { if (f.name !== 'food') walk(d + f.name + '/'); } else if (!/^(sw\.js|_headers)$/.test(f.name)) list.push(d + f.name); });
walk('./');
const files = list.map((f) => f.slice(2)).sort(), h = createHash('sha256');
files.forEach((f) => h.update(f).update(readFileSync(new URL(f, root))));
const at = new URL('sw.js', root), s = readFileSync(at, 'utf8'), v = h.digest('hex').slice(0, 10), paths = files.map((f) => (f === 'index.html' ? '/' : '/' + f));
writeFileSync(at, s.replace(/const VERSION = .*;/, 'const VERSION = ' + JSON.stringify(v) + ', FILES = ' + JSON.stringify(paths) + ';'));
console.log(v, paths.length + ' files');
