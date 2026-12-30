(function () {
  var $ = function (id) { return document.getElementById(id); }, acceso = null, elegidas = [], faltan = [], video = null, CUANTAS = 12, SEGUNDOS = 60;
  function di(t, mal) { $('estado').textContent = t; $('estado').className = mal ? 'mal' : ''; }
  function leer(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* navegación privada */ } }
  /* Idioma: el que se haya elegido con el botón; si no, el del enlace (?fr o ?es) y, si no, el del móvil. En el HTML, data-fr lleva el francés. */
  var idioma = leer('idioma') || (location.search.match(/^\?(fr|es)\b/) || [])[1] || (/^fr/i.test(navigator.language) ? 'fr' : 'es');
  function t(es, fr) { return idioma === 'fr' ? fr : es; }
  function traducir() {
    document.documentElement.lang = idioma; document.title = t('Para Mamie', 'Pour Mamie');
    document.querySelectorAll('[data-fr]').forEach(function (e) {
      if (!e.dataset.es) e.dataset.es = e.textContent;
      e.textContent = t(e.dataset.es, e.dataset.fr);
    });
    document.querySelectorAll('#ultimas figure').forEach(function (f) { if (f.rotular) f.rotular(); });
  }
  $('idioma').onclick = function () { idioma = t('fr', 'es'); guardar('idioma', idioma); if (!$('archivos').disabled) di(''); traducir(); };

  async function llamar(ruta, op) {
    var r = await fetch('/api/' + ruta, Object.assign({ headers: { Authorization: 'Bearer ' + acceso.pase } }, op));
    if (!r.ok) { var e = new Error(r.status); e.estado = r.status; throw e; }
    return r;
  }
  function motivo(e) { return e.estado === 401 ? t('Ese código no es correcto.', 'Ce code n’est pas le bon.') : e.estado === 413 ? t('Pesa demasiado.', 'C’est trop lourd.') : e.estado ? t('Ahora mismo no se puede. Prueba más tarde.', 'Pas possible pour l’instant. Réessaie plus tard.') : t('No hay conexión. Prueba otra vez.', 'Pas de connexion. Réessaie.'); }

  async function entrar(codigo) {
    codigo = Cifrado.limpiar(codigo);
    $('entrar').hidden = false; $('dentro').hidden = true;
    if (codigo.length !== Cifrado.LARGO) { if (codigo) di(t('El código tiene ' + Cifrado.LARGO + ' letras y números.', 'Le code a ' + Cifrado.LARGO + ' lettres et chiffres.'), true); return; }
    di(t('Entrando…', 'Ouverture…'));
    try {
      acceso = await Cifrado.abrir(codigo);
      var ids = (await (await llamar('fotos')).json()).fotos;
      guardar('codigo', codigo); di('');
      $('entrar').hidden = true; $('dentro').hidden = false;
      verEstado(); await verUltimas(ids);
    } catch (e) { di(motivo(e), true); }
  }

  async function verUltimas(ids) {
    $('ultimas').textContent = ids.length ? '' : t('Todavía no hay ninguna.', 'Il n’y en a pas encore.');
    faltan = ids; await verMas();
  }
  /* De 12 en 12, para no bajarlas todas cada vez que se abre la página */
  async function verMas() {
    var caja = $('ultimas'), sinRed = [], fallo;
    $('mas').disabled = true;
    await Promise.all(faltan.splice(0, CUANTAS).map(async function (id) {
      var f = document.createElement('figure'), b;
      caja.insertBefore(f, [].find.call(caja.children, function (g) { return g.dataset.id < id; }) || null); // en su sitio por fecha
      try { b = await (await llamar('fotos/' + id)).arrayBuffer(); } catch (e) { f.remove(); if (e.estado !== 404) { sinRed.push(id); fallo = e; } return; }
      try { var p = await Cifrado.descifrar(acceso.clave, b); } catch (e) { f.remove(); return; }
      ficha(f, id, p.datos, p.foto);
    }));
    faltan = sinRed.sort().reverse().concat(faltan); // las que no han llegado se piden otra vez con el mismo botón
    $('mas').hidden = !faltan.length; $('mas').disabled = false;
    if (fallo) di(motivo(fallo), true);
  }
  $('mas').onclick = function () { di(''); verMas(); };
  function ficha(f, id, datos, foto) {
    var i = document.createElement('img'), c = document.createElement('figcaption'), b = document.createElement('button');
    i.src = URL.createObjectURL(foto); i.alt = ''; if (datos.video) f.className = 'video';
    b.type = 'button';
    f.rotular = function () {
      c.textContent = datos.de + ' · ' + new Date(datos.fecha).toLocaleDateString(idioma, { day: 'numeric', month: 'short' }) + (datos.texto ? ' · ' + datos.texto : '');
      b.textContent = t('Borrar', 'Supprimer'); if (datos.video) f.dataset.video = t('Vídeo', 'Vidéo'); marcar(f);
    };
    b.onclick = async function () {
      if (!confirm(t('¿Borrarlo? También desaparecerá de la tablet.', 'Supprimer ? Ça disparaîtra aussi de la tablette.'))) return;
      b.disabled = true;
      try {
        if (datos.video) await llamar('videos/' + datos.video, { method: 'DELETE' });
        await llamar('fotos/' + id, { method: 'DELETE' }); f.remove(); di(t('Borrada.', 'Supprimé.')); } catch (e) { b.disabled = false; di(motivo(e), true); }
    };
    var s = document.createElement('p'); s.className = 'estado'; f.dataset.id = id;
    f.append(i, c, s, b); f.rotular();
  }
  /* Lo que ha hecho Mamie con cada una */
  var estado = {}, mirado = 0;
  function marcar(f) {
    var e = estado[f.dataset.id];
    f.querySelector('.estado').textContent = e === 1 ? t('❤️ Le gusta', '❤️ Elle aime') : e === 0 ? t('✓ Vista', '✓ Vue') : t('Sin ver todavía', 'Pas encore vue');
  }
  async function verEstado() {
    if (!acceso || document.hidden || Date.now() - mirado < 20000) return;
    mirado = Date.now();
    try { estado = (await (await llamar('estado')).json()).estado; } catch (e) { return; }
    document.querySelectorAll('#ultimas figure[data-id]').forEach(marcar);
  }
  document.addEventListener('visibilitychange', verEstado);
  setInterval(verEstado, 120000);

  /* Reduce la foto antes de enviarla; de paso se pierden los datos ocultos, como el lugar donde se hizo */
  async function reducir(archivo) {
    var url = URL.createObjectURL(archivo), i = new Image();
    try {
      i.src = url; await i.decode();
      var k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), l = document.createElement('canvas');
      l.width = Math.round(i.naturalWidth * k); l.height = Math.round(i.naturalHeight * k);
      var x = l.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, l.width, l.height); x.drawImage(i, 0, 0, l.width, l.height);
      var b = await new Promise(function (si) { l.toBlob(si, 'image/jpeg', 0.82); });
      if (!b) throw new Error('sin imagen');
      return b;
    } finally { URL.revokeObjectURL(url); }
  }
  /* Los vídeos se vuelven a grabar en pequeño mientras se reproducen: así pesan poco y la tablet, que es antigua, sabe abrirlos.
     Tarda lo que dura el vídeo. Hay que llamarla directamente desde el toque en «Enviar» para que el móvil deje usar el sonido. */
  function convertir(avance) {
    var v = $('video'), Audio = window.AudioContext || window.webkitAudioContext;
    var tipo = ['video/webm;codecs=vp8,opus', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4'].filter(function (t) { return window.MediaRecorder && MediaRecorder.isTypeSupported(t); })[0];
    if (!tipo || !Audio) return Promise.reject(new Error('navegador antiguo'));
    if (!v.sonido) { v.sonido = new Audio(); v.salida = v.sonido.createMediaStreamDestination(); v.sonido.createMediaElementSource(v).connect(v.salida); }
    v.sonido.resume(); v.controls = false; v.currentTime = 0;
    var empieza = v.play();
    return new Promise(function (si, no) {
      var k = Math.min(1, 854 / Math.max(v.videoWidth, v.videoHeight)), l = document.createElement('canvas'), x = l.getContext('2d');
      l.width = Math.round(v.videoWidth * k / 2) * 2; l.height = Math.round(v.videoHeight * k / 2) * 2;
      x.drawImage(v, 0, 0, l.width, l.height);
      var imagen = l.captureStream(30), trozos = [], portada = null, vivo = true, reloj, ultimo = -1, quieto = Date.now();
      var g = new MediaRecorder(new MediaStream(imagen.getVideoTracks().concat(v.salida.stream.getAudioTracks())), { mimeType: tipo, videoBitsPerSecond: 1300000, audioBitsPerSecond: 64000 });
      function cerrar() { vivo = false; clearInterval(reloj); v.pause(); v.onended = null; v.controls = true; document.removeEventListener('visibilitychange', oculto); imagen.getTracks().forEach(function (t) { t.stop(); }); }
      function fallo(e) { if (!vivo) return; cerrar(); g.onstop = null; if (g.state !== 'inactive') g.stop(); no(e); }
      function oculto() { if (document.hidden) fallo(Object.assign(new Error('oculta'), { texto: t('Se ha parado al salir de la página. Pulsa Enviar y espera sin salir.', 'Ça s’est arrêté en quittant la page. Touche Envoyer et attends sans sortir.') })); }
      function pintar() {
        if (!vivo) return;
        x.drawImage(v, 0, 0, l.width, l.height);
        if (!portada && v.currentTime > Math.min(1, v.duration / 3 || 1)) portada = new Promise(function (s) { l.toBlob(s, 'image/jpeg', 0.8); });
        requestAnimationFrame(pintar);
      }
      function acabar() { if (!vivo) return; if (!portada) portada = new Promise(function (s) { l.toBlob(s, 'image/jpeg', 0.8); }); cerrar(); g.stop(); }
      g.ondataavailable = function (e) { if (e.data.size) trozos.push(e.data); };
      g.onerror = function () { fallo(new Error('grabadora')); };
      g.onstop = function () { portada.then(function (p) { si({ video: new Blob(trozos, { type: tipo.split(';')[0] }), portada: p }); }); };
      v.onended = acabar;
      document.addEventListener('visibilitychange', oculto);
      empieza.then(function () {
        g.start(1000); pintar();
        reloj = setInterval(function () {
          var total = Math.min(SEGUNDOS, isFinite(v.duration) ? v.duration : SEGUNDOS);
          avance(Math.min(99, Math.round(v.currentTime / total * 100)));
          if (v.currentTime >= SEGUNDOS) acabar();
          if (v.currentTime !== ultimo) { ultimo = v.currentTime; quieto = Date.now(); } else if (Date.now() - quieto > 10000) fallo(new Error('parado'));
        }, 250);
      }, fallo);
    });
  }

  function vaciar() {
    elegidas = []; $('vista').textContent = ''; $('boton').disabled = true;
    if (video) { $('video').pause(); $('video').hidden = true; $('video').removeAttribute('src'); $('video').load(); URL.revokeObjectURL(video); video = null; }
  }
  function abrirVideo(a) {
    return new Promise(function (si, no) {
      var v = $('video'), r = setTimeout(function () { no(new Error('tarda')); }, 15000);
      video = URL.createObjectURL(a); v.hidden = false; v.controls = true;
      v.onloadeddata = function () { clearTimeout(r); if (v.videoWidth) si(v.duration); else no(new Error('sin imagen')); };
      v.onerror = function () { if (video) { clearTimeout(r); no(new Error('no se abre')); } };
      v.src = video; v.load();
    });
  }
  $('archivos').onchange = async function () {
    var lista = [].slice.call(this.files), notas = '', v = lista.filter(function (a) { return /^video\//.test(a.type); })[0];
    this.value = ''; if (!lista.length) return;
    vaciar(); di(t('Preparando…', 'Préparation…'));
    if (v) {
      if (lista.length > 1) notas = t('Los vídeos, de uno en uno. ', 'Les vidéos, une à la fois. ');
      try { var dura = await abrirVideo(v); if (isFinite(dura) && dura > SEGUNDOS + 1) notas += t('Se enviará solo el primer minuto. ', 'Seule la première minute sera envoyée. '); } catch (e) { vaciar(); di(t('No se puede abrir ese vídeo en este móvil.', 'Impossible d’ouvrir cette vidéo sur ce téléphone.'), true); return; }
    } else {
      if (lista.length > 10) notas = t('Solo de 10 en 10. ', '10 à la fois maximum. ');
      for (var a of lista.slice(0, 10)) {
        try {
          var b = await reducir(a), i = document.createElement('img');
          i.src = URL.createObjectURL(b); i.alt = ''; $('vista').appendChild(i); elegidas.push({ foto: b, img: i });
        } catch (e) { notas += t('No se puede abrir «' + a.name + '». ', 'Impossible d’ouvrir « ' + a.name + ' ». '); }
      }
    }
    $('boton').disabled = !elegidas.length && !video; di(notas, !!notas);
  };
  async function subir(sitio, datos, blob) {
    return (await (await llamar(sitio, { method: 'POST', body: await Cifrado.cifrar(acceso.clave, datos, await new Response(blob).arrayBuffer()) })).json()).id;
  }
  async function mandar(datos, foto) {
    var id = await subir('fotos', datos, foto);
    if (!$('ultimas').querySelector('figure')) $('ultimas').textContent = '';
    var f = document.createElement('figure'); $('ultimas').prepend(f); ficha(f, id, datos, foto);
  }
  $('enviar').onsubmit = async function (e) {
    e.preventDefault();
    var de = $('de').value.trim(); if (!de || $('boton').disabled) return;
    guardar('nombre', de); $('boton').disabled = $('archivos').disabled = true;
    var total = elegidas.length, datos = function () { return { de: de, texto: $('texto').value.trim(), fecha: Date.now() }; };
    try {
      if (video) {
        di(t('Preparando el vídeo… No salgas de esta página.', 'Préparation de la vidéo… Ne quitte pas cette page.'));
        var c = await convertir(function (n) { di(t('Preparando el vídeo… ' + n + ' %. No salgas de esta página.', 'Préparation de la vidéo… ' + n + ' %. Ne quitte pas cette page.')); });
        di(t('Enviando el vídeo…', 'Envoi de la vidéo…'));
        var d = datos(); d.video = await subir('videos', { tipo: c.video.type }, c.video);
        await mandar(d, c.portada); vaciar();
      }
      while (elegidas.length) { // si algo falla, quedan solo las que faltan
        di(t('Enviando ', 'Envoi ') + (total - elegidas.length + 1) + t(' de ', ' sur ') + total + '…');
        await mandar(datos(), elegidas[0].foto); elegidas.shift().img.remove();
      }
      $('texto').value = ''; di(t('¡Enviado!', 'Envoyé !'));
    } catch (err) {
      $('boton').disabled = false;
      di(err.texto || (err.message === 'navegador antiguo' ? t('Este navegador no puede enviar vídeos. Prueba con Chrome o Safari.', 'Ce navigateur ne peut pas envoyer de vidéos. Essaie avec Chrome ou Safari.') : video && !err.estado && !(err instanceof TypeError) ? t('No se ha podido preparar el vídeo. Prueba otra vez.', 'La vidéo n’a pas pu être préparée. Réessaie.') : motivo(err)), true);
    }
    $('archivos').disabled = false;
  };
  $('entrar').onsubmit = function (e) { e.preventDefault(); entrar($('codigo').value); };
  $('de').value = leer('nombre');
  traducir();
  entrar(location.hash.slice(1) || leer('codigo'));
})();
