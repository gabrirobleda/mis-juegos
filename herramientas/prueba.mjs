// Comprueba las palabras y genera miles de sopas:  node herramientas/prueba.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';
const lee = (f) => readFileSync(new URL('../docs/' + f, import.meta.url), 'utf8');
const c = vm.createContext({});
vm.runInContext(lee('palabras.js') + lee('sopa.js') + lee('dibujos.js') + lee('domino.js'), c);
const { PALABRAS, Sopa, DIBUJOS, Domino } = c;
let n = 0;
for (const l of ['es', 'fr']) PALABRAS[l].forEach(([tema, ps], t) => {
  const lista = ps.split(' ');
  assert(new Set(lista).size === lista.length, 'repetida en ' + tema);
  for (const p of lista) { assert(/^[A-ZÑ]{4,7}$/.test(p), p); assert(!Sopa.FEAS.test(p), 'filtro: ' + p); }
  for (let i = 0; i < 200; i++, n++) {
    const s = Sopa.nueva(l, t);
    assert.equal(s.letras.length, 64); assert.equal(s.palabras.length, 6);
    s.palabras.forEach((w, k) => {
      const paso = (w.fin - w.ini) / (w.p.length - 1);
      assert.equal([...w.p].map((_, j) => s.letras[w.ini + j * paso]).join(''), w.p);
      assert.equal(Sopa.acierto(s, w.ini, w.fin), k); assert.equal(Sopa.acierto(s, w.fin, w.ini), k);
      // el dedo por encima, temblando: vale · por la fila o columna de al lado: no
      const p = (i) => [i % 8 + .5, Math.floor(i / 8) + .5], camino = (mov) => [...w.p].map((_, j) => p(w.ini + j * paso).map((v) => v + mov(j)));
      assert.equal(Sopa.acierto(s, w.ini, w.fin, camino((j) => (j % 2 ? .6 : -.6))), k);
      assert.notEqual(Sopa.acierto(s, w.ini, w.fin, camino(() => 1)), k);
    });
  }
});
assert.equal(DIBUJOS.length % 12, 0); assert.equal(new Set(DIBUJOS.map((d) => d.id)).size, DIBUJOS.length);
// Dominó: partidas enteras al azar; siempre acaban, casan los números y ninguna ficha se monta sobre otra
const fines = {}; let menor = 99, larga = 0;
for (let k = 0; k < 3000; k++) {
  const d = Domino.nueva(k % 2); let v = 0, tope = 0;
  while (!d.fin) {
    assert(v++ < 200, 'partida sin fin');
    if (d.turno === 1) Domino.maquina(d);
    else {
      const op = d.manos[0].flatMap((f, i) => Domino.lados(d, f).map((l) => [i, l]));
      if (op.length) Domino.poner(d, 0, ...op[Math.floor(Math.random() * op.length)]);
      else if (d.pozo.length) Domino.robar(d, 0); else d.turno = 1;
    }
    assert.equal(d.manos[0].length + d.manos[1].length + d.pozo.length + d.mesa.length, 28);
    d.mesa.forEach((f, i) => i && assert.equal(f[0], d.mesa[i - 1][1]));
    if (!d.mesa.length) continue;
    const e = Domino.encajar(d.mesa, d.primera, 96, 75, 9, tope); tope = e.tope;
    menor = Math.min(menor, e.lado); larga = Math.max(larga, d.mesa.length);
    const c = e.fichas.map((p) => ({ ...p, w: p.v ? 0.5 : 1, h: p.v ? 1 : 0.5 }));
    d.mesa.forEach((f, i) => { if (f[0] === f[1]) [i - 1, i + 1].forEach((j) => c[j] && assert.notEqual(c[i].v, c[j].v, 'doble sin cruzar')); });
    c.forEach((p, i) => { for (let j = 0; j < i; j++) { const q = c[j]; assert(Math.abs(p.x - q.x) >= p.w + q.w - 1e-6 || Math.abs(p.y - q.y) >= p.h + q.h - 1e-6, 'se montan'); } });
  }
  fines[d.fin + (d.cerrado ? ' cerrado' : '')] = (fines[d.fin + (d.cerrado ? ' cerrado' : '')] || 0) + 1;
}
console.log('dominó', fines, 'cadena más larga', larga, 'media ficha más pequeña', menor.toFixed(1) + ' % del ancho');
console.log('OK', n, 'sopas;', DIBUJOS.map((d) => d.id + ':' + d.partes.filter((p) => p[0] === 'R').length).join(' '));
