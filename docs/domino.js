/* Dominó de dos: reglas y colocación de las fichas en la mesa. Sin pantalla, para poder probarlo aparte.
   Jugador 0: ella · 1: la máquina. En la mesa cada ficha es [valor izquierdo, valor derecho]. */
var Domino = (function () {
  function azar(n) { return Math.floor(Math.random() * n); }
  function nueva(empieza) {
    var f = [], a, b;
    for (a = 0; a < 7; a++) for (b = a; b < 7; b++) f.push([a, b]);
    for (a = f.length - 1; a > 0; a--) { b = azar(a + 1); var t = f[a]; f[a] = f[b]; f[b] = t; }
    return { manos: [f.slice(0, 7), f.slice(7, 14)], pozo: f.slice(14), mesa: [], primera: 0, turno: empieza, empieza: empieza, fin: null, ultima: -1 };
  }
  function lados(d, f) { // en qué extremos cabe: 'i' izquierda, 'd' derecha
    if (!d.mesa.length) return ['d'];
    var i = d.mesa[0][0], e = d.mesa[d.mesa.length - 1][1], r = [];
    if (f[0] === i || f[1] === i) r.push('i');
    if (f[0] === e || f[1] === e) r.push('d');
    if (r.length === 2 && i === e) return [d.primera < d.mesa.length - 1 - d.primera ? 'i' : 'd']; // da igual: al lado más corto
    return r;
  }
  function puede(d, q) { return d.manos[q].some(function (f) { return lados(d, f).length > 0; }); }
  function puntos(m) { return m.reduce(function (s, f) { return s + f[0] + f[1]; }, 0); }
  function revisar(d) {
    if (!d.manos[0].length) d.fin = 'gana';
    else if (!d.manos[1].length) d.fin = 'pierde';
    else if (!d.pozo.length && !puede(d, 0) && !puede(d, 1)) {
      var a = puntos(d.manos[0]), b = puntos(d.manos[1]);
      d.cerrado = true; d.fin = a < b ? 'gana' : a > b ? 'pierde' : 'empate';
    }
  }
  function poner(d, q, n, lado) {
    var f = d.manos[q].splice(n, 1)[0];
    if (!d.mesa.length) { d.mesa.push(f); d.ultima = 0; }
    else if (lado === 'i') { d.mesa.unshift(f[1] === d.mesa[0][0] ? f : [f[1], f[0]]); d.primera++; d.ultima = 0; }
    else { d.mesa.push(f[0] === d.mesa[d.mesa.length - 1][1] ? f : [f[1], f[0]]); d.ultima = d.mesa.length - 1; }
    d.turno = 1 - q; revisar(d);
  }
  function robar(d, q) { d.manos[q].push(d.pozo.pop()); revisar(d); }
  function maquina(d) { // juega al azar, sin malicia: 'pone', 'roba' o 'pasa'
    var op = [];
    d.manos[1].forEach(function (f, n) { lados(d, f).forEach(function (l) { op.push([n, l]); }); });
    if (op.length) { var o = op[azar(op.length)]; poner(d, 1, o[0], o[1]); return 'pone'; }
    if (d.pozo.length) { robar(d, 1); return 'roba'; }
    d.turno = 0; return 'pasa';
  }

  /* Coloca la cadena en unidades de media ficha. La primera va en el centro; la derecha crece y dobla hacia abajo,
     la izquierda hacia arriba, así las que ya están no se mueven. tope: media anchura de la mesa. */
  function colocar(mesa, primera, tope) {
    var r = [], f = mesa[primera], doble = f[0] === f[1];
    r[primera] = { x: 0, y: 0, v: doble, a: f[0], b: f[1] };
    function brazo(n, paso) {
      var x = paso * (doble ? 0.5 : 1), y = 0, dir = paso, baja = 0, antes = doble; // baja: lo que lleva de esquina
      for (; n >= 0 && n < mesa.length; n += paso) {
        var g = mesa[n], dentro = paso > 0 ? g[0] : g[1], fuera = paso > 0 ? g[1] : g[0], d2 = g[0] === g[1], largo = d2 ? 1 : 2;
        // las dobles van siempre cruzadas a sus dos vecinas: ni se empieza ni se acaba una esquina junto a una doble
        if (baja > 3 && !antes && !d2) { y += paso * (baja - 0.5); dir = -dir; baja = 0; }
        else if (!baja && !antes && !d2 && dir * x + largo > tope) baja = -0.5;
        if (baja) {
          r[n] = { x: x + dir * 0.5, y: y + paso * (baja + largo / 2), v: !d2, a: paso > 0 ? dentro : fuera, b: paso > 0 ? fuera : dentro };
          baja += largo;
        } else {
          r[n] = { x: x + dir * largo / 2, y: y, v: d2, a: dir > 0 ? dentro : fuera, b: dir > 0 ? fuera : dentro };
          x += dir * largo;
        }
        antes = d2;
      }
    }
    brazo(primera + 1, 1); brazo(primera - 1, -1);
    return r;
  }
  function limites(r) {
    var l = { x0: 0, y0: 0, x1: 0, y1: 0 };
    r.forEach(function (p) {
      var w = p.v ? 0.5 : 1, h = p.v ? 1 : 0.5;
      l.x0 = Math.min(l.x0, p.x - w); l.x1 = Math.max(l.x1, p.x + w); l.y0 = Math.min(l.y0, p.y - h); l.y1 = Math.max(l.y1, p.y + h);
    });
    return l;
  }
  function encajar(mesa, primera, W, H, max, antes) { // el tope con las fichas más grandes; no cambia de forma por poca mejora
    var mejor = null, previo = null;
    for (var t = 4; t <= 16; t++) {
      var r = colocar(mesa, primera, t), l = limites(r), k = Math.min(max, W / (l.x1 - l.x0 + 0.4), H / (l.y1 - l.y0 + 0.4));
      var o = { tope: t, fichas: r, lim: l, lado: k };
      if (!mejor || k > mejor.lado + 0.01) mejor = o;
      if (t === antes) previo = o;
    }
    return previo && previo.lado > mejor.lado * 0.85 ? previo : mejor;
  }
  return { nueva: nueva, lados: lados, puede: puede, poner: poner, robar: robar, maquina: maquina, colocar: colocar, encajar: encajar };
})();
