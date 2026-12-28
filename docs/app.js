/* Pantallas y toques. Todo está pensado para manos temblorosas:
   - los botones funcionan aunque el dedo resbale (no se usa 'click', que se anula al moverse);
   - no hay que arrastrar nada, ni hay tiempo, ni fallos, y todo se guarda solo. */
(function () {
  var app = document.getElementById('app'), aviso = document.getElementById('aviso');
  var T = {
    es: { inicio: 'Inicio', ayuda: 'Ayuda', otra: 'Otra', uno: 'Toca la primera letra de una palabra.', dos: 'Ahora toca la última letra.',
      bien: '¡Muy bien!<br>Las has encontrado todas.', otraSopa: 'Otra sopa', cambiar: '¿Quieres cambiar de sopa?', si: 'Sí', no: 'No' },
    fr: { inicio: 'Accueil', ayuda: 'Aide', otra: 'Autre', uno: 'Touchez la première lettre d’un mot.', dos: 'Touchez maintenant la dernière lettre.',
      bien: 'Bravo !<br>Vous avez tout trouvé.', otraSopa: 'Une autre grille', cambiar: 'Voulez-vous changer de grille ?', si: 'Oui', no: 'Non' }
  };
  var MARCAS = ['#A8DDB5', '#F9C0CB', '#A9D3F5', '#FFD59A', '#D3BDF0'];
  var COLORES = ['#E53935', '#FB8C00', '#FFD83B', '#9CD65A', '#2E9E4F', '#7FD0F5', '#2467D1', '#8E4FC4', '#F79AC0', '#96602F', '#A9B0B8', '#FFFFFF'];
  var ICO = {
    casa: '<path d="M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6"/>',
    luz: '<path d="M9 18h6M10 21h4M8 15a6.500 6.500 0 1 1 8 0v3H8z"/>',
    otra: '<path d="M20 11a8 8 0 0 0-14-4L3 10M3 4v6h6M4 13a8 8 0 0 0 14 4l3-3M21 20v-6h-6"/>',
    atras: '<path d="M8 4L3 9l5 5M3 9h11a6 6 0 0 1 0 12h-4"/>',
    borrar: '<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
    cuadro: '<path d="M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4"/>'
  };
  var ANT = 'mis-juegos:';
  function leer(k, si) { try { var v = JSON.parse(localStorage.getItem(ANT + k)); return v === null ? si : v; } catch (e) { return si; } }
  function guardar(k, v) { try { localStorage.setItem(ANT + k, JSON.stringify(v)); } catch (e) { /* sin sitio: se juega igual */ } }

  var pantalla = 'inicio', u = 8, W = 0, H = 0, vertical = false;
  var sopa = null, marcada = -1, pista = null;
  var dib = 0, tinta = 0, pasos = [];
  var sordoHasta = 0; // tras cambiar de pantalla no se escucha un momento: evita dobles toques
  var hayNueva = false;

  function boton(accion, icono, texto, clase) {
    return '<button class="b ' + (clase || '') + '" data-a="' + accion + '">' + (icono ? '<svg viewBox="0 0 24 24">' + ICO[icono] + '</svg>' : '') + texto + '</button>';
  }
  function medir() {
    W = window.innerWidth; H = window.innerHeight; vertical = H > W;
    // en ventanas casi cuadradas o con barra del navegador se encoge un poco para que quepa todo
    u = Math.min(Math.min(W, H), Math.max(W, H) / 1.4) / 100;
    document.documentElement.style.setProperty('--u', u + 'px');
  }
  function pintar() { medir(); ({ inicio: verInicio, sopa: verSopa, color: verColor, elegir: verElegir })[pantalla](); }
  function ir(p) { pantalla = p; sordoHasta = Date.now() + 450; cerrarAviso(); pintar(); despierta(); }

  /* ---------- Inicio ---------- */
  function verInicio() {
    document.documentElement.lang = 'es';
    var es = '<svg viewBox="0 0 30 20"><path fill="#C60B1E" d="M0 0h30v20H0z"/><path fill="#FFC400" d="M0 5h30v10H0z"/><path fill="none" stroke="#1F2430" stroke-width=".7" d="M.3.3h29.400v19.400H.3z"/></svg>';
    var fr = '<svg viewBox="0 0 30 20"><path fill="#fff" d="M0 0h30v20H0z"/><path fill="#0055A4" d="M0 0h10v20H0z"/><path fill="#EF4135" d="M20 0h10v20H20z"/><path fill="none" stroke="#1F2430" stroke-width=".7" d="M.3.3h29.400v19.400H.3z"/></svg>';
    var flor = dibujoSVG(DIBUJOS[DIBUJOS.length - 1], ['#BFE6FA', '#9CD65A', '#2E9E4F', '#2E9E4F', '#2E9E4F', '#FFD83B', '#FB8C00', '#FFD83B', '#FB8C00', '#FFD83B', '#FB8C00', '#FFD83B', '#FB8C00', '#FFD83B', '#FB8C00', '#FFD83B', '#FB8C00', '#96602F', '#96602F', '#C98B4E']);
    app.innerHTML = '<div class="pantalla inicio">' +
      '<button class="juego" style="background:#FFE9C2" data-a="es"><div class="dib">' + es + '</div><div><b>Sopa de letras</b><span>en español</span></div></button>' +
      '<button class="juego" style="background:#D9E9FB" data-a="fr"><div class="dib">' + fr + '</div><div><b>Mots mêlés</b><span>en français</span></div></button>' +
      '<button class="juego" style="background:#DDF0D6" data-a="color"><div class="dib">' + flor + '</div><div><b>Colorear</b><span>Coloriage</span></div></button></div>';
    if (hayNueva) location.reload();
  }

  /* ---------- Sopa de letras ---------- */
  function abrirSopa(l) {
    sopa = leer('sopa-' + l, null);
    if (!sopa || !sopa.palabras || sopa.palabras.every(function (w) { return w.vista; })) sopaNueva(l);
    marcada = -1; pista = null;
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
    marcada = -1; pista = null;
    guardar('sopa-' + l, sopa);
  }
  function caja(a, b, lado, m, estilo, clase) {
    var N = Sopa.N, f = Math.floor(a / N), c = a % N, f2 = Math.floor(b / N), c2 = b % N;
    return '<i class="' + (clase || '') + '" style="left:' + (c * lado + m) + 'px;top:' + (f * lado + m) + 'px;width:' + ((c2 - c + 1) * lado - 2 * m) + 'px;height:' + ((f2 - f + 1) * lado - 2 * m) + 'px;' + estilo + '"></i>';
  }
  function verSopa() {
    var N = Sopa.N, t = T[sopa.lengua];
    document.documentElement.lang = sopa.lengua;
    var borde = 0.8 * u, hueco = 4 * u;
    var lado = Math.floor((Math.min(vertical ? W - hueco : H - hueco, vertical ? H - 62 * u : W - 58 * u) - borde) / N);
    var h = '';
    sopa.palabras.forEach(function (w, i) { if (w.vista) h += caja(w.ini, w.fin, lado, lado * 0.09, 'background:' + MARCAS[i]); });
    if (marcada >= 0) h += caja(marcada, marcada, lado, lado * 0.05, '', 'ini');
    if (pista) { var w = sopa.palabras[pista.i]; h += caja(w.ini, pista.nivel > 1 ? w.fin : w.ini, lado, lado * 0.02, '', 'pista'); }
    for (var k = 0; k < N * N; k++) h += '<span style="left:' + (k % N) * lado + 'px;top:' + Math.floor(k / N) * lado + 'px;width:' + lado + 'px;height:' + lado + 'px;font-size:' + lado * 0.66 + 'px">' + sopa.letras[k] + '</span>';
    var lista = sopa.palabras.map(function (w, i) { return '<li' + (w.vista ? ' class="vista" style="background:' + MARCAS[i] + '"' : '') + '>' + w.p + '</li>'; }).join('');
    var total = lado * N + borde, inicio = boton('inicio', 'casa', t.inicio);
    app.innerHTML = '<div class="pantalla sopa' + (vertical ? ' vert' : '') + '"><div class="cuadro" id="cuadro" style="width:' + total + 'px;height:' + total + 'px">' + h + '</div>' +
      '<div class="panel">' + (vertical ? '' : '<div class="fila">' + inicio + '</div>') +
      '<div class="tema">' + PALABRAS[sopa.lengua][sopa.tema][0] + '</div><div class="ayuda">' + (marcada >= 0 ? t.dos : t.uno) + '</div>' +
      '<ul class="lista">' + lista + '</ul><div class="fila">' + boton('pista', 'luz', t.ayuda) + boton('otra', 'otra', t.otra) + (vertical ? inicio : '') + '</div></div></div>'; // en vertical, «Inicio» abajo: lejos de las letras
  }
  function casilla(e) {
    var r = document.getElementById('cuadro').getBoundingClientRect(), N = Sopa.N;
    function c(v) { return Math.max(0, Math.min(N - 1, Math.floor(v * N))); }
    return c((e.clientY - r.top) / r.height) * N + c((e.clientX - r.left) / r.width);
  }
  var ultimoToque = 0;
  function tocarLetras(a, b) { // a: donde apoya el dedo · b: donde lo levanta
    var ahora = Date.now(), rapido = ahora - ultimoToque < 350;
    ultimoToque = ahora;
    if (Sopa.dist(a, b) >= 2) { // ha arrastrado: también vale
      if (!encontrar(a, b)) { marcada = a; verSopa(); }
      return;
    }
    if (marcada >= 0) {
      if (rapido && Sopa.dist(a, marcada) <= 1) return; // rebote del dedo
      if (encontrar(marcada, a)) return;
    }
    marcada = a; verSopa(); // no hay fallo: esa pasa a ser la primera letra
  }
  function encontrar(a, b) {
    var i = Sopa.acierto(sopa, a, b);
    if (i < 0) return false;
    sopa.palabras[i].vista = true; marcada = -1;
    if (pista && pista.i === i) pista = null;
    guardar('sopa-' + sopa.lengua, sopa); verSopa();
    if (sopa.palabras.every(function (w) { return w.vista; })) setTimeout(felicitar, 900);
    return true;
  }
  function felicitar() {
    if (pantalla !== 'sopa' || !sopa.palabras.every(function (w) { return w.vista; })) return;
    var t = T[sopa.lengua];
    avisar(t.bien, boton('nueva', 'otra', t.otraSopa, 'si') + boton('inicio', 'casa', t.inicio));
  }
  function darPista() { // 1.ª vez: rodea la primera letra · 2.ª vez: rodea la palabra entera
    if (pista) pista.nivel = 2;
    else for (var i = 0; i < sopa.palabras.length; i++) if (!sopa.palabras[i].vista) { pista = { i: i, nivel: 1 }; break; }
    marcada = -1; verSopa();
  }

  /* ---------- Colorear ---------- */
  function pintados(i) { return leer('dibujo-' + DIBUJOS[i].id, []); }
  function verColor() {
    document.documentElement.lang = 'es';
    var lado = Math.floor(Math.min(vertical ? W - 4 * u : H - 4 * u, vertical ? H - 62 * u : W - 58 * u));
    app.innerHTML = '<div class="pantalla color' + (vertical ? ' vert' : '') + '"><div class="lienzo" id="lienzo" style="width:' + lado + 'px;height:' + lado + 'px">' + dibujoSVG(DIBUJOS[dib], pintados(dib)) + '</div>' +
      '<div class="panel"><div class="fila">' + boton('inicio', 'casa', 'Inicio') + boton('elegir', 'cuadro', 'Dibujos') + '</div>' +
      '<div class="colores">' + COLORES.map(function (c, i) { return '<button data-a="tinta" data-i="' + i + '" aria-label="color ' + (i + 1) + '" style="background:' + c + '"' + (i === tinta ? ' class="elegido"' : '') + '></button>'; }).join('') + '</div>' +
      '<div class="fila">' + boton('deshacer', 'atras', 'Deshacer') + boton('borrar', 'borrar', 'Borrar') + '</div></div></div>';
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
  function verElegir() {
    var col = vertical ? 3 : 4, fil = 12 / col;
    var lado = Math.floor(Math.min((W - 4 * u) / col, (H - 18 * u) / fil) - 2 * u);
    app.innerHTML = '<div class="pantalla elegir"><div class="fila">' + boton('inicio', 'casa', 'Inicio') + '</div><div class="rejilla">' + DIBUJOS.map(function (d, i) {
      return '<button class="mini" data-a="dibujo" data-i="' + i + '" aria-label="' + d.id + '" style="width:' + lado + 'px;height:' + lado + 'px;margin:0 ' + Math.max(0, ((W - 4 * u) / col - lado) / 2 - 1) + 'px">' + dibujoSVG(d, pintados(i)) + '</button>';
    }).join('') + '</div></div>';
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
    color: function () { entrar('elegir'); },
    inicio: function () { history.back(); },
    pista: darPista,
    otra: function () { var t = T[sopa.lengua]; avisar(t.cambiar, boton('nueva', '', t.si) + boton('cerrar', '', t.no)); },
    nueva: function () { sopaNueva(sopa.lengua); ir('sopa'); },
    cerrar: function () { cerrarAviso(); sordoHasta = Date.now() + 300; },
    elegir: function () { ir('elegir'); },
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
  window.addEventListener('popstate', function () { ir('inicio'); });

  /* ---------- Toques ---------- */
  var dedos = {};
  function cerca(e, el) {
    var r = el.getBoundingClientRect(), m = 5 * u;
    return e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m;
  }
  document.addEventListener('pointerdown', function (e) {
    despierta();
    if (Date.now() < sordoHasta || e.button > 0) return;
    var b = e.target.closest('[data-a]');
    if (b) { b.classList.add('pulsado'); dedos[e.pointerId] = { b: b }; return; }
    if (!aviso.hidden) return;
    if (pantalla === 'sopa' && e.target.closest('#cuadro')) dedos[e.pointerId] = { casilla: casilla(e) };
    if (pantalla === 'color' && e.target.closest('#lienzo')) tocarDibujo(e);
  });
  document.addEventListener('pointerup', function (e) {
    var d = dedos[e.pointerId]; delete dedos[e.pointerId];
    if (!d) return;
    if (d.b) {
      d.b.classList.remove('pulsado');
      if (document.body.contains(d.b) && Date.now() >= sordoHasta && cerca(e, d.b)) HACER[d.b.getAttribute('data-a')](d.b);
    } else if (pantalla === 'sopa' && aviso.hidden && Date.now() >= sordoHasta) tocarLetras(d.casilla, casilla(e));
  });
  document.addEventListener('pointercancel', function (e) {
    var d = dedos[e.pointerId]; delete dedos[e.pointerId];
    if (d && d.b) d.b.classList.remove('pulsado');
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
})();
