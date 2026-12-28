// Comprueba las palabras y genera miles de sopas:  node herramientas/prueba.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';
const lee = (f) => readFileSync(new URL('../docs/' + f, import.meta.url), 'utf8');
const c = vm.createContext({});
vm.runInContext(lee('palabras.js') + lee('sopa.js') + lee('dibujos.js'), c);
const { PALABRAS, Sopa, DIBUJOS } = c;
let n = 0;
for (const l of ['es', 'fr']) PALABRAS[l].forEach(([tema, ps], t) => {
  const lista = ps.split(' ');
  assert(new Set(lista).size === lista.length, 'repetida en ' + tema);
  for (const p of lista) { assert(/^[A-ZÑ]{4,7}$/.test(p), p); assert(!Sopa.FEAS.test(p), 'filtro: ' + p); }
  for (let i = 0; i < 200; i++, n++) {
    const s = Sopa.nueva(l, t);
    assert.equal(s.letras.length, 64); assert.equal(s.palabras.length, 5);
    s.palabras.forEach((w, k) => {
      const paso = (w.fin - w.ini) / (w.p.length - 1);
      assert.equal([...w.p].map((_, j) => s.letras[w.ini + j * paso]).join(''), w.p);
      assert.equal(Sopa.acierto(s, w.ini, w.fin), k); assert.equal(Sopa.acierto(s, w.fin, w.ini), k);
    });
  }
});
assert.equal(DIBUJOS.length, 12);
console.log('OK', n, 'sopas;', DIBUJOS.map((d) => d.id + ':' + d.partes.filter((p) => p[0] === 'R').length).join(' '));
