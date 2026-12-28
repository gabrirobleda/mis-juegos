/* Cifrado de las fotos de la familia. Lo usan la tablet y la página para enviarlas (almacen/ se lleva una copia).
   Del código de la familia salen dos cosas: la clave que cifra, que nunca se envía, y el pase para entrar en el almacén. */
var Cifrado = (function () {
  var LETRAS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789', LARGO = 16; // sin I, L, O, U, 0 ni 1, que se confunden
  function limpiar(t) { return (t || '').toUpperCase().split('').filter(function (c) { return LETRAS.indexOf(c) >= 0; }).join(''); }
  function hex(b) { return [].map.call(b, function (n) { return ('0' + n.toString(16)).slice(-2); }).join(''); }
  function deHex(h) { return new Uint8Array(h.match(/../g).map(function (p) { return parseInt(p, 16); })); }
  function abrir(codigo) {
    var e = new TextEncoder();
    return crypto.subtle.importKey('raw', e.encode(limpiar(codigo)), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('mis-juegos-familia-1'), iterations: 200000 }, k, 512);
    }).then(function (b) { b = new Uint8Array(b); return { clave: hex(b.subarray(0, 32)), pase: hex(b.subarray(32)) }; });
  }
  function llave(h, uso) { return crypto.subtle.importKey('raw', deHex(h), 'AES-GCM', false, [uso]); }
  /* Paquete: 12 bytes al azar + cifrado de [4 bytes: largo de los datos][datos en JSON][foto] */
  function cifrar(clave, datos, foto) {
    var d = new TextEncoder().encode(JSON.stringify(datos)), f = new Uint8Array(foto), t = new Uint8Array(4 + d.length + f.length), iv = crypto.getRandomValues(new Uint8Array(12));
    new DataView(t.buffer).setUint32(0, d.length); t.set(d, 4); t.set(f, 4 + d.length);
    return llave(clave, 'encrypt').then(function (k) { return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, t); }).then(function (c) {
      var r = new Uint8Array(12 + c.byteLength); r.set(iv); r.set(new Uint8Array(c), 12); return r;
    });
  }
  function descifrar(clave, paquete) {
    var p = new Uint8Array(paquete);
    return llave(clave, 'decrypt').then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.subarray(0, 12) }, k, p.subarray(12)); }).then(function (t) {
      var n = new DataView(t).getUint32(0);
      var datos = JSON.parse(new TextDecoder().decode(new Uint8Array(t, 4, n)));
      return { datos: datos, foto: new Blob([new Uint8Array(t, 4 + n)], { type: datos.tipo || 'image/jpeg' }) };
    });
  }
  return { LETRAS: LETRAS, LARGO: LARGO, limpiar: limpiar, abrir: abrir, cifrar: cifrar, descifrar: descifrar };
})();
