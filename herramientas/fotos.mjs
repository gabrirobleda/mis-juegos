// Pinta las fotos de los puzles con el ComfyUI local (Flux schnell):
//   node herramientas/fotos.mjs <carpeta-destino> [nombres…] [--reintento N]
// Luego: python herramientas/a-webp.py <carpeta> nombre…   (las reduce y las deja en docs/fotos)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const API = 'http://127.0.0.1:8188', WF = readFileSync(new URL('flux-schnell.json', import.meta.url), 'utf8');
const args = process.argv.slice(2), ri = args.indexOf('--reintento'), RE = ri < 0 ? '0' : args.splice(ri, 2)[1];
const [dir, ...solo] = args;
const EST = ' Bright cheerful professional photograph, vivid natural colours, soft sunlight, sharp focus everywhere, rich in detail across the whole frame, no text, no watermark.';
const F = {
  lavanda: 'A stone village on a hill in Provence, France, behind long rows of purple lavender, a cypress tree, blue sky with some white clouds.',
  gatitos: 'Two fluffy kittens, one ginger and one grey tabby, sitting together in a wicker basket with colourful balls of wool, on a wooden floor.',
  paris: 'The Eiffel Tower in Paris in spring, seen from a garden with pink cherry blossom branches and red tulips in the foreground.',
  patio: 'An Andalusian patio in Cordoba, Spain, whitewashed walls covered with blue flower pots full of red and pink geraniums, a small stone fountain, a wooden door.',
  girasoles: 'A field of big yellow sunflowers in front of a stone farmhouse with a red tiled roof and green hills.',
  petirrojo: 'A small robin bird with an orange breast perched on a wooden garden gate, surrounded by branches full of red berries, ivy, a red lantern and a snowy cottage behind.',
  puerto: 'A small Mediterranean fishing harbour with colourful wooden boats, pastel coloured houses along the quay, calm water with reflections.',
  desayuno: 'A breakfast table with a cup of coffee, croissants, a jar of strawberry jam, a glass of orange juice, a bowl of fruit and a small vase of daisies on a checkered tablecloth.',
  perrito: 'A golden retriever puppy sitting on green grass in a garden, surrounded by colourful flowers, a red ball next to it.',
  montana: 'A mountain lake in the Alps, nobody around, with one wooden chalet with flower boxes, pine trees, snowy peaks reflected in turquoise water.',
  gallina: 'A brown hen with several yellow fluffy chicks in a farmyard, straw, a red wooden barn and a basket of eggs.',
  otono: 'A stone bridge over a small river in an autumn forest, red, orange and yellow leaves, a path covered with leaves.',
  globos: 'Many colourful hot air balloons floating above green hills and a small village at sunrise.',
  ramo: 'A large bouquet of pink peonies, white roses, blue hydrangeas and orange tulips in a white ceramic jug on a wooden table by a window.',
  playa: 'A sandy beach with striped parasols and deckchairs, a white and red lighthouse on a cliff, blue sea with a sailing boat.',
  mercado: 'A market stall full of fruit and vegetables: red tomatoes, oranges, lemons, aubergines, green lettuces, strawberries, in wooden crates.',
  mariposa: 'A big orange monarch butterfly resting on a purple flower in a garden with yellow and pink flowers.',
  navidad: 'A cosy living room with a decorated Christmas tree, a fireplace with a fire, presents with red ribbons, a cat sleeping on a rug.',
  loros: 'Two colourful macaw parrots, one red and one blue and yellow, on a branch among tropical flowers and big green leaves.',
  tren: 'An old red steam locomotive with carriages crossing a stone viaduct in green mountains with wild flowers.',
  pasteleria: 'A French pastry shop window with fruit tarts, colourful macarons, eclairs, a strawberry cake and golden brioches.',
  molinos: 'White windmills of La Mancha in Spain on a hill with red poppies in the foreground and a blue sky.',
  costura: 'A sewing table with an old black sewing machine, colourful spools of thread, buttons in a glass jar, a pin cushion and folded flowered fabrics.',
  cisnes: 'Two white swans on a pond with pink water lilies, a small red wooden bridge and a weeping willow.',
  caballos: 'A brown horse and its foal in a green meadow with yellow flowers, a white wooden fence and a farmhouse.',
  zorro: 'A red fox sitting in a forest clearing with mushrooms, ferns and blue wild flowers.'
};
const z = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; ; i++) { try { if ((await fetch(API + '/system_stats')).ok) break; } catch { /* aún no */ } if (i > 180) throw new Error('ComfyUI no contesta'); await z(1000); }
const nombres = Object.keys(F).filter((n) => solo.length ? solo.includes(n) : !existsSync(`${dir}/${n}.png`));
const ids = [];
for (const n of nombres) {
  const wf = JSON.parse(WF); delete wf._comentario;
  wf['4'].inputs.text = F[n] + EST; wf['6'].inputs.width = 1024; wf['6'].inputs.height = 1024; wf['7'].inputs.steps = 4;
  wf['7'].inputs.seed = createHash('sha256').update(`mis-juegos-${n}#${RE}`).digest().readUInt32BE(0);
  const r = await fetch(API + '/prompt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: wf }) });
  if (!r.ok) throw new Error(await r.text());
  ids.push([n, (await r.json()).prompt_id]);
}
for (const [n, id] of ids) for (;;) {
  const t = (await (await fetch(`${API}/history/${id}`)).json())[id];
  if (t?.status?.status_str === 'error') throw new Error(n + ' ' + JSON.stringify(t.status.messages.slice(-1)));
  if (t?.status?.completed) {
    const im = Object.values(t.outputs).flatMap((s) => s.images || [])[0];
    writeFileSync(`${dir}/${n}.png`, Buffer.from(await (await fetch(`${API}/view?${new URLSearchParams({ filename: im.filename, subfolder: im.subfolder || '', type: im.type })}`)).arrayBuffer()));
    console.log(n); break;
  }
  await z(700);
}
