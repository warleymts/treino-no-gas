// Funciona sem internet. O app abre sempre do cache e confere em segundo plano se há versão nova:
// se qualquer arquivo mudou, troca todos juntos e avisa. Não há número de versão para lembrar de subir.
const APP = 'app', DESENHOS = 'desenhos';
const ARQUIVOS = [
  './', 'app.css', 'manifest.webmanifest', 'fontes/gabarito.woff2', 'icones/icone.svg', 'icones/apple-180.png',
  'js/inicio.js', 'js/app.js', 'js/aparelho.js', 'js/db.js', 'js/estado.js', 'js/graficos.js', 'js/logica.js', 'js/nav.js', 'js/pecas.js',
  'js/dados/exercicios.js', 'js/dados/modelos.js', 'js/vendor/preact-htm.js',
  'js/telas/ajustes.js', 'js/telas/escolher.js', 'js/telas/ficha.js', 'js/telas/hoje.js', 'js/telas/maquinas.js', 'js/telas/painel.js', 'js/telas/treino.js',
];
const url = u => new URL(u, self.registration.scope).href;

/** Com muitos pedidos juntos, o GitHub às vezes responde 503 ou 429: espera um pouco e tenta de novo */
async function busca(u, opcoes) {
  for (let i = 0; ; i++) {
    const r = await fetch(u, opcoes);
    if (r.ok || i === 4 || (r.status < 500 && r.status !== 429)) return r;
    await new Promise(ok => setTimeout(ok, 500 * 2 ** i));
  }
}

/** Baixa tudo e só então troca. Devolve true se algo mudou. */
async function atualiza() {
  const c = await caches.open(APP);
  const novos = await Promise.all(ARQUIVOS.map(async u => {
    const r = await busca(url(u), { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${r.status} ${u}`);
    return { u, tipo: r.headers.get('content-type') ?? '', corpo: await r.arrayBuffer() };
  }));
  const igual = await Promise.all(novos.map(async n => {
    const v = await c.match(url(n.u)); if (!v) return false;
    const a = new Uint8Array(await v.arrayBuffer()), b = new Uint8Array(n.corpo);
    return a.length === b.length && a.every((x, i) => x === b[i]);
  }));
  if (igual.every(Boolean)) return false;
  await Promise.all(novos.map(n => c.put(url(n.u), new Response(n.corpo, { headers: { 'content-type': n.tipo } }))));
  return true;
}
let conferiu = 0;
async function confere() {
  if (Date.now() - conferiu < 60000) return;
  conferiu = Date.now();
  try { if (await atualiza()) for (const c of await self.clients.matchAll()) c.postMessage('versao-nova'); } catch { conferiu = 0; /* sem internet: segue com o que tem */ }
}
async function desenho(req) {
  const c = await caches.open(DESENHOS), tem = await c.match(req);
  if (tem) return tem;
  const r = await busca(req);
  if (r.ok) c.put(req, r.clone());
  return r;
}
let guardando = null;
const guarda = lista => guardando ??= guardaTodos(lista).finally(() => { guardando = null; });
async function guardaTodos(lista) {
  const c = await caches.open(DESENHOS), tem = new Set((await c.keys()).map(r => r.url)), fila = lista.map(url).filter(u => !tem.has(u));
  const baixa = async () => { while (fila.length) { const u = fila.shift(), r = await busca(u); if (r.ok) await c.put(u, r); } };
  try { await Promise.all([1, 2, 3, 4, 5, 6].map(baixa)); } catch { fila.length = 0; /* caiu a internet: continua na próxima vez que abrir */ }
}

self.addEventListener('install', ev => ev.waitUntil(atualiza().then(() => self.skipWaiting())));
self.addEventListener('activate', ev => ev.waitUntil(self.clients.claim()));
self.addEventListener('message', ev => { if (Array.isArray(ev.data?.guarda)) ev.waitUntil(guarda(ev.data.guarda)); });
self.addEventListener('fetch', ev => {
  const { request: r } = ev, u = new URL(r.url);
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  if (r.mode === 'navigate') {
    ev.respondWith(caches.open(APP).then(c => c.match(url('./'))).then(x => x ?? fetch(r)));
    ev.waitUntil(confere());
  } else if (u.pathname.includes('/desenhos/')) ev.respondWith(desenho(r));
  else ev.respondWith(caches.open(APP).then(c => c.match(r, { ignoreSearch: true })).then(x => x ?? fetch(r)));
});
