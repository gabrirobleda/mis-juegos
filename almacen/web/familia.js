(function () {
  var $ = function (id) { return document.getElementById(id); }, acceso = null, elegidas = [], CUANTAS = 12;
  function di(t, mal) { $('estado').textContent = t; $('estado').className = mal ? 'mal' : ''; }
  function leer(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* navegación privada */ } }
  async function llamar(ruta, op) {
    var r = await fetch('/api/fotos' + ruta, Object.assign({ headers: { Authorization: 'Bearer ' + acceso.pase } }, op));
    if (!r.ok) { var e = new Error(r.status); e.estado = r.status; throw e; }
    return r;
  }
  function motivo(e) { return e.estado === 401 ? 'Ese código no es correcto.' : e.estado === 413 ? 'Esa foto pesa demasiado.' : e.estado ? 'Ahora mismo no se puede. Prueba más tarde.' : 'No hay conexión. Prueba otra vez.'; }

  async function entrar(codigo) {
    codigo = Cifrado.limpiar(codigo);
    $('entrar').hidden = false; $('dentro').hidden = true;
    if (codigo.length !== Cifrado.LARGO) { if (codigo) di('El código tiene ' + Cifrado.LARGO + ' letras y números.', true); return; }
    di('Entrando…');
    try {
      acceso = await Cifrado.abrir(codigo);
      var ids = (await (await llamar('')).json()).fotos;
      guardar('codigo', codigo); di('');
      $('entrar').hidden = true; $('dentro').hidden = false;
      await verUltimas(ids);
    } catch (e) { di(motivo(e), true); }
  }

  async function verUltimas(ids) {
    var caja = $('ultimas'); caja.textContent = ids.length ? '' : 'Todavía no hay ninguna.';
    await Promise.all(ids.slice(0, CUANTAS).map(async function (id) {
      var f = document.createElement('figure'); caja.appendChild(f);
      try { var p = await Cifrado.descifrar(acceso.clave, await (await llamar('/' + id)).arrayBuffer()); } catch (e) { f.remove(); return; }
      ficha(f, id, p.datos, p.foto);
    }));
  }
  function ficha(f, id, datos, foto) {
    var i = document.createElement('img'), c = document.createElement('figcaption'), b = document.createElement('button');
    i.src = URL.createObjectURL(foto); i.alt = '';
    c.textContent = datos.de + ' · ' + new Date(datos.fecha).toLocaleDateString('es', { day: 'numeric', month: 'short' }) + (datos.texto ? ' · ' + datos.texto : '');
    b.textContent = 'Borrar'; b.type = 'button';
    b.onclick = async function () {
      if (!confirm('¿Borrar esta foto? También desaparecerá de la tablet.')) return;
      b.disabled = true;
      try { await llamar('/' + id, { method: 'DELETE' }); f.remove(); di('Borrada.'); } catch (e) { b.disabled = false; di(motivo(e), true); }
    };
    f.append(i, c, b);
  }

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
  $('archivos').onchange = async function () {
    var lista = [].slice.call(this.files, 0, 10), malas = this.files.length > 10 ? 'Solo de 10 en 10. ' : '';
    this.value = ''; elegidas = []; $('vista').textContent = ''; $('boton').disabled = true; di('Preparando…');
    for (var a of lista) {
      try {
        var b = await reducir(a), i = document.createElement('img');
        i.src = URL.createObjectURL(b); i.alt = ''; $('vista').appendChild(i); elegidas.push({ foto: b, img: i });
      } catch (e) { malas += 'No se puede abrir «' + a.name + '». '; }
    }
    $('boton').disabled = !elegidas.length; di(malas, !!malas);
  };
  $('enviar').onsubmit = async function (e) {
    e.preventDefault();
    var de = $('de').value.trim(); if (!de || !elegidas.length) return;
    guardar('nombre', de); $('boton').disabled = true;
    var total = elegidas.length, texto = $('texto').value.trim();
    try {
      while (elegidas.length) { // si algo falla, quedan solo las que faltan
        var s = elegidas[0], datos = { de: de, texto: texto, fecha: Date.now() };
        di('Enviando ' + (total - elegidas.length + 1) + ' de ' + total + '…');
        var r = await (await llamar('', { method: 'POST', body: await Cifrado.cifrar(acceso.clave, datos, await s.foto.arrayBuffer()) })).json();
        elegidas.shift(); s.img.remove();
        if (!$('ultimas').querySelector('figure')) $('ultimas').textContent = '';
        var f = document.createElement('figure'); $('ultimas').prepend(f); ficha(f, r.id, datos, s.foto);
      }
      $('texto').value = ''; di(total > 1 ? '¡Enviadas!' : '¡Enviada!');
    } catch (err) { $('boton').disabled = false; di(motivo(err), true); }
  };
  $('entrar').onsubmit = function (e) { e.preventDefault(); entrar($('codigo').value); };
  $('de').value = leer('nombre');
  entrar(location.hash.slice(1) || leer('codigo'));
})();
