// Pone en sw.js una versión nueva calculada a partir del contenido. Ejecutar antes de publicar:  node herramientas/version.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const doc = new URL('../docs/', import.meta.url);
const sw = readFileSync(new URL('sw.js', doc), 'utf8');
const lista = [...sw.match(/ARCHIVOS = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => (m[1] === './' ? 'index.html' : m[1]));
const h = createHash('sha256');
h.update(sw.replace(/VERSION = '[^']*'/, ''));
for (const f of lista) h.update(readFileSync(new URL(f, doc)));
const v = 'juegos-' + h.digest('hex').slice(0, 10);
writeFileSync(new URL('sw.js', doc), sw.replace(/VERSION = '[^']*'/, `VERSION = '${v}'`));
console.log(v, lista.length, 'archivos');
