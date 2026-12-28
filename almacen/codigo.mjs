// Crea el código de la familia (una sola vez) y su huella para el almacén:  node almacen/codigo.mjs
// Queda en almacen/privado/, que no se sube a GitHub. Cambiarlo deja ilegibles las fotos ya enviadas.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash, randomInt } from 'node:crypto';
import vm from 'node:vm';
const aqui = (f) => new URL(f, import.meta.url);
const c = vm.createContext({ crypto, TextEncoder, TextDecoder, Uint8Array, DataView, Blob });
vm.runInContext(readFileSync(aqui('../docs/cifrado.js'), 'utf8'), c);
mkdirSync(aqui('privado/'), { recursive: true });
const f = aqui('privado/codigo.txt');
if (!existsSync(f)) writeFileSync(f, Array.from({ length: c.Cifrado.LARGO }, () => c.Cifrado.LETRAS[randomInt(c.Cifrado.LETRAS.length)]).join('').match(/.{4}/g).join('-'));
const { pase } = await c.Cifrado.abrir(readFileSync(f, 'utf8'));
writeFileSync(aqui('privado/huella.txt'), createHash('sha256').update(pase).digest('hex'));
// Para probar en local se usa otro código, el de prueba: ABCD-EFGH-JKMN-PQRS
const prueba = await c.Cifrado.abrir('ABCDEFGHJKMNPQRS');
writeFileSync(aqui('.dev.vars'), 'HUELLA=' + createHash('sha256').update(prueba.pase).digest('hex') + '\n');
console.log('listo: almacen/privado/');
