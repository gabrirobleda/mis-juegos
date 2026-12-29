/* Pantallas y toques. Todo está pensado para manos temblorosas:
   - los botones funcionan aunque el dedo resbale (no se usa 'click', que se anula al moverse);
   - en las sopas se desliza el dedo, con mucha tolerancia; en lo demás basta tocar;
   - no hay tiempo ni fallos, y todo se guarda solo. */
(function () {
  var app = document.getElementById('app'), aviso = document.getElementById('aviso');
  var MARCAS = ['#A8DDB5', '#F9C0CB', '#A9D3F5', '#FFD59A', '#D3BDF0', '#F3E58A'];
  var COLORES = ['#E53935', '#FB8C00', '#FFD83B', '#9CD65A', '#2E9E4F', '#7FD0F5', '#2467D1', '#8E4FC4', '#F79AC0', '#96602F', '#A9B0B8', '#FFFFFF'];
  var ICO = {
    salir: '<path d="M13 3H4v18h9M9 12h12M16 7l5 5-5 5"/>',
    luz: '<path d="M9 18h6M10 21h4M8 15a6.500 6.500 0 1 1 8 0v3H8z"/>',
    atras: '<path d="M8 4L3 9l5 5M3 9h11a6 6 0 0 1 0 12h-4"/>',
    borrar: '<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
    menos: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    mas: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    cuadro: '<path d="M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4"/>'
  };
  var VERSION_VISIBLE = 24; // sube uno en cada publicación: se ve en el inicio
  var VERSION_APP = '1.7'; // la última app de Android publicada (android/AndroidManifest.xml): si la tablet tiene otra, ofrece actualizar
  var ANT = 'mis-juegos:';
  function leer(k, si) { try { var v = JSON.parse(localStorage.getItem(ANT + k)); return v === null ? si : v; } catch (e) { return si; } }
  function guardar(k, v) { try { localStorage.setItem(ANT + k, JSON.stringify(v)); } catch (e) { /* sin sitio: se juega igual */ } }

  var pantalla = 'inicio', u = 8, W = 0, H = 0, vertical = false;
  var sopa = null, trazo = null, pista = null; // trazo: { a, b } casillas donde empieza y va el dedo
  var dib = 0, tinta = 0, pasos = [];
  var sordoHasta = 0; // tras cambiar de pantalla no se escucha un momento: evita dobles toques
  var hayNueva = false;

  function boton(accion, icono, texto, clase) {
    return '<button class="b ' + (clase || '') + '" data-a="' + accion + '">' + (icono ? '<svg viewBox="0 0 24 24">' + ICO[icono] + '</svg>' : '') + texto + '</button>';
  }
  /* Los botones de control van siempre arriba: abajo les da sin querer con la mano */
  function barra(botones, clase) { return '<div class="barra ' + (clase || '') + '">' + botones + '</div>'; }
  function medir() {
    W = window.innerWidth; H = window.innerHeight; vertical = H > W;
    // en ventanas casi cuadradas o con barra del navegador se encoge un poco para que quepa todo
    u = Math.min(Math.min(W, H), Math.max(W, H) / 1.4) / 100;
    document.documentElement.style.setProperty('--u', u + 'px');
  }
  function pintar() { medir(); ({ inicio: verInicio, sopa: verSopa, color: verColor, elegir: verElegir, domino: verDomino, fotos: verFotos, galeria: verGaleria, ajustes: verAjustes, codigo: verCodigo })[pantalla](); }
  var SALIR = boton('inicio', 'salir', 'Salir', 'salir');
  function ir(p) { clearTimeout(relojD); if (video) { video.pause(); video = null; } pantalla = p; sordoHasta = Date.now() + 450; cerrarAviso(); pintar(); despierta(); }

  /* ---------- Inicio ---------- */
  function verInicio() {
    document.documentElement.lang = 'es';
    var es = '<svg viewBox="0 0 30 20"><path fill="#C60B1E" d="M0 0h30v20H0z"/><path fill="#FFC400" d="M0 5h30v10H0z"/><path fill="none" stroke="#1F2430" stroke-width=".7" d="M.3.3h29.400v19.400H.3z"/></svg>';
    var fr = '<svg viewBox="0 0 30 20"><path fill="#fff" d="M0 0h30v20H0z"/><path fill="#0055A4" d="M0 0h10v20H0z"/><path fill="#EF4135" d="M20 0h10v20H20z"/><path fill="none" stroke="#1F2430" stroke-width=".7" d="M.3.3h29.400v19.400H.3z"/></svg>';
    var flor = dibujoSVG(DIBUJOS.filter(function (d) { return d.id === 'girasol'; })[0], ['#BFE6FA', '#9CD65A', '#2E9E4F', '#2E9E4F', '#2E9E4F', '#FFD83B', '#FB8C00', '#FFD83B', '#FB8C00', '#FFD83B', '#FB8C00', '#FFD83B', '#FB8C00', '#FFD83B', '#FB8C00', '#FFD83B', '#FB8C00', '#96602F', '#96602F', '#C98B4E']);
    app.innerHTML = '<div class="pantalla inicio">' +
      '<button class="juego" style="background:#FFE9C2" data-a="es"><div class="dib">' + es + '</div><div><b>Sopa de letras</b><span>en español</span></div></button>' +
      '<button class="juego" style="background:#D9E9FB" data-a="fr"><div class="dib">' + fr + '</div><div><b>Sopa de letras</b><span>en francés</span></div></button>' +
      '<button class="juego" style="background:#DDF0D6" data-a="color"><div class="dib">' + flor + '</div><div><b>Colorear</b><span>Coloriage</span></div></button>' +
      '<button class="juego" style="background:#F3E0F2" data-a="domino"><div class="dib"><svg viewBox="-.1 -.1 3.2 2.2">' + fichaSVG(0.6, 1, true, 6, 5) + fichaSVG(2, 1, false, 3, 4) + '</svg></div><div><b>Dominó</b><span>contra la máquina</span></div></button>' + botonFotos() + '<div class="version" id="version">versión ' + VERSION_VISIBLE + '</div></div>';
    if (hayNueva) location.reload();
  }

  /* ---------- Sopa de letras ---------- */
  function abrirSopa(l) {
    sopa = leer('sopa-' + l, null);
    if (!sopa || !sopa.palabras || sopa.palabras.length !== Sopa.CUANTAS || sopa.palabras.every(function (w) { return w.vista; })) sopaNueva(l);
    trazo = pista = null;
    entrar('sopa');
  }
  function sopaNueva(l) {
    // los temas salen barajados y no se repiten hasta haber pasado por todos
    var cola = leer('temas-' + l, []).filter(function (t) { return t < PALABRAS[l].length; });
    if (!cola.length) {
      cola = PALABRAS[l].map(function (_, i) { return i; });
      for (var i = cola.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = cola[i]; cola[i] = cola[j]; cola[j] = t; }
    }
    sopa = Sopa.nueva(l, cola.pop());
    guardar('temas-' + l, cola);
    trazo = pista = null;
    guardar('sopa-' + l, sopa);
  }
  function caja(a, b, lado, m, estilo, clase) {
    var N = Sopa.N, f = Math.floor(a / N), c = a % N, f2 = Math.floor(b / N), c2 = b % N;
    return '<i class="' + (clase || '') + '" style="left:' + (c * lado + m) + 'px;top:' + (f * lado + m) + 'px;width:' + ((c2 - c + 1) * lado - 2 * m) + 'px;height:' + ((f2 - f + 1) * lado - 2 * m) + 'px;' + estilo + '"></i>';
  }
  function verSopa() {
    var N = Sopa.N;
    document.documentElement.lang = 'es';
    var borde = 0.8 * u, hueco = 4 * u;
    var lado = Math.floor((Math.min(vertical ? W - hueco : H - hueco, vertical ? H - 62 * u : W - 58 * u) - borde) / N);
    var h = '';
    sopa.palabras.forEach(function (w, i) { if (w.vista) h += caja(w.ini, w.fin, lado, lado * 0.09, 'background:' + MARCAS[i]); });
    h += '<i class="trazo" id="trazo" hidden></i>';
    var ini = -1; // la primera letra de la ayuda: blanca, más grande y sobre un círculo rojo que no se apaga
    if (pista) {
      var w = sopa.palabras[pista.i]; ini = w.ini;
      if (pista.nivel > 1) h += caja(w.ini, w.fin, lado, lado * 0.02, '', 'pista');
      h += caja(ini, ini, lado, -lado * 0.1, '', 'letra');
    }
    for (var k = 0; k < N * N; k++) h += '<span' + (k === ini ? ' class="letra"' : '') + ' style="left:' + (k % N) * lado + 'px;top:' + Math.floor(k / N) * lado + 'px;width:' + lado + 'px;height:' + lado + 'px;font-size:' + lado * (k === ini ? 0.92 : 0.66) + 'px">' + sopa.letras[k] + '</span>';
    var lista = sopa.palabras.map(function (w, i) { return '<li' + (w.vista ? ' class="vista" style="background:' + MARCAS[i] + '"' : '') + '>' + w.p + '</li>'; }).join('');
    var total = lado * N + borde, mandos = barra(SALIR + boton('pista', 'luz', 'Ayuda', 'ayudar'), vertical ? '' : 'apilada');
    app.innerHTML = '<div class="pantalla sopa' + (vertical ? ' vert' : '') + '">' + (vertical ? mandos : '') + '<div class="cuadro" id="cuadro" style="width:' + total + 'px;height:' + total + 'px">' + h + '</div>' +
      '<div class="panel">' + (vertical ? '' : mandos) + '<ul class="lista">' + lista + '</ul></div></div>';
    verTrazo();
  }
  function punto(e) { // [columna, fila] con decimales
    var r = document.getElementById('cuadro').getBoundingClientRect(), N = Sopa.N;
    return [(e.clientX - r.left) / r.width * N, (e.clientY - r.top) / r.height * N];
  }
  function casilla(e) {
    var N = Sopa.N, q = punto(e);
    function c(v) { return Math.max(0, Math.min(N - 1, Math.floor(v))); }
    return c(q[1]) * N + c(q[0]);
  }
  /* Deslizar: la marca sale siempre recta aunque el dedo tiemble, y si levanta el dedo a medias puede seguir desde ahí. */
  function recta(a, b) {
    var N = Sopa.N, f = Math.floor(a / N), c = a % N, f2 = Math.floor(b / N), c2 = b % N;
    return Math.abs(c2 - c) >= Math.abs(f2 - f) ? f * N + c2 : f2 * N + c;
  }
  function verTrazo() {
    var e = document.getElementById('trazo');
    if (!e) return;
    e.hidden = !trazo;
    if (!trazo) return;
    var N = Sopa.N, lado = parseFloat(e.nextSibling.style.width), m = lado * 0.05, z = recta(trazo.a, trazo.b), a = Math.min(trazo.a, z), b = Math.max(trazo.a, z);
    e.style.left = (a % N) * lado + m + 'px'; e.style.top = Math.floor(a / N) * lado + m + 'px';
    e.style.width = (b % N - a % N + 1) * lado - 2 * m + 'px'; e.style.height = (Math.floor(b / N) - Math.floor(a / N) + 1) * lado - 2 * m + 'px';
  }
  function empezarTrazo(c, q) {
    var sigue = trazo && trazo.suelto && Date.now() - trazo.suelto < 1200 && Sopa.dist(c, trazo.b) <= 1;
    trazo = { a: sigue ? trazo.a : c, propia: c, b: c, camino: sigue ? trazo.camino.concat([q]) : [q], propio: [q] };
    verTrazo();
    return trazo;
  }
  function acabarTrazo(t) {
    if (encontrar(t.a, t.b, t.camino) || encontrar(t.a, recta(t.a, t.b), t.camino) || encontrar(t.propia, t.b, t.propio) || encontrar(t.propia, recta(t.propia, t.b), t.propio)) return;
    t.suelto = Date.now();
    setTimeout(function () { if (trazo === t) { trazo = null; verTrazo(); } }, 1200);
  }
  function seguirTrazo(t, e) {
    var q = punto(e), p = t.camino[t.camino.length - 1];
    if (Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) > 0.3) { t.camino.push(q); t.propio.push(q); } // parado no cuenta
    t.b = casilla(e);
  }
  function encontrar(a, b, camino) {
    var i = Sopa.acierto(sopa, a, b, camino);
    if (i < 0) return false;
    sopa.palabras[i].vista = true; trazo = null;
    if (pista && pista.i === i) pista = null;
    guardar('sopa-' + sopa.lengua, sopa); verSopa();
    if (sopa.palabras.every(function (w) { return w.vista; })) setTimeout(felicitar, 900);
    return true;
  }
  function felicitar() {
    if (pantalla !== 'sopa' || !sopa.palabras.every(function (w) { return w.vista; })) return;
    avisar('¡Muy bien!<br>Las has encontrado todas.', boton('nueva', 'mas', 'Siguiente', 'si'));
  }
  function darPista() { // 1.ª vez: marca la primera letra · 2.ª vez: rodea la palabra entera
    if (pista) pista.nivel = 2;
    else for (var i = 0; i < sopa.palabras.length; i++) if (!sopa.palabras[i].vista) { pista = { i: i, nivel: 1 }; break; }
    trazo = null; verSopa();
  }

  /* ---------- Colorear ---------- */
  function pintados(i) { return leer('dibujo-' + DIBUJOS[i].id, []); }
  function verColor() {
    document.documentElement.lang = 'es';
    var lado = Math.floor(Math.min(vertical ? W - 4 * u : H - 4 * u, vertical ? H - 62 * u : W - 58 * u));
    var dibujos = boton('elegir', 'cuadro', 'Dibujos'), otros = boton('deshacer', 'atras', 'Deshacer') + boton('borrar', 'borrar', 'BORRAR TODO', 'todo');
    app.innerHTML = '<div class="pantalla color' + (vertical ? ' vert' : '') + '">' + (vertical ? barra(dibujos + otros, 'apilada') : '') + '<div class="lienzo" id="lienzo" style="width:' + lado + 'px;height:' + lado + 'px">' + dibujoSVG(DIBUJOS[dib], pintados(dib)) + '</div>' +
      '<div class="panel">' + (vertical ? '' : barra(dibujos) + barra(otros)) +
      '<div class="colores">' + COLORES.map(function (c, i) { return '<button data-a="tinta" data-i="' + i + '" aria-label="color ' + (i + 1) + '" style="background:' + c + '"' + (i === tinta ? ' class="elegido"' : '') + '></button>'; }).join('') + '</div></div></div>';
  }
  function hueco(x, y) {
    var e = document.elementFromPoint(x, y), h = e && e.getAttribute && e.getAttribute('data-h');
    return h === null || h === undefined || h === '' || !document.getElementById('lienzo').contains(e) ? -1 : +h;
  }
  function tocarDibujo(e) {
    var h = hueco(e.clientX, e.clientY);
    if (h < 1) { // en el fondo o fuera: si hay un hueco pegado al dedo, seguramente quería ese
      for (var k = 0; k < 8; k++) {
        var v = hueco(e.clientX + 2 * u * Math.cos(k * Math.PI / 4), e.clientY + 2 * u * Math.sin(k * Math.PI / 4));
        if (v > 0) { h = v; break; }
      }
    }
    if (h < 0) return;
    var c = pintados(dib), antes = c[h] || null;
    if ((antes || '#FFFFFF') === COLORES[tinta]) return;
    pasos.push([h, antes]); poner(h, COLORES[tinta]);
  }
  function poner(h, color) {
    var c = pintados(dib); c[h] = color; guardar('dibujo-' + DIBUJOS[dib].id, c);
    document.querySelector('#lienzo [data-h="' + h + '"]').setAttribute('fill', color || '#FFFFFF');
  }
  /* Rejilla de miniaturas, para elegir dibujo o foto */
  function rejilla(cabecera, minis, col, fil) {
    var lado = Math.floor(Math.min((W - 4 * u) / col, (H - (vertical ? 27 : 22) * u) / fil) - 2 * u);
    app.innerHTML = '<div class="pantalla elegir' + (vertical ? ' vert' : '') + '">' + barra(cabecera) + '<div class="rejilla">' + minis.map(function (m) {
      return '<button class="mini" data-a="' + m.a + '" data-i="' + m.i + '" aria-label="' + m.nombre + '" style="width:' + lado + 'px;height:' + lado + 'px;margin:0 ' + Math.max(0, ((W - 4 * u) / col - lado) / 2 - 1) + 'px">' + m.html + '</button>';
    }).join('') + '</div></div>';
  }
  var hoja = 0; // página de 12 dibujos
  function verElegir() {
    rejilla(SALIR + boton('hoja', 'mas', 'Más dibujos', 'ayudar'), DIBUJOS.map(function (d, i) { return { a: 'dibujo', i: i, nombre: d.id, html: dibujoSVG(d, pintados(i)) }; }).slice(hoja * 12, hoja * 12 + 12), vertical ? 3 : 4, vertical ? 4 : 3);
  }

  /* ---------- Dominó: toca una ficha y se coloca sola; si cabe en los dos lados, toca dónde ---------- */
  var dom = null, cogida = -1, relojD = 0, topeD = 0, noticia = '';
  var PUNTOS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  function fichaSVG(x, y, v, a, b, clase) { // centro (x, y); v: de pie; a: arriba o izquierda. Mide 2 x 1
    var w = v ? 1 : 2, h = v ? 2 : 1, g = 0.035;
    var s = '<g class="ficha ' + (clase || '') + '"><rect x="' + (x - w / 2 + g) + '" y="' + (y - h / 2 + g) + '" width="' + (w - 2 * g) + '" height="' + (h - 2 * g) + '" rx=".16"/>';
    s += v ? '<path d="M' + (x - 0.36) + ' ' + y + 'h.72"/>' : '<path d="M' + x + ' ' + (y - 0.36) + 'v.72"/>';
    [a, b].forEach(function (n, m) {
      var ox = v ? x - 0.5 : x - 1 + m, oy = v ? y - 1 + m : y - 0.5;
      PUNTOS[n].forEach(function (p) {
        var i = 0.24 + (p % 3) * 0.26, j = 0.24 + Math.floor(p / 3) * 0.26;
        s += '<circle cx="' + (ox + (v ? i : j)) + '" cy="' + (oy + (v ? j : i)) + '" r=".095"/>';
      });
    });
    return s + '</g>';
  }
  function abrirDomino() {
    dom = leer('domino', null);
    if (!dom || !dom.manos || dom.fin) dominoNuevo(0);
    cogida = -1; noticia = ''; entrar('domino'); seguirDomino();
  }
  function dominoNuevo(empieza) { dom = Domino.nueva(empieza); cogida = -1; topeD = 0; noticia = ''; guardar('domino', dom); }
  function verDomino() {
    document.documentElement.lang = 'es';
    var turno = volando ? 1 - dom.turno : dom.turno; // mientras la ficha viaja, sigue siendo el turno de quien la ha puesto
    var mio = turno === 0 && !dom.fin && !volando, puedo = Domino.puede(dom, 0), accion = '';
    var m = dom.fin || (volando && turno === 0) ? '' : !mio ? noticia || 'Juega la máquina…' : cogida >= 0 ? 'Toca dónde la pones.' : puedo ? noticia + 'Te toca.' : noticia + (dom.pozo.length ? 'No tienes. Roba una.' : 'No puedes. Pasa.');
    if (mio && !puedo) accion = dom.pozo.length ? boton('robar', 'mas', 'Robar', 'si') : boton('pasar', 'mas', 'Pasar', 'si');
    // las de la máquina, boca abajo: separadas mientras quepan y, si roba muchas, unas sobre otras
    var k = dom.manos[1].length, sitio = (vertical ? W : W - 39 * u) - 40 * u, paso = Math.min(8.6 * u, k > 1 ? (sitio - 8 * u) / (k - 1) : 0);
    var rival = '<span class="monton">' + dom.manos[1].map(function (x, i) { return '<i style="margin-left:' + (i ? paso - 8 * u : 0) + 'px"></i>'; }).join('') + '</span><b>' + k + (k === 1 ? ' ficha' : ' fichas') + '</b>';
    var mensaje = '<div class="mensaje">' + m + '</div>', centro = '<div class="rival' + (!dom.fin && turno === 0 ? ' espera' : '') + '">' + rival + '</div>' + (vertical ? mensaje : '') + '<div class="mesa" id="mesa"></div><div class="mano' + (!dom.fin && turno === 1 ? ' espera' : '') + '" id="mano"></div>';
    app.innerHTML = '<div class="pantalla domino' + (vertical ? ' vert' : '') + '">' + (vertical ? barra(SALIR + (accion || '<span class="b vacio"></span>')) : '') + '<div class="juegoD">' + centro + '</div>' +
      (vertical ? '' : '<div class="panel">' + barra(SALIR, 'apilada') + barra(accion || '<span class="b vacio"></span>', 'apilada') + mensaje + '</div>') + '</div>';
    // la mano: fichas de pie, lo más grandes que quepan
    var e = document.getElementById('mano'), n = dom.manos[0].length, w = 0;
    for (var f = 1; f <= 3; f++) w = Math.max(w, Math.min(e.clientWidth / Math.ceil(n / f) - 1.2 * u, (e.clientHeight / f - 1.2 * u) / 2, 13 * u));
    e.innerHTML = dom.manos[0].map(function (x, i) {
      var vale = mio && Domino.lados(dom, x).length;
      return '<button data-a="ficha" data-i="' + i + '" aria-label="' + x[0] + ' ' + x[1] + '" class="' + (i === cogida ? ' cogida' : '') + '" style="width:' + w + 'px;height:' + 2 * w + 'px"><svg viewBox="0 0 1 2">' + fichaSVG(0.5, 1, true, x[0], x[1]) + (mio && !vale ? '<path class="tacha" d="M.14 .2.860 1.800M.860 .2.140 1.800"/>' : '') + '</svg></button>';
    }).join('');
    // la mesa
    if (!dom.mesa.length) return;
    var mesa = dom.mesa, primera = dom.primera, extra = 0;
    e = document.getElementById('mesa');
    if (cogida >= 0) { // huecos donde cabe la ficha elegida
      var g = dom.manos[0][cogida], iz = mesa[0][0], de = mesa[mesa.length - 1][1];
      mesa = [g[1] === iz ? g : [g[1], g[0]]].concat(mesa, [g[0] === de ? g : [g[1], g[0]]]); primera++; extra = 1;
    }
    var c = Domino.encajar(mesa, primera, e.clientWidth, e.clientHeight, 9 * u, topeD), l = c.lim, k = c.lado;
    if (!extra) topeD = c.tope;
    var an = l.x1 - l.x0 + 0.4, al = l.y1 - l.y0 + 0.4;
    e.innerHTML = '<svg viewBox="' + (l.x0 - 0.2) + ' ' + (l.y0 - 0.2) + ' ' + an + ' ' + al + '" style="width:' + an * k + 'px;height:' + al * k + 'px">' + c.fichas.map(function (p, i) {
      return fichaSVG(p.x, p.y, p.v, p.a, p.b, extra && (i === 0 || i === mesa.length - 1) ? 'hueco' : i - extra === dom.ultima ? 'ultima' : '');
    }).join('') + '</svg>';
  }
  /* Sonido de ficha contra la madera, hecho al momento: no hay archivos que descargar */
  var audio = null;
  function clac(fuerte) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      var t = audio.currentTime, n = audio.createBufferSource(), m = audio.createBuffer(1, audio.sampleRate * 0.05, audio.sampleRate), d = m.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
      var g = audio.createGain(); g.gain.value = fuerte ? 0.7 : 0.25; n.buffer = m; n.connect(g); g.connect(audio.destination); n.start(t);
      [[620, 0.09], [1450, 0.045]].forEach(function (k) {
        var o = audio.createOscillator(), v = audio.createGain();
        o.frequency.setValueAtTime(k[0], t); o.frequency.exponentialRampToValueAtTime(k[0] * 0.7, t + k[1]);
        v.gain.setValueAtTime(fuerte ? 0.5 : 0.2, t); v.gain.exponentialRampToValueAtTime(0.001, t + k[1]);
        o.connect(v); v.connect(audio.destination); o.start(t); o.stop(t + k[1]);
      });
    } catch (e) { /* sin sonido se juega igual */ }
  }
  /* La ficha viaja despacio desde donde estaba hasta su sitio, suena al llegar y se queda latiendo */
  var volando = false, VUELO = 1900;
  function volar(desde, luego) {
    var s = document.querySelector('#mesa .ultima'), mesa = document.getElementById('mesa');
    if (!s) { volando = false; verDomino(); luego(); return; }
    var r = s.getBoundingClientRect(), c = document.createElement('div');
    var p = Domino.encajar(dom.mesa, dom.primera, mesa.clientWidth, mesa.clientHeight, 9 * u, topeD).fichas[dom.ultima];
    c.className = 'vuelo'; c.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    c.innerHTML = '<svg viewBox="' + (p.v ? '0 0 1 2' : '0 0 2 1') + '">' + fichaSVG(p.v ? 0.5 : 1, p.v ? 1 : 0.5, p.v, p.a, p.b, 'ultima') + '</svg>';
    var giro = p.v ? 0 : -90, grande = desde.height / Math.max(r.width, r.height);
    c.style.transform = 'translate(' + (desde.left + desde.width / 2 - r.left - r.width / 2) + 'px,' + (desde.top + desde.height / 2 - r.top - r.height / 2) + 'px) rotate(' + giro + 'deg) scale(' + grande + ')';
    s.style.opacity = 0; app.appendChild(c);
    c.getBoundingClientRect(); // para que arranque desde ahí
    c.style.transition = 'transform ' + VUELO + 'ms cubic-bezier(.4,0,.3,1)'; c.style.transform = 'none';
    function llega() { // al acabar de verdad el movimiento: en una tablet lenta puede arrancar tarde
      clearTimeout(relojD); c.removeEventListener('transitionend', llega);
      if (pantalla !== 'domino' || !volando) return;
      volando = false; clac(true); verDomino(); // ahora sí cambia el turno a la vista
      document.querySelector('#mesa .ultima').setAttribute('class', 'ficha ultima cae'); luego();
    }
    c.addEventListener('transitionend', llega);
    relojD = setTimeout(llega, VUELO + 1500); // por si no avisa
  }
  function seguirDomino(desde) { // después de cada jugada; desde: de dónde sale la ficha recién puesta
    guardar('domino', dom); clearTimeout(relojD); volando = !!desde; verDomino();
    if (desde) volar(desde, turnoDomino); else turnoDomino();
  }
  function turnoDomino() {
    if (dom.fin) relojD = setTimeout(finDomino, 2200);
    else if (dom.turno === 1) relojD = setTimeout(function () {
      var m = document.querySelector('.monton i:last-child'), r = m && m.getBoundingClientRect(), que = Domino.maquina(dom);
      noticia = que === 'roba' ? 'La máquina roba.' : que === 'pasa' ? 'La máquina pasa. ' : '';
      if (que === 'roba') clac(false);
      seguirDomino(que === 'pone' ? r : null);
    }, 2200);
  }
  function finDomino() {
    avisar((dom.cerrado ? 'Nadie puede seguir.<br>' : dom.fin === 'gana' ? '¡Muy bien!<br>' : '') + { gana: 'Has ganado.', pierde: 'Ha ganado la máquina.', empate: 'Empate.' }[dom.fin], boton('otroDomino', 'mas', 'Siguiente', 'si'));
  }
  function tocarFicha(b) {
    var i = +b.getAttribute('data-i');
    if (dom.fin || dom.turno !== 0 || volando) return;
    var l = Domino.lados(dom, dom.manos[0][i]);
    if (!l.length) return;
    if (l.length === 1) ponerFicha(i, l[0]);
    else { cogida = i; verDomino(); }
  }
  function ponerFicha(i, lado) {
    var r = document.querySelector('#mano [data-i="' + i + '"]').getBoundingClientRect(); // antes de repintar
    Domino.poner(dom, 0, i, lado); cogida = -1; noticia = ''; seguirDomino(r);
  }
  function tocarMesa(e) { // vale tocar en cualquier parte: elige el hueco más cercano
    var q = [].map.call(document.querySelectorAll('#mesa .hueco'), function (h) {
      var r = h.getBoundingClientRect(), x = e.clientX - (r.left + r.right) / 2, y = e.clientY - (r.top + r.bottom) / 2;
      return x * x + y * y;
    });
    if (cogida >= 0 && q.length === 2) ponerFicha(cogida, q[0] < q[1] ? 'i' : 'd');
  }

  /* ---------- Fotos de la familia ---------- */
  var familia = leer('familia', null), vistas = leer('fotos-vistas', []), cual = 0, urlFoto = '', mirando = '', tecleado = '', estadoCodigo = '';
  function nuevas() { return Fotos.lista().filter(function (id) { return vistas.indexOf(id) < 0; }).length; }
  function botonFotos() { // solo sale en la tablet que tiene puesto el código de la familia
    if (!familia) return '';
    var n = nuevas();
    return '<button class="juego" style="background:#FFDCD2" data-a="fotos"><div class="dib"><svg viewBox="0 0 30 20"><rect x="4" y="1" width="22" height="18" rx="2" fill="#fff" stroke="#1F2430" stroke-width=".8"/><path fill="#E53935" d="M15 15.500C6.500 10 9 4.500 12.400 5c1.500.2 2.300 1.300 2.600 2.200.3-.9 1.100-2 2.600-2.200C21 4.500 23.500 10 15 15.500z"/></svg></div><div><b>Fotos</b><span>' +
      (n ? '<em>' + n + (n > 1 ? ' nuevas' : ' nueva') + '</em>' : 'de la familia') + '</span></div></button>';
  }
  /* Galería: ocho por página, las más nuevas primero */
  var hojaF = 0, POR_HOJA = 8, urlsMini = [];
  function abrirFotos() { hojaF = 0; traerFotos(); entrar('galeria'); }
  function verGaleria() {
    document.documentElement.lang = 'es';
    var todas = Fotos.lista(), hojas = Math.max(1, Math.ceil(todas.length / POR_HOJA));
    hojaF = hojaF % hojas;
    var ids = todas.slice(hojaF * POR_HOJA, (hojaF + 1) * POR_HOJA);
    urlsMini.forEach(function (x) { URL.revokeObjectURL(x); }); urlsMini = [];
    rejilla(SALIR + (hojas > 1 ? boton('hojaFotos', 'mas', 'Más fotos', 'ayudar') : ''), ids.map(function (id, i) {
      return { a: 'foto', i: hojaF * POR_HOJA + i, nombre: 'foto ' + (i + 1), html: vistas.indexOf(id) < 0 ? '<em>Nueva</em>' : '' };
    }), vertical ? 2 : 4, vertical ? 4 : 2);
    var r = document.querySelector('.rejilla'); r.classList.add('galeria');
    if (!ids.length) r.innerHTML = '<p>Todavía no hay fotos.</p>';
    ids.forEach(function (id, i) {
      var b = r.children[i];
      Fotos.mini(id).then(function (f) {
        if (!f || !document.body.contains(b)) return;
        var im = document.createElement('img'), x = URL.createObjectURL(f.mini); urlsMini.push(x);
        im.src = x; im.alt = ''; im.draggable = false; b.insertBefore(im, b.firstChild);
        b.setAttribute('aria-label', 'De ' + f.de);
        if (corazones[id]) b.insertAdjacentHTML('beforeend', '<svg class="gusta" viewBox="0 0 24 24">' + CORAZON + '</svg>');
        if (f.video) b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11"/><path d="M9.500 7l8 5-8 5z"/></svg>');
      }).catch(function () {});
    });
  }
  /* Corazón. Lo visto y lo que gusta se apunta aquí y se manda a la familia en cuanto haya internet. */
  var corazones = leer('corazones', {}), porContar = leer('por-contar', null), relojC = 0, contando = false;
  if (!porContar) { porContar = {}; vistas.forEach(function (id) { porContar[id] = 1; }); } // las que vio antes de existir esto
  function apuntar(id) {
    porContar[id] = (porContar[id] || 0) + 1; guardar('por-contar', porContar);
    clearTimeout(relojC); relojC = setTimeout(contarEstados, 1500);
  }
  function contarEstados() {
    var id = Object.keys(porContar)[0], n = porContar[id];
    if (!id || !familia || contando) return;
    contando = true;
    Fotos.contar(id, !!corazones[id], familia).then(function () {
      contando = false;
      if (porContar[id] === n) { delete porContar[id]; guardar('por-contar', porContar); } // si ha cambiado de idea mientras, se vuelve a mandar
      contarEstados();
    }, function () { contando = false; });
  }
  var CORAZON = '<path d="M12 21C3 14.500 1.500 10 3 6.500 4.800 2.500 10 2.800 12 7c2-4.200 7.200-4.500 9-.5C22.500 10 21 14.500 12 21z"/>';
  function botonCorazon(id) {
    var si = corazones[id];
    return '<button class="corazon' + (si ? ' puesto' : '') + '" data-a="corazon" aria-label="' + (si ? 'Te gusta' : 'Me gusta') + '"><svg viewBox="1 2.500 22 20">' + CORAZON + '</svg></button>';
  }
  function darCorazon(b) {
    var id = mirando; if (!id) return;
    if (!corazones[id]) { // una vez puesto no se puede quitar: si lo vuelve a tocar, solo late otra vez
      corazones[id] = 1; guardar('corazones', corazones); apuntar(id);
      b.insertAdjacentHTML('afterend', botonCorazon(id)); b.parentNode.removeChild(b);
    }
    sordoHasta = Date.now() + 1000;
    var m = document.getElementById('marco'), viejo = m.querySelector('.latido'); if (viejo) m.removeChild(viejo);
    m.insertAdjacentHTML('beforeend', '<svg class="latido" viewBox="0 0 24 24">' + CORAZON + '</svg>');
  }
  function flechas() { // si no hay más hacia un lado queda el hueco: el otro botón no cambia de sitio
    document.querySelector('.antes').style.visibility = cual > 0 ? '' : 'hidden';
    document.querySelector('.otra').style.visibility = cual < Fotos.lista().length - 1 ? '' : 'hidden';
  }
  function verFotos() {
    document.documentElement.lang = 'es';
    var ids = Fotos.lista(), id = ids[cual = Math.max(0, Math.min(cual, ids.length - 1))];
    var todas = boton('galeria', 'cuadro', 'Todas'), corazon = id ? botonCorazon(id) : '';
    var pasar = boton('fotoAntes', 'menos', 'Anterior', 'antes') + '<button class="b otra" data-a="fotoOtra">Siguiente<svg viewBox="0 0 24 24">' + ICO.mas + '</svg></button>';
    app.innerHTML = '<div class="pantalla fotos' + (vertical ? ' vert' : '') + '">' + (vertical ? '<div class="arriba">' + todas + corazon + '</div>' + barra(pasar) : '<div class="arriba">' + todas + pasar + corazon + '</div>') +
      '<div class="marco" id="marco">' + (id ? '' : '<p>Todavía no hay fotos.</p>') + '</div><div class="pie" id="pie"></div></div>';
    flechas();
    if (video) { video.pause(); video = null; }
    mirando = '';
    if (!id) return;
    Fotos.una(id).then(function (f) {
      if (pantalla !== 'fotos' || Fotos.lista()[cual] !== id || !f) return;
      mirando = id;
      if (urlFoto) URL.revokeObjectURL(urlFoto);
      urlFoto = URL.createObjectURL(f.foto);
      var i = document.createElement('img'), m = document.getElementById('marco'), b = document.createElement('b'), t = document.createElement('span'), pie = document.getElementById('pie');
      i.src = urlFoto; i.alt = ''; i.draggable = false; m.textContent = ''; m.appendChild(i);
      if (f.video) ponerVideo(m, f.video);
      b.textContent = 'De ' + f.de; t.textContent = f.texto || ''; // textContent: lo escribe otra persona
      pie.textContent = ''; pie.appendChild(b); pie.appendChild(t);
      if (vistas.indexOf(id) < 0) {
        vistas = vistas.filter(function (v) { return Fotos.lista().indexOf(v) >= 0; }).concat(id);
        guardar('fotos-vistas', vistas); apuntar(id);
      }
    }).catch(function () {});
  }
  /* Vídeos: se ve la portada con un botón enorme encima; al tocar en cualquier parte se reproduce o se para */
  var video = null, urlVideo = '';
  function ponerVideo(m, blob) {
    if (urlVideo) URL.revokeObjectURL(urlVideo);
    urlVideo = URL.createObjectURL(blob);
    var v = video = document.createElement('video');
    v.poster = urlFoto; v.preload = 'none'; v.setAttribute('playsinline', ''); v.hidden = true;
    m.setAttribute('data-a', 'video');
    m.appendChild(v);
    m.insertAdjacentHTML('beforeend', '<div class="ver" id="ver"><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg><span>Ver vídeo</span></div>');
    v.onended = function () { pararVideo('Ver otra vez'); };
    v.onerror = function () { if (video === v) pararVideo('Ver vídeo'); };
  }
  function pararVideo(t) {
    if (!video) return;
    video.pause(); video.hidden = true; video.puesto = false;
    var b = document.getElementById('ver'); if (b) { b.hidden = false; b.lastChild.textContent = t; }
  }
  function tocarVideo() {
    if (!video) return;
    if (video.puesto) { pararVideo('Ver vídeo'); return; }
    sordoHasta = Date.now() + 1200; // un segundo toque del temblor no lo para
    video.puesto = true; video.hidden = false; video.src = urlVideo; // desde el principio
    document.getElementById('ver').hidden = true;
    var v = video, p = v.play();
    if (p && p.catch) p.catch(function () { if (video === v && v.puesto) pararVideo('Ver vídeo'); });
  }
  function pasarFoto(n) { cual += n; sordoHasta = Date.now() + 450; verFotos(); }
  var ultimaVez = 0;
  function traerFotos() {
    if (Date.now() - ultimaVez < 20000) return;
    if (familia && navigator.onLine !== false && !document.hidden) { ultimaVez = Date.now(); Fotos.traer(familia).then(contarEstados).catch(function () { /* sin internet: ya vendrán */ }); }
  }
  function fotosCambiadas() { // nunca se le cambia la foto que está mirando ni el botón que está pulsando
    if (Object.keys(dedos).length) { setTimeout(fotosCambiadas, 1000); return; }
    if (pantalla === 'inicio') verInicio();
    else if (pantalla === 'galeria') verGaleria();
    else if (pantalla === 'fotos') {
      if (!document.querySelector('#marco img')) { verFotos(); return; }
      var i = Fotos.lista().indexOf(mirando); if (i >= 0) cual = i;
      flechas();
    }
  }
  Fotos.alCambiar(fotosCambiadas);
  /* Ajustes de la familia: se mantiene pulsada la esquina de «versión» en el inicio (cuatro segundos si el código ya está puesto).
     Tablet: lo pone la app de Android (android/), que puede dejar sin internet a las demás apps. */
  var nativa = window.Tablet || null, actualizando = '';
  function verAjustes() {
    var puesto = nativa && nativa.soloEsta();
    app.innerHTML = '<div class="pantalla codigo ajustes' + (vertical ? ' vert' : '') + '">' + barra(SALIR) + '<b>Para la familia</b><div><p>Internet solo para esta app:<br><strong>' + (!nativa ? 'hay que instalar la app nueva' : puesto ? 'SÍ' : 'NO') + '</strong></p>' +
      (nativa ? '<div class="fila">' + (puesto ? boton('internet', '', 'Dar internet a todas') : boton('internet', '', 'Solo esta app', 'si')) + '</div>' : '') + '</div>' +
      '<div class="fila">' + boton('ponerCodigo', '', familia ? 'Cambiar el código' : 'Poner el código', familia ? '' : 'si') + '</div>' + verActualizar() + '</div>';
  }
  function verActualizar() {
    if (!nativa || !nativa.version) return '';
    return nativa.version() === VERSION_APP ? '<div class="estado">App al día (' + VERSION_APP + ')</div>' : '<div class="fila">' + boton('actualizar', '', actualizando || 'Actualizar la app', 'si') + '</div>';
  }
  window.alActualizar = function (t) { actualizando = t; if (pantalla === 'ajustes') verAjustes(); };
  window.alCambiarTablet = function () { if (pantalla === 'ajustes') verAjustes(); };
  function verCodigo() {
    var t = Cifrado.LETRAS.split('').map(function (c) { return '<button data-a="letra" data-i="' + c + '">' + c + '</button>'; }).join('');
    var huecos = (tecleado + '················').slice(0, Cifrado.LARGO).replace(/(.{4})(?=.)/g, '$1 ');
    app.innerHTML = '<div class="pantalla codigo' + (vertical ? ' vert' : '') + '">' + barra(SALIR + boton('quitarLetra', 'atras', 'Borrar')) + '<b>Código de la familia</b><div class="tecleado">' + huecos + '</div><div class="estado">' + estadoCodigo + '</div><div class="teclas">' + t + '</div>' +
      '</div>';
  }
  function letra(b) {
    if (tecleado.length >= Cifrado.LARGO) return;
    tecleado += b.getAttribute('data-i'); estadoCodigo = '';
    if (tecleado.length === Cifrado.LARGO) {
      estadoCodigo = 'Comprobando…';
      var c;
      Cifrado.abrir(tecleado).then(function (r) { c = r; return Fotos.traer(c); }).then(function () {
        familia = c; guardar('familia', c); tecleado = ''; estadoCodigo = '';
        if (pantalla === 'codigo') history.back();
      }, function (e) {
        estadoCodigo = e.estado === 401 ? 'Ese código no es correcto.' : 'No hay conexión. Borra una letra y ponla otra vez.';
        if (pantalla === 'codigo') verCodigo();
      });
    }
    verCodigo();
  }

  /* ---------- Avisos ---------- */
  function avisar(texto, botones) {
    aviso.innerHTML = '<div class="caja"><p>' + texto + '</p><div class="fila">' + botones + '</div></div>';
    aviso.hidden = false; sordoHasta = Date.now() + 450;
  }
  function cerrarAviso() { aviso.hidden = true; aviso.innerHTML = ''; }

  /* ---------- Acciones de los botones ---------- */
  var HACER = {
    es: function () { abrirSopa('es'); },
    fr: function () { abrirSopa('fr'); },
    color: function () { hoja = 0; entrar('elegir'); },
    inicio: function () { history.back(); },
    pista: darPista,
    nueva: function () { sopaNueva(sopa.lengua); ir('sopa'); },
    cerrar: function () { cerrarAviso(); sordoHasta = Date.now() + 300; },
    elegir: function () { ir('elegir'); },
    hoja: function () { hoja = (hoja + 1) % Math.ceil(DIBUJOS.length / 12); ir('elegir'); },
    fotos: abrirFotos,
    video: tocarVideo,
    corazon: darCorazon,
    galeria: function () { hojaF = Math.floor(cual / POR_HOJA); ir('galeria'); },
    hojaFotos: function () { hojaF++; ir('galeria'); },
    foto: function (b) { cual = +b.getAttribute('data-i'); ir('fotos'); },
    fotoAntes: function () { pasarFoto(-1); },
    fotoOtra: function () { pasarFoto(1); },
    internet: function () { nativa.ponerSoloEsta(!nativa.soloEsta()); },
    actualizar: function () { nativa.actualizar(); },
    ponerCodigo: function () { tecleado = estadoCodigo = ''; ir('codigo'); },
    letra: letra,
    quitarLetra: function () { tecleado = tecleado.slice(0, -1); estadoCodigo = ''; verCodigo(); },
    domino: abrirDomino,
    ficha: tocarFicha,
    robar: function () { if (volando) return; clac(false); Domino.robar(dom, 0); noticia = ''; sordoHasta = Date.now() + 450; seguirDomino(); },
    pasar: function () { if (volando) return; dom.turno = 1; noticia = ''; seguirDomino(); },
    otroDomino: function () { dominoNuevo(1 - dom.empieza); ir('domino'); seguirDomino(); },
    dibujo: function (b) { dib = +b.getAttribute('data-i'); pasos = []; ir('color'); },
    tinta: function (b) {
      tinta = +b.getAttribute('data-i');
      var a = document.querySelector('.colores .elegido'); if (a) a.classList.remove('elegido');
      b.classList.add('elegido');
    },
    deshacer: function () { var p = pasos.pop(); if (p) poner(p[0], p[1]); },
    borrar: function () { avisar('¿Borrar todos los colores?', boton('vaciar', '', 'Sí') + boton('cerrar', '', 'No')); },
    vaciar: function () { guardar('dibujo-' + DIBUJOS[dib].id, []); pasos = []; ir('color'); }
  };
  // El botón «atrás» de la tablet vuelve al inicio en vez de cerrar la app
  function entrar(p) { history.pushState({ juego: 1 }, ''); ir(p); }
  window.addEventListener('popstate', function () { ir('inicio'); traerFotos(); });

  /* ---------- Toques ---------- */
  var dedos = {};
  /* La foto también se pasa deslizando. Apoyar o temblar no basta: hay que arrastrar un buen trozo. */
  function arrastrar(e, d) {
    var x = e.clientX - d.x, m = document.getElementById('marco');
    if (pantalla !== 'fotos' || !m) return;
    if (!d.va && Math.abs(x) > 4 * u && Math.abs(x) > Math.abs(e.clientY - d.y)) { d.va = true; if (d.b) d.b.classList.remove('pulsado'); }
    if (d.va) m.style.transform = 'translateX(' + (hayFoto(x) ? x : x / 5) + 'px)'; // en la última se resiste
  }
  function hayFoto(x) { return x > 0 ? cual > 0 : cual < Fotos.lista().length - 1; }
  function soltarFoto(e, d) {
    var x = e.clientX - d.x, m = document.getElementById('marco');
    if (pantalla !== 'fotos' || !m) return;
    if (Math.abs(x) > 14 * u && hayFoto(x) && Date.now() >= sordoHasta) pasarFoto(x > 0 ? -1 : 1); else m.style.transform = '';
  }
  function cerca(e, el) {
    var r = el.getBoundingClientRect(), m = 5 * u;
    return e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m;
  }
  var relojV = 0;
  function enVersion(e) { // vale toda la esquina, que las letras son pequeñas
    var r = document.getElementById('version').getBoundingClientRect();
    return e.clientX > r.left - 25 * u && e.clientY > r.top - 12 * u;
  }
  document.addEventListener('pointerdown', function (e) {
    despierta();
    clearTimeout(relojV);
    if (pantalla === 'inicio' && enVersion(e)) relojV = setTimeout(function () {
      if (pantalla !== 'inicio') return;
      dedos = {}; entrar('ajustes'); // al soltar ya no abre el juego de debajo
    }, familia ? 4000 : 1500);
    if (Date.now() < sordoHasta || e.button > 0) return;
    var b = e.target.closest('[data-a]');
    if (b) { b.classList.add('pulsado'); dedos[e.pointerId] = { b: b, foto: b.id === 'marco', x: e.clientX, y: e.clientY }; return; }
    if (!aviso.hidden) return;
    if (pantalla === 'sopa' && e.target.closest('#cuadro')) dedos[e.pointerId] = { trazo: empezarTrazo(casilla(e), punto(e)) };
    if (pantalla === 'fotos' && e.target.closest('#marco')) dedos[e.pointerId] = { foto: true, x: e.clientX, y: e.clientY };
    if (pantalla === 'domino' && e.target.closest('#mesa')) tocarMesa(e);
    if (pantalla === 'color' && e.target.closest('#lienzo')) tocarDibujo(e);
  });
  document.addEventListener('pointermove', function (e) {
    var d = dedos[e.pointerId];
    if (d && d.foto) arrastrar(e, d);
    if (!d || !d.trazo || pantalla !== 'sopa' || !aviso.hidden) return;
    var antes = d.trazo.b;
    seguirTrazo(d.trazo, e);
    if (d.trazo.b !== antes) { trazo = d.trazo; verTrazo(); }
  });
  function soltarTrazo(e, d) {
    if (pantalla !== 'sopa' || !aviso.hidden) return;
    seguirTrazo(d.trazo, e); acabarTrazo(d.trazo);
  }
  document.addEventListener('pointerup', function (e) {
    clearTimeout(relojV);
    var d = dedos[e.pointerId]; delete dedos[e.pointerId];
    if (!d) return;
    if (d.foto && (d.va || !d.b)) { soltarFoto(e, d); return; }
    if (d.b) {
      d.b.classList.remove('pulsado');
      if (document.body.contains(d.b) && Date.now() >= sordoHasta && cerca(e, d.b)) HACER[d.b.getAttribute('data-a')](d.b);
    } else soltarTrazo(e, d);
  });
  // Quita la barra de la dirección pasando a pantalla completa. El navegador solo lo permite en 'touchend' (en 'pointerup'
  // aún no), y se escucha en lo tocado, no en document, porque el botón puede haber desaparecido ya al cambiar de pantalla.
  // Si se sale sin querer, vuelve con el siguiente toque.
  function pantallaCompleta(e) {
    e.currentTarget.removeEventListener('touchend', pantallaCompleta);
    var d = document.documentElement;
    if (document.fullscreenElement || !d.requestFullscreen) return;
    var p = d.requestFullscreen({ navigationUI: 'hide' });
    if (p && p.catch) p.catch(function () { /* no se puede: se juega igual */ });
  }
  document.addEventListener('touchstart', function (e) { e.target.addEventListener('touchend', pantallaCompleta); }, { passive: true });
  document.addEventListener('pointercancel', function (e) {
    clearTimeout(relojV);
    var d = dedos[e.pointerId]; delete dedos[e.pointerId];
    if (d && d.foto) { var m = document.getElementById('marco'); if (m) m.style.transform = ''; }
    if (d && d.b) d.b.classList.remove('pulsado');
    else if (d && d.trazo) acabarTrazo(d.trazo);
  });
  document.addEventListener('click', function (e) { // teclado o lector de pantalla
    var b = e.detail === 0 && e.target.closest('[data-a]');
    if (b) HACER[b.getAttribute('data-a')](b);
  });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { e.preventDefault(); });
  window.addEventListener('resize', function () { dedos = {}; pintar(); });

  /* ---------- Que no se apague la pantalla mientras juega (hasta 10 min sin tocar) ---------- */
  var cerrojo = null, reloj = 0, pidiendo = false;
  function despierta() {
    clearTimeout(reloj);
    reloj = setTimeout(function () { if (cerrojo) { cerrojo.release(); cerrojo = null; } }, 600000);
    if (cerrojo || pidiendo || !navigator.wakeLock || document.hidden) return;
    pidiendo = true;
    navigator.wakeLock.request('screen').then(function (c) {
      pidiendo = false; cerrojo = c; c.addEventListener('release', function () { if (cerrojo === c) cerrojo = null; });
    }, function () { pidiendo = false; });
  }

  /* ---------- Sin internet y actualizaciones ---------- */
  if ('serviceWorker' in navigator) {
    var habia = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!habia) { habia = true; return; } // primera instalación: no hace falta recargar
      hayNueva = true;                      // versión nueva: se aplica solo en la pantalla de inicio
      if (pantalla === 'inicio') location.reload();
    });
    navigator.serviceWorker.register('sw.js').then(function (r) {
      document.addEventListener('visibilitychange', function () { if (!document.hidden) r.update().catch(function () {}); });
    }).catch(function () {});
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  }

  history.replaceState(null, '');
  pintar();
  if (familia) Fotos.repasar().then(function () { if (pantalla === 'inicio' && Fotos.lista().length) verInicio(); traerFotos(); }, function () {});
  window.addEventListener('online', traerFotos);
  document.addEventListener('visibilitychange', function () { if (document.hidden) pararVideo('Ver vídeo'); traerFotos(); });
  setInterval(traerFotos, 120000); // cada 2 min con la pantalla encendida; el almacén gratuito permite 1000 consultas al día
})();
