// Pone en sw.js una versión nueva calculada a partir del contenido. Ejecutar antes de publicar:  node herramientas/version.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
const doc = new URL('../docs/', import.meta.url);
const c = vm.createContext({});
vm.runInContext(readFileSync(new URL('fotos.js', doc), 'utf8'), c);
const fotos = c.FOTOS.map((f) => `fotos/${f}.webp`);
for (const f of fotos) if (!existsSync(new URL(f, doc))) throw new Error('falta ' + f);
let sw = readFileSync(new URL('sw.js', doc), 'utf8').replace(/const FOTOS = \[[^\]]*\]/, `const FOTOS = [${fotos.map((f) => `'${f}'`).join(', ')}]`);
const lista = [...sw.match(/ARCHIVOS = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => (m[1] === './' ? 'index.html' : m[1]));
const h = createHash('sha256');
h.update(sw.replace(/VERSION = '[^']*'/, ''));
for (const f of lista) h.update(readFileSync(new URL(f, doc)));
const v = 'juegos-' + h.digest('hex').slice(0, 10);
writeFileSync(new URL('sw.js', doc), sw.replace(/VERSION = '[^']*'/, `VERSION = '${v}'`));
console.log(v, lista.length, 'archivos', fotos.length, 'fotos');
