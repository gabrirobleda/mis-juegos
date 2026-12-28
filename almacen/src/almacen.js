// Almacén de las fotos de la familia. Solo guarda paquetes cifrados: aquí no se pueden ver.
// En «fotos» va cada foto o la portada de cada vídeo; en «videos», los vídeos, que pesan y se borran solos a los 60 días
// (la tablet ya los tiene guardados). HUELLA (secreto): SHA-256 del pase que sale del código de la familia.
const CABECERAS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const MAXIMO = { fotos: 3 * 1024 * 1024, videos: 24 * 1024 * 1024 }, DURA = { videos: { expirationTtl: 60 * 86400 } };
const di = (estado, algo = {}) => Response.json(algo, { status: estado, headers: CABECERAS });

async function pasa(req, env) {
  const pase = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (!/^[0-9a-f]{64}$/.test(pase) || !/^[0-9a-f]{64}$/.test(env.HUELLA || '')) return false;
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pase)));
  const buena = Uint8Array.from(env.HUELLA.match(/../g), (p) => parseInt(p, 16));
  return crypto.subtle.timingSafeEqual(h, buena);
}

export default {
  async fetch(req, env) {
    const ruta = new URL(req.url).pathname.match(/^\/api\/(fotos|videos)(?:\/(\d{13}-[0-9a-f]{12}))?$/);
    if (!ruta) return di(404);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CABECERAS });
    if (!await pasa(req, env)) return di(401);
    const clase = ruta[1], id = ruta[2], sitio = clase + '/';
    if (req.method === 'GET' && !id && clase === 'fotos') {
      const fotos = []; let cursor;
      do {
        const l = await env.FOTOS.list({ prefix: sitio, cursor });
        fotos.push(...l.keys.map((k) => k.name.slice(sitio.length))); cursor = l.list_complete ? null : l.cursor;
      } while (cursor);
      return di(200, { fotos: fotos.reverse() }); // la más nueva, primero
    }
    if (req.method === 'GET' && id) {
      const f = await env.FOTOS.get(sitio + id, 'stream');
      return f ? new Response(f, { headers: { ...CABECERAS, 'Content-Type': 'application/octet-stream' } }) : di(404);
    }
    if (req.method === 'POST' && !id) {
      if (+req.headers.get('Content-Length') > MAXIMO[clase]) return di(413);
      const b = await req.arrayBuffer();
      if (b.byteLength < 40 || b.byteLength > MAXIMO[clase]) return di(413);
      const nuevo = Date.now() + '-' + [...crypto.getRandomValues(new Uint8Array(6))].map((n) => n.toString(16).padStart(2, '0')).join('');
      await env.FOTOS.put(sitio + nuevo, b, DURA[clase]);
      return di(201, { id: nuevo });
    }
    if (req.method === 'DELETE' && id) { await env.FOTOS.delete(sitio + id); return di(200); }
    return di(405);
  },
};
