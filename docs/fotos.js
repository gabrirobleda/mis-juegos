/* Fotos y vídeos que manda la familia: se bajan cuando hay internet y se quedan guardadas en la tablet para verlas sin él. */
var Fotos = (function () {
  var ALMACEN = location.hostname === 'localhost' ? 'http://localhost:8787' : 'https://fotos.para-mamie.workers.dev';
  var MAXIMO = 500, VIDEOS = 40, base = null, lista = [], ocupado = null, malas = {}, avisada = '', avisar = function () {};
  function bd() {
    if (!base) base = new Promise(function (si, no) {
      var r = indexedDB.open('mis-juegos-fotos', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('fotos', { keyPath: 'id' }); };
      r.onsuccess = function () { si(r.result); };
      r.onerror = function () { base = null; no(r.error); };
    });
    return base;
  }
  function pedir(modo, f) {
    return bd().then(function (b) {
      return new Promise(function (si, no) {
        var t = b.transaction('fotos', modo), r = f(t.objectStore('fotos'));
        t.oncomplete = function () { si(r.result); };
        t.onabort = t.onerror = function () { no(t.error); };
      });
    });
  }
  function repasar() { // lista: de la más nueva a la más antigua (el id empieza por la fecha)
    return pedir('readonly', function (s) { return s.getAllKeys(); }).then(function (k) { lista = k.sort().reverse(); });
  }
  function llamar(ruta, c) {
    return fetch(ALMACEN + '/api/' + ruta, { headers: { Authorization: 'Bearer ' + c.pase }, cache: 'no-store' }).then(function (r) {
      if (!r.ok) { var e = new Error('almacén ' + r.status); e.estado = r.status; throw e; }
      return r;
    });
  }
  function bajarVideo(c, id, puesto) { // si ya no está o es muy antiguo, queda solo la portada
    if (!id || puesto >= 100) return Promise.resolve(null);
    return llamar('videos/' + id, c).then(function (r) { return r.arrayBuffer(); }).then(function (b) {
      return Cifrado.descifrar(c.clave, b).then(function (v) { return v.foto; }, function () { return null; });
    }, function (e) { if (e.estado === 404) return null; throw e; });
  }
  function aligerar() { // para no llenar la tablet: solo se quedan los últimos vídeos; de los demás, la portada
    return pedir('readwrite', function (s) {
      var n = 0;
      s.openCursor(null, 'prev').onsuccess = function (e) {
        var c = e.target.result; if (!c) return;
        if (c.value.video && ++n > VIDEOS) { c.value.video = null; c.update(c.value); }
        c.continue();
      };
      return {};
    });
  }
  /* Baja las nuevas y quita las que la familia haya borrado. c: { clave, pase } */
  function traer(c) {
    if (ocupado) return ocupado;
    if (!ALMACEN || !c) return Promise.reject(new Error('sin almacén'));
    ocupado = llamar('fotos', c).then(function (r) { return r.json(); }).then(function (j) {
      var ids = j.fotos.slice(0, MAXIMO);
      return repasar().then(function () {
        var sobran = lista.filter(function (id) { return ids.indexOf(id) < 0; });
        return sobran.length && pedir('readwrite', function (s) { sobran.forEach(function (id) { s.delete(id); }); return {}; });
      }).then(function () {
        return ids.filter(function (id) { return lista.indexOf(id) < 0 && !malas[id]; }).reduce(function (antes, id) {
          return antes.then(function () { return llamar('fotos/' + id, c); }).then(function (r) { return r.arrayBuffer(); }).then(function (b) {
            return Cifrado.descifrar(c.clave, b).then(function (f) {
              return bajarVideo(c, f.datos.video, ids.indexOf(id)).then(function (v) {
                return pedir('readwrite', function (s) { return s.put({ id: id, de: f.datos.de, texto: f.datos.texto, fecha: f.datos.fecha, foto: f.foto, video: v }); });
              });
            }, function () { malas[id] = true; }); // estropeada: se salta y siguen las demás
          }, function (e) { if (e.estado !== 404) throw e; }); // la acaban de borrar
        }, Promise.resolve());
      }).then(aligerar);
    }).then(function () { return fin(); }, function (e) { return fin().then(function () { throw e; }); });
    function fin() { // solo avisa si ha cambiado algo, para no repintar la pantalla sin motivo
      ocupado = null; return repasar().then(function () { var a = lista.join(); if (a !== avisada) { avisada = a; avisar(); } });
    }
    return ocupado;
  }
  function contar(id, corazon, c) { // para que la familia sepa que la ha visto y si le gusta
    return fetch(ALMACEN + '/api/estado/' + id, { method: 'POST', headers: { Authorization: 'Bearer ' + c.pase }, body: JSON.stringify({ corazon: corazon }) })
      .then(function (r) { if (!r.ok) throw new Error('almacén ' + r.status); });
  }
  /* Miniatura cuadrada: se hace la primera vez y se guarda, que abrir ocho fotos grandes a la vez es mucho para la tablet */
  var cola = Promise.resolve();
  function mini(id) {
    return cola = cola.catch(function () {}).then(function () { return una(id); }).then(function (f) {
      if (!f || f.mini) return f;
      return new Promise(function (si, no) {
        var u = URL.createObjectURL(f.foto), i = new Image();
        i.onerror = function () { URL.revokeObjectURL(u); no(new Error('foto')); };
        i.onload = function () {
          var l = document.createElement('canvas'), n = l.width = l.height = 420, m = Math.min(i.naturalWidth, i.naturalHeight);
          l.getContext('2d').drawImage(i, (i.naturalWidth - m) / 2, (i.naturalHeight - m) / 3, m, m, 0, 0, n, n); // algo más arriba del centro: las caras
          URL.revokeObjectURL(u); l.toBlob(si, 'image/jpeg', 0.85);
        };
        i.src = u;
      }).then(function (b) {
        f.mini = b;
        return pedir('readwrite', function (s) { // si la han borrado mientras tanto, no la resucita
          s.getKey(id).onsuccess = function (e) { if (e.target.result) s.put(f); };
          return {};
        }).then(function () { return f; });
      });
    });
  }
  function una(id) { return pedir('readonly', function (s) { return s.get(id); }); }
  return {
    contar: contar, mini: mini, una: una, traer: traer, repasar: repasar,
    alCambiar: function (f) { avisar = f; },
    lista: function () { return lista; }
  };
})();
