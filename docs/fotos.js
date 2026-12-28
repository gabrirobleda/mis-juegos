/* Fotos que manda la familia: se bajan cuando hay internet y se quedan guardadas en la tablet para verlas sin él. */
var Fotos = (function () {
  var ALMACEN = location.hostname === 'localhost' ? 'http://localhost:8787' : '';
  var MAXIMO = 500, base = null, lista = [], ocupado = null, malas = {}, avisar = function () {};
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
    return fetch(ALMACEN + '/api/fotos' + ruta, { headers: { Authorization: 'Bearer ' + c.pase }, cache: 'no-store' }).then(function (r) {
      if (!r.ok) { var e = new Error('almacén ' + r.status); e.estado = r.status; throw e; }
      return r;
    });
  }
  /* Baja las nuevas y quita las que la familia haya borrado. c: { clave, pase } */
  function traer(c) {
    if (ocupado) return ocupado;
    if (!ALMACEN || !c) return Promise.reject(new Error('sin almacén'));
    ocupado = llamar('', c).then(function (r) { return r.json(); }).then(function (j) {
      var ids = j.fotos.slice(0, MAXIMO);
      return repasar().then(function () {
        var sobran = lista.filter(function (id) { return ids.indexOf(id) < 0; });
        return sobran.length && pedir('readwrite', function (s) { sobran.forEach(function (id) { s.delete(id); }); return {}; });
      }).then(function () {
        return ids.filter(function (id) { return lista.indexOf(id) < 0 && !malas[id]; }).reduce(function (antes, id) {
          return antes.then(function () { return llamar('/' + id, c); }).then(function (r) { return r.arrayBuffer(); }).then(function (b) {
            return Cifrado.descifrar(c.clave, b).then(function (f) {
              return pedir('readwrite', function (s) { return s.put({ id: id, de: f.datos.de, texto: f.datos.texto, fecha: f.datos.fecha, foto: f.foto }); });
            }, function () { malas[id] = true; }); // estropeada: se salta y siguen las demás
          }, function (e) { if (e.estado !== 404) throw e; }); // la acaban de borrar
        }, Promise.resolve());
      });
    }).then(function () { return fin(); }, function (e) { return fin().then(function () { throw e; }); });
    function fin() { ocupado = null; return repasar().then(function () { avisar(); }); }
    return ocupado;
  }
  return {
    traer: traer, repasar: repasar,
    alCambiar: function (f) { avisar = f; },
    lista: function () { return lista; },
    una: function (id) { return pedir('readonly', function (s) { return s.get(id); }); }
  };
})();
