/* Generador de sopas: 8×8, 6 palabras, solo hacia la derecha o hacia abajo. */
var Sopa = (function () {
  var N = 8, CUANTAS = 6;
  var RELLENO = { es: 'AAAAEEEEOOOIISSRRNNLLDDTTCCMMPPUUBGVHFJZ', fr: 'EEEEEAAASSIITTNNRRUULLOODDCCMMPPVGBFHJ' };
  // Que el relleno no forme por casualidad una palabra fea
  var FEAS = /PUT[AEO]|CUL|POLLA|MIERD|CACA|CO[ÑN]O|PENE|TETA|PEDO|JODE|MERDE|BITE|CONNE|SALOPE|PIPI|NAZI|SIDA|MUERT|MORT|TUER|SEXE|SEXO|ZORRA|GORDA|VIEJA|TONTA/;

  function azar(n) { return Math.floor(Math.random() * n); }
  function barajar(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = azar(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function lineas(g) {
    var l = [];
    for (var i = 0; i < N; i++) {
      var f = '', c = '';
      for (var j = 0; j < N; j++) { f += g[i * N + j]; c += g[j * N + i]; }
      l.push(f, c);
    }
    return l;
  }
  function veces(g, p) {
    var n = 0;
    lineas(g).forEach(function (l) { for (var i = l.indexOf(p); i >= 0; i = l.indexOf(p, i + 1)) n++; });
    return n;
  }
  function intento(lengua, lista) {
    var g = [], puestas = [], i;
    for (i = 0; i < N * N; i++) g.push('');
    var elegidas = [];
    barajar(lista).forEach(function (p) {
      if (elegidas.length < CUANTAS && !elegidas.some(function (q) { return q.indexOf(p) >= 0 || p.indexOf(q) >= 0; })) elegidas.push(p);
    });
    for (var k = 0; k < elegidas.length; k++) {
      var p = elegidas[k], ok = false;
      for (var t = 0; t < 80 && !ok; t++) {
        var v = Math.random() < 0.5, a = azar(N), b = azar(N - p.length + 1);
        var f = v ? b : a, c = v ? a : b, paso = v ? N : 1, ini = f * N + c;
        ok = true;
        for (i = 0; i < p.length; i++) { var x = g[ini + i * paso]; if (x && x !== p[i]) { ok = false; break; } }
        if (ok) {
          for (i = 0; i < p.length; i++) g[ini + i * paso] = p[i];
          puestas.push({ p: p, ini: ini, fin: ini + (p.length - 1) * paso, vista: false });
        }
      }
      if (!ok) return null;
    }
    var r = RELLENO[lengua];
    for (i = 0; i < g.length; i++) if (!g[i]) g[i] = r[azar(r.length)];
    if (lineas(g).some(function (l) { return FEAS.test(l); })) return null;
    if (puestas.some(function (w) { return veces(g, w.p) !== 1; })) return null;
    return { letras: g.join(''), palabras: puestas };
  }
  function nueva(lengua, tema) {
    var s = null;
    while (!s) s = intento(lengua, PALABRAS[lengua][tema][1].split(' '));
    s.lengua = lengua; s.tema = tema;
    return s;
  }
  function dist(a, b) { return Math.max(Math.abs((a % N) - (b % N)), Math.abs(Math.floor(a / N) - Math.floor(b / N))); }

  /* ¿Qué palabra ha marcado entre las casillas a y b? Vale en los dos sentidos y
     perdona una casilla de error en cada extremo. camino: puntos [columna, fila] por donde pasó el dedo;
     de media tiene que ir sobre la palabra, para no dar por buena la de la fila o columna de al lado. */
  function lejos(w, camino) {
    var deLado = w.fin - w.ini < N, eje = deLado ? 1 : 0, linea = (deLado ? Math.floor(w.ini / N) : w.ini % N) + 0.5;
    return camino.reduce(function (t, q) { return t + Math.abs(q[eje] - linea); }, 0) / camino.length > 0.75;
  }
  function acierto(s, a, b, camino) {
    if (dist(a, b) < 2) return -1;
    var mejor = -1, md = 3;
    s.palabras.forEach(function (w, i) {
      if (w.vista || (camino && lejos(w, camino))) return;
      [[a, b], [b, a]].forEach(function (q) {
        var d1 = dist(q[0], w.ini), d2 = dist(q[1], w.fin);
        if (d1 <= 1 && d2 <= 1 && d1 + d2 < md) { md = d1 + d2; mejor = i; }
      });
    });
    return mejor;
  }
  return { N: N, CUANTAS: CUANTAS, nueva: nueva, acierto: acierto, dist: dist, FEAS: FEAS, veces: veces };
})();
